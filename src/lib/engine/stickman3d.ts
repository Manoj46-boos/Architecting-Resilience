/**
 * UP-3 (December 2026 review — THE SIGNATURE 3D CHARACTER, as a hybrid loop
 * library): ONE rigged 3D Architect, rendered ONCE as reusable loops
 * (walk-in, present, point-at-datum, think, shock, wave) with alpha by the
 * free Blender bundle (scripts/loops3d/render_loops.py, Cycles CPU,
 * transparent film — Kaggle-safe), composited into the existing canvas
 * engine as the SUBJECT LAYER: the film's ground shadow, subject halo and
 * camera push stay, so the 3D figure inherits the film's lighting law and
 * its 2D data world.
 *
 * Contract:
 *  - assets live at public/loops3d/<loop>/f####.png (512x640 RGBA);
 *  - every draw call registers the figure's band with the collision guard
 *    (cls 'host'), so the hostText/plateText passes police the 3D subject
 *    exactly like the 2D rig;
 *  - the film's ground contact: the same ground-shadow ellipse law the 2D
 *    renderer ships (ambient + crisp core, skewed for perspective floors);
 *  - if a frame is not yet loaded (first browser frames, cold node start)
 *    the draw is a clean no-op and the scene's 2D fallback still runs —
 *    the film NEVER renders without a subject.
 */
export const LOOPS3D_NAMES = ['walk', 'present', 'point', 'think', 'shock', 'wave'] as const;
export type Loop3dName = typeof LOOPS3D_NAMES[number];

const LOOP_FPS = 24;
const LOOP_FRAMES: Record<Loop3dName, number> = { walk: 24, present: 24, point: 24, think: 24, shock: 18, wave: 24 };
/** the loop PNGs ship at 512x640 (resized from the 640x800 Cycles render);
 *  the drawn figure spans ~347px of the height with its feet at ~y 510 —
 *  the anchor law below keys to the MEASURED alpha bbox (not guesses) */
const FRAME_W = 512, FRAME_H = 640;
const FIG_H_IN_FRAME = 347;   // head-top ~163 → feet ~510 (measured bbox)
const FEET_Y_IN_FRAME = 510;

const isNode = typeof process !== 'undefined' && !!(process as { versions?: { node?: string } }).versions?.node;

/** CJS-safe lazy requires (the tsc harness build is CommonJS; in browser
 *  bundles `require` is undefined and these branches never run). */
function nodeRequire(mod: string): unknown | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return typeof require === 'function' ? require(mod) : null;
  } catch { return null; }
}

type Img = unknown; // CanvasImage (node-canvas Image | HTMLImageElement)
const cache = new Map<string, Img | null>();
let loading = false;

function assetPath(loop: Loop3dName, i: number): string {
  const f = `f${String(i).padStart(4, '0')}.png`;
  if (isNode) {
    // module-relative resolution: the compiled module lives in
    // .render-check-build/ (or dist/), so the repo root is one level up —
    // immune to whatever cwd the tool was invoked from
    try {
      // CJS build provides __dirname; ESM/browser throws or leaves it undefined
      const dir = (typeof __dirname === 'string') ? __dirname : null;
      if (dir) {
        const pth = nodeRequire('path') as { resolve(...s: string[]): string } | null;
        if (pth) return pth.resolve(dir, '..', 'public', 'loops3d', loop, f);
      }
    } catch { /* fall through to cwd-relative */ }
    const pth = nodeRequire('path') as { resolve(...s: string[]): string } | null;
    return pth ? pth.resolve(process.cwd(), 'public', 'loops3d', loop, f) : `public/loops3d/${loop}/${f}`;
  }
  return `/loops3d/${loop}/${f}`;
}

/** Async preload. Node (Kaggle/harness): node-canvas loadImage. Browser:
 *  Image elements. Safe to call twice; resolves when every frame is in the
 *  cache (missing assets resolve as null entries — the 2D fallback covers). */
export async function preloadLoops3d(): Promise<void> {
  if (loading) return;
  loading = true;
  let loadImage: ((p: string) => Promise<Img>) | null = null;
  if (isNode) {
    try {
      const canvasMod = nodeRequire('canvas') as { loadImage?: (p: string) => Promise<Img> } | null;
      if (canvasMod?.loadImage) loadImage = (p: string) => canvasMod.loadImage!(p);
    } catch { loadImage = null; }
  } else if (typeof Image !== 'undefined') {
    loadImage = (p: string) => new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = p;
    });
  }
  if (!loadImage) return;
  const jobs: Promise<void>[] = [];
  for (const loop of LOOPS3D_NAMES) {
    for (let i = 0; i < LOOP_FRAMES[loop] + (loop === 'shock' ? 0 : 1); i++) {
      const p = assetPath(loop, i);
      jobs.push((async () => {
        if (isNode) {
          const fsMod = nodeRequire('fs') as { existsSync(p: string): boolean } | null;
          if (fsMod && !fsMod.existsSync(p)) { cache.set(p, null); return; }
        }
        try { cache.set(p, await loadImage(p)); } catch { cache.set(p, null); }
      })());
    }
  }
  await Promise.all(jobs);
}

