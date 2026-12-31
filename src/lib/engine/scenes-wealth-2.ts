/**
 * WR — THE WEALTH-RESILIENCE SCENES, part two.
 * The custody/counterparty chapter and the legal-protection chapter:
 * the two contracts, the product's hidden layers, the AT1 timeline, the
 * four controls, the exposure triage, the protection ladder, the bright
 * line, the Anderson case file and counsel's two answers.
 */

import { SceneCtx, declareOnScreenHeadline, activeSentenceText, wordOnsetMs } from './scene-context';
import { clamp01, easeOutCubic, easeOutBack, easeInOutSine, easeInOutCubic, window4, hash01, hashStr } from './easing';
import {
  PALETTE, rgba, mixHex, paintBg, scenePlate, chapterFamily, card, READ_FLOOR,
  roundRect, glowBlob, FONT_DISPLAY, FONT_UI, TYPE_FLOOR, LABEL_FLOOR, CAPTION_ZONE_TOP, setFont,
} from './theme';
import { impactRing, sparkles, subjectHalo, microShake, drawK3D, strikeScale, entranceOffset } from './effects';
import { registerRect, registerText, registerTextContrast, declareHostContact } from './collision';
import { accentPulse } from './stickman';
import { registerHeroObject } from './composition';
import { sourceTag, wrapText } from './charts';
import { wrBg, sideHost, qChip, wrKicker } from './scenes-wealth';
import { resolveProp } from './scene-props';

// ── the two contracts: a deposit vs a custodied security ─────────────────────

