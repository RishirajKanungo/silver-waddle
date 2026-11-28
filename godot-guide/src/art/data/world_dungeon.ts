// The dungeon tileset (tiles_dungeon): ancient crystal ruins. Carved blue-grey stone (steel ramp),
// violet shadows, crystal veins and runes that glow (crystal ramp) and warm torchlight.
import { Img, blit, line, once, outline, poly, rect, hline, vline, darker, lighter } from './lib';
import { A, CR, GD, INK, L, MO, S, ST, Sheet, T, TC, V, bayer, h2, m16, shadePx, tile, twinkle } from './world_lib';

// ======================================================================================== floor
/**
 * Carved flagstones. Every tile carries its own slabs with grout on its right and bottom edges and a
 * lit bevel on its left and top, so all floor variants mix freely. `layout` picks the slab pattern.
 */
function slab(x: number, y: number, layout: number, seed: number) {
  // square flagstones [x0, y0, x1, y1] (inclusive) with grout on x1 / y1. Soft bevels only, so a
  // floor reads as flat paving and never as the coursed blocks of a wall face.
  const L0: number[][][] = [
    [[0, 0, 7, 7], [8, 0, 15, 7], [0, 8, 7, 15], [8, 8, 15, 15]],
    [[0, 0, 15, 15]],
    [[0, 0, 9, 9], [10, 0, 15, 9], [0, 10, 9, 15], [10, 10, 15, 15]],
    [[0, 0, 7, 15], [8, 0, 15, 7], [8, 8, 15, 15]],
  ];
  const rects = L0[layout % L0.length];
  for (let i = 0; i < rects.length; i++) {
    const [x0, y0, x1, y1] = rects[i];
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    if (x === x1 || y === y1) return V[0];
    if (x === x0 || y === y0) return ST[2];
    const n = h2(x, y, seed + i * 7);
    // alternate stones are a shade more worn (a few dark pits), which reads as a paved floor
    const worn = (Math.floor(x0 / 8) + Math.floor(y0 / 8) + layout) % 2 === 1;
    if (n < (worn ? 0.12 : 0.04)) return ST[0];
    if (n > 0.97) return ST[2];
    return ST[1];
  }
  return ST[1];
}
const floorTile = (layout: number, seed = 0) => tile((x, y) => slab(x, y, layout, seed));
/** a glowing crystal vein through a tile, from point a to point b along a jagged line */
function vein(img: Img, pts: [number, number][], glow = true) {
  const core: [number, number][] = [];
  for (let k = 0; k + 1 < pts.length; k++) line(img, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], (_t, x, y) => (core.push([x, y]), 0));
  if (glow) for (const [x, y] of core) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = img.get(x + dx, y + dy);
    if (c && c !== CR[3] && c !== CR[4]) img.set(x + dx, y + dy, dy < 0 || dx < 0 ? CR[2] : CR[1]);
  }
  core.forEach(([x, y], k) => img.set(x, y, k % 5 === 2 ? CR[4] : CR[3]));
}
function floorVein(dir: 'h' | 'v') {
  const img = floorTile(dir === 'h' ? 0 : 3, 4);
  if (dir === 'h') vein(img, [[0, 7], [3, 6], [6, 8], [9, 7], [12, 9], [15, 7]]);
  else vein(img, [[7, 0], [8, 3], [6, 6], [8, 9], [7, 12], [7, 15]]);
  return img;
}
/** a 2×2 carved seal: a ring of runes glowing round a crystal */
function runeSeal(): Img {
  const img = new Img(32, 32);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) img.set(x, y, slab(m16(x), m16(y), 1, 11));
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x + 0.5 - 16, (y + 0.5 - 16) * 1.0);
      if (d < 14.5 && d > 13.5) img.set(x, y, ST[0]);
      else if (d <= 13.5 && d > 12.5) img.set(x, y, x + y < 32 ? ST[1] : ST[3]);
      else if (d <= 12.5 && d > 8.5) {
        const a = Math.atan2(y + 0.5 - 16, x + 0.5 - 16);
        const seg = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 12);
        const inSeg = (((a + Math.PI) / (2 * Math.PI)) * 12) % 1;
        // carved glyph strokes in each segment
        const glyph = (d > 10 && d < 11.2 && inSeg > 0.25 && inSeg < 0.75) || (inSeg > 0.45 && inSeg < 0.6 && seg % 2 === 0);
        img.set(x, y, glyph ? (seg % 3 === 0 ? CR[4] : CR[3]) : V[1]);
      } else if (d <= 8.5 && d > 7.5) img.set(x, y, x + y < 32 ? ST[3] : ST[0]);
      else if (d <= 7.5) img.set(x, y, d < 2.5 ? CR[4] : ST[1]);
    }
  // the crystal in the middle
  poly(img, [[16, 10], [20, 16], [16, 22], [12, 16]], (x, y) => (x < 16 ? (y < 16 ? CR[4] : CR[3]) : y < 16 ? CR[3] : CR[2]));
  vline(img, 16, 11, 21, CR[4]);
  img.set(14, 14, A[4]);
  for (const [x, y] of [[16, 9], [21, 16], [16, 23], [11, 16]]) img.set(x, y, CR[1]);
  return img;
}

