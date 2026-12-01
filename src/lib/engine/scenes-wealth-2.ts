/**
 * WR — THE WEALTH-RESILIENCE SCENES, part two.
 * The custody/counterparty chapter and the legal-protection chapter:
 * the two contracts, the product's hidden layers, the AT1 timeline, the
 * four controls, the exposure triage, the protection ladder, the bright
 * line, the Anderson case file and counsel's two answers.
 */

import { SceneCtx } from './scene-context';
import { clamp01, easeOutCubic, easeOutBack, easeInOutSine, easeInOutCubic, window4, hash01, hashStr } from './easing';
import {
  PALETTE, rgba, mixHex, paintBg, scenePlate, chapterFamily, card,
  roundRect, glowBlob, FONT_DISPLAY, FONT_UI, TYPE_FLOOR, LABEL_FLOOR, CAPTION_ZONE_TOP,
} from './theme';
import { impactRing, sparkles, subjectHalo, microShake, drawK3D } from './effects';
import { registerRect, registerText } from './collision';
import { registerHeroObject } from './composition';
import { sourceTag, wrapText } from './charts';
import { wrBg, sideHost, qChip, wrKicker } from './scenes-wealth';

// ── the two contracts: a deposit vs a custodied security ─────────────────────

export function custodySplitScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'TWO DIFFERENT CONTRACTS', W * 0.07, H * 0.152, t);

  const cards = [
    {
      head: 'A BANK DEPOSIT', tone: 'down',
      status: 'A CLAIM AGAINST THE BANK',
      body: 'you are a creditor of the institution — your deposit is on its balance sheet',
      chips: s.fdic
        ? ['FDIC: eligible deposits, within limits', 'does NOT insure stocks · bonds · funds']
        : ['the deposit itself is the exposure'],
    },
    {
      head: 'A CUSTODIED SECURITY', tone: 'up',
      status: 'AN OWNERSHIP INTEREST',
      body: 'properly segregated assets are held for the client — not the bank\u2019s property',
      chips: s.swiss
        ? ['FINMA: excluded from the bankruptcy estate', 'returned to clients \u2014 but \u2260 instant access']
        : ['subject to the custody chain + law'],
    },
  ];
  const cw = W * 0.35, x0 = W * 0.07, cy = H * 0.175, chh = H * 0.50;
  cards.forEach((C, i) => {
    const cp = clamp01((t - 220 - i * 360) / 700);
    if (cp <= 0) return;
    const cx = x0 + i * (cw + W * 0.03);
    ctx.save();
    ctx.globalAlpha = cp;
    ctx.translate(0, (1 - easeOutBack(cp)) * 48);
    card(ctx, cx, cy, cw, chh, { r: 20, tint: C.tone === 'down' ? PALETTE.down : PALETTE.up });
    // the head band
    ctx.fillStyle = rgba(C.tone === 'down' ? PALETTE.down : PALETTE.up, 0.16);
    roundRect(ctx, cx, cy, cw, 70, 20);
    ctx.fill();
    ctx.fillStyle = C.tone === 'down' ? PALETTE.down : PALETTE.upVivid;
    ctx.font = `700 ${TYPE_FLOOR + 2}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(C.head, cx + 34, cy + 36);
    // the legal status — the big line
    const sp = clamp01((t - 800 - i * 360) / 560);
    if (sp > 0) {
      ctx.globalAlpha = cp * sp;
      ctx.fillStyle = PALETTE.inkDeep;
      ctx.font = `700 ${TYPE_FLOOR + 8}px ${FONT_DISPLAY}`;
      const lines = wrapText(ctx, C.status, cw - 68, TYPE_FLOOR + 8, 700);
      lines.forEach((ln: string, li: number) => ctx.fillText(ln, cx + 34, cy + 134 + li * 54));
    }
    // the body
    const bp = clamp01((t - 1250 - i * 300) / 560);
    if (bp > 0) {
      ctx.globalAlpha = cp * bp;
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
      const bl = wrapText(ctx, C.body, cw - 68, LABEL_FLOOR, 400);
      bl.forEach((ln: string, li: number) => ctx.fillText(ln, cx + 34, cy + 214 + li * 40));
    }
    // the chips
    C.chips.forEach((ch, k) => {
      const kp = clamp01((t - 1700 - k * 320 - i * 200) / 520);
      if (kp <= 0) return;
      ctx.globalAlpha = cp * kp;
      qChip(ctx, ch, cx + 34, cy + chh - 128 + k * 68, { tone: C.tone, size: 29 });
    });
    ctx.restore();
    registerRect(`cust:card${i}`, cx, cy, cw, chh);
  });

  // the vs divider
  const dp = clamp01((t - 700) / 600);
  if (dp > 0) {
    ctx.save();
    ctx.globalAlpha = dp;
    const vx = W * 0.5;
    ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(vx, cy + 24);
    ctx.lineTo(vx, cy + chh - 24);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.bgTop;
    ctx.beginPath();
    ctx.arc(vx, cy + chh / 2, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `700 36px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('vs', vx, cy + chh / 2 + 1);
    ctx.restore();
  }

  sourceTag(ctx, W, (s as { source?: string }).source, 1002);
  sideHost(g, W * 0.86, {
    gesture: s.swiss ? 'heroExplain' : 'present',
    seed: 24, rig: 1.50, faceDir: 'left',
    pointAt: { x: x0 + cw, y: cy, w: cw, h: chh, hand: 'point', enforce: false },
  });
  registerHeroObject(g.s.sceneKey, 'two-contracts', cw * 2 + W * 0.05, chh, W, H);
}

