/**
 * Shorts pipeline — 9:16 vertical exports from the SAME engine (panel P2-2,
 * audit §7). Same-niche Shorts raise long-form performance rather than
 * cannibalise it, and the engine already renders any frame at any time —
 * the vertical format is layout work, not new engineering.
 *
 * v6 (audit P2-2) — the six strongest beats now compose NATIVELY in 9:16.
 * The v4/v5 crop path survives only as a fallback for spans that fall
 * outside the six native moments. One layout grammar across all six, so
 * the channel's Shorts read as a system, not six one-offs:
 *
 *   y  ~210–350   title band (2 lines max, mobile-first) + gold rule
 *   y  ~380–1080  hero visual, composed FOR the phone, optical centre 730
 *   y ~1116–1264  karaoke caption pill — centre ≈ 62% of frame height,
 *                 the swipe-through sweet spot, clear of the Shorts UI
 *   y ~1320–1700  presenter zone (bottom-left, clear of the action rail)
 *   y ~1730       channel mark
 *
 * Everything reuses the free, deterministic engine — renderVideo() with a
 * drawOverride. Each 60s Short renders in ~2–4 min on the 8 GB Dell.
 */

import { drawFrame, RenderOptions } from './director';
import { collisionGuard, resetGuard, collectViolations } from './collision';
import { drawCaptions } from './textfx';
import { Timeline } from './timeline';
import { paintBg, scenePlate, PALETTE, TONE, card, rgba, roundRect, setFont, FONT_DISPLAY, FONT_UI } from './theme';
import { renderVideo } from './encode';
import { getSharedAudioContext } from './audio';
import { clamp01, easeOutCubic, easeInOutCubic, easeInOutSine, lerp, springTo } from './easing';
import { bokehField, drawK3D, lightRays, sparkles } from './effects';
import { Stickman, blendPose, POSES } from './stickman';
import { drawStickmanV2, talkAt } from './stickman-v2';
import { gauge, barRow, lineChart, wrapText } from './charts';
import { glowBlob } from './theme';

/** AUDIT-2 / §10.5 (report Phase 4): the chapter tone rotation director.ts
 *  uses (same array, same indices — the Short travels the same color
 *  journey its parent beat lives in). */
const SHORT_TONES: Array<'up' | 'down' | 'gold' | 'neutral'> = [
  'neutral', 'up', 'down', 'down', 'up', 'neutral', 'gold', 'up', 'gold',
];

/** AUDIT-2 / §10.5: while the FACE-FIRST entry window is open, the native
 *  drawers' bottom-zone host stays suppressed (the entry host owns the
 *  frame) — set by drawShortFrame before the native drawer runs, consumed
 *  by drawShortHost. Pure function of (tMs, spec) per frame. */
let hostZoneFrom = Infinity;

/** U9: the Short's guard ledger — every violation the 16:9 fallback frame
 *  collected during a Shorts render (read by the harness after render). */
export const shortGuardViolations: Array<{ frame: string; id: string; kind: string; depth: number }> = [];

/** 100-JUDGE PANEL / Phase 4 item 4.4 — THE 5% RAIL MARGIN RULE.
 *  The packaging board (D-11) caught two native drawers whose content rode
 *  "within ~5% of the right action rail": the pump's household column ended
 *  at x 994 and the K's micro-labels right-aligned at x 1008 — both INSIDE
 *  the Shorts action rail's own zone (~x 980-1000+), where the like/share/
 *  comment column plates them on device. The rule: a native drawer keeps a
 *  5%-of-width (54px) operating margin CLEAR of that rail zone — which lands
 *  on x 940, the same certified bound the bars drawer has run since the
 *  round-2 panel caught its value pill under the rail. One shared bound,
 *  three drawers: pump and K now join bars at x ≤ 940. */
const RAIL_SAFE_RIGHT = 940;

/** v6 (audit P2-2): every strong moment composes natively — no crop.
 *  P1-4 (report): + 'bars' (barsCompare) and 'journey' (chartJourney) —
 *  the two data-scene families the report called out, both reusing the
 *  long-form's own chart renderers at 9:16 geometry. */
export type NativeMode = 'k' | 'text' | 'stats' | 'paradox' | 'gauge' | 'pump' | 'bars' | 'journey'
  | 'pfq' | 'custody' | 'at1' | 'ltv' | 'stress' | 'map';

export interface ShortSpec {
  /** timeline ms where the short starts */
  startMs: number;
  /** duration of the short (ms) — P1-4: 35-45s, not 50s */
  durMs: number;
  /** headline shown in the top band */
  title: string;
  /** P1-4 (report): hook re-statements — a bold banner re-hooks the
   *  scroller at ~15s and ~30s (each shows for ~2.4s). */
  hooks?: string[];
  /** which 1080-wide slice of the 1920 design grid to crop: 0..0.44 (0.22 ≈ center).
   *  Fallback only — v6 renders the six strongest beats natively. */
  cropX: number;
  /** compose this moment NATIVELY in 9:16 instead of cropping the 16:9 frame */
  native?: NativeMode;
}

/** The six strongest vertical moments in the current script — all native.
 *  P1-4 (report) re-cut: 50s → 35-45s (the measured Shorts sweet spot for
 *  explainers), NUMBER-FIRST titles (the digit is the hook), and a hook
 *  re-statement every 15s so the swipe decision has to be made three times. */
export function pickShortMoments(tl: Timeline): ShortSpec[] {
  const byType = (t: string) => tl.beats.find((b) => b.beat.scene.type === t);
  const mk = (
    type: string,
    title: string,
    native: NativeMode,
    durMs: number,
    hooks: string[],
    cropX = 0.22,
    lead = 300
  ): ShortSpec | null => {
    const b = byType(type);
    if (!b) return null;
    return { startMs: b.startMs + lead, durMs, title, hooks, cropX, native };
  };
  // WR — the six wealth-resilience moments, re-cut for the phone:
  // loss-first hooks, the 12-second group rhythm, and the reaction
  // windows (the AT1 twist, the LTV crossing) anchored inside each cut.
  const list = [
    mk('portfolioQuestions', 'You own it. Can you use it?', 'pfq', 42_000,
      ['3 questions your portfolio chart can’t answer', 'owned ≠ accessible']),
    mk('custodySplit', 'Your deposit is a loan to the bank.', 'custody', 38_000,
      ['a deposit = a claim against the bank', 'custody is a different contract'], 0.2),
    mk('at1Timeline', 'The bond that went to zero. Then didn’t.', 'at1', 42_000,
      ['FINMA wrote AT1 down in 2023', 'a Swiss court overturned it in 2025'], 0.2),
    mk('ltvMath', '30% LTV. Then the phone rings.', 'ltv', 40_000,
      ['$10M collateral. $3M loan.', 'a 30% fall = a collateral call'], 0.1),
    mk('stressTest', '4 shocks. One page. Zero excuses.', 'stress', 42_000,
      ['custodian out for 30 days', 'markets fall. calls still arrive'], 0.2),
    mk('exposureMap', 'The one page worth saving.', 'map', 40_000,
      ['the exposure map + 4 questions', 'save it. share it with your coordinator'], 0.2),
  ];
  return list.filter((x): x is ShortSpec => x !== null);
}

/** The beat active at an absolute timeline time. */
function beatAt(tl: Timeline, tMs: number) {
  for (const b of tl.beats) {
    if (tMs >= b.startMs && tMs < b.endMs) return b;
  }
  return tl.beats.length ? tl.beats[tl.beats.length - 1] : undefined;
}

/** Scene type active at an absolute timeline time. */
function beatSceneTypeAt(tl: Timeline, tMs: number): string | undefined {
  return beatAt(tl, tMs)?.beat.scene.type;
}

/** Scene props of the beat active at tMs. */
function scenePropsAt(tl: Timeline, tMs: number): Record<string, any> {
  return (beatAt(tl, tMs)?.beat.scene as Record<string, any>) || {};
}

// ── the v6 native layout grammar (audit P2-2) ────────────────────────────────

/** Caption pill bottom edge: centre lands ≈ 62% of 1920 = 1190. */
const CAPTION_BASE_NATIVE = 1260;
/** Presenter ground line.
 *  100-JUDGE PANEL / PHASE 1 item 4 — THE SHORTS RE-STAGE (report §6
 *  Phase 1: "character at 2-3x current scale, center-weighted, REACTING
 *  to the K… Shorts retention lives in the first 1.5s and dies with
 *  corner-postage-stamp characters"). 1450 → 1640: the host no longer
 *  lives in a bottom-left presenter zone — he stands CENTER-WEIGHTED at
 *  x 540, feet at 1640 (72px above the bottom engagement band's rule at
 *  1712), his face band clearing the opaque caption pill's top (1164)
 *  so the eyes and glasses always read above the karaoke pill. The pill
 *  plates his chest — standard platform captioning-over-speaker
 *  grammar; the opaque backing keeps every word legible. */
const HOST_GROUND = 1640;
/** The re-staged host's persistent scale: 1.12 → 2.3 (2.05× — inside the
 *  audit's 2-3x band). The entry close-up (below) rides 2.6.
 *  P8 (SHORTS STAGING, 100-judge audit §13): the figure was one static
 *  postage-stamp pose across every Short — the audit's fix: a bigger,
 *  staged cast. 2.3 → 2.9 (+26% linear): the head top sits ≈1640 − 241×2.9
 *  ≈ 941, still clearing the caption pill's top (1164) by 220px; the body
 *  core envelope (±88×2.9 ≈ ±255 → x 285-795) stays inside the frame. The
 *  per-mode gesture/reaction system below is the staged-pose pass. */
const HOST_SCALE_SHORTS = 2.9;

/** v6: the host — CENTER-WEIGHTED, 2.05× the old postage stamp, feet on
 *  HOST_GROUND, clear of the pill (face above), clear of the bottom band
 *  (feet at 1640). `react` (0..1) blends the SHOCK pose — the gasp the
 *  'k' Short plays while the letter tears itself into its two arms above
 *  his head ("REACTING to the K", report §6 Phase 1). The mode-k call
 *  site drives react off the K's own formation clock; every other mode
 *  presents. Gesture choice per mode keeps the hands out of the content
 *  band: at 2.3 the reach-up tops ≈y1068 — below every native drawer's
 *  content bottom (≈1050) — and 'talkB'-class gestures hang lower. */
function drawShortHost(
  ctx: CanvasRenderingContext2D,
  tl: Timeline,
  tMs: number,
  gesture: string,
  alpha: number,
  look: number,
  seed: number,
  react = 0
): void {
  if (alpha <= 0) return;
  // AUDIT-2 / §10.5: suppressed while the face-first entry host owns the
  // frame (see drawShortFrame).
  if (tMs < hostZoneFrom) return;
  const speaking = tl.voIntervals.some((v) => tMs >= v.start - 150 && tMs <= v.end + 250);
  let pose = Stickman.poseAt(tMs, { gesture, speaking });
  // 100-JUDGE PANEL / Phase 1 item 4 — REACTING TO THE K: the shock
  // blend (brows 0.95, arms up, gasp jaw) rides the reaction envelope.
  if (react > 0.02) pose = blendPose(pose, POSES.shock, clamp01(react * 1.1));
  let talk = 0;
  const line = tl.captionLines.find((l) => tMs >= l.start - 120 && tMs <= l.end + 260);
  if (line && speaking) {
    talk = talkAt(tMs - line.start, line.words.map((w) => w.t - line.start));
  }
  // the reaction gasp holds the mouth open (the P0-4 grammar: talk floor
  // under a live reaction)
  talk = Math.max(talk, 0.85 * react);
  drawStickmanV2(ctx, 540, HOST_GROUND, HOST_SCALE_SHORTS, tMs, { pose, alpha, look, talk, jaw2x: react > 0.3 ? 1.6 : 1 }, seed);
}