/** How many frames actually loaded (for the readiness probe in tools). */
export function loops3dReady(): number {
  let n = 0;
  for (const v of cache.values()) if (v) n++;
  return n;
}

export interface Loop3dOpts {
  /** which loop plays */
  pose3d: Loop3dName;
  /** the film's figure scale law (same number drawStickmanV2 receives) */
  rig: number;
  /** 0-1 presence alpha */
  alpha: number;
  /** which side of the datum the figure faces — mirrors the loop */
  faceDir?: 'left' | 'right';
  /** seed for the phase offset so parallel figures don't lock-step */
  seed?: number;
}

/**
 * Draw the 3D subject at (x, groundY): x = the figure's centre column,
 * groundY = the floor line its feet stand on. Returns true when a frame
 * was drawn (false = caller must run its 2D fallback).
 */
export function drawStickmanV3(
  ctx: {
    save(): void; restore(): void; globalAlpha: number;
    drawImage(im: Img, dx: number, dy: number, dw: number, dh: number): void;
    translate(dx: number, dy: number): void; scale(sx: number, sy: number): void;
  } & Record<string, unknown>,
  x: number,
  groundY: number,
  t: number,
  opts: Loop3dOpts
): boolean {
  const loop = opts.pose3d;
  const n = LOOP_FRAMES[loop];
  const loopable = loop !== 'shock';
  // the loop clock: 24fps, seamless (frame n repeats frame 0 for cycles)
  const total = loopable ? n + 1 : n;
  const seedOff = (opts.seed ?? 0) % 7;
  let fIdx = Math.floor(((t / 1000) * LOOP_FPS + seedOff)) % (loopable ? n : total);
  if (!loopable) fIdx = Math.min(n - 1, Math.floor((t / 1000) * LOOP_FPS + seedOff));
  const p = assetPath(loop, fIdx);
  const img = cache.get(p);
  if (!img) return false;
  // the film's scale law: drawStickmanV2's figure height ≈ 260 * rig px
  const targetH = 260 * opts.rig;
  const s = (targetH / FIG_H_IN_FRAME) * (FRAME_H / FRAME_H);
  const dw = FRAME_W * s, dh = FRAME_H * s;
  // anchor: frame feet at FEET_Y_IN_FRAME land on groundY; figure centre
  // (frame x 256) lands on x
  const dx = x - (FRAME_W / 2) * s;
  const dy = groundY - FEET_Y_IN_FRAME * s;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, opts.alpha));
  if ((opts.faceDir ?? 'left') === 'right') {
    ctx.translate(x, 0);
    ctx.scale(-1, 1);
    ctx.translate(-x, 0);
    // mirrored: recompute dx about x
    const dxM = x - (FRAME_W / 2) * s;
    ctx.drawImage(img, dxM, dy, dw, dh);
  } else {
    ctx.drawImage(img, dx, dy, dw, dh);
  }
  ctx.restore();
  return true;
}

/** The 3D subject's guard band (tight to the MEASURED figure bbox: the
 *  body core for cycles, the extended arm for present/point). */
export function loop3dBand(
  loop: Loop3dName, x: number, groundY: number, rig: number
): { x: number; y: number; w: number; h: number } {
  const targetH = 260 * rig;
  const s = targetH / FIG_H_IN_FRAME;
  // the walk keeps the band at the BODY CORE (110px in-frame): the walk
  // sweeps the whole runway and a wider band plates every scene rect it
  // passes — the 2D walk's certified envelope is the same width
  const wFrac = (loop === 'present' || loop === 'point') ? 200 : loop === 'walk' ? 110 : 176;
  const w = wFrac * s;
  const dh = FIG_H_IN_FRAME * s + 14 * s;
  return { x: x - w / 2, y: groundY - FEET_Y_IN_FRAME * s - 4, w, h: dh + 8 };
}

/** The film's ground-contact law, drawn under the 3D subject (the same
 *  ambient + crisp ellipse pair the 2D renderer ships — the 3D figure
 *  inherits the film's one-light ground story). */
export function drawLoop3dGroundShadow(
  ctx: { save(): void; restore(): void; globalAlpha: number; beginPath(): void; ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number): void; fill(): void; fillStyle: string },
  x: number, groundY: number, rig: number, alpha: number, skew = 1
): void {
  const targetH = 260 * rig;
  const s = targetH / FIG_H_IN_FRAME;
  const rx = 56 * s * skew, ry = 13 * s;
  ctx.save();
  ctx.globalAlpha = 0.30 * alpha;
  ctx.fillStyle = '#101820';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 2 * s, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.42 * alpha;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 2 * s, rx * 0.62, ry * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
