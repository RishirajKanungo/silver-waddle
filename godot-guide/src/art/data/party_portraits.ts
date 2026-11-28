// Dialogue portraits for the party: 48×48 busts facing slightly right, four expressions each.
// Painted with ./party_paint (shaded shapes), then faces finished by hand pixel by pixel.
import type { SheetDef } from '../types';
import { C, Img, R5, grid, packSheet, toRGBA } from './lib';
import { Painter } from './party_paint';
import { INK } from './party_rig';
import { BRAM_CLOTH, BRAM_HAIR, BRAM_SKIN } from './party_bram';
import { LYRA_HAIR } from './party_lyra';

const W = 48;
type Pt = [number, number];

// ------------------------------------------------------------------------------------------ face kit
const EYE_LG = (iris: readonly number[], skin: readonly number[] = R5.skin) => ({ '#': INK, w: R5.ash[4], s: R5.ash[3], a: iris[0], b: iris[1], c: iris[3], h: C.white, k: skin[2] });
/** Paint a pair of eyes: `near` (wider, left) and `far` (narrower, right). */
function eyes(p: Painter, iris: readonly number[], near: Pt, far: Pt, kind: 'open' | 'half' | 'narrow' | 'closed' | 'wince' | 'wide', skin: readonly number[] = R5.skin) {
  const lg = EYE_LG(iris, skin);
  const N: Record<string, string> = {
    open: `
      .######
      #wwhab#
      .wwbcb.
      ..kkkk.
    `,
    wide: `
      .######
      #wwhab#
      #wwbcb#
      .wwbbw.
      ..kkkk.
    `,
    half: `
      .......
      .######
      #wwbcb#
      ..kkkk.
    `,
    narrow: `
      .######
      #wshab#
      ..kkkk.
    `,
    closed: `
      .......
      .......
      #.....#
      .#####.
    `,
    wince: `
      ##.....
      ..###..
      .....##
    `,
  };
  const F: Record<string, string> = {
    open: `
      #####
      whab#
      wbcb.
      .kkk.
    `,
    wide: `
      #####
      whab#
      wbcb#
      wbbw.
      .kkk.
    `,
    half: `
      .....
      #####
      wbcb#
      .kkk.
    `,
    narrow: `
      #####
      shab#
      .kkk.
    `,
    closed: `
      .....
      .....
      #...#
      .###.
    `,
    wince: `
      .....##
      ..###..
      ##.....
    `,
  };
  p.stamp(grid(N[kind], lg), near[0], near[1]);
  p.stamp(grid(F[kind], lg), far[0], far[1]);
}
function brows(p: Painter, c: number, near: [Pt, Pt], far: [Pt, Pt], thick = true) {
  p.line(near[0][0], near[0][1], near[1][0], near[1][1], c);
  p.line(far[0][0], far[0][1], far[1][0], far[1][1], c);
  if (thick) {
    p.line(near[0][0] + 1, near[0][1] - 1, near[1][0] - 1, near[1][1] - 1, c);
    p.line(far[0][0], far[0][1] - 1, far[1][0] - 1, far[1][1] - 1, c);
  }
}

export interface Expr {
  name: string;
  draw: (p: Painter) => void;
}

