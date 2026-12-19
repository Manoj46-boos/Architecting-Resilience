/**
 * Timeline builder — turns the script + audio manifest into a frame-accurate
 * edit decision list: beats, chapter cards, caption lines, VO intervals.
 */

import { BeatSpec, ChapterSpec, SCRIPT } from './script-data';
import { CaptionLine } from './textfx';
import { BeatRetention, beatRetention } from './analytics';

export interface SentenceSeg {
  lineId: string;
  /** absolute ms in the final video */
  startMs: number;
  audioDurMs: number;
  /** word timings relative to sentence start (ms) */
  words: { t: number; d: number; w: string }[];
  text: string;
}

export interface TimelineBeat {
  chapter: number;
  /** U7 (December 2026 review): the beat's ORIGINAL full-script chapter
   *  (parsed from the sceneKey prefix c1..c6). The cut re-orders chapters,
   *  but the room families, chapter tones, wash tints and value planes were
   *  authored for the six-chapter journey — keying them on the CUT position
   *  mismatched rooms to content (custody rendered the port room,
   *  liquidity the vault). The manifest keys stay CUT-local (ci-bi-si —
   *  the voice cache is keyed there); everything visual keys here. */
  origChapter: number;
  chapterTitle: string;
  beatIndex: number;
  beat: BeatSpec;
  startMs: number;
  endMs: number;
  sentences: SentenceSeg[];
  /** local ms when speech is active */
  speakStartMs: number;
  speakEndMs: number;
  /** v6 (audit P2-3): measured audience retention for this beat, logged
   *  back from YouTube Studio by scripts/ingest-analytics.mjs. Present
   *  only after a retention CSV has been ingested. */
  retention?: BeatRetention;
}

export interface Timeline {
  durationMs: number;
  fps: number;
  totalFrames: number;
  beats: TimelineBeat[];
  chapterCards: { startMs: number; endMs: number; index: number; title: string; chapter: number }[];
  chapters: { index: number; id: string; title: string; startMs: number; endMs: number }[];
  captionLines: CaptionLine[];
  voIntervals: { start: number; end: number }[];
  /** v2 (PATCH 7/8): ms of every hard cut = start of each scene group.
   *  Used by the mixer to place whoosh transitions. */
  cutTimes: number[];
  /** v2 (PATCH 7/8): ms 1.4s after each data scene starts — when counters
   *  finish easing. Used by the mixer to place confirmation dings. */
  dataDingTimes: number[];
  /** v8 (panel P0-5): dramatic-silence windows — beats flagged `dropOut`
   *  get ~1.2s where the BGM ducks to near-zero right before the payoff
   *  line lands. Silence is the loudest VFX in a 20-minute underscored
   *  film; the mix never went quiet once before this. */
  silenceWindows: { start: number; end: number }[];
}

export interface AudioManifestEntry {
  key: string;
  durationMs: number;
  words: { t: number; d: number; w: string }[];
}

export interface AudioManifest {
  lines: Record<string, AudioManifestEntry>;
}

const SENTENCE_GAP = 110;
const BEAT_LEAD_IN = 70;
// UP-6b (WR-1 report — CHAPTER CARDS ARE RESET MOMENTS, NOT FLASHES): the
// 0.9s card spent 73% of its life translucent over the incoming scene — the
// exact "dim, muddy mid-fade … like a rendering error" frame the review
// caught at 1:22. A 2.0s card with a fast 280ms fade-in holds a ≥1.3s fully
// opaque plateau (the premium reset register; the fade budget moves to the
// ENDS of the card where a transition belongs). The SAME-LENGTH rebalance in
// the render's manifest build absorbs the added 3.3s so the certified
// 597,066ms / 17,912-frame runtime law holds exactly.
const CHAPTER_CARD_DUR = 2000;
const END_SCREEN_HOLD = 6500;

/**
 * v3 (panel P0-6) — punctuation-aware pause after a sentence (ms).
 * SENTENCE_GAP was a constant 110ms; real narrators breathe. A full stop
 * gets a real breath, a clause half a beat, and dramatic landings (the
 * twist, the paradox line) get a held beat before the payoff. Deterministic.
 */