// ======================================================================================== walls
/** Wall face: a cornice lit from above, two courses of carved blocks, a dark plinth and a contact line. */
function wallFacePx(x: number, y: number, seed = 0) {
  x = m16(x);
  if (y === 0) return ST[3];
  if (y === 1) return ST[2];
  if (y === 2) return ST[0];
  if (y === 3) return V[0];
  if (y >= 14) return y === 15 ? INK : ST[0];
  // two courses (y 4-8, 9-13), blocks 16 and 8 wide, staggered
  const course = y < 9 ? 0 : 1, ry = y - (course ? 9 : 4);
  const off = course ? 4 : 0;
  const bx = m16(x + off), w = course ? 8 : 16;
  const lx = bx % w;
  if (ry === 4 || lx === w - 1) return V[0];
  if (ry === 0 && lx === 0) return ST[4];
  if (ry === 0 || lx === 0) return ST[3];
  if (ry === 3 || lx === w - 2) return ST[1];
  const n = h2(x, y, 5 + seed);
  if (n < 0.06) return ST[1];
  if (n > 0.95) return ST[3];
  return ST[2];
}
function wallFace(part: 'l' | 'm' | 'r', seed = 0, kind: 'single' | 'top' | 'base' = 'single') {
  return tile((x, y) => {
    // the upper piece of a 2-high wall has no plinth; the lower piece has no cornice
    const yy = kind === 'top' && y >= 14 ? y - 5 : kind === 'base' && y < 4 ? y + 10 : y;
    if (kind !== 'single') return wallEdge(part, x, yy, seed);
    return wallEdge(part, x, y, seed);
  });
}
/** pilasters at the ends of a wall run: a lit left column, a dark right column */
function wallEdge(part: 'l' | 'm' | 'r', x: number, y: number, seed: number) {
  {
    if (part === 'l' && x < 3 && y > 3 && y < 14) return x === 0 ? ST[0] : x === 1 ? ST[4] : ST[2];
    if (part === 'r' && x > 12 && y > 3 && y < 14) return x === 15 ? INK : x === 14 ? ST[1] : ST[2];
    if (part === 'l' && x === 0) return ST[0];
    if (part === 'r' && x === 15) return INK;
    return wallFacePx(x, y, seed);
  }
}
function wallFaceVein() {
  const img = wallFace('m', 3);
  vein(img, [[0, 10], [3, 9], [5, 11], [8, 8], [10, 6], [13, 7], [15, 5]]);
  // crystal shards growing from the crack
  for (const [x, y] of [[8, 7], [9, 6]]) img.set(x, y, CR[4]);
  return img;
}
function wallFaceRune() {
  const img = wallFace('m', 7);
  // a carved, glowing glyph in a recessed panel
  rect(img, 4, 5, 8, 8, V[1]);
  hline(img, 4, 11, 5, ST[0]);
  vline(img, 4, 5, 12, ST[0]);
  hline(img, 4, 11, 12, ST[3]);
  vline(img, 11, 5, 12, ST[3]);
  for (const [x0, y0, x1, y1] of [[8, 6, 8, 11], [6, 7, 10, 7], [6, 7, 6, 9], [10, 9, 10, 11], [6, 11, 8, 11]]) line(img, x0, y0, x1, y1, CR[3]);
  img.set(8, 9, CR[4]);
  img.set(6, 9, CR[4]);
  return img;
}
function wallFaceCracked() {
  const img = wallFace('m', 9);
  const pts: [number, number][] = [[3, 4], [5, 6], [4, 8], [7, 10], [6, 13]];
  for (let k = 0; k + 1 < pts.length; k++) line(img, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], INK);
  img.set(6, 7, ST[3]);
  img.set(8, 11, ST[3]);
  // fallen chips on the plinth
  img.set(9, 13, ST[3]);
  img.set(10, 13, ST[2]);
  // moss creeping from the floor
  for (const [x, y] of [[11, 13], [12, 12], [13, 13], [12, 13]]) img.set(x, y, y === 12 ? MO[3] : MO[2]);
  return img;
}
/** The 3×3 wall-top block: carved capstones with lit outer rims, the surface a deep violet-grey. */
function wallTopPx(x: number, y: number) {
  const mx = m16(x), my = m16(y);
  // capstones 8×8, staggered, in deep blue-grey
  const row = my >> 3, bx = m16(mx + (row % 2) * 4) % 8, by = my % 8;
  if (bx === 7 || by === 7) return INK;
  if ((bx === 0 || by === 0) && h2(mx >> 3, row, 5) < 0.5) return ST[0];
  if (h2(mx, my, 3) < 0.05) return ST[0];
  return V[0];
}
function wallTopBlock(): Img {
  const img = new Img(48, 48);
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      let c = wallTopPx(x, y);
      const e = Math.min(x, y, 47 - x, 47 - y);
      if (e === 0) c = INK;
      else if (e === 1) c = x === 1 || y === 1 ? ST[3] : ST[1];
      else if (e === 2) c = x === 2 || y === 2 ? ST[2] : V[0];
      // the front edge (bottom) is the lit top of the cornice below it
      if (y >= 45 && x > 0 && x < 47) c = y === 45 ? ST[0] : y === 46 ? ST[2] : ST[3];
      img.set(x, y, c);
    }
  return img;
}
function wallInner(corner: 'tl' | 'tr' | 'bl' | 'br') {
  // a wall-top tile whose single corner turns inward (the wall continues on two sides)
  const img = tile((x, y) => wallTopPx(x, y));
  const cx = corner.endsWith('l') ? 0 : 15, cy = corner.startsWith('t') ? 0 : 15;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const dx = Math.abs(x - cx), dy = Math.abs(y - cy);
      const e = Math.max(dx, dy);
      if (dx > 2 || dy > 2) continue;
      if (e === 0) img.set(x, y, INK);
      else if (e === 1) img.set(x, y, ST[3]);
      else img.set(x, y, ST[1]);
    }
  return img;
}

