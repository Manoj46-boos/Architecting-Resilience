import { settleSquash } from './easing';
/**
 * Design system — "Midnight Reserve": a deep, warm midnight-navy world
 * (never black), champagne-gold architecture, porcelain ink, emerald for
 * "controlled", copper for "exposure". The private-bank-at-dusk register:
 * layered navy rooms, a warm horizon glow, glass cards with champagne
 * hairlines, cream-paper emphasis chips.
 */

// v9 (report P0-1): card()/chip()/fitText feed the collision guard when the
// harness enables it — every plated-through defect (D-01, D-02, the R7
// family) was content a guard like this would have caught at render time.
import { registerRect, registerFixed, declareHostContact, collisionGuard } from './collision';
// PHASE 4 (Visual Audit — FEED THUMB-STOP): the per-family stage world
// (floor plane, architecture band, desk edge) paints inside paintBg so
// EVERY scene inherits the fundSplit-grade depth system.
import { drawStageWorld } from './stage';

export interface Palette {
  bgTop: string;
  bgBottom: string;
  bgSoft: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  card: string;
  cardBorder: string;
  /** v8: the ONE shadow color (cool slate-teal). Was 14 scattered
   *  #8C8474 warm-taupe hexes — the panel called them "dirty beige". */
  shadow: string;
  /** v8: chart grids / dashed hairlines (cool). Was #B9B4A6 khaki. */
  grid: string;
  /** v8: bar tracks / inactive segments (cool). Was #C8C2B2 greige. */
  track: string;
  /** PHASE 2 (100-Judge audit Table 6): the pie REMAINDER register — a
   *  visible sage that reads against the gold wedge AND against the room
   *  wash at 320px (the muted track at 0.62 measured "near-invisible"). */
  sage: string;
  /** PHASE 2: the chapter-card numeral gold — one register DEEPER than
   *  goldDisplay: the audit's prescription ("the single most washed element
   *  in the film... it should be the strongest gold in the frame"). The
   *  460px fill numeral is not text — it is the card's hero mass. */
  goldNumeral: string;
  gold: string;
  goldDeep: string;
  /** AA-safe gold for small gold TEXT (audit P0-4): 4.64:1 on white.
   * goldDeep is aligned to the same value in v4 so every existing gold
   * label, chip and kicker clears WCAG at any size; gold #C9A227 stays
   * for decorative strokes, rails and ≥40px display accents only. */
  /** v8: the DISPLAY gold — bright bronze for large fills and ≥60px
   *  numerals (3.2:1 on white, passes large-text AA). goldDeep stays the
   *  small-text gold; the pie's 'gold' wedge was filling with goldDeep
   *  (#8F6E12) and reading as a dark-olive BROWN mass — the panel flagged
   *  it twice. Fills and display type now use this; nothing gold goes
   *  darker than bronze anywhere in the frame. */
  goldDisplay: string;
  goldInk: string;
  goldWash: string;
  up: string;
  upSoft: string;
  down: string;
  downSoft: string;
  /** v10 (panel COLOR-3): the VIVID data-ink ramp. Frames measured 72–93%
   *  near-white at saturation < 10 — the "washed after transcode" read.
   *  These are for NON-TEXT strokes only (chart lines, K arms, bar fills,
   *  gauge zones): one step brighter than up/down so data ink survives the
   *  platform re-encode on a phone. Never used for text (contrast on white
   *  is ~3:1 — text keeps up/down, which clear AA). */
  upVivid: string;
  downVivid: string;
  /** v10: display headline ink — one step deeper than ink for 60px+ display
   *  lines only (bigText line 1, chapter-card titles). 11.9:1 on white;
   *  gives the statement beats the weight the panel asked for without
   *  touching body text. */
  inkDeep: string;
  muted: string;
  chipBg: string;
  white: string;
}

export const PALETTE: Palette = {
  // MIDNIGHT RESERVE (WR-1): the whole register inverts from the studio's
  // ivory paper to a deep, BLUE-rich midnight — lifted well off black so
  // every frame reads as navy, never as a dark void (the brief's law:
  // "don't keep the background completely black"). bgTop is the wall,
  // bgBottom the floor air — the floor band and horizon glow add the rest.
  bgTop: '#0F1B30',
  bgBottom: '#1D3050',
  bgSoft: '#16243D',
  // Porcelain ink: on the midnight field every stroke, chart line and
  // label rides warm porcelain — the "white-gold on navy" private-bank
  // language. The Architect figure renders in the same porcelain ink.
  ink: '#EAE4D3',
  inkSoft: '#B9C2CF',
  inkFaint: '#8391A5',
  // Elevated navy glass card + champagne hairline
  card: '#22334F',
  cardBorder: '#8C7B4E',
  // the neutral ROLES on navy: shadows go DEEPER navy; grids/Tracks ride
  // the steel-blue register
  shadow: '#060C18',
  grid: '#3D4E6B',
  track: '#2C3B54',
  sage: '#647691',      // the muted pewter remainder (pie "rest" register)
  goldNumeral: '#C9A55C', // the chapter numeral — champagne on navy
  gold: '#C8A551',
  goldDeep: '#D6B56A',   // on navy, the TEXT gold must be LIGHT — this is the small-text gold
  goldDisplay: '#E9CB82', // bright champagne for fills, wedges, display numerals
  goldInk: '#D6B56A',
  // the WASHES on navy: BLUER registers — a warm navy for gold rooms, a
  //  teal-navy for emerald rooms, a wine-navy for copper rooms (the first
  //  pass read olive/khaki at the gate; the reserve stays BLUE at rest)
  goldWash: '#2E3350',
  up: '#37B489',        // emerald — "controlled / resilient"
  upSoft: '#1D3A4E',
  down: '#D97C4E',      // warm copper — "exposure / risk"
  downSoft: '#3E3049',
  // the vivid data-ink ramp (strokes only, never text): one step brighter
  // so data ink survives the re-encode on a phone OLED
  upVivid: '#4CD9A4',
  downVivid: '#F0905C',
  inkDeep: '#F6F1E2',  // display headline porcelain — brightest register
  muted: '#51617A',
  chipBg: '#283A58',
  white: '#F2ECDD',    // cream porcelain — the emphasis-chip material
};

/** Minimum type size (design px, 1920×1080 grid). Nothing the viewer
 *  must READ renders below this — the phone-gate panel (audit §8) measured
 *  the 28px floor at 4.7px after the 320px downsample: broadcast-
 *  legibility research puts readable body text at 40-60px on this grid.
 *  AUDIT-ROUND-2 (fix 1): 28 → 40 for anything the viewer must READ.
 *  Captions are exempt (pill-backed, already large — see textfx). Where
 *  text cannot fit at this floor the content must wrap or shorten —
 *  never shrink. */
export const TYPE_FLOOR = 44;

/** AUDIT-ROUND-2 (fix 1): the LABEL floor — legends, axis tags, kickers,
 *  source tags and chip text. One step under the READ floor: labels are
 *  glanceable identifiers, not body copy, and 34px survives the 320px
 *  gate (≈5.7px) where 28px (4.7px) did not.
 *  VFX-ROUND-4 / U-NEXT-3 (THE PHONE-LEGIBILITY FLOOR): 34 → 38 — the
 *  round-3 phone-gate twins measured the film's smallest reading labels
 *  (masthead chips, map rows, chart legends) at ~5.7px after the 320px
 *  downsample, under the 6px readable band premium finance channels ship.
 *  38px ≈ 6.3px at the gate. Auto-fit wrap loops keep their own (lower)
 *  emergency floors; this floor is the STARTING size. */
export const LABEL_FLOOR = 42;

/** U4 (Part 3 — THE PHONE TEXT FLOOR, December 2026 review): the minimum
 *  size ANY reading text may ship at, 1080p included. The report measured
 *  footnote chips at ~18px, gauge ticks ~17px and map footers in the low
 *  20s — mush at a 426px phone width. Every drawer must now start at or
 *  auto-fit DOWN TO this floor, never below it; the font-floor lint
 *  (tools/font-floor-lint.cjs, wired into tools/render-check.mjs) fails
 *  the build on any sub-26px reading text. Kept as a separate constant
 *  from LABEL_FLOOR (42) so raising it never SHRINKS the primary label
 *  register — the report's own verify bar is "nothing below 26px", which
 *  is what this constant enforces. */
export const READ_FLOOR = 26;

/** Dev-mode warning sink for floor violations (the studio can surface it). */
export function typeFloorWarn(site: string, size: number): void {
  if (process.env.NODE_ENV !== 'production' && typeof console !== 'undefined') {
    // non-fatal: clamped text still renders AT the floor; this exists so a
    // too-long string surfaces in dev instead of silently shipping tiny.
    console.warn(`[theme] TYPE_FLOOR clamp at ${site}: text wanted <${size}px>`);
  }
}

// ── Typography (audit P1-1): bundled OFL faces, loaded by the studio page ───
// Fraunces (SIL OFL) replaces the Georgia lottery — an editorial display
// serif with real weights; Inter (SIL OFL) replaces the Windows-only Segoe
// UI stack. Both ship in /public/fonts and are @font-face'd in globals.css,
// so renders are pixel-identical on any machine, online or offline. The old
// families stay in the stack as last-resort fallbacks only.
export const FONT_DISPLAY =
  '"Fraunces", Georgia, "Times New Roman", "Songti SC", serif';
// v5: system-ui / -apple-system removed — node-canvas REJECTS font stacks
// containing them and silently falls back to the wrong family in headless
// renders (the harness caught it). Browsers are unaffected: Inter resolves
// first in the stack either way.
export const FONT_UI =
  '"Inter", "Segoe UI Variable Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
export const FONT_UI_SEMI =
  '"Inter", "Segoe UI Variable Display", "Segoe UI Semibold", "Segoe UI", Roboto, sans-serif';

export const TONE = (tone?: string): { main: string; soft: string; vivid?: string } => {
  switch (tone) {
    case 'up':
      // WR: emerald — the "controlled / resilient" register
      return { main: PALETTE.up, soft: PALETTE.upSoft, vivid: PALETTE.upVivid };
    case 'down':
      // WR: warm copper — the "exposure / risk" register
      return { main: PALETTE.down, soft: PALETTE.downSoft, vivid: PALETTE.downVivid };
    case 'gold':
      // WR: champagne for fills + big numerals on the midnight field
      return { main: PALETTE.goldDisplay, soft: PALETTE.goldWash, vivid: PALETTE.goldDisplay };
    case 'muted':
      // the pewter remainder — one family, one tone
      return { main: PALETTE.sage, soft: rgba(PALETTE.sage, 0.16) };
    default:
      return { main: PALETTE.ink, soft: PALETTE.bgSoft };
  }
};

// ── Layout metrics (1920×1080 design grid; scenes scale from W/H) ─────────────
export const M = {
  marginX: 110,
  marginTop: 96,
  titleY: 150,
  sourceY: 1012,
  captionY: 952,
  chapterLabelY: 74,
};