export function gapAfter(sentence: string): number {
  const s = sentence.replace(/[""''\u201d\u2019]+$/u, '').trim();
  let gap = 110; // base inter-sentence gap (v2 behaviour)
  if (/[.!?]/.test(s.slice(-2))) {
    gap += 260; // full stop: a real breath
  } else if (/[,;:\u2014\u2013]/.test(s.slice(-2))) {
    gap += 90; // clause: half a beat
  }
  // dramatic landings: the lines the script built for payoff
  if (
    /[.!?]$/.test(s) &&
    /\b(twist|stark|paradox|record|ever|know|behind|hanging|flip)\b/i.test(s)
  ) {
    gap += 240;
  }
  return gap;
}

/** U7: the beat's original full-script chapter from its sceneKey prefix
 *  ('c3-segregation' -> 2). Beats of the synthetic cut chapters (the
 *  cut-liquidity assembly) carry their source chapter's prefix. */
function origChapterOf(beat: BeatSpec): number {
  const m = /^c(\d)/.exec(String(beat.scene?.sceneKey ?? ''));
  return m ? Number(m[1]) - 1 : 0;
}

export function buildTimeline(manifest: AudioManifest, fps: number): Timeline {
  const beats: TimelineBeat[] = [];
  const chapterCards: Timeline['chapterCards'] = [];
  const captionLines: CaptionLine[] = [];
  const voIntervals: { start: number; end: number }[] = [];

  let now = 0;
  SCRIPT.forEach((chapter: ChapterSpec, ci: number) => {
    const startOfChapter = now;
    if (ci > 0) {
      chapterCards.push({
        startMs: now,
        endMs: now + CHAPTER_CARD_DUR,
        index: ci,
        title: chapter.title,
        chapter: ci,
      });
      now += CHAPTER_CARD_DUR;
    }
    chapter.beats.forEach((beat: BeatSpec, bi: number) => {
      const sentences: SentenceSeg[] = [];
      // v3 (panel P0-6): the split chunks were computed then discarded — they
      // align with sentIdxs (both come from the same upstream split that
      // produced the TTS cache keys `${ci}-${bi}-${si}`) and now drive the
      // punctuation-aware gaps.
      const chunks = beat.vo
        .split(/\n/)
        .map((sx) => sx.trim())
        .filter(Boolean);
      // sentence segmentation happens upstream (client sends per-sentence ids);
      // here we discover them from the manifest by beat-prefixed ids.
      // U7: the VO key namespace rides the chapter's voiceKeyCi pin (the
      // reorder keeps the cache keys stable); the timeline looks lines up
      // by the SAME namespace every manifest builder writes.
      const keyCi = Number.isFinite((chapter as { voiceKeyCi?: number }).voiceKeyCi)
        ? (chapter as { voiceKeyCi?: number }).voiceKeyCi!
        : ci;
      const prefix = `${keyCi}-${bi}-`;
      const sentIdxs: number[] = [];
      let k = 0;
      while (manifest.lines[`${prefix}${k}`]) {
        sentIdxs.push(k);
        k++;
      }
      let local = BEAT_LEAD_IN;
      let lastGap = SENTENCE_GAP;
      for (const si of sentIdxs) {
        const entry = manifest.lines[`${prefix}${si}`];
        sentences.push({
          lineId: `${prefix}${si}`,
          startMs: now + local,
          audioDurMs: entry.durationMs,
          words: entry.words,
          text: '',
        });
        const gap = chunks[si] !== undefined ? gapAfter(chunks[si]) : SENTENCE_GAP;
        lastGap = gap;
        local += entry.durationMs + gap;
      }
      const speakDur = Math.max(0, local - BEAT_LEAD_IN - lastGap);
      const pause = beat.pauseAfter ?? 350;
      const isEndScreen = beat.scene.type === 'endScreen';
      const beatDur = BEAT_LEAD_IN + speakDur + pause + (isEndScreen ? END_SCREEN_HOLD : 0);
      beats.push({
        chapter: ci,
        origChapter: origChapterOf(beat),
        chapterTitle: chapter.title,
        beatIndex: bi,
        beat,
        startMs: now,
        endMs: now + beatDur,
        sentences,
        speakStartMs: BEAT_LEAD_IN,
        speakEndMs: BEAT_LEAD_IN + speakDur,
        // v6 (audit P2-3): measured retention rides on the beat, so the
        // studio (and any render-time tooling) can see where viewers left
        retention: beatRetention(chapter.id, bi),
      });
      if (sentences.length) {
        voIntervals.push({ start: now + BEAT_LEAD_IN, end: now + BEAT_LEAD_IN + speakDur });
        for (const s of sentences) {
          captionLines.push({
            start: s.startMs,
            end: s.startMs + s.audioDurMs,
            words: s.words.map((w) => ({ t: s.startMs + w.t, d: w.d, w: w.w })),
          });
        }
      }
      now += beatDur;
    });
  });

  // chapter ranges — UP-2 (WR-1): the chapter's own script id rides along so
  // BOTH mixers (audio.ts renderMix and the render's stripped fallback) can
  // score the chapter by ID instead of by index (the index map silently
  // mis-scored 3 of the 4 cut chapters; the ids survive any recut).
  const chapters = SCRIPT.map((c, ci) => {
    const first = beats.find((b) => b.chapter === ci)!;
    const lastBeats = beats.filter((b) => b.chapter === ci);
    const last = lastBeats[lastBeats.length - 1];
    return { index: ci, id: c.id, title: c.title, startMs: first.startMs, endMs: last.endMs };
  });

  const durationMs = Math.ceil(now + 400); // breathing room

  // ── v2 (PATCH 8): export hard-cut + data-moment times for the mixer ──
  // hard cuts = the start of every scene GROUP (consecutive beats sharing a
  // sceneKey are one continuous scene — no cut inside them)
  const cutTimes: number[] = [];
  for (let i = 0; i < beats.length; i++) {
    const prevKey = i > 0 ? beats[i - 1].beat.scene.sceneKey : null;
    if (beats[i].beat.scene.sceneKey !== prevKey && beats[i].startMs > 0) {
      cutTimes.push(beats[i].startMs);
    }
  }
  // data moments = 1.4s after each counting scene starts (counters settle)
  const dataDingTimes: number[] = [];
  for (const b of beats) {
    if (['statCards', 'recessionGauge', 'barsCompare'].includes(b.beat.scene.type)) {
      dataDingTimes.push(b.startMs + 1400);
    }
  }

  // v8 (panel P0-5): dramatic-silence windows. A beat flagged `dropOut`
  // ducks the bed to ~4% for the 1.4s BEFORE its payoff sentence — the
  // underline-the-twist trick every great editor uses. The payoff itself
  // slams back in at full gap level.
  const silenceWindows: { start: number; end: number }[] = [];
  for (const b of beats) {
    if (b.beat.dropOut) {
      const silenceDur = Math.min(1400, Math.max(400, (b.speakEndMs - b.speakStartMs) * 0.35));
      const payoffStart = b.startMs + b.speakStartMs;
      silenceWindows.push({ start: Math.max(0, payoffStart - silenceDur), end: payoffStart });
    }
  }

  return {
    durationMs,
    fps,
    totalFrames: Math.ceil((durationMs / 1000) * fps),
    beats,
    chapterCards,
    chapters,
    captionLines,
    voIntervals,
    cutTimes,
    dataDingTimes,
    silenceWindows,
  };
}

/** Binary search for the beat covering time t (chapter cards overlay beats). */
export function beatAt(tl: Timeline, tMs: number): TimelineBeat | null {
  const beats = tl.beats;
  let lo = 0;
  let hi = beats.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const b = beats[mid];
    if (tMs < b.startMs) hi = mid - 1;
    else if (tMs >= b.endMs) lo = mid + 1;
    else return b;
  }
  return beats.length ? beats[Math.min(beats.length - 1, Math.max(0, lo))] : null;
}

export function chapterAt(tl: Timeline, tMs: number): number {
  let c = 0;
  for (const ch of tl.chapters) {
    if (tMs >= ch.startMs) c = ch.index;
  }
  return c;
}

/** Builds the YouTube chapter list from real rendered timings. */
export function youtubeChapters(tl: Timeline): string {
  return tl.chapters
    .map((c) => {
      const s = Math.floor(c.startMs / 1000);
      const m = Math.floor(s / 60);
      const sec = String(s % 60).padStart(2, '0');
      return `${m}:${sec} ${c.title.replace(/[""]/g, '"')}`;
    })
    .join('\n');
}
