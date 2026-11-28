// Item and menu icons (16×16) in a Final Fantasy item-icon style: chunky readable silhouettes with a dark
// outline, 3-4 tones per material lit from the top-left, and a white glint on glass, metal and gems.
// Weapons lie on the diagonal (grip bottom-left, tip top-right) like an FF inventory list.
import type { ArtModule } from '../types';
import { C, R5, Img, blit, grid, line, packSheet, poly, toRGBA, type Legend } from './lib';
import { INK, WHITE, rim } from './fxui_kit';

const { steel: STL, gold: GLD, leather: LTH, crimson: CRM, crystal: CRY, water: WAT, forest: FOR, terracotta: TER, violet: VIO, earth: EAR, ash: ASH, navy: NAV, rose: ROS } = R5;

/**
 * Icon grids: digits 0-4 are the primary ramp (0 darkest), A a b c d the secondary ramp (A darkest),
 * X x y z Z the third ramp, w white, k ink. Everything else is transparent ('.').
 */
function icon(rows: string, p: readonly number[], s: readonly number[] = GLD, t: readonly number[] = LTH, outline = true): Img {
  const lg: Legend = { k: INK, w: WHITE };
  '01234'.split('').forEach((ch, i) => (lg[ch] = p[i]));
  'Aabcd'.split('').forEach((ch, i) => (lg[ch] = s[i]));
  'XxyzZ'.split('').forEach((ch, i) => (lg[ch] = t[i]));
  const g = grid(rows, lg);
  const o = new Img(16, 16);
  blit(o, g, 0, 0);
  return outline ? rim(o, INK) : o;
}

// -------------------------------------------------------------------------------- weapons (diagonal)
/** Step along the 45° diagonal: perpendicular offset `n` from the axis point (x, y). */
const diag = (img: Img, x: number, y: number, len: number, cols: number[]) => {
  // cols[i] is drawn i pixels "below-right" of the axis (the shadow side); cols[0] is the lit edge
  for (let k = 0; k < len; k++)
    cols.forEach((c, i) => {
      img.set(x + k + i, y - k, c);
    });
};
function sword() {
  const img = new Img(16, 16);
  // blade: lit edge, body, shadow edge, from the guard (5,10) to the tip (14,1)
  diag(img, 5, 9, 9, [STL[4], STL[3], STL[2]]);
  img.set(14, 1, STL[4]);
  img.set(13, 1, WHITE);
  // fuller groove
  for (let k = 1; k < 7; k++) img.set(6 + k, 9 - k, STL[3]);
  for (let k = 1; k < 6; k++) img.set(7 + k, 9 - k, STL[2]);
  // crossguard (perpendicular), gold
  line(img, 2, 7, 7, 12, GLD[3]);
  line(img, 3, 7, 8, 12, GLD[2]);
  img.set(2, 7, GLD[4]);
  // crystal set in the guard
  img.set(5, 10, CRY[4]);
  img.set(6, 10, CRY[3]);
  img.set(5, 11, CRY[2]);
  // grip and pommel
  line(img, 2, 12, 4, 10, LTH[2]);
  line(img, 3, 12, 4, 11, LTH[1]);
  img.set(1, 13, GLD[3]);
  img.set(2, 13, GLD[2]);
  img.set(1, 14, GLD[2]);
  return rim(img, INK);
}
function staff() {
  const img = new Img(16, 16);
  // slender white shaft
  diag(img, 1, 14, 9, [ASH[4], ASH[3]]);
  for (const k of [3, 6]) {
    img.set(1 + k, 14 - k, GLD[3]);
    img.set(2 + k, 14 - k, GLD[2]);
  }
  // blooming crystal flower: petals around a glowing bud
  const cx = 11, cy = 4;
  for (const [dx, dy, c] of [
    [0, -3, CRY[4]], [0, -2, CRY[3]], [3, 0, CRY[3]], [2, 0, CRY[2]], [0, 3, CRY[2]], [0, 2, CRY[2]], [-3, 0, CRY[4]], [-2, 0, CRY[3]],
    [-2, -2, CRY[4]], [2, -2, CRY[3]], [2, 2, CRY[1]], [-2, 2, CRY[2]], [-1, -2, CRY[3]], [1, -2, CRY[3]], [-2, -1, CRY[3]], [2, 1, CRY[2]], [1, 2, CRY[2]], [-2, 1, CRY[2]],
    [2, -1, CRY[3]], [-1, 2, CRY[2]],
  ] as [number, number, number][])
    img.set(cx + dx, cy + dy, c);
  for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) img.set(cx + dx, cy + dy, GLD[3]);
  img.set(cx, cy, WHITE);
  img.set(cx - 1, cy - 1, GLD[4]);
  return rim(img, INK);
}
function mace() {
  const img = new Img(16, 16);
  // handle
  diag(img, 1, 14, 8, [LTH[3], LTH[2]]);
  for (const k of [2, 4]) {
    img.set(1 + k, 14 - k, LTH[1]);
    img.set(2 + k, 14 - k, LTH[1]);
  }
  img.set(1, 14, STL[3]);
  // flanged head
  const head = icon(
    `
    ................
    ................
    ...........3....
    .........4333...
    ........44332...
    ......43443322..
    .......4433212..
    ........43321...
    .......4.3221...
    ...........1....
  `,
    STL,
    GLD,
    LTH,
    false,
  );
  blit(img, head, 0, 0);
  img.set(10, 5, WHITE);
  img.set(11, 6, GLD[4]);
  img.set(12, 7, GLD[2]);
  return rim(img, INK);
}

