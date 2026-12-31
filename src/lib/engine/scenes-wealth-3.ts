/**
 * WR — THE WEALTH-RESILIENCE SCENES, part three.
 * The liquidity chapter and the combined stress test: the liquidity
 * calendar, the gated exit, the loan-to-value math, the three buckets,
 * "cash-like", the real liquidity number, the four shocks and the
 * exposure map (the film's save card).
 */

import { SceneCtx, declareOnScreenHeadline, wordOnsetMs, activeSentenceText } from './scene-context';
import { clamp01, easeOutCubic, easeOutBack, easeInOutSine, easeInOutCubic, window4, hash01, hashStr, fmtCountUp } from './easing';
import {
  PALETTE, rgba, paintBg, scenePlate, chapterFamily, card,
  roundRect, glowBlob, FONT_DISPLAY, FONT_UI, TYPE_FLOOR, LABEL_FLOOR, CAPTION_ZONE_TOP,
} from './theme';
import { impactRing, sparkles, subjectHalo, microShake, drawK3D, entranceOffset, strikeScale } from './effects';
import { registerRect, registerText, registerTextContrast, declareHostContact } from './collision';
import { accentPulse } from './stickman';
import { resolveProp } from './scene-props';
import { registerHeroObject } from './composition';
import { sourceTag, wrapText } from './charts';
import { wrBg, sideHost, qChip, wrKicker } from './scenes-wealth';
import { RIG } from './perception';

// ── the liquidity calendar: the next twenty-four months ──────────────────────