// ── the exposure hidden inside the product ───────────────────────────────────

export function productLayersScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'THE EXPOSURE HIDDEN INSIDE THE PRODUCT', W * 0.07, H * 0.152, t);

  // the single balance card
  const bp = clamp01((t - 180) / 620);
  const bx = W * 0.075, by = H * 0.21, bw = W * 0.30, bh = H * 0.42;
  if (bp > 0) {
    ctx.save();
    ctx.globalAlpha = bp;
    ctx.translate(0, (1 - easeOutCubic(bp)) * 36);
    card(ctx, bx, by, bw, bh, { r: 18 });
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('THE ACCOUNT LOOKS LIKE…', bx + 32, by + 46);
    // one balance — a redacted figure
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `700 96px ${FONT_DISPLAY}`;
    ctx.fillText('$ ———', bx + 32, by + 150);
    // a single clean line
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.7);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(bx + 32, by + 236);
    ctx.lineTo(bx + 32 + (bw - 64) * easeOutCubic(clamp01((t - 700) / 800)), by + 236);
    ctx.stroke();
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('one balance, one line, one number', bx + 32, by + bh - 52);
    ctx.restore();
    registerRect('prod:balance', bx, by, bw, bh);
  }

  // the legal layers fan out
  const layers = [
    { name: 'STRUCTURED NOTE', body: 'can contain a claim on its issuer', tone: 'down', dy: 0 },
    { name: 'DERIVATIVE', body: 'contractual and collateral exposures', tone: 'gold', dy: 1 },
    { name: 'SECURITIES-BASED LOAN', body: 'pledged collateral can be used under its terms', tone: 'down', dy: 2 },
  ];
  layers.forEach((L, i) => {
    const lp = clamp01((t - 1100 - i * 520) / 700);
    if (lp <= 0) return;
    const lx = W * 0.415, ly = H * 0.175 + i * H * 0.165, lw = W * 0.39, lh = H * 0.135;
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.translate((1 - easeOutBack(lp)) * 70, 0);
    // connector from the balance card
    ctx.strokeStyle = rgba(PALETTE.downVivid, 0.5);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    ctx.moveTo(bx + bw, by + bh / 2);
    ctx.bezierCurveTo(lx - 130, by + bh / 2, lx - 130, ly + lh / 2, lx, ly + lh / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    card(ctx, lx, ly, lw, lh, { r: 16, tint: L.tone === 'down' ? PALETTE.down : PALETTE.gold });
    ctx.fillStyle = L.tone === 'down' ? PALETTE.down : PALETTE.goldDeep;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(L.name, lx + 32, ly + 44);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText(L.body, lx + 32, ly + 92);
    ctx.restore();
    registerRect(`prod:layer${i}`, lx, ly, lw, lh);
  });

  // the verdict
  const vp = clamp01((t - 2900) / 620);
  if (vp > 0) {
    ctx.save();
    ctx.globalAlpha = vp;
    qChip(ctx, 'ONE BALANCE — SEVERAL DIFFERENT LEGAL RISKS', W * 0.5, 640, { tone: 'down', align: 'center', size: 32 });
    ctx.restore();
  }

  sideHost(g, W * 0.86, { gesture: 'pointL', seed: 27, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'product-layers', W * 0.46, H * 0.5, W, H);
}

// ── the AT1 timeline: March 2023 → October 2025 → the appeal ─────────────────

export function at1TimelineScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'CREDIT SUISSE AT1 — THE TIMELINE', W * 0.07, H * 0.152, t);

  // the bond certificate
  const cp = clamp01((t - 180) / 640);
  const cx = W * 0.5, cy = H * 0.195;
  if (cp > 0) {
    ctx.save();
    ctx.globalAlpha = cp;
    ctx.translate(0, (1 - easeOutCubic(cp)) * -30);
    ctx.fillStyle = '#F2ECDD';
    roundRect(ctx, cx - 340, cy - 54, 680, 108, 10);
    ctx.fill();
    ctx.strokeStyle = rgba('#B9AE93', 0.7);
    ctx.lineWidth = 2;
    roundRect(ctx, cx - 340, cy - 54, 680, 108, 10);
    ctx.stroke();
    ctx.fillStyle = '#1F2A40';
    ctx.font = `700 ${TYPE_FLOOR + 2}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ADDITIONAL TIER 1 BONDS', cx, cy - 14);
    ctx.fillStyle = '#57637E';
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('a familiar bank name \u00b7 contractual write-down provisions', cx, cy + 30);
    ctx.restore();
    registerRect('at1:cert', cx - 340, cy - 54, 680, 108);
  }

  // the timeline
  const tlY = H * 0.52;
  const tlX0 = W * 0.10, tlX1 = W * 0.82;
  const tp = clamp01((t - 700) / 900);
  if (tp > 0) {
    ctx.save();
    ctx.strokeStyle = rgba(PALETTE.inkFaint, 0.6);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tlX0, tlY);
    ctx.lineTo(tlX0 + (tlX1 - tlX0) * easeInOutSine(tp), tlY);
    ctx.stroke();
    ctx.restore();
  }
  const events = [
    {
      x: 0.18, when: 'MARCH 2023', what: 'FINMA orders the write-down',
      note: 'contractual provisions \u00b7 emergency legislation', tone: 'down', t0: 1100,
    },
    {
      x: 0.52, when: 'OCTOBER 2025', what: 'Swiss court overturns the order',
      note: 'a partial decision \u2014 not a final outcome', tone: 'up', t0: 2100,
    },
    {
      x: 0.80, when: 'THE APPEAL', what: 'FINMA says it will appeal',
      note: 'the legal dispute continued', tone: 'gold', t0: 3100, pending: true,
    },
  ];
  events.forEach((E, i) => {
    const ep = clamp01((t - E.t0) / 620);
    if (ep <= 0) return;
    const ex = tlX0 + (tlX1 - tlX0) * E.x;
    ctx.save();
    ctx.globalAlpha = ep;
    // the node
    const tn = E.tone === 'down' ? PALETTE.down : E.tone === 'up' ? PALETTE.upVivid : PALETTE.goldDisplay;
    const pop = easeOutBack(ep);
    ctx.fillStyle = tn;
    ctx.beginPath();
    if (E.pending) {
      ctx.arc(ex, tlY, 13 * pop, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tn;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(ex, tlY, 24 * pop, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.arc(ex, tlY, 15 * pop, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(ex, tlY, 6 * pop, 0, Math.PI * 2);
      ctx.fill();
    }
    // the stem + card (alternating above/below)
    const above = i % 2 === 0;
    const cardY = above ? tlY - 202 : tlY + 42;
    ctx.strokeStyle = rgba(tn, 0.6);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ex, tlY + (above ? -18 : 18));
    ctx.lineTo(ex, above ? cardY + 160 : cardY);
    ctx.stroke();
    const cw = 360, chh = above ? 168 : 142;
    const cx2 = Math.min(Math.max(ex - cw / 2, W * 0.05), W * 0.80 - cw);
    ctx.translate(0, (1 - pop) * 26);
    card(ctx, cx2, cardY, cw, chh, { r: 14, tint: tn });
    ctx.fillStyle = tn;
    ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(E.when, cx2 + 26, cardY + 36);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 ${TYPE_FLOOR - 2}px ${FONT_UI}`;
    const wl = wrapText(ctx, E.what, cw - 52, TYPE_FLOOR - 2, 600);
    wl.forEach((ln: string, li: number) => ctx.fillText(ln, cx2 + 26, cardY + 78 + li * 40));
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `400 ${LABEL_FLOOR - 4}px ${FONT_UI}`;
    const nl = wrapText(ctx, E.note, cw - 52, LABEL_FLOOR - 4, 400);
    nl.forEach((ln: string, li: number) => ctx.fillText(ln, cx2 + 26, cardY + chh - 44 + li * 32));
    ctx.restore();
    registerRect(`at1:ev${i}`, cx2, cardY, cw, chh);
    if (i === 1 && t > E.t0 && t < E.t0 + 300) impactRing(ctx, ex, tlY, t, E.t0, 140, 1.6, tn);
  });

  // the standing caveat
  const kp = clamp01((t - 3600) / 620);
  if (kp > 0) {
    ctx.save();
    ctx.globalAlpha = kp;
    // UP-9: the chip sat at y=640 — INSIDE event-2's below-line card
    // (603–745). It now sits below the cards, clear of the caption band.
    qChip(ctx, 'DO NOT PRESENT THE WRITE-DOWN AS A FINAL JUDICIAL OUTCOME — THE DISPUTE CONTINUED', W * 0.42, 792, { tone: 'gold', align: 'center', size: 26 });
    ctx.restore();
  }

  sourceTag(ctx, W, (s as { source?: string }).source, 1002);
  sideHost(g, W * 0.83, { gesture: 'pointL', seed: 30, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'at1-timeline', tlX1 - tlX0, H * 0.5, W, H);
}

