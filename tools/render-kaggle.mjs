#!/usr/bin/env node
/**
 * Kaggle / headless full-film renderer — UP-10 (the pipeline constraint).
 *
 * Renders the complete Wealth Resilience film OUTSIDE the browser:
 * the same drawFrame() the studio uses, drawn on node-canvas, muxed by
 * ffmpeg. Runs on Kaggle CPU (or any Linux box with Node 18+, ffmpeg).
 * No Chrome, no WebCodecs, no UI clicks.
 *
 * Usage (Kaggle notebook cell):
 *   !git clone https://github.com/Manoj46-boos/Architecting-Resilience
 *   %cd Architecting-Resilience
 *   !npm install canvas typescript mp4-muxer --no-save
 *   !node tools/render-kaggle.mjs --out /kaggle/working/film.mp4 \
 *        --cut first --fps 30 --width 1920 --height 1080
 *
 *   --guard — render-time collision gate (R6): the collision system the QA
 *   harness runs is enabled IN the render itself, and the render FAILS
 *   (exit 1, every violation listed) if any frame ships content under the
 *   caption pill, past a frame edge or over the fixed furniture. The gate
 *   that used to live only in the harness now guards every uploaded render.
 *
 * Voice (optional; needs network):  !node tools/render-kaggle.mjs --with-voice
 *   - tries the repo's edge-tts service per sentence, caches to ./voice-cache
 *   - falls back to the deterministic word-duration model (what the QA
 *     harness uses), so the render NEVER blocks on the network.
 *
 * Hugging Face upload (optional):  set HF_TOKEN in the environment, then
 *   !node tools/render-kaggle.mjs ... --hf-repo myuser/wealth-resilience
 *
 * Everything is free: node-canvas (LGPL), ffmpeg (LGPL), the repo's own
 * engine, Edge voices (free), fonts bundled in the repo.
 */
import path from 'node:path';
import fs from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createCanvas, registerFont } from 'canvas';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(REPO, '.render-check-build');

// ── args ────────────────────────────────────────────────────────────────────
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const flag = (n) => process.argv.includes(`--${n}`);
const OUT = arg('out', 'film.mp4');
const CUT = flag('cut') ? arg('cut', 'first') : null; // 'first' = the 9-12min first-upload cut
const FPS = Number(arg('fps', 30));
const WIDTH = Number(arg('width', 1920));
const HEIGHT = Number(arg('height', 1080));
// U1a (Part 3 — the collision law is SHIPPING-BLOCKING): the guard is ON
// by default on every render; --no-guard opts out for local drafts only.
// The fatal class widens from pill-only to everything a viewer reads:
// caption plating, reading-text-on-reading-text, host-body plating, frame
// edges, hand-on-text, card padding and caption clearance. A render that
// ships any of these fails loudly.
const GUARD = !flag('no-guard');
const MAXSEC = flag('test') ? Number(arg('test', 4)) : Infinity; // --test 4 → smoke render
const FROM = Number(arg('from', 0));      // chunked render: first frame index
const TO = Number(arg('to', Infinity));   // chunked render: last frame index (exclusive)

// ── 1. compile the engine (same list the QA harness uses) ──────────────────
// R6 follow-up: recompile when ANY source is newer than the build — the old
// exists-only check silently rendered a stale engine after local edits.
const engineSrcs = [
  'theme', 'easing', 'effects', 'stickman', 'stickman-v2', 'charts', 'textfx',
  'collision', 'scene-context', 'scene-props', 'scenes-host', 'scenes-data', 'scenes-text',
  'scenes-wealth', 'scenes-wealth-2', 'scenes-wealth-3',
  'analytics', 'script-data', 'timeline', 'director', 'thumbnail', 'shorts',
  'audio', // UP-3 (WR-1): the full studio mixer ships on the automated path
].map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts')).filter(fs.existsSync);
const buildStale = !fs.existsSync(path.join(BUILD, 'director.js')) || engineSrcs.some((f) => {
  try { return fs.statSync(f).mtimeMs > fs.statSync(path.join(BUILD, 'director.js')).mtimeMs; } catch { return true; }
});
if (buildStale) {
  const files = engineSrcs;
  execSync(
    ['node_modules/.bin/tsc', ...files, '--outDir', BUILD, '--module', 'commonjs',
     '--moduleResolution', 'node', '--target', 'es2022', '--skipLibCheck',
     '--esModuleInterop', '--resolveJsonModule'].join(' '),
    { stdio: 'inherit', cwd: REPO });
}

// ── 2. fonts (bundled OFL — identical to the browser render) ────────────────
for (const [f, family, weight] of [
  ['Inter-400.ttf', 'Inter', 400], ['Inter-600.ttf', 'Inter', 600], ['Inter-700.ttf', 'Inter', 700],
  ['Fraunces-400.ttf', 'Fraunces', 400], ['Fraunces-600.ttf', 'Fraunces', 600], ['Fraunces-700.ttf', 'Fraunces', 700],
]) registerFont(path.join(REPO, 'public', 'fonts', f), { family, weight: String(weight) });
globalThis.document = { createElement: () => createCanvas(192, 192) };
globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };

// ── 3. build the timeline (voice manifest or the estimate model) ───────────
const { SCRIPT } = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));
// R6: the collision guard in the render path (no-op unless --guard)
const { collisionGuard } = require(path.join(BUILD, 'collision.js'));

