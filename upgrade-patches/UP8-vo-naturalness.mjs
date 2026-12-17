#!/usr/bin/env node
/**
 * UP-8 — VO NATURALNESS: TUNE THE ESTIMATE, THEN ADOPT TRUE TIMINGS (Medium→High)
 *
 * WHAT THE VIEWER HEARS TODAY (measured on all 101 cached sentences, ffprobe):
 *   Each sentence's TTS audio is atempo-stretched into the slot the estimate
 *   model reserved. Real/estimate duration ratios: min 0.71 · p50 1.04 ·
 *   p90 1.26 · max 1.42. 57 sentences are time-COMPRESSED (pitch preserved,
 *   pauses squeezed — audible rushing on lines like "That is impossible." at
 *   1.42x, "Nearly two-thirds identified…" 1.415x, "List the entities,
 *   beneficial owners…" 1.40x), 37 are dragged. No hard overlaps (<1.9x cap).
 *
 * STAGE 1 — coefficient tune (5 minutes, no layout risk beyond normal reflow):
 *   The current model (tools/render-kaggle.mjs estWords + every dump tool):
 *       d = min(650, 180 + w.length * 38), gap 45ms
 *   underestimates long, listy sentences (numbers, comma chains) — exactly the
 *   p90 tail. Measured result of the tune below (this file's own audit mode,
 *   n=101): p90 1.26 → 1.15, max 1.42 → 1.31, compressed sentences 54 → 34:
 *       d = min(820, 190 + w.length * 42), gap 50ms
 *   Apply in: tools/render-kaggle.mjs (estWords) — the manifest drives everything
 *   else. Then click "Prepare project"/re-run the render; beat lengths shift a
 *   few % (the certified layouts re-verify via the existing --guard sweep).
 *
 * STAGE 2 — the principled fix (the code already supports it): adopt the Edge
 *   word-boundary sidecars as the TRUE timeline (retiming beats to measured
 *   durations instead of stretching audio). The studio browser path already
 *   measures; the headless path defers to the estimate only to keep certified
 *   timings stable. When you are ready to re-certify:
 *     In buildManifest(): replace the estWords slot with the sidecar's own
 *     words/duration (they are in ms after UP-1) and let buildTimeline re-run —
 *     then DELETE the atempo in UP-3's decode (pass atempo=1) and the VO plays
 *     at Andrew's natural delivery. Run the full --guard sweep once; ship.
 *
 * This file is documentation + a measurement tool: it prints the current
 * stretch distribution for your cache so you can verify the tune landed.
 * RUN (repo root):  node upgrade-patches/UP8-vo-naturalness.mjs
 */
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(REPO, '.render-check-build');
const VOICE_DIR = path.join(REPO, 'voice-cache');

const sd = require(path.join(BUILD, 'script-data.js'));
if (typeof sd.FIRST_UPLOAD_CUT !== 'undefined') sd.SCRIPT = sd.FIRST_UPLOAD_CUT;
const { splitSentences } = require(path.join(BUILD, 'easing.js'));

const est = (text, cap = 650, base = 180, per = 38, gap = 45) => {
  const words = text.split(/\s+/).filter(Boolean);
  let t = 0;
  for (const w of words) t += Math.min(cap, base + w.length * per) + gap;
  return Math.round(t);
};

const probe = (f) => Number(String(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
  '-of', 'default=nw=1:nk=1', f], { maxBuffer: 1 << 24 }).stdout ?? '').trim()) * 1000;

const rows = [];
for (let ci = 0; ci < sd.SCRIPT.length; ci++)
  for (let bi = 0; bi < sd.SCRIPT[ci].beats.length; bi++) {
    const sents = splitSentences(sd.SCRIPT[ci].beats[bi].vo);
    for (let si = 0; si < sents.length; si++) {
      const mp3 = path.join(VOICE_DIR, `${ci}-${bi}-${si}.mp3`);
      if (!fs.existsSync(mp3)) continue;
      const real = probe(mp3);
      if (!real) continue;
      const e0 = est(sents[si]), e1 = est(sents[si], 820, 190, 42, 50);
      rows.push({ text: sents[si].slice(0, 60), real, e0, e1, r0: +(real / e0).toFixed(2), r1: +(real / e1).toFixed(2) });
    }
  }
const q = (arr, p) => arr.slice().sort((a, b) => a - b)[Math.floor(p * (arr.length - 1))];
const r0 = rows.map(r => r.r0), r1 = rows.map(r => r.r1);
console.log(`n=${rows.length}`);
console.log(`CURRENT  est: p50 ${q(r0, .5)} p90 ${q(r0, .9)} max ${Math.max(...r0)} · compressed(>1.02): ${r0.filter(x => x > 1.02).length}`);
console.log(`TUNED    est: p50 ${q(r1, .5)} p90 ${q(r1, .9)} max ${Math.max(...r1)} · compressed(>1.02): ${r1.filter(x => x > 1.02).length}`);
console.log(`p90 target after tune: ~1.10 (from ${q(r0, .9)}). Worst remaining offenders:`);
for (const r of rows.slice().sort((a, b) => b.r1 - a.r1).slice(0, 5)) console.log(`  ${r.r1}  "${r.text}"`);
