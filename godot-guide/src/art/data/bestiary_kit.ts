// Shared helpers for the bestiary (enemies, NPCs, portraits and the golem concept sprite).
// Helper module only: it exports no ART, so the asset loader skips it.
import type { ArtModule, AssetKind, SheetDef } from '../types';
import { C, Img, R5, blit, crop, line, luma, mirrorX, outlineOf, rowSheet, toRGBA, type Ramp } from './lib';
import { sideLegs } from './rig';

export const INK = C.ink2;
export type Row = { name: string; frames: Img[]; fps: number; loop: boolean };
export type Entry = ArtModule['sheets'][number];

/** One animation per row; the sheet is rendered lazily and memoised. */
export function animSheet(id: string, kind: AssetKind, title: string, file: string, fw: number, fh: number, cols: number, make: () => Row[], extra: Partial<SheetDef>): Entry {
  const s = rowSheet(make(), cols, fw, fh);
  const def: SheetDef = { id, kind, title, file, frameW: fw, frameH: fh, cols: s.cols, rows: s.rows, anims: s.anims, ...extra };
  let cache: ReturnType<typeof toRGBA> | null = null;
  return { def, render: () => (cache ??= toRGBA(rowSheet(make(), cols, fw, fh).img)) };
}
/** A strip of still frames (portraits, concept art). */
export function stillSheet(id: string, kind: AssetKind, title: string, file: string, fw: number, fh: number, make: () => Img[], extra: Partial<SheetDef>): Entry {
  const n = make().length;
  const def: SheetDef = { id, kind, title, file, frameW: fw, frameH: fh, cols: n, rows: 1, ...extra };
  let cache: ReturnType<typeof toRGBA> | null = null;
  return {
    def,
    render: () => {
      if (cache) return cache;
      const fr = make();
      const o = new Img(fw * n, fh);
      fr.forEach((f, i) => blit(o, f, i * fw, 0));
      return (cache = toRGBA(o));
    },
  };
}

// ------------------------------------------------------------------------------------------ outlines
const DARKEST = new Set<number>([INK, C.ink, ...Object.values(R5).map((r) => r[0])]);
/** true for colours that are an outline shade (the darkest step of a ramp, or ink) */
export const isLine = (c: number) => DARKEST.has(c);

/**
 * Selective outline: transparent pixels touching the shape become the darkest shade of the neighbour's
 * ramp on the lit (top/left) side and ink2 on the shadow (bottom/right) side.
 */
export function selOut(img: Img, opts: { ignore?: number[]; inkOnly?: boolean } = {}): Img {
  const o = img.clone();
  const ign = new Set(opts.ignore ?? []);
  const op = (x: number, y: number) => {
    const c = img.get(x, y);
    return c && !ign.has(c) ? c : 0;
  };
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      if (img.px[y * img.w + x]) continue;
      const l = op(x - 1, y), u = op(x, y - 1), r = op(x + 1, y), d = op(x, y + 1);
      if (!l && !u && !r && !d) continue;
      if (l || u || opts.inkOnly) {
        o.px[y * img.w + x] = INK;
        continue;
      }
      let best = 0, bl = 1e9;
      for (const c of [r, d]) {
        if (!c) continue;
        const oc = outlineOf(c);
        if (luma(oc) < bl) {
          bl = luma(oc);
          best = oc;
        }
      }
      o.px[y * img.w + x] = best;
    }
  return o;
}
/** Plain sel-out: every touching transparent pixel gets the darkest shade of its neighbour's ramp. */
export function rampOut(img: Img, ignore: number[] = []): Img {
  const o = img.clone();
  const ign = new Set(ignore);
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      if (img.px[y * img.w + x]) continue;
      let best = 0, bl = 1e9;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const c = img.get(x + dx, y + dy);
        if (!c || ign.has(c)) continue;
        const oc = outlineOf(c);
        if (luma(oc) < bl) {
          bl = luma(oc);
          best = oc;
        }
      }
      if (best) o.px[y * img.w + x] = best;
    }
  return o;
}
/** Recolour the outer outline on the shadow side (pixels with empty space to the right or below) to ink2. */
export function inkShadowEdge(img: Img): Img {
  const o = img.clone();
  img.each((x, y, c) => {
    if (!isLine(c)) return;
    if (!img.get(x + 1, y) || !img.get(x, y + 1)) o.set(x, y, INK);
  });
  return o;
}

