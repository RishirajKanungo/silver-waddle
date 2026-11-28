// Dialogue portraits for the party: 48×48 busts facing slightly right, four expressions each.
// Painted with ./party_paint (shaded shapes), then faces finished by hand pixel by pixel.
import type { SheetDef } from '../types';
import { C, Img, R5, blit, grid, packSheet, toRGBA } from './lib';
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
  p.poly(S, [[16, 13], [33, 12], [35, 19], [34, 26], [30, 31], [26, 34], [22, 33], [18, 29], [16, 23]], { round: 9, bias: 0.2, fall: 0.25 });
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
      p.line(24, 30, 27, 30, R5.skin[1]);
    },
  },
  {
    name: 'smirk',
    draw: (p) => {
      eyes(p, KAI_IRIS, [16, 20], [29, 20], 'half');
      brows(p, KAI_BROW, [[17, 19], [22, 19]], [[29, 17], [32, 17]]);
      p.line(23, 30, 26, 30, R5.skin[1]);
      p.px(27, 29, R5.skin[1]);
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
];
/** Kai's neutral bust, for the project icon. */
export function kaiBust(): Img {
  const p = new Painter(W, W);
  kaiBase(p);
  kaiExprs[0].draw(p);
  return p.render();
}
export { blit, BRAM_CLOTH, BRAM_HAIR, BRAM_SKIN, LYRA_HAIR };
