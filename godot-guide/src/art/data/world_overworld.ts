// The overworld tileset (tiles_overworld): sunlit grass, dirt path and water corner terrains, cliffs
// with a bright rim, a dark front plane and a contact shadow, stairs, trees and small props.
// CrossCode-like: saturated, dense with small clusters (tufts, flowers, pebbles), readable height.
import { Img, ballShade, blit, ellipse, line, once, outline, poly, rect, rng, tnoise, hline, vline, darker, lighter } from './lib';
import { A, AU, CM, D, E, F, GD, INK, L, MO, PI, RO, S, Sheet, T, TERRAIN, TERRAIN_AT, V, W, bayer, castShadow, cornerField, flower, h2, m16, pebble, shadePx, tile, twinkle } from './world_lib';

// ======================================================================================== grass
const setW = (img: Img, x: number, y: number, c: number) => img.set(m16(x), m16(y), c);
/** a grass tuft: three blades, dark roots and sunlit tips (wrap = draw modulo 16) */
export function tuft(img: Img, x: number, y: number, wrap = true, hi: number = F[4], mid: number = F[3], lo: number = F[2]) {
  const s = wrap ? (a: number, b: number, c: number) => setW(img, a, b, c) : (a: number, b: number, c: number) => img.set(a, b, c);
  s(x - 2, y, lo);
  s(x - 1, y, lo);
  s(x, y, lo);
  s(x + 1, y, lo);
  s(x - 2, y - 1, mid);
  s(x - 1, y - 1, lo);
  s(x + 1, y - 1, lo);
  s(x - 2, y - 2, hi);
  s(x, y - 1, hi);
  s(x, y - 2, hi);
  s(x + 2, y - 1, hi);
  void mid;
}
/** the shared grass base: identical in every variant, so the variants mix without seams */
const grassBase = once(() => {
  // an even base: variety comes from the variants' interior patches, never from a 16-px pattern
  const img = tile((x, y) => (h2(x, y, 12) < 0.04 ? MO[2] : F[3]));
  // tufts on a jittered grid, wrapped so the base tiles with itself
  const r = rng(17);
  for (let gy = 0; gy < 3; gy++)
    for (let gx = 0; gx < 3; gx++) {
      const skip = r() < 0.25;
      const x = Math.round(gx * 5.33 + r() * 3), y = Math.round(gy * 5.33 + 2 + r() * 3);
      if (!skip) tuft(img, x, y);
    }
  for (const [x, y] of [[2, 6], [13, 13]]) setW(img, x, y, F[4]);
  return img;
});
export const grassPx = (x: number, y: number) => grassBase().get(m16(x), m16(y));

/** a soft patch inside a tile (kept 1 px from the edges so the variants still mix seamlessly) */
function patch(img: Img, cx: number, cy: number, rx: number, ry: number, c: number, seed: number) {
  for (let y = 1; y < 15; y++)
    for (let x = 1; x < 15; x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
      if (d < 0.7 || (d < 1 && h2(x, y, seed) < 0.55)) if (img.get(x, y) === F[3]) img.set(x, y, c);
    }
}
function grassImg(v: number): Img {
  const img = grassBase().clone();
  const r = rng(40 + v);
  if (v === 1) {
    patch(img, 8, 9, 6, 4.5, MO[2], 3);
    for (const [x, y] of [[5, 9], [11, 6]]) tuft(img, x, y, false);
    img.set(10, 11, S[4]);
    img.set(11, 11, S[3]);
    img.set(10, 12, S[2]);
    img.set(11, 12, F[2]);
  }
  if (v === 2) {
    patch(img, 6, 6, 4, 3, MO[2], 4);
    for (const [x, y] of [[4, 6], [10, 10], [12, 4], [6, 12]]) tuft(img, x, y, false);
    for (let k = 0; k < 3; k++) img.set(2 + Math.floor(r() * 12), 2 + Math.floor(r() * 12), F[4]);
  }
  if (v === 3) {
    // clover patch
    patch(img, 8, 8, 6, 5, MO[2], 5);
    for (const [x, y] of [[4, 4], [7, 6], [5, 9], [10, 5], [11, 9], [8, 11]]) {
      img.set(x, y, F[4]);
      img.set(x + 1, y, F[4]);
      img.set(x, y + 1, F[3]);
      img.set(x + 1, y + 1, F[2]);
    }
    img.set(9, 8, A[4]);
    img.set(8, 8, RO[3]);
  }
  return img;
}

const FLOWER_SETS: [number, number][][] = [
  [[A[4], GD[3]], [RO[3], GD[4]], [A[4], GD[3]], [GD[3], AU[2]]],
  [[V[3], A[4]], [GD[3], AU[2]], [RO[3], GD[4]], [A[4], GD[3]]],
  [[GD[3], AU[2]], [GD[4], AU[2]], [A[4], GD[3]], [GD[3], AU[2]]],
];
function flowersImg(v: number) {
  const img = grassImg(v === 1 ? 2 : 0);
  const pos = [
    [[4, 4], [11, 3], [8, 9], [3, 12], [13, 12]],
    [[5, 3], [12, 7], [3, 9], [9, 13], [8, 5]],
    [[3, 4], [7, 3], [12, 5], [5, 9], [10, 10], [4, 13], [13, 13]],
  ][v];
  pos.forEach(([x, y], k) => {
    const [p, c] = FLOWER_SETS[v][k % 4];
    flower(img, x, y, p, c, F[2]);
  });
  return img;
}
/** a dense bed of flowers (for gardens and meadows) */
function flowerBed() {
  const img = grassImg(2);
  const r = rng(91);
  const cols: [number, number][] = [[RO[3], GD[4]], [RO[4], GD[3]], [A[4], GD[3]], [V[3], A[4]], [GD[3], AU[2]]];
  for (let gy = 0; gy < 4; gy++)
    for (let gx = 0; gx < 4; gx++) {
      const x = 2 + gx * 4 + Math.floor(r() * 2), y = 2 + gy * 4 + Math.floor(r() * 2);
      const [p, c] = cols[Math.floor(r() * cols.length)];
      img.set(x, y + 2, F[2]);
      flower(img, x, y, p, c, F[2]);
    }
  return img;
}

