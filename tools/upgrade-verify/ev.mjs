#!/usr/bin/env node
/**
 * UPGRADE-A..G verification harness — renders BEFORE/AFTER evidence from the
 * engine (same build, fonts and OPTS as the QA harness / Kaggle renderer).
 *
 * Modes:
 *   dump  — one frame of a scheduled beat:   --beat <type> --nth <n> --frac <f> --out <png>
 *   at    — one frame at absolute time:      --at <ms> --out <png>
 *   probe — sweep a beat, measure per frame: --beat <type> --nth <n> --stride <ms> --csv <file>
 *           measures: host-band ivory %, edge-clipped ivory, collateral-bar top/height,
 *           LTV marker centroid, pointing-fingertip x (arm component analysis)
 *   clip  — render a time range to mp4:    --at <ms> --dur-ms <d> --out <mp4>
 *   rig   — standalone rig proportion measure (heads-tall) at rig 2.65 and 1.45: --out <png>
 *   dead  — one frame of an UNSCHEDULED scene type (fabricated beat): --dead <type> --frac <f> --out <png>
 *
 * Build freshness: recompiles when any engine source is newer than the build
 * (same law as render-kaggle.mjs).
 */
import path from 'node:path';
import fs from 'node:fs';
import { execSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createCanvas, registerFont, loadImage } from 'canvas';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BUILD = path.join(REPO, '.render-check-build');

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const flag = (n) => process.argv.includes(`--${n}`);
const MODE = process.argv[2] || '';

// ── build freshness (render-kaggle law: sources newer than build → recompile) ─
const engineSrcs = [
  'theme', 'easing', 'effects', 'stickman', 'stickman-v2', 'charts', 'textfx',
  'collision', 'scene-context', 'scene-props', 'scenes-host', 'scenes-data', 'scenes-text',
  'scenes-wealth', 'scenes-wealth-2', 'scenes-wealth-3',
  'analytics', 'script-data', 'timeline', 'director', 'thumbnail', 'shorts',
].map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts')).filter(fs.existsSync);
const stale = !fs.existsSync(path.join(BUILD, 'director.js')) || engineSrcs.some((f) => {
  try { return fs.statSync(f).mtimeMs > fs.statSync(path.join(BUILD, 'director.js')).mtimeMs; } catch { return true; }
});
if (stale || flag('rebuild')) {
  execSync(['node_modules/.bin/tsc', ...engineSrcs, '--outDir', BUILD, '--module', 'commonjs',
    '--moduleResolution', 'node', '--target', 'es2022', '--skipLibCheck',
    '--esModuleInterop', '--resolveJsonModule'].join(' '), { stdio: 'inherit', cwd: REPO });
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
const { drawFrame } = require(path.join(BUILD, 'director.js'));

function estWords(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const out = []; let t = 0;
  for (const w of words) { const d = Math.min(650, 180 + w.length * 38); out.push({ t: Math.round(t), d: Math.round(d), w }); t += d + 45; }
  return { words: out, durMs: Math.round(t) };
}
function manifestFor(script) {
  const manifest = { lines: {} };
  script.forEach((chapter, ci) => chapter.beats.forEach((beat, bi) => {
    splitSentences(beat.vo).forEach((text, si) => {
      const { words, durMs } = estWords(text);
      manifest.lines[`${ci}-${bi}-${si}`] = { key: `s-${ci}-${bi}-${si}`, durationMs: durMs, words };
    });
  }));
  return manifest;
}

const OPTS = { captions: 'karaoke', channelName: 'The Data Desk', nextVideoTitle: 'The 7 Companies That ARE the Market', watermark: true, progressBar: true };
const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';

function drawAt(tl, tMs) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  drawFrame(ctx, tl, tMs, OPTS);
}
function savePng(p) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, canvas.toBuffer('image/png'));
  console.log(`saved ${p}`);
}