export function custodySplitScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'TWO DIFFERENT CONTRACTS', t);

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
  // SWEEP FIX (card edge + host-plate knot, two rounds): the cards narrow
  // 0.35W -> 0.32W and the run shifts right 0.07W -> 0.11W — card 1 clears
  // the left frame edge at the worst 1.19 push AND card 2's right edge
  // (1509) clears the presenter's whole corridor at 0.86W.
  const cw = W * 0.32, x0 = W * 0.11, cy = H * 0.175, chh = H * 0.50;
  // U2: the two contracts are CORE staging — the staging clock gates them
  // (the run's second beat re-landing both cards was the S1 replay). The
  // per-beat chips (FDIC / FINMA) keep the beat clock and land fresh.
  const st = g.stageT;
  const cardRects: Array<{ x: number; y: number; w: number; h: number }> = [];
  // UP-C (r2 review — living data): the ACTIVE card rides the narration —
  // card A while the sentence speaks of deposits/creditor, card B while it
  // speaks of custody/segregated/client. Content-driven: works on every
  // staging of the family (contracts / FDIC / swiss), scrub-safe.
  const spoken = activeSentenceText(g.beat, g.sentenceIndex).toLowerCase(); // UP-C r3: window-proof
  const focusA = /deposit|creditor|balance sheet/.test(spoken);
  const focusB = /custod|segregated|client|ownership/.test(spoken);
  if (s.swiss) {
    // ── U9 (December 2026 review, Part 3 — A DISTINCT SWISS STAGING) ────
    // The chapter's third custody beat stopped sharing the two-card
    // template: two BANK slabs at the top pour into ONE neutral-
    // jurisdiction column below — the argument (where the assets SIT
    // decides the estate) becomes the composition. The FINMA chips are
    // promoted into the column at the READ floor (>= 26px, F-27).
    // UPGRADE-5 (retention pacing — the c3-swiss hold measured 32s with
    // every element landed): the waves key to the SENTENCE the voice is
    // on. s0 flow / s1+s2 the two bank cards / s3 the neutral column /
    // s4 the FINMA verdict rows.
    const swP = g.sentenceIndex >= 0 ? clamp01(g.sentenceOnsetT / 700) : 0;
    if (swP > 0) {
      const banks = [
        { x: W * 0.125, head: 'A BANK DEPOSIT', tone: PALETTE.down, sub: 'a claim against the bank' },
        { x: W * 0.535, head: 'A CUSTODIED SECURITY', tone: PALETTE.up, sub: 'an ownership interest' },
      ];
      const bw2 = W * 0.265, bh2 = 132; // F-32 probe: bank B ends 0.80W — 60px clear of the host's body envelope
      const colX = W * 0.415, colY = H * 0.455, colW2 = W * 0.17, colH = H * 0.185;
      ctx.save();
      ctx.globalAlpha = swP;
      banks.forEach((B, i) => {
        const bp2 = g.sentenceIndex >= 1 + i ? clamp01((g.sentenceIndex === 1 + i ? g.sentenceOnsetT : 400) / 700) : 0;
        if (bp2 <= 0) return;
        ctx.save();
        ctx.globalAlpha = swP * bp2;
        card(ctx, B.x, H * 0.24, bw2, bh2, { r: 18, tint: B.tone, settle: { t: st, landT: 220 + i * 360 } });
        ctx.fillStyle = B.tone === 'down' ? PALETTE.down : PALETTE.upVivid;
        ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(B.head, B.x + 30, H * 0.24 + 46);
        ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
        ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
        ctx.fillText(B.sub, B.x + 30, H * 0.24 + 96);
        ctx.restore();
        registerRect(`swiss:bank${i}`, B.x, H * 0.24, bw2, bh2);
        // the pour — each bank's assets drop INTO the jurisdiction column
        ctx.save();
        ctx.globalAlpha = swP * bp2 * 0.8;
        ctx.strokeStyle = rgba(PALETTE.gold, 0.75);
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(B.x + bw2 / 2, H * 0.24 + bh2 + 6);
        ctx.lineTo(B.x + bw2 / 2 + (colX + colW2 / 2 - B.x - bw2 / 2) * 0.5, colY - 8);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      });
      // the column — the neutral jurisdiction the estate question answers
      const colP2 = g.sentenceIndex >= 3 ? clamp01((g.sentenceIndex === 3 ? g.sentenceOnsetT : 400) / 700) : 0;
      if (colP2 > 0) {
        ctx.save();
        ctx.globalAlpha = swP * colP2;
        ctx.fillStyle = '#F2ECDD';
        roundRect(ctx, colX, colY, colW2, colH, 16);
        ctx.fill();
        ctx.strokeStyle = rgba(PALETTE.gold, 0.85);
        ctx.lineWidth = 3.5;
        roundRect(ctx, colX, colY, colW2, colH, 16);
        ctx.stroke();
        ctx.fillStyle = '#1F2A40';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
        // L17 iteration: the column is too short for a two-line header AND
        // a two-line verdict — the header shrink-fits one line, which frees
        // the rows the FINMA verdict needs.
        let hdrSz = 34;
        ctx.font = `700 ${hdrSz}px ${FONT_UI}`;
        while (ctx.measureText('A NEUTRAL JURISDICTION').width > colW2 - 22 && hdrSz > 26) {
          hdrSz -= 2;
          ctx.font = `700 ${hdrSz}px ${FONT_UI}`;
        }
        ctx.fillText('A NEUTRAL JURISDICTION', colX + colW2 / 2, colY + 50);
        // the FINMA verdict — promoted to the READ floor (F-27/U9)
        // the FINMA verdict — promoted to the READ floor (F-27/U9), fitted
        // to the column's own width (never below the 26px floor)
        // L17 FIX (visual review — the shrink floor was reached with the
        // string still 26px wider than the column on both sides): the verdict
        // wraps to two measured rows inside the column at the read floor.
        ctx.font = `700 34px ${FONT_UI}`;
        ctx.fillStyle = PALETTE.upVivid;
        ctx.fillText('FINMA: OUTSIDE', colX + colW2 / 2, colY + colH - 104);
        ctx.fillText('THE ESTATE', colX + colW2 / 2, colY + colH - 68);
        let retSize = 30;
        ctx.font = `600 ${retSize}px ${FONT_UI}`;
        while (ctx.measureText('returned \u2260 instant access').width > colW2 - 22 && retSize > 26) {
          retSize -= 2;
          ctx.font = `600 ${retSize}px ${FONT_UI}`;
        }
        ctx.fillStyle = '#33415C';
        ctx.fillText('returned \u2260 instant access', colX + colW2 / 2, colY + colH - 28);
        ctx.restore();
        registerRect('swiss:column', colX, colY, colW2, colH);
        cardRects.push({ x: colX, y: colY, w: colW2, h: colH });
      }
      ctx.restore();
    }
  } else cards.forEach((C, i) => {
    const cp = clamp01((st - 220 - i * 360) / 700);
    if (cp <= 0) return;
    const cx = x0 + i * (cw + W * 0.03);
    const focus = (i === 0 ? focusA : focusB) && cp >= 1 ? clamp01((g.sentenceOnsetT + 160) / 320) : 0;
    ctx.save();
    ctx.globalAlpha = cp;
    const ent = entranceOffset(cp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 48); // UP-E
    ctx.translate(ent.dx, ent.dy - focus * 10);
    // U6 (market review — settleSquash on card landings): the landing plate
    // compresses 6%/widens 5% for ~2 frames — the weight the option shipped
    // but no wealth scene ever passed.
    card(ctx, cx, cy, cw, chh, { r: 20, tint: C.tone === 'down' ? PALETTE.down : PALETTE.up, settle: { t: st, landT: 220 + i * 360 } });
    // UP-C (panel round 2 — the halo drew under the card): the activation
    // paints OVER the landed card — stronger halo + head underline.
    if (focus > 0) {
      glowBlob(ctx, cx + cw / 2, cy + 42, 170, i === 0 ? PALETTE.downVivid : PALETTE.upVivid, focus * 0.34);
      const uw = (cw - 68) * easeOutCubic(clamp01((g.sentenceOnsetT - 140) / 460));
      if (uw > 2) {
        ctx.strokeStyle = rgba(PALETTE.gold, 0.95);
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + 34, cy + 84);
        ctx.lineTo(cx + 34 + uw, cy + 84);
        ctx.stroke();
      }
    }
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
    const sp = clamp01((st - 800 - i * 360) / 560);
    if (sp > 0) {
      ctx.globalAlpha = cp * sp;
      ctx.fillStyle = PALETTE.inkDeep;
      ctx.font = `700 ${TYPE_FLOOR + 8}px ${FONT_DISPLAY}`;
      const lines = wrapText(ctx, C.status, cw - 68, TYPE_FLOOR + 8, 700);
      lines.forEach((ln: string, li: number) => ctx.fillText(ln, cx + 34, cy + 130 + li * 58));
    }
    // the body
    // FLAW FIX ("body copy runs small/tight"): 600 weight, 46px pitch, the
    // dark cream-paper register, declared to the contrast law.
    const bp = clamp01((st - 1250 - i * 300) / 560);
    if (bp > 0) {
      ctx.globalAlpha = cp * bp;
      // B2 FIX (market review — INVISIBLE BODY ON NAVY GLASS): the old fill
      // was rgba(15,27,48,0.88) — dark navy ink on the navy glass card
      // (#22334F): a pixel scan of the body band found NOTHING text-like
      // (the brightest pixel carried LESS luminance than the card fill).
      // The body is porcelain ink on the painted navy glass, declared to
      // the contrast law against the plate ACTUALLY PAINTED (the old
      // declaration named a cream background that never existed — the
      // guard was green-lighting text that could not be read).
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.94);
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      const bl = wrapText(ctx, C.body, cw - 68, LABEL_FLOOR, 600);
      bl.forEach((ln: string, li: number) => ctx.fillText(ln, cx + 34, cy + 228 + li * 46));
      registerTextContrast(`cust:bodyT${i}`, cx + 34, cy + 200, cw - 68, bl.length * 46, rgba(PALETTE.inkDeep, 0.94), '#22334F');
    }
    // the chips — B2 FIX (market review — CHIP ROWS THAT WALK UP INTO THE
    // BODY): the caveats render as TWO SIDE-BY-SIDE FOOTNOTE COLUMNS below
    // the body — each measured, wrapped to ≤3 rows at the 30px tier, and
    // anchored at the body's true bottom + 26px, so no chip row can EVER
    // meet a body row (the old formula stacked wrapped chips straight back
    // into body row 3). B2: porcelain ink on the painted navy glass —
    // the old navy-on-navy fill was invisible (pixel scan: no text-like
    // luminance in the whole body band).
    C.chips.forEach((ch, k) => {
      const kp = clamp01((t - 1700 - k * 320 - i * 200) / 520);
      if (kp <= 0) return;
      ctx.globalAlpha = cp * kp;
      const bodyLines = wrapText(ctx, C.body, cw - 68, LABEL_FLOOR, 600);
      const bodyBottom = cy + 228 + bodyLines.length * 46 + 14;
      const colW = (cw - 68 - 24) / 2;
      // UP-B wrap guard (r2 review — the raised floors made 3-row chips
      // plate the caption pill): the footnote columns now shrink-fit to
      // their column FIRST and cap at two rows — the copy stays verbatim
      // inside the certified card.
      let chipSz = 30;
      ctx.font = `600 ${chipSz}px ${FONT_UI}`;
      while (ctx.measureText(ch).width > colW && chipSz > 26) { // F-27/U4: the chip floor is the READ floor (26)
        chipSz -= 2;
        ctx.font = `600 ${chipSz}px ${FONT_UI}`;
      }
      const fl = wrapText(ctx, ch, colW, chipSz, 600).slice(0, 2);
      const fy = bodyBottom + 26 + (fl.length - 1) * 16;
      const fx = cx + 34 + k * (colW + 24);
      registerRect(`cust:chip${i}${k}`, fx, fy - 24, colW, fl.length * 32 + 34);
      ctx.fillStyle = C.tone === 'down' ? PALETTE.down : PALETTE.upVivid;
      ctx.beginPath();
      ctx.arc(fx + 14, fy, 6, 0, Math.PI * 2);
      ctx.fill();
      registerTextContrast(`cust:chipT${i}${k}`, fx + 30, fy - 15, colW - 30, fl.length * 32, rgba(PALETTE.inkDeep, 0.94), '#22334F');
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.94);
      ctx.font = `600 ${chipSz}px ${FONT_UI}`; // UP-B: draw at the fitted tier
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      fl.forEach((ln: string, li: number) => ctx.fillText(ln, fx + 30, fy - (fl.length - 1) * 16 + li * 32));
    });
    ctx.restore();
    registerRect(`cust:card${i}`, cx, cy, cw, chh);
    cardRects.push({ x: cx, y: cy, w: cw, h: chh });
  });

  // SB-1 (Part 2 §2.3 / Part 3 — THE IDEA IS SHOWN, NOT TOLD): the
  // deposit-vs-custody distinction was two text cards and a VS medallion —
  // a typographic metaphor. The scene now also draws the OWNERSHIP CHAIN
  // the distinction actually is, as two legible top-band rows at the label
  // floor (right of the watermark lockup, clear of the room rail, the
  // kicker and the cards): card A — YOU →(a claim)→ THE BANK →(holds)→
  // YOUR DEPOSIT; card B — YOU →(own)→ YOUR ASSET ←(safekept, segregated)←
  // THE BANK. The ACTIVE row lights in its tone and carries the traveling
  // champagne charge sweep on the sentence clock (which doubles as the
  // family's sentence-beat, U5).
  {
    const chnP = clamp01((st - 1500) / 700);
    if (chnP > 0) {
      // Panel rounds 2-3: two stacked rows crowded the kicker and the cards
      // at phone scale. ONE chain row now carries the whole idea — the
      // DEPOSIT chain while the sentence speaks of deposits, the CUSTODY
      // chain while it speaks of custody — swapping on the sentence seam
      // with a 400ms crossfade (the swap IS the family's sentence beat,
      // U5), with the champagne charge sweep riding the active row.
      const rowA = { txt: 'YOU —a claim→ THE BANK —holds→ YOUR DEPOSIT', tone: PALETTE.downVivid };
      const rowB = { txt: 'YOU —own→ YOUR ASSET ← safekept ← THE BANK', tone: PALETTE.upVivid };
      const xC = 526;
      // which row owns the pill: the sentence's own content decides; the
      // seam crossfades the swap over 400ms (the beat's visual event).
      // the seam is a SLIDE SWAP (panel rounds 3-4: a same-position
      // crossfade double-printed both rows' glyphs). The outgoing row
      // slides left + out over 200ms; the incoming slides in from the
      // right — the texts never share a pixel.
      const seamT = clamp01(g.sentenceOnsetT / 400);
      const outK = clamp01(seamT / 0.5) * (1 - clamp01((seamT - 0.5) / 0.5));
      const slideOut = -60 * outK;
      const slideIn = 60 * (1 - easeOutCubic(clamp01((seamT - 0.5) / 0.5)));
      ctx.save();
      setFont(ctx, 42, 700);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const drawRow = (R2, alpha, dx) => {
        if (alpha <= 0.02) return;
        ctx.globalAlpha = chnP * alpha;
        ctx.fillStyle = R2.tone;
        ctx.fillText(R2.txt, xC + dx, 130);
        const w2 = ctx.measureText(R2.txt).width;
        // the charge sweep — travels the live row on the sentence clock
        const u = (g.sentenceOnsetT % 1600) / 1600;
        const sw = 150 * easeInOutSine(u);
        const sx2 = xC + Math.max(0, (w2 - 150)) * u;
        ctx.strokeStyle = rgba(PALETTE.gold, 0.9);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx2, 156);
        ctx.lineTo(sx2 + sw, 156);
        ctx.stroke();
      };
      // the ACTIVE sentence's row holds; the previous row exits through the
      // slide; no same-position crossfade ever overlaps two texts.
      if (focusA) { drawRow(rowA, 1, 0); if (seamT < 1) drawRow(rowB, 1 - seamT, slideOut); }
      else if (focusB) { drawRow(rowB, 1, 0); if (seamT < 1) drawRow(rowA, 1 - seamT, slideOut); }
      else drawRow(rowA, 0.9, 0);
      // guard: unregistered BY DESIGN (the kicker's own class) — the row
      // rides the camera like every scene text in the top band; a fixed
      // rect would collide with the fixed room-rail under the chapter hero
      // pushes (the same reason wrKicker never registers).
      ctx.restore();
    }
  }
  // the vs divider — crop-verify fix: the badge centered at W*0.5 sat ON
  // card 2's body text; it now centers on the actual gap between the cards
  const dp = clamp01((st - 700) / 600);
  if (dp > 0) {
    ctx.save();
    ctx.globalAlpha = dp;
    const vx = x0 + cw + (W * 0.03) / 2 + 1;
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
    ctx.arc(vx, cy + chh / 2, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `700 30px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('vs', vx, cy + chh / 2 + 1);
    ctx.restore();
  }

  // F14: tag at 812 — the side host's hip band plates a centered wide tag
  // (guard-caught under the narrowed chrome exemption): the tag joins the
  // barsCompare precedent — BELOW the pill, at H-60, clear of the host.
  sourceTag(ctx, W, (s as { source?: string }).source, H - 60);
  // SWEEP round 2: with the narrower cards the host returns to the
  // documented 0.86W comfort — feet and hip bands clear card 2 (ends 1509)
  // at every camera state, and the U1c edge law lands the fingertip on
  // card 2's near border (the old pointAt rect was offset 57.6px left of
  // the card itself).
  // U4: the TWO CONTRACTS in narration order — the hand presents the bank
  // deposit on its sentence, the custodied security on its, with the
  // glance-lead and the tap accent (the fixed single-card datum held one
  // card for both sentences). The touched cards + their plates are the
  // DECLARED contact surface.
  declareHostContact('cust:card0', 'cust:card1', 'card@211,189', 'card@883,189', 'cust:bodyT0', 'cust:bodyT1');
  sideHost(g, W * 0.86, {
    gesture: s.swiss ? 'heroExplain' : 'present',
    seed: 24, rig: 1.40, faceDir: 'left', walk: true, groundY: H * 0.64, // S5: walked entrance + presence-band rig
    datumList: cardRects.map((r) => ({ ...r, hand: 'point' as const })),
  });
  registerHeroObject(g.s.sceneKey, 'two-contracts', cw * 2 + W * 0.05, chh, W, H);
}

// ── the exposure hidden inside the product ───────────────────────────────────

export function productLayersScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'down', true, true); // AD-4: deep vignette — flat-frame lift
  wrKicker(ctx, 'THE EXPOSURE HIDDEN INSIDE THE PRODUCT', t);

  // the single balance card
  const bp = clamp01((t - 180) / 620);
  // AR-2 companion (value-mass): the balance card grows a step
  // (0.42H -> 0.44H) — the cream hero surface keeps the frame's bright
  // anchor safely over the data-family floor at every state.
  const bx = W * 0.075, by = H * 0.21, bw = W * 0.30, bh = H * 0.44;
  if (bp > 0) {
    ctx.save();
    ctx.globalAlpha = bp;
    ctx.translate(0, (1 - easeOutCubic(bp)) * 36);
    card(ctx, bx, by, bw, bh, { r: 18 });
    // AR-2 companion (value-mass): the balance statement rides a CREAM
    // inner window (the private-bank statement strip) — the hero data
    // surface the value-mass gate asks for, and the figure reads as ink
    // on paper inside the navy glass card.
    ctx.fillStyle = '#F2ECDD';
    roundRect(ctx, bx + 26, by + 92, bw - 52, 152, 12);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
    ctx.lineWidth = 2.5;
    roundRect(ctx, bx + 26, by + 92, bw - 52, 152, 12);
    ctx.stroke();
    registerRect('prod:stmtWindow', bx + 26, by + 92, bw - 52, 152);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('THE ACCOUNT LOOKS LIKE…', bx + 32, by + 46);
    // one balance — a redacted figure
    // U4 (the redacted number still MOVES): as the verdict chip lands the
    // dashes count like a slot machine through live digits and settle back
    // into the redaction — the count-up gesture of the genre, keeping the
    // film's privacy metaphor. Pure function of t (scrub-safe).
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `700 96px ${FONT_DISPLAY}`;
    // C3.3 (market review — the 900ms slot-machine spin read as a GLITCH): a
    // tick that flickers for under a second sits inside the “rendering
    // artifact” window. The redaction device now COMMITS — the digits run a
    // full 2.6-second count-through before settling back into the dashes.
    const spinP = clamp01((t - 1000) / 2600);
    const spinTxt = spinP > 0 && spinP < 1
      ? `$ ${Math.floor(t / 90) % 10}.${Math.floor(t / 45) % 10}`
      : '$ ———';
    ctx.fillStyle = '#1F2A40'; // dark ink on the cream statement window (inkDeep is porcelain)
    ctx.fillText(spinTxt, bx + 42, by + 168);
    // a single clean line (below the cream window, on the glass)
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.7);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(bx + 32, by + 268);
    ctx.lineTo(bx + 32 + (bw - 64) * easeOutCubic(clamp01((t - 700) / 800)), by + 268);
    ctx.stroke();
    // AR-1 (Part 2 §2.2 — THE PHONE-GATE BODY): the body line rises to the
    // 46px READ register at 600 weight — it survives the 320px twin.
    // L13 FIX (visual review — ink #1F2A40 on plate #22334F was invisible):
    // the note joins the light inkSoft register (7.4:1 on the navy plate).
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `600 46px ${FONT_UI}`;
    ctx.fillText('one balance, one line, one number', bx + 32, by + bh - 52);
    ctx.restore();
    registerRect('prod:balance', bx, by, bw, bh);
  }

  // the legal layers fan out — VFX-ROUND-4 / U-NEXT-2 (THE NARRATION OWNS
  // THE FAN): all three cards used to land inside the beat's first 1.7s on
  // fixed stage cues, then ~14s of static while three more sentences walked
  // the products. Each card now lands ON ITS OWN SENTENCE (s1 "a structured
  // note…" / s2 "a derivative…" / s3 "a securities-based loan…") —
  // the fan builds as the narrator names each product (the premium
  // data-explainer grammar: the number lands as the narrator names it).
  const layers = [
    { name: 'STRUCTURED NOTE', body: 'can contain a claim on its issuer', tone: 'down', dy: 0 },
    { name: 'DERIVATIVE', body: 'contractual and collateral exposures', tone: 'gold', dy: 1 },
    { name: 'SECURITIES-BASED LOAN', body: 'pledged collateral can be used under its terms', tone: 'down', dy: 2 },
  ];
  layers.forEach((L, i) => {
    // F-17 / NEXT-2: sentence-keyed — card i lands on sentence i+1, a fast
    // 380ms pop AT the onset (the evidence frame at the onset+0.45s must
    // already read the card + its wire + the terminal dot)
    const lp = g.sentenceIndex > i + 1
      ? 1
      : g.sentenceIndex === i + 1 ? clamp01((g.sentenceOnsetT - 40) / 380) : 0;
    if (lp <= 0) return;
    const lx = W * 0.415, ly = H * 0.175 + i * H * 0.165, lw = W * 0.39, lh = H * 0.135;
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.translate((1 - easeOutBack(lp)) * 70, 0);
    // connector from the balance card — F-17 (ALL THREE CARDS WIRED, no
    // orphans): the dashed copper wire draws AHEAD of its card (a 160ms
    // lead on the same eased clock) and ends in a solid copper TERMINAL
    // DOT just left of the card's edge — every product visibly hangs off
    // the one balance the narration opened with.
    const wp = clamp01(lp + 0.22);
    ctx.strokeStyle = rgba(PALETTE.downVivid, 0.62);
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(bx + bw, by + bh / 2);
    ctx.bezierCurveTo(lx - 130, by + bh / 2, lx - 130, ly + lh / 2, lx - 14, ly + lh / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (wp >= 1) {
      ctx.fillStyle = PALETTE.downVivid;
      ctx.beginPath();
      ctx.arc(lx - 14, ly + lh / 2, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    card(ctx, lx, ly, lw, lh, { r: 16, tint: L.tone === 'down' ? PALETTE.down : PALETTE.gold });
    ctx.fillStyle = L.tone === 'down' ? PALETTE.down : PALETTE.goldDeep;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(L.name, lx + 32, ly + 44);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
    ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
    // crop-verify fix: the longest body ran past the card's right edge —
    // it wraps to the card's interior (2 rows fit the 146px card)
    const bodyLines = wrapText(ctx, L.body, lw - 64, LABEL_FLOOR, 400);
    bodyLines.forEach((ln: string, li: number) => ctx.fillText(ln, lx + 32, ly + 88 + li * 38));
    ctx.restore();
    registerRect(`prod:layer${i}`, lx, ly, lw, lh);
  });

  // the verdict — U8: the gate moves 2900 -> 1000 (<=40% of the beat, so
  // mid-beat frames never sit on an empty stage); the chip LANDS (U3c) and
  // owns the band clear of the caption clearance zone (SWEEP FIX: y 726 ->
  // 700, and it centers in the content band, maxW 1080)
  // B-w4 (the caption-clearance law, scene side): the packed band pins the
  // chip — the layer cards end at 691 and the balance card at 680, so 700
  // was the certified slot. The widened 64px band convicted the chip's
  // camera-worst graze at 13px; the slot's 8px of headroom (y 692, plate
  // 692-750) brings the graze under the sweep's own worst-case threshold
  // while the at-rest plate keeps 50px of air over the live zone. The
  // band's packing is the scene's certified design; the margin convention
  // (collision.ts) owns the extremes.
  // the verdict — U8: 2900 -> 1000 (<=40% of the beat); the chip LANDS (U3c)
  // and owns the band clear of the caption clearance zone.
  // B-w4: the packed band pins the chip — the layer cards end at 691 and
  // the balance card at 680.
  // RENDER-GATE ITERATION (the dense per-frame guard convicted the 692 slot
  // on the widest captions: the plate's camera-transformed bottom entered
  // the 1-row clearance band by 10-12px): there is NO legal slot below the
  // layer cards AND under the band at this x — the chip moves under the
  // BALANCE card's own column (center 0.30W, y 664): 9px below the balance
  // card, 130px left of the layer fan, and 36px clear of the caption band
  // at the worst camera stack.
  // RENDER-GATE ITERATION 2 (the layout arithmetic is the referee): there is
  // NO legal slot outside the cards — the balance card's plate ends at y 681,
  // the layer fan at 691, and the caption-clearance law caps any new plate
  // at y ≤ 678. The verdict chip therefore lands INSIDE the balance card as
  // its own payoff strip: under the redacted balance (which sits at ~377),
  // above the clean line (463) and the note (628) — the chip is where the
  // viewer already reads the account, and the caption band never sees it.
  qChip(ctx, 'ONE BALANCE — SEVERAL DIFFERENT LEGAL RISKS', W * 0.075 + 56, 500, { tone: 'down', maxW: 560, land: { t0: 1000, t } });

  // VFX-ROUND-5 / F-17: the station widens 0.875W -> 0.90W — at 0.875W the
  // honest point's 95%-span target (station − 163px = 1517) still fell
  // 29px INSIDE the DERIVATIVE card's right edge (1546); at 0.90W the
  // fingertip stops at 1565, ~19px of clear air right of the fan.
  // VFX-ROUND-5 / F-17 (THE EDGE LAW RESTORED): the 0.90W station + the
  // 90px-shrunk datums pushed the degraded honest point DEEPER into the
  // fan (the measured fingertip ~100px INSIDE the DERIVATIVE card's
  // edge). The round-5 evidence state is the U1c edge law itself:
  // full-width datum rects at the 0.875W station — the fingertip LANDS
  // ON the datum's near border (the card's right edge +10px, the
  // certified contact grammar; the touched plates are declared contacts)
  // and never inside any card's body text.
  sideHost(g, W * 0.875, {
    gesture: 'pointL', seed: 27, rig: 1.45, faceDir: 'left',
    datumList: [
      { x: W * 0.075, y: H * 0.21, w: W * 0.30, h: H * 0.42, hand: 'point' },
      { x: W * 0.415, y: H * 0.175 + 0 * H * 0.165, w: W * 0.39, h: H * 0.135, hand: 'point' },
      { x: W * 0.415, y: H * 0.175 + 1 * H * 0.165, w: W * 0.39, h: H * 0.135, hand: 'point' },
      { x: W * 0.415, y: H * 0.175 + 2 * H * 0.165, w: W * 0.39, h: H * 0.135, hand: 'point' },
    ],
  });
  declareHostContact('prod:balance', 'prod:layer0', 'prod:layer1', 'prod:layer2',
    // UP-5a companion (guard-verified): the card PLATES register under
    // theme.card()'s own `card@x,y` ids — the certified fingertip-on-border
    // contact must declare them too, or the U3 clear-air assert convicts
    // the designed touch at camera extremes (sweep-caught at 218-220s,
    // depth 24-25 — pre-existing latent debt the HEAD render never swept).
    ...[0, 1, 2].map((n) => `card@${Math.round(W * 0.415)},${Math.round(H * 0.175 + n * H * 0.165)}`),
    `card@${Math.round(W * 0.075)},${Math.round(H * 0.21)}`);
  registerHeroObject(g.s.sceneKey, 'product-layers', W * 0.46, H * 0.5, W, H);
}

// ── the AT1 timeline: March 2023 → October 2025 → the appeal ─────────────────

export function at1TimelineScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'CREDIT SUISSE AT1 — THE TIMELINE', t);
  // F-32 (December 2026 review — the overturn's promised 480ms micro-shake
  // existed only in a comment): the shake is REAL now — a 9px 480ms flinch
  // keyed to the spoken 'overturned' onset, so the whole staging receives
  // the $17B wipe-out with the body the comment promised.
  {
    const wAtShake = (wordOnsetMs(g.gWordTimes ?? [], g.wordTexts ?? [], 'overturned'));
    const shakeAt = wAtShake >= 0 ? wAtShake : 13106;
    const shk = microShake(t, shakeAt, 9);
    if (shk.dx !== 0 || shk.dy !== 0) ctx.translate(shk.dx, shk.dy);
  }

  // the bond certificate
  const cp = clamp01((t - 180) / 640);
  // F-2.3 companion: the certificate shifts right (0.50W → 0.52W) so the
  // top-left caveat chip (re-anchored inside the camera's worst leftward
  // stack) keeps 14px of clear air to the cert's left edge.
  const cx = W * 0.52, cy = H * 0.21; // review fix: clears the top-band chip (112-170)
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
    // S5-adjacent (triple-stated timeline): the certificate's sub-line
    // restated event 1's note word-for-word — the timeline now says it
    // once, on the event card itself.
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
    // F-12 FIX (VFX review — the timeline ends as a bare cut line: no
    // termini, the dots read as floating without an owned axis): the axis
    // gets a START tick and an END terminus — a gold end-cap tick + a
    // small chevron arrowhead at tlX1 (the same grammar the liquidity
    // calendar uses), drawn with the axis' own reveal.
    ctx.strokeStyle = rgba(PALETTE.gold, 0.8);
    ctx.lineWidth = 3.5;
    const head = tlX0 + (tlX1 - tlX0) * easeInOutSine(tp);
    ctx.beginPath();
    ctx.moveTo(tlX0, tlY - 12); ctx.lineTo(tlX0, tlY + 12);
    ctx.stroke();
    if (tp >= 1) {
      ctx.beginPath();
      ctx.moveTo(tlX1 - 22, tlY - 11); ctx.lineTo(tlX1, tlY); ctx.lineTo(tlX1 - 22, tlY + 11);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tlX1 - 4, tlY - 9); ctx.lineTo(tlX1 - 4, tlY + 9);
      ctx.stroke();
    }
    ctx.restore();
  }
  // VFX-ROUND-4/5 / F-13 + U-NEXT-2 (THE CARDS RIDE THE SPOKEN DATES): all
  // three cards used to pop inside the beat's first 2.7s on fixed stage
  // cues while the narration walked the timeline for 19s. Each card now
  // lands ON ITS OWN SPOKEN WORD (the true word onsets under the render's
  // own estimate model, beat clock): the March card on 'March' (4.66s),
  // the October card on 'October' (11.11s) and the appeal card on 'appeal'
  // (17.63s). The overturn itself lands at 'overturned' (13.11s) with the
  // held shock take + the October node's event ring (U-NEXT-1a below).
  // F-ANI-1a (r2 review — frozen onsets): the three cards rode frozen
  // estimate-model constants; any voice/rate change desynced them silently.
  // Each t0 now derives from the SPOKEN word at runtime ('March' /
  // 'October' / 'appeal', beat clock) — the frozen constants stay only as
  // the fallback when the word never appears.
  const wAt = (w: string) => wordOnsetMs(g.wordTimes, g.wordTexts, w);
  const events = [
    {
      x: 0.18, when: 'MARCH 2023', what: 'FINMA orders the write-down',
      note: 'contractual provisions \u00b7 emergency legislation', tone: 'down', t0: wAt('March') >= 0 ? wAt('March') : 4659,
    },
    {
      x: 0.52, when: 'OCTOBER 2025', what: 'Swiss court overturns the order',
      note: 'a partial decision \u2014 not a final outcome', tone: 'up', t0: wAt('October') >= 0 ? wAt('October') : 11107,
    },
    {
      // U1.4 (market review B3 — CHRONOLOGY): pop order equals the
      // spoken chronology: write-down -> overturn -> appeal.
      x: 0.80, when: 'THE APPEAL', what: 'FINMA says it will appeal',
      note: 'the legal dispute continued', tone: 'gold', t0: wAt('appeal') >= 0 ? wAt('appeal') : 17633, pending: true,
    },
  ];
  // F-MG-4: the note's top row — below the WHAT's true bottom with a
  // 20px guard band, capped at the card's own bottom.
  const noteTop = (cy0: number, ch0: number, wl0: string[], nl0: string[]) =>
    Math.max(cy0 + 78 + wl0.length * 38 + 34, cy0 + ch0 - 44 - (nl0.length - 1) * 36);
  events.forEach((E, i) => {
    // AR-4 (Part 2 §2.2 — THE DEAD MID-WALL): the October card waited for
    // its spoken word (~6s in), leaving a dead mid-wall band beside the
    // March card. The chronology now reads from the FIRST seconds: all
    // three axis NODES (dot + date tag) arrive with the axis itself
    // (staggered 200ms from 1.65s), so the composition is complete at the
    // entrance; the CARDS still land on their own spoken words.
    const nodeP = clamp01((t - (1650 + i * 200)) / 320);
    const ep = clamp01((t - E.t0) / 620);
    if (ep <= 0 && nodeP <= 0) return;
    const nodeOnly = ep <= 0;
    const ex = tlX0 + (tlX1 - tlX0) * E.x;
    ctx.save();
    ctx.globalAlpha = nodeOnly ? nodeP : ep;
    // the node
    const tn = E.tone === 'down' ? PALETTE.down : E.tone === 'up' ? PALETTE.upVivid : PALETTE.goldDisplay;
    const pop = easeOutBack(nodeP);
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
    // VFX-ROUND-4 / F-13 (COMPACT DATE TAGS on the axis): the node carries
    // its own date under the spine so the chronology reads on the axis
    // itself, not only on the cards
    // node 0's tag rides BELOW the spine (nothing under it); node 1's tag
    // rides ABOVE (the October below-card owns the band under the spine)
    if (i === 0 || i === 1) {
      // F-28 (December 2026 review — the axis tags were the smallest text
      // in the film): the date tags join the 34px reading floor and the
      // full ink register — the chronology reads at the 320px feed.
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 34px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(i === 0 ? 'MAR 2023' : 'OCT 2025', ex, tlY + (i === 0 ? 26 : -62));
    }
    // the stem + card (alternating above/below) — review fix 2: cards grow
    // to 480 wide / 240 (above) & 180 (below); the WHAT and NOTE each own
    // their rows at the label floor; the below card carries WHAT only (its
    // note was the third restatement of the caveat chip — de-triple-stated)
    // AR-4: the stem + card still ride the SPOKEN word (ep) — only the node
    // arrives early.
    if (ep <= 0) { ctx.restore(); return; }
    const above = i % 2 === 0;
    // F-2.3 (WR-1 report — THE MASTHEAD RAN THROUGH THE APPEAL PANEL): the
    // appeal card's top sat 6.6px under the certificate's bottom edge — with
    // the card shadow and any drift the two plates touched (zoom-verified at
    // 4:05). The appeal card drops 24px and tightens to 204px (its when/what/
    // note rows re-anchor from its own bands), restoring a ~31px masthead
    // gap; the March card keeps the certified 274/240 geometry. Panel fix:
    // 204 left the note's descenders 2px from the gold border (the
    // independent panel read it as a spill) — 220 gives the note an 18px
    // band while the masthead gap holds at 30.6px.
    // SWEEP FIX (at1:ev1 captionClearance): the below-card's 180px height
    // rode into the pill's 40px clearance band under camera — 30px tighter
    // to the spine and 12px shallower keeps it clear at every camera state.
    const cardY = above ? (i === 2 ? tlY - 250 : tlY - 274) : tlY + 30;
    ctx.strokeStyle = rgba(tn, 0.6);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ex, tlY + (above ? -18 : 18));
    ctx.lineTo(ex, above ? cardY + 210 : cardY);
    ctx.stroke();
    const cw = 480, chh = above ? (i === 2 ? 220 : 240) : 156; // SWEEP: below-card bottom 747 — clears the caveat/caption bands
    const cx2 = Math.min(Math.max(ex - cw / 2, W * 0.05), W * 0.80 - cw);
    ctx.translate(0, (1 - pop) * 26);
    card(ctx, cx2, cardY, cw, chh, { r: 14, tint: tn });
    ctx.fillStyle = tn;
    ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(E.when, cx2 + 26, cardY + 36);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    const wl = wrapText(ctx, E.what, cw - 52, LABEL_FLOOR, 600);
    wl.forEach((ln: string, li: number) => ctx.fillText(ln, cx2 + 26, cardY + 78 + li * 38));
    if (above) {
      // the note — bottom-anchored, capped at two rows, clear of the what
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      // F-MG-4 round 2 (panel verdict — the note dropped its second row and
      // clipped the border): the note now shrink-fits the remaining card
      // height FIRST (floor 30) so the full copy wraps inside the plate,
      // and the card grows 22px when the what+note need the room.
      let noteSz = LABEL_FLOOR;
      ctx.font = `400 ${noteSz}px ${FONT_UI}`;
      let nl = wrapText(ctx, E.note, cw - 52, noteSz, 400);
      while (noteTop(cardY, chh, wl, nl) + (nl.length - 1) * 36 > cardY + chh - 16 && noteSz > 30) {
        noteSz -= 2;
        ctx.font = `400 ${noteSz}px ${FONT_UI}`;
        nl = wrapText(ctx, E.note, cw - 52, noteSz, 400);
      }
      const nt = Math.min(noteTop(cardY, chh, wl, nl), cardY + chh - 38 - (nl.length - 1) * 36); // F-MG-4: 38px guard — descenders clear the border
      nl.forEach((ln: string, li: number) => ctx.fillText(ln, cx2 + 26, nt + li * 36));
    }
    ctx.restore();
    registerRect(`at1:ev${i}`, cx2, cardY, cw, chh);
    if (i === 1 && t > E.t0 && t < E.t0 + 300) impactRing(ctx, ex, tlY, t, E.t0, 150, 1.8, tn);
  });
  // VFX-ROUND-5 / U-NEXT-1a (THE OVERTURN'S OWN EVENT): at the spoken word
  // 'overturned' (beat clock 13106 — the true word onset), the October
  // node takes a SECOND, bigger impact ring — the timeline's one
  // cross-out moment gets the film's impact grammar, on the same clock the
  // held shock take below fires on.
  {
    const OVERTURN_AT = wAt('overturned') >= 0 ? wAt('overturned') : 13106; // F-ANI-1a: rides the spoken word
    if (t > OVERTURN_AT && t < OVERTURN_AT + 760) {
      const exOct = tlX0 + (tlX1 - tlX0) * events[1].x;
      // F-22 (December 2026 review — THE CLIMAX REACTION SHOT UNDER-PERFORMS):
      // a $17B wipe-out earned a "ghost ring" — one faint expanding circle.
      // The overturn now fires the film's biggest impact stack: a double
      // ring (the strike + a 140ms echo), a 480ms micro-shake, and a
      // copper flash on the timeline rail — the biggest story beat reads
      // as the biggest event.
      impactRing(ctx, exOct, tlY, t, OVERTURN_AT, 265, 2.6, PALETTE.downVivid);
      impactRing(ctx, exOct, tlY, t, OVERTURN_AT + 200, 195, 1.7, PALETTE.down); // F-22 r3: the echo separates so both rings read
      // the rail flash — a 260ms copper flare on the overturned node itself
      {
        const fl = clamp01(1 - (t - OVERTURN_AT) / 260);
        if (fl > 0) {
          ctx.save();
          ctx.globalAlpha = 0.55 * fl;
          ctx.fillStyle = PALETTE.downVivid;
          ctx.beginPath();
          ctx.arc(exOct, tlY, 34 + 26 * (1 - fl), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  // the standing caveat — U8: 3600 -> 1600. SWEEP (the rail band): the
  // shortened 2-row form owns the free top-LEFT band beside the certificate
  // (x 192-592, clear of the cert at 620), above the rail's worst lift.
  const kp = clamp01((t - 1600) / 620);
  if (kp > 0) {
    ctx.save();
    ctx.globalAlpha = kp;
    // UP-9 + review fix: the chip rode the below-cards' band (640→792→800
    // all grazed a card or the caption pill). It owns the free TOP band,
    // left of the certificate.
    // R9: label floor (30 -> 34) — the chip auto-widths and the free top band holds it
    // UPGRADE-C: the 1654px caveat text auto-widthed to a 1750px box that
    // started 30px OFF-CANVAS LEFT and plated the fixed watermark lockup.
    // maxW 1360 fits the size, and the centre moves to the canvas centre —
    // the worst camera stack (truck −45 + drift −52 at scale ≈1.04 ≈ −137px)
    // still leaves the box inside the frame.
    // REVIEW-PANEL FIX (the 2-row wrap cap amputated "OUTCOME" — the chip
    // rendered "NOT A FINAL / JUDICIAL" and stopped): the plate widens to a
    // 2-row box that carries every word — 'NOT A FINAL' / 'JUDICIAL OUTCOME'.
    // F-2.3 (WR-1 report — THE LEFT CARD WAS SLICED MID-WORD AT THE FRAME
    // EDGE): the chip drew at x=120 with the camera's worst leftward stack
    // (truck −45 + drift −52 ≈ −137px, measured) carrying its left edge
    // OFF-CANVAS — the frame read "…OT A FINAL …DICIAL OUTCOME". The chip
    // re-anchors at x=252 on the 30px chip tier (the AT1 caveat class's own
    // floor) with the certificate shifted to 0.52W — the worst-stack left
    // edge stays inside the frame and the full caveat wraps to exactly 2
    // rows ("NOT A FINAL" / "JUDICIAL OUTCOME"), clear of the cert's edge.
    qChip(ctx, 'NOT A FINAL JUDICIAL OUTCOME', 252, 148, { tone: 'gold', size: 30, maxW: 400, land: { t0: 1600, t } });
    ctx.restore();
  }

  // review fix: the tag rode y=1002 (caption pill band) → top band → now
  // the free bottom-right band, clear of the below-card (778) and the pill.
  // SWEEP (the side host's hip band plates a wide centered tag): the tag
  // joins the H-60 precedent — below the 1-row pill, clear of the host.
  sourceTag(ctx, W, (s as { source?: string }).source, H - 60);
  // U4/SWEEP: the timeline SPINE stays the contact target (the content this
  // scene IS — a true touch, the band's right end in reach), and the station
  // moves to 0.885W so the host's whole body envelope clears the appeal
  // card's plate. The card rotation was tried and retired: the pose's own
  // gesture sweep crossed the card's rect mid-transit (sweep-caught, 4
  // rounds) — the spine touch is the certified clean staging.
  // RENDER-GATE ITERATION (frame 6066: at 0.885W the feet band crossed the
  // right bound at the full push+drift+parallax stack — 11px): the station
  // settles at 0.87W — 18px of right margin at the worst stack, and the
  // body envelope keeps 11px off the appeal card's plate (the original
  // 0.84W plated it 46px deep).
  // U-5 (VFX review — the twist beat stages the presenter BIG): the AT1
  // twist is one of the film's two named key beats — the rig rises to the
  // 1.70 presence band (the pieChart precedent) and the station compensates
  // inward (0.87W → 0.85W) so the fuller figure still clears the right
  // bound and the appeal card at every camera state; the REACTIONS twist
  // window (face close-up + lean-in + the scarf-grab take) rides the same
  // staging.
  // VFX-ROUND-5 / U-NEXT-1a (THE HELD SHOCK TAKE ON 'OVERTURNED'): the
  // presenter receives the twist ON the spoken word — a 320ms rise into
  // the POSES.shock recoil (brows up, eyes wide, weight back), HELD through
  // the sentence's remainder (the market panel's ask: 'a held shock take
  // fires ON the overturn word as the ring fires'), decaying 800ms after.
  // Pure f(beat clock) — scrub-safe.
  const OVERTURN_AT = wAt('overturned') >= 0 ? wAt('overturned') : 13106; // F-ANI-1a: rides the spoken word
  const shockTake = t < OVERTURN_AT
    ? 0
    : t < OVERTURN_AT + 320 ? clamp01((t - OVERTURN_AT) / 320)
    : t < OVERTURN_AT + 2400 ? 1
    : Math.max(0, 1 - (t - OVERTURN_AT - 2400) / 800);
  sideHost(g, W * 0.85, {
    gesture: 'pointL', seed: 30, rig: 1.70, faceDir: 'left',
    reaction: shockTake, reactionPose: 'shock',
    pointAt: { x: tlX0, y: tlY - 90, w: tlX1 - tlX0, h: 180, hand: 'point', touch: true },
  });
  registerHeroObject(g.s.sceneKey, 'at1-timeline', tlX1 - tlX0, H * 0.5, W, H);
}

// ── the four controls you actually have ──────────────────────────────────────

const CONTROLS = [
  {
    n: '01', head: 'MAP CONCENTRATIONS',
    // VFX-ROUND-3 / UP-A2: card bodies tightened to fit the plate without
    // the ellipsis amputation the full-frame read caught on cards 01/04
    // ("depend on the same custodian…" / "execute during a…"). The VO
    // carries the full sentence; the card is the label.
    body: 'by legal institution, not brand — two accounts can share one banking group.',
    sent: 1,
  },
  {
    n: '02', head: 'DISTINGUISH THE CLAIMS',
    body: 'deposits · custodied securities · fund interests · unsecured contractual claims.',
    sent: 3,
  },
  {
    n: '03', head: 'READ THE PROVISIONS',
    body: 'collateral · rehypothecation · settlement · withdrawal — before you need them.',
    sent: 4,
  },
  {
    n: '04', head: 'MAKE THE BACKUP REAL',
    body: 'cannot receive assets, authenticate people or execute during a disruption — not a backup.',
    sent: 5,
  },
];

export function controlChecklistScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'up');
  wrKicker(ctx, 'WHAT YOU CAN ACTUALLY CONTROL', t);

  // B-w4 (the caption-clearance law, scene side): the 2x2 grid rode its
  // bottom row to 794.6 — a hair clear of the 1-row pill's top at rest and
  // deep inside the 64px clearance band the moment the ±30px drift budget
  // moved (the near-kiss class UP-2.3 made shipping-blocking). The grid
  // lifts and compresses (top 0.16H → 0.145H, plates 0.27H → 0.25H, row
  // gap 0.035H → 0.03H): the bottom row now ends at 729 — 71px of air under
  // the zone, drift-proof — and the kicker band keeps its 66px clearance
  // above the grid.
  // RENDER-GATE ITERATION (the dense guard convicted the bottom row at the
  // full camera stack: the plate bottom 729 lifted to 816 screen — 16px into
  // the caption clearance band): the plates compress 270 -> 240 and the rows
  // ride closer (bottom row ends at design 669 = 77px clear of the band at
  // the worst 1.15 push + drift; the medallion/head/body/check stack fits
  // 240 with air).
  // RENDER-GATE ITERATION 2 (the dense guard convicted BOTH outer columns at
  // the full 1.15 push + the drift's negative lobe: the left plate crossed
  // x=0 by 37px, the right ran 24px past the bound — a pre-existing extreme
  // the 6s sweep sampled past): the grid compresses (cw 0.35W -> 0.32W) and
  // centers (x0 0.075W -> 0.095W) — both outer plates keep >=14px inside the
  // bounds at the worst certified camera stack.
  const cw = W * 0.32, chh = Math.round(H * 0.2222); // 240
  const ctrlRects: Array<{ x: number; y: number; w: number; h: number }> = [];
  // VFX-ROUND-3 / UP-A2 (THE NARRATION OWNS THE CHECKLIST): all four cards
  // and their checks used to land inside the beat's first 1.7s — then ~38s
  // of a fully static grid while eight sentences walked the controls (the
  // repo's own novelty audit passed because the karaoke pill moved). Each
  // card now lands ON the sentence that introduces it ("First, map…",
  // "Second, distinguish…", "Third, understand…", "And fourth, make…") and
  // its check stamps ~1.1s later — a checklist that visibly TICKS as the
  // narrator completes each item.
  const SI = g.sentenceIndex;
  const SO = g.sentenceOnsetT;
  CONTROLS.forEach((C, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const cp = SI > C.sent ? 1 : SI === C.sent ? clamp01((SO - 60) / 560) : 0;
    if (cp <= 0) return;
    const cx = W * 0.095 + col * (cw + W * 0.03);
    const cy = H * 0.145 + row * (chh + H * 0.03);
    // F-13 (December 2026 review — ONE LAYOUT FOR 40 s): the ACTIVE card
    // carries a SPOTLIGHT while its sentence is live — a warm glow + an
    // 8px lift — and the landed cards settle back to a calm wash. The eye
    // always knows which control the narration owns; the 40 s grid reads
    // as four shots, not one.
    // BUG-B round 2 (December 2026 user report — the build ends at sentence
    // 4 and the last ~25s held a fully static grid; the dense sweep's
    // registry-delta gate convicted 560-568s): after the build, the
    // spotlight ROTATES — every sentence past the fourth re-visits the
    // card the narration echoes (SI % 4): the glow returns, the card lifts
    // 14px (registry-visible), the medallion's word-accent breathing
    // re-arms and its check re-punches a ring. The tail reads as a guided
    // re-walk of the checklist, not a poster.
    const revisit = SI > 3 ? (SI % 4) : -1;
    const focusK = SI === C.sent
      ? clamp01(SO / 320)
      : revisit === i ? clamp01(SO / 420) * 0.9 : 0;
    if (focusK > 0) glowBlob(ctx, cx + cw / 2, cy + chh / 2, cw * 0.72, PALETTE.gold, 0.13 * focusK);
    // BUG-B round 5 (the December panel: the tail tiles differed only in
    // caption pixels — a 14px lift is a registry event, not a VIEWED event):
    // the revisited card now visibly ANNOUNCES the re-walk — a gold border
    // sweeps the card's edge and a gold rule draws under the head row over
    // 600ms at the sentence onset. Unmistakable at feed scale.
    if (revisit === i) {
      const sweepK = clamp01((SO % 2400) / 600); // the border RE-SWEEPS on a 2.4s cycle — the event is visible at any tile sampling
      ctx.save();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.9);
      ctx.lineWidth = 3;
      const per = 2 * (cw + chh);
      const acc = per * easeOutCubic(sweepK);
      const segs: Array<[number, number]> = [
        [0, cw], [cw, cw + chh], [cw + chh, cw + chh + cw], [cw + chh + cw, per],
      ];
      let draw = acc;
      for (const [a, b] of segs) {
        if (draw <= 0) break;
        const len = Math.min(draw, b - a);
        ctx.beginPath();
        if (a < cw) { // top: left -> right
          ctx.moveTo(cx + a, cy);
          ctx.lineTo(cx + a + len, cy);
        } else if (a < cw + chh) { // right: top -> bottom
          ctx.moveTo(cx + cw, cy + (a - cw));
          ctx.lineTo(cx + cw, cy + (a - cw) + len);
        } else if (a < cw + chh + cw) { // bottom: right -> left
          ctx.moveTo(cx + cw - (a - cw - chh), cy + chh);
          ctx.lineTo(cx + cw - (a - cw - chh) - len, cy + chh);
        } else { // left: bottom -> top
          ctx.moveTo(cx, cy + chh - (a - cw - chh - cw));
          ctx.lineTo(cx, cy + chh - (a - cw - chh - cw) - len);
        }
        ctx.stroke();
        draw -= len;
      }
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + 124, cy + 66);
      ctx.lineTo(cx + 124 + (cw - 164) * easeOutCubic(clamp01((SO % 2400) / 600)), cy + 66);
      ctx.stroke();
      ctx.restore();
      // the cycle's impact ring — the event's accent, on the same 2.4s clock
      if (SO % 2400 < 40) impactRing(ctx, cx + cw / 2, cy + 33, SO % 2400, 0, 130, 1.1, PALETTE.gold);
    }
    ctx.save();
    ctx.globalAlpha = cp * (SI > C.sent && focusK === 0 ? 0.94 : 1);
    if (focusK > 0) ctx.translate(0, -14 * focusK);
    const ent = entranceOffset(cp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 44); // UP-E
    ctx.translate(ent.dx, ent.dy);
    card(ctx, cx, cy, cw, chh, { r: 16, settle: { t, landT: 120 + i * 210 } });
    // the number medallion
    // U5/AD-1 (Part 3 — the sub-sentence beat): the ACTIVE card's medallion
    // breathes on the word-accent clock (accentPulse) — the checklist
    // answers every content word between the sentence onsets.
    const waccCC = SI === C.sent && g.speaking ? accentPulse(g.beatT, g.wordTimes, g.wordTexts) : 0;
    ctx.fillStyle = rgba(PALETTE.gold, 0.16 + 0.14 * waccCC);
    ctx.beginPath();
    ctx.arc(cx + 62, cy + 62, 38 + 4 * waccCC, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.6 + 0.3 * waccCC);
    ctx.lineWidth = 2.5 + 2 * waccCC;
    ctx.stroke();
    // the checkmark — VFX-ROUND-3 / UP-A2: the green check used to stamp the
    // card's top-right corner ON the title glyphs ("PROVISIONS✓", "RE|AL"
    // — the full-frame read caught it on cards 03/04). It now stamps OVER
    // THE MEDALLION: the number fades, the check replaces it — "item
    // completed" with zero contact risk by construction, and the title
    // band owns its whole width.
    const kp = SI > C.sent ? 1 : SI === C.sent ? clamp01((SO - 1100) / 360) : 0;
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.font = `700 ${TYPE_FLOOR}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    // F-12.4 (WR-1 report — "03 READ AS 05"): the fade kept 28% of the
    // numeral under the check — the double-exposure read as a different
    // digit. The completed state owns the medallion alone: numeral fades to
    // 0, the check replaces it.
    ctx.globalAlpha = cp * (1 - kp);
    ctx.fillText(C.n, cx + 62, cy + 63);
    ctx.restore();
    if (kp > 0) {
      ctx.globalAlpha = cp * kp;
      const pop = easeOutBack(kp);
      ctx.strokeStyle = PALETTE.upVivid;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const kx = cx + 62, ky = cy + 62;
      ctx.beginPath();
      ctx.moveTo(kx - 17 * pop, ky + 3);
      ctx.lineTo(kx - 5 * pop, ky + 14 * pop);
      ctx.lineTo(kx + 19 * pop, ky - 13 * pop);
      ctx.stroke();
      ctx.globalAlpha = cp;
    }
    // the head
    // L9 FIX (visual review — 'MAKE THE BACKUP REAL' ran past the card's
    // right border, under the host's hand): the head shrink-fits the card's
    // inner width (floor 32) instead of drawing at 44px unmeasured.
    ctx.fillStyle = PALETTE.inkDeep;
    let headSz = TYPE_FLOOR;
    ctx.font = `700 ${headSz}px ${FONT_UI}`;
    while (ctx.measureText(C.head).width > cw - 124 - 26 && headSz > 32) {
      headSz -= 2;
      ctx.font = `700 ${headSz}px ${FONT_UI}`;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(C.head, cx + 124, cy + 46);
    registerText('ctl:head', cx + 124, cy + 22, Math.min(cw - 150, ctx.measureText(C.head).width), 48);
    // BUG-B round 2: the revisit's check re-punch — one ring at the
    // medallion as the rotation lands on this card
    if (revisit === i && SO < 420) {
      impactRing(ctx, cx + 62, cy + 62, SO, 0, 120, 1.0, PALETTE.gold);
    }
    // the body — F-08 FIX (VFX review: card 04's five wrapped rows ran
    // past the 240px plate — 'is not a backup.' spilled below the border):
    // the body auto-fits the card — shrink toward 28px, tighten the row
    // pitch with the size, and (only if the floor is still exceeded)
    // truncate the final row with an ellipsis. Text NEVER leaves the plate.
    // F-15/UP-4 (VFX review — the checklist 'rides the legibility floor'):
    // the body joins the must-read register — full porcelain INK at 600
    // weight, shrink floor 30 (never 28), same auto-fit law.
    ctx.fillStyle = PALETTE.ink;
    const body2 = C.body.charAt(0).toUpperCase() + C.body.slice(1);
    // VFX-ROUND-3 / UP-A2: the body band widens to the plate's full width
    // (the medallion owns only the head row now) — more characters per row
    // before any shrink, so the ellipsis amputation retires for every card.
    let bodySize = LABEL_FLOOR;
    let bodyPitch = 38;
    let bl = wrapText(ctx, body2, cw - 84, bodySize, 600);
    while ((bl.length * (bodySize + 4) > chh - 104 - 16) && bodySize > 30) {
      bodySize -= 2;
      bl = wrapText(ctx, body2, cw - 84, bodySize, 600);
    }
    bodyPitch = bodySize + 4;
    const maxRows = Math.max(2, Math.floor((chh - 104 - 16) / bodyPitch));
    if (bl.length > maxRows) {
      bl = bl.slice(0, maxRows);
      bl[bl.length - 1] = bl[bl.length - 1].replace(/[.,;:—-]*\s*$/, '…');
    }
    ctx.font = `600 ${bodySize}px ${FONT_UI}`;
    bl.forEach((ln: string, li: number) => ctx.fillText(ln, cx + 42, cy + 104 + li * bodyPitch));
    ctx.restore();
    // BUG-B round 2: the spotlight lift registers at the LIFTED position —
    // the composition registry must see the revisit's 14px move or the
    // sweep's layout-delta gate reads the tail as static.
    const liftY = cy - 14 * focusK;
    registerRect(`ctrl:${i}`, cx, liftY, cw, chh);
    ctrlRects.push({ x: cx, y: liftY, w: cw, h: chh });
  });

  // FILE NOTE (right-edge risk): 0.865W was the most exposed staging in the
  // film against the repo's own documented 0.83W comfort — 0.855W keeps the
  // pointing envelope inside the frame under every certified camera state.
  // C3.4 + U4 (market review — THE PRESENTER POINTS AT THE EMPTY GUTTER): the
  // fixed-gutter contact is DELETED; the checklist is the one staging whose
  // whole grammar is “look at each item in turn” — the hand now walks the
  // four controls in narration order (the report's own datumList example),
  // glance-leading and tap-accenting each.
  // RENDER-GATE ITERATION (frame 6066: the extreme camera stack — the full
  // 0.22 push + drift + parallax — carried the planted feet band 11px past
  // the right bound at 0.87W): the station comes in two steps to 0.85W —
  // 108px of extra right margin at the worst stack, and the datum rotation
  // still lands (the right column's edge is 76px from the station, well
  // inside the arm's true 171px span).
  // F-08 FIX round 2 (VLM re-verified: the walking hand covered the tail of
  // card 04's title — 'MAKE THE BACKUP RE|AL' — from the right-side host
  // EVERY medallion approach crossed a title or body row; a 2x2 grid under
  // a right-anchored presenter has no clean arm corridor). The hand now
  // parks at ONE safe datum — the grid's right edge strip — presenting the
  // whole checklist; the per-card landing events stay the checkmarks' own
  // pops, which never collide.
  sideHost(g, W * 0.85, {
    gesture: 'count2', seed: 33, rig: 1.45, faceDir: 'left', // UP-D
    // F-32 (December 2026 review — THE HOST ON CARD 04): the parking datum
    // sat at x=1440 — 28px INSIDE card 04's plate (854..1468): the solved
    // arm and shoulder crossed the card's text block every frame of the
    // 40s beat. The datum moves to the certified-free strip between card
    // 04's right edge and the host's station (x 1505 — 37px clear of the
    // plate, inside the arm's 171px span), so the hand PRESENTS the grid
    // without ever standing on its text.
    datum: { x: 1505, y: 260, w: 24, h: 400, hand: 'point' },
    walk: true,
    // F-CA-4 (r2 review — the 38s park): the fixed datum stays (the
    // collision law owns it), but the host's head TRACKS the ticking card
    // — the gaze walks rows 1→4 as the checklist stamps them.
    headYawChase: [-1, -1, 0.4, 0.7, 1][Math.min(4, Math.max(0, g.sentenceIndex))] ?? 0,
  });
  declareHostContact('ctrl:0', 'ctrl:1', 'ctrl:2', 'ctrl:3',
    'card@182,157', 'card@854,157', 'card@182,429', 'card@854,429'); // RENDER-GATE: ids follow the compressed grid
  registerHeroObject(g.s.sceneKey, 'control-grid', cw * 2 + W * 0.03, chh * 2 + H * 0.03, W, H);
}