// ======================================================================================== pit
function pitBlock(): Img {
  // 3×3 pit: the floor's edge breaks into a shaft; the far (top) side shows the shaft's inner wall
  const img = new Img(48, 48);
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      const inside = x >= 4 && x < 44 && y >= 3 && y < 46;
      let c = slab(m16(x), m16(y), 0, 2);
      if (inside) {
        const depth = y - 3;
        if (depth < 7) c = depth === 0 ? ST[1] : depth < 3 ? (wallFacePx(x, depth + 8) === ST[0] ? V[0] : V[2]) : depth < 5 ? V[1] : V[0];
        else c = depth < 10 && bayer(x, y) < (10 - depth) / 4 ? V[0] : INK;
        if (x === 4 || x === 43) c = depth < 7 ? V[0] : INK;
        // faint crystal glints far below
        if ((x === 15 && y === 28) || (x === 33 && y === 36) || (x === 24 && y === 41)) c = CR[2];
      } else if (y === 2 && x >= 3 && x <= 44) c = ST[4];
      else if (x === 3 && y >= 2 && y <= 46) c = ST[3];
      else if (x === 44 && y >= 2 && y <= 46) c = ST[1];
      else if (y === 46 && x >= 3 && x <= 44) c = ST[1];
      img.set(x, y, c);
    }
  return img;
}