// ======================================================================================== path
const pathBase = once(() => {
  const img = tile((x, y) => {
    const n = tnoise(x / 8, y / 8, 2, 6) * 0.7 + tnoise(x / 4, y / 4, 4, 5) * 0.3;
    if (n < 0.44) return E[2];
    if (n < 0.48) return h2(x, y, 7) < 0.5 ? E[2] : E[3];
    if (n > 0.7) return E[4];
    if (n > 0.66 && h2(x, y, 8) < 0.4) return E[4];
    return E[3];
  });
  // grit: dark specks with a lit pixel above, and a few pebbles (wrapped)
  const r = rng(23);
  for (let k = 0; k < 6; k++) {
    const x = Math.floor(r() * 16), y = Math.floor(r() * 16);
    setW(img, x, y, E[1]);
    setW(img, x, y - 1, E[4]);
  }
  for (const [x, y] of [[3, 3], [11, 9]]) {
    setW(img, x, y, S[4]);
    setW(img, x + 1, y, S[3]);
    setW(img, x, y + 1, S[2]);
    setW(img, x + 1, y + 1, E[1]);
    setW(img, x + 2, y + 1, E[2]);
  }
  for (const [x, y] of [[13, 2], [7, 13]]) {
    setW(img, x, y, S[3]);
    setW(img, x, y + 1, E[1]);
  }
  return img;
});
export const pathPx = (x: number, y: number) => pathBase().get(m16(x), m16(y));

/** full path tiles with extra detail (kept off the edges): a stone cluster, ruts, a weed */
function pathVariant(v: number) {
  const img = tile((x, y) => pathPx(x, y));
  if (v === 1) {
    for (const [x, y, w] of [[4, 5, 3], [8, 7, 2], [6, 9, 2], [10, 4, 2]]) {
      hline(img, x, x + w - 1, y, S[4]);
      hline(img, x, x + w - 1, y + 1, S[2]);
      img.set(x + w - 1, y, S[3]);
      hline(img, x + 1, x + w, y + 2, E[1]);
    }
  } else {
    // two cart ruts and a weed growing between them
    for (let y = 1; y < 15; y++) {
      img.set(4, y, E[1]);
      img.set(5, y, E[2]);
      img.set(11, y, E[1]);
      img.set(12, y, E[2]);
      if (y % 5 === 2) img.set(3, y, E[4]);
    }
    tuft(img, 8, 9, false);
  }
  return img;
}
/** Grass/path transition: raised turf with a lit lip, a dark front edge and a shadow on the dirt. */
export function pathTile(cn: number[]) {
  const f = (x: number, y: number) => cornerField(cn, x, y, 21);
  return tile((x, y) => {
    const v = f(x, y);
    const isPath = (a: number, b: number) => f(a, b) > 0.5;
    if (v > 0.5) {
      const c = pathPx(x, y);
      // the turf is higher: it shades the dirt below and to the right of it
      if (!isPath(x, y - 1) || !isPath(x - 1, y)) return darker(c, 2);
      if (!isPath(x, y - 2) || !isPath(x - 1, y - 1) || !isPath(x - 2, y)) return darker(c, 1);
      if (!isPath(x + 1, y) || !isPath(x, y + 1)) return darker(c, 1);
      return c;
    }
    // grass side
    if (isPath(x, y + 1)) return F[1]; // front face of the turf
    if (isPath(x, y + 2)) return h2(x, 0, 3) < 0.5 ? F[2] : F[3];
    if (isPath(x, y - 1) || isPath(x - 1, y)) return F[4]; // lit lip
    if (isPath(x + 1, y)) return F[2];
    return grassPx(x, y);
  });
}

// ======================================================================================== water
const RIPPLES: [number, number, number][] = [[1, 1, 3], [9, 3, 4], [5, 7, 3], [13, 8, 2], [11, 12, 4], [2, 11, 2], [6, 14, 3]];
export function waterPx(x: number, y: number, frame: number) {
  x = m16(x);
  y = m16(y);
  const n = tnoise(x / 8, y / 8, 2, 3) * 0.75 + tnoise(x / 4, y / 4, 4, 4) * 0.25;
  let c: number = W[2];
  if (n < 0.38) c = W[1];
  else if (n > 0.72 && h2(x, y, 61) < 0.2) c = W[3];
  // ripples: short lit arcs that drift and breathe over the three frames
  for (let i = 0; i < RIPPLES.length; i++) {
    const [rx, ry, len] = RIPPLES[i];
    const dx = [0, 1, 2][frame] * (i % 2 ? 1 : -1);
    const l = len + [0, 1, -1][(frame + i) % 3];
    const lx = m16(x - rx - dx);
    if (y === ry && lx < l) return lx === 0 && i % 3 === 0 ? W[4] : W[3];
    if (y === ry + 1 && lx > 0 && lx < l - 1 && i % 2 === 0) return W[1];
  }
  // sparkle glints, one per frame
  const g = [[4, 5], [12, 13], [7, 10]][frame];
  if (x === g[0] && y === g[1]) return A[4];
  return c;
}
/** Grass/water transition: on the far (north) shore a short earth bank and its shadow show; elsewhere foam. */
export function waterTile(cn: number[], frame = 0) {
  const f = (x: number, y: number) => cornerField(cn, x, y, 33);
  return tile((x, y) => {
    const wet = (a: number, b: number) => f(a, b) > 0.5;
    const v = f(x, y);
    if (v > 0.5) {
      if (!wet(x, y - 1)) return E[2]; // bank top
      if (!wet(x, y - 2)) return E[1]; // bank face
      if (!wet(x, y - 3)) return W[1]; // bank shadow on the water
      if (!wet(x, y - 4)) return bayer(x, y) < 0.5 ? W[1] : W[2];
      if (!wet(x - 1, y) || !wet(x + 1, y) || !wet(x, y + 1)) return (x + y) & 1 ? A[4] : W[4]; // foam
      if (!wet(x - 2, y) || !wet(x + 2, y) || !wet(x, y + 2)) return W[4];
      // a lighter shallow band near the shore
      if (v < 0.62) {
        const p = waterPx(x, y, frame);
        return p === W[2] || p === W[1] ? (v < 0.58 || bayer(x, y) < 0.5 ? W[3] : W[2]) : p;
      }
      return waterPx(x, y, frame);
    }
    if (wet(x, y + 1)) return F[4]; // the lip above the bank
    if (wet(x, y - 1)) return E[3]; // wet sand where the grass meets the water
    if (wet(x - 1, y) || wet(x + 1, y)) return E[3];
    if (wet(x, y - 2) || wet(x + 1, y + 1) || wet(x - 1, y + 1)) return F[2];
    return grassPx(x, y);
  });
}

