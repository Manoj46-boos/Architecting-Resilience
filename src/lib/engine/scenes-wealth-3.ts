/**
 * WR — THE WEALTH-RESILIENCE SCENES, part three.
 * The liquidity chapter and the combined stress test: the liquidity
 * calendar, the gated exit, the loan-to-value math, the three buckets,
 * "cash-like", the real liquidity number, the four shocks and the
 * exposure map (the film's save card).
 */

import { SceneCtx } from './scene-context';
import { clamp01, easeOutCubic, easeOutBack, easeInOutSine, easeInOutCubic, window4, hash01, hashStr, fmtCountUp } from './easing';
import {
  PALETTE, rgba, paintBg, scenePlate, chapterFamily, card,
  roundRect, glowBlob, FONT_DISPLAY, FONT_UI, TYPE_FLOOR, LABEL_FLOOR, CAPTION_ZONE_TOP,
} from './theme';
import { impactRing, sparkles, subjectHalo, microShake, drawK3D } from './effects';
import { registerRect, registerText } from './collision';
import { registerHeroObject } from './composition';
import { sourceTag, wrapText } from './charts';
import { wrBg, sideHost, qChip, wrKicker } from './scenes-wealth';

// ── the liquidity calendar: the next twenty-four months ──────────────────────

export function liquidityCalendarScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'up');
  wrKicker(ctx, 'START WITH A LIQUIDITY CALENDAR — THE NEXT 24 MONTHS', W * 0.07, H * 0.152, t);

  const tlY = H * 0.44;
  const x0 = W * 0.09, x1 = W * 0.875;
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
    // month ticks — 24 of them, quarter majors
    for (let m = 0; m <= 24; m += 3) {
      const mx = x0 + (x1 - x0) * (m / 24);
      ctx.strokeStyle = rgba(PALETTE.inkFaint, 0.7);
      ctx.lineWidth = m % 12 === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(mx, tlY - 10);
      ctx.lineTo(mx, tlY + 10);
      ctx.stroke();
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = `400 ${LABEL_FLOOR - 6}px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m === 0 ? 'MONTH 0' : m === 24 ? 'MONTH 24' : `${m}`, mx, tlY + 38);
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
    for (let k = 0; k < M.n; k++) {
      const frac = (0.1 + ((mi * 7 + k * 5) % 21) * 0.042);
      const mx = x0 + (x1 - x0) * frac;
      const mk = clamp01((t - 900 - mi * 480 - k * 130) / 420);
      if (mk <= 0) continue;
      ctx.save();
      ctx.globalAlpha = mk;
      const tn = M.tone === 'down' ? PALETTE.down : M.tone === 'up' ? PALETTE.upVivid : PALETTE.goldDisplay;
      if (M.kind === 'pay') {
        // recurring payments — small gold dots
        ctx.fillStyle = tn;
        ctx.beginPath();
        ctx.arc(mx, tlY - 34 - 0, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (M.kind === 'call') {
        // capital calls — copper flags
        ctx.fillStyle = tn;
        ctx.beginPath();
        ctx.moveTo(mx, tlY + 24);
        ctx.lineTo(mx, tlY + 52);
        ctx.lineTo(mx + 26, tlY + 38);
        ctx.closePath();
        ctx.fill();
      } else if (M.kind === 'reprice') {
        // repricing windows — diamonds
        ctx.save();
        ctx.translate(mx, tlY - 44);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = tn;
        ctx.fillRect(-8, -8, 16, 16);
        ctx.restore();
      } else {
        // distributions — solid (contractual) vs dashed (expected)
        ctx.strokeStyle = tn;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.setLineDash(k % 2 === 0 ? [] : [7, 7]);
        ctx.beginPath();
        ctx.moveTo(mx - 10, tlY + 30);
        ctx.lineTo(mx + 10, tlY + 30);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
    // the legend card
    const ly = H * 0.135 + (mi % 2) * 74;
    const lx = W * 0.075 + Math.floor(mi / 2) * W * 0.36;
    ctx.save();
    ctx.globalAlpha = mp;
    qChip(ctx, M.label, lx, ly, { tone: M.tone, size: 26 });
    ctx.restore();
  });

  // the closing line
  const cp = clamp01((t - 3600) / 600);
  if (cp > 0) {
    ctx.save();
    ctx.globalAlpha = cp;
    qChip(ctx, 'WHICH DISTRIBUTIONS ARE CONTRACTUAL — AND WHICH ARE MERELY EXPECTED?', W * 0.40, 640, { tone: 'gold', align: 'center', size: 27 });
    ctx.restore();
  }

  sideHost(g, W * 0.86, { gesture: 'present', seed: 51, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'liquidity-calendar', x1 - x0, H * 0.5, W, H);
}

// ── the gated exit: plan limits, not a promise ───────────────────────────────

export function gatedExitScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'A REPORTED VALUE IS NOT AN EXIT AT THAT VALUE', W * 0.07, H * 0.152, t);

  // the NAV tank
  const tx = W * 0.095, ty = H * 0.20, tw = W * 0.40, th = H * 0.40;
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
    const fill = clamp01((t - 500) / 1200);
    const lh = (th - 24) * 0.82 * easeInOutSine(fill);
    const lg = ctx.createLinearGradient(0, ty + th - 12 - lh, 0, ty + th - 12);
    lg.addColorStop(0, rgba(PALETTE.goldDisplay, 0.72));
    lg.addColorStop(1, rgba(PALETTE.goldDisplay, 0.42));
    ctx.fillStyle = lg;
    roundRect(ctx, tx + 12, ty + th - 12 - lh, tw - 24, lh, 10);
    ctx.fill();
    // the meniscus shine
    ctx.fillStyle = rgba('#FFFFFF', 0.22);
    ctx.fillRect(tx + 20, ty + th - 12 - lh + 3, tw - 40, 3);
    // the label
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('REPORTED NAV', tx + 34, ty + 48);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('the full value, on the statement', tx + 34, ty + th - 44);
    ctx.restore();
    registerRect('gate:tank', tx, ty, tw, th);
  }

  // the narrow gate in the tank wall
  const gp = clamp01((t - 1500) / 700);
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
    // the trickle
    ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.8);
    ctx.lineWidth = 6;
    ctx.beginPath();
    const trk = easeInOutSine(clamp01((t - 1900) / 900));
    ctx.moveTo(gx + 70, gy - 8);
    ctx.quadraticCurveTo(gx + 130, gy + 26, gx + 190, gy + 60 + trk * 60);
    ctx.stroke();
    ctx.restore();
  }

  // the two limit dials
  const dials = [
    { label: 'PER MONTH', value: '2%', x: W * 0.60, y: H * 0.195 },
    { label: 'PER QUARTER', value: '5%', x: W * 0.60, y: H * 0.42 },
  ];
  dials.forEach((D, i) => {
    const dp = clamp01((t - 2100 - i * 460) / 700);
    if (dp <= 0) return;
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.translate(0, (1 - easeOutBack(dp)) * 40);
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
    ctx.arc(D.x, D.y + dr * 0.8, dr, Math.PI * 1.05, Math.PI * 1.05 + sweep);
    ctx.stroke();
    // the value
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 72px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(D.value, D.x, D.y + dr * 0.55);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText(`AGGREGATE REPURCHASES · ${D.label}`, D.x, D.y + dr * 1.32);
    ctx.restore();
  });

  // leaders from the dials to the gate
  {
    const lp = clamp01((t - 2600) / 600);
    if (lp > 0) {
      const gateX = tx + tw + 34;
      const gateY = ty + th * 0.55;
      ctx.save();
      ctx.globalAlpha = lp * 0.55;
      ctx.strokeStyle = PALETTE.downVivid;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      for (const D of dials) {
        ctx.beginPath();
        ctx.moveTo(D.x - 100, D.y + 44);
        ctx.bezierCurveTo(tx + tw + 40, D.y + 70, gateX - 40, gateY - 20, gateX, gateY);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
  // the caveat
  const cp = clamp01((t - 3100) / 640);
  if (cp > 0) {
    ctx.save();
    ctx.globalAlpha = cp;
    qChip(ctx, 'PLAN LIMITS — NOT A PROMISE THAT EVERY INVESTOR COULD EXIT ON DEMAND', W * 0.42, 640, { tone: 'down', align: 'center', size: 27 });
    ctx.restore();
  }

  sourceTag(ctx, W, (s as { source?: string }).source, 1002);
  sideHost(g, W * 0.86, { gesture: 'pointL', seed: 54, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'gated-exit', tw + 300, th, W, H);
}

// ── the loan-to-value math: the worked illustration ─────────────────────────

export function ltvMathScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'THE SAME DISCIPLINE', W * 0.07, H * 0.152, t);

  // the two masses: collateral vs debt
  const cy = H * 0.24;
  const phase2 = clamp01((t - 2900) / 900); // the collateral falls

  // COLLATERAL bar (left)
  const colP = clamp01((t - 260) / 760);
  if (colP > 0) {
    const bx = W * 0.10, bw = W * 0.27;
    const bh0 = H * 0.27;
    const bh = bh0 * (1 - 0.30 * easeInOutCubic(phase2));
    const by = cy + bh0 - bh;
    ctx.save();
    ctx.globalAlpha = colP;
    // the bar
    const bg = ctx.createLinearGradient(0, by, 0, cy + bh0);
    bg.addColorStop(0, rgba(PALETTE.upVivid, 0.55));
    bg.addColorStop(1, rgba(PALETTE.up, 0.30));
    ctx.fillStyle = bg;
    roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.8);
    ctx.lineWidth = 3;
    roundRect(ctx, bx, by, bw, bh, 12);
    ctx.stroke();
    // the label + counter
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 76px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const colV = 10 - 3 * easeInOutCubic(phase2);
    ctx.fillText(`$${colV.toFixed(0)}M`, bx + bw / 2, by - 52);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('COLLATERAL', bx + bw / 2, by - 106);
    if (phase2 > 0 && phase2 < 1 && Math.sin(t / 90) > 0) {
      ctx.fillStyle = PALETTE.down;
      ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.fillText('\u221230%', bx + bw + 64, by + 26);
    }
    ctx.restore();
    registerRect('ltv:col', bx, by - 116, bw, bh + 116);
  }

  // DEBT bar (right) — unchanged
  const dbP = clamp01((t - 800) / 760);
  if (dbP > 0) {
    const dx = W * 0.52, dw = W * 0.27;
    const dh = H * 0.30 * 0.30 / 0.30 * (3 / 10) * (10 / 3) * 0.30; // proportional: $3M of $10M
    const dh2 = H * 0.27 * 0.3;
    const dy = cy + H * 0.27 - dh2;
    ctx.save();
    ctx.globalAlpha = dbP;
    const dg = ctx.createLinearGradient(0, dy, 0, cy + H * 0.30);
    dg.addColorStop(0, rgba(PALETTE.downVivid, 0.55));
    dg.addColorStop(1, rgba(PALETTE.down, 0.30));
    ctx.fillStyle = dg;
    roundRect(ctx, dx, dy, dw, dh2, 12);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.downVivid, 0.8);
    ctx.lineWidth = 3;
    roundRect(ctx, dx, dy, dw, dh2, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 76px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('$3M', dx + dw / 2, dy - 52);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('THE LOAN \u00b7 UNCHANGED', dx + dw / 2, dy - 106);
    ctx.restore();
    registerRect('ltv:debt', dx, dy - 116, dw, dh2 + 116);
    void dh;
  }

  // the LTV readout + the 40% line
  const rp = clamp01((t - 1600) / 700);
  if (rp > 0) {
    const rx = W * 0.5, ry = H * 0.575;
    // the gauge track
    ctx.save();
    ctx.globalAlpha = rp;
    ctx.fillStyle = rgba(PALETTE.track, 0.55);
    roundRect(ctx, W * 0.10, ry, W * 0.70, 30, 15);
    ctx.fill();
    // the safe zone (0-40%)
    ctx.fillStyle = rgba(PALETTE.up, 0.30);
    roundRect(ctx, W * 0.10, ry, W * 0.70 * 0.4, 30, 15);
    ctx.fill();
    // the lender's limit line at 40%
    const limX = W * 0.10 + W * 0.70 * 0.4;
    ctx.strokeStyle = PALETTE.goldDisplay;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(limX, ry - 26);
    ctx.lineTo(limX, ry + 56);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A LENDER\u2019S 40% LIMIT — AN ILLUSTRATION', limX, ry + 78);
    // the LTV marker travels 30% → 42.9%
    const ltv = 0.30 + 0.129 * easeInOutCubic(phase2);
    const mx = W * 0.10 + W * 0.70 * ltv;
    ctx.fillStyle = ltv > 0.4 ? PALETTE.downVivid : PALETTE.upVivid;
    ctx.beginPath();
    ctx.moveTo(mx, ry - 12);
    ctx.lineTo(mx + 14, ry + 15);
    ctx.lineTo(mx, ry + 42);
    ctx.lineTo(mx - 14, ry + 15);
    ctx.closePath();
    ctx.fill();
    // the big readout
    ctx.fillStyle = ltv > 0.4 ? PALETTE.down : PALETTE.inkDeep;
    ctx.font = `700 84px ${FONT_DISPLAY}`;
    const pct = ltv * 100;
    ctx.fillText(`LTV ${pct.toFixed(1)}%`, W * 0.38, ry - 62);
    ctx.restore();
    registerRect('ltv:gauge', W * 0.10, ry - 104, W * 0.70, 184);
    // the crossing event
    if (phase2 >= 1) {
      const t0 = 2900 + 900;
      if (t > t0 && t < t0 + 700) {
        impactRing(ctx, mx, ry + 15, t, t0, 190, 1.7, PALETTE.down);
      }
      const ap = clamp01((t - t0 - 200) / 520);
      if (ap > 0) {
        ctx.save();
        ctx.globalAlpha = ap;
        qChip(ctx, 'A COLLATERAL PROBLEM', W * 0.635, 102, { tone: 'down', size: 27 });
        ctx.restore();
      }
    }
  }

  // the standing footnote — the illustration label the script requires
  {
    const fp = phase2 >= 1 ? 0.95 : clamp01((t - 2400) / 560);
    if (fp > 0) {
      ctx.save();
      ctx.globalAlpha = fp;
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = `400 ${LABEL_FLOOR - 2}px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('ILLUSTRATION \u2014 NOT A LENDER\u2019S TERMS', W * 0.30, 210);
      ctx.restore();
    }
  }

  sideHost(g, W * 0.86, { gesture: 'heroExplain', seed: 57, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'ltv-math', W * 0.77, H * 0.62, W, H);
}

