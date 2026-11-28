/**
 * WR preview sheet — renders representative frames of EVERY scene in the
 * new film and packs them into contact sheets for visual QA.
 */
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createCanvas, registerFont } from 'canvas';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(REPO, '.render-check-build');
const OUT = path.join(REPO, 'preview');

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
  const out = [];
  let t = 0;
  for (const w of words) {
    const d = Math.min(650, 180 + w.length * 38);
    out.push({ t: Math.round(t), d: Math.round(d), w });
    t += d + 45;
  }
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
console.log(`timeline: ${(tl.durationMs / 60000).toFixed(1)} min, ${tl.beats.length} beats, ${tl.chapters.length} chapters`);

// pick: one late frame per sceneKey (the scene fully arrived)
const picks = [];
const seen = new Set();
for (const b of tl.beats) {
  const key = b.beat.scene.sceneKey;
  if (seen.has(key)) continue;
  seen.add(key);
  picks.push({ key, type: b.beat.scene.type, t: b.startMs + (b.endMs - b.startMs) * 0.78 });
}
// a chapter card frame (start of ch2 + 400ms)
if (tl.chapterCards.length) picks.push({ key: 'CHAPTER-CARD', type: 'card', t: tl.chapterCards[1].startMs + 420 });

const OPTS = {
  captions: 'karaoke', channelName: 'The Data Desk',
  nextVideoTitle: 'Why Does Everyone Feel Broke When the Stock Market Is at Record Highs?',
  watermark: true, progressBar: true,
};
const canvas = createCanvas(1920, 1080);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';

// render all picks
const frames = [];
for (const p of picks) {
  ctx.clearRect(0, 0, 1920, 1080);
  try {
    drawFrame(ctx, tl, p.t, OPTS);
  } catch (e) {
    console.error(`!! ${p.key}: ${e.message}`);
  }
  // snapshot at half res
  const snap = createCanvas(960, 540);
  const sctx = snap.getContext('2d');
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(canvas, 0, 0, 960, 540);
  frames.push({ key: p.key, snap });
}
console.log(`rendered ${frames.length} scene frames`);

// contact sheets of 6 (2 cols x 3 rows)
const perSheet = 6;
const sheets = Math.ceil(frames.length / perSheet);
for (let s = 0; s < sheets; s++) {
  const batch = frames.slice(s * perSheet, (s + 1) * perSheet);
  const sheet = createCanvas(960 * 2 + 36, 540 * 3 + 40 * 3 + 16);
  const c = sheet.getContext('2d');
  c.fillStyle = '#05080F';
  c.fillRect(0, 0, sheet.width, sheet.height);
  batch.forEach((f, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 12 + col * (960 + 12);
    const y = 12 + row * (540 + 40 + 12);
    c.drawImage(f.snap, x, y);
    c.fillStyle = '#E9CB82';
    c.font = '600 20px Inter';
    c.fillText(`${s * perSheet + i + 1} · ${f.key}`, x + 8, y + 540 + 26);
  });
  const p = path.join(OUT, `sheet-${s + 1}.png`);
  fs.writeFileSync(p, sheet.toBuffer('image/png'));
  console.log('saved', p);
}