/** Small centered source credit above the channel mark (data scenes). */
function drawShortSource(ctx: CanvasRenderingContext2D, source: string | undefined): void {
  if (!source) return;
  ctx.save();
  setFont(ctx, 28, 400, FONT_UI); // v9 (D-07): floor
  // FRAME-LEDGER FIX (short2 — the source line ghosted BEHIND the host):
  // the centered tag sat in the presenter's feet zone (x 540, y 1690).
  // It left-aligns to the rail-safe margin — its own lane, never plated.
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.textAlign = 'left';
  ctx.fillText(`Source: ${source}`, 90, 1690);
  ctx.restore();
}

/**
 * v6 (audit P2-2) — hard-cut statement beats, composed NATIVELY for 9:16.
 * The 16:9 scene sets these lines at 108px serif — ~1200px wide, wider than
 * any 1080 crop window, so the cropped Short truncated mid-word. Here the
 * lines auto-fit the vertical canvas with the same Fraunces/gold language,
 * the underline sweep, sparkles and the host fully in frame.
 */
function drawNativeVerticalText(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tl: Timeline,
  tMs: number
): void {
  bokehField(ctx, W, H, tMs, { intensity: 0.85, seed: 221, gold: 0.45 });
  lightRays(ctx, W, H, tMs, { alpha: 0.4 });

  const beat = beatAt(tl, tMs);
  const lines = ((beat?.beat.scene as any)?.lines as string[]) || [];
  const t = beat ? Math.max(0, tMs - beat.startMs) : tMs % 4000;
  const SERIF = FONT_DISPLAY; // v5 (audit P1-1): bundled Fraunces

  // auto-fit: the widest line must clear the 72px safe margins
  const maxTextW = W - 72 * 2;
  let size = 92;
  setFont(ctx, size, 700, SERIF);
  let widest = Math.max(1, ...lines.map((ln) => ctx.measureText(ln).width));
  if (widest > maxTextW) size = Math.max(46, Math.floor((size * maxTextW) / widest));

  const bandCy = 700; // optical centre of the v6 hero zone
  const step = size * 1.22;
  lines.forEach((ln, i) => {
    const ap = clamp01((t - 160 - i * 620) / 700);
    if (ap <= 0) return;
    ctx.save();
    ctx.globalAlpha = ap;
    ctx.textAlign = 'center';
    const scale = 0.94 + 0.06 * (ap >= 1 ? 1 : ap);
    ctx.translate(W / 2, bandCy + (i - (lines.length - 1) / 2) * step + step / 2);
    ctx.scale(scale, scale);
    setFont(ctx, size, 700, SERIF);
    ctx.fillStyle = i === 1 ? PALETTE.goldDeep : PALETTE.ink;
    ctx.fillText(ln, 0, 0);
    ctx.restore();
  });

  // gold underline sweep under the statement block
  const up2 = clamp01((t - 1500) / 700);
  if (up2 > 0) {
    ctx.save();
    ctx.globalAlpha = up2;
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const w = 380 * up2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - w / 2, bandCy + ((lines.length - 1) / 2) * step + step);
    ctx.lineTo(W / 2 + w / 2, bandCy + ((lines.length - 1) / 2) * step + step);
    ctx.stroke();
    ctx.restore();
  }
  if (t > 1800) sparkles(ctx, W / 2, bandCy, tMs, 1800, { count: 10, radius: 240 }); // PANEL-12/P2-4: dead t0 fixed

  // host counting on fingers — center-weighted, 2.3× (Phase 1 item 4)
  const hp = clamp01((t - 2200) / 600);
  if (hp > 0) drawShortHost(ctx, tl, tMs, 'count2', hp, -0.6, 31);
}

/**
 * v6 (audit P2-2) — the diverge-K moment, composed NATIVELY for 9:16.
 * Reuses the 16:9 scene's exact visual language (growing teal/coral arms →
 * 9-layer 3D K → arm labels → host) re-centred for the phone: K at the
 * hero zone's optical centre, labels right-aligned hard against a 72px safe
 * margin, host in the presenter zone, nothing amputated at any edge.
 */