// ── the three liquidity buckets ──────────────────────────────────────────────

export function liquidityBucketsScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'up');
  wrKicker(ctx, 'A USEFUL FRAMEWORK — THREE BUCKETS', W * 0.07, H * 0.152, t);

  const buckets = [
    { name: 'OPERATING', note: 'runs the machine', tone: 'up', fill: 0.62, cap: 'protects decisions' },
    { name: 'OBLIGATIONS', note: 'known & contingent', tone: 'gold', fill: 0.5, cap: 'protects decisions' },
    { name: 'OPTIONAL\nOPPORTUNITIES', note: 'never competes with the first two', tone: 'muted', fill: 0.34, cap: 'only true surplus' },
  ];
  const bw = W * 0.21, gap = W * 0.03, x0 = W * 0.075, by = H * 0.215, bh = H * 0.40;
  buckets.forEach((B, i) => {
    const bp = clamp01((t - 240 - i * 420) / 760);
    if (bp <= 0) return;
    const bx = x0 + i * (bw + gap);
    ctx.save();
    ctx.globalAlpha = bp;
    ctx.translate(0, (1 - easeOutBack(bp)) * 46);
    // the vessel (glass, open top)
    ctx.fillStyle = rgba('#1B2A45', 0.8);
    roundRect(ctx, bx, by, bw, bh, { tl: 10, tr: 10, bl: 18, br: 18 } as never);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
    ctx.lineWidth = 3;
    roundRect(ctx, bx, by, bw, bh, 18);
    ctx.stroke();
    // the liquid
    const fp2 = clamp01((t - 800 - i * 420) / 1500);
    const tn = B.tone === 'up' ? PALETTE.upVivid : B.tone === 'gold' ? PALETTE.goldDisplay : PALETTE.sage;
    const lh = (bh - 20) * B.fill * easeInOutSine(fp2);
    const lg = ctx.createLinearGradient(0, by + bh - 10 - lh, 0, by + bh - 10);
    lg.addColorStop(0, rgba(tn, 0.55));
    lg.addColorStop(1, rgba(tn, 0.25));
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
    B.name.split('\n').forEach((ln, li) => ctx.fillText(ln, bx + bw / 2, by - 74 + li * 42));
    // the note below
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    const nl = wrapText(ctx, B.note, bw + 70, LABEL_FLOOR, 400);
    nl.forEach((ln: string, li: number) => ctx.fillText(ln, bx + bw / 2, by + bh + 40 + li * 34));
    ctx.restore();
    registerRect(`bucket:${i}`, bx, by - 90, bw, bh + 130);
  });

  // the law under the buckets
  const lp = clamp01((t - 3400) / 620);
  if (lp > 0) {
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('THE FIRST TWO PROTECT DECISIONS. THE THIRD SHOULD NEVER COMPETE WITH THEM.', W * 0.5, 812); // UP-6: was 648 — struck through the buckets' outlines
    ctx.restore();
  }

  sideHost(g, W * 0.86, { gesture: 'present', seed: 60, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'three-buckets', bw * 3 + gap * 2, bh, W, H);
}

