// The side-view platform tileset (tiles_platform): grassy ground with layered earth, wooden one-way
// platforms, a ladder, spikes, a crate and blue-violet ruin bricks for a background layer.
import { Img, line, once, outline, poly, rect, hline, vline, darker } from './lib';
import { A, CR, E, F, INK, L, MO, N, RO, S, ST, Sheet, T, V, GD, bayer, flower, h2, m16, tile } from './world_lib';

// ======================================================================================== ground
/** layered earth: soft strata, embedded stones and a few roots, periodic every 16 px */
function earthPx(x: number, y: number) {
  x = m16(x);
  y = m16(y);
  for (const [sx, sy, w] of [[2, 6, 4], [10, 11, 3], [11, 2, 2], [5, 13, 2]]) {
    const dx = x - sx, dy = y - sy;
    if (dx >= 0 && dx < w && dy >= 0 && dy < 3) {
      if (dy === 0) return dx === w - 1 ? S[3] : S[4];
      if (dy === 1) return dx === w - 1 ? S[1] : S[2];
      return dx === 0 ? E[1] : E[0];
    }
  }
  const strata = Math.sin((x * 2 * Math.PI) / 16 + 1) * 1.2;
  const band = m16(Math.round(y + strata));
  if (band === 4 || band === 12) return E[1];
  if (band === 5 || band === 13) return h2(x, 0, 3) < 0.5 ? E[3] : E[2];
  if (h2(x, y, 8) < 0.05) return E[3];
  if (h2(x, y, 9) < 0.06) return E[1];
  return E[2];
}
/** the grass cap on a ground top: blades whose tips stand up from the tile top, a dark underside */
function grassCap(x: number, y: number): number {
  x = m16(x);
  const tipH = [1, 0, 2, 1, 0, 1, 2, 0, 1, 0, 2, 1, 0, 1, 1, 0][x];
  if (y < tipH) return 0;
  if (y === tipH) return F[4];
  if (y < 3) return tipH === 0 && y === 1 ? F[4] : F[3];
  if (y < 5) return y === 3 && h2(x, 1, 2) < 0.3 ? F[4] : F[3];
  // the turf's underside hangs into the earth in uneven fringes
  const hang = 5 + Math.floor(h2(x, 2, 7) * 3);
  if (y < hang) return F[2];
  if (y === hang) return F[1];
  if (y === hang + 1) return E[1];
  return -1;
}
function groundTile(top: boolean, l: boolean, r: boolean) {
  const img = new Img(T, T);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      let c = earthPx(x, y);
      if (top) {
        const g = grassCap(x, y);
        if (g >= 0) c = g;
      }
      // lit left edge, shaded right edge; the grass curls round the top corners
      if (l) {
        if (x === 0) c = top && y < 3 ? 0 : top && y < 7 ? F[1] : E[0];
        else if (x === 1 && !(top && y < 7)) c = E[3];
        else if (x === 1 && top && y < 2) c = 0;
        else if (x === 1 && top && y >= 2) c = F[3];
      }
      if (r) {
        if (x === 15) c = top && y < 3 ? 0 : top && y < 7 ? F[0] : INK;
        else if (x === 14 && !(top && y < 7)) c = E[1];
        else if (x === 14 && top && y < 2) c = 0;
        else if (x === 14 && top && y >= 2) c = F[2];
      }
      if (c) img.set(x, y, c);
    }
  return img;
}
function onewayImg(part: 'l' | 'm' | 'r') {
  const img = new Img(T, T);
  // planks with a lit top edge and a dark underside, nails, and diagonal braces at the ends
  for (let x = 0; x < 16; x++) {
    img.set(x, 0, L[4]);
    img.set(x, 1, x % 8 === 7 ? L[1] : L[3]);
    img.set(x, 2, x % 8 === 7 ? L[1] : L[2]);
    img.set(x, 3, L[2]);
    img.set(x, 4, L[0]);
  }
  for (const x of [2, 10]) img.set(x, 2, ST[3]);
  if (part === 'l') {
    img.set(0, 0, 0);
    vline(img, 0, 1, 3, L[1]);
    line(img, 3, 5, 7, 11, L[2]);
    line(img, 4, 5, 8, 11, L[1]);
  }
  if (part === 'r') {
    img.set(15, 0, 0);
    vline(img, 15, 1, 3, L[0]);
    line(img, 12, 5, 8, 11, L[2]);
    line(img, 11, 5, 7, 11, L[1]);
  }
  return img;
}
function ladderImg(topPiece: boolean) {
  const img = new Img(T, T);
  for (const x of [3, 12]) {
    vline(img, x, 0, 15, L[3]);
    vline(img, x + 1, 0, 15, L[1]);
  }
  for (let y = 2; y < 16; y += 4) {
    hline(img, 4, 11, y, L[3]);
    hline(img, 4, 11, y + 1, L[1]);
    img.set(4, y, L[4]);
  }
  if (topPiece)
    for (const x of [3, 12]) {
      img.set(x, 0, 0);
      img.set(x + 1, 0, 0);
      img.set(x, 1, L[4]);
      img.set(x + 1, 1, L[2]);
    }
  return outline(img);
}
function platSpikes() {
  const img = new Img(T, T);
  for (let k = 0; k < 4; k++) {
    const x0 = k * 4;
    poly(img, [[x0, 15], [x0 + 2, 5], [x0 + 4, 15]], (x) => (x < x0 + 2 ? ST[3] : ST[1]));
    img.set(x0 + 1, 8, ST[4]);
    img.set(x0 + 2, 5, A[4]);
  }
  rect(img, 0, 13, 16, 3, ST[1]);
  hline(img, 0, 15, 13, ST[3]);
  hline(img, 0, 15, 15, ST[0]);
  return outline(img);
}
function crateImg() {
  const img = new Img(T, T);
  rect(img, 1, 1, 14, 14, L[2]);
  for (const y of [5, 9]) {
    hline(img, 2, 13, y, L[1]);
    hline(img, 2, 13, y + 1, L[3]);
  }
  // frame and brace
  rect(img, 1, 1, 14, 2, L[3]);
  hline(img, 1, 14, 1, L[4]);
  rect(img, 1, 13, 14, 2, L[1]);
  vline(img, 1, 1, 14, L[3]);
  vline(img, 14, 1, 14, L[1]);
  line(img, 3, 12, 12, 3, L[3]);
  line(img, 4, 12, 12, 4, L[1]);
  for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) img.set(x, y, ST[3]);
  img.set(14, 14, ST[1]);
  return outline(img);
}
/** background ruin bricks: dim navy stone so the foreground reads in front of it */
function bricksBg(v: number) {
  return tile((x, y) => {
    const row = Math.floor(y / 4), ry = y % 4, bx = (x + (row % 2) * 4) % 8;
    const id = Math.floor((x + (row % 2) * 4) / 8);
    if (ry === 3 || bx === 7) return N[0];
    const worn = v === 1 && h2(id, row, 4) < 0.35;
    if (ry === 0) return worn ? N[1] : N[2];
    if (bx === 0) return worn ? N[1] : N[2];
    if (v === 1 && h2(x, y, 6) < 0.12) return MO[1];
    return N[1];
  });
}
function decoGrass(flowers: boolean) {
  const img = new Img(T, T);
  for (const [x, hgt, lean] of [[2, 6, -1], [4, 9, 0], [6, 5, 1], [8, 10, 0], [10, 7, 1], [12, 8, -1], [14, 5, 0]]) {
    line(img, x, 15, x + lean, 15 - hgt, (t) => (t > 0.7 ? F[4] : t > 0.35 ? F[3] : F[2]));
  }
  if (flowers) {
    flower(img, 5, 7, RO[3], GD[4], F[2]);
    flower(img, 11, 8, A[4], GD[3], F[2]);
    flower(img, 8, 5, GD[3], E[2], F[2]);
  }
  return outline(img);
}
function rockDeco() {
  const img = new Img(T, T);
  for (let y = 8; y < 16; y++)
    for (let x = 2; x < 14; x++) {
      const nx = (x + 0.5 - 8) / 6, ny = (y + 0.5 - 15) / 7;
      if (nx * nx + ny * ny > 1) continue;
      img.set(x, y, ny < -0.65 ? S[4] : nx > 0.4 ? S[1] : nx < -0.4 ? S[3] : S[2]);
    }
  for (const [x, y] of [[6, 9], [7, 9], [8, 10]]) img.set(x, y, MO[3]);
  return outline(img);
}

