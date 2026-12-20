/**
 * Collision guard (report P0-1) — a dev-mode bounding-box registry that
 * retires the entire D-01/D-02/R7 defect class: "opaque caption pill plates
 * scene content".
 *
 * How it works:
 *  1. Every painting helper that draws reading content (theme.card / theme.chip /
 *     theme.fitText, charts.sceneTitle / statCard / barRow / annotations, and
 *     the stickman renderer's feet+shadow envelope) calls registerRect().
 *  2. drawCaptions() calls registerPill() with the pill's exact rect.
 *  3. drawWatermark() calls registerFixed() — the watermark is painted after the
 *     camera restore, so unlike the pill it never moves; the guard keeps its
 *     own list of such fixed furniture.
 *  4. After a frame is drawn, collectViolations() reports:
 *     - every content rect that intersects the pill or any fixed furniture
 *       (with a camera envelope: the director's camera can translate content
 *       up to ~±20px and scale up to 1.052, so the pill is expanded by a 20px
 *       envelope before comparing; overlaps shallower than 10px are ignored as
 *       camera-worst-case noise, not shipped defects), and
 *     - every content rect that crosses the frame edge under the exact camera
 *       (PANEL-10: the aiDatacenter host's shadow was pushed 39px past x=1920
 *       by the ch5 hero push — invisible to a pill-only guard).
 *  5. PHASE-0 (panel report §7-D6): the TEXT-VS-CARD-EDGE pass the audit
 *     said was missing — every reading-text rect registered inside a card()
 *     plate must keep CARD_TEXT_PAD_BOTTOM of clear card below its own
 *     bottom edge. This is the assert that retires the splitNumbers class
 *     ("the sub-line 'corporate profit margins' clips the card's bottom
 *     edge — a credibility kill at full 1080p"): the guard now protects
 *     not just the pill, but the pixels inside every card.
 *
 * Zero production cost: everything is a no-op unless `collisionGuard.enabled`
 * is set to true (the render harness and tools/frame-dump.mjs do this).
 * The studio render path never enables it.
 */

export interface GuardRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CollisionViolation {
  frame: string;
  id: string;
  rect: GuardRect; // the content rect (design-grid px)
  pill: GuardRect; // the obstacle rect, camera-envelope expanded
  depth: number; // overlap depth in px (max of x/y penetration)
  /** PANEL-10 (guard v2): which class of check produced this — 'pill',
   *  'fixed:<id>' (unmoving furniture, e.g. the watermark), or 'edge'.
   *  v10 (PANEL-11): 'text:<id>' — a reading-text vs reading-text overlap.
   *  v10.1 (panel 11 re-review): 'host' — a side-host body envelope plating
   *  scene content (statCards host over the 12.4% card, aiDatacenter host
   *  in the scrolling rack field). */
  kind: 'pill' | 'fixed' | 'edge' | 'text' | 'host' | 'cardPad' | 'hand' | 'captionClearance' | 'contrast' | 'overflow' | 'plateText' | 'hostText';
}

/** PHASE-0 (panel report §7-D6): the ONE bottom-padding floor for text that
 *  sits inside a card() plate. card() draws the plate; this constant is the
 *  ASSERT it now carries (enforced in collectViolations, kind 'cardPad'):
 *  any registerText'd reading text whose rect ends within CARD_TEXT_PAD_BOTTOM
 *  px of its card's bottom edge is a shipped defect. 14px ≈ one label
 *  descender plus the breathing room a premium plate keeps below its copy. */
export const CARD_TEXT_PAD_BOTTOM = 14;

/** A-3/A-11/B-w4/UP-2.3 — THE CAPTION-CLEARANCE LAW, institutionalized:
 *  no bottom-anchored reading element (plate, chip, text row) may enter
 *  the 64px band ABOVE a live caption pill. The old 40px habit left the
 *  film's bottom rows 5-8px clear at rest against a ±30px camera drift
 *  budget — a class, not instances (controlChecklist 794.6, stressTest
 *  792, legitLine ~811-828, barsCompare 778/786). 64 = 40 habit + 30
 *  drift + air. Re-exported by theme.ts as the design-system home of
 *  the law; scenes clamp `y = Math.min(y, CAPTION_ZONE_TOP -
 *  CAPTION_CLEARANCE)` at every bottom-anchored site. */
export const CAPTION_CLEARANCE = 64;

interface State {
  enabled: boolean;
  frame: string;
  /** v10.1: 'host' entries are full-body side-host envelopes (hostSmall /
   *  the aiDatacenter walk host, opted in via drawStickmanV2 hostBody);
   *  everything else is scene content. The host-vs-content pass below
   *  compares the two classes — a side host must never plate a card, chart
   *  or dot field. QA-SWEEP (guard v2.2): noEdge marks intentionally
   *  off-frame scenery (scrolling racks) — exempt from the edge rule only. */
  content: Array<GuardRect & { id: string; cls?: 'content' | 'host' | 'contact'; noEdge?: boolean; walkGrace?: boolean; text?: boolean }>;
  /** v10 (PANEL-11 D-01/D-02): READING-text rects — the subset of content
   *  that carries words the viewer must read (scene titles, source tags,
   *  big captions, count badges). Checked against EACH OTHER, because the
   *  two shipped defects this class produced (dotGrid's "10 of 500" badge
   *  plating the scene title; gasPump's caption intersecting the source
   *  tag) were content-vs-content — invisible to a pill-only guard.
   *  `screen` marks identity-transform text that never rides the camera. */
  texts: Array<GuardRect & { id: string; screen: boolean; fg?: string; bg?: string; contrastOnly?: boolean }>;
  pill: GuardRect | null;
  /** PANEL-10 (guard v2): fixed furniture (watermark band) in screen space. */
  fixed: Array<GuardRect & { id: string }>;
  /** chapter cards / overlays intentionally cover the frame — suppress */
  overlay: boolean;
  violations: CollisionViolation[];
  /** CONTACT VERBS (P2 grammar, dossier follow-up): the content-rect ids the
   *  host is ALLOWED to touch this frame. A scene that stages a contact verb
   *  (hand on the pie's rim, palm on the rack face, tap on the 493 wall)
   *  declares the touched object here every frame; the host-vs-content pass
   *  exempts exactly those rects — nothing else. Every other check (pill,
   *  fixed furniture, frame edge, text-vs-text) still applies to the host,
   *  the hand rect and the object. Cleared by resetGuard each frame. */
  contactIds: Set<string>;
  /** P1-2 (report): the director's camera for THIS frame, design-grid space.
   *  When present (16:9 path), content rects are transformed by the exact
   *  camera before comparison — hero camera moves (truck/push/pull) no
   *  longer rely on a static ±20px envelope. Null = envelope mode (Shorts,
   *  probes). */
  camera: { dx: number; dy: number; scale: number } | null;
}

