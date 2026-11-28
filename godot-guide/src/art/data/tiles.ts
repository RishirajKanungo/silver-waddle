// Tilesets: overworld (top-down terrain for Godot terrains), dungeon, and a side-view platform set.
// Every texture is a function of the pixel position modulo 16, so neighbouring tiles always meet
// seamlessly. Terrain transitions (path, water) come from a field interpolated between the four tile
// corners plus tile-periodic noise: two tiles that share a corner value also share the boundary.
import type { ArtModule, SheetDef } from '../types';
import { C, Img, RAMPS, ballShade, bayer, blit, ellipse, hash2, line, outline, poly, rect, rng, tnoise, toRGBA, hline, vline } from './lib';
import { sparkle } from './poses';
import { OVERWORLD_NOTES, overworldSheet } from './world_overworld';
import { Sheet as WSheet } from './world_lib';

const T = 16;
const PI = Math.PI;
type Px = (x: number, y: number) => number;
const tile = (f: Px) => {
  const img = new Img(T, T);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) img.set(x, y, f(x, y));
  return img;
};
const m16 = (v: number) => ((v % 16) + 16) % 16;

class Sheet {
  cols = 16;
  rows: number;
  img: Img;
  tiles: Record<string, number> = {};
  constructor(rows: number) {
    this.rows = rows;
    this.img = new Img(16 * T, rows * T);
  }
  put(name: string, col: number, row: number, t: Img) {
    if (col >= this.cols || row >= this.rows) throw new Error(`tile ${name} out of range`);
    blit(this.img, t, col * T, row * T);
    if (name) this.tiles[name] = row * this.cols + col;
  }
  /** a w×h block of tiles cut from a larger image, named name_<k> or by the names given */
  block(col: number, row: number, big: Img, names: string[][]) {
    names.forEach((r, j) =>
      r.forEach((n, i) => {
        const t = new Img(T, T);
        for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) t.set(x, y, big.get(i * T + x, j * T + y));
        this.put(n, col + i, row + j, t);
      }),
    );
  }
}

const G = RAMPS.green;

