#!/usr/bin/env node
/**
 * Kaggle / headless full-film renderer — UP-10 (the pipeline constraint).
 *
 * Renders the complete Wealth Resilience film OUTSIDE the browser:
 * the same drawFrame() the studio uses, drawn on node-canvas, muxed by
 * ffmpeg. Runs on Kaggle CPU (or any Linux box with Node 18+, ffmpeg).
 * No Chrome, no WebCodecs, no UI clicks.
 *
 * Usage (Kaggle notebook cell):
 *   !git clone https://github.com/Manoj46-boos/Architecting-Resilience
 *   %cd Architecting-Resilience
 *   !npm install canvas typescript mp4-muxer --no-save
 *   !node tools/render-kaggle.mjs --out /kaggle/working/film.mp4 \
 *        --cut first --fps 30 --width 1920 --height 1080
 *
 *   --guard — render-time collision gate (R6): the collision system the QA
 *   harness runs is enabled IN the render itself, and the render FAILS
 *   (exit 1, every violation listed) if any frame ships content under the
 *   caption pill, past a frame edge or over the fixed furniture. The gate
 *   that used to live only in the harness now guards every uploaded render.
 *
 * Voice (optional; needs network):  !node tools/render-kaggle.mjs --with-voice
 *   - tries the repo's edge-tts service per sentence, caches to ./voice-cache
 *   - falls back to the deterministic word-duration model (what the QA
 *     harness uses), so the render NEVER blocks on the network.
 *
 * Hugging Face upload (optional):  set HF_TOKEN in the environment, then
 *   !node tools/render-kaggle.mjs ... --hf-repo myuser/wealth-resilience
 *
 * Everything is free: node-canvas (LGPL), ffmpeg (LGPL), the repo's own
 * engine, Edge voices (free), fonts bundled in the repo.
 */
import path from 'node:path';
import fs from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createCanvas, registerFont } from 'canvas';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(REPO, '.render-check-build');

// ── args ────────────────────────────────────────────────────────────────────
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const flag = (n) => process.argv.includes(`--${n}`);
const OUT = arg('out', 'film.mp4');
const CUT = flag('cut') ? arg('cut', 'first') : null; // 'first' = the 9-12min first-upload cut
const FPS = Number(arg('fps', 30));
const WIDTH = Number(arg('width', 1920));
const HEIGHT = Number(arg('height', 1080));
// U1a (Part 3 — the collision law is SHIPPING-BLOCKING): the guard is ON
// by default on every render; --no-guard opts out for local drafts only.
// The fatal class widens from pill-only to everything a viewer reads:
// caption plating, reading-text-on-reading-text, host-body plating, frame
// edges, hand-on-text, card padding and caption clearance. A render that
// ships any of these fails loudly.
const GUARD = !flag('no-guard');
const MAXSEC = flag('test') ? Number(arg('test', 4)) : Infinity; // --test 4 → smoke render
const FROM = Number(arg('from', 0));      // chunked render: first frame index
const TO = Number(arg('to', Infinity));   // chunked render: last frame index (exclusive)

// ── 1. compile the engine (same list the QA harness uses) ──────────────────
// R6 follow-up: recompile when ANY source is newer than the build — the old
// exists-only check silently rendered a stale engine after local edits.
const engineSrcs = [
  'theme', 'easing', 'effects', 'stickman', 'stickman-v2', 'charts', 'textfx',
  'collision', 'scene-context', 'scene-props', 'scenes-host', 'scenes-data', 'scenes-text',
  'scenes-wealth', 'scenes-wealth-2', 'scenes-wealth-3',
  'analytics', 'script-data', 'timeline', 'director', 'thumbnail', 'shorts',
].map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts')).filter(fs.existsSync);
const buildStale = !fs.existsSync(path.join(BUILD, 'director.js')) || engineSrcs.some((f) => {
  try { return fs.statSync(f).mtimeMs > fs.statSync(path.join(BUILD, 'director.js')).mtimeMs; } catch { return true; }
});
if (buildStale) {
  const files = engineSrcs;
  execSync(
    ['node_modules/.bin/tsc', ...files, '--outDir', BUILD, '--module', 'commonjs',
     '--moduleResolution', 'node', '--target', 'es2022', '--skipLibCheck',
     '--esModuleInterop', '--resolveJsonModule'].join(' '),
    { stdio: 'inherit', cwd: REPO });
}

