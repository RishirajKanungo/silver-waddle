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
  p.line(30, 37, 30, 57, N[3]);
  p.line(37, 37, 37, 57, N[2]);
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

// ------------------------------------------------------------------------------------------ Lyra
function lyra(): Img {
  const p = new Painter(W, H);
  const Hr = LYRA_HAIR, Ro = R5.rose, As = R5.ash, Wa = R5.water, S = R5.skin, Ea = R5.earth, Cy = R5.crystal, Go = R5.gold;
  // back hair
  p.poly(Hr, [[23, 12], [43, 11], [45, 26], [42, 34], [25, 35], [22, 24]], { round: 4, bias: -0.35 });
  // staff (in her right hand, planted on the ground)
  p.strand(As, [18, 92], [18.5, 50], [19, 15], 2.4, 2.2, { round: 1, shine: true, edge: true, bias: 0.15 });
  p.poly(Go, [[16, 14], [22, 14], [21, 18], [17, 18]], { round: 1, shine: true, edge: true });
  for (const [dx, dy, r] of [[-4, -3, 2.6], [4, -3, 2.6], [0, -7, 2.8], [-3, 1, 2.2], [3, 1, 2.2]] as const) p.ellipse(Cy, 19 + dx, 11 + dy, r, r * 0.9, { round: 2, shine: true, edge: true, bias: 0.2 });
  p.ellipse(Go, 19, 9, 1.4, 1.4, { round: 1, shine: true });
  // boots
  p.poly(Ea, [[25, 80], [30, 80], [30, 90], [31, 93], [23, 93], [24, 88]], { round: 2, shine: true, edge: true, bias: 0.1 });
  p.poly(Ea, [[36, 80], [41, 80], [42, 89], [45, 93], [36, 93]], { round: 2, shine: true, edge: true, bias: -0.05 });
  // skirt with a sky hem
  p.poly(As, [[26, 50], [40, 50], [49, 79], [17, 80]], { round: 5, bias: 0.25 });
  p.poly(Wa, [[17, 77], [49, 76], [50, 81], [16, 82]], { round: 2, shine: true, edge: true, bias: 0.1 });
  p.line(30, 53, 26, 77, As[2]);
  p.line(36, 53, 40, 76, As[2]);
  p.line(33, 54, 33, 77, As[3]);
  // bodice, sash, jacket
  p.poly(As, [[28, 37], [38, 37], [39, 51], [27, 51]], { round: 3, bias: 0.2 });
  p.poly(Wa, [[26, 48], [40, 48], [40, 52], [26, 52]], { round: 1.5, shine: true, edge: true });
  p.strand(Wa, [38, 51], [41, 56], [40, 62], 3, 2, { round: 1, edge: true });
  p.poly(Ro, [[23, 37], [30, 36], [30, 47], [24, 47], [22, 42]], { round: 3, shine: true, edge: true, bias: 0.1 });
  p.poly(Ro, [[36, 36], [43, 37], [45, 42], [43, 47], [36, 47]], { round: 3, shine: true, edge: true });
  // arms: right hand on the staff, left hand raised with a mote of light
  p.strand(Ro, [25, 39], [20, 44], [19, 49], 6, 5, { round: 2, edge: true, bias: 0.1 });
  p.strand(S, [19, 49], [18, 52], [18, 55], 4, 3.4, { round: 2 });
  p.ellipse(S, 18.5, 56, 2.4, 2.2, { round: 1.5, edge: true, bias: 0.1 });
  p.strand(Ro, [42, 39], [47, 44], [48, 49], 6, 5, { round: 2, edge: true });
  p.strand(S, [48, 49], [50, 47], [51, 44], 4, 3.4, { round: 2 });
  p.ellipse(S, 51.5, 43, 2.4, 2.2, { round: 1.5, edge: true });
  p.ellipse(Cy, 52, 37, 2.6, 2.6, { round: 2, shine: true, bias: 0.4, line: -1 });
  // neck, pendant
  p.poly(S, [[31, 30], [37, 30], [37, 38], [31, 38]], { round: 2, bias: -0.3 });
  p.line(30, 37, 33, 41, Go[2]);
  p.line(37, 37, 34, 41, Go[2]);
  p.ellipse(Go, 33.5, 42.5, 1.6, 1.9, { round: 1.5, shine: true, edge: true });
  // face and hair
  p.poly(S, [[27, 16], [39, 15], [41, 21], [40, 27], [37, 31], [34, 33], [31, 32], [28, 28], [27, 22]], { round: 7, bias: 0.3, fall: 0.06 });
  const Hs = { round: 2, shine: true, line: 0, fall: 0.2 };
  p.ellipse(Hr, 33, 14, 10, 6, { round: 4, shine: true });
  p.strand(Hr, [25, 14], [22, 26], [23, 40], 5, 3, Hs);
  p.strand(Hr, [27, 13], [25, 21], [26, 28], 4, 2, Hs);
  p.strand(Hr, [28, 11], [31, 15], [32, 19], 5, 1.5, Hs);
  p.strand(Hr, [32, 10], [37, 13], [39, 19], 6, 1.5, Hs);
  p.strand(Hr, [38, 11], [42, 15], [42, 22], 4, 2, Hs);
  for (let k = 0; k < 9; k++) {
    const t = k / 8;
    p.ellipse(Hr, 43 + t * 4 + (k % 2 ? 0.7 : -0.7), 27 + t * 30, 3 - t * 0.8, 2.3, { round: 2, shine: true, line: 0 });
  }
  p.ellipse(Ro, 47.5, 59, 1.8, 1.3, { round: 1, shine: true, edge: true, bias: 0.3 });
  for (const [dx, dy] of [[-2, -1], [1, -2], [2, 1], [-1, 2], [0, 0]] as const) p.ellipse(Ro, 25 + dx, 13 + dy, 1.8, 1.8, { round: 1.5, shine: true, edge: true, bias: 0.35 });
  p.px(25, 13, Go[3]);
  face(p, R5.forest, S, [28, 21], [37, 21]);
  p.line(29, 19, 32, 18, R5.auburn[1]);
  p.line(37, 18, 39, 19, R5.auburn[1]);
  p.px(39, 25, S[2]);
  p.px(38, 26, S[1]);
  p.line(34, 29, 36, 29, R5.dusk[2]);
  // sparkles around the mote and the flower
  p.px(52, 33, C.white);
  p.px(56, 38, Cy[4]);
  p.px(48, 35, Cy[3]);
  p.px(13, 6, Cy[4]);
  p.px(24, 4, C.white);
  return p.render();
}

