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

import { SceneCtx, wordOnsetMs } from './scene-context';
import { clamp01, easeOutCubic, easeInOutSine, easeOutBack, window4, hash01, hashStr, springTo, landIn } from './easing';
import {
  PALETTE, rgba, paintBg, scenePlate, chapterFamily, card, chip,
  roundRect, glowBlob, FONT_DISPLAY, FONT_UI,
  TYPE_FLOOR, LABEL_FLOOR, drawTextStack, setFont,
} from './theme';
import { impactRing, sparkles, subjectHalo, microShake, camState, sentenceAccent, entranceOffset } from './effects';
import { registerRect, registerText, declareHostContact } from './collision';
import { registerHeroObject, registerFigureArea } from './composition';
import { registerFigure, hostScaleRig } from './scale-law';
import { drawStickmanV2, talkAt } from './stickman-v2';
// UP-3 (December 2026 review): the signature 3D Architect composites as the
// subject layer on whitelisted presenter stages — the loop library rendered
// once by the free Blender pipeline (scripts/loops3d/), the film's ground
// shadow + camera law stay, the 2D rig stays the fallback and the contact
// grammar's owner (scenes whose host must TOUCH data keep the 2D IK).
import { drawStickmanV3, drawLoop3dGroundShadow, loop3dBand, loops3dReady } from './stickman3d';
import { Stickman, POSES, blendPose, nodPulse, accentPulse, launchPulse, walkIn, take } from './stickman';
import { sourceTag, sceneTitle, wrapText, countUp } from './charts';
import { reactionAt, reactionStart, declareOnScreenHeadline } from './scene-context';
// B-w2: the briefcase request resolves through the PROP LEDGER like every
// other character prop — scene-props.ts is the single source of truth.
import { resolveProp } from './scene-props';
import { AMP, RIG, ampFor } from './perception';
import { clamp } from './easing';

// ── shared helpers ───────────────────────────────────────────────────────────

/** The reserve room: vault-navy plate + horizon hairline floor. R6/S5:
 * `furniture:false` lets a scene retire the window prop when it grazes
 * content (fourLayers' card IV — the Part 2 scene report). */