export function liquidityCalendarScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'up', true, true); // AD-4: deep vignette — flat-frame lift
  wrKicker(ctx, 'START WITH A LIQUIDITY CALENDAR — THE NEXT 24 MONTHS', t);
  // AR-2 companion (value-mass): the calendar's hero statement rides a
  // cream plate (the film's statement grammar) — the 24-month horizon
  // anchors the frame's bright mass; the spine and markers stay the data.
  {
    const calP = clamp01((t - 120) / 500);
    if (calP > 0) {
      ctx.save();
      ctx.globalAlpha = calP;
      ctx.fillStyle = '#F2ECDD';
      roundRect(ctx, W * 0.09 - 26, H * 0.155, 640, H * 0.16, 18);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
      ctx.lineWidth = 2.5;
      roundRect(ctx, W * 0.09 - 26, H * 0.155, 640, H * 0.16, 18);
      ctx.stroke();
      registerRect('cal:stmtCard', W * 0.09 - 26, H * 0.155, 640, H * 0.16);
      ctx.fillStyle = '#1F2A40'; // dark ink on cream
      ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('THE NEXT 24 MONTHS', W * 0.09, H * 0.21);
      // L14b FIX (visual review — the body line ran 117px past the paper):
      // it shrink-fits the paper's inner width (floor 30) on one line.
      ctx.fillStyle = '#33415C'; // the body register on cream
      let bsz = LABEL_FLOOR;
      ctx.font = `600 ${bsz}px ${FONT_UI}`;
      while (ctx.measureText('what must be paid · what may arrive').width > 580 && bsz > 30) {
        bsz -= 2;
        ctx.font = `600 ${bsz}px ${FONT_UI}`;
      }
      ctx.fillText('what must be paid · what may arrive', W * 0.09, H * 0.265);
      ctx.restore();
    }
  }

  const tlY = H * 0.44;
  // review fix ("MONTH 24 half-hidden behind the character"): the spine
  // pulls in from W*0.875 → W*0.78 and the end label is END-ANCHORED so
  // the terminal label never prints under the host's hip corridor
  const x0 = W * 0.09, x1 = W * 0.78;
  // the spine
  const sp = clamp01((t - 200) / 900);
  if (sp > 0) {
    ctx.save();
    ctx.strokeStyle = rgba(PALETTE.inkFaint, 0.65);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x0, tlY);
    ctx.lineTo(x0 + (x1 - x0) * easeInOutSine(sp), tlY);
    ctx.stroke();
    // S5 fix ("the timeline ends abruptly with no terminus"): the spine
    // closes with a terminal cap + tick — the 24-month horizon reads as a
    // designed end, not a cutoff
    {
      const cp2 = clamp01((t - 900) / 300);
      if (cp2 > 0) {
        ctx.strokeStyle = rgba(PALETTE.gold, 0.85);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x1, tlY - 14);
        ctx.lineTo(x1, tlY + 14);
        ctx.stroke();
        ctx.fillStyle = rgba(PALETTE.gold, 0.9);
        ctx.beginPath();
        ctx.moveTo(x1, tlY - 6);
        ctx.lineTo(x1 + 16, tlY);
        ctx.lineTo(x1, tlY + 6);
        ctx.closePath();
        ctx.fill();
      }
    }
    // month ticks — 24 of them, quarter majors (S3 fix: 28px → label floor)
    for (let m = 0; m <= 24; m += 3) {
      const mx = x0 + (x1 - x0) * (m / 24);
      ctx.strokeStyle = rgba(PALETTE.inkFaint, 0.7);
      ctx.lineWidth = m % 12 === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(mx, tlY - 10);
      ctx.lineTo(mx, tlY + 10);
      ctx.stroke();
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = m === 24 ? 'right' : 'center';
      ctx.textBaseline = 'middle';
      // review fix 2: only the 6-month majors carry labels — '21' and the
      // end-anchored 'MONTH 24' printed through each other at 0.78W
      if (m % 6 === 0 || m === 24) {
        ctx.fillText(m === 0 ? 'MONTH 0' : m === 24 ? 'MONTH 24' : `${m}`, mx - (m === 24 ? 26 : 0), tlY + 40);
      }
    }
    ctx.restore();
  }
  // the markers
  const markers = [
    { kind: 'pay', label: 'WHAT MUST BE PAID', tone: 'gold', n: 7, above: true },
    { kind: 'call', label: 'CAPITAL CALLS ARRIVE', tone: 'down', n: 3, above: false },
    { kind: 'reprice', label: 'DEBT REPRICED / WITHDRAWN', tone: 'down', n: 2, above: true },
    { kind: 'dist', label: 'CONTRACTUAL vs EXPECTED', tone: 'up', n: 4, above: false },
  ];
  markers.forEach((M, mi) => {
    const mp = clamp01((t - 900 - mi * 480) / 640);
    if (mp <= 0) return;
    // UP-C (r2 review — living data): family mi's markers PULSE when its
    // question is the spoken sentence — the four families answer in the
    // narration's own order instead of printing at once.
    const famActive = g.sentenceIndex - 1 === mi ? clamp01((g.sentenceOnsetT + 160) / 320) : 0;
    for (let k = 0; k < M.n; k++) {
      const frac = (0.1 + ((mi * 7 + k * 5) % 21) * 0.042);
      const mx = x0 + (x1 - x0) * frac;
      const mk = clamp01((t - 900 - mi * 480 - k * 130) / 420);
      if (mk <= 0) continue;
      ctx.save();
      ctx.globalAlpha = mk;
      const tn = M.tone === 'down' ? PALETTE.down : M.tone === 'up' ? PALETTE.upVivid : PALETTE.goldDisplay;
      if (famActive > 0) {
        const pop = 1 + 0.3 * famActive * Math.exp(-Math.max(0, g.sentenceOnsetT - k * 130) / 500);
        ctx.translate(mx, tlY);
        ctx.scale(pop, pop);
        ctx.translate(-mx, -tlY);
        glowBlob(ctx, mx, tlY, 34, tn, famActive * 0.3);
      }
      // FILE NOTE (VLM: "markers inconsistently placed vertically"): every
      // marker family now sits ON the spine — dots centered on the line,
      // flags hanging from it, diamonds centered on it, dashes crossing it.
      // The kind still differentiates (shape + tone), the placement reads as
      // one system.
      if (M.kind === 'pay') {
        // recurring payments — small gold dots ON the line
        ctx.fillStyle = tn;
        ctx.beginPath();
        ctx.arc(mx, tlY, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (M.kind === 'call') {
        // capital calls — copper flags hanging from the line.
        // U8 (December 2026 review, Part 3 — THE LIFTED FLAGS): when the
        // call family's sentence fires, each flag physically LIFTS off the
        // spine (a 14px rise, eased per flag with the family's pop clock)
        // — the calendar's cash calls are events someone PULLS, not
        // printed marks. A hairline tether keeps the flag tied to its
        // origin month while it lifts.
        const lift = famActive * Math.exp(-Math.max(0, g.sentenceOnsetT - k * 130) / 700) * 14;
        ctx.strokeStyle = rgba(tn, 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx, tlY);
        ctx.lineTo(mx, tlY + 28 - lift);
        ctx.stroke();
        ctx.fillStyle = tn;
        ctx.beginPath();
        ctx.moveTo(mx, tlY + 28 - lift);
        ctx.lineTo(mx, tlY + 56 - lift);
        ctx.lineTo(mx + 26, tlY + 42 - lift);
        ctx.closePath();
        ctx.fill();
      } else if (M.kind === 'reprice') {
        // repricing windows — diamonds centered on the line
        ctx.save();
        ctx.translate(mx, tlY);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = tn;
        ctx.fillRect(-8, -8, 16, 16);
        ctx.restore();
      } else {
        // distributions — solid (contractual) vs dashed (expected), crossing the line
        ctx.strokeStyle = tn;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.setLineDash(k % 2 === 0 ? [] : [7, 7]);
        ctx.beginPath();
        ctx.moveTo(mx - 10, tlY);
        ctx.lineTo(mx + 10, tlY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
    // the legend card
    // L14 FIX (visual review — the 'DEBT REPRICED / WITHDRAWN' chip covered
    // the paper's title): the legend stacks in ONE column right of the
    // paper (the paper's right edge is 787; the column starts at 810),
    // so chips and paper can never share coordinates again.
    const ly = H * 0.135 + mi * 74;
    const lx = 810;
    ctx.save();
    ctx.globalAlpha = mp;
    qChip(ctx, M.label, lx, ly, { tone: M.tone });
    ctx.restore();
  });

  // the closing line — U8: 3600 -> 1600; U1: content band center, and it LANDS
  // B-w4 (the caption-clearance law, scene side): the chip rode 10-12px into
  // the widened 64px band at the camera extremes; the tank above it
  // compresses a step (0.40H → 0.39H) and the chip climbs 660 → 648 —
  // 10.8px clear of the tank, its plate ending 742 (two rows) with the
  // camera-worst graze retired.
  // C5.2 FIX (market review — the banner duplicated the caption VERBATIM:
  // two stacked boxes saying the same thing): the chip becomes a LABEL the
  // viewer can act on — it marks the difference instead of restating the
  // sentence the pill is already carrying.
  qChip(ctx, 'CONTRACTUAL \u2260 EXPECTED — MARK EACH ONE', W * 0.42, 648, { tone: 'gold', align: 'center', maxW: 1000, land: { t0: 1600, t } });

  sideHost(g, W * 0.86, {
    gesture: ['think', 'count2', 'present'][Math.abs(51) % 3], seed: 51, rig: 1.38, faceDir: 'left', walk: true, groundY: H * 0.64, // UP-D: gesture varies away from present
    // R1: the calendar spine is the datum (U1c edge law)
    datum: { x: x0, y: tlY - 60, w: x1 - x0, h: 120, hand: 'point' },
  });
  registerHeroObject(g.s.sceneKey, 'liquidity-calendar', x1 - x0, H * 0.5, W, H);
}

// ── the gated exit: plan limits, not a promise ───────────────────────────────

export function gatedExitScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'A REPORTED VALUE IS NOT AN EXIT AT THAT VALUE', t);

  // the NAV tank
  const tx = W * 0.095, ty = H * 0.20, tw = W * 0.40, th = H * 0.39; // B-w4: tank 0.40H → 0.39H — the closing chip below it climbs out of the clearance band (see its note)
  const tp = clamp01((t - 200) / 700);
  if (tp > 0) {
    ctx.save();
    ctx.globalAlpha = tp;
    // the tank body (glass)
    ctx.fillStyle = rgba('#1B2A45', 0.85);
    roundRect(ctx, tx, ty, tw, th, 16);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
    ctx.lineWidth = 3;
    roundRect(ctx, tx, ty, tw, th, 16);
    ctx.stroke();
    // the NAV liquid rising
    // U5 (Part 3 — F-04: the fill "reads as an empty placeholder long
    // before" it finished): the rise compresses 1200ms -> 600ms so the
    // tank shows its gold column within the first second of the cut.
    // F-11 (VFX review): a tank filled to 82% of its own height with a
    // 3px 0.22-alpha shine still rendered as ONE FLAT GOLD SLAB — no
    // readable level, no ticks inside the vessel, and the meniscus
    // readout printed "100%" while the liquid stopped at 0.82 height
    // (a doubled, lying number beside the top tick's own 100%). The
    // vessel now fills the full usable height, carries a REAL meniscus
    // (a 3.5px ivory line + a 14px brighter band UNDER it), and the
    // readout counts to the meniscus then retires — the top tick's own
    // label is the only "100%" left on the vessel.
    const fill = clamp01((t - 400) / 600);
    // F-11 iter-2 (VLM on the AFTER frame: at 100% fill the meniscus sat
    // AT the vessel's top rail — a full tank reads as the same flat slab the
    // review flagged, no level line distinguishable). The rest level caps
    // at 94% of usable height: a visible head-space + meniscus line + the
    // tick ladder always read, and the readout counts to the honest 94%.
    const lh = (th - 24) * 0.85 * easeInOutSine(fill);
    const menY = ty + th - 12 - lh;
    const lg = ctx.createLinearGradient(0, menY, 0, ty + th - 12);
    lg.addColorStop(0, rgba(PALETTE.goldDisplay, 0.72));
    lg.addColorStop(1, rgba(PALETTE.goldDisplay, 0.42));
    ctx.fillStyle = lg;
    roundRect(ctx, tx + 12, menY, tw - 24, lh, 10);
    ctx.fill();
    // F-NAV1 (upgrade pack — verbatim): "give the liquid a repeating
    // hatch texture". The report's own remedy for "the gatedExit NAV tank
    // still reads as an empty panel at 1080p": a flat champagne slab has
    // no material — a repeating diagonal hatch (the meniscus/skin's own
    // navy register at 0.30 alpha, ~3:1 on the gold) makes the column read
    // as liquid volume. 34px pitch, clipped to the liquid body, riding
    // the rising level so the hatch IS the fill's grain at every t.
    if (lh > 24) {
      ctx.save();
      roundRect(ctx, tx + 12, menY, tw - 24, lh, 10);
      ctx.clip();
      ctx.strokeStyle = rgba('#0F1B30', 0.30);
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let hx0 = tx + 12 - lh; hx0 < tx + tw - 12; hx0 += 34) {
        ctx.moveTo(hx0, ty + th - 12);
        ctx.lineTo(hx0 + lh, menY);
      }
      ctx.stroke();
      ctx.restore();
    }
    // the meniscus — F-11: the level line itself, at full liquid width
    if (lh > 4) {
      // F-11 iter-3 (VLM iter-2: a 36px head-space and a 3.5px line still
      // read as a 'thin cap on a full tank'). The rest level drops to 85%
      // (a 60px head-space) and the meniscus becomes UNMISSABLE: a 5px
      // ivory line at full liquid width + a 16px lit skin band under it.
      // F-11 iter-4 (VLM: the level read cream-on-gold at ~1.6:1 —
      // invisible). The meniscus line and skin band go MIDNIGHT NAVY on
      // the champagne liquid: ~7:1, unmissable at the feed.
      ctx.strokeStyle = rgba('#0F1B30', 0.8);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tx + 16, menY);
      ctx.lineTo(tx + tw - 16, menY);
      ctx.stroke();
      // the darker skin band just under the line (the liquid's surface)
      ctx.fillStyle = rgba('#0F1B30', 0.22);
      ctx.fillRect(tx + 14, menY + 4, tw - 28, 16);
    }
    // B5 FIX (market review — THE NAV TANK READS AS AN EMPTY PLACEHOLDER): a
    // gauge nobody can read is a gold rectangle. The tank gains its own
    // SCALE — five ticks on the right inner edge (0/25/50/75/100% OF
    // STATEMENT NAV) — and the fill level prints its percentage AT the
    // meniscus, counting up with the rise: the hero graphic now carries
    // readable data on the beat whose point is “read the fine print”.
    // F-11 (VFX review): the ticks rode the vessel's right BORDER in
    // inkSoft-on-navy — at the phone gate they read as faint dashes, not
    // a scale. The ladder now draws INSIDE the gold column in deep ink
    // (3.5px, inkDeep), ticks reaching INWARD from the inner wall, with
    // the 0/50/100 labels in 700 weight clear of the liquid's left band.
    // F-11 iter-4 companion: deep-ink ticks + labels ON the champagne
    // liquid (the porcelain inkDeep read at ~1.5:1 on gold — invisible).
    ctx.strokeStyle = rgba('#0F1B30', 0.88);
    ctx.lineWidth = 3.5;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0F1B30';
    ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
    for (let k = 0; k <= 4; k++) {
      const tickY = ty + th - 24 - (th - 48) * (k / 4);
      const tickW = k === 0 || k === 4 ? 46 : 32;
      ctx.beginPath();
      ctx.moveTo(tx + tw - 18, tickY);
      ctx.lineTo(tx + tw - 18 - tickW, tickY);
      ctx.stroke();
      if (k === 0 || k === 4) {
        ctx.fillText(`${k * 25}%`, tx + tw - 18 - tickW - 12, tickY);
      }
    }
    // the meniscus readout — counts with the rise.
    // REVIEW-PANEL FIX (at the 100% fill the readout interleaved with the
    // REPORTED NAV label at the tank's left): the readout parks on the
    // tank's RIGHT inner band — beside the rising meniscus, clear of the
    // label at every fill level.
    // F-11 (VFX review): the readout RETIRES at the top — it counted to
    // "100%" and parked beside the top tick's own "100%" label (the
    // echoed-number defect the VLM flagged). It reads while the level
    // travels, then hands the number to the scale's own label.
    // F-NAV1 (upgrade pack — verbatim): "a big % readout locked at the
    // meniscus (their own F-11 iterations kept it subtle)". The retiring
    // 44px fade is REPLACED by a 64px display readout that rides the
    // meniscus and STAYS for the whole beat — the gauge states its number
    // like the dials do, and the vessel never reads as an empty panel
    // again. Counts to the honest 85% rest level (F-11 iter-3 below),
    // parks there, and holds: porcelain inkDeep on the head-space navy
    // (~10:1), right-anchored 150px in from the tank's right rail so the
    // 0%/100% tick labels (ending 74px further left of that) keep 12px+
    // of clear at every fill level.
    if (fill > 0.02) {
      ctx.save();
      ctx.fillStyle = PALETTE.inkDeep;
      ctx.font = `700 64px ${FONT_DISPLAY}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const pctTxt = `${Math.round(85 * easeInOutSine(fill))}%`; // F-11 iter-3: counts to the honest 85% rest level (the head-space cap below)
      // BUG-B round 4 (the December panel's '26s caption-only hold'): the
      // gauge's own number now carries the sentence clock — an 8s float
      // ramp (24px span; any 4s window reads 12px of motion) plus a 6%
      // re-punch bell at every sentence onset. The gauge states its number
      // LIKE THE VOICE STATES IT, never parked.
      const navFloat = ((g.beatT % 8000) / 8000) * 24 - 12;
      const navPop = Math.sin(Math.PI * clamp01((g.beatT % 2000) / 420)) * 0.10; // re-punches on a 2s cycle — visible at any tile sampling
      // the float clamps INSIDE the tank: at high fill the meniscus rides
      // near the vessel top and an unclamped readout poked 50px above it
      // (the containment pass convicted the pair at 860-885s)
      // L3b FIX (visual review — the readout overlapped the 100% tick by
      // 43px): the readout anchors 270px in from the tank's right rail,
      // which clears the tick column by 77px at every fill level.
      const nvx = tx + tw - 210, nvy = Math.max(menY - 22 + navFloat, ty + 58);
      if (navPop > 0.002) {
        ctx.translate(nvx, nvy);
        ctx.scale(1 + navPop, 1 + navPop);
        ctx.translate(-nvx, -nvy);
      }
      ctx.fillText(pctTxt, nvx, nvy);
      ctx.restore();
      // the readout registers as reading text (the guard's passes police it)
      registerText('gate:navReadout', nvx - 190, nvy - 52, 200, 68);
    }
    ctx.textAlign = 'left';
    // the label
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('REPORTED NAV', tx + 34, ty + 48);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    // L3c FIX (visual review — the caption collided with the 0% tick):
    // the caption lifts 32px, clear of the tick row at every float.
    ctx.fillText('the full value, on the statement', tx + 34, ty + th - 76);
    ctx.restore();
    registerRect('gate:tank', tx, ty, tw, th);
  }

  // the narrow gate in the tank wall
  // U5: the gate opens 1500 -> 800, the trickle 1900 -> 1100 — the exit
  // grammar reads inside the first two seconds of the cut.
  const gp = clamp01((t - 800) / 700);
  // U8 (December 2026 review, Part 3 — THE ENACTED GATE): the film's core
  // metaphor is PERFORMED, not diagrammed. A spoke wheel sits on the gate
  // channel; ON the spoken 'gated' word the presenter GRIPS it and PULLS
  // (240ms ease-out) — the wheel turns half a spoke, and the trickle
  // VISIBLY ACCELERATES (its droplet stream doubles its pace). Hand on
  // prop through the whole pull — the contact law records the rect.
  // UP-K2 FIX-2 (verified defect): wordOnsetMs returns −1 (not nullish) when
  // the word is missing, so `?? 2100` NEVER fired and the gate pre-turned
  // from frame 0. The fallback uses the repo's own >= 0 contract.
  const _gated = wordOnsetMs(g.gWordTimes ?? [], g.wordTexts ?? [], 'gated');
  const pullAt = _gated >= 0 ? _gated : 2100;
  const pull = easeOutCubic(clamp01((t - pullAt) / 240));
  const gateAngle = -0.5 * pull;
  if (gp > 0) {
    ctx.save();
    ctx.globalAlpha = gp;
    const gx = tx + tw, gy = ty + th * 0.55;
    // the gate opening — a narrow channel
    ctx.fillStyle = PALETTE.bgTop;
    roundRect(ctx, gx - 4, gy - 26, 74, 52, 8);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.down, 0.85);
    ctx.lineWidth = 4;
    roundRect(ctx, gx - 4, gy - 26, 74, 52, 8);
    ctx.stroke();
    // THE WHEEL — 4 spokes on a rim, turned by the pull
    const wx = gx + 37, wy2 = gy, wr = 30;
    ctx.save();
    ctx.translate(wx, wy2);
    ctx.rotate(gateAngle);
    ctx.strokeStyle = PALETTE.goldDisplay;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, wr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 5;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -wr * 0.85, Math.sin(a) * -wr * 0.85);
      ctx.lineTo(Math.cos(a) * wr * 0.85, Math.sin(a) * wr * 0.85);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // the trickle — FLAW FIX ("the 5% arc's gray line passes through its
    // own label text"): the dribble stays in the gate's own channel zone.
    // U8: the stream rides the pull clock — after the grip lands, the
    // droplets double their pace and the stream thickens (the drip
    // becomes a flow).
    ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.8);
    ctx.lineWidth = 6 + 4 * pull;
    ctx.beginPath();
    const trk = easeInOutSine(clamp01((t - 1100) / 700)) * (1 + pull);
    ctx.moveTo(gx + 70, gy - 8);
    ctx.quadraticCurveTo(gx + 96, gy + 8, gx + 118, gy + 10 + Math.min(trk, 1.6) * 8);
    ctx.stroke();
    // the droplet stream — pace doubles with the pull
    const dripT = Math.max(0, t - 1300);
    const pace = 300 / (1 + pull);
    for (let k = 0; k < 3; k++) {
      const dp = ((dripT / pace) + k * 0.33) % 1;
      const dxx = gx + 78 + dp * 44;
      const dyy = gy - 4 + dp * dp * 46;
      ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.75 * Math.sin(Math.PI * dp));
      ctx.beginPath();
      ctx.arc(dxx, dyy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // the two limit dials
  // U5 (Part 3 — F-04: the dials gated at t-2100-i·460 left the
  // right-of-center a dead zone for ~3s): the gates halve (t-900-i·230,
  // both landed by ~1.9s) — the "dashed arrows to nothing" window dies.
  const dials = [
    { label: 'PER MONTH', value: '2%', x: W * 0.60, y: H * 0.195 },
    { label: 'PER QUARTER', value: '5%', x: W * 0.60, y: H * 0.42 },
  ];
  dials.forEach((D, i) => {
    // UP-C: the dial carries a visible event on ITS sentence (ring + value
    // re-punch) — the 2%/5% limits land as answers, not furniture.
    const dialSent = 1 + i; // dials answer sentences 2 and 3
    const dialAct = g.sentenceIndex === dialSent ? clamp01((g.sentenceOnsetT + 120) / 260) : 0;
    if (dialAct > 0) impactRing(ctx, D.x, D.y, g.sentenceOnsetT, 0, 96, 1.1, PALETTE.downVivid);
    const dp = clamp01((t - 900 - i * 230) / 700);
    if (dp <= 0) return;
    ctx.save();
    ctx.globalAlpha = dp;
    const ent = entranceOffset(dp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 40); // UP-E
    ctx.translate(ent.dx, ent.dy);
    const dr = 92;
    // the dial track (a low-arc)
    ctx.strokeStyle = rgba(PALETTE.track, 0.8);
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(D.x, D.y + dr * 0.8, dr, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    // the tiny filled arc — 2% / 5% of the sweep
    const sweep = (i === 0 ? 0.02 : 0.05) * (Math.PI * 0.9);
    ctx.strokeStyle = PALETTE.downVivid;
    ctx.beginPath();
    // BUG-B round 4: the arc RE-TICKS on its sentence (a 12% extension bell)
    // and the value rides the same 8s float ramp the NAV readout carries —
    // the dials never park for a whole sentence.
    ctx.arc(D.x, D.y + dr * 0.8, dr, Math.PI * 1.05, Math.PI * 1.05 + sweep * (1 + dialAct * 0.12));
    ctx.stroke();
    // the value — B5 FIX (market review — value strings were STATIC, no
    // count-up): the limits count to their value on the dial's own gate,
    // the same count-up grammar every stat in the film already ships.
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 72px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const valP = clamp01((t - (900 + i * 230)) / 700);
    const valN = i === 0 ? 2 : 5;
    const dvFloat = ((g.beatT % 8000) / 8000) * 24 - 12;
    // L3 FIX (visual review — the value sat on 'AGGREGATE' and the three
    // label rows interleaved at a 22px pitch under 34-44px type): the
    // value lifts into the bowl, the rows take a real 40px pitch.
    ctx.fillText(`${Math.max(0, valN * easeOutCubic(valP)).toFixed(0)}%`, D.x, D.y + dr * 0.28 + dvFloat);
    // the label — FLAW FIX (the connectors crossed the single wide label:
    // "the dashed curve passes right through the text", the gold dribble
    // "cuts straight through the word REPURCHASES"): the label splits to
    // TWO SHORT ROWS under the dial ('AGGREGATE REPURCHASES' / the period)
    // — the narrow centered column keeps clear of the leader paths' left
    // gutter at every t, and the period word carries the limit's own
    // register.
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 34px ${FONT_UI}`;
    // UP-A6 (r7 review — the single-row label clipped at the dial band:
    // "AGGREGATE REPURCHASES" read truncated native-scale). Splits to two
    // measured rows inside the dial's column, period word on its own row.
    ctx.fillText('AGGREGATE', D.x, D.y + dr * 1.02);
    ctx.fillText('REPURCHASES', D.x, D.y + dr * 1.46);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.92);
    ctx.font = `600 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.fillText(D.label, D.x, D.y + dr * 1.90);
    ctx.restore();
  });

  // leaders from the dials to the gate — S5 fix ("leader lines don't
  // visibly connect"): the dashed hairlines become anchored ARCS that
  // terminate IN the gate's channel with a visible arrowhead
  // U5: 2600 -> 1500 — the connection lands with the dials, not three
  // seconds of "arrows to nothing" after them.
  {
    const lp = clamp01((t - 1500) / 600);
    if (lp > 0) {
      const gateX = tx + tw + 34;
      const gateY = ty + th * 0.55;
      ctx.save();
      ctx.globalAlpha = lp * 0.8;
      ctx.strokeStyle = PALETTE.downVivid;
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 7]);
      for (const D of dials) {
        // F-11 (VFX review — the leaders cross the labels they annotate):
        // the leader used to START at (D.x-100, D.y+44) — inside the
        // 'AGGREGATE REPURCHASES' row's own band. It now departs from
        // BELOW the label block (D.y + dr*1.55) and keeps its whole
        // curve under the text rows, clear of every glyph at every t.
        ctx.beginPath();
        ctx.moveTo(D.x - 90, D.y + 161); // 92 (the dial radius) × 1.75 — under BOTH label rows
        ctx.bezierCurveTo(tx + tw + 40, D.y + 175, gateX - 60, gateY - 20, gateX - 10, gateY);
        ctx.stroke();
        // crop-verify fix: the tip goes SOLID + the arrowhead doubles —
        // the connection to the gate reads unambiguously
        ctx.setLineDash([]);
        ctx.strokeStyle = PALETTE.downVivid;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(gateX - 64, gateY - 9);
        ctx.lineTo(gateX - 6, gateY);
        ctx.stroke();
        ctx.fillStyle = PALETTE.downVivid;
        ctx.beginPath();
        ctx.moveTo(gateX - 2, gateY);
        ctx.lineTo(gateX - 44, gateY - 22);
        ctx.lineTo(gateX - 44, gateY + 22);
        ctx.closePath();
        ctx.fill();
        ctx.setLineDash([9, 7]);
        ctx.lineWidth = 3;
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
  // the caveat — U8: 3100 -> 1600; U1: content band center + LAND (U3c)
  // B-w4: the chip climbs 660 → 648 (the code's own certified slot — the
  // call still rode 660; the sweep caught the camera-worst graze of the
  // 2-row plate's tail against the tag band).
  qChip(ctx, 'PLAN LIMITS — NOT A PROMISE THAT EVERY INVESTOR COULD EXIT ON DEMAND', W * 0.42, 648, { tone: 'down', align: 'center', maxW: 1000, land: { t0: 1600, t } });

  // F14 (U1b): the tag parks below the pill (H-60, the barsCompare
  // precedent) — the centered wide tag at 812 plated the host's hip band
  // at the breathing zoom's end state (guard-caught).
  sourceTag(ctx, W, (s as { source?: string }).source, H - 60);
  // U3 (Part 3 — THE MARKER-CHASE RULE, the ltvMath pattern generalized):
  // the presenter's contact target is a FUNCTION OF TIME — the tank first
  // (the reported value), then dial 1, then dial 2, one per ~1.4s of the
  // beat — the arm AND the gaze (headYawChase/lookChase) chase the
  // revealed datum in order. The audit's "the whole right-of-center is a
  // dead zone" and "dashed arrows to 2%/5% tags with nothing connecting"
  // die: the figure is connected to the reveal.
  const chaseRects = [
    { x: tx, y: ty, w: tw, h: th },
    // U4/SWEEP: the dial datums target the VALUE zone (the numeral band,
    // clear of the label rows) — the arm extends toward the numbers, and the
    // honest point saturates just clear of the label's right end.
    { x: W * 0.60 - 72, y: H * 0.195 - 20, w: 144, h: 110 },
    { x: W * 0.60 - 72, y: H * 0.42 - 20, w: 144, h: 110 },
  ];
  // UP-C/F-CA-3 (r2 review — the clamped chase): the chase advanced on a
  // fixed 1.4s grid and clamped at dial 2 for ~18s. It now rides the
  // SENTENCES: the tank on its sentence, dial 1 on the limits sentence,
  // dial 2 on the next — and the caveat chip sentence returns the host to
  // a wide present (the figure answers the narration, never parks).
  const chaseIdx = g.sentenceIndex >= 3 ? 2 : Math.min(chaseRects.length - 1, g.sentenceIndex);
  // B5/U4 FIX (market review — the dials sat ~474px from a 426px reach, so
  // the presenter pointed into the space between them): the ground station
  // moves nearer the data (0.855W -> 0.82W) so the dial datum is INSIDE the
  // arm's reach envelope and the fingertip lands on the dial card's edge.
  // SWEEP: 0.82W keeps the feet band clear of the caveat chip's plate
  // (0.80W plated it 53px deep at the drift peak).
  sideHost(g, W * 0.82, {
    gesture: 'pointL', seed: 54, rig: 1.42, faceDir: 'left', walk: true, groundY: H * 0.65, // S5: walked entrance
    // U8: DURING the pull window the presenter's near arm solves ONTO the
    // wheel rim (grip, eased at the pull) — hand on prop through the pull,
    // exactly the report's enacted-metaphor contract.
    ...((() => {
      const gx0 = tx + tw, gy0 = ty + th * 0.55;
      const wheelX = gx0 + 37, wheelY = gy0;
      return t >= pullAt && t < pullAt + 3200 // F-09 panel round 2: the grip window widens to 3.2 s so the enacted pull reads at every probe cadence
        ? { contact: { x: wheelX, y: wheelY, hand: 'fist' as const, easeAt: pullAt } }
        : {};
    })()),
    datum: { ...chaseRects[chaseIdx], hand: 'point' },
    headYawChase: -0.4, lookChase: -0.4,
  });
  // SWEEP: the touched tank + dial bands are the DECLARED contact surface.
  declareHostContact('gate:tank');
  registerHeroObject(g.s.sceneKey, 'gated-exit', tw + 300, th, W, H);
}

// ── the loan-to-value math: the worked illustration ─────────────────────────

export function ltvMathScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'THE SAME DISCIPLINE', t);

  // the two masses: collateral vs debt
  const cy = H * 0.24;
  // VFX-ROUND-3 / UP-A (THE NARRATION OWNS THE DATA): the whole sequence
  // used to fire on sceneT constants — every animated event (the fall, the
  // crossing, the chip, the footnote) completed inside the beat's first
  // ~3s, then ~34s of a fully static chart while the narration walked the
  // math for eight sentences (motion-probed: mean inter-frame delta 1.75
  // with zero chart change at t+13s; the fall the viewer HEARD at sentence
  // 3 had already HAPPENED at 1.6s). Every datum now keys to ITS OWN
  // SENTENCE — the exact grammar premium data-explainers run (the number
  // lands as the narrator names it):
  //   s1 "ten million… supports a three-million-dollar loan" → both bars
  //   s2 "ratio is 30 percent"                  → the gauge + marker at 30%
  //   s3 "collateral falls 30 percent… seven million" → THE FALL
  //   s4 "the debt is still three million"      → the debt bar re-lights
  //   s5 "rises to approximately 42.9 percent" → the marker crosses 40%
  //      (+ punch + strike + ring at the spoken number)
  //   s6 "a collateral problem"                  → the verdict chip
  //   s7 "an illustration"                       → the footnote
  // Scrub-safe pure functions of (sentenceIndex, sentenceOnsetT).
  const SI = g.sentenceIndex;
  const SO = g.sentenceOnsetT;
  /** 1 once sentence n has fully arrived, else its eased onset 0..1. */
  const onsetP = (n: number, rise = 700, lead = 120): number =>
    SI > n ? 1 : SI === n ? clamp01((SO - lead) / rise) : 0;
  const rt = g.sceneT as number; // entrances + legacy decor keep the run clock
  // F-11 (December 2026 review — THE 4.4 s DEAD OPEN): the collateral bar
  // keyed to sentence 1 while sentence 0 ran ~4 s of empty stage — the
  // film's longest dead-open sat inside its most important math scene.
  // The collateral bar now LANDS WITH THE SCENE (250-950 ms, eased); the
  // debt vessel keeps its sentence-1 landing (the two bars arriving in
  // two steps reads as construction, not a template).
  const colP = Math.max(clamp01((rt - 250) / 700), onsetP(1, 640, 100));
  const dbP = onsetP(1, 640, 460);
  const rp = onsetP(2, 600, 140);
  const phase2 = onsetP(3, 900, 150);            // the collateral falls — once, ON ITS SENTENCE
  const ltvPhase = onsetP(5, 1200, 150);        // the ratio rises — on sentence 5
  const ltv = 0.30 + 0.129 * easeInOutCubic(ltvPhase); // gauge + gesture + readout track s5
  const debtRelit = SI === 4 ? Math.sin(clamp01(SO / 500) * Math.PI) : 0; // s4 re-lights the unchanged loan

  // COLLATERAL bar (left)
  if (colP > 0) {
    const bx = W * 0.10, bw = W * 0.27;
    const bh0 = H * 0.27;
    const bh = bh0 * (1 - 0.30 * easeInOutCubic(phase2));
    const by = cy + bh0 - bh;
    ctx.save();
    ctx.globalAlpha = colP;
    // the bar — S5 fix ("hollow outlines, a template that never loaded"):
    // the fill rises to read-at-alpha and the bar's own value prints
    // INSIDE it (the data lives in the vessel, not only above it)
    const bg = ctx.createLinearGradient(0, by, 0, cy + bh0);
    bg.addColorStop(0, rgba(PALETTE.upVivid, 0.80));
    bg.addColorStop(1, rgba(PALETTE.up, 0.50));
    ctx.fillStyle = bg;
    roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.9);
    ctx.lineWidth = 3;
    roundRect(ctx, bx, by, bw, bh, 12);
    ctx.stroke();
    // the label + counter
    // F-17 (VFX review — VALUES DUPLICATED, header + in-bar): the value
    // printed above the vessel AND inside it on every frame — the same
    // number twice on one bar. The number now lives INSIDE the vessel
    // (pure white 700, the phone-gate law); while the column is too short
    // to host it (the rise's first ~0.5s), the counter rides above the
    // bar and hands off the moment the in-bar slot opens — one value at
    // every t, never two.
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 76px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const colV = 10 - 3 * easeInOutCubic(phase2);
    const inBarCol = bh > 96;
    if (!inBarCol) {
      ctx.fillText(`$${colV.toFixed(0)}M`, bx + bw / 2, by - 52);
    }
    // R6/S5 fix: the bar's own value prints INSIDE the vessel
    if (inBarCol) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 42px ${FONT_DISPLAY}`;
      ctx.fillText(`$${colV.toFixed(0)}M`, bx + bw / 2, by + bh - 42);
    }
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('COLLATERAL', bx + bw / 2, by - 106);
    // F6 (the 3.5Hz blink): the tag now LANDS ONCE at the fall's start and
    // holds — a strobing minus tag reads as a render flicker, not an event.
    // VFX-ROUND-3 / UP-A (the −30% tag overlapped the LTV readout's band):
    // the tag moves INSIDE the bar's top-right corner — a navy chip with
    // copper text pinned to the vessel it names, structurally clear of the
    // inter-bar channel the readout owns at every marker state.
    const tagP = clamp01((phase2 - 0.04) / 0.12);
    if (tagP > 0 && bh > 128) {
      ctx.globalAlpha = colP * tagP;
      const tx = bx + bw - 148, ty = by + 14;
      registerRect('ltv:minusTag', tx, ty, 132, 46);
      ctx.fillStyle = rgba('#0B1526', 0.88);
      roundRect(ctx, tx, ty, 132, 46, 10);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.downVivid, 0.85);
      ctx.lineWidth = 2;
      roundRect(ctx, tx, ty, 132, 46, 10);
      ctx.stroke();
      ctx.fillStyle = PALETTE.downVivid;
      ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('\u221230%', tx + 66, ty + 24);
      ctx.globalAlpha = colP;
    }
    ctx.restore();
    registerRect('ltv:col', bx, by - 116, bw, bh + 116);
  }

  // DEBT bar (right) — unchanged
  if (dbP > 0) {
    const dx = W * 0.52, dw = W * 0.27;
    const dh2 = H * 0.27 * 0.3; // proportional: $3M of $10M
    const dy = cy + H * 0.27 - dh2;
    ctx.save();
    ctx.globalAlpha = dbP;
    const dg = ctx.createLinearGradient(0, dy, 0, cy + H * 0.30);
    dg.addColorStop(0, rgba(PALETTE.downVivid, 0.80));
    dg.addColorStop(1, rgba(PALETTE.down, 0.50));
    ctx.fillStyle = dg;
    roundRect(ctx, dx, dy, dw, dh2, 12);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.downVivid, 0.9);
    ctx.lineWidth = 3;
    roundRect(ctx, dx, dy, dw, dh2, 12);
    ctx.stroke();
    // VFX-ROUND-3 / UP-A (s4 "the debt is still three million" re-lights
    // the unchanged loan): a 500ms gold edge pulse + 3% settle-scale on the
    // debt vessel — the sentence's ONLY event is a re-assertion, and the
    // frame now answers it (the eye is walked back to the constant).
    if (debtRelit > 0.01) {
      ctx.save();
      const k = 1 + 0.03 * debtRelit;
      ctx.translate(dx + dw / 2, dy + dh2 / 2);
      ctx.scale(k, k);
      ctx.translate(-dx - dw / 2, -dy - dh2 / 2);
      ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.6 + 0.4 * debtRelit);
      ctx.lineWidth = 3 + 4 * debtRelit;
      roundRect(ctx, dx, dy, dw, dh2, 12);
      ctx.stroke();
      ctx.restore();
    }
    // S5 fix + F-17 (VFX review — same duplication on the debt bar): the
    // value rides INSIDE the vessel only (pure white 700); the header band
    // above the bar carries the 'THE LOAN · UNCHANGED' label alone.
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 42px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$3M', dx + dw / 2, dy + dh2 - 42);
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 76px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('THE LOAN \u00b7 UNCHANGED', dx + dw / 2, dy - 106);
    ctx.restore();
    registerRect('ltv:debt', dx, dy - 116, dw, dh2 + 116);
  }

  // the LTV readout + the 40% line
  if (rp > 0) {
    const rx = W * 0.5, ry = H * 0.575;
    // the gauge track — S5 fix ("barely-visible dark strip"): the track
    // gains a visible fill + its own outline at feed contrast
    ctx.save();
    ctx.globalAlpha = rp;
    ctx.fillStyle = rgba(PALETTE.inkFaint, 0.5);
    roundRect(ctx, W * 0.10, ry, W * 0.70, 30, 15);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.inkFaint, 0.75);
    ctx.lineWidth = 2;
    roundRect(ctx, W * 0.10, ry, W * 0.70, 30, 15);
    ctx.stroke();
    // the safe zone (0-40%)
    ctx.fillStyle = rgba(PALETTE.up, 0.40);
    roundRect(ctx, W * 0.10, ry, W * 0.70 * 0.4, 30, 15);
    ctx.fill();
    // the lender's limit line at 40%
    const limX = W * 0.10 + W * 0.70 * 0.4;
    ctx.strokeStyle = PALETTE.goldDisplay;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    // L20 FIX (visual review — the dashed limit line ran through the tick
    // row's glyphs): the dash stops above the tick band.
    ctx.moveTo(limX, ry - 26);
    ctx.lineTo(limX, ry + 22);
    ctx.stroke();
    ctx.setLineDash([]);
    // VFX-ROUND-4 / F-14 (THE GAUGE READS AS A SCALE): the limit label
    // moves ABOVE the rail (next to its own dashed line, clear of the tick
    // band) and the rail gains numeric tick labels underneath —
    // 0/10/20/30/50% (the 40% position IS the dashed limit itself). The
    // gauge now reads as the number line it claims to be, at the 30px tier.
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // L20c iteration: the marker diamond now lives above the rail, so the
    // limit label lifts 24px clear of the diamond's top vertex.
    ctx.fillText('A LENDER\u2019S 40% LIMIT', limX, ry - 72);
    // F-9.2 (WR-1 report — THE PHONE GATE FAILS ON THE SMALLEST READING
    // LAYER): the gauge's numeric ticks were 30px inkSoft-on-navy — at the
    // 320px twin they measured sub-5px glyphs at low contrast. The ticks
    // join the 34px tier in full ink.
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 34px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    // MG-2/U12 (Part 2 §2.9 / Part 3 U12 — THE 40% TICK WAS MISSING): the
    // gauge read 0/10/20/30/50 while the dashed limit — the one value the
    // scene exists to cross — sat unlabelled. The 40 tick now ships IN the
    // tick row, in the limit's own copper, one tier heavier than its
    // neighbours: the axis states the number the narration is about.
    for (const tick of [0, 10, 20, 30, 40, 50]) {
      const tx = W * 0.10 + W * 0.70 * (tick / 100);
      const isLimit = tick === 40;
      ctx.fillStyle = isLimit ? PALETTE.down : PALETTE.ink;
      ctx.font = isLimit ? `700 40px ${FONT_UI}` : `600 34px ${FONT_UI}`;
      ctx.fillText(`${tick}%`, tx, ry + (isLimit ? 34 : 38));
    }
    // the LTV marker travels 30% → 42.9% (driven by the sentence-keyed ltvPhase)
    // U5/AD-1 (Part 3 — the sub-sentence beat): the marker also breathes on
    // the word-accent clock — the ratio's diamond answers every content word
    // between the sentence onsets (the statCards grammar).
    const waccLTV = g.speaking ? accentPulse(g.beatT, g.wordTimes, g.wordTexts) : 0;
    const mx = W * 0.10 + W * 0.70 * ltv;
    // L20b FIX (visual review — the marker's lower tip covered the 40%
    // tick): the diamond rides ABOVE the rail and points down at it.
    glowBlob(ctx, mx, ry - 16, 70 + 40 * waccLTV, ltv > 0.4 ? PALETTE.downVivid : PALETTE.upVivid, 0.10 + 0.22 * waccLTV);
    ctx.fillStyle = ltv > 0.4 ? PALETTE.downVivid : PALETTE.upVivid;
    ctx.beginPath();
    ctx.moveTo(mx, ry - 46);
    ctx.lineTo(mx + 14, ry - 19);
    ctx.lineTo(mx, ry + 8);
    ctx.lineTo(mx - 14, ry - 19);
    ctx.closePath();
    ctx.fill();
    // the big readout — S2 fix: at 84px it stamped over the collateral
    // bar's bottom-right corner and the dashed marker ran through the
    // text zone. It now centers in the clear channel BETWEEN the two
    // masses (the ratio's own position — between collateral and loan)
    // FLAW FIX ("the 'LTV 42.9%' readout collides with the bar edge"): the
    // 64px form measured ~310px in the 290px inter-bar channel — the
    // glyphs grazed both bars' edges. The readout shrink-fits its channel
    // (52px floor 44) so the ratio sits fully in the gap it names.
    ctx.fillStyle = ltv > 0.4 ? PALETTE.down : PALETTE.inkDeep;
    let rdSize = 52;
    ctx.font = `700 ${rdSize}px ${FONT_DISPLAY}`;
    while (ctx.measureText(`LTV ${(ltv * 100).toFixed(1)}%`).width > 284 && rdSize > 44) {
      rdSize -= 2;
      ctx.font = `700 ${rdSize}px ${FONT_DISPLAY}`;
    }
    const pct = ltv * 100;
    // C5.3 FIX (market review — the crossing fires a ring behind a STATIC
    // number): the crossing is the beat's entire reason to exist — the
    // readout itself PUNCHES (a 35% scale bell about its own center over
    // 380ms) and the safe zone takes a copper STRIKE through it, on the
    // same clock the impact ring runs on. The biggest visual event in the
    // scene now belongs to the number.
    // VFX-ROUND-3 / UP-A: the punch keys to SENTENCE 5 ("rises to
    // approximately 42.9 percent") — the viewer hears the number and sees
    // it strike in the same breath, ~15s later than the old fixed 2.5s.
    const crossAge = SI === 5 ? SO - 150 : SI > 5 ? 9999 : -1;
    let rdK = 1;
    if (crossAge >= 0 && crossAge < 380) {
      rdK = 1 + 0.35 * Math.sin((crossAge / 380) * Math.PI);
    }
    if (rdK !== 1) {
      const rcx = W * 0.445, rcy = cy + H * 0.145;
      ctx.save();
      ctx.translate(rcx, rcy);
      ctx.scale(rdK, rdK);
      ctx.translate(-rcx, -rcy);
      ctx.fillText(`LTV ${pct.toFixed(1)}%`, rcx, rcy);
      ctx.restore();
    } else {
      ctx.fillText(`LTV ${pct.toFixed(1)}%`, W * 0.445, cy + H * 0.145);
    }
    // the strike through the (breached) safe zone — a copper rule draws
    // across 0→40% over 300ms at the crossing
    if (crossAge >= 0 && crossAge < 620) {
      const strikeP = easeOutCubic(clamp01(crossAge / 300));
      ctx.strokeStyle = rgba(PALETTE.downVivid, 0.9);
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(W * 0.10, ry - 2);
      ctx.lineTo(W * 0.10 + W * 0.70 * 0.4 * strikeP, ry - 2);
      ctx.stroke();
    }
    ctx.restore();
    // SWEEP (the host's hip plated the registered track's empty tail): the
    // registration covers the OCCUPIED band — safe zone, limit line, marker
    // and readout — not the full rail out to 1536.
    registerRect('ltv:gauge', W * 0.10, ry - 104, W * 0.70 * 0.52, 184);
    // the crossing event — VFX-ROUND-3 / UP-A: on SENTENCE 5's clock (the
    // impact ring rides the spoken 42.9; the verdict chip lands on
    // sentence 6, the line that names "a collateral problem").
    if (SI === 5 && SO > 150 && SO < 850) {
      impactRing(ctx, mx, ry + 15, SO, 150, 190, 1.7, PALETTE.down);
    }
    {
      const ap = onsetP(6, 520, 200);
      if (ap > 0) {
        ctx.save();
        ctx.globalAlpha = ap;
        // SWEEP FIX (right-edge crossing + the room-rail band): centers like
        // every verdict chip and drops to y 150 — clear of the top
        // architecture band under every camera state.
        qChip(ctx, 'A COLLATERAL PROBLEM', W * 0.42, 150, { tone: 'down', align: 'center', land: { t0: 0, t } });
        ctx.restore();
      }
    }
  }

  // the standing footnote — the illustration label the script requires
  // (S3 fix: was 32px inkSoft floating over the collateral counter's band —
  // now 34px/600 at the gauge's foot, clear of every other element)
  // F6: run clock — the footnote never re-fades at a group split.
  // VFX-ROUND-3 / UP-A: the disclaimer lands on ITS OWN sentence (7,
  // "Forty percent is an illustration…"), not a fixed 2.4s.
  {
    const fp = onsetP(7, 560, 120) * 0.95;
    if (fp > 0) {
      ctx.save();
      ctx.globalAlpha = fp;
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      // FLAW FIX ("the footnote lands at y=778 inside the caption band"):
      // the 1-row pill's clearance band starts at 824 — the baseline lifts
      // to 762 so the note's ink (738-770) clears it with air.
      ctx.fillText('ILLUSTRATION — NOT A LENDER\u2019S TERMS', W * 0.10, 762);
      ctx.restore();
    }
  }

  // U3: the presenter presents the masses — the bars are the designed
  // touch surface for the marker-chase gesture (the arm legitimately
  // rests against the debt bar's edge as the ratio crosses).
  declareHostContact('ltv:col', 'ltv:debt', 'ltv:gauge');
  // RENDER-GATE ITERATION (frame 6066: the root-shift toward the far marker
  // + the foreground parallax + the full 0.22 push stacked the feet band
  // 11px past the right bound): the station comes in 0.86W -> 0.835W — 34px
  // of margin at the worst stack; the marker-chase gesture is untouched.
  // VFX-ROUND-5 / U-NEXT-1b (THE WINCE ON THE SPOKEN '42.9'): the word
  // lands at s5-local ~2.16s (the true word onset under the render's own
  // estimate model) — the presenter squints, knots his brows, dips his
  // head and sets his weight back for ~700ms through 'percent', decaying
  // over the next 500ms. Pure f(sentenceIndex, sentenceOnsetT).
  const WINCE_AT = 2161;
  const wince = g.sentenceIndex === 5 && g.sentenceOnsetT > WINCE_AT - 120
    ? (g.sentenceOnsetT < WINCE_AT + 80 ? clamp01((g.sentenceOnsetT - (WINCE_AT - 120)) / 200)
       : g.sentenceOnsetT < WINCE_AT + 700 ? 1
       : Math.max(0, 1 - (g.sentenceOnsetT - WINCE_AT - 700) / 500))
    : 0;
  sideHost(g, W * 0.835, {
    gesture: 'heroExplain', seed: 57, rig: 1.45, faceDir: 'left',
    reaction: wince, reactionPose: 'wince',
    // UPGRADE-D (character interacts with the data): the pointAt rect used
    // to be the WHOLE gauge — the fingertip aimed at a fixed point in empty
    // air near the track's right end while the actual datum (the LTV
    // marker travelling 30% -> 42.9%) moved under it. The aim rect now
    // TRACKS THE MARKER DIAMOND: as the ratio crosses the 40% limit the
    // presenter's whole gesture vector follows the moving number — the
    // arm, head yaw and contact shadow chase the datum frame by frame.
    // F-11 companion (CONTACT ONLY WHEN THE TARGET EXISTS): before the
    // gauge lands the presenter aims at the COLLATERAL bar (visible from
    // the scene's first second); before THAT lands he points at nothing —
    // the arm stays with the body instead of reaching into blank space.
    ...(rp > 0
      ? { pointAt: { x: (W * 0.10 + W * 0.70 * ltv) - 28, y: H * 0.575 - 24, w: 56, h: 96, hand: 'point' as const } }
      : colP > 0
        ? { pointAt: { x: W * 0.10 + W * 0.135 - 28, y: cy + H * 0.135 - 24, w: 56, h: 96, hand: 'point' as const } }
        : {}),
    // UPGRADE-D completion — the head-yaw/gaze half of the same report line
    // VFX-ROUND-3 / UP-A: the gaze now chases the marker when it actually
    // TRAVELS (sentence 5 — the 30%→ 42.9% crossing), not the collateral
    // fall two sentences earlier.
    headYawChase: -0.55 + 0.40 * easeInOutCubic(ltvPhase),
    lookChase: -0.62 + 0.30 * easeInOutCubic(ltvPhase),
  });
  registerHeroObject(g.s.sceneKey, 'ltv-math', W * 0.77, H * 0.62, W, H);
}