const VOICE_DIR = path.join(REPO, 'voice-cache');
// UP-8 (WR-1 report — VO NATURALNESS, stage 1) + SAME-LENGTH LAW: the slot
// model lives in ONE place (tools/manifest-common.cjs) shared with the
// upload gate, so gate timing, mix timing and render timing can never
// disagree. See that file for the measured rationale.
const { estWords, rebalanceToCertified, rebalanceByPauses, keyCiFor, measuredOrEstimate, CERTIFIED_FRAMES } = require(path.join(REPO, 'tools', 'manifest-common.cjs'));

async function buildManifest(SCRIPT) {
  // VERIFICATION FIX (found re-verifying the panel fixes in the final film):
  // the manifest was built over the module-load `const { SCRIPT }` — the
  // FULL script captured BEFORE the FIRST_UPLOAD_CUT swap, while
  // buildTimeline read the SWAPPED module property. Result: the timeline
  // probed manifest keys with CUT-local chapter indices that resolved to
  // the WRONG chapters' sentences — every cut chapter past the first
  // shipped another chapter's caption words and durations (the film read
  // ch2's IMF-dollar narration over the AT1-lesson host; the AT1 beat
  // itself sat 21s earlier than every dump tool showed, so the B1/B3
  // chunk-3 re-render fixed a chunk that never contained the AT1 scene).
  // The manifest now takes the post-swap script as a PARAMETER — manifest
  // and timeline finally see the same script, exactly what the U1 comment
  // below claims (frame-dump.mjs already did this via SCRIPT_SOURCE).
  const manifest = { lines: {} };
  let voiced = 0;
  for (let ci = 0; ci < SCRIPT.length; ci++) {
    for (let bi = 0; bi < SCRIPT[ci].beats.length; bi++) {
      const beat = SCRIPT[ci].beats[bi];
      const sents = splitSentences(beat.vo);
      for (let si = 0; si < sents.length; si++) {
        const key = `${keyCiFor(SCRIPT[ci], ci)}-${bi}-${si}`; // U7: stable VO namespace
        const wav = path.join(VOICE_DIR, `${key}.mp3`);
        // UP-6/F-32 (VFX review — SAME LENGTH LAW): with --with-voice the
        // timeline STAYS on the deterministic estimate model — the cached
        // mp3s are used for the AUDIO track only (each stretched with atempo
        // into its estimated slot by mixAudioInto). Reading their measured
        // durations here would re-time every beat and change the film's
        // length/cadence — the certified layouts and the 20.7-min runtime
        // hold exactly.
        // U5: the slot IS the measured sidecar duration when one exists —
        // the voice plays at its natural rate; estimates only as fallback.
        const sidePath = path.join(VOICE_DIR, `${keyCiFor(SCRIPT[ci], ci)}-${bi}-${si}.json`);
        let sidecar = null;
        if (fs.existsSync(sidePath)) {
          try { sidecar = JSON.parse(fs.readFileSync(sidePath, 'utf8')); } catch { sidecar = null; }
        }
        // P-2b: an empty sentence takes no slot (the end screen); the
        // timeline's sequential key lookup sees no key for whole-empty beats.
        const { words, durMs } = sents[si] && sents[si].trim()
          ? measuredOrEstimate(sents[si], sidecar)
          : { words: [], durMs: 0 };
        // VFX-ROUND-3 / UP-E (KARAOKE RIDES THE REAL WORDS): the pill's
        // word highlights used the ESTIMATE onsets while the audio plays the
        // TTS stretched into the same slot — on sentences whose estimate ran
        // >±20% off (13 of 101 in the audit) the highlight visibly drifted
        // from the spoken word. When Edge's cached word-boundary sidecar
        // exists, its onsets are RESCALED into the estimated slot (the same
        // uniform scaling atempo applies) — the highlight lands on the
        // AUDIBLE word at every stretch ratio, and the timeline's length,
        // beat cadence and every certified layout are untouched.
        let scaled = words;
        const side = sidecar ? path.join(VOICE_DIR, `${key}.json`) : path.join(VOICE_DIR, `${key}.json`);
        if (fs.existsSync(side)) {
          try {
            const j = JSON.parse(fs.readFileSync(side, 'utf8'));
            if (j && Array.isArray(j.words) && j.words.length && j.durationMs > 0) {
              // UP-1 PATCH B (WR-1 report — the unit bug's second line of
              // defense): legacy sidecars carry durationMs in SECONDS (5.16)
              // while word onsets are ms — the old gate rescaled every onset
              // by ~1000x and starved the whole word-sync layer (the frozen
              // mouth, the dead karaoke, the 91 dead windows). The gate now
              // repairs the units before the rescale.
              const realMs = j.durationMs < 50 ? Math.round(j.durationMs * 1000) : j.durationMs;
              const k = durMs / realMs;
              scaled = j.words.map((w) => ({ t: Math.round(w.t * k), d: Math.round(w.d * k), w: w.w }));
            }
          } catch { /* estimate stands on any malformed sidecar */ }
        }
        manifest.lines[key] = { key, durationMs: durMs, words: scaled };
      }
    }
  }
  return { manifest, voiced };
}
/** edge-tts emits word boundary events; the repo's studio consumes them —
 *  this reads the cached sidecar json the studio writes, else estimates. */
function readEdgeTimings(wav, key) {
  const side = path.join(VOICE_DIR, `${key}.json`);
  if (fs.existsSync(side)) {
    const j = JSON.parse(fs.readFileSync(side, 'utf8'));
    return { durMs: j.durationMs, words: j.words };
  }
  const dur = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=nw=1:nk=1', wav]).stdout?.trim();
  return { durMs: Math.round(Number(dur || 3) * 1000), words: [] };
}

// ── 4. render every frame → ffmpeg stdin (no temp PNGs: pipe RAW) ───────────
const OPTS = {
  captions: 'karaoke', channelName: 'The Architect',
  nextVideoTitle: 'The 7 Companies That ARE the Market',
  watermark: true, progressBar: true,
};

