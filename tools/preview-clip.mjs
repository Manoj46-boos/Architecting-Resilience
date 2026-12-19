/**
 * WR — the "few seconds" render: two MP4 clips (the cold open and the
 * LTV payoff) straight from the engine, for the premium/different
 * judgment before pushing.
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
const { keyCiFor } = require(new URL('./manifest-common.cjs', import.meta.url).pathname);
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
      manifest.lines[`${keyCiFor(chapter, ci)}-${bi}-${si}`] = { key: `s-${ci}-${bi}-${si}`, durationMs: durMs, words }; // U7: stable VO namespace
    });
  });
});
const tl = buildTimeline(manifest, 30);
const OPTS = {
  captions: 'karaoke', channelName: 'The Data Desk',
  nextVideoTitle: 'Why Does Everyone Feel Broke When the Stock Market Is at Record Highs?',
  watermark: true, progressBar: true,
};

const clips = [
  // [name, startSceneKey, seconds]
  ['coldopen', 'c1-portfolio', 8],
  ['ltv', 'c5-ltv', 9],
  ['stress', 'c6-stress', 8],
];

const canvas = createCanvas(1920, 1080);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';

for (const [name, key, secs] of clips) {
  const beat = tl.beats.find((b) => b.beat.scene.sceneKey === key);
  if (!beat) { console.error('no beat for', key); continue; }
  const dir = path.join(OUT, `clip-${name}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const frames = Math.round(secs * 30);
  for (let f = 0; f < frames; f++) {
    const t = beat.startMs + (f / 30) * 1000;
    drawFrame(ctx, tl, t, OPTS);
    fs.writeFileSync(path.join(dir, `f${String(f).padStart(4, '0')}.png`), canvas.toBuffer('image/png'));
  }
  const mp4 = path.join(OUT, `clip-${name}.mp4`);
  execSync([
    'ffmpeg -y -framerate 30 -i', path.join(dir, 'f%04d.png'),
    '-c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart', mp4,
  ].join(' '), { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`saved ${mp4} (${secs}s)`);
}
