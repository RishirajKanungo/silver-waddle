// The town tileset (tiles_town): house walls (plaster, timber frame, stone), terracotta and slate
// roofs, windows, doors, awnings, shop signs, a market stall, a fountain, a well, lamp posts, barrels,
// crates, planters, benches, a picket fence and cobblestones (a corner terrain against grass).
// Sunlit and warm, lit from the top-left; walls and props carry their own sel-out edges.
import type { ArtModule, SheetDef } from '../types';
import { Img, blit, ellipse, line, once, outline, poly, rect, hline, vline, darker, lighter, toRGBA } from './lib';
import { A, AU, CM, CR, D, E, F, GD, INK, L, MO, N, PI, RO, S, ST, Sheet, T, TC, TERRAIN, TERRAIN_AT, W, bayer, cornerField, flower, h2, m16, shadePx, tile, twinkle } from './world_lib';
import { grassPx, rockChunks } from './world_overworld';

type Ramp = readonly number[];

// ======================================================================================== cobbles
const cobbleChunks = rockChunks([[2.5, 2.5], [8, 1.5], [13.5, 3], [5, 7.5], [10.5, 7], [1, 12], [7, 12.5], [12.5, 12], [15.5, 8.5]], 1.05);
/** rounded cobbles: bevelled warm-grey stones, a few beige ones, soft grout */
export function cobblePx(x: number, y: number, v = 0) {
  const [k, id] = cobbleChunks(x, y);
  const beige = v > 0 && (id * 3 + v) % 5 === 1;
  if (k === 0) return v === 2 && h2(x, y, 9) < 0.3 ? MO[1] : S[1];
  if (k === 1) return beige ? E[2] : S[2];
  if (k === 3) return beige ? E[4] : S[4];
  if (beige) return E[3];
  return (id * 5 + v) % 4 === 0 ? (bayer(x, y) < 0.5 ? S[2] : S[3]) : S[3];
}
function cobbleTile(v: number) {
  const img = tile((x, y) => cobblePx(x, y, v));
  if (v === 1) {
    // a drain grate set into the street
    rect(img, 4, 5, 8, 6, ST[0]);
    for (let x = 5; x < 11; x += 2) vline(img, x, 6, 9, ST[2]);
    hline(img, 4, 11, 5, ST[3]);
  }
  return img;
}
/** Grass/cobble transition: a curb of edge stones, the turf's lit lip and its shadow on the street. */
function cobbleEdge(cn: number[]) {
  const f = (x: number, y: number) => cornerField(cn, x, y, 45, 0.16);
  return tile((x, y) => {
    const v = f(x, y);
    const st = (a: number, b: number) => f(a, b) > 0.5;
    if (v > 0.5) {
      // the curb: a ring of edge stones
      if (v < 0.57) {
        if (!st(x, y - 1) || !st(x - 1, y)) return S[4];
        if (!st(x + 1, y) || !st(x, y + 1)) return S[1];
        return (Math.floor(x / 3) + Math.floor(y / 3)) % 2 ? S[3] : S[2];
      }
      if (v < 0.6) return S[1];
      const c = cobblePx(x, y);
      if (!st(x, y - 4) || !st(x - 3, y)) return darker(c, 1);
      return c;
    }
    if (st(x, y + 1)) return F[1];
    if (st(x, y - 1) || st(x - 1, y)) return F[4];
    if (st(x + 1, y)) return F[2];
    return grassPx(x, y);
  });
}

// ======================================================================================== roofs
/** roof material: a pixel function for the slope texture plus its ramp */
interface RoofMat {
  r: Ramp;
  px: (x: number, y: number) => number;
}
const TERRA: RoofMat = {
  r: TC,
  // barrel tiles: 4-px ribs lit on the left, courses of 4 px with a rounded lit lip over a shadow
  px: (x, y) => {
    const course = Math.floor(y / 4), cy = m16(y) % 4;
    const cx = m16(x + (course % 2) * 2) % 4;
    const dim = h2(Math.floor(m16(x + (course % 2) * 2) / 4), course, 3) < 0.2;
    if (cy === 0) return cx === 3 ? TC[0] : TC[1];
    if (cx === 3) return TC[1];
    if (cy === 3) return cx === 1 ? TC[4] : cx === 0 ? TC[3] : TC[2];
    if (cx === 0) return dim ? TC[2] : TC[3];
    if (cx === 1) return dim ? TC[2] : TC[3];
    return TC[2];
  },
};
const SLATE: RoofMat = {
  r: N,
  // flat slates 5 px wide, 4 px courses, staggered; lit top edge, dark joint, a few lighter slates
  px: (x, y) => {
    const course = Math.floor(m16(y) / 4), cy = m16(y) % 4;
    const off = [0, 3, 1, 4][course];
    const bx = m16(x + off);
    const w = bx < 5 ? 5 : bx < 10 ? 5 : 6;
    const lx = bx < 5 ? bx : bx < 10 ? bx - 5 : bx - 10;
    const id = (bx < 5 ? 0 : bx < 10 ? 1 : 2) + course * 3;
    if (cy === 0) return N[1];
    if (lx === w - 1) return N[1];
    if (cy === 1) return lx === 0 ? N[4] : N[3];
    if (h2(id, 0, 7) < 0.25) return cy === 3 ? N[2] : N[3];
    return cy === 3 ? N[1] : N[2];
  },
};
/**
 * A 3×3 roof block (48×48): a ridge row (the ridge cap, the far slope's sliver above it), a slope row
 * that may repeat, and an eave row ending in a fascia board. Verge boards run down the gable ends.
 */