// ======================================================================================== foliage
/**
 * Leafy clumps drawn back to front: each clump is shaded like a lit ball, and its rim meets the clumps
 * behind it with a dark line, so the canopy reads as distinct clusters. Returns the outlined image.
 */
export function foliage(w: number, h: number, clumps: [number, number, number][], ramp: readonly number[] = F, opts: { berries?: [number, number][]; berry?: readonly number[]; seed?: number } = {}) {
  const img = new Img(w, h);
  const sh = [ramp[1], ramp[2], ramp[3], ramp[4]];
  const r = rng(opts.seed ?? 5);
  const top = Math.min(...clumps.map((c) => c[1] - c[2])), bot = Math.max(...clumps.map((c) => c[1] + c[2]));
  for (const [cx, cy, rad] of clumps) {
    const ry = rad * 0.9;
    // clumps low in the canopy sit in its shade
    const bias = 0.28 - ((cy - top) / (bot - top)) * 0.62;
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
      for (let x = Math.floor(cx - rad - 1); x <= Math.ceil(cx + rad + 1); x++) {
        const nx = (x + 0.5 - cx) / rad, ny = (y + 0.5 - cy) / ry;
        const d = nx * nx + ny * ny;
        const ang = Math.atan2(ny, nx);
        const lim = 1 + 0.14 * Math.sin(ang * 6 + cx * 1.7);
        if (d > lim) continue;
        const had = img.get(x, y);
        const lit = -nx * 0.55 - ny * 0.85 + bias;
        let k = lit > 0.62 ? 3 : lit > 0.08 ? 2 : lit > -0.55 ? 1 : 0;
        if (k === 2 && lit > 0.5 && bayer(x, y) < 0.4) k = 3;
        if (k === 1 && lit > -0.05 && bayer(x, y) < 0.4) k = 2;
        if (k === 0 && lit > -0.65 && bayer(x, y) < 0.4) k = 1;
        let c = sh[k];
        // the rim where this clump overlaps the ones behind it
        if (had && d > 0.78 * lim && ny > -0.35) c = ramp[0];
        else if (had && d > 0.62 * lim && ny > 0.1) c = sh[Math.max(0, k - 1)];
        img.set(x, y, c);
      }
    // leaf flecks on the lit side
    for (let k = 0; k < rad * 1.4; k++) {
      const a = -PI * 0.7 + (r() - 0.5) * 1.8, d = rad * (0.25 + r() * 0.55);
      const x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * 0.9);
      const c = img.get(x, y);
      if (c === sh[2] || c === sh[3]) {
        img.set(x, y, sh[3]);
        img.set(x + 1, y, sh[3]);
        if (img.get(x + 1, y + 1)) img.set(x + 1, y + 1, sh[1]);
      } else if (c === sh[1]) img.set(x, y, sh[2]);
    }
  }
  for (const [x, y] of opts.berries ?? []) {
    const b = opts.berry ?? CM;
    img.set(x, y, b[3]);
    img.set(x + 1, y, b[2]);
    img.set(x, y + 1, b[2]);
    img.set(x + 1, y + 1, b[1]);
    img.set(x, y - 1, b[4]);
  }
  return outline(img);
}

