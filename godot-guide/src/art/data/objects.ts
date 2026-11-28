// World objects (chests, pots, levers, the save crystal, coins…). The item icons live with the UI art.
// Same look as the environment tiles: lit from the top-left, sel-out edges, gold and crystal accents.
import type { ArtModule } from '../types';
import { Img, ellipse, hline, line, outline, packSheet, poly, rect, toRGBA, vline, grid } from './lib';
import { A, CM, CR, E, GD, INK, L, MO, N, S, ST, Sheet, TC, V, bayer, twinkle } from './world_lib';
import { blit, once } from './lib';

const PI = Math.PI;
const W16 = () => new Img(16, 16);
type Ramp = readonly number[];

// ======================================================================================== chests
/** A treasure chest seen from the top-front: a barrel lid over a box with metal bands and a lock. */
function chest(open: boolean, wood: Ramp = L, trim: Ramp = GD) {
  const img = W16();
  // box front
  rect(img, 2, 8, 12, 7, wood[2]);
  for (let x = 3; x < 13; x += 3) vline(img, x + 2, 9, 13, wood[1]);
  vline(img, 2, 8, 14, wood[3]);
  hline(img, 2, 13, 14, wood[1]);
  hline(img, 2, 13, 8, open ? wood[1] : wood[3]);
  if (!open) {
    // rounded lid: lit top, darker front curve
    rect(img, 2, 3, 12, 5, wood[2]);
    hline(img, 3, 12, 2, wood[3]);
    hline(img, 2, 13, 3, wood[4]);
    hline(img, 2, 13, 4, wood[3]);
    hline(img, 2, 13, 7, wood[1]);
  } else {
    // lid thrown back, the dark inside, treasure glowing
    rect(img, 2, 1, 12, 3, wood[1]);
    hline(img, 3, 12, 0, wood[2]);
    hline(img, 2, 13, 1, wood[2]);
    rect(img, 3, 4, 10, 4, INK);
    hline(img, 3, 12, 7, V[1]);
    for (const [x, y] of [[4, 6], [6, 5], [8, 6], [10, 6], [11, 7], [5, 7], [7, 7], [9, 7]]) img.set(x, y, (x + y) % 3 ? trim[3] : trim[2]);
    img.set(6, 4, trim[4]);
    img.set(8, 5, A[4]);
  }
  // bands and the lock
  for (const x of [4, 11]) {
    vline(img, x, open ? 8 : 3, 14, trim[2]);
    img.set(x, open ? 8 : 3, trim[4]);
    img.set(x, 14, trim[1]);
  }
  if (open) for (const x of [4, 11]) vline(img, x, 1, 3, trim[1]);
  rect(img, 7, open ? 8 : 6, 2, 3, trim[3]);
  img.set(7, open ? 8 : 6, trim[4]);
  img.set(8, open ? 10 : 8, INK);
  const o = outline(img);
  if (open) {
    twinkle(o, 9, 2, A[4], trim[4], 1);
    o.set(12, 4, trim[4]);
  }
  return o;
}
const RARE_WOOD: Ramp = N;