// ── the four controls you actually have ──────────────────────────────────────

const CONTROLS = [
  {
    n: '01', head: 'MAP CONCENTRATIONS',
    body: 'by legal institution — not by brand. Two accounts may still depend on the same custodian or banking group.',
  },
  {
    n: '02', head: 'DISTINGUISH THE CLAIMS',
    body: 'deposits \u00b7 custodied securities \u00b7 fund interests \u00b7 unsecured contractual claims.',
  },
  {
    n: '03', head: 'READ THE PROVISIONS',
    body: 'collateral \u00b7 rehypothecation \u00b7 settlement \u00b7 withdrawal — before you need them.',
  },
  {
    n: '04', head: 'MAKE THE BACKUP REAL',
    body: 'a second custodian that cannot receive assets, authenticate people or execute during a disruption is not a backup.',
  },
];

export function controlChecklistScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'up');
  wrKicker(ctx, 'WHAT YOU CAN ACTUALLY CONTROL', W * 0.07, H * 0.152, t);

  const cw = W * 0.35, chh = H * 0.25;
  CONTROLS.forEach((C, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const cp = clamp01((t - 260 - i * 420) / 720);
    if (cp <= 0) return;
    const cx = W * 0.075 + col * (cw + W * 0.03);
    const cy = H * 0.175 + row * (chh + H * 0.035);
    ctx.save();
    ctx.globalAlpha = cp;
    ctx.translate(0, (1 - easeOutBack(cp)) * 44);
    card(ctx, cx, cy, cw, chh, { r: 16 });
    // the number medallion
    ctx.fillStyle = rgba(PALETTE.gold, 0.16);
    ctx.beginPath();
    ctx.arc(cx + 62, cy + 62, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.6);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(C.n, cx + 62, cy + 63);
    // the head
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.fillText(C.head, cx + 124, cy + 46);
    // the body
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    const bl = wrapText(ctx, C.body, cw - 156, LABEL_FLOOR, 400);
    bl.forEach((ln: string, li: number) => ctx.fillText(ln, cx + 124, cy + 96 + li * 38));
    // the checkmark lands
    const kp = clamp01((t - 1500 - i * 380) / 480);
    if (kp > 0) {
      ctx.globalAlpha = cp * kp;
      const kx = cx + cw - 58, ky = cy + chh - 52;
      const pop = easeOutBack(kp);
      ctx.strokeStyle = PALETTE.upVivid;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx - 16 * pop, ky);
      ctx.lineTo(kx - 5 * pop, ky + 12 * pop);
      ctx.lineTo(kx + 18 * pop, ky - 14 * pop);
      ctx.stroke();
    }
    ctx.restore();
    registerRect(`ctrl:${i}`, cx, cy, cw, chh);
  });

  sideHost(g, W * 0.86, { gesture: 'count3', seed: 33, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'control-grid', cw * 2 + W * 0.03, chh * 2 + H * 0.035, W, H);
}