function bushImg(berries = false) {
  const img = foliage(16, 16, [[5, 9, 4.3], [11, 9, 4.3], [8, 6, 4.6], [5, 11.5, 3.6], [11, 11.5, 3.6], [8, 11, 4]], F, {
    berries: berries ? [[4, 8], [9, 5], [12, 10], [7, 12], [11, 6]] : [],
    seed: berries ? 8 : 3,
  });
  return img;
}
function tallGrass() {
  const img = new Img(T, T);
  const r = rng(4);
  const blades: [number, number, number, number][] = [];
  for (let k = 0; k < 16; k++) {
    const x = 1 + Math.floor(r() * 14), hgt = 6 + Math.floor(r() * 7);
    const lean = Math.round((x - 7.5) / 4 + (r() - 0.5) * 2);
    blades.push([x, hgt, lean, r()]);
  }
  blades.sort((a, b) => a[1] - b[1]).reverse();
  for (const [x, hgt, lean] of blades)
    line(img, x, 15, x + lean, 15 - hgt, (t) => (t > 0.75 ? F[4] : t > 0.45 ? F[3] : t > 0.2 ? F[2] : F[1]));
  for (let x = 1; x < 15; x++) if (img.get(x, 14)) img.set(x, 15, F[1]);
  return outline(img);
}
function rockImg(big = false, moss = false) {
  const img = new Img(T, T);
  const rx = big ? 6.6 : 5, ry = big ? 5.2 : 3.9;
  const cy = 15 - ry - 0.6;
  // a faceted boulder: lit top plane, mid front, dark right flank
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const nx = (x + 0.5 - 8) / rx, ny = (y + 0.5 - cy) / ry;
      const d = nx * nx + ny * ny;
      if (d > 1 || (ny < -0.55 && Math.abs(nx) > 0.75)) continue;
      let c: number = S[2];
      if (ny < -0.25 + nx * 0.2) c = nx < 0.2 ? S[4] : S[3];
      else if (nx > 0.45) c = S[1];
      else if (ny > 0.55) c = S[1];
      if (c === S[2] && nx < -0.5 && bayer(x, y) < 0.5) c = S[3];
      img.set(x, y, c);
    }
  // cracks
  const top = Math.round(cy - ry * 0.25);
  line(img, 8, top, 9, top + 3, S[1]);
  img.set(10, top + 3, S[1]);
  img.set(6, top - 1, S[4]);
  if (moss)
    img.each((x, y, c) => {
      if (c === S[4] || (c === S[3] && bayer(x, y) < 0.6)) img.set(x, y, y < cy - ry * 0.55 ? MO[3] : MO[2]);
    });
  if (moss) for (const [x, y] of [[5, Math.round(cy - ry * 0.4)], [9, Math.round(cy - ry * 0.7)]]) img.set(x, y, MO[4]);
  return outline(img);
}
function pebbles() {
  const img = new Img(T, T);
  const stone = (x: number, y: number, w: number) => {
    hline(img, x, x + w - 1, y, S[4]);
    hline(img, x, x + w - 1, y + 1, S[3]);
    img.set(x + w - 1, y + 1, S[2]);
    hline(img, x + 1, x + w - 1, y + 2, S[1]);
    img.set(x, y + 2, S[2]);
  };
  stone(3, 10, 3);
  stone(9, 4, 2);
  stone(11, 11, 3);
  stone(6, 13, 2);
  stone(13, 6, 2);
  img.set(7, 8, S[3]);
  img.set(7, 9, S[1]);
  return img;
}
function stump() {
  const img = new Img(T, T);
  // bark
  rect(img, 4, 7, 8, 7, L[2]);
  vline(img, 4, 7, 13, L[3]);
  vline(img, 5, 8, 13, L[3]);
  vline(img, 10, 7, 13, L[1]);
  vline(img, 11, 7, 13, L[1]);
  for (const x of [7, 9]) vline(img, x, 9, 13, L[1]);
  // roots
  for (const [x0, x1] of [[2, 4], [11, 13]]) hline(img, x0, x1, 13, L[2]);
  img.set(2, 13, L[1]);
  img.set(13, 13, L[1]);
  hline(img, 3, 12, 14, L[1]);
  // cut top with rings
  ellipse(img, 8, 7, 4.2, 2.3, (x, y) => {
    const d = ((x + 0.5 - 8) / 4.2) ** 2 + ((y + 0.5 - 7) / 2.3) ** 2;
    return d > 0.7 ? AU[3] : d > 0.3 ? AU[4] : AU[3];
  });
  img.set(8, 7, L[2]);
  return outline(img);
}
function mushrooms() {
  const img = new Img(T, T);
  for (const [x, y, big] of [[5, 10, 1], [10, 7, 0], [11, 12, 0]]) {
    vline(img, x, y, y + 2 + big, A[4]);
    img.set(x + 1, y + 1, A[2]);
    const w = big ? 3 : 2;
    hline(img, x - w, x + w, y, CM[2]);
    hline(img, x - w + 1, x + w - 1, y - 1, CM[3]);
    if (big) hline(img, x - 1, x + 1, y - 2, CM[3]);
    img.set(x - 1, y - 1, A[4]);
    img.set(x + w - 1, y, CM[1]);
    if (big) img.set(x + 1, y - 2, A[4]);
  }
  return outline(img);
}
function fence(kind: 'l' | 'm' | 'r' | 'post' | 'v') {
  const img = new Img(T, T);
  const post = (x: number, y0 = 3, y1 = 14) => {
    rect(img, x, y0, 3, y1 - y0 + 1, L[2]);
    vline(img, x, y0, y1, L[3]);
    vline(img, x + 2, y0, y1, L[1]);
    hline(img, x, x + 2, y0 - 1, L[4]);
    img.set(x + 1, y0 + 3, L[1]);
  };
  const rail = (x0: number, x1: number) => {
    for (const y of [6, 10]) {
      hline(img, x0, x1, y, L[3]);
      hline(img, x0, x1, y + 1, L[1]);
    }
  };
  if (kind === 'v') {
    rect(img, 7, 0, 3, 16, L[2]);
    vline(img, 7, 0, 15, L[3]);
    vline(img, 9, 0, 15, L[1]);
    for (let y = 2; y < 16; y += 5) img.set(8, y, L[1]);
    post(6, 4, 13);
    return outline(img);
  }
  if (kind === 'l') rail(7, 15);
  if (kind === 'm') rail(0, 15);
  if (kind === 'r') rail(0, 8);
  post(kind === 'l' ? 5 : kind === 'r' ? 8 : 7);
  return outline(img);
}
/** 32×32 trees on transparent backgrounds; the trunk's foot is at (16, 30). */
function treeImg(kind: 'round' | 'pine' | 'blossom') {
  const img = new Img(32, 32);
  const trunk = new Img(32, 32);
  const tb = kind === 'pine' ? 22 : 19;
  rect(trunk, 13, tb, 6, 30 - tb, L[2]);
  vline(trunk, 13, tb, 29, L[3]);
  vline(trunk, 14, tb, 29, L[3]);
  vline(trunk, 17, tb, 29, L[1]);
  vline(trunk, 18, tb, 29, L[1]);
  vline(trunk, 15, tb + 3, tb + 6, L[1]);
  // roots flare
  hline(trunk, 11, 20, 30, L[1]);
  hline(trunk, 12, 19, 29, L[2]);
  trunk.set(12, 29, L[3]);
  trunk.set(11, 30, L[2]);
  trunk.set(20, 30, L[0]);
  trunk.set(19, 29, L[1]);
  // the canopy's shadow on the trunk
  for (let y = tb; y < tb + 3; y++) for (let x = 13; x < 19; x++) shadePx(trunk, x, y, y === tb ? 2 : 1);
  blit(img, outline(trunk), 0, 0);
  let leaves: Img;
  if (kind === 'pine') {
    leaves = new Img(32, 32);
    const tiers = 4;
    for (let k = 0; k < tiers; k++) {
      const top = 1 + k * 5, bot = top + 9 + (k === tiers - 1 ? 1 : 0), half = 4.5 + k * 2.6;
      poly(leaves, [[16, top], [16 + half, bot], [16 + half * 0.4, bot - 1], [16, bot + 0.5], [16 - half * 0.4, bot - 1], [16 - half, bot]], (x, y) => {
        const t = (y - top) / (bot - top);
        const u = (x - 16) / (half * Math.max(0.15, t));
        if (y >= bot - 1 && Math.abs(u) > 0.3) return F[1];
        if (u < -0.35) return t < 0.55 ? F[4] : F[3];
        if (u < 0.15) return bayer(x, y) < 0.3 ? F[3] : F[2];
        if (u > 0.6) return F[1];
        return F[2];
      });
    }
    leaves = outline(leaves);
  } else {
    const clumps: [number, number, number][] = [
      [16, 7, 6.5], [9.5, 10, 5.5], [22.5, 10, 5.5], [12, 5.5, 4.5], [20, 5.5, 4.5],
      [7, 15, 5], [25, 15, 5], [12.5, 15, 6], [19.5, 15, 6], [16, 12, 6], [10, 19, 4.5], [22, 19, 4.5], [16, 19.5, 5],
    ];
    leaves = kind === 'blossom'
      ? foliage(32, 32, clumps, RO, { seed: 12 })
      : foliage(32, 32, clumps, F, { seed: 7 });
    if (kind === 'blossom')
      for (const [x, y] of [[11, 7], [19, 4], [23, 12], [8, 14], [15, 11], [20, 17], [12, 18]]) twinkle(leaves, x, y, A[4], RO[4], 0);
  }
  blit(img, leaves, 0, 0);
  return img;
}
function bridgeH(part: 'l' | 'm' | 'r') {
  const img = new Img(T, T);
  for (let x = 0; x < 16; x++) {
    for (let y = 3; y < 13; y++) {
      const k = x % 4;
      let c: number = k === 3 ? L[0] : k === 0 ? L[4] : L[3];
      if (k !== 3 && y === 12) c = L[1];
      if (k === 1 && (y === 6 || y === 9) && (x >> 2) % 2) c = L[2];
      img.set(x, y, c);
    }
  }
  for (const y of [1, 13]) {
    hline(img, 0, 15, y, L[3]);
    hline(img, 0, 15, y + 1, L[1]);
  }
  const post = (x: number) => {
    rect(img, x, 0, 2, 15, L[2]);
    vline(img, x, 0, 14, L[3]);
    vline(img, x + 1, 1, 14, L[1]);
    img.set(x, 0, L[4]);
    img.set(x + 1, 0, L[3]);
    img.set(x, 15, L[0]);
    img.set(x + 1, 15, L[0]);
  };
  if (part === 'l') post(0);
  if (part === 'r') post(14);
  if (part === 'm') post(7);
  return img;
}
function bridgeV(part: 'top' | 'mid' | 'bottom') {
  const img = new Img(T, T);
  for (let y = 0; y < 16; y++)
    for (let x = 3; x < 13; x++) {
      const k = y % 4;
      img.set(x, y, k === 3 ? L[0] : k === 0 ? L[4] : x === 12 ? L[2] : L[3]);
    }
  for (const x of [1, 13]) {
    vline(img, x, 0, 15, L[3]);
    vline(img, x + 1, 0, 15, L[1]);
  }
  if (part === 'top') for (const x of [1, 13]) {
    rect(img, x, 0, 2, 3, L[2]);
    img.set(x, 0, L[4]);
  }
  if (part === 'bottom') for (const x of [1, 13]) {
    rect(img, x, 13, 2, 3, L[2]);
    img.set(x, 15, L[0]);
    img.set(x + 1, 15, L[0]);
  }
  return img;
}