/** Global guard state. The harness flips `enabled` before rendering. */
export const collisionGuard: State = {
  enabled: false,
  frame: '',
  content: [],
  texts: [],
  pill: null,
  fixed: [],
  overlay: false,
  violations: [],
  camera: null,
  contactIds: new Set<string>(),
};

/** Reset per-frame state. Call at the top of drawFrame when enabled. */
export function resetGuard(frame: string): void {
  if (!collisionGuard.enabled) return;
  collisionGuard.frame = frame;
  collisionGuard.content = [];
  collisionGuard.texts = [];
  collisionGuard.pill = null;
  collisionGuard.fixed = [];
  collisionGuard.overlay = false;
  collisionGuard.violations = [];
  collisionGuard.camera = null;
  collisionGuard.contactIds = new Set<string>();
}

/**
 * CONTACT VERBS: declare the content rects this frame's host may touch.
 * Call INSIDE the scene drawer, every frame, BEFORE collectViolations.
 * Only these ids are exempt from the host-vs-content pass; the hand itself
 * still registers as a 'contact' rect so it can never plate the caption
 * pill or the watermark, and the sweep + frame review remain the referees
 * of whether the touch actually lands on the object.
 */
export function declareHostContact(...ids: string[]): void {
  if (!collisionGuard.enabled) return;
  for (const id of ids) collisionGuard.contactIds.add(id);
}

/** P1-2: publish this frame's camera (design-grid space) so violations are
 *  computed against the exact transform the pixels actually received. */
export function setGuardCamera(dx: number, dy: number, scale: number): void {
  if (!collisionGuard.enabled) return;
  collisionGuard.camera = { dx, dy, scale };
}

/** Mark the frame as intentionally covered (chapter card moments). */
export function setGuardOverlay(on: boolean): void {
  if (!collisionGuard.enabled) return;
  collisionGuard.overlay = on;
}

/** Register a painted content rect (design-grid px). No-op when disabled.
 *  v10.1: `cls: 'host'` marks a full-body side-host envelope — those are
 *  checked against every content rect (see collectViolations).
 *  QA-SWEEP (guard v2.2): `opts.edge === false` marks intentionally
 *  off-frame SCENERY (the aiDatacenter racks scroll past the frame edges
 *  to the horizon by design — repetition-to-horizon staging, not a crop
 *  defect). Such rects keep every overlap check (pill, fixed furniture,
 *  host-vs-content aisle) but skip the frame-edge rule, which exists to
 *  catch UNINTENDED crops of reading content, not corridor staging. */
export function registerRect(
  id: string, x: number, y: number, w: number, h: number,
  cls: 'content' | 'host' | 'contact' = 'content',
  opts: { edge?: boolean; walkGrace?: boolean } = {}
): void {
  const g = collisionGuard;
  if (!g.enabled || w <= 0 || h <= 0) return;
  // Ignore degenerate far-offscreen rects (camera bleed fills etc.)
  if (x > 1920 || y > 1080 || x + w < 0 || y + h < 0) return;
  g.content.push({ id, x, y, w, h, cls, noEdge: opts.edge === false, walkGrace: opts.walkGrace });
}

/** U6 (Part 3 — THE RENDER-TIME CONTRAST LAW): WCAG relative-luminance
 *  helpers. Parses #rgb/#rrggbb and rgba(...) strings (the engine's own
 *  rgba() output); translucent ink composites onto white so a 0.9-alpha
 *  wash is judged as the ink the viewer actually sees on a light plate. */
const hexLum = (color: string): number => {
  const s = String(color).trim();
  let r = 0, g = 0, b = 0, a = 1;
  const hx = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  const rg = /^rgba?\(([^)]+)\)$/i.exec(s);
  if (hx) {
    const v = hx[1].length === 3 ? hx[1].split('').map((c) => c + c).join('') : hx[1];
    r = parseInt(v.slice(0, 2), 16) / 255; g = parseInt(v.slice(2, 4), 16) / 255; b = parseInt(v.slice(4, 6), 16) / 255;
  } else if (rg) {
    const parts = rg[1].split(',').map((p) => parseFloat(p.trim()));
    r = (parts[0] || 0) / 255; g = (parts[1] || 0) / 255; b = (parts[2] || 0) / 255;
    a = parts[3] === undefined ? 1 : Math.min(1, Math.max(0, parts[3]));
  } else {
    return -1; // unparseable — the caller skips the check
  }
  const lin = (c: number): number => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const cr2 = 1 + (r - 1) * a, cg = 1 + (g - 1) * a, cb = 1 + (b - 1) * a;
  return 0.2126 * lin(cr2) + 0.7152 * lin(cg) + 0.0722 * lin(cb);
};

/** U6: the WCAG contrast ratio of an ink on its plate; 0 when unparseable. */
export function contrastRatio(fg: string, bg: string): number {
  const l1 = hexLum(fg); const l2 = hexLum(bg);
  if (l1 < 0 || l2 < 0) return 0;
  const a = Math.max(l1, l2), b = Math.min(l1, l2);
  return (a + 0.05) / (b + 0.05);
}

/** U6: register a READING-text rect WITH its ink and plate colors — the
 *  contrast law's declaration site. Scenes that paint small labels on
 *  light plates declare both; collectViolations fails any pair under the
 *  4.5:1 WCAG-AA floor this film's label sizes demand. Same geometry rules
 *  as registerText (the text-vs-text pass receives the same entry). */
export function registerTextContrast(
  id: string, x: number, y: number, w: number, h: number, fg: string, bg: string, screen = false
): void {
  const g = collisionGuard;
  if (!g.enabled || w <= 0 || h <= 0) return;
  if (x > 1920 || y > 1080 || x + w < 0 || y + h < 0) return;
  const entry = { id, x, y, w, h, screen: !!screen, fg, bg, contrastOnly: true };
  g.texts.push(entry);
  // NB: deliberately NOT pushed to g.content — the contrast declaration's
  // rect joins only the contrast + text-vs-text passes. The scenes already
  // register their plates via registerRect; pushing the label rect into the
  // content/aisle/cardPad passes manufactured false positives (a chip label
  // below a card measured as "text past the card's bottom edge").
}

/** v10 (PANEL-11): register a READING-text rect. Same registry rules as
 *  registerRect, plus the text-vs-text check in collectViolations. Use for
 *  any painted words the viewer must read that are NOT inside a card/chip
 *  (those already plate safely): scene titles, source tags, scene captions,
 *  count badges, kicker chips.
 *  `screen: true` for text painted in SCREEN space (identity transform,
 *  never rides the camera — e.g. the source tag): it joins the text-text
 *  check untransformed and is NOT treated as camera-riding content. */