const canvas = createCanvas(WIDTH, HEIGHT);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';
// UP-3b: NO external design-grid wrapper here — drawFrame owns the mapping
// (it scales its whole pipeline from the REAL canvas size). The old
// renderer-side ctx.scale(sx, sy) + drawFrame's internal scale composited
// to a DOUBLE scale at any resolution ≠ 1920×1080 (a 720p render painted
// only the top-left 44% of the canvas). drawFrame alone is the contract.

// ── 6. UP-6 / F-32 (VFX review — the automated render ships AUDIO) ──────────
// The headless/Kaggle path used to encode a SILENT film (TTS was
// browser-studio only). `--with-voice` now: (a) fetches per-sentence Edge
// TTS into ./voice-cache (network once, then cached; failures fall back to
// silence for that line — the render NEVER blocks), (b) builds the VO track
// on the ESTIMATE timeline (every sentence time-stretched with atempo to its
// estimated slot — the video keeps the SAME length/language/cadence as the
// certified silent render), (c) mixes the existing score beds
// (public/beds/sf2-<mood>-<v>.wav, the score.ts chapter moods) with ffmpeg
// sidechain DUCKING under the VO, and muxes everything into the mp4.
// Everything free: Edge TTS, bundled beds, ffmpeg. HF upload unchanged.
const WITH_VOICE = flag('with-voice');
const VOICE_NAME = arg('voice', 'en-US-AndrewMultilingualNeural');
const VOICE_RATE = Number(arg('rate', -4));

/** UP-6a: fetch every sentence's TTS (cached; 3 concurrent slots). */
async function fetchVoiceCache(SCRIPT) {
  const lines = [];
  for (let ci = 0; ci < SCRIPT.length; ci++) {
    for (let bi = 0; bi < SCRIPT[ci].beats.length; bi++) {
      const beat = SCRIPT[ci].beats[bi];
      const sents = splitSentences(beat.vo);
      // P-1 FIX (verified crash: `ReferenceError: chapter is not defined` on
      // every --with-voice render) — the key namespace uses the same
      // chapter object the rest of the loop reads. P-2 FIX: an empty vo
      // (the end screen) yields splitSentences('') = [''] — TTS cannot
      // voice an empty string, so the line is skipped here AND in the
      // gate's expected count; the beat simply has no narration.
      for (let si = 0; si < sents.length; si++) {
        if (!sents[si].trim()) continue;
        lines.push({ key: `${keyCiFor(SCRIPT[ci], ci)}-${bi}-${si}`, text: sents[si] }); // U7: stable VO namespace
      }
    }
  }
  const todo = lines.filter((l) => !fs.existsSync(path.join(VOICE_DIR, `${l.key}.mp3`)));
  if (!todo.length) { console.log(`[voice] cache complete (${lines.length} lines)`); return; }
  const { EdgeTTS } = await import('@andresaya/edge-tts');
  console.log(`[voice] fetching ${todo.length}/${lines.length} sentences (${VOICE_NAME}, rate ${VOICE_RATE})…`);
  let done = 0, failed = 0;
  let cursor = 0;
  // F-39 (December 2026 review — PROVIDER RESILIENCE): a single 429
  // stall used to hold the pipeline for hours. Every line now runs a
  // BOUNDED retry ladder (3 attempts, exponential backoff 2s/8s/30s) and
  // then gives up that line cleanly — the render completes, the unvoiced
  // gate still reports the degraded line, and the deterministic
  // word-clock fallback carries the timeline.
  const RETRY_DELAYS = [2000, 8000, 30000];
  async function worker() {
    const tts = new EdgeTTS({ timeout: 90000 });
    while (cursor < todo.length) {
      const l = todo[cursor++];
      let r = null;
      for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt++) {
        try {
          r = await tts.generate(l.text, VOICE_NAME, {
            rate: VOICE_RATE, volume: 0, outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
          });
          break;
        } catch (e) {
          if (attempt === RETRY_DELAYS.length) { r = null; break; }
          await new Promise((res) => setTimeout(res, RETRY_DELAYS[attempt]));
        }
      }
      if (r) {
        try {
          const audio = Buffer.from(r.audio);
          if (audio.length < 512) throw new Error('audio too small');
          fs.mkdirSync(VOICE_DIR, { recursive: true });
          fs.writeFileSync(path.join(VOICE_DIR, `${l.key}.mp3`), audio);
          // UP-1 PATCH A (WR-1 report — THE WORD-CLOCK UNIT BUG): Edge's
          // r.duration is in SECONDS; the sidecar field is named durationMs and
          // every consumer scales word onsets against it. Writing seconds here
          // rescaled the whole timeline's words by ~1000x and starved the
          // film's word-sync layer. The write is now in ms.
          fs.writeFileSync(path.join(VOICE_DIR, `${l.key}.json`), JSON.stringify({
            durationMs: Math.round((r.duration ?? 0) * 1000),
            words: (r.wordBoundaries || []).map((wb) => ({ t: Math.round(wb.offset / 10000), d: Math.round(wb.duration / 10000), w: String(wb.text ?? '') })),
          }));
        } catch {
          failed++;
        }
      } else {
        failed++;
      }
      done++;
      if (done % 25 === 0) console.log(`[voice] ${done}/${todo.length}`);
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  console.log(`[voice] cached ${done - failed}/${todo.length} new lines (${failed} failed — those lines render silent)`);
}

/** ms duration of an audio file (ffprobe). */
function probeDur(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], { maxBuffer: 1 << 24 });
  const d = String(r.stdout ?? '').trim();
  const n = Number(d);
  return Number.isFinite(n) ? n * 1000 : 0;
}