function drawNativeVerticalK(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tl: Timeline,
  tMs: number
): void {
  bokehField(ctx, W, H, tMs, { intensity: 1, seed: 21, gold: 0.6 });
  lightRays(ctx, W, H, tMs, { alpha: 0.5 });

  const kx = W * 0.5;
  const ky = 730; // optical centre of the v6 hero zone (380–1080)

  const beat = tl.beats.find((b) => tMs >= b.startMs && tMs < b.endMs);
  const t = beat ? Math.max(0, tMs - beat.startMs) : tMs % 4000;
  // P2-5 (audit Table 4 — "K at max scale"): the K grows from 210 to 300
  // as the reveal completes — the payoff moment fills the hero band
  // (span 415–1045 at full growth, clear of the caption zone 1116+).
  // FRAME-LEDGER FIX (short0 — K GRAPHIC CLIPPED BY THE FRAME BOTTOM): the
  // 3D letter's ink reaches ky + ~1.31·S once the extrude walls, stroke
  // width and round caps stack (300 → y 1123) — the K's lower wall crossed
  // the caption band's top edge. The report's own words: "the K clip is a
  // bounds assertion away from fixed". Growth caps at 278: worst-case ink
  // bottom 730 + 1.31·278 = 1094 — 22px above the caption zone, asserted
  // here in the geometry.
  const S_MAX = 278;
  if (730 + 1.31 * S_MAX > 1116 - 20) throw new Error('shorts:K-bounds — the K3D bottom enters the caption band');
  const S = 210 + (S_MAX - 210) * clamp01((t - 3000) / 1200);

  const growP = clamp01((t - 400) / 2300);
  const upP = clamp01((t - 400) / 1900);
  const dnP = clamp01((t - 1100) / 1900);

  ctx.save();
  ctx.lineCap = 'round';
  if (upP > 0) {
    ctx.strokeStyle = PALETTE.up;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(kx, ky + S * 0.1);
    ctx.lineTo(kx + S * 1.15 * upP, ky - S * 1.05 * upP);
    ctx.stroke();
    const g = ctx.createRadialGradient(kx + S * 1.15 * upP, ky - S * 1.05 * upP, 0,
      kx + S * 1.15 * upP, ky - S * 1.05 * upP, 42);
    g.addColorStop(0, rgba(PALETTE.up, 0.4));
    g.addColorStop(0.6, rgba(PALETTE.up, 0.14));
    g.addColorStop(1, rgba(PALETTE.up, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(kx + S * 1.15 * upP, ky - S * 1.05 * upP, 42, 0, Math.PI * 2);
    ctx.fill();
  }
  if (dnP > 0) {
    ctx.strokeStyle = PALETTE.down;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(kx, ky + S * 0.1);
    ctx.lineTo(kx + S * 1.15 * dnP, ky + S * 1.05 * dnP);
    ctx.stroke();
    const g = ctx.createRadialGradient(kx + S * 1.15 * dnP, ky + S * 1.05 * dnP, 0,
      kx + S * 1.15 * dnP, ky + S * 1.05 * dnP, 42);
    g.addColorStop(0, rgba(PALETTE.down, 0.4));
    g.addColorStop(0.6, rgba(PALETTE.down, 0.14));
    g.addColorStop(1, rgba(PALETTE.down, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(kx + S * 1.15 * dnP, ky + S * 1.05 * dnP, 42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // the full K fades in as the arms complete (the arms ARE the K)
  if (growP > 0.55) {
    const kA = clamp01((growP - 0.55) / 0.45);
    ctx.save();
    ctx.globalAlpha = kA;
    drawK3D(ctx, kx, ky, S, 1, tMs);
    ctx.restore();
    const dotA = clamp01((t - 2600) / 600);
    if (dotA > 0) {
      ctx.save();
      ctx.globalAlpha = dotA;
      ctx.fillStyle = PALETTE.up;
      ctx.beginPath();
      ctx.arc(kx + S * 0.9, ky - S * 0.82, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.down;
      ctx.beginPath();
      ctx.arc(kx + S * 0.9, ky + S * 0.82, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // arm labels — right-aligned against the RAIL-safe margin (4.4) so they
  // can never clip (the crop path cut “THE MARKET” at the window edge) and
  // never ride under the Shorts action rail: they end at RAIL_SAFE_RIGHT.
  // Both labels MIRROR around their arm tips (market 60-65px above its tip
  // clamped to the y-350 shelf, mood 0.2·S below its tip) and each carries
  // a short LEADER TICK from its inner edge to its tip — the film's own
  // pill-leader grammar — so the pair reads as anchored annotations, not
  // floating type. The up label's tip-relative slot keeps it clear of the
  // arm stroke (above the tip), the tip glow and the 2-row title band.
  const lblA = clamp01((t - 3000) / 700);
  if (lblA > 0) {
    ctx.save();
    ctx.globalAlpha = lblA;
    setFont(ctx, 30, 700);
    ctx.textAlign = 'right';
    const mktY = Math.min(ky - S * 1.05 - 60, 350);
    const moodY = ky + S * 1.25;
    ctx.fillStyle = PALETTE.up;
    ctx.fillText('THE MARKET', RAIL_SAFE_RIGHT, mktY);
    ctx.fillStyle = PALETTE.down;
    ctx.fillText('THE MOOD', RAIL_SAFE_RIGHT, moodY);
    // the leader ticks — 30px hairlines angled at each tip (2.5px, the
    // label's own tone at 0.6); drawn after the labels so they read as
    // ONE annotation unit
    const tipUpX = kx + S * 1.15, tipUpY = ky - S * 1.05;
    const tipDnX = kx + S * 1.15, tipDnY = ky + S * 1.05;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(PALETTE.up, 0.6 * lblA);
    ctx.beginPath();
    ctx.moveTo(RAIL_SAFE_RIGHT - ctx.measureText('THE MARKET').width - 14, mktY - 6);
    ctx.lineTo(tipUpX + 14, tipUpY - 12);
    ctx.stroke();
    ctx.strokeStyle = rgba(PALETTE.down, 0.6 * lblA);
    ctx.beginPath();
    ctx.moveTo(RAIL_SAFE_RIGHT - ctx.measureText('THE MOOD').width - 14, moodY - 26);
    ctx.lineTo(tipDnX + 14, tipDnY + 16);
    ctx.stroke();
    // PHASE 1 item 4 companion: the K's naming label moves ABOVE the
    // letterform (ky − S·1.18). At the old ky + S·1.6 slot the label sank
    // into the caption pill's band at full growth — and under the
    // re-staged 2.3× host it would have printed straight across his
    // face. Above the K it reads as the object's NAMEPLATE, always
    // visible, 36px under the title band at max growth.
    setFont(ctx, 40, 700, FONT_DISPLAY);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText('the K-shaped economy', kx, ky - S * 1.18);
    ctx.restore();
  }

  // host presenting, center-weighted below the letter — REACTING to the K
  // while the arms tear (the shock blend eases out as the letter completes)
  // 100-JUDGE PANEL / Phase 1 item 4 (report §6 Phase 1).
  const relT = Math.max(0, tMs - (beat ? beat.startMs : 0));
  const reactK = clamp01((relT - 500) / 500) * (1 - clamp01((relT - 1900) / 800));
  drawShortHost(ctx, tl, tMs, 'present', clamp01(t / 400), 0.85, 5, reactK);
}

/**
 * v6 (audit P2-2) — the margin wall (statCards), composed NATIVELY for
 * 9:16. The 16:9 scene lays three cards in a 1700px row — no crop window
 * can hold even two. Here the three cards stack full-width with big-serif
 * numerals sized for a phone screen, tone accent bars, tag chips, and the
 * same card()/TONE design language as the long-form video.
 */
function drawNativeVerticalStats(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tl: Timeline,
  tMs: number
): void {
  bokehField(ctx, W, H, tMs, { intensity: 0.9, seed: 61, gold: 0.45 });
  lightRays(ctx, W, H, tMs, { alpha: 0.4 });

  const beat = beatAt(tl, tMs);
  const t = beat ? Math.max(0, tMs - beat.startMs) : tMs % 4000;
  const s = scenePropsAt(tl, tMs);
  const cards = ((s.cards as any[]) || []).slice(0, 3);

  const x = 84;
  const w = W - 84 * 2; // 912
  const h = 210;
  // P2-5 (100-judge audit, Table 4 — "12.4% as a FULL-BLEED number"): the
  // phone panel scored the stat Short 3/10 for thumb-stop — "nobody
  // thumb-stops for a pale green rectangle" (the opening 600ms was empty
  // atmosphere). The Short now OPENS on the number itself: 12.4% slams in
  // at ~300px display serif, full-bleed gold, with the loss kicker under
  // it — the swipe decision frame IS the statistic — then dissolves as
  // the card stack lands.
  const openP = clamp01(t / 260) * clamp01((1750 - t) / 550);
  if (openP > 0) {
    ctx.save();
    ctx.globalAlpha = openP;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, 300, 700, FONT_DISPLAY);
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.fillText('12.4%', W / 2, 880);
    setFont(ctx, 46, 700, FONT_UI);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText('of it reached you', W / 2, 1010);
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, W / 2 - 220, 1050, 440 * clamp01(t / 400), 8, 4);
    ctx.fill();
    ctx.restore();
  }
  cards.forEach((c, i) => {
    const p = clamp01((t - 600 - i * 800) / 900);
    if (p <= 0) return;
    const y = 380 + i * 232;
    const tone = TONE(c.tone || 'up');
    ctx.save();
    ctx.globalAlpha = Math.min(1, p * 1.6);
    ctx.translate(0, (1 - easeOutCubic(p)) * 26);
    card(ctx, x, y, w, h, { r: 26 });
    // tone accent bar
    ctx.fillStyle = tone.main;
    roundRect(ctx, x + 34, y + 26, 64 * p, 7, 3.5);
    ctx.fill();
    // big numeral — display serif, phone-legible
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, 84, 700, FONT_DISPLAY);
    ctx.fillStyle = tone.main;
    ctx.fillText(String(c.big), x + 40, y + 118);
    // tag chip, top-right, clear of the numeral
    if (c.tag) {
      setFont(ctx, 28, 600, FONT_UI); // v9 (D-07): 24→28 floor
      const tw = ctx.measureText(c.tag).width;
      const tagX = x + w - 40 - tw - 28;
      if (tagX > x + 260) {
        ctx.fillStyle = tone.soft;
        roundRect(ctx, tagX, y + 28, tw + 28, 36, 18);
        ctx.fill();
        ctx.fillStyle = tone.main;
        ctx.fillText(c.tag, tagX + 14, y + 52);
      }
    }
    // label, up to two wrap lines
    setFont(ctx, 28, 600, FONT_UI); // v9 (D-07): floor
    ctx.fillStyle = PALETTE.inkSoft;
    let line = '';
    const words = String(c.label).split(' ');
    let ly = y + 158;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > w - 80 && line) {
        ctx.fillText(line, x + 40, ly);
        ly += 30;
        line = word;
        if (ly > y + 188) break;
      } else {
        line = test;
      }
    }
    if (line && ly <= y + 190) ctx.fillText(line, x + 40, ly);
    ctx.restore();
    if (t > 1400 + i * 800 && t < 1400 + i * 800 + 900) {
      sparkles(ctx, x + w / 2, y + 60, tMs, t - (1400 + i * 800), { count: 8, radius: 130 });
    }
  });

  drawShortSource(ctx, s.source as string);
  drawShortHost(ctx, tl, tMs, 'present', clamp01((t - 1000) / 600), 0.5, 19);
}

/**
 * v6 (audit P2-2) — PARADOX resolves into the K, composed NATIVELY for
 * 9:16. Same choreography as the 16:9 scene: the word appears, the coral
 * strike cuts it, the K rises, the three takeaway lines land.
 */
function drawNativeVerticalParadox(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tl: Timeline,
  tMs: number
): void {
  bokehField(ctx, W, H, tMs, { intensity: 0.9, seed: 55, gold: 0.55 });
  lightRays(ctx, W, H, tMs, { alpha: 0.45 });

  const beat = beatAt(tl, tMs);
  const t = beat ? Math.max(0, tMs - beat.startMs) : tMs % 4000;
  const cx = W / 2;

  // the word "PARADOX" appears, then strikes through
  const wp = clamp01(t / 700);
  const sp = clamp01((t - 1400) / 600);
  ctx.save();
  ctx.globalAlpha = wp;
  ctx.textAlign = 'center';
  setFont(ctx, 84, 700, FONT_DISPLAY);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('PARADOX', cx, 500);
  if (sp > 0) {
    ctx.strokeStyle = PALETTE.down;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    const sw = 560;
    ctx.beginPath();
    ctx.moveTo(cx - sw / 2, 464);
    ctx.lineTo(cx - sw / 2 + sw * easeOutCubic(sp), 448);
    ctx.stroke();
  }
  ctx.restore();

  // resolves into K + takeaway lines
  const kp = clamp01((t - 2200) / 900);
  if (kp > 0) {
    ctx.save();
    ctx.globalAlpha = kp;
    drawK3D(ctx, cx, 800, 130, 1, tMs);
    ctx.restore();
  }
  const lines = [
    'record highs — and most of the country left behind',
    'because most of it was never really in the market',
    'and those in it have more riding on it than ever',
  ];
  lines.forEach((ln, i) => {
    const lp = clamp01((t - 2800 - i * 700) / 700);
    if (lp <= 0) return;
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.textAlign = 'center';
    setFont(ctx, 28, 600, FONT_UI);
    ctx.fillStyle = i === 2 ? PALETTE.goldDeep : PALETTE.inkSoft;
    ctx.fillText(ln, cx, 975 + i * 48);
    ctx.restore();
  });

  drawShortHost(ctx, tl, tMs, 'aha', clamp01((t - 600) / 500), 0.5, 23);
}

/**
 * v6 (audit P2-2) — the recession-odds gauge, composed NATIVELY for 9:16.
 * The 16:9 scene splits debates-left / gauge-right; the phone stacks them:
 * both camps' quotes as full-width cards, the coin-flip gauge centred
 * beneath at hero scale, the 48% chip cradled under the dial.
 */
function drawNativeVerticalGauge(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tl: Timeline,
  tMs: number
): void {
  bokehField(ctx, W, H, tMs, { intensity: 0.9, seed: 161, gold: 0.4 });
  lightRays(ctx, W, H, tMs, { alpha: 0.4 });

  const beat = beatAt(tl, tMs);
  const t = beat ? Math.max(0, tMs - beat.startMs) : tMs % 4000;
  const s = scenePropsAt(tl, tMs);

  // both camps, stacked full-width
  const debates = ((s.debates as any[]) || []).slice(0, 2);
  debates.forEach((d, i) => {
    const ap = clamp01((t - 400 - i * 600) / 700);
    if (ap <= 0) return;
    const x = 84;
    const w = W - 84 * 2;
    const y = 380 + i * 138;
    ctx.save();
    ctx.globalAlpha = ap;
    card(ctx, x, y, w, 124, { r: 24 });
    setFont(ctx, 28, 700, FONT_UI); // v9 (D-07): floor
    ctx.textAlign = 'left';
    ctx.fillStyle = i === 0 ? PALETTE.up : PALETTE.down;
    ctx.fillText(d.who, x + 36, y + 44);
    setFont(ctx, 28, 600, FONT_UI); // v9 (D-07): 24→28 floor
    ctx.fillStyle = PALETTE.inkSoft;
    let line = '';
    const words = String(d.line).split(' ');
    let ly = y + 84;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > w - 72 && line) {
        ctx.fillText(line, x + 36, ly);
        ly += 28;
        line = word;
        if (ly > y + 112) break;
      } else {
        line = test;
      }
    }
    if (line && ly <= y + 114) ctx.fillText(line, x + 36, ly);
    ctx.restore();
  });

  // the gauge, centred at hero scale
  gauge(ctx, {
    cx: W * 0.5, cy: 870, r: 160,
    value: (s.gaugeTo as number) || 48,
    p: clamp01((t - 1200) / 2200),
    t,
    label: 'Zandi\u2019s model · most alarmed point',
  });

  // coin flip chip, cradled under the dial
  const cp = clamp01((t - 3200) / 700);
  if (cp > 0 && s.coinChip) {
    ctx.save();
    ctx.globalAlpha = cp;
    setFont(ctx, 28, 700, FONT_UI); // v9 (D-07): floor
    const txt = s.coinChip as string;
    const tw = ctx.measureText(txt).width;
    const x = W * 0.5 - tw / 2 - 28;
    const y = 940;
    ctx.fillStyle = PALETTE.goldWash;
    roundRect(ctx, x, y, tw + 56, 56, 28);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = PALETTE.gold;
    roundRect(ctx, x, y, tw + 56, 56, 28);
    ctx.stroke();
    ctx.fillStyle = PALETTE.goldDeep;
    ctx.textAlign = 'left';
    ctx.fillText(txt, x + 28, y + 37);
    ctx.restore();
  }

  drawShortSource(ctx, s.source as string);
}

/**
 * v6 (audit P2-2) — the gas pump, composed NATIVELY for 9:16. The pump
 * becomes the hero at full width; the two households sit side-by-side
 * beneath it — same country, same price shock, two different roads.
 */
function drawNativeVerticalPump(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tl: Timeline,
  tMs: number
): void {
  bokehField(ctx, W, H, tMs, { intensity: 0.9, seed: 151, gold: 0.5 });
  lightRays(ctx, W, H, tMs, { alpha: 0.45 });

  const beat = beatAt(tl, tMs);
  const t = beat ? Math.max(0, tMs - beat.startMs) : tMs % 4000;
  const s = scenePropsAt(tl, tMs);

  // the pump (hero, centred)
  const px = W * 0.5;
  const py = 380;
  const ap = clamp01(t / 800);
  ctx.save();
  ctx.globalAlpha = ap;
  card(ctx, px - 120, py, 240, 370, { r: 26 });
  ctx.fillStyle = PALETTE.goldWash;
  roundRect(ctx, px - 95, py + 30, 190, 120, 18);
  ctx.fill();
  setFont(ctx, 44, 700, FONT_DISPLAY);
  ctx.fillStyle = PALETTE.goldDeep;
  ctx.textAlign = 'center';
  ctx.fillText('GAS', px, py + 102);
  // price digits roll
  const roll = (t / 300) % 10;
  setFont(ctx, 40, 700, FONT_UI);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`$${(3.2 + Math.abs(Math.sin(roll)) * 0.9).toFixed(2)}`, px, py + 220);
  // hose
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px + 120, py + 60);
  ctx.quadraticCurveTo(px + 200, py + 120, px + 150, py + 210);
  ctx.stroke();
  ctx.restore();
  // PHASE 1 round 3 (panel: coins "emanate from the GAS badge rather than
  // the $/GAL readout; the top coin overlaps the A of GAS"): any upward
  // coin path from the price display must cross the GAS screen plate —
  // an unownable, colliding prop. The P2-3 precedent on the 16:9 pump
  // applies verbatim: the pump's money story IS its rolling price display;
  // the coins are GONE. (The ownerWorker coin flow remains — there the
  // coins are the fired transfer between two characters.)

  // two household cards, side by side
  // PANEL-9 R7l (stat text overflowing into the neighbour card): the cards
  // were 456 wide at x=84/540 — touching with ZERO gap — and the 38px stat
  // lines were drawn unmeasured, so 'driving · barely changed' (~500px) ran
  // ~110px past its 392px text column into the LOWER-INCOME card (flagged
  // on the S6 render). Cards are now 444 wide with a 16px gutter, and each
  // stat auto-shrinks to its column (floor 26px) or wraps to two rows.
  // 100-JUDGE PANEL / Phase 4 item 4.4 (D-11 — the 5% RAIL MARGIN RULE):
  // the right card's edge landed at x 996-1012 — inside the Shorts action
  // rail's zone. The pair re-grids INSIDE the rail-safe window AND reads
  // composed, not trimmed: 140px margins BOTH sides (140..528 / 552..940),
  // the row's optical centre at the frame's own 540, symmetric against the
  // pump above it. Same auto-shrink text columns, caps and timing.
  const cards = ((s.cards as any[]) || []).slice(0, 2);
  cards.forEach((c, i) => {
    const cap = clamp01((t - 1000 - i * 900) / 800);
    if (cap <= 0) return;
    const x = i === 0 ? 140 : 552;
    const cw2 = 388;
    const y = 780;
    ctx.save();
    ctx.globalAlpha = cap;
    ctx.translate(0, (1 - easeOutCubic(cap)) * 40);
    const tone = TONE(c.tone);
    card(ctx, x, y, cw2, 250, { r: 26 });
    // the who header — MEASURED (4.4 round 2): at the 388px card the 28px
    // caps header ('LOWER-INCOME HOUSEHOLDS' ≈ 385px) overran the 324px
    // interior and printed past the card's right edge — the panel caught it
    // on the re-grade. It now wraps to two measured rows when it would not
    // fit, the tone rule drops under the second row, and the stat block
    // keeps its y+140 start.
    const whoTxt = String(c.who).toUpperCase();
    setFont(ctx, 28, 700, FONT_UI); // v9 (D-07): floor
    ctx.fillStyle = tone.main;
    ctx.textAlign = 'left';
    const maxHW = cw2 - 64;
    let ruleY = y + 72;
    if (ctx.measureText(whoTxt).width <= maxHW) {
      ctx.fillText(whoTxt, x + 32, y + 52);
    } else {
      // split at the space nearest the width balance
      const wds = whoTxt.split(' ');
      let l1 = '';
      for (const wd of wds) {
        const test = l1 ? l1 + ' ' + wd : wd;
        if (ctx.measureText(test).width > maxHW && l1) break;
        l1 = test;
      }
      const l2 = whoTxt.slice(l1.length).trim();
      ctx.fillText(l1, x + 32, y + 46);
      ctx.fillText(l2, x + 32, y + 76);
      ruleY = y + 94;
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = rgba(tone.main, 0.4);
    ctx.beginPath();
    ctx.moveTo(x + 32, ruleY);
    ctx.lineTo(x + 180, ruleY);
    ctx.stroke();
    const maxSW = cw2 - 64;
    let sy = y + 140;
    ((c.stats as string[]) || []).slice(0, 2).forEach((st, j) => {
      let size = 38;
      setFont(ctx, size, 700, FONT_UI);
      while (ctx.measureText(st).width > maxSW && size > 26) {
        size -= 2;
        setFont(ctx, size, 700, FONT_UI);
      }
      ctx.fillStyle = j === 0 ? tone.main : PALETTE.ink;
      if (ctx.measureText(st).width <= maxSW) {
        ctx.fillText(st, x + 32, sy);
        sy += 56;
      } else {
        const words = String(st).split(' ');
        const rows2: string[] = [];
        let line = '';
        for (const wd of words) {
          const test = line ? line + ' ' + wd : wd;
          if (ctx.measureText(test).width > maxSW && line) {
            rows2.push(line);
            line = wd;
          } else {
            line = test;
          }
        }
        if (line) rows2.push(line);
        rows2.slice(0, 2).forEach((r) => {
          ctx.fillText(r, x + 32, sy);
          sy += 36;
        });
      }
    });
    ctx.restore();
  });

  if (t > 3000) sparkles(ctx, px, py + 180, tMs, 3000, { count: 8, radius: 150 }); // PANEL-12/P2-4: dead t0 fixed
  // PHASE 1 item 4: the pump Short carries the SAME center-weighted host
  // the other native moments own — the last drawer without a presenter.
  // His head band (top 1042) sits below the household cards' bottom (1050)
  // — an 8px dome overlap reads as natural depth (the figure stands in
  // front of the cards' lower edge, the divergeK second-character grammar).
  drawShortHost(ctx, tl, tMs, 'present', clamp01((t - 1200) / 600), 0.5, 25);
  drawShortSource(ctx, s.source as string);
}

/**
 * P1-4 (report) — barsCompare, composed NATIVELY for 9:16. The 16:9 scene
 * lays its comparison bars across a 1300px row — any crop window amputates
 * the labels. Here the SAME barRow renderer (identical label / track /
 * gradient / value-pill grammar as the film) runs full-width, stacked in the
 * hero zone, with the flip counter and remember chip compacted below and
 * the presenter in the presenter zone.
 */
function drawNativeVerticalBars(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tl: Timeline,
  tMs: number
): void {
  bokehField(ctx, W, H, tMs, { intensity: 0.9, seed: 71, gold: 0.45 });
  lightRays(ctx, W, H, tMs, { alpha: 0.4 });

  const beat = beatAt(tl, tMs);
  const t = beat ? Math.max(0, tMs - beat.startMs) : tMs % 4000;
  const s = scenePropsAt(tl, tMs);
  const bars = ((s.bars as any[]) || []).slice(0, 4);

  const x = 84;
  // rail-safe width (ends x 940, clear of the Shorts action rail ~x 980+):
  // the longest bar's value pill lands past the bar's end, so the bar row
  // must stop short of the full 912px (round-2 panel caught '+20% best'
  // running under the rail at w=912)
  const w = 856;
  const yMax = (s.yMax as number) || Math.max(...bars.map((b) => b.value), 1) * 1.15;
  const rowH = 128;
  const y0 = 402;
  bars.forEach((b, i) => {
    const p = clamp01((t - 400 - i * 620) / 900);
    if (p <= 0) return;
    // rail-safe tag: the barRow tag chip lands ~300px past the bar's end —
    // on the longest bar that crosses the Shorts action rail (round-2 panel
    // caught '+20% best' at x~1080). The chip drops when it wouldn't fit
    // inside x 940; the value pill (which fits) always stays.
    let tag: string | undefined = b.tag;
    if (tag) {
      setFont(ctx, 28, 600, FONT_UI);
      const bw = Math.max(30, (b.value / yMax) * w * clamp01(p / 0.55));
      if (x + bw + 18 + 108 + ctx.measureText(tag).width + 30 > 940) tag = undefined;
    }
    barRow(ctx, {
      x, y: y0 + i * rowH, w, rowH,
      label: b.label, value: b.value, maxV: yMax,
      p, tone: b.tone, tag,
    });
    if (t > 1300 + i * 620 && t < 1300 + i * 620 + 800) {
      sparkles(ctx, x + w * 0.5, y0 + i * rowH + 40, tMs, t - (1300 + i * 620), { count: 8, radius: 140 });
    }
  });

  // flip counter (ownership rate) — compact card under the bars
  const fc = s.flipCounter as any | undefined;
  if (fc) {
    const ap = clamp01((t - 2600) / 900);
    if (ap > 0) {
      const fy = y0 + bars.length * rowH + 8;
      ctx.save();
      ctx.globalAlpha = ap;
      card(ctx, x, fy, w, 118, { r: 24 });
      setFont(ctx, 58, 700, FONT_DISPLAY);
      ctx.fillStyle = PALETTE.down;
      ctx.textAlign = 'left';
      const v = fc.from + (fc.to - fc.from) * easeOutCubic(ap);
      ctx.fillText(`${v.toFixed(0)}%`, x + 36, fy + 76);
      setFont(ctx, 28, 600, FONT_UI); // v9 (D-07): floor
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.fillText(fc.label, x + 190, fy + 52);
      ctx.fillStyle = PALETTE.goldDeep;
      ctx.fillText(fc.tag, x + 190, fy + 88);
      ctx.restore();
    }
  }

  // remember chip — the scene's kicker, gold language, centred
  // P9 (DEFECT FIX — CHIP vs CAPTION PILL): the chip rode y 1040 — its
  // bottom (1094) grazed the 2-row caption pill's top (~1100) and the
  // audit's short-1 exhibit caught it clipped mid-word behind the pill.
  // It rides 60px higher (y 980, bottom 1034 — 66px clear of the worst
  // 2-row pill) and enters on the P5 spring instead of a hard alpha.
  const rc = s.rememberChip as string | undefined;
  if (rc) {
    const ap = clamp01((t - 3600) / 800);
    if (ap > 0) {
      setFont(ctx, 28, 600, FONT_UI); // v9 (D-07): floor
      const tw = ctx.measureText(rc).width;
      const cx = W / 2 - tw / 2 - 28;
      const cy = 980;
      const enterE = springTo(0, 1, Math.min(Math.max(t - 3600, 0), 420), 200, 24);
      ctx.save();
      ctx.globalAlpha = ap;
      ctx.translate(0, (1 - enterE) * 14);
      ctx.fillStyle = PALETTE.goldWash;
      roundRect(ctx, cx, cy, tw + 56, 54, 27);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = PALETTE.gold;
      roundRect(ctx, cx, cy, tw + 56, 54, 27);
      ctx.stroke();
      ctx.fillStyle = PALETTE.goldDeep;
      ctx.textAlign = 'left';
      ctx.fillText(rc, cx + 28, cy + 36);
      ctx.restore();
    }
  }

  drawShortSource(ctx, s.source as string);
  drawShortHost(ctx, tl, tMs, 'present', clamp01((t - 900) / 600), 0.5, 19);
}

/**
 * P1-4 (report) — chartJourney, composed NATIVELY for 9:16. The film's own
 * lineChart renderer (draw-on animation, annotations, bands, dated x-axis)
 * at full phone width in the hero zone, with the legend above and up to two
 * extra-stat chips below. The chart IS the hero — no cropping, no letterbox.
 */
function drawNativeVerticalJourney(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tl: Timeline,
  tMs: number
): void {
  bokehField(ctx, W, H, tMs, { intensity: 0.9, seed: 81, gold: 0.4 });
  lightRays(ctx, W, H, tMs, { alpha: 0.4 });

  const beat = beatAt(tl, tMs);
  const t = beat ? Math.max(0, tMs - beat.startMs) : tMs % 4000;
  const s = scenePropsAt(tl, tMs);
  const bt = beat ? Math.max(0, tMs - beat.startMs) : tMs;

  const series = ((s.series as any[]) || []).map((sr) => ({
    name: sr.name as string,
    tone: sr.tone as string,
    points: sr.points as [number, number][],
  }));
  const single = series.length
    ? series
    : [{ name: '', tone: 'up', points: (s.points as [number, number][]) || [] }];

  // legend (multi-series only), above the chart
  if (series.length > 1) {
    single.forEach((sr, i) => {
      const lx = 84 + i * 470;
      const ap = clamp01((t - 250 - i * 180) / 450);
      ctx.save();
      ctx.globalAlpha = ap;
      ctx.fillStyle = TONE(sr.tone).main;
      roundRect(ctx, lx, 420, 46, 12, 6);
      ctx.fill();
      setFont(ctx, 28, 600, FONT_UI); // v9 (D-07): floor
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.textAlign = 'left';
      ctx.fillText(sr.name, lx + 58, 432);
      ctx.restore();
    });
  }

  // the chart — the film's own renderer, hero zone. Width ends at x 940 so
  // right-edge annotations stay clear of the Shorts action rail (~x 980+).
  const extraStats = ((s.extraStats as any[]) || []).slice(0, 2);
  const chartH = extraStats.length ? 470 : 540;
  lineChart(ctx, {
    x: 84, y: 460 + (series.length > 1 ? 34 : 0), w: 856, h: chartH,
    series: single,
    annotations: (s.annotations as any[]) || [],
    band: s.band as any,
    peakBand: s.peakBand as any,
    p: clamp01(t / 2600),
    t,
    yFormat: ((s.yFormat as string) || 'index') as any,
    xLabels: [
      { at: 0, label: 'last Oct' },
      { at: 11, label: 'Mar' },
      { at: 20, label: 'Jun' },
      { at: 40, label: 'today' },
    ],
    revealFrac: s.phase === 'recovery' ? Math.max(0.75, clamp01((bt - 800) / 4000)) : undefined,
    // PHASE 3 item 3.2: the short's draw completes at t=2600 — the endpoint
    // dot pops on its 140ms scale-in instead of hard-swapping.
    doneAt: 2600,
    // PHASE 3 item 3.1: the slide search's camera-safe right bound — the
    // short frame's right margin (1080 − 45), no trucks in the short camera
    slideRightMax: 1035,
  });

  // extra stat chips below the chart (rail-safe width, matching the chart)
  extraStats.forEach((st, i) => {
    const ap = clamp01((bt - 1400 - i * 500) / 700);
    if (ap <= 0) return;
    const c = TONE(st.tone || 'default');
    const cy = 460 + (series.length > 1 ? 34 : 0) + chartH + 26 + i * 78;
    ctx.save();
    ctx.globalAlpha = ap;
    ctx.fillStyle = c.soft;
    roundRect(ctx, 84, cy, 856, 66, 33);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = rgba(c.main, 0.4);
    roundRect(ctx, 84, cy, 856, 66, 33);
    ctx.stroke();
    setFont(ctx, 36, 700, FONT_UI);
    ctx.fillStyle = c.main;
    ctx.textAlign = 'left';
    ctx.fillText(st.big, 120, cy + 46);
    setFont(ctx, 28, 600, FONT_UI); // v9 (D-07): floor
    ctx.fillStyle = PALETTE.inkSoft;
    const label = st.label.length > 42 ? st.label.slice(0, 41) + '…' : st.label;
    ctx.fillText(label, 250, cy + 43);
    ctx.restore();
  });

  drawShortSource(ctx, s.source as string);
  drawShortHost(ctx, tl, tMs, 'present', clamp01((t - 1000) / 600), 0.5, 23);
}


// ── U9 (Part 3 — the six WR moments, composed NATIVELY for 9:16) ─────────────
// One layout grammar per moment, all in the film's own material language
// (navy glass cards, champagne hairlines, porcelain ink, emerald/copper
// tones). Hero zone y 380-1080; the title band, captions, host zone and
// engagement band are drawn by drawShortFrame around whichever drawer runs.

/** The beat-relative clock every drawer shares. */
function shortClock(tl: Timeline, tMs: number): { t: number; bt: number } {
  const beat = beatAt(tl, tMs);
  return {
    t: beat ? Math.max(0, tMs - beat.startMs) : tMs % 4000,
    bt: beat ? Math.max(0, tMs - beat.startMs) : tMs % 4000,
  };
}

/** Shared glass card + gold hairline (the film's card language). */
function shortCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 18, alpha = 0.95): void {
  ctx.fillStyle = `rgba(27, 42, 69, ${alpha})`;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.gold, 0.45);
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

/** A tone dot + label chip (the film's qChip language, vertical-safe). */
function shortChip(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, tone: string, alpha = 1): number {
  setFont(ctx, 34, 700);
  let size = 34;
  while (ctx.measureText(text).width > 760 && size > 24) { size -= 1; setFont(ctx, size, 700); }
  const w = ctx.measureText(text).width + 88;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(27, 42, 69, 0.94)';
  roundRect(ctx, x, y, w, 52, 12);
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.gold, 0.45);
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 52, 12);
  ctx.stroke();
  ctx.fillStyle = tone;
  ctx.beginPath(); ctx.arc(x + 30, y + 26, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 52, y + 27);
  ctx.restore();
  return w;
}