// ── the exposure triage: start with the exposure ─────────────────────────────

export function exposureTriageScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'gold');
  wrKicker(ctx, 'START WITH THE EXPOSURE — NOT THE TOOL', W * 0.07, H * 0.152, t);

  const risks = [
    { name: 'PROFESSIONAL\nLIABILITY', icon: 'shield', tone: 'down' },
    { name: 'A GUARANTEED\nBUSINESS LOAN', icon: 'doc', tone: 'down' },
    { name: 'PROPERTY\nOWNERSHIP', icon: 'home', tone: 'gold' },
    { name: 'A SUCCESSION\nDISPUTE', icon: 'scales', tone: 'gold' },
  ];
  const rw = W * 0.165, gap = W * 0.022, x0 = W * 0.075, ry = H * 0.21, rh = H * 0.40;
  risks.forEach((R, i) => {
    const rp = clamp01((t - 240 - i * 340) / 700);
    if (rp <= 0) return;
    const rx = x0 + i * (rw + gap);
    ctx.save();
    ctx.globalAlpha = rp;
    ctx.translate(0, (1 - easeOutBack(rp)) * 52);
    card(ctx, rx, ry, rw, rh, { r: 18 });
    // the icon disc
    const ix = rx + rw / 2, iy = ry + 86;
    ctx.fillStyle = rgba(PALETTE.gold, 0.14);
    ctx.beginPath();
    ctx.arc(ix, iy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.55);
    ctx.lineWidth = 3;
    ctx.stroke();
    // hand icons in champagne
    ctx.strokeStyle = PALETTE.goldDisplay;
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (R.icon === 'shield') {
      ctx.beginPath();
      ctx.moveTo(ix, iy - 24);
      ctx.lineTo(ix + 20, iy - 16);
      ctx.lineTo(ix + 20, iy + 4);
      ctx.quadraticCurveTo(ix + 20, iy + 20, ix, iy + 27);
      ctx.quadraticCurveTo(ix - 20, iy + 20, ix - 20, iy + 4);
      ctx.lineTo(ix - 20, iy - 16);
      ctx.closePath();
      ctx.stroke();
    } else if (R.icon === 'doc') {
      roundRect(ctx, ix - 16, iy - 24, 32, 48, 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ix - 8, iy - 10); ctx.lineTo(ix + 8, iy - 10);
      ctx.moveTo(ix - 8, iy + 2); ctx.lineTo(ix + 8, iy + 2);
      ctx.moveTo(ix - 8, iy + 14); ctx.lineTo(ix + 2, iy + 14);
      ctx.stroke();
    } else if (R.icon === 'home') {
      ctx.beginPath();
      ctx.moveTo(ix - 22, iy + 2);
      ctx.lineTo(ix, iy - 22);
      ctx.lineTo(ix + 22, iy + 2);
      ctx.moveTo(ix - 14, iy + 2);
      ctx.lineTo(ix - 14, iy + 24);
      ctx.lineTo(ix + 14, iy + 24);
      ctx.lineTo(ix + 14, iy + 2);
      ctx.stroke();
    } else {
      // scales
      ctx.beginPath();
      ctx.moveTo(ix - 24, iy - 18);
      ctx.lineTo(ix + 24, iy - 18);
      ctx.moveTo(ix, iy - 18);
      ctx.lineTo(ix, iy + 24);
      ctx.moveTo(ix - 12, iy + 24);
      ctx.lineTo(ix + 12, iy + 24);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ix - 24, iy - 8, 9, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ix + 24, iy - 8, 9, 0, Math.PI);
      ctx.stroke();
    }
    // the name
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    R.name.split('\n').forEach((ln, li) => ctx.fillText(ln, rx + rw / 2, ry + 176 + li * 44));
    // the "?" — each risk is a question to answer
    const qp = clamp01((t - 1300 - i * 260) / 480);
    if (qp > 0) {
      ctx.globalAlpha = rp * qp;
      ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.85);
      ctx.font = `700 64px ${FONT_DISPLAY}`;
      ctx.fillText('?', rx + rw / 2, ry + rh - 60);
    }
    ctx.restore();
    registerRect(`triage:${i}`, rx, ry, rw, rh);
  });

  // the verdict
  const vp = clamp01((t - 2600) / 600);
  if (vp > 0) {
    ctx.save();
    ctx.globalAlpha = vp;
    qChip(ctx, 'DIFFERENT PROBLEMS CALL FOR DIFFERENT TOOLS', W * 0.5, 640, { tone: 'gold', align: 'center', size: 32 });
    ctx.restore();
  }

  sideHost(g, W * 0.86, { gesture: 'present', seed: 36, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'triage-cards', rw * 4 + gap * 3, rh, W, H);
}

