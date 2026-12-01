#!/usr/bin/env node
/**
 * Evidence renderer — BEFORE/AFTER pair frames for every flaw/upgrade check.
 * Renders exact frames (scene first-beats at 35%/75% through-beat + custom
 * timestamps) from the compiled engine to download/evidence/<mode>/.
 * Usage: node tools/render-evidence2.mjs before|after
 */
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createCanvas, registerFont } from 'canvas';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BUILD = path.join(REPO, '.render-check-build');
const MODE = process.argv[2] === 'after' ? 'after' : 'before';
const OUT = `/home/z/my-project/download/evidence/${MODE}`;
fs.mkdirSync(OUT, { recursive: true });

// compile the engine fresh every run (same list render-kaggle uses)
fs.rmSync(BUILD, { recursive: true, force: true });
const files = [
  'theme', 'easing', 'effects', 'stickman', 'stickman-v2', 'charts', 'textfx',
  'collision', 'scene-context', 'scene-props', 'scenes-host', 'scenes-data', 'scenes-text',
  'scenes-wealth', 'scenes-wealth-2', 'scenes-wealth-3',
  'analytics', 'script-data', 'timeline', 'director', 'thumbnail', 'shorts',
].map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts')).filter(fs.existsSync);
execSync(
  ['node_modules/.bin/tsc', ...files, '--outDir', BUILD, '--module', 'commonjs',
   '--moduleResolution', 'node', '--target', 'es2022', '--skipLibCheck',
   '--esModuleInterop', '--resolveJsonModule'].join(' '),
  { stdio: 'inherit', cwd: REPO });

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
const { drawThumbnail } = require(path.join(BUILD, 'thumbnail.js'));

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

const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';

function snap(name, t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.scale(1, 1);
  drawFrame(ctx, tl, t, OPTS);
  ctx.restore();
  fs.writeFileSync(path.join(OUT, `${name}.png`), canvas.toBuffer('image/png'));
}

// 1. every scene TYPE: first beat at 35% and 75% through-beat
const seen = new Set();
for (const b of tl.beats) {
  const type = b.beat.scene.type;
  if (seen.has(type)) continue;
  seen.add(type);
  const t35 = b.startMs + (b.endMs - b.startMs) * 0.35;
  const t75 = b.startMs + (b.endMs - b.startMs) * 0.75;
  snap(`${type}-early`, Math.round(t35));
  snap(`${type}-late`, Math.round(t75));
}

// 2. the cold open hook timeline (S7/R3): 0.3 / 1.2 / 2.6 / 2.9 / 5 / 8.5 / 11.5 / 15 / 20s
for (const t of [300, 1200, 2600, 2900, 5000, 8500, 11500, 15000, 20000]) {
  snap(`coldopen-${Math.round(t / 100) / 10}s`, t);
}

// 3. the host beat (S6 parked pose / kicker crossing at camera push extremes)
const hostBeat = tl.beats.find((b) => b.beat.scene.sceneKey === 'c1-control');
if (hostBeat) {
  snap('host-2s', hostBeat.startMs + 2000);
  snap('host-65s', hostBeat.startMs + 6500);
  snap('host-10s', hostBeat.startMs + 10000);
}

// 4. scene-specific evidence beats
const spec = [
  ['legitLine', 0.9], ['at1Timeline', 0.85], ['caseFile', 0.9], ['ltvMath', 0.95],
  ['liquidityBuckets', 0.9], ['stressTest', 0.98], ['exposureMap', 0.95],
  ['netLiquid', 0.9], ['gatedExit', 0.9], ['liquidityCalendar', 0.9],
  ['protectionLadder', 0.9], ['counselQuestions', 0.9], ['productLayers', 0.9],
  ['custodySplit', 0.9], ['cashLike', 0.9], ['chartJourney', 0.9],
  ['endScreen', 0.9], ['commentPrompt', 0.9], ['bigText', 0.6], ['statCards', 0.8],
  ['pieChart', 0.9], ['quoteCard', 0.9], ['fourLayers', 0.9], ['threeColumns', 0.9],
  ['complianceStack', 0.9], ['vccUmbrella', 0.9], ['exposureTriage', 0.9],
  ['controlChecklist', 0.9], ['currencyMatch', 0.9],
];
for (const [type, frac] of spec) {
  const b = tl.beats.find((x) => x.beat.scene.type === type);
  if (b) snap(`${type}-spec`, Math.round(b.startMs + (b.endMs - b.startMs) * frac));
}

// 5. thumbnails (all six variants)
const tc = createCanvas(1280, 720);
for (let v = 0; v < 6; v++) {
  drawThumbnail(tc.getContext('2d'), 1280, 720, v);
  fs.writeFileSync(path.join(OUT, `thumbnail-v${v}.png`), tc.toBuffer('image/png'));
}

console.log(`[${MODE}] wrote ${fs.readdirSync(OUT).length} frames to ${OUT}`);