// ------------------------------------------------------------------------------------------ Kai
function kaiBase(p: Painter) {
  const N = R5.navy, Cr = R5.crimson, St = R5.steel, A = R5.ash, S = R5.skin, Le = R5.leather;
  // sword on his back: grip and guard over the right shoulder (behind everything)
  p.strand(Le, [9, 37], [7, 31], [5, 25], 3, 3, { round: 1 });
  p.poly(St, [[4, 36], [14, 38], [13, 40], [3, 38]], { round: 1, shine: true });
  p.ellipse(St, 5, 24, 2, 2, { round: 1, shine: true });
  // back hair mass
  p.poly(A, [[12, 8], [36, 7], [38, 22], [30, 18], [13, 25]], { round: 5, bias: -0.35 });
  // coat body, collar flaps, lapels, undershirt
  p.poly(N, [[2, 48], [3, 42], [9, 37], [18, 34], [31, 34], [39, 37], [46, 42], [47, 48]], { round: 6 });
  p.poly(R5.stone, [[19, 37], [30, 37], [26, 48], [22, 48]], { round: 2, bias: -0.25 });
  p.poly(N, [[14, 36], [20, 37], [23, 48], [12, 48]], { round: 3, edge: true, bias: 0.12 });
  p.poly(N, [[29, 37], [35, 36], [37, 48], [26, 48]], { round: 3, edge: true });
  // neck
  p.poly(S, [[20, 27], [28, 27], [29, 36], [20, 36]], { round: 2, bias: -0.3 });
  // high collar flaps behind the jaw
  p.poly(N, [[12, 29], [19, 33], [19, 39], [10, 39]], { round: 2, edge: true, bias: 0.1 });
  p.poly(N, [[31, 31], [37, 32], [38, 39], [30, 39]], { round: 2, edge: true });
  // scarf wrap and tail
  p.poly(Cr, [[17, 32], [31, 32], [33, 38], [15, 38]], { round: 3, shine: true });
  p.strand(Cr, [18, 37], [12, 41], [7, 48], 6, 5, { round: 2, edge: true });
  // pauldron on his left shoulder
  p.ellipse(St, 41, 41, 6, 4.5, { round: 3, shine: true, edge: true });
  p.poly(St, [[34, 43], [46, 42], [47, 47], [35, 47]], { round: 2, edge: true, bias: -0.1 });
  // ear and face (three-quarter, turned to the right)
  p.ellipse(S, 15.5, 23.5, 2.3, 3.3, { round: 2, bias: -0.1 });
  p.poly(S, [[16, 13], [33, 12], [35, 19], [34, 26], [30, 31], [26, 34], [22, 33], [18, 29], [16, 23]], { round: 9, bias: 0.22, fall: 0.1 });
  // spikes: swept up and back
  const H = { round: 2.5, shine: true, line: 0, fall: 0.25 };
  p.spike(A, [15, 15], [8, 11], [2, 7], 8, H);
  p.spike(A, [14, 20], [8, 19], [3, 18], 6, H);
  p.spike(A, [19, 11], [13, 4], [9, 0], 8, H);
  p.spike(A, [25, 9], [22, 2], [20, 0], 9, H);
  p.spike(A, [30, 10], [31, 3], [34, 0], 8, H);
  p.spike(A, [34, 13], [39, 9], [44, 6], 7, H);
  p.spike(A, [35, 17], [39, 16], [42, 15], 5, H);
  // bangs over the forehead
  p.spike(A, [21, 10], [21, 14], [19, 18], 5, H);
  p.spike(A, [27, 10], [28, 14], [26, 18], 5, H);
  p.spike(A, [32, 11], [34, 15], [35, 19], 4, H);
  p.spike(A, [17, 11], [15, 16], [15, 22], 5, H);
  // nose: bridge shadow and tip
  p.px(29, 23, S[2]);
  p.px(29, 24, S[2]);
  p.px(30, 25, S[2]);
  p.px(30, 26, S[1]);
  p.px(28, 27, S[2]);
  p.px(29, 27, S[1]);
}
const KAI_IRIS = R5.gold;
const KAI_BROW = R5.ash[1];
const kaiExprs: Expr[] = [
  {
    name: 'neutral',
    draw: (p) => {
      eyes(p, KAI_IRIS, [16, 20], [29, 20], 'open');
      brows(p, KAI_BROW, [[17, 18], [22, 18]], [[29, 18], [32, 18]]);
      p.line(24, 30, 27, 30, R5.skin[0]);
      p.line(25, 31, 26, 31, R5.skin[4]);
    },
  },
  {
    name: 'smirk',
    draw: (p) => {
      eyes(p, KAI_IRIS, [16, 20], [29, 20], 'half');
      brows(p, KAI_BROW, [[17, 19], [22, 19]], [[29, 17], [32, 17]]);
      p.line(23, 30, 26, 30, R5.skin[0]);
      p.px(27, 29, R5.skin[0]);
      p.px(28, 28, R5.skin[1]);
    },
  },
  {
    name: 'serious',
    draw: (p) => {
      eyes(p, KAI_IRIS, [16, 20], [29, 20], 'narrow');
      brows(p, KAI_BROW, [[17, 18], [22, 19]], [[29, 19], [32, 18]]);
      p.line(24, 31, 27, 31, R5.skin[0]);
    },
  },
  {
    name: 'hurt',
    draw: (p) => {
      eyes(p, KAI_IRIS, [16, 20], [29, 20], 'wince');
      brows(p, KAI_BROW, [[17, 18], [22, 17]], [[29, 17], [32, 18]]);
      p.line(23, 30, 27, 30, R5.skin[0]);
      p.line(24, 31, 26, 31, C.white);
      p.line(23, 32, 27, 32, R5.skin[0]);
      // a cut on the cheek and a bead of sweat
      p.line(19, 27, 21, 26, R5.crimson[2]);
      p.px(36, 18, R5.water[4]);
      p.px(36, 19, R5.water[3]);
    },
  },
];