// ── the protection ladder: identify → insure → separate → plan ───────────────

const LADDER = [
  { step: 'IDENTIFY\nLIABILITY', note: 'define the legal problem first', tone: 'gold' },
  { step: 'INSURE', note: 'the first layer may be insurance', tone: 'up' },
  { step: 'SEPARATE\nACTIVITIES', note: 'entity structures isolate risk', tone: 'up' },
  { step: 'PLAN OWNERSHIP\n& SUCCESSION', note: 'trusts and estate documents', tone: 'gold' },
];

export function protectionLadderScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'gold');
  wrKicker(ctx, 'PROTECTION IS DESIGNED — A SEQUENCE, NOT A PURCHASE', W * 0.07, H * 0.152, t);

  // ascending staircase of glass slabs
  const sw = W * 0.14, x0 = W * 0.075, baseY = H * 0.66;
  LADDER.forEach((L, i) => {
    const lp = clamp01((t - 260 - i * 480) / 760);
    if (lp <= 0) return;
    const lx = x0 + i * (sw + W * 0.010);
    const lh = H * 0.24 + i * H * 0.075;
    const ly = baseY - lh;
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.translate(0, (1 - easeOutBack(lp)) * 70);
    card(ctx, lx, ly, sw, lh, { r: 14 });
    // step number on the riser
    ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.85);
    ctx.font = `700 ${TYPE_FLOOR + 10}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), lx + sw / 2, ly + 44);
    // the step name
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 ${TYPE_FLOOR - 2}px ${FONT_UI}`;
    L.step.split('\n').forEach((ln, li) => ctx.fillText(ln, lx + sw / 2, ly + 100 + li * 40));
    // the note
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `400 ${LABEL_FLOOR - 2}px ${FONT_UI}`;
    const nl = wrapText(ctx, L.note, sw - 40, LABEL_FLOOR - 2, 400);
    nl.forEach((ln: string, li: number) => ctx.fillText(ln, lx + sw / 2, ly + lh - 60 + li * 32));
    ctx.restore();
    registerRect(`ladder:${i}`, lx, ly, sw, lh);
  });
  // the staircase baseline
  ctx.strokeStyle = rgba(PALETTE.ink, 0.3);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0 - 20, baseY);
  ctx.lineTo(x0 + 4 * (sw + W * 0.012), baseY);
  ctx.stroke();

  // the caveat — none before the problem is defined (suppressed on the
  // costs variant: the cost chips own that band)
  if (!s.costs) {
  const cp = clamp01((t - 2500) / 620);
  if (cp > 0) {
    ctx.save();
    ctx.globalAlpha = cp;
    qChip(ctx, 'NONE OF THEM BEFORE THE LEGAL PROBLEM IS DEFINED', W * 0.47, 118, { tone: 'down', size: 28 });
    ctx.restore();
  }
  }

  // the costs variant
  if (s.costs) {
    const costs = ['TRUSTEE FEES', 'LEGAL REVIEW', 'TAX FILINGS', 'DISTRIBUTION RESTRICTIONS', 'INSURANCE EXCLUSIONS'];
    costs.forEach((c, i) => {
      const kp = clamp01((t - 500 - i * 240) / 500);
      if (kp <= 0) return;
      qChip(ctx, c, W * 0.685, 236 + i * 66, { tone: 'down', size: 24 });
      void kp;
    });
  }

  sideHost(g, W * 0.86, { gesture: 'heroPoint', seed: 39, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'protection-ladder', sw * 4, H * 0.5, W, H);
}

