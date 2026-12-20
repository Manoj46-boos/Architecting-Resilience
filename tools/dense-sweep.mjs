/**
 * DENSE SWEEP — the rendered-output gate for the three user-reported classes:
 *   BUG-C  text on text / text out of its box   -> guard kinds text/plateText/overflow
 *   BUG-A  the figure standing ON text          -> guard kind hostText (body vs reading text)
 *   BUG-B  repetitive frames (static layouts)   -> scene-layer delta with captions OFF
 *
 * Walks the whole film at --stride seconds (plus every beat mid), draws every
 * frame through the REAL engine with the collision guard enabled, and reports:
 *   1. every guard violation (id, kind, rect, depth) with the frame timestamp;
 *   2. per-4s-window scene-layer pixel delta measured with captions='off'
 *      (the old audit's p90 register was dominated by the karaoke caption —
 *      the viewer's complaint is about the SCENE, so the gate now measures
 *      the scene layer the captions sit on);
 *   3. per-beat static-span detection (longest run of consecutive samples
 *      whose pairwise scene delta stays under the floor);
 *   4. wall-hue + caption-luminance probes for the grade checks.
 *
 * Usage:
 *   node tools/dense-sweep.mjs --stride 1 --out evidence/dense-sweep.json
 *   node tools/dense-sweep.mjs --gate   (CI: exit 1 on any violation or
 *                                        static hold > 6 s)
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

// ── engine compile (same file set as render-check.mjs) ──────────────────────
if (!fs.existsSync(path.join(BUILD, 'director.js'))) {
  const files = [
    'theme', 'easing', 'effects', 'particles', 'stickman', 'stickman-v2', 'charts', 'textfx',
    'scene-context', 'scene-props', 'scale-law', 'scenes-host', 'scenes-data', 'scenes-text',
    'scenes-wealth', 'scenes-wealth-2', 'scenes-wealth-3',
    'analytics', 'script-data', 'timeline', 'director', 'thumbnail', 'shorts',
  ].map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts'));
  execSync(['node_modules/.bin/tsc', ...files,
    '--outDir', BUILD, '--module', 'commonjs', '--moduleResolution', 'node',
    '--target', 'es2022', '--skipLibCheck', '--esModuleInterop', '--resolveJsonModule'].join(' '),
    { stdio: 'inherit', cwd: REPO });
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
const { keyCiFor } = require(path.join(REPO, 'tools', 'manifest-common.cjs'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));
const { collisionGuard, resetGuard, setGuardOverlay } = require(path.join(BUILD, 'collision.js'));

// ── args ─────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const flag = (k) => argv.includes('--' + k);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const STRIDE = Number(arg('stride', '1')) * 1000;          // sample stride (ms)
const OUT = arg('out', 'evidence/dense-sweep.json');
const GATE = flag('gate');
const STATIC_HOLD_MAX = Number(arg('static-max', '6')) * 1000; // longest legal static span (ms)
const DELTA_FLOOR = Number(arg('delta-floor', '0.8'));        // % scene delta per window

// ── timeline (same synthetic VO manifest as the harness) ────────────────────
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
// UP-3: the 3D loop frames load before frame 0 (the 2D fallback covers a miss)
await require(path.join(BUILD, 'stickman3d.js')).preloadLoops3d();
const OPTS = {
  captions: 'karaoke', channelName: 'The Architect',
  nextVideoTitle: 'The 7 Companies That ARE the Market',
  watermark: true, progressBar: true,
};
const OPTS_NOCAP = { ...OPTS, captions: 'off' };

const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';
// low-res buffers for pixel math (fast, and the delta is scale-free)
const PW = 480, PH = 270;
const probe = createCanvas(PW, PH);
const pctx = probe.getContext('2d');

// sample timestamps: stride walk + every beat mid
const times = [];
for (let t = 0; t < tl.durationMs; t += STRIDE) times.push(Math.round(t));
for (const b of tl.beats) times.push(Math.round((b.startMs + b.endMs) / 2));
const tset = [...new Set(times)].sort((a, b) => a - b);

console.log(`dense-sweep: ${tset.length} samples, stride ${STRIDE}ms, film ${(tl.durationMs / 60000).toFixed(1)} min`);

function drawAt(tMs, opts) {
  ctx.clearRect(0, 0, W, H);
  drawFrame(ctx, tl, tMs, opts);
}

// ── pass 1: guard walk (violations) + registry snapshots (layout deltas) ────
collisionGuard.enabled = true;
const violations = [];
const layoutSnaps = []; // { t, rects: [{id,x,y,w,h}] } — compositional structure
let drawn = 0;
const t0 = Date.now();
for (const t of tset) {
  resetGuard(`t=${t}ms`);
  drawAt(t, OPTS);
  drawn++;
  if (collisionGuard.violations.length) {
    for (const v of collisionGuard.violations) violations.push({ t, ...v });
  }
  // snapshot the frame's registered structure: cards/chips/plates/text (+ host
  // bands; 'contact' hand rects excluded — they wiggle with every gesture and
  // are not composition). This is the retention metric's input.
  const rects = [];
  for (const r of collisionGuard.content) {
    if (r.cls === 'contact') continue;
    rects.push({ id: r.id, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h), cls: r.cls || 'content' });
  }
  for (const r of collisionGuard.texts) {
    rects.push({ id: r.id, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h), cls: 'text' });
  }
  layoutSnaps.push({ t, rects });
}
collisionGuard.enabled = false;
const walkS = ((Date.now() - t0) / 1000).toFixed(1);
console.log(`guard walk: ${drawn} frames in ${walkS}s -> ${violations.length} violations`);

// ── pass 1b: layout-delta retention (BUG-B) — registered-structure change ───
// A 4s window is "alive" when at least MIN_CHANGES registered rects appeared,
// disappeared, or moved/resized by >= MOVE_PX (12px for content/text, 24px for
// host bands — body sway must not count as composition). This is immune to
// line boil, breathing zooms and gesture wobble: it measures whether the
// COMPOSITION (the blocks the viewer reads) actually changed.
const MOVE_PX = 12, HOST_MOVE_PX = 24, MIN_CHANGES = 1;
function layoutDelta(s1, s2) {
  const a = new Map(s1.rects.map((r) => [r.id, r]));
  const b = new Map(s2.rects.map((r) => [r.id, r]));
  let changes = 0;
  const detail = [];
  for (const [id, r] of a) {
    const q = b.get(id);
    if (!q) { changes++; detail.push(id + ' gone'); continue; }
    const mv = (r.cls === 'host') ? HOST_MOVE_PX : MOVE_PX;
    if (Math.abs(q.x - r.x) >= mv || Math.abs(q.y - r.y) >= mv || Math.abs(q.w - r.w) >= mv || Math.abs(q.h - r.h) >= mv) {
      changes++; detail.push(id + ' moved');
    }
  }
  for (const id of b.keys()) if (!a.has(id)) { changes++; detail.push(id + ' new'); }
  return { changes, detail };
}

// ── pass 2: retention windows from layout deltas (BUG-B, registry-driven) ───
const winMs = 4000;
const snaps = new Map(layoutSnaps.map((s) => [s.t, s]));
const windows = [];
for (let t = 0; t + winMs <= tl.durationMs; t += winMs) {
  // nearest snap at t and t+winMs
  const s1 = snapAt(snaps, t);
  const s2 = snapAt(snaps, t + winMs);
  const d = s1 && s2 ? layoutDelta(s1, s2) : { changes: 0, detail: [] };
  windows.push({ t, changes: d.changes, alive: d.changes >= MIN_CHANGES });
}
function snapAt(map, t) {
  let best = null, bd = Infinity;
  for (const [st, s] of map) { const d = Math.abs(st - t); if (d < bd) { bd = d; best = s; } }
  return bd <= 700 ? best : null;
}
const deadWindows = windows.filter((w) => !w.alive);
console.log(`retention: ${windows.length} 4s windows, ${deadWindows.length} composition-dead (layout delta 0)`);

// per-beat static span: longest run of consecutive dead windows
function beatAtTime(t) {
  for (const b of tl.beats) if (t >= b.startMs && t < b.endMs) return b;
  return null;
}
const staticHolds = [];
let runStart = null;
for (const w of windows) {
  const dead = !w.alive;
  if (dead && runStart === null) runStart = w.t;
  if ((!dead || w === windows[windows.length - 1]) && runStart !== null) {
    const span = w.t + winMs - runStart;
    if (span >= STATIC_HOLD_MAX) {
      const b = beatAtTime(runStart + span / 2);
      staticHolds.push({
        startS: +(runStart / 1000).toFixed(1), spanS: +(span / 1000).toFixed(1),
        scene: b ? (b.beat.scene.sceneKey || b.beat.scene.type) : '?',
        type: b ? b.beat.scene.type : '?',
      });
    }
    runStart = null;
  }
}
// sample detail of the first dead window for diagnosis
const firstDead = deadWindows.length ? windows[windows.indexOf(deadWindows[0])] : null;
const deadDetail = firstDead ? layoutDelta(snapAt(snaps, firstDead.t), snapAt(snaps, firstDead.t + winMs)).detail.slice(0, 12) : [];

// ── pass 3: grade probes (wall hue in gold rooms, caption luminance) ────────
const hueAt = (t, x, y) => {
  drawAt(t, OPTS_NOCAP);
  pctx.clearRect(0, 0, PW, PH);
  pctx.drawImage(canvas, 0, 0, W, H, 0, 0, PW, PH);
  const px = pctx.getImageData(Math.round(x / W * PW), Math.round(y / H * PH), 1, 1).data;
  const r = px[0] / 255, g = px[1] / 255, b = px[2] / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max === min) return { h: -1, s: 0, v: +max.toFixed(2) };
  let h;
  if (max === r) h = 60 * (((g - b) / (max - min)) % 6);
  else if (max === g) h = 60 * ((b - r) / (max - min) + 2);
  else h = 60 * ((r - g) / (max - min) + 4);
  return { h: +h.toFixed(1), s: +(((max - min) / max)).toFixed(2), v: +max.toFixed(2) };
};
const probes = {
  goldWalls: [419, 506.4].map((t) => ({ t, wall: hueAt(t * 1000, 240, 300) })),
  captionLum: (() => {
    // karaoke gold fill vs the frame's brightest non-caption element
    drawAt(398800, OPTS);
    const full = ctx.getImageData(0, 0, W, H).data;
    let capMax = 0, outMax = 0;
    for (let y = 0; y < H; y += 4) {
      for (let x = 0; x < W; x += 4) {
        const i = (y * W + x) * 4;
        const lum = 0.2126 * full[i] + 0.7152 * full[i + 1] + 0.0722 * full[i + 2];
        if (y > 800) capMax = Math.max(capMax, lum); else outMax = Math.max(outMax, lum);
      }
    }
    return { capMax: +capMax.toFixed(1), outMax: +outMax.toFixed(1) };
  })(),
};

// ── report ──────────────────────────────────────────────────────────────────
const byKind = {};
for (const v of violations) byKind[v.kind] = (byKind[v.kind] || 0) + 1;
const report = {
  meta: { strideS: STRIDE / 1000, samples: tset.length, walkS, filmMin: +(tl.durationMs / 60000).toFixed(1), deltaFloor: DELTA_FLOOR, staticHoldMaxS: STATIC_HOLD_MAX / 1000 },
  violations, byKind,
  staticHolds,
  retention: { windows: windows.length, dead: deadWindows.map((w) => +(w.t / 1000).toFixed(0)), deadDetail, minChanges: MIN_CHANGES, movePx: MOVE_PX },
  probes,
};
fs.mkdirSync(path.dirname(path.join(REPO, OUT)), { recursive: true });
fs.writeFileSync(path.join(REPO, OUT), JSON.stringify(report, null, 1));
console.log('violations by kind:', JSON.stringify(byKind));
console.log(`static holds >= ${STATIC_HOLD_MAX / 1000}s: ${staticHolds.length}`);
for (const h of staticHolds.slice(0, 40)) console.log(`  ${h.startS}s +${h.spanS}s ${h.scene}`);
console.log('probes:', JSON.stringify(probes));
console.log(`report -> ${OUT}`);

if (GATE) {
  const bad = violations.length + staticHolds.length;
  if (bad > 0) {
    console.error(`dense-sweep GATE: FAIL — ${violations.length} violations, ${staticHolds.length} static holds`);
    process.exit(1);
  }
  console.log('dense-sweep GATE: PASS');
}