function roofBlock(m: RoofMat): Img {
  const img = new Img(48, 48);
  const r = m.r;
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      let c: number;
      if (y < 2) c = 0; // sky / ground beyond the ridge
      else if (y === 2) c = r[0];
      else if (y < 6) c = [r[4], r[3], r[2]][y - 3]; // ridge cap, a lit cylinder
      else if (y === 6) c = r[0];
      else if (y === 7) c = r[1];
      else if (y < 43) c = m.px(x, y);
      else c = [L[4], L[3], L[2], L[1], L[0]][y - 43]; // fascia board under the eaves
      // ridge cap segments
      if (y >= 3 && y <= 5 && m16(x) === 15) c = r[1];
      // verge boards on the gable ends
      if (y > 2) {
        if (x === 0) c = L[0];
        else if (x === 1) c = y < 43 ? L[4] : c;
        else if (x === 2) c = y < 43 ? L[2] : c;
        else if (x === 47) c = INK;
        else if (x === 46) c = y < 43 ? L[1] : c;
        else if (x === 45) c = y < 43 ? L[2] : c;
      }
      if (c) img.set(x, y, c);
    }
  // rounded ridge ends
  for (const x of [0, 47]) {
    img.set(x, 2, 0);
    img.set(x, 3, x ? INK : L[0]);
  }
  return img;
}
/** a chimney (overlay on a roof slope) */
function chimney() {
  const img = new Img(T, T);
  rect(img, 4, 2, 7, 12, S[3]);
  for (let y = 4; y < 14; y += 3) hline(img, 4, 10, y, S[1]);
  for (let y = 2; y < 14; y++) img.set(y % 6 < 3 ? 7 : 8, y, S[1]);
  vline(img, 4, 2, 13, S[4]);
  vline(img, 10, 2, 13, S[1]);
  rect(img, 3, 1, 9, 2, S[4]);
  hline(img, 3, 11, 2, S[2]);
  hline(img, 5, 9, 1, INK);
  // its shadow on the roof below
  hline(img, 5, 12, 14, TC[0]);
  hline(img, 6, 12, 15, TC[1]);
  // a wisp of smoke
  for (const [x, y] of [[9, 0], [10, -1]]) img.set(x, y, A[3]);
  return outline(img, { ignore: [TC[0], TC[1]] });
}
/** a dormer window (overlay on a roof slope) */
function dormer() {
  const img = new Img(T, T);
  poly(img, [[8, 1], [15, 7], [1, 7]], (x) => (x < 8 ? TC[3] : TC[1]));
  hline(img, 2, 13, 7, L[1]);
  rect(img, 3, 8, 10, 7, E[4]);
  vline(img, 3, 8, 14, A[4]);
  vline(img, 12, 8, 14, D[3]);
  rect(img, 5, 9, 6, 5, N[1]);
  vline(img, 8, 9, 13, L[2]);
  hline(img, 5, 10, 11, L[2]);
  img.set(6, 10, N[3]);
  img.set(5, 9, N[3]);
  hline(img, 2, 13, 15, TC[0]);
  return outline(img, { ignore: [TC[0]] });
}

