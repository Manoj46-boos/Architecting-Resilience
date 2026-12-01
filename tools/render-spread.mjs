import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { createCanvas, registerFont } from 'canvas';

const require = createRequire(import.meta.url);
const REPO = '/home/z/my-project/Architecting-Resilience';
const BUILD = path.join(REPO, '.render-check-build');
const OUT = '/home/z/my-project/download/render-frames';

for (const [f, family, weight] of [
  ['Inter-400.ttf', 'Inter', 400], ['Inter-600.ttf', 'Inter', 600], ['Inter-700.ttf', 'Inter', 700],
  ['Fraunces-400.ttf', 'Fraunces', 400], ['Fraunces-600.ttf', 'Fraunces', 600], ['Fraunces-700.ttf', 'Fraunces', 700],
]) {
  registerFont(path.join(REPO, 'public', 'fonts', f), { family, weight: String(weight) });
}
globalThis.document = { createElement: () => createCanvas(192, 192) };
globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };

const { SCRIPT } = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));
const { drawThumbnail } = require(path.join(BUILD, 'thumbnail.js'));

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
      const { words, durMs } = text ? estWords(text) : { words: [], durMs: 600 };
      manifest.lines[`${ci}-${bi}-${si}`] = { key: `s-${ci}-${bi}-${si}`, durationMs: durMs, words };
    });
  });
});
const tl = buildTimeline(manifest, 30);
const OPTS = {
  captions: 'karaoke', channelName: 'The Data Desk',
  nextVideoTitle: 'The 7 Companies That ARE the Market',
  watermark: true, progressBar: true,
};
console.log('timeline minutes:', (tl.durationMs / 60000).toFixed(2));
console.log('chapters:', tl.chapters.length, 'beats:', tl.beats.length);

const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';

const typeCount = {};
for (const b of tl.beats) {
  typeCount[b.beat.scene.type] = (typeCount[b.beat.scene.type] || 0) + 1;
}
console.log('scene type counts:', JSON.stringify(typeCount));

const fracs = [0.35, 0.75];
const seen = new Set();
for (const b of tl.beats) {
  const type = b.beat.scene.type;
  if (seen.has(type)) continue;
  seen.add(type);
  for (let fi = 0; fi < fracs.length; fi++) {
    const t = b.startMs + (b.endMs - b.startMs) * fracs[fi];
    drawFrame(ctx, tl, t, OPTS);
    const p = path.join(OUT, `${type}-${fi === 0 ? 'early' : 'late'}.png`);
    fs.writeFileSync(p, canvas.toBuffer('image/png'));
    console.log('saved', path.basename(p));
  }
}
const c = createCanvas(1280, 720);
drawThumbnail(c.getContext('2d'), 1280, 720, 0);
fs.writeFileSync(path.join(OUT, 'thumbnail-v0.png'), c.toBuffer('image/png'));
console.log('saved thumbnail-v0.png');