/** 01 · the portfolio that asks three questions — statement + chips. */
function drawNativeVerticalPfq(ctx: CanvasRenderingContext2D, W: number, _H: number, tl: Timeline, tMs: number): void {
  const { t } = shortClock(tl, tMs);
  bokehField(ctx, W, 1920, tMs, { intensity: 0.7, seed: 221, gold: 0.4 });
  // the statement card — portrait register
  const cardP = clamp01(t / 400);
  if (cardP > 0) {
    const x = 72, y = 392, w = W - 144, h = 470;
    ctx.save();
    ctx.globalAlpha = cardP;
    ctx.translate(0, (1 - easeOutCubic(cardP)) * 26);
    shortCard(ctx, x, y, w, h, 22);
    setFont(ctx, 34, 700);
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('A CLEAN PORTFOLIO', x + 36, y + 44);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    setFont(ctx, 30, 600);
    ctx.textAlign = 'right';
    ctx.fillText('REDACTED', x + w - 36, y + 44);
    const rows = [
      { pct: 34, tone: PALETTE.goldDisplay }, { pct: 22, tone: PALETTE.upVivid },
      { pct: 18, tone: PALETTE.upVivid }, { pct: 16, tone: PALETTE.sage }, { pct: 10, tone: PALETTE.sage },
    ];
    rows.forEach((r, i) => {
      const rp = clamp01((t - 220 - i * 90) / 300);
      if (rp <= 0) return;
      const ry = y + 108 + i * 68;
      ctx.globalAlpha = cardP * rp;
      ctx.fillStyle = 'rgba(120, 130, 150, 0.34)';
      roundRect(ctx, x + 36, ry, 190, 26, 6); ctx.fill();
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      setFont(ctx, 26, 600);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('REDACTED', x + 46, ry + 14);
      ctx.fillStyle = 'rgba(120, 130, 150, 0.3)';
      roundRect(ctx, x + 246, ry + 2, w - 400, 22, 8); ctx.fill();
      ctx.fillStyle = rgba(r.tone, 0.85);
      roundRect(ctx, x + 246, ry + 2, (w - 400) * (r.pct / 40) * easeOutCubic(rp), 22, 8); ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      setFont(ctx, 28, 700);
      ctx.textAlign = 'right';
      ctx.fillText(`${r.pct}%`, x + w - 36, ry + 14);
    });
    ctx.restore();
  }
  // the three questions — stacked chips
  const qs = [
    { q: 'WHO HOLDS IT?', tone: PALETTE.up },
    { q: 'WHAT LAW APPLIES?', tone: PALETTE.down },
    { q: 'WHEN CAN YOU USE IT?', tone: PALETTE.goldDisplay },
  ];
  qs.forEach((qd, i) => {
    const qp = clamp01((t - 700 - i * 240) / 480);
    if (qp <= 0) return;
    ctx.save();
    ctx.globalAlpha = qp;
    ctx.translate((1 - easeOutCubic(qp)) * -40, 0);
    shortChip(ctx, qd.q, 72, 906 + i * 78, qd.tone);
    ctx.restore();
  });
  drawShortSource(ctx, scenePropsAt(tl, tMs).source as string | undefined);
  // U9 round 2: no persistent host on the WR drawers — the face-first entry
  // close-up carries the character; the content owns the whole hero band
  // (the 2.9x standing host plated these scenes' chips and cards).
}

