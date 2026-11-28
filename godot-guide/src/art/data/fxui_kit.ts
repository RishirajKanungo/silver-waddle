// Shared drawing helpers for the effects, interface, icon and logo art (fx.ts, ui.ts, fxui_*.ts).
// Pure and deterministic like lib.ts; this module exports no ART, so the exporter skips it.
import { C, R5, Img, bayer, ellipse, line, poly, type Ramp } from './lib';

export const WHITE = C.white;
/** cool white for ice, crystal and steel highlights */
export const COOL = R5.ash[4];
export const INK = C.ink2;

/**
 * A radial glow: `ramp` runs from the outer edge (index 0) to the core (last index). `soft` (0..1)
 * thins the outermost band with an ordered dither so the edge fades to transparent.
 */
export function glow(img: Img, cx: number, cy: number, r: number, ramp: readonly number[], opts: { soft?: number; sy?: number; cover?: number } = {}) {
  const sy = opts.sy ?? 1;
  const n = ramp.length;
  for (let y = Math.floor(cy - r * sy - 1); y <= Math.ceil(cy + r * sy + 1); y++)
    for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
      const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) / sy) / r;
      if (d > 1) continue;
      let k = Math.min(n - 1, Math.floor((1 - d) * n));
      if (opts.cover !== undefined && bayer(x, y) > opts.cover) continue;
      if (k === 0 && opts.soft && bayer(x, y) < opts.soft) continue;
      img.set(x, y, ramp[Math.max(0, k)]);
    }
  return img;
}

/** A plus-shaped twinkle with arms of length `len`; the tips use `rim`. Diagonal dots when big. */
export function twinkle(img: Img, x: number, y: number, len: number, core: number, mid: number, rim: number = mid) {
  img.set(x, y, core);
  for (let k = 1; k <= len; k++) {
    const c = k === len ? rim : k === 1 ? core : mid;
    img.set(x + k, y, c);
    img.set(x - k, y, c);
    img.set(x, y + k, c);
    img.set(x, y - k, c);
  }
  if (len >= 3) for (const [dx, dy] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) img.set(x + dx, y + dy, mid);
}

/** An eight-ray burst: long orthogonal rays, shorter diagonals. */
export function burst(img: Img, x: number, y: number, len: number, core: number, mid: number, rim: number) {
  for (let k = 0; k <= len; k++) {
    const c = k <= len * 0.35 ? core : k < len ? mid : rim;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) img.set(x + dx * k, y + dy * k, c);
  }
  const dl = Math.max(1, Math.round(len * 0.55));
  for (let k = 1; k <= dl; k++) {
    const c = k < dl ? mid : rim;
    for (const [dx, dy] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) img.set(x + dx * k, y + dy * k, c);
  }
}

/** A thin ellipse ring (sy squashes it into a ground ring); `col(a)` picks the colour by angle. */
export function oval(img: Img, cx: number, cy: number, rx: number, ry: number, col: (a: number, x: number, y: number) => number, step = 0.03) {
  for (let a = 0; a < Math.PI * 2; a += step) {
    const x = Math.round(cx + Math.cos(a) * rx - 0.5), y = Math.round(cy + Math.sin(a) * ry - 0.5);
    const c = col(a, x, y);
    if (c) img.set(x, y, c);
  }
}

/**
 * A faceted crystal: a polygon split by a ridge line from `top` to `bottom`; the lit (left) facet uses
 * the bright end of the ramp, the shadow facet the dark end. The ridge gets a white glint.
 */
export function crystal(img: Img, pts: [number, number][], top: [number, number], bottom: [number, number], ramp: readonly number[], glint: number = WHITE) {
  const [tx, ty] = top, [bx, by] = bottom;
  poly(img, pts, (x, y) => {
    const side = (bx - tx) * (y + 0.5 - ty) - (by - ty) * (x + 0.5 - tx);
    const t = (y + 0.5 - ty) / Math.max(1, by - ty);
    if (side > 0) return t < 0.45 ? ramp[3] : ramp[2]; // lit facet (left)
    return t < 0.3 ? ramp[2] : ramp[1];
  });
  line(img, tx, ty, Math.round(tx + (bx - tx) * 0.55), Math.round(ty + (by - ty) * 0.55), glint);
  return img;
}

/** A dithered, lit cloud puff (dust and smoke). `ramp` is dark -> light, at least 3 entries. */
export function puff(img: Img, cx: number, cy: number, r: number, cover: number, ramp: readonly number[]) {
  ellipse(img, cx, cy, r, r * 0.85, (x, y) => {
    if (cover < 1 && bayer(x, y) > cover) return 0;
    const lx = (x + 0.5 - cx) / r, ly = (y + 0.5 - cy) / (r * 0.85);
    const v = 0.55 - (lx * 0.6 + ly * 0.8) * 0.5;
    const k = Math.max(0, Math.min(ramp.length - 1, Math.floor(v * ramp.length)));
    return ramp[k];
  });
}

/** 1-px outline around everything already drawn, in one colour (only where transparent). */
export function rim(img: Img, color: number, diagonal = false): Img {
  const o = img.clone();
  const nb = diagonal ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      if (img.get(x, y)) continue;
      if (nb.some(([dx, dy]) => img.get(x + dx, y + dy))) o.set(x, y, color);
    }
  return o;
}

/** Drop pixels by ordered dither (fade-out); keeps pixels whose colour is in `keep`. */
export function thin(img: Img, cover: number, keep: number[] = []) {
  const k = new Set(keep);
  return img.map((c, x, y) => (k.has(c) || bayer(x, y) <= cover ? c : 0));
}

export type { Ramp };