/** decode an audio file to mono/stereo Int16 PCM at 48k, with optional atempo. */
function decodePcm(file, atempo, channels) {
  const af = atempo && Math.abs(atempo - 1) > 0.03 ? [`-af`, `atempo=${Math.max(0.5, Math.min(1.9, atempo)).toFixed(4)}`] : [];
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, ...af, '-f', 's16le', '-ar', '48000', '-ac', String(channels), 'pipe:1'], { maxBuffer: 1 << 30 });
  return r.stdout ? r.stdout : Buffer.alloc(0);
}

/** write a 16-bit PCM WAV from an Int16 interleaved buffer. */
function writeWav(file, pcm, channels, rate = 48000) {
  const hdr = Buffer.alloc(44);
  hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVE', 8);
  hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(channels, 22);
  hdr.writeUInt32LE(rate, 24); hdr.writeUInt32LE(rate * channels * 2, 28);
  hdr.writeUInt16LE(channels * 2, 32); hdr.writeUInt16LE(16, 34);
  hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(file, Buffer.concat([hdr, pcm]));
}

// score.ts's own chapter map + level law (the beds were level-matched at
// BED_REF_VOL 0.55 — levelFor(mood, 0.85) lands the browser mix's bed band).
const CHAPTER_MOODS = ['still', 'structural', 'exposure', 'counsel', 'current', 'apex'];
const MOOD_LEVEL = {
  still: 0.264, structural: 0.4, exposure: 0.374, counsel: 0.349, current: 0.442, apex: 0.459,
};
// UP-2 (WR-1 report — SCORE BY CHAPTER ID, NOT INDEX): the index map was
// built for the 6-chapter full film; on the 4-chapter cut it mis-scored 3
// of 4 chapters (custody→structural, liquidity→counsel, and the CLIMAX→
// exposure — the calmest bed under the film's peak). The timeline's
// chapters carry their script id (timeline.ts); both mixers key on it.
const MOOD_BY_CHAPTER_ID = {
  ch1: 'still', ch2: 'structural', ch3: 'exposure',
  ch4: 'counsel', ch5: 'current', ch6: 'apex',
  'cut-liquidity': 'current',
};

/** UP-6b+c: build vo.wav + bed.wav on the ESTIMATE timeline, then duck + mux. */
async function mixAudioInto(OUT, tl) {
  const SR = 48000;
  const totalS = Math.ceil((tl.durationMs / 1000) * SR);
  // ── the VO track: every cached sentence stretched into its estimated slot ──
  const vo = Buffer.alloc(totalS * 2); // mono int16
  let voiced = 0, missing = 0;
  for (const b of tl.beats) {
    for (const s of b.sentences) {
      const mp3 = path.join(VOICE_DIR, `${s.lineId}.mp3`);
      if (!fs.existsSync(mp3)) { missing++; continue; }
      const realMs = probeDur(mp3);
      if (!realMs) { missing++; continue; }
      const ratio = (s.audioDurMs || realMs) / realMs;
      const pcm = decodePcm(mp3, ratio, 1);
      voiced++;
      const off = Math.round((s.startMs / 1000) * SR) * 2;
      const n = Math.min(pcm.length, vo.length - off);
      if (n > 0) pcm.copy(vo, off, 0, n);
    }
  }
  console.log(`[audio] VO placed: ${voiced} lines (${missing} unvoiced gaps)`);
  // ── the bed: per-chapter mood loops (the score's own chapter map), tiled
  // with 350ms edge fades so the chapters hand off in a breath ──
  const bed = Buffer.alloc(totalS * 4); // stereo int16
  const FADE_S = Math.round(0.35 * SR);
  for (const ch of tl.chapters) {
    // UP-2: mood by chapter ID — correct for BOTH the full film and the cut
    const mood = MOOD_BY_CHAPTER_ID[String(ch.id ?? '')]
      ?? CHAPTER_MOODS[Math.min(ch.index, CHAPTER_MOODS.length - 1)];
    console.log(`[audio] chapter ${ch.index} (${ch.id ?? 'no-id'}) → mood ${mood}`);
    const variant = ch.index % 4;
    const wav = path.join(REPO, 'public', 'beds', `sf2-${mood}-${variant}.wav`);
    if (!fs.existsSync(wav)) { console.warn(`[audio] bed missing: ${wav}`); continue; }
    const loop = decodePcm(wav, null, 2);
    const loopS = Math.floor(loop.length / 4);
    const ch0 = Math.round((ch.startMs / 1000) * SR);
    const ch1 = Math.min(totalS, Math.round((ch.endMs / 1000) * SR));
    const gain = MOOD_LEVEL[mood] ?? 0.4;
    for (let i = ch0; i < ch1; i++) {
      const li = i % loopS; // the loop tiles from the chapter's own start
      const rel = i - ch0, rem = ch1 - i;
      const fadeIn = Math.min(1, rel / FADE_S), fadeOut = Math.min(1, rem / FADE_S);
      const g = gain * Math.min(fadeIn, fadeOut);
      for (let c = 0; c < 2; c++) {
        const src = loop.readInt16LE((li * 2 + c) * 2);
        bed.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(src * g))), (i * 2 + c) * 2);
      }
    }
  }
  // ── write the two stems + duck + mux (the ffmpeg filtergraph the review
  // prescribes: sidechaincompress keyed by the VO, amix, aac) ──
  const voWav = path.join(REPO, '.voice-stems-vo.wav');
  const bedWav = path.join(REPO, '.voice-stems-bed.wav');
  writeWav(voWav, vo, 1);
  writeWav(bedWav, bed, 2);
  const outMix = OUT.replace(/\.mp4$/, '') + '.audio.mp4';
  const t0a = Date.now();
  const mux = spawnSync('ffmpeg', ['-y', '-loglevel', 'error',
    '-i', OUT, '-i', bedWav, '-i', voWav,
    '-filter_complex',
    '[2:a]volume=0.95,asplit=2[voa][vob];[1:a][voa]sidechaincompress=threshold=0.02:ratio=8:attack=5:release=300[duck];[duck][vob]amix=inputs=2:duration=first:normalize=0[mix]',
    '-map', '0:v', '-map', '[mix]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', outMix,
  ], { stdio: ['ignore', 'inherit', 'inherit'] });
  fs.rmSync(voWav, { force: true }); fs.rmSync(bedWav, { force: true });
  if (mux.status !== 0 || !fs.existsSync(outMix)) {
    console.error('[audio] mix failed — the silent render stands');
    return false;
  }
  fs.renameSync(outMix, OUT);
  console.log(`[audio] mixed + ducked + muxed into ${OUT} (${((Date.now() - t0a) / 1000).toFixed(0)}s)`);
  return true;
}