// ======================================================================================== walls
type WallKind = 'plaster' | 'timber' | 'stone';
const PLASTER = (x: number, y: number) => {
  const n = h2(x, y, 31);
  if (n < 0.04) return E[3];
  if (n > 0.985) return RO[4];
  return E[4];
};
function wallPx(kind: WallKind, x: number, y: number, row: 'top' | 'bottom') {
  const X = m16(x), Y = m16(y);
  if (kind === 'stone') {
    const course = Math.floor(Y / 5), cy = Y % 5, ry = row === 'top' ? course : course + 3;
    const off = [0, 5, 2, 7, 3, 6][ry % 6];
    const bx = m16(X + off), w = bx < 7 ? 7 : 9, lx = bx < 7 ? bx : bx - 7;
    if (cy === 4 || lx === w - 1) return S[1];
    if (cy === 0 || lx === 0) return S[4];
    if (cy === 3 || lx === w - 2) return S[2];
    return h2(Math.floor(bx / 7), ry, 4) < 0.3 ? E[3] : S[3];
  }
  if (kind === 'timber') {
    // dark beams: a top plate, a mid rail and posts, with plaster panels and a diagonal brace
    const beam = L[1], lit = L[2];
    if (row === 'top' && (Y === 13 || Y === 14)) return Y === 13 ? lit : beam;
    if (row === 'bottom' && (Y === 0 || Y === 1)) return Y === 0 ? lit : beam;
    if (X === 7 || X === 8) return X === 7 ? lit : beam;
    if (row === 'top' && Math.abs(X - (Y < 13 ? Y : 99)) <= 0 && X < 7) return lit;
    if (row === 'top' && Math.abs(X - (Y < 13 ? Y : 99)) === 1 && X < 7) return beam;
    return PLASTER(x, y);
  }
  return PLASTER(x, y);
}
/** wall tiles for one material: 'top' rows carry the eave's shadow, 'bottom' rows the foundation */
function wallTile(kind: WallKind, part: 'l' | 'm' | 'r', row: 'top' | 'bottom') {
  const img = tile((x, y) => {
    let c = wallPx(kind, x, y, row);
    if (row === 'bottom' && y >= 12) {
      // stone foundation with a lit top edge, then the contact line
      c = y === 12 ? S[4] : y === 15 ? INK : (x + (y === 14 ? 3 : 0)) % 6 === 5 ? S[1] : y === 14 ? S[2] : S[3];
    }
    // corners: quoins lit on the left, shaded on the right
    if (part === 'l' && x < 3 && !(row === 'bottom' && y >= 12)) c = x === 0 ? S[0] : (Math.floor(y / 4) % 2 ? x === 1 : true) ? S[4] : S[3];
    if (part === 'r' && x > 12 && !(row === 'bottom' && y >= 12)) c = x === 15 ? INK : (Math.floor(y / 4) % 2 ? x === 14 : true) ? S[2] : S[1];
    if (part === 'l' && x < 3 && (y % 4 === 3)) c = x === 0 ? S[0] : S[2];
    if (part === 'r' && x > 12 && (y % 4 === 3)) c = x === 15 ? INK : S[0];
    if (part === 'l' && x === 0 && row === 'bottom' && y >= 12) c = S[0];
    if (part === 'r' && x === 15 && row === 'bottom' && y >= 12) c = INK;
    return c;
  });
  if (row === 'top') {
    // the eave's shadow: two steps right under it, one step fading below
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 16; x++) {
        if (y < 2) shadePx(img, x, y, 2);
        else if (y < 4 || bayer(x, y) < (6 - y) / 3) shadePx(img, x, y, 1);
      }
  }
  // bare bricks showing through old plaster
  if (kind === 'plaster' && part === 'm' && row === 'bottom')
    for (const [bx, by] of [[3, 8], [6, 9], [4, 10]]) {
      hline(img, bx, bx + 2, by, TC[2]);
      img.set(bx + 3, by, TC[1]);
    }
  return img;
}

