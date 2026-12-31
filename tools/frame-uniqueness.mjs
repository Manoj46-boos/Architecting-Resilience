#!/usr/bin/env node
/**
 * frame-uniqueness.mjs — the frame-repetition metric (the December user
 * report: "60-80% of the frames are completely repetitive").
 *
 * Samples the film once per second (the clock a viewer experiences), downsamples
 * each frame to 320x180 and measures the mean absolute per-channel difference
 * between consecutive samples. A pair whose diff is below --threshold is a
 * "near-static second": nothing a viewer would notice changed.
 *
 * Usage:
 *   node tools/frame-uniqueness.mjs --threshold 2.0 [--json out.json] [--step 1000]
 * Prints one line per near-static window and a summary. Exit 0 unless --gate.
 */
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createCanvas, registerFont } from 'canvas';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(REPO, '.render-check-build');
const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const STEP = Number(arg('step', 1000));
const THRESHOLD = Number(arg('threshold', 2.0));
const JSON_OUT = arg('json', null);

if (!fs.existsSync(path.join(BUILD, 'director.js'))) {
  const files = ['theme', 'easing', 'effects', 'stickman', 'stickman-v2', 'charts', 'textfx', 'collision',
    'scene-context', 'scene-props', 'scenes-host', 'scenes-data', 'scenes-text', 'scenes-wealth',
    'scenes-wealth-2', 'scenes-wealth-3', 'analytics', 'script-data', 'timeline', 'director', 'shorts']
    .map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts')).filter(fs.existsSync);
  execSync(['node_modules/.bin/tsc', ...files, '--outDir', BUILD, '--module', 'commonjs', '--moduleResolution', 'node',
    '--target', 'es2022', '--skipLibCheck', '--esModuleInterop', '--resolveJsonModule'].join(' '), { stdio: 'inherit', cwd: REPO });
}
for (const [f, family, weight] of [
  ['Inter-400.ttf', 'Inter', 400], ['Inter-600.ttf', 'Inter', 600], ['Inter-700.ttf', 'Inter', 700],
  ['Fraunces-400.ttf', 'Fraunces', 400], ['Fraunces-600.ttf', 'Fraunces', 600], ['Fraunces-700.ttf', 'Fraunces', 700],
]) registerFont(path.join(REPO, 'public', 'fonts', f), { family, weight: String(weight) });
globalThis.document = { createElement: () => createCanvas(192, 192) };
globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };

const { SCRIPT } = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));
const { keyCiFor, estWords } = require(path.join(REPO, 'tools', 'manifest-common.cjs'));

const manifest = { lines: {} };
SCRIPT.forEach((chapter, ci) => chapter.beats.forEach((beat, bi) => {
  splitSentences(beat.vo).forEach((text, si) => {
    if (!text.trim()) return;
    const { words, durMs } = estWords(text);
    manifest.lines[`${keyCiFor(chapter, ci)}-${bi}-${si}`] = { key: `${ci}-${bi}-${si}`, durationMs: durMs, words };
  });
}));
const tl = buildTimeline(manifest, 30);
const OPTS = { captions: 'karaoke', channelName: 'The Architect', nextVideoTitle: 'The 7 Companies That ARE the Market', watermark: true, progressBar: true };

const W = 320, H = 180;
const GB = 16, GBX = 16, GBY = 9; // perceptual hash: 16x9 block means, quantized
const canvas = createCanvas(1920, 1080);
const ctx = canvas.getContext('2d');
const small = createCanvas(W, H);
const sctx = small.getContext('2d');