// -------------------------------------------------------------------------------------------- armour
const SHIELD = `
................
.dddddddddddddc.
.d443333333322b.
.d43333cc33222b.
.d4333cddb3222b.
.d4333cddb3222b.
.d433ccdcbb222b.
.d4333cdcb2222b.
.cd333cdcb222ba.
..d3333cb2222b..
..cd333cb222ba..
...d333cb22ba...
....d333b2ba....
.....cd22ba.....
.......ba.......
................
`;
const HELMET = `
................
.......Za.......
......ZzyX......
.....43zy32.....
....4433x3221...
...443333332211.
...433333322211.
..dddddddddcbba.
..4322kkkkk2211.
..432kkkkkkk211.
..43222212222211
..432.3221..2211
..4321.32...221.
...43..3.....1..
................
................
`;
const ARMOR = `
................
...dc......cb...
..4dd3c..cb222..
..433d3cc32222..
.4433dddcb32221.
.4433332232222.1
.443333222322211
..43333223222211
..cdddddbbbbbba.
..43333232222211
..4333322322221.
...43332232221..
...cddddbbbbba..
....433232221...
.....4322221....
................
`;
const BOOTS = `
................
....ddcccbA.....
....4433221.....
....4433221.....
....4333221.....
....4332211.....
....dcbbbbA.....
....4332211.....
....43322211....
....433222211...
...44333222211..
...433333322221.
...433333322221.
...XXXXXXXXXXXX.
................
................
`;
const RING = `
................
................
......w43.......
.....43322......
......2Z........
....dcbbbc......
...dcA...Abb....
..dc.......bA...
..dc.......bA...
..db.......bA...
...cb.....bA....
....cbbbbbA.....
................
................
................
................
`;
const AMULET = `
................
..x..........x..
..y..........y..
...x........x...
...y........y...
....x......x....
....yx....xy....
......dccb......
.....dcwcbA.....
....dc443bba....
....dc4322ba....
....cb3221ba....
.....cb11bA.....
......cbbA......
.......cA.......
................
`;

// --------------------------------------------------------------------------------------- consumables
/** A round-bottomed flask with a cork; `p` colours the liquid. */
const FLASK = `
................
......ZzzX......
......zyyX......
.....aaaaaA.....
......bwbA......
......bwbA......
.....bw33bA.....
....bw44332A....
...bw4433322A...
...b44333222A...
...b43333221A...
...b33332211A...
....b322211A....
.....AA11AA.....
................
................
`;
/** A slim faceted vial with a crystal stopper for ethers. */
const VIAL = `
................
.......ZZ.......
......zZzy......
.......yy.......
......aaaA......
......bwbA......
.....bw43bA.....
.....bw33bA.....
....bw4332bA....
....b443322A....
....b433221A....
....b332211A....
....b322111A....
.....AA00AA.....
................
................
`;
/** A phoenix-style plume: crimson at the quill, terracotta in the middle, a gold tip; lit on the upper side. */
function feather() {
  const img = new Img(16, 16);
  const [qx, qy, tx, ty] = [2.5, 14.5, 13.5, 1.5];
  const L = Math.hypot(tx - qx, ty - qy);
  const ux = (tx - qx) / L, uy = (ty - qy) / L;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const dx = x + 0.5 - qx, dy = y + 0.5 - qy;
      const u = (dx * ux + dy * uy) / L; // 0 quill .. 1 tip
      const v = dx * uy - dy * ux; // > 0 lower-right (shade side)
      if (u < 0.18 || u > 1.02) continue;
      const W = 3.6 * Math.pow(Math.sin(Math.PI * Math.min(1, (u - 0.12) / 0.92)), 0.75);
      if (Math.abs(v) > W) continue;
      // two notches in the vane edge
      const along = u * L;
      if (Math.abs(v) > W - 1.2 && (Math.abs(along - 7) < 0.6 || Math.abs(along - 10.5) < 0.6)) continue;
      const lit = v < 0, edge = Math.abs(v) > W * 0.55;
      let c: number;
      if (u > 0.74) c = lit ? (edge ? GLD[4] : GLD[3]) : edge ? GLD[3] : GLD[2];
      else if (u > 0.46) c = lit ? (edge ? TER[4] : TER[3]) : edge ? TER[3] : TER[2];
      else c = lit ? (edge ? CRM[4] : CRM[3]) : edge ? CRM[3] : CRM[2];
      img.set(x, y, c);
    }
  // the shaft (rachis) and the quill
  line(img, 3, 13, 12, 3, (t) => (t > 0.7 ? WHITE : GLD[4]));
  img.set(2, 14, ASH[3]);
  img.set(1, 15, ASH[2]);
  return rim(img, INK);
}

