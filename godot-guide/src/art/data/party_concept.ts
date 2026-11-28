// Concept sprites for the party: 64×96 full-body three-quarter views in a hero pose. These are the
// reference sheets a pixel artist is briefed from: highest detail, full shading, anti-aliased curves.
// Painted with ./party_paint, then finished by hand (faces, buckles, stitching, glints).
import type { SheetDef } from '../types';
import { C, R5, grid, toRGBA, type Img } from './lib';
import { Painter } from './party_paint';
import { INK } from './party_rig';
import { BRAM_CLOTH, BRAM_HAIR, BRAM_SKIN } from './party_bram';
import { LYRA_HAIR } from './party_lyra';

const W = 64, H = 96;
type Pt = [number, number];

const EYE = (iris: readonly number[], skin: readonly number[]) => ({ '#': INK, w: R5.ash[4], a: iris[0], b: iris[1], c: iris[3], h: C.white, k: skin[2] });
function face(p: Painter, iris: readonly number[], skin: readonly number[], near: Pt, far: Pt) {
  const lg = EYE(iris, skin);
  p.stamp(grid(`
    .#####
    #whab#
    .wbcb.
    ..kk..
  `, lg), near[0], near[1]);
  p.stamp(grid(`
    ####
    hab#
    bcb.
    .kk.
  `, lg), far[0], far[1]);
}