// ======================================================================================== features
function doorImg(open: boolean) {
  const img = wallFace('m', 1);
  const inArch = (x: number, y: number) => x >= 3 && x <= 12 && (y >= 6 || (x - 7.5) ** 2 + ((y - 6) * 1.3) ** 2 < 22);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      if (!inArch(x, y)) {
        if (inArch(x + 1, y) || inArch(x - 1, y) || inArch(x, y + 1)) img.set(x, y, x < 8 ? ST[4] : ST[3]); // arch moulding
        continue;
      }
      const edge = !inArch(x - 1, y) || !inArch(x + 1, y) || !inArch(x, y - 1);
      if (open) img.set(x, y, edge ? V[0] : y > 12 ? V[1] : INK);
      else img.set(x, y, edge ? ST[0] : x === 7 || x === 8 ? ST[0] : (x < 7 ? ST[2] : ST[1]));
    }
  if (open) {
    // a sliver of floor and faint light beyond
    hline(img, 5, 10, 14, V[2]);
    hline(img, 6, 9, 13, V[1]);
  } else {
    // the crystal seal across the two leaves
    for (const [x, y, c] of [[7, 7, CR[4]], [8, 7, CR[3]], [7, 8, CR[3]], [8, 8, CR[2]], [7, 6, CR[2]], [8, 9, CR[1]]] as const) img.set(x, y, c);
    for (const y of [5, 11]) {
      hline(img, 4, 6, y, GD[2]);
      hline(img, 9, 11, y, GD[1]);
    }
    img.set(4, 5, GD[3]);
  }
  hline(img, 3, 12, 15, INK);
  return img;
}
function torchImg(frame: number, kind: 'single' | 'top' = 'single') {
  const img = wallFace('m', 2, kind);
  // warm light washes the stones round the flame
  for (let y = 0; y < 15; y++)
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, (y - 6) * 1.2);
      const c = img.get(x, y);
      if (d < 4.5 && c !== INK) img.set(x, y, lighter(c, 2));
      else if (d < 7 + frame * 0.5 && c !== INK && bayer(x, y) < 0.6) img.set(x, y, lighter(c, 1));
    }
  // iron sconce
  rect(img, 6, 9, 4, 2, ST[1]);
  hline(img, 6, 9, 9, ST[3]);
  vline(img, 7, 11, 13, ST[1]);
  img.set(8, 11, ST[0]);
  hline(img, 5, 10, 8, L[2]);
  img.set(5, 8, L[3]);
  // flame
  const F0: [number, number, number][] = [
    [7, 7, GD[4]], [8, 7, GD[3]], [6, 7, TC[3]], [9, 7, TC[2]], [7, 6, A[4]], [8, 6, GD[3]], [6, 6, TC[3]],
    [7, 5, GD[3]], [8, 5, TC[3]], [7, 4, TC[3]], [7, 3, TC[2]], [9, 6, TC[2]],
  ];
  const F1: [number, number, number][] = [
    [7, 7, GD[3]], [8, 7, GD[4]], [6, 7, TC[2]], [9, 7, TC[3]], [8, 6, A[4]], [7, 6, GD[3]], [9, 6, TC[3]],
    [8, 5, GD[3]], [7, 5, TC[3]], [8, 4, TC[3]], [9, 3, TC[2]], [6, 6, TC[2]],
  ];
  for (const [x, y, c] of frame ? F1 : F0) img.set(x, y, c);
  return img;
}
function spikesImg(up: boolean) {
  const img = floorTile(0, 2);
  for (const [cx, cy] of [[4, 4], [11, 4], [4, 11], [11, 11]]) {
    rect(img, cx - 2, cy - 1, 4, 3, INK);
    hline(img, cx - 2, cx + 1, cy + 2, ST[3]);
    if (up) {
      for (const dx of [-2, 0]) {
        vline(img, cx + dx, cy - 4, cy, ST[4]);
        vline(img, cx + dx + 1, cy - 3, cy, ST[2]);
        img.set(cx + dx, cy - 5, A[4]);
        img.set(cx + dx + 1, cy + 1, ST[0]);
      }
    } else {
      img.set(cx - 1, cy, ST[1]);
      img.set(cx + 1, cy, ST[1]);
    }
  }
  return img;
}
function plateImg(down: boolean) {
  const img = floorTile(1, 1);
  rect(img, 2, 2, 12, 12, ST[0]);
  rect(img, 3, 3 + (down ? 1 : 0), 10, 10 - (down ? 1 : 0), down ? ST[1] : ST[2]);
  if (!down) {
    hline(img, 3, 12, 3, ST[4]);
    vline(img, 3, 3, 12, ST[3]);
    hline(img, 3, 12, 12, ST[1]);
    vline(img, 12, 3, 12, ST[1]);
  }
  // the crystal inlay lights up when pressed
  const r = down ? [CR[2], CR[3], CR[4]] : [CR[0], CR[1], CR[2]];
  const cy = down ? 9 : 8;
  poly(img, [[8, cy - 3], [11, cy], [8, cy + 3], [5, cy]], (x, y) => (x < 8 && y < cy ? r[2] : x >= 8 && y >= cy ? r[0] : r[1]));
  if (down) {
    twinkle(img, 8, cy - 4, A[4], CR[3], 0);
    for (const [x, y] of [[4, 5], [11, 5], [4, 12], [11, 12]]) img.set(x, y, CR[3]);
  }
  return img;
}
function stairsDown() {
  return tile((x, y) => {
    if (x < 2 || x > 13) return x === 0 ? ST[0] : x === 15 ? INK : x === 1 ? ST[3] : ST[1];
    const s = Math.floor(y / 4), ry = y % 4;
    const shade = [ST[2], ST[1], V[1], V[0]][s];
    if (ry === 0) return s < 2 ? ST[3] : s < 3 ? ST[1] : V[1];
    if (ry === 3) return INK;
    return shade;
  });
}
function stairsUp() {
  return tile((x, y) => {
    if (x < 2 || x > 13) return x === 0 ? ST[0] : x === 15 ? INK : x === 1 ? ST[3] : ST[1];
    const s = Math.floor(y / 4), ry = y % 4;
    if (ry === 0) return s === 0 ? ST[4] : ST[3];
    if (ry === 3) return ST[0];
    return ry === 1 && x < 5 ? ST[3] : ST[2];
  });
}
/** a carved column, 1×2 tiles, with a glowing crystal band; foot at the bottom of the lower tile */
function pillarImg(broken: boolean): Img {
  const img = new Img(16, 32);
  const top = broken ? 9 : 2;
  for (let y = top; y < 30; y++)
    for (let x = 3; x < 13; x++) {
      const u = (x - 3) / 9;
      let c: number = u < 0.2 ? ST[3] : u < 0.55 ? ST[2] : u < 0.85 ? ST[1] : ST[0];
      if ((x === 5 || x === 9) && y > 6 && y < 26) c = darker(c);
      img.set(x, y, c);
    }
  // capital and base
  if (!broken) {
    rect(img, 1, 2, 14, 3, ST[2]);
    hline(img, 1, 14, 2, ST[4]);
    hline(img, 1, 14, 4, ST[0]);
    hline(img, 2, 13, 5, V[1]);
  } else {
    // jagged break
    for (let x = 3; x < 13; x++) {
      const h = [2, 0, 1, 3, 1, 0, 2, 3, 1, 2][x - 3];
      for (let y = top; y < top + h; y++) img.set(x, y, 0);
      img.set(x, top + h, ST[4]);
    }
  }
  rect(img, 1, 26, 14, 4, ST[2]);
  hline(img, 1, 14, 26, ST[3]);
  hline(img, 1, 14, 29, ST[0]);
  vline(img, 14, 26, 29, ST[1]);
  // crystal band
  for (let x = 3; x < 13; x++) {
    img.set(x, 15, x < 6 ? CR[4] : x < 10 ? CR[3] : CR[2]);
    img.set(x, 16, x < 6 ? CR[3] : CR[2]);
  }
  return outline(img);
}
/** a cluster of glowing crystals growing from the floor (transparent background) */
function crystalCluster(big: boolean) {
  const img = new Img(16, 16);
  const shards: [number, number, number, number][] = big
    ? [[8, 14, 11, 3], [4, 14, 7, 2.2], [12, 14, 6, 2.2], [6, 15, 4, 1.6], [11, 15, 3, 1.4]]
    : [[7, 14, 7, 2.2], [10, 14, 4, 1.6], [5, 15, 3, 1.3]];
  for (const [bx, by, h, w] of shards) {
    const tip: [number, number] = [bx + (bx < 8 ? -1 : bx > 8 ? 1 : 0), by - h];
    poly(img, [[bx - w, by], tip, [bx + w, by]], (x, y) => {
      const u = (x + 0.5 - (tip[0] + (bx - tip[0]) * ((y - tip[1]) / h))) / w;
      return u < -0.3 ? CR[4] : u < 0.15 ? CR[3] : CR[2];
    });
    line(img, tip[0], tip[1], bx, by - 1, (t) => (t < 0.5 ? A[4] : 0));
  }
  hline(img, 3, 13, 15, ST[1]);
  const o = outline(img);
  o.each((x, y, c) => c === CR[0] && y < 13 && bayer(x, y) < 0.3 && o.set(x, y, CR[1]));
  return o;
}
/** a large crystal formation (2×2): tall faceted prisms rising from broken stone */
function crystalBig(): Img {
  const img = new Img(32, 32);
  // prisms: [base x, base y, height, half width, lean]
  const P: [number, number, number, number, number][] = [
    [16, 28, 25, 4.5, 0], [9, 29, 16, 3.5, -3], [23, 29, 18, 3.5, 3], [5, 30, 9, 2.5, -2], [27, 30, 10, 2.5, 2], [13, 30, 8, 2.5, -1], [20, 30, 9, 2.5, 1],
  ];
  for (const [bx, by, h, w, lean] of P.slice().sort((a, b) => a[1] - b[1] || b[2] - a[2])) {
    const tx = bx + lean, ty = by - h;
    // a prism: left lit facet, a bright centre ridge, a darker right facet, a pointed tip
    poly(img, [[bx - w, by], [bx - w + lean * 0.8, ty + w * 1.2], [tx, ty], [bx + w + lean * 0.8, ty + w * 1.2], [bx + w, by]], (x, y) => {
      const t = (by - y) / h;
      const cx = bx + lean * t;
      const u = (x + 0.5 - cx) / w;
      if (u < -0.55) return CR[3];
      if (u < -0.1) return t > 0.55 ? CR[4] : CR[3];
      if (u < 0.15) return A[4];
      if (u < 0.6) return CR[2];
      return CR[1];
    });
  }
  // the broken stone it grows from
  for (const [x, y, w] of [[3, 28, 6], [10, 29, 7], [19, 29, 6], [24, 28, 6]]) {
    rect(img, x, y, w, 3, ST[2]);
    hline(img, x, x + w - 1, y, ST[3]);
    hline(img, x, x + w - 1, y + 2, ST[0]);
  }
  const o = outline(img);
  for (const [x, y] of [[16, 1], [7, 10], [27, 16]]) twinkle(o, x, y, A[4], CR[3], 1);
  return o;
}
function rubble() {
  const img = new Img(16, 16);
  for (const [x, y, w, h] of [[2, 10, 4, 3], [7, 11, 5, 3], [11, 7, 3, 2], [5, 6, 3, 2]]) {
    rect(img, x, y, w, h, ST[2]);
    hline(img, x, x + w - 1, y, ST[4]);
    vline(img, x + w - 1, y + 1, y + h - 1, ST[1]);
    hline(img, x + 1, x + w - 1, y + h - 1, ST[1]);
  }
  img.set(13, 13, ST[3]);
  img.set(4, 14, ST[3]);
  return outline(img);
}
function brazier(frame: number) {
  const img = new Img(16, 16);
  // bronze bowl on a short stand
  rect(img, 6, 11, 4, 4, L[2]);
  vline(img, 6, 11, 14, L[3]);
  hline(img, 4, 11, 14, L[1]);
  poly(img, [[2, 7], [14, 7], [12, 11], [4, 11]], (x, y) => (y === 7 ? GD[3] : x < 7 ? GD[2] : GD[1]));
  hline(img, 3, 12, 8, L[1]);
  // flames and embers
  const fl: [number, number, number][] = frame
    ? [[5, 6, TC[3]], [6, 5, GD[3]], [7, 4, TC[3]], [8, 5, A[4]], [8, 3, TC[3]], [9, 5, GD[3]], [10, 6, TC[2]], [7, 6, GD[4]], [9, 2, TC[2]], [6, 3, TC[2]]]
    : [[5, 6, TC[2]], [6, 5, TC[3]], [7, 5, A[4]], [8, 4, GD[3]], [7, 3, TC[3]], [9, 5, TC[3]], [10, 6, TC[3]], [8, 6, GD[4]], [6, 2, TC[2]], [9, 3, TC[2]]];
  for (const [x, y, c] of fl) img.set(x, y, c);
  hline(img, 4, 11, 6, GD[3]);
  return outline(img, { ignore: [TC[2], TC[3], A[4], GD[4]] });
}