// ======================================================================================== openings
function windowImg(lit: boolean, box: boolean) {
  const img = new Img(T, T);
  // stone surround with a lit top and a sill
  rect(img, 3, 2, 10, 10, S[3]);
  hline(img, 3, 12, 2, S[4]);
  vline(img, 3, 2, 11, S[4]);
  vline(img, 12, 3, 11, S[1]);
  // glass panes, a mullion cross and a reflection
  for (let y = 4; y < 11; y++)
    for (let x = 5; x < 11; x++) {
      let c: number;
      if (lit) c = y < 6 ? GD[4] : (x + y) % 5 === 0 ? GD[4] : GD[3];
      else c = x + y < 12 ? N[3] : x + y < 15 ? N[2] : N[1];
      img.set(x, y, c);
    }
  if (!lit) for (const [x, y] of [[6, 5], [5, 6], [9, 8]]) img.set(x, y, A[4]);
  vline(img, 7, 4, 10, lit ? L[1] : L[2]);
  hline(img, 5, 10, 7, lit ? L[1] : L[2]);
  hline(img, 5, 10, 4, lit ? L[2] : L[1]);
  // sill
  hline(img, 2, 13, 11, S[4]);
  hline(img, 2, 13, 12, S[2]);
  if (box) {
    rect(img, 3, 13, 10, 3, L[2]);
    hline(img, 3, 12, 13, L[3]);
    hline(img, 3, 12, 15, L[1]);
    for (const [x, c] of [[4, RO[3]], [6, GD[3]], [8, RO[4]], [10, A[4]], [12, RO[3]]] as const) {
      img.set(x, 12, F[3]);
      img.set(x, 11, c);
      img.set(x - 1, 12, F[2]);
      img.set(x + 1, 12, F[4]);
    }
  }
  return outline(img);
}
function doorImg(kind: 'wood' | 'open' | 'shop' | 'arch') {
  const img = new Img(T, T);
  const archTop = kind === 'arch' ? 2 : 3;
  const inside = (x: number, y: number) => x >= 4 && x <= 11 && y >= 5 && y <= 15 && (y >= 7 || (x - 7.5) ** 2 + ((y - 7) * 1.6) ** 2 < 17);
  // frame: stone or timber
  for (let y = archTop; y < 16; y++)
    for (let x = 2; x < 14; x++) {
      const outer = y >= 6 || (x - 7.5) ** 2 + ((y - 6) * 1.25) ** 2 < 34;
      if (!outer) continue;
      img.set(x, y, kind === 'arch' ? (x < 5 ? S[4] : x > 10 ? S[2] : S[3]) : x < 4 ? L[3] : x > 11 ? L[1] : L[2]);
    }
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      if (!inside(x, y)) continue;
      let c: number;
      if (kind === 'open') c = y > 13 ? D[1] : y > 11 ? V0() : INK;
      else if (kind === 'shop') c = y < 10 ? (x === 7 || x === 8 ? L[1] : (x + y) % 4 === 0 ? GD[4] : GD[3]) : x === 7 || x === 8 ? L[0] : x < 7 ? L[3] : L[2];
      else {
        const plank = (x - 4) % 3;
        c = kind === 'arch' ? (plank === 2 ? CM[1] : plank === 0 ? CM[3] : CM[2]) : plank === 2 ? L[1] : plank === 0 ? L[3] : L[2];
      }
      img.set(x, y, c);
    }
  if (kind === 'wood' || kind === 'arch') {
    for (const y of [8, 12]) hline(img, 4, 11, y, ST[1]);
    img.set(10, 10, GD[4]);
    img.set(10, 11, GD[2]);
  }
  if (kind === 'shop') {
    hline(img, 4, 11, 10, L[0]);
    img.set(9, 12, GD[4]);
    img.set(6, 12, GD[4]);
  }
  if (kind === 'open') {
    // warm light spilling over the threshold
    hline(img, 5, 10, 15, GD[2]);
    hline(img, 6, 9, 14, AU[1]);
  }
  // step
  hline(img, 2, 13, 15, S[3]);
  img.set(2, 15, S[4]);
  return outline(img);
}
const V0 = () => D[0];
function awning(part: 'l' | 'm' | 'r', ramp: Ramp) {
  const img = new Img(T, T);
  // striped canvas sloping out from the wall, with a scalloped front edge
  for (let y = 1; y < 12; y++)
    for (let x = 0; x < 16; x++) {
      if (part === 'l' && x < 1) continue;
      if (part === 'r' && x > 14) continue;
      const stripe = Math.floor(m16(x) / 4) % 2;
      const sc = y >= 9 && (y - 9) > Math.abs((m16(x) % 4) - 1.5) * 1.6;
      if (sc) continue;
      let c = stripe ? A[4] : ramp[2];
      if (y < 3) c = stripe ? A[3] : ramp[1];
      else if (y > 8) c = stripe ? A[3] : ramp[1];
      else if (y === 3) c = stripe ? A[4] : ramp[3];
      img.set(x, y, c);
    }
  hline(img, part === 'l' ? 1 : 0, part === 'r' ? 14 : 15, 1, L[1]);
  // the shadow it throws on the wall behind
  for (let x = part === 'l' ? 1 : 0; x <= (part === 'r' ? 14 : 15); x++) {
    if (!img.get(x, 12)) img.set(x, 12, D[1]);
    if (!img.get(x, 13) && (x + 1) % 2) img.set(x, 13, D[1]);
  }
  if (part === 'l') vline(img, 1, 1, 10, ramp[0]);
  if (part === 'r') vline(img, 14, 1, 10, ramp[0]);
  return outline(img, { ignore: [D[1]] });
}
function shopSign(kind: 'inn' | 'item' | 'weapon' | 'armor') {
  const img = new Img(T, T);
  // iron bracket from the wall, chains, and a wooden board
  hline(img, 1, 13, 1, ST[1]);
  img.set(0, 1, ST[2]);
  img.set(13, 0, ST[2]);
  line(img, 2, 2, 5, 1, ST[1]);
  for (const x of [3, 11]) vline(img, x, 2, 3, ST[2]);
  rect(img, 2, 4, 12, 10, L[2]);
  hline(img, 2, 13, 4, L[4]);
  vline(img, 2, 4, 13, L[3]);
  hline(img, 2, 13, 13, L[1]);
  vline(img, 13, 4, 13, L[1]);
  hline(img, 3, 12, 8, L[1]);
  // the emblem
  if (kind === 'inn') {
    // a frothing mug
    rect(img, 5, 7, 5, 5, GD[3]);
    vline(img, 9, 7, 11, GD[2]);
    hline(img, 5, 9, 6, A[4]);
    hline(img, 6, 8, 5, A[4]);
    vline(img, 10, 8, 10, GD[2]);
    img.set(11, 9, GD[2]);
    img.set(6, 8, GD[4]);
  } else if (kind === 'item') {
    // a potion flask
    ellipse(img, 7.5, 9.5, 3, 2.5, (x, y) => (x < 7 && y < 9 ? CR[4] : x > 8 ? CR[2] : CR[3]));
    rect(img, 6, 5, 3, 3, A[3]);
    hline(img, 6, 8, 5, L[3]);
    img.set(6, 9, A[4]);
  } else if (kind === 'weapon') {
    // a sword
    line(img, 4, 11, 10, 5, ST[4]);
    line(img, 5, 11, 11, 5, ST[2]);
    line(img, 4, 9, 6, 11, GD[3]);
    img.set(3, 12, L[1]);
    img.set(11, 4, A[4]);
  } else {
    // a crested shield
    poly(img, [[5, 5], [11, 5], [11, 9], [8, 12], [5, 9]], (x) => (x < 8 ? N[3] : N[2]));
    vline(img, 8, 6, 10, GD[3]);
    hline(img, 6, 10, 7, GD[3]);
    hline(img, 5, 10, 5, A[4]);
  }
  return outline(img);
}