/** 02 · the two contracts — deposit vs custodied security. */
function drawNativeVerticalCustody(ctx: CanvasRenderingContext2D, W: number, _H: number, tl: Timeline, tMs: number): void {
  const { t } = shortClock(tl, tMs);
  bokehField(ctx, W, 1920, tMs, { intensity: 0.7, seed: 222, gold: 0.35 });
  const cards = [
    { head: 'A BANK DEPOSIT', status: 'A CLAIM AGAINST THE BANK', tone: PALETTE.down, y: 392 },
    { head: 'A CUSTODIED SECURITY', status: 'AN OWNERSHIP INTEREST', tone: PALETTE.upVivid, y: 742 },
  ];
  cards.forEach((C, i) => {
    const cp = clamp01((t - 200 - i * 420) / 620);
    if (cp <= 0) return;
    ctx.save();
    ctx.globalAlpha = cp;
    ctx.translate(0, (1 - easeOutCubic(cp)) * 30);
    const x = 72, w = W - 144, h = 296;
    shortCard(ctx, x, C.y, w, h, 20);
    ctx.fillStyle = rgba(C.tone, 0.16);
    roundRect(ctx, x, C.y, w, 64, 20); ctx.fill();
    setFont(ctx, 38, 700);
    ctx.fillStyle = C.tone;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(C.head, x + 32, C.y + 34);
    const sp = clamp01((t - 700 - i * 420) / 500);
    if (sp > 0) {
      ctx.globalAlpha = cp * sp;
      setFont(ctx, 44, 700, FONT_DISPLAY);
      ctx.fillStyle = PALETTE.inkDeep;
      wrapText(ctx, C.status, w - 72, 44, 700).forEach((ln, li) => ctx.fillText(ln, x + 32, C.y + 128 + li * 52));
    }
    ctx.restore();
  });
  // the vs medallion between the cards
  const vp = clamp01((t - 1100) / 500);
  if (vp > 0) {
    ctx.save();
    ctx.globalAlpha = vp;
    const pop = easeOutCubic(vp);
    ctx.fillStyle = PALETTE.bgTop;
    ctx.beginPath(); ctx.arc(W / 2, 712, 34 * pop, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.8); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(W / 2, 712, 34 * pop, 0, Math.PI * 2); ctx.stroke();
    setFont(ctx, 36, 700, FONT_DISPLAY);
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('vs', W / 2, 713);
    ctx.restore();
  }
  drawShortSource(ctx, scenePropsAt(tl, tMs).source as string | undefined);
  // U9 round 2: no persistent host (see pfq note).
}

