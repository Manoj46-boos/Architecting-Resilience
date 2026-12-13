/**
 * WR — THE WEALTH-RESILIENCE SCENES, part one.
 * The cold open and the jurisdiction/currency chapter: the portfolio that
 * asks three questions, the four glass layers, the three columns, currency
 * matching, the compliance stack and the Singapore VCC umbrella.
 *
 * Every scene is a pure function of the SceneCtx clock — scrub-safe,
 * guard-registered, on the Midnight Reserve material system (navy glass
 * cards, champagne hairlines, porcelain ink, emerald = controlled,
 * copper = exposure).
 */

import { SceneCtx } from './scene-context';
import { clamp01, easeOutCubic, easeInOutSine, easeOutBack, window4, hash01, hashStr, springTo, landIn } from './easing';
import {
  PALETTE, rgba, mixHex, paintBg, scenePlate, chapterFamily, card, chip,
  roundRect, glowBlob, toneRoom, deskRule, FONT_DISPLAY, FONT_UI,
  TYPE_FLOOR, LABEL_FLOOR, CAPTION_ZONE_TOP, roomInk, LINE_WEIGHTS,
} from './theme';
import { slideUp, popIn, impactRing, sparkles, subjectHalo, microShake, drawK3D, camState } from './effects';
import { registerRect, registerText, declareHostContact } from './collision';
import { registerHeroObject, registerFigureArea } from './composition';
import { registerFigure, hostScaleRig } from './scale-law';
import { drawStickmanV2, talkAt } from './stickman-v2';
import { Stickman, POSES, blendPose, nodPulse, accentPulse, launchPulse, walkIn, take, heroTake } from './stickman';
import { sourceTag, sceneTitle, wrapText, countUp } from './charts';
import { reactionAt, reactionStart, declareOnScreenHeadline } from './scene-context';
// B-w2: the briefcase request resolves through the PROP LEDGER like every
// other character prop — scene-props.ts is the single source of truth.
import { resolveProp } from './scene-props';
import { AMP } from './perception';
import { clamp } from './easing';

// ── shared helpers ───────────────────────────────────────────────────────────

/** The reserve room: vault-navy plate + horizon hairline floor. R6/S5:
 * `furniture:false` lets a scene retire the window prop when it grazes
 * content (fourLayers' card IV — the Part 2 scene report). */
export function wrBg(g: SceneCtx, plate?: 'up' | 'down' | 'gold' | 'neutral', furniture = true): void {
  const { ctx, W, H, t } = g;
  paintBg(ctx, W, H, t, g.chapterTone);
  scenePlate(ctx, W, H, plate ?? (g.chapterIdx % 2 === 1 ? 'gold' : 'up'), 0.95, chapterFamily(g.chapterIdx), { furniture });
  // the vault floor — one horizon hairline (broken at centre) + receding lines
  ctx.save();
  ctx.strokeStyle = rgba(PALETTE.ink, 0.16);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(W * 0.04, H * 0.66);
  ctx.lineTo(W * 0.46, H * 0.66);
  ctx.moveTo(W * 0.54, H * 0.66);
  ctx.lineTo(W * 0.96, H * 0.66);
  ctx.stroke();
  ctx.strokeStyle = rgba(PALETTE.ink, 0.07);
  for (let i = 1; i <= 4; i++) {
    const y = H * 0.66 + i * 42;
    const inset = i * 92;
    ctx.beginPath();
    ctx.moveTo(W * 0.04 + inset, y);
    ctx.lineTo(W * 0.96 - inset, y);
    ctx.stroke();
  }
  ctx.restore();
}

interface SideHostOpts {
  gesture?: string;
  seed?: number;
  groundY?: number;
  rig?: number;
  faceDir?: 'left' | 'right';
  reaction?: number;
  reactionPose?: string;
  faceTarget?: number;
  prop?: 'holdCard' | 'coinStack';
  propData?: { value: string; label: string };
  contact?: { x: number; y: number; hand?: 'palm' | 'fist' | 'point'; bend?: 1 | -1; easeAt?: number };
  pointAt?: { x: number; y: number; w: number; h: number; hand?: 'point' | 'palm' | 'fist'; enforce?: boolean; touch?: boolean };
  /** U5 (Part 3 — point at the DATUM, not the card): the element the
   *  sentence is ABOUT. When present, `datum` wins over `pointAt` — the
   *  contact IK-solves onto the datum rect's near edge under the same U1c
   *  edge rule, so the presenter touches the number he names. */
  datum?: { x: number; y: number; w: number; h: number; hand?: 'point' | 'palm' | 'fist' };
  walk?: boolean;
  /** R1(c): 'beat' walks in on the BEAT clock (the cold open's post-cut
   * beat), 'group' (default) on the group clock. */
  walkFor?: 'beat' | 'group';
  /** R6 (banker at 320px): the host carries his briefcase on walk
   * entrances — the prop rides the far hand (stickman-v2:1577). */
  briefcase?: boolean;
  /** UPGRADE-D completion (the report's own spec line): a datum-tracking
   * head yaw, −1..1 of the ±14° headYaw budget. The scene passes a pure
   * function of its moving datum so the presenter's gaze chases the
   * number frame by frame. Opt-in — every other caller is untouched. */
  headYawChase?: number;
  /** UPGRADE-D completion: a datum-tracking pupil look, −1..1 (the eyes
   * lead the head — the same look channel the idle wander rides). */
  lookChase?: number;
}

/**
 * The side presenter — the Architect at companion scale, sentence-keyed
 * gesture cycle, contact verb against the scene's hero object.
 */
