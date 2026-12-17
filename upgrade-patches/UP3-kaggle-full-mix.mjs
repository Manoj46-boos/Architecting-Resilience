#!/usr/bin/env node
/**
 * UP-3 — THE FULL BROWSER-QUALITY MIX ON THE KAGGLE PATH (High impact)
 *
 * WHAT IS MISSING TODAY (verified in the shipped render):
 *   The automated path's mixAudioInto() (tools/render-kaggle.mjs) mixes ONLY:
 *     voiceover + per-chapter SF2 beds + one global sidechaincompress.
 *   The studio's real mixer — src/lib/engine/audio.ts renderMix() — additionally
 *   produces, all synthesized in-process (100% free, 100% monetizable):
 *     • velocity-curved whooshes on every hard cut (chapter cuts loudest)
 *     • confirmation dings on counter settles, card pops on stat-card arrivals
 *     • monolith K-strikes on the payoff beats (c1-distinction, c3-at1, c5-ltv, c6-signature)
 *     • walk plants under host entrances, pen ticks on chart completions
 *     • slam thuds under bigText statement cuts
 *     • the SHOW THEME (76 BPM D-minor "Resilience descent") at the cold open,
 *       after the payoff silence window, and at the end screen + resolving coda
 *     • dropOut dramatic-silence windows with the K-motif landing on the payoff
 *     • VO presence shelf, Schroeder reverb glue, master glue, -14 LUFS normalize,
 *       true-peak guard  — the mix ships at YouTube's loudness target.
 *   None of it is in the file your pipeline uploads.
 *
 * WHAT THIS SCRIPT DOES
 *   1. compiles the engine + audio.ts with tsc (same compiler the render uses)
 *   2. shims the one browser API renderMix needs (AudioContext.createBuffer)
 *   3. sets the bed loader to read public/beds/*.wav from disk
 *   4. decodes each cached sentence mp3 via ffmpeg, time-stretched with atempo
 *      into its estimated slot (the SAME-LENGTH law — the certified timeline
 *      and layouts are untouched, exactly like the current mix)
 *   5. runs the full renderMix() and writes a 48 kHz 16-bit WAV
 *   6. muxes it into the rendered film (-c:v copy, AAC 192k)
 *
 * RUN (repo root, after the video render finished):
 *   node upgrade-patches/UP3-kaggle-full-mix.mjs --in render-out/film-cut-1080p.mp4 --out film-final.mp4
 * Optional: --bgm 0.85 --vo 1.0 (defaults; the studio's band).
 * Kaggle-safe: node, ffmpeg, the repo's own DSP. No network, no licensed assets.
 */
import path from 'node:path';
import fs from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(REPO, '.render-check-build');

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const IN = arg('in', 'film.mp4');
const OUT = arg('out', IN.replace(/\.mp4$/, '') + '.full-mix.mp4');
const BGM = Number(arg('bgm', 0.85));
const VO = Number(arg('vo', 1.0));

// ── 1. compile engine + audio (idempotent: tsc is fast, this is safe to re-run) ──
const engineSrcs = [
  'theme', 'easing', 'effects', 'stickman', 'stickman-v2', 'charts', 'textfx',
  'collision', 'scene-context', 'scene-props', 'scenes-host', 'scenes-data', 'scenes-text',
  'scenes-wealth', 'scenes-wealth-2', 'scenes-wealth-3',
  'analytics', 'script-data', 'timeline', 'director', 'score', 'beds', 'audio',
].map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts')).filter(fs.existsSync);
console.log('[UP3] compiling engine + audio…');
execSync(['node_modules/.bin/tsc', ...engineSrcs, '--outDir', BUILD, '--module', 'commonjs',
  '--moduleResolution', 'node', '--target', 'es2022', '--skipLibCheck',
  '--esModuleInterop', '--resolveJsonModule'].join(' '), { stdio: 'inherit', cwd: REPO });

// ── 2. the AudioContext shim (renderMix only calls createBuffer) ──────────────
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

// ── 3. beds from disk; script/timeline on the CUT (same swap the render does) ──
const beds = require(path.join(BUILD, 'beds.js'));
beds.setBedLoader(async (name) => {
  const p = path.join(REPO, 'public', 'beds', `${name}.wav`);
  return fs.existsSync(p) ? new Uint8Array(fs.readFileSync(p)) : null;
});