// ======================================================================================== dungeon
const flagstone = (x: number, y: number, seed = 0) => {
  x = m16(x);
  y = m16(y);
  const half = y < 8 ? 0 : 1;
  const bx = (x + half * 4) % 8, by = y % 8;
  if (bx === 7 || by === 7) return C.stn0;
  if (bx === 0 || by === 0) return C.stn2;
  const n = hash2(Math.floor((x + half * 4) / 8), half, seed);
  if (hash2(x, y, 17 + seed) < 0.05) return C.stn0;
  return n < 0.3 ? C.stn2 : C.stn1;
};
function wallFacePx(x: number, y: number) {
  // bricks 8×4 with mortar; lit from the top
  x = m16(x);
  const row = Math.floor(y / 4), ry = y % 4, bx = (x + (row % 2) * 4) % 8;
  if (ry === 3 || bx === 7) return C.ink;
  if (ry === 0) return C.stn3;
  if (bx === 0) return C.stn2;
  return y > 11 ? C.stn1 : C.stn2;
}
function wallTopBlock(): Img {
  // 3×3 wall-top block: dark top surface with a lit rim on the outer edges
  const img = new Img(48, 48);
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      let c: number = (m16(x) + m16(y)) % 8 === 0 ? C.stn0 : C.pur1;
      const e = Math.min(x, y, 47 - x, 47 - y);
      if (e === 0) c = C.ink;
      else if (e === 1) c = x === 1 || y === 1 ? C.stn3 : C.stn2;
      else if (e === 2) c = C.stn1;
      img.set(x, y, c);
    }
  return img;
}
function wallInner(corner: 'tl' | 'tr' | 'bl' | 'br') {
  // a wall top tile whose single corner turns inward (the wall continues on two sides)
  const img = tile((x, y) => ((m16(x) + m16(y)) % 8 === 0 ? C.stn0 : C.pur1));
  const cx = corner.endsWith('l') ? 0 : 15, cy = corner.startsWith('t') ? 0 : 15;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const e = Math.max(Math.abs(x - cx), Math.abs(y - cy));
      if (e === 0) img.set(x, y, C.ink);
      else if (e === 1 && (Math.abs(x - cx) <= 1 && Math.abs(y - cy) <= 1)) img.set(x, y, C.stn3);
      else if (e === 2 && Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2) img.set(x, y, C.stn1);
    }
  return img;
}
function wallFace(part: 'l' | 'm' | 'r') {
  return tile((x, y) => {
    if (part === 'l' && x === 0) return C.ink;
    if (part === 'r' && x === 15) return C.ink;
    if (y === 15) return C.ink;
    return wallFacePx(x, y);
  });
}
function pitBlock(): Img {
  // 3×3 pit: the floor edge breaks into a dark shaft; the far (top) side shows the inner wall
  const img = new Img(48, 48);
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      const inside = x >= 4 && x < 44 && y >= 3 && y < 46;
      let c: number = flagstone(x, y);
      if (inside) {
        const depth = y - 3;
        c = depth < 6 ? (depth === 0 ? C.stn2 : depth < 3 ? C.stn1 : C.stn0) : depth < 9 ? C.pur1 : C.ink;
        if (depth >= 6 && depth < 9 && bayer(x, y) < 0.5) c = C.ink;
        if (x === 4 || x === 43) c = C.ink;
      } else if (x === 3 || x === 44 || y === 46 || y === 2) {
        c = y === 2 && x > 3 && x < 44 ? C.stn3 : x === 3 ? C.stn3 : C.stn2;
      }
      img.set(x, y, c);
    }
  return img;
}
function doorImg(open: boolean) {
  const img = wallFace('m');
  // arch
  for (let y = 2; y < 16; y++)
    for (let x = 3; x < 13; x++) {
      const inArch = y >= 5 || (x - 7.5) ** 2 + ((y - 5) * 1.4) ** 2 < 25;
      if (!inArch) continue;
      const edge = x === 3 || x === 12 || (y < 5 && (x - 7.5) ** 2 + ((y - 5) * 1.4) ** 2 > 16);
      if (edge) img.set(x, y, C.stn3);
      else if (open) img.set(x, y, y > 12 ? C.pur1 : C.ink);
      else img.set(x, y, x % 3 === 0 ? C.brn0 : x % 3 === 1 ? C.brn2 : C.brn1);
    }
  if (!open) {
    hline(img, 4, 11, 7, C.stn1);
    hline(img, 4, 11, 12, C.stn1);
    img.set(10, 10, C.gold2);
    img.set(10, 9, C.gold3);
  }
  return img;
}
function torchImg(frame: number) {
  const img = wallFace('m');
  rect(img, 7, 8, 2, 5, C.brn1);
  img.set(7, 8, C.brn2);
  hline(img, 6, 9, 8, C.stn2);
  // flame
  const f = frame === 0 ? [[7, 7, C.gold2], [8, 7, C.gold3], [7, 6, C.gold3], [8, 6, C.white], [7, 5, C.gold2], [8, 4, C.red3], [6, 6, C.red2], [9, 7, C.red2]] : [[7, 7, C.gold3], [8, 7, C.gold2], [8, 6, C.gold3], [7, 6, C.white], [8, 5, C.gold2], [7, 4, C.red3], [9, 6, C.red2], [6, 7, C.red2]];
  for (const [x, y, c] of f) img.set(x, y, c);
  // glow on the bricks
  for (const [x, y] of [[5, 5], [10, 5], [5, 9], [10, 9], [7, 3]]) if (img.get(x, y) !== C.ink) img.set(x, y, frame ? C.gold1 : C.brn2);
  return img;
}
function spikesImg(up: boolean) {
  const img = tile((x, y) => flagstone(x, y, 2));
  for (const [cx, cy] of [[4, 4], [11, 4], [4, 11], [11, 11]]) {
    rect(img, cx - 2, cy - 1, 4, 3, C.ink);
    if (up) {
      for (const dx of [-2, 0]) {
        vline(img, cx + dx, cy - 4, cy, C.stn3);
        vline(img, cx + dx + 1, cy - 4, cy, C.stn2);
        img.set(cx + dx, cy - 5, C.white);
      }
    } else {
      img.set(cx - 1, cy, C.stn1);
      img.set(cx + 1, cy, C.stn1);
    }
  }
  return img;
}
function plateImg(down: boolean) {
  const img = tile((x, y) => flagstone(x, y, 1));
  rect(img, 2, 2, 12, 12, C.stn0);
  rect(img, 3, 3 + (down ? 1 : 0), 10, 10 - (down ? 1 : 0), down ? C.brn1 : C.brn2);
  if (!down) {
    hline(img, 3, 12, 3, C.brn3);
    vline(img, 3, 3, 12, C.brn3);
    hline(img, 3, 12, 13, C.brn0);
  }
  img.set(8, 8, down ? C.gold1 : C.gold2);
  img.set(7, 8, down ? C.gold1 : C.gold3);
  return img;
}
function stairsDown() {
  return tile((x, y) => {
    if (x < 2 || x > 13) return x === 0 || x === 15 ? C.ink : C.stn1;
    const s = Math.floor(y / 4), ry = y % 4;
    const shade = [C.stn2, C.stn1, C.stn0, C.pur1][s];
    return ry === 0 ? (s < 2 ? C.stn3 : C.stn1) : ry === 3 ? C.ink : shade;
  });
}
function stairsUp() {
  return tile((x, y) => {
    if (x < 2 || x > 13) return x === 0 || x === 15 ? C.ink : C.stn1;
    const ry = y % 4;
    return ry === 0 ? C.stn3 : ry === 3 ? C.stn0 : y < 8 ? C.stn2 : C.stn2;
  });
}
function dungeon() {
  const S = new Sheet(5);
  S.put('floor', 0, 0, tile((x, y) => flagstone(x, y, 0)));
  S.put('floor2', 1, 0, tile((x, y) => flagstone(x, y, 5)));
  S.put('floor3', 2, 0, tile((x, y) => {
    const c = flagstone(x, y, 9);
    return c === C.stn1 && hash2(x, y, 2) < 0.18 ? C.grn1 : c;
  }));
  S.put('floor_cracked', 3, 0, (() => {
    const img = tile((x, y) => flagstone(x, y, 0));
    const pts: [number, number][] = [[2, 3], [5, 6], [8, 6], [10, 9], [13, 12], [8, 6], [7, 10], [5, 13]];
    for (let k = 0; k + 1 < pts.length; k++) line(img, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], C.ink);
    img.set(9, 7, C.stn3);
    return img;
  })());
  S.put('plate_up', 4, 0, plateImg(false));
  S.put('plate_down', 5, 0, plateImg(true));
  S.put('spikes_down', 6, 0, spikesImg(false));
  S.put('spikes_up', 7, 0, spikesImg(true));
  S.put('stairs_down', 8, 0, stairsDown());
  S.put('stairs_up', 9, 0, stairsUp());
  S.put('door_closed', 10, 0, doorImg(false));
  S.put('door_open', 11, 0, doorImg(true));
  S.put('torch', 12, 0, torchImg(0));
  S.put('torch_f2', 13, 0, torchImg(1));
  S.put('floor_dark', 14, 0, tile((x, y) => (flagstone(x, y, 3) === C.stn0 ? C.ink : flagstone(x, y, 3) === C.stn2 ? C.stn1 : C.stn0)));
  S.block(0, 1, wallTopBlock(), [
    ['wall_top_tl', 'wall_top_t', 'wall_top_tr'],
    ['wall_top_l', 'wall_top_c', 'wall_top_r'],
    ['wall_top_bl', 'wall_top_b', 'wall_top_br'],
  ]);
  S.put('wall_face_l', 0, 4, wallFace('l'));
  S.put('wall_face', 1, 4, wallFace('m'));
  S.put('wall_face_r', 2, 4, wallFace('r'));
  S.put('wall_inner_tl', 3, 1, wallInner('tl'));
  S.put('wall_inner_tr', 4, 1, wallInner('tr'));
  S.put('wall_inner_bl', 3, 2, wallInner('bl'));
  S.put('wall_inner_br', 4, 2, wallInner('br'));
  S.block(6, 1, pitBlock(), [
    ['pit_tl', 'pit_t', 'pit_tr'],
    ['pit_l', 'pit_c', 'pit_r'],
    ['pit_bl', 'pit_b', 'pit_br'],
  ]);
  return S;
}