/** 03 · the AT1 timeline — a vertical spine, three events. */
function drawNativeVerticalAt1(ctx: CanvasRenderingContext2D, W: number, _H: number, tl: Timeline, tMs: number): void {
  const { t } = shortClock(tl, tMs);
  bokehField(ctx, W, 1920, tMs, { intensity: 0.7, seed: 223, gold: 0.3 });
  // the certificate
  const cp = clamp01((t - 180) / 500);
  if (cp > 0) {
    ctx.save();
    ctx.globalAlpha = cp;
    ctx.translate(0, (1 - easeOutCubic(cp)) * -24);
    ctx.fillStyle = '#F2ECDD';
    roundRect(ctx, 140, 388, W - 280, 96, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(185, 174, 147, 0.7)'; ctx.lineWidth = 2;
    roundRect(ctx, 140, 388, W - 280, 96, 10); ctx.stroke();
    setFont(ctx, 38, 700, FONT_DISPLAY);
    ctx.fillStyle = '#1F2A40';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ADDITIONAL TIER 1 BONDS', W / 2, 436);
    ctx.restore();
  }
  // the spine
  const spineP = clamp01((t - 500) / 800);
  if (spineP > 0) {
    ctx.strokeStyle = rgba(PALETTE.inkFaint, 0.6);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W / 2, 500);
    ctx.lineTo(W / 2, 500 + 500 * easeInOutSine(spineP));
    ctx.stroke();
  }
  const events = [
    { when: 'MARCH 2023', what: 'FINMA orders the write-down', tone: PALETTE.down, t0: 900 },
    { when: 'OCTOBER 2025', what: 'a Swiss court overturns the order', tone: PALETTE.upVivid, t0: 1600 },
    { when: 'THE APPEAL', what: 'FINMA says it will appeal', tone: PALETTE.goldDisplay, t0: 2300, pending: true },
  ];
  events.forEach((E, i) => {
    const ep = clamp01((t - E.t0) / 520);
    if (ep <= 0) return;
    const ey = 570 + i * 170;
    const left = i % 2 === 0;
    ctx.save();
    ctx.globalAlpha = ep;
    // the node
    ctx.fillStyle = E.tone;
    ctx.beginPath(); ctx.arc(W / 2, ey, 13 * easeOutCubic(ep), 0, Math.PI * 2); ctx.fill();
    if (E.pending) {
      ctx.strokeStyle = E.tone; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(W / 2, ey, 24 * easeOutCubic(ep), 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    // the card — alternating side
    const cw = 380, cx = left ? W / 2 - 40 - cw : W / 2 + 40;
    ctx.translate(0, (1 - easeOutCubic(ep)) * 22);
    shortCard(ctx, cx, ey - 56, cw, 112, 14);
    setFont(ctx, 30, 700);
    ctx.fillStyle = E.tone;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(E.when, cx + 24, ey - 26);
    setFont(ctx, 28, 600);
    ctx.fillStyle = PALETTE.ink;
    wrapText(ctx, E.what, cw - 48, 28, 600).slice(0, 2).forEach((ln, li) => ctx.fillText(ln, cx + 24, ey + 10 + li * 32));
    ctx.restore();
  });
  drawShortSource(ctx, scenePropsAt(tl, tMs).source as string | undefined);
  // U9 round 2: no persistent host (see pfq note).
}

/** 04 · the LTV math — the two masses + the gauge, vertical. */
function drawNativeVerticalLtv(ctx: CanvasRenderingContext2D, W: number, _H: number, tl: Timeline, tMs: number): void {
  const { t } = shortClock(tl, tMs);
  bokehField(ctx, W, 1920, tMs, { intensity: 0.7, seed: 224, gold: 0.35 });
  const phase2 = clamp01((t - 2900) / 900);
  const ltv = 0.30 + 0.129 * easeInOutCubic(phase2);
  // the two masses
  const colP = clamp01((t - 260) / 700);
  if (colP > 0) {
    const bx = 96, bw = 320, bh0 = 330, bh = bh0 * (1 - 0.30 * easeInOutCubic(phase2));
    const by = 392 + bh0 - bh;
    ctx.save();
    ctx.globalAlpha = colP;
    const g = ctx.createLinearGradient(0, by, 0, 392 + bh0);
    g.addColorStop(0, rgba(PALETTE.upVivid, 0.8)); g.addColorStop(1, rgba(PALETTE.up, 0.5));
    ctx.fillStyle = g;
    roundRect(ctx, bx, by, bw, bh, 12); ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.9); ctx.lineWidth = 3;
    roundRect(ctx, bx, by, bw, bh, 12); ctx.stroke();
    setFont(ctx, 60, 700, FONT_DISPLAY);
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`$${(10 - 3 * easeInOutCubic(phase2)).toFixed(0)}M`, bx + bw / 2, by - 44);
    setFont(ctx, 28, 600);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText('COLLATERAL', bx + bw / 2, by - 92);
    ctx.restore();
  }
  const dbP = clamp01((t - 700) / 700);
  if (dbP > 0) {
    const dx = 508, dw = 320, dh = 99;
    const dy = 392 + 330 - dh;
    ctx.save();
    ctx.globalAlpha = dbP;
    const g = ctx.createLinearGradient(0, dy, 0, dy + dh);
    g.addColorStop(0, rgba(PALETTE.downVivid, 0.8)); g.addColorStop(1, rgba(PALETTE.down, 0.5));
    ctx.fillStyle = g;
    roundRect(ctx, dx, dy, dw, dh, 12); ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.downVivid, 0.9); ctx.lineWidth = 3;
    roundRect(ctx, dx, dy, dw, dh, 12); ctx.stroke();
    setFont(ctx, 60, 700, FONT_DISPLAY);
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('$3M', dx + dw / 2, dy - 44);
    setFont(ctx, 28, 600);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText('THE LOAN · UNCHANGED', dx + dw / 2, dy - 92);
    ctx.restore();
  }
  // the gauge + the readout
  const rp = clamp01((t - 1300) / 600);
  if (rp > 0) {
    const gx = 96, gw = W - 192, gy = 856;
    ctx.save();
    ctx.globalAlpha = rp;
    ctx.fillStyle = rgba(PALETTE.inkFaint, 0.5);
    roundRect(ctx, gx, gy, gw, 26, 13); ctx.fill();
    ctx.fillStyle = rgba(PALETTE.up, 0.4);
    roundRect(ctx, gx, gy, gw * 0.4, 26, 13); ctx.fill();
    const limX = gx + gw * 0.4;
    ctx.strokeStyle = PALETTE.goldDisplay; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(limX, gy - 20); ctx.lineTo(limX, gy + 46); ctx.stroke();
    ctx.setLineDash([]);
    setFont(ctx, 26, 600);
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('A LENDER\u2019S 40% LIMIT', limX, gy + 72);
    const mx = gx + gw * ltv;
    ctx.fillStyle = ltv > 0.4 ? PALETTE.downVivid : PALETTE.upVivid;
    ctx.beginPath();
    ctx.moveTo(mx, gy - 10); ctx.lineTo(mx + 12, gy + 13); ctx.lineTo(mx, gy + 36); ctx.lineTo(mx - 12, gy + 13);
    ctx.closePath(); ctx.fill();
    setFont(ctx, 74, 700, FONT_DISPLAY);
    ctx.fillStyle = ltv > 0.4 ? PALETTE.down : PALETTE.inkDeep;
    ctx.fillText(`LTV ${(ltv * 100).toFixed(1)}%`, W / 2, 1006);
    ctx.restore();
  }
  // U9 round 2: no persistent host (see pfq note).
}

/** 05 · the stress test — the hub, four slabs, the shocks. */
function drawNativeVerticalStress(ctx: CanvasRenderingContext2D, W: number, _H: number, tl: Timeline, tMs: number): void {
  const { t } = shortClock(tl, tMs);
  bokehField(ctx, W, 1920, tMs, { intensity: 0.7, seed: 225, gold: 0.3 });
  const hubP = clamp01((t - 150) / 560);
  const hx = W / 2, hy = 640;
  if (hubP > 0) {
    ctx.save();
    ctx.globalAlpha = hubP;
    glowBlob(ctx, hx, hy, 200, PALETTE.upVivid, 0.18);
    ctx.fillStyle = 'rgba(27, 42, 69, 0.95)';
    ctx.beginPath(); ctx.arc(hx, hy, 104, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.85); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(hx, hy, 104, 0, Math.PI * 2); ctx.stroke();
    setFont(ctx, 34, 700);
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('GOVERNANCE', hx, hy - 14);
    setFont(ctx, 28, 600);
    ctx.fillStyle = PALETTE.upVivid;
    ctx.fillText('holds it together', hx, hy + 30);
    ctx.restore();
  }
  const layers = ['JURISDICTION', 'CUSTODY', 'PROTECTION', 'LIQUIDITY'];
  layers.forEach((L, i) => {
    const lp = clamp01((t - 320 - i * 180) / 520);
    if (lp <= 0) return;
    const ly = 402 + i * 128;
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.translate(0, (1 - easeOutCubic(lp)) * 18);
    // connector to the hub
    ctx.strokeStyle = rgba(PALETTE.inkFaint, 0.55); ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.moveTo(72 + 180, ly + 34); ctx.lineTo(hx - 60 + (i % 2 ? 40 : -40), hy - 40 + (i % 2 ? 30 : -30)); ctx.stroke();
    ctx.setLineDash([]);
    shortCard(ctx, 72, ly, 360, 68, 12);
    setFont(ctx, 30, 700);
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1).padStart(2, '0'), 96, ly + 35);
    ctx.fillText(L, 148, ly + 35);
    ctx.restore();
  });
  // the shocks land
  const shockDefs = [
    { label: 'CUSTODIAN OUT — 30 DAYS', at: 1500 },
    { label: 'SPENDING CURRENCY RISES', at: 2100 },
    { label: 'MARKETS FALL · CALLS ARRIVE', at: 2700 },
    { label: 'THE COORDINATOR IS OUT', at: 3300 },
  ];
  shockDefs.forEach((S2, i) => {
    const age = t - S2.at;
    if (age < 0) return;
    const sp = clamp01(age / 500);
    const ringP = clamp01(age / 800);
    if (ringP < 1) {
      ctx.save();
      ctx.strokeStyle = rgba(PALETTE.downVivid, (1 - ringP) * 0.85);
      ctx.lineWidth = Math.max(2, 22 * (1 - ringP));
      ctx.beginPath(); ctx.arc(hx, hy, 110 + 260 * easeOutCubic(ringP), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = sp;
    shortChip(ctx, S2.label, 72, 952 + (i % 2) * 66, PALETTE.down);
    ctx.restore();
  });
  // U9 round 2: no persistent host (see pfq note).
}

/** 06 · the exposure map — the save card, portrait. */
function drawNativeVerticalMap(ctx: CanvasRenderingContext2D, W: number, _H: number, tl: Timeline, tMs: number): void {
  const { t } = shortClock(tl, tMs);
  bokehField(ctx, W, 1920, tMs, { intensity: 0.7, seed: 226, gold: 0.4 });
  const rows = [
    'entities and beneficial owners',
    'custodians and underlying banking groups',
    'currencies versus future spending',
    'guarantees and debt terms',
    'unfunded commitments and expected distributions',
    'decision-makers and backup authority',
  ];
  const mp = clamp01((t - 220) / 700);
  if (mp > 0) {
    const x = 72, y = 392, w = W - 144, h = 560;
    ctx.save();
    ctx.globalAlpha = mp;
    ctx.translate(0, (1 - easeOutCubic(mp)) * 30);
    ctx.fillStyle = 'rgba(4, 9, 20, 0.18)';
    roundRect(ctx, x - 5, y + 10, w, h, 10); ctx.fill();
    ctx.fillStyle = '#F2ECDD';
    roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(185, 174, 147, 0.7)'; ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 10); ctx.stroke();
    setFont(ctx, 36, 700, FONT_DISPLAY);
    ctx.fillStyle = '#1F2A40';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('WEALTH RESILIENCE', x + 34, y + 46);
    ctx.fillText('EXPOSURE MAP', x + 34, y + 92);
    ctx.strokeStyle = rgba(PALETTE.gold, 0.65); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 34, y + 122); ctx.lineTo(x + w - 34, y + 122); ctx.stroke();
    rows.forEach((R, i) => {
      const rp = clamp01((t - 800 - i * 260) / 480);
      if (rp <= 0) return;
      const ry = y + 162 + i * 62;
      ctx.globalAlpha = mp * rp;
      ctx.strokeStyle = '#3E4E70'; ctx.lineWidth = 2.5;
      roundRect(ctx, x + 36, ry - 13, 27, 27, 6); ctx.stroke();
      ctx.fillStyle = '#26324B';
      setFont(ctx, 29, 600);
      ctx.textAlign = 'left';
      wrapText(ctx, R, w - 150, 29, 600).slice(0, 1).forEach((ln) => ctx.fillText(ln, x + 82, ry + 1));
    });
    ctx.restore();
  }
  // the SAVE ribbon
  const sp = clamp01((t - 2600) / 560);
  if (sp > 0) {
    ctx.save();
    ctx.globalAlpha = sp;
    ctx.translate(0, (1 - easeOutCubic(sp)) * 24);
    shortChip(ctx, 'SAVE THIS MAP — AND THE FOUR QUESTIONS', 72, 1000, PALETTE.goldDisplay);
    ctx.restore();
    sparkles(ctx, W / 2, 1026, tMs, 2600, { count: 8, radius: 150, gold: true });
  }
  // U9 round 2: no persistent host (see pfq note).
}