// ── the bright line: legitimate planning vs defeating claims ─────────────────

export function legitLineScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'up');
  wrKicker(ctx, 'TIMING AND INTENT MATTER ENORMOUSLY', W * 0.07, H * 0.152, t);

  const cw = W * 0.34, chh = H * 0.40, cy = H * 0.175;
  const sides = [
    {
      x: W * 0.07, head: 'LEGITIMATE\nFUTURE-RISK PLANNING', tone: 'up',
      body: 'structures designed before a claim exists, for a defined purpose, that can be administered and disclosed',
    },
    {
      x: W * 0.44, head: 'TRANSFERS TO DEFEAT\nEXISTING CLAIMS', tone: 'down',
      body: 'moving assets after a claim has arisen — exposed to challenge under the applicable rules',
    },
  ];
  sides.forEach((S2, i) => {
    const sp = clamp01((t - 240 - i * 420) / 700);
    if (sp <= 0) return;
    ctx.save();
    ctx.globalAlpha = sp;
    ctx.translate(0, (1 - easeOutCubic(sp)) * 40);
    card(ctx, S2.x, cy, cw, chh, { r: 18, tint: S2.tone === 'up' ? PALETTE.up : PALETTE.down });
    ctx.fillStyle = S2.tone === 'up' ? PALETTE.upVivid : PALETTE.down;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    S2.head.split('\n').forEach((ln, li) => ctx.fillText(ln, S2.x + 34, cy + 62 + li * 46));
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    const bl = wrapText(ctx, S2.body, cw - 68, LABEL_FLOOR, 400);
    bl.forEach((ln: string, li: number) => ctx.fillText(ln, S2.x + 34, cy + 186 + li * 40));
    ctx.restore();
    registerRect(`line:side${i}`, S2.x, cy, cw, chh);
    registerText(`line:side${i}t`, S2.x + 20, cy + 34, cw - 40, chh - 60);
  });

  // THE DIVIDING LINE — the script's clear dividing line
  const dp = clamp01((t - 1100) / 800);
  if (dp > 0) {
    const vx = W * 0.5;
    ctx.save();
    const g1 = ctx.createLinearGradient(0, cy - 30, 0, cy + chh + 30);
    g1.addColorStop(0, rgba(PALETTE.goldDisplay, 0));
    g1.addColorStop(0.5, rgba(PALETTE.goldDisplay, 0.95));
    g1.addColorStop(1, rgba(PALETTE.goldDisplay, 0));
    ctx.strokeStyle = g1;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(vx, cy - 30 + (chh + 60) * 0.06);
    ctx.lineTo(vx, cy + chh + 30 - (chh + 60) * 0.06 * easeInOutSine(dp));
    ctx.stroke();
    ctx.restore();
  }

  // the ten-year look-back bar
  if (s.lookback) {
    const lb = clamp01((t - 1600) / 900);
    if (lb > 0) {
      const by = H * 0.64, bx0 = W * 0.07, bx1 = W * 0.80;
      ctx.save();
      ctx.globalAlpha = lb;
      // the bracket
      ctx.strokeStyle = rgba(PALETTE.down, 0.8);
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.moveTo(bx0, by);
      ctx.lineTo(bx0 + (bx1 - bx0) * easeInOutSine(lb), by);
      ctx.stroke();
      ctx.setLineDash([]);
      // the claim node
      ctx.fillStyle = PALETTE.down;
      ctx.beginPath();
      ctx.arc(bx0, by, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.down;
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('A CLAIM ARISES', bx0 + 6, by - 34);
      // year ticks
      ctx.fillStyle = rgba(PALETTE.inkFaint, 0.9);
      ctx.font = `400 ${LABEL_FLOOR - 6}px ${FONT_UI}`;
      ctx.textAlign = 'center';
      for (let yr = 2; yr <= 10; yr += 2) {
        const yx = bx0 + (bx1 - bx0) * (yr / 10);
        ctx.strokeStyle = rgba(PALETTE.inkFaint, 0.6);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(yx, by - 8);
        ctx.lineTo(yx, by + 8);
        ctx.stroke();
        ctx.fillText(`YR ${yr}`, yx, by + 34);
      }
      // the 10-year marker
      const mp = clamp01((t - 2200) / 560);
      if (mp > 0) {
        ctx.globalAlpha = lb * mp;
        ctx.fillStyle = PALETTE.goldDisplay;
        ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
        ctx.textAlign = 'right';
        ctx.fillText('THE TEN-YEAR LOOK-BACK · 11 U.S.C. §548(e)', bx1, by - 34);
        ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.9);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(bx1, by - 10);
        ctx.lineTo(bx1, by + 10);
        ctx.stroke();
      }
      // the intent condition
      const ip = clamp01((t - 2700) / 560);
      if (ip > 0) {
        ctx.globalAlpha = lb * ip;
        ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
        ctx.font = `400 ${LABEL_FLOOR - 4}px ${FONT_UI}`;
        ctx.textAlign = 'center';
        // UP-8: was drawn at by-44 — the SAME band as 'A CLAIM ARISES'
        // (by-34) and 'THE TEN-YEAR LOOK-BACK' (by-34): three full text
        // layers printed over each other. The intent line moves BELOW the
        // tick labels, clear of every other element.
        ctx.fillText('when the statutory conditions are met — including actual intent to hinder, delay or defraud a creditor', (bx0 + bx1) / 2, by + 78);
      }
      ctx.restore();
    }
  }
  // the nuance chips
  if (s.nuance) {
    const np = clamp01((t - 500) / 560);
    if (np > 0) {
      ctx.save();
      ctx.globalAlpha = np;
      qChip(ctx, 'NOT AUTOMATICALLY INVALID', W * 0.25, 640, { tone: 'up', align: 'center', size: 28 });
      qChip(ctx, 'NOT AUTOMATICALLY SAFE AT YEAR TEN', W * 0.60, 640, { tone: 'down', align: 'center', size: 28 });
      ctx.restore();
    }
  }

  sourceTag(ctx, W, (s as { source?: string }).source, 1002);
  sideHost(g, W * 0.86, { gesture: 'crossed', seed: 42, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'bright-line', cw * 2, chh, W, H);
}

