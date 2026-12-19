#!/usr/bin/env node
/**
 * review-clip.mjs — render a short clip of one beat (by sceneKey) straight to
 * MP4 via ffmpeg rawvideo pipe. Used for before/after evidence clips.
 *
 *   node tools/review-clip.mjs --key c5-buckets --frac 0.25 --span 9000 --out /tmp/clips/before-c5-buckets.mp4
 *   node tools/review-clip.mjs --type host --nth 0 --frac 0.2 --span 8000 --out /tmp/clips/host.mp4
 */
import path from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { createCanvas, registerFont } from 'canvas';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(REPO, '.render-check-build');

for (const [f, family, weight] of [
  ['Inter-400.ttf', 'Inter', 400], ['Inter-600.ttf', 'Inter', 600], ['Inter-700.ttf', 'Inter', 700],
  ['Fraunces-400.ttf', 'Fraunces', 400], ['Fraunces-600.ttf', 'Fraunces', 600], ['Fraunces-700.ttf', 'Fraunces', 700],
]) registerFont(path.join(REPO, 'public', 'fonts', f), { family, weight: String(weight) });
globalThis.document = { createElement: () => createCanvas(192, 192) };
globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };

const { SCRIPT } = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { keyCiFor } = require(new URL('./manifest-common.cjs', import.meta.url).pathname);
const { drawFrame } = require(path.join(BUILD, 'director.js'));

function estWords(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const out = []; let t = 0;
  for (const w of words) { const d = Math.min(650, 180 + w.length * 38); out.push({ t: Math.round(t), d: Math.round(d), w }); t += d + 45; }
  return { words: out, durMs: Math.round(t) };
}
const manifest = { lines: {} };
SCRIPT.forEach((chapter, ci) => {
  chapter.beats.forEach((beat, bi) => {
    splitSentences(beat.vo).forEach((text, si) => {
      const { words, durMs } = estWords(text);
      manifest.lines[`${keyCiFor(chapter, ci)}-${bi}-${si}`] = { key: `s-${ci}-${bi}-${si}`, durationMs: durMs, words }; // U7: stable VO namespace
    });
  });
});
const tl = buildTimeline(manifest, 30);
const OPTS = { captions: 'karaoke', channelName: 'The Architect', nextVideoTitle: 'Why Does Everyone Feel Broke When the Stock Market Is at Record Highs?', watermark: true, progressBar: true };

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const KEY = arg('key', null);
const TYPE = arg('type', null);
const NTH = Number(arg('nth', 0));
const FRAC = Number(arg('frac', 0.3));
const SPAN = Number(arg('span', 9000));
const OUT = arg('out', '/tmp/clips/clip.mp4');
const FPS = 30;

let beat;
if (KEY) {
  beat = tl.beats.find((b) => b.beat.scene.sceneKey === KEY);
} else {
  const type = TYPE || 'host';
  const hits = tl.beats.filter((b) => b.beat.scene.type === type);
  beat = hits[Math.min(NTH, hits.length - 1)];
}
if (!beat) { console.error(`no beat for ${KEY || TYPE}`); process.exit(1); }
const t0 = beat.startMs + (beat.endMs - beat.startMs) * FRAC;
const dur = Math.min(SPAN, beat.endMs - t0 + 1500);
console.log(`clip: ${beat.beat.scene.sceneKey} t0=${Math.round(t0)}ms dur=${Math.round(dur)}ms (${beat.beat.scene.type})`);

const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';
fs.mkdirSync(path.dirname(OUT), { recursive: true });

const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra',
  '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0', '-vf', 'format=yuv420p',
  '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-movflags', '+faststart', OUT],
  { stdio: ['pipe', 'inherit', 'inherit'] });

const frames = Math.floor((dur / 1000) * FPS);
const t0wall = Date.now();
for (let i = 0; i < frames; i++) {
  const t = t0 + (i / FPS) * 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  drawFrame(ctx, tl, t, OPTS);
  if (!enc.stdin.write(canvas.toBuffer('raw'))) await new Promise((r) => enc.stdin.once('drain', r));
}
enc.stdin.end();
await new Promise((r) => enc.on('close', r));
console.log(`saved ${OUT} (${frames} frames, ${((Date.now() - t0wall) / 1000).toFixed(0)}s wall)`);