// ── 2. fonts (bundled OFL — identical to the browser render) ────────────────
for (const [f, family, weight] of [
  ['Inter-400.ttf', 'Inter', 400], ['Inter-600.ttf', 'Inter', 600], ['Inter-700.ttf', 'Inter', 700],
  ['Fraunces-400.ttf', 'Fraunces', 400], ['Fraunces-600.ttf', 'Fraunces', 600], ['Fraunces-700.ttf', 'Fraunces', 700],
]) registerFont(path.join(REPO, 'public', 'fonts', f), { family, weight: String(weight) });
globalThis.document = { createElement: () => createCanvas(192, 192) };
globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };

// ── 3. build the timeline (voice manifest or the estimate model) ───────────
const { SCRIPT } = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));
// R6: the collision guard in the render path (no-op unless --guard)
const { collisionGuard } = require(path.join(BUILD, 'collision.js'));

const VOICE_DIR = path.join(REPO, 'voice-cache');
const estWords = (text) => {
  const words = text.split(/\s+/).filter(Boolean);
  const out = []; let t = 0;
  for (const w of words) { const d = Math.min(650, 180 + w.length * 38); out.push({ t: Math.round(t), d: Math.round(d), w }); t += d + 45; }
  return { words: out, durMs: Math.round(t) };
};

async function buildManifest(SCRIPT) {
  // VERIFICATION FIX (found re-verifying the panel fixes in the final film):
  // the manifest was built over the module-load `const { SCRIPT }` — the
  // FULL script captured BEFORE the FIRST_UPLOAD_CUT swap, while
  // buildTimeline read the SWAPPED module property. Result: the timeline
  // probed manifest keys with CUT-local chapter indices that resolved to
  // the WRONG chapters' sentences — every cut chapter past the first
  // shipped another chapter's caption words and durations (the film read
  // ch2's IMF-dollar narration over the AT1-lesson host; the AT1 beat
  // itself sat 21s earlier than every dump tool showed, so the B1/B3
  // chunk-3 re-render fixed a chunk that never contained the AT1 scene).
  // The manifest now takes the post-swap script as a PARAMETER — manifest
  // and timeline finally see the same script, exactly what the U1 comment
  // below claims (frame-dump.mjs already did this via SCRIPT_SOURCE).
  const manifest = { lines: {} };
  let voiced = 0;
  for (let ci = 0; ci < SCRIPT.length; ci++) {
    for (let bi = 0; bi < SCRIPT[ci].beats.length; bi++) {
      const beat = SCRIPT[ci].beats[bi];
      const sents = splitSentences(beat.vo);
      for (let si = 0; si < sents.length; si++) {
        const key = `${ci}-${bi}-${si}`;
        const wav = path.join(VOICE_DIR, `${key}.mp3`);
        if (flag('with-voice') && fs.existsSync(wav)) {
          // measured real voice: duration + word alignment from the edge-tts boundary tags
          voiced++;
          const { durMs, words } = readEdgeTimings(wav, key);
          manifest.lines[key] = { key, durationMs: durMs, words };
        } else {
          const { words, durMs } = sents[si] ? estWords(sents[si]) : { words: [], durMs: 600 };
          manifest.lines[key] = { key, durationMs: durMs, words };
        }
      }
    }
  }
  return { manifest, voiced };
}
/** edge-tts emits word boundary events; the repo's studio consumes them —
 *  this reads the cached sidecar json the studio writes, else estimates. */
function readEdgeTimings(wav, key) {
  const side = path.join(VOICE_DIR, `${key}.json`);
  if (fs.existsSync(side)) {
    const j = JSON.parse(fs.readFileSync(side, 'utf8'));
    return { durMs: j.durationMs, words: j.words };
  }
  const dur = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=nw=1:nk=1', wav]).stdout?.trim();
  return { durMs: Math.round(Number(dur || 3) * 1000), words: [] };
}

// ── 4. render every frame → ffmpeg stdin (no temp PNGs: pipe RAW) ───────────
const OPTS = {
  captions: 'karaoke', channelName: 'The Architect',
  nextVideoTitle: 'The 7 Companies That ARE the Market',
  watermark: true, progressBar: true,
};

const canvas = createCanvas(WIDTH, HEIGHT);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';
// UP-3b: NO external design-grid wrapper here — drawFrame owns the mapping
// (it scales its whole pipeline from the REAL canvas size). The old
// renderer-side ctx.scale(sx, sy) + drawFrame's internal scale composited
// to a DOUBLE scale at any resolution ≠ 1920×1080 (a 720p render painted
// only the top-left 44% of the canvas). drawFrame alone is the contract.