// ------------------------------------------------------------------------------------------ Lyra
function flower(p: Painter, cx: number, cy: number) {
  const Ro = R5.rose;
  for (const [dx, dy] of [[-2, -1], [1, -2], [2, 1], [-1, 2], [0, 0]] as const) p.ellipse(Ro, cx + dx, cy + dy, 1.9, 1.9, { round: 1.5, shine: true, edge: true, bias: 0.35 });
  p.ellipse(R5.gold, cx, cy, 1, 1, { round: 1, shine: true });
}
function lyraBase(p: Painter) {
  const Hr = LYRA_HAIR, Ro = R5.rose, As = R5.ash, S = R5.skin;
  // hair behind the head and shoulders
  p.poly(Hr, [[12, 10], [36, 8], [39, 24], [37, 36], [15, 37], [10, 24]], { round: 5, bias: -0.35 });
  // rose cropped jacket over a white dress
  p.poly(Ro, [[3, 48], [5, 42], [12, 38], [19, 36], [30, 36], [37, 38], [44, 42], [46, 48]], { round: 6 });
  p.poly(As, [[18, 37], [31, 37], [28, 48], [21, 48]], { round: 3, bias: 0.15 });
  p.poly(R5.water, [[18, 37], [31, 37], [30, 39], [19, 39]], { round: 1, bias: 0.1 });
  p.poly(S, [[21, 28], [28, 28], [29, 38], [21, 38]], { round: 2, bias: -0.25 });
  // pendant
  p.line(21, 37, 24, 41, R5.gold[2]);
  p.line(28, 37, 25, 41, R5.gold[2]);
  p.ellipse(R5.gold, 24.5, 42.5, 1.7, 2, { round: 1.5, shine: true, edge: true });
  // face
  p.poly(S, [[17, 13], [32, 12], [34, 19], [33, 26], [29, 31], [26, 33], [23, 33], [19, 29], [17, 23]], { round: 9, bias: 0.25, fall: 0.08 });
  // crown and fringe swept to the right
  const H = { round: 2.5, shine: true, line: 0, fall: 0.2 };
  p.ellipse(Hr, 25, 9, 12, 6, { round: 5, shine: true });
  p.strand(Hr, [15, 10], [13, 22], [14, 34], 6, 3, H);
  p.strand(Hr, [17, 10], [15, 18], [16, 26], 5, 2, H);
  p.strand(Hr, [19, 8], [22, 12], [23, 16], 6, 1.5, H);
  p.strand(Hr, [24, 8], [30, 11], [32, 17], 7, 1.5, H);
  p.strand(Hr, [30, 8], [34, 12], [35, 20], 5, 2, H);
  // braid over her left shoulder
  for (let k = 0; k < 7; k++) {
    const t = k / 6;
    const x = 35 + t * 4 + (k % 2 ? 1 : -1) * 0.8, y = 22 + t * 22;
    p.ellipse(Hr, x, y, 3.2 - t * 0.7, 2.4, { round: 2, shine: true, line: 0 });
  }
  p.ellipse(Ro, 39.5, 46, 2, 1.3, { round: 1, shine: true, edge: true });
  flower(p, 14, 12);
  // nose
  p.px(29, 24, S[2]);
  p.px(30, 25, S[2]);
  p.px(29, 26, S[1]);
}
const LYRA_IRIS = R5.forest;
const LYRA_BROW = R5.auburn[1];
const lyraExprs: Expr[] = [
  {
    name: 'neutral',
    draw: (p) => {
      eyes(p, LYRA_IRIS, [17, 20], [29, 20], 'open');
      brows(p, LYRA_BROW, [[18, 18], [22, 17]], [[29, 17], [32, 18]], false);
      p.line(25, 29, 27, 29, R5.dusk[2]);
    },
  },
  {
    name: 'smile',
    draw: (p) => {
      eyes(p, LYRA_IRIS, [17, 20], [29, 20], 'closed');
      brows(p, LYRA_BROW, [[18, 17], [22, 16]], [[29, 16], [32, 17]], false);
      p.px(24, 28, R5.dusk[2]);
      p.line(25, 29, 27, 29, R5.dusk[1]);
      p.px(28, 28, R5.dusk[2]);
      p.px(19, 25, R5.rose[3]);
      p.px(20, 25, R5.rose[3]);
    },
  },
  {
    name: 'determined',
    draw: (p) => {
      eyes(p, LYRA_IRIS, [17, 20], [29, 20], 'narrow');
      brows(p, LYRA_BROW, [[18, 17], [22, 19]], [[29, 19], [32, 17]], false);
      p.line(24, 29, 27, 29, R5.dusk[1]);
    },
  },
  {
    name: 'surprised',
    draw: (p) => {
      eyes(p, LYRA_IRIS, [17, 19], [29, 19], 'wide');
      brows(p, LYRA_BROW, [[18, 16], [22, 15]], [[29, 15], [32, 16]], false);
      p.px(26, 29, R5.dusk[0]);
      p.px(26, 30, R5.dusk[1]);
      p.px(25, 29, R5.dusk[1]);
      p.px(27, 29, R5.dusk[1]);
    },
  },
];