// ======================================================================================== props
function lampPost(lit: boolean): Img {
  const img = new Img(16, 32);
  // post, ring and a 4-pane lantern with a little roof
  rect(img, 7, 12, 2, 17, ST[1]);
  vline(img, 7, 12, 28, ST[2]);
  rect(img, 6, 26, 4, 3, ST[1]);
  hline(img, 6, 9, 26, ST[3]);
  rect(img, 5, 29, 6, 2, ST[1]);
  hline(img, 5, 10, 29, ST[2]);
  rect(img, 5, 4, 6, 7, lit ? GD[3] : N[2]);
  if (lit) {
    rect(img, 6, 5, 4, 5, GD[4]);
    img.set(7, 7, A[4]);
    img.set(8, 6, A[4]);
  } else {
    img.set(6, 5, A[3]);
    img.set(6, 6, N[3]);
  }
  vline(img, 5, 4, 10, ST[2]);
  vline(img, 10, 4, 10, ST[0]);
  vline(img, 8, 4, 10, ST[1]);
  hline(img, 5, 10, 11, ST[1]);
  poly(img, [[8, 0], [12, 4], [4, 4]], (x) => (x < 8 ? ST[3] : ST[1]));
  hline(img, 4, 11, 4, ST[0]);
  img.set(8, 0, GD[3]);
  const o = outline(img);
  if (lit) for (const [x, y] of [[3, 6], [12, 6], [8, 13]]) if (!o.get(x, y)) o.set(x, y, GD[4]);
  return o;
}
function fountainBlock(frame: number): Img {
  const img = new Img(48, 48);
  const cx = 24, cy = 31;
  // the basin: a lit stone rim (an elliptical ring), its front wall, water inside
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      const nx = (x + 0.5 - cx) / 22, ny = (y + 0.5 - cy) / 12;
      const d = Math.hypot(nx, ny);
      const front = y > cy && Math.abs(nx) < 1;
      // front wall under the rim
      const wy = cy + Math.sqrt(Math.max(0, 1 - nx * nx)) * 12;
      if (front && y >= wy && y < wy + 6 && Math.abs(nx) <= 1) {
        const k = y - wy;
        img.set(x, y, k < 1 ? S[1] : k > 4 ? INK : nx < -0.6 ? S[3] : nx > 0.6 ? S[1] : S[2]);
        if (k >= 1 && k <= 4 && m16(x + 2) % 6 === 0) img.set(x, y, S[1]);
        continue;
      }
      if (d > 1) continue;
      if (d > 0.84) img.set(x, y, ny < 0 ? (nx < 0.3 ? S[4] : S[3]) : nx < -0.2 ? S[3] : S[2]);
      else if (d > 0.79) img.set(x, y, S[0]);
      else {
        // water: deeper at the back (in the rim's shadow), ripples drifting out from the centre
        const rr = Math.hypot(nx, ny * 1.1);
        let c: number = ny < -0.55 ? W[1] : W[2];
        const ring = (rr * 9 - frame * 1.5) % 3;
        if (ring < 0.5 && rr > 0.2) c = W[3];
        if (ring < 0.25 && rr > 0.3 && nx < 0) c = W[4];
        img.set(x, y, c);
      }
    }
  // the central column and bowl
  for (let y = 12; y < 33; y++)
    for (let x = 21; x < 27; x++) img.set(x, y, x < 23 ? S[4] : x < 25 ? S[3] : S[1]);
  hline(img, 21, 26, 32, S[0]);
  ellipse(img, cx, 12, 8, 3.2, (x, y) => (y < 12 ? (x < cx ? S[4] : S[3]) : x < cx - 2 ? S[3] : S[2]));
  ellipse(img, cx, 11.5, 6, 1.8, W[3]);
  hline(img, 18, 30, 15, S[1]);
  // the spout and falling water (two frames)
  rect(img, 23, 3, 2, 8, A[4]);
  img.set(24, 2, A[4]);
  img.set(23, 2, W[4]);
  const drops = frame
    ? [[19, 7], [29, 7], [17, 10], [31, 10], [16, 14], [32, 15], [16, 19], [32, 18], [21, 4], [27, 4]]
    : [[20, 6], [28, 6], [18, 8], [30, 8], [16, 12], [32, 12], [15, 17], [33, 17], [22, 3], [26, 3]];
  for (const [x, y] of drops) {
    img.set(x, y, A[4]);
    img.set(x, y + 1, W[4]);
  }
  for (const [x, y] of frame ? [[17, 22], [31, 23], [24, 25]] : [[16, 23], [32, 22], [20, 26]]) {
    img.set(x, y, A[4]);
    img.set(x - 1, y, W[4]);
    img.set(x + 1, y, W[4]);
  }
  return outline(img, { ignore: [A[4], W[4]] });
}
function wellBlock(): Img {
  const img = new Img(32, 32);
  const cx = 16, cy = 22;
  // stone ring and its front wall
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      const nx = (x + 0.5 - cx) / 11, ny = (y + 0.5 - cy) / 5.5;
      const d = Math.hypot(nx, ny);
      const wy = cy + Math.sqrt(Math.max(0, 1 - nx * nx)) * 5.5;
      if (y > cy && Math.abs(nx) <= 1 && y >= wy && y < wy + 6) {
        const k = y - wy, brick = (Math.floor(x / 4) + Math.floor(k / 3)) % 2;
        img.set(x, y, k > 4.5 ? INK : nx < -0.5 ? S[4] : brick ? S[3] : S[2]);
        if (m16(x) % 4 === 3) img.set(x, y, S[1]);
        continue;
      }
      if (d > 1) continue;
      img.set(x, y, d > 0.7 ? (ny < 0 ? S[4] : S[3]) : d > 0.62 ? S[1] : d > 0.4 ? INK : W[1]);
    }
  img.set(15, 21, W[3]);
  // posts and a small terracotta roof
  for (const x of [5, 25]) {
    rect(img, x, 6, 2, 18, L[2]);
    vline(img, x, 6, 23, L[3]);
  }
  hline(img, 6, 25, 9, L[1]);
  // windlass, rope and bucket
  rect(img, 7, 8, 18, 2, L[2]);
  hline(img, 7, 24, 8, L[3]);
  vline(img, 16, 10, 15, AU[3]);
  rect(img, 14, 15, 5, 4, L[2]);
  hline(img, 14, 18, 15, ST[3]);
  hline(img, 14, 18, 18, ST[1]);
  poly(img, [[16, 0], [29, 7], [3, 7]], (x, y) => (y === 7 ? TC[1] : x < 16 ? (y % 2 ? TC[3] : TC[4]) : y % 2 ? TC[2] : TC[3]));
  vline(img, 16, 0, 6, TC[1]);
  return outline(img);
}
function stallBlock(): Img {
  const img = new Img(48, 32);
  // poles
  for (const x of [3, 43]) {
    rect(img, x, 6, 2, 24, L[2]);
    vline(img, x, 6, 29, L[3]);
  }
  // canopy: rose and white stripes, a lit front valance with scallops
  for (let y = 1; y < 12; y++)
    for (let x = 1; x < 47; x++) {
      const stripe = Math.floor((x - 1) / 5) % 2;
      const lift = Math.round(Math.abs(x - 24) / 12);
      if (y < 1 + lift) continue;
      const scal = y >= 9 && y - 9 > Math.abs(((x - 1) % 5) - 2) * 1.2;
      if (scal) continue;
      let c = stripe ? A[4] : RO[2];
      if (y < 4) c = stripe ? A[3] : RO[1];
      if (y >= 8) c = stripe ? A[3] : RO[1];
      if (y === 8) c = stripe ? A[4] : RO[3];
      img.set(x, y, c);
    }
  // shade under the canopy on the back wall of the stall
  rect(img, 5, 12, 38, 7, L[0]);
  for (let x = 6; x < 42; x += 7) vline(img, x, 13, 18, L[1]);
  // counter with goods
  rect(img, 2, 19, 44, 3, L[3]);
  hline(img, 2, 45, 19, L[4]);
  rect(img, 3, 22, 42, 8, L[2]);
  for (let x = 4; x < 45; x += 6) vline(img, x, 22, 29, L[1]);
  hline(img, 3, 44, 29, L[0]);
  const fruit = (x: number, y: number, r: Ramp) => {
    img.set(x, y, r[3]);
    img.set(x + 1, y, r[2]);
    img.set(x, y + 1, r[2]);
    img.set(x + 1, y + 1, r[1]);
    img.set(x, y - 1 + 0, r[3]);
    img.set(x, y, r[4]);
  };
  // crates of apples, oranges, greens; bread; a scale
  for (const [x0, r] of [[6, CM], [16, TC], [26, F]] as const) {
    rect(img, x0 - 1, 16, 9, 3, L[1]);
    for (let k = 0; k < 4; k++) fruit(x0 + k * 2, 15 + (k % 2), r);
  }
  for (const x of [35, 38]) {
    ellipse(img, x, 16.5, 2.2, 1.5, (xx, yy) => (yy < 16 ? AU[4] : AU[3]));
    img.set(x - 1, 17, AU[2]);
  }
  vline(img, 41, 13, 18, GD[2]);
  hline(img, 39, 43, 13, GD[3]);
  return outline(img);
}
function barrel(open: boolean) {
  const img = new Img(T, T);
  for (let y = 4; y < 15; y++)
    for (let x = 3; x < 13; x++) {
      const bulge = y > 5 && y < 13 ? 0 : 1;
      if (x < 3 + bulge || x > 12 - bulge) continue;
      const u = (x - 3) / 9;
      img.set(x, y, u < 0.25 ? L[3] : u < 0.6 ? L[2] : L[1]);
    }
  for (const y of [6, 11]) hline(img, 3, 12, y, ST[1]);
  for (const y of [6, 11]) img.set(4, y, ST[3]);
  ellipse(img, 7.5, 4, 4.5, 1.8, open ? (x, y) => (y < 4 ? L[1] : W[2]) : (x) => (x < 7 ? L[4] : L[3]));
  if (open) {
    img.set(6, 4, W[4]);
    hline(img, 4, 11, 3, L[3]);
  } else hline(img, 5, 10, 4, L[2]);
  return outline(img);
}
function crate(open: boolean) {
  const img = new Img(T, T);
  // top face (lit) and front face of a box seen from above-front
  rect(img, 2, 3, 12, 4, L[3]);
  hline(img, 2, 13, 3, L[4]);
  rect(img, 2, 7, 12, 8, L[2]);
  hline(img, 2, 13, 7, L[1]);
  for (const y of [10, 13]) hline(img, 3, 12, y, L[1]);
  vline(img, 2, 7, 14, L[3]);
  vline(img, 13, 7, 14, L[1]);
  line(img, 3, 14, 12, 8, L[3]);
  if (open) {
    rect(img, 3, 4, 10, 3, L[0]);
    for (const [x, r] of [[4, CM], [7, GD], [10, CM]] as const) {
      img.set(x, 4, r[4]);
      img.set(x + 1, 4, r[3]);
      img.set(x, 5, r[3]);
      img.set(x + 1, 5, r[2]);
    }
  } else for (const x of [5, 10]) vline(img, x, 3, 6, L[2]);
  return outline(img);
}
function planter() {
  const img = new Img(T, T);
  rect(img, 2, 9, 12, 6, S[3]);
  hline(img, 2, 13, 9, S[4]);
  vline(img, 13, 10, 14, S[1]);
  hline(img, 2, 13, 14, S[1]);
  hline(img, 3, 12, 10, E[1]);
  const fl: [number, number, number, number][] = [[4, 6, RO[3], GD[4]], [8, 4, GD[3], AU[2]], [11, 6, A[4], GD[3]], [6, 8, RO[4], GD[3]], [10, 8, V(3), A[4]]];
  for (const [x, y] of fl) {
    img.set(x, y + 2, F[2]);
    img.set(x + 1, y + 2, F[3]);
    img.set(x - 1, y + 3, F[3]);
  }
  for (const [x, y, p, c] of fl) flower(img, x, y, p, c, F[2]);
  return outline(img);
}
const V = (k: number) => [99, 100, 101, 102, 103][k];
function bench(): Img {
  const img = new Img(32, 16);
  // back rest, seat and legs
  rect(img, 2, 3, 28, 3, L[3]);
  hline(img, 2, 29, 3, L[4]);
  hline(img, 2, 29, 5, L[1]);
  rect(img, 2, 8, 28, 3, L[3]);
  hline(img, 2, 29, 8, L[4]);
  hline(img, 2, 29, 10, L[2]);
  hline(img, 2, 29, 11, L[0]);
  for (const x of [4, 26]) {
    rect(img, x, 6, 2, 2, ST[1]);
    rect(img, x, 11, 2, 4, ST[1]);
    vline(img, x, 11, 14, ST[2]);
  }
  return outline(img);
}
function picket(part: 'l' | 'm' | 'r' | 'post') {
  const img = new Img(T, T);
  const rails = part === 'l' ? [6, 15] : part === 'r' ? [0, 9] : part === 'm' ? [0, 15] : null;
  if (rails) for (const y of [7, 11]) {
    hline(img, rails[0], rails[1], y, A[3]);
    hline(img, rails[0], rails[1], y + 1, A[1]);
  }
  const xs = part === 'post' ? [6] : part === 'l' ? [6, 11] : part === 'r' ? [2, 7] : [1, 6, 11];
  for (const x of xs) {
    const w = part === 'post' ? 4 : 3;
    rect(img, x, 4, w, 11, A[3]);
    vline(img, x, 4, 14, A[4]);
    vline(img, x + w - 1, 4, 14, A[2]);
    img.set(x + 1, 3, A[4]);
    if (w === 4) img.set(x + 2, 3, A[3]);
    hline(img, x, x + w - 1, 14, A[1]);
  }
  return outline(img);
}