/**
 * Everything below this Y on the 1080-design grid belongs to the caption pill
 * (top of a 2-row pill ≈ 808) + progress bar. Scene content must stay above
 * it — or, deliberately, below the pill (pill bottom ≈ 956) in the narrow
 * gap above the progress bar. (Panel P0-2: four verified scene-text vs
 * caption-pill collisions shipped because scenes had no such constant.)
 */
export const CAPTION_ZONE_TOP = 800;

/**
 * A-3/A-11/B-w4/UP-2.3 (the clearance law, institutionalized): the film's
 * bottom-anchored reading elements rode 5-8px clear of the caption band at
 * rest against a documented ±30px camera drift — a CLASS of near-kisses,
 * not instances. The single law: no bottom-anchored reading element
 * (plate, chip, text row) parks lower than CAPTION_ZONE_TOP −
 * CAPTION_CLEARANCE. 64px = the 40px habit + the documented drift budget
 * + air, enforced by the guard's captionClearance pass (the constant lives
 * in collision.ts — this module imports collision, not the reverse — and
 * is re-exported here as the design-system home of the law).
 */
export { CAPTION_CLEARANCE } from './collision';

/** rgba() helper: pass a #rrggbb color and alpha. */
export function rgba(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

export function hexLerp(a: string, b: string, t: number): string {
  const pa = a.replace('#', '');
  const pb = b.replace('#', '');
  const ch = (i: number) =>
    Math.round(
      lerpH(parseInt(pa.slice(i, i + 2), 16), parseInt(pb.slice(i, i + 2), 16), t)
    );
  return `#${ch(0).toString(16).padStart(2, '0')}${ch(2).toString(16).padStart(2, '0')}${ch(4)
    .toString(16)
    .padStart(2, '0')}`;
}
const lerpH = (a: number, b: number, t: number): number => a + (b - a) * t;

// ── Canvas drawing helpers (pure functions over CanvasRenderingContext2D) ────
export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  // v5: node-canvas renders arcTo on sub-10px rects with visible artifacts
  // (promoted from the render harness). Tiny plates read as rounded at
  // render scale anyway — plain rects are pixel-clean everywhere.
  if (w < 10 || h < 10) {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.closePath();
    return;
  }
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  // PANEL-9 R7 (broken boxes everywhere): the previous arcTo sequence passed
  // wrong control points — each corner call used the NEXT corner's vertex as
  // its tangent point, so every rounded plate in the film (caption pills,
  // chips, cards, chart bands, rack boxes, callouts) filled as a skewed
  // wedge with diagonal edges and pinched ends, and text spilled outside
  // (verified at pixel level: a 200×100 r20 plate failed 5/10 shape probes).
  // Correct arcTo usage: (x1,y1) is the CORNER vertex, (x2,y2) lies on the
  // edge that follows it. Classic four-corner sequence, spec-exact:
  ctx.arcTo(x + w, y, x + w, y + h, rr); // top-right corner
  ctx.arcTo(x + w, y + h, x, y + h, rr); // bottom-right corner
  ctx.arcTo(x, y + h, x, y, rr); // bottom-left corner
  ctx.arcTo(x, y, x + w, y, rr); // top-left corner
  ctx.closePath();
}

/** Premium soft layered shadow card.
 *  v10 (panel COLOR-4): `tint` — tone-colored shadows. A white card floating
 *  on white with a slate shadow reads neutral everywhere; a card carrying a
 *  coral stat gets a whisper of coral in its shadow, which the eye reads as
 *  the card being LIT by its content. Same alphas, hue follows the tone. */
export function card(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { r?: number; alpha?: number; border?: boolean; glow?: string; tint?: string; settle?: { t: number; landT: number } } = {}
): void {
  const { r = 26, alpha = 1, border = true, glow, tint } = opts;
  registerRect(`card@${Math.round(x)},${Math.round(y)}`, x, y, w, h);
  ctx.save();
  ctx.globalAlpha = alpha;
  // D2 (Track D): the shared 2-frame settle squash about the plate's own
  // center — compress 6% tall, widen 5%, settle. Same grammar as chip().
  if (opts.settle) {
    const sq = settleSquash(opts.settle.t - opts.settle.landT);
    if (sq.sy !== 1) {
      ctx.translate(x + w / 2, y + h / 2);
      ctx.scale(sq.sx, sq.sy);
      ctx.translate(-(x + w / 2), -(y + h / 2));
    }
  }
  // layered soft shadow — v8: cool slate (was warm taupe #8C8474)
  // v10: tinted variant when the caller passes the content tone
  // v10.1 (panel 11 re-review, COLOR-4): the v10 tint shipped at the old
  // 0.10/0.07 alphas — below perceptual threshold; the pair judge read the
  // AFTER shadow as "essentially the same flat gray". Tinted cards now cast
  // a clearly readable tone shadow (0.18/0.12, +2px drop) — still a
  // whisper, but one the eye can actually see; neutral cards step to
  // 0.13/0.09 so the whole film's shadow grammar stays consistent.
  // PANEL-12 / P3-3 (report §15.3): ONE LIGHT, EVERYWHERE. The film's
  // shadows fell in a mix of directions (+2/+10, +1/+5…). Every shadow
  // now offsets to the lower-LEFT (light from the upper right): the two
  // card passes at (−6, +12) and (−5, +7). Consistent light is the
  // cheapest depth cue in 2D — and its absence was the loudest.
  // V1 FIX (market review §2.2 — THE WASHED VALUE STRUCTURE): the shadow
  // is mid-dark MASS, and the film's most repeated composition (the white
  // card) cast a whisper. Neutral steps 0.13/0.09 → 0.20/0.14, tinted
  // 0.18/0.12 → 0.25/0.17: every card now reads as an OBJECT on the plate
  // (depth + mass), and the frame's mid-dark fraction rises across all
  // 29 card sites at once.
  const sh = tint ?? PALETTE.shadow;
  // WR: on the midnight field the card's shadow is a DEEPER navy pool —
  // mass without mud — and the plate itself is ELEVATED navy glass with a
  // champagne hairline and a soft inner top-light (the private-bank
  // material system: every card reads as a lit glass panel).
  const a1 = tint ? 0.3 : 0.26;
  const a2 = tint ? 0.2 : 0.18;
  ctx.fillStyle = rgba(sh, a1);
  roundRect(ctx, x - 6, y + 12, w, h, r);
  ctx.fill();
  ctx.fillStyle = rgba(sh, a2);
  roundRect(ctx, x - 5, y + 7, w, h, r);
  ctx.fill();
  if (glow) {
    ctx.fillStyle = glow;
    roundRect(ctx, x - 3, y - 3, w + 6, h + 6, r + 3);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.card;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  // the glass top-light — one soft champagne gradient along the top edge
  {
    const tg = ctx.createLinearGradient(0, y, 0, y + Math.min(h, 46));
    tg.addColorStop(0, rgba(PALETTE.gold, 0.14));
    tg.addColorStop(1, rgba(PALETTE.gold, 0));
    ctx.fillStyle = tg;
    roundRect(ctx, x, y, w, Math.min(h, 46), r);
    ctx.fill();
  }
  if (border) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.cardBorder;
    roundRect(ctx, x, y, w, h, r);
    ctx.stroke();
  }
  ctx.restore();
}

export function setFont(
  ctx: CanvasRenderingContext2D,
  size: number,
  weight: 300 | 400 | 600 | 700 = 400,
  family = FONT_UI
): void {
  // U13 (market review §3.3 — TEXT FLOOR ENFORCEMENT): "anything below
  // 22px at 1080p (7px at 320) must either grow or stop pretending to be
  // readable — the annotation chips (V4), the ticker rail tags, the small
  // source lines. The engine already has TYPE_FLOOR; extend it to chips
  // and rails." This is that extension: a HARD 22px floor inside the one
  // function every chip and rail draws through. (The READ/LABEL floors
  // above stay as the styling guidance they already are — this clamp is
  // the legibility law, not a restyle.)
  const s = Math.max(size, 22);
  if (s !== size) typeFloorWarn('setFont', size);
  ctx.font = `${weight} ${s}px ${family}`;
}

/** UP-B (r2 review F-ART-4 — tracked caps): every all-caps label (kickers,
 *  chips, masthead tabs, eyebrows) sets a measured 0.06 em track. Premium
 *  finance channels ship 80-120 tracking units; the film's caps carried
 *  weight only and read cramped at both gates. node-canvas >= 2.11 supports
 *  ctx.letterSpacing natively; the fallback is a no-op (never a break). */