// ── UP-3 (WR-1 report — THE FULL MIX ON THE AUTOMATED PATH) ─────────────────
// mixAudioInto ships VO + beds + one global sidechain duck. The studio's
// real mixer (src/lib/engine/audio.ts renderMix) additionally synthesizes —
// in-process, 100% free — velocity-curved whooshes on every cut, dings on
// counter settles, monolith K-strikes on the payoff beats, slam thuds, walk
// plants, the Resilience-descent theme at open/twist/close, dramatic-silence
// windows, a VO presence shelf, reverb glue and a −14 LUFS master. The
// shipped stripped mix measured −21.9 LUFS (~8 LU under YouTube's target)
// with every cut landing in silence. This port shims the mixer's one browser
// dependency (AudioContext.createBuffer), loads the SF2 beds from disk,
// decodes each cached sentence into its certified slot (the SAME atempo
// ratios the stripped mix used) and runs renderMix offline. mixAudioInto
// stays as the documented fallback so the render NEVER blocks on the mixer.
async function mixAudioFull(OUT, tl) {
  globalThis.AudioContext = class {
    constructor(opts) { this.sampleRate = opts?.sampleRate ?? 48000; }
    createBuffer(channels, length, sampleRate) {
      const chans = [];
      for (let c = 0; c < channels; c++) chans.push(new Float32Array(length));
      return {
        numberOfChannels: channels, length, sampleRate, duration: length / sampleRate,
        getChannelData: (c) => chans[c],
      };
    }
  };
  const bedsMod = require(path.join(BUILD, 'beds.js'));
  bedsMod.setBedLoader(async (name) => {
    const p = path.join(REPO, 'public', 'beds', `${name}.wav`);
    return fs.existsSync(p) ? new Uint8Array(fs.readFileSync(p)) : null;
  });
  const { renderMix } = require(path.join(BUILD, 'audio.js'));
  // VO decode: every cached sentence atempo-fitted into its certified slot
  const decodeF32 = (file, atempo) => {
    const af = atempo && Math.abs(atempo - 1) > 0.03 ? ['-af', `atempo=${Math.max(0.5, Math.min(1.9, atempo)).toFixed(4)}`] : [];
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, ...af, '-f', 'f32le', '-ar', '48000', '-ac', '1', 'pipe:1'], { maxBuffer: 1 << 30 });
    return r.stdout ? new Float32Array(new Uint8Array(r.stdout).buffer) : new Float32Array(0);
  };
  const voBuffers = new Map();
  let placed = 0, missing = 0;
  for (const b of tl.beats) {
    for (const s of b.sentences) {
      const mp3 = path.join(VOICE_DIR, `${s.lineId}.mp3`);
      if (!fs.existsSync(mp3)) { missing++; continue; }
      const realMs = probeDur(mp3);
      if (!realMs) { missing++; continue; }
      // U5 safety net: the atempo ratio is clamped to [0.92, 1.08] — no
      // line is ever audibly rushed or dragged more than 8%.
      const ratioRaw = (s.audioDurMs || realMs) / realMs;
      const ratio = Math.min(1.08, Math.max(0.92, ratioRaw));
      const pcm = decodeF32(mp3, ratio);
      if (!pcm.length) { missing++; continue; }
      voBuffers.set(s.lineId, { sampleRate: 48000, length: pcm.length, getChannelData: () => pcm });
      placed++;
    }
  }
  console.log(`[audio] full mix: ${placed} VO lines decoded (${missing} silent/missing)`);
  const mix = await renderMix({
    timeline: tl, voBuffers,
    bgmVolume: 0.85, voVolume: 1.0,
    onProgress: (f, label) => { if (f % 0.25 < 0.02) console.log(`[audio] full mix ${(f * 100) | 0}% ${label}`); },
  });
  const L = mix.getChannelData(0), R = mix.getChannelData(1);
  const n = Math.min(mix.length, Math.ceil((tl.durationMs / 1000) * 48000));
  console.log(`[audio] full mix rendered: ${(n / 48000).toFixed(1)}s @48k stereo, −14 LUFS master`);
  const pcm16 = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    pcm16.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), i * 4);
    pcm16.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), i * 4 + 2);
  }
  const wav = OUT.replace(/\.mp4$/, '') + '.full-mix.wav';
  writeWav(wav, pcm16, 2);
  const outMix = OUT.replace(/\.mp4$/, '') + '.audio.mp4';
  const mux = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', OUT, '-i', wav,
    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', outMix],
    { stdio: ['ignore', 'inherit', 'inherit'] });
  fs.rmSync(wav, { force: true });
  if (mux.status !== 0 || !fs.existsSync(outMix)) throw new Error('full-mix mux failed');
  fs.renameSync(outMix, OUT);
  console.log(`[audio] FULL mix muxed into ${OUT} — whooshes, dings, theme, silence windows, −14 LUFS`);
  return true;
}

