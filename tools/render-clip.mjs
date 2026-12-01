import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { createCanvas, registerFont } from 'canvas';
import { execSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const REPO = '/home/z/my-project/Architecting-Resilience';
const BUILD = path.join(REPO, '.render-check-build');
const OUT = process.env.CLIP_OUT ?? '/home/z/my-project/download/render-frames';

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

const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';

// SEGMENTS: [name, startMs, durMs, fps]
const SEGS = [
  ['coldopen', 0, 16000, 30],
  ['host-control', 0, 0, 30], // placeholder - find the c1-control host beat
];
if (process.env.CLIP_SHORT === '1') { SEGS[0][2] = 9000; }
// find the c1-control host beat time
const hostBeat = tl.beats.find((b) => b.beat.scene.sceneKey === 'c1-control');
if (hostBeat) { SEGS[1][1] = hostBeat.startMs; SEGS[1][2] = Math.min(14000, hostBeat.endMs - hostBeat.startMs); }
const ltvBeat = tl.beats.find((b) => b.beat.scene.type === 'ltvMath');
if (ltvBeat) SEGS.push(['ltvMath', ltvBeat.startMs, Math.min(12000, ltvBeat.endMs - ltvBeat.startMs), 30]);

for (const [name, startMs, durMs, fps] of SEGS) {
  const frames = Math.floor((durMs / 1000) * fps);
  const rawDir = `/tmp/clip-frames-${name}`;
  fs.rmSync(rawDir, { recursive: true, force: true });
  fs.mkdirSync(rawDir, { recursive: true });
  const t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    const t = startMs + (i / fps) * 1000;
    drawFrame(ctx, tl, t, OPTS);
    fs.writeFileSync(path.join(rawDir, `f${String(i).padStart(5, '0')}.png`), canvas.toBuffer('image/png'));
  }
  const dt = ((Date.now() - t0) / 1000).toFixed(1);
  const out = path.join(OUT, `clip-${name}.mp4`);
  execSync(`ffmpeg -y -loglevel error -framerate ${fps} -i ${rawDir}/f%05d.png -c:v libx264 -pix_fmt yuv420p -crf 20 -preset veryfast "${out}"`);
  fs.rmSync(rawDir, { recursive: true, force: true });
  console.log(`clip ${name}: ${frames} frames (${durMs / 1000}s @${fps}fps) rendered in ${dt}s -> ${path.basename(out)}`);
}
console.log('done');