export function setFontTracked(
  ctx: CanvasRenderingContext2D,
  size: number,
  weight: 300 | 400 | 600 | 700 = 600,
  trackEm = 0.06,
  family = FONT_UI
): void {
  setFont(ctx, size, weight, family);
  try {
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${(size * trackEm).toFixed(2)}px`;
  } catch { /* engine without letterSpacing support: weight-only, as before */ }
}

/** Text that auto-shrinks to fit maxW. Returns the final size used.
 *  v9 (report D-07): the old floor of 14px broke the TYPE_FLOOR promise —
 *  fitText itself was the biggest sub-floor offender. It now clamps at
 *  TYPE_FLOOR (28) and warns in dev; a caller that needs smaller must wrap
 *  or shorten the string, not shrink the type. */
export function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  size: number,
  weight: 300 | 400 | 600 | 700 = 400,
  family = FONT_UI,
  fill = PALETTE.ink
): number {
  let s = size;
  setFont(ctx, s, weight, family);
  while (ctx.measureText(text).width > maxW && s > TYPE_FLOOR) {
    s -= 2;
    setFont(ctx, s, weight, family);
  }
  if (ctx.measureText(text).width > maxW && s <= TYPE_FLOOR) {
    typeFloorWarn(`fitText("${text.slice(0, 24)}…")`, s);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  registerRect(`fitText:${text.slice(0, 18)}`, x, y - s, ctx.measureText(text).width, s * 1.2);
  return s;
}

/** Draws a small pill chip; returns total width. */
export function chip(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: {
    size?: number;
    padX?: number;
    padY?: number;
    bg?: string;
    fg?: string;
    border?: string;
    weight?: 300 | 400 | 600 | 700;
    alpha?: number;
    iconDot?: string;
    settle?: { t: number; landT: number };
  } = {}
): number {
  const {
    // WR: the default chip is NAVY GLASS with porcelain text — the emphasis
    // (cream paper) chips are an explicit per-scene material choice
    // UP-B (r2 review F-ART-1): 32 → 36 — the 320px phone-gate audit read
    // the 32px chip tier as 5.3px smudge; 36px ≈ 6px, the readable band.
    size = 36,
    padX = 22,
    padY = 13,
    bg = PALETTE.chipBg,
    fg = PALETTE.ink,
    border = rgba(PALETTE.gold, 0.4),
    weight = 600,
    alpha = 1,
    iconDot,
  } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  setFont(ctx, size, weight);
  const tw = ctx.measureText(text).width;
  const dotW = iconDot ? size * 0.9 + 10 : 0;
  const w = tw + padX * 2 + dotW;
  const h = size + padY * 2;
  registerRect(`chip:${text.slice(0, 14)}`, x, y, w, h);
  // D2 (Track D): the shared settle squash about the chip's center.
  if (opts.settle) {
    const sq = settleSquash(opts.settle.t - opts.settle.landT);
    if (sq.sy !== 1) {
      ctx.translate(x + w / 2, y + h / 2);
      ctx.scale(sq.sx, sq.sy);
      ctx.translate(-(x + w / 2), -(y + h / 2));
    }
  }
  // PANEL-12 / P3-3: the chip shadow joins the one-light rule (−5, +7)
  ctx.fillStyle = rgba(PALETTE.shadow, 0.08);
  roundRect(ctx, x - 5, y + 7, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = border;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
  if (iconDot) {
    ctx.fillStyle = iconDot;
    ctx.beginPath();
    ctx.arc(x + padX + size * 0.45, y + h / 2, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = fg;
  ctx.fillText(text, x + padX + dotW, y + h / 2 + size * 0.36);
  ctx.restore();
  return w;
}

/** Measures a chip's width without drawing. */
export function chipWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  opts: { size?: number; padX?: number; iconDot?: boolean } = {}
): number {
  const { size = 28, padX = 22, iconDot } = opts;
  setFont(ctx, size, 600);
  return ctx.measureText(text).width + padX * 2 + (iconDot ? size * 0.9 + 10 : 0);
}

// ── 100-JUDGE PANEL / Phase 4 item 4.3 — THE VALUE-PLANE SYSTEM ─────────────
// D-15: "Value-plane sameness — same cream card + pill grammar in 17/18
// sampled frames; chapters change hue, not plane." The fix: the film's
// value moments rotate between THREE materials, keyed deterministically to
// the chapter so consecutive value chapters alternate:
//   'card' — the house cream card (the existing grammar, kept);
//   'room' — a full-bleed tone slab in the chapter cards' own material
//            (soft tone at 1.0, gold rule, no shadow — architecture, not
//            furniture);
//   'desk' — no plate at all: the value set directly on the room
//            background over one horizontal ink rule (ledger style).
// Geometry NEVER changes across planes — same x/y/w/h — so every layout
// certification the card grammar earned carries over; only the material
// rotates. Scrub-safe: pure functions of their arguments.

export type ValuePlane = 'card' | 'room' | 'desk';

/** The chapter-keyed plane rotation: card → room → desk → card … Consecutive
 *  chapters that carry values now sit on different materials (the audit's
 *  own alternation ask), and the read dies that "by frame 14 the eye stops
 *  registering new information". */
export function valuePlaneFor(chapterIdx: number): ValuePlane {
  const rot: ValuePlane[] = ['card', 'room', 'desk'];
  return rot[((chapterIdx % 3) + 3) % 3];
}

/** The ROOM plane's field color — the chapter-card tone ONE register down:
 *  the soft tone mixed 40% toward its main (gold toward goldDeep, its
 *  text-safe register). Solid enough that a slab never reads as a pale
 *  chip; porcelain numerals on it clear the 4.5:1 AA floor with margin
 *  (RENDER-GATE ITERATION: the 0.48 mix measured 3.7-4.3:1 under the
 *  dense per-frame contrast law on the room-plane stat chips — 370
 *  frames. The mix deepens 0.48 → 0.40 and the chip LABEL ink goes to
 *  pure white, the register's brightest). One source of truth for every
 *  room-plane fill (toneRoom + the statCards chips). */
export function roomFill(tone: string): string {
  const tn = TONE(tone);
  return tone === 'gold'
    ? mixHex(PALETTE.goldWash, PALETTE.goldDeep, 0.48)
    : mixHex(tn.soft, tn.main, 0.40);
}

/** The ROOM plane slab — the chapter cards' material at value-block size:
 *  a full tone field DEEPENED to the room register (see roomFill),
 *  ARCHITECTURALLY SHARP (3px corner — the chapter card's fillRect
 *  genealogy; a floating card's 22-34px rounding is the other material's
 *  signature), flat (no layered shadow), with the gold rule at the caller's
 *  accent slot. Numerals on a room slab ride INK. Drawn in scene space. */
export function toneRoom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tone: string,
  opts: { ruleX?: number; ruleY?: number; ruleW?: number; ruleH?: number; grow?: number; alpha?: number;
          heroMaterial?: boolean } = {}
): void {
  const { ruleX = x + 34, ruleY = y + 26, ruleW = 64, ruleH = 8, grow = 1, alpha = 1,
          heroMaterial = false } = opts;
  registerRect(`toneRoom@${Math.round(x)},${Math.round(y)}`, x, y, w, h);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (heroMaterial) {
    // WR: on navy the one-light shadow is a DEEPER navy pool
    ctx.fillStyle = rgba(PALETTE.shadow, 0.34);
    roundRect(ctx, x - 6, y + 12, w, h, 10);
    ctx.fill();
  }
  ctx.fillStyle = roomFill(tone);
  roundRect(ctx, x, y, w, h, heroMaterial ? 10 : 3);
  ctx.fill();
  if (heroMaterial) {
    // WR: champagne hairline edge on the hero slab
    ctx.strokeStyle = rgba(PALETTE.gold, 0.55);
    ctx.lineWidth = 2.5;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();
  }
  // WR: the rule rides BRIGHT champagne on the deep field
  ctx.fillStyle = tone === 'gold' ? PALETTE.goldDisplay : PALETTE.gold;
  if (grow > 0) roundRect(ctx, ruleX, ruleY, Math.max(2, ruleW * grow), ruleH, ruleH / 2);
  ctx.fill();
  ctx.restore();
}

/** The DESK plane rule — one horizontal ink hairline the value sits on,
 *  ledger-style. `grow` drives the draw-on. Registered so the guard sees
 *  the line as content. */
export function deskRule(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  grow = 1,
  alpha = 1
): void {
  if (grow <= 0) return;
  // QC sweep fix: the stage line INTENTIONALLY bleeds past the frame
  // edges (it is the floor the scenes stand on) — the edge pass is
  // switched off for it, like the room rail.
  registerRect(`deskRule@${Math.round(x)},${Math.round(y)}`, x, y, Math.max(2, w * grow), 4, 'content', { edge: false });
  // P0 follow-up: the desk rule IS the stage line — every host and axis
  // walker stands on/behind it by design (the film's staging grammar).
  // Declaring it here makes the figure-vs-deskline graze a declared
  // contact everywhere, instead of a per-scene exemption list.
  declareHostContact(`deskRule@${Math.round(x)},${Math.round(y)}`);
  ctx.save();
  ctx.globalAlpha = alpha;
  // WR: the desk rule on navy is a porcelain ledger line
  ctx.strokeStyle = roomLookNow() === 'lab' ? rgba('#F2EFE4', 0.5) : rgba(PALETTE.ink, 0.55);
  ctx.lineWidth = LINE_WEIGHTS.rule;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w * grow, y);
  ctx.stroke();
  ctx.restore();
}

/** Soft radial glow blob. */
export function glowBlob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number
): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.6, rgba(color, alpha * 0.35));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** PHASE-2 (report §11 Phase 2): linear hex lerp — the chapter wash mixes
 *  the soft room tone toward its vivid accent. a/b are #RRGGBB, t 0..1. */
export function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sa: number, sb: number) => Math.round(sa + (sb - sa) * t);
  const r = ch((pa >> 16) & 255, (pb >> 16) & 255);
  const g = ch((pa >> 8) & 255, (pb >> 8) & 255);
  const bl = ch(pa & 255, pb & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

/** v10 (panel COLOR-2) — the editorial SCENE PLATE: a full-width, barely-
 *  tinted rounded plate that data scenes sit on. The v8 frames floated white
 *  cards on raw white — measured 72–93% near-white per frame, which the
 *  panel read as "a spreadsheet on a lightbox". A soft tone wash (upSoft /
 *  goldWash at ~55% on white) behind the whole scene gives charts a ROOM to
 *  live in; white cards then pop forward instead of dissolving. Drawn right
 *  after paintBg, before the bokeh (motes float over the plate = depth).
 *  Never registered with the guard — it is background, not reading content.
 *
 *  PHASE-2 (report §11 Phase 2 — BRING BACK THE COLOR):
 *  1. The multiply plate strength is CUT from ~0.48 to 0.30 (0.95 × 0.32):
 *     the rooms lighten one step and stop drying into fog.
 *  2. The chapter wash now ROUTES THROUGH THE VIVID ACCENTS the palette
 *     already defines — each room tone mixes 17% toward its vivid accent
 *     (up #0B6E63 teal / down #C2542E coral / gold #C9A227) so the plate
 *     carries the chapter's hue at a perceptible chroma instead of grey-sage.
 *  3. The acceptance bar is MEASURED per frame by the panel's pixel_audit
 *     script: saturation ≥ 0.12 on every host and data frame while mean
 *     luminance stays inside 180-215. */
// ── B-TRACK (100-Judge report §4.2 — ONE COMMITTED LOOK) ────────────────────
// Two room looks instead of nine whisper tints: the ivory STUDIO (host and
// statement beats — unchanged) and the DATA LAB — a committed mid-deep
// slate-teal plate with ivory ink and the vivid data ramp. The light brand
// is preserved (no black anywhere); data frames stop dissolving.
export type RoomLook = 'studio' | 'lab';
let roomLook: RoomLook = 'studio';
export function setRoomLook(look: RoomLook): void { roomLook = look; }
export function roomLookNow(): RoomLook { return roomLook; }
/** The LAB plate tone — WR: the data rooms commit to a deep "vault navy"
 * field (still blue, never black) so the porcelain data ink separates. */
export const LAB_PLATE = '#16233B';
// the lab plate rides a touch lighter on the midnight base (a deeper wash
// would trend toward the void the brief forbids)
export const LAB_PLATE_STRENGTH = 0.42;
/** Plate-level ink per look: WR — BOTH looks run porcelain ink on the
 * midnight field (the whole film is dark; the studio rooms are the warmer,
 * slightly softer navy, the lab rooms the cooler vault navy). */
export function roomInk(): { ink: string; inkSoft: string; inkFaint: string } {
  if (roomLook !== 'lab') {
    return { ink: PALETTE.ink, inkSoft: PALETTE.inkSoft, inkFaint: PALETTE.inkFaint };
  }
  return { ink: '#F2EFE4', inkSoft: 'rgba(242, 239, 228, 0.82)', inkFaint: 'rgba(242, 239, 228, 0.55)' };
}
// ── B-TRACK: THE FILM'S LINE-WEIGHT TABLE (one law, every frame) ────────────
// Today the same frame draws 6.5, 7, 9 and 12px rules. The table is the law:
export const LINE_WEIGHTS = {
  hairline: 1.5,   // grids, plate borders, guides
  rule: 3,         // desk rule, room rails, dividers
  chart: 8,        // chart series strokes (the hero ink)
  headContour: 4.5 // the figure's head outline (screen px at rig 1.0)
} as const;

/** U3 (Part 3 — THE ROOM RICHNESS PASS): the room's wall seam + skirting
 *  board — furniture anchors to a WALL, the rooms stop being gradient
 *  voids. One vertical seam at a certified-clear x (left of every scene's
 *  title band) and a soft shadow catch where wall meets floor. */
function wallSeam(ctx: CanvasRenderingContext2D, W: number, H: number, x: number): void {
  ctx.save();
  ctx.strokeStyle = rgba('#4E6591', 0.42);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, 96);
  ctx.lineTo(x, H * 0.64);
  ctx.stroke();
  // U-03 panel round 2: THE SKIRTING BOARD — a solid 14px board where wall
  // meets floor (the room's own architecture, the panel's missing read)
  ctx.fillStyle = rgba('#24395B', 0.65);
  ctx.fillRect(0, H * 0.64 - 14, W, 14);
  ctx.strokeStyle = rgba(PALETTE.gold, 0.22);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.64 - 14);
  ctx.lineTo(W, H * 0.64 - 14);
  ctx.stroke();
  // the soft shadow catch under the board
  const sk = ctx.createLinearGradient(0, H * 0.64, 0, H * 0.64 + 10);
  sk.addColorStop(0, rgba('#0A1426', 0.30));
  sk.addColorStop(1, rgba('#0A1426', 0));
  ctx.fillStyle = sk;
  ctx.fillRect(0, H * 0.64, W, 10);
  ctx.restore();
}

export function scenePlate(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tone: 'up' | 'down' | 'gold' | 'neutral' = 'neutral',
  // 100-JUDGE AUDIT / fix 6.3 (THE REGISTER PASS, round 2): 0.82 -> 0.95 —
  // the audit's measured target is mean luminance 180-205 on data rooms
  // (the dark datacenter at 191 was the film's best composite by every
  // judge's account; the rooms must meet the datacenter). Multiply at
  // 0.475 alpha lands 6-10 points deeper than the 0.82 blend while the
  // white card foregrounds keep their deliberate pop.
  strength = 0.95,
  // PHASE 4 (audit §7 — ROOM ARCHITECTURE PER CHAPTER FAMILY): the
  // chapter family key from chapterFamily(). "A re-tint is not a new
  // room" — the chapter tones rotate the hue but not the ARCHITECTURE;
  // the fix is per-family OWNED furniture (the audit's own pattern: the
  // gauge IS chapter c5's owned object; the racks are c6's). Each family
  // that lacks a scene-level owned object gets ONE bold top-edge rail
  // — architecture the feed can read, never a re-tint.
  family: string | null = null,
  // PHASE-0 VISUAL AUDIT (this repo, frame evidence BEFORE_fix1-2): statement
  // beats (bigText / stampCard / quoteCard) are typography-first frames — the
  // per-tone furniture (window + desk edge / shelf wall) reads there as ghost
  // UI panels floating over the type, and the desk hairline cuts the slam.
  // Callers pass { furniture: false } for a clean stage: plate, wash, floor
  // band and family rails stay; only the window/shelf/desk props skip.
  opts: { furniture?: boolean } = {}
): void {
  // PHASE-0 (report §6, Fix 1): default plate strength 0.72 -> 0.82 — the
  // audit measured data/host rooms still washing out under the 0.72 blend
  // with the old bright base. With the deepened bgTop the 0.82 plate lands
  // the report's tonal-mass target on data rooms and host stages without
  // touching lightness elsewhere (statement beats keep their explicit
  // 0.88).
  // P1-2 note: the neutral tone is #E0EFE9 (was #EAF4F1) — the old value's
  // red channel (234) still landed >235 after the 0.72 blend, so every
  // 'neutral'-chapter frame kept failing the near-white acceptance. #E0EFE9
  // blends to r≈233: a whisper deeper, still the lightest room in the film.
  // PHASE-0: neutral follows the register down: #E0EFE9 -> #DCE9E3.
  // F-ART-3 (r2 review — the pale-mint leftover): the neutral statement
  // room lifted toward gray-mint (#DCE9E3) while every other tone follows
  // the navy register. Neutral now rests on the sage-navy family — a
  // light register that still separates statement rooms, without the
  // off-palette mint cast the VLM flagged on the bigText frames.
  const softBase =
    tone === 'up' ? PALETTE.upSoft
    : tone === 'down' ? PALETTE.downSoft
    : tone === 'gold' ? PALETTE.goldWash
    : '#3A4A63';
  // PHASE-2 (report §11 Phase 2): the chapter wash routes through the VIVID
  // accent tones — each room tone leans on its accent's hue at a fixed 17%
  // so the room reads as teal / coral / gold, never grey-sage.
  let soft = mixHex(
    softBase,
    tone === 'down' ? PALETTE.down
    : tone === 'gold' ? PALETTE.gold
    : PALETTE.up,
    0.17
  );
  // B15 (MINT MONOTONY): the plate IS the mint field — the per-chapter hue
  // drift must ride HERE or the up/neutral rooms all plate as one flat
  // sage. The same journey paintBg's wash rides: warm mint (ch1) -> true
  // mint (ch2) -> celadon (ch5) -> seafoam-gray (ch6) -> sage-gold (ch8).
  // Subtle by design (the plate is the whole frame): 8-14% second-tone mix.
  {
    // B15 (the tint map is EMPIRICAL — traced per frame: the mint plates
    // ride chapters 1 charts, 4 data, 5 debt, 6 odds, 7 the close, 0 the
    // open; each drifts its own hue off the flat sage):
    // (register pass: at the plate's 0.30 multiply the first mixes probed
    // 1-3 RGB points — invisible. The drifts now ride 22-34% so the rooms
    // separate side-by-side the way the gold/coral rooms do.)
    // WR: per-chapter hue drift inside the navy register — the six rooms
    // separate side-by-side the way the champagne/copper rooms do
    const tint: Record<number, [string, number]> = {
      0: [PALETTE.gold, 0.26],
      // F-16 (VFX review — the green chapter wash breaks the navy
      // register): ch2's drift was the raw emerald #37B489 at 0.20 — a
      // green ROOM on a navy/gold film. The drift now rides 60% toward
      // the midnight navy family (#1B2A45): the chapter still separates
      // side-by-side (a cool slate room beside ch1's champagne), but it
      // reads as a navy room, never a green one.
      1: [mixHex(PALETTE.up, '#1B2A45', 0.60), 0.20],
      2: [PALETTE.down, 0.18],
      3: ['#6E87B8', 0.22],
      4: [PALETTE.upVivid, 0.16],
      5: [PALETTE.gold, 0.30],
    };
    // F-07 (December 2026 review — ROOM HUE DRIFT WITHIN A CHAPTER):
    // custody scenes alternated navy-blue and teal-green washes beat to
    // beat because the tint only rode the 'up'/'neutral' tones — 'down'
    // rooms kept their own hue and cut pace read it as a rendering bug.
    // THE CHAPTER HUE LAW: when a chapter is set (washChapter >= 0) every
    // non-gold tone plates the SAME chapter hue — the plate's soft base
    // is DERIVED from the chapter tint (a 0.42-0.62 mix), not from the
    // per-scene tone, so a chapter owns exactly one wall hue. 'gold'
    // statement rooms keep their champagne (ch0/ch5 are champagne anyway).
    const t2 = washChapter >= 0 ? tint[washChapter] : undefined;
    if (t2 && t2[1] > 0) {
      if (tone === 'gold') {
        soft = mixHex(soft, t2[0], t2[1]);
      } else {
        soft = mixHex(PALETTE.upSoft, t2[0], Math.min(0.62, t2[1] + 0.24));
      }
    }
  }
  ctx.save();
  // WR: on the midnight field the plate LIFTS the room with a soft
  // "screen"-style lightening wash (source-over of the tinted soft at
  // strength) — the old multiply darkened an ivory room; here the plate
  // separates the staged room from the raw wall
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = rgba(soft, strength * 0.30);
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  // PHASE-2 (report §11 Phase 2): THE VIVID CHAPTER WASH — a direct wash of
  // the chapter's vivid accent over the plated room. Measured arithmetic
  // (pixel_audit on the 9-frame set): the plate cut alone DROPS frame
  // saturation (the multiply removes more chroma than a soft-tone mix
  // returns), and the audit's (max−min) metric is hue-ordered — coral and
  // gold align with the warm cream canvas and amplify, while teal fights
  // it (teal's lowest channel is red, the canvas's highest). Calibrated
  // per tone against the acceptance bar (sat ≥ 0.12, lum 180-215):
  // teal rides upVivid softened 25% toward upSoft (a darker wash breaches
  // the luminance floor on the card-less statement frames); coral stays
  // near-whisper (the R6 dirty-salmon ceiling on peach-gradient scenes
  // still binds); gold rooms already clear the bar on their own plate
  // (0.130-0.142) and take only a unifying whisper.
  const vividUp = mixHex(PALETTE.upVivid, PALETTE.upSoft, 0.45);
  // WR: the per-chapter vivid wash rides on a direct source-over layer
  const mintTint: Record<number, [string, number]> = {
    0: [PALETTE.gold, 0.30],
    // F-16 companion: the vivid wash layer takes the same 60%-toward-navy
    // slate — the room's two wash layers agree (both green layers read as
    // one off-palette green room when they disagreed with nothing).
    1: [mixHex(PALETTE.up, '#1B2A45', 0.60), 0.10],
    2: [PALETTE.down, 0.20],
    3: ['#6E87B8', 0.24],
    4: [PALETTE.upVivid, 0.18],
    5: [PALETTE.gold, 0.34],
  };
  // F-07 companion: the vivid layer obeys the same chapter hue law.
  const mt = washChapter >= 0 ? mintTint[washChapter] : undefined;
  const vividBase = mt && mt[1] > 0 ? mixHex(vividUp, mt[0], mt[1]) : vividUp;
  const vividWash =
    tone === 'down' ? rgba(PALETTE.down, 0.12 * (strength / 0.95))
    : tone === 'gold' ? rgba(PALETTE.gold, 0.09 * (strength / 0.95))
    : rgba(vividBase, 0.26 * (strength / 0.95));
  ctx.fillStyle = vividWash;
  ctx.fillRect(0, 0, W, H);
  // B-TRACK (§4.2 — THE VAULT LOOK): data beats commit to the deep vault
  // navy plate — one direct source-over layer over the plated room
  if (roomLook === 'lab') {
    ctx.fillStyle = rgba(LAB_PLATE, LAB_PLATE_STRENGTH);
    ctx.fillRect(0, 0, W, H);
  }
  // BLUEPRINT Phase 4 (report §11): the FLOOR BAND — a soft gradient ramp
  // under the presenter's ground line (host ground ≈ 0.66·H; the band
  // ramps from there to the frame bottom). The frame gains a GROUND LINE:
  // the stage reads as a floor the figures stand on, not a lightbox they
  // float over. Soft-edged (a gradient, never a hard stripe), background —
  // never registered with the collision guard.
  // 100-JUDGE PANEL REPORT (fix B2 — THE INVISIBLE FLOOR): the band drew
  // at 0.06/0.085 ink alpha over an 0.82-alpha plate — arithmetic that
  // lands 2-3 luminance points above the room: invisible. The audit's
  // numbers (0.16/0.22) put the floor 8-12 points below the room —
  // visible, still light-register.
  {
    const bandTop = H * 0.66;
    // WR: the floor plane on navy is a LIFTED stage (a touch lighter + a
    // warm reflection line at the horizon) — the dusk interior's floor
    // catching the room's champagne light; never a darker void
    const fg = ctx.createLinearGradient(0, bandTop, 0, H);
    fg.addColorStop(0, rgba('#2A4166', 0.55));
    fg.addColorStop(0.45, rgba('#24395B', 0.42));
    fg.addColorStop(1, rgba('#1B2C4A', 0.5));
    ctx.fillStyle = fg;
    ctx.fillRect(0, bandTop, W, H - bandTop);
    // the horizon reflection — one warm hairline where wall meets floor
    const hz = ctx.createLinearGradient(0, bandTop - 3, 0, bandTop + 26);
    hz.addColorStop(0, rgba(PALETTE.goldDisplay, 0.20));
    hz.addColorStop(1, rgba(PALETTE.goldDisplay, 0));
    ctx.fillStyle = hz;
    ctx.fillRect(0, bandTop - 3, W, 29);
  }
  // ── 100-JUDGE VISUAL AUDIT (Phase 1 — OWNED ENVIRONMENT LANGUAGE) ───────
  // Two or three RECURRING furniture elements per room family, riding the
  // plate every frame — the change that makes a scrubbed frame recognizable
  // as "the Data Desk" in a feed:
  //   studio rooms ('up' / 'down'): the mullioned WINDOW top-right (which IS
  //     the room's light source — the film's light is upper-right, the same
  //     side every rim light already falls) + the DESK EDGE bottom-right;
  //   data rooms ('gold'): the SHELF LINE top-left with book spines + the
  //     FLOOR MATERIAL (sparse plank ticks over the floor band) + the shelf
  //     LAMP's warm glow (the light prop);
  //   neutral (statement rooms): the window light only — typography keeps
  //     a clean stage.
  // Whisper register (≤0.20 ink alpha), fixed geometry, pure function of
  // (W, H) — static furniture, scrub-safe, background plane (behind every
  // content rect by construction), never registered with the guard.
  // P8 (SHORTS STAGING, 100-judge audit §13): the furniture geometry was
  // authored for 16:9 — in a 9:16 portrait room the window/shelf land as a
  // clipped pale slab in the top corner (the audit measured it in every
  // vertical frame). Portrait rooms are ARCHITECTURE-FREE: the plate, the
  // floor band and the light stay; the furniture block is skipped.
  if (H > W) {
    // portrait: keep only the floor band drawn above, skip furniture
  } else if (opts.furniture !== false && family !== null) {
  // U3 note: family === null (the stress/close chapters, the report's own
  // "clean stage" families) also skips the tone furniture — the stress
  // lab owns big scene props, and the brighter U3 window crossed the
  // chapter's long headline. Clean-stage families stay clean.
  {
    const inkW = rgba(PALETTE.ink, 0.16);
    ctx.lineCap = 'round';
    if (tone === 'up' || tone === 'down') {
      // THE WINDOW (the light prop) — top-right, a 2×2 mullioned pane with
      // a warm interior wash: the room's light source, matching the rim
      // light's upper-right incidence.
      const wx = W * 0.775, wy = H * 0.10, ww = W * 0.085, wh = H * 0.20;
      ctx.save();
      // PHASE 4 (audit §7): the whisper register (0.07-0.10 alpha) was
      // INVISIBLE at feed scale — "designed texture that cannot clear the
      // transcode is decoration, by the pipeline's own two-tier mask
      // logic." The window rises to functional alpha with real mass:
      // warm pane fill, a 3.5px frame, a sill — architecture, not hairlines.
      // U3 (Part 3 — FURNITURE AT FUNCTIONAL ALPHA): the room furniture
      // was raised from whisper register to what the report's verify bar
      // demands — an identifiable room per chapter at 1080p AND at the
      // 426px phone twin. Every furniture stroke below carries >= 0.5
      // effective alpha; fills stay translucent enough to sit BEHIND
      // content, never to fight a card.
      const wg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      wg.addColorStop(0, rgba(PALETTE.gold, 0.52));
      wg.addColorStop(1, rgba(PALETTE.gold, 0.26));
      ctx.fillStyle = wg;
      roundRect(ctx, wx, wy, ww, wh, 10);
      ctx.fill();
      // the window's drop shadow on the wall — the frame anchors to a
      // surface, it no longer floats (F-05/F-26)
      ctx.fillStyle = rgba('#0A1426', 0.30);
      roundRect(ctx, wx + 10, wy + 12, ww, wh, 10);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.ink, 0.62);
      ctx.lineWidth = 3.5; // F-ART-2: joins the rule band (was 3.5)
      roundRect(ctx, wx, wy, ww, wh, 10);
      ctx.stroke();
      ctx.strokeStyle = rgba(PALETTE.ink, 0.50);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh / 2);
      ctx.lineTo(wx + ww, wy + wh / 2);
      ctx.stroke();
      // the sill — a filled ledge under the window (owned architecture)
      ctx.fillStyle = rgba(PALETTE.ink, 0.50);
      roundRect(ctx, wx - 10, wy + wh, ww + 20, 9, 4);
      ctx.fill();
      // the sill's cast shadow — the last anchor the report asked for
      ctx.fillStyle = rgba('#0A1426', 0.22);
      ctx.fillRect(wx - 10, wy + wh + 9, ww + 20, 7);
      ctx.restore();
      // THE DESK EDGE — one ink hairline + leg tick, bottom-right: the desk
      // the presenter works at, at the frame's margin, under every card.
      const dy2 = H * 0.905;
      ctx.save();
      // PHASE 4: the desk gains its top FACE (a filled plank) — one
      // hairline was whisper-invisible; a desk reads as a desk with mass.
      ctx.fillStyle = rgba(PALETTE.ink, 0.30);
      roundRect(ctx, W * 0.60, dy2 - 10, W * 0.37, 12, 6);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.ink, 0.62);
      ctx.lineWidth = 4.5; // F-ART-2: joins the head band (was 5)
      ctx.beginPath();
      ctx.moveTo(W * 0.60, dy2);
      ctx.lineTo(W * 0.97, dy2);
      ctx.stroke();
      ctx.lineWidth = 4.5; // F-ART-2: head band (was 4)
      ctx.beginPath();
      ctx.moveTo(W * 0.855, dy2);
      ctx.lineTo(W * 0.855, dy2 + H * 0.045);
      ctx.stroke();
      ctx.restore();
    } else if (tone === 'gold') {
      // THE SHELF LINE — top-left: two hairlines with five book spines of
      // varying heights (the data room's library wall).
      // (the lower shelf line rode the scene title's baseline — the stack
      // sits ABOVE the 0.20H title band)
      const sy1 = H * 0.075, sy2 = H * 0.145, sx0 = W * 0.055, sx1 = W * 0.17;
      ctx.save();
      // PHASE 4: the shelf rises to functional alpha — filled spines with
      // title bands (books, not whiskers), a bracket under each shelf end.
      ctx.strokeStyle = rgba(PALETTE.ink, 0.60);
      ctx.lineWidth = 3; // F-ART-2: rule band (was 3.5)
      ctx.beginPath();
      ctx.moveTo(sx0, sy1); ctx.lineTo(sx1, sy1);
      ctx.moveTo(sx0, sy2); ctx.lineTo(sx1, sy2);
      ctx.stroke();
      ctx.fillStyle = rgba(PALETTE.ink, 0.60);
      const heights = [34, 26, 30, 22, 28];
      const widths = [10, 8, 11, 8, 9];
      heights.forEach((bh, i) => {
        const bx = sx0 + 14 + i * (sx1 - sx0 - 40) / 5;
        ctx.fillRect(bx, sy1 - bh, widths[i], bh);
        // the spine's title band (gold on ink — the library wall reads)
        ctx.fillStyle = rgba(PALETTE.gold, 0.78);
        ctx.fillRect(bx + 1, sy1 - bh + 5, widths[i] - 2, 4);
        ctx.fillStyle = rgba(PALETTE.ink, 0.60);
      });
      // the shelf brackets
      ctx.strokeStyle = rgba(PALETTE.ink, 0.55);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx0 + 4, sy1); ctx.lineTo(sx0 + 4, sy1 + 8);
      ctx.moveTo(sx1 - 4, sy1); ctx.lineTo(sx1 - 4, sy1 + 8);
      ctx.stroke();
      ctx.restore();
      // THE LAMP GLOW (the light prop) — the shelf lamp's warm pool
      glowBlob(ctx, W * 0.105, H * 0.11, W * 0.09, PALETTE.gold, 0.55);
      // THE FLOOR MATERIAL — sparse plank ticks over the floor band: the
      // data room's boarded floor (the studio keeps its clean gradient).
      // B7 FIX + U3: the ticks ride 0.16 — texture reads at 1080p without
      // muddying the band (0.09 was the audit's own mud floor).
      ctx.save();
      ctx.strokeStyle = rgba(PALETTE.ink, 0.16);
      ctx.lineWidth = 3;
      for (let i = 0; i < 14; i++) {
        const px2 = ((i * 173) % W);
        const py2 = H * 0.70 + ((i * 97) % Math.round(H * 0.24));
        ctx.beginPath();
        ctx.moveTo(px2 - 26, py2);
        ctx.lineTo(px2 + 26, py2);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // neutral statement rooms — the window light only (clean stage)
      glowBlob(ctx, W * 0.885, H * 0.155, W * 0.11, PALETTE.gold, 0.24);
    }
    // ── U3 (Part 3 — THE SIGNATURE FURNITURE SET, per room family) ───────
    // "Give each chapter family one signature furniture set" (the report's
    // own prescription): vault -> the wall safe + document trays; counsel
    // -> the bookshelf + a lamp with a visible cone; flow -> the gauge
    // console. blueprint/port keep their rails; the stress/close chapters
    // (family null) keep the clean stage. Placement is certified-clear:
    // everything lives LEFT of x=240 (scene titles start at x=180 but at
    // y>=190; the wall pieces start at y>=150 in the x<=190 column), so
    // no card, chart or caption can ever sit under them. Strokes >= 0.55
    // alpha — furniture the feed can name, never whisper noise.
    if (family === 'vault' || family === 'counsel' || family === 'flow') {
      wallSeam(ctx, W, H, 236);
    }
    if (family === 'vault') {
      // THE WALL SAFE — the custody room's owned object: body, dial,
      // spokes, and three document trays under it.
      const sx = 64, sy = H * 0.30, sw = 112, sh = 118;
      ctx.save();
      ctx.fillStyle = rgba(PALETTE.ink, 0.30);
      roundRect(ctx, sx, sy, sw, sh, 10);
      ctx.fill();
      ctx.fillStyle = rgba('#0A1426', 0.26);
      roundRect(ctx, sx + 8, sy + 10, sw, sh, 10);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.ink, 0.72);
      ctx.lineWidth = 3.5;
      roundRect(ctx, sx, sy, sw, sh, 10);
      ctx.stroke();
      // the dial
      const dcx = sx + sw / 2, dcy = sy + sh * 0.42, dr = 26;
      ctx.strokeStyle = rgba(PALETTE.gold, 0.85);
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(dcx, dcy, dr, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2.5;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(dcx + Math.cos(a) * (dr - 9), dcy + Math.sin(a) * (dr - 9));
        ctx.lineTo(dcx + Math.cos(a) * (dr - 3), dcy + Math.sin(a) * (dr - 3));
        ctx.stroke();
      }
      // the handle's three spokes
      ctx.strokeStyle = rgba(PALETTE.gold, 0.7);
      ctx.lineWidth = 3.5;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(dcx, dcy);
        ctx.lineTo(dcx + Math.cos(a) * dr, dcy + Math.sin(a) * dr);
        ctx.stroke();
      }
      // the document trays — three ledges under the safe
      ctx.strokeStyle = rgba(PALETTE.ink, 0.55);
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        const ty = sy + sh + 18 + k * 22;
        ctx.fillStyle = rgba(PALETTE.ink, 0.24);
        roundRect(ctx, sx + 4, ty, sw - 8, 12, 4);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sx + 4, ty); ctx.lineTo(sx + 4, ty + 12);
        ctx.moveTo(sx + sw - 4, ty); ctx.lineTo(sx + sw - 4, ty + 12);
        ctx.stroke();
        // a paper edge on each tray
        ctx.fillStyle = rgba('#F7EFD8', 0.4);
        ctx.fillRect(sx + 14, ty - 4, sw - 44, 5);
      }
      ctx.restore();
    } else if (family === 'counsel') {
      // THE COUNSEL WALL — a three-shelf bookcase with filled spines and
      // a floor lamp with a visible light cone (the room's light source).
      const bx0 = 64, bx1 = 184;
      ctx.save();
      ctx.strokeStyle = rgba(PALETTE.ink, 0.72);
      ctx.lineWidth = 3.5;
      const shelves = [H * 0.22, H * 0.30, H * 0.38];
      for (const sy2 of shelves) {
        ctx.beginPath(); ctx.moveTo(bx0, sy2); ctx.lineTo(bx1, sy2); ctx.stroke();
        // the spines — deterministic heights from the shelf index
        for (let k = 0; k < 6; k++) {
          const bh = 20 + ((k * 37 + sy2) % 14);
          const bw = 10 + (k % 3);
          const bxx = bx0 + 8 + k * ((bx1 - bx0 - 16) / 6);
          ctx.fillStyle = rgba(PALETTE.ink, 0.55);
          ctx.fillRect(bxx, sy2 - bh, bw, bh);
          ctx.fillStyle = k % 2 === 0 ? rgba(PALETTE.gold, 0.6) : rgba('#F7EFD8', 0.4);
          ctx.fillRect(bxx + 1, sy2 - bh + 4, bw - 2, 3.5);
        }
      }
      // the shelf uprights
      ctx.beginPath();
      ctx.moveTo(bx0, H * 0.22 - 24); ctx.lineTo(bx0, H * 0.38 + 6);
      ctx.moveTo(bx1, H * 0.22 - 24); ctx.lineTo(bx1, H * 0.38 + 6);
      ctx.stroke();
      // THE FLOOR LAMP — pole, shade, and a visible cone of light
      const lx = 216, baseY = H * 0.62, topY = H * 0.40;
      ctx.strokeStyle = rgba(PALETTE.ink, 0.60);
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(lx, baseY); ctx.lineTo(lx, topY);
      ctx.stroke();
      // base foot
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(lx - 16, baseY); ctx.lineTo(lx + 16, baseY);
      ctx.stroke();
      // the shade
      ctx.fillStyle = rgba(PALETTE.gold, 0.55);
      ctx.beginPath();
      ctx.moveTo(lx - 22, topY); ctx.lineTo(lx + 22, topY);
      ctx.lineTo(lx + 15, topY - 22); ctx.lineTo(lx - 15, topY - 22);
      ctx.closePath();
      ctx.fill();
      // the light cone — a soft gradient triangle toward the reading chair
      const cone = ctx.createLinearGradient(lx, topY, lx + 90, baseY);
      cone.addColorStop(0, rgba(PALETTE.gold, 0.20));
      cone.addColorStop(1, rgba(PALETTE.gold, 0.02));
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx - 15, topY);
      ctx.lineTo(lx + 15, topY);
      ctx.lineTo(lx + 96, baseY);
      ctx.lineTo(lx - 40, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (family === 'flow') {
      // THE GAUGE CONSOLE — the liquidity room's owned object: a pedestal
      // console with a semicircular dial and a paper tape under it.
      const cx0 = 64, cw0 = 120, cy0 = H * 0.40;
      ctx.save();
      // the pedestal
      ctx.fillStyle = rgba(PALETTE.ink, 0.28);
      roundRect(ctx, cx0, cy0, cw0, 92, 8);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.ink, 0.72);
      ctx.lineWidth = 3.5;
      roundRect(ctx, cx0, cy0, cw0, 92, 8);
      ctx.stroke();
      // the dial — a semicircular gauge with ticks and a needle
      const gcx = cx0 + cw0 / 2, gcy = cy0 + 66, gr = 40;
      ctx.strokeStyle = rgba(PALETTE.gold, 0.8);
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(gcx, gcy, gr, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = rgba(PALETTE.ink, 0.6);
      for (let k = 0; k <= 4; k++) {
        const a = Math.PI + (k / 4) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(gcx + Math.cos(a) * (gr - 10), gcy + Math.sin(a) * (gr - 10));
        ctx.lineTo(gcx + Math.cos(a) * (gr - 2), gcy + Math.sin(a) * (gr - 2));
        ctx.stroke();
      }
      ctx.strokeStyle = rgba(PALETTE.down, 0.85);
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(gcx, gcy);
      ctx.lineTo(gcx + Math.cos(Math.PI * 1.4) * (gr - 6), gcy + Math.sin(Math.PI * 1.4) * (gr - 6));
      ctx.stroke();
      // the paper tape — a strip of dash copy sliding out of the console
      ctx.strokeStyle = rgba(PALETTE.ink, 0.5);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx0 + 10, cy0 + 112); ctx.lineTo(cx0 + cw0 - 10, cy0 + 112); ctx.stroke();
      for (let k = 0; k < 6; k++) {
        ctx.beginPath();
        ctx.moveTo(cx0 + 16 + k * 16, cy0 + 108);
        ctx.lineTo(cx0 + 16 + k * 16 + 8, cy0 + 108);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  } // P8: end of the landscape-only furniture wrapper (portrait rooms are
    // architecture-free — the 9:16 crop clipped the window into a slab)

  // ── PHASE 4 (audit §7 — ROOM ARCHITECTURE PER CHAPTER FAMILY) ──────────
  // "Every scene sits in the same room: one gradient wash, one floor band
  // ... the chapter tones rotate the hue but not the ARCHITECTURE. A
  // re-tint is not a new room." Each family that lacks a scene-level
  // owned object gets ONE bold top-edge rail — the family's own
  // architecture, drawn at FUNCTIONAL alpha (>= 0.35 effective), pure
  // function of (W, H), background plane, never registered with the
  // guard. The top-edge band (y 14-52 of 1080) is certified empty in
  // every layout (title rails start at ~0.06H). Families whose scenes
  // already own big props (charts, machines, datacenter) or whose frames
  // are full-bleed compositions (takeaways, end screen) keep the clean
  // stage — fewer, bolder, not more.
  setRoomFamily(family ?? null);
  ctx.restore();
}

/** B9 RE-SPEC (Visual Quality Audit §3.2 — FURNITURE COLLISIONS): the
 *  chapter room-rail used to draw INSIDE scenePlate — under the camera
 *  transform. A camera-riding rail can never hold a fixed relationship to
 *  the FIXED watermark: at the raised register (scale ~1.15 about the frame
 *  centre) the odds board's percent chips rode ~55px above their design row
 *  and CLIPPED off the top frame edge; at the lowered drift they slid down
 *  INTO the watermark band — the audit's "watermark collides with the
 *  stat-chip row" on the majority of mint-room frames. Room architecture is
 *  FIXED furniture: the rail now draws in screen space from the director
 *  (before captions/watermark) at the same design band — x >= 0.17W keeps
 *  it horizontally clear of the channel lockup, the fixed y makes the
 *  relationship to every fixed element permanent, and the band registers
 *  with the guard as fixed furniture.
 *  Called by the director AFTER the scene, BEFORE the captions/watermark. */
export function drawRoomRail(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  family: string,
  channelName?: string
): void {
  ctx.save();
  ctx.lineCap = 'round';
  // B9 RE-SPEC (the measured fix): the rail's left anchors were designed at
  // W*0.17 = 326 — but the shipped watermark's text run ('THE DATA DESK' at
  // the TYPE_FLOOR face from x=82) measures ≈392px wide and ends at x≈474:
  // the first chip sat 148px INSIDE the lockup's text. The rail now
  // MEASURES the watermark's own glyph run (same face, same caps) and
  // remaps its whole anchor span into [textEnd + 30, W - 56] with a
  // horizontal squeeze (≤9% at the shipped name — invisible on whisper-
  // alpha furniture). The relationship to the fixed watermark is now
  // permanent for ANY channel name.
  let startX = W * 0.17;
  if (channelName) {
    ctx.font = '600 ' + TYPE_FLOOR + 'px Inter, sans-serif';
    startX = Math.min(W * 0.62, Math.max(startX, 82 + ctx.measureText(channelName.toUpperCase()).width + 30));
  }
  const span0 = W * 0.94 - W * 0.17;
  const span1 = W - 56 - startX;
  ctx.translate(startX - W * 0.17, 0);
  ctx.scale(span1 / span0, 1);
  const fy = 34; // the rail's FIXED centreline (screen space, 1080 grid)

    if (family === 'blueprint') {
      // THE DRAFTING RAIL — the cold open's room: a ruled drafting line
      // with tick marks, a compass rose and one champagne setting-square
      ctx.strokeStyle = rgba(PALETTE.ink, 0.30);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W * 0.17, fy + 16);
      ctx.lineTo(W * 0.94, fy + 16);
      ctx.stroke();
      // the ruled ticks
      ctx.lineWidth = 1.5; // F-ART-2: hairline band (was 2)
      for (let i = 0; i < 22; i++) {
        const tx = W * 0.17 + i * (W * 0.77 / 21);
        const th = i % 5 === 0 ? 14 : 7;
        ctx.beginPath();
        ctx.moveTo(tx, fy + 16);
        ctx.lineTo(tx, fy + 16 - th);
        ctx.stroke();
      }
      // the compass rose — the architect's mark
      const cx = W * 0.26;
      ctx.strokeStyle = rgba(PALETTE.gold, 0.55);
      ctx.lineWidth = 3; // F-ART-2: rule band (was 2.5)
      ctx.beginPath();
      ctx.arc(cx, fy - 2, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = rgba(PALETTE.gold, 0.55);
      ctx.beginPath();
      ctx.moveTo(cx, fy - 19);
      ctx.lineTo(cx + 4, fy - 2);
      ctx.lineTo(cx, fy + 9);
      ctx.lineTo(cx - 4, fy - 2);
      ctx.closePath();
      ctx.fill();
      // the setting-square
      ctx.strokeStyle = rgba(PALETTE.ink, 0.34);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W * 0.80, fy + 14);
      ctx.lineTo(W * 0.80, fy - 12);
      ctx.lineTo(W * 0.86, fy + 14);
      ctx.closePath();
      ctx.stroke();
    } else if (family === 'port') {
      // THE LATITUDE RAIL — the jurisdiction room: longitude ticks, a small
      // globe arc and two harbour lanterns
      ctx.strokeStyle = rgba(PALETTE.ink, 0.30);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W * 0.17, fy + 16);
      ctx.lineTo(W * 0.94, fy + 16);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const tx = W * 0.175 + i * (W * 0.062);
        ctx.beginPath();
        ctx.moveTo(tx, fy + 16);
        ctx.lineTo(tx - 12, fy + 16 - (i % 3 === 0 ? 16 : 9));
        ctx.stroke();
      }
      // the globe — one arc + one meridian
      const gx = W * 0.47;
      ctx.strokeStyle = rgba(PALETTE.gold, 0.55);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, fy + 34, 24, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(gx, fy + 34, 10, 24, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      // the harbour lanterns
      for (const lx of [W * 0.72, W * 0.78]) {
        ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.6);
        ctx.beginPath();
        ctx.arc(lx, fy + 6, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rgba(PALETTE.ink, 0.30);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lx, fy + 6, 7.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (family === 'vault') {
      // THE SAFE-DIAL RAIL — the custody room: a banker's dial with
      // numbered notches and a locked indicator
      const dx = W * 0.235;
      ctx.strokeStyle = rgba(PALETTE.ink, 0.32);
      ctx.lineWidth = 4.5; // F-ART-2: head band (was 4)
      ctx.beginPath();
      ctx.moveTo(dx + 30, fy + 10);
      ctx.lineTo(W * 0.94, fy + 10);
      ctx.stroke();
      // the dial
      ctx.strokeStyle = rgba(PALETTE.gold, 0.6);
      ctx.lineWidth = 3; // F-ART-2: rule band (was 3.5)
      ctx.beginPath();
      ctx.arc(dx, fy + 10, 19, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(dx + Math.cos(a) * 12, fy + 10 + Math.sin(a) * 12);
        ctx.lineTo(dx + Math.cos(a) * 17, fy + 10 + Math.sin(a) * 17);
        ctx.stroke();
      }
      ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.7);
      ctx.beginPath();
      ctx.moveTo(dx, fy - 12);
      ctx.lineTo(dx + 4, fy - 5);
      ctx.lineTo(dx - 4, fy - 5);
      ctx.closePath();
      ctx.fill();
      // the rail notches
      ctx.strokeStyle = rgba(PALETTE.ink, 0.30);
      ctx.lineWidth = 1.5; // F-ART-2: hairline band (was 2)
      for (let i = 0; i < 14; i++) {
        const tx = W * 0.34 + i * (W * 0.042);
        ctx.beginPath();
        ctx.moveTo(tx, fy + 10);
        ctx.lineTo(tx, fy + (i % 4 === 0 ? -2 : 2));
        ctx.stroke();
      }
    } else if (family === 'counsel') {
      // THE COUNSEL RAIL — the legal room: a balance beam with two pans and
      // three ledger rules
      const bx = W * 0.24;
      ctx.strokeStyle = rgba(PALETTE.ink, 0.32);
      ctx.lineWidth = 3;
      // the beam
      ctx.beginPath();
      ctx.moveTo(bx - 60, fy + 6);
      ctx.lineTo(bx + 60, fy + 6);
      ctx.stroke();
      // the post
      ctx.beginPath();
      ctx.moveTo(bx, fy + 6);
      ctx.lineTo(bx, fy + 22);
      ctx.stroke();
      // the pans
      for (const s of [-1, 1]) {
        ctx.strokeStyle = rgba(PALETTE.gold, 0.55);
        ctx.lineWidth = 3; // F-ART-2: rule band (was 2.5)
        ctx.beginPath();
        ctx.moveTo(bx + s * 60, fy + 6);
        ctx.lineTo(bx + s * 60, fy + 14);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx + s * 60, fy + 18, 12, 0, Math.PI);
        ctx.stroke();
      }
      ctx.fillStyle = rgba(PALETTE.gold, 0.55);
      ctx.beginPath();
      ctx.arc(bx, fy + 6, 4, 0, Math.PI * 2);
      ctx.fill();
      // the ledger rules
      ctx.strokeStyle = rgba(PALETTE.ink, 0.26);
      ctx.lineWidth = 3; // F-ART-2: rule band (was 2.5)
      for (const ly of [fy + 14, fy + 22, fy + 30]) {
        ctx.beginPath();
        ctx.moveTo(W * 0.38, ly);
        ctx.lineTo(W * 0.94, ly);
        ctx.stroke();
      }
    } else if (family === 'flow') {
      // THE LEVEL RAIL — the liquidity room: three gauge tubes with
      // champagne liquid levels
      for (let i = 0; i < 3; i++) {
        const tx = W * 0.20 + i * (W * 0.055);
        const lvl = [22, 14, 6][i];
        // the tube
        ctx.strokeStyle = rgba(PALETTE.ink, 0.32);
        ctx.lineWidth = 2.5;
        roundRect(ctx, tx, fy - 14, 22, 40, 8);
        ctx.stroke();
        // the liquid
        ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.55);
        roundRect(ctx, tx + 3, fy - 14 + (40 - lvl) + 2, 16, lvl - 4, 5);
        ctx.fill();
        // the meniscus shine
        ctx.fillStyle = rgba('#FFFFFF', 0.25);
        ctx.fillRect(tx + 5, fy - 14 + (40 - lvl) + 3, 12, 2);
      }
      // the connecting pipe
      ctx.strokeStyle = rgba(PALETTE.ink, 0.28);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W * 0.17, fy + 30);
      ctx.lineTo(W * 0.94, fy + 30);
      ctx.stroke();
      // the flow arrows
      ctx.fillStyle = rgba(PALETTE.gold, 0.5);
      for (let i = 0; i < 4; i++) {
        const ax = W * 0.44 + i * (W * 0.11);
        ctx.beginPath();
        ctx.moveTo(ax, fy + 24);
        ctx.lineTo(ax + 10, fy + 30);
        ctx.lineTo(ax, fy + 36);
        ctx.closePath();
        ctx.fill();
      }
    }

    registerFixed('roomrail', Math.round(startX), 12, Math.max(120, Math.round(W * 0.94) - Math.round(startX)), 46);
  // families 'close' and 'end' keep the clean stage on purpose.
  ctx.restore();
}

/** The family the CURRENT frame's scenePlate drew with (null = clean
 *  stage). The director resets it before the scene and reads it after —
 *  the rail then draws ONCE, in fixed space, outside the camera. */
let roomFamily: string | null = null;
export function setRoomFamily(f: string | null): void { roomFamily = f; }
export function getRoomFamily(): string | null { return roomFamily; }

/** B15 (MINT MONOTONY): the chapter whose wash paintBg tints this frame.
 *  The director sets it beside chapterTone; scenes calling paintBg
 *  themselves inherit it. -1 = untinted (the pre-audit behaviour). */
let washChapter = -1;
export function setWashChapter(i: number): void { washChapter = i; }

/** WR: the chapter index -> its room-architecture family. Six chapters, five
 *  families; the stress-test chapter and the end keep the clean stage. */
export function chapterFamily(chapterIdx: number): string | null {
  return ([
    'blueprint', // c1 — the cold open: the drafting table
    'port',      // c2 — jurisdiction & currency: the port room
    'vault',     // c3 — custody & counterparty: the vault room
    'counsel',   // c4 — legal protection: the counsel room
    'flow',      // c5 — liquidity: the current room
    null,        // c6 — the stress test / close: clean stage
  ] as (string | null)[])[chapterIdx] ?? null;
}

/** Paints the standard scene background: pure white base + breathing wash.
 *  v8: the wash takes a chapter TONE (teal / coral / gold rotation) at a
 *  whisper 3% — a 20-minute film now travels through a color journey
 *  instead of one flat white, while never leaving the light register. */
export function paintBg(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t = 0,
  chapterTone: 'up' | 'down' | 'gold' | 'neutral' = 'neutral'
): void {
  // WR — THE MIDNIGHT RESERVE ROOM. The old film painted ivory paper; this
  // one paints a layered dusk interior, in four committed planes:
  //   1. the WALL — a vertical midnight gradient (deep #0F1B30 wall into a
  //      lifted #1D3050 floor air; never flat, never black);
  //   2. the HORIZON GLOW — a warm champagne band breathing low in the
  //      frame (the city-at-dusk light a private bank sits over);
  //   3. the KEY — a cool moonlight wash from the upper-left, the same
  //      side every rim light answers;
  //   4. the CHAPTER WASH + BLUEPRINT GRID — the tone blobs and the
  //      architect's faint drafting field, so a 20-minute film travels
  //      through color inside the navy register.
  ctx.fillStyle = PALETTE.bgTop;
  // bleed the base past the camera envelope (the drift + pullback can
  // expose ~80px of frame — the base must be opaque out there)
  ctx.fillRect(-96, -96, W + 192, H + 192);
  {
    const wall = ctx.createLinearGradient(0, -96, 0, H + 96);
    wall.addColorStop(0, mixHex(PALETTE.bgTop, '#0A1426', 0.35));
    wall.addColorStop(0.55, PALETTE.bgTop);
    wall.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = wall;
    ctx.fillRect(-96, -96, W + 192, H + 192);
  }
  const pulse = 0.5 + 0.5 * Math.sin(t / 6000);
  let wash =
    chapterTone === 'up' ? PALETTE.up
    : chapterTone === 'down' ? PALETTE.down
    : chapterTone === 'gold' ? PALETTE.gold
    : PALETTE.up;
  // WR: per-chapter hue drift inside the navy register — champagne open,
  // emerald jurisdiction, copper custody, slate counsel, teal liquidity,
  // full champagne apex
  {
    const tint: Record<number, [string, number]> = {
      0: [PALETTE.gold, 0.55],
      1: [PALETTE.up, 0.30],
      // F-08/F-41 (December 2026 review — the custody chapter's gold rooms
      // measured gray-brown (hue -10, sat 0.15) at 419s, off the palette's
      // own 'warm navy, stays BLUE at rest' law): the copper tint now mixes
      // against the blue goldWash anchor, so the vault chapter reads as a
      // warm NAVY with a champagne breath — never desaturated brown.
      2: [mixHex(PALETTE.down, PALETTE.goldWash, 0.55), 0.34],
      3: ['#6E87B8', 0.45],
      4: [PALETTE.upVivid, 0.35],
      5: [PALETTE.gold, 0.60],
    };
    const t2 = tint[washChapter];
    if (t2 && t2[1] > 0) wash = mixHex(wash, t2[0], t2[1]);
  }
  // the chapter wash — two breathing blobs on the same 6s clock
  glowBlob(ctx, W * 0.82, H * 0.16 + driftY(t), W * 0.5, wash, 0.10 + 0.02 * pulse);
  glowBlob(ctx, W * 0.1, H * 0.9, W * 0.42, wash, 0.07 + 0.015 * (1 - pulse));
  // 2. the horizon glow — warm champagne breathing low across the frame
  {
    const hg = ctx.createLinearGradient(0, H * 0.98, 0, H * 0.52);
    hg.addColorStop(0, rgba(PALETTE.goldDisplay, 0.16 + 0.02 * pulse));
    hg.addColorStop(0.5, rgba(PALETTE.gold, 0.05));
    hg.addColorStop(1, rgba(PALETTE.gold, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(-96, H * 0.5, W + 192, H * 0.5 + 96);
  }
  // 3. the moonlight key — cool porcelain from the upper-left
  {
    const key = ctx.createLinearGradient(0, 0, W * 0.55, H * 0.8);
    key.addColorStop(0, rgba('#BFD2EC', 0.10));
    key.addColorStop(1, rgba('#BFD2EC', 0));
    ctx.fillStyle = key;
    ctx.fillRect(-96, -96, W + 192, H + 192);
  }
  // 4. the blueprint grid — the architect's faint drafting field (one
  // whisper plane, hairline steel-blue, drifting with the room's breath)
  {
    ctx.save();
    ctx.strokeStyle = rgba('#4E6591', 0.10);
    ctx.lineWidth = 1;
    const step = 120;
    const off = (t / 320) % step;
    ctx.beginPath();
    for (let gx = -step; gx <= W + step; gx += step) {
      ctx.moveTo(gx + off * 0.35, -96);
      ctx.lineTo(gx + off * 0.35, H + 96);
    }
    for (let gy = -step; gy <= H + step; gy += step) {
      ctx.moveTo(-96, gy + off);
      ctx.lineTo(W + 96, gy + off);
    }
    ctx.stroke();
    ctx.restore();
  }
  drawStageWorld(ctx, W, H, t);
}

const driftY = (t: number): number => Math.sin(t / 5200) * 26;

/** Rounded line helper for strokes. */
export function inkStroke(
  ctx: CanvasRenderingContext2D,
  color: string,
  width: number
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

/** P2 U12 (Visual Quality Audit §4.4 — ONE DESIGNED ROOM PER CHAPTER
 *  FAMILY): the fundSplit 493-wall is the film's own proof of room grade —
 *  a full-width structured mass, perspective, value planes. Every chapter
 *  family's rooms come up to that bar with three committed pieces drawn in
 *  SCREEN space (same call site as drawRoomRail, fixed to the frame):
 *    1. THE WALL OBJECT — the family's owned framed plaque on the right
 *       flank (structured dark mass + ivory detail, background-grade).
 *    2. THE HORIZON PROP — a low console with one family silhouette on
 *       the left floor edge.
 *    3. THE DESK SURFACE — a perspective trapezoid plane with a real
 *       material gradient and a front-edge line, full width.
 *  Pure f(W, H); background plane; never registered with the guard (the
 *  figures and cards plate OVER it by design). */
export function drawChapterRoom(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  family: string
): void {
  const deep = rgba(PALETTE.ink, 0.16);
  const deep2 = rgba(PALETTE.ink, 0.10);
  const ivory = rgba('#F7EFD8', 0.34);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // ── 3. the desk surface (drawn first: everything else sits on it) ──
  {
    const hy = H * 0.640;            // the horizon (the wall-floor seam)
    const fy = H * 0.785;            // the front edge
    const g = ctx.createLinearGradient(0, hy, 0, fy);
    g.addColorStop(0, rgba(PALETTE.ink, 0.075));
    g.addColorStop(1, rgba(PALETTE.ink, 0.13));
    ctx.fillStyle = g;
    ctx.beginPath();
    // the perspective trapezoid — the surface recedes toward the seam
    ctx.moveTo(W * 0.03, fy);
    ctx.lineTo(W * 0.115, hy);
    ctx.lineTo(W * 0.885, hy);
    ctx.lineTo(W * 0.97, fy);
    ctx.closePath();
    ctx.fill();
    // the material: three planed seams converging to the vanishing band
    ctx.strokeStyle = rgba(PALETTE.ink, 0.085);
    ctx.lineWidth = 2;
    for (const u of [0.28, 0.58, 0.84]) {
      const y0 = hy + (fy - hy) * u;
      const half = W * (0.425 - 0.085 * u);
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - half, y0);
      ctx.lineTo(W * 0.5 + half, y0);
      ctx.stroke();
    }
    // the front edge — the one hard line a desk gets
    ctx.strokeStyle = rgba(PALETTE.ink, 0.22);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W * 0.03, fy);
    ctx.lineTo(W * 0.97, fy);
    ctx.stroke();
  }
  // ── 1. the wall object — RETIRED (B3, market review — GHOST PLACEHOLDER
  // PANELS): the family's framed plaque drew a washed wireframe (ink 0.16
  // fill, ivory 0.34 strokes) of a ticker / chart / dial / list at the
  // right flank of EVERY data frame — the audit convicted them all as
  // "unfinished wireframes in a shipped film". The film's own rule:
  // declare or disappear. The plaque disappears; the room keeps the real
  // architecture (the desk surface below, the scenePlate window/shelf, the
  // stage world's floor planes) — furniture that is actually finished.
  void deep2; void ivory; void family;
  // ── 2. the horizon prop — the console + one silhouette, left floor ──
  {
    const py = H * 0.655, px0 = W * 0.055, pw = W * 0.075;
    ctx.strokeStyle = rgba(PALETTE.ink, 0.22);
    ctx.lineWidth = 4.5; // F-ART-2: head band (was 4)
    ctx.beginPath();
    ctx.moveTo(px0, py);
    ctx.lineTo(px0 + pw, py);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px0 + pw * 0.14, py);
    ctx.lineTo(px0 + pw * 0.14, py + H * 0.045);
    ctx.moveTo(px0 + pw * 0.86, py);
    ctx.lineTo(px0 + pw * 0.86, py + H * 0.045);
    ctx.stroke();
    ctx.fillStyle = rgba(PALETTE.ink, 0.20);
    // the family silhouette ON the console
    if (family === 'machines') {
      // the pump — a body + a spout
      ctx.beginPath();
      ctx.roundRect(px0 + pw * 0.28, py - H * 0.052, pw * 0.30, H * 0.052, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(px0 + pw * 0.56, py - H * 0.070, pw * 0.16, H * 0.022, 3);
      ctx.fill();
    } else if (family === 'data') {
      // the server cart — two units
      ctx.beginPath();
      ctx.roundRect(px0 + pw * 0.26, py - H * 0.050, pw * 0.34, H * 0.024, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(px0 + pw * 0.26, py - H * 0.024, pw * 0.34, H * 0.024, 3);
      ctx.fill();
    } else {
      // the shared console object — a low instrument box with a dial
      ctx.beginPath();
      ctx.roundRect(px0 + pw * 0.24, py - H * 0.044, pw * 0.36, H * 0.044, 4);
      ctx.fill();
      ctx.strokeStyle = ivory;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px0 + pw * 0.42, py - H * 0.022, H * 0.013, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ── UP-6 (December 2026 review — THE TYPOGRAPHY LAW: ONE LEADING PRIMITIVE) ─
// Nine hand-rolled text stacks shipped with negative leading (42px words on
// a 34px row pitch) because every scene rolled its own baseline loop. Every
// future stack draws through drawTextStack: the pitch is a LAW
// (max(size * 1.18, minPitch)) — negative leading is unrepresentable — and
// every call REGISTERS its (size, pitch) pair into the lint set the
// font-floor gate asserts (tools/font-floor-lint.cjs), so the class can
// never ship again. Returns the stack's total height (n * pitch).
export interface TextStackOpts {
  /** hard minimum row pitch (px) — the leading law may only raise it */
  minPitch?: number;
  /** first baseline y (default: the y argument); subsequent rows + pitch */
  weight?: number;
  font?: string;
  fg?: string;
  align?: CanvasTextAlign;
  /** shrink-to-fit: no line may exceed this width (size floors at 26) */
  maxWidth?: number;
  /** register the drawn rows with the collision guard (reading text) */
  registerId?: string;
  /** guard screen-space flag, forwarded to registerText */
  screen?: boolean;
}

/** The lint set: every drawTextStack call's (id, size, pitch). The
 *  font-floor gate asserts pitch >= 1.15 * size for every entry. Zero
 *  cost in production — the set only fills when the guard is enabled. */
const textStackLints: Array<{ id: string; size: number; pitch: number }> = [];

export function collectTextStackLints(): Array<{ id: string; size: number; pitch: number }> {
  return textStackLints;
}

export function drawTextStack(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  size: number,
  opts: TextStackOpts = {}
): number {
  if (!lines.length) return 0;
  // THE LAW: pitch is never below 1.18x the size (1.15 is the lint floor;
  // the primitive holds the safer 1.18 the premium stack demands).
  const pitch = Math.max(size * 1.18, opts.minPitch ?? 0);
  const W8 = (opts.weight ?? 600) as 400 | 300 | 600 | 700;
  let drawSize = size;
  if (opts.maxWidth) {
    setFont(ctx, drawSize, W8, opts.font ?? FONT_UI);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    while (widest > opts.maxWidth && drawSize > 26) {
      drawSize -= 2;
      setFont(ctx, drawSize, W8, opts.font ?? FONT_UI);
    }
  } else {
    setFont(ctx, drawSize, W8, opts.font ?? FONT_UI);
  }
  const realPitch = Math.max(drawSize * 1.18, opts.minPitch ?? 0);
  if (opts.fg) ctx.fillStyle = opts.fg;
  if (opts.align) ctx.textAlign = opts.align;
  ctx.textBaseline = 'alphabetic';
  lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * realPitch));
  if (opts.registerId) {
    // registered band = the union of the row boxes (cap-height to descender)
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    registerTextSafe(opts.registerId,
      opts.align === 'center' ? x - widest / 2 - 4 : opts.align === 'right' ? x - widest - 4 : x - 4,
      y - drawSize * 0.82,
      widest + 8,
      lines.length * realPitch + drawSize * 0.16,
      opts.screen);
  }
  if (collisionGuard.enabled) {
    textStackLints.push({ id: opts.registerId ?? 'anon-stack', size: drawSize, pitch: realPitch });
  }
  return lines.length * realPitch;
}

/** theme.ts's own safe registerText import (avoids a circular import with
 *  collision.ts — collision imports nothing from theme, so a direct import
 *  is safe; the indirection exists purely for the guard-disabled no-op). */
function registerTextSafe(id: string, x: number, y: number, w: number, h: number, screen = false): void {
  // collision.ts's registerText is the same registry the harness walks;
  // import lazily to keep the module graph acyclic under the browser build.
  try {
    const mod = require_collision();
    mod.registerText(id, x, y, w, h, screen);
  } catch {
    /* guard unavailable (raw browser eval) — skip */
  }
}

let _collisionMod: { registerText: Function } | null = null;
function require_collision(): { registerText: Function } {
  if (!_collisionMod) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    _collisionMod = require('./collision');
  }
  return _collisionMod!;
}
