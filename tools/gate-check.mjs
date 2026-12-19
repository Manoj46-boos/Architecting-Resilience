/**
 * gate-check.mjs — THE 320px REFEREE (AUDIT-ROUND-3, Fix 3).
 *
 * The external panel's phone-gate verdict on the shipped frames: "mid-tone
 * mush — the figure, the stage and the card all sit in the same band;
 * nothing separates at feed scale... It scrolls past like a hundred other
 * finance explainers." That is a VALUE-STRUCTURE failure, and value
 * structure is checkable: this tool renders checkpoint frames from the
 * real timeline, downsamples them to 320px (the scale where the median
 * high-RPM viewer actually judges the film), and measures the luminance
 * gap between the dark subject band and the bright field behind it.
 *
 * PASS: every checkpoint's subject-vs-background luminance gap >= 28/255
 *       (the threshold under which the panel read the frame as mush).
 * FAIL: exit 1 — do not upload; fix the value plan, not the numbers.
 *
 * Usage (same build/fonts as frame-dump.mjs):
 *   node tools/gate-check.mjs                 # every 8s of the film
 *   node tools/gate-check.mjs --step 4000     # denser sweep
 *   node tools/gate-check.mjs --out gate.json # machine-readable log
 */
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(REPO, '.render-check-build');
const { spawnSync } = require('node:child_process');
const repoRequire = createRequire(path.join(REPO, 'package.json'));
const { createCanvas, registerFont } = repoRequire('canvas');

// ── args ─────────────────────────────────────────────────────────────────────
const arg = (name, def = undefined) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
};
const STEP = Number(arg('step', 8000)); // ms between checkpoints
const OUT = arg('out', undefined);

// ── build (same recipe as frame-dump.mjs) ────────────────────────────────────
if (!fs.existsSync(path.join(BUILD, 'director.js'))) {
  const files = [
    'theme', 'easing', 'effects', 'stickman', 'stickman-v2', 'charts', 'textfx',
    'collision', 'scene-context', 'scene-props', 'scenes-host', 'scenes-data', 'scenes-text',
    'analytics', 'script-data', 'timeline', 'director', 'thumbnail', 'shorts',
  ].map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts'));
  const list = files.filter((f) => fs.existsSync(f));
  execSync(
    ['node_modules/.bin/tsc', ...list,
     '--outDir', BUILD, '--module', 'commonjs', '--moduleResolution', 'node',
     '--target', 'es2022', '--skipLibCheck', '--esModuleInterop', '--resolveJsonModule'].join(' '),
    { stdio: 'inherit', cwd: REPO }
  );
}

for (const [f, family, weight] of [
  ['Inter-400.ttf', 'Inter', 400], ['Inter-600.ttf', 'Inter', 600], ['Inter-700.ttf', 'Inter', 700],
  ['Fraunces-400.ttf', 'Fraunces', 400], ['Fraunces-600.ttf', 'Fraunces', 600], ['Fraunces-700.ttf', 'Fraunces', 700],
]) {
  registerFont(path.join(REPO, 'public', 'fonts', f), { family, weight: String(weight) });
}
globalThis.document = { createElement: () => createCanvas(192, 192) };
globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };

const { SCRIPT: SCRIPT_FULL } = require(path.join(BUILD, 'script-data.js'));
// UP-5c (WR-1 fix pass): the gate must judge the FILM THAT SHIPS — the
// first-upload cut — not the 20-minute full film the module exports.
const sd0 = require(path.join(BUILD, 'script-data.js'));
if (!process.env.FULL_FILM && typeof sd0.FIRST_UPLOAD_CUT !== 'undefined') sd0.SCRIPT = sd0.FIRST_UPLOAD_CUT;
const SCRIPT = sd0.SCRIPT;
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));