// ======================================================================================== cliffs
/** Periodic Voronoi cells (wrapping every 16 px). `sy` > 1 squashes cells into horizontal strata. */
function cellsOf16(pts: [number, number][], sy: number) {
  const all: [number, number, number][] = [];
  pts.forEach(([px, py], i) => {
    for (const ox of [-16, 0, 16]) for (const oy of [-16, 0, 16]) all.push([px + ox, (py + oy) * sy, i]);
  });
  const nearest = (x: number, y: number) => {
    let best = 0, bd = 1e9;
    for (let k = 0; k < all.length; k++) {
      const d = (x - all[k][0]) ** 2 + (y * sy - all[k][1]) ** 2;
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return best;
  };
  /** distance from (x, y) to the boundary of cell k */
  const edge = (x: number, y: number, k: number) => {
    const [ax, ay] = all[k];
    const qy = y * sy;
    let m = 1e9;
    for (let j = 0; j < all.length; j++) {
      if (j === k) continue;
      const [bx, by] = all[j];
      const len = Math.hypot(bx - ax, by - ay);
      const e = ((x - ax) ** 2 + (qy - ay) ** 2 - (x - bx) ** 2 - (qy - by) ** 2) / (-2 * len);
      if (e < m) m = e;
    }
    return m;
  };
  return { all, nearest, edge };
}
/**
 * Bevelled rock chunks: returns [shade 0..4, chunk id]. Cracks between chunks are 0; the bevel facing
 * the light (top-left) is 3, the one facing away 1, and the chunk's lower part darkens a little.
 */
export function rockChunks(pts: [number, number][], sy: number) {
  const C2 = cellsOf16(pts, sy);
  const cache = new Map<number, [number, number]>();
  return (x: number, y: number): [number, number] => {
    x = m16(x);
    y = m16(y);
    const key = y * 16 + x;
    const hit = cache.get(key);
    if (hit) return hit;
    const cx = x + 0.5, cy = y + 0.5;
    const k = C2.nearest(cx, cy);
    const e = C2.edge(cx, cy, k);
    const gx = C2.edge(cx + 0.5, cy, k) - C2.edge(cx - 0.5, cy, k);
    const gy = C2.edge(cx, cy + 0.5, k) - C2.edge(cx, cy - 0.5, k);
    // the boundary lies in direction -g; it faces the light when -g points up-left
    const toLight = -gx * -0.45 + -gy * -1 > 0.25;
    const below = cy - C2.all[k][1] / sy;
    let sh = 2;
    if (e < 0.75) sh = 0;
    else if (e < 1.9) sh = toLight ? 3 : 1;
    else if (e < 2.7 && toLight && gy > 0.3) sh = bayer(x, y) < 0.5 ? 3 : 2;
    else if (below > 2.5 && bayer(x, y) < 0.5) sh = 1;
    const out: [number, number] = [sh, C2.all[k][2]];
    cache.set(key, out);
    return out;
  };
}
// The face variants share the chunks that straddle the tile edges (points on the edges) and differ
// only inside, so cliff_face, cliff_face2 and cliff_face3 (and the base variants) mix freely.
const EDGE_PTS: [number, number][] = [[0, 0], [8, 0], [0, 8]];
const faceChunks = [
  [[4.5, 4.5], [11, 5], [6, 11.5], [11.5, 11]],
  [[6, 5], [11.5, 7.5], [5, 10.5], [9.5, 12]],
  [[8, 5.5], [4.5, 9], [12, 10], [8, 12]],
].map((p) => rockChunks([...EDGE_PTS, ...(p as [number, number][])], 1.35));
/** The cliff face: stacked, bevelled rock chunks in warm leather-brown, periodic every 16 px. */
export function facePx(x: number, y: number, v = 0) {
  const [k, id] = faceChunks[v](x, y);
  if (k === 2) {
    if (h2(x, y, 41) < 0.06) return L[1];
    if (id % 3 === 0) return h2(x, y, 42) < 0.5 ? E[2] : L[2];
    return L[2];
  }
  if (k === 3) return id % 3 === 1 ? E[3] : L[3];
  return L[k];
}
/** The whole 3×5 cliff block (48×80): a 3×3 plateau top whose front row is the lip, then 2 face rows. */
function cliffBlock(v = 0): Img {
  const img = new Img(48, 80);
  const lipY = (x: number) => 41 + (h2(x, 0, 51) < 0.35 ? 1 : 0);
  for (let y = 0; y < 80; y++)
    for (let x = 0; x < 48; x++) {
      let c: number;
      const ly = lipY(x);
      if (y < ly) {
        c = grassPx(x, y);
        if (y === 0 || x === 0 || x === 47) c = F[1];
        else if (y === 1 || x === 1) c = F[4];
        else if (x === 46) c = F[2];
        if (y === ly - 1 && x > 0 && x < 47) c = F[4]; // the bright front rim
      } else {
        // grass fringe hanging over the face, then the face in shadow under it
        const hang = 1 + Math.floor(h2(x, 1, 52) * 3);
        const fy = y - ly;
        if (fy < hang) c = fy === 0 ? F[2] : F[1];
        else {
          c = facePx(x, y, v);
          const under = y - ly - hang;
          if (under < 2) c = L[0];
          else if (under < 4) c = darker(c, 1);
        }
        if (x === 0 || x === 47) c = y < 77 ? L[0] : c;
        else if (x === 1 && y >= ly + 3 && y < 76) c = L[3];
        else if (x === 46 && y >= ly + 3 && y < 76) c = L[1];
        // foot: the face darkens into a contact line, then the ground with the cliff's shadow
        if (y >= 72 && y < 76) c = darker(c, y >= 74 ? 2 : 1);
        if (y === 76) c = INK;
        if (y > 76) {
          c = grassPx(x, y);
          c = darker(c, y === 77 ? 2 : y === 78 ? 1 : bayer(x, y) < 0.5 ? 1 : 0);
        }
        // grass tufts growing at the foot
        if (y >= 73 && y <= 75 && x > 1 && x < 46) {
          const t = h2(x, 2, 53);
          if (t < 0.18 && y >= 75 - Math.floor(t * 16)) c = y === 73 ? F[3] : F[2];
        }
      }
      img.set(x, y, c);
    }
  // rounded outer corners on the plateau's back edge
  for (const [x, y] of [[0, 0], [47, 0]]) img.set(x, y, grassPx(x, y));
  img.set(1, 0, F[1]);
  img.set(0, 1, F[1]);
  img.set(46, 0, F[1]);
  img.set(47, 1, F[1]);
  img.set(1, 1, F[1]);
  img.set(46, 1, F[1]);
  return img;
}
/** a face variant with ivy hanging from the lip */
function cliffFaceIvy() {
  const img = tile((x, y) => facePx(x, y));
  for (const [x, len] of [[3, 13], [9, 9], [12, 15]]) {
    for (let y = 0; y < len; y++) {
      const xx = x + (Math.floor(y / 4) % 2);
      img.set(xx, y, y % 3 === 0 ? F[3] : F[2]);
      if (y % 4 === 1) {
        img.set(xx - 1, y, F[3]);
        img.set(xx + 1, y + 1, F[1]);
      }
    }
    img.set(x, len, F[1]);
  }
  return img;
}
/** a cave mouth in the face */
function caveImg() {
  const img = tile((x, y) => facePx(x, y));
  for (let y = 3; y < 16; y++)
    for (let x = 2; x < 14; x++) {
      const d = ((x + 0.5 - 8) / 6) ** 2 + ((y - 15) / 12) ** 2;
      if (d > 1) continue;
      img.set(x, y, d > 0.8 ? L[0] : y > 13 ? D[0] : INK);
    }
  hline(img, 4, 11, 15, D[1]);
  for (const x of [3, 12]) img.set(x, 7, L[3]);
  return img;
}
function stairsImg(part: 'top' | 'mid' | 'bottom') {
  const img = tile((x, y) => {
    if (x < 2 || x > 13) {
      // carved side walls in the face rock
      if (x === 0 || x === 15) return L[0];
      return x === 1 ? L[3] : L[1];
    }
    const s = y % 4;
    if (s === 0) return S[4];
    if (s === 1) return x < 4 ? S[4] : S[3];
    if (s === 2) return S[2];
    return x > 11 ? S[0] : S[1];
  });
  if (part === 'top') {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const ly = 41 - 32 + (h2(x, 0, 51) < 0.35 ? 1 : 0);
        if (y < 5 || ((x < 2 || x > 13) && y < ly)) img.set(x, y, grassPx(x, y + 32));
        if ((x < 2 || x > 13) && y === ly - 1) img.set(x, y, F[4]);
        if ((x < 2 || x > 13) && y >= ly) img.set(x, y, y === ly ? F[2] : y < ly + 2 ? F[1] : x === 0 || x === 15 ? L[0] : L[1]);
        if (y === 5 && x >= 2 && x <= 13) img.set(x, y, F[4]);
      }
  }
  if (part === 'bottom')
    for (let y = 12; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        if (y === 12) img.set(x, y, x < 2 || x > 13 ? INK : S[4]);
        else img.set(x, y, darker(grassPx(x, y + 64), y === 13 ? 2 : 1));
      }
  return img;
}