// ======================================================================================== props
function pot() {
  const img = W16();
  for (let y = 5; y < 15; y++)
    for (let x = 2; x < 14; x++) {
      const nx = (x + 0.5 - 8) / 5.6, ny = (y + 0.5 - 10.2) / 4.6;
      const d = nx * nx + ny * ny;
      if (d > 1) continue;
      const l = -nx * 0.7 - ny * 0.6 + Math.sqrt(1 - d) * 0.4;
      img.set(x, y, l > 0.55 ? TC[4] : l > 0.15 ? TC[3] : l > -0.3 ? TC[2] : TC[1]);
    }
  // a painted band
  for (let x = 3; x < 13; x++) img.set(x, 9, x % 3 === 0 ? E[4] : TC[1]);
  // neck and lip with the dark mouth
  rect(img, 5, 3, 6, 3, TC[2]);
  vline(img, 5, 3, 5, TC[3]);
  hline(img, 4, 11, 2, TC[3]);
  hline(img, 4, 11, 3, TC[4]);
  hline(img, 6, 9, 3, TC[0]);
  img.set(6, 6, TC[4]);
  return outline(img);
}
function potShards() {
  const img = W16();
  poly(img, [[2, 14], [5, 10], [7, 14]], TC[3]);
  poly(img, [[8, 14], [10, 9], [13, 12], [12, 14]], TC[2]);
  poly(img, [[6, 9], [8, 7], [9, 10]], TC[4]);
  img.set(10, 11, E[4]);
  img.set(4, 12, TC[4]);
  return outline(img);
}
function crate() {
  const img = W16();
  rect(img, 1, 2, 14, 4, L[3]);
  hline(img, 1, 14, 2, L[4]);
  for (const x of [5, 10]) vline(img, x, 2, 5, L[2]);
  rect(img, 1, 6, 14, 9, L[2]);
  hline(img, 1, 14, 6, L[1]);
  for (const y of [9, 12]) hline(img, 2, 13, y, L[1]);
  vline(img, 1, 6, 14, L[3]);
  vline(img, 14, 6, 14, L[1]);
  line(img, 2, 14, 13, 7, L[3]);
  for (const [x, y] of [[1, 2], [14, 2], [1, 14], [14, 14]]) img.set(x, y, ST[3]);
  return outline(img);
}
function sign() {
  const img = W16();
  rect(img, 7, 9, 2, 6, L[2]);
  vline(img, 7, 9, 14, L[3]);
  rect(img, 1, 2, 14, 8, L[2]);
  hline(img, 1, 14, 2, L[4]);
  vline(img, 1, 2, 9, L[3]);
  hline(img, 1, 14, 9, L[1]);
  vline(img, 14, 3, 9, L[1]);
  hline(img, 2, 13, 5, L[1]);
  for (const [y, x0, x1] of [[4, 3, 11], [7, 3, 9]]) hline(img, x0, x1, y, L[0]);
  img.set(12, 7, L[0]);
  hline(img, 5, 10, 15, MO[2]);
  return outline(img);
}
function lever(on: boolean) {
  const img = W16();
  // stone base with a slot
  rect(img, 3, 11, 10, 4, S[3]);
  hline(img, 3, 12, 11, S[4]);
  hline(img, 3, 12, 14, S[1]);
  vline(img, 12, 12, 14, S[2]);
  hline(img, 6, 9, 12, INK);
  const tx = on ? 12 : 4;
  line(img, 8, 12, tx, 4, ST[2]);
  line(img, 7, 12, tx - 1, 4, ST[4]);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x + 0.5 - tx, y + 0.5 - 3);
      if (d < 2.3) img.set(x, y, d < 1 && x < tx ? CM[4] : x + y < tx + 3 ? CM[3] : CM[2]);
    }
  img.set(tx - 1, 2, A[4]);
  return outline(img);
}
function crystalSwitch(on: boolean) {
  const img = W16();
  rect(img, 3, 11, 10, 4, ST[2]);
  hline(img, 3, 12, 11, ST[3]);
  hline(img, 3, 12, 14, ST[1]);
  for (const x of [5, 10]) img.set(x, 12, on ? CR[3] : ST[1]);
  const r: Ramp = on ? [CR[1], CR[2], CR[3], CR[4]] : [V[0], V[1], N[2], N[3]];
  poly(img, [[8, 1], [12, 6], [8, 12], [4, 6]], (x, y) => (x < 8 ? (y < 6 ? r[3] : r[2]) : y < 6 ? r[2] : r[1]));
  line(img, 8, 1, 8, 11, (t) => (t < 0.45 ? (on ? A[4] : N[3]) : 0));
  img.set(6, 4, on ? A[4] : N[4]);
  const o = outline(img);
  if (on) {
    twinkle(o, 2, 3, A[4], CR[3], 1);
    twinkle(o, 13, 2, A[4], CR[3], 1);
    o.set(14, 8, CR[3]);
  }
  return o;
}
function heart(kind: 'full' | 'half' | 'empty') {
  const H = grid(
    `
    ................
    ................
    ...aaa...aaa....
    ..aWbba.abbba...
    ..aWbbbabbbbca..
    ..abbbbbbbbbca..
    ..abbbbbbbbcca..
    ...abbbbbbcca...
    ....abbbbcca....
    .....abbcca.....
    ......abca......
    .......aa.......
  `,
    { a: CM[0], b: CM[2], c: CM[1], W: CM[4] },
  );
  const img = W16();
  for (let y = 0; y < H.h; y++) for (let x = 0; x < H.w; x++) if (H.get(x, y)) img.set(x, y + 2, H.get(x, y));
  img.set(5, 5, A[4]);
  img.set(6, 6, CM[3]);
  if (kind !== 'full')
    img.map((c, x) => {
      if (c === CM[0]) return c;
      if (kind === 'half' && x < 8) return c;
      return c === CM[4] || c === A[4] ? ST[2] : c === CM[1] ? V[0] : V[1];
    });
  return img;
}
function keyImg() {
  const img = W16();
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x + 0.5 - 5, y + 0.5 - 6);
      if (d > 1.6 && d < 3.8) img.set(x, y, x + y < 10 ? GD[4] : x + y < 13 ? GD[3] : GD[2]);
    }
  rect(img, 8, 5, 6, 2, GD[3]);
  hline(img, 8, 13, 5, GD[4]);
  hline(img, 8, 13, 6, GD[2]);
  rect(img, 11, 7, 1, 3, GD[2]);
  rect(img, 13, 7, 1, 2, GD[2]);
  img.set(4, 4, A[4]);
  return outline(img);
}
/** The save crystal: a tall faceted crystal floating over a rune dais, bobbing, with orbiting motes. */
function saveCrystal(k: number) {
  const img = W16();
  const bob = [0, -1, -1, 0][k];
  // the dais and its glow
  ellipse(img, 8, 14, 5.5, 1.6, (x, y) => (y < 14 ? ST[3] : ST[1]));
  hline(img, 5, 10, 14, CR[2]);
  img.set(8, 14, CR[4]);
  const cy = 7 + bob;
  // the crystal: four facets, the lit ones bright
  poly(img, [[8, cy - 7], [11, cy - 1], [8, cy + 5], [5, cy - 1]], (x, y) => (x < 8 ? (y < cy - 1 ? CR[4] : CR[3]) : y < cy - 1 ? CR[3] : CR[2]));
  line(img, 8, cy - 7, 8, cy + 5, (t) => (t < 0.55 ? A[4] : CR[1]));
  line(img, 5, cy - 1, 11, cy - 1, (t) => (t < 0.5 ? CR[4] : CR[1]));
  img.set(6, cy - 3, A[4]);
  const L2 = outline(img, { ignore: [CR[2]] });
  // orbiting motes (one in front, one behind)
  const a = (k / 4) * PI * 2;
  const mx = Math.round(8 + Math.cos(a) * 6), my = Math.round(cy + 1 + Math.sin(a) * 2.5);
  twinkle(L2, mx, my, A[4], CR[3], 1);
  const bx = Math.round(8 + Math.cos(a + PI) * 6), by = Math.round(cy + 1 + Math.sin(a + PI) * 2.5);
  if (!L2.get(bx, by)) L2.set(bx, by, CR[3]);
  // the glow ring on the dais pulses
  if (k % 2) for (const x of [3, 13]) L2.set(x, 14, CR[2]);
  return L2;
}
function coin(k: number) {
  const img = W16();
  const w = [3.6, 2.6, 0.9, 2.6][k];
  ellipse(img, 8, 8, w, 4, (x) => (x < 8 - w * 0.35 ? GD[4] : x > 8 + w * 0.35 ? GD[2] : GD[3]));
  if (k === 0) {
    vline(img, 8, 6, 10, GD[2]);
    img.set(9, 6, GD[1]);
    img.set(6, 5, A[4]);
  }
  if (k === 1) img.set(7, 5, A[4]);
  if (k === 2) vline(img, 8, 5, 11, GD[4]);
  if (k === 3) vline(img, 9, 6, 10, GD[1]);
  return outline(img);
}