const sd = require(path.join(BUILD, 'script-data.js'));
if (!process.env.FULL_FILM && typeof sd.FIRST_UPLOAD_CUT !== 'undefined') sd.SCRIPT = sd.FIRST_UPLOAD_CUT;
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { renderMix } = require(path.join(BUILD, 'audio.js'));

const VOICE_DIR = path.join(REPO, 'voice-cache');
const estWords = (text) => {
  const words = text.split(/\s+/).filter(Boolean);
  const out = []; let t = 0;
  for (const w of words) { const d = Math.min(650, 180 + w.length * 38); out.push({ t: Math.round(t), d: Math.round(d), w }); t += d + 45; }
  return { words: out, durMs: Math.round(t) };
};
const manifest = { lines: {} };
for (let ci = 0; ci < sd.SCRIPT.length; ci++)
  for (let bi = 0; bi < sd.SCRIPT[ci].beats.length; bi++) {
    const beat = sd.SCRIPT[ci].beats[bi];
    const sents = splitSentences(beat.vo);
    for (let si = 0; si < sents.length; si++) {
      const key = `${ci}-${bi}-${si}`;
      let words, durMs;
      const side = path.join(VOICE_DIR, `${key}.json`);
      if (fs.existsSync(side)) {
        const j = JSON.parse(fs.readFileSync(side, 'utf8'));
        if (j && Array.isArray(j.words) && j.words.length && j.durationMs > 0) {
          durMs = estWords(sents[si]).durMs;
          const realMs = j.durationMs < 50 ? Math.round(j.durationMs * 1000) : j.durationMs; // UP-1 units
          const k = durMs / realMs;
          words = j.words.map((w) => ({ t: Math.round(w.t * k), d: Math.round(w.d * k), w: w.w }));
        }
      }
      if (!words) { const e = sents[si] ? estWords(sents[si]) : { words: [], durMs: 600 }; words = e.words; durMs = e.durMs; }
      manifest.lines[key] = { key, durationMs: durMs, words };
    }
  }
const tl = buildTimeline(manifest, 30);
console.log(`[UP3] timeline: ${(tl.durationMs / 1000 / 60).toFixed(2)} min · ${tl.cutTimes.length} cuts · ${tl.silenceWindows.length} silence windows`);

// ── 4. VO decode (ffmpeg → f32le, atempo-stretched into the estimated slot) ───
const probeDur = (file) => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]);
  return Number(String(r.stdout ?? '').trim()) * 1000;
};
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
    const pcm = decodeF32(mp3, (s.audioDurMs || realMs) / realMs);
    if (!pcm.length) { missing++; continue; }
    voBuffers.set(s.lineId, { sampleRate: 48000, length: pcm.length, getChannelData: () => pcm });
    placed++;
  }
}
console.log(`[UP3] VO decoded: ${placed} lines (${missing} silent/missing)`);

// ── 5. the full mix ───────────────────────────────────────────────────────────
const mix = await renderMix({
  timeline: tl, voBuffers,
  bgmVolume: BGM, voVolume: VO,
  onProgress: (f, label) => { if (f % 0.25 < 0.02) console.log(`[UP3] ${(f * 100) | 0}% ${label}`); },
});
const L = mix.getChannelData(0), R = mix.getChannelData(1);
const n = mix.length;
console.log(`[UP3] mix rendered: ${(n / 48000).toFixed(1)}s @48k stereo, LUFS-mastered`);

// ── 6. write WAV + mux ────────────────────────────────────────────────────────
const pcm16 = Buffer.alloc(n * 4);
for (let i = 0; i < n; i++) {
  pcm16.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), i * 4);
  pcm16.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), i * 4 + 2);
}
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm16.length, 4); hdr.write('WAVE', 8);
hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22);
hdr.writeUInt32LE(48000, 24); hdr.writeUInt32LE(48000 * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34);
hdr.write('data', 36); hdr.writeUInt32LE(pcm16.length, 40);
const wav = path.join(REPO, '.up3-mix.wav');
fs.writeFileSync(wav, Buffer.concat([hdr, pcm16]));

const mux = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', IN, '-i', wav,
  '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', OUT],
  { stdio: 'inherit' });
fs.rmSync(wav, { force: true });
if (mux.status !== 0) { console.error('[UP3] mux failed'); process.exit(1); }
console.log(`[UP3] DONE → ${OUT}`);
console.log('[UP3] The film now ships the full designed soundtrack: SFX on every cut and data');
console.log('      landing, the Resilience-descent theme at open/twist/close, silence windows,');
console.log('      and a -14 LUFS master (YouTube\'s loudness target).');