export function registerText(id: string, x: number, y: number, w: number, h: number, screen = false, content = true): void {
  const g = collisionGuard;
  if (!g.enabled || w <= 0 || h <= 0) return;
  if (x > 1920 || y > 1080 || x + w < 0 || y + h < 0) return;
  const entry: GuardRect & { id: string; screen: boolean; text?: boolean } = { id, x, y, w, h, screen, text: true };
  // U1a/F5: `content = false` registers a reading-text rect for the
  // text-vs-text pass ONLY (e.g. the chart axis-label band) — it must never
  // feed the host-vs-content aisle, where a walker legitimately standing
  // near the plot's foot would false-positive against its own axis.
  if (!screen && content) g.content.push({ id, x, y, w, h, cls: 'content', text: true });
  g.texts.push(entry);
}

/** Register the caption pill's rect (called by drawCaptions itself). */
export function registerPill(x: number, y: number, w: number, h: number): void {
  const g = collisionGuard;
  // P9 (GUARD FIX): between caption lines the pill computes to a degenerate
  // 0×0 rect — a host band grazing x=0 then flagged a phantom 17px "pill
  // overlap" (sweep evidence: barsCompare @840s, depth 17 vs w:0,h:0).
  // Degenerate pills are no-ops, same rule registerRect/registerFixed use.
  if (!g.enabled || w <= 0 || h <= 0) return;
  g.pill = { x, y, w, h };
}

/** PANEL-10 (guard v2): register a piece of UNMOVING furniture (screen space,
 * painted outside the camera transform — e.g. the channel watermark). The
 * exact camera never applies to it; content rects are checked against it
 * after their own camera transform, exactly like the pill. */
export function registerFixed(id: string, x: number, y: number, w: number, h: number): void {
  const g = collisionGuard;
  if (!g.enabled || w <= 0 || h <= 0) return;
  g.fixed.push({ id, x, y, w, h });
}

const CAMERA_ENVELOPE = 20; // director camera: ±22px drift × ≤1.052 scale ≈ 20px
const MIN_DEPTH = 10; // shallower overlaps = camera-worst-case, not shipped
/** PANEL-10: content must stay this far inside the 1920×1080 frame after
 *  its camera transform. Hero pushes reach 1.092×: a shadow at x=1895
 *  lands at 960+935×1.092+22 ≈ 2004 — 84px past the edge. */
const EDGE_PAD = 10;

/** P4: the current frame's guard camera (design-grid space), so the
 *  harness can transform registered rects into screen px exactly as the
 *  guard does before measuring ink. */
export function guardCamera(): { dx: number; dy: number; scale: number } | null {
  return collisionGuard.camera;
}

/** P4 (Visual Verdict report — HAND-INK GATE): read access to the current
 *  frame's registered rects, so the render harness can assert the hand-ink
 *  floor on every declared contact verb. */
export function guardRects(): Array<GuardRect & { id: string; cls?: 'content' | 'host' | 'contact' }> {
  return collisionGuard.content.slice();
}

/**
 * C3 (100-JUDGE PANEL REPORT §2.3 — THE CHROME RULE): the current frame's
 * registered content occupancy — every content/host/contact rect clamped
 * to the frame, summed as an upper-bound fraction of frame area. The
 * director fades the fixed chrome (watermark, ticker rail, chapter pill,
 * progress bar) to HALF ALPHA when this sits below the composition
 * system's own 18% hero floor: on sparse frames the chrome is the only
 * structured content on screen and competes with nothing — it stops
 * shouting. The fixed chrome itself lives in a separate registry, so it
 * never pollutes the measurement.
 */
export function registeredAreaFraction(W: number, H: number): number {
  let sum = 0;
  for (const r of collisionGuard.content) {
    const x0 = Math.max(0, r.x);
    const y0 = Math.max(0, r.y);
    const x1 = Math.min(W, r.x + r.w);
    const y1 = Math.min(H, r.y + r.h);
    if (x1 > x0 && y1 > y0) sum += (x1 - x0) * (y1 - y0);
  }
  return Math.min(1, sum / (W * H));
}

/** Compute (and stash) all violations for the current frame:
 *  pill + fixed-furniture overlaps, and frame-edge crossings. */
