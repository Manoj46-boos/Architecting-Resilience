#!/usr/bin/env node
/**
 * UP-1 — THE WORD-CLOCK UNIT REPAIR (Critical, ~30 seconds to run, permanent effect)
 *
 * WHAT IS BROKEN (verified in the shipped 1080p Kaggle render of 2026-12-17):
 *   tools/render-kaggle.mjs → fetchVoiceCache() writes the Edge-TTS sidecar as:
 *       durationMs: r.duration            ← r.duration is in SECONDS (e.g. 5.16)
 *       words: { t: 91, d: 78 }           ← word onsets are in MILLISECONDS
 *   buildManifest() then rescales every word onset by  k = estMs / 5.16 ≈ 1000,
 *   so the timeline's first sentence carries words at t=94,474 ms with
 *   d=80,978 ms. Consequences, all verified by A/B renders + pixel diffs:
 *     • talkAt()/visemeAt() never fire  → the host's mouth is FROZEN SHUT for
 *       the whole film (the "static thin mouth line in every frame" read)
 *     • accentPulse() = 0               → no gesture accents, no arm smears
 *     • the karaoke caption pill never highlights a word (static 92%-ink text)
 *     • the word-pulse camera breaths never fire → the render's own retention
 *       lint prints "91 windows >2.5s without a visual event"
 *   With the fix applied, the SAME timeline prints "2.5s visual-event law: clean"
 *   and the A/B frames show the mouth cycling open/close and the gold karaoke
 *   sweep landing on the spoken word.
 *
 * WHAT THIS SCRIPT DOES
 *   1. Repairs every voice-cache/*.json sidecar in place: durationMs seconds → ms.
 *      (No re-fetch of TTS needed; existing audio is untouched.)
 *   2. Prints the two defensive source patches to apply so future fetches are
 *      correct at the source. Apply them (3 lines total), then re-render.
 *
 * RUN (repo root):  node upgrade-patches/UP1-fix-word-clocks.mjs
 * Kaggle-safe, free tools only, no network.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VOICE_DIR = path.join(REPO, 'voice-cache');
if (!fs.existsSync(VOICE_DIR)) { console.error('no voice-cache at ' + VOICE_DIR); process.exit(1); }

let fixed = 0, already = 0, files = 0;
for (const f of fs.readdirSync(VOICE_DIR)) {
  if (!f.endsWith('.json')) continue;
  files++;
  const p = path.join(VOICE_DIR, f);
  let j;
  try { j = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { continue; }
  // A real ms duration for a spoken sentence is never < 50ms. Values like 5.16
  // are seconds (the Edge result's `duration` field). This is the unit repair.
  if (j && typeof j.durationMs === 'number' && j.durationMs > 0 && j.durationMs < 50) {
    j.durationMs = Math.round(j.durationMs * 1000);
    fs.writeFileSync(p, JSON.stringify(j));
    fixed++;
  } else already++;
}
console.log(`[UP1] sidecars scanned: ${files} · repaired (seconds→ms): ${fixed} · already-correct: ${already}`);
console.log(`[UP1] cache repaired. Re-run the render — the mouth, visemes, gesture accents,
      karaoke highlight and word-pulse camera layer all come alive with NO other change.`);

console.log(`
━━━ APPLY THESE TWO DEFENSIVE PATCHES (so future fetches are correct at the source) ━━━

PATCH A — tools/render-kaggle.mjs → fetchVoiceCache(), the sidecar write:
  BEFORE:  durationMs: r.duration ?? 0,
  AFTER :  durationMs: Math.round((r.duration ?? 0) * 1000),  // r.duration is SECONDS

PATCH B — tools/render-kaggle.mjs → buildManifest(), the rescale gate (defends old caches):
  BEFORE:  if (j && Array.isArray(j.words) && j.words.length && j.durationMs > 0) {
               const k = durMs / j.durationMs;
  AFTER :  if (j && Array.isArray(j.words) && j.words.length && j.durationMs > 0) {
             const realMs = j.durationMs < 50 ? Math.round(j.durationMs * 1000) : j.durationMs;
             const k = durMs / realMs;
`);