// ------------------------------------------------------------------------------------------ Kai
function kai(): Img {
  const p = new Painter(W, H);
  const N = R5.navy, Cr = R5.crimson, St = R5.steel, A = R5.ash, S = R5.skin, Le = R5.leather, Sto = R5.stone, Cy = R5.crystal, Go = R5.gold;
  // scarf tail streaming behind him
  p.strand(Cr, [27, 34], [14, 38], [3, 30], 8, 5, { round: 3, shine: true, edge: true });
  p.strand(Cr, [26, 36], [16, 44], [6, 46], 6, 3, { round: 2, edge: true, bias: -0.15 });
  // the broadsword resting on his right shoulder, blade back over it
  const g: Pt = [22, 46]; // grip (hand)
  const tip: Pt = [3, 6];
  const dx = tip[0] - g[0], dy = tip[1] - g[1], L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux; // n points up-right (edge side)
  const at = (t: number, s: number): Pt => [g[0] + ux * t + nx * s, g[1] + uy * t + ny * s];
  p.poly(St, [at(5, -2.6), at(L - 5, -2.6), at(L, 1.2), at(L - 3, 3.4), at(5, 3.4)], { round: 2, shine: true, edge: true, flat: 0.7, bias: 0.05 });
  const ln = (t0: number, t1: number, s0: number, c: number) => p.line(Math.round(at(t0, s0)[0]), Math.round(at(t0, s0)[1]), Math.round(at(t1, s0)[0]), Math.round(at(t1, s0)[1]), c);
  ln(6, L - 3, 2.6, St[4]);
  ln(7, L - 7, -1.9, St[1]);
  ln(10, L - 10, 0.2, St[2]);
  p.poly(Cy, [at(6.5, -0.8), at(9.5, 0.2), at(6.5, 1.2)], { round: 1, shine: true, bias: 0.2 });
  p.poly(St, [at(3, -4.5), at(5, -4.5), at(5, 5.5), at(3, 5.5)], { round: 1, shine: true, edge: true });
  p.strand(Le, at(3, 0), at(0, 0), at(-4, 0), 2.6, 2.6, { round: 1, edge: true });
  p.ellipse(St, ...at(-5.5, 0), 1.6, 1.6, { round: 1, shine: true, edge: true });
  // coat tails behind the legs
  p.poly(N, [[24, 56], [42, 56], [48, 74], [40, 72], [33, 66], [27, 73], [18, 75]], { round: 3, bias: -0.3 });
  // legs: trousers and tall boots, wide stance
  p.strand(Sto, [30, 60], [27, 70], [25, 78], 8, 6, { round: 3, bias: -0.1 });
  p.strand(Sto, [37, 60], [41, 70], [43, 78], 8, 6, { round: 3, bias: -0.25 });
  p.poly(Le, [[21, 76], [29, 76], [30, 86], [31, 90], [32, 93], [19, 93], [20, 88]], { round: 3, shine: true, edge: true });
  p.poly(Le, [[39, 76], [47, 76], [46, 86], [50, 90], [51, 93], [40, 93], [40, 86]], { round: 3, shine: true, edge: true, bias: -0.1 });
  p.poly(Le, [[20, 75], [30, 75], [30, 79], [20, 79]], { round: 1, bias: 0.3, edge: true });
  p.poly(Le, [[38, 75], [48, 75], [48, 79], [38, 79]], { round: 1, bias: 0.2, edge: true });
  // boot straps with small buckles, soles, knee folds
  p.line(20, 84, 29, 84, Le[1]);
  p.line(40, 84, 46, 84, Le[1]);
  p.px(27, 84, Go[3]);
  p.px(44, 84, Go[3]);
  p.line(19, 92, 31, 92, Le[1]);
  p.line(40, 92, 50, 92, Le[1]);
  p.line(26, 68, 29, 70, Sto[1]);
  p.line(40, 68, 42, 71, Sto[1]);
  // torso: undershirt, open coat, front tails
  p.poly(Sto, [[28, 36], [39, 36], [40, 58], [27, 58]], { round: 3, bias: -0.3 });
  p.poly(N, [[22, 36], [30, 35], [31, 58], [27, 70], [20, 72], [23, 56]], { round: 4, edge: true, bias: 0.12 });
  p.poly(N, [[37, 35], [46, 37], [44, 56], [47, 70], [41, 68], [37, 58]], { round: 4, edge: true });
  p.line(30, 37, 30, 57, N[4]);
  p.line(37, 37, 37, 57, N[3]);
  p.px(24, 50, Go[3]);
  p.px(43, 50, Go[2]);
  // belts: a waist belt and a strap across the chest (for the sword)
  p.poly(Le, [[26, 54], [41, 54], [41, 58], [26, 58]], { round: 1.5, shine: true, edge: true });
  p.poly(Le, [[29, 36], [32, 36], [41, 53], [38, 54]], { round: 1, shine: true, edge: true });
  p.poly(Go, [[32, 54], [35, 54], [35, 58], [32, 58]], { round: 1, shine: true, edge: true });
  // left arm (viewer right): pauldron, sleeve, glove on the hip
  p.strand(N, [45, 39], [50, 46], [47, 53], 7, 6, { round: 3, edge: true });
  p.ellipse(Le, 45, 55, 3.2, 3, { round: 2, shine: true, edge: true });
  p.ellipse(St, 46, 38, 7, 5.5, { round: 3, shine: true, edge: true });
  p.poly(St, [[40, 41], [52, 41], [51, 45], [41, 45]], { round: 2, shine: true, edge: true, bias: -0.1 });
  // right arm (viewer left): sleeve up to the grip
  p.strand(N, [24, 38], [15, 45], [20, 47], 7, 6, { round: 3, edge: true, bias: 0.1 });
  p.ellipse(Le, 22, 46, 3.5, 3, { round: 2, shine: true, edge: true });
  // neck, collar, scarf wrap
  p.poly(S, [[29, 28], [37, 28], [37, 36], [29, 36]], { round: 2, bias: -0.3 });
  p.poly(N, [[24, 30], [29, 33], [29, 39], [23, 39]], { round: 2, edge: true, bias: 0.2 });
  p.poly(N, [[38, 31], [43, 31], [44, 39], [37, 39]], { round: 2, edge: true });
  p.poly(Cr, [[27, 32], [40, 32], [41, 38], [26, 38]], { round: 3, shine: true, edge: true });
  // head
  p.ellipse(S, 26.5, 22, 1.9, 2.8, { round: 2, bias: -0.1 });
  p.poly(S, [[27, 13], [40, 12], [42, 19], [41, 25], [38, 30], [35, 32], [31, 31], [28, 27], [27, 20]], { round: 7, bias: 0.25, fall: 0.08 });
  p.poly(A, [[24, 10], [42, 8], [43, 18], [30, 16], [25, 22]], { round: 4, bias: -0.35 });
  const Hs = { round: 2, shine: true, line: 0, fall: 0.25 };
  p.spike(A, [27, 13], [21, 9], [15, 7], 7, Hs);
  p.spike(A, [27, 17], [22, 17], [17, 17], 5, Hs);
  p.spike(A, [30, 10], [25, 4], [22, 0], 7, Hs);
  p.spike(A, [35, 9], [33, 3], [32, 0], 8, Hs);
  p.spike(A, [39, 10], [41, 4], [44, 1], 7, Hs);
  p.spike(A, [42, 13], [46, 10], [50, 8], 6, Hs);
  p.spike(A, [31, 11], [31, 15], [29, 19], 4, Hs);
  p.spike(A, [36, 11], [37, 15], [35, 19], 4, Hs);
  p.spike(A, [40, 12], [42, 16], [42, 20], 3.5, Hs);
  // face details
  face(p, R5.gold, S, [28, 20], [37, 20]);
  p.line(28, 18, 32, 18, A[1]);
  p.line(37, 18, 40, 18, A[1]);
  p.px(38, 23, S[2]);
  p.px(39, 24, S[2]);
  p.px(38, 25, S[1]);
  p.line(33, 28, 36, 28, S[0]);
  // glove over the grip, glints
  p.px(4, 7, C.white);
  p.px(47, 36, St[4]);
  return p.render();
}

export function conceptSheet(id: string, title: string, file: string, draw: () => Img, notes: string) {
  const def: SheetDef = { id, kind: 'art', title, file, frameW: W, frameH: H, cols: 1, rows: 1, notes };
  return { def, render: () => toRGBA(draw()) };
}
const NOTE = 'Concept sprite, 64×96, three-quarter view, hero pose: the reference for a pixel artist, not used in game.';
export const CONCEPTS = [
  conceptSheet('art_kai', 'Kai concept sprite', 'assets/concept/kai.png', kai, `${NOTE} Kai Arden: ash-silver spikes, crimson scarf, open navy coat, steel pauldron, crystal-set broadsword.`),
];
export { BRAM_CLOTH, BRAM_HAIR, BRAM_SKIN, LYRA_HAIR };