// ── "cash-like" is not a legal category ──────────────────────────────────────

export function cashLikeScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'down');
  wrKicker(ctx, '\u201cCASH-LIKE\u201d IS NOT A LEGAL CATEGORY', W * 0.07, H * 0.152, t);

  const cards = [
    { name: 'A BANK DEPOSIT', note: 'a claim on the bank \u00b7 deposit protections apply', tone: 'down' },
    { name: 'A MONEY-MARKET FUND', note: 'a fund interest \u00b7 its own rules and risks', tone: 'gold' },
    { name: 'A SHORT-DURATION\nBOND FUND', note: 'market value moves \u00b7 settlement and terms differ', tone: 'up' },
  ];
  const cw = W * 0.225, gap = W * 0.026, x0 = W * 0.075, cy = H * 0.20, chh = H * 0.42;
  cards.forEach((C, i) => {
    const cp = clamp01((t - 240 - i * 400) / 700);
    if (cp <= 0) return;
    const cx = x0 + i * (cw + gap);
    ctx.save();
    ctx.globalAlpha = cp;
    ctx.translate(0, (1 - easeOutBack(cp)) * 50);
    card(ctx, cx, cy, cw, chh, { r: 18 });
    // the coin stack icon
    const ix = cx + cw / 2, iy = cy + 96;
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = k === 0 ? rgba(PALETTE.goldDisplay, 0.9) : rgba(PALETTE.gold, 0.75);
      ctx.beginPath();
      ctx.ellipse(ix, iy + k * 16, 34 - k * 3, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.goldDeep, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // the name
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    C.name.split('\n').forEach((ln, li) => ctx.fillText(ln, ix, cy + 186 + li * 42));
    // the note
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    const nl = wrapText(ctx, C.note, cw - 56, LABEL_FLOOR, 400);
    nl.forEach((ln: string, li: number) => ctx.fillText(ln, ix, cy + chh - 96 + li * 36));
    ctx.restore();
    registerRect(`cashlike:${i}`, cx, cy, cw, chh);
  });

  const vp = clamp01((t - 2600) / 620);
  if (vp > 0) {
    ctx.save();
    ctx.globalAlpha = vp;
    qChip(ctx, 'DIFFERENT RISKS \u00b7 DIFFERENT SETTLEMENT \u00b7 DIFFERENT PROTECTIONS', W * 0.5, 640, { tone: 'gold', align: 'center', size: 30 });
    ctx.restore();
  }

  sideHost(g, W * 0.86, { gesture: 'pointL', seed: 63, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'cash-cards', cw * 3 + gap * 2, chh, W, H);
}

// ── the real liquidity number ────────────────────────────────────────────────

export function netLiquidScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'gold');
  wrKicker(ctx, 'THE REAL LIQUIDITY NUMBER', W * 0.07, H * 0.152, t);

  // the gross figure
  const gp = clamp01((t - 200) / 700);
  if (gp > 0) {
    ctx.save();
    ctx.globalAlpha = gp;
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('THE GROSS VALUE OF YOUR LIQUID ASSETS', W * 0.09, H * 0.205);
    ctx.fillStyle = rgba(PALETTE.ink, 0.55);
    ctx.font = `700 88px ${FONT_DISPLAY}`;
    ctx.fillText('$ \u2014\u2014\u2014', W * 0.09, H * 0.285);
    ctx.strokeStyle = rgba(PALETTE.inkFaint, 0.5);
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
  deductions.forEach((D, i) => {
    const dp = clamp01((t - 1100 - i * 460) / 620);
    if (dp <= 0) return;
    const dx = W * 0.09, dy = H * 0.425 + i * 74;
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.translate((1 - easeOutCubic(dp)) * -40, 0);
    // the minus marker
    ctx.strokeStyle = PALETTE.downVivid;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dx + 6, dy + 29);
    ctx.lineTo(dx + 34, dy + 29);
    ctx.stroke();
    qChip(ctx, D.label, dx + 56, dy, { tone: 'down', size: 30 });
    ctx.restore();
  });

  // the arrow down to the real number
  const ap = clamp01((t - 3100) / 560);
  if (ap > 0) {
    ctx.save();
    ctx.globalAlpha = ap;
    ctx.strokeStyle = rgba(PALETTE.gold, 0.8);
    ctx.lineWidth = 5;
    ctx.setLineDash([2, 12]);
    ctx.beginPath();
    ctx.moveTo(W * 0.31, H * 0.35);
    ctx.bezierCurveTo(W * 0.40, H * 0.44, W * 0.50, H * 0.46, W * 0.56, H * 0.49);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(W * 0.56, H * 0.49);
    ctx.lineTo(W * 0.545, H * 0.465);
    ctx.lineTo(W * 0.59, H * 0.47);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // THE REAL NUMBER — the payoff panel
  const np2 = clamp01((t - 3400) / 760);
  if (np2 > 0) {
    const px = W * 0.51, py = H * 0.28, pw = W * 0.30, ph = H * 0.36;
    ctx.save();
    ctx.globalAlpha = np2;
    ctx.translate(0, (1 - easeOutBack(np2)) * 60);
    // the gold-lit panel
    glowBlob(ctx, px + pw / 2, py + ph / 2, pw * 0.72, PALETTE.goldDisplay, 0.16 * np2);
    card(ctx, px, py, pw, ph, { r: 20, tint: PALETTE.gold });
    ctx.fillStyle = PALETTE.goldDeep;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WHAT REMAINS ACCESSIBLE', px + pw / 2, py + 54);
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 108px ${FONT_DISPLAY}`;
    ctx.fillText('THE REAL\nNUMBER', px + pw / 2, py + ph / 2 - 6);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    ctx.font = `400 ${TYPE_FLOOR - 4}px ${FONT_UI}`;
    ctx.fillText('the number that tells you whether you can wait', px + pw / 2, py + ph - 52);
    ctx.restore();
    registerRect('net:panel', px, py, pw, ph);
    if (np2 > 0.4) sparkles(ctx, px + pw / 2, py + 40, t, 3400, { count: 7, radius: 150, gold: true });
  }

  sideHost(g, W * 0.86, { gesture: 'pointL', seed: 66, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'net-number', W * 0.9, H * 0.4, W, H);
}

// ── the four shocks: the combined scenario lands ─────────────────────────────

export function stressTestScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'down');

  // the structure at centre — four layer slabs around a governance hub
  const hx = W * 0.38, hy = H * 0.42;
  const hubP = clamp01((t - 150) / 640);
  const layers = ['JURISDICTION', 'CUSTODY', 'PROTECTION', 'LIQUIDITY'];
  const shockDefs = [
    { label: 'CUSTODIAN OUT — 30 DAYS', at: 1400, ang: -0.6 },
    { label: 'SPENDING CURRENCY RISES', at: 2400, ang: 0.5 },
    { label: 'MARKETS FALL \u00b7 CALLS ARRIVE', at: 3400, ang: 2.2 },
    { label: 'THE COORDINATOR IS OUT', at: 4400, ang: 2.9 },
  ];
  if (hubP > 0) {
    ctx.save();
    ctx.globalAlpha = hubP;
    // the hub — GOVERNANCE
    glowBlob(ctx, hx, hy, 190, PALETTE.upVivid, 0.18);
    ctx.fillStyle = rgba('#1B2A45', 0.95);
    ctx.beginPath();
    ctx.arc(hx, hy, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.85);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // UP-3 (hub legibility fix): 'GOVERNANCE' at 36px is ~223px wide — it
    // overran the 176px hub circle into the spokes. Auto-shrink to fit the
    // circle's usable chord (150px), floor 24px.
    let gs = TYPE_FLOOR - 4;
    ctx.font = `700 ${gs}px ${FONT_UI}`;
    while (ctx.measureText('GOVERNANCE').width > 150 && gs > 24) {
      gs -= 2;
      ctx.font = `700 ${gs}px ${FONT_UI}`;
    }
    ctx.fillText('GOVERNANCE', hx, hy - 14);
    ctx.fillStyle = PALETTE.upVivid;
    // UP-3: the subtitle at 28px was ~340px wide — it spilled far past the
    // hub circle onto the spokes and slab borders. It now wraps INSIDE the
    // circle's chord on two 20px lines.
    ctx.font = `600 20px ${FONT_UI}`;
    ctx.fillText('holds the system', hx, hy + 16);
    ctx.fillText('together', hx, hy + 38);
    // the four layer slabs around the hub
    layers.forEach((L, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 2;
      const lx = hx + Math.cos(a) * 280;
      const ly = hy + Math.sin(a) * 170;
      // connector
      ctx.strokeStyle = rgba(PALETTE.inkFaint, 0.55);
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(hx + Math.cos(a) * 100, hy + Math.sin(a) * 100);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      ctx.setLineDash([]);
      // the slab
      ctx.fillStyle = rgba('#1B2A45', 0.92);
      roundRect(ctx, lx - 120, ly - 34, 240, 68, 12);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
      ctx.lineWidth = 2.5;
      roundRect(ctx, lx - 120, ly - 34, 240, 68, 12);
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.fillText(L, lx, ly - 6);
      ctx.fillStyle = rgba(PALETTE.inkFaint, 0.9);
      ctx.font = `400 ${LABEL_FLOOR - 8}px ${FONT_UI}`;
      ctx.fillText(['layer one', 'layer two', 'layer three', 'layer four'][i], lx, ly + 24);
      registerRect(`stress:slab${i}`, lx - 120, ly - 34, 240, 68);
    });
    ctx.restore();
    registerRect('stress:hub', hx - 88, hy - 88, 176, 176);
  }

  // the shocks land — one at a time, copper rings + chips
  shockDefs.forEach((S2, i) => {
    const age = t - S2.at;
    if (age < 0) return;
    const sp = clamp01(age / 620);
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
      ctx.arc(sx, sy, 40 + 320 * easeOutCubic(ringP), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      impactRing(ctx, sx, sy, t, S2.at, 130, 1.5, PALETTE.down);
    }
    // the shock chip (bottom stack)
    const cy = H * 0.775 + (i % 2) * 0; // single column at right
    const cx = W * 0.60 + Math.floor(i / 2) * 0; // column
    const chipX = W * 0.615;
    const chipY = H * 0.225 + i * 78;
    ctx.save();
    ctx.globalAlpha = sp;
    qChip(ctx, S2.label, chipX, chipY, { tone: 'down', size: 24 });
    ctx.restore();
    void cy; void cx;
  });

  // the combined banner
  const bp = clamp01((t - 5200) / 640);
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

  sideHost(g, W * 0.86, { gesture: 'serious', seed: 69, rig: 1.50, faceDir: 'left' });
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

  if (s.questions) {
    // ── THE FOUR QUESTIONS — held on screen, no decorative animation ──
    wrKicker(ctx, 'NOW ANSWER FOUR QUESTIONS', W * 0.07, H * 0.115, t);
    FOUR_QUESTIONS.forEach((Q, i) => {
      const qp = clamp01((t - 300 - i * 620) / 700);
      if (qp <= 0) return;
      const qy = H * 0.185 + i * H * 0.145;
      ctx.save();
      ctx.globalAlpha = qp;
      ctx.translate(0, (1 - easeOutCubic(qp)) * 34);
      // the number medallion
      ctx.fillStyle = rgba(PALETTE.gold, 0.16);
      ctx.beginPath();
      ctx.arc(W * 0.135, qy + 52, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.65);
      ctx.lineWidth = 3;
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
    // WR: the script's DIRECTION — "no decorative animation over the
    // text": the four questions hold alone, no presenter, no props
    registerHeroObject(g.s.sceneKey, 'four-questions', W * 0.8, H * 0.6, W, H);
    return;
  }

  if (s.notUseful) {
    // ── the "not useful" cascade ──
    wrKicker(ctx, 'THE PIECES HAVE TO WORK TOGETHER', W * 0.07, H * 0.152, t);
    const lines = [
      { text: 'A FOREIGN ACCOUNT — if nobody knows how to access it lawfully', strike: 'A FOREIGN ACCOUNT' },
      { text: 'A TRUST — if its administration no longer matches the circumstances', strike: 'A TRUST' },
      { text: 'A LIQUIDITY RESERVE — if it is pledged against the same portfolio that has fallen', strike: 'A LIQUIDITY RESERVE' },
    ];
    lines.forEach((L, i) => {
      const lp = clamp01((t - 300 - i * 560) / 640);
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
      qChip(ctx, 'NOT USEFUL', W * 0.09 + 44 + hw + 12, ly + 24, { tone: 'down', size: 26 });
      // the condition
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.fillText(L.text.slice(L.strike.length + 3), W * 0.09 + 36, ly + 104);
      ctx.restore();
      registerRect(`map:nu${i}`, W * 0.09, ly, W * 0.66, H * 0.13);
    });
    sideHost(g, W * 0.86, { gesture: 'serious', seed: 75, rig: 1.50, faceDir: 'left' });
    registerHeroObject(g.s.sceneKey, 'not-useful', W * 0.66, H * 0.5, W, H);
    return;
  }

  // ── THE MAP itself (and the save card) ──
  wrKicker(ctx, 'A ONE-PAGE EXPOSURE MAP — NOT A NEW ALLOCATION', W * 0.07, H * 0.152, t);

  // the map sheet
  const mx = W * 0.075, my = H * 0.175, mw = W * 0.56, mh = H * 0.545;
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
    MAP_ROWS.forEach((R, i) => {
      const rp = clamp01((t - 900 - i * 330) / 560);
      if (rp <= 0) return;
      const ry = my + 122 + i * 62;
      ctx.globalAlpha = mp * rp;
      // the checkbox
      ctx.strokeStyle = '#3E4E70';
      ctx.lineWidth = 2.5;
      roundRect(ctx, mx + 38, ry - 14, 30, 30, 6);
      ctx.stroke();
      // the row text
      // UP-4: the repeated 'List:' prefix read as a typo on every row
      // ('List:custodians…'). The worksheet intent survives in the title;
      // rows are clean.
      ctx.fillStyle = '#26324B';
      ctx.font = `600 ${TYPE_FLOOR - 2}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.fillText(R, mx + 88, ry + 1);
      registerText(`map:row${i}`, mx + 30, ry - 22, mw - 60, 44);
    });
    // the combined scenario footer on the sheet
    const fp2 = clamp01((t - 3100) / 620);
    if (fp2 > 0) {
      ctx.globalAlpha = mp * fp2;
      ctx.fillStyle = '#1F2A40';
      ctx.font = `600 ${LABEL_FLOOR - 2}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      // UP-5: the single-line footer measured wider than the sheet's usable
      // width — the tail clipped at the paper edge. It wraps now.
      const fl = wrapText(ctx, 'COMBINED STRESS: CUSTODIAN 30 DAYS OUT · CURRENCY MOVES · MARKETS FALL · CALLS ARRIVE · PRINCIPAL UNAVAILABLE', mw - 76, LABEL_FLOOR - 2, 600);
      fl.forEach((ln: string, li: number) => ctx.fillText(ln, mx + 38, my + mh - 96 + li * 44));
    }
    ctx.restore();
    registerRect('map:sheet', mx, my, mw, mh);
  }

  // the four layers + governance mini-diagram at right
  const miniP = clamp01((t - 2000) / 760);
  if (miniP > 0) {
    const dx = W * 0.645, dy = H * 0.19, dw = W * 0.16;
    ctx.save();
    ctx.globalAlpha = miniP;
    const minis = ['JURISDICTION & CURRENCY', 'CUSTODY & COUNTERPARTIES', 'LEGAL PROTECTION', 'LIQUIDITY'];
    minis.forEach((M, i) => {
      const my2 = dy + i * 86;
      ctx.fillStyle = rgba('#1B2A45', 0.92);
      roundRect(ctx, dx, my2, dw, 68, 12);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
      ctx.lineWidth = 2;
      roundRect(ctx, dx, my2, dw, 68, 12);
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 ${LABEL_FLOOR - 3}px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const ml = wrapText(ctx, M, dw - 20, LABEL_FLOOR - 6, 600);
      ml.forEach((ln: string, li: number) => ctx.fillText(ln, dx + dw / 2, my2 + 34 - (ml.length - 1) * 17 + li * 32));
      registerRect(`map:mini${i}`, dx, my2, dw, 68);
    });
    // the governance connector
    const gy = dy + 4 * 86 + 8;
    ctx.fillStyle = rgba(PALETTE.upVivid, 0.2);
    roundRect(ctx, dx, gy, dw, 62, 12);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.8);
    ctx.lineWidth = 2.5;
    roundRect(ctx, dx, gy, dw, 62, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.upVivid;
    ctx.font = `700 ${LABEL_FLOOR - 3}px ${FONT_UI}`;
    ctx.fillText('+ GOVERNANCE', dx + dw / 2, gy + 32);
    ctx.restore();
  }

  // the save-card chip
  if (s.saveCard) {
    const sp = clamp01((t - 600) / 640);
    if (sp > 0) {
      ctx.save();
      ctx.globalAlpha = sp;
      ctx.translate(0, (1 - easeOutBack(sp)) * 40);
      // the bookmark ribbon
      const bx = W * 0.5, by = H * 0.545;
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.beginPath();
      ctx.moveTo(bx - 26, by - 20);
      ctx.lineTo(bx + 26, by - 20);
      ctx.lineTo(bx + 26, by + 34);
      ctx.lineTo(bx, by + 16);
      ctx.lineTo(bx - 26, by + 34);
      ctx.closePath();
      ctx.fill();
      qChip(ctx, 'SAVE THIS MAP — AND THE FOUR QUESTIONS', W * 0.5, 640, { tone: 'gold', align: 'center', size: 30 });
      ctx.restore();
      sparkles(ctx, W * 0.5, 648, t, 600, { count: 8, radius: 170, gold: true });
    }
  }

  sideHost(g, W * 0.84, { gesture: s.saveCard ? 'pointL' : 'present', seed: 78, rig: 1.50, faceDir: 'left' }); // UP-7: 0.86 cropped the figure at the frame edge under the exit camera
  registerHeroObject(g.s.sceneKey, 'exposure-map', mw, mh, W, H);
}
