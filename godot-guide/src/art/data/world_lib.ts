// Shared toolkit for the environment art (tiles.ts, town.ts, objects.ts, world_scenes.ts).
// Palette-indexed like the rest of the art. Tile textures are functions of the pixel position modulo
// 16, so neighbouring tiles meet seamlessly. Shadows in the sheets are baked (the sheets must stay
// fully opaque or fully transparent); the demo scenes darken the ground under props along its ramp.
import { Img, R5, blit, darker, lighter, hash2, tnoise, bayer } from './lib';

export const T = 16;
export const PI = Math.PI;
export type Px = (x: number, y: number) => number;
export const m16 = (v: number) => ((v % 16) + 16) % 16;
export const mod = (v: number, p: number) => ((v % p) + p) % p;

/** A 16×16 tile from a pixel function. */
export function tile(f: Px, w = T, h = T) {
  const img = new Img(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) img.set(x, y, f(x, y));
  return img;
}

// v2 ramps, short names (index 0 is the outline shade, 4 the highlight)
export const F = R5.forest, MO = R5.moss, E = R5.earth, S = R5.stone, ST = R5.steel, L = R5.leather;
export const W = R5.water, CR = R5.crystal, V = R5.violet, N = R5.navy, GD = R5.gold, TC = R5.terracotta;
export const RO = R5.rose, CM = R5.crimson, A = R5.ash, D = R5.dusk, AU = R5.auburn;
export const INK = 38;

/** A tileset sheet: 16 columns of 16×16 tiles, named by index. */
export class Sheet {
  cols = 16;
  rows: number;
  img: Img;
  tiles: Record<string, number> = {};
  constructor(rows: number, cols = 16) {
    this.rows = rows;
    this.cols = cols;
    this.img = new Img(cols * T, rows * T);
  }
  put(name: string, col: number, row: number, t: Img) {
    if (col >= this.cols || row >= this.rows) throw new Error(`tile ${name} out of range`);
    if (name && this.tiles[name] !== undefined) throw new Error(`tile ${name} placed twice`);
    blit(this.img, t, col * T, row * T);
    if (name) this.tiles[name] = row * this.cols + col;
  }
  /** a w×h block of tiles cut from a larger image, named by the grid of names given ('' skips a name) */
  block(col: number, row: number, big: Img, names: string[][]) {
    names.forEach((r, j) =>
      r.forEach((n, i) => {
        const t = new Img(T, T);
        for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) t.set(x, y, big.get(i * T + x, j * T + y));
        this.put(n, col + i, row + j, t);
      }),
    );
  }
  /** the tile at an index, or by name */
  get(k: number | string): Img {
    const i = typeof k === 'number' ? k : this.tiles[k];
    if (i === undefined) throw new Error(`no tile ${k}`);
    const t = new Img(T, T);
    const x0 = (i % this.cols) * T, y0 = Math.floor(i / this.cols) * T;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) t.set(x, y, this.img.get(x0 + x, y0 + y));
    return t;
  }
}

// ------------------------------------------------------------------------------------ shading
/** Darken one pixel n steps along its ramp (only where something is drawn). */
export function shadePx(img: Img, x: number, y: number, n = 1) {
  const c = img.get(x, y);
  if (c) img.set(x, y, darker(c, n));
}
export function lightPx(img: Img, x: number, y: number, n = 1) {
  const c = img.get(x, y);
  if (c) img.set(x, y, lighter(c, n));
}
/**
 * A soft cast shadow on whatever is already drawn: the core darkens two steps, the rim one step with
 * an ordered-dither edge, so it reads like CrossCode's semi-transparent shadows in pure palette art.
 */
export function castShadow(img: Img, cx: number, cy: number, rx: number, ry: number, strength = 1) {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
      if (d > 1) continue;
      let n = d < 0.45 ? strength + 1 : strength;
      if (d > 0.8 && bayer(x, y) < (d - 0.8) * 5) n -= 1;
      if (n > 0) shadePx(img, x, y, n);
    }
}
/** Darken a rectangle (n steps), with an optional dithered fade on the bottom rows. */
export function shadeRect(img: Img, x0: number, y0: number, w: number, h: number, n = 1, fade = 0) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++) {
      const t = fade ? (y - (y0 + h - fade)) / fade : -1;
      if (t >= 0 && bayer(x, y) < t) continue;
      shadePx(img, x, y, n);
    }
}
/** Shade every pixel of `mask` (its opaque pixels) onto `dst` at (x, y). */
export function shadeMask(dst: Img, mask: Img, x: number, y: number, n = 1) {
  mask.each((i, j) => shadePx(dst, x + i, y + j, n));
}
/** A silhouette of an image (every opaque pixel becomes 1), optionally sheared like a cast shadow. */
export function silhouette(src: Img, shear = 0, squash = 1): Img {
  const o = new Img(src.w + Math.ceil(Math.abs(shear) * src.h), src.h);
  src.each((x, y) => {
    const fromBottom = src.h - 1 - y;
    const ny = src.h - 1 - Math.round(fromBottom * squash);
    o.set(x + Math.round(fromBottom * shear), ny, 1);
  });
  return o;
}