// ------------------------------------------------------------------------------------------- misc
const KEY = `
................
................
...dddc.........
..dcbbcb........
..dc..cbA.......
..dc..cbA.......
...cbbbAdddddddc
....AAAbbbbbbbbA
.........bA.bA..
.........cA.dbA.
..........A..A..
................
................
................
................
................
`;
const COIN = `
................
................
.....dddcc......
....dccccbb.....
...dccbbbbbA....
...dcbccccbA....
..dcbcwdccbbA...
..dcbcdccbbbA...
..dcbccccbbbA...
..dcbccbbbbbA...
...cbbccbbbA....
...cbbbbbbbA....
....bbbbbbA.....
.....AAAAA......
................
................
`;
const BAG = `
................
................
......c..b......
.....dcbbbA.....
......xyyX......
.......AA.......
.....43333X.....
....4433332X....
...443333322X...
...43333332221..
..4433333322211.
..4333333222211.
..4333332222111.
...33332222111..
....211111111...
................
`;

/** A cut gem standing on its point: crown facets on top, a bright table, shaded pavilion below. */
function gem(r: readonly number[], mark: (img: Img) => void) {
  const img = new Img(16, 16);
  // outline points of the elongated gem
  const pts: [number, number][] = [[8, 0.5], [12.5, 4.5], [12.5, 9.5], [8, 15.5], [3.5, 9.5], [3.5, 4.5]];
  poly(img, pts, (x, y) => {
    const band = x < 6 ? 0 : x < 10 ? 1 : 2;
    const top = y < 5;
    if (band === 0) return top ? r[4] : y < 10 ? r[3] : r[2];
    if (band === 1) return top ? r[4] : y < 10 ? r[3] : r[2];
    return top ? r[3] : y < 10 ? r[2] : r[1];
  });
  // facet lines
  line(img, 6, 2, 6, 12, r[3]);
  line(img, 9, 2, 9, 12, r[2]);
  for (let x = 4; x <= 12; x++) img.set(x, 5, x < 6 ? r[4] : x < 10 ? WHITE : r[3]);
  // glints
  img.set(5, 3, WHITE);
  img.set(7, 6, WHITE);
  mark(img);
  return rim(img, r[0] === r[0] ? INK : INK);
}

const SLOT = () => {
  const img = new Img(16, 16);
  for (let y = 1; y < 15; y++)
    for (let x = 1; x < 15; x++) {
      const edge = x === 1 || y === 1 || x === 14 || y === 14;
      const corner = (x === 1 || x === 14) && (y === 1 || y === 14);
      if (corner) continue;
      img.set(x, y, edge ? (x === 1 || y === 1 ? STL[3] : STL[2]) : y < 6 ? NAV[1] : NAV[0]);
    }
  // inner bevel and a faint plus to mark "empty slot"
  for (let k = 3; k <= 12; k++) {
    img.set(k, 2, NAV[0]);
    img.set(2, k, NAV[0]);
  }
  for (let k = 6; k <= 9; k++) {
    img.set(k, 8, NAV[2]);
    img.set(8, k - 1, NAV[2]);
  }
  img.set(8, 7, NAV[3]);
  return rim(img, INK);
};
const SCROLL = `
................
................
..Xzzzzzzzzzzy..
..XxZ444443333y.
..X.x43333332x..
....x4.....32x..
....x43333332x..
....x4.....32x..
....x43333322x..
....x4....dc2x..
....x433332cbA..
..Xzzzzzzzzbcy..
..XxZyyyyyyyAy..
................
................
................
`;
/** A folded treasure map: three parchment panels, a coast, a dotted route and an X. */
function treasureMap() {
  const img = new Img(16, 16);
  for (let x = 1; x <= 14; x++) {
    const p = x <= 5 ? 0 : x <= 10 ? 1 : 2;
    const top = p === 1 ? 3 : 2, bot = p === 1 ? 13 : 12;
    for (let y = top; y <= bot; y++) {
      const fold = x === 5 || x === 10;
      img.set(x, y, p === 1 ? (fold ? EAR[2] : EAR[3]) : fold ? EAR[2] : x <= 2 || x === 11 ? EAR[4] : EAR[3]);
    }
  }
  // sea in the top-left, a coastline
  for (const [x, y] of [[2, 3], [3, 3], [4, 3], [2, 4], [3, 4], [2, 5]]) img.set(x, y, WAT[3]);
  for (const [x, y] of [[5, 3], [4, 4], [3, 5], [2, 6]]) img.set(x, y, FOR[3]);
  // the route
  for (const [x, y] of [[3, 11], [4, 10], [6, 10], [7, 9], [8, 8], [9, 7]]) img.set(x, y, CRM[2]);
  // the X
  for (const [x, y] of [[11, 4], [13, 4], [12, 5], [11, 6], [13, 6]]) img.set(x, y, CRM[2]);
  img.set(12, 5, CRM[3]);
  return rim(img, INK);
}