// ── the three liquidity buckets ──────────────────────────────────────────────

export function liquidityBucketsScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'up');
  wrKicker(ctx, 'A USEFUL FRAMEWORK — THREE BUCKETS', t);

  const buckets = [
    { name: 'OPERATING', note: 'runs the machine', tone: 'up', fill: 0.62, cap: 'protects decisions' },
    { name: 'OBLIGATIONS', note: 'known & contingent', tone: 'gold', fill: 0.5, cap: 'protects decisions' },
    { name: 'OPTIONAL\nOPPORTUNITIES', note: 'never competes with the first two', tone: 'muted', fill: 0.34, cap: 'only true surplus' },
  ];
  // F-01 FIX (VFX review — four text layers shared one 80px band: the law
  // lines at 688/728 rode straight through the bucket notes at 661-699).
  // The vessels compress (0.215/0.36H → 0.19/0.31H) and the notes climb
  // with them (noteBase 699 → 611): notes band ends 634, the law lines
  // hold 686/726 — 52px clear — and law row 2 keeps 54px to the caption
  // zone. Every layer owns its own band now.
  const bw = W * 0.21, gap = W * 0.03, x0 = W * 0.075, by = H * 0.205, bh = H * 0.31;
  buckets.forEach((B, i) => {
    const bp = clamp01((t - 240 - i * 420) / 760);
    if (bp <= 0) return;
    const bx = x0 + i * (bw + gap);
    ctx.save();
    ctx.globalAlpha = bp;
    const ent = entranceOffset(bp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 46); // UP-E
    ctx.translate(ent.dx, ent.dy);
    // the vessel (glass, open top) — S5 fix: 0.40H → 0.36H (the upper
    // halves were dead space above liquids that top out at 62%)
    ctx.fillStyle = rgba('#1B2A45', 0.8);
    // UP-K2 FIX-1 (verified defect): theme.roundRect accepts a NUMBER radius
    // only — the object literal coerced to NaN and the glass body painted
    // NOTHING (alpha 0 at the vessel centre; the vessels read as open
    // outlines). One radius restores the navy glass.
    roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
    ctx.lineWidth = 3;
    roundRect(ctx, bx, by, bw, bh, 18);
    ctx.stroke();
    // the liquid — S5 fix ("the sage fill is the lowest-contrast element"):
    // the muted vessel's liquid rises one contrast step over its siblings
    // FLAW FIX ("middle bucket reads empty"): the OBLIGATIONS (gold) liquid
    // at 0.55/0.25 alpha washed to nothing on navy at the feed — the gold
    // column now carries the muted tier's committed alphas (0.75/0.5) so
    // all three vessels read as filled.
    const fp2 = clamp01((t - 800 - i * 420) / 1500);
    const tn = B.tone === 'up' ? PALETTE.upVivid : B.tone === 'gold' ? PALETTE.goldDisplay : PALETTE.sage;
    const tnA = B.tone === 'muted' || B.tone === 'gold' ? 0.78 : 0.55;
    const tnB = B.tone === 'muted' || B.tone === 'gold' ? 0.5 : 0.25;
    const lh = (bh - 20) * B.fill * easeInOutSine(fp2);
    const lg = ctx.createLinearGradient(0, by + bh - 10 - lh, 0, by + bh - 10);
    lg.addColorStop(0, rgba(tn, tnA));
    lg.addColorStop(1, rgba(tn, tnB));
    ctx.fillStyle = lg;
    roundRect(ctx, bx + 10, by + bh - 10 - lh, bw - 20, lh, 12);
    ctx.fill();
    // meniscus
    ctx.fillStyle = rgba('#FFFFFF', 0.20);
    ctx.fillRect(bx + 16, by + bh - 10 - lh + 3, bw - 32, 3);
    // the name above
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    B.name.split('\n').forEach((ln, li) => ctx.fillText(ln, bx + bw / 2, by - 56 + li * 42));
    // the note below — S5 fix ("notes baseline-misaligned across columns"):
    // every column's note block BOTTOM-ANCHORS on one shared baseline
    // FLAW FIX ("bucket notes small" — the dense-small class): the notes
    // draw at 600 weight so the 34px floor reads at the feed.
    // F-15/UP-4 (VFX review — "grey-on-grey bucket body copy" at the phone
    // gate): inkSoft at 0.95 measured washed at 320px ("runs the machine",
    // "never surprises the first two" unreadable). The note body joins the
    // full porcelain INK register at 600 and DECLARES into the WCAG gate.
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    const noteBase = by + bh + 70;
    registerTextContrast(`bucket:note${i}`, bx, noteBase - 90, bw, 96, PALETTE.ink, PALETTE.bgTop);
    // C5.4 FIX (market review — notes wrapped 70px WIDER than the 403px
    // vessel pitch, so adjacent 2-row notes could touch): the note wraps
    // INSIDE its own column.
    const nl = wrapText(ctx, B.note, bw - 20, LABEL_FLOOR, 600);
    nl.forEach((ln: string, li: number) => ctx.fillText(ln, bx + bw / 2, noteBase - (nl.length - 1 - li) * 38));
    ctx.restore();
    registerRect(`bucket:${i}`, bx, by - 72, bw, bh + 130);
  });

  // the law under the buckets
  const lp = clamp01((t - 3400) / 620);
  if (lp > 0) {
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    // review fix: the 72-char line ran 168..1752 — grazing both frame edges
    // under the exit camera; it wraps to two balanced statements
    // F14 (U1b): the two-line law rode 780/830 — the second line sat inside
    // the 2-row pill's band. Both rows lift to the dotGrid-safe register.
    // C5.4: 18px more air under the live zone at the worst drift.
    // F-01 FIX: 688 → 686 / 728 → 726 keeps the law rows' glyph bands
    // (670-702 / 710-742) clear of the notes (≤634) and the pill zone (800).
    // F-MG-5a (r2 review — the off-center law block): both rows now
    // center on the VESSEL BAND itself (x0 .. x0+3bw+2gap) and the block
    // sits 8px lower (694/734) — 20px+ clear of the notes (bottom 611)
    // and 24px clear of the caption zone at the camera-worst state.
    const bandCx = x0 + (bw * 3 + gap * 2) / 2;
    ctx.textAlign = 'center';
    ctx.fillText('THE FIRST TWO PROTECT DECISIONS.', bandCx, 694);
    ctx.fillText('THE THIRD SHOULD NEVER COMPETE WITH THEM.', bandCx, 734);
    registerText('buckets:law', bandCx - (bw * 3 + gap * 2) / 2, 662, bw * 3 + gap * 2, 96);
    ctx.restore();
  }

  sideHost(g, W * 0.86, {
    gesture: ['count1', 'think', 'present'][Math.abs(60) % 3], seed: 60, rig: 1.40, faceDir: 'left', walk: true, groundY: H * 0.64, // UP-D
    // R1: the vessel run is the datum (U1c edge law)
    datum: { x: x0, y: by, w: bw * 3 + gap * 2, h: bh, hand: 'point' },
  });
  registerHeroObject(g.s.sceneKey, 'three-buckets', bw * 3 + gap * 2, bh, W, H);
}