export function sideHost(g: SceneCtx, x: number, opts: SideHostOpts = {}): void {
  const { ctx, H } = g;
  const {
    gesture = 'present', seed = 3, groundY: groundYIn = H * 0.66,
    rig: rigIn = 1.55, faceDir = 'left', reaction = 0, reactionPose = 'aha', faceTarget = 1.4,
    prop, propData, contact, pointAt, datum, walk: walkOpt, walkFor = 'group', briefcase,
    headYawChase, lookChase,
  } = opts;
  // ── UP-5: THE ARRIVAL LADDER — variety inside the certified corridor ────
  // Market review: 24 companion stagings drew the SAME figure at the SAME
  // x (W·0.82-0.87) on the SAME ground in the SAME appearing pose — a
  // template read. Two safe levers now key deterministically off the
  // scene's own key (never off the frame — scrub-safe):
  //   • the ARRIVAL: every third companion WALKS IN (the briefcase entrance
  //     grammar already ships) instead of fading up in place — the figure
  //     ARRIVES, which premium presenters do;
  //   • the STATION: a ±22px micro-nudge around the caller's x (well inside
  //     the guard's ±56 hip band, so every certified envelope holds).
  // Rigs, grounds and contact targets stay exactly as each scene certified
  // them — variety comes from position and entrance, never from breaking
  // the collision math.
  const key = g.s.sceneKey ?? 'host';
  const arrivalTier = Math.floor(hashStr(key) * 3) % 3;
  const nudge = (hashStr(key + '·n') - 0.5) * 44;
  const groundY = opts.groundY !== undefined ? groundYIn : H * 0.66;
  const rig = Math.min(rigIn, 1.55);
  void groundYIn;
  // WR: the contact verb is MANDATORY for participant figures (the guard's
  // hip band shrinks ±88 -> ±56 with it, and the pose reads as presenting).
  // When the scene passes none, point at the content column.
  // WR: the contact verb ALWAYS fires (participant tier + the ±56 hip
  // band). A scene's pointAt target, when present, becomes the contact
  // point — the presenter's hand answers the content he presents.
  // WR: the relaxed LOW PALM — a contact point at the presenter's own
  // hip line, inside his corridor: the guard's ±56 hip band fires (the
  // participant tier's contact verb) WITHOUT the root stepping toward
  // content. Scenes that stage a designed touch pass their own contact.
  // U1c (Part 2 F2 — THE EDGE LAW): a scene's pointAt/datum rect becomes the
  // contact target at the rect's NEAR BORDER — 10px OUTSIDE the plate,
  // crossing the border — at the headline band (top 42% of the rect, capped
  // 130px). The hand lands ON the card's edge, never inside its body text.
  // The same resolver converts out-of-reach targets (F16) to a POINT: a
  // touch the arm cannot land is a declaration the viewer sees through
  // ("gesturing in empty space") — the reach envelope is 300 rig-scaled px
  // from the shoulder line, beyond that the verb degrades to point.
  const aim = datum ?? pointAt;
  const contact2 = contact ?? (aim
    ? (() => {
        const edgeX = faceDir === 'left'
          ? aim.x + (aim.w ?? 0) + 10
          : aim.x - 10;
        const edgeY = aim.y + Math.min((aim.h ?? 0) * 0.42, 130);
        const reach = 300 * rig;
        const dx = edgeX - x;
        const dy = edgeY - (groundY - 120);
        const outOfReach = Math.hypot(dx, dy) > reach;
        // F16: an unreachable edge degrades to an honest POINT at the reach
        // boundary IN THE DATUM'S DIRECTION — the arm extends toward the
        // content at its natural span (VLM: the old clamp shipped the raw
        // unreachable target, so the straightened arm aimed at empty wall).
        return {
          x: outOfReach ? (faceDir === 'left' ? x - reach * 0.95 : x + reach * 0.95) : edgeX,
          y: outOfReach ? (groundY - 120) + (dy / (Math.hypot(dx, dy) || 1)) * reach * 0.95 : edgeY,
          hand: (aim.hand ?? 'point') as 'point' | 'palm' | 'fist',
        };
      })()
    : {
        x: faceDir === 'left' ? x - 62 : x + 62,
        y: groundY - 58,
        hand: 'palm',
      });
  // UP-1 (interaction fix): the scene's pointAt is now honored — it was
  // destructured then discarded (`pointAt2 = undefined`), so 26 call sites
  // passed a dead parameter and every "contact verb" was a low palm at the
  // host's own hip. The drawStickmanV2 IK (clearance band, out-of-reach
  // straighten, touch mode) now actually receives it.
  const pointAt2 = pointAt;
  // sentence-keyed gesture cycle (hashStr returns a float 0..1 — floor it
  // into the cycle's index space)
  const gid = hashStr(g.sentenceId ?? `${x}`);
  const cycle = ['talkB', gesture, 'talkC', gesture, 'pointR', 'talkA'];
  const gi = Math.floor(gid * cycle.length) % cycle.length;
  let pose = blendPose(
    Stickman.poseAt(g.t, { gesture, speaking: g.speaking, seed, sentenceId: g.sentenceId, prevSentenceId: g.prevSentenceId, sentenceT: g.sentenceT, wordTimes: g.gWordTimes, words: g.wordTexts, pointBias: faceDir }),
    POSES[cycle[gi]],
    0.22
  );
  if (reaction > 0) {
    pose = blendPose(pose, POSES[reactionPose] ?? POSES.aha, reaction);
  }
  const r0 = reactionStart(g.s.sceneKey, g.t, g.d);
  if (r0 >= 0) pose = take(pose, g.t, r0);
  const talk = g.speaking ? talkAt(g.beatT, g.wordTimes) : 0;
  const smr = g.speaking ? accentPulse(g.beatT, g.wordTimes, g.wordTexts) : 0;
  // walk-in entrance over the first 900ms (group clock by default; the
  // 'beat' clock for scenes whose visible beat starts mid-group — the
  // cold open's post-cut beat)
  // UP-5: scenes that do not ask for a walk explicitly inherit one on the
  // arrival tier — the companion ARRIVES on a third of the stagings.
  const walk = walkOpt ?? arrivalTier === 1;
  const walkClock = walkFor === 'beat' ? g.beatT : g.sceneT;
  let px = x + nudge;
  let walkPhase: number | undefined;
  if (walk && walkClock < 1100) {
    // U3b (Part 2 F9 — sub-stride entrances): ±250px over 950ms is under one
    // stride cycle at companion rigs — the entrance read as a body gliding
    // with a frozen split stride. The runway lengthens to ±700px over 1100ms
    // (with U3a's stride-fit the figure completes 2+ real planted steps on
    // every companion entrance).
    const from = faceDir === 'left' ? px + 700 : px - 700;
    const w = walkIn(walkClock, from, px, 1100, POSES[gesture] ?? POSES.present, rig, seed + 1.7);
    px = w.x;
    // B-w1 (the gliding-entrance class): walkIn returns the WHOLE walk — the
    // keyed-stride pose with the launch lean, the settle cascade and the
    // arrival blend INTO this scene's own gesture — and sideHost kept only
    // its x and phase. The figure crossed the floor on a standing presenter
    // pose while every stride-coupled system (foot-plant dust, scarf wave
    // ×1.8, plant squash, head drag) fired on the phase — a body gliding in
    // a frozen stance, the exact read U3b's runway was built to kill. The
    // certified scenes-host grammar (scenes-host.ts, the editorial walk)
    // applies: the walk pose owns the body while it walks, the gesture
    // cycle takes over at the plant. Pure f(walkClock) — scrub-safe.
    if (w.walking) { pose = w.pose; walkPhase = w.phase; }
  }
  const alpha = 0.85 + 0.15 * clamp01(g.sceneT / 180);
  // UPGRADE-D (the report's own "head yaw ... chase the datum" line, which
  // the aim-rect change alone never delivered): the head yaw and the
  // pupils ride the datum alongside the contact target — blended 20/80
  // against the pose's own yaw so the gesture cycle keeps its life, and
  // clamped inside the engine's own ±14° silhouette cap (the rotation
  // never leaves its certified range, so the host-envelope guard holds).
  if (headYawChase !== undefined) {
    pose.headYaw = clamp(
      (pose.headYaw ?? 0) * 0.2 + headYawChase * AMP.headYawDeg,
      -AMP.headYawDeg, AMP.headYawDeg,
    );
  }
  const look = lookChase !== undefined ? clamp(lookChase, -1, 1) : (faceDir === 'left' ? -0.35 : 0.35);
  // B-w2 (the un-ledgered commuter prop): the R6 banker-case inheritance
  // fired a briefcase on EVERY walk entrance, bypassing the PROP LEDGER
  // (scene-props.ts Phase 1: "commuter capital — WORK chapters only"; the
  // frame-05 defect was "a commuter prop in a boardroom moment"). No WR
  // sceneKey is in the briefcase ledger, and the wealth chapter is the
  // film's boardroom — its presenter presents. The two explicit opt-outs
  // (currencyMatch, caseFile) already ruled the case clutter at the feed;
  // the request now resolves through resolveProp for every scene: denied
  // here BY THE LAW and logged in the usage registry, and a future scene
  // that wants the banker case adds one sceneKey to PROP_LEDGER — one
  // line, one law, no more silent bypasses.
  const caseReq = briefcase ?? (walk || undefined);
  drawStickmanV2(ctx, px, groundY, rig, g.t, {
    pose, alpha, look,
    scarf: true, hostBody: true, parallax: true,
    nod: g.speaking ? nodPulse(g.beatT, g.wordTimes) : 0,
    talk, smear: smr, armSmear: smr,
    walkPhase,
    // UP-2 (animation principles): body squash on word accents (the volume-
    // preserving dip that makes a gesture land with weight) + launch stretch
    // on the beat's first word (the rise before the settle). Both are pure
    // f(t) envelopes already computed — they just never reached the body.
    squash: (walkPhase !== undefined ? Math.max(0, Math.sin(walkPhase * Math.PI * 2) * 0.5) : 0)
      + smr * 0.08,
    stretch: (walkPhase !== undefined ? Math.max(0, -Math.sin(walkPhase * Math.PI * 2) * 0.4) : 0)
      + (g.speaking ? launchPulse(g.beatT, g.wordTimes) * 0.5 : 0),
    faceScale: 1.12 + (faceTarget - 1.12) * reaction,
    wordTexts: g.wordTexts, wordTimes: g.wordTimes, beatT: g.beatT,
    // U7: the case-set-down keys off the GROUP clock (the walk's own
    // plant), so the carried case lands beside the feet exactly once per
    // arrival and never re-lifts on a mid-group beat split.
    sceneT: g.sceneT,
    prop, holdCardData: propData,
    contact: contact2, pointAt: pointAt2,
    briefcase: caseReq === undefined ? undefined : resolveProp(g.s.sceneKey, 'briefcase', caseReq), // B-w2: R6's case rides the far hand — the ledger decides where
    subject: true, figureTag: `${g.s.sceneKey}-host`,
  }, seed);
  registerFigure(g.s.sceneKey, `${g.s.sceneKey}-host`, 'participant', rig, H, true); // WR: the contact verb always fires
}