// fabricated beats for UNSCHEDULED scene types (U-F evidence)
const DEAD_SPECS = {
  recessionGauge: { vo: 'The gauge walks its own panel of gauges and it re-measures the odds live while the sentence runs long enough for the pop to fire on stage with the needle mid-pose, and the room reads the number as it changes under the live tag.', scene: { type: 'recessionGauge', sceneKey: 'ev-recession', headline: 'The recession gauge', sub: 'measured, not guessed', source: 'Illustration — composite of public gauges' } },
  ownerWorker: { vo: 'The owner works the machine himself, and the paycheck still lands on time while the wages line runs its course down the stub.', scene: { type: 'ownerWorker', sceneKey: 'ev-owner', left: { tone: "up", title: "their profits", line: "the profits climb the rise" }, right: { tone: "down", title: "their spending", line: "the paycheck still lands" } } },
  recapSplit: { vo: 'Markets climbed while sentiment sagged — the recap frame carries both panels and their labels on one stage.', scene: { type: 'recapSplit', sceneKey: 'ev-recap', headline: 'The recap', sub: 'two panels, one stage', kicker: 'THE RECAP' } },
  stampCard: { vo: 'The stamp lands on the card, and the number rides with it into the frame.', scene: { type: 'stampCard', sceneKey: 'ev-stamp', sub: 'the number rides with it', dataChip: { big: '$250k', label: 'per depositor, per bank' } } },
  takeaways: { vo: 'Three takeaways, one card each, the sub-lines riding at the floor where every word stays readable.', scene: { type: 'takeaways', sceneKey: 'ev-take', focus: 1, title: 'The one number that matters', points: ['own the structure, not the story', 'liquidity is a calendar, not a balance', 'test before you need it'], dataNumber: { big: '01', sub: 'own the structure, not the story' } } },
};
function deadTl() {
  // buildTimeline reads the module's SCRIPT export — swap it (frame-dump's
  // --cut first uses the same mechanism) so the fabricated beats become the
  // edit decision list.
  const sd = require(path.join(BUILD, 'script-data.js'));
  const script = [{ id: 'ev', title: 'Evidence', beats: Object.values(DEAD_SPECS) }];
  sd.SCRIPT = script;
  return buildTimeline(manifestFor(script), 30);
}

function beatOf(tl, type, nth = 0) {
  const hits = tl.beats.filter((b) => b.beat.scene.type === type);
  const b = hits[Math.min(nth, hits.length - 1)];
  if (!b) throw new Error(`no beat of type ${type}`);
  return b;
}

// ── pixel probes ────────────────────────────────────────────────────────────
const IVORY = (r, g, b) => r > 225 && g > 218 && b > 195 && b < 245;
const GREEN = (r, g, b) => g > 140 && g - r > 40 && g - b > 20 && g < 240 && b > 60 && b < 210;
const VIVID = (r, g, b) => (r > 200 && g > 100 && g < 190 && b < 130) || (g > 180 && r < 130 && b > 110 && b < 200 && g - r > 60);
const COPPER = (r, g, b) => r > 190 && r - g > 60 && b < 130;

// ── group replication (director.computeGroups law) for reaction-window targeting ──
function groupsForRun(tl, type) {
  const STILL = new Set(['bigText', 'stampCard', 'quoteCard', 'statCards', 'pieChart']);
  const capFor = (t) => (STILL.has(t) ? 12000 : 8000);
  const groups = [];
  let i = 0;
  while (i < tl.beats.length) {
    const key = tl.beats[i].beat.scene.sceneKey;
    let end = i;
    while (end + 1 < tl.beats.length && tl.beats[end + 1].beat.scene.sceneKey === key) end++;
    const noCap = tl.beats.slice(i, end + 1).some((b) => (b.beat.scene).opening === true);
    const CAP = capFor(tl.beats[i].beat.scene.type);
    const seams = [];
    for (let b = i; b <= end; b++) {
      const beat = tl.beats[b];
      seams.push(beat.startMs);
      if (beat.endMs - beat.startMs > CAP) for (const s of beat.sentences.slice(1)) seams.push(s.startMs);
    }
    const runStart = seams[0], runEnd = tl.beats[end].endMs;
    if (noCap) { groups.push({ startMs: runStart, endMs: runEnd }); i = end + 1; continue; }
    let gFrom = runStart;
    while (gFrom < runEnd) {
      let gTo = gFrom;
      for (const cand of seams) if (cand > gFrom && cand - gFrom <= CAP) gTo = cand;
      if (runEnd - gFrom <= CAP) gTo = runEnd;
      if (gTo <= gFrom) gTo = runEnd;
      groups.push({ startMs: gFrom, endMs: gTo });
      gFrom = gTo;
    }
    i = end + 1;
  }
  return groups;
}