/** block-mean signature: luminance of each of 16x9 tiles, quantized to 12 steps */
function signature(data) {
  // two sensitivities: the coarse 12-level read (coarseSig) sees only
  // large tonal shifts; the fine 64-level read (fineSig) sees an element
  // landing (a plate, a chip, a wave) even when it is dark-on-dark.
  const sig = new Uint8Array(GBX * GBY), fine = new Uint8Array(GBX * GBY * 2);
  const bw = W / GBX, bh = H / GBY;
  for (let by = 0; by < GBY; by++) {
    if (by * (H / GBY) >= 140) continue; // MASK: the caption band (design y>=840) — the karaoke changes every word but is not a composition event
    for (let bx = 0; bx < GBX; bx++) {
      let sum = 0, rSum = 0, bSum = 0, n = 0;
      const x0 = Math.floor(bx * bw), y0 = Math.floor(by * bh);
      for (let y = y0; y < y0 + bh && y < H; y += 2) {
        for (let x = x0; x < x0 + bw && x < W; x += 2) {
          const i = (y * W + x) * 4;
          sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
          rSum += data[i]; bSum += data[i + 2];
          n++;
        }
      }
      const m = sum / Math.max(1, n);
      sig[by * GBX + bx] = Math.min(11, Math.floor(m / 21));
      fine[by * GBX + bx] = Math.min(63, Math.floor(m / 4));
      // chroma: the film's arrivals are GOLD on navy — near-identical
      // luminance, strongly different R-B. A block's yellow-ness is part
      // of what a viewer sees, so the hash carries it.
      fine[by * GBX + bx + GBX * GBY] = Math.max(0, Math.min(63, 31 + Math.floor((rSum / Math.max(1, n) - bSum / Math.max(1, n)) / 2)));
    }
  }
  return { sig, fine };
}
function hamming(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1) d++; // 1-quantum jitter tolerated
  return d;
}
function hammingFine(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 2) d++; // 2 quanta (8 luminance) jitter tolerated
  return d;
}

let prevSig = null;
let pairs = 0, repeatPairs = 0, finePairs = 0, fineRepeat = 0;
const windows = [];
let runStart = null, runLast = null;
for (let t = 250; t < tl.durationMs - 250; t += STEP) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 1920, 1080);
  drawFrame(ctx, tl, t, OPTS);
  sctx.imageSmoothingQuality = 'high';
  sctx.clearRect(0, 0, W, H);
  sctx.drawImage(canvas, 0, 0, W, H);
  const cur = signature(sctx.getImageData(0, 0, W, H).data);
  if (prevSig) {
    const d = hamming(prevSig.sig, cur.sig);
    const dF = hammingFine(prevSig.fine, cur.fine);
    pairs++; finePairs++;
    const isRepeat = d <= 2; // ≤2 of 144 blocks changed → the same composition
    const isRepeatF = dF <= 3;
    if (isRepeat) repeatPairs++;
    if (isRepeatF) fineRepeat++;
    if (isRepeat && runStart === null) runStart = t - STEP;
    if (!isRepeat && runStart !== null) { windows.push({ fromMs: runStart, toMs: t, lenMs: t - runStart }); runStart = null; }
    runLast = t;
  }
  prevSig = cur;
}
if (runStart !== null) windows.push({ fromMs: runStart, toMs: runLast + STEP, lenMs: runLast + STEP - runStart });
const pct = pairs ? (100 * repeatPairs / pairs) : 0;
const pctF = finePairs ? (100 * fineRepeat / finePairs) : 0;
console.log(`\n[uniqueness] ${pairs} second-steps sampled · composition-hash (16x9 blocks, Δ≤2 = repeat)`);
console.log(`  repeat seconds (coarse): ${repeatPairs}/${pairs} (${pct.toFixed(1)}%)`);
console.log(`  repeat seconds (fine, sees element landings): ${fineRepeat}/${finePairs} (${pctF.toFixed(1)}%)`);
const long = windows.filter((x) => x.lenMs >= 5000).sort((a, b) => b.lenMs - a.lenMs).slice(0, 14);
for (const w of long) {
  console.log(`  same-composition run ${(w.fromMs / 1000).toFixed(0)}s–${(w.toMs / 1000).toFixed(0)}s (${(w.lenMs / 1000).toFixed(0)}s)`);
}
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ pairs, repeatPairs, pct, fineRepeat, pctF, step: STEP, windows }, null, 1));
if (arg('gate')) { console.log(pct <= 30 ? '[uniqueness] gate PASS (<=30% repeat seconds)' : `[uniqueness] gate FAIL (${pct.toFixed(1)}% > 30%)`); process.exit(pct <= 30 ? 0 : 1); }