/** A question / statement chip — navy glass, champagne hairline, tone dot. */
export function qChip(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: { tone?: string; w?: number; size?: number; align?: 'left' | 'center'; maxW?: number; land?: { t0: number; t: number } } = {}
): number {
  const { tone = 'gold', w, size = 34, align = 'left', maxW, land } = opts;
  // UPGRADE-C (overflow law): chips auto-width to text + 96, so long copy
  // ran past the frame edge and past card borders (the AT1 caveat measured
  // a 1750px box centred at x 844.8 — 30px off-canvas LEFT; the FDIC
  // custody chips plated 47px past their own card). maxW now shrinks the
  // size to fit (floor 26) before the box is laid out — an author-side
  // safety net, not per-scene hand-tuning.
  let fit = size;
  let rows = [text];
  if (maxW && maxW > 0) {
    ctx.font = `700 ${size}px ${FONT_UI}`;
    let tw = ctx.measureText(text).width;
    while (tw + 96 > maxW && fit > 26) {
      fit -= 1;
      ctx.font = `700 ${fit}px ${FONT_UI}`;
      tw = ctx.measureText(text).width;
    }
    // UPGRADE-C completion (the FINMA class): copy that cannot fit ONE row
    // at the 26px floor wraps to TWO rows inside the same plate — the plate
    // grows to 96px and the rows draw at the floor. Long legal copy stays
    // verbatim instead of overflowing its card.
    if (tw + 96 > maxW) {
      rows = wrapText(ctx, text, maxW - 96, fit, 700).slice(0, 2);
    }
  }
  const twoRow = rows.length > 1;
  const chipH = twoRow ? 96 : 58;
  const tn = tone === 'up' ? PALETTE.up : tone === 'down' ? PALETTE.down : tone === 'gold' ? PALETTE.goldDisplay : PALETTE.ink;
  ctx.save();
  ctx.font = `700 ${fit}px ${FONT_UI}`;
  const tw2 = ctx.measureText(text).width;
  const cw = w ?? tw2 + 96;
  const cx = align === 'center' ? x - cw / 2 : x;
  // F15 (Part 2 — shared registry ids): the id carries the plate's y, so two
  // chips whose copy shares a 14-char prefix never collide as one entry.
  // B-w7 (the pair F15 missed): legitLine's verdict chips — "NOT
  // AUTOMATICALLY INVALID" and "NOT AUTOMATICALLY SAFE AT YEAR TEN", both
  // at y 500 — STILL merged: prefix@y is not unique when the prefix is
  // shared AND the row is shared, the pair exempted itself as one id in
  // declareHostContact, and the guard could never tell the two plates
  // apart. The id now carries the FULL copy plus y — unique by
  // construction (the same text at the same y IS the same chip), and a
  // chip that moves re-anchors instead of re-merging. The two call sites
  // that name chips by id are updated to the full-copy ids.
  registerRect(`qchip:${text}@${Math.round(y)}`, cx, y, cw, chipH);
  // U3c: a landing chip — the settle drop + easeOutBack overshoot the repo's
  // best scenes already ship, standardized. The transform's pivot is the
  // chip's own plate center, so the land never shifts the rest position.
  if (land) {
    const L = landIn(land.t0, 620, land.t);
    if (L.alpha <= 0) { ctx.restore(); return cw; }
    ctx.globalAlpha = L.alpha;
    ctx.translate(0, L.dy);
    ctx.translate(cx + cw / 2, y + chipH / 2);
    ctx.scale(L.scale, L.scale);
    ctx.translate(-(cx + cw / 2), -(y + chipH / 2));
  }
  ctx.fillStyle = rgba('#1B2A45', 0.92);
  roundRect(ctx, cx, y, cw, chipH, 12);
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.gold, 0.45);
  ctx.lineWidth = 2;
  roundRect(ctx, cx, y, cw, chipH, 12);
  ctx.stroke();
  // the tone dot
  ctx.fillStyle = tn;
  ctx.beginPath();
  ctx.arc(cx + 34, y + chipH / 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (twoRow) {
    ctx.fillText(rows[0], cx + 58, y + 30);
    ctx.fillText(rows[1], cx + 58, y + 68);
  } else {
    ctx.fillText(text, cx + 58, y + 30);
  }
  ctx.restore();
  return cw;
}

/** The section kicker — a small-caps champagne eyebrow that sits INLINE
 *  with the fixed channel watermark (the breadcrumb lockup:
 *  [R mark · CHANNEL] — SECTION). The draw parks on the watermark's own
 *  baseline band so the camera drift can never push the two together.
 *  B-w6 (signature rot — the same law the statement bg's B-t6 cleanup
 *  applied): the x/y parameters were never read, yet all 23 call sites
 *  kept passing W·0.07, H·0.152 as if they positioned the kicker — dead
 *  numbers future editors mis-tune. The params are deleted; the call
 *  sites pass (ctx, text, t). */
export function wrKicker(ctx: CanvasRenderingContext2D, text: string, t: number): void {
  const a = clamp01((t - 120) / 400);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  // the watermark lockup ends near x 470 (58 + mark + name); the kicker
  // follows it on the same optical line
  const x = 508;
  const y = 72; // review fix: 52 clipped under the 1.05 camera push — 72 survives with margin
  // UPGRADE-C (kicker fit law): the compliance kicker measured 1317px from
  // x 566 — ending at 1883, grazing the frame bound; the worst camera stack
  // (truck +45 + drift +52 at scale ~1.04) pushed it ~100px further. The
  // kicker now shrinks to fit the 508..1760 run (floor 26) so every camera
  // state keeps it inside the frame.
  ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
  let kickerSize = LABEL_FLOOR;
  while (x + 58 + ctx.measureText(text).width > 1760 && kickerSize > 26) {
    kickerSize -= 1;
    ctx.font = `600 ${kickerSize}px ${FONT_UI}`;
  }
  ctx.fillStyle = rgba(PALETTE.gold, 0.85);
  ctx.fillRect(x, y - 3, 44, 6);
  ctx.font = `600 ${kickerSize}px ${FONT_UI}`; // UPGRADE-C: draw at the fitted size
  ctx.fillStyle = PALETTE.goldDeep;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 58, y);
  ctx.restore();
}

// ── 01 · the cold open: the portfolio that asks three questions ──────────────

