#!/usr/bin/env node
/**
 * UP-2 — FIX THE CHAPTER→MOOD MUSIC MAP FOR THE 10-MINUTE CUT (High)
 *
 * WHAT IS BROKEN (verified in the shipped render):
 *   tools/render-kaggle.mjs → mixAudioInto() picks each chapter's music by INDEX:
 *       const mood = CHAPTER_MOODS[Math.min(ch.index, CHAPTER_MOODS.length - 1)];
 *   That list was built for the 6-chapter FULL film. The first-upload cut has
 *   4 chapters whose indices do not line up, so the shipped film plays:
 *       ch0 cold open      → 'still'      ✓ correct
 *       ch1 custody risk   → 'structural' ✗ designed mood was 'exposure'
 *       ch2 borrowing/LTV  → 'counsel'    ✗ designed mood was 'current'
 *       ch3 stress test   → 'exposure'   ✗ designed mood was 'apex' — the film's
 *                                                   CLIMAX plays the calmest bed
 *   The emotional arc is flattened and inverted exactly where it must rise.
 *
 * THE FIX — map by chapter ID, not index. Apply this to mixAudioInto() in
 * tools/render-kaggle.mjs (drop-in replacement for the mood line + helper).
 *
 * Kaggle-safe, free tools only. The beds sf2-exposure-*.wav / sf2-current-*.wav /
 * sf2-apex-*.wav already exist in public/beds (they ship with the repo).
 */
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
console.log(`[UP2] patch text below — apply inside mixAudioInto() in tools/render-kaggle.mjs
(run this file for a copy-pasteable version; it also verifies the needed beds exist.)

const needed = ['exposure', 'current', 'apex', 'still', 'structural', 'counsel'];
for (const mood of needed) {
  const have = fs.existsSync(path.join(REPO, 'public', 'beds', 'sf2-' + mood + '-0.wav'));
  console.log('  sf2-' + mood + '-0.wav ' + (have ? 'EXISTS' : 'MISSING — run: node scripts/render-bed.mjs'));
}

━━━ THE PATCH ━━━

BEFORE (tools/render-kaggle.mjs, inside mixAudioInto):
  const CHAPTER_MOODS = ['still', 'structural', 'exposure', 'counsel', 'current', 'apex'];
  ...
    const mood = CHAPTER_MOODS[Math.min(ch.index, CHAPTER_MOODS.length - 1)];

AFTER:
  const CHAPTER_MOODS = ['still', 'structural', 'exposure', 'counsel', 'current', 'apex'];
  // UP-2: mood by chapter ID — correct for BOTH the full film and FIRST_UPLOAD_CUT.
  // The cut reuses the full film's chapter ids ('ch1', 'ch3', 'ch6') plus its own
  // ('cut-liquidity'); index-based mapping silently mis-scored 3 of 4 cut chapters.
  const MOOD_BY_CHAPTER_ID = {
    ch1: 'still',          // cold open — "Owned is not accessible"
    ch2: 'structural',    // jurisdiction & currency
    ch3: 'exposure',      // custody & counterparty risk
    ch4: 'counsel',       // legal asset protection
    ch5: 'current',       // liquidity / borrowing against a portfolio
    ch6: 'apex',          // the combined stress test + close
    'cut-liquidity': 'current',
  };
  ...
    // inside the per-chapter loop of mixAudioInto:
    const cutChapters = tl.chapters.map((c, i) => sd0.SCRIPT[i]?.id ?? c.title);
    const mood =
      MOOD_BY_CHAPTER_ID[cutChapters[ch.index]] ??
      CHAPTER_MOODS[Math.min(ch.index, CHAPTER_MOODS.length - 1)];
    const variant = ch.index % 4;

NOTE: sd0.SCRIPT is the post-swap (cut) script — required at mixAudioInto's scope,
      exactly like buildManifest's VERIFICATION FIX. Pass it in or re-require.
`);