// ======================================================================================== platform
function groundPx(x: number, y: number) {
  x = m16(x);
  y = m16(y);
  // embedded stones
  for (const [sx, sy] of [[3, 8], [11, 12], [8, 3], [13, 6]]) {
    const dx = x - sx, dy = y - sy;
    if (dx >= 0 && dx < 3 && dy >= 0 && dy < 2) return dy === 0 ? (dx === 2 ? C.stn2 : C.stn3) : C.stn1;
    if (dx >= 0 && dx < 3 && dy === 2) return C.brn0;
  }
  const n = tnoise(x / 8, y / 8, 2, 8);
  if (n > 0.66) return C.brn2;
  if (n < 0.3 && (x + y) % 4 === 0) return C.brn0;
  return C.brn1;
}
function groundTile(top: boolean, l: boolean, r: boolean) {
  const img = new Img(T, T);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      let c: number = groundPx(x, y);
      if (top) {
        const gy = 4 + (x % 5 === 2 ? 1 : 0);
        if (y === 0) c = G[3];
        else if (y < gy - 1) c = G[2];
        else if (y < gy) c = G[1];
        else if (y === gy) c = C.brn0;
        if (y < 2 && ((l && x === 0) || (r && x === 15))) c = 0;
      }
      if (l && x === 0) c = top && y < 4 ? (y < 2 ? 0 : G[0]) : C.brn0;
      if (r && x === 15) c = top && y < 4 ? (y < 2 ? 0 : G[0]) : C.ink;
      if (l && x === 1 && !(top && y < 5)) c = C.brn2;
      if (c) img.set(x, y, c);
    }
  return img;
}
function onewayImg(part: 'l' | 'm' | 'r') {
  const img = new Img(T, T);
  hline(img, 0, 15, 0, C.brn3);
  hline(img, 0, 15, 1, C.brn2);
  hline(img, 0, 15, 2, C.brn2);
  hline(img, 0, 15, 3, C.brn0);
  for (let x = 3; x < 16; x += 6) img.set(x, 1, C.brn1);
  if (part === 'l') {
    img.set(0, 0, 0);
    vline(img, 0, 1, 3, C.brn0);
    line(img, 2, 4, 6, 8, C.brn1);
  }
  if (part === 'r') {
    img.set(15, 0, 0);
    vline(img, 15, 1, 3, C.brn0);
    line(img, 13, 4, 9, 8, C.brn1);
  }
  return img;
}
function ladderImg(topPiece: boolean) {
  const img = new Img(T, T);
  for (const x of [3, 12]) {
    vline(img, x, 0, 15, C.brn2);
    vline(img, x + 1, 0, 15, C.brn0);
  }
  for (let y = 2; y < 16; y += 4) {
    hline(img, 4, 11, y, C.brn3);
    hline(img, 4, 11, y + 1, C.brn1);
  }
  if (topPiece) for (const x of [3, 12]) {
    img.set(x, 0, 0);
    img.set(x + 1, 0, 0);
    img.set(x, 1, C.brn3);
  }
  return img;
}
function platSpikes() {
  const img = new Img(T, T);
  for (let k = 0; k < 4; k++) {
    const x0 = k * 4;
    poly(img, [[x0, 16], [x0 + 2, 6], [x0 + 4, 16]], (x) => (x < x0 + 2 ? C.stn3 : C.stn1));
    img.set(x0 + 1, 8, C.white);
  }
  hline(img, 0, 15, 15, C.stn0);
  return outline(img);
}
function crateImg() {
  const img = new Img(T, T);
  rect(img, 1, 1, 14, 14, C.brn2);
  for (let y = 1; y < 15; y += 4) hline(img, 1, 14, y, C.brn1);
  rect(img, 1, 1, 14, 2, C.brn3);
  line(img, 2, 13, 13, 2, C.brn3);
  line(img, 3, 13, 13, 3, C.brn1);
  for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) img.set(x, y, C.stn2);
  return outline(img);
}
function bricksBg(v: number) {
  return tile((x, y) => {
    const row = Math.floor(y / 4), ry = y % 4, bx = (x + (row % 2) * 4) % 8;
    if (ry === 3 || bx === 7) return C.ink;
    if (v === 1 && hash2(Math.floor((x + (row % 2) * 4) / 8), row, 4) < 0.3) return ry === 0 ? C.stn1 : C.pur1;
    return ry === 0 ? C.pur2 : C.pur1;
  });
}
function platform() {
  const S = new Sheet(2);
  S.put('ground_top_l', 0, 0, groundTile(true, true, false));
  S.put('ground_top', 1, 0, groundTile(true, false, false));
  S.put('ground_top_r', 2, 0, groundTile(true, false, true));
  S.put('ground_l', 0, 1, groundTile(false, true, false));
  S.put('ground', 1, 1, groundTile(false, false, false));
  S.put('ground_r', 2, 1, groundTile(false, false, true));
  S.put('ground_top_single', 3, 0, groundTile(true, true, true));
  S.put('ground_single', 3, 1, groundTile(false, true, true));
  S.put('oneway_l', 4, 0, onewayImg('l'));
  S.put('oneway_m', 5, 0, onewayImg('m'));
  S.put('oneway_r', 6, 0, onewayImg('r'));
  S.put('ladder_top', 7, 0, ladderImg(true));
  S.put('ladder', 7, 1, ladderImg(false));
  S.put('spikes', 8, 0, platSpikes());
  S.put('crate', 9, 0, crateImg());
  S.put('bricks_bg', 10, 0, bricksBg(0));
  S.put('bricks_bg2', 11, 0, bricksBg(1));
  S.put('bricks_bg_dark', 10, 1, tile((x, y) => (bricksBg(0).get(x, y) === C.pur2 ? C.pur1 : bricksBg(0).get(x, y) === C.pur1 ? C.ink : C.ink)));
  S.put('bricks_bg_window', 11, 1, (() => {
    const img = bricksBg(0);
    rect(img, 4, 3, 8, 10, C.ink);
    rect(img, 5, 4, 6, 8, C.blu0);
    vline(img, 8, 4, 11, C.stn1);
    hline(img, 5, 10, 7, C.stn1);
    sparkle(img, 6, 5, 0, C.white);
    return img;
  })());
  return S;
}