// ------------------------------------------------------------------------------------------ shading
/**
 * Directional form shading for a flat mask (light from the top-left): for each pixel, compare how far
 * the form extends towards the light with how far it extends away from it. Thin forms stay on the
 * base tone; the lit rim gets the light tone, the far side the shadow tone. No pillow shading: the
 * outline is drawn separately.
 */
export function formShade(mask: Img, ramp: Ramp, opts: { cap?: number; lo?: number; hi?: number; top?: number; dither?: boolean; base?: number } = {}): Img {
  const cap = opts.cap ?? 6;
  const o = new Img(mask.w, mask.h);
  const lo = opts.lo ?? -0.3, hi = opts.hi ?? 0.45, top = opts.top ?? 2;
  const base = opts.base ?? 2;
  const ray = (x: number, y: number, dx: number, dy: number) => {
    let k = 0;
    while (k < cap && mask.get(x + dx * (k + 1), y + dy * (k + 1))) k++;
    return k;
  };
  mask.each((x, y) => {
    const a = ray(x, y, -1, 0) + ray(x, y, 0, -1) + ray(x, y, -1, -1);
    const b = ray(x, y, 1, 0) + ray(x, y, 0, 1) + ray(x, y, 1, 1);
    const v = (b - a) / Math.max(1, a + b);
    let k = v > hi ? base + 1 : v < lo ? base - 1 : base;
    if (opts.dither && v > hi - 0.12 && v <= hi && (x + y) & 1) k = base + 1;
    if (opts.dither && v < lo + 0.1 && v >= lo && (x + y) & 1) k = base - 1;
    // highlight: the very top-left rim of thick forms
    if (k === base + 1 && a <= 0 && b >= top && ray(x, y, -1, 0) === 0 && ray(x, y, 0, -1) === 0) k = Math.min(ramp.length - 1, base + 2);
    o.set(x, y, ramp[Math.max(0, Math.min(ramp.length - 1, k))]);
  });
  return o;
}

/** A mask image (value 1) from a predicate over the frame. */
export function maskOf(w: number, h: number, f: (x: number, y: number) => boolean): Img {
  const m = new Img(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y)) m.px[y * w + x] = 1;
  return m;
}

/** A thick line (round brush of radius r) into a mask or image. */
export function brush(img: Img, x0: number, y0: number, x1: number, y1: number, r: number, c: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t;
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++)
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r + 0.01) img.set(x, y, c);
  }
  return img;
}

/** Bresenham line through a colour function, skipping zero. */
export const seg = line;

/** A four-point star twinkle with a coloured rim. */
export function star(img: Img, x: number, y: number, size: number, core: number, rim: number) {
  img.set(x, y, core);
  for (let k = 1; k <= size; k++) {
    const c = k === size ? rim : core;
    img.set(x + k, y, c);
    img.set(x - k, y, c);
    img.set(x, y + k, c);
    img.set(x, y - k, c);
  }
}

// ------------------------------------------------------------------------------- legs (from characters)
/** Two front-view legs from one leg grid, either lifted by dyL/dyR pixels. */
export function legsFront(leg: Img, dyL: number, dyR: number, gap = 2, w = 12) {
  const o = new Img(w, leg.h);
  const lx = Math.floor((w - (leg.w * 2 + gap)) / 2);
  blit(o, crop(leg, 0, -dyL, leg.w, leg.h), lx, 0);
  blit(o, crop(mirrorX(leg), 0, -dyR, leg.w, leg.h), lx + leg.w + gap, 0);
  return o;
}
/** front legs: stand, left lifted, right lifted, both tucked */
export const frontLegSet = (leg: Img, gap = 2, w = 12) => [legsFront(leg, 0, 0, gap, w), legsFront(leg, -1, 0, gap, w), legsFront(leg, 0, -1, gap, w), legsFront(leg, -2, -2, gap, w)];
/** side legs: stand, contact A, pass A, contact B, pass B */
export function sideLegSet(pants: Ramp, boots: Ramp, hipX = 15, hipY = 24, opts: { w?: number; bootLen?: number } = {}) {
  const H: [number, number] = [hipX, hipY];
  const S = (near: [number, number], far: [number, number], hip = H) => sideLegs(pants, boots, hip, near, far, opts);
  return [S([hipX, 29], [hipX - 1, 29]), S([hipX + 3, 29], [hipX - 3, 29]), S([hipX, 29], [hipX + 1, 28]), S([hipX - 3, 29], [hipX + 3, 29]), S([hipX + 1, 28], [hipX, 29])];
}
