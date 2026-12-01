#!/usr/bin/env node
/**
 * R4 — the font-floor lint. Wraps CanvasRenderingContext2D.font with a
 * setter that fires on every sub-floor assignment during a dev render:
 *   <26px  = ERROR  (nothing a viewer must read may ship below this)
 *   26-33px = WARN  (eyebrows/ticks only; every reading text is ≥ 34)
 * Run it inside any harness before a render-check sweep:
 *   require('./tools/font-floor-lint.cjs').install(ctx);
 * The render-check harness (tools/render-check.mjs) calls install() on
 * its canvas context; violations print with the call site that set them.
 */
'use strict';

const READ_FLOOR = 34;
const HARD_FLOOR = 26;

function install(ctx, label = 'ctx') {
  const proto = Object.getPrototypeOf(ctx);
  const realFont = Object.getOwnPropertyDescriptor(proto, 'font');
  if (!realFont || !realFont.set) {
    console.warn('[font-floor-lint] no font setter on this context — skipping');
    return;
  }
  Object.defineProperty(ctx, 'font', {
    get() { return realFont.get.call(this); },
    set(v) {
      const m = /(-?\d+(?:\.\d+)?)px/.exec(String(v));
      if (m) {
        const size = parseFloat(m[1]);
        if (size < HARD_FLOOR) {
          console.error(`[FLOOR-ERROR] ${size}px < hard floor ${HARD_FLOOR}px on ${label}: "${v}"\n    at ${new Error().stack.split('\n')[2]}`);
        } else if (size < READ_FLOOR) {
          console.warn(`[floor-warn] ${size}px (reading floor ${READ_FLOOR}px) on ${label}: "${v}"\n    at ${new Error().stack.split('\n')[2]}`);
        }
      }
      realFont.set.call(this, v);
    },
    configurable: true,
  });
  return ctx;
}

module.exports = { install, READ_FLOOR, HARD_FLOOR };