function reactionWindows(sceneKey, groups) {
  const { REACTIONS } = require(path.join(BUILD, 'scene-context.js'));
  const spec = REACTIONS[sceneKey];
  if (!spec) return [];
  const out = [];
  for (const g of groups) {
    const d = g.endMs - g.startMs;
    const dur = Math.min(spec.durMs, Math.max(900, d * 0.3));
    let start = Math.max(1400, d * spec.atFrac);
    start = Math.min(start, Math.max(800, d - dur - 250));
    out.push({ absStart: g.startMs + start, absEnd: g.startMs + start + dur, groupDur: d, gStart: g.startMs });
  }
  return out;
}

function probeFrame() {
  const d = ctx.getImageData(0, 0, W, H).data;
  const px = (x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };

  // host band: ivory % in x 1560..1915, y 140..1010
  let hostIvory = 0;
  for (let y = 140; y < 1010; y += 2) for (let x = 1560; x < 1915; x += 2) {
    const [r, g, b] = px(x, y); if (IVORY(r, g, b)) hostIvory++;
  }
  const hostPct = +(100 * hostIvory / (((1915 - 1560) / 2) * ((1010 - 140) / 2))).toFixed(3);

  // edge clip: ivory at x 1893..1919, y 60..1040
  let edgeClip = 0;
  for (let y = 60; y < 1040; y += 2) for (let x = 1893; x < 1920; x += 2) {
    const [r, g, b] = px(x, y); if (IVORY(r, g, b)) edgeClip++;
  }

  // collateral bar: green rows in x 100..870, y 230..670
  let barTop = -1, barBot = -1;
  for (let y = 230; y < 670; y++) {
    let n = 0;
    for (let x = 100; x < 870; x += 2) { const [r, g, b] = px(x, y); if (GREEN(r, g, b)) n++; }
    if (n >= 100) { if (barTop < 0) barTop = y; barBot = y; }
  }

  // marker: vivid centroid in the TRACK band x 300..1520, y 570..690
  let mkX = 0, mkY = 0, mkN = 0;
  for (let y = 570; y < 690; y += 2) for (let x = 300; x < 1520; x += 2) {
    const [r, g, b] = px(x, y); if (VIVID(r, g, b)) { mkX += x; mkY += y; mkN++; }
  }
  if (mkN > 8) { mkX = Math.round(mkX / mkN); mkY = Math.round(mkY / mkN); } else { mkX = -1; mkY = -1; }

  // debt bar: copper rows in x 950..1560, y 430..660 (the fixed $3M mass —
  // the camera-invariant denominator for the collateral height ratio)
  let debtTop = -1, debtBot = -1;
  for (let y = 430; y < 660; y++) {
    let n = 0;
    for (let x = 950; x < 1560; x += 2) { const [r, g, b] = px(x, y); if (COPPER(r, g, b)) n++; }
    if (n >= 100) { if (debtTop < 0) debtTop = y; debtBot = y; }
  }
  const debtH = debtBot - debtTop;

  // hand: ivory clusters in the pointing corridor x 300..1550, y 440..700,
  // the vessel-label zones masked (the $-counters print white there);
  // the HAND = the cluster whose centroid sits nearest the marker.
  let handX = -1, handY = -1, handDist = -1, handN = 0;
  if (mkX > 0) {
    const x0 = 300, x1 = 1550, y0 = 440, y1 = 700;
    const wR = x1 - x0, hR = y1 - y0;
    const maskIn = (x, y) => {
      if (x >= 300 && x <= 610 && y >= 440 && y <= 560) return false; // collateral vessel label zone
      if (x >= 1100 && x <= 1420 && y >= 440 && y <= 560) return false; // debt vessel label zone
      return true;
    };
    const mask = new Uint8Array(wR * hR);
    for (let y = 0; y < hR; y++) for (let x = 0; x < wR; x++) {
      const i = ((y0 + y) * W + (x0 + x)) * 4;
      if (IVORY(d[i], d[i + 1], d[i + 2]) && maskIn(x0 + x, y0 + y)) mask[y * wR + x] = 1;
    }
    const seen = new Uint8Array(wR * hR);
    let best = null;
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i] || seen[i]) continue;
      const q = [i]; seen[i] = 1;
      let sx = 0, sy = 0, cnt = 0;
      while (q.length) {
        const j = q.pop(); const jx = j % wR, jy = (j / wR) | 0;
        cnt++; sx += jx; sy += jy;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = jx + dx, ny = jy + dy;
          if (nx < 0 || ny < 0 || nx >= wR || ny >= hR) continue;
          const k = ny * wR + nx;
          if (mask[k] && !seen[k]) { seen[k] = 1; q.push(k); }
        }
      }
      if (cnt < 20) continue;
      const cxm = x0 + sx / cnt, cym = y0 + sy / cnt;
      const dist = Math.hypot(cxm - mkX, cym - mkY);
      if (!best || dist < best.dist) best = { dist, x: Math.round(cxm), y: Math.round(cym), cnt };
    }
    if (best) { handX = best.x; handY = best.y; handDist = Math.round(best.dist); handN = best.cnt; }
  }
  return { hostPct, edgeClip, barTop, barBot, barH: barBot - barTop, debtH, ratio: debtH > 20 ? +((barBot - barTop) / debtH).toFixed(2) : -1, mkX, mkY, handX, handY, handDist, handN };
}