function waterWith(f: (img: Img) => void) {
  const img = tile((x, y) => waterPx(x, y, 0));
  f(img);
  return img;
}
function reedsImg() {
  const img = new Img(T, T);
  for (const [x, hgt, lean] of [[3, 11, 0], [5, 13, 1], [7, 9, -1], [10, 12, 0], [12, 10, 1]]) {
    line(img, x, 15, x + lean, 15 - hgt, (t) => (t > 0.7 ? MO[3] : t > 0.35 ? MO[2] : F[2]));
    if (hgt > 10) {
      vline(img, x + lean, 15 - hgt, 17 - hgt, AU[1]);
      img.set(x + lean, 15 - hgt, AU[2]);
    }
  }
  return outline(img);
}
function logImg(): Img {
  const img = new Img(32, 16);
  rect(img, 3, 6, 26, 8, L[2]);
  hline(img, 3, 28, 6, L[3]);
  hline(img, 3, 28, 7, L[3]);
  hline(img, 3, 28, 12, L[1]);
  hline(img, 3, 28, 13, L[1]);
  for (const [x, y] of [[8, 9], [14, 10], [20, 8], [24, 10]]) hline(img, x, x + 3, y, L[1]);
  for (const x of [11, 22]) {
    img.set(x, 5, F[3]);
    img.set(x + 1, 5, F[4]);
    img.set(x + 1, 6, F[2]);
  }
  // the cut end, lit
  ellipse(img, 28, 10, 2.6, 4.2, (x, y) => (((x + 0.5 - 28) / 2.6) ** 2 + ((y + 0.5 - 10) / 4.2) ** 2 < 0.35 ? AU[3] : AU[4]));
  img.set(28, 10, L[2]);
  return outline(img);
}
function boulderImg(): Img {
  const img = new Img(32, 32);
  ballShade(img, 16, 18, 13, 11, [S[1], S[2], S[3], S[4]], { flat: 0.75 });
  // facets and cracks
  line(img, 10, 12, 15, 17, S[1]);
  line(img, 15, 17, 14, 24, S[1]);
  line(img, 15, 17, 22, 15, S[1]);
  img.set(11, 11, S[4]);
  img.each((x, y, c) => {
    if (y < 11 && (c === S[4] || c === S[3]) && bayer(x, y) < 0.7) img.set(x, y, y < 9 ? MO[3] : MO[2]);
  });
  for (const [x, y] of [[13, 7], [18, 8], [9, 10]]) img.set(x, y, MO[4]);
  for (let x = 6; x < 27; x++) if (img.get(x, 29)) img.set(x, 29, S[0]);
  return outline(img);
}