// the frame-dump estimator manifest (identical word model — the gate only
// needs REAL pixels, and the real pixels come from the real drawers).
// UP-8 + SAME-LENGTH LAW: the slot model lives in tools/manifest-common.cjs
// (the tuned coefficients + the certified-frame rebalance) — the SAME module
// the render uses, so the gate judges the timeline the film actually plays.
const { estWords, rebalanceToCertified, keyCiFor } = require(path.join(REPO, 'tools', 'manifest-common.cjs'));
const VOICE_DIR = path.join(REPO, 'voice-cache');
const manifest = { lines: {} };
SCRIPT.forEach((ch, ci) => {
  ch.beats.forEach((b, bi) => {
    splitSentences(b.vo).forEach((text, si) => {
      let words, durMs;
      // F-QA-2 (r2 review — stale-cache key mismatch): the voice cache is
      // keyed by FULL-FILM chapter indices; on the CUT the same ci-bi-si
      // numbers address DIFFERENT sentences, so the sidecar rescale poisoned
      // the timeline's sentence onsets and the retention law failed on 20
      // phantom windows. Sidecars only apply when judging the full film —
      // the cut uses the certified estimator (exactly what renders it).
      const fullFilmGate = !!process.env.FULL_FILM;
      const side = fullFilmGate ? path.join(VOICE_DIR, `${keyCiFor(ch, ci)}-${bi}-${si}.json`) : ''; // U7: stable VO namespace
      if (fullFilmGate && fs.existsSync(side)) {
        try {
          const j = JSON.parse(fs.readFileSync(side, 'utf8'));
          if (j && Array.isArray(j.words) && j.words.length && j.durationMs > 0) {
            durMs = estWords(text).durMs;
            const realMs = j.durationMs < 50 ? Math.round(j.durationMs * 1000) : j.durationMs; // UP-1 units
            const k = durMs / realMs;
            words = j.words.map((w) => ({ t: Math.round(w.t * k), d: Math.round(w.d * k), w: w.w }));
          }
        } catch { /* estimate stands */ }
      }
      if (!words) { const e = estWords(text); words = e.words; durMs = e.durMs; }
      manifest.lines[`${keyCiFor(ch, ci)}-${bi}-${si}`] = { key: `s-${ci}-${bi}-${si}`, durationMs: durMs, words }; // U7: stable VO namespace
    });
  });
});
const tl = rebalanceToCertified(manifest, buildTimeline, 30, true);
const OPTS = { captions: 'off', channelName: 'The Data Desk', nextVideoTitle: 'x', watermark: false, progressBar: false };

// ── the gate ─────────────────────────────────────────────────────────────────
const W = 1920, H = 1080;
const FW = 320, FH = 180;           // the phone-feed twin
const GAP_FLOOR = 28;               // /255 — under this the panel read "mush"

const frame = createCanvas(W, H);
const fctx = frame.getContext('2d');
fctx.imageSmoothingQuality = 'high';
const feed = createCanvas(FW, FH);
const fx = feed.getContext('2d');
fx.imageSmoothingQuality = 'high';

const lum = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];

const rows = [];
let fails = 0;
for (let t = 2000; t < tl.durationMs; t += STEP) {
  drawFrame(fctx, tl, t, OPTS);
  fx.drawImage(frame, 0, 0, FW, FH);
  const d = fx.getImageData(0, 0, FW, FH).data;
  // the subject band: the center-left/center columns where the host or the
  // content mass lives (the stage grammar keeps the subject near center);
  // the background band: the outer thirds, skipping the caption strip.
  let sMin = 255, bMax = 0;
  for (let y = 36; y < 168; y++) {
    for (let x = 0; x < FW; x++) {
      const L = lum(d, (y * FW + x) * 4);
      const center = x >= FW * 0.30 && x <= FW * 0.70;
      if (center) sMin = Math.min(sMin, L);
      else bMax = Math.max(bMax, L);
    }
  }
  const gap = bMax - sMin;
  const ok = gap >= GAP_FLOOR;
  if (!ok) fails++;
  rows.push({ t, gap: Math.round(gap), ok });
  console.log(`t=${(t / 1000).toFixed(1)}s  subject-bg gap ${Math.round(gap)}/255  ${ok ? 'PASS' : 'FAIL'}`);
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ gapFloor: GAP_FLOOR, step: STEP, rows, fails }, null, 2));
const lumPass = fails === 0;
console.log(lumPass
  ? `\ngate-check [value structure]: PASS — ${rows.length} checkpoints, all >= ${GAP_FLOOR}/255`
  : `\ngate-check [value structure]: FAIL — ${fails}/${rows.length} checkpoints under ${GAP_FLOOR}/255 (fix the value plan, not the numbers)`);