// ------------------------------------------------------------------------------------------- sheet
export function iconsSheet() {
  const L: [string, Img][] = [];
  const add = (n: string, img: Img) => L.push([n, img]);
  add('sword', sword());
  add('staff', staff());
  add('mace', mace());
  add('shield', icon(SHIELD, STL, GLD, CRM));
  add('helmet', icon(HELMET, STL, GLD, CRM));
  add('armor', icon(ARMOR, STL, GLD, CRM));
  add('boots', icon(BOOTS, LTH, GLD, GLD));
  add('ring', icon(RING, CRY, GLD, CRY));
  add('amulet', icon(AMULET, CRM, GLD, STL));
  add('potion', icon(FLASK, CRM, ASH, LTH));
  add('ether', icon(VIAL, VIO, ASH, CRY));
  add('revive_feather', feather());
  add('key', icon(KEY, GLD, GLD, GLD));
  add('coin', icon(COIN, GLD, GLD, GLD));
  add('bag', icon(BAG, LTH, GLD, GLD));
  add('shard_fire', gem(TER, (i) => {
    i.set(8, 9, GLD[4]);
    i.set(7, 10, GLD[3]);
    i.set(8, 10, WHITE);
    i.set(9, 10, GLD[3]);
    i.set(8, 11, GLD[3]);
  }));
  add('shard_ice', gem(WAT, (i) => {
    for (const [x, y] of [[8, 8], [8, 10], [7, 9], [9, 9]]) i.set(x, y, WHITE);
    i.set(8, 9, CRY[4]);
  }));
  add('shard_bolt', gem(GLD, (i) => {
    i.set(9, 7, WHITE);
    i.set(8, 8, WHITE);
    i.set(7, 9, WHITE);
    i.set(8, 9, WHITE);
    i.set(7, 10, WHITE);
  }));
  add('shard_heal', gem(FOR, (i) => {
    for (const [x, y] of [[8, 8], [8, 9], [8, 10], [7, 9], [9, 9]]) i.set(x, y, WHITE);
  }));
  add('shard_wind', gem(CRY, (i) => {
    for (const [x, y] of [[7, 8], [8, 8], [9, 9], [6, 10], [7, 10], [8, 10]]) i.set(x, y, WHITE);
  }));
  add('shard_earth', gem(EAR, (i) => {
    for (const [x, y] of [[8, 8], [7, 9], [9, 9], [6, 10], [10, 10]]) i.set(x, y, R5.moss[4]);
    i.set(8, 9, R5.moss[3]);
  }));
  add('gear_slot', SLOT());
  add('skill_scroll', icon(SCROLL, EAR, CRM, LTH));
  add('map', treasureMap());
  return { img: packSheet(L.map(([, img]) => img), 8, 16, 16, 3), names: L.map(([n]) => n) };
}

const ICON_NAMES = iconsSheet().names;
void C;
void ROS;

export const ART: ArtModule = {
  sheets: [
    {
      def: {
        id: 'icons',
        kind: 'icon',
        title: 'Item and menu icons',
        file: 'assets/ui/icons.png',
        frameW: 16,
        frameH: 16,
        cols: 8,
        rows: 3,
        tiles: Object.fromEntries(ICON_NAMES.map((n, i) => [n, i])),
        notes:
          'Final Fantasy-style item icons with a dark outline: weapons on the diagonal, armour, potion and ether bottles, a phoenix-style revive feather, and the six elemental shards as cut gems. Use an AtlasTexture per icon (region = column*16, row*16, 16, 16) or a TextureRect with a region.',
      },
      render: () => toRGBA(iconsSheet().img),
    },
  ],
};