export function portfolioQuestionsScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  // ── R3 (hook rebuild — the retention cliff): the cold open's FIRST beat
  // opens on the host's FACE at the close-up register (rig 2.65, the
  // certified reaction staging — the frame-zero thumbnail asset), then
  // HARD-CUTS to the wide portfolio staging on the beat boundary. The
  // first two seconds are no longer an empty rectangle: the swipe-decision
  // seconds carry a face, the hook line, and the karaoke sweep.
  // R3 review fix (the face-shot bug): the director merges the GROUP's
  // first-beat props under every beat of the run — `s.opening` is true on
  // beats 2/3 as well, so the OLD condition held the face for the whole
  // 24s opening group. The face now holds ONLY while the group's FIRST
  // sentence is active (no previous sentence yet); the hard cut lands at
  // the sentence seam (~5.2s — the manifest duration of the opening line,
  // verified with the timeline dump), the wide owns the rest.
  // NB: the discriminator is the BEAT'S OWN spec (`g.beat.scene.opening`),
  // not the merged `s` — the director merges the group-first-beat's props
  // under every beat of the run, so `s.opening` is true on beats 2/3 too
  // (the face held for the whole 24s group before this check). The face owns
  // ALL of beat 1 (sentence + landing pause); beat 2 enters the wide with a
  // fresh beat clock — the entrances animate once, no mid-beat snap (B18).
  const inFirstLine = !!(g.beat.scene as { opening?: boolean }).opening;
  if (inFirstLine) {
    wrBg(g, 'gold');
    // ── FLAW FIX (Part 2 — the face-shot staging): the figure stood
    // dead-center with ~55% of the right frame empty, the ghost glyph
    // "in limbo", a startled brow, and the caption pill plating his
    // torso. The hook now splits: the FIGURE owns the left third (rig
    // 2.30 — the whole torso clears the 1-row pill band; only the shins
    // cross it, broadcast grammar), calm brow, presenting RIGHT toward
    // the promise chips which own the right column — the gesture cone
    // bridges the two blocks, no dead half.
    subjectHalo(ctx, W * 0.36, H * 0.48, 440, 0.92);
    // ── UP-6: THE HOOK'S RIGHT COLUMN CARRIES THE PROMISE ────────────────────
    // The swipe-decision frame shipped ~65% dead space: the face host alone
    // against an empty navy wall. Premium finance hooks front-load the
    // stakes in the first seconds (Kurzgesagt's law: the opening states the
    // question the viewer already wonders). The four layer-chips of the
    // film's own framework now stagger in on the RIGHT column (40ms apart,
    // on the beat's own clock — no re-run on later groups): the hook reads
    // "a man with a plan", not "a man in a void", and the presenter's
    // gesture cone TALKS TO THEM.
    {
      const chips = ['JURISDICTION', 'CUSTODY', 'PROTECTION', 'LIQUIDITY'];
      const chipX = W * 0.62;
      chips.forEach((c, i) => {
        const cp = clamp01((t - 260 - i * 260) / 420);
        if (cp <= 0) return;
        ctx.save();
        ctx.globalAlpha = cp * 0.96;
        ctx.translate((1 - easeOutCubic(cp)) * 36, 0);
        const cy = 300 + i * 96;
        ctx.fillStyle = rgba('#1B2A45', 0.9);
        roundRect(ctx, chipX, cy, 400, 66, 14);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
        roundRect(ctx, chipX, cy, 400, 66, 14);
        ctx.stroke();
        ctx.fillStyle = PALETTE.goldDisplay;
        // R9: the hook chips join the label floor (30 -> 34)
        ctx.font = `700 34px ${FONT_UI}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1).padStart(2, '0'), chipX + 30, cy + 33);
        ctx.fillStyle = PALETTE.ink;
        ctx.fillText(c, chipX + 88, cy + 33);
        ctx.restore();
        registerText(`hook:chip${i}`, chipX, cy, 400, 66);
      });
      // the stack's kicker — the promise line under the chips
      const kp = clamp01((t - 1200) / 500);
      if (kp > 0) {
        ctx.save();
        ctx.globalAlpha = kp;
        ctx.fillStyle = rgba(PALETTE.gold, 0.9);
        ctx.fillRect(chipX, 700, 44, 5);
        ctx.fillStyle = PALETTE.goldDeep;
        ctx.font = `600 34px ${FONT_UI}`;
        ctx.textAlign = 'left';
        ctx.fillText('FOUR LAYERS \u00b7 ONE SYSTEM', chipX + 58, 702);
        ctx.restore();
      }
    }
    const pose = Stickman.poseAt(t, {
      // FLAW FIX: the gesture cone presents RIGHT — toward the promise
      // column — and the brow stays CALM (the startled read retired; the
      // explainer register owns the hook).
      gesture: 'talkB', speaking: g.speaking,
      wordTimes: g.gWordTimes, pointBias: 'right',
    });
    pose.browRaise = 0.18;
    pose.browAngle = 0;
    const talk = g.speaking ? talkAt(g.beatT, g.wordTimes) : 0;
    const nod = g.speaking ? nodPulse(g.beatT, g.wordTimes) : 0;
    const smr = g.speaking ? accentPulse(g.beatT, g.wordTimes, g.wordTexts) : 0;
    // R6 (the render-time guard's first catch): the close-up's ground at
    // H*1.12 sat the performance band's bottom at y 912 — behind the 2-row
    // pill (top 864): the caption plated his waist, thighs and the tip of
    // the gesturing arm for the hook's whole first line. The ground rises
    // to H*1.055: the hostBody band now parks at 841 (clear of the pill's
    // top at every camera state <= 1.08, exempt as a transition beyond),
    // the face rides 60px higher in the frame, and the waist-down crop
    // (the close-up register the S7 rebuild chose) stays - the hip band
    // behind the lower-third pill is broadcast grammar (see the guard's
    // crop-staging rule in collision.ts).
    drawStickmanV2(ctx, W * 0.36, H * 1.02, 2.30, t, {
      pose, alpha: 0.85 + 0.15 * clamp01(g.sceneT / 180), look: 0.45,
      scarf: true, hostBody: true, parallax: true,
      nod, talk, smear: smr, armSmear: smr,
      wordTexts: g.wordTexts, wordTimes: g.wordTimes, beatT: g.beatT,
      // R5 (animation principles on the hook): launch stretch on the beat's
      // first word + the 8% accent-squash — the face shot breathes.
      squash: smr * 0.08,
      stretch: g.speaking ? launchPulse(g.beatT, g.wordTimes) * 0.5 : 0,
      subject: true, figureTag: `${g.s.sceneKey}-face`,
    }, 5);
    registerFigure(g.s.sceneKey, `${g.s.sceneKey}-face`, 'participant', 2.30, H, true);
    return; // the wide staging enters on the hard cut at the beat boundary
  }
  wrBg(g, 'gold');
  // R3: entrance clocks are BEAT-relative (g.t IS the beat clock — B18):
  // the hard cut lands at the beat boundary and the wide's card, bars and
  // chips animate IN on beat 2's own clock, exactly once.
  const at = t;
  subjectHalo(ctx, W * 0.29, H * 0.40, 380, 0.7);

  // the portfolio statement card
  // UP-7: the card shifts right (0.085W → 0.135W) and narrows a step
  // (0.405W → 0.375W). Under the cold open's camera (the else-branch scene
  // push 0.93 → 1.15 + the −52px drift) the old left margin (163 design px)
  // mapped to x ≈ −9: the REDACTED row labels bled off the left frame edge
  // mid-word ("DACTED…") on the leaves-out beat (21-23s). 259px of left
  // margin keeps every row inside the frame at the push's end state.
  const cx0 = W * 0.135, cy0 = H * 0.175, cw = W * 0.375, ch = H * 0.51;
  // R3 (pre-populated card): the card enters in 180ms and the five asset
  // bars count up inside 300ms of the cut — the statement is populated on
  // arrival, never an empty rectangle for 1.4s.
  const ap = clamp01(at / 180);
  if (ap > 0) {
    ctx.save();
    ctx.globalAlpha = ap;
    ctx.translate(0, (1 - easeOutCubic(ap)) * 42);
    card(ctx, cx0, cy0, cw, ch, { r: 24 });
    // title band
    ctx.fillStyle = rgba(PALETTE.gold, 0.16);
    roundRect(ctx, cx0, cy0, cw, 76, 24);
    ctx.fill();
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(s.chartTitle ?? 'A CLEAN PORTFOLIO'), cx0 + 34, cy0 + 39);
    // the redaction note — the anonymized identities read as a DESIGN
    // choice, not a template placeholder (Part 2: "generic filler labels")
    ctx.textAlign = 'right';
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    // R9: the note stays at the label floor in its SHORT form — the full
    // 'IDENTITIES REDACTED' (336px at 34) collided with the title even at
    // the fit-shrink floor (vision-verified); 'REDACTED' (182px) rides the
    // band clean and echoes the row labels' own word
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('REDACTED', cx0 + cw - 34, cy0 + 39);
    // the asset rows — names anonymized (the chart cannot answer the
    // questions): a redaction bar as the name, the allocation bar and the
    // pct carry the content (R3: rows land within 300ms, staggered 60ms)
    const rows = [
      { name: 'ASSET 01', pct: 34, tone: 'gold' },
      { name: 'ASSET 02', pct: 22, tone: 'up' },
      { name: 'ASSET 03', pct: 18, tone: 'up' },
      { name: 'ASSET 04', pct: 16, tone: 'muted' },
      { name: 'ASSET 05', pct: 10, tone: 'muted' },
    ];
    rows.forEach((r, i) => {
      const rp = clamp01((at - i * 60) / 300);
      if (rp <= 0) return;
      const ry = cy0 + 116 + i * 78;
      const tn = r.tone === 'gold' ? PALETTE.goldDisplay : r.tone === 'up' ? PALETTE.upVivid : PALETTE.sage;
      ctx.globalAlpha = ap * Math.min(1, rp * 1.4);
      // anonymized name — a redaction bar (the chart leaves the identity out);
      // the ROW NUMBER rides the bar's own face at label floor
      // R9: the word joins the floor (30 -> 34) — the bar widens to the
      // measured word (150 -> 178) and the allocation bar shifts right
      // (210 -> 218, width cw-300 -> cw-308) so the row keeps its clearances
      ctx.fillStyle = rgba(PALETTE.inkFaint, 0.34);
      roundRect(ctx, cx0 + 34, ry - 3, 206, 30, 6);
      ctx.fill();
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.fillText('REDACTED', cx0 + 44, ry + 13);
      // the allocation bar
      const bw = (cw - 348) * (r.pct / 40);
      ctx.fillStyle = rgba(PALETTE.track, 0.5);
      roundRect(ctx, cx0 + 240, ry + 2, cw - 348, 22, 8);
      ctx.fill();
      ctx.fillStyle = rgba(tn, 0.85);
      roundRect(ctx, cx0 + 240, ry + 2, Math.max(8, (cw - 348) * (r.pct / 40) * easeOutCubic(rp)), 22, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'right';
      // U4: the number lands WITH its bar — locked to the row's own ease so
      // the count and the ink arrive together (static numerals read as slides)
      ctx.fillText(countUp(i * 60, 300, at, 0, r.pct, (v) => `${Math.round(v)}%`), cx0 + cw - 34, ry + 14);
      ctx.textAlign = 'left';
      registerText(`pfq:row${i}`, cx0 + 34, ry - 6, cw - 68, 40);
    });
    // the leaves-out stamp
    if (s.leavesOut) {
      const sp = clamp01((at - 300) / 520);
      if (sp > 0) {
        ctx.save();
        ctx.globalAlpha = ap * Math.min(1, sp * 1.3);
        // F14: 96px above the card's bottom — the plate's tail no longer
        // enters the caption clearance zone nor the fifth row's note band
        ctx.translate(cx0 + cw / 2, cy0 + ch - 96);
        ctx.rotate(-0.035);
        const k = 1 + (1 - easeOutBack(sp)) * 0.4;
        ctx.scale(k, k);
        ctx.font = `700 ${TYPE_FLOOR}px ${FONT_DISPLAY}`;
        const txt = 'WHAT THE CHART LEAVES OUT';
        const tw2 = ctx.measureText(txt).width;
        ctx.fillStyle = rgba('#F2ECDD', 0.94);
        roundRect(ctx, -tw2 / 2 - 26, -34, tw2 + 52, 68, 10);
        ctx.fill();
        ctx.strokeStyle = PALETTE.down;
        ctx.lineWidth = 5;
        roundRect(ctx, -tw2 / 2 - 26, -34, tw2 + 52, 68, 10);
        ctx.stroke();
        ctx.fillStyle = PALETTE.down;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, 0, 2);
        ctx.restore();
        if (t > 300 && t < 520) microShake(t, 300, 8);
      }
    }
    ctx.restore();
    registerHeroObject(g.s.sceneKey, 'portfolio-statement', cw, ch, W, H);
  }

  // the three questions — the chart's missing columns
  // F2/U1 (the cold open's most-swiped 20s): the questions column tightens
  // (qx 0.53W → 0.525W, size 40 → 36) and the wide host moves to 0.87W at
  // rig 1.38 — the third chip, its note and the dependency card now clear
  // the presenter's whole body envelope at every certified camera state,
  // and the U1c edge law puts his fingertip ON the portfolio card's edge.
  const qDefs = [
    { q: 'WHO HOLDS IT?', tone: 'up', note: 'custody & counterparty' },
    { q: 'WHAT LAW APPLIES?', tone: 'down', note: 'jurisdiction & legal status' },
    { q: 'WHEN CAN YOU USE IT?', tone: 'gold', note: 'liquidity under stress' },
  ];
  const qT0 = 600; // R3: the three questions land by ~1.2s (was 3400ms staggered to 4.5s)
  qDefs.forEach((qd, i) => {
    const qp = clamp01((at - qT0 - i * 180) / 480);
    if (qp <= 0) return;
    const qy = H * 0.19 + i * 128;
    const qx = W * 0.525;
    ctx.save();
    ctx.globalAlpha = qp;
    ctx.translate((1 - easeOutBack(qp)) * 60, 0);
    // leader line from the chart
    ctx.strokeStyle = rgba(PALETTE.gold, 0.4);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(cx0 + cw, cy0 + 150 + i * 90);
    ctx.lineTo(qx - 30, qy + 29);
    ctx.stroke();
    ctx.setLineDash([]);
    const qw = qChip(ctx, qd.q, qx, qy, { tone: qd.tone, size: 36 });
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.fillText(qd.note, qx + 66, qy + 82);
    ctx.restore();
    // F15: the registered rect matches the DRAWN chip width (the old flat
    // 640 overhung the plate and manufactured phantom text hits)
    // F15: the registered rect matches the DRAWN chip width (the old flat
    // 640 overhung the plate and manufactured phantom text hits); h 66 —
    // the note row below the chip is not the chip's plate.
    registerText(`pfq:q${i}`, qx, qy, Math.min(qw, 700), 66);
  });
  // U3: the question column is the DECLARED presentation surface for the
  // wide host's presenting span (the hand envelope legitimately sweeps
  // the third chip's band en route to the dependencies card).
  declareHostContact('pfq:q0', 'pfq:q1', 'pfq:q2');

  // the dependencies — ONE banner card (the single points of failure)
  if (s.dependencies) {
    const bp = clamp01((at - 400) / 620);
    if (bp > 0) {
      // F2/U1: the card narrows (0.29W -> 0.26W) so its right edge clears the
      // presenter's hip corridor at 0.87W. F15: the double save/translate
      // stacked the entrance drop to ~52px — one translate now.
      const byy = H * 0.575;
      const bw = W * 0.26;
      const bx = W * 0.515;
      ctx.save();
      ctx.globalAlpha = bp;
      ctx.translate(0, (1 - easeOutCubic(bp)) * 26);
      // R9 (critique rank 9 — the type-floor sweep): the dependency card's
      // copy joins the label floor (28 -> 34): the body WRAPS at 34 via the
      // wrapText law and the card grows to hold the wrapped lines (122 ->
      // ~150; bottom ~770, clear of the 2-row pill's 808 top at rest — the
      // --guard render is the referee at the camera extremes).
      const depLines = ['one custodian \u00b7 one currency', 'one legal assumption', 'one person'];
      const depH = 138; // SWEEP: bottom 759 — clear of the caption zone at the 1.24 push
      registerRect('pfq:deps', bx, byy, bw, depH);
      ctx.fillStyle = rgba('#1B2A45', 0.92);
      roundRect(ctx, bx, byy, bw, depH, 14);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.down, 0.55);
      ctx.lineWidth = 2;
      roundRect(ctx, bx, byy, bw, depH, 14);
      ctx.stroke();
      ctx.fillStyle = PALETTE.down;
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('TOO MUCH DEPENDS ON…', bx + 26, byy + 30);
      ctx.fillStyle = PALETTE.ink;
      depLines.forEach((ln: string, li: number) => {
        ctx.fillText(ln, bx + 26, byy + 66 + li * 34);
      });
      ctx.restore();
    }
  }

  // R6 (the guard's edge sweep + market vision): the wide host at 0.85W /
  // rig 1.50 read as "clipped mid-body — a placement defect" under the hero
  // push (the briefcase + gesture arm crossed the right edge). The station
  // rebalances to 0.83W at rig 1.42: the torso clears the dependency card
  // (1550) with margin, the presenting envelope clears the frame edge at
  // every camera state, and the point verb still addresses the card.
  // F2/U1: 0.83W -> 0.87W at rig 1.38 — the question chips, their notes and
  // the dependency card all clear the presenter's full body envelope, and
  // the U1c edge law lands his fingertip ON the portfolio card's border.
  // F15: the trailing registerHeroObject duplicated the one inside the card
  // block above — deleted.
  sideHost(g, W * 0.87, {
    gesture: s.leavesOut ? 'pointL' : 'present',
    seed: 5, rig: 1.38, faceDir: 'left',
    // U5: the wide's datum is the DEPENDENCIES card — the sentence's subject
    // on both wide beats ("too much depends on…"). Its near edge is inside
    // the arm's reach, so the touch LANDS on the card's border below the
    // question chips — the arm never crosses the chips' column.
    datum: { x: W * 0.515, y: H * 0.575, w: W * 0.26, h: 138, hand: 'point' },
    walk: true, walkFor: 'beat', // R1(c): the host walks in on the cut instead of teleporting
  });
}

// ── the four glass layers ────────────────────────────────────────────────────

const LAYERS = [
  { n: 'I', name: 'JURISDICTION\n& CURRENCY', note: 'governed · held\n· spent', tone: 'up' },
  { n: 'II', name: 'CUSTODY &\nCOUNTERPARTIES', note: 'who holds it\n· owes you', tone: 'down' },
  { n: 'III', name: 'LEGAL\nPROTECTION', note: 'what it does\n· does not', tone: 'gold' },
  { n: 'IV', name: 'LIQUIDITY', note: 'whether you\ncan wait', tone: 'up' },
];

export function fourLayersScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  // S5/window-prop fix: the room window grazed pillar IV — furniture off
  wrBg(g, 'up', false);
  wrKicker(ctx, 'FOUR CONTROLLABLE LAYERS', t);

  // FLAW FIX (render-time edge graze, guard-caught 14px on pillar I under
  // the entrance camera push): the pillar run pulls in (0.07W -> 0.083W,
  // plates 0.17 -> 0.165) so the leftmost glass plate clears the frame
  // bound at every camera state AND the run's right end keeps its gutter
  // off the presenter's corridor.
  const pw = W * 0.165, gap = W * 0.018, x0 = W * 0.083, py = H * 0.22, ph = H * 0.46;
  LAYERS.forEach((L, i) => {
    const lp = clamp01((t - 260 - i * 320) / 760);
    if (lp <= 0) return;
    const lx = x0 + i * (pw + gap);
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.translate(0, (1 - easeOutBack(lp)) * 60);
    // the glass pillar
    card(ctx, lx, py, pw, ph, { r: 18 });
    // the rising champagne light inside
    const fill = clamp01((t - 700 - i * 320) / 1400);
    const tn = L.tone === 'up' ? PALETTE.upVivid : L.tone === 'down' ? PALETTE.downVivid : PALETTE.goldDisplay;
    const fh = (ph - 96) * easeInOutSine(fill);
    ctx.save();
    ctx.beginPath();
    roundRect(ctx, lx + 10, py + 10, pw - 20, ph - 20, 12);
    ctx.clip();
    const lg = ctx.createLinearGradient(0, py + ph - 86 - fh, 0, py + ph - 86);
    lg.addColorStop(0, rgba(tn, 0.34));
    lg.addColorStop(1, rgba(tn, 0.10));
    ctx.fillStyle = lg;
    ctx.fillRect(lx + 10, py + ph - 86 - fh, pw - 20, fh);
    ctx.restore();
    // the roman numeral
    ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.9);
    ctx.font = `700 74px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(L.n, lx + pw / 2, py + 78);
    // the name
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    L.name.split('\n').forEach((ln, li) => {
      ctx.fillText(ln, lx + pw / 2, py + 156 + li * 46);
    });
    // the note
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`; // S3/R4: 30px sub-floor → label floor
    L.note.split('\n').forEach((ln, li) => {
      ctx.fillText(ln, lx + pw / 2, py + ph - 148 + li * 40);
    });
    ctx.restore();
    registerRect(`layers:pillar${i}`, lx, py, pw, ph);
  });

  // the stress pulse — the tease
  if (s.tease) {
    const tp = clamp01((t - 400) / 700);
    if (tp > 0) {
      // F14 (U1b): the connector rode at py+ph+26 = 760 — its 56px plate ran
      // to 816, plating the 2-row caption pill's clearance band.
      // FLAW FIX (Part 2 — "the tease connector dips to y=786 into the
      // caption band"): the band tightens further — flush with the pillars'
      // own foot line (top 691, bottom 735) and 44px thin, so under the
      // breathing zoom's 1.15 end state the connector's bottom maps to
      // ~816 — clear of the 1-row clearance band (824-864) at every camera
      // state. It reads as the base the pillars stand on.
      const by = py + ph - 44;
      const bh = 44;
      ctx.save();
      ctx.globalAlpha = tp;
      // the governance connector
      ctx.fillStyle = rgba(PALETTE.gold, 0.22);
      roundRect(ctx, x0, by, pw * 4 + gap * 3, bh, 14);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.6);
      ctx.lineWidth = 2;
      roundRect(ctx, x0, by, pw * 4 + gap * 3, bh, 14);
      ctx.stroke();
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GOVERNANCE — THE FIFTH CONNECTOR', x0 + (pw * 4 + gap * 3) / 2, by + bh / 2);
      ctx.restore();
      // the pulse travelling through the pillars
      const pulse = (t / 900) % 1;
      const px2 = x0 + (pw * 4 + gap * 3) * pulse;
      glowBlob(ctx, px2, py + ph / 2, 130, PALETTE.goldDisplay, 0.30);
      // the teaser chip — top band, clear of the pill envelope
      const cp = clamp01((t - 1300) / 560);
      if (cp > 0) {
        ctx.save();
        ctx.globalAlpha = cp;
        // SWEEP FIX (corridor + frame edge + the top architecture band): the
        // chip centers in the content band and drops to y 164 — clear of the
        // room rail AND the watermark lockup at the worst camera lift, clear
        // of the pillar heads (237).
        qChip(ctx, 'ONE COMBINED STRESS TEST — LATER IN THIS VIDEO', W * 0.36, 164, { tone: 'gold', align: 'center', maxW: 760 });
        ctx.restore();
      }
    }
  }

  // SWEEP: 0.86W -> 0.85W — the hip band survives the breathing zoom's
  // 1.15 state at the frame edge with margin.
  sideHost(g, W * 0.86, {
    gesture: 'present', seed: 8, rig: 1.45, faceDir: 'left',
    // R1: point at the pillar run's near edge (the fourth pillar) — U1c edge law
    datum: { x: x0, y: py, w: pw * 4 + gap * 3, h: ph, hand: 'point' },
    walk: true, groundY: H * 0.64,
  });
  registerHeroObject(g.s.sceneKey, 'four-pillars', pw * 4 + gap * 3, ph, W, H);
}

// ── the three columns: LEGAL SYSTEM / CUSTODY LOCATION / CURRENCY ────────────

const COLUMN_DEFS = [
  { name: 'LEGAL SYSTEM', q: 'Where is the entity that owns the asset governed?', tone: 'gold' },
  { name: 'CUSTODY LOCATION', q: 'Where and through whom is the asset held?', tone: 'up' },
  { name: 'CURRENCY', q: 'In which currency will its value ultimately be spent?', tone: 'down' },
];

export function threeColumnsScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'up');
  wrKicker(ctx, 'SEPARATE THREE QUESTIONS', t);

  // the asset card on top
  const asset =
    s.example === 'swiss' ? 'U.S. SHARES IN A SWISS ACCOUNT'
    : s.example === 'domestic' ? 'AN INTERNATIONAL FUND, ONE DOMESTIC ACCOUNT'
    : 'ONE ASSET · THREE SEPARATE ANSWERS';
  const aAp = clamp01((t - 150) / 560);
  if (aAp > 0 && !s.costs) { // F15: the costs banner owns this band when present — no z-fight
    ctx.save();
    ctx.globalAlpha = aAp;
    ctx.translate(0, (1 - easeOutCubic(aAp)) * -30);
    qChip(ctx, asset, W * 0.5, H * 0.155, { tone: 'gold', align: 'center', size: 36 });
    ctx.restore();
  }

  const cw = W * 0.22, gap = W * 0.024, x0 = W * 0.075, cy = H * 0.26, chh = H * 0.42;
  COLUMN_DEFS.forEach((C, i) => {
    const cp = clamp01((t - 380 - i * 260) / 680);
    if (cp <= 0) return;
    const cx = x0 + i * (cw + gap);
    ctx.save();
    ctx.globalAlpha = cp;
    ctx.translate(0, (1 - easeOutBack(cp)) * 46);
    card(ctx, cx, cy, cw, chh, { r: 18 });
    // the column head
    ctx.fillStyle = rgba(PALETTE.gold, 0.14);
    roundRect(ctx, cx, cy, cw, 64, 18);
    ctx.fill();
    ctx.fillStyle = PALETTE.goldDeep;
    ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(C.name, cx + cw / 2, cy + 33);
    // the per-example attribute
    const attr =
      s.example === 'domestic'
        ? ['DOMESTIC ENTITY', 'DOMESTIC BROKERAGE', 'FUND CURRENCY']
        : s.example === 'swiss'
        ? ['U.S. ISSUER', 'SWISS ACCOUNT', 'USD']
        : null;
    if (attr) {
      const atp = clamp01((t - 900) / 520);
      if (atp > 0) {
        ctx.globalAlpha = cp * atp;
        ctx.fillStyle = PALETTE.ink;
        ctx.font = `600 ${TYPE_FLOOR}px ${FONT_UI}`;
        ctx.fillText(attr[i], cx + cw / 2, cy + 130);
        // the jurisdiction flag chip
        ctx.fillStyle = rgba(PALETTE.inkFaint, 0.9);
        ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
        // crop-verify fix: the note wraps to the card's interior (the
        // longest note ran to the card's left border)
        const note = s.example === 'domestic'
          ? ['companies may be overseas', 'custody may not be', 'one answer for three'][i]
          : ['still U.S. assets', 'part of the framework', 'economics unchanged'][i];
        const noteLines = wrapText(ctx, note, cw - 68, LABEL_FLOOR, 400);
        noteLines.forEach((ln: string, li: number) => ctx.fillText(ln, cx + cw / 2, cy + 182 + li * 40));
      }
    }
    // the question lands in its column
    if (s.questions) {
      const qp = clamp01((t - 600 - i * 420) / 640);
      if (qp > 0) {
        ctx.globalAlpha = cp * qp;
        // SWEEP FIX (cols:q2 cardPad): the longest question wrapped to FOUR
        // rows and ran 24px past its own card's bottom edge. Three rows max,
        // bottom-anchored INSIDE the card at every wrap count.
        const qlines = wrapText(ctx, C.q, cw - 72, LABEL_FLOOR + 4, 600).slice(0, 3);
        ctx.fillStyle = PALETTE.ink;
        ctx.font = `600 ${LABEL_FLOOR + 4}px ${FONT_UI}`;
        qlines.forEach((ln: string, li: number) => {
          ctx.fillText(ln, cx + cw / 2, cy + chh - 118 - (qlines.length - 1 - li) * 42);
        });
        registerText(`cols:q${i}`, cx + 40, cy + chh - 142 - (qlines.length - 1) * 42, cw - 80, qlines.length * 40 + 6);
      }
    }
    ctx.restore();
    registerRect(`cols:col${i}`, cx, cy, cw, chh);
  });

  // the costs — the new dependencies a second jurisdiction introduces
  // (a banner card in the asset slot above the columns: the bottom band
  // belongs to the caption pill's camera envelope)
  if (s.costs) {
    const bp = clamp01((t - 400) / 620);
    if (bp > 0) {
      const byy = H * 0.135;
      const bw = cw * 3 + gap * 2;
      ctx.save();
      ctx.globalAlpha = bp;
      ctx.translate(0, (1 - easeOutCubic(bp)) * -26);
      registerRect('cols:costs', x0, byy, bw, 92);
      ctx.fillStyle = rgba('#1B2A45', 0.92);
      roundRect(ctx, x0, byy, bw, 92, 14);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.down, 0.55);
      ctx.lineWidth = 2;
      roundRect(ctx, x0, byy, bw, 92, 14);
      ctx.stroke();
      ctx.fillStyle = PALETTE.down;
      // R9: label floor (30 -> 34)
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('WHAT A SECOND JURISDICTION ADDS', x0 + 28, byy + 28);
      ctx.fillStyle = PALETTE.ink;
      // R9: label floor (32 -> 34); the long line WRAPS at the floor via the
      // wrapText law if the card ever narrows (never shrinks below it)
      const costLine = wrapText(ctx, 'another tax regime \u00b7 another compliance process \u00b7 another set of rules \u00b7 another language', bw - 56, LABEL_FLOOR, 600);
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      // UPGRADE-C: the banner wrapped to two rows but only row 0 was drawn —
      // the sentence's tail ('another set of rules \u00b7 another language')
      // silently vanished on screen. Every wrapped row draws.
      costLine.forEach((ln: string, li: number) => ctx.fillText(ln, x0 + 28, byy + 66 + li * 40));
      ctx.restore();
    }
  }

  // SWEEP (hostBodyHip plated column 3 by 13px): the station moves to
  // 0.845W and the contact follows the U1c edge law onto the run's border.
  declareHostContact('cols:col2');
  sideHost(g, W * 0.855, {
    gesture: s.questions ? 'count3' : 'present',
    seed: 11, rig: 1.50, faceDir: 'left',
    // FLAW FIX (Part 2 — the walk-in briefcase covered the CURRENCY card's
    // body text at the feed): the U3 clear-air rule — the station clears
    // the column run by another 10px AND the carried prop stays home (the
    // presenter presents; a case parked over the content's words is
    // clutter, and the palm contact on the run's edge carries the verb).
    briefcase: false,
    datum: { x: x0, y: cy, w: cw * 3 + gap * 2, h: chh, hand: 'palm' },
    walk: true, groundY: H * 0.645,
  });
  registerHeroObject(g.s.sceneKey, 'three-columns', cw * 3 + gap * 2, chh, W, H);
}

// ── currency matching: the liability side of the balance sheet ───────────────

export function currencyMatchScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'up');
  // U3: the verdict chips are the DECLARED presentation surface (the
  // presenter's hand spans onto the mismatch verdict's band as he
  // presents the pair).
  // B-w7: the verdict chips declare by their FULL-copy ids (the old 14-char
  // prefix ids could merge pairs — see qChip's registry note).
  declareHostContact('qchip:A DIFFERENT PROBLEM@534', 'qchip:MISMATCH@534', 'qchip:MATCHED@221');
  wrKicker(ctx, 'MATCH THE CURRENCY TO THE OBLIGATION', t);

  const panels = [
    {
      who: 'INVESTOR A', spend: 'FUTURE SPENDING: USD', assets: 'ASSETS: USD',
      verdict: 'MATCHED', tone: 'up', y: H * 0.145,
    },
    {
      who: 'INVESTOR B', spend: 'FUTURE SPENDING: EUR · GBP', assets: 'ASSETS: ALL USD',
      verdict: s.mismatch ? 'MISMATCH' : 'A DIFFERENT PROBLEM', tone: 'down', y: H * 0.435,
    },
  ];
  panels.forEach((P2, i) => {
    const pp = clamp01((t - 220 - i * 380) / 660);
    if (pp <= 0) return;
    // SWEEP (panels crossed the left frame edge by 56px under the exit
    // truck): the pair shifts right 0.07W -> 0.115W.
    const px = W * 0.115, pw = W * 0.62;
    ctx.save();
    ctx.globalAlpha = pp;
    ctx.translate(0, (1 - easeOutCubic(pp)) * 36);
    card(ctx, px, P2.y, pw, H * 0.245, { r: 20 });
    // who
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(P2.who, px + 36, P2.y + 38);
    // spending vs assets
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.fillText(P2.spend, px + 36, P2.y + 92);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    ctx.font = `400 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.fillText(P2.assets, px + 36, P2.y + 138);
    // the connection line — matched (clean) vs mismatch (broken)
    const ln = i === 1 && s.mismatch;
    const lp = clamp01((t - 1100 - i * 200) / 800);
    if (lp > 0) {
      ctx.strokeStyle = ln ? rgba(PALETTE.downVivid, 0.85) : rgba(PALETTE.upVivid, 0.85);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const ly = P2.y + 182;
      const lx0 = px + 36, lx1 = px + pw * 0.56;
      if (!ln) {
        ctx.moveTo(lx0, ly);
        ctx.lineTo(lx0 + (lx1 - lx0) * easeOutCubic(lp), ly);
      } else {
        // broken into mismatched segments with a gap
        const seg = (lx1 - lx0) * easeOutCubic(lp);
        ctx.moveTo(lx0, ly);
        ctx.lineTo(lx0 + seg * 0.42, ly - 12);
        ctx.moveTo(lx0 + seg * 0.5, ly + 12);
        ctx.lineTo(lx0 + seg, ly);
      }
      ctx.stroke();
    }
    // the verdict chip
    const vp = clamp01((t - (ln ? 2000 : 1500)) / 520);
    if (vp > 0) {
      ctx.globalAlpha = pp * vp;
      if (ln) impactRing(ctx, px + pw - 300, P2.y + 92, t, 2000, 150, 1.4, PALETTE.down);
      // R9: label floor (30 -> 34)
      qChip(ctx, P2.verdict, px + pw - 420, P2.y + 64, { tone: P2.tone, size: 34 });
      if (ln) {
        // F4 (Part 2 — two texts printed on each other): the right-anchored
        // question overlapped the ASSETS line's tail with baselines 2px apart
        // — the mismatch frame's payoff read as a text-collision mess. It now
        // wraps to two rows, LEFT-aligned under the verdict chip, clear of
        // the assets line at every wrap count.
        ctx.fillStyle = PALETTE.inkSoft;
        ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
        ctx.textAlign = 'left';
        const qLines = wrapText(ctx, 'will the assets still fund the liability when the rate moves?', 620, LABEL_FLOOR, 400);
        qLines.forEach((ql: string, qi: number) => {
          ctx.fillText(ql, 904.8, P2.y + 186 + qi * 42);
        });
      }
    }
    ctx.restore();
    registerRect(`cm:panel${i}`, px, P2.y, pw, H * 0.245);
  });

  sideHost(g, W * 0.845, {
    gesture: s.mismatch ? 'pointL' : 'present',
    seed: 14, rig: 1.50, faceDir: 'left',
    contact: { x: W * 0.69, y: H * 0.62, hand: 'palm', easeAt: 1600 },
    groundY: H * 0.635,
  });
  registerHeroObject(g.s.sceneKey, 'match-panels', W * 0.62, H * 0.68, W, H);
}

// ── the compliance stack: FBAR / FATCA / PFIC ────────────────────────────────

export function complianceStackScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'FOR AMERICANS: DIVERSIFICATION IS NOT THE END OF U.S. TAX OBLIGATIONS', t);

  const docs = [
    {
      form: 'FBAR', title: 'Report of Foreign Bank & Financial Accounts',
      body: 'foreign accounts over $10,000 aggregate', tone: 'down',
    },
    {
      form: 'FATCA', title: 'Form 8938 · separate requirements',
      body: 'specified foreign assets over thresholds', tone: 'gold',
    },
    {
      form: 'PFIC', title: 'Form 8621 · the fund rules',
      body: 'foreign funds: extra reporting, adverse treatment', tone: 'up',
    },
  ];
  const dw = W * 0.225, gap = W * 0.024, x0 = W * 0.075, dy = H * 0.185, dh = H * 0.40;
  docs.forEach((D, i) => {
    const dp = clamp01((t - 300 - i * 420) / 700);
    if (dp <= 0) return;
    const dx = x0 + i * (dw + gap);
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.translate(0, (1 - easeOutBack(dp)) * 54);
    // cream paper document
    ctx.fillStyle = rgba(PALETTE.shadow, 0.3);
    roundRect(ctx, dx - 5, dy + 10, dw, dh, 8);
    ctx.fill();
    ctx.fillStyle = '#F2ECDD';
    roundRect(ctx, dx, dy, dw, dh, 8);
    ctx.fill();
    ctx.strokeStyle = rgba('#B9AE93', 0.7);
    ctx.lineWidth = 2;
    roundRect(ctx, dx, dy, dw, dh, 8);
    ctx.stroke();
    // the form tab
    ctx.fillStyle = D.tone === 'down' ? PALETTE.down : D.tone === 'gold' ? PALETTE.gold : PALETTE.up;
    roundRect(ctx, dx + 26, dy - 20, dw - 52, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#101B30';
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(D.form, dx + dw / 2, dy + 3);
    // the title
    ctx.fillStyle = '#1F2A40';
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    const tl = wrapText(ctx, D.title, dw - 64, LABEL_FLOOR, 600);
    tl.forEach((ln: string, li: number) => ctx.fillText(ln, dx + dw / 2, dy + 92 + li * 40));
    // rule lines (the document body)
    ctx.strokeStyle = rgba('#8C8474', 0.4);
    ctx.lineWidth = 1.6;
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(dx + 34, dy + 196 + r * 30);
      ctx.lineTo(dx + dw - 34, dy + 196 + r * 30);
      ctx.stroke();
    }
    // the body text over the rules
    const bp = clamp01((t - 900 - i * 420) / 560);
    if (bp > 0) {
      ctx.globalAlpha = dp * bp;
      ctx.fillStyle = '#33415C';
      ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
      const bl = wrapText(ctx, D.body, dw - 64, LABEL_FLOOR, 400);
      bl.forEach((ln: string, li: number) => ctx.fillText(ln, dx + dw / 2, dy + dh - 128 + li * 38));
    }
    // the gold seal
    ctx.strokeStyle = rgba(PALETTE.gold, 0.75);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(dx + dw - 62, dy + dh - 44, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    registerRect(`comp:doc${i}`, dx, dy - 20, dw, dh + 20);
    registerText(`comp:doc${i}t`, dx + 16, dy + 60, dw - 32, dh - 80);
  });

  // the closing note — U8: the gate moves 2600 -> 1400 (<=40% of the beat)
  // and the chip LANDS (U3c). U1: it centers in the content band (0.42W,
  // maxW 1000) so its plate ends left of the presenter's hip corridor.
  qChip(ctx, 'REPORTED WHERE REQUIRED — THE RULES ARE SEPARATE, AND THEY STACK', W * 0.42, 660, { tone: 'gold', align: 'center', maxW: 1000, land: { t0: 1400, t } });

  // F14 (U1b): the tag rode y=1002 — inside the caption pill's band.
  // FLAW FIX (Part 2 — the tag at 864 grazed the pill zone's own clearance
  // band): the baseline lifted to 812 — but the long compliance source
  // plate reaches x ~517-1830, straight through the presenter's hip
  // corridor (0.86W), and the sweep convicted the host band plating it
  // 20-22px at the camera extremes (B-w4 companion). The tag joins the
  // below-pill precedent (barsCompare, caseFile — H-60): the theme's own
  // sanctioned gap, clear of the pill, the host and the progress bar at
  // every certified camera state.
  sourceTag(ctx, W, (g.s as { source?: string }).source, H - 60);
  sideHost(g, W * 0.86, {
    gesture: 'present', seed: 17, rig: 1.45, faceDir: 'left',
    // R1: the near hand points at the document run's near edge
    pointAt: { x: x0, y: dy, w: dw * 3 + gap * 2, h: dh, hand: 'point', touch: true },
  });
  registerHeroObject(g.s.sceneKey, 'compliance-docs', dw * 3 + gap * 2, dh, W, H);
}

