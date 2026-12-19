/**
 * manifest-common.cjs — the ONE place the headless path's VO slot model lives.
 *
 * Used by tools/render-kaggle.mjs (the shipping render) and tools/gate-check.mjs
 * (the upload gate) so evidence timing, mix timing, gate timing and render
 * timing can never disagree.
 *
 * UP-8 (WR-1 report — VO NATURALNESS, stage 1): the estimate model
 * underestimated long, listy sentences — 57 of 101 cached lines played
 * time-compressed (p90 1.26x, max 1.42x: "That is impossible." 1.42x). The
 * tuned coefficients (190 + 42·len, cap 820, gap 50) bring the measured
 * distribution to p90 1.15 / compressed 34 (upgrade-patches/UP8-vo-naturalness.mjs
 * prints the audit on the real cache).
 *
 * SAME-LENGTH LAW: the cut's certified runtime is 597,066ms = 17,912 frames
 * @30fps. UP-8's tuned slots and UP-6b's 2s chapter cards change the slot
 * arithmetic; rebalanceToCertified() applies ONE uniform rescale of the
 * manifest's VO slots (words ride the same factor) so the timeline lands on
 * the certified frame count — the film keeps the repo's length, cadence and
 * every certified layout, and the sentence slots stay proportional, so the
 * atempo ratios keep their tuned distribution.
 */
const CERTIFIED_FRAMES = 17912;
const CERTIFIED_MS = 597066;

function estWords(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const out = []; let t = 0;
  for (const w of words) { const d = Math.min(820, 190 + w.length * 42); out.push({ t: Math.round(t), d: Math.round(d), w }); t += d + 50; }
  return { words: out, durMs: Math.round(t) };
}

/** Uniform rescale of the manifest's VO slots (words included) onto the
 *  certified frame count. Idempotent: converged when totalFrames matches. */
function rebalanceToCertified(manifest, buildTimeline, fps, useCut) {
  let tl = buildTimeline(manifest, fps);
  if (!useCut || tl.totalFrames === CERTIFIED_FRAMES) return tl;
  for (let iter = 0; iter < 5 && tl.totalFrames !== CERTIFIED_FRAMES; iter++) {
    const lines = Object.values(manifest.lines);
    const voSum = lines.reduce((a, l) => a + l.durationMs, 0);
    const overhead = tl.durationMs - voSum; // gaps, lead-ins, cards, end hold
    const targetMs = CERTIFIED_FRAMES / fps * 1000 - 16; // mid-frame-bin target
    const k = Math.max(0.4, Math.min(2.5, (targetMs - overhead) / Math.max(1, voSum)));
    for (const l of lines) {
      l.durationMs = Math.max(300, Math.round(l.durationMs * k));
      l.words = l.words.map((w) => ({ t: Math.round(w.t * k), d: Math.round(w.d * k), w: w.w }));
    }
    tl = buildTimeline(manifest, fps);
  }
  return tl;
}

/** U7 (December 2026 review): the VO-cache key namespace for a chapter —
 *  its voiceKeyCi pin (the reorder keeps every cached mp3/sidecar key
 *  stable) or its cut-array position. ONE law, every manifest builder. */
function keyCiFor(chapter, ci) {
  return Number.isFinite(chapter && chapter.voiceKeyCi) ? chapter.voiceKeyCi : ci;
}

/** U5 (December 2026 review, Part 3 — MEASURED SLOTS, NOT ESTIMATE SLOTS):
 *  when the Edge sidecar carries real per-line durations, the slot IS the
 *  measured duration — the voice plays at its natural rate (atempo ~1.0)
 *  instead of being atempo-stretched into a word-count estimate
 *  (the review measured p10 0.78 — a line in ten audibly rushed). */
function measuredOrEstimate(text, sidecar) {
  if (sidecar && sidecar.durationMs > 0 && Array.isArray(sidecar.words) && sidecar.words.length) {
    const realMs = sidecar.durationMs < 50 ? Math.round(sidecar.durationMs * 1000) : sidecar.durationMs;
    if (realMs > 250) {
      return { words: sidecar.words, durMs: realMs, measured: true };
    }
  }
  return { ...estWords(text), measured: false };
}

/** U5: absorb the (target - actual) runtime across the beats' pauseAfter
 *  values (per-iteration change capped at +/-18%, floor 180ms) — the
 *  residual lands in the pauses, never in the voice. Falls back to the
 *  caller's own rebalance when pauses cannot close the gap. */
function rebalanceByPauses(tl, buildTimeline, fps, manifest, targetFrames) {
  const targetMs = (targetFrames / fps) * 1000 - 16;
  for (let iter = 0; iter < 3; iter++) {
    const diff = targetMs - tl.durationMs;
    if (Math.abs(diff) <= 33) break;
    const voSum = Object.values(manifest.lines).reduce((a, l) => a + l.durationMs, 0);
    const gapTotal = Math.max(1, tl.durationMs - voSum);
    const k = 1 + Math.max(-0.18, Math.min(0.18, diff / gapTotal));
    for (const b of tl.beats) {
      b.beat.pauseAfter = Math.max(180, Math.round((b.beat.pauseAfter ?? 350) * k));
    }
    tl = buildTimeline(manifest, fps);
  }
  return tl;
}

module.exports = { CERTIFIED_FRAMES, CERTIFIED_MS, estWords, rebalanceToCertified, keyCiFor, measuredOrEstimate, rebalanceByPauses };