// ── U8 (Part 3 — GATE UPLOADS ON THE RETENTION LINT) ────────────────────────
// FIX (WR-1 fix pass — this block sat AFTER process.exit() and NEVER RAN:
// the gate "passed" while the retention law was silently unenforced). The
// anchor-rotation lint + the 2.5s visual-event law now run on the SAME
// rebalanced cut timeline the render builds, and BOTH gates aggregate into
// the exit code. Staging variety and a living frame are retention law.
let retentionFail = false;
{
  const { anchorRotationViolations, retentionGaps } = require(path.join(BUILD, 'director.js'));
  const anchorV = anchorRotationViolations(tl);
  const gaps = retentionGaps(tl, 2500);
  if (anchorV.length) {
    retentionFail = true;
    console.error(`[retention] FAIL — ${anchorV.length} anchor-rotation violations (max 2 consecutive same-anchor stagings):`);
    for (const v of anchorV.slice(0, 16)) console.error(`  ${v.kind} run of ${v.runLen}: ${v.sceneKey} (${v.sceneType})`);
  } else {
    console.log('[retention] anchor rotation: clean');
  }
  if (gaps.length) {
    retentionFail = true;
    console.error(`[retention] FAIL — ${gaps.length} windows >2.5s without a visual event:`);
    for (const gp of gaps.slice(0, 16)) console.error(`  ${(gp.fromMs / 1000).toFixed(1)}s–${(gp.toMs / 1000).toFixed(1)}s (${gp.sceneKey})`);
  } else {
    console.log('[retention] 2.5s visual-event law: clean');
  }
}
// ── U10 (December 2026 review — THE FEED GATE IS RENDER-BLOCKING) ──────────
// The 320px squint test ran as a separate npm step a human could skip; a
// mushy phone frame could reach upload while every other gate stayed
// green. gate-check now RUNS the feed gate itself and folds its exit into
// the upload decision — an upload cannot pass while the phone frame is
// unreadable.
let feedFail = false;
{
  const r = spawnSync('node', [new URL('./feed-gate.mjs', import.meta.url).pathname], { cwd: REPO, encoding: 'utf8' });
  feedFail = r.status !== 0;
  console.log(feedFail
    ? '[feed gate] FAIL — the 320px twin is mush (see feed-gate output above)'
    : '[feed gate] 320px twin: readable');
}
// ── U7 companion (the per-90s interrupt assertion) ────────────────────────
// One pattern interrupt every ~90 s of runtime (walk-out / truck / bed
// dip scheduled by the director): the middle third's retention sag is a
// SHIPPED defect when the interrupts go quiet.
let interruptFail = false;
{
  const { interruptTimes } = require(path.join(BUILD, 'director.js'));
  const times = typeof interruptTimes === 'function' ? interruptTimes(tl) : [];
  const need = Math.floor(tl.durationMs / 90000);
  if (times.length < need) {
    interruptFail = true;
    console.error(`[retention] FAIL — ${times.length} pattern interrupts in ${(tl.durationMs / 60000).toFixed(1)} min (need >= ${need}, one per 90 s)`);
  } else {
    console.log(`[retention] pattern interrupts: ${times.length} (one per 90 s: clean)`);
  }
}
console.log(`\ngate-check: ${lumPass && !retentionFail && !feedFail && !interruptFail ? 'PASS — upload allowed' : 'FAIL — do not upload'}`);
process.exit(lumPass && !retentionFail && !feedFail && !interruptFail ? 0 : 1);