// ------------------------------------------------------------------------------------------ Bram
function bram(): Img {
  const p = new Painter(W, H);
  const Hr = BRAM_HAIR, Sk = BRAM_SKIN, Cl = BRAM_CLOTH, St = R5.steel, Le = R5.leather, Sto = R5.stone, Go = R5.gold, Te = R5.terracotta;
  // headband tails flowing back
  p.strand(Te, [24, 15], [15, 16], [8, 22], 4, 2.5, { round: 1.5, shine: true, edge: true });
  p.strand(Te, [24, 16], [17, 21], [13, 28], 3.5, 2, { round: 1.5, edge: true, bias: -0.1 });
  // mace on his right shoulder
  p.strand(Le, [13, 53], [10, 36], [8, 24], 3, 3, { round: 1, shine: true, edge: true });
  for (const [dx, dy] of [[-6.5, 0], [0, -6.5], [6.5, 0], [0, 6.5]] as const) p.poly(St, dy ? [[5.5, 19], [7 + dx, 19 + dy], [8.5, 19]] : [[7, 17.5], [7 + dx, 19], [7, 20.5]], { round: 1, shine: true, edge: true });
  p.ellipse(St, 7, 19, 5.2, 5.2, { round: 3, shine: true, edge: true });
  p.ellipse(Go, 7, 19, 1.3, 1.3, { round: 1, shine: true });
  // legs
  p.strand(Sto, [29, 64], [27, 74], [26, 80], 10, 8, { round: 3, bias: -0.15 });
  p.strand(Sto, [38, 64], [41, 74], [42, 80], 10, 8, { round: 3, bias: -0.3 });
  p.ellipse(St, 27, 74, 4, 3.4, { round: 2, shine: true, edge: true });
  p.poly(Le, [[21, 79], [31, 79], [31, 89], [33, 93], [19, 93], [21, 87]], { round: 3, shine: true, edge: true });
  p.poly(Le, [[37, 79], [47, 79], [46, 88], [49, 93], [36, 93]], { round: 3, shine: true, edge: true, bias: -0.1 });
  p.line(19, 92, 33, 92, Le[1]);
  // gambeson body and skirt
  const body = p.poly(Cl, [[18, 39], [48, 39], [49, 60], [46, 72], [20, 72], [17, 60]], { round: 6 });
  for (let x = 23; x <= 43; x += 5) p.lineOn(body, x, 41, x + (x < 33 ? -1 : 1), 71, Cl[1]);
  p.lineOn(body, 18, 53, 48, 53, Cl[1]);
  p.lineOn(body, 18, 67, 48, 67, Cl[1]);
  p.poly(Le, [[17, 59], [49, 59], [49, 63], [17, 63]], { round: 1.5, shine: true, edge: true });
  p.poly(Go, [[31, 59], [35, 59], [35, 63], [31, 63]], { round: 1, shine: true, edge: true });
  // neck, pauldrons
  p.poly(Sk, [[27, 30], [39, 30], [40, 40], [26, 40]], { round: 3, bias: -0.3 });
  p.ellipse(St, 47, 41, 8.5, 6.5, { round: 3, shine: true, edge: true });
  p.poly(St, [[40, 45], [55, 45], [54, 50], [41, 50]], { round: 2, shine: true, edge: true, bias: -0.1 });
  // right arm with the iron gauntlet gripping the mace
  p.ellipse(St, 18, 41, 8.5, 6.5, { round: 3, shine: true, edge: true });
  p.poly(St, [[11, 45], [26, 45], [25, 50], [12, 50]], { round: 2, shine: true, edge: true, bias: -0.1 });
  p.strand(Cl, [14, 48], [10, 52], [12, 55], 7, 6, { round: 3, edge: true });
  p.ellipse(St, 13, 52, 5, 4.5, { round: 3, shine: true, edge: true, bias: -0.05 });
  // tower shield planted in front of his left side
  p.poly(St, [[40, 50], [60, 48], [61, 82], [51, 92], [41, 84]], { round: 4, shine: true, edge: true });
  p.poly(St, [[43, 53], [58, 51], [58, 80], [51, 88], [44, 81]], { round: 3, bias: -0.15, edge: true });
  p.poly(Go, [[51, 58], [56, 66], [51, 76], [46, 66]], { round: 2, shine: true, edge: true });
  p.poly(Go, [[50, 63], [52, 63], [52, 69], [50, 69]], { round: 1, bias: 0.4 });
  for (const [x, y] of [[43, 52], [58, 50], [59, 80], [43, 82], [51, 90]] as const) p.px(x, y, St[4]);
  p.ellipse(Sk, 42, 54, 3, 2.6, { round: 2, edge: true });
  // head
  p.ellipse(Sk, 24.5, 22, 2.2, 3.2, { round: 2, bias: -0.1 });
  p.poly(Sk, [[25, 13], [41, 12], [43, 20], [42, 28], [39, 33], [33, 36], [28, 35], [25, 30], [24, 21]], { round: 8, bias: 0.15, fall: 0.06 });
  p.poly(Hr, [[24, 14], [26, 6], [33, 3], [40, 4], [44, 10], [43, 14]], { round: 4, shine: true, bias: 0.1 });
  p.poly(Te, [[23, 11], [44, 9], [44, 14], [23, 15]], { round: 2, shine: true, edge: true });
  p.poly(Hr, [[25, 25], [29, 30], [37, 30], [42, 24], [42, 29], [39, 34], [33, 38], [28, 37], [25, 31]], { round: 3, bias: -0.05 });
  p.strand(Hr, [29, 28], [34, 26], [40, 28], 3, 2, { round: 1.5, line: 0 });
  face(p, R5.earth, Sk, [27, 19], [36, 19]);
  p.line(26, 17, 32, 17, Hr[1]);
  p.line(27, 16, 31, 16, Hr[1]);
  p.line(36, 17, 40, 17, Hr[1]);
  p.line(26, 15, 30, 22, Sk[4]);
  p.line(40, 22, 41, 24, Sk[1]);
  p.line(39, 24, 40, 24, Sk[1]);
  p.line(32, 31, 36, 31, Sk[0]);
  return p.render();
}

export function conceptSheet(id: string, title: string, file: string, draw: () => Img, notes: string) {
  const def: SheetDef = { id, kind: 'art', title, file, frameW: W, frameH: H, cols: 1, rows: 1, notes };
  return { def, render: () => toRGBA(draw()) };
}
const NOTE = 'Concept sprite, 64×96, three-quarter view, hero pose: the reference for a pixel artist, not used in game.';
export const CONCEPTS = [
  conceptSheet('art_kai', 'Kai concept sprite', 'assets/concept/kai.png', kai, `${NOTE} Kai Arden: ash-silver spikes, crimson scarf, open navy coat, steel pauldron, crystal-set broadsword.`),
  conceptSheet('art_lyra', 'Lyra concept sprite', 'assets/concept/lyra.png', lyra, `${NOTE} Lyra Vale: auburn side braid with a rose flower, rose cropped jacket, white-and-sky dress, gold pendant, crystal-flower staff.`),
  conceptSheet('art_bram', 'Bram concept sprite', 'assets/concept/bram.png', bram, `${NOTE} Bram Holt: terracotta headband, beard and brow scar, olive gambeson under steel plates, iron gauntlet, flanged mace, tower shield with a gold crest.`),
];