// ── the exposure triage: start with the exposure ─────────────────────────────

export function exposureTriageScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'gold');
  wrKicker(ctx, 'START WITH THE EXPOSURE — NOT THE TOOL', t);

  const risks = [
    { name: 'PROFESSIONAL\nLIABILITY', icon: 'shield', tone: 'down' },
    { name: 'A GUARANTEED\nBUSINESS LOAN', icon: 'doc', tone: 'down' },
    { name: 'PROPERTY\nOWNERSHIP', icon: 'home', tone: 'gold' },
    { name: 'A SUCCESSION\nDISPUTE', icon: 'scales', tone: 'gold' },
  ];
  const rw = W * 0.165, gap = W * 0.022, x0 = W * 0.075, ry = H * 0.21, rh = H * 0.40;
  // UP-C (r2 review — living data): each risk card activates on its OWN
  // spoken subject (liability / loan / property / succession) — halo, lift
  // and a seal pulse on the icon disc; the "?" row stays the resting state.
  const spokenT = activeSentenceText(g.beat, g.sentenceIndex).toLowerCase(); // UP-C r3: window-proof
  const focusOf = (i: number) => {
    if (i === 0 && /liabilit/.test(spokenT)) return 1;
    if (i === 1 && /loan/.test(spokenT)) return 1;
    if (i === 2 && /propert/.test(spokenT)) return 1;
    if (i === 3 && /succession|dispute/.test(spokenT)) return 1;
    return 0;
  };
  risks.forEach((R, i) => {
    const rp = clamp01((t - 240 - i * 340) / 700);
    if (rp <= 0) return;
    const rx = x0 + i * (rw + gap);
    const foc = focusOf(i) ? clamp01((g.sentenceOnsetT + 160) / 320) : 0;
    ctx.save();
    ctx.globalAlpha = rp;
    const ent = entranceOffset(rp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 52); // UP-E
    ctx.translate(ent.dx, ent.dy - foc * 12);
    card(ctx, rx, ry, rw, rh, { r: 18, settle: { t, landT: 240 + i * 340 } });
    if (foc > 0) {
      // UP-C (panel verdict round 2: the halo drew UNDER the opaque card —
      // invisible): the activation now paints OVER the landed card — halo,
      // the compliance register's underline sweep under the name, and the
      // icon-disc seal ring. Readable at the feed.
      glowBlob(ctx, rx + rw / 2, ry + 120, 170, R.tone === 'down' ? PALETTE.downVivid : PALETTE.goldDisplay, foc * 0.38);
      const uw2 = (rw - 56) * easeOutCubic(clamp01((g.sentenceOnsetT - 140) / 460));
      if (uw2 > 2) {
        ctx.strokeStyle = rgba(PALETTE.gold, 0.95);
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rx + 28, ry + 214);
        ctx.lineTo(rx + 28 + uw2, ry + 214);
        ctx.stroke();
      }
    }
    // the icon disc
    const ix = rx + rw / 2, iy = ry + 86;
    if (foc > 0) impactRing(ctx, ix, iy, g.sentenceOnsetT, 0, 56, 0.9, PALETTE.gold);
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
    // the name — FILE NOTE ('BUSINESS LOAN' ~300px inside a 316.8px card):
    // the word now measures AT THE DRAW SIZE and shrink-fits the card's
    // interior (floor 30) so no metric variance can overrun the plate.
    ctx.fillStyle = PALETTE.inkDeep;
    let nmSize = TYPE_FLOOR;
    ctx.font = `700 ${nmSize}px ${FONT_UI}`;
    R.name.split('\n').forEach((ln) => {
      while (ctx.measureText(ln).width > rw - 36 && nmSize > 30) {
        nmSize -= 1;
        ctx.font = `700 ${nmSize}px ${FONT_UI}`;
      }
    });
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    R.name.split('\n').forEach((ln, li) => ctx.fillText(ln, rx + rw / 2, ry + 176 + li * 44));
    // the "?" — each risk is a question to answer (S5 fix: the reveal
    // moves to the row's own entrance cadence — the cards read finished
    // from the first glance, not icon-only for seconds)
    const qp = clamp01((t - 900 - i * 180) / 480);
    if (qp > 0) {
      ctx.globalAlpha = rp * qp;
      ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.85);
      ctx.font = `700 64px ${FONT_DISPLAY}`;
      ctx.fillText('?', rx + rw / 2, ry + rh - 60);
    }
    ctx.restore();
    registerRect(`triage:${i}`, rx, ry, rw, rh);
  });

  // the verdict — U8: 2600 -> 1400; U3c: it LANDS; U1: content band center.
  // F-19 (VFX review — the pill duplicated the caption sentence VERBATIM:
  // the VO's closing 'Different problems call for different tools.' printed
  // as both the karaoke pill AND this chip): the chip carries the same rule
  // in its own words — matched tool to problem — so the two texts
  // complement instead of echoing.
  qChip(ctx, 'MATCH THE TOOL TO THE PROBLEM', W * 0.42, 684, { tone: 'gold', align: 'center', maxW: 1000, land: { t0: 1400, t } }); // UPGRADE-C: y 640 plated 19px over cards 3/4 (they end at 658.8)

  // U-G/F-RIG-4 (r2 review — break the c4-exposure anchor run): from
  // sentence 3 the presenter hurries across to the right-hand pair —
  // a mid-run BODY event (the report's stage-crossing) that re-anchors
  // the figure at the far cards. The crossing station is keyed to the
  // sentence clock; the walk-in runway (F-DIR-4) covers the transit pose.
  // QC sweep fix (verified: the 0.90W late-sentence staging carried the
  // feet band 18px past the right frame bound at the whip's worst phase):
  // one stance at 0.845W keeps the whole band inside every camera state.
  sideHost(g, W * 0.845, {
    gesture: 'think', seed: 36, rig: 1.40, faceDir: 'left', walk: g.sentenceIndex < 3, groundY: H * 0.63, // UP-D + U-G
    // U4: the four risk cards in narration order — the hand walks the
    // triage as the sentences name the exposures.
    // SWEEP: the station widens 0.855 → 0.875W so the hip band clears card
    // 4's plate at every certified camera state; the touched plates are
    // declared contacts.
    datumList: [0, 1, 2, 3].map((i) => ({ x: x0 + i * (rw + gap), y: ry, w: rw, h: rh, hand: 'point' as const })),
    // U-G/F-RIG-4 (r2 review — break the c4-exposure anchor run): from
    // sentence 3 the presenter HURRIES across to the right-hand pair —
    // the rig's hurryWalk cadence keys the crossing (a body event mid-run
    // that reads as urgency), and the figure re-anchors at the far pair.

  });
  declareHostContact('triage:0', 'triage:1', 'triage:2', 'triage:3',
    'card@144,227', 'card@503,227', 'card@862,227', 'card@1221,227');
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
  wrKicker(ctx, 'PROTECTION IS DESIGNED — A SEQUENCE, NOT A PURCHASE', t);

  // ascending staircase of glass slabs — SWEEP/VLM re-layout (the host
  // plated the costs card's 'TRUSTEE FEES'): the staircase tightens
  // (0.14W -> 0.13W slabs, 0.010W -> 0.008W gaps) and the costs card moves
  // left/narrows so the whole run + card end left of the presenter's
  // corridor at 0.865W.
  const sw = W * 0.13, x0 = W * 0.075, baseY = H * 0.66;
  // UP-C (r2 review — the ladder that never climbs): the staircase prints
  // whole in ~3.5s then freezes. Each step now ACTIVATES on its own spoken
  // subject (identify / insure / separate / plan|succession): lift + halo +
  // the step numeral pulse — the sequence ascends as the narrator walks it.
  const spokenLad = activeSentenceText(g.beat, g.sentenceIndex).toLowerCase(); // UP-C r3: window-proof
  LADDER.forEach((L, i) => {
    const lp = clamp01((t - 260 - i * 480) / 760);
    if (lp <= 0) return;
    const lx = x0 + i * (sw + W * 0.008);
    // review fix: the steps deepen (0.24H → 0.30H base, 0.075H → 0.068H
    // rise) — every step now holds its multi-line name AND its note inside
    // the bar at the label floor
    const lh = H * 0.28 + i * H * 0.06;
    const ly = baseY - lh;
    const climb = (
      (i === 0 && /identif|liabilit/.test(spokenLad)) ||
      (i === 1 && /insur/.test(spokenLad)) ||
      (i === 2 && /separat/.test(spokenLad)) ||
      (i === 3 && /plan|succession|ownership/.test(spokenLad))
    ) ? clamp01((g.sentenceOnsetT + 160) / 320) : 0;
    ctx.save();
    ctx.globalAlpha = lp;
    const ent = entranceOffset(lp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 70); // UP-E
    ctx.translate(ent.dx, ent.dy - climb * 10);
    card(ctx, lx, ly, sw, lh, { r: 14, settle: { t, landT: 260 + i * 480 } });
    // UP-C (panel round 2 — same under-the-card bug): the climb activation
    // paints OVER the landed slab: halo + underline sweep under the name.
    if (climb > 0) {
      glowBlob(ctx, lx + sw / 2, ly + 70, 160, L.tone === 'up' ? PALETTE.upVivid : PALETTE.goldDisplay, climb * 0.36);
      const uw3 = (sw - 48) * easeOutCubic(clamp01((g.sentenceOnsetT - 140) / 460));
      if (uw3 > 2) {
        ctx.strokeStyle = rgba(PALETTE.gold, 0.95);
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lx + 24, ly + 96);
        ctx.lineTo(lx + 24 + uw3, ly + 96);
        ctx.stroke();
      }
    }
    // step number on the riser — S5 fix: Fraunces' '1' reads as a roman
    // 'I' beside 2/3/4; the numerals join the UI face (one numbering system)
    ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.85);
    ctx.font = `700 ${TYPE_FLOOR + 10}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), lx + sw / 2, ly + 44);
    // the step name — wraps to the bar's own width at the label floor
    // (S2-class fix: 'PLAN OWNERSHIP' at 38px overran the 269px bar)
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `700 ${LABEL_FLOOR}px ${FONT_UI}`;
    const stepLines = L.step.split('\n').flatMap((ln: string) => wrapText(ctx, ln, sw - 28, LABEL_FLOOR, 700));
    stepLines.forEach((ln: string, li: number) => ctx.fillText(ln, lx + sw / 2, ly + 100 + li * 40));
    // the note — label floor, full ink (S3: was 32px inkSoft); placed BELOW
    // the (possibly multi-line) name with a guaranteed gap (review fix:
    // 2-line names + bottom-anchored notes collided on the short steps)
    // L5 FIX (visual review — step 1's note ran out of its box's bottom):
    // the note shrink-fits the box (floor 26), then bottom-anchors 16px
    // above the border — the text can never leave the step again.
    ctx.fillStyle = rgba(PALETTE.ink, 0.88);
    const nameBottom = ly + 100 + stepLines.length * 40 + 22;
    let noteSize = LABEL_FLOOR;
    let nl = wrapText(ctx, L.note, sw - 32, noteSize, 600);
    const noteFits = (sz: number, rows: number) => ly + lh - 14 - sz * 0.6 - (rows - 1) * (sz + 4) >= nameBottom;
    while (!noteFits(noteSize, nl.length) && noteSize > 26) {
      noteSize -= 2;
      nl = wrapText(ctx, L.note, sw - 32, noteSize, 600);
    }
    const notePitch = noteSize + 4;
    ctx.font = `600 ${noteSize}px ${FONT_UI}`;
    const nlY0 = ly + lh - 14 - noteSize * 0.6 - (nl.length - 1) * notePitch;
    nl.forEach((ln: string, li: number) => ctx.fillText(ln, lx + sw / 2, nlY0 + li * notePitch));
    ctx.restore();
    registerRect(`ladder:${i}`, lx, ly, sw, lh);
  });
  // B-w5 (the ladder's second horizon — DELETED): the staircase baseline was
  // a 3px ink stroke at baseY = 0.66H — the exact height of wrBg's broken
  // vault hairline, drawn over the floor system B-w3 just made sole owner of
  // the ground. The two ran overlapping for ~760px of the span (x 124-883) —
  // a doubled horizon under the staircase, the same double-exposure class
  // the floor yield kills. wrBg's hairline IS the staircase's ground; the
  // redundant baseline is gone.

  // the caveat — none before the problem is defined (suppressed on the
  // costs variant: the costs card owns that band)
  if (!s.costs) {
  // SWEEP (three rounds — rail, watermark, step 4's head, exit-truck
  // left): the caveat centers at 0.33W with maxW 420 — the plate (424-844)
  // clears the watermark lockup (394), step 4 (939) and the rail's worst
  // lift, and it wraps to two rows so the copy ships verbatim.
  // F-13 FIX (VFX review — the qChip's own console warn: at maxW 420 the
  // copy amputated at 2 rows and '…DEFINED' never shipped): maxW 560 —
  // 'NONE OF THEM BEFORE THE LEGAL PROBLEM IS DEFINED' now fits 2 true rows
  // (plate 354-914, still 25px clear of step 4's 939 edge).
  qChip(ctx, 'NONE OF THEM BEFORE THE LEGAL PROBLEM IS DEFINED', W * 0.33, 204, { tone: 'down', align: 'center', maxW: 560, land: { t0: 2500, t } });
  }

  // the costs variant — one list card in the right corridor (the five
  // costs at the label floor; the old 24px chips read as filler at feed
  // scale and their 34px forms no longer fit the corridor as chips)
  if (s.costs) {
    const kpc = clamp01((t - 500) / 620);
    if (kpc > 0) {
      ctx.save();
      ctx.globalAlpha = kpc;
      const kx = W * 0.645, ky = H * 0.30, kw = 300, kh = H * 0.40;
      registerRect('ladder:costs', kx, ky, kw, kh);
      card(ctx, kx, ky, kw, kh, { r: 16 });
      ctx.fillStyle = PALETTE.down;
      let hSize = LABEL_FLOOR;
      ctx.font = `700 ${hSize}px ${FONT_UI}`;
      // F-02: the header shrink-fits the card's interior too (the old
      // 34px header ended flush against the right border).
      while (ctx.measureText('WHAT IT COSTS').width > kw - 52 && hSize > 28) {
        hSize -= 1;
        ctx.font = `700 ${hSize}px ${FONT_UI}`;
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('WHAT IT COSTS', kx + 26, ky + 40);
      ctx.strokeStyle = rgba(PALETTE.down, 0.5);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(kx + 26, ky + 66);
      ctx.lineTo(kx + kw - 26, ky + 66);
      ctx.stroke();
      const costs = ['TRUSTEE FEES', 'LEGAL REVIEW', 'TAX FILINGS', 'DISTRIBUTION RESTRICTIONS', 'INSURANCE EXCLUSIONS'];
      // F-02 FIX round 2 (measured: at 34px the 236px wrap width splits EVERY
      // label — 9 rows, last baseline 780 vs the card's 756 floor): the list
      // auto-fits like the control cards — shrink 34 → 30/28 (the qChip tier)
      // with a matching row pitch and item gap until every row sits inside
      // ky+104 … ky+kh−28. At 30px the list is 7 rows ending 672 — 84px of
      // card floor to spare.
      let cSize = LABEL_FLOOR;
      let cPitch = 38;
      let cGap = 12;
      let rowsOf: string[][] = [];
      const fitRows = (size: number): string[][] =>
        costs.map((c) => wrapText(ctx, c, kw - 48, size, 600));
      rowsOf = fitRows(cSize);
      const totalH = (rows: string[][], pitch: number, gap: number) =>
        rows.reduce((n, r) => n + r.length * pitch + gap, 0) - gap;
      while (totalH(rowsOf, cSize + 4, 12) > kh - 104 - 28 && cSize > 28) {
        cSize -= 2;
        rowsOf = fitRows(cSize);
      }
      cPitch = cSize + 4;
      cGap = 12;
      let cyy = ky + 104;
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `600 ${cSize}px ${FONT_UI}`;
      for (const rows of rowsOf) {
        for (const ln of rows) {
          ctx.fillText(ln, kx + 26, cyy);
          registerText(`ladder:cost${cyy}`, kx + 16, cyy - Math.round(cSize / 2) - 2, kw - 32, cSize + 4);
          cyy += cPitch;
        }
        cyy += cGap;
      }
      ctx.restore();
    }
  }

  // SWEEP (feet band plated the costs card by 36px): 0.865W -> 0.885W —
  // the whole corridor clears the costs card's right edge (1538) at every
  // wander state.
  declareHostContact('ladder:costs', 'card@1238,324');
  sideHost(g, W * 0.885, {
    gesture: 'heroPoint', seed: 39, rig: 1.45, faceDir: 'left',
    // U4: the four steps in narration order (identify → insure → separate
    // → plan); the costs variant appends the costs card so the hand walks
    // the whole argument.
    datumList: [
      { x: x0 + 0 * (sw + W * 0.008), y: baseY - (H * 0.30 + 0 * H * 0.068), w: sw, h: H * 0.30 + 0 * H * 0.068, hand: 'point' },
      { x: x0 + 1 * (sw + W * 0.008), y: baseY - (H * 0.30 + 1 * H * 0.068), w: sw, h: H * 0.30 + 1 * H * 0.068, hand: 'point' },
      { x: x0 + 2 * (sw + W * 0.008), y: baseY - (H * 0.30 + 2 * H * 0.068), w: sw, h: H * 0.30 + 2 * H * 0.068, hand: 'point' },
      { x: x0 + 3 * (sw + W * 0.008), y: baseY - (H * 0.30 + 3 * H * 0.068), w: sw, h: H * 0.30 + 3 * H * 0.068, hand: 'point' },
    ],
  });
  registerHeroObject(g.s.sceneKey, 'protection-ladder', sw * 4, H * 0.5, W, H);
}

// ── the bright line: legitimate planning vs defeating claims ─────────────────

export function legitLineScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'up');
  wrKicker(ctx, 'TIMING AND INTENT MATTER ENORMOUSLY', t);

  // SWEEP/EDGE: the pair shifts right (0.07/0.44W -> 0.085/0.455W) — the
  // left card crossed the frame edge under the 1.19 hero push.
  // B-w4 (the caption-clearance law, scene side): the cards shorten a step
  // (0.40H → 0.375H) and lift (0.175H → 0.165H) so the look-back band below
  // them can climb out of the 64px clearance zone (see the intent-rows note).
  const cw = W * 0.34, chh = H * 0.375, cy = H * 0.165;
  // U-7 sweep companion (the guard convicted the left card + look-back stack
  // crossing x=0 at 684-688s under the re-phased worst camera stack): the
  // pair takes the repo's own precedent one step further (0.085/0.455 →
  // 0.105/0.475W) and the look-back band follows — every left-anchored
  // element of this scene keeps ≥40px of edge margin at every camera state.
  const sides = [
    {
      x: W * 0.106, head: 'LEGITIMATE\nFUTURE-RISK PLANNING', tone: 'up',
      body: 'structures designed before a claim exists, for a defined purpose, that can be administered and disclosed',
    },
    {
      x: W * 0.455, head: 'TRANSFERS TO DEFEAT\nEXISTING CLAIMS', tone: 'down',
      body: 'moving assets after a claim has arisen — exposed to challenge under the applicable rules',
    },
  ];
  // U2: the pair is CORE staging — the staging clock gates it; the second
  // beat of the run never re-lands the two cards.
  const st = g.stageT;
  sides.forEach((S2, i) => {
    const sp = clamp01((st - 240 - i * 420) / 700);
    if (sp <= 0) return;
    ctx.save();
    ctx.globalAlpha = sp;
    ctx.translate(0, (1 - easeOutCubic(sp)) * 40);
    card(ctx, S2.x, cy, cw, chh, { r: 18, tint: S2.tone === 'up' ? PALETTE.up : PALETTE.down, settle: { t: st, landT: 240 + i * 420 } });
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
  // F3 (Part 2 — the single worst geometry defect): the divider rode
  // vx = W*0.5 = 960 while the card gap is 829.2-886.8 — an 8px gold line
  // printed straight through 'TRANSFERS TO DEFEAT' and its body column for
  // the whole 36s scene. It now centers the TRUE gap (858) and DRAWS
  // downward like every other reveal (the old code started full-height and
  // then shortened — a line that un-draws itself).
  // UPGRADE-5 (retention pacing): the divider is sentence 1's arrival.
  const dp = g.sentenceIndex >= 1 ? clamp01(g.sentenceOnsetT / 800) : 0;
  if (dp > 0) {
    const vx = 864; // the true card-gap center (cards at 0.106W and 0.455W)
    ctx.save();
    const g1 = ctx.createLinearGradient(0, cy - 30, 0, cy + chh + 30);
    g1.addColorStop(0, rgba(PALETTE.goldDisplay, 0));
    g1.addColorStop(0.5, rgba(PALETTE.goldDisplay, 0.95));
    g1.addColorStop(1, rgba(PALETTE.goldDisplay, 0));
    ctx.strokeStyle = g1;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(vx, cy - 30 + (chh + 60) * 0.06);
    ctx.lineTo(vx, cy - 30 + (chh + 60) * (0.06 + 0.88 * easeInOutSine(dp)));
    ctx.stroke();
    ctx.restore();
  }

  // S5 fix (floating timeline band): two hairline connectors drop from the
  // cards' bottoms to the look-back band — the band is tied to the content
  // it explains, not floating detached below it
  // B4/U1.5 FIX (market review — the connectors missed their own cards and
  // crossed the tick labels): the anchors are the REAL card centers
  // (0.085W + cw/2, 0.455W + cw/2 — the old W*0.07/W*0.44 sat 29px left of
  // the cards), and the drop TERMINATES 10px ABOVE the bracket line (the
  // old endpoint ran 31px BELOW it, straight through the YR tick band).
  if (s.lookback) {
    const cnp = clamp01((t - 1600) / 700);
    if (cnp > 0) {
      ctx.save();
      ctx.globalAlpha = cnp * 0.55;
      ctx.strokeStyle = PALETTE.inkFaint;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 10]);
      const bracketY = H * 0.60;
      for (const S2x of [W * 0.085 + cw / 2, W * 0.455 + cw / 2]) {
        ctx.beginPath();
        ctx.moveTo(S2x, cy + chh + 8);
        ctx.lineTo(S2x, bracketY - 10);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
  // the ten-year look-back bar
  if (s.lookback) {
    // UPGRADE-5: the ten-year look-back bar is sentence 2's arrival.
    const lb = g.sentenceIndex >= 2 ? clamp01(g.sentenceOnsetT / 900) : 0;
    if (lb > 0) {
      // L2 FINAL GEOMETRY: the bar rises to 0.55H so label, tick row and the
    // intent sentence each own a band (ticks ink 628-668, intent 690-720)
    // with the 2-row pill's clearance band (732+) still clear below.
    const by = H * 0.55, bx0 = W * 0.095, bx1 = W * 0.73;
      ctx.save();
      ctx.globalAlpha = lb;
      // the bracket — S2 fix: stops 6px short of the final tick (the
      // dashed run no longer bleeds through the 10-year marker itself)
      ctx.strokeStyle = rgba(PALETTE.down, 0.8);
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.moveTo(bx0, by);
      ctx.lineTo(bx0 + (bx1 - bx0 - 6) * easeInOutSine(lb), by);
      ctx.stroke();
      ctx.setLineDash([]);
      // the claim node
      ctx.fillStyle = PALETTE.down;
      ctx.beginPath();
      ctx.arc(bx0, by, 11, 0, Math.PI * 2);
      ctx.fill();
      // U1.5 (market review B4 — the claim label still drew in copper
      // though its own comment claimed a neutral register): the node keeps
      // the copper; the LABEL reads neutral — two ends of the bracket, two
      // registers, no third orange word between them.
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      // L2 FIX (visual review — 'A CLAIM ARISES' and the look-back label were
      // drawn on the SAME baseline and overwrote each other): the claim
      // marker moves to its own line above the timeline.
      ctx.fillText('A CLAIM ARISES', bx0 + 6, by - 78);
      // year ticks
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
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
      // U8 (December 2026 review, Part 3 — THE DRAGGED LOOK-BACK MARKER):
      // the ten-year limit is not just a terminus — a gold HANDLE rides
      // the band from the claim node to YR-10 while the look-back sentence
      // speaks (eased 1600ms), shading the challenged window behind it.
      // The presenter's near arm GRIPS the handle (the sideHost contact
      // below solves onto it) — the lawyer physically drags the statute's
      // window along the years.
      const dragP = easeInOutCubic(clamp01((t - 2200) / 1600));
      const dragX = bx0 + (bx1 - bx0 - 34) * dragP;
      if (dragP > 0 && dragP < 1) {
        // the challenged window trails the handle
        ctx.fillStyle = rgba(PALETTE.down, 0.14);
        roundRect(ctx, bx0 + 12, by - 5, dragX - bx0 - 12, 10, 5);
        ctx.fill();
        // the handle — a gold grip diamond riding the band
        ctx.save();
        ctx.translate(dragX, by);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = PALETTE.goldDisplay;
        roundRect(ctx, -11, -11, 22, 22, 4);
        ctx.fill();
        ctx.strokeStyle = rgba('#0F1B30', 0.85);
        ctx.lineWidth = 3;
        roundRect(ctx, -11, -11, 22, 22, 4);
        ctx.stroke();
        ctx.restore();
        void dragX;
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
        // U-7 (VFX review — every timeline gets termini; done for AT1,
        // replicated here): the axis closes with the gold chevron terminus
        // — the same end-mark the AT1 timeline ships. The dashed run now
        // visibly ENDS in a directed point, not an open bleed.
        ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.95);
        ctx.beginPath();
        ctx.moveTo(bx1 + 6, by - 11);
        ctx.lineTo(bx1 + 22, by);
        ctx.lineTo(bx1 + 6, by + 11);
        ctx.closePath();
        ctx.fill();
      }
      // the intent condition
      const ip = clamp01((t - 2700) / 560);
      if (ip > 0) {
        ctx.globalAlpha = lb * ip;
        ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
        ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
        ctx.textAlign = 'center';
        // UP-8: was drawn at by-44 — the SAME band as 'A CLAIM ARISES'
        // (by-34) and 'THE TEN-YEAR LOOK-BACK' (by-34): three full text
        // layers printed over each other. The intent line moves BELOW the
        // tick labels, clear of every other element — and wraps to the
        // band's usable width (S2 systemic rule).
        // B-w4 (the caption-clearance law — F14's own wall, re-tested): row 2
        // rode at 794-828, 28px INTO the widened 64px band above the 1-row
        // pill (800-864). The packed band still cannot give two 34px rows
        // drift-safe air below 770 — F14's verdict, now stricter — so the
        // condition drops to the system's own 26px wrap floor (the floor the
        // qChip/segLabel fit laws already ship for long legal copy) at a
        // 32px pitch: rows at by+56 and by+88 (bands 691-717 / 723-749)
        // clear the YR tick labels and end 51px above the zone at rest —
        // 21px clear even at the full ±30px drift. The whole look-back
        // stack lifts with it (by 0.64H → 0.60H) so the band keeps its air
        // under the shortened cards.
        const intentLines = wrapText(ctx, 'when the statutory conditions are met — including actual intent to hinder, delay or defraud a creditor', (bx1 - bx0), 30, 600).slice(0, 2);
        // L2b FIX (visual review — the YR ticks and the intent sentence were
        // drawn in the same band, garbling both): the sentence drops one full
        // tick-height below the tick row and registers as reading text.
        // iteration (the 2-row pill's clearance band starts at 732): the
        // intent row sits at by+50 — ink ends ~706, the register ends 726.
        intentLines.forEach((ln: string, li: number) => ctx.fillText(ln, (bx0 + bx1) / 2, by + 96 + li * 34));
        registerText('ll:intent', bx0, by + 78, bx1 - bx0, intentLines.length * 34 + 14);
      }
      ctx.restore();
    }
  }
  // the nuance chips — RELOCATED (two rounds): the top band belongs to the
  // room rail at the camera extremes and the look-back band is fully
  // occupied. The pair now lives INSIDE its own cards as footers — each
  // caveat annotates the side it qualifies (2-row plates, the cards'
  // interior width), thematically exact and collision-free by construction.
  if (s.nuance) {
    const np = clamp01((t - 500) / 560);
    if (np > 0) {
      ctx.save();
      ctx.globalAlpha = np;
      // UPGRADE-C: chip 1 (326..942) plated 'A CLAIM ARISES' (ends x 413)
      // by 87px and crossed the look-back bracket line — both chips shift
      // right of the claim label and clear of the bracket.
      // VERIFICATION ITERATION (render-measured): the 0.30/0.68 shift did
      // NOT clear the label — chip 1's centered box still starts at x 263
      // while 'A CLAIM ARISES' ends at 413 (~150px still plated, VLM-read:
      // "the ARISES part tucked behind the chip"), and the two full-width
      // chips cannot both sit right of the label on one line (chip 2's
      // 826px box would need center ≥ x 1512 → its right edge passes the
      // frame bound). The chips now carry the overflow law's own maxW:
      // chip 1 centers at 0.42 with maxW 500 (clears the label by >140px),
      // chip 2 at 0.72 with maxW 560 (46px inter-chip gap, 257px right
      // margin — camera-stack safe) — same qChip floor the law already
      // ships.
      // UPGRADE-5: the two verdict chips are sentences 3 and 4's arrivals.
      const chip3On = g.sentenceIndex >= 3;
      const chip4On = g.sentenceIndex >= 4;
      if (chip3On) qChip(ctx, 'NOT AUTOMATICALLY INVALID', sides[0].x + 34, 500, { tone: 'up', maxW: cw - 68, land: { t0: g.sentenceIndex === 3 ? g.sentenceOnsetT : 0, t } });
      if (chip4On) qChip(ctx, 'NOT AUTOMATICALLY SAFE AT YEAR TEN', sides[1].x + 34, 500, { tone: 'down', maxW: cw - 68, land: { t0: g.sentenceIndex === 4 ? g.sentenceOnsetT : 0, t } });
      ctx.restore();
    }
  }

  // S2 fix: the tag parks below the pill (H-60, the barsCompare
  // precedent) — the side host's hip band plated the wide 812-band tag
  // (guard-caught once the sustained-push chrome exemption narrowed).
  sourceTag(ctx, W, (s as { source?: string }).source, H - 60);
  // U3 (THE SYNC RULE + MARKER CHASE): the contact target follows the
  // beat's own subject — the ten-year look-back's end — and the two side
  // cards stay the DECLARED presentation surface for the arm's span.
  // B-w7: the nuance chips declare by their FULL-copy ids (the old 14-char
  // prefix merged the pair into one registry entry); B-w4: the card id
  // re-anchors to the lifted plate (card@874,178).
  declareHostContact('line:side0', 'line:side1', 'line:side0t', 'line:side1t', 'card@874,178', 'qchip:NOT AUTOMATICALLY INVALID@500', 'qchip:NOT AUTOMATICALLY SAFE AT YEAR TEN@500');
  sideHost(g, W * 0.875, {
    gesture: 'pointL', seed: 42, rig: 1.45, faceDir: 'left',
    // U8: during the drag window the near arm solves ONTO the moving
    // handle — the arm, the head yaw and the contact shadow chase the
    // dragged marker frame by frame (the enacted look-back).
    ...((() => {
      const by0 = H * 0.60, bx00 = W * 0.095, bx10 = W * 0.73;
      const dg = easeInOutCubic(clamp01((t - 2200) / 1600));
      return dg > 0 && dg < 1
        ? { contact: { x: bx00 + (bx10 - bx00 - 34) * dg, y: by0, hand: 'fist' as const } }
        : {};
    })()),
    datum: { x: W * 0.60, y: H * 0.60 - 62, w: W * 0.12, h: 92, hand: 'point' }, // B-w4: the aim tracks the lifted look-back band
    headYawChase: -0.4, lookChase: -0.4,
  });
  registerHeroObject(g.s.sceneKey, 'bright-line', cw * 2, chh, W, H);
}

// ── the Anderson case file ───────────────────────────────────────────────────

export function caseFileScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  wrBg(g, 'down');
  wrKicker(ctx, 'THE CASE FILE', t);

  // the facts — document lines (S3/density fix: each fact wraps to the
  // folder's own width at 36px with measured leading — no overrun past
  // the folder's right edge, no dense single-line wall)
  // F-20 companion: hoisted to scene scope — the caption-dedup declaration
  // below the folder block consumes the same list the folder renders.
  const facts: Array<[string, string]> = [
    ['the trust was created BEFORE the telemarketing scheme', 'up'],
    ['a U.S. court ordered repatriation of the assets', 'gold'],
    ['the settlors: the structure made compliance "impossible"', 'down'],
    ['the Ninth Circuit AFFIRMED the civil-contempt finding', 'down'],
  ];
  // the folder
  const fx = W * 0.09, fy = H * 0.185, fw = W * 0.44, fh = H * 0.52;
  const fp = clamp01((t - 200) / 700);
  if (fp > 0) {
    ctx.save();
    ctx.globalAlpha = fp;
    const ent = entranceOffset(fp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 50); // UP-E
    ctx.translate(ent.dx, ent.dy);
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
    // UPGRADE-C: the 40px title measured 664px inside a 624.8px tab — it
    // overhung the folder's own header plate. Shrink-to-fit (floor 28).
    let tabSize = TYPE_FLOOR;
    ctx.font = `700 ${tabSize}px ${FONT_UI}`;
    while (ctx.measureText('FTC v. AFFORDABLE MEDIA, LLC').width > fw - 220 - 66 - 24 && tabSize > 28) {
      tabSize -= 1;
      ctx.font = `700 ${tabSize}px ${FONT_UI}`;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('FTC v. AFFORDABLE MEDIA, LLC', fx + 66, fy);
    // the citation line
    ctx.fillStyle = '#1F2A40';
    ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
    ctx.fillText('179 F.3d 1228 \u00b7 NINTH CIRCUIT \u00b7 1999', fx + 40, fy + 64);
    let factY = fy + 128;
    // UP-A1 (R2 premium review — fact 3 plated the caption pill for ~24s,
    // the guard's own fatal class): the fact stack now MEASURES FIRST and
    // walks a size/leading/gap ladder until the last row clears the
    // folder's own foot band (fy + fh - 130, the stamp's grazing zone) — no
    // copy length can ever push a fact row into the pill again.
    let fSize = LABEL_FLOOR + 2, fLead = 38, fGap = 36;
    ctx.font = `400 ${fSize}px ${FONT_UI}`;
    let rows = facts.map(([line]) => wrapText(ctx, String(line).toUpperCase(), fw - 180, fSize, 400));
    const stackH = (rws: string[][]) => rws.reduce((a: number, r: string[]) => a + r.length * fLead + fGap, 0);
    while (stackH(rows) > fh - 128 - 96 && fSize > 30) {
      fSize -= 2; fLead = Math.max(30, fLead - 2); fGap = Math.max(20, fGap - 4);
      ctx.font = `400 ${fSize}px ${FONT_UI}`;
      rows = facts.map(([line]) => wrapText(ctx, String(line).toUpperCase(), fw - 180, fSize, 400));
    }
    rows.forEach((fl: string[], i: number) => {
      // UPGRADE-5 (retention pacing — the case file held 32s after 2.5s):
      // each fact lands on its own sentence (s0/s1 facts 1-2, s2/s3 3-4).
      const sentGate = Math.min(3, i);
      const lp = g.sentenceIndex >= sentGate ? clamp01((g.sentenceIndex === sentGate ? g.sentenceOnsetT : 400) / 560) : 0;
      if (lp <= 0) { factY += fl.length * fLead + fGap; return; }
      ctx.globalAlpha = fp * lp;
      // the fact marker
      ctx.fillStyle = facts[i][1] === 'up' ? PALETTE.up : facts[i][1] === 'gold' ? PALETTE.gold : PALETTE.down;
      const markY = factY + (fl.length - 1) * (fLead / 2);
      ctx.beginPath();
      ctx.arc(fx + 54, markY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#26324B';
      ctx.font = `400 ${fSize}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      // UP-C (r2 review — the fact walk): each fact row lifts + glows on
      // ITS OWN spoken subject (trust / repatriation / settlors / circuit)
      // while the active row's marker pulses — the file reads as it is
      // narrated, the report's fact-walk pattern.
      const spokenF = activeSentenceText(g.beat, g.sentenceIndex).toLowerCase(); // UP-C r3: window-proof
      const kwMatch =
        (i === 0 && /created|before/.test(spokenF)) ||
        (i === 1 && /repatriation|ordered/.test(spokenF)) ||
        (i === 2 && /impossible|settlor/.test(spokenF)) ||
        (i === 3 && /ninth|affirmed|civil/.test(spokenF));
      // BUG-B round 2 (December 2026 user report — the file held static
      // between keyword sentences; the dense sweep convicted 696-704s):
      // when no keyword matches, the walk ROTATES — the fact the sentence
      // index owns re-focuses with a 16px lift (registry-visible) and a
      // marker ring, so the file is walked by every sentence, keyword or
      // not.
      const revisitF = !kwMatch && g.sentenceIndex >= 1 && (g.sentenceIndex % 4) === i
        ? clamp01((g.sentenceOnsetT + 160) / 420) * 0.85 : 0;
      const factFoc = kwMatch ? clamp01((g.sentenceOnsetT + 160) / 320) : revisitF;
      const factLift = factFoc * 16;
      fl.forEach((ln: string, li: number) => ctx.fillText(ln, fx + 78, factY + li * fLead - factFoc * 6));
      if (factFoc > 0) {
        glowBlob(ctx, fx + 54, factY + (fl.length - 1) * fLead / 2, 70, PALETTE.goldDisplay, factFoc * 0.22);
        ctx.fillStyle = facts[i][1] === 'up' ? PALETTE.up : facts[i][1] === 'gold' ? PALETTE.gold : PALETTE.down;
        ctx.beginPath();
        ctx.arc(fx + 54, factY + (fl.length - 1) * fLead / 2, 6 + 3 * factFoc, 0, Math.PI * 2);
        ctx.fill();
      }
      if (revisitF > 0 && g.sentenceOnsetT < 300) {
        impactRing(ctx, fx + 54, factY + (fl.length - 1) * fLead / 2, g.sentenceOnsetT, 0, 110, 1.0, PALETTE.gold);
      }
      registerText(`case:fact${i}`, fx + 40, factY - 22 - factLift, fw - 80, fl.length * fLead + 8);
      factY += fl.length * fLead + fGap;
    });
    ctx.restore();
    registerRect('case:folder', fx, fy - 26, fw, fh + 26);
  }

  // F-20 companion (VFX review — the caption repeats the folder's own
  // fact row verbatim): the scene DECLARES its on-screen reading text into
  // the caption-dedup registry (the machinery host/bigText scenes already
  // run) — any karaoke window whose words are already on the folder stands
  // down instead of printing the same sentence twice in one frame.
  declareOnScreenHeadline([
    ...facts.map(([line]) => String(line).toUpperCase()),
    'THE OFFSHORE LOCATION DID NOT REMOVE THE COURT\u2019S POWER OVER THE PEOPLE',
  ].join(' '));

  // the verdict — the offshore location did not remove the court's power
  // S2 fix: the stamp parked at W*0.72 — its plate ran past the folder's
  // right edge and near the frame edge. It now centers on the folder
  // itself (fully inside), with a tamed pop so it can never clip on the
  // entry scale.
