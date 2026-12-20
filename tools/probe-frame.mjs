/** Probe one timestamp (or beat key) with the collision guard on and print violations. */
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createCanvas, registerFont } from 'canvas';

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
const { keyCiFor } = require(path.join(REPO, 'tools', 'manifest-common.cjs'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));
const { collisionGuard, resetGuard } = require(path.join(BUILD, 'collision.js'));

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
      manifest.lines[`${keyCiFor(chapter, ci)}-${bi}-${si}`] = { key: `s-${ci}-${bi}-${si}`, durationMs: durMs, words };
    });
  });
});
const tl = buildTimeline(manifest, 30);
const OPTS = {
  captions: 'karaoke', channelName: 'The Architect',
  nextVideoTitle: 'The 7 Companies That ARE the Market',
  watermark: true, progressBar: true,
};
const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';

const tArg = Number(process.argv[2] || '0') * 1000;
const draw = process.argv[3] === 'draw';
collisionGuard.enabled = true;
resetGuard(`t=${tArg}ms`);
ctx.clearRect(0, 0, W, H);
drawFrame(ctx, tl, tArg, OPTS);
const vs = collisionGuard.violations;
console.log(`t=${(tArg / 1000).toFixed(2)}s  violations: ${vs.length}`);
for (const v of vs) {
  console.log(`  [${v.kind}] ${v.id}  depth ${v.depth}px  rect(${Math.round(v.rect.x)},${Math.round(v.rect.y)},${Math.round(v.rect.w)}x${Math.round(v.rect.h)}) vs (${Math.round(v.pill.x)},${Math.round(v.pill.y)},${Math.round(v.pill.w)}x${Math.round(v.pill.h)})`);
}
if (draw) {
  fs.mkdirSync('/home/z/my-project/download/review-evidence', { recursive: true });
  fs.writeFileSync(`/home/z/my-project/download/review-evidence/probe-${Math.round(tArg / 100) / 10}.png`, canvas.toBuffer('image/png'));
  console.log('frame saved');
}