// ======================================================================================== sheet
function build() {
  const S8 = new Sheet(8);
  const put = S8.put.bind(S8);
  const rows3 = (p: string) => [
    [`${p}_ridge_l`, `${p}_ridge`, `${p}_ridge_r`],
    [`${p}_l`, `${p}`, `${p}_r`],
    [`${p}_eave_l`, `${p}_eave`, `${p}_eave_r`],
  ];
  S8.block(0, 0, roofBlock(TERRA), rows3('roof_red'));
  S8.block(3, 0, roofBlock(SLATE), rows3('roof_slate'));
  const walls: [WallKind, number][] = [['plaster', 6], ['timber', 9], ['stone', 12]];
  for (const [k, c0] of walls)
    (['l', 'm', 'r'] as const).forEach((p, i) => {
      const suf = p === 'm' ? '' : `_${p}`;
      put(`wall_${k}_top${suf}`, c0 + i, 0, wallTile(k, p, 'top'));
      put(`wall_${k}${suf}`, c0 + i, 1, wallTile(k, p, 'bottom'));
    });
  put('chimney', 15, 0, chimney());
  put('dormer', 15, 1, dormer());
  put('window', 6, 2, windowImg(false, false));
  put('window_lit', 7, 2, windowImg(true, false));
  put('window_box', 8, 2, windowImg(false, true));
  put('window_box_lit', 9, 2, windowImg(true, true));
  put('door', 10, 2, doorImg('wood'));
  put('door_open', 11, 2, doorImg('open'));
  put('door_shop', 12, 2, doorImg('shop'));
  put('door_arch', 13, 2, doorImg('arch'));
  S8.block(14, 2, lampPost(false), [['lamp_top'], ['lamp_bottom']]);
  put('lamp_top_lit', 15, 2, (() => {
    const t = new Img(T, T);
    blit(t, lampPost(true), 0, 0);
    return t;
  })());
  // cobble corner terrain at columns 0-5, rows 3-5
  for (const [n, cn] of TERRAIN) put(`cobble_${n}`, TERRAIN_AT[n][0], 3 + TERRAIN_AT[n][1], cobbleEdge(cn));
  const fountain = fountainBlock(0);
  S8.block(6, 3, fountain, [['fountain_tl', 'fountain_t', 'fountain_tr'], ['fountain_l', 'fountain_c', 'fountain_r'], ['fountain_bl', 'fountain_b', 'fountain_br']]);
  const f2 = fountainBlock(1);
  const cut = (img: Img, i: number, j: number) => {
    const t = new Img(T, T);
    blit(t, img, -i * T, -j * T);
    return t;
  };
  put('fountain_t_f2', 15, 3, cut(f2, 1, 0));
  put('fountain_c_f2', 15, 4, cut(f2, 1, 1));
  S8.block(9, 3, stallBlock(), [['stall_tl', 'stall_t', 'stall_tr'], ['stall_bl', 'stall_b', 'stall_br']]);
  S8.block(12, 3, wellBlock(), [['well_tl', 'well_tr'], ['well_bl', 'well_br']]);
  put('barrel', 14, 4, barrel(false));
  put('barrel_open', 3, 5, barrel(true));
  (['l', 'm', 'r'] as const).forEach((p, i) => put(`awning_red${p === 'm' ? '' : '_' + p}`, 9 + i, 5, awning(p, CM)));
  (['l', 'm', 'r'] as const).forEach((p, i) => put(`awning_teal${p === 'm' ? '' : '_' + p}`, 12 + i, 5, awning(p, CR)));
  put('crate', 15, 5, crate(false));
  put('cobble', 0, 6, cobbleTile(0));
  put('cobble2', 1, 6, cobbleTile(2));
  put('cobble_drain', 2, 6, cobbleTile(1));
  put('cobble3', 3, 6, tile((x, y) => cobblePx(x, y, 3)));
  put('crate_open', 4, 6, crate(true));
  put('planter', 5, 6, planter());
  put('sign_inn', 6, 6, shopSign('inn'));
  put('sign_item', 7, 6, shopSign('item'));
  put('sign_weapon', 8, 6, shopSign('weapon'));
  put('sign_armor', 9, 6, shopSign('armor'));
  S8.block(10, 6, bench(), [['bench_l', 'bench_r']]);
  put('fence_l', 12, 6, picket('l'));
  put('fence_m', 13, 6, picket('m'));
  put('fence_r', 14, 6, picket('r'));
  put('fence_post', 15, 6, picket('post'));
  put('flower_box', 0, 7, (() => {
    const w = windowImg(false, true);
    const t = new Img(T, T);
    for (let y = 11; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y - 8, w.get(x, y));
    return t;
  })());
  void [MO, PI, lighter, twinkle];
  return S8;
}