// ------------------------------------------------------------------------------------------ Bram
function bramBase(p: Painter) {
  const Hr = BRAM_HAIR, Sk = BRAM_SKIN, St = R5.steel, Te = R5.terracotta;
  // headband tails behind
  p.strand(Te, [14, 13], [9, 16], [4, 22], 4, 2.5, { round: 1.5, edge: true });
  p.strand(Te, [14, 14], [11, 20], [9, 26], 3.5, 2, { round: 1.5, edge: true });
  // gambeson, pauldrons, neck
  p.poly(BRAM_CLOTH, [[0, 48], [1, 40], [9, 35], [18, 34], [31, 34], [40, 35], [47, 40], [48, 48]], { round: 6 });
  p.line(13, 42, 34, 42, BRAM_CLOTH[0]);
  p.line(14, 46, 33, 46, BRAM_CLOTH[0]);
  p.poly(Sk, [[18, 27], [31, 27], [32, 37], [17, 37]], { round: 3, bias: -0.25 });
  p.ellipse(St, 8, 40, 8.5, 5.5, { round: 3, shine: true, edge: true });
  p.ellipse(St, 41, 40, 8.5, 5.5, { round: 3, shine: true, edge: true });
  // the top of his tower shield in the foreground with its gold crest
  p.poly(St, [[30, 41], [48, 40], [48, 48], [31, 48]], { round: 3, shine: true, edge: true, bias: 0.05 });
  p.poly(R5.gold, [[39, 42], [42, 45], [39, 48], [36, 45]], { round: 1.5, shine: true, edge: true });
  // ear, face, hair, headband, beard
  p.ellipse(Sk, 15.5, 22, 2.3, 3.3, { round: 2, bias: -0.1 });
  p.poly(Sk, [[15, 12], [34, 11], [36, 19], [35, 27], [32, 32], [26, 35], [21, 34], [17, 30], [15, 22]], { round: 9, bias: 0.15, fall: 0.08 });
  p.poly(Hr, [[14, 14], [16, 6], [24, 3], [32, 4], [37, 10], [36, 14]], { round: 4, shine: true, bias: 0.1 });
  p.poly(Te, [[14, 11], [36, 9], [37, 14], [14, 15]], { round: 2, shine: true, edge: true });
  p.poly(Hr, [[17, 25], [21, 30], [28, 30], [35, 24], [35, 28], [32, 33], [26, 36], [21, 35], [17, 30]], { round: 3, bias: -0.05 });
  p.strand(Hr, [21, 28], [26, 26], [32, 28], 3, 2, { round: 1.5, line: 0 });
  // nose
  p.px(30, 22, Sk[1]);
  p.px(31, 23, Sk[1]);
  p.px(30, 24, Sk[1]);
  p.px(29, 24, Sk[2]);
}
const BRAM_IRIS = R5.earth;
const BRAM_BROW = BRAM_HAIR[1];
function scar(p: Painter) {
  p.line(17, 15, 21, 22, BRAM_SKIN[4]);
  p.line(18, 15, 22, 22, BRAM_SKIN[1]);
}
const bramExprs: Expr[] = [
  {
    name: 'neutral',
    draw: (p) => {
      eyes(p, BRAM_IRIS, [17, 19], [29, 19], 'open', BRAM_SKIN);
      brows(p, BRAM_BROW, [[16, 17], [22, 17]], [[29, 17], [33, 17]]);
      scar(p);
      p.line(24, 30, 28, 30, BRAM_SKIN[0]);
    },
  },
  {
    name: 'grin',
    draw: (p) => {
      eyes(p, BRAM_IRIS, [17, 19], [29, 19], 'half', BRAM_SKIN);
      brows(p, BRAM_BROW, [[16, 16], [22, 16]], [[29, 16], [33, 16]]);
      scar(p);
      p.line(23, 30, 29, 30, BRAM_SKIN[0]);
      p.line(24, 31, 28, 31, C.white);
      p.line(25, 32, 27, 32, BRAM_SKIN[0]);
    },
  },
  {
    name: 'stern',
    draw: (p) => {
      eyes(p, BRAM_IRIS, [17, 19], [29, 19], 'narrow', BRAM_SKIN);
      brows(p, BRAM_BROW, [[16, 17], [22, 19]], [[29, 19], [33, 17]]);
      scar(p);
      p.line(24, 31, 28, 31, BRAM_SKIN[0]);
    },
  },
  {
    name: 'pained',
    draw: (p) => {
      eyes(p, BRAM_IRIS, [17, 19], [29, 19], 'wince', BRAM_SKIN);
      brows(p, BRAM_BROW, [[16, 17], [22, 16]], [[29, 16], [33, 17]]);
      scar(p);
      p.line(23, 30, 29, 30, BRAM_SKIN[0]);
      p.line(24, 31, 28, 31, C.white);
      p.px(37, 17, R5.water[4]);
      p.px(37, 18, R5.water[3]);
    },
  },
];