/** Outline only the transparent pixels next to the image with the given colour per neighbour (sel-out). */
export function selOut(img: Img, pick: (c: number, dx: number, dy: number) => number): Img {
  const o = img.clone();
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      if (img.get(x, y)) continue;
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
        const c = img.get(x + dx, y + dy);
        if (c) {
          o.set(x, y, pick(c, dx, dy));
          break;
        }
      }
    }
  return o;
}

// ------------------------------------------------------------------------------------ noise helpers
export const h2 = (x: number, y: number, s = 0) => hash2(m16(x), m16(y), s);
export const n16 = (x: number, y: number, cell: number, seed: number) => tnoise(m16(x) / cell, m16(y) / cell, 16 / cell, seed);
export { bayer };

// ------------------------------------------------------------------------------------ corner terrains
// The 15 transition tiles of a corner (dual-grid style) terrain, keyed by their position in a 3×3
// island, a 2×2 hole and the two diagonals. Corners are [nw, ne, sw, se] (1 = the terrain).
export const TERRAIN: [string, number[]][] = [
  ['tl', [0, 0, 0, 1]], ['t', [0, 0, 1, 1]], ['tr', [0, 0, 1, 0]],
  ['l', [0, 1, 0, 1]], ['c', [1, 1, 1, 1]], ['r', [1, 0, 1, 0]],
  ['bl', [0, 1, 0, 0]], ['b', [1, 1, 0, 0]], ['br', [1, 0, 0, 0]],
  ['inner_tl', [1, 1, 1, 0]], ['inner_tr', [1, 1, 0, 1]],
  ['inner_bl', [1, 0, 1, 1]], ['inner_br', [0, 1, 1, 1]],
  ['diag_a', [1, 0, 0, 1]], ['diag_b', [0, 1, 1, 0]],
];
/** where each of the 15 tiles sits in its 6×3 block */
export const TERRAIN_AT: Record<string, [number, number]> = {
  tl: [0, 0], t: [1, 0], tr: [2, 0], l: [0, 1], c: [1, 1], r: [2, 1], bl: [0, 2], b: [1, 2], br: [2, 2],
  inner_tl: [3, 0], inner_tr: [4, 0], inner_bl: [3, 1], inner_br: [4, 1], diag_a: [5, 0], diag_b: [5, 1],
};
/**
 * The corner field of a terrain tile: bilinear between the four corners plus a tile-periodic wobble.
 * Two tiles that share an edge share the two corners on it, so the field (and the boundary drawn from
 * it) matches along the edge. x, y may lie a few pixels outside the tile (for directional effects);
 * the extrapolation agrees with the neighbour wherever the boundary crosses an edge.
 */
export function cornerField(cn: number[], x: number, y: number, seed: number, wob = 0.28) {
  const u = Math.max(-0.2, Math.min(1.2, (x + 0.5) / T)), v = Math.max(-0.2, Math.min(1.2, (y + 0.5) / T));
  const b = cn[0] * (1 - u) * (1 - v) + cn[1] * u * (1 - v) + cn[2] * (1 - u) * v + cn[3] * u * v;
  const w = (tnoise(m16(x) / 4, m16(y) / 4, 4, seed) - 0.5) * wob;
  return b + w;
}

// ------------------------------------------------------------------------------------ small drawing
/** 4-petal flower with a centre and a shade pixel under it. */
export function flower(img: Img, x: number, y: number, petal: number, centre: number, shade: number) {
  img.set(x, y - 1, petal);
  img.set(x - 1, y, petal);
  img.set(x + 1, y, petal);
  img.set(x, y + 1, darker(petal) === petal ? petal : petal);
  img.set(x, y, centre);
  img.set(x + 1, y + 1, shade);
  img.set(x - 1, y + 1, shade);
}
/** A 2×2 pebble lit from the top-left. */
export function pebble(img: Img, x: number, y: number, r: readonly number[] = S) {
  img.set(x, y, r[4]);
  img.set(x + 1, y, r[3]);
  img.set(x, y + 1, r[2]);
  img.set(x + 1, y + 1, r[1]);
  img.set(x, y + 2, r[0]);
  img.set(x + 1, y + 2, r[0]);
}
/** A small 4-point twinkle. */
export function twinkle(img: Img, x: number, y: number, core: number, rim: number, size = 1) {
  img.set(x, y, core);
  for (let k = 1; k <= size; k++) {
    const c = k === size ? rim : core;
    img.set(x + k, y, c);
    img.set(x - k, y, c);
    img.set(x, y + k, c);
    img.set(x, y - k, c);
  }
}