export function wrBg(g: SceneCtx, plate?: 'up' | 'down' | 'gold' | 'neutral', furniture = true, deep = false): void {
  const { ctx, W, H, t } = g;
  paintBg(ctx, W, H, t, g.chapterTone);
  scenePlate(ctx, W, H, plate ?? (g.chapterIdx % 2 === 1 ? 'gold' : 'up'), 0.95, chapterFamily(g.chapterIdx), { furniture });
  // AD-4 (Part 2 §2.1 — THE FLAT-FRAME LIFT): large low-contrast navy
  // fields with small ink islands read as empty at the phone feed (the
  // harness's own rms-35 triage floor). The `deep` vignette darkens the
  // outer field toward midnight — the value spread widens, the content
  // island stays lit, the flat-frame signature lifts above the floor.
  // Per-scene opt-in; pure paint, no layout change.
  if (deep) {
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 1.05);
    vg.addColorStop(0, 'rgba(6,11,21,0)');
    vg.addColorStop(1, 'rgba(6,11,21,0.58)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }
  // F-BG-3 (r2 review — the identical vault floor): the 23 wealth scenes
  // drew one floor. The receding-line grammar now carries a deterministic
  // per-chapter pitch/depth/horizon — same law (hairline horizon, 3-4
  // receders), different drafting per chapter.
  const chK = g.chapterIdx;
  const pitch = 38 + (chK % 3) * 8; // 38..54px
  const rowsN = 3 + (chK % 2); // 3 or 4 receders
  const hzY = H * (0.65 + ((chK * 7) % 3) * 0.012);
  ctx.save();
  ctx.strokeStyle = rgba(PALETTE.ink, 0.16);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(W * 0.04, hzY);
  ctx.lineTo(W * 0.46, hzY);
  ctx.moveTo(W * 0.54, hzY);
  ctx.lineTo(W * 0.96, hzY);
  ctx.stroke();
  ctx.strokeStyle = rgba(PALETTE.ink, 0.07);
  for (let i = 1; i <= rowsN; i++) {
    const y = hzY + i * pitch;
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
  /** U4 (market review S4 — THE PRESENTER EARNS HIS FRAME): the full
   *  element LIST in narration order. The sentence index rotates the
   *  active datum per sentence — the hand follows the argument instead of
   *  parking on one rect (or in the gutter) for the whole beat. When
   *  present, this wins over `datum`/`pointAt`. */
  datumList?: Array<{ x: number; y: number; w: number; h: number; hand?: 'point' | 'palm' | 'fist' }>;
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
  /** VFX-ROUND-5 / U-NEXT-1c (THE HEAD-SHAKE): a 0..1 envelope that drives a
   * lateral NO-shake on the presenter's head — the head sweeps ±12° at
   * ~2.5Hz on the scene's own clock. The 'not useful' cascade shakes its
   * head at every strike sentence. */
  headShake?: number;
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
    headYawChase, lookChase, headShake = 0,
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
  // U5 (market review S3): every companion staging joins the rig registry
  // at PRESENTER_SIDE — one registered side scale across the film (the old
  // 1.55 cap left the companion drifting against the 2.05 editorial host).
  const rig = Math.min(rigIn, RIG.PRESENTER_SIDE);
  void groundYIn;
  // ── U4 (market review S4 — THE PRESENTER EARNS HIS FRAME) ─────────────────
  // Datum rotation: the sentence index picks the element under
  // discussion; the glance leads the arm by 200ms; the fingertip lands
  // with a tap accent. The U1c edge law + reach clamp below are unchanged
  // — they finally get correct, per-sentence targets.
  const datumList = Array.isArray(opts.datumList) && opts.datumList.length
    ? opts.datumList : null;
  const activeIdx = datumList ? Math.min(datumList.length - 1, g.sentenceIndex) : -1;
  const rotated = datumList ? datumList[activeIdx] : undefined;
  // the sentence's onset in BEAT-clock ms (drawStickmanV2 consumes g.t).
  const onsetBeatMs = g.beatT - g.sentenceOnsetT;
  const U4_LEAD_MS = 200;
  // U4 rotation transit (scrub-safe, pure f(t)): on every sentence change the
  // contact target EASES from the previous datum to the new one over 480ms
  // (starting one glance-lead after the onset). The arm therefore TRAVELS
  // datum-to-datum instead of snapping back to the raw pose between
  // sentences — the presenter keeps touching the data through the whole
  // beat, and the transit path grazes only the DECLARED contact surfaces.
  let rotated2 = rotated;
  if (rotated && datumList && activeIdx > 0) {
    const prev = datumList[activeIdx - 1];
    const bp2 = clamp01((g.sentenceOnsetT - U4_LEAD_MS) / 480);
    if (bp2 > 0 && bp2 < 1) {
      const e2 = easeOutCubic(bp2);
      rotated2 = {
        x: prev.x + (rotated.x - prev.x) * e2,
        y: prev.y + (rotated.y - prev.y) * e2,
        w: prev.w + (rotated.w - prev.w) * e2,
        h: prev.h + (rotated.h - prev.h) * e2,
        hand: rotated.hand,
      };
    }
  }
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
  const aim = rotated2 ?? datum ?? pointAt;
  // U4/S4 ROOT FIX (the report's own root cause — “reach is capped at 300×rig
  // and silently degrades”): the 300×rig constant is a fantasy — the real
  // skeletal arm span measures ~118×rig px (root-shift included, saturation
  // measured empirically: the hand stops tracking the target at 168px from
  // the station at rig 1.42). The reach model now matches the arm that
  // actually renders: datum edges inside the span LAND (a real touch),
  // targets beyond it degrade to the honest point at 95% of the TRUE span
  // (the arm fully extended toward the data — never a servo-locked
  // pretending-to-touch). The tap accent below only fires on real landings.
  let aimInReach = true;
  let contact2 = contact ?? (aim
    ? (() => {
        const edgeX = faceDir === 'left'
          ? aim.x + (aim.w ?? 0) + 10
          : aim.x - 10;
        const edgeY = aim.y + Math.min((aim.h ?? 0) * 0.42, 130);
        const reach = 118 * rig;
        const dx = edgeX - x;
        const dy = edgeY - (groundY - 120);
        const outOfReach = Math.hypot(dx, dy) > reach;
        aimInReach = !outOfReach;
        // F16: an unreachable edge degrades to an honest POINT at the true
        // span boundary IN THE DATUM'S DIRECTION — the arm extends toward the
        // content at its natural length (VLM: the old clamp shipped the raw
        // unreachable target, so the straightened arm aimed at empty wall).
        // U4: a rotated datum engages the contact ONCE (the first sentence's
        // glance-lead) and it stays LIVE for the whole beat — the arm tracks
        // the lerped rotation target datum-to-datum and never snaps back to
        // the raw pose between sentences (the snap swept the hand through
        // content mid-beat; the sweep caught it).
        return {
          x: outOfReach ? (faceDir === 'left' ? x - reach * 0.95 : x + reach * 0.95) : edgeX,
          y: outOfReach ? (groundY - 120) + (dy / (Math.hypot(dx, dy) || 1)) * reach * 0.95 : edgeY,
          hand: (aim.hand ?? 'point') as 'point' | 'palm' | 'fist',
          easeAt: rotated ? U4_LEAD_MS : undefined,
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
  // U-5 (VFX review — THE SCARF-GRAB SHOCK TAKE on the key beats): through
  // each reaction window's first 600ms the near hand solves BACK to the
  // scarf tail — the figure physically grabs the tail the verlet wind is
  // pulling (the C4 signature-gesture grammar the editorial host already
  // runs; personality is repetition). The datum contact resumes exactly
  // after the window — pure f(t), scrub-safe.
  {
    const r0s = reactionStart(g.s.sceneKey, g.t, g.d);
    if (r0s >= 0 && g.t - r0s < 600) {
      contact2 = { x: x + nudge - 26, y: groundY - 158, hand: 'palm' };
    }
  }
  // U2 (December 2026 review, Part 3 — THE CALM STATEMENT POOL): the
  // presenting hosts no longer all ship the identical 'present' stance.
  // Each scene's presenter keys deterministically into a three-pose calm
  // pool (present / presentLow / palmTable — forearms low, elbows never
  // near the shoulder line, the private-bank register). Pure f(sceneKey)
  // — scrub-safe, and the rotation kills the one-stance template read.
  const CALM_POOL = ['present', 'presentLow', 'palmTable'] as const;
  const calmKey = hashStr(String(g.s.sceneKey ?? 'host') + '\u00b7pool');
  const gestureIn = gesture === 'present'
    ? CALM_POOL[Math.floor(calmKey * CALM_POOL.length) % CALM_POOL.length]
    : gesture;
  // sentence-keyed gesture cycle (hashStr returns a float 0..1 — floor it
  // into the cycle's index space)
  const gid = hashStr(g.sentenceId ?? `${x}`);
  const cycle = ['talkB', gestureIn, 'talkC', gestureIn, 'pointR', 'talkA'];
  const gi = Math.floor(gid * cycle.length) % cycle.length;
  let pose = blendPose(
    Stickman.poseAt(g.t, { gesture: gestureIn, speaking: g.speaking, seed, sentenceId: g.sentenceId, prevSentenceId: g.prevSentenceId, sentenceT: g.sentenceT, wordTimes: g.gWordTimes, words: g.wordTexts, pointBias: faceDir }),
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
    // F-DIR-4 (r2 review — the identical runway ~17x): the runway length
    // and cadence now vary deterministically per staging seed (560-840px,
    // 0.95-1.25x cadence) — same planted-stride law, different arrival
    // personality, no two consecutive stagings walk alike.
    const runVar = hash01(seed * 3.31);
    const runway = 560 + runVar * 280;
    const cadence = 0.95 + hash01(seed * 7.77) * 0.3;
    const from = faceDir === 'left' ? px + runway : px - runway;
    const w = walkIn(walkClock, from, px, 1100 / cadence, POSES[gesture] ?? POSES.present, rig, seed + 1.7);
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
  // U4 glance-lead: with a rotated datum the head/pupils chase the ACTIVE
  // element over the 300ms after the sentence onset — the arm's contact
  // only begins easing at onset+200 — so the presenter LOOKS before he
  // points (anticipation on the cheapest channel the rig owns).
  if (rotated) {
    const yawP = clamp01(g.sentenceOnsetT / 300);
    const yawSign = (rotated.x + (rotated.w ?? 0) / 2) < px ? -1 : 1;
    pose.headYaw = clamp(
      (pose.headYaw ?? 0) * 0.2 + yawSign * AMP.headYawDeg * yawP,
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
  // VFX-ROUND-5 / U-NEXT-1c: the lateral NO-shake rides the pose's own
  // headYaw channel (the oscillation keys to the beat clock t so every
  // frame samples a different phase — inter-frame displacement is the read)
  if (headShake > 0.02) {
    pose = { ...pose, headYaw: (pose.headYaw ?? 0) + Math.sin(g.t / 64) * 12 * headShake };
  }
  // ── UP-3: THE 3D SUBJECT LAYER (whitelisted stages, assets ready) ───────
  // Whitelist discipline: ONLY stages whose host carries no contact verb —
  // the 3D loops own the presenter verbs (walk/present/think/wave) but the
  // film's hand-on-data grammar stays the 2D rig's job (the loops' point
  // cannot solve onto a scene's declared datum rect). A scene earns the 3D
  // subject by key; every other stage keeps the certified 2D draw.
  const V3_SCENES = new Set(['c2-lead', 'c3-segregation']);
  if (V3_SCENES.has(String(g.s.sceneKey ?? '')) && loops3dReady() > 0) {
    const v3Loop = (walkOpt && walkPhase !== undefined) ? 'walk'
      : (gesture === 'serious' ? 'think'
        : gesture === 'wave' ? 'wave'
          : 'present') as 'walk' | 'think' | 'wave' | 'present';
    drawLoop3dGroundShadow(ctx as never, px, groundY, rig, alpha, 1);
    const ok3d = drawStickmanV3(ctx as never, px, groundY, g.t, {
      pose3d: v3Loop, rig, alpha, faceDir, seed,
    });
    if (ok3d) {
      const band = loop3dBand(v3Loop, px, groundY, rig);
      registerRect(`stickman3d@${Math.round(px)},${Math.round(groundY)}`, band.x, band.y, band.w, band.h, 'host');
      registerFigure(g.s.sceneKey, `${g.s.sceneKey}-host`, 'participant', rig, H, true);
      return; // the 3D subject replaces the 2D draw on this stage
    }
  }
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
    // U6 (market review — AMPLITUDES SCALE BY RIG): the accent-driven terms
    // multiply by ampFor(rig) so the 1.45 side host shows the same
    // SCREEN-SPACE squash the 2.05 editorial host does.
    squash: (walkPhase !== undefined ? Math.max(0, Math.sin(walkPhase * Math.PI * 2) * 0.5) : 0)
      + smr * 0.08 * ampFor(rig).accent,
    stretch: (walkPhase !== undefined ? Math.max(0, -Math.sin(walkPhase * Math.PI * 2) * 0.4) : 0)
      + (g.speaking ? launchPulse(g.beatT, g.wordTimes) * 0.5 * ampFor(rig).accent : 0),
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
  // U4 tap accent: when the hand ARRIVES on a rotated datum it can actually
  // LAND on (the sentence's glance-lead + the 480ms travel, and the datum
  // inside the arm's real span), the touch fires one impact ring + a gold
  // contact flash at the landing point — the "he actually touched it" event.
  // Out-of-reach datums do NOT tap (a ring in empty air reads as a glitch).
  if (rotated && aimInReach && contact2 && contact2.easeAt !== undefined) {
    // U4: the tap fires on EVERY datum arrival after the first — the ring
    // lands with the hand (the sentence's glance-lead + the 480ms travel).
    const arrival = activeIdx === 0
      ? contact2.easeAt + 480
      : onsetBeatMs + U4_LEAD_MS + 480;
    const dtap = g.t - arrival;
    if (dtap >= 0 && dtap < 320) {
      impactRing(ctx, contact2.x, contact2.y, g.t, arrival, 78, 1.35);
      ctx.save();
      ctx.globalAlpha = 0.85 * (1 - dtap / 320);
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.beginPath();
      ctx.arc(contact2.x, contact2.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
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
    // U7 (market review S6 — style hard floors): the shrink floor rises
    // 26 -> 30 — the AT1 caveat, the stress chips and every long legal chip
    // stay inside the phone-legible tier instead of shrinking to noise.
    while (tw + 96 > maxW && fit > 30) {
      fit -= 1;
      ctx.font = `700 ${fit}px ${FONT_UI}`;
      tw = ctx.measureText(text).width;
    }
    // UPGRADE-C completion (the FINMA class): copy that cannot fit ONE row
    // at the floor wraps to TWO rows inside the same plate — the plate
    // grows to 96px and the rows draw at the floor. Long legal copy stays
    // verbatim instead of overflowing its card.
    if (tw + 96 > maxW) {
      const wrapped = wrapText(ctx, text, maxW - 96, fit, 700);
      // F-QA-3 (r2 review — silent amputation): a chip that cannot fit two
      // rows at the floor now FAILS THE RENDER instead of silently eating
      // copy — the same law the chapter card's ghost-numeral check uses.
      if (wrapped.length > 2) {
        throw new Error(`qChip: copy cannot fit two rows at the 30px floor — widen maxW: "${text}" (${wrapped.length} rows)`);
      }
      rows = wrapped.slice(0, 2);
    }
  }
  const twoRow = rows.length > 1;
  const chipH = twoRow ? 96 : 58;
  const tn = tone === 'up' ? PALETTE.up : tone === 'down' ? PALETTE.down : tone === 'gold' ? PALETTE.goldDisplay : PALETTE.ink;
  ctx.save();
  ctx.font = `700 ${fit}px ${FONT_UI}`;
  // U7/SWEEP FIX (the 2-row plate over-claimed its width): a wrapped plate
  // measures its WIDEST ROW, not the full one-line text — the FINMA/PLAN
  // LIMITS/SHOCK chips registered up to 1400px-wide plates whose empty
  // right air plated the presenter's hip band at the drift peak.
  const tw2 = twoRow
    ? Math.max(...rows.map((r: string) => ctx.measureText(r).width))
    : ctx.measureText(text).width;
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
  // UP-E (r2 review F-DIR-3 — the identical payoff): the verdict chip lands
  // with the SAME settle in ten scenes. The land grammar now rotates three
  // deterministic registers (hash of the chip's own id): settle (the
  // certified original), strike (a champagne strike-line sweeps the plate's
  // underside) or glow (a tone halo breathes out around the land). Pure
  // f(land.t) — scrub-safe, guard-untouched (screen-space accents only).
  if (land) {
    const now = land.t;
    const grammar = Math.abs(hashStr(`qchip:${text}@${Math.round(y)}`)) % 3;
    if (grammar === 1) {
      const sw = clamp01((now - land.t0) / 320);
      if (sw > 0 && sw < 1) {
        ctx.save();
        ctx.strokeStyle = rgba(PALETTE.gold, 0.85 * (1 - sw * 0.4));
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + 14, y + chipH + 12);
        ctx.lineTo(cx + 14 + (cw - 28) * easeOutCubic(sw), y + chipH + 12);
        ctx.stroke();
        ctx.restore();
      }
    } else if (grammar === 2) {
      const gAge = now - land.t0;
      if (gAge > 0 && gAge < 640) {
        ctx.save();
        const gp = 1 - gAge / 640;
        ctx.strokeStyle = rgba(tone === 'down' ? PALETTE.downVivid : tone === 'up' ? PALETTE.upVivid : PALETTE.goldDisplay, 0.4 * gp);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx + cw / 2, y + chipH / 2, cw * 0.62 + (1 - gp) * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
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
 *  sites pass (ctx, text, t) — with ONE exception: an optional 4th y
 *  register (F-04) for scenes whose kicker shears at the frame top under
 *  the camera push. */
export function wrKicker(ctx: CanvasRenderingContext2D, text: string, t: number, y = 72): void {
  let a = clamp01((t - 120) / 400);
  // L18 (panel round — the kicker cropped at the frame top under the
  // push's end state): the kicker YIELDS as the camera scale passes
  // 1.10-1.14, exactly the chapter rail's law — the content owns the
  // frame at the push's deepest, the chrome returns as it settles.
  a *= 1 - clamp01((camState.scale - 1.10) / 0.04);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  // the watermark lockup ends near x 470 (58 + mark + name); the kicker
  // follows it on the same optical line
  const x = 508;
  // F-04: y=72 still sheared at y=0 under the 1.05 push + up-drift stack
  // (verified on the rendered frame); callers with the room to spare pass
  // a deeper register (compliance uses 96).
  // UPGRADE-C (kicker fit law): the compliance kicker measured 1317px from
  // x 566 — ending at 1883, grazing the frame bound; the worst camera stack
  // (truck +45 + drift +52 at scale ~1.04) pushed it ~100px further. The
  // kicker now shrinks to fit the 508..1760 run (floor 26) so every camera
  // state keeps it inside the frame.
  ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
  let kickerSize = LABEL_FLOOR;
  // U7: the kicker shrink floor joins the 30px tier (was 26).
  while (x + 58 + ctx.measureText(text).width > 1760 && kickerSize > 30) {
    kickerSize -= 1;
    ctx.font = `600 ${kickerSize}px ${FONT_UI}`;
  }
  ctx.fillStyle = rgba(PALETTE.gold, 0.85);
  ctx.fillRect(x, y - 3, 44, 6);
  ctx.font = `600 ${kickerSize}px ${FONT_UI}`; // UPGRADE-C: draw at the fitted size
  // UP-B (r2 review F-ART-4): tracked caps — 0.06 em on every kicker
  try { (ctx as unknown as { letterSpacing?: string }).letterSpacing = `${(kickerSize * 0.06).toFixed(2)}px`; } catch { /* engine without letterSpacing */ }
  ctx.fillStyle = PALETTE.goldDeep;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 58, y);
  try { (ctx as unknown as { letterSpacing?: string }).letterSpacing = '0px'; } catch { /* reset */ }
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
    wrBg(g, 'gold', true, true); // AD-4: deep vignette — flat-frame lift
    // ── FLAW FIX (Part 2 — the face-shot staging): the figure stood
    // dead-center with ~55% of the right frame empty, the ghost glyph
    // "in limbo", a startled brow, and the caption pill plating his
    // torso. The hook now splits: the FIGURE owns the left third (rig
    // 2.30 — the whole torso clears the 1-row pill band; only the shins
    // cross it, broadcast grammar), calm brow, presenting RIGHT toward
    // the promise chips which own the right column — the gesture cone
    // bridges the two blocks, no dead half.
    subjectHalo(ctx, W * 0.36, H * 0.48, 440, 0.92);
    // ── F-01 (December 2026 review — THE EMPTY LEFT HALF) ────────────────────
    // The hook's poster frame ran figure-center + chips-right with the whole
    // left quarter bare (the review's 'unbalanced poster frame' at 34.1s).
    // The left column now carries the beat's OWN hook argument as display
    // type — the film's question, top-left, where the eye lands first — so
    // the frame reads as a balanced editorial row: argument / presenter /
    // framework. Content-keyed (the VO's own line), drawn through
    // drawTextStack so the leading law applies, registered for the guard.
    {
      const qp = clamp01((t - 250) / 520);
      if (qp > 0) {
        ctx.save();
        ctx.globalAlpha = qp;
        const qLines = ['OWN EXCELLENT ASSETS.', 'STILL FRAGILE.'];
        setFont(ctx, 62, 700, FONT_DISPLAY);
        ctx.textAlign = 'left';
        ctx.fillStyle = PALETTE.goldDisplay;
        ctx.fillText(qLines[0], W * 0.055, H * 0.185);
        ctx.fillStyle = PALETTE.ink;
        ctx.fillText(qLines[1], W * 0.055, H * 0.185 + 76);
        // the underline tick — the film's statement grammar
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(W * 0.055, H * 0.185 + 112);
        ctx.lineTo(W * 0.055 + 420 * easeOutCubic(qp), H * 0.185 + 112);
        ctx.stroke();
        ctx.restore();
        registerText('pq:hookArg', W * 0.055 - 4, H * 0.185 - 52, 560, 172);
      }
    }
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
      // AD-4 (Part 2 §2.1 — THE FLAT-FRAME LIFT): the opening staging's
      // chip column rides a CREAM plate (the hero data surface) — the four
      // navy chips read as ink on paper and the frame's value spread
      // clears the rms-35 triage floor.
      {
        const plP = clamp01((t - 200) / 500);
        if (plP > 0) {
          ctx.save();
          ctx.globalAlpha = plP;
          ctx.fillStyle = '#F2ECDD';
          roundRect(ctx, chipX - 60, 258, 460, 452, 20);
          ctx.fill();
          ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
          ctx.lineWidth = 2.5;
          roundRect(ctx, chipX - 60, 258, 460, 452, 20);
          ctx.stroke();
          registerRect('pq:chipPaper', chipX - 60, 258, 460, 452);
          ctx.restore();
        }
      }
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
        // L15b (visual review — the caption ran 136px past the plate's right
        // edge): it shrink-fits the plate's inner width (floor 26).
        let flsz = 34;
        ctx.font = `600 ${flsz}px ${FONT_UI}`;
        while (ctx.measureText('FOUR LAYERS \u00b7 ONE SYSTEM').width > 322 && flsz > 26) {
          flsz -= 2;
          ctx.font = `600 ${flsz}px ${FONT_UI}`;
        }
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
  wrBg(g, 'gold', true, true); // AD-4
  // U2: the wide staging's CORE gates read the STAGING clock — the card,
  // rows and question chips build once on the hard cut and HOLD across the
  // wide beats; the per-beat arrivals (dependency card, leaves-out stamp)
  // keep the beat clock so each still lands fresh. No mid-sentence rebuild.
  const at = t;
  const st = g.stageT;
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
  const ap = clamp01(st / 180);
  if (ap > 0) {
    ctx.save();
    ctx.globalAlpha = ap;
    ctx.translate(0, (1 - easeOutCubic(ap)) * 42);
    card(ctx, cx0, cy0, cw, ch, { r: 24 });
    // AD-4 (Part 2 §2.1 — THE FLAT-FRAME LIFT): the statement's row zone
    // rides a CREAM inner panel (the hero data surface the value-mass law
    // asks for) — the five allocation rows read as ink on paper inside
    // the navy glass card, and the frame's value spread lifts over the
    // rms-35 triage floor.
    ctx.fillStyle = '#F2ECDD';
    roundRect(ctx, cx0 + 26, cy0 + 86, cw - 52, ch - 106, 14);
    ctx.fill();
    registerRect('pq:stmtPaper', cx0 + 26, cy0 + 86, cw - 52, ch - 106);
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
    // SB-3: the 'REDACTED' title-band note retires with the redaction device
    // — with real categories in the rows, the note was a dangling promise.
    // the asset rows — names anonymized (the chart cannot answer the
    // questions): a redaction bar as the name, the allocation bar and the
    // pct carry the content (R3: rows land within 300ms, staggered 60ms)
    // SB-3/U12 (Part 2 §2.3 / Part 3 U12 — REAL CATEGORIES): the five rows
    // shipped as 'REDACTED' plates — viewers could not parse the allocation
    // the scene exists to show (one reviewer read it as a rendering
    // placeholder). The rows now carry the real asset classes of a clean
    // UHNW book; the allocation bars are the content, not a privacy device.
    const rows = [
      { name: 'EQUITIES', pct: 34, tone: 'gold' },
      { name: 'PRIVATE', pct: 22, tone: 'up' },
      { name: 'BONDS', pct: 18, tone: 'up' },
      { name: 'PROPERTY', pct: 16, tone: 'muted' },
      { name: 'CASH', pct: 10, tone: 'muted' },
    ];
    rows.forEach((r, i) => {
      const rp = clamp01((st - i * 60) / 300);
      if (rp <= 0) return;
      const ry = cy0 + 116 + i * 78;
      const tn = r.tone === 'gold' ? PALETTE.goldDisplay : r.tone === 'up' ? PALETTE.upVivid : PALETTE.sage;
      ctx.globalAlpha = ap * Math.min(1, rp * 1.4);
      // the asset class — the real category, label-floor ink (SB-3: the
      // allocation the scene exists to show is finally parseable)
      ctx.fillStyle = '#1F2A40'; // dark ink on cream (inkDeep is porcelain)
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.fillText(r.name, cx0 + 44, ry + 13);
      // the allocation bar
      const bw = (cw - 348) * (r.pct / 40);
      ctx.fillStyle = rgba(PALETTE.track, 0.5);
      roundRect(ctx, cx0 + 240, ry + 2, cw - 348, 22, 8);
      ctx.fill();
      ctx.fillStyle = rgba(tn, 0.85);
      roundRect(ctx, cx0 + 240, ry + 2, Math.max(8, (cw - 348) * (r.pct / 40) * easeOutCubic(rp)), 22, 8);
      ctx.fill();
      ctx.fillStyle = '#1F2A40'; // dark ink on the cream paper (porcelain-on-cream was invisible)
      ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'right';
      // U4: the number lands WITH its bar — locked to the row's own ease so
      // the count and the ink arrive together (static numerals read as slides)
      // U2: the count keys to the STAGING clock — the bars never re-count on
      // a later beat of the same staging (the re-animating count was the
      // S1 replay's clearest tell).
      ctx.fillText(countUp(i * 60, 300, st, 0, r.pct, (v) => `${Math.round(v)}%`), cx0 + cw - 34, ry + 14);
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
        ctx.fillStyle = '#1F2A40'; // dark ink on the cream paper (SB-3/AR-4 companion: porcelain-on-cream was invisible)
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
    // U2: the question chips are CORE staging — the staging clock gates them.
    const qp = clamp01((st - qT0 - i * 180) / 480);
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
    // L15 FIX (visual review — the notes ran 84-149px past their chips):
    // the note shrinks to the chip's own width (+30px of deliberate
    // overhang) instead of drawing at the label floor unmeasured.
    ctx.fillStyle = PALETTE.inkSoft;
    let nsz = LABEL_FLOOR;
    ctx.font = `400 ${nsz}px ${FONT_UI}`;
    while (ctx.measureText(qd.note).width > qw - 74 && nsz > 28) {
      nsz -= 2;
      ctx.font = `400 ${nsz}px ${FONT_UI}`;
    }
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
  // the third chip's band en route to the dependencies card); the chip
  // PLATES declare too (qChip registers its own plate ids).
  declareHostContact('pfq:q0', 'pfq:q1', 'pfq:q2',
    'qchip:WHO HOLDS IT?@205', 'qchip:WHAT LAW APPLIES?@333', 'qchip:WHEN CAN YOU USE IT?@461');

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
      // UP-6 (December 2026 review — the deps card was one of the nine
      // negative-leading stacks: 42px rows on a 34px pitch, the ascenders
      // of row 2 printed through the descenders of row 1). The stack now
      // draws through drawTextStack — the leading law's pitch (>= 1.18x
      // size) makes the defect unrepresentable, and the call registers its
      // (size, pitch) pair for the font-floor gate's new leading assert.
      drawTextStack(ctx, depLines, bx + 26, byy + 81, LABEL_FLOOR, {
        weight: 600, fg: PALETTE.ink, maxWidth: bw - 52,
        registerId: 'pfq:depStack',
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
    // U5/U4: the wide's datum follows the SENTENCE'S subject — the
    // dependencies card on its beat, the portfolio card itself on the
    // leaves-out beat (the old fixed deps rect pointed at empty space the
    // moment the card was absent — the "points at nothing" class).
    datum: s.dependencies
      ? { x: W * 0.515, y: H * 0.575, w: W * 0.26, h: 138, hand: 'point' }
      : { x: cx0, y: cy0, w: cw, h: ch, hand: 'point' },
    walk: true, // R1(c): the host walks in on the cut instead of teleporting
    // F-DIR-4 (r2 review — the identical re-walk): the wide staging's host
    // re-ran the same runway on EVERY beat of the group; the walk is a
    // staging event (sceneT clock), so beats 2-3 hold the arrival.
  });
}

// ── the four glass layers ────────────────────────────────────────────────────

const LAYERS = [
  { n: 'I', name: 'JURISDICTION\n& CURRENCY', note: 'governed · held\n· spent', tone: 'up' },
  // C1.5 (market review — card II is the palette outlier): the custody
  // pillar joins the emerald family its siblings run (the copper register
  // is reserved for actual risk callouts, not one pillar of four), and the
  // title fits ONE row per line inside the plate ('COUNTERPARTIES'
  // overflowed the 297px interior and broke the row rhythm at II).
  { n: 'II', name: 'CUSTODY &\nCOUNTERPARTY', note: 'who holds it\n· owes you', tone: 'up' },
  // VFX-ROUND-3 / UP-F: pillar III kept the one-off gold register after its
  // sibling II was normalized (C1.5) — the run read as three emerald pillars
  // and one grey outlier ("a hover state frozen mid-animation" on the
  // full-frame pass). LEGAL PROTECTION joins the emerald family; gold stays
  // reserved for risk callouts, per the film's own C1.5 law.
  { n: 'III', name: 'LEGAL\nPROTECTION', note: 'what it does\n· does not', tone: 'up' },
  { n: 'IV', name: 'LIQUIDITY', note: 'whether you\ncan wait', tone: 'up' },
];

export function fourLayersScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  // S5/window-prop fix: the room window grazed pillar IV — furniture off
  wrBg(g, 'up', false, true); // AD-4: deep vignette
  wrKicker(ctx, 'FOUR CONTROLLABLE LAYERS', t);

  // FLAW FIX (render-time edge graze, guard-caught 14px on pillar I under
  // the entrance camera push): the pillar run pulls in (0.07W -> 0.083W,
  // plates 0.17 -> 0.165) so the leftmost glass plate clears the frame
  // bound at every camera state AND the run's right end keeps its gutter
  // off the presenter's corridor.
  // VFX-ROUND-4 / F-06a (THE FOUR LAYERS READ AS ONE STRUCTURE): the four
  // glass pillars in a horizontal row read as four SEPARATE columns — but
  // the film's own argument is a STACK (jurisdiction under custody under
  // protection under liquidity — one exposure built from four layers).
  // Benchmark: Ray Dalio's "How The Economic Machine Works" stacked
  // transaction layers; Kurzgesagt's single-tower infographics. The run
  // becomes ONE tower: a navy plate of four horizontal strata separated by
  // dashed hairlines, each stratum FILLING as its name is SPOKEN in the
  // staging sentence (“…jurisdiction and currency; custody and
  // counterparties; legal protection; and liquidity”) — the fill onsets
  // are the sentence's own word onsets under the estimate model
  // (jurisdiction 2.52s / custody 4.07s / protection 6.01s / liquidity
  // 6.96s on the staging clock), so the structure builds IN the narration's
  // cadence, not on a 320ms-per-pillar stage cue.
  const x0 = W * 0.09, tw = W * 0.545, ty = H * 0.185, th = H * 0.49;
  const sh = th / 4;
  // U2: the strata are CORE staging — the staging clock gates them (the
  // run's second beat never re-lands the tower).
  const st = g.stageT;
  const pillarRects: Array<{ x: number; y: number; w: number; h: number }> = [];
  // SWEEP/U4: the presenter's fingertip taps each stratum's edge as the
  // narration names it — the touched strata + their registrations are the
  // DECLARED contact surface.
  declareHostContact('layers:pillar0', 'layers:pillar1', 'layers:pillar2', 'layers:pillar3');
  // F-ANI-1b (r2 review — frozen onsets): the four strata fills rode frozen
  // constants. They now derive from the SPOKEN layer names at runtime
  // (jurisdiction / custody / legal / liquidity, beat clock, minus the
  // staging lead-in) — the frozen set stays as the fallback.
  const layerWords = ['jurisdiction', 'custody', 'legal', 'liquidity'];
  const LAYER_FILL_AT = layerWords.map((w, i) => {
    const at = wordOnsetMs(g.wordTimes, g.wordTexts, w);
    return at >= 0 ? at - 70 : [2522, 4071, 6011, 6955][i];
  });
  const towerP = clamp01((st - 260) / 760);
  if (towerP > 0) {
    ctx.save();
    ctx.globalAlpha = towerP;
    const ent = entranceOffset(towerP, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 60); // UP-E
    ctx.translate(ent.dx, ent.dy);
    // the tower plate
    card(ctx, x0, ty, tw, th, { r: 18 });
    // the dashed strata dividers
    ctx.strokeStyle = rgba(PALETTE.gold, 0.30);
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + 14, ty + i * sh);
      ctx.lineTo(x0 + tw - 14, ty + i * sh);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    LAYERS.forEach((L, i) => {
      const sy = ty + i * sh;
      const onScreenName = L.name.split('\n').join(' ');
      const onScreenNote = L.note.split('\n').join(' ');
      // the WORD-KEYED fill — each stratum washes emerald as its own name
      // is spoken (grows in from the right, a page filling toward its
      // numeral; the unfilled strata stay dashed compartments)
      const fill = clamp01((st - LAYER_FILL_AT[i]) / 650);
      const inset = { x: x0 + 18, y: sy + 12, w: tw - 36, h: sh - 24 };
      if (fill > 0) {
        ctx.save();
        ctx.beginPath();
        roundRect(ctx, inset.x, inset.y, inset.w, inset.h, 10);
        ctx.clip();
        // AD-4 (Part 2 §2.1 — THE FLAT-FRAME LIFT): the filled stratum now
        // carries a real VALUE step — cream paper fills in with the wash
        // (the tower visibly LOADS as the narration names each layer), not
        // a 0.20 whisper the feed cannot register. The emerald stays on
        // the accent bar; the names ride ink on cream.
        const fw = inset.w * easeInOutSine(fill);
        ctx.fillStyle = rgba('#F2ECDD', 0.94 * fill);
        ctx.fillRect(inset.x + inset.w - fw, inset.y, fw, inset.h);
        // the left accent bar
        ctx.fillStyle = rgba(PALETTE.upVivid, 0.85);
        ctx.fillRect(inset.x, inset.y, 7, inset.h);
        ctx.restore();
      }
      // the stratum's outline — dashed while empty, solid emerald once
      // its fill completes
      ctx.strokeStyle = fill >= 1 ? rgba(PALETTE.upVivid, 0.55) : rgba(PALETTE.gold, 0.28);
      ctx.lineWidth = 2;
      ctx.setLineDash(fill >= 1 ? [] : [9, 7]);
      roundRect(ctx, inset.x, inset.y, inset.w, inset.h, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      // the roman numeral + the editorial dash (the target read:
      // "I — JURISDICTION & CURRENCY" on one line)
      ctx.fillStyle = fill >= 1 ? PALETTE.goldDeep : rgba(PALETTE.goldDisplay, 0.62);
      ctx.font = `700 52px ${FONT_DISPLAY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(L.n, inset.x + 24, sy + sh / 2 - 12);
      ctx.fillText('—', inset.x + 100, sy + sh / 2 - 12);
      // the name — teal once the stratum is filled (the emerald family the
      // review asked for), ink while pending
      ctx.fillStyle = fill >= 1 ? PALETTE.upVivid : rgba(PALETTE.ink, 0.66);
      ctx.font = `700 40px ${FONT_UI}`;
      ctx.fillText(onScreenName, inset.x + 132, sy + sh / 2 - 12);
      // the note — dark register on the cream-filled strata (inkSoft is porcelain)
      ctx.fillStyle = fill >= 1 ? '#33415C' : rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `600 34px ${FONT_UI}`;
      ctx.fillText(onScreenNote, inset.x + 74, sy + sh / 2 + 25);
      registerRect(`layers:pillar${i}`, x0, sy, tw, sh);
      pillarRects.push({ x: x0, y: sy, w: tw, h: sh });
    });
    ctx.restore();
  }
  // C1.4 + U3: the sentence-accent walk retargets the stratum the
  // narration is CURRENTLY filling (its word-keyed onset window) — the
  // tower reads as a guided build, not a loop.
  if (pillarRects.length === 4) {
    const hl = LAYER_FILL_AT.findIndex((at) => st >= at && st < at + 650);
    if (hl >= 0) sentenceAccent(ctx, g.sentenceOnsetT, pillarRects[hl], 'walk');
  }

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
      // VFX-ROUND-4 / F-06a: the plinth is the TOWER's base — the full
      // stack's width, flush under its foot line, clear of the caption
      // band at every camera state (bottom 775 → ~806 under the breathing
      // zoom's 1.15 end state, above the 1-row clearance band 824+).
      const by = ty + th + 10;
      const bh = 36;
      ctx.save();
      ctx.globalAlpha = tp;
      // the governance connector
      ctx.fillStyle = rgba(PALETTE.gold, 0.22);
      roundRect(ctx, x0, by, tw, bh, 14);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.6);
      ctx.lineWidth = 2;
      roundRect(ctx, x0, by, tw, bh, 14);
      ctx.stroke();
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GOVERNANCE — THE FIFTH CONNECTOR', x0 + tw / 2, by + bh / 2);
      ctx.restore();
      // C1.4: the travelling glowBlob pulse (r=130 gold every 900ms, forever)
      // is DELETED — it repeatedly washed over the pillar names and notes
      // and read as a screensaver; the per-sentence walk above isolates one
      // pillar at a time instead.
      // VFX-ROUND-4 / F-06a: the ONE COMBINED STRESS TEST teaser chip is
      // RETIRED — the caption already speaks the line ("them through one
      // combined stress test"), and under the breathing zoom's 1.15 end
      // state the chip's plate overlapped the tower's first stratum (the
      // chip duplicated the caption AND collided; the plinth below carries
      // the tease on its own).
    }
  }

  // SWEEP: 0.86W -> 0.85W — the hip band survives the breathing zoom's
  // 1.15 state at the frame edge with margin.
  sideHost(g, W * 0.86, {
    gesture: 'present', seed: 8, rig: 1.45, faceDir: 'left',
    // U4: the pillar LIST in narration order — the hand walks the four
    // layers as the sentence names them (one pillar per sentence, with the
    // glance-lead and the tap accent), instead of parking on the run's
    // near edge for both beats.
    // VFX-ROUND-4 / F-06a: the datum list walks the four STRATA (top to
    // bottom) as the narration names them — the hand tours ONE tower now,
    // not four pillars.
    datumList: [0, 1, 2, 3].map((i) => ({
      x: x0, y: ty + i * sh, w: tw, h: sh, hand: 'point',
    })),
    walk: true, groundY: H * 0.64,
  });
  registerHeroObject(g.s.sceneKey, 'four-pillars', tw, th, W, H);
}

// ── the three columns: LEGAL SYSTEM / CUSTODY LOCATION / CURRENCY ────────────

const COLUMN_DEFS = [
  { name: 'LEGAL SYSTEM', q: 'Where is the entity that owns the asset governed?', tone: 'gold' },
  { name: 'CUSTODY LOCATION', q: 'Where and through whom is the asset held?', tone: 'up' },
  { name: 'CURRENCY', q: 'In which currency will its value ultimately be spent?', tone: 'down' },
];

export function threeColumnsScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  // C2.1 (market review — the green window prop is noise): furniture off —
  // the faint top-right window was never referenced by the narration.
  wrBg(g, 'up', false, true); // AD-4: deep vignette
  wrKicker(ctx, 'SEPARATE THREE QUESTIONS', t);
  // U2: the columns are CORE staging — the staging clock gates them; the
  // four-beat run never re-lands the card row.
  const st = g.stageT;

  // the asset card on top
  const asset =
    s.example === 'swiss' ? 'U.S. SHARES IN A SWISS ACCOUNT'
    : s.example === 'domestic' ? 'AN INTERNATIONAL FUND, ONE DOMESTIC ACCOUNT'
    : 'ONE ASSET · THREE SEPARATE ANSWERS';
  const aAp = clamp01((st - 150) / 560);
  if (aAp > 0 && !s.costs) { // F15: the costs banner owns this band when present — no z-fight
    ctx.save();
    ctx.globalAlpha = aAp;
    ctx.translate(0, (1 - easeOutCubic(aAp)) * -30);
    qChip(ctx, asset, W * 0.5, H * 0.155, { tone: 'gold', align: 'center', size: 36 });
    ctx.restore();
  }

  const cw = W * 0.22, gap = W * 0.024, x0 = W * 0.075, cy = H * 0.26, chh = H * 0.42;
  const colRects: Array<{ x: number; y: number; w: number; h: number }> = [];
  COLUMN_DEFS.forEach((C, i) => {
    const cp = clamp01((st - 380 - i * 260) / 680);
    if (cp <= 0) return;
    const cx = x0 + i * (cw + gap);
    ctx.save();
    ctx.globalAlpha = cp;
    const ent = entranceOffset(cp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 46); // UP-E
    ctx.translate(ent.dx, ent.dy);
    card(ctx, cx, cy, cw, chh, { r: 18 });
    // the column head
    ctx.fillStyle = rgba(PALETTE.gold, 0.14);
    roundRect(ctx, cx, cy, cw, 64, 18);
    ctx.fill();
    ctx.fillStyle = PALETTE.goldDeep;
    // BUG-C round 2 (December 2026 user report — TEXT OUT OF ITS BOX): the
    // head drew at a fixed 42px — 'CUSTODY LOCATION' measured past the
    // card's own right edge and its final glyph clipped ('CUSTODY LOCATIO|'
    // at 107s). The head shrink-fits the card interior (bound cw-44, floor
    // 28) exactly like the attribute row below it.
    let headSize = LABEL_FLOOR;
    ctx.font = `700 ${headSize}px ${FONT_UI}`;
    while (ctx.measureText(C.name).width > cw - 44 && headSize > 28) {
      headSize -= 2;
      ctx.font = `700 ${headSize}px ${FONT_UI}`;
    }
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
        // F-14 (VFX review — the attribute header overflows its card on
        // both sides): 'DOMESTIC BROKERAGE' at the fixed 40px register ran
        // past the 422px card's borders. The attribute now shrink-fits the
        // card's interior (bound cw-44, floor 28) — the drawn ink and the
        // plate can no longer disagree on any example variant.
        let aSize = TYPE_FLOOR;
        ctx.font = `600 ${aSize}px ${FONT_UI}`;
        while (ctx.measureText(attr[i]).width > cw - 44 && aSize > 28) {
          aSize -= 2;
          ctx.font = `600 ${aSize}px ${FONT_UI}`;
        }
        ctx.fillStyle = PALETTE.ink;
        ctx.fillText(attr[i], cx + cw / 2, cy + 130);
        // the jurisdiction flag chip
        // C2.1: the note leaves the dimmest tier — inkSoft carries it.
        ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
        ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
        // crop-verify fix: the note wraps to the card's interior (the
        // longest note ran to the card's left border)
        const note = s.example === 'domestic'
          ? ['companies may be overseas', 'custody may not be', 'one answer for three'][i]
          : ['still U.S. assets', 'part of the framework', 'economics unchanged'][i];
        // UP-6: the note stack draws through the leading law — the old hand
        // loop ran 42px rows on a 40px pitch (negative leading), and its
        // third descender row printed through the question's top row (the
        // guard's text pass convicted the pair at 107s). Two rows max,
        // pitch >= 1.18x, registered.
        const noteLines = wrapText(ctx, note, cw - 68, LABEL_FLOOR, 400).slice(0, 2);
        drawTextStack(ctx, noteLines, cx + cw / 2, cy + 182, LABEL_FLOOR, {
          weight: 400, align: 'center', fg: rgba(PALETTE.ink, 0.62),
          maxWidth: cw - 68, registerId: `cols:note${i}`,
        });
      }
    }
    // C2.1 (market review — “cards visibly unfinished, bodies nearly
    // empty”): the question is the card's DEFINING content — it now draws
    // on EVERY beat of the staging (bottom-anchored), not only when a beat
    // passes the questions prop. No card ever ships as a bare header.
    {
      const qp = clamp01((st - 600 - i * 420) / 640);
      if (qp > 0) {
        ctx.globalAlpha = cp * qp;
        // SWEEP FIX (cols:q2 cardPad): the longest question wrapped to FOUR
        // rows and ran 24px past its own card's bottom edge. Three rows max,
        // bottom-anchored INSIDE the card at every wrap count.
        // F-31 (VFX review — the card-3 body ends mid-clause '…ultimately
        // be'): the slice(0,3) amputated the tail of 'In which currency
        // will its value ultimately be spent?' — a silent mid-clause cut.
        // The question now shrink-fits (38 → 30px floor) until the WHOLE
        // clause fits the rows the card allows, and the wrap cap rises to
        // four rows (the question block is bottom-anchored with vertical
        // room to spare — never truncate beats never amputate).
        // F-14 iter-2 (VLM on the AFTER frame: the 4-row cap let the
        // question's top row ride into the note band — the domestic note
        // 'one answer for three' plated the question's first row). The cap
        // returns to THREE rows with a harder shrink (floor 30, the
        // must-read floor) — the whole clause still ships, the note keeps
        // its own band.
        let qSize = LABEL_FLOOR + 4;
        ctx.font = `600 ${qSize}px ${FONT_UI}`;
        let qlines = wrapText(ctx, C.q, cw - 72, qSize, 600);
        while (qlines.length > 3 && qSize > 30) {
          qSize -= 2;
          ctx.font = `600 ${qSize}px ${FONT_UI}`;
          qlines = wrapText(ctx, C.q, cw - 72, qSize, 600);
        }
        const qRow = qSize > 34 ? 42 : 38;
        ctx.fillStyle = PALETTE.ink;
        qlines.forEach((ln: string, li: number) => {
          ctx.fillText(ln, cx + cw / 2, cy + chh - 90 - (qlines.length - 1 - li) * qRow);
        });
        registerText(`cols:q${i}`, cx + 40, cy + chh - 90 - qSize * 0.82 - (qlines.length - 1) * qRow, cw - 80, qlines.length * qRow);
      }
    }
    ctx.restore();
    registerRect(`cols:col${i}`, cx, cy, cw, chh);
    colRects.push({ x: cx, y: cy, w: cw, h: chh });
  });
  // U3 (a visible event per sentence): one column carries a walk-underline
  // per sentence onset — the three questions light up in narration order.
  if (colRects.length === 3) {
    sentenceAccent(ctx, g.sentenceOnsetT, colRects[g.sentenceIndex % 3], 'walk');
  }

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

  // SWEEP (hostBodyHip plated column 3's plate by 19px at the drift peak):
  // the station widens to 0.88W — the hip band clears the column run at
  // every certified camera state, and the U1c edge law still reaches.
  declareHostContact('cols:col0', 'cols:col1', 'cols:col2',
    'card@144,281', 'card@612,281', 'card@1081,281');
  sideHost(g, W * 0.88, {
    gesture: 'present',
    seed: 11, rig: 1.50, faceDir: 'left',
    // FLAW FIX (Part 2 — the walk-in briefcase covered the CURRENCY card's
    // body text at the feed): the U3 clear-air rule — the station clears
    // the column run by another 10px AND the carried prop stays home (the
    // presenter presents; a case parked over the content's words is
    // clutter, and the palm contact on the run's edge carries the verb).
    briefcase: false,
    // U4: the three columns in narration order — the hand walks the
    // argument (legal system → custody → currency) instead of parking on
    // the run's far edge for the whole 78-second staging.
    datumList: [
      { x: x0 + 0 * (cw + gap), y: cy, w: cw, h: chh, hand: 'palm' },
      { x: x0 + 1 * (cw + gap), y: cy, w: cw, h: chh, hand: 'palm' },
      { x: x0 + 2 * (cw + gap), y: cy, w: cw, h: chh, hand: 'palm' },
    ],
    walk: true, groundY: H * 0.645,
  });
  registerHeroObject(g.s.sceneKey, 'three-columns', cw * 3 + gap * 2, chh, W, H);
}

// ── currency matching: the liability side of the balance sheet ───────────────

export function currencyMatchScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'up', true, true); // AD-4: deep vignette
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
    // U2: the panels are CORE staging — the staging clock gates them; the
    // second beat never re-lands the pair.
    const pp = clamp01((g.stageT - 220 - i * 380) / 660);
    if (pp <= 0) return;
    // SWEEP (panels crossed the left frame edge by 56px under the exit
    // truck): the pair shifts right 0.07W -> 0.115W.
    const px = W * 0.115, pw = W * 0.62;
    ctx.save();
    ctx.globalAlpha = pp;
    ctx.translate(0, (1 - easeOutCubic(pp)) * 36);
    card(ctx, px, P2.y, pw, H * 0.245, { r: 20 });
    // AD-4 (Part 2 §2.1 — THE FLAT-FRAME LIFT): the verdict chip's zone
    // rides a CREAM inner panel (the hero data surface) — the comparison's
    // answer reads as ink on paper and the frame's value spread clears the
    // rms-35 triage floor.
    ctx.fillStyle = '#F2ECDD';
    roundRect(ctx, px + pw - 460, P2.y + 18, 430, H * 0.245 - 36, 14);
    ctx.fill();
    registerRect('cm:verdictPaper' + i, px + pw - 460, P2.y + 18, 430, H * 0.245 - 36);
    // who
    // C2.3: the investor labels leave the dimmest tier — the panels' names
    // and the ASSETS lines carry full ink (they ARE the comparison).
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(P2.who, px + 36, P2.y + 38);
    // spending vs assets
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.fillText(P2.spend, px + 36, P2.y + 92);
    ctx.fillStyle = rgba(PALETTE.ink, 0.9);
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
      // F-27 (December 2026 review — FX OFF ITS TARGET'S CLOCK): the ring
      // fired on a fixed t=2000 wall clock while the verdict chip keys to
      // the VO. The ring now fires on the SENTENCE onset (the same clock
      // the datum rotation and the verdict chip's own re-punch ride), so
      // the burst lands with the words that name the mismatch.
      if (ln && g.sentenceIndex >= 1 && g.sentenceOnsetT < 380) {
        impactRing(ctx, px + pw - 300, P2.y + 92, g.sentenceOnsetT, 0, 150, 1.4, PALETTE.down);
      }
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
        // L12 FIX (visual review — the question's 3rd row ran past the panel's
        // bottom): 34px in a 600px measure wraps to two rows that end inside
        // INVESTOR B's plate at every wrap count; the block registers as text.
        // iteration (the sweep's overflow pass: the rows at x 904.8 ran 54px
        // past panel B's right edge): the block moves INSIDE the panel —
        // left-aligned at the panel's own gutter, wrapped to its width.
        ctx.font = `400 34px ${FONT_UI}`;
        // iteration 2: the verdict paper owns the panel's right half down to
        // y 713 — the question wraps in the LEFT column only (paper left minus
        // the panel gutter).
        // iteration 3: the verdict paper owns the right half down to y 713 —
        // the question wraps in the LEFT column (712px) at two rows that
        // end inside the panel's bottom padding.
        const qLines = wrapText(ctx, 'will the assets still fund the liability when the rate moves?', pw - 478, 34, 400);
        qLines.forEach((ql: string, qi: number) => {
          ctx.fillText(ql, px + 34, P2.y + 172 + qi * 38);
        });
        registerText('cm:mismatchQ', px + 34, P2.y + 154, Math.ceil(Math.max(...qLines.map((ql: string) => ctx.measureText(ql).width))), qLines.length * 38 + 16);
      }
    }
    ctx.restore();
    registerRect(`cm:panel${i}`, px, P2.y, pw, H * 0.245);
  });

  sideHost(g, W * 0.845, {
    gesture: s.mismatch ? 'pointL' : 'present',
    seed: 14, rig: 1.50, faceDir: 'left',
    // U4 (market review S4/C2.3 — the fixed palm in the gap between the
    // panels is DELETED): the presenter walks the comparison itself —
    // panel A on its sentence, panel B on its sentence — with the
    // glance-lead + tap accent. The hand finally indicates the comparison
    // the narration is making.
    datumList: [
      { x: W * 0.115, y: H * 0.145, w: W * 0.62, h: H * 0.245, hand: 'palm' },
      { x: W * 0.115, y: H * 0.435, w: W * 0.62, h: H * 0.245, hand: 'palm' },
    ],
    groundY: H * 0.635,
  });
  // U4/SWEEP: the panels the hand touches are the DECLARED contact surface
  // (qChip-side plates + the card() plates both register).
  declareHostContact('cm:panel0', 'cm:panel1',
    'card@221,157', 'card@221,470',
    'qchip:MATCHED@221', 'qchip:A DIFFERENT PROBLEM@534', 'qchip:MISMATCH@534');
  registerHeroObject(g.s.sceneKey, 'match-panels', W * 0.62, H * 0.68, W, H);
}

// ── the compliance stack: FBAR / FATCA / PFIC ────────────────────────────────

export function complianceStackScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'down');
  // F-04 FIX (VFX review — the kicker's ascender band sheared at y=0 under
  // the 1.05 camera push + upward drift lobe; verified clipped on the
  // rendered frame): the kicker drops to the y=96 register — clear of the
  // frame edge at every certified camera stack.
  wrKicker(ctx, 'FOR AMERICANS: DIVERSIFICATION IS NOT THE END OF U.S. TAX OBLIGATIONS', t, 96);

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
  // UP-C (r2 review — LIVING DOCUMENTS): the scene's own audit note admits
  // '~24s VO vs ~3.2s of motion'. Each document now comes ALIVE on its own
  // sentence — lifts, its tab brightens, a champagne underline sweeps under
  // the title and the seal fires a pulse — the long hold becomes a
  // sentence-walked read. s1→FBAR, s2→FATCA, s3→PFIC (clamped, so the last
  // doc stays lit to the end of the beat).
  const docIdx = Math.min(2, Math.max(-1, g.sentenceIndex - 1));
  docs.forEach((D, i) => {
    const dp = clamp01((t - 300 - i * 420) / 700);
    if (dp <= 0) return;
    const dx = x0 + i * (dw + gap);
    const act = docIdx === i ? clamp01((g.sentenceOnsetT + 160) / 320) : 0;
    const actE = easeOutCubic(act);
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.translate(0, (1 - easeOutBack(dp)) * 54 - actE * 10);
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
    // the form tab — UP-C: the active doc's tab carries its own halo
    ctx.fillStyle = D.tone === 'down' ? PALETTE.down : D.tone === 'gold' ? PALETTE.gold : PALETTE.up;
    roundRect(ctx, dx + 26, dy - 20, dw - 52, 44, 8);
    ctx.fill();
    if (act > 0) {
      // U5/AD-1 (Part 3 — the sub-sentence beat): the halo also breathes on
      // the WORD-ACCENT clock (accentPulse, the statCards grammar) — the
      // active document answers every content word, not just the onset.
      const wacc = g.speaking ? accentPulse(g.beatT, g.wordTimes, g.wordTexts) : 0;
      glowBlob(ctx, dx + dw / 2, dy + 22, 130 + wacc * 70, D.tone === 'down' ? PALETTE.downVivid : D.tone === 'gold' ? PALETTE.goldDisplay : PALETTE.upVivid, actE * 0.22 + 0.20 * wacc);
    }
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
    // rule lines (the document body) — F-04 FIX (VLM read the four blank
    // hairlines as unfilled placeholder rules): the body text now sits ON
    // the ruled lines (a real filled form), the rules count drops to three
    // and starts at dy+212 so a three-row title never crowds the first
    // rule (F-04 round 2: 'Accounts' grazed the body's first line).
    ctx.strokeStyle = rgba('#8C8474', 0.4);
    ctx.lineWidth = 1.6;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(dx + 34, dy + 212 + r * 48);
      ctx.lineTo(dx + dw - 34, dy + 212 + r * 48);
      ctx.stroke();
    }
    // the body text rides the rules (dy+212 is the first rule's baseline)
    // AR-1 (Part 2 §2.2 — THE PHONE-GATE BODY): the 400-weight 42px gray
    // body collapsed into gray speckle at the 320px twin (only headers
    // survived). The body rises to the film's 46px READ register at 600
    // weight in full ink — the payload details survive the feed.
    const bp = clamp01((t - 900 - i * 420) / 560);
    if (bp > 0) {
      ctx.globalAlpha = dp * bp;
      ctx.fillStyle = '#1F2A40';
      ctx.font = `600 46px ${FONT_UI}`;
      const bl = wrapText(ctx, D.body, dw - 84, 46, 600);
      bl.forEach((ln: string, li: number) => ctx.fillText(ln, dx + dw / 2, dy + 212 + li * 48));
    }
    // the gold seal — F-04 FIX (an empty ring reads as a broken element;
    // VLM: 'unexplained empty gold circle'): the seal now carries a FILED
    // tick — the document's own state, stamped in gold.
    ctx.strokeStyle = rgba(PALETTE.gold, 0.75);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(dx + dw - 62, dy + dh - 44, 20, 0, Math.PI * 2);
    ctx.stroke();
    const sealP = clamp01((t - 1500 - i * 420) / 420);
    if (sealP > 0) {
      ctx.globalAlpha = dp * easeOutBack(sealP);
      ctx.strokeStyle = PALETTE.goldDeep;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dx + dw - 72, dy + dh - 44);
      ctx.lineTo(dx + dw - 63, dy + dh - 35);
      ctx.lineTo(dx + dw - 51, dy + dh - 54);
      ctx.stroke();
    }
    // UP-C: the active document's own events — the champagne underline
    // sweep under the title (the repo's sentenceAccent grammar) + a seal
    // pulse ring the moment its sentence lands.
    if (act > 0) {
      const uw = (dw - 68) * easeOutCubic(clamp01((g.sentenceOnsetT - 140) / 460));
      if (uw > 2) {
        ctx.strokeStyle = rgba(PALETTE.gold, 0.9);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dx + 34, dy + 178);
        ctx.lineTo(dx + 34 + uw, dy + 178);
        ctx.stroke();
      }
      impactRing(ctx, dx + dw - 62, dy + dh - 44, g.sentenceOnsetT, 0, 44, 0.9, PALETTE.gold);
    }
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
    gesture: ['count1', 'present', 'think'][Math.abs(17) % 3], seed: 17, rig: 1.45, faceDir: 'left', // UP-D
    // UP-C: the presenter's point RIDES the active document (s1→FBAR,
    // s2→FATCA, s3→PFIC) instead of parking on the run's near edge for
    // the whole beat — the contact is a walk, not a lean.
    pointAt: docIdx >= 0
      ? { x: x0 + docIdx * (dw + gap), y: dy, w: dw, h: dh, hand: 'point', touch: true }
      : { x: x0, y: dy, w: dw * 3 + gap * 2, h: dh, hand: 'point', touch: true },
  });
  // U4/SWEEP: the corrected reach model lands the fingertip ON the run's near
  // (right) edge — the touched documents are the DECLARED contact surface.
  declareHostContact('comp:doc0', 'comp:doc1', 'comp:doc2', 'comp:doc0t', 'comp:doc1t', 'comp:doc2t',
    'card@144,200', 'card@622,200', 'card@1100,200');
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
  // U2: the umbrella is CORE staging — the staging clock gates it; the
  // run's second beat never re-lands the canopy.
  const st = g.stageT;
  // the umbrella canopy — a champagne dome over the sub-funds
  const up = clamp01((st - 200) / 800);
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
    // the ribs — UP-C (r2 review — living data): rib k lights on its own
    // ~160ms slot of the staging's first sentence, so the dome ASSEMBLES
    // as the idea is spoken instead of printing at once.
    const ribT = g.sentenceIndex === 0 ? g.sentenceOnsetT : 9999;
    const ribs = [-0.72, -0.4, -0.13, 0.13, 0.4, 0.72];
    ribs.forEach((f, ri) => {
      const rr = easeOutCubic(clamp01((ribT - 120 - ri * 160) / 380));
      ctx.strokeStyle = rgba(rr > 0.02 ? PALETTE.goldDisplay : PALETTE.goldDeep, rr > 0.02 ? 0.85 : 0.5);
      ctx.lineWidth = 2.5;
      const rrY = uy + 12 + 74 * rr;
      ctx.beginPath();
      ctx.moveTo(ux, uy + 12);
      ctx.lineTo(ux + f * (uw / 2) * rr, rrY);
      ctx.stroke();
    });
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
    const fp = clamp01((st - 900 - i * 380) / 640);
    if (fp <= 0) return;
    const fx = ux + F.x * W, fy = H * 0.415, fw = W * 0.16, fh = H * 0.175;
    ctx.save();
    ctx.globalAlpha = fp;
    const ent = entranceOffset(fp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 40); // UP-E
    ctx.translate(ent.dx, ent.dy);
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
  const wp = clamp01((st - 1500) / 700);
  if (wp > 0) {
    ctx.save();
    ctx.globalAlpha = wp;
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.75);
    ctx.lineWidth = 6;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(ux, H * 0.435);
    // C2.4: the wall ENDS above the register/caveat chip band (y 640) — it
    // pointed at the chip instead of standing between the sub-funds.
    ctx.lineTo(ux, H * 0.582);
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
    // U7: the segregation label joins the 30px tier (was 26) and registers
    // as reading text — the legal-precision label over-clears, always.
    // BG-2 (Part 2 §2.8 — THE EDGE-CUT): the 76px left reserve covered the
    // ±52px drift but NOT the exit whip's ~90px lobe — the label's leading
    // glyphs crossed the frame bound for ~300ms at the beat exit (3 guard
    // hits, 17-21px deep, in the shipped master). The reserve doubles to
    // 130px: every camera state (whip + drift + exit truck) keeps the
    // label's ink inside the frame.
    while (segEnd - segW < 130 && segSize > 30) {
      segSize -= 1;
      ctx.font = `700 ${segSize}px ${FONT_UI}`;
      segW = ctx.measureText(segLabel).width;
    }
    const segX = Math.max(segEnd, 130 + segW);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(segLabel, segX, H * 0.40);
    registerText('vcc:segregation', segX - segW, H * 0.40 - 20, segW, 40);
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