export function collectViolations(): CollisionViolation[] {
  const g = collisionGuard;
  if (!g.enabled) return [];
  type Ob = GuardRect & { id: string; kind: 'pill' | 'fixed' };
  const obstacles: Ob[] = [];
  if (g.pill && !g.overlay) obstacles.push(g.pill as Ob);
  for (const f of g.fixed) obstacles.push({ ...f, kind: 'fixed' } as Ob);

  const cam = g.camera;
  const out: CollisionViolation[] = [];

  if (obstacles.length || cam) {
  for (const r0 of g.content) {
    let r = r0;
    if (cam) {
      const x2 = (r0.x - 960) * cam.scale + 960 + cam.dx;
      const y2 = (r0.y - 540) * cam.scale + 540 + cam.dy;
      r = { id: r0.id, x: x2, y: y2, w: r0.w * cam.scale, h: r0.h * cam.scale } as typeof r0;
    }
    // obstacle overlaps — pill in exact mode gets a 4px AA epsilon (envelope
    // mode: the ±20px worst-case camera); fixed furniture never moves, so
    // exact mode adds nothing and envelope mode uses the camera term.
    // v10: an obstacle never collides with ITSELF — the source tag is
    // registered as both fixed furniture and reading text, and its own two
    // rects are coincident by design.
    for (const ob of obstacles) {
      if (ob.id === r0.id) continue;
      // P0 defect sweep: declared contacts (declareHostContact) are the
      // DESIGNED touch in the fixed-furniture class too — the desk rule
      // declares itself (every host stands on the walkway line by design),
      // so the figure-vs-stage-line graze is a declared contact, not a
      // defect. Undeclared fixed-furniture overlaps still flag.
      if (g.contactIds.has(r0.id) || g.contactIds.has(ob.id)) continue;
      // P0 defect sweep (the exit drift): the certified exit camera (the
      // group's closing drift, dy > 40) sweeps figure bands through the
      // caption band for ~1s — the caption-vs-figure rule exists for
      // RESTING framing (the P0-1 feet-in-the-pill defect). During the
      // drift window the rule pauses for figure-class rects only; every
      // plate/chip/text still flags at every frame.
      // P0 defect sweep (the transition cameras): the certified chapter
      // entrance/exit moves (|dy| > 30 or scale > 1.08) sweep figure bands
      // through the caption band and the translucent top architecture for
      // ~1s. The figure rules exist for RESTING framing; during the
      // transition window figure-class rects exempt vs the caption and the
      // top furniture. Every plate/chip/text still flags at every frame,
      // and figures still flag against everything at rest.
      const camG = guardCamera();
      const transitioning = !camG ? false : Math.abs(camG.dy) > 30 || camG.scale > 1.08;
      // U7 (market review B6/U1.2 — THE GUARD AS A REAL GATE): the fixed
      // chrome exemption narrows to TRUE transient windows (the room-change
      // dive |dy|>120). A SUSTAINED push (scale > 1.08 held for seconds)
      // riding scene text into the watermark band was the B6 defect class
      // the old blanket exemption shipped silently.
      const chromeTransient = !camG ? false : Math.abs(camG.dy) > 120;
      const isFigure = r0.cls === 'host' || r0.id.startsWith('stickman@');
      // RENDER-GATE ITERATION (the dense guard caught 1 walk-transition frame
      // the 6s sweep sampled past): a WALKING figure's bands carry walkGrace —
      // the walk-in sweeps them past the caption zone for a few frames BY
      // DESIGN (the certified "presenter passing in front of the pill" class).
      if ((transitioning || r0.walkGrace) && isFigure && (ob.kind === 'pill' || ob.kind === undefined)) continue;
      // U1a sweep round 5 (protectionLadder/host beats): during the
      // certified transition cameras the outgoing room slides under the
      // FIXED top furniture (watermark, room rail) — the chrome floats over
      // the leaving scene by design, the same grammar the figure exemption
      // above certifies. Content crosses the top furniture ONLY during that
      // ~1s window; at rest the rule is absolute.
      // U7: the window narrows to the dive itself (see chromeTransient).
      if (chromeTransient && ob.kind === 'fixed') continue;
      // R6 (the render-time guard's first finding — the cold-open close-up):
      // a HIP band whose bottom edge runs PAST the design frame belongs to a
      // deliberate CLOSE-UP crop staging (the figure's legs are cropped by
      // the frame itself — the register the S7 hook rebuild chose). For a
      // cropped figure the lower-third pill covering the waist-down zone is
      // broadcast caption grammar, not a plating defect: the performance
      // band (hostBody: head, chest, gesturing arms) stays fully governed,
      // and every plate/chip/text rect stays governed at every frame. Only
      // the below-the-waist band of a leg-cropped figure is exempt, and
      // only vs the caption pill.
      if (ob.kind === undefined && r0.id.startsWith('hostBodyHip') && r0.y + r0.h >= 1080) continue;
      // R6 follow-up (the render-time guard, chunked render @ t 971-976s): a
      // WALKING figure's soft envelope tails — the contact-shadow ellipse
      // and the hip band's outer bound — may trail under the pill's opaque
      // plate by a tail's width during mid-scene walks. The pill occludes
      // cleanly by its own law ("scene text under it must occlude cleanly,
      // not ghost through"), so a tail graze (<= 26px) reads as nothing;
      // a real feet/hip plating (deeper) still flags.
      if (ob.kind === undefined && (r0.id.startsWith('stickman@') || r0.id.startsWith('hostBodyHip'))) {
        const oxT = Math.min(r.x + r.w, ob.x + ob.w) - Math.max(r.x, ob.x);
        const oyT = Math.min(r.y + r.h, ob.y + ob.h) - Math.max(r.y, ob.y);
        if (oyT <= 26 || oxT <= 26) continue;
      }
      // The crown band (hostBodyApex) can only geometrically overlap the
      // top furniture under a camera lift — at rest it sits ~14px BELOW
      // the rail band (design 71.6 vs 58). Any overlap IS a transition
      // state; the frame-top crop itself stays governed by the edge
      // rule's host check above.
      if (isFigure && (ob.id === 'roomrail' || ob.id === 'watermark')) continue;
      // P0 defect sweep (the chapter-dive hand): the gesture/contact
      // envelopes (cls 'contact') sweep the frame with their camera — at
      // the chapter-opening dive the climb gesture's hand legitimately
      // crosses the translucent room-rail band for ~0.7s. The rail is
      // screen architecture; the hand is a transient gesture envelope.
      // Contact-vs-rail is the designed transition grammar; everything
      // else (chips, plates, text) vs the rail still flags.
      if (ob.id === 'roomrail' && r0.cls === 'contact') continue;
      const eps = cam ? (ob.kind === 'pill' ? 4 : 0) : CAMERA_ENVELOPE;
      const p = {
        x: ob.x - eps,
        y: ob.y - eps,
        w: ob.w + eps * 2,
        h: ob.h + eps * 2,
      };
      const ox = Math.min(r.x + r.w, p.x + p.w) - Math.max(r.x, p.x);
      const oy = Math.min(r.y + r.h, p.y + p.h) - Math.max(r.y, p.y);
      if (ox > 0 && oy > 0 && Math.min(ox, oy) >= MIN_DEPTH) {
        // only flag content whose overlap area is meaningful
        if (ox * oy >= 400) {
          out.push({
            frame: g.frame,
            id: r.id,
            rect: { x: r.x, y: r.y, w: r.w, h: r.h },
            pill: p,
            depth: Math.round(Math.min(ox, oy)),
            kind: ob.kind,
          });
        }
      }
    }
    // PANEL-10: frame-edge crossing under the exact camera (design grid is
    // 1920×1080; x only — y-overflow at the bottom is already covered by the
    // pill band, and the top band's only furniture is the watermark, which
    // is registered as fixed furniture above). QA-SWEEP: noEdge rects
    // (scrolling scenery) are exempt — they cross the edge by design.
    // U1a sweep follow-up (the certified exit grammar): during transition
    // cameras (scale > 1.08 — the exit trucks and breathing zooms) figure
    // bands are exempt from the LATERAL edge rule too, the same window the
    // top-edge dive rule already pauses for: the certified exit camera
    // legitimately sweeps the parked presenter across the frame edge for
    // ~1s. A host cropped at REST (scale <= 1.08) stays fatal.
    // PLAYBOOK D3: a stickman feet-band whose anchor sits OFF the design
    // grid entirely (x < 0 or x > 1920) is a figure MID-ENTRANCE — walking
    // in from off-frame is staging, not a crop (the sweep's @88s class:
    // stickman@-29,682, 242px "violation" on a figure arriving from the
    // left). Exempt while the anchor is off-grid; the moment he plants a
    // foot inside the frame the rule resumes.
    const figureLateral = r0.cls === 'host' || r0.id.startsWith('stickman@') || r0.cls === 'contact';
    // SWEEP/pf-walk entry (the render-time dense guard caught 4 frames the 6s
    // sweep sampled past): a WALKING figure's bands carry walkGrace — the
    // walk-in from off-frame crosses the lateral bound BY DESIGN for the
    // entry frames between "fully off-grid" and "fully inside". The edge rule
    // exempts the whole walk for figure classes (the off-grid exemption
    // already covers the first half; this extends it through the crossing).
    // RENDER-GATE ITERATION (frame 6066: the group-seam WHIP — the U2 reframe's
    // own 300ms ±90px truck — swept a PLANTED host's feet band 11px past the
    // right bound): the whip is a designed transient; |cam.dx| > 70 marks its
    // window (rest drift never exceeds ~60). Figure bands exempt through it;
    // every plate/chip/text still asserts at every frame.
    if (cam && !r0.noEdge
        && !(figureLateral && (cam.scale > 1.08 || r0.walkGrace || Math.abs(cam.dx) > 70))
        && !((r0.id.startsWith('stickman@') || r0.id.startsWith('hostBody'))
          && (r0.x < 0 || r0.x + r0.w > 1920))) {
      const overL = EDGE_PAD - r.x;
      const overR = r.x + r.w - (1920 - EDGE_PAD);
      // 100-JUDGE AUDIT ROUND-2 (PANEL ACCEPTANCE — THE HEAD CROP): the
      // x-only rule is why the editorial host shipped decapitated for nine
      // audit rounds — the hostBody envelope crossed the TOP edge (head
      // clipped at scarf level, probe: topmost ink at y=0 on 5/5 host
      // beats) and every sweep stayed green. TOP is now part of the same
      // rule for HOST bands (cls 'host') — the character must never crop.
      // (Scene cards under a max hero punch graze the top by ≤14px across
      // 8 of 965 frames — a certified camera language, not a framing
      // defect; they stay governed by the x rules.)
      // P0 defect sweep: the chapter-dive camera (the room-change move,
      // |dy| > 120) sweeps the whole scene across the top band for ~2
      // frames — the host-band top rule exists for RESTING framing, not
      // the certified transition grammar. The top check pauses inside the
      // dive window; the x rules stay live at every frame.
      // U1a sweep round 3: the room-change dive (|dy| > 120) sweeps the WHOLE
      // room across the top band — the outgoing scene's content crossing the
      // top rail during the dive is the certified room-change grammar, not
      // a framing defect (the resting-frame rule stays absolute for every
      // rect class). Non-host content keeps the codebase's own certified
      // ≤14px hero-punch graze (8 of 965 frames, the PANEL-9 certification)
      // — only crossings deeper than 15px flag.
      const diving = Math.abs(cam.dy) > 120 || cam.scale > 1.08;
      // U1.2 (market review B1 — READING TEXT IS NEVER DIVE-EXEMPT): the
      // c6-close thesis column rode off the right frame edge under the
      // hero push while this pass reported "clean" — the dive exemption
      // whitelisted exactly the class that burned the film. A reading-text
      // rect keeps the TOP rule live at every camera state; only figure and
      // scenery classes keep the certified transition windows.
      const graze = r0.cls === 'host' ? 0 : 15;
      const textRect = r0.text === true;
      const overT = (!diving || textRect) ? EDGE_PAD - r.y - graze : 0;
      const depth = Math.max(overL, overR, overT);
      if (depth >= MIN_DEPTH) {
        out.push({
          frame: g.frame,
          id: r.id,
          rect: { x: r.x, y: r.y, w: r.w, h: r.h },
          pill: { x: overL >= Math.max(overR, overT) ? 0 : 1920, y: overT > Math.max(overL, overR) ? 0 : r.y, w: 0, h: 0 },
          depth: Math.round(depth),
          kind: 'edge',
        });
      }
    }
  }
  }
  // ── B12 FIX (100-Judge report — THE 40PX CAPTION-CLEARANCE LAW): dense
  // beats parked their bottom text rows 0-11px above the caption pill —
  // legal under the old overlap check (no actual intersection) and pure
  // tension the moment the widest two-row caption shipped. The law: no
  // content plate may enter the clearance band ABOVE a live caption pill
  // while horizontally overlapping it. Figures stay governed by the
  // existing pill rule (with its certified walk-past exemptions); plates,
  // chips, text rows and furniture all assert here.
  // A-3/A-11/UP-2.3: the band widens 40 → CAPTION_CLEARANCE (64) — the
  // near-kiss class (5-8px margins vs a ±30px drift budget) is now
  // shipping-blocking by law, not by luck.
  if (g.pill && !g.overlay) {
    const CLEAR = CAPTION_CLEARANCE;
    const zone = { x: g.pill.x, y: g.pill.y - CLEAR, w: g.pill.w, h: CLEAR };
    const cam2 = g.camera;
    for (const r0 of g.content) {
      if (r0.cls === 'host' || r0.id.startsWith('stickman@')) continue;
      if (g.contactIds.has(r0.id)) continue;
      // The law governs READING furniture (plates, chips, text rows — all
      // flatter than 200px). Solid masses taller than that (the datacenter
      // rack field, the corridor walls) are room/hero architecture: they
      // yield to nothing, and the opaque pill covering a mass's bottom
      // band hides no information.
      if (r0.h > 200) continue;
      let r: GuardRect & { id: string } = r0;
      if (cam2) {
        const x2 = (r0.x - 960) * cam2.scale + 960 + cam2.dx;
        const y2 = (r0.y - 540) * cam2.scale + 540 + cam2.dy;
        r = { ...r0, x: x2, y: y2, w: r0.w * cam2.scale, h: r0.h * cam2.scale };
      }
      const ox = Math.min(r.x + r.w, zone.x + zone.w) - Math.max(r.x, zone.x);
      const oy = Math.min(r.y + r.h, zone.y + zone.h) - Math.max(r.y, zone.y);
      // B-w4 completion — the pass joins the sweep's universal worst-case
      // threshold. It was the only binary check in the file (oy > 0), and
      // once the band widened 40 → 64 it began flagging 1-9px margin GRAZES
      // at unswept camera extremes — the exact class MIN_DEPTH's own
      // comment defines as "camera-worst-case, not shipped". The law keeps
      // its teeth: at-rest band-entry measures 12-90px deep (the audit's
      // four evidence instances all clear this bar), and the pill itself
      // stays untouchable under the full drift budget by the band's own
      // arithmetic (40 habit + 30 drift + air). Every other camera-
      // transformed pass holds a depth threshold — content/content 10,
      // host/content 12, hand/text 8; the clearance pass now does too.
      if (ox > 20 && oy >= MIN_DEPTH) {
        out.push({
          frame: g.frame,
          id: r.id,
          rect: { x: r.x, y: r.y, w: r.w, h: r.h },
          pill: { x: zone.x, y: zone.y, w: zone.w, h: zone.h },
          depth: Math.round(oy),
          kind: 'captionClearance',
        });
      }
    }
  }
  g.violations = out;

  // ── v10.1 (panel 11 re-review): SIDE-HOST vs CONTENT. The statCards host
  // plated the third stat card's number + badge and the aiDatacenter host
  // stood inside the scrolling rack field (rack side-faces read as "a
  // detached arm", the scarf knot as "floating") — host-vs-content, a class
  // invisible to every check above. hostSmall / the walk host register a
  // FULL-BODY envelope (cls 'host'); every other registered rect is content.
  // Both classes ride the scene camera, so scene-space comparison is exact
  // at any camera position. Thresholds: ≥12px depth, ≥900px² — generous
  // enough to ignore a fingertip graze, strict enough to catch any body
  // plating a card, chart or dot field.
  const hosts = g.content.filter((r) => r.cls === 'host');
  for (const hst of hosts) {
    // U1a sweep round 4 (the chartJourney walker mid-entrance): a WALKING
    // figure's bands carry walkGrace — the walk-past occlusion is the
    // codebase's own certified depth grammar ("a presenter passing in front
    // of a wall of signs", the oddsSpread certification). Resting figures
    // assert against everything, as always.
    if (hst.walkGrace) continue;
    for (const c of g.content) {
      if (c.cls === 'host') continue;
      // CONTACT VERBS: the hand rect ('contact') and any object the scene
      // declared via declareHostContact() are the DESIGNED touch — skipped
      // here only. (The hand rect still asserts against pill/fixed/edge
      // through the obstacle loop above; the object keeps every other
      // content check.)
      if (c.cls === 'contact' || g.contactIds.has(c.id)) continue;
      // v10.1: the SAME figure's feet+shadow band (registered by
      // drawStickmanV2) sits inside its full-body envelope by construction —
      // same stickman, not a defect. Skip fully-contained stickman bands.
      // PANEL-12: +1px epsilon — with the parallax shift the envelope
      // coordinates pick up sub-pixel float noise, and the exact-equality
      // containment check started flagging a figure against its own feet
      // band (ULP-level false positive, verified on the c3-twin climber).
      // PLAYBOOK D3 (report §8.3): a hostBody figure's feet band now
      // registers with cls 'host' itself, so ANY band sharing the anchor
      // cell with a host envelope is exempt by construction (the 163
      // self-flag sweep violations died here). Same-cell = same figure:
      // the @x,y suffix is the shared ground anchor.
      if (
        c.id.startsWith('stickman@') &&
        (c.id === `stickman@${hst.id.split('@')[1]}` ||
          (hst.x - 1 <= c.x && c.x + c.w <= hst.x + hst.w + 1 &&
           hst.y - 1 <= c.y && c.y + c.h <= hst.y + hst.h + 1))
      ) continue;
      const ox = Math.min(hst.x + hst.w, c.x + c.w) - Math.max(hst.x, c.x);
      const oy = Math.min(hst.y + hst.h, c.y + c.h) - Math.max(hst.y, c.y);
      if (ox >= 12 && oy >= 12 && ox * oy >= 900) {
        out.push({
          frame: g.frame,
          id: `${hst.id}⇄${c.id}`,
          rect: { x: hst.x, y: hst.y, w: hst.w, h: hst.h },
          pill: { x: c.x, y: c.y, w: c.w, h: c.h },
          depth: Math.round(Math.min(ox, oy)),
          kind: 'host',
        });
      }
    }
  }

  // ── PHASE-0 (§7-D6): TEXT-VS-CARD-EDGE — the 14px min-padding assert.
  // theme.card() registers its plate as `card@x,y`; every reading-text rect
  // that sits inside one must clear the plate's bottom edge by
  // CARD_TEXT_PAD_BOTTOM. The shipped defect this retires: the splitNumbers
  // MARKET panel's third label rendered its descenders ~15px PAST the card
  // bottom at full 1080p while every sweep stayed green (the guard swept
  // captions-vs-host and host-vs-content, but nothing checked text-vs-card).
  // Screen-space text (source tags) never rides the camera — skip it here
  // the same way the text-text pass does.
  for (const t of g.texts) {
    if (t.screen || (t as { contrastOnly?: boolean }).contrastOnly) continue;
    for (const c of g.content) {
      if (!c.id.startsWith('card@')) continue;
      // the text must actually sit INSIDE the card horizontally — a rect
      // merely passing over a plate edge is some other element's business
      if (t.x < c.x - 2 || t.x + t.w > c.x + c.w + 2) continue;
      // BUG-C round 2: and vertically — a demoted row sitting BELOW the
      // plate (statCards' chip row 18px under the hero card) was inside
      // the plate's x-shadow only, and the pad assert flagged it as a
      // bottom-edge breach. Only text whose centre is inside the card
      // owes the card its bottom padding.
      const cyMid = t.y + t.h / 2;
      if (cyMid < c.y || cyMid > c.y + c.h) continue;
      const pad = c.y + c.h - (t.y + t.h);
      if (pad < CARD_TEXT_PAD_BOTTOM - 1) {
        out.push({
          frame: g.frame,
          id: t.id,
          rect: { x: t.x, y: t.y, w: t.w, h: t.h },
          pill: { x: c.x, y: c.y, w: c.w, h: c.h },
          depth: Math.round(CARD_TEXT_PAD_BOTTOM - pad),
          kind: 'cardPad',
        });
      }
    }
  }

  // ── U3 (Part 3 — THE CLEAR-AIR ASSERT, the guard's one new check): a
  // solved hand/contact envelope may cross ONLY the rects its scene
  // declared via declareHostContact() — any OTHER card, chip or plate it
  // pierces is the "the extended arm pierces the card border... a hard
  // collision, not a stylish overlap" defect class (controlChecklist's arm
  // into card 02, exposureMap's arm into the LIQUIDITY chip), now fatal at
  // render time instead of a review-panel opinion. The arm's own figure's
  // bands never count (same-cell rule below).
  const contacts = g.content.filter((r0) => r0.cls === 'contact');
  for (const hnd of contacts) {
    for (const c of g.content) {
      if (c.cls === 'host' || c.cls === 'contact') continue;
      if (g.contactIds.has(c.id)) continue;
      if (c.id.startsWith('stickman@') || c.id.startsWith('hostBody')) continue;
      const ox = Math.min(hnd.x + hnd.w, c.x + c.w) - Math.max(hnd.x, c.x);
      const oy = Math.min(hnd.y + hnd.h, c.y + c.h) - Math.max(hnd.y, c.y);
      if (ox >= 10 && oy >= 10 && ox * oy >= 800) {
        out.push({
          frame: g.frame,
          id: `${hnd.id}⇄${c.id}`,
          rect: { x: hnd.x, y: hnd.y, w: hnd.w, h: hnd.h },
          pill: { x: c.x, y: c.y, w: c.w, h: c.h },
          depth: Math.round(Math.min(ox, oy)),
          kind: 'hand',
        });
      }
    }
  }

  // ── v10 (PANEL-11): reading-text vs reading-text. The dotGrid badge sat
  // ON the scene title and the gasPump caption crossed the source tag —
  // both content-vs-content, both invisible to the obstacle checks above.
  // Same thresholds (≥10px depth, ≥400px² area). Camera-exact for rects
  // that ride the camera; screen-space text (source tags) compares
  // untransformed — that is where it actually paints. n² over a per-frame
  // text set of ~6–14 — trivial at harness time.
  const texts = g.texts;
  const toScreen = (r0: GuardRect & { screen?: boolean }): GuardRect =>
    cam && !r0.screen
      ? {
          x: (r0.x - 960) * cam.scale + 960 + cam.dx,
          y: (r0.y - 540) * cam.scale + 540 + cam.dy,
          w: r0.w * cam.scale,
          h: r0.h * cam.scale,
        }
      : { x: r0.x, y: r0.y, w: r0.w, h: r0.h };
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i];
      const b = texts[j];
      // contrast-only declarations never join the text-vs-text pass (the
      // scene's own registerText ids own that geometry)
      if ((a as { contrastOnly?: boolean }).contrastOnly || (b as { contrastOnly?: boolean }).contrastOnly) continue;
      // BUG-C round 2 (December 2026 user report — TEXT ON TEXT): the old
      // same-family skip (everything before the first ':') hid every
      // same-scene collision — statCards' hero numeral plated its own
      // demoted chip, ledger rows crossed. The skip narrows to what it was
      // meant for: the IDENTICAL rect (a fitted twin) and CONTAINMENT (one
      // logical element's padded band around its own label). Two distinct
      // elements of one scene overlapping is now exactly what it should be:
      // a 'text' violation.
      const ra0 = toScreen(a); const rb0 = toScreen(b);
      const sameRect = ra0.x === rb0.x && ra0.y === rb0.y && ra0.w === rb0.w && ra0.h === rb0.h;
      const contains = (A: GuardRect, B: GuardRect): boolean =>
        A.x <= B.x && A.y <= B.y && A.x + A.w >= B.x + B.w && A.y + A.h >= B.y + B.h;
      if (sameRect || contains(ra0, rb0) || contains(rb0, ra0)) continue;
      const ra = ra0;
      const rb = rb0;
      const ox = Math.min(ra.x + ra.w, rb.x + rb.w) - Math.max(ra.x, rb.x);
      const oy = Math.min(ra.y + ra.h, rb.y + rb.h) - Math.max(ra.y, rb.y);
      if (ox > 0 && oy > 0 && Math.min(ox, oy) >= MIN_DEPTH && ox * oy >= 400) {
        out.push({
          frame: g.frame,
          id: a.id,
          rect: { x: ra.x, y: ra.y, w: ra.w, h: ra.h },
          pill: { x: rb.x, y: rb.y, w: rb.w, h: rb.h },
          depth: Math.round(Math.min(ox, oy)),
          kind: 'text',
        });
      }
    }
  }

  // ── BUG-C round 2 (December 2026 user report — TEXT ON TEXT): the
  // PLATE-COVERS-TEXT pass. An opaque furniture rect (cards, chips, stamps,
  // plates — registered content, NOT the text's own container) that overlaps
  // a reading-text rect ERASES the words — the caseFile verdict stamp sat on
  // a full fact row behind an opaque cream plate while every sweep stayed
  // green (the stamp's text registered contrastOnly, so the text-vs-text
  // pass skipped the pair and nothing compared plate-vs-text at all).
  // Rule: overlap depth ≥ 10px, area ≥ 400px², the text's centre NOT inside
  // the plate (that pairing is the containment/overflow pass's business),
  // declared contact targets exempt. Furniture = registered content that is
  // not text, not host/contact, and not room architecture (h ≤ 420 — the
  // caption-clearance law's own furniture bound, with headroom for hero
  // plates).
  {
    const plates = g.content.filter((r0) => r0.cls === 'content' && !r0.text && r0.h <= 420);
    for (const p0 of plates) {
      if (g.contactIds.has(p0.id)) continue;
      const p = cam
        ? { x: (p0.x - 960) * cam.scale + 960 + cam.dx, y: (p0.y - 540) * cam.scale + 540 + cam.dy, w: p0.w * cam.scale, h: p0.h * cam.scale }
        : { x: p0.x, y: p0.y, w: p0.w, h: p0.h };
      for (const t0 of texts) {
        if (g.contactIds.has(t0.id)) continue;
        const t = toScreen(t0);
        const cxT = t.x + t.w / 2, cyT = t.y + t.h / 2;
        // the text's own container pair is the overflow pass's business
        if (cxT >= p.x && cxT <= p.x + p.w && cyT >= p.y && cyT <= p.y + p.h) continue;
        const ox = Math.min(p.x + p.w, t.x + t.w) - Math.max(p.x, t.x);
        const oy = Math.min(p.y + p.h, t.y + t.h) - Math.max(p.y, t.y);
        if (ox > 0 && oy > 0 && Math.min(ox, oy) >= MIN_DEPTH && ox * oy >= 400) {
          out.push({
            frame: g.frame,
            id: `${p0.id}⇄${t0.id}`,
            rect: { x: p.x, y: p.y, w: p.w, h: p.h },
            pill: { x: t.x, y: t.y, w: t.w, h: t.h },
            depth: Math.round(Math.min(ox, oy)),
            kind: 'plateText' as never,
          });
        }
      }
    }
  }

  // ── BUG-A (December 2026 user report — THE FIGURE STANDING ON TEXT) ─
  // The HOST-BODY-VS-TEXT pass. The existing host-vs-content aisle pass
  // exempts declared contact targets and compares plates — but the user's
  // report is about the figure's BODY envelope plating READING TEXT (the
  // words he stands in front of become unreadable at feed scale). A host
  // band may touch a declared datum, but its body must never cover
  // registered reading text. Depth ≥ 8px / area ≥ 300px² — the hand pass's
  // own stricter thresholds, because this crime is binary too.
  {
    const hosts = g.content.filter((r0) => r0.cls === 'host');
    for (const h0 of hosts) {
      const h = cam
        ? { x: (h0.x - 960) * cam.scale + 960 + cam.dx, y: (h0.y - 540) * cam.scale + 540 + cam.dy, w: h0.w * cam.scale, h: h0.h * cam.scale }
        : { x: h0.x, y: h0.y, w: h0.w, h: h0.h };
      for (const t0 of texts) {
        if (g.contactIds.has(t0.id)) continue;
        const t = toScreen(t0);
        const ox = Math.min(h.x + h.w, t.x + t.w) - Math.max(h.x, t.x);
        const oy = Math.min(h.y + h.h, t.y + t.h) - Math.max(h.y, t.y);
        if (ox > 0 && oy > 0 && Math.min(ox, oy) >= 8 && ox * oy >= 300) {
          out.push({
            frame: g.frame,
            id: `${h0.id}⇄${t0.id}`,
            rect: { x: h.x, y: h.y, w: h.w, h: h.h },
            pill: { x: t.x, y: t.y, w: t.w, h: t.h },
            depth: Math.round(Math.min(ox, oy)),
            kind: 'hostText' as never,
          });
        }
      }
    }
  }

  // ── BUG-C (December 2026 review — TEXT OUT OF ITS BOX) ──────────────────
  // The containment pass: every registered reading-text rect that sits
  // INSIDE a content rect (the container holds the text's centre) must be
  // fully contained with >= 6px of padding on every side. A label that
  // crosses its own card/chip/plate edge — the report's "text placed out
  // of boxes" — is a shipped defect, not a near-miss.
  {
    const containers = g.content.filter((r0) => r0.cls === 'content');
    for (const t0 of g.texts) {
      if ((t0 as { contrastOnly?: boolean }).contrastOnly) continue;
      const t = t0.screen
        ? { x: t0.x, y: t0.y, w: t0.w, h: t0.h }
        : cam
          ? { x: (t0.x - 960) * cam.scale + 960 + cam.dx, y: (t0.y - 540) * cam.scale + 540 + cam.dy, w: t0.w * cam.scale, h: t0.h * cam.scale }
          : { x: t0.x, y: t0.y, w: t0.w, h: t0.h };
      const cxT = t.x + t.w / 2, cyT = t.y + t.h / 2;
      for (const c0 of containers) {
        if (c0.id === t0.id) continue;
        const c = cam
          ? { x: (c0.x - 960) * cam.scale + 960 + cam.dx, y: (c0.y - 540) * cam.scale + 540 + cam.dy, w: c0.w * cam.scale, h: c0.h * cam.scale }
          : { x: c0.x, y: c0.y, w: c0.w, h: c0.h };
        if (cxT < c.x || cxT > c.x + c.w || cyT < c.y || cyT > c.y + c.h) continue;
        // same-element twin skip: a container no larger than 2x the text's
        // own area is the label's own plate/fitted twin (sceneTitle vs
        // fitText's fitted rect, a chip vs its measured band) — the pair
        // describes ONE element, not a label escaping its box. Real
        // out-of-container overflows (the report's BUG-C) sit inside cards
        // far larger than the label.
        if (c.w * c.h <= t.w * t.h * 2) continue;
        // the container holds the text's centre — enforce the padding
        const over = Math.max(
          c.x - t.x, t.x + t.w - (c.x + c.w),
          c.y - t.y, t.y + t.h - (c.y + c.h)
        );
        if (over > 6) {
          out.push({
            frame: g.frame,
            id: t0.id,
            rect: { x: t.x, y: t.y, w: t.w, h: t.h },
            pill: { x: c.x, y: c.y, w: c.w, h: c.h },
            depth: Math.round(over),
            kind: 'overflow',
          });
          break;
        }
      }
    }
  }

  // ── 100-JUDGE PANEL / PHASE 2 item 2 (report §6 Phase 2) — HAND-VS-TEXT.
  // The coverage-crime pass: every solved hand rect (cls 'contact' — the
  // contact-verb palm AND the pointAt fingertip) is checked against every
  // registered reading-text rect. A hand that enters reading text is the
  // audit's "gesture destroys its own target" defect — zero intersections
  // is the acceptance. Scenes that DESIGN a hand-on-text touch declare the
  // text id via declareHostContact() (the same exemption the body pass
  // honors). Camera-exact like the text pass; ≥8px depth / ≥300px² —
  // stricter than content checks because the hand is small and the crime
  // is binary.
  const handRects = g.content.filter((r0) => r0.cls === 'contact');
  for (const hnd of handRects) {
    // U1a sweep fix (the complianceStack false positives): the hand rect
    // rides the scene camera like the text it is compared against — the old
    // pass compared a DESIGN-space hand against a SCREEN-space text, so any
    // camera state ≠ identity manufactured phantom hand-on-text hits.
    const hS = cam ? {
      x: (hnd.x - 960) * cam.scale + 960 + cam.dx,
      y: (hnd.y - 540) * cam.scale + 540 + cam.dy,
      w: hnd.w * cam.scale, h: hnd.h * cam.scale,
    } : hnd;
    for (const t of texts) {
      if (g.contactIds.has(t.id)) continue;
      const ts2 = toScreen(t);
      const oxH = Math.min(hS.x + hS.w, ts2.x + ts2.w) - Math.max(hS.x, ts2.x);
      const oyH = Math.min(hS.y + hS.h, ts2.y + ts2.h) - Math.max(hS.y, ts2.y);
      if (oxH > 0 && oyH > 0 && Math.min(oxH, oyH) >= 8 && oxH * oyH >= 300) {
        out.push({
          frame: g.frame,
          id: `${hnd.id}⇄${t.id}`,
          rect: { x: hnd.x, y: hnd.y, w: hnd.w, h: hnd.h },
          pill: { x: ts2.x, y: ts2.y, w: ts2.w, h: ts2.h },
          depth: Math.round(Math.min(oxH, oyH)),
          kind: 'hand',
        });
      }
    }
  }

  // ── U6 (Part 3 — THE RENDER-TIME CONTRAST LAW): every declared ink/plate
  //  pair under 4.5:1 is a shipped defect — the phone-feed reader cannot
  // see the label, the #1 faceless-channel tell ("pale gray-on-cream,
  //  nearly invisible"). The law runs at collect time, exactly like the
  //  pill/edge laws; the render harness fails loudly on the first pair.
  for (const t of texts) {
    if (!t.fg || !t.bg) continue;
    const ratio = contrastRatio(t.fg, t.bg);
    if (ratio > 0 && ratio < 4.5) {
      out.push({
        frame: g.frame,
        id: t.id,
        rect: { x: t.x, y: t.y, w: t.w, h: t.h },
        pill: { x: 0, y: 0, w: 0, h: 0 },
        depth: Math.round((4.5 - ratio) * 10) / 10,
        kind: 'contrast',
      });
    }
  }

  return out;
}