// ── "cash-like" is not a legal category ──────────────────────────────────────

export function cashLikeScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'down');
  wrKicker(ctx, '\u201cCASH-LIKE\u201d IS NOT A LEGAL CATEGORY', t);

  const cards = [
    { name: 'A BANK DEPOSIT', note: 'a claim on the bank \u00b7 deposit protections apply', tone: 'down' },
    { name: 'A MONEY-MARKET FUND', note: 'a fund interest \u00b7 its own rules and risks', tone: 'gold' },
    { name: 'A SHORT-DURATION\nBOND FUND', note: 'market value moves \u00b7 settlement and terms differ', tone: 'up' },
  ];
  const cw = W * 0.225, gap = W * 0.026, x0 = W * 0.075, cy = H * 0.20, chh = H * 0.40; // B-w4: cards 0.42H → 0.40H — the verdict chip below them climbs out of the clearance band (see its note)
  cards.forEach((C, i) => {
    const cp = clamp01((t - 240 - i * 400) / 700);
    if (cp <= 0) return;
    const cx = x0 + i * (cw + gap);
    ctx.save();
    ctx.globalAlpha = cp;
    const ent = entranceOffset(cp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 50); // UP-E
    ctx.translate(ent.dx, ent.dy);
    card(ctx, cx, cy, cw, chh, { r: 18 });
    // UP-C (r2 review — coin shimmer): the stack's discs each take a
    // specular sweep when their card is the spoken subject — the coins
    // glint as the narrator names their instrument.
    const spokenC = activeSentenceText(g.beat, g.sentenceIndex).toLowerCase(); // UP-C r3: window-proof
    const focC = (i === 0 && /deposit/.test(spokenC)) || (i === 1 && /money-market|fund interest/.test(spokenC)) || (i === 2 && /bond|market value/.test(spokenC))
      ? clamp01((g.sentenceOnsetT + 160) / 320) : 0;
    const ix = cx + cw / 2, iy = cy + 96;
    for (let k = 0; k < 3; k++) {
      const glint = focC > 0 && (g.sentenceOnsetT - k * 170) % 900 < 300 ? focC : 0;
      ctx.fillStyle = k === 0 ? rgba(PALETTE.goldDisplay, 0.9) : rgba(PALETTE.gold, 0.75);
      ctx.beginPath();
      ctx.ellipse(ix, iy + k * 16, 34 - k * 3, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.goldDeep, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      if (glint > 0) {
        ctx.fillStyle = rgba('#FFFFFF', 0.35 * glint);
        ctx.beginPath();
        ctx.ellipse(ix - 10 + glint * 14, iy + k * 16 - 2, 10, 4, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (focC > 0) glowBlob(ctx, ix, iy + 16, 90, PALETTE.goldDisplay, focC * 0.18);
    // the name
    // L6 FIX (visual review — 'A MONEY-MARKET FUND' was 121px wider than its
    // card and touched the next card's title): each name line shrink-fits
    // the card's inner width (floor 30) and the block registers as text.
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const nameLines = C.name.split('\n').map((ln: string) => {
      let tsz = TYPE_FLOOR;
      ctx.font = `700 ${tsz}px ${FONT_UI}`;
      while (ctx.measureText(ln).width > cw - 36 && tsz > 30) {
        tsz -= 2;
        ctx.font = `700 ${tsz}px ${FONT_UI}`;
      }
      return { ln, tsz };
    });
    nameLines.forEach(({ ln, tsz }, li) => {
      ctx.font = `700 ${tsz}px ${FONT_UI}`;
      ctx.fillText(ln, ix, cy + 186 + li * 42);
    });
    registerText(`cash:title${i}`, ix - (cw - 36) / 2, cy + 164, cw - 36, nameLines.length * 42 + 10);
    // the note
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    const nl = wrapText(ctx, C.note, cw - 56, LABEL_FLOOR, 400);
    nl.forEach((ln: string, li: number) => ctx.fillText(ln, ix, cy + chh - 96 + li * 36));
    ctx.restore();
    registerRect(`cashlike:${i}`, cx, cy, cw, chh);
  });

  // VLM FAIL (the chip plated all three cards' third note row): the verdict
  // owns the band BELOW the cards (B-w4: they now end at 648), centered in
  // the content band, and LANDS (U8: 2600 -> 1400, U3c).
  // SWEEP (the 2-row plate's tail entered the caption zone under camera):
  // lifts to y 672 — bottom 768 stays clear of the zone at the worst drift.
  // B-w4 (the caption-clearance law, scene side): the chip rode 12-13px into
  // the widened band at the camera extremes but was PINNED — the cards above
  // ended at 669.6. The cards shorten a step (0.42H → 0.40H, bottom 648) and
  // the chip climbs 672 → 656: 8px of card air, plate ending 714, the
  // camera-worst graze retired with margin.
  qChip(ctx, 'DIFFERENT RISKS \u00b7 DIFFERENT SETTLEMENT \u00b7 DIFFERENT PROTECTIONS', W * 0.42, 656, { tone: 'gold', align: 'center', maxW: 1000, land: { t0: 1400, t } });

  // the titles are the designed touch surface (the hand brackets the cards)
  declareHostContact('cash:title0', 'cash:title1', 'cash:title2');
  sideHost(g, W * 0.86, {
    gesture: 'pointL', seed: 63, rig: 1.40, faceDir: 'left', walk: true, groundY: H * 0.63, // S5: walked entrance
    // R1: the three cash cards are the datum (U1c edge law)
    datum: { x: x0, y: cy, w: cw * 3 + gap * 2, h: chh, hand: 'point' },
    // UP-D (r2 review — the dead prop vocabulary): the presenter carries
    // the scene's own coin stack while he presents the cash-like cards.
    // BG-1 (Part 2 §2.8): the prop now resolves THROUGH the ledger (the
    // hard-coded path was the gate's 'bypassed resolveProp' hit).
    prop: resolveProp('cashLike', 'coinStack', true) ? 'coinStack' : undefined,
    propData: { value: '3', label: 'CASH-LIKE' },
  });
  // U4/SWEEP: the corrected reach model lands the fingertip ON the run's near
  // (right) edge — the touched cards are the DECLARED contact surface.
  declareHostContact('cashlike:0', 'cashlike:1', 'cashlike:2',
    'card@144,216', 'card@622,216', 'card@1108,216');
  registerHeroObject(g.s.sceneKey, 'cash-cards', cw * 3 + gap * 2, chh, W, H);
}

// ── the real liquidity number ────────────────────────────────────────────────

export function netLiquidScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'gold');
  // F-06 FLAW FIX ("'THE REAL LIQUIDITY NUMBER' title and 'THE REAL
  // NUMBER' card say the same phrase twice in one frame"): the kicker no
  // longer restates the payoff card — it frames the DISTINCTION the scene
  // draws (the film's own ≠ grammar, straight from the VO's gross-vs-
  // accessible line), and the card keeps the payoff words alone.
  wrKicker(ctx, 'GROSS \u2260 ACCESSIBLE', t);

  // the gross figure
  const gp = clamp01((t - 200) / 700);
  if (gp > 0) {
    ctx.save();
    ctx.globalAlpha = gp;
    // AR-2 (Part 2 §2.2 — THE VALUE-MASS ANCHOR): the frame shipped with no
    // bright mass (3.15% < the gate's 3.4% floor) — a dark void with text.
    // The gross statement now sits on a CREAM card (the film's own
    // statement grammar): the hero value surface anchors the eye from the
    // beat's first second, and the value-mass gate reads green.
    // panel round: the plate must FIT the measured copy (the 38-char
    // headline spans ~760px at the label floor — the first 620px plate let
    // it run past the edge) and the eyebrow rides full ink on cream.
    ctx.fillStyle = '#F2ECDD';
    roundRect(ctx, W * 0.09 - 30, H * 0.148, 850, H * 0.252, 18);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
    ctx.lineWidth = 2.5;
    roundRect(ctx, W * 0.09 - 30, H * 0.148, 850, H * 0.252, 18);
    ctx.stroke();
    registerRect('net:grossCard', W * 0.09 - 30, H * 0.148, 850, H * 0.252);
    // panel round 3: the label shrink-fits the plate's interior (the
    // 42px line clipped 'ASSETS' past the 850px plate's right edge).
    ctx.fillStyle = '#1F2A40'; // dark ink on the cream plate (inkSoft is porcelain-on-navy)
    let glSize = LABEL_FLOOR;
    ctx.font = `600 ${glSize}px ${FONT_UI}`;
    const grossTxt = 'THE GROSS VALUE OF YOUR LIQUID ASSETS';
    while (ctx.measureText(grossTxt).width > 790 && glSize > 34) {
      glSize -= 1;
      ctx.font = `600 ${glSize}px ${FONT_UI}`;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(grossTxt, W * 0.09, H * 0.185);
    // F-EB1 iteration (upgrade pack — measured): the pack's eyebrow move to
    // H*0.225 needs air above it — at 0.205 the gross line's rendered ink ran
    // to y289 (design caps + aa measure ~30px tall, not the ~26 of the paper
    // math), and the eyebrow's caps at 0.225 started at y280: a measured
    // 9-row collision, still 1-row crowding after one 10px yield. The gross
    // label climbs 0.205 → 0.185 (21.6px — its own label floor band, clear
    // of the kicker far above), opening a measured ~11px clear to the
    // eyebrow and ~14px from the eyebrow to the plate. The pack's eyebrow
    // position ships exactly as prescribed (H*0.225).
    // FLAW FIX (the independent review: "$ \u2014\u2014\u2014 with empty space
    // beneath it... an unfilled placeholder" — the read persisted at the
    // feed). The gross figure now uses the film's OWN established redaction
    // device (the portfolio statement's REDACTED bar): a solid redaction
    // plate with the word REDACTED in the muted register — a deliberate,
    // designed withholding, not an unfinished value.
    ctx.fillStyle = rgba(PALETTE.inkFaint, 0.34);
    roundRect(ctx, W * 0.09, H * 0.255, 300, 44, 6);
    ctx.fill();
    // C5.5 FIX (market review — the REDACTED plate read as a PLACEHOLDER:
    // grey-on-grey, near-illegible, and nothing on screen explained the
    // withholding): the redaction word carries full ink (readable at the
    // feed), and a champagne eyebrow above the plate states WHY — the
    // privacy metaphor the film established in the cold open, made legible.
    ctx.fillStyle = '#1F2A40'; // dark ink on cream (PALETTE.ink is porcelain)
    ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textBaseline = 'middle';
    ctx.fillText('REDACTED', W * 0.09 + 24, H * 0.283);
    ctx.fillStyle = '#1F2A40'; // full dark ink on the cream plate (panel: inkDeep is porcelain — invisible on cream)
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    // UP-A3 (r7 review — the eyebrow ran to x~1142 UNDER the payoff panel
    // at x902: 'REMAINDER IS THE PO[INT]' was plated by the panel's rise).
    // Left-aligned to the gross column it ends ~x813, clearing the
    // panel's left edge by ~89px.
    // F-EB1 (upgrade pack — the eyebrow overlap, verbatim): the eyebrow at
    // y0.258 sat inside the plate band y0.255-0.299 (the pack's own line
    // numbers). It moves to H*0.225 — clear of the plate's top rail, above
    // the redaction device it explains.
    ctx.fillText('THE REMAINDER IS THE POINT', W * 0.09, H * 0.225);
    ctx.strokeStyle = rgba('#8C7B4E', 0.7); // the champagne-toned rule reads on cream
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W * 0.09, H * 0.345);
    ctx.lineTo(W * 0.09 + 560 * easeOutCubic(gp), H * 0.345);
    ctx.stroke();
    ctx.restore();
  }

  // the deductions stack
  const deductions = [
    { label: 'HAIRCUTS', tone: 'down' },
    { label: 'TAXES', tone: 'down' },
    { label: 'RESTRICTIONS', tone: 'down' },
    { label: 'SIMULTANEOUS OBLIGATIONS', tone: 'down' },
  ];
  // the deductions stack
  // U5 (Part 3 — F-04: the entrance shipped the "$ ————" with NOTHING under
  // it for 1.1s — the audit read the left column as "unfinished/placeholder"
  // and the lone orange minus as a stray glyph): the deductions gate at
  // t-400 with the stagger halved — the stack starts building inside the
  // first half-second of the cut, under the redacted figure it explains.
  // UP-C + F-STO-3 (r2 review — the typographic payoff): each deduction
  // now SUBTRACTS on its own spoken word (haircuts / taxes / restrictions /
  // simultaneous) — a copper strike pulls value down the gross column's
  // baseline toward the running remainder, and the active chip lifts +
  // halo. The payoff then lands as a statement slam (F-DIR-5 class) with
  // strike + ring + shake — arithmetic the viewer can watch, not a label.
  // UP-C (panel round 3 — the sliding word window made the word-keyed
  // onsets vanish): the deductions key to the SENTENCE that lists them
  // (sentence 1), staggered 800ms apart off its onset — deterministic,
  // window-independent, exactly one subtraction event per spoken item.
  const subActive = g.sentenceIndex === 1;
  const baseGross = H * 0.345; // the gross rule the deductions pull down
  let subCount = 0;
  deductions.forEach((D, i) => {
    const dp = clamp01((t - 400 - i * 230) / 620);
    if (dp <= 0) return;
    const dx = W * 0.09, dy = H * 0.425 + i * 74;
    const at = subActive ? g.sentenceOnsetT - 300 - i * 800 : -1; // ms into the sentence
    const act = at >= 0 && at < 900
      ? clamp01((at + 160) / 240) * (1 - 0.25 * clamp01((at - 520) / 380))
      : 0;
    if (act > 0) subCount++;
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.translate((1 - easeOutCubic(dp)) * -40, 0 - act * 8);
    // the minus marker
    ctx.strokeStyle = PALETTE.downVivid;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dx + 6, dy + 29);
    ctx.lineTo(dx + 34, dy + 29);
    ctx.stroke();
    qChip(ctx, D.label, dx + 56, dy, { tone: 'down' });
    if (act > 0) {
      // the subtracting tick (panel verdict: invisible at 0.2 alpha): the
      // halo doubles, the chip's minus marker pulses, and a copper tick
      // strike draws down the gross baseline — readable at the feed.
      glowBlob(ctx, dx + 200, dy + 26, 170, PALETTE.downVivid, act * 0.42);
      ctx.strokeStyle = PALETTE.downVivid;
      ctx.lineWidth = 6 + 3 * act;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dx + 2, dy + 29);
      ctx.lineTo(dx + 38, dy + 29);
      ctx.stroke();
      ctx.strokeStyle = rgba(PALETTE.downVivid, 0.85 * act);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(dx + 10, baseGross + subCount * 18);
      ctx.lineTo(dx + 10, baseGross + (subCount + 1) * 18);
      ctx.stroke();
    }
    ctx.restore();
  });

  // the arrow down to the real number
  // UP-C: the leader now leads the payoff's sentence by ~260ms (it drew at
  // a fixed 1600ms — three seconds of arrow pointing at nothing before the
  // panel had a sentence to arrive on).
  const arrowAt = g.sentenceIndex >= 2 ? t - g.sentenceOnsetT - 260 : 999999;
  const ap = clamp01((t - arrowAt) / 560);
  if (ap > 0) {
    ctx.save();
    ctx.globalAlpha = ap;
    ctx.strokeStyle = rgba(PALETTE.gold, 0.8);
    ctx.lineWidth = 5;
    // FILE NOTE (the leader ended mid-air): the bezier now terminates AT the
    // payoff panel's top-left corner with the arrowhead ON its edge.
    ctx.setLineDash([2, 12]);
    ctx.beginPath();
    ctx.moveTo(W * 0.31, H * 0.35);
    ctx.bezierCurveTo(W * 0.40, H * 0.44, W * 0.44, H * 0.30, W * 0.485, H * 0.292);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(W * 0.485, H * 0.288);
    ctx.lineTo(W * 0.462, H * 0.262);
    ctx.lineTo(W * 0.502, H * 0.265);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // THE REAL NUMBER — the payoff panel
  // S5 fix ("the panel collides with the character's legs"): the panel
  // narrows and moves left of the host's hip corridor
  // U5: 3400 -> 2200 — the payoff lands with the sentence's turn, not
  // three-plus seconds of empty room where it will be.
  // UP-C/F-DIR-5: the payoff keys to the FINAL sentence's onset (the words
  // 'the real number' / 'remains accessible') instead of a fixed 2200ms —
  // and lands with the statement slam register (strike + ring + shake).
  // sentence-keyed slam: the panel lands on the FINAL sentence ('What
  // remains accessible — the number that tells you whether you can wait.') —
  // onset-derived, so it is a constant while the sentence plays (scrub-safe)
  // and never fires before its words.
  // the slam's onset (a CONSTANT while sentence 2 plays: t and sentenceOnsetT
  // advance together) — and 999999 (never) before it.
  const slamAt = g.sentenceIndex >= 2 ? t - g.sentenceOnsetT : 999999;
  const np2 = clamp01((t - slamAt) / 760);
  if (np2 > 0) {
    const px = W * 0.47, py = H * 0.28, pw = W * 0.27, ph = H * 0.40;
    ctx.save();
    ctx.globalAlpha = np2;
    const ent = entranceOffset(np2, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 60); // UP-E
    ctx.translate(ent.dx, ent.dy);
    const slam = strikeScale(t, slamAt);
    ctx.translate(px + pw / 2, py + ph / 2);
    ctx.scale(1 + slam.recoil * 0.6 + slam.impact * 0.5, 1 + slam.recoil * 0.6 + slam.impact * 0.5);
    ctx.translate(-(px + pw / 2), -(py + ph / 2));
    if (t > slamAt && t < slamAt + 300) microShake(t, slamAt, 12);
    impactRing(ctx, px + pw / 2, py + ph / 2, t, slamAt, 180, 1.5, PALETTE.gold);
    // the gold-lit panel
    glowBlob(ctx, px + pw / 2, py + ph / 2, pw * 0.72, PALETTE.goldDisplay, 0.16 * np2);
    card(ctx, px, py, pw, ph, { r: 20, tint: PALETTE.gold });
    ctx.fillStyle = PALETTE.goldDeep;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WHAT REMAINS ACCESSIBLE', px + pw / 2, py + 48);
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 96px ${FONT_DISPLAY}`;
    // FILE NOTE (renderer-dependent \n in one fillText): the two words draw
    // as two REAL rows — node-canvas and Chrome disagree on embedded \n.
    ctx.fillText('THE REAL', px + pw / 2, py + 186);
    ctx.fillText('NUMBER', px + pw / 2, py + 296);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    ctx.font = `400 ${TYPE_FLOOR - 4}px ${FONT_UI}`;
    // UPGRADE-C: the 36px sub-line measured 796px single-line inside a
    // 518px panel — ~139px of overhang each side, plating 'THE REAL NUMBER'
    // itself. Wrapped to the panel's width, max 2 rows.
    // VERIFICATION ITERATION (render-measured): at the old baselines the
    // wrapped rows landed ON the 108px title's second line ('NUMBER' spans
    // y 544..652 world; the sub rows printed at 600..664 — two vision reads
    // and a column probe caught the plating). The title's own line metric is
    // 1.39em (86px ink rows, 150px advance — the old layout printed 'NUMBER'
    // 13px past its own panel bottom, pre-existing). The stack (header + 2
    // sub rows + 2 title rows + margins) needs ~475px — the panel grows to
    // H*0.40 (66px clear of the caption zone) AND the payoff word drops
    // 108 -> 96px (11% — still the register's biggest type): measured bands
    // 340..372 / 381..445 / 470..679 — every band 13-55px clear of the next,
    // 'NUMBER' 55px inside the panel bottom, 'THE REAL' clearing both side
    // borders. The presenter's pointAt contact rect matches the grown panel.
    const sub = wrapText(ctx, 'the number that tells you whether you can wait', pw - 72, TYPE_FLOOR - 4, 400);
    sub.slice(0, 2).forEach((ln: string, li: number) => ctx.fillText(ln, px + pw / 2, py + 94 + li * 34));
    ctx.restore();
    registerRect('net:panel', px, py, pw, ph);
    // B8 FIX (market review — the sparkle fired at t0 3400 while the panel
    // lands at 2200: the celebration was 1.2s late): the burst keys to the
    // panel's real landing + its settle — the payoff beat celebrates the
    // moment it exists.
    if (np2 > 0.4) sparkles(ctx, px + pw / 2, py + 40, t, 2600, { count: 7, radius: 150, gold: true });
  }

  sideHost(g, W * 0.885, {
    gesture: 'pointL', seed: 66, rig: 1.40, faceDir: 'left', // S5: presence-band rig variation
    // FLAW FIX ("the figure is squeezed into the right margin, half-cropped
    // by the card's shadow — an afterthought"): the station widens its
    // gutter off the payoff panel (0.86W → 0.885W) at a fuller presence rig
    // (1.36 → 1.40) — the presenter reads as owning the frame's right
    // column, not hiding in its margin.
    // U3 MARKER-CHASE: the contact target is a FUNCTION OF TIME — the
    // deductions stack while it builds (the minus chips in reveal order,
    // one per ~1.4s), then the payoff panel once it lands. The arm and the
    // gaze chase the datum the sentence is naming.
    datum: (t < 2200
      ? { x: W * 0.09, y: H * 0.425 + Math.min(3, Math.floor(Math.max(0, t - 400) / 1400)) * 74 - 12, w: 520, h: 64, hand: 'point' }
      : { x: W * 0.47, y: H * 0.28, w: W * 0.27, h: H * 0.40, hand: 'point' }),
    headYawChase: -0.4, lookChase: -0.4,
  });
  registerHeroObject(g.s.sceneKey, 'net-number', W * 0.9, H * 0.4, W, H);
}

// ── the four shocks: the combined scenario lands ─────────────────────────────

export function stressTestScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'down', true, true); // AD-4: deep vignette — flat-frame lift

  // the structure at centre — four layer slabs around a governance hub
  const hx = W * 0.38, hy = H * 0.42;
  const hubP = clamp01((t - 150) / 640);
  const layers = ['JURISDICTION', 'CUSTODY', 'PROTECTION', 'LIQUIDITY'];
  // VFX-ROUND-4 / F-06b + U-NEXT-2 (THE INCIDENTS RIDE THE NARRATION): the
  // shocks used to fire on fixed stage cues (1.4s/2.4s/3.4s/4.4s) — the
  // whole test resolved in the beat's first five seconds, then ~15s of a
  // static diagram while four more sentences walked the incidents. Each
  // incident now lands ON ITS OWN SENTENCE (s0 custodian, s1 expense
  // currency, s2 markets, s3 coordinator), and 'SPENDING CURRENCY RISES'
  // joins the VO's own words as 'EXPENSE CURRENCY RISES' ("the currency of
  // your major future expenses appreciates"). The copper slab each
  // incident stresses: CUSTODY / LIQUIDITY / JURISDICTION / the hub
  // itself for the coordinator (the late-frame state the review verified:
  // three stressed slabs + the hub under its own failure).
  const shockDefs = [
    { label: 'CUSTODIAN OUT — 30 DAYS', at: 0, ang: -0.6, slab: 1 },
    { label: 'EXPENSE CURRENCY RISES', at: 1400, ang: 0.5, slab: 3 },
    { label: 'MARKETS FALL \u00b7 CALLS ARRIVE', at: 2400, ang: 2.2, slab: 0 },
    { label: 'THE COORDINATOR IS OUT', at: 3400, ang: 2.9, slab: -1 },
  ];
  // sentence-keyed: incident i is LIVE from sentence i's onset
  const shockLive = (i: number): number =>
    g.sentenceIndex > i ? 1 : g.sentenceIndex === i ? clamp01((g.sentenceOnsetT - 80) / 480) : 0;
  const shockAge = (i: number): number =>
    g.sentenceIndex === i ? g.sentenceOnsetT : g.sentenceIndex > i ? 99999 : -1;
  // F-06 FLAW FIX ("the shock chips repeat the caption's words — 'markets
  // fall' appears twice"): the chips ARE the scene's on-screen list; the
  // karaoke pill now stands down for windows whose words they already
  // carry (the repo's own dedup law) — the VO and the chips stop printing
  // the same phrase twice in one frame.
  declareOnScreenHeadline(shockDefs.map((S2) => S2.label).join(' '));
  if (hubP > 0) {
    ctx.save();
    ctx.globalAlpha = hubP;
    // the hub — GOVERNANCE
    glowBlob(ctx, hx, hy, 210, PALETTE.upVivid, 0.18);
    // AD-4 (Part 2 §2.1 — THE FLAT-FRAME LIFT): the hub's disc is CREAM
    // (the governance core as the frame's value anchor — the one element
    // every pulse lands on), ink text on paper.
    ctx.fillStyle = '#F2ECDD';
    ctx.beginPath();
    // FLAW FIX ("hub chord-fit text drops to the 26px floor — below the
    // 34px label floor the code itself mandates"): the hub grows to r=140
    // (chord ~270px at the word's band) — GOVERNANCE ships AT the label
    // floor with no shrink loop at all.
    ctx.arc(hx, hy, 140, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.85);
    ctx.lineWidth = 4;
    ctx.stroke();
    // F-28 (December 2026 review — THE HUB OCCLUDED ITS OWN LABEL): the
    // title drew in the room's IVORY ink on the CREAM disc — contrast
    // ~1:1, the word invisible except where it spilled past the rim ("the
    // disc covers its own title"). The label now draws in the disc's own
    // dark ink and shrink-fits the r=140 chord (never below 30px).
    ctx.fillStyle = '#16324F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let govSize = LABEL_FLOOR;
    ctx.font = `700 ${govSize}px ${FONT_UI}`;
    while (ctx.measureText('GOVERNANCE').width > 248 && govSize > 30) {
      govSize -= 2;
      ctx.font = `700 ${govSize}px ${FONT_UI}`;
    }
    ctx.fillText('GOVERNANCE', hx, hy - 16);
    // U10 (December 2026 review — the guard must CATCH this class): the
    // hub's own title declares its ink against the disc's cream fill —
    // the ivory-on-cream version of this line (the shipped defect) fails
    // the contrast law at ~1.1:1 and blocks the render.
    registerTextContrast('stress:governance', hx - 124, hy - 40, 248, 48, '#16324F', '#F2ECDD');
    // L16 FIX (visual review — teal #4CD9A4 on the cream hub measured ~1.5:1):
    // the sub-lines join the deep-teal register (~5.5:1 on cream) and
    // register their contrast against the hub's own fill.
    ctx.fillStyle = '#0B6B52';
    // R9: the subtitle joins the label floor (the r=124 hub's chords hold
    // both lines: 'holds it' 183px < 243px, 'together' 199px < 224px)
    let ss = LABEL_FLOOR;
    ctx.font = `600 ${ss}px ${FONT_UI}`;
    // U7: the hub sub-line joins the 30px tier (was 26).
    while (ctx.measureText('holds it').width > 240 && ss > 30) {
      ss -= 2;
      ctx.font = `600 ${ss}px ${FONT_UI}`;
    }
    ctx.fillText('holds it', hx, hy + 24);
    // UP-K2 FIX-3 (verified on screen): 42px lines on a 28px baseline pitch
    // interleave their ascenders/descenders ('ho1ds it / ogether'). A 48px
    // baseline delta (1.14 leading) clears the interleave inside the r=140 hub.
    ctx.fillText('together', hx, hy + 72);
    registerTextContrast('stress:holdsit', hx - 120, hy + 6, 240, 84, '#0B6B52', '#F2ECDD');
    // the four layer slabs around the hub — S3/S5 fix: the slab grows to
    // hold BOTH lines at the label floor ('layer one' at 26px inkFaint sat
    // half under the slab border — now 34px ink, fully inside)
    layers.forEach((L, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 2;
      const lx = hx + Math.cos(a) * 300;
      const ly = hy + Math.sin(a) * 182;
      // connector — FLAW FIX ("connectors invisible or near-invisible — the
      // 'connected layers' concept doesn't actually read"): the inkFaint
      // 3px dashed hairlines read as decoration; the connectors now draw
      // in the system's OWN connector ink (champagne, 4px, solid, with
      // terminal dots) — the four slabs visibly PLUG INTO the hub.
      // FLAW FIX round 2 ("JURISDICTION and PROTECTION have no visible
      // connectors"): the connector previously ended at the slab CENTER —
      // the slab's own body covered the line's whole terminal run on the
      // top/bottom slabs. The line now terminates at the slab's NEAR EDGE
      // (with the terminal dot ON the edge, visible at the feed).
      const endX = lx - Math.cos(a) * 126;
      const endY = ly - Math.sin(a) * 50;
      ctx.strokeStyle = rgba(PALETTE.gold, 0.72);
      ctx.lineWidth = 4;
      ctx.beginPath();
      // R9: hub radius 140 (GOVERNANCE at the label floor) — the
      // connectors start at the new edge
      ctx.moveTo(hx + Math.cos(a) * 152, hy + Math.sin(a) * 152);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.fillStyle = rgba(PALETTE.gold, 0.85);
      for (const tip of [[hx + Math.cos(a) * 152, hy + Math.sin(a) * 152], [endX, endY]]) {
        ctx.beginPath();
        ctx.arc(tip[0], tip[1], 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // the slab — VFX-ROUND-4 / F-06b: once an incident's sentence has
      // landed, the slab it stresses carries a COPPER outline (risk
      // register, per the film's own C1.5 law) instead of the resting
      // champagne border
      const stressedI = shockDefs.findIndex((S3) => S3.slab === i);
      const copper = stressedI >= 0 ? shockLive(stressedI) : 0;
      ctx.fillStyle = rgba('#1B2A45', 0.92);
      roundRect(ctx, lx - 120, ly - 44, 240, 88, 12);
      ctx.fill();
      ctx.strokeStyle = copper > 0.5 ? rgba(PALETTE.downVivid, 0.9) : rgba(PALETTE.gold, 0.5);
      ctx.lineWidth = copper > 0.5 ? 4 : 2.5;
      roundRect(ctx, lx - 120, ly - 44, 240, 88, 12);
      ctx.stroke();
      // SB-2 (Part 2 §2.3 / Part 3 — THE CHAIN-REACTION PULSE): when an
      // incident's sentence lands, a PULSE travels down the connector FROM
      // the stressed slab INTO the governance hub (a bright charge over
      // ~600ms, then an impact ring AT the core). The static hub-and-spoke
      // becomes a visible causality chain on the narration clock.
      const si2 = shockDefs.findIndex((S3) => S3.slab === i);
      if (si2 >= 0) {
        const age2 = shockAge(si2);
        if (age2 >= 0 && age2 < 620) {
          const u = easeInOutSine(clamp01(age2 / 600));
          const px2 = endX + (hx + Math.cos(a) * 152 - endX) * u;
          const py2 = endY + (hy + Math.sin(a) * 152 - endY) * u;
          glowBlob(ctx, px2, py2, 46, PALETTE.downVivid, 0.5);
          ctx.fillStyle = PALETTE.downVivid;
          ctx.beginPath();
          ctx.arc(px2, py2, 9, 0, Math.PI * 2);
          ctx.fill();
        } else if (age2 >= 620 && age2 < 1000) {
          impactRing(ctx, hx + Math.cos(a) * 170, hy + Math.sin(a) * 170, t, t - (age2 - 620), 90, 1.2, PALETTE.downVivid);
        }
      }
      ctx.fillStyle = PALETTE.ink;
      // BUG-C round 3 (the December panel caught 'JURISDICTION'/'PROTECTION'
      // spilling their 240px pills): the slab label shrink-fits the pill's
      // interior (212px usable, floor 28) — every layer name reads INSIDE
      // its own pill at every camera state.
      let slabSize = LABEL_FLOOR;
      ctx.font = `600 ${slabSize}px ${FONT_UI}`;
      while (ctx.measureText(L).width > 212 && slabSize > 28) {
        slabSize -= 2;
        ctx.font = `600 ${slabSize}px ${FONT_UI}`;
      }
      ctx.fillText(L, lx, ly - 12);
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `600 30px ${FONT_UI}`;
      ctx.fillText(['layer one', 'layer two', 'layer three', 'layer four'][i], lx, ly + 24);
      registerRect(`stress:slab${i}`, lx - 120, ly - 44, 240, 88);
    });
    ctx.restore();
    registerRect('stress:hub', hx - 140, hy - 140, 280, 280);
  }

  // the shocks land — one per sentence, copper rings + chips + wires
  shockDefs.forEach((S2, i) => {
    const age = shockAge(i);
    if (age < 0) return;
    const sp = shockLive(i);
    const a = S2.ang;
    const sx = hx + Math.cos(a) * 300;
    const sy = hy + Math.sin(a) * 190;
    // the shock wave
    const ringP = clamp01(age / 900);
    if (ringP < 1) {
      ctx.save();
      ctx.strokeStyle = rgba(PALETTE.downVivid, (1 - ringP) * 0.9);
      ctx.lineWidth = Math.max(2, 26 * (1 - ringP));
      ctx.beginPath();
      // FILE NOTE (unregistered rings crossed y 800-967): the radius caps so
      // the ring's bottom stays above the caption band at every origin.
      const ringR = Math.min(40 + 320 * easeOutCubic(ringP), 788 - sy);
      ctx.arc(sx, sy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // UP-G1 (r7 review — dead effect): the ring was keyed to the retired
      // fixed cues (S2.at 0/1400/…); since the incidents went sentence-keyed,
      // shocks 2-4 rendered with age >380ms and the ring never drew.
      impactRing(ctx, sx, sy, t, t - shockAge(i), 130, 1.5, PALETTE.down);
    }
    // the shock chip — S3/S5 fix: the cramped right column (24px chips
    // pressed against the diagram) becomes a 2×2 grid at the label floor
    // in the dead lower third, under the diagram's slabs
    // B-w4 round 2 (measured, not estimated): the first lift (rows 620/672,
    // right column 900) put the ~550px shock chips INTO the presenter's hip
    // band (1418-1580) — the guard convicted 23-31px host plating. The
    // measured copy (26px plates 441-501) now lays out against the
    // registered masses: LEFT column x 130 (i1 130-594, i3 130-571 — 16px+
    // clear of the bottom slab's 610 flank), RIGHT column x 890 (i0
    // 890-1355, i2 890-1391 — 27px+ clear of the host bands), rows 612/674
    // (bottoms 670/732 — under the universal 736 floor, 68px clear of the
    // live 1-row zone at rest). The chips ride the overflow law's own 26px
    // floor (maxW keeps every copy single-row); every plate clears every
    // mass and every band at every certified camera state.
    // RENDER-GATE ITERATION (the dense guard convicted the old 612/674 rows:
    // the 2-row plates rode the caption clearance band at the full push +
    // drift — 334 frames): the grid moves BESIDE the hub's lower band as
    // single-row plates at 540/600 — clear of the LIQUIDITY slab (x >= 610,
    // y 514-680), the left slab, the host corridor, and the caption band at
    // the worst camera stack (13px of air). The copy is untouched.
    // F-03 FIX (VFX review — every shock label wraps to a 2-row 96px plate
    // at the 30px tier, and the 60px row pitch stacked them INTO each other:
    // 'RISES' and 'DAYS' were clipped by the plate below). The pitch widens
    // to 114px: row1 513-609, row2 627-723 — 16px under the right slab,
    // 13px above the 736 register, no plate ever touches another.
    // VFX-ROUND-4 / F-06b (NO ORPHANS — EVERY INCIDENT WIRED INTO THE
    // DIAGRAM): the 2×2 grid moves under the hub's flanks (rows 585/730)
    // and each chip draws a dashed copper WIRE from its top edge into the
    // GOVERNANCE hub's rim, terminal dot at the chip end — four incidents,
    // four visible wires, the "all boxes wired, no orphans" clause the
    // round-4 market panel demanded. The row-2 plates end at ~778 — under
    // the caption band at rest and clear of the 1-row pill top (~864) under
    // the breathing zoom's 1.15 end state.
    const chipX = i % 2 === 0 ? 860 : 130;
    // guard-verified: rows ride 585/648 (row 2 was 730, then 668 — the
    // twist reaction's lean-in camera pushed both to 754, 18px into the
    // clearance law). Rows: 585..~633 and 648..~696 — 6px of margin under
    // the reaction camera, 15px between rows, clear of the bottom slab
    // (591..679) at both columns and of the host bands.
    // UP-A4 (r7 review — 2-row plates are 96px tall but the grid pitch
    // was 63: chips 2/4 plated the bottom line of chips 1/3, text on
    // text). 112px pitch / 16px inter-row air; bottom row ends 764, still
    // under the caption band at rest.
    const chipY = 552 + Math.floor(i / 2) * 112;
    ctx.save();
    ctx.globalAlpha = sp;
    // the wire: hub rim -> chip top edge (dashed copper, terminal dot)
    // F-3.2 (WR-1 report — THE CALLOUT ENDED IN AN EMPTY ORANGE DOT): the
    // wire stopped 42px ABOVE its chip — the terminal dot floated in empty
    // air and the incident looked unwired. The dot now lands ON the chip's
    // top edge (the plate is the wire's termination, the incident visibly
    // plugged into the hub it stresses).
    if (sp > 0.15) {
      const wireEndX = i % 2 === 0
        ? Math.max(chipX + 120, hx + 250)
        : Math.min(chipX + 336, hx - 250);
      const wireEndY = chipY - 4;
      const dxw = wireEndX - hx, dyw = wireEndY - hy;
      const len = Math.hypot(dxw, dyw) || 1;
      const hubEdgeX = hx + (dxw / len) * 152;
      const hubEdgeY = hy + (dyw / len) * 152;
      ctx.strokeStyle = rgba(PALETTE.downVivid, 0.75);
      ctx.lineWidth = 3.5;
      ctx.setLineDash([9, 8]);
      ctx.beginPath();
      ctx.moveTo(hubEdgeX, hubEdgeY);
      ctx.lineTo(wireEndX, wireEndY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.downVivid;
      ctx.beginPath();
      ctx.arc(wireEndX, wireEndY, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // C6.1/U7 FIX (market review — the shock chips were 26px on dim plates,
    // the chapter's smallest text): the synthesis diagram's annotations join
    // the 30px tier — the intellectual climax's labels read at the feed.
    qChip(ctx, S2.label, chipX, chipY, { tone: 'down', size: 30, maxW: i % 2 === 0 ? 520 : 456 });
    ctx.restore();
  });

  // the combined banner — U8: 5200 -> 2600 (<=40% of the beat's window)
  const bp = clamp01((t - 2600) / 640);
  if (bp > 0) {
    ctx.save();
    ctx.globalAlpha = bp;
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ONE COMBINED SCENARIO — NOT FOUR COMFORTABLE, SEPARATE ONES', W * 0.5, H * 0.145);
    ctx.restore();
  }

  // F16 round 2 (VLM: "points at empty space" — the hub is ~900px from any
  // right-side station, beyond every arm): the host moves to 0.81W and his
  // datum becomes the CUSTODY slab — the diagram's nearest layer and the
  // chapter's own subject. The edge law lands his fingertip ON the slab's
  // border; the touch is real.
  // C6.1 FIX (market review — the datum rect sat ~20px LEFT of the CUSTODY
  // slab, so the certified "real touch" grazed empty space): the datum IS
  // the slab's true rect — the fingertip lands on the plate's border.
  // U-5 (VFX review — the stress test is one of the film's two named key
  // beats): the rig rises to the 1.70 presence band (the pieChart
  // precedent) with the station compensating inward (0.81W → 0.80W) —
  // the fuller figure still lands the same CUSTODY-slab touch at every
  // camera state, and the beat reads as the chapter's big moment.
  sideHost(g, W * 0.80, {
    gesture: 'serious', seed: 69, rig: 1.70, faceDir: 'left',
    datum: { x: hx + 300 - 120, y: hy - 44, w: 240, h: 88, hand: 'point' },
  });
  // SWEEP: the CUSTODY slab the fingertip lands on is the DECLARED contact.
  declareHostContact('stress:slab1');
  registerHeroObject(g.s.sceneKey, 'stress-system', 760, 560, W, H);
}

// ── the exposure map: the film's save card ───────────────────────────────────

const MAP_ROWS = [
  'entities and beneficial owners',
  'custodians and underlying banking groups',
  'currencies versus future spending',
  'guarantees and debt terms',
  'unfunded commitments and expected distributions',
  'decision-makers and backup authority',
];

const FOUR_QUESTIONS = [
  'Who can legally authorize a transfer?',
  'Which account can meet the next obligation without a forced sale?',
  'Which adviser reconciles the tax, legal and investment consequences?',
  'Who has the authority \u2014 and the information \u2014 to act if the principal cannot?',
];

export function exposureMapScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'gold');
  // C6.3 + U4: the questions variant keeps the presenter — the datum list
  // is the four questions themselves, rotated per sentence.
  const questionRects: Array<{ x: number; y: number; w: number; h: number }> = [];

  if (s.questions) {
    // ── THE FOUR QUESTIONS — held on screen, no decorative animation ──
    // F-3.2 (WR-1 report — THE HEADER MUST NOT CONTRADICT THE FRAME): the
    // static "NOW ANSWER FOUR QUESTIONS" kicker sat over a frame showing
    // two questions for ~13s (the rows arrive one per sentence). The header
    // now COUNTS: "QUESTION n OF 4" while the rows build, and only claims
    // FOUR once the fourth row is on screen.
    wrKicker(ctx, g.sentenceIndex >= 3 ? 'NOW ANSWER FOUR QUESTIONS' : `QUESTION ${Math.min(4, g.sentenceIndex + 1)} OF 4`, t);
    // VFX-ROUND-4 / U-NEXT-2 (THE QUESTIONS WALK THE NARRATION): the four
    // rows used to land in the beat's first 2.5s on fixed stage cues while
    FOUR_QUESTIONS.forEach((Q, i) => {
      const qp = g.sentenceIndex > i
        ? 1
        : g.sentenceIndex === i ? clamp01((g.sentenceOnsetT - 60) / 480) : 0;
      if (qp <= 0) return;
      // UP-4: the pitch tightens 0.145H → 0.128H and the stack starts higher
      // (0.185H → 0.165H). The old layout put Q4's wrapped second line at
      // ~775 ink-bottom on the 1080 grid; the camera's ±30px vertical drift
      // pushed it INTO the 2-row caption pill's band (top ≈ 808) — the pill
      // plated the question's tail. The new stack ends at ~700 + drift
      // margin, clear of CAPTION_ZONE_TOP (800) at every drift phase.
      const qy = H * 0.165 + i * H * 0.128;
      ctx.save();
      ctx.globalAlpha = qp;
      ctx.translate(0, (1 - easeOutCubic(qp)) * 34);
      // C6.3 note: the question band collects its rects for the presenter's
      // datum rotation below (U4 — the film keeps its presenter on every
      // staging; a one-off format break read as a missing scene half).
      questionRects.push({ x: W * 0.185, y: qy - 8, w: W * 0.60, h: 100 });
      // the number medallion
      // U5/AD-1 (Part 3 — the sub-sentence beat): the CURRENT question's
      // medallion breathes on the word-accent clock — the map answers every
      // content word between the row onsets.
      const waccEM = g.sentenceIndex === i && g.speaking ? accentPulse(g.beatT, g.wordTimes, g.wordTexts) : 0;
      ctx.fillStyle = rgba(PALETTE.gold, 0.16 + 0.16 * waccEM);
      ctx.beginPath();
      ctx.arc(W * 0.135, qy + 52, 40 + 4 * waccEM, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.65 + 0.3 * waccEM);
      ctx.lineWidth = 3 + 2 * waccEM;
      ctx.stroke();
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.font = `700 52px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), W * 0.135, qy + 54);
      // the question — big, readable, held
      ctx.fillStyle = PALETTE.inkDeep;
      ctx.font = `700 ${TYPE_FLOOR + 10}px ${FONT_DISPLAY}`;
      ctx.textAlign = 'left';
      const ql = wrapText(ctx, Q, W * 0.56, TYPE_FLOOR + 10, 700);
      ql.forEach((ln: string, li: number) => ctx.fillText(ln, W * 0.21, qy + 34 + li * 56));
      ctx.restore();
      registerText(`map:q${i}`, W * 0.185, qy + 2, W * 0.60, 92);
    });
    // WR: the script's DIRECTION — the four questions hold with the
    // presenter BESIDE them (C6.3: the film's only character-free staging
    // broke presenter continuity — "a missing scene half, not a choice"):
    // he stands the companion corridor, presenting each question's band on
    // its own sentence, with no decorative animation over the text.
    declareHostContact('map:q0', 'map:q1', 'map:q2', 'map:q3');
    sideHost(g, W * 0.86, {
      gesture: 'present', seed: 79, rig: RIG.PRESENTER_SIDE, faceDir: 'left', walk: true, groundY: H * 0.64,
      datumList: questionRects.map((r) => ({ ...r, hand: 'point' as const })),
    });
    registerHeroObject(g.s.sceneKey, 'four-questions', W * 0.8, H * 0.6, W, H);
    return;
  }

  if (s.notUseful) {
    // ── the "not useful" cascade ──
    wrKicker(ctx, 'THE PIECES HAVE TO WORK TOGETHER', t);
    const lines = [
      { text: 'A FOREIGN ACCOUNT — if nobody knows how to access it lawfully', strike: 'A FOREIGN ACCOUNT' },
      { text: 'A TRUST — if its administration no longer matches the circumstances', strike: 'A TRUST' },
      { text: 'A LIQUIDITY RESERVE — if it is pledged against the same portfolio that has fallen', strike: 'A LIQUIDITY RESERVE' },
    ];
    lines.forEach((L, i) => {
      // VFX-ROUND-5 / U-NEXT-2: card i lands ON its own strike sentence
      // (s0 foreign account / s1 trust / s2 liquidity reserve) — the
      // cascade builds as the narrator names each failure, not in the
      // beat's first 1.5s
      const lp = g.sentenceIndex > i
        ? 1
        : g.sentenceIndex === i ? clamp01((g.sentenceOnsetT - 80) / 520) : 0;
      if (lp <= 0) return;
      const ly = H * 0.20 + i * H * 0.165;
      ctx.save();
      ctx.globalAlpha = lp;
      ctx.translate(0, (1 - easeOutCubic(lp)) * 30);
      card(ctx, W * 0.09, ly, W * 0.66, H * 0.13, { r: 16 });
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 ${TYPE_FLOOR - 2}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const head = L.strike;
      ctx.fillText(head, W * 0.09 + 36, ly + 52);
      // the strike-through
      const hw = ctx.measureText(head).width;
      ctx.strokeStyle = rgba(PALETTE.down, 0.85);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(W * 0.09 + 30, ly + 52);
      ctx.lineTo(W * 0.09 + 42 + hw, ly + 52);
      ctx.stroke();
      // "not useful" tag
      qChip(ctx, 'NOT USEFUL', W * 0.09 + 44 + hw + 12, ly + 24, { tone: 'down' });
      // the condition
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.fillText(L.text.slice(L.strike.length + 3), W * 0.09 + 36, ly + 104);
      ctx.restore();
      registerRect(`map:nu${i}`, W * 0.09, ly, W * 0.66, H * 0.13);
    });
    // U-3 (VFX review — the 'points at nothing' stagings): the presenter
    // now rotates his pointing datum across the three not-useful cards in
    // narration order (one per sentence) — the hand walks the cascade the
    // VO walks, the cards are the declared contact surface.
    const nuRects = lines.map((_, i) => ({ x: W * 0.09, y: H * 0.20 + i * H * 0.165, w: W * 0.66, h: H * 0.13, hand: 'point' as const }));
    // VFX-ROUND-5 / U-NEXT-1c (THE HEAD-SHAKE ON EVERY STRIKE): each
    // strike sentence opens with a 760ms NO-shake — the head sweeps
    // ±12° at ~2.5Hz (inter-frame head displacement verified on a
    // 12-frame strip at the strike onset), the presenter physically
    // rejecting each 'not useful' arrangement as the narrator names it.
    // Pure f(sentenceIndex, sentenceOnsetT, t) — scrub-safe.
    const shakeW = g.sentenceOnsetT >= 60 && g.sentenceOnsetT <= 820
      ? Math.sin(clamp01((g.sentenceOnsetT - 60) / 760) * Math.PI)
      : 0;
    sideHost(g, W * 0.86, {
      gesture: 'serious', seed: 75, rig: 1.50, faceDir: 'left',
      datumList: nuRects,
      headShake: shakeW,
    });
    registerHeroObject(g.s.sceneKey, 'not-useful', W * 0.66, H * 0.5, W, H);
    return;
  }

  // ── THE MAP itself (and the save card) ──
  wrKicker(ctx, 'A ONE-PAGE EXPOSURE MAP — NOT A NEW ALLOCATION', t);

  // the map sheet — review fix: the sheet narrows 0.56W → 0.53W so the
  // right mini-column can widen enough to hold 'COUNTERPARTIES' at the
  // label floor AND clear the host's arm corridor
  // R6 (the guard's pill ledger — the critique's named save-card class):
  // the sheet compacts 0.545H -> 0.47H (rows re-pitch 62 -> 46) so the SAVE
  // band can move UP under 708 — the old band (792) sat inside the caption
  // pill's camera envelope (plated 35-48px deep on wide-caption frames).
  // VFX-ROUND-3 / UP-B (THE SAVE MOMENT GROWS THE MAP): the save beat's
  // phone-gate twin measured the checklist body at ~10px and the film's
  // whole takeaway unreadable at feed scale — and the beat had NO visual
  // event after 0.6s. At sentence 1 ("If you share it…") the sheet GROWS:
  // width 0.53W → 0.66W, row type 34 → 40px, tick boxes 30 → 34 — the one
  // object the narration tells the viewer to save becomes the frame's
  // largest, most readable object at the exact moment it is named. Pure
  // lerp of one eased k; every layout coordinate derives from it.
  // F-2.2 (WR-1 report — THE TAG COLUMN PLATED THE CARD'S BODY TEXT): the
  // round-3 "save-moment growth" widened the sheet to 0.66W while the tag
  // column sat at 0.63W — the grown sheet ran ~200px UNDER the tags (the
  // LIQUIDITY chip sat on "…expected distributions", the GOVERNANCE plate
  // clipped the sheet edge, and the COMBINED STRESS footer ran under the
  // column). The growth keeps its readability payload but respects the
  // column: the sheet's right edge is CAPPED at column-left − 24px, the
  // growth budget moves into HEIGHT and TYPE instead (rows 34→44px, pitch
  // 46→54, sheet 0.47H→0.51H — bottom 729 stays under the 736 caption
  // clearance law) — the phone-gate win UP-B bought, with no collision. The
  // tag column's contrast joins the fix (F-2.2's "near-invisible GOVERNANCE
  // plate": 0.2→0.38 fill, 0.8→0.95 border).
  const growK = s.saveCard ? 0 : (() => {
    const SI2 = g.sentenceIndex, SO2 = g.sentenceOnsetT;
    return SI2 > 1 ? 1 : SI2 === 1 ? easeInOutSine(clamp01((SO2 - 150) / 700)) : 0;
  })();
  const mx = W * 0.075, my = H * 0.165;
  const colLeft = W * 0.63;
  const mw = Math.min(W * (0.53 + 0.13 * growK), colLeft - 24 - mx);
  const mh = H * (0.47 + 0.04 * growK);
  const rowFont = Math.round(LABEL_FLOOR + 6 * growK);
  // the row band lifts slightly as it grows so the (bottom-anchored, up to
  // 3-row) combined-stress footer keeps its air: rows end 546 → ~567 vs
  // the footer's worst top line at 570 at the grown register.
  const rowStart = my + 118 - 8 * growK;
  const rowPitch = 46 + 8 * growK;
  const boxSize = 30 + 4 * growK;
  const mp = clamp01((t - 220) / 760);
  if (mp > 0) {
    ctx.save();
    ctx.globalAlpha = mp;
    ctx.translate(0, (1 - easeOutCubic(mp)) * 44);
    // cream paper sheet — the one page
    ctx.fillStyle = rgba(PALETTE.shadow, 0.3);
    roundRect(ctx, mx - 5, my + 10, mw, mh, 10);
    ctx.fill();
    ctx.fillStyle = '#F2ECDD';
    roundRect(ctx, mx, my, mw, mh, 10);
    ctx.fill();
    ctx.strokeStyle = rgba('#B9AE93', 0.7);
    ctx.lineWidth = 2;
    roundRect(ctx, mx, my, mw, mh, 10);
    ctx.stroke();
    // the letterhead
    ctx.fillStyle = '#1F2A40';
    ctx.font = `700 ${TYPE_FLOOR + 2}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('WEALTH RESILIENCE EXPOSURE MAP', mx + 36, my + 52);
    ctx.strokeStyle = rgba(PALETTE.gold, 0.65);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mx + 36, my + 82);
    ctx.lineTo(mx + mw - 36, my + 82);
    ctx.stroke();
    // the list rows — each with a tick box
    // U5 (Part 3 — entrance compression): rows gate t-500-i·165 (was
    // t-900-i·330) — the sheet's list completes by ~1.9s instead of 3.1s.
    // UP-C (r2 review — living data): the six rows TICK on the narration —
    // row k's checkbox stamps on sentence min(k, last) and carries a gold
    // pulse, so the worksheet fills as the narrator lists it.
    const tickAt = (k: number) => (g.sentenceIndex >= Math.min(k + 1, 5) ? 1 : 0);
    MAP_ROWS.forEach((R, i) => {
      const rp = clamp01((t - 500 - i * 165) / 560);
      if (rp <= 0) return;
      const ry = rowStart + i * rowPitch;
      ctx.globalAlpha = mp * rp;
      const tick = tickAt(i);
      const tickP = tick ? clamp01((g.sentenceOnsetT + 60) / 260) : 0;
      // the checkbox
      ctx.strokeStyle = tick ? PALETTE.up : '#3E4E70';
      ctx.lineWidth = tick ? 3.5 : 2.5;
      roundRect(ctx, mx + 38, ry - boxSize / 2, boxSize, boxSize, 6);
      ctx.stroke();
      if (tick && tickP > 0 && tickP < 1) {
        ctx.strokeStyle = PALETTE.upVivid;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx + 38 + boxSize * 0.24, ry);
        ctx.lineTo(mx + 38 + boxSize * 0.44, ry + boxSize * 0.26);
        ctx.lineTo(mx + 38 + boxSize * 0.8, ry - boxSize * 0.22);
        ctx.stroke();
      } else if (tick) {
        ctx.strokeStyle = PALETTE.upVivid;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx + 38 + boxSize * 0.24, ry);
        ctx.lineTo(mx + 38 + boxSize * 0.44, ry + boxSize * 0.26);
        ctx.lineTo(mx + 38 + boxSize * 0.8, ry - boxSize * 0.22);
        ctx.stroke();
      }
      if (tick) {
        ctx.fillStyle = rgba(PALETTE.ink, 1);
        ctx.font = `600 ${rowFont}px ${FONT_UI}`;
      }
      // the row text
      // UP-4: the repeated 'List:' prefix read as a typo on every row
      // ('List:custodians…'). The worksheet intent survives in the title;
      // rows are clean.
      ctx.fillStyle = '#26324B';
      // VFX-ROUND-5 / F-18 + U-NEXT-3 (THE ROWS STAY ON THE PAPER): the
      // 38px label floor made the longest row ('unfunded commitments and
      // expected distributions') run ~57px PAST the paper's right edge
      // — into the mini column's air. Each row now shrink-fits the
      // sheet's own interior (floor 30, the chip tier) before it draws,
      // so no row can leave the paper and none can touch the column.
      let rowF = rowFont;
      ctx.font = `600 ${rowF}px ${FONT_UI}`;
      while (ctx.measureText(R).width > mw - 130 && rowF > 30) {
        rowF -= 2;
        ctx.font = `600 ${rowF}px ${FONT_UI}`;
      }
      ctx.textAlign = 'left';
      ctx.fillText(R, mx + 38 + boxSize + 20, ry + 1);
      registerText(`map:row${i}`, mx + 30, ry - 22, mw - 60, 44);
    });
    // the combined scenario footer on the sheet — anchored to the sheet's
    // own bottom edge (the block grows UPWARD, so no wrap count can ever
    // clip its tail at the paper edge)
    // U5: 3100 -> 1500 (the report's own concrete number) — the combined
    // scenario lands with the list, not 3s of quiet sheet.
    const fp2 = clamp01((t - 1500) / 620);
    if (fp2 > 0) {
      ctx.globalAlpha = mp * fp2;
      ctx.fillStyle = '#1F2A40';
      // R9 correction: the raise to 34 made the 2-line cap DROP the tail
      // ('PRINCIPAL UNAVAILABLE' never rendered — vision-verified). The
      // footer stays at its DOCUMENTED container register (30px — the
      // sheet's own width law) and the wrap cap rises to THREE lines so
      // the full copy ships: "never truncate" beats the floor here, and
      // the block still bottom-anchors clear of the last row (top line
      // 646 vs row bottom 636).
      // U10 (feed-scale floor): 30 -> 34 — the footer is the sheet's payoff
      // line; at 30px it rendered 5px glyphs at the 320px feed gate.
      ctx.font = `600 34px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const fl = wrapText(ctx, 'COMBINED STRESS: CUSTODIAN 30 DAYS OUT · CURRENCY MOVES · MARKETS FALL · CALLS ARRIVE · PRINCIPAL UNAVAILABLE', mw - 76, 34, 600).slice(0, 3);
      // C6.2 FIX (market review — the footer sat tight to the card edge): the
      // block bottom-anchors 40px inside the sheet — a full label band of air
      // under the sheet's payoff line at every wrap count.
      const fBase = my + mh - 40;
      fl.forEach((ln: string, li: number) => ctx.fillText(ln, mx + 38, fBase - (fl.length - 1 - li) * 38));
    }
    ctx.restore();
    registerRect('map:sheet', mx, my, mw, mh);
  }

  // the four layers + governance mini-diagram at right — S5 fix ("the
  // minis column and the host's arm collide"): the column widens for the
  // label floor and parks clear of the host corridor
  // U5: 2000 -> 1000 — the right column lands with the sheet's list, not
  // two seconds after it.
  // F-18 (VFX review — POWERPOINT DENSITY ON THE SAVE-CARD BEAT): the
  // save variant packed ~14-24 elements — the sheet's six rows AND a
  // four-chip minis column + governance plate whose contents (jurisdiction,
  // custody, legal, liquidity, governance) DUPLICATE rows the sheet itself
  // already lists. The save beat's VO names one object to hold onto ("save
  // that exposure map and the four questions") — so the save variant ships
  // ONE focal object: the sheet, the save ribbon, the presenter whose hand
  // lands on the sheet's near edge. The minis column stays on the
  // non-save stagings where the VO builds the framework.
  const miniP = s.saveCard ? 0 : clamp01((t - 1000) / 760);
  if (miniP > 0) {
    // VFX-ROUND-5 / F-18 (THE FINAL LAYOUT REFINEMENT, part 1): the column
    // shifts right and narrows (0.615W/0.155W — 0.63W/0.145W) — measured
    // air: the sheet's last row and the COMBINED STRESS footer both keep
    // 46px+ of clear space to the column at every camera state (the old
    // column left the footer 10px {EMD} the panel read the GOVERNANCE plate
    // clipping 'MOVES'), and the column's right edge keeps 48px+ clear of
    // the presenter's hip band.
    const dx = W * 0.63, dy = H * 0.15, dw = W * 0.145;
    ctx.save();
    ctx.globalAlpha = miniP;
    const minis = ['JURISDICTION & CURRENCY', 'CUSTODY & COUNTERPARTIES', 'LEGAL PROTECTION', 'LIQUIDITY'];
    // review fix: the column compacts (86 → 72 pitch, 64px rows) and rides
    // higher — the host's approach arm to the sheet's corner passes UNDER
    // the column with clearance at every box
    // U2e (Part 3 F-01-class — "CUSTODY & COUNTERPARTIES overflows its chip
    // plate... the word extends past both left and right borders — hard
    // failure"): the mini labels shrink-fit their plate (floor 28 — the
    // report's own chip-floor for these plates) BEFORE the wrap, so the
    // longest word ('COUNTERPARTIES') can never print past its borders.
    minis.forEach((M, i) => {
      let ms2 = LABEL_FLOOR;
      ctx.font = `600 ${ms2}px ${FONT_UI}`;
      let longest = Math.max(...M.split(' ').map((w) => ctx.measureText(w).width));
      while (longest > dw - 28 && ms2 > 30) {
        ms2 -= 1;
        ctx.font = `600 ${ms2}px ${FONT_UI}`;
        longest = Math.max(...M.split(' ').map((w) => ctx.measureText(w).width));
      }
      const my2 = dy + i * 88;
      // C6.2 FIX (market review — the right-rail pills were the lowest-contrast
      // elements in the sheet: navy-on-navy plates on the gold wash): the
      // plates LIGHTEN a register (#26395C) with a stronger champagne border —
      // the keep/share artifact's rail reads at the feed — and the shrink
      // floor joins the 30px tier (U7).
      ctx.fillStyle = rgba('#26395C', 0.96);
      roundRect(ctx, dx, my2, dw, 82, 12);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.65);
      ctx.lineWidth = 2.5;
      roundRect(ctx, dx, my2, dw, 82, 12);
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const ml = wrapText(ctx, M, dw - 20, ms2, 600);
      ml.forEach((ln: string, li: number) => ctx.fillText(ln, dx + dw / 2, my2 + 41 - (ml.length - 1) * 18 + li * 36));
      registerRect(`map:mini${i}`, dx, my2, dw, 82);
    });
    // the governance connector — R9: follows the mini column's pitch
    // FLAW FIX ("the pointing arm clips into the LIQUIDITY chip"): the
    // governance plate drops its own 38px lower — the presenter's arm to
    // the sheet threads the WIDENED clear corridor between the LIQUIDITY
    // chip (bottom 508) and the governance plate (top 562) at every
    // camera state, touching neither (the U3 clear-air rule, vertically).
    const gy = dy + 4 * 88 + 44;
    // F-2.2 (WR-1 report — the GOVERNANCE ghost plate read at
    // "near-invisible contrast"): the emerald wash deepens 0.2→0.38 and the
    // border 0.8→0.95 so the fifth connector reads at the feed gate.
    ctx.fillStyle = rgba(PALETTE.upVivid, 0.38);
    roundRect(ctx, dx, gy, dw, 62, 12);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.95);
    ctx.lineWidth = 2.5;
    roundRect(ctx, dx, gy, dw, 62, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
    // C6.2 FIX (market review — '+ GOVERNANCE pale green on dark': the
    // upVivid text on its own 0.2-alpha upVivid plate measured ~1.6:1): the
    // label carries porcelain ink; the emerald stays as the plate's own
    // border color — the fifth connector reads at the feed.
    ctx.fillText('+ GOVERNANCE', dx + dw / 2, gy + 32);
    ctx.restore();
  }

  // the save-card chip — S2-class fix: the bookmark + chip sat ON the
  // map sheet's rows (mid-screen furniture). The save ribbon now owns the
  // band BELOW the sheet, beside the chip
  if (s.saveCard) {
    const sp = clamp01((t - 600) / 640);
    if (sp > 0) {
      ctx.save();
      ctx.globalAlpha = sp;
      const ent = entranceOffset(sp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 40); // UP-E
    ctx.translate(ent.dx, ent.dy);
      // the bookmark ribbon — left of the chip, on the same band
      // R6: the band parked at 704 — under the compacted sheet, clear of the
      // 1-row pill's worst camera envelope (was 792: plated 35-48px)
      // SWEEP (the chip's right end met the host's hip corridor): the
      // ribbon + chip re-center 0.36/0.58W -> 0.27/0.52W — the whole lockup
      // ends left of the presenter's bands.
      // B-w4 (the caption-clearance law, scene side): the 704/708 band rode
      // 14px into the widened 64px zone at the breathing zoom's 1.15 end
      // state. The sheet lifts 10.8px (my 0.175H → 0.165H) and the lockup
      // follows (ribbon 692, chip 696): the chip's plate ends at 754 —
      // under the universal floor's drift budget, and 46px clear of the
      // live zone at rest.
      const by = 692;
      // C6.2 FIX (market review — the ribbon "floats between card and host,
      // misaligned with both"): the chip draws FIRST and the ribbon anchors
      // to its REAL left edge (qChip returns the width) — one lockup, one
      // band, the bookmark pinning the save pill it belongs to.
      const chipCX = W * 0.52;
      // C6.2: the chip copy shortens to the single-row form — the 2-row plate
      // rode within 8px of the caption band and graze-flagged at the drift
      // peak; 'SAVE THIS MAP' reads at the feed and keeps its meaning.
      const chipW = qChip(ctx, 'SAVE THIS MAP', chipCX, 696, { tone: 'gold', align: 'center' });
      const bx = chipCX - chipW / 2 - 58; // REVIEW-PANEL: the lockup closes to a 26px gap
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.beginPath();
      ctx.moveTo(bx - 26, by);
      ctx.lineTo(bx + 26, by);
      ctx.lineTo(bx + 26, by + 44);
      ctx.lineTo(bx, by + 26);
      ctx.lineTo(bx - 26, by + 44);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      sparkles(ctx, W * 0.58, 716, t, 600, { count: 8, radius: 170, gold: true });
    }
  }

  // U3 (Part 3 — THE SYNC RULE + CLEAR-AIR CONTACT): the sheet's far edge
  // sat OUTSIDE the arm's reach from this station — the degraded honest
  // point landed INSIDE the LIQUIDITY mini chip (guard-caught 52px deep —
  // the audit's own "the pointing arm clips into the LIQUIDITY chip").
  // The contact verb now lands on the mini column's NEAR (right) edge at
  // the CUSTODY chip's row — the framework layer the caption names —
  // declared as the designed touch; the arm crosses nothing.
  // F-18 companion: on the save variant the minis column is retired — the
  // presenter's hand lands on the SHEET's near edge instead (the one
  // object this beat tells the viewer to save).
  declareHostContact('map:mini0', 'map:mini1', 'map:mini2', 'map:mini3');
  // L19 FIX (visual review — the arm crossed the LIQUIDITY/+GOVERNANCE
  // chips on its way to the column's far edge): the host stands at 0.858W
  // and the contact lands on the column's OWN near (right) edge, so the
  // arm travels right of the chips at every camera state.
  sideHost(g, W * 0.858, {
    gesture: s.saveCard ? 'pointL' : 'present', seed: 78, rig: 1.45, faceDir: 'left', // UP-7: 0.86 cropped the figure at the frame edge under the exit camera
    // F-CA-2 (r2 review — 'points at nothing' on the map staging): the
    // presenter's hand now lands on the mini column's OWN near edge — the
    // declared contact surface (the framework the caption names) — instead
    // of presenting from clear air. The save variant keeps its sheet-edge
    // touch (UP-B).
    contact: s.saveCard
      ? { x: mx + mw + 14, y: H * 0.165 + H * 0.24, hand: 'point' } // UP-B: tracks the GROWN sheet edge
      : { x: W * 0.63 + W * 0.145 + 8, y: H * 0.15 + 36, hand: 'point' }, // L19: the column's right edge (the near side from the host's stance)
  });
  registerHeroObject(g.s.sceneKey, 'exposure-map', mw, mh, W, H);
}