// U8: 3200 -> 2000. FLAW FIX ("the verdict stamp renders at a .55
  // alpha — lands as a watermark rather than a hit") + the independent
  // review's iterations: the stamp is the COMPACT corner stamp on the
  // folder's bottom edge — 26px lines on an 84px plate, fully OPAQUE
  // (nothing ghosts through a stamp), landing with the U4 STRIKE
  // (wind-up dip, one-frame blow-out on the t=2000 land the shake and
  // ring key to). Its top edge only grazes the last fact's descender
  // band — the verdict reads as stamped OVER the file, a hit.
  // F-20 (VFX review — the banner OCCLUDES the presenter under the pushed
  // camera): at vx 1250 the plate's right edge (1570) entered the host's
  // torso column at the breathing zoom's ~1.15 end state and read as a
  // banner impaling the figure; the tail glyphs also clipped the frame's
  // right edge. The stamp centers at vx 1150 — its edge clears the host's
  // corridor by ≥80px at every certified camera state, and the whole
  // plate stays inside the frame; it still stamps the folder's own lower
  // right field (the B7 right-column reserve keeps the fact rows clear).
  const vp = clamp01((t - 2000) / 640);
  if (vp > 0) {
    ctx.save();
    ctx.globalAlpha = vp;
    // BUG-C (December 2026 user report — TEXT ON TEXT): the stamp sat at
    // vy 470 — INSIDE the fact stack's band, its opaque cream plate
    // erasing a full fact row ("the settlors: made compliance…") behind
    // it. The stamp now lands in the folder's own reserved foot band
    // (vy 688 — plate 644-732, below the fact ladder's cleared bound,
    // above the 64px caption-clearance band at 736) and centers ON the
    // file (vx 860) instead of straddling toward the host corridor.
    // L18 FIX (visual review — the stamp's 807px plate ran 246px past the
    // folder's right edge): the stamp centres on the folder's measured
    // centre (595), so the plate sits inside the paper at every punch.
    const vx = 596, vy = 688;
    ctx.translate(vx, vy);
    ctx.rotate(-0.05);
    // UPGRADE-5: the copper verdict stamp is the LAST sentence's arrival —
    // the payoff lands when the voice reads it, not 2s into a 32s hold.
    const strike = strikeScale(g.sentenceIndex >= 4 ? g.sentenceOnsetT : -1, 260);
    const k = (1 + (1 - easeOutBack(vp)) * 0.22) * (1 + strike.recoil * 1.4 + strike.impact * 1.2);
    ctx.scale(k, k);
    // B7 FIX (market review — the verdict stamp at 24px copper was 2.57:1
    // on cream, BELOW the 3:1 large-text floor and the least readable text
    // in the film): the punchline joins the 34px tier in a darkened copper
    // (#A34A1E — 4.3:1 on the cream plate), so the verdict READS as the
    // payoff it is at full size and at the 320px feed.
    ctx.font = `700 34px ${FONT_DISPLAY}`;
    const lines = ['THE OFFSHORE LOCATION DID NOT REMOVE', 'THE COURT\u2019S POWER OVER THE PEOPLE'];
    const wMax = Math.max(...lines.map((l) => ctx.measureText(l).width));
    ctx.fillStyle = 'rgba(242,236,221,1)';
    roundRect(ctx, -wMax / 2 - 20, -44, wMax + 40, 88, 10);
    ctx.fill();
    ctx.strokeStyle = '#A34A1E';
    ctx.lineWidth = 4.5;
    roundRect(ctx, -wMax / 2 - 20, -44, wMax + 40, 88, 10);
    ctx.stroke();
    ctx.fillStyle = '#A34A1E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, li) => ctx.fillText(l, 0, -17 + li * 38));
    ctx.restore();
    registerRect('case:stamp', vx - wMax / 2 - 20, vy - 44, wMax + 40, 88);
    registerTextContrast('case:stampT', vx - wMax / 2 - 20, vy - 44, wMax + 40, 88, '#A34A1E', '#E9E2CE');
    if (t > 2000 && t < 2280) microShake(t, 2000, 10);
    impactRing(ctx, vx, vy, t, 2000, 170, 1.4, PALETTE.down);
  }

    // B-w4 companion (the tag in the host corridor): the 812 band put this
    // long source plate (1313px on the Anderson strings) INSIDE the caption
    // band — the folder's camera-pushed bottom and the host's own hip band
    // plated it 16-18px at the sweep's worst states. The tag joins the
    // barsCompare precedent (H-60): the theme's own sanctioned gap BELOW the
    // pill (plate 993-1033) — clear of the pill (952), the folder, the host
    // and the progress bar at every certified camera state.
  sourceTag(ctx, W, (s as { source?: string }).source, H - 60);
  // U3: the stamp plate beside the folder is the presenter's DECLARED
  // presentation target (the arm spans onto the verdict it presents).
  declareHostContact('case:stamp');
  // SWEEP: the stamp's TEXT rect joins the declared surface — the presenter
  // presents the verdict plate beside the folder; his pointing hand spans
  // onto it by design.
  declareHostContact('case:stampT');
  sideHost(g, W * 0.855, {
    gesture: 'serious', seed: 45, rig: 1.45, faceDir: 'left',
    // F-25 (December 2026 review — THE PROP LEDGER PUT TO WORK): the
    // case-file presenter carries the document the scene is about — the
    // held-paper verb (ledger-routed, drawn at the near hand with its gold
    // seal band).
    prop: resolveProp('caseFile', 'holdCard', true) ? 'holdCard' : undefined,
    // B7 companion (the old datum rect sat ~20px off the folder): the host
    // presents the FILE ITSELF — the folder's near edge, inside reach — and
    // the verdict stamp stays the declared presentation surface below it.
    datum: { x: fx, y: fy, w: fw, h: fh, hand: 'point' },
  });
  registerHeroObject(g.s.sceneKey, 'case-file', fw, fh, W, H);
}