// ======================================================================================== sheet
function build() {
  const S9 = new Sheet(9);
  const put = S9.put.bind(S9);
  [0, 1, 2].forEach((k) => put(k ? `grass${k + 1}` : 'grass', k, 0, grassImg(k)));
  put('flowers', 3, 0, flowersImg(0));
  put('flowers2', 4, 0, flowersImg(1));
  put('tall_grass', 5, 0, tallGrass());
  put('bush', 6, 0, bushImg());
  put('rock', 7, 0, rockImg());
  put('pebbles', 8, 0, pebbles());
  put('stump', 9, 0, stump());
  put('fence_l', 10, 0, fence('l'));
  put('fence_m', 11, 0, fence('m'));
  put('fence_r', 12, 0, fence('r'));
  put('fence_post', 13, 0, fence('post'));
  put('fence_v', 14, 0, fence('v'));
  put('mushrooms', 15, 0, mushrooms());
  // corner terrains: path at columns 0-5, water at 6-11 (3×3 island, 2×2 hole, 2 diagonals)
  for (const [n, cn] of TERRAIN) put(`path_${n}`, TERRAIN_AT[n][0], 1 + TERRAIN_AT[n][1], pathTile(cn));
  for (const [n, cn] of TERRAIN) put(`water_${n}`, 6 + TERRAIN_AT[n][0], 1 + TERRAIN_AT[n][1], waterTile(cn));
  for (let k = 0; k < 3; k++) put(k ? `water_f${k + 1}` : 'water', 12 + k, 1, tile((x, y) => waterPx(x, y, k)));
  put('water_rock', 12, 2, waterWith((img) => {
    const r = new Img(T, T);
    ballShade(r, 8, 8, 5, 4, [S[1], S[2], S[3], S[4]], { flat: 0.7 });
    r.each((x, y, c) => y < 6 && c === S[4] && r.set(x, y, MO[3]));
    blit(img, outline(r), 0, 0);
    hline(img, 3, 12, 13, W[4]);
    img.set(2, 12, A[4]);
    img.set(13, 12, A[4]);
    hline(img, 5, 10, 14, W[3]);
  }));
  put('lily', 13, 2, waterWith((img) => {
    const l = new Img(T, T);
    ellipse(l, 7, 8, 5, 3.5, (x, y) => (x >= 7 && x <= 8 && y >= 8 ? 0 : y < 7 ? F[4] : x > 9 ? F[2] : F[3]));
    blit(img, outline(l), 0, 0);
    flower(img, 9, 6, RO[3], GD[4], RO[1]);
    img.set(9, 5, RO[4]);
    hline(img, 3, 11, 12, W[3]);
  }));
  put('reeds', 14, 2, reedsImg());
  put('bridge_l', 3, 3, bridgeH('l'));
  put('bridge_m', 4, 3, bridgeH('m'));
  put('bridge_r', 5, 3, bridgeH('r'));
  put('bridge_v_top', 15, 1, bridgeV('top'));
  put('bridge_v_mid', 15, 2, bridgeV('mid'));
  put('bridge_v_bottom', 15, 3, bridgeV('bottom'));
  put('flowers3', 9, 3, flowersImg(2));
  put('flower_bed', 10, 3, flowerBed());
  put('clover', 11, 3, grassImg(3));
  put('path2', 12, 3, pathVariant(1));
  put('path3', 13, 3, pathVariant(2));
  // cliffs: 3 columns × 5 rows at (0,4); stairs at column 3
  S9.block(0, 4, cliffBlock(), [
    ['cliff_tl', 'cliff_t', 'cliff_tr'],
    ['cliff_l', 'cliff_c', 'cliff_r'],
    ['cliff_bl', 'cliff_b', 'cliff_br'],
    ['cliff_face_l', 'cliff_face', 'cliff_face_r'],
    ['cliff_base_l', 'cliff_base', 'cliff_base_r'],
  ]);
  put('stairs_top', 3, 6, stairsImg('top'));
  put('stairs', 3, 7, stairsImg('mid'));
  put('stairs_bottom', 3, 8, stairsImg('bottom'));
  put('cliff_face_ivy', 4, 7, cliffFaceIvy());
  for (const v of [1, 2]) {
    const b = cliffBlock(v);
    const cut = (y0: number) => tile((x, y) => b.get(16 + x, y0 + y));
    put(`cliff_face${v + 1}`, 4 + v, 7, cut(48));
    put(`cliff_base${v + 1}`, 4 + v, 8, cut(64));
  }
  put('cave', 4, 8, caveImg());
  S9.block(5, 4, treeImg('round'), [['tree_tl', 'tree_tr'], ['tree_bl', 'tree_br']]);
  S9.block(7, 4, treeImg('pine'), [['pine_tl', 'pine_tr'], ['pine_bl', 'pine_br']]);
  put('bush_berries', 9, 4, bushImg(true));
  put('rock_big', 10, 4, rockImg(true));
  put('rock_mossy', 11, 4, rockImg(true, true));
  S9.block(12, 4, treeImg('blossom'), [['blossom_tl', 'blossom_tr'], ['blossom_bl', 'blossom_br']]);
  S9.block(9, 5, logImg(), [['log_l', 'log_r']]);
  S9.block(14, 4, boulderImg(), [['boulder_tl', 'boulder_tr'], ['boulder_bl', 'boulder_br']]);
  return S9;
}

export const overworldSheet = once(build);
export const OVERWORLD_NOTES =
  'Top-down terrain. Path and water are corner terrains (path2 and path3 are extra fills for the path\'s centre): in a TileSet terrain set use mode "Match Corners", grass = terrain 0, and paint each tile\'s corner peering bits from its name (the 3×3 island, 2×2 hole and two diagonals). Plain water animates over 3 frames in a row (water, water_f2, water_f3; about 3 fps). Cliffs are a 3×5 block: plateau top whose front row carries the bright rim and grass overhang, a face row that stacks for taller cliffs, and a base row with the contact shadow (cliff_face2/3 and cliff_base2/3 are interchangeable middle pieces that break up repetition). Stairs (stairs_top, stairs, stairs_bottom) replace one column of lip, face and base. Trees (2×2) and other props have transparent backgrounds for a decor layer; their foot is at the bottom centre.';