const NATIVE_SCENE_TYPES: Record<NativeMode, string> = {
  k: 'divergeK',
  text: 'bigText',
  stats: 'statCards',
  paradox: 'paradoxResolve',
  gauge: 'recessionGauge',
  pump: 'gasPump',
  bars: 'barsCompare',
  journey: 'chartJourney',
  // U9 (Part 2 F8 — the six WR moments all fell back to the crop): every
  // wealth-resilience moment type now has its own native 9:16 composition.
  pfq: 'portfolioQuestions',
  custody: 'custodySplit',
  at1: 'at1Timeline',
  ltv: 'ltvMath',
  stress: 'stressTest',
  map: 'exposureMap',
};

const NATIVE_DRAWERS: Record<NativeMode, (ctx: CanvasRenderingContext2D, W: number, H: number, tl: Timeline, tMs: number) => void> = {
  k: drawNativeVerticalK,
  text: drawNativeVerticalText,
  stats: drawNativeVerticalStats,
  paradox: drawNativeVerticalParadox,
  gauge: drawNativeVerticalGauge,
  pump: drawNativeVerticalPump,
  bars: drawNativeVerticalBars,
  journey: drawNativeVerticalJourney,
  pfq: drawNativeVerticalPfq,
  custody: drawNativeVerticalCustody,
  at1: drawNativeVerticalAt1,
  ltv: drawNativeVerticalLtv,
  stress: drawNativeVerticalStress,
  map: drawNativeVerticalMap,
};

/** PANEL-9 R7i (mid-short crop clipping): reverse map scene type → native
 *  mode. A Short spans 50s of timeline — after its opening moment ends the
 *  frame lands on whatever scene plays next, and the old logic fell back to
 *  the 1034px safe crop of the 16:9 render, which amputates wide scenes
 *  (statCards' 1700px card row: "…D" / "…gins" clipped at the window edge,
 *  the sources chip cut on the right — flagged on the S1 render). With the
 *  reverse map, ANY scene that has a native 9:16 composition gets it for
 *  the whole span; only scenes with no native drawer fall back to the crop. */
const NATIVE_BY_SCENE_TYPE: Record<string, NativeMode> = Object.fromEntries(
  (Object.keys(NATIVE_SCENE_TYPES) as NativeMode[]).map((m) => [NATIVE_SCENE_TYPES[m], m])
);

/**
 * Draw one 1080×1920 vertical frame at FULL-timeline time tMs.
 * `offscreen` is a scratch 1920×1080 canvas (create once, reuse per frame).
 */