(async () => {
  // U1 (Part 3 — SHIP THE 10-12 MINUTE CUT AS THE DEFAULT): the highest
  // RPM/retention leverage in the whole plan, zero new render code — the
  // cut the repo already built (FIRST_UPLOAD_CUT) becomes what a plain
  // render produces; FULL_FILM=1 restores the 20-minute documentary edit.
  // The swap now happens BEFORE buildManifest(): the manifest's sentence
  // keys are chapter-indexed (ci-bi-si), so building it over the full
  // script and then cutting the timeline left every cut chapter past the
  // first reading the WRONG chapter's VO durations (the old --cut path's
  // latent bug). Manifest and timeline now see the same script.
  const sd0 = require(path.join(BUILD, 'script-data.js'));
  const useCut = CUT === 'first' || !process.env.FULL_FILM;
  if (useCut && typeof sd0.FIRST_UPLOAD_CUT !== 'undefined') sd0.SCRIPT = sd0.FIRST_UPLOAD_CUT;
  const { manifest, voiced } = await buildManifest(sd0.SCRIPT);
  const tl = buildTimeline(manifest, FPS);
  // U8 (Part 3 — gate uploads on the repo's own retention lint): the
  // anchor-rotation lint exists in director.ts but nothing ran it. It runs on
  // EVERY render now, plus the one rule it lacked — no 2.5s window without a
  // visual event (a landing, a count-up, an annotation pop, a contact or a
  // camera move). Both must come back clean before a frame is encoded.
  {
    // U8: the retention lints PRINT on every render (the render itself must
    // never block); the UPLOAD GATE (tools/gate-check.mjs) is where they
    // block a publish, exactly as the report prescribes ("gate uploads").
    const { anchorRotationViolations, retentionGaps } = require(path.join(BUILD, 'director.js'));
    const anchorV = anchorRotationViolations(tl);
    const gaps = retentionGaps(tl, 2500);
    if (anchorV.length) {
      console.log(`[retention] anchor-rotation violations (${anchorV.length}) — the upload gate blocks on these:`);
      for (const v of anchorV.slice(0, 8)) console.log(`  ${v.kind} run of ${v.runLen}: ${v.sceneKey} (${v.sceneType})`);
    } else {
      console.log('[retention] anchor rotation: clean');
    }
    if (gaps.length) {
      console.log(`[retention] ${gaps.length} windows >2.5s without a visual event — the upload gate blocks on these:`);
      for (const gp of gaps.slice(0, 8)) console.log(`  ${(gp.fromMs / 1000).toFixed(1)}s–${(gp.toMs / 1000).toFixed(1)}s (${gp.sceneKey})`);
    } else {
      console.log('[retention] 2.5s visual-event law: clean');
    }
  }
  const totalFrames = Math.min(tl.totalFrames, Math.ceil(MAXSEC * FPS));
  const f0 = Math.max(0, Math.min(FROM, totalFrames));
  const f1 = Math.min(totalFrames, TO === Infinity ? totalFrames : Math.min(TO, totalFrames));
  console.log(`[kaggle] ${(totalFrames / FPS / 60).toFixed(1)} min · ${FPS}fps · ${WIDTH}x${HEIGHT} · ${voiced} voiced lines` + (f0 > 0 || f1 < totalFrames ? ` · CHUNK frames ${f0}..${f1}` : ''));

  // rawvideo streamed into ffmpeg (H.264). Chunked verification renders use
  // -preset veryfast; the final unattended Kaggle render keeps 'medium'.
  // VERIFICATION FIX (found by the full-render check): node-canvas's
  // toBuffer('raw') emits BGRA byte order, but the pipe declared
  // 'rgba' — every frame's R and B channels were TRANSPOSED (the
  // Midnight-Reserve navy rendered as warm brown; pixel-probed: film bg
  // (85,66,52) vs the engine's own PNG (54,68,86); R/B-swapped diffs
  // collapsed 20.1 -> 3.1 mean delta). pix_fmt is now 'bgra' — the byte
  // order the buffer actually carries. Pre-existing in every mp4 this
  // tool ever produced; PNG-based evidence was never affected.
  const { spawn } = await import('node:child_process');
  const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${WIDTH}x${HEIGHT}`, '-r', String(FPS), '-i', 'pipe:0',
    '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '19', '-preset', process.env.X264_PRESET || 'medium',
    '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  const buf = canvas.toBuffer('raw');
  // R6: the render-time collision gate — enabled BEFORE the loop, read
  // after EVERY frame (collectViolations runs inside drawFrame and stashes
  // the frame's violations). The render fails loudly on the first list:
  // no uploaded render ships pill/edge/furniture collisions silently.
  const guardHits = [];
  if (GUARD) collisionGuard.enabled = true;
  for (let i = f0; i < f1; i++) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); // reset — drawFrame manages its own stack
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawFrame(ctx, tl, (i / FPS) * 1000, OPTS);
    if (GUARD && collisionGuard.violations.length) {
      for (const v of collisionGuard.violations) {
        guardHits.push({ frame: i, t: +(i / FPS).toFixed(2), id: v.id, kind: v.kind, depth: v.depth });
      }
    }
    // BACKPRESSURE (the OOM fix): 8.3MB raw frames queued faster than x264
    // drains them ballooned the heap to 3.5GB and OOM-killed the render on
    // small boxes (Kaggle included). The writer now awaits the pipe's
    // drain event — the render throttles to the encoder's own pace.
    if (!enc.stdin.write(canvas.toBuffer('raw'))) {
      await new Promise((r) => enc.stdin.once('drain', r));
    }
    if (i % (FPS * 10) === 0) {
      const rate = ((i + 1) / ((Date.now() - t0) / 1000)).toFixed(1);
      console.log(`[kaggle] frame ${i}/${totalFrames} (${rate} fps)`);
    }
  }
  enc.stdin.end();
  await new Promise((r) => enc.on('close', r));
  console.log(`[kaggle] saved ${OUT} (${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB)`);

  // R6: fail loudly on shipped PILL plating — the harness gate moves INTO
  // the render. Pill violations (opaque caption plating scene content) are
  // FATAL: the render exits 1 and lists every one. The deeper audit passes
  // (edge, host-envelope aisle, hand, card padding, caption clearance) print
  // as a counted LEDGER — the film's pre-existing layout debts at this sweep
  // density, visible on every render, tracked for the QA harness.
  if (GUARD) {
    // U1a: the fatal class is every reading surface — pill plating, text on
    // text, host body over content, frame-edge crossings, hand over text,
    // card bottom-padding and caption-clearance intrusions all block ship.
    const FATAL_KIND = (k) => k === undefined || k === 'pill' || k === 'text' || k === 'host'
      || k === 'edge' || k === 'hand' || k === 'cardPad' || k === 'captionClearance' || k === 'contrast';
    const fatal = guardHits.filter((h) => FATAL_KIND(h.kind));
    const ledger = guardHits.filter((h) => !FATAL_KIND(h.kind));
    if (fatal.length) {
      console.error(`[guard] FATAL — ${fatal.length} shipping-blocking violations on ${new Set(fatal.map((h) => h.frame)).size} frames:`);
      for (const h of fatal.slice(0, 40)) {
        const bb = tl.beats.find((x) => x.startMs <= h.t * 1000 && x.endMs > h.t * 1000);
        console.error(`  frame ${h.frame} (t=${h.t}s) ${h.id} [${h.kind}] vs pill — depth ${h.depth}px [beat: ${bb ? bb.beat.scene.type + '/' + bb.beat.scene.sceneKey + ' @beat+' + Math.round(h.t * 1000 - bb.startMs) : 'end'}]`);
      }
      process.exitCode = 1;
    } else {
      console.log('[guard] 0 pill violations — no caption plating shipped');
    }
    if (ledger.length) {
      const byKind = {};
      for (const h of ledger) byKind[h.kind] = (byKind[h.kind] || 0) + 1;
      console.log(`[guard] audit ledger (pre-existing layout debts, non-fatal): ${ledger.length} — `
        + Object.entries(byKind).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}=${n}`).join(' '));
    }
  }

  // ── 5. optional Hugging Face upload (hf token from env) ──────────────────
  if (flag('hf-repo')) {
    const repo = arg('hf-repo');
    const token = process.env.HF_TOKEN || process.env.HUGGINGFACE_TOKEN;
    if (!token) { console.error('[hf] HF_TOKEN not set — skipping upload'); process.exit(0); }
    const type = repo.includes('/datasets') ? 'datasets' : 'repos';
    const api = `https://huggingface.co/${type === 'datasets' ? 'api/datasets' : 'api/repos'}`;
    // create-if-missing (ignore 409 conflict = already exists)
    try {
      const res = await fetch(`${api}/create`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: repo.split('/')[1] || 'wealth-resilience', organization: repo.split('/')[0], private: false }),
      });
      void res;
    } catch { /* exists or no permission — the upload below is the real gate */ }
    const up = await fetch(`https://huggingface.co/${repo}/resolve/main/${path.basename(OUT)}?upload=true`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'video/mp4' },
      body: fs.readFileSync(OUT),
    });
    console.log(up.ok ? `[hf] uploaded to ${repo}` : `[hf] upload failed: ${up.status} ${await up.text()}`);
  }
})();