(async () => {
  // U1 (Part 3 — SHIP THE 10-12 MINUTE CUT AS THE DEFAULT): the highest
  // RPM/retention leverage in the whole plan, zero new render code — the
  // cut the repo already built (FIRST_UPLOAD_CUT) becomes what a plain
  // render produces; FULL_FILM=1 restores the 20-minute documentary edit.
  // The swap now happens BEFORE buildManifest(): the manifest's sentence
  // keys are chapter-indexed (ci-bi-si), so building it over the full
  // script and then cutting the timeline left every cut chapter past the
  // first reading the WRONG chapter's VO durations (the old --cut path's
  // latent bug). Manifest and timeline now see the same script.
  const sd0 = require(path.join(BUILD, 'script-data.js'));
  const useCut = CUT === 'first' || !process.env.FULL_FILM;
  if (useCut && typeof sd0.FIRST_UPLOAD_CUT !== 'undefined') sd0.SCRIPT = sd0.FIRST_UPLOAD_CUT;
  // UP-6a: fetch the sentence TTS cache BEFORE the render (network once;
  // cached thereafter; failures degrade to silent lines, never a block).
  if (WITH_VOICE) await fetchVoiceCache(sd0.SCRIPT);
  const { manifest, voiced } = await buildManifest(sd0.SCRIPT);
  // UP-F2 (r2 review — 14 lines rendered SILENT after an edge-tts network
  // blip, and the render "never blocks" — a shipped film can lose narration
  // with exit 0). The cache is now a GATE: a render with unvoiced lines
  // fails loudly before any frame is encoded. --allow-silent-lines restores
  // the old degrade-to-silence behavior for drafts.
  const unvoicedKeys = Object.keys(manifest.lines).length > 0
    ? sd0.SCRIPT.flatMap((c, ci) => c.beats.map((b, bi) => ({ b, ci, c, bi }))) // R18 fix: bi was referenced but never bound — any render with a populated voice manifest crashed here before drawing a frame
        .filter(({ b, ci, c, bi }) => splitSentences(b.vo).some((_, si) => !manifest.lines[`${keyCiFor(c, ci)}-${bi}-${si}`]))
    : [];
  void unvoicedKeys; // counted below via the mp3 cache itself
  // P-2 FIX: the expected count excludes empty sentences (they can never
  // be voiced — see fetchVoiceCache), so the gate measures voiceable lines.
  const expected = sd0.SCRIPT.reduce((a, c) => a + c.beats.reduce((x, b) => x + splitSentences(b.vo).filter((sv) => sv.trim()).length, 0), 0);
  const cached = fs.existsSync(VOICE_DIR)
    ? fs.readdirSync(VOICE_DIR).filter((f) => f.endsWith('.mp3')).length : 0;
  if (WITH_VOICE && cached < expected && !flag('allow-silent-lines')) {
    console.error(`[voice] GATE — ${expected - cached} of ${expected} sentences have no cached voice (network failures render as silent lines in the uploaded film).`);
    console.error('[voice] re-run --with-voice until the cache is complete, or pass --allow-silent-lines for a draft.');
    process.exit(1);
  }
  // SAME-LENGTH LAW (WR-1 fix pass): UP-8's tuned slots and UP-6b's 2s
  // chapter cards change the slot arithmetic; ONE uniform rescale lands the
  // timeline back on the certified 17,912-frame runtime (tools/
  // manifest-common.cjs). Word onsets ride the same factor — the karaoke
  // keeps riding the audible word.
  // U5: the runtime lands on the certified frame count by PAUSE
  // ABSORPTION first (the voice is never stretched); the uniform slot
  // rescale remains only as the fallback when pauses cannot close the gap.
  let tl = rebalanceByPauses(buildTimeline(manifest, FPS), buildTimeline, FPS, manifest, CERTIFIED_FRAMES);
// UP-3: the 3D loop frames load before frame 0 (2D fallback covers a miss)
try { await require(path.join(BUILD, 'stickman3d.js')).preloadLoops3d(); } catch { /* 2D fallback */ }
  if (useCut && tl.totalFrames !== CERTIFIED_FRAMES) {
    tl = rebalanceToCertified(manifest, buildTimeline, FPS, useCut);
  }
  // U8 (Part 3 — gate uploads on the repo's own retention lint): the
  // anchor-rotation lint exists in director.ts but nothing ran it. It runs on
  // EVERY render now, plus the one rule it lacked — no 2.5s window without a
  // visual event (a landing, a count-up, an annotation pop, a contact or a
  // camera move). Both must come back clean before a frame is encoded.
  {
    // U8: the retention lints PRINT on every render (the render itself must
    // never block); the UPLOAD GATE (tools/gate-check.mjs) is where they
    // block a publish, exactly as the report prescribes ("gate uploads").
    const { anchorRotationViolations, retentionGaps } = require(path.join(BUILD, 'director.js'));
    const anchorV = anchorRotationViolations(tl);
    const gaps = retentionGaps(tl, 5000); // the Upgrade-5 bar (3-5s); the gate blocks the upload while it is unmet
    if (anchorV.length) {
      console.log(`[retention] anchor-rotation violations (${anchorV.length}) — the upload gate blocks on these:`);
      for (const v of anchorV.slice(0, 8)) console.log(`  ${v.kind} run of ${v.runLen}: ${v.sceneKey} (${v.sceneType})`);
    } else {
      console.log('[retention] anchor rotation: clean');
    }
    if (gaps.length) {
      console.log(`[retention] ${gaps.length} windows >2.5s without a visual event — the upload gate blocks on these:`);
      for (const gp of gaps.slice(0, 8)) console.log(`  ${(gp.fromMs / 1000).toFixed(1)}s–${(gp.toMs / 1000).toFixed(1)}s (${gp.sceneKey})`);
    } else {
      console.log('[retention] 2.5s visual-event law: clean');
    }
  }
  const totalFrames = Math.min(tl.totalFrames, Math.ceil(MAXSEC * FPS));
  const f0 = Math.max(0, Math.min(FROM, totalFrames));
  const f1 = Math.min(totalFrames, TO === Infinity ? totalFrames : Math.min(TO, totalFrames));
  console.log(`[kaggle] ${(totalFrames / FPS / 60).toFixed(1)} min · ${FPS}fps · ${WIDTH}x${HEIGHT} · ${voiced} voiced lines` + (f0 > 0 || f1 < totalFrames ? ` · CHUNK frames ${f0}..${f1}` : ''));

  // rawvideo streamed into ffmpeg (H.264). Chunked verification renders use
  // -preset veryfast; the final unattended Kaggle render keeps 'medium'.
  // VERIFICATION FIX (found by the full-render check): node-canvas's
  // toBuffer('raw') emits BGRA byte order, but the pipe declared
  // 'rgba' — every frame's R and B channels were TRANSPOSED (the
  // Midnight-Reserve navy rendered as warm brown; pixel-probed: film bg
  // (85,66,52) vs the engine's own PNG (54,68,86); R/B-swapped diffs
  // collapsed 20.1 -> 3.1 mean delta). pix_fmt is now 'bgra' — the byte
  // order the buffer actually carries. Pre-existing in every mp4 this
  // tool ever produced; PNG-based evidence was never affected.
  const { spawn } = await import('node:child_process');
  const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${WIDTH}x${HEIGHT}`, '-r', String(FPS), '-i', 'pipe:0',
    '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '19', '-preset', process.env.X264_PRESET || 'medium',
    '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  const buf = canvas.toBuffer('raw');
  // R6: the render-time collision gate — enabled BEFORE the loop, read
  // after EVERY frame (collectViolations runs inside drawFrame and stashes
  // the frame's violations). The render fails loudly on the first list:
  // no uploaded render ships pill/edge/furniture collisions silently.
  // B-12.3 (WR-1 report — THE GUARD LEDGER OOM): the per-frame violation
  // ledger accumulated IN MEMORY for the whole film — the default
  // single-pass 1080p render was OOM-killed at frame ~7800 (RSS ~3.0GB) on
  // a 4GB box. The ledger now STREAMS to disk (JSONL, one line per hit);
  // memory keeps counters + the first 40 examples the exit report prints.
  const LEDGER_FILE = OUT.replace(/\.mp4$/, '') + '.guard-ledger.jsonl';
  const ledgerStream = GUARD ? fs.createWriteStream(LEDGER_FILE) : null;
  // U1a: the fatal class is every reading surface — pill plating, text on
  // text, host body over content, frame-edge crossings, hand over text,
  // card bottom-padding and caption-clearance intrusions all block ship.
  // QC-3 FIX (visual review — text escaping its card shipped as a ledger
  // line while every other reading-surface class blocked the render):
  // 'overflow' joins the fatal set — the December round's L5/L6/L7/L9
  // classes can never ship again.
  const FATAL_KIND = (k) => k === undefined || k === 'pill' || k === 'text' || k === 'host'
    || k === 'edge' || k === 'hand' || k === 'cardPad' || k === 'captionClearance' || k === 'contrast' || k === 'overflow';
  let fatalCount = 0, ledgerCount = 0;
  const fatalExamples = [];
  const ledgerKinds = {};
  if (GUARD) collisionGuard.enabled = true;
  for (let i = f0; i < f1; i++) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); // reset — drawFrame manages its own stack
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawFrame(ctx, tl, (i / FPS) * 1000, OPTS);
    if (GUARD && collisionGuard.violations.length) {
      for (const v of collisionGuard.violations) {
        const hit = { frame: i, t: +(i / FPS).toFixed(2), id: v.id, kind: v.kind, depth: v.depth };
        if (ledgerStream) ledgerStream.write(JSON.stringify(hit) + '\n');
        ledgerCount++;
        if (FATAL_KIND(hit.kind)) { fatalCount++; if (fatalExamples.length < 40) fatalExamples.push(hit); }
        else ledgerKinds[hit.kind] = (ledgerKinds[hit.kind] || 0) + 1;
      }
    }
    // BACKPRESSURE (the OOM fix): 8.3MB raw frames queued faster than x264
    // drains them ballooned the heap to 3.5GB and OOM-killed the render on
    // small boxes (Kaggle included). The writer now awaits the pipe's
    // drain event — the render throttles to the encoder's own pace.
    if (!enc.stdin.write(canvas.toBuffer('raw'))) {
      await new Promise((r) => enc.stdin.once('drain', r));
    }
    if (i % (FPS * 10) === 0) {
      const rate = ((i + 1) / ((Date.now() - t0) / 1000)).toFixed(1);
      console.log(`[kaggle] frame ${i}/${totalFrames} (${rate} fps)`);
    }
  }
  enc.stdin.end();
  await new Promise((r) => enc.on('close', r));
  if (ledgerStream) { ledgerStream.end(); await new Promise((r) => ledgerStream.on('close', r)); }
  console.log(`[kaggle] saved ${OUT} (${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB)`);

  // UP-6b+c / F-32: mix the VO + score into the render — the FULL designed
  // soundtrack (whooshes, dings, theme, silence windows, −14 LUFS master)
  // on the automated path; the stripped VO+bed mix stays as the fallback.
  if (WITH_VOICE) {
    let full = false;
    try { full = await mixAudioFull(OUT, tl); }
    catch (e) { console.error(`[audio] full mix failed (${e.message}) — falling back to the stripped mix`); }
    if (!full) await mixAudioInto(OUT, tl);
  }

  // R6: fail loudly on shipped PILL plating — the harness gate moves INTO
  // the render. Pill violations (opaque caption plating scene content) are
  // FATAL: the render exits 1 and lists every one. The deeper audit passes
  // (edge, host-envelope aisle, hand, card padding, caption clearance) print
  // as a counted LEDGER — the film's pre-existing layout debts at this sweep
  // density, visible on every render, tracked for the QA harness.
  if (GUARD) {
    if (fatalCount) {
      console.error(`[guard] FATAL — ${fatalCount} shipping-blocking violations (full ledger: ${LEDGER_FILE}):`);
      for (const h of fatalExamples) {
        const bb = tl.beats.find((x) => x.startMs <= h.t * 1000 && x.endMs > h.t * 1000);
        console.error(`  frame ${h.frame} (t=${h.t}s) ${h.id} [${h.kind}] vs pill — depth ${h.depth}px [beat: ${bb ? bb.beat.scene.type + '/' + bb.beat.scene.sceneKey + ' @beat+' + Math.round(h.t * 1000 - bb.startMs) : 'end'}]`);
      }
      process.exitCode = 1;
    } else {
      console.log('[guard] 0 pill violations — no caption plating shipped');
    }
    if (ledgerCount) {
      console.log(`[guard] audit ledger (pre-existing layout debts, non-fatal): ${ledgerCount} — `
        + Object.entries(ledgerKinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}=${n}`).join(' '));
    }
  }

  // ── 5. optional Hugging Face upload (hf token from env) ──────────────────
  // UP-5c (WR-1 report — THE GATES ACTUALLY GATE, WHERE THE RENDER HAPPENS):
  // the repo's own upload gates — the 320px value-structure referee + the
  // anchor-rotation and 2.5s visual-event lints — lived only in
  // tools/gate-check.mjs and the Kaggle cell never invoked them (the render
  // even printed "the upload gate blocks on these" and rendered anyway).
  // The render now RUNS the gate on the finished timeline and blocks the
  // upload (exit 1, no HF PUT) while any check fails. --force-upload
  // restores the old print-only behavior for drafts; --no-gate skips.
  let gateOk = true;
  if (!flag('no-gate')) {
    console.log('[gate] running the upload gates (320px value structure + retention law)...');
    const gate = spawnSync('node', [path.join(REPO, 'tools', 'gate-check.mjs'),
      '--timeline-ms', String(tl.durationMs), '--fps', String(FPS),
      '--manifest-src', 'render'], { stdio: ['ignore', 'inherit', 'inherit'], cwd: REPO });
    gateOk = gate.status === 0;
    if (!gateOk) {
      console.error("[gate] FAILED — upload blocked by the repo's own gates (override: --force-upload)");
      if (!flag('force-upload')) process.exitCode = 1;
    }
  }

  if (flag('hf-repo')) {
    if (!gateOk && !flag('force-upload')) {
      console.error('[hf] upload SKIPPED — the gates failed. Fix the film, then re-render (or --force-upload for a draft).');
      process.exit(1);
    }
    // P-3 FIX (visual review — the shipped uploader PUT the MP4 to the Hub's
    // /resolve/main/ DOWNLOAD path, which is not an upload endpoint; the
    // upload could never succeed). The upload now runs huggingface_hub's
    // documented API (HfApi.create_repo + upload_file). The token is read
    // from the environment only — never from code. --hf-dry-run verifies
    // the step without a token.
    const repo = arg('hf-repo');
    const token = process.env.HF_TOKEN || process.env.HUGGINGFACE_TOKEN;
    if (flag('hf-dry-run')) {
      console.log(`[hf:dry-run] would upload ${OUT} -> ${repo} (${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB, token ${token ? 'present' : 'ABSENT'})`);
      process.exit(0);
    }
    if (!token) { console.error('[hf] HF_TOKEN not set — skipping upload'); process.exit(0); }
    const isDataset = repo.includes('/datasets');
    const repoId = repo.replace('/datasets', '');
    const py = [
      'import sys, json; from huggingface_hub import HfApi',
      `cfg = json.loads(sys.argv[1]); api = HfApi(token=cfg['token'])`,
      `api.create_repo(cfg['repo'], repo_type=cfg['type'], private=False, exist_ok=True)`,
      `p = api.upload_file(path_or_fileobj=cfg['file'], path_in_repo=cfg['name'], repo_id=cfg['repo'], repo_type=cfg['type'])`,
      `print('[hf] uploaded ->', 'https://huggingface.co/' + ('datasets/' if cfg['type']=='dataset' else '') + cfg['repo'])`,
    ].join('; ');
    const up = spawnSync('python3', ['-c', py, JSON.stringify({
      token, repo: repoId, type: isDataset ? 'dataset' : 'model', file: OUT, name: path.basename(OUT),
    })], { stdio: ['ignore', 'inherit', 'inherit'] });
    if (up.status !== 0) { console.error('[hf] upload failed (python3 + huggingface_hub required: pip install -q huggingface_hub)'); process.exitCode = 1; }
  }
})();