// ======================================================================================== module
function sheetEntry(id: string, title: string, file: string, make: () => Sheet | WSheet, notes: string): ArtModule['sheets'][number] {
  const s = make();
  return {
    def: { id, kind: 'tileset', title, file, frameW: T, frameH: T, cols: s.cols, rows: s.rows, tiles: s.tiles, notes } satisfies SheetDef,
    render: () => toRGBA(make().img),
  };
}

export const ART: ArtModule = {
  sheets: [
    sheetEntry('tiles_overworld', 'Overworld tiles', 'assets/tiles/overworld.png', overworldSheet, OVERWORLD_NOTES),
    sheetEntry('tiles_dungeon', 'Dungeon tiles', 'assets/tiles/dungeon.png', dungeon, 'Stone dungeon: floors, a 3×3 wall-top block with inner corners and a brick face row, a 3×3 pit, doors, spikes and pressure plates (two states each) and a 2-frame torch (torch, torch_f2: about 6 fps). Spikes toggle between spikes_down and spikes_up.'),
    sheetEntry('tiles_platform', 'Platformer tiles (side view)', 'assets/tiles/platform.png', platform, 'Side view: grassy ground tops and fill with edges, one-way platforms (enable one-way collision on those tiles), a ladder, spikes, a crate and background bricks for a parallax or background layer.'),
  ],
};