export function drawShortFrame(
  ctx: CanvasRenderingContext2D,          // 1080×1920 target
  offscreen: HTMLCanvasElement,           // 1920×1080 scratch
  tl: Timeline,
  spec: ShortSpec,
  tMs: number,
  opts: RenderOptions
): void {
  const W = 1080, H = 1920;

  // 1) full-bleed ivory backdrop on the vertical canvas
  paintBg(ctx, W, H, tMs);
  // AUDIT-2 / 0.3 (report §10.1, F1): THE TONE PLATE — the identical
  // scenePlate call every 16:9 scene makes, in the chapter's tone. The
  // measured BEFORE frame was 92.1% near-white against the film's own 58%
  // acceptance bar: on a phone, in the feed, the Short read as a blank
  // page with a headline on it. One call brings every vertical frame
  // inside the bar the rest of the film already meets.
  {
    const ch = beatAt(tl, tMs)?.chapter ?? 0;
    scenePlate(ctx, W, H, SHORT_TONES[Math.min(ch, SHORT_TONES.length - 1)]);
  }

  // 2) the hero band — v6: native composition while the timeline is inside
  //    this short's scene; the safe inset crop only as a fallback for spans
  //    that fall outside the six native moments.
  //    PANEL-9 R7i: the native check now routes on the ACTIVE scene type —
  //    a Short that plays past its opening moment keeps native 9:16 layouts
  //    for every scene that has one (statCards, bigText, gauge, …) instead
  //    of dropping to the 1034px crop that amputates wide 16:9 scenes.
  const activeType = beatSceneTypeAt(tl, tMs);
  const nativeMode = activeType ? NATIVE_BY_SCENE_TYPE[activeType] : undefined;
  const native = nativeMode ? NATIVE_DRAWERS[nativeMode] : null;
  // AUDIT-2 / §10.5: the native drawers' presenter-zone host stays
  // suppressed while the face-first entry window is open.
  hostZoneFrom = spec.startMs + 2600;
  if (native) {
    native(ctx, W, H, tl, tMs);
  } else {
    // PANEL-9 R7j (fallback amputates 16:9 scenes): the fallback LETTERBOXES
    // the entire 16:9 frame, fit to canvas width, centred in the hero band.
    // F8 (Part 2 — the fallback shipped a blurry double-exposed letterbox):
    // the blurred full-canvas copy of the SAME frame stacked under the sharp
    // letterbox at full alpha read as a ghost/reflection duplicate with a
    // hard seam at the letterbox edges — VLM: "double exposure… reads as a
    // hack". The blurred duplicate is GONE: the letterbox floats on the
    // room-tone plate drawShortFrame already painted (paintBg + scenePlate,
    // step 1), with two 240px gradient seams dissolving the frame's edges
    // into that plate. The letterbox reads as a room, not a ghost.
    const fw = W;
    const fh = fw * (1080 / 1920); // 607.5
    const fy = 410 + (1080 - fh) / 2;
    // U9: wire the guard — the 16:9 offscreen draw runs UNDER the guard and
    // its violations are collected per Short frame (the harness/read path
    // reads shortGuardViolations after a render).
    {
      const octx = offscreen.getContext('2d')!;
      const gEnabled = collisionGuard.enabled;
      collisionGuard.enabled = true;
      resetGuard(`short@${Math.round(tMs)}`);
      try { drawFrame(octx, tl, tMs, { ...opts, captions: 'off', progressBar: false, watermark: false }); } finally { collisionGuard.enabled = gEnabled; }
      const vs = collectViolations();
      if (vs.length && !shortGuardViolations.some((v) => v.frame === `short@${Math.round(tMs)}`)) {
        for (const v of vs.slice(0, 8)) {
          shortGuardViolations.push({ frame: `short@${Math.round(tMs)}`, id: v.id, kind: String(v.kind ?? 'pill'), depth: v.depth });
        }
      }
      octx.setTransform(1, 0, 0, 1, 0, 0);
    }
    ctx.drawImage(offscreen, 0, 0, 1920, 1080, 0, fy, fw, fh);
    // the soft seams — 240px gradients from the plate's ink into the frame's
    // top and bottom edges (no hard copy boundary anywhere)
    {
      const seam = 240;
      const topG = ctx.createLinearGradient(0, fy, 0, fy + seam);
      topG.addColorStop(0, rgba(PALETTE.bgTop, 0.55));
      topG.addColorStop(1, rgba(PALETTE.bgTop, 0));
      ctx.fillStyle = topG;
      ctx.fillRect(0, fy, W, seam);
      const botG = ctx.createLinearGradient(0, fy + fh - seam, 0, fy + fh);
      botG.addColorStop(0, rgba(PALETTE.bgTop, 0));
      botG.addColorStop(1, rgba(PALETTE.bgTop, 0.55));
      ctx.fillStyle = botG;
      ctx.fillRect(0, fy + fh - seam, W, seam);
    }
  }

  // 2b) 100-JUDGE PANEL / PHASE 1 item 4 — THE FACE-FIRST ENTRY, RE-STAGED
  //     (report §6 Phase 1: "character at 2-3x current scale,
  //     center-weighted, REACTING to the K… Shorts retention lives in the
  //     first 1.5s and dies with corner-postage-stamp characters"). The
  //     old entry stamped the host at W·0.22/1.52 — a corner figurine
  //     beside dead air. Now: a TRUE reaction close-up — the host at 2.6×
  //     (2.05-2.3× the old stamp), CENTER-WEIGHTED at x 540, feet at
  //     1660, faceScale 1.35, gasping at the hero content forming above
  //     his head (the shock blend on the 'k' Short as the arms tear;
  //     heroPresent elsewhere) — then he SETTLES IN PLACE to the 2.3×
  //     persistent staging over 600ms (a compression, not a walk: the
  //     walk-down is retired, the corner stamp never exists). The
  //     swipe-stop frame is now a face at ~16% of frame height over the
  //     forming K — the reaction close-up the panel scored highest.
  {
    const rel = tMs - spec.startMs;
    if (rel >= 0 && rel < 2600) {
      const speaking = tl.voIntervals.some((v) => tMs >= v.start - 150 && tMs <= v.end + 250);
      // the mode-k gasp: ramps in as the first arm tears (rel 500), holds
      // through the tear, eases out as the letter completes (rel 1900)
      const reactK = spec.native === 'k'
        ? clamp01((rel - 500) / 500) * (1 - clamp01((rel - 1900) / 800))
        : 0;
      if (rel < 1400) {
        const ap = clamp01(rel / 220);
        const pose0 = Stickman.poseAt(tMs, {
          gesture: 'heroPresent', speaking,
          sentenceId: 'short-entry', prevSentenceId: 'short-entry',
          sentenceT: Math.min(rel, 420), wordTimes: [],
        });
        const pose = reactK > 0.02 ? blendPose(pose0, POSES.shock, clamp01(reactK * 1.1)) : pose0;
        // panel round note: "consider 1.5x head scale" — the faceScale rig
        // exists for exactly this; the swipe-stop face gets 35% more face.
        drawStickmanV2(ctx, 540, 1660, 2.6, tMs, { pose, alpha: ap, look: 0.2, faceScale: 1.35, talk: Math.max(0, 0.85 * reactK), jaw2x: reactK > 0.3 ? 1.6 : 1 }, 41);
      } else {
        const wp = clamp01((rel - 1400) / 1200);
        // the settle — 2.6 → 2.3 in place (no walk; the composition never
        // had a corner to walk from)
        const gy = lerp(1660, HOST_GROUND, easeOutCubic(wp));
        const sc = lerp(2.6, HOST_SCALE_SHORTS, easeOutCubic(wp));
        const pose0 = Stickman.poseAt(tMs, {
          gesture: 'heroPresent', speaking,
          sentenceId: 'short-entry', prevSentenceId: 'short-entry',
          sentenceT: Math.min(rel, 420), wordTimes: [],
        });
        const pose = reactK > 0.02 ? blendPose(pose0, POSES.shock, clamp01(reactK * 1.1)) : pose0;
        drawStickmanV2(ctx, 540, gy, sc, tMs, { pose, alpha: 1, look: 0.4, faceScale: 1.35, talk: Math.max(0, 0.85 * reactK), jaw2x: reactK > 0.3 ? 1.6 : 1 }, 41);
      }
    }
  }

  // 5) top title band — 2 lines max, mobile-first, clear of the top UI.
  // v7: the first 0.35s scales the band 1.14→1.00 and grows the underline —
  // Shorts open on motion (73.6% average viewed leaves no room for a static
  // start). Entry time is short-relative (tMs arrives as full-timeline time).
  const inP = easeOutCubic(clamp01((tMs - spec.startMs) / 350));
  ctx.save();
  ctx.translate(W / 2, 250);
  const bandS = 0.86 + 0.14 * inP;
  ctx.scale(bandS, bandS);
  ctx.translate(-W / 2, -250);
  setFont(ctx, 54, 700, FONT_DISPLAY);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  // wrap to 2 rows of ~940px max
  const words = spec.title.split(' ');
  const rows: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > 940 && cur) {
      rows.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) rows.push(cur);
  rows.slice(0, 2).forEach((r, i) => ctx.fillText(r, W / 2, 250 + i * 66));
  ctx.fillStyle = PALETTE.up;                                // v7: teal underline, grows with the entry
  roundRect(ctx, W / 2 - 70 * inP, 250 + Math.min(rows.length, 2) * 66 - 10, 140 * inP, 8, 4);
  ctx.fill();
  ctx.restore();

  // 5b) P1-4 (report): HOOK RE-STATEMENTS — at ~15s and ~30s into the Short
  //     a bold banner re-hooks the scroller (each shows ~2.4s, slides in
  //     from the left, uses the title band's own plate language). The swipe
  //     decision has to be made three times, not once.
  if (spec.hooks?.length) {
    const HOOK_AT = [15_000, 30_000];
    const HOOK_DUR = 2_400;
    spec.hooks.slice(0, HOOK_AT.length).forEach((hook, i) => {
      const rel = tMs - spec.startMs - HOOK_AT[i];
      if (rel < 0 || rel > HOOK_DUR) return;
      const pin = easeOutCubic(clamp01(rel / 420));
      const out = 1 - clamp01((rel - HOOK_DUR + 320) / 320);
      ctx.save();
      ctx.globalAlpha = Math.min(pin, out);
      setFont(ctx, 44, 700, FONT_DISPLAY);
      const tw = ctx.measureText(hook).width;
      const bw = Math.min(tw + 72, W - 96);
      const bx = -bw + ((W - bw) / 2 + bw) * pin; // slides from off-left to centred
      const by = 372;
      ctx.fillStyle = PALETTE.goldWash;
      roundRect(ctx, bx, by, bw, 86, 24);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = PALETTE.gold;
      roundRect(ctx, bx, by, bw, 86, 24);
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = 'center';
      // fit the hook inside the plate (shrink, never clip)
      let hs = 44;
      while (ctx.measureText(hook).width > bw - 64 && hs > 30) {
        hs -= 2;
        setFont(ctx, hs, 700, FONT_DISPLAY);
      }
      ctx.fillText(hook, bx + bw / 2, by + 56);
      ctx.restore();
    });
  }

  // 6) vertical karaoke captions — v6 (audit P2-2): native moments ride at
  //    62% frame height; the crop fallback keeps the raised baseY below the
  //    410–1490 crop band (v4, audit P0-3)
  //    P1-1/P1-4 (report): Shorts captions are ONE row, six words — the
  //    swipe-through surface reads at a glance, and the 2-row band (top
  //    y≈1104) never opens over the presenter zone.
  drawCaptions(ctx, W, H, tMs, tl.captionLines, {
    mode: opts.captions,
    baseY: native ? CAPTION_BASE_NATIVE : 1560,
    maxRows: 1,
    maxWords: 6,
  });

  // 7) AUDIT-3 / §1.6 (report Phase 1.6 — kill the dead bottom third): THE
  //    BOTTOM ENGAGEMENT BAND. The BEFORE panel measured ~430px of dead air
  //    below the presenter ("thumb-hesitation territory… 22% of the canvas
  //    with zero compositional pull") and prescribed exactly this: a
  //    progress bar / chapter ticker / branding lockup in the bottom band.
  //    The band = hairline top rule + channel wordmark with the gold K
  //    glyph + a slim progress track with ticks at the two hook
  //    re-statements (15s / 30s) — functional furniture that pulls the eye
  //    down the frame instead of off it. Deterministic in (tMs, spec).
  {
    const rel = tMs - spec.startMs;
    const prog = clamp01(rel / Math.max(1, spec.durMs));
    const bandIn = easeOutCubic(clamp01((rel - 260) / 500));
    ctx.save();
    ctx.globalAlpha = bandIn;
    // hairline rule — the band's top edge
    ctx.strokeStyle = rgba(PALETTE.grid, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, 1712);
    ctx.lineTo(W - 72, 1712);
    ctx.stroke();
    // channel wordmark + the gold K glyph, centred
    setFont(ctx, 28, 600);
    const mark = opts.channelName.toUpperCase();
    const mw = ctx.measureText(mark).width;
    const kx0 = W / 2 - (mw + 46) / 2;
    ctx.fillStyle = PALETTE.goldDeep;
    ctx.textAlign = 'left';
    ctx.fillText(mark, kx0 + 46, 1766);
    // the K glyph — the brand mark, sized to the wordmark
    ctx.save();
    ctx.translate(kx0 + 16, 1752);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, -14);
    ctx.moveTo(2, 0);
    ctx.lineTo(15, -14);
    ctx.moveTo(2, 0);
    ctx.lineTo(15, 14);
    ctx.stroke();
    ctx.restore();
    // the progress track — slim, rounded, gold fill, hook ticks
    const tw = W - 144;
    const ty = 1806;
    ctx.fillStyle = rgba(PALETTE.track, 0.9);
    roundRect(ctx, 72, ty - 5, tw, 10, 5);
    ctx.fill();
    const fw = tw * prog * bandIn;
    if (fw > 8) {
      ctx.fillStyle = PALETTE.gold;
      roundRect(ctx, 72, ty - 5, fw, 10, 5);
      ctx.fill();
    }
    // hook ticks — where the next re-hook lands (15s / 30s)
    for (const hk of [15_000, 30_000]) {
      const hp = hk / Math.max(1, spec.durMs);
      if (hp >= 1) continue;
      ctx.fillStyle = PALETTE.inkSoft;
      roundRect(ctx, 72 + tw * hp - 2, ty - 12, 4, 24, 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/**
 * Time-shift a timeline to a [startMs, startMs+durMs] window so renderVideo
 * (which renders frame 0..N) encodes the Short's span. With drawOverride set,
 * the shifted timeline only drives frame count + progress labels.
 */
export function shiftTimeline(
  tl: Timeline,
  startMs: number,
  durMs: number,
  fps: number
): Timeline {
  const shiftBeats = tl.beats
    .map((b) => ({
      ...b,
      startMs: b.startMs - startMs,
      endMs: b.endMs - startMs,
      sentences: b.sentences.map((s) => ({ ...s, startMs: s.startMs - startMs })),
    }))
    .filter((b) => b.endMs > 0);
  return {
    durationMs: durMs,
    fps,
    totalFrames: Math.max(1, Math.ceil((durMs / 1000) * fps)),
    beats: shiftBeats,
    chapterCards: tl.chapterCards
      .map((c) => ({ ...c, startMs: c.startMs - startMs, endMs: c.endMs - startMs }))
      .filter((c) => c.endMs > 0),
    chapters: tl.chapters.map((c) => ({
      ...c,
      startMs: c.startMs - startMs,
      endMs: c.endMs - startMs,
    })),
    captionLines: tl.captionLines
      .map((l) => ({
        ...l,
        start: l.start - startMs,
        end: l.end - startMs,
        words: l.words.map((w) => ({ ...w, t: w.t - startMs })),
      }))
      .filter((l) => l.end > 0),
    voIntervals: tl.voIntervals.map((v) => ({
      start: v.start - startMs,
      end: v.end - startMs,
    })),
    cutTimes: tl.cutTimes.map((c) => c - startMs).filter((c) => c >= 0),
    dataDingTimes: tl.dataDingTimes.map((d) => d - startMs).filter((d) => d >= 0),
    // PANEL-9 R7n: silenceWindows were dropped here — the shifted Short
    // timeline failed the Timeline type (pre-existing tsc error) and, worse,
    // the music bed's duck-for-silence logic (audio.ts) silently lost every
    // silence window in the encoded Shorts. Shift + clamp like cutTimes.
    silenceWindows: tl.silenceWindows
      .map((w) => ({ start: w.start - startMs, end: w.end - startMs }))
      .filter((w) => w.end > 0)
      .map((w) => ({ start: Math.max(0, w.start), end: w.end })),
  };
}

/** Slice an AudioBuffer to a window (Shorts encode only their own span). */
export function sliceAudioBuffer(
  src: AudioBuffer,
  startMs: number,
  durMs: number
): AudioBuffer {
  const ac = getSharedAudioContext();
  const sr = src.sampleRate;
  const startIdx = Math.max(0, Math.floor((startMs / 1000) * sr));
  const total = Math.max(
    1,
    Math.min(src.length - startIdx, Math.ceil((durMs / 1000) * sr))
  );
  const out = ac.createBuffer(2, total, sr);
  for (let ch = 0; ch < 2; ch++) {
    const s = src.getChannelData(Math.min(ch, src.numberOfChannels - 1));
    out.getChannelData(ch).set(s.subarray(startIdx, startIdx + total));
  }
  return out;
}

export interface ShortRenderJob {
  timeline: Timeline;
  mixBuffer: AudioBuffer;
  spec: ShortSpec;
  options: RenderOptions;
  /** a 1080×1920 canvas */
  canvas: HTMLCanvasElement;
  writable?: FileSystemWritableFileStream | null;
  onProgress?: (stats: {
    frame: number;
    totalFrames: number;
    fps: number;
    elapsedMs: number;
    etaMs: number;
    bytes: number;
  }) => void;
  onLog?: (msg: string) => void;
}

/** Render one Short as MP4 through the EXISTING encoder. */
export async function renderShort(job: ShortRenderJob): Promise<{ bytes: number }> {
  const { timeline: tl, mixBuffer, spec, options, canvas } = job;
  const fps = tl.fps;
  const durMs = Math.max(
    5_000,
    Math.min(spec.durMs, tl.durationMs - spec.startMs)
  );
  const off = document.createElement('canvas');
  off.width = 1920;
  off.height = 1080;

  return renderVideo({
    timeline: shiftTimeline(tl, spec.startMs, durMs, fps),
    mixBuffer: sliceAudioBuffer(mixBuffer, spec.startMs, durMs),
    canvas,
    options,
    writable: job.writable,
    onProgress: job.onProgress,
    onLog: job.onLog,
    drawOverride: (ctx, tMs) =>
      drawShortFrame(ctx, off, tl, spec, spec.startMs + tMs, options),
  });
}