// ── the Anderson case file ───────────────────────────────────────────────────

export function caseFileScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'THE CASE FILE', W * 0.07, H * 0.152, t);

  // the folder
  const fx = W * 0.09, fy = H * 0.185, fw = W * 0.44, fh = H * 0.52;
  const fp = clamp01((t - 200) / 700);
  if (fp > 0) {
    ctx.save();
    ctx.globalAlpha = fp;
    ctx.translate(0, (1 - easeOutBack(fp)) * 50);
    // the folder shadow + body (cream folder, navy tab)
    ctx.fillStyle = rgba(PALETTE.shadow, 0.32);
    roundRect(ctx, fx - 6, fy + 12, fw, fh, 10);
    ctx.fill();
    ctx.fillStyle = '#E9E2CE';
    roundRect(ctx, fx, fy, fw, fh, 10);
    ctx.fill();
    ctx.strokeStyle = rgba('#A99F85', 0.7);
    ctx.lineWidth = 2;
    roundRect(ctx, fx, fy, fw, fh, 10);
    ctx.stroke();
    // the tab
    ctx.fillStyle = '#1F2A40';
    roundRect(ctx, fx + 40, fy - 26, fw - 220, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#F2ECDD';
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('FTC v. AFFORDABLE MEDIA, LLC', fx + 66, fy);
    // the citation line
    ctx.fillStyle = '#1F2A40';
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('179 F.3d 1228 \u00b7 NINTH CIRCUIT \u00b7 1999', fx + 40, fy + 64);
    // the facts — document lines
    const facts = [
      ['the trust was created BEFORE the telemarketing scheme', 'up'],
      ['a U.S. court ordered repatriation of the assets', 'gold'],
      ['the settlors: the structure made compliance "impossible"', 'down'],
      ['the Ninth Circuit AFFIRMED the civil-contempt finding', 'down'],
    ];
    facts.forEach(([line, tone], i) => {
      const lp = clamp01((t - 900 - i * 520) / 560);
      if (lp <= 0) return;
      ctx.globalAlpha = fp * lp;
      const ly = fy + 130 + i * 66;
      // the fact marker
      ctx.fillStyle = tone === 'up' ? PALETTE.up : tone === 'gold' ? PALETTE.gold : PALETTE.down;
      ctx.beginPath();
      ctx.arc(fx + 54, ly, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#26324B';
      ctx.font = `400 ${LABEL_FLOOR + 2}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.fillText(String(line).toUpperCase(), fx + 78, ly);
      registerText(`case:fact${i}`, fx + 40, ly - 22, fw - 80, 44);
    });
    ctx.restore();
    registerRect('case:folder', fx, fy - 26, fw, fh + 26);
  }

  // the verdict — the offshore location did not remove the court's power
  const vp = clamp01((t - 3200) / 640);
  if (vp > 0) {
    ctx.save();
    ctx.globalAlpha = vp;
    const vx = W * 0.72, vy = H * 0.37;
    ctx.translate(vx, vy);
    ctx.rotate(-0.05);
    const k = 1 + (1 - easeOutBack(vp)) * 0.5;
    ctx.scale(k, k);
    ctx.font = `700 ${TYPE_FLOOR + 2}px ${FONT_DISPLAY}`;
    const txt = 'THE OFFSHORE LOCATION DID NOT\nREMOVE THE COURT\u2019S POWER\nOVER THE PEOPLE BEFORE IT';
    const lines = txt.split('\n');
    const wMax = Math.max(...lines.map((l) => ctx.measureText(l).width));
    ctx.fillStyle = rgba('#F2ECDD', 0.95);
    roundRect(ctx, -wMax / 2 - 30, -108, wMax + 60, 216, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.down;
    ctx.lineWidth = 6;
    roundRect(ctx, -wMax / 2 - 30, -108, wMax + 60, 216, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.down;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, li) => ctx.fillText(l, 0, -52 + li * 52));
    ctx.restore();
    if (t > 3200 && t < 3480) microShake(t, 3200, 10);
    impactRing(ctx, W * 0.68, H * 0.36, t, 3200, 240, 1.5, PALETTE.down);
  }

  sourceTag(ctx, W, (s as { source?: string }).source, 1002);
  sideHost(g, W * 0.86, { gesture: 'serious', seed: 45, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'case-file', fw, fh, W, H);
}

// ── counsel's two answers ────────────────────────────────────────────────────

export function counselQuestionsScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'gold');
  wrKicker(ctx, 'ASK COUNSEL FOR TWO ANSWERS — IN WRITING', W * 0.07, H * 0.152, t);

  const letters = [
    {
      head: 'WHAT THIS IS INTENDED\nTO PROTECT AGAINST', tone: 'up',
      note: 'the design brief', w: W * 0.33,
    },
    {
      head: 'WHAT IT WILL NOT\nPROTECT AGAINST', tone: 'gold',
      note: 'often the more valuable answer', w: W * 0.375, seal: true,
    },
  ];
  letters.forEach((L, i) => {
    const lp = clamp01((t - 260 - i * 560) / 760);
    if (lp <= 0) return;
    const lx = i === 0 ? W * 0.07 : W * 0.425;
    const ly = H * 0.20, lh = H * 0.44;
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.translate(0, (1 - easeOutBack(lp)) * 56);
    // cream letter
    ctx.fillStyle = rgba(PALETTE.shadow, 0.3);
    roundRect(ctx, lx - 5, ly + 10, L.w, lh, 8);
    ctx.fill();
    ctx.fillStyle = '#F5F0E1';
    roundRect(ctx, lx, ly, L.w, lh, 8);
    ctx.fill();
    ctx.strokeStyle = rgba('#B9AE93', 0.65);
    ctx.lineWidth = 2;
    roundRect(ctx, lx, ly, L.w, lh, 8);
    ctx.stroke();
    // the letterhead rule
    ctx.strokeStyle = rgba(PALETTE.gold, 0.6);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx + 34, ly + 58);
    ctx.lineTo(lx + L.w - 34, ly + 58);
    ctx.stroke();
    // the head
    ctx.fillStyle = '#1F2A40';
    ctx.font = `700 ${TYPE_FLOOR + 2}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    String(L.head).split('\n').forEach((ln, li) => ctx.fillText(ln, lx + 34, ly + 108 + li * 48));
    // the ruled lines
    ctx.strokeStyle = rgba('#8C8474', 0.35);
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 5; r++) {
      ctx.beginPath();
      ctx.moveTo(lx + 34, ly + 200 + r * 34);
      ctx.lineTo(lx + L.w - 34, ly + 200 + r * 34);
      ctx.stroke();
    }
    // the signature scribble
    ctx.strokeStyle = '#3E4E70';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const sigx = lx + L.w - 150, sigy = ly + lh - 66;
    ctx.moveTo(sigx, sigy);
    ctx.bezierCurveTo(sigx + 18, sigy - 26, sigx + 30, sigy + 18, sigx + 48, sigy - 12);
    ctx.bezierCurveTo(sigx + 60, sigy - 30, sigx + 74, sigy + 14, sigx + 96, sigy - 6);
    ctx.stroke();
    // the note
    ctx.fillStyle = L.tone === 'gold' ? PALETTE.goldDeep : '#57637E';
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText(L.note, lx + 34, ly + lh - 34);
    // the gold seal on the second letter
    if (L.seal) {
      const sp = clamp01((t - 1900) / 560);
      if (sp > 0) {
        ctx.globalAlpha = lp * sp;
        const sx = lx + L.w - 96, sy = ly + 104;
        ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.92);
        ctx.beginPath();
        ctx.arc(sx, sy, 34 * easeOutBack(sp), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rgba(PALETTE.goldDeep, 0.9);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, sy, 26 * easeOutBack(sp), 0, Math.PI * 2);
        ctx.stroke();
        // the R monogram on the seal
        ctx.strokeStyle = '#101B30';
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        const s2 = 11 * easeOutBack(sp);
        ctx.beginPath();
        ctx.moveTo(sx - s2 * 0.45, sy - s2);
        ctx.lineTo(sx - s2 * 0.45, sy + s2);
        ctx.moveTo(sx - s2 * 0.45, sy - s2);
        ctx.quadraticCurveTo(sx + s2 * 1.1, sy - s2 * 0.9, sx + s2 * 0.7, sy - s2 * 0.05);
        ctx.quadraticCurveTo(sx + s2 * 0.95, sy + s2 * 0.6, sx - s2 * 0.45, sy + s2 * 0.3);
        ctx.moveTo(sx - s2 * 0.45, sy + s2 * 0.3);
        ctx.lineTo(sx + s2 * 0.85, sy + s2);
        ctx.stroke();
      }
    }
    ctx.restore();
    registerRect(`counsel:letter${i}`, lx, ly, L.w, lh);
  });

  sideHost(g, W * 0.86, { gesture: 'present', seed: 48, rig: 1.50, faceDir: 'left' });
  registerHeroObject(g.s.sceneKey, 'two-letters', W * 0.87, H * 0.44, W, H);
}