// ======================================================================================== sheet
function build() {
  const S5 = new Sheet(5);
  const put = S5.put.bind(S5);
  put('floor', 0, 0, floorTile(0));
  put('floor2', 1, 0, (() => {
    const img = floorTile(0, 5);
    // a chipped corner and a hairline crack
    for (const [x, y] of [[13, 9], [14, 9], [14, 10]]) img.set(x, y, V[0]);
    line(img, 3, 2, 5, 5, ST[0]);
    img.set(4, 2, ST[2]);
    return img;
  })());
  put('floor3', 2, 0, (() => {
    const img = floorTile(0, 9);
    // moss and lichen in the grout
    img.each((x, y, c) => {
      if (c === V[0] && h2(x, y, 2) < 0.6) img.set(x, y, h2(x, y, 3) < 0.5 ? MO[2] : MO[1]);
      if ((c === ST[0] || c === ST[1]) && h2(x, y, 4) < 0.18 && (y > 10 || y < 3)) img.set(x, y, MO[1]);
    });
    return img;
  })());
  put('floor_cracked', 3, 0, (() => {
    const img = floorTile(0, 0);
    const pts: [number, number][] = [[2, 3], [5, 6], [8, 6], [10, 9], [13, 12], [8, 6], [7, 10], [5, 13]];
    for (let k = 0; k + 1 < pts.length; k++) line(img, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], V[0]);
    for (const [x, y] of [[6, 7], [11, 10], [6, 11]]) img.set(x, y, ST[3]);
    return img;
  })());
  put('plate_up', 4, 0, plateImg(false));
  put('plate_down', 5, 0, plateImg(true));
  put('spikes_down', 6, 0, spikesImg(false));
  put('spikes_up', 7, 0, spikesImg(true));
  put('stairs_down', 8, 0, stairsDown());
  put('stairs_up', 9, 0, stairsUp());
  put('door_closed', 10, 0, doorImg(false));
  put('door_open', 11, 0, doorImg(true));
  put('torch', 12, 0, torchImg(0));
  put('torch_f2', 13, 0, torchImg(1));
  put('floor_dark', 14, 0, tile((x, y) => darker(slab(x, y, 0, 3), 1)));
  put('floor_shadow', 15, 0, (() => {
    // floor at the foot of a wall face: the wall's contact shadow on its top rows
    const img = floorTile(0, 6);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) if (y < 2 || bayer(x, y) < (5 - y) / 4) shadePx(img, x, y, y === 0 ? 2 : 1);
    return img;
  })());
  S5.block(0, 1, wallTopBlock(), [
    ['wall_top_tl', 'wall_top_t', 'wall_top_tr'],
    ['wall_top_l', 'wall_top_c', 'wall_top_r'],
    ['wall_top_bl', 'wall_top_b', 'wall_top_br'],
  ]);
  put('wall_face_l', 0, 4, wallFace('l'));
  put('wall_face', 1, 4, wallFace('m'));
  put('wall_face_r', 2, 4, wallFace('r'));
  put('wall_inner_tl', 3, 1, wallInner('tl'));
  put('wall_inner_tr', 4, 1, wallInner('tr'));
  put('wall_inner_bl', 3, 2, wallInner('bl'));
  put('wall_inner_br', 4, 2, wallInner('br'));
  S5.block(6, 1, pitBlock(), [
    ['pit_tl', 'pit_t', 'pit_tr'],
    ['pit_l', 'pit_c', 'pit_r'],
    ['pit_bl', 'pit_b', 'pit_br'],
  ]);
  // crystal ruin additions
  put('wall_face_vein', 3, 4, wallFaceVein());
  put('wall_face_rune', 4, 4, wallFaceRune());
  put('wall_face_cracked', 5, 4, wallFaceCracked());
  put('floor_vein', 9, 1, floorVein('h'));
  put('floor_vein_v', 10, 1, floorVein('v'));
  S5.block(11, 1, runeSeal(), [['seal_tl', 'seal_tr'], ['seal_bl', 'seal_br']]);
  S5.block(13, 1, pillarImg(false), [['pillar_top'], ['pillar_base']]);
  S5.block(14, 1, pillarImg(true), [['pillar_broken_top'], ['pillar_broken_base']]);
  put('crystal_cluster', 15, 1, crystalCluster(true));
  put('crystal_small', 15, 2, crystalCluster(false));
  put('rubble', 9, 2, rubble());
  put('brazier', 10, 2, brazier(0));
  put('brazier_f2', 10, 3, brazier(1));
  put('floor4', 9, 3, floorTile(3, 13));
  S5.block(14, 3, crystalBig(), [['crystal_big_tl', 'crystal_big_tr'], ['crystal_big_bl', 'crystal_big_br']]);
  // 2-high walls: an upper row (cornice) over a base row (plinth)
  put('wall_face_top_l', 6, 4, wallFace('l', 4, 'top'));
  put('wall_face_top', 7, 4, wallFace('m', 4, 'top'));
  put('wall_face_top_r', 8, 4, wallFace('r', 4, 'top'));
  put('wall_face_base_l', 9, 4, wallFace('l', 8, 'base'));
  put('wall_face_base', 10, 4, wallFace('m', 8, 'base'));
  put('wall_face_base_r', 11, 4, wallFace('r', 8, 'base'));
  put('torch_top', 12, 4, torchImg(0, 'top'));
  put('torch_top_f2', 13, 4, torchImg(1, 'top'));
  return S5;
}

export const dungeonSheet = once(build);
export const DUNGEON_NOTES =
  'Crystal ruins: carved flagstone floors (floor to floor4 mix freely; floor_shadow goes at the foot of a wall face), glowing crystal veins (floor_vein runs left-right, floor_vein_v top-bottom; both cross the tile edges at pixel 7) and a 2×2 rune seal. Walls: a 3×3 wall-top block with inner corners, and a face row (wall_face_l, wall_face, wall_face_r, plus vein, rune and cracked variants) under its front edge; for a 2-high wall stack wall_face_top_* over wall_face_base_* (torch_top, torch_top_f2 fit the upper row). A 3×3 pit, doors, spikes and pressure plates (two states each), a 2-frame torch on a wall face (torch, torch_f2: about 6 fps) and a 2-frame brazier. Pillars are 1×2 and the big crystal 2×2, with their foot at the bottom; crystals, rubble and braziers have transparent backgrounds for a decor layer.';