function build() {
  const P = new Sheet(2);
  const put = P.put.bind(P);
  put('ground_top_l', 0, 0, groundTile(true, true, false));
  put('ground_top', 1, 0, groundTile(true, false, false));
  put('ground_top_r', 2, 0, groundTile(true, false, true));
  put('ground_l', 0, 1, groundTile(false, true, false));
  put('ground', 1, 1, groundTile(false, false, false));
  put('ground_r', 2, 1, groundTile(false, false, true));
  put('ground_top_single', 3, 0, groundTile(true, true, true));
  put('ground_single', 3, 1, groundTile(false, true, true));
  put('oneway_l', 4, 0, onewayImg('l'));
  put('oneway_m', 5, 0, onewayImg('m'));
  put('oneway_r', 6, 0, onewayImg('r'));
  put('ladder_top', 7, 0, ladderImg(true));
  put('ladder', 7, 1, ladderImg(false));
  put('spikes', 8, 0, platSpikes());
  put('crate', 9, 0, crateImg());
  put('bricks_bg', 10, 0, bricksBg(0));
  put('bricks_bg2', 11, 0, bricksBg(1));
  put('bricks_bg_dark', 10, 1, tile((x, y) => darker(bricksBg(0).get(x, y), 1)));
  put('bricks_bg_window', 11, 1, (() => {
    const img = bricksBg(0);
    // an arched window with sky and a crystal glint beyond
    for (let y = 3; y < 14; y++)
      for (let x = 4; x < 12; x++) {
        const inA = y >= 6 || (x - 7.5) ** 2 + ((y - 6) * 1.2) ** 2 < 14;
        if (!inA) continue;
        const edge = x === 4 || x === 11 || (y < 6 && (x - 7.5) ** 2 + ((y - 6) * 1.2) ** 2 > 8);
        img.set(x, y, edge ? N[0] : y < 8 ? V[1] : y < 11 ? N[1] : V[0]);
      }
    hline(img, 4, 11, 13, N[3]);
    img.set(9, 6, CR[3]);
    img.set(6, 9, A[3]);
    return img;
  })());
  put('grass_deco', 12, 0, decoGrass(false));
  put('flowers_deco', 13, 0, decoGrass(true));
  put('rock_deco', 14, 0, rockDeco());
  put('bricks_bg_top', 12, 1, (() => {
    // a broken top course, for the skyline of a ruined wall
    const img = bricksBg(0);
    for (let x = 0; x < 16; x++) {
      const h = [5, 5, 4, 4, 9, 9, 8, 8, 8, 1, 1, 1, 5, 5, 5, 4][x];
      for (let y = 0; y < h; y++) img.set(x, y, 0);
      img.set(x, h, N[3]);
    }
    return img;
  })());
  return P;
}

export const platformSheet = once(build);
export const PLATFORM_NOTES =
  'Side view: grassy ground tops (the blade tips stand up from the tile top) over layered earth, with lit left and shaded right edges and a single-column version. One-way wooden platforms (enable one-way collision on those tiles), a ladder, spikes and a crate. Dim navy ruin bricks (plain, worn, dark, window and a broken top course) are for a background or parallax layer; grass_deco, flowers_deco and rock_deco sit on top of the ground on a decor layer.';