function render(base: (p: Painter) => void, exprs: Expr[]) {
  return exprs.map((e) => {
    const p = new Painter(W, W);
    base(p);
    e.draw(p);
    return p.render();
  });
}

export function portraitSheet(id: string, name: string, title: string, exprs: Expr[], base: (p: Painter) => void, notes: string) {
  const tiles: Record<string, number> = {};
  exprs.forEach((e, i) => (tiles[e.name] = i));
  const def: SheetDef = { id, kind: 'portrait', title, file: `assets/portraits/${name}.png`, frameW: W, frameH: W, cols: exprs.length, rows: 1, tiles, notes };
  return { def, render: () => toRGBA(packSheet(render(base, exprs), exprs.length, W, W, 1)) };
}

const NOTE = 'Dialogue bust, 48×48, facing slightly right; one expression per column, named in `tiles`. Transparent background.';
export const PORTRAITS = [
  portraitSheet('portrait_kai', 'kai', 'Kai portrait', kaiExprs, kaiBase, `${NOTE} Expressions: neutral, smirk, serious, hurt.`),
  portraitSheet('portrait_lyra', 'lyra', 'Lyra portrait', lyraExprs, lyraBase, `${NOTE} Expressions: neutral, smile, determined, surprised.`),
  portraitSheet('portrait_bram', 'bram', 'Bram portrait', bramExprs, bramBase, `${NOTE} Expressions: neutral, grin, stern, pained.`),
];
/** Kai's neutral bust, for the project icon. */
export function kaiBust(): Img {
  const p = new Painter(W, W);
  kaiBase(p);
  kaiExprs[0].draw(p);
  return p.render();
}
