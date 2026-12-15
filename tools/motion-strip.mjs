#!/usr/bin/env node
/**
 * motion-strip.mjs — renders N consecutive frames across a time span of one
 * beat (or an absolute time window) and packs them into one contact strip for
 * motion QC. Frames are evenly spaced across [t0, t0+span].
 *
 *   node scripts/motion_strip.mjs --scene host --nth 0 --frac 0.2 --span 2600 --count 8 --out /tmp/motion/host.png
 *   node scripts/motion_strip.mjs --at 65000 --span 1200 --count 6 --out /tmp/motion/cut.png
 */
import path from 'node:path';
import fs from 'node:fs';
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
      manifest.lines[`${ci}-${bi}-${si}`] = { key: `s-${ci}-${bi}-${si}`, durationMs: durMs, words };
    });
  });
});
const tl = buildTimeline(manifest, 30);
const OPTS = { captions: 'karaoke', channelName: 'The Architect', nextVideoTitle: 'Why Does Everyone Feel Broke When the Stock Market Is at Record Highs?', watermark: true, progressBar: true };

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const COUNT = Number(arg('count', 8));
const SPAN = Number(arg('span', 2400));
const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';

// find the time window
let t0;
if (process.argv.includes('--at')) {
  t0 = Number(arg('at', 0));
} else {
  const type = arg('scene', 'host');
  const nth = Number(arg('nth', 0));
  const frac = Number(arg('frac', 0.2));
  const hits = tl.beats.filter((b) => b.beat.scene.type === type);
  const b = hits[Math.min(nth, hits.length - 1)];
  if (!b) { console.error(`no beat of type ${type}`); process.exit(1); }
  t0 = b.startMs + (b.endMs - b.startMs) * frac;
  console.log(`beat ${b.beat.scene.sceneKey}: ${Math.round(b.startMs)}ms..${Math.round(b.endMs)}ms (dur ${Math.round((b.endMs - b.startMs) / 100) / 10}s), window t0=${Math.round(t0)}ms`);
}

const tileW = 480, tileH = 270;
const cols = 4;
const rows = Math.ceil(COUNT / cols);
const sheet = createCanvas(cols * tileW + (cols + 1) * 8, rows * (tileH + 42) + 8);
const sc = sheet.getContext('2d');
sc.fillStyle = '#05080F';
sc.fillRect(0, 0, sheet.width, sheet.height);

for (let i = 0; i < COUNT; i++) {
  const t = t0 + (SPAN * i) / Math.max(1, COUNT - 1);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  drawFrame(ctx, tl, t, OPTS);
  const col = i % cols, row = Math.floor(i / cols);
  const x = 8 + col * (tileW + 8);
  const y = 8 + row * (tileH + 42);
  sc.drawImage(canvas, x, y, tileW, tileH);
  sc.fillStyle = '#E9CB82';
  sc.font = '600 18px Inter';
  sc.fillText(`t=${(t / 1000).toFixed(2)}s (+${Math.round((t - t0))}ms)`, x + 6, y + tileH + 24);
}
const out = arg('out', '/tmp/motion/strip.png');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, sheet.toBuffer('image/png'));
console.log(`saved ${out} (${COUNT} frames over ${SPAN}ms from t0=${Math.round(t0)}ms)`);