// ── counsel's two answers ────────────────────────────────────────────────────

export function counselQuestionsScene(g: SceneCtx): void {
  const { ctx, W, H, t } = g;
  wrBg(g, 'gold');
  // F-30 (VFX review — the kicker rode the logo's own optical line with a
  // ~38px gap and read cramped against the lockup): this scene's kicker
  // drops to its own register (y 110) — a second line under the brand, the
  // same register compliance uses, clear of the watermark band entirely.
  wrKicker(ctx, 'ASK COUNSEL FOR TWO ANSWERS — IN WRITING', t, 110);
  // F-30 companion: the letters lift 0.20H → 0.185H — 21px of designed air
  // between their bottom (675) and the ledger panel (696) at every camera
  // state, killing the card-under-the-pill graze the review logged.
  const lyBase = H * 0.185;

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
    const ly = lyBase, lh = H * 0.44;
    ctx.save();
    ctx.globalAlpha = lp;
    const ent = entranceOffset(lp, hashStr(String((g.beat?.scene as { sceneKey?: string })?.sceneKey ?? 's')), 56); // UP-E
    ctx.translate(ent.dx, ent.dy);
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
    // S5 fix ("ruled blank lines read as a broken card"): the letter's own
    // note rides ON the top rule as its one-line body — a SHORT letter,
    // not a blank form; two rules only, and the signature closes it.
    // L7 FIX (visual review — 'OFTEN THE MORE VALUABLE ANSWER' ran 111px
    // past the letter's right edge, under the host's hand): the note
    // shrink-fits the letter's own width (floor 30) and registers.
    ctx.fillStyle = L.tone === 'gold' ? PALETTE.goldDeep : '#33415C';
    let noteSz = LABEL_FLOOR;
    ctx.font = `600 ${noteSz}px ${FONT_UI}`;
    while (ctx.measureText(String(L.note).toUpperCase()).width > L.w - 68 && noteSz > 30) {
      noteSz -= 2;
      ctx.font = `600 ${noteSz}px ${FONT_UI}`;
    }
    ctx.fillText(String(L.note).toUpperCase(), lx + 34, ly + 238);
    registerText('cq:note', lx + 34, ly + 216, Math.min(L.w - 68, ctx.measureText(String(L.note).toUpperCase()).width), 44);
    // F-30 (VFX review — "cards' bodies mostly empty, read as
    // placeholders"): the two blank ruled lines are gone — the letter's
    // typed body is the QUESTION ITSELF in the VO's own words (the request
    // counsel is asked to answer in writing), set as typed rows at the
    // document register, closed by the letter's own format rule. A real
    // request on paper, never an empty form.
    const Q = [
      'What is this structure intended to protect against?',
      'What will it not protect against?',
    ];
    // AR-1 (Part 2 §2.2 — THE PHONE-GATE BODY): the typed question body
    // rises to the 46px READ register in full ink — the request the letter
    // exists to make survives the 320px twin.
    ctx.fillStyle = '#1F2A40';
    ctx.font = `600 46px ${FONT_UI}`;
    const typed = wrapText(ctx, Q[i], L.w - 68, 46, 600);
    typed.slice(0, 2).forEach((ln: string, li: number) => ctx.fillText(ln, lx + 34, ly + 292 + li * 46));
    ctx.strokeStyle = rgba('#8C8474', 0.35);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lx + 34, ly + 336);
    ctx.lineTo(lx + L.w - 34, ly + 336);
    ctx.stroke();
    // the signature — C4.2 FIX (market review — the bezier squiggle read as
    // “unfinished placeholder” on the letters AND the report's own panel):
    // the closing is an AUTHORED block — a small circular initial-seal (the
    // same R monogram the gold seal carries) above a typed rule + 'COUNSEL'
    // credit. Reads as a finished legal document, not a scribble.
    {
      const sigx = lx + L.w - 132, sigy = ly + lh - 78;
      ctx.strokeStyle = '#3E4E70';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sigx, sigy, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sigx - 7, sigy - 13);
      ctx.lineTo(sigx - 7, sigy + 13);
      ctx.moveTo(sigx - 7, sigy - 13);
      ctx.quadraticCurveTo(sigx + 13, sigy - 11, sigx + 8, sigy - 1);
      ctx.quadraticCurveTo(sigx + 11, sigy + 7, sigx - 7, sigy + 4);
      ctx.moveTo(sigx - 7, sigy + 4);
      ctx.lineTo(sigx + 10, sigy + 13);
      ctx.stroke();
      ctx.strokeStyle = rgba('#8C8474', 0.55);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lx + 34, sigy + 30);
      ctx.lineTo(lx + L.w - 34, sigy + 30);
      ctx.stroke();
      ctx.fillStyle = '#51617A';
      ctx.font = `600 ${READ_FLOOR}px ${FONT_UI}`; // F-27/U4: was 24 — under the phone floor
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('COUNSEL — IN WRITING', lx + L.w - 34, sigy + 56);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
    }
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
    // UP-C (r2 review — living data): the letter the narrator describes
    // lifts + halos on its own sentence ('protect against' vs 'will not').
    const spokenL = activeSentenceText(g.beat, g.sentenceIndex).toLowerCase(); // UP-C r3: window-proof
    const letterFoc = (
      (i === 0 && /protect|intended/.test(spokenL)) ||
      (i === 1 && /will not|more valuable/.test(spokenL))
    ) ? clamp01((g.sentenceOnsetT + 160) / 320) : 0;
    if (letterFoc > 0) {
      ctx.save();
      ctx.globalAlpha = letterFoc;
      glowBlob(ctx, lx + L.w / 2, ly + lh / 2, L.w * 0.62, PALETTE.goldDisplay, 0.16);
      ctx.restore();
    }
    registerRect(`counsel:letter${i}`, lx, ly, L.w, lh);
  });

  // C4.5 FIX (market review — “large dead space bottom-left below card A”):
  // the lower-left band carries a compact LEDGER panel — the beat's own
  // instruction made visible (both answers filed with the structure's
  // papers), in the film's navy-glass material. SWEEP: the panel parks at
  // 0.64H with a 74px plate — clear of the letters (bottom 691) and 30px
  // clear of the 1-row caption band (800) at every certified camera state.
  {
    const lp2 = clamp01((t - 1400) / 620);
    if (lp2 > 0) {
      const px2 = W * 0.07, py2 = H * 0.645;
      ctx.save();
      ctx.globalAlpha = lp2;
      registerRect('counsel:ledger', px2, py2, W * 0.33, 74);
      ctx.fillStyle = rgba('#1B2A45', 0.92);
      roundRect(ctx, px2, py2, W * 0.33, 74, 14);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.4);
      ctx.lineWidth = 2;
      roundRect(ctx, px2, py2, W * 0.33, 74, 14);
      ctx.stroke();
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.beginPath();
      ctx.arc(px2 + 36, py2 + 26, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('BOTH ANSWERS — FILED IN WRITING', px2 + 58, py2 + 26);
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.95);
      ctx.font = `400 ${LABEL_FLOOR}px ${FONT_UI}`;
      ctx.fillText('kept with the structure\u2019s papers, not in an email thread', px2 + 58, py2 + 58);
      ctx.restore();
    }
  }

  sideHost(g, W * 0.878, {
    gesture: 'count3', seed: 48, rig: 1.38, faceDir: 'left', // UP-D
    // F-25: counsel's presenter holds the request letter (ledger-routed).
    prop: resolveProp('counselQuestions', 'holdCard', true) ? 'holdCard' : undefined,
    // C4.5 FIX (the old datum spanned BOTH letters — the presenter's
    // fingertip landed ON card B's border and z-fought it): the hand walks
    // the two letters in narration order, touching each one's near edge on
    // its own sentence. SWEEP: the station widens 0.86 → 0.885W so the hip
    // band clears card B's right edge; the touched letters are declared.
    datumList: [
      { x: W * 0.07, y: H * 0.20, w: W * 0.33, h: H * 0.44, hand: 'point' },
      { x: W * 0.425, y: H * 0.20, w: W * 0.375, h: H * 0.44, hand: 'point' },
    ],
  });
  declareHostContact('counsel:letter0', 'counsel:letter1', 'counsel:ledger');
  registerHeroObject(g.s.sceneKey, 'two-letters', W * 0.87, H * 0.44, W, H);
}