export const townSheet = once(build);
const sheet = townSheet();

export const ART: ArtModule = {
  sheets: [
    {
      def: {
        id: 'tiles_town',
        kind: 'tileset',
        title: 'Town tiles',
        file: 'assets/tiles/town.png',
        frameW: T,
        frameH: T,
        cols: sheet.cols,
        rows: sheet.rows,
        tiles: sheet.tiles,
        notes:
          'A house is a roof block over a wall block, 3 or more tiles wide. Roof (terracotta roof_red_* or blue slate roof_slate_*): a ridge row on top, any number of slope rows, then the eave row; use the _l and _r pieces at the gable ends. Walls (plaster, timber or stone): the wall_*_top row goes right under the eaves (it carries their shadow) and the plain wall_* row at the bottom (it carries the stone foundation); stack extra top-style rows for a taller house. Windows, doors, awnings, shop signs, the chimney, dormer and flower_box are overlays with transparent backgrounds: put them on a decor layer over the walls and roof (a door sits on the bottom wall row). Cobbles are a Match Corners terrain against grass (cobble_*, 15 tiles like the overworld path) with plain cobble, cobble2, cobble3 and cobble_drain fills. The fountain (3×3; fountain_t_f2 and fountain_c_f2 alternate with fountain_t and fountain_c at about 4 fps), well (2×2), market stall (3×2), lamp post (1×2; lamp_top_lit for night) and bench (2×1) have their foot on the bottom row.',
      } satisfies SheetDef,
      render: () => toRGBA(townSheet().img),
    },
  ],
};