// ── the Singapore VCC umbrella ───────────────────────────────────────────────

export function vccUmbrellaScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'gold');
  // F-06 class FLAW FIX ("a regulated fund structure" printed twice — the
  // canopy note AND the karaoke pill carried the same words): the canopy's
  // note declares into the on-screen-headline registry so the pill stands
  // down while the frame already carries the words.
  declareOnScreenHeadline('VARIABLE CAPITAL COMPANY a regulated fund structure with management, governance and compliance');
  wrKicker(ctx, 'SINGAPORE · EVALUATE STRUCTURES BY FUNCTION', t);

  const ux = W * 0.40, uy = H * 0.20;
  // the umbrella canopy — a champagne dome over the sub-funds
  const up = clamp01((t - 200) / 800);
  if (up > 0) {
    ctx.save();
    ctx.globalAlpha = up;
    const uw = W * 0.52;
    // canopy
    ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.24);
    ctx.beginPath();
    ctx.moveTo(ux - uw / 2, uy + 86);
    ctx.quadraticCurveTo(ux, uy - 60, ux + uw / 2, uy + 86);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.8);
    ctx.lineWidth = 5;
    ctx.stroke();
    // the ribs
    ctx.strokeStyle = rgba(PALETTE.goldDeep, 0.5);
    ctx.lineWidth = 2.5;
    for (const f of [-0.72, -0.4, -0.13, 0.13, 0.4, 0.72]) {
      ctx.beginPath();
      ctx.moveTo(ux, uy + 12);
      ctx.lineTo(ux + f * uw / 2, uy + 86);
      ctx.stroke();
    }
    // the pole
    ctx.strokeStyle = rgba(PALETTE.goldDeep, 0.8);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ux, uy + 12);
    ctx.lineTo(ux, uy + 116);
    ctx.stroke();
    // the label on the canopy
    // FLAW FIX ("the umbrella's thin gold spokes pass through the headline
    // letterforms — 'CAPI_TAL has a line through it'"): the canopy word
    // now sits on a small navy-glass knockout plate — the ribs pass BEHIND
    // the plate, the company's name reads clean.
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    const vccTxt = 'VARIABLE CAPITAL COMPANY';
    const vccW = ctx.measureText(vccTxt).width;
    ctx.fillStyle = rgba('#1B2A45', 0.9);
    roundRect(ctx, ux - vccW / 2 - 30, uy + 30, vccW + 60, 56, 12);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = rgba(PALETTE.gold, 0.45);
    roundRect(ctx, ux - vccW / 2 - 30, uy + 30, vccW + 60, 56, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(vccTxt, ux, uy + 58);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('a regulated fund structure — management, governance, compliance', ux, uy + 138);
    ctx.restore();
  }
  // the two sub-funds, separated inside the umbrella
  const funds = [
    { name: 'SUB-FUND A', note: 'its own assets\nand liabilities', x: -0.175 },
    { name: 'SUB-FUND B', note: 'its own assets\nand liabilities', x: 0.175 },
  ];
  funds.forEach((F, i) => {
    const fp = clamp01((t - 900 - i * 380) / 640);
    if (fp <= 0) return;
    const fx = ux + F.x * W, fy = H * 0.415, fw = W * 0.16, fh = H * 0.175;
    ctx.save();
    ctx.globalAlpha = fp;
    ctx.translate(0, (1 - easeOutBack(fp)) * 40);
    card(ctx, fx - fw / 2, fy, fw, fh, { r: 14 });
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(F.name, fx, fy + 48);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    F.note.split('\n').forEach((ln, li) => ctx.fillText(ln, fx, fy + 100 + li * 36));
    ctx.restore();
    registerRect(`vcc:fund${i}`, fx - fw / 2, fy, fw, fh);
  });
  // the segregation wall between the sub-funds (VCC Act §29)
  const wp = clamp01((t - 1500) / 700);
  if (wp > 0) {
    ctx.save();
    ctx.globalAlpha = wp;
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.75);
    ctx.lineWidth = 6;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(ux, H * 0.435);
    ctx.lineTo(ux, H * 0.635);
    ctx.stroke();
    ctx.setLineDash([]);
    // S2-class fix: the banner sat ON the dashed wall's top (both centered
    // at ux) — the label moves to the LEFT of the wall, clear of the line
    // and at the label floor.
    // U2b (Part 3 — EDGE CLAMP): the right-aligned label's leading glyphs
    // crossed the frame edge under the camera drift — the full-res audit
    // literally read "ATUTORY SEGREGATION" on screen. The label now
    // clamps: it shrink-fits (floor 26) so its start clears the frame
    // bound with the worst-case camera drift (52px) reserved, and a short
    // leader ties it to the wall it labels — no longer an orphan floating
    // mid-left.
    ctx.fillStyle = PALETTE.upVivid;
    const segLabel = 'STATUTORY SEGREGATION · VCC ACT §29';
    let segSize = LABEL_FLOOR;
    ctx.font = `700 ${segSize}px ${FONT_UI}`;
    let segW = ctx.measureText(segLabel).width;
    const segEnd = ux - 46;
    while (segEnd - segW < 76 && segSize > 26) {
      segSize -= 1;
      ctx.font = `700 ${segSize}px ${FONT_UI}`;
      segW = ctx.measureText(segLabel).width;
    }
    const segX = Math.max(segEnd, 76 + segW);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(segLabel, segX, H * 0.40);
    // the leader — the label names the wall it sits beside
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(segX + 6, H * 0.40);
    ctx.lineTo(ux - 12, H * 0.435);
    ctx.stroke();
    ctx.restore();
  }
  // the register note — not invisibility
  if (s.register) {
    const rp = clamp01((t - 500) / 620);
    if (rp > 0) {
      ctx.save();
      ctx.globalAlpha = rp;
      ctx.translate(0, (1 - easeOutCubic(rp)) * 30);
      qChip(ctx, 'A NON-PUBLIC REGISTER ≠ INVISIBILITY TO AUTHORITIES', W * 0.5, 640, { tone: 'down', align: 'center' });
      ctx.restore();
      impactRing(ctx, W * 0.5, 640 + 30, t, 500, 180, 1.2, PALETTE.down);
    }
  } else {
    // the standing caveat
    const cp = clamp01((t - 2100) / 560);
    if (cp > 0) {
      ctx.save();
      ctx.globalAlpha = cp;
      qChip(ctx, 'NOT A SHORTCUT AROUND PERSONAL CREDITORS OR TAX', W * 0.5, 640, { tone: 'down', align: 'center' });
      ctx.restore();
    }
  }

  // F14 (U1b): the tag parks at the certified 864 — clear of the pill band.
  sourceTag(ctx, W, (s as { source?: string }).source, 864);
  sideHost(g, W * 0.86, {
    gesture: 'pointL', seed: 21, rig: 1.45, faceDir: 'left',
    // FLAW FIX ("the briefcase merges with the figure's arm at phone
    // scale"): the presenter presents the umbrella — the carried prop is
    // clutter at the feed on this staging. The case stays home this beat.
    briefcase: false, walk: false,
    // R1: the umbrella's canopy rect is the contact target (U1c: edge law)
    datum: { x: ux - W * 0.26, y: uy, w: W * 0.52, h: H * 0.45, hand: 'point' },
  });
  registerHeroObject(g.s.sceneKey, 'vcc-umbrella', W * 0.52, H * 0.5, W, H);
}