// ── MODES ────────────────────────────────────────────────────────────────────
(async () => {
if (MODE === 'dump' || MODE === 'at') {
  const tl = buildTimeline(manifestFor(SCRIPT), 30);
  const tMs = MODE === 'at' ? Number(arg('at', 0)) : (() => {
    const b = beatOf(tl, arg('beat'), Number(arg('nth', 0)));
    return b.startMs + (b.endMs - b.startMs) * Number(arg('frac', 0.55));
  })();
  drawAt(tl, tMs);
  savePng(arg('out', 'ev.png'));
  console.log(`t=${Math.round(tMs)}ms`);
} else if (MODE === 'dead') {
  const tl = deadTl();
  const type = arg('dead');
  const b = tl.beats.find((x) => x.beat.scene.type === type);
  if (!b) throw new Error(`no fabricated beat ${type}`);
  const tMs = b.startMs + (b.endMs - b.startMs) * Number(arg('frac', 0.62));
  drawAt(tl, tMs);
  savePng(arg('out', `dead-${type}.png`));
  console.log(`t=${Math.round(tMs)}ms of ${Math.round(b.endMs - b.startMs)}ms beat`);
} else if (MODE === 'probe') {
  const tl = buildTimeline(manifestFor(SCRIPT), 30);
  const b = beatOf(tl, arg('beat'), Number(arg('nth', 0)));
  const stride = Number(arg('stride', 500));
  const rows = [];
  console.log(`beat ${arg('beat')} #${arg('nth', 0)}: ${Math.round(b.endMs - b.startMs)}ms (${Math.round(b.startMs)}..${Math.round(b.endMs)} absolute)`);
  for (let t = b.startMs; t < b.endMs; t += stride) {
    drawAt(tl, t);
    const m = probeFrame();
    rows.push({ t: Math.round(t - b.startMs), ...m });
    console.log(`gt=${Math.round(t - b.startMs)}ms host=${m.hostPct}% edge=${m.edgeClip} barTop=${m.barTop} barH=${m.barH} debtH=${m.debtH} ratio=${m.ratio} marker=${m.mkX},${m.mkY} hand=${m.handX},${m.handY} d=${m.handDist}`);
  }
  if (arg('csv')) {
    fs.mkdirSync(path.dirname(path.resolve(arg('csv'))), { recursive: true });
    fs.writeFileSync(arg('csv'), 'gt,hostPct,edgeClip,barTop,barBot,barH,debtH,ratio,mkX,mkY,handX,handY,handDist,handN\n' +
      rows.map((r) => `${r.t},${r.hostPct},${r.edgeClip},${r.barTop},${r.barBot},${r.barH},${r.debtH},${r.ratio},${r.mkX},${r.mkY},${r.handX},${r.handY},${r.handDist},${r.handN}`).join('\n'));
    console.log(`csv → ${arg('csv')}`);
  }
} else if (MODE === 'window') {
  // reaction-window targeting: for each window of the beat's reaction spec,
  // probe host presence at pre / peak / post + edge-clip, plus the window list
  const tl = buildTimeline(manifestFor(SCRIPT), 30);
  const type = arg('beat');
  const b = beatOf(tl, type, Number(arg('nth', 0)));
  const key = b.beat.scene.sceneKey;
  const run = groupsForRun(tl, type).filter((g) => g.endMs > b.startMs && g.startMs < b.endMs);
  const wins = reactionWindows(key, run);
  console.log(`sceneKey ${key}: ${run.length} groups, ${wins.length} reaction windows`);
  for (const w of wins) console.log(`  window abs ${Math.round(w.absStart)}..${Math.round(w.absEnd)} (groupDur ${Math.round(w.groupDur)}ms)`);
  const rows = [];
  for (const w of wins) {
    for (const [tag, t] of [['pre', w.absStart - 500], ['peak', w.absStart + (w.absEnd - w.absStart) / 2], ['post', w.absEnd + 500]]) {
      drawAt(tl, t);
      const d = ctx.getImageData(0, 0, W, H).data;
      let edge = 0;
      for (let y = 60; y < 1040; y += 2) for (let x = 1893; x < 1920; x += 2) { const i = (y * W + x) * 4; if (IVORY(d[i], d[i + 1], d[i + 2])) edge++; }
      // figure presence: largest ivory cluster in x 1100..1915, y 160..1010 —
      // the presenter's head+face alone is a >1200px connected mass; karaoke
      // words, vessel counters and the caveat chip's top band (y<160) are
      // excluded so text blobs cannot qualify as the figure. Camera lean-in
      // moves the host left of 1560, so the band is wide.
      const x0 = 1100, x1 = 1915, y0 = 160, y1 = 1010;
      const wR = x1 - x0, hR = y1 - y0;
      const mask = new Uint8Array(wR * hR);
      for (let y = 0; y < hR; y++) for (let x = 0; x < wR; x++) {
        const i = ((y0 + y) * W + (x0 + x)) * 4;
        if (IVORY(d[i], d[i + 1], d[i + 2])) mask[y * wR + x] = 1;
      }
      const seen = new Uint8Array(wR * hR);
      let maxCluster = 0, maxRound = 0;
      for (let i = 0; i < mask.length; i++) {
        if (!mask[i] || seen[i]) continue;
        const q = [i]; seen[i] = 1; let cnt = 0, minX = wR, maxX = 0, minY = hR, maxY = 0;
        while (q.length) {
          const j = q.pop(); cnt++;
          const jx = j % wR, jy = (j / wR) | 0;
          if (jx < minX) minX = jx; if (jx > maxX) maxX = jx;
          if (jy < minY) minY = jy; if (jy > maxY) maxY = jy;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = jx + dx, ny = jy + dy;
            if (nx < 0 || ny < 0 || nx >= wR || ny >= hR) continue;
            const k = ny * wR + nx;
            if (mask[k] && !seen[k]) { seen[k] = 1; q.push(k); }
          }
        }
        if (cnt > maxCluster) maxCluster = cnt;
        // the presenter's head: a ROUND ivory mass — a connected cluster with
        // near-square bbox and solid fill. Text banners are flat streaks
        // (aspect >> 1, fill < 0.5) and cannot qualify.
        const bw = maxX - minX + 1, bh = maxY - minY + 1;
        const aspect = bw / bh;
        const fill = cnt / (bw * bh);
        if (cnt >= 2500 && aspect > 0.55 && aspect < 1.8 && fill > 0.55 && cnt > maxRound) maxRound = cnt;
      }
      const present = maxRound >= 2500;
      rows.push({ tag, t: Math.round(t), edge, maxCluster, maxRound, present });
      console.log(`  ${tag} t=${Math.round(t)} headCluster=${maxRound} figureCluster=${maxCluster} present=${present} edgeClip=${edge}`);
    }
  }
  if (arg('csv')) fs.writeFileSync(arg('csv'), 'tag,t,edge,maxCluster,present\n' + rows.map((r) => `${r.tag},${r.t},${r.edge},${r.maxCluster},${r.present ? 1 : 0}`).join('\n'));
} else if (MODE === 'clip') {
  const tl = buildTimeline(manifestFor(SCRIPT), 30);
  const t0 = Number(arg('at', 0));
  const dur = Number(arg('dur-ms', 8000));
  const OUT = arg('out', 'ev.mp4');
  const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba',
    '-s', `${W}x${H}`, '-r', '30', '-i', 'pipe:0', '-vf', 'format=yuv420p',
    '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-movflags', '+faststart', OUT],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < Math.ceil(dur / 1000) * 30; i++) {
    drawAt(tl, t0 + (i / 30) * 1000);
    if (!enc.stdin.write(canvas.toBuffer('raw'))) await new Promise((r) => enc.stdin.once('drain', r));
  }
  enc.stdin.end();
  await new Promise((r) => enc.on('close', r));
  console.log(`clip saved ${OUT}`);
} else if (MODE === 'rig') {
  const { drawStickmanV2 } = require(path.join(BUILD, 'stickman-v2.js'));
  const { POSES } = require(path.join(BUILD, 'stickman.js'));
  const { PALETTE } = require(path.join(BUILD, 'theme.js'));
  ctx.fillStyle = PALETTE.bgTop; ctx.fillRect(0, 0, W, H);
  drawStickmanV2(ctx, 960, 700, 2.65, 5000, { pose: POSES.present, alpha: 1, hostBody: true, scarf: true, look: -0.35 }, 3);
  savePng(arg('out', 'rig.png'));
  const d = ctx.getImageData(0, 0, W, H).data;
  const ivoryRow = (y, x0, x1) => { let n = 0; for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; if (d[i] > 220 && d[i + 1] > 210 && d[i + 2] > 185 && d[i + 2] < 240) n++; } return n; };
  let minX = 9999, maxX = 0, minY = 9999, maxY = 0;
  for (let y = 0; y < H; y++) for (let x = 400; x < 1500; x++) {
    const i = (y * W + x) * 4;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const ivory = r > 220 && g > 210 && b > 185 && b < 240;
    const navy = r > 30 && r < 80 && g > 45 && g < 95 && b > 75 && b < 140;
    const gold = r > 150 && g > 120 && b < 120;
    if (ivory || navy || gold) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  const figH = maxY - minY;
  // skull outline: ivory from the crown to the CHIN GAP — the first row
  // where ivory falls to ~0 after the face (the neck/collar ivory below
  // the gap must not pollute the head height).
  let skullH = 0;
  for (let y = minY + 8; y < minY + Math.round(figH * 0.4); y++) {
    if (ivoryRow(y, minX, maxX) < 8 && y > minY + 40 && ivoryRow(y - 8, minX, maxX) > 25) { skullH = y - minY; break; }
  }
  if (!skullH) skullH = Math.round(figH * 0.25);
  console.log(`[rig 2.65] figure h=${figH}px skull h=${skullH}px heads-tall=${(figH / skullH).toFixed(2)} head-fraction=${(100 * skullH / figH).toFixed(1)}% (target band 4.5-5.2 heads)`);
} else if (MODE === 'kicker') {
  const file = arg('img');
  const im = await loadImage(file);
  const c = createCanvas(im.width, im.height); const cx = c.getContext('2d');
  cx.drawImage(im, 0, 0);
  const d = cx.getImageData(0, 0, im.width, im.height).data;
  let maxX = 0, minX = 9999;
  for (let y = 58; y < 88; y++) for (let x = 570; x < 1918; x++) {
    const i = (y * im.width + x) * 4;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (r > 190 && g > 160 && b > 70 && b < 140 && r - b > 90) { if (x > maxX) maxX = x; if (x < minX) minX = x; }
  }
  console.log(`kicker text px range: ${minX === 9999 ? 'none' : minX}..${maxX} (right edge ${maxX}, frame bound 1919)`);
} else if (MODE === 'glyph') {
  // text-cluster height measurement in a frame region — the U-F floors' pass
  // evidence. Reports every connected cluster (height, width, centroid) whose
  // pixels match the requested color class inside the region.
  // classes: ink | inksoft | inkfaint | navy-on-coral | down | up
  const file = arg('img');
  const x0 = Number(arg('x0', 0)), x1 = Number(arg('x1', 1920));
  const y0 = Number(arg('y0', 0)), y1 = Number(arg('y1', 1080));
  const cls = arg('class', 'ink');
  const im = await loadImage(file);
  const c = createCanvas(im.width, im.height); const gcx = c.getContext('2d');
  gcx.drawImage(im, 0, 0);
  const d = c.getContext('2d').getImageData(0, 0, im.width, im.height).data;
  const match = {
    ink: (r, g, b) => r > 225 && g > 218 && b > 195 && b < 245,
    inksoft: (r, g, b) => r > 160 && r < 205 && g > 170 && g < 210 && b > 185 && b < 225,
    inkfaint: (r, g, b) => r > 115 && r < 155 && g > 130 && g < 165 && b > 150 && b < 180,
    'navy-on-coral': (r, g, b) => r > 25 && r < 55 && g > 40 && g < 60 && b > 65 && b < 85,
    down: (r, g, b) => r > 190 && r - g > 70 && b < 110,
    up: (r, g, b) => g > 130 && g - r > 50 && b > 90 && b < 160,
  }[cls];
  if (!match) throw new Error(`unknown class ${cls}`);
  const wR = x1 - x0, hR = y1 - y0;
  const mask = new Uint8Array(wR * hR);
  for (let y = 0; y < hR; y++) for (let x = 0; x < wR; x++) {
    const i = ((y0 + y) * im.width + (x0 + x)) * 4;
    if (match(d[i], d[i + 1], d[i + 2])) mask[y * wR + x] = 1;
  }
  const seen = new Uint8Array(wR * hR);
  const clusters = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || seen[i]) continue;
    const q = [i]; seen[i] = 1;
    let minX = wR, maxX = 0, minY = hR, maxY = 0, cnt = 0, sx = 0, sy = 0;
    while (q.length) {
      const j = q.pop(); const jx = j % wR, jy = (j / wR) | 0;
      cnt++; sx += jx; sy += jy;
      if (jx < minX) minX = jx; if (jx > maxX) maxX = jx;
      if (jy < minY) minY = jy; if (jy > maxY) maxY = jy;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = jx + dx, ny = jy + dy;
        if (nx < 0 || ny < 0 || nx >= wR || ny >= hR) continue;
        const k = ny * wR + nx;
        if (mask[k] && !seen[k]) { seen[k] = 1; q.push(k); }
      }
    }
    if (cnt < 15) continue;
    clusters.push({ h: maxY - minY + 1, w: maxX - minX + 1, cx: Math.round(x0 + sx / cnt), cy: Math.round(y0 + sy / cnt), cnt });
  }
  clusters.sort((a, b) => b.h - a.h);
  console.log(`glyph clusters in [${x0},${y0}..${x1},${y1}] class=${cls}:`);
  for (const k of clusters.slice(0, 12)) console.log(`  h=${k.h}px w=${k.w}px centroid=(${k.cx},${k.cy}) px=${k.cnt}`);
} else {
  console.log('usage: ev.mjs <dump|at|probe|clip|rig|dead|kicker|glyph|window> [options]');
}
})();
