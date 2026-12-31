#!/usr/bin/env node
/**
 * export-timeline.mjs — writes the film's timeline (beats, sentences, word
 * timings, chapter cards, cuts) to timeline.json so a 3D renderer (Blender)
 * can time its animation to the voice-over. Replaces the word-count estimate
 * with MEASURED Edge TTS durations when a voice cache exists, so the voice
 * plays at its natural pace (no atempo stretching).
 *
 * Usage:
 *   node tools/export-timeline.mjs --repo <repoRoot> --out timeline.json [--cut]
 *   node tools/export-timeline.mjs --repo <repoRoot> --out timeline.json --tts   # fetch missing lines first
 * Voice: en-US-AndrewMultilingualNeural at rate -4 (the film's default). Cached
 * under <repo>/voice-cache/<key>.mp3 + <key>.json (word boundaries).
 */
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const flag = (n) => argv.includes(`--${n}`);
const REPO = path.resolve(arg('repo', '.'));
const OUT = path.resolve(arg('out', 'timeline.json'));
const USE_CUT = flag('cut');
const DO_TTS = flag('tts');
const VOICE_DIR = path.join(REPO, 'voice-cache');
const VOICE = arg('voice', 'en-US-AndrewMultilingualNeural');
const RATE = Number(arg('rate', -4));
const FPS = Number(arg('fps', 30));
const require = createRequire(path.join(REPO, 'package.json'));
const BUILD = path.join(REPO, '.render-check-build');
if (!fs.existsSync(path.join(BUILD, 'timeline.js'))) {
  console.error(`no compiled engine at ${BUILD} — run the repo's tools/frame-dump.mjs once (it compiles the engine)`);
  process.exit(1);
}
const sd = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { keyCiFor, estWords } = require(path.join(REPO, 'tools', 'manifest-common.cjs'));

const SCRIPT = USE_CUT ? sd.FIRST_UPLOAD_CUT : sd.SCRIPT;
sd.SCRIPT = SCRIPT; // buildTimeline reads the module export at call time

/** every sentence with its stable cache key */
function allLines() {
  const out = [];
  SCRIPT.forEach((chapter, ci) => chapter.beats.forEach((beat, bi) => {
    // an empty vo (the end screen) must not become a sentence: TTS cannot speak ''
    splitSentences(beat.vo).forEach((text, si) => { if (text.trim()) out.push({ key: `${keyCiFor(chapter, ci)}-${bi}-${si}`, text, ci, bi, si }); });
  }));
  return out;
}

/** edge-tts with a bounded retry ladder; writes mp3 + word-boundary sidecar */
async function fetchVoice(lines) {
  const todo = lines.filter((l) => !fs.existsSync(path.join(VOICE_DIR, `${l.key}.mp3`)));
  if (!todo.length) { console.log(`[voice] cache complete (${lines.length} lines)`); return; }
  const { EdgeTTS } = await import(require.resolve('@andresaya/edge-tts'));
  console.log(`[voice] fetching ${todo.length}/${lines.length} lines (${VOICE}, rate ${RATE})`);
  const DELAYS = [2000, 8000, 30000];
  let cursor = 0, failed = 0;
  async function worker() {
    const tts = new EdgeTTS({ timeout: 90000 });
    while (cursor < todo.length) {
      const l = todo[cursor++];
      let r = null;
      for (let attempt = 0; attempt <= DELAYS.length; attempt++) {
        try {
          r = await tts.generate(l.text, VOICE, { rate: RATE, volume: 0, outputFormat: 'audio-24khz-96kbitrate-mono-mp3' });
          break;
        } catch (e) {
          if (attempt === DELAYS.length) break;
          await new Promise((res) => setTimeout(res, DELAYS[attempt]));
        }
      }
      if (r && Buffer.from(r.audio).length >= 512) {
        fs.mkdirSync(VOICE_DIR, { recursive: true });
        fs.writeFileSync(path.join(VOICE_DIR, `${l.key}.mp3`), Buffer.from(r.audio));
        fs.writeFileSync(path.join(VOICE_DIR, `${l.key}.json`), JSON.stringify({
          durationMs: Math.round((r.duration ?? 0) * 1000),
          words: (r.wordBoundaries || []).map((wb) => ({ t: Math.round(wb.offset / 10000), d: Math.round(wb.duration / 10000), w: String(wb.text ?? '') })),
        }));
      } else failed++;
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  console.log(`[voice] cached ${todo.length - failed}/${todo.length} new lines (${failed} failed -> estimate model for those)`);
  if (failed) process.exitCode = 2;
}

if (DO_TTS) await fetchVoice(allLines());

// manifest: measured durations where cached, estimate otherwise
const manifest = { lines: {} };
let measured = 0;
for (const l of allLines()) {
  const side = path.join(VOICE_DIR, `${l.key}.json`);
  let entry = null;
  if (fs.existsSync(side) && fs.existsSync(path.join(VOICE_DIR, `${l.key}.mp3`))) {
    try {
      const j = JSON.parse(fs.readFileSync(side, 'utf8'));
      const ms = j.durationMs < 50 ? Math.round(j.durationMs * 1000) : j.durationMs;
      if (ms > 250 && Array.isArray(j.words) && j.words.length) entry = { durationMs: ms, words: j.words };
    } catch { entry = null; }
  }
  if (!entry) entry = estWords(l.text); else measured++;
  if (l.text.trim()) manifest.lines[l.key] = { key: l.key, durationMs: entry.durMs ?? entry.durationMs, words: entry.words };
}
const tl = buildTimeline(manifest, FPS);
const out = {
  fps: FPS, durationMs: tl.durationMs, totalFrames: tl.totalFrames,
  voice: { name: VOICE, rate: RATE, measuredLines: measured },
  chapters: tl.chapters.map((c) => ({ index: c.index, id: c.id, title: c.title, startMs: c.startMs, endMs: c.endMs })),
  chapterCards: tl.chapterCards,
  cutTimes: tl.cutTimes,
  beats: tl.beats.map((b) => ({
    chapter: b.chapter, beatIndex: b.beatIndex, sceneType: b.beat.scene.type, sceneKey: b.beat.scene.sceneKey,
    startMs: b.startMs, endMs: b.endMs, speakStartMs: b.startMs + b.speakStartMs, speakEndMs: b.startMs + b.speakEndMs,
    vo: b.beat.vo, props: Object.fromEntries(Object.entries(b.beat.scene).filter(([k]) => !['type', 'sceneKey'].includes(k))),
    sentences: b.sentences.map((s) => ({ lineId: s.lineId, startMs: s.startMs, endMs: s.startMs + s.audioDurMs,
      mp3: fs.existsSync(path.join(VOICE_DIR, `${s.lineId}.mp3`)) ? path.join(VOICE_DIR, `${s.lineId}.mp3`) : null,
      words: s.words.map((w) => ({ w: w.w, t: s.startMs + w.t, d: w.d })) })),
  })),
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`[timeline] ${USE_CUT ? 'cut' : 'full'}: ${(tl.durationMs / 60000).toFixed(2)} min, ${tl.totalFrames} frames, ${tl.beats.length} beats, ${measured}/${allLines().length} lines measured -> ${OUT}`);