function objectsSheet() {
  const cells: (Img | null)[] = new Array(24).fill(null);
  const put = (i: number, img: Img) => (cells[i] = img);
  put(0, chest(false));
  put(1, chest(true));
  put(2, pot());
  put(3, crate());
  put(4, sign());
  put(5, lever(false));
  put(6, lever(true));
  put(7, crystalSwitch(false));
  put(8, crystalSwitch(true));
  put(9, heart('full'));
  put(10, heart('half'));
  put(11, heart('empty'));
  put(12, keyImg());
  put(13, potShards());
  put(14, chest(false, RARE_WOOD));
  put(15, chest(true, RARE_WOOD));
  for (let k = 0; k < 4; k++) put(16 + k, saveCrystal(k));
  for (let k = 0; k < 4; k++) put(20 + k, coin(k));
  void bayer;
  return packSheet(cells, 8, 16, 16, 3);
}
const OBJECT_TILES = {
  chest_closed: 0, chest_open: 1, pot: 2, crate: 3, sign: 4, lever_off: 5, lever_on: 6, switch_off: 7, switch_on: 8,
  heart: 9, heart_half: 10, heart_empty: 11, key: 12, pot_shards: 13, chest_rare_closed: 14, chest_rare_open: 15, save_crystal: 16, coin: 20,
};

/** the objects as a palette-indexed sheet (for the assembly demos) */
export const objectSheet = once(() => {
  const s = new Sheet(3, 8);
  blit(s.img, objectsSheet(), 0, 0);
  Object.assign(s.tiles, OBJECT_TILES);
  return s;
});

export const ART: ArtModule = {
  sheets: [
    {
      def: {
        id: 'objects', kind: 'object', title: 'Objects', file: 'assets/objects/objects.png', frameW: 16, frameH: 16, cols: 8, rows: 3,
        tiles: OBJECT_TILES,
        anims: {
          save_crystal: { frames: [16, 17, 18, 19], fps: 6, loop: true },
          coin: { frames: [20, 21, 22, 23], fps: 10, loop: true },
          chest_open: { frames: [0, 1], fps: 8, loop: false },
          chest_rare_open: { frames: [14, 15], fps: 8, loop: false },
          lever: { frames: [5, 6], fps: 8, loop: false },
        },
        notes: 'Interactables. Two-state objects sit side by side (chest closed/open, the rare navy-and-gold chest, lever off/on, crystal switch off/on); the save crystal and coin loop. Hearts come full, half and empty for a HUD.',
      },
      render: () => toRGBA(objectsSheet()),
    },
  ],
};
