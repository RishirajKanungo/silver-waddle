// Kai Arden, swordsman (sheet `hero`): spiky ash-silver hair, long crimson scarf, open navy
// high-collar coat, one steel pauldron, an oversized single-edged broadsword with a crystal shard.
import { Img, R5 } from './lib';
import { legSet, sideLegs, type SideLegStyle } from './party_parts';
import { legend, pg, ribbon, stamp, twinkle, type Facing, type PartyRig, type TrailP, type WeaponP } from './party_rig';
import { PI, orb, type Moves } from './party_poses';

export const KAI_MATS = { hair: R5.ash, skin: R5.skin, a: R5.navy, b: R5.crimson, c: R5.leather, m: R5.steel, u: R5.crystal, d: R5.stone, e: R5.gold };
const K = legend(KAI_MATS);

// ------------------------------------------------------------------------------------------ heads
const headDown = pg(K, `
  ......4.........
  ..3...43....3...
  ..43..432..32...
  ...43.4322.322..
  3..433432223221.
  .34433432222211.
  3443324322212111
  .343243222121111
  .21366732666211.
  .21877777777711.
  .12877777777761.
  ..187777777776..
  ...87777677766..
  ....667777766...
`);
const headUp = pg(K, `
  ......4.........
  ..3...43....3...
  ..43..432..32...
  ...43.4322.322..
  3..433432223221.
  .34433432222211.
  3443324322212111
  .343243222121111
  .232133221221111
  .22123222121111.
  .12122212211111.
  ..112121211111..
  ...1111111111...
  ....66777766....
`);
const headSide = pg(K, `
  ......4.........
  ...3..43...3....
  ...43.432.43....
  ....4343224322..
  .3.43432243222..
  34434322432221..
  .344322432221233
  .343224322217733
  ..21221221287773
  ..2121221187777.
  ...1212167777778
  ....11116777777.
  .....1116777767.
  .........66776..
`);

// ------------------------------------------------------------------------------------------ torsos
const torsoDown = pg(K, `
  .edghiihgcb.
  dcdghiihgcst
  dceBhiigBcrs
  dceBBhgBBbrq
  dceBBBgBBcq.
  .lmmnHImml..
  .dcd.BB.cbb.
`);
const torsoUp = pg(K, `
  .edghhhhgcb.
  dcdghhhhgcst
  dcddcccccbrs
  dcdccccccbrq
  dcdcccbccbq.
  .lmmmmmmml..
  .dcdcbbccbb.
`);
const torsoSide = pg(K, `
  ..dghiihg.
  .dcghiihgB
  dcdcccdeBB
  dcdcccdeBC
  dcdcccdeB.
  .lmmmmmHm.
  .dcdc.dcb.
`);

// ------------------------------------------------------------------------------------------ legs
const leg = pg(K, `
  CCB.
  DCB.
  nnml
  mnml
  mmml
  nmll
`);
const SIDE: SideLegStyle = { pants: R5.stone, boot: R5.leather, w: 3, bootH: 3, cuff: R5.leather };
const hip: [number, number] = [15, 23];
const S = (near: [number, number], far: [number, number], h: [number, number] = hip) => sideLegs(SIDE, h, near, far);
/** side legs: stand, contact A, pass A, contact B, pass B, crouch, tuck, lunge */
const sideSet = [
  S([16, 28], [14, 28]),
  S([18, 28], [12, 28]),
  S([15, 28], [16, 27]),
  S([12, 28], [18, 28]),
  S([16, 27], [15, 28]),
  S([17, 28], [13, 28], [15, 25]),
  S([17, 26], [13, 27]),
  S([20, 28], [11, 28], [15, 24]),
];

// ------------------------------------------------------------------------------------------ sword
/** The broadsword in local coords: u along the blade from the grip, w across (+w = cutting edge). */
export function kaiSword(img: Img, x: number, y: number, a: number, len = 1) {
  const L = Math.round(13 * len);
  const St = R5.steel, Cr = R5.crystal, Le = R5.leather;
  stamp(img, x, y, a, L + 4, (u, v, side) => {
    const w = v * side; // raw across, +w = edge side
    if (u < -3.5 || u > L + 0.5) return 0;
    if (u < -2.5) return Math.abs(w) < 0.8 ? St[3] : 0; // pommel
    if (u < 0.5) return Math.abs(w) < 0.6 ? (u < -1 ? Le[2] : Le[3]) : 0; // grip
    if (u < 1.5) return Math.abs(w) < 2.3 ? (v > 0.4 ? St[4] : v < -0.4 ? St[1] : St[3]) : 0; // guard
    // blade: from w=-1.2 (spine) to w=+1.7 (edge); the edge clips to the spine near the tip
    const tip = u > L - 3 ? (u - (L - 3)) * 1.1 : 0;
    if (w < -1.2 || w > 1.7 - tip) return 0;
    if (u < 3.6 && Math.abs(w - 0.2) < 0.7) return v > 0 ? Cr[4] : Cr[3]; // crystal shard
    if (w > 0.75 - tip) return v > 0 ? St[4] : St[3]; // bright edge
    if (w < -0.45) return St[1]; // spine
    return v > 0 ? St[3] : St[2];
  });
}
function weapon(img: Img, wp: WeaponP) {
  kaiSword(img, wp.x, wp.y, wp.a, wp.len ?? 1);
}
/** On his back: hilt over the right shoulder. */
function sheath(img: Img, f: Facing, dx: number, bob: number, front: boolean) {
  if (f === 'down' && !front) kaiSword(img, 9 + dx, 14 + bob, Math.PI * 0.3);
  if (f === 'up' && front) kaiSword(img, 22 + dx, 14 + bob, Math.PI * 0.7);
  if (f === 'side' && !front) kaiSword(img, 11 + dx, 13 + bob, Math.PI * 0.42);
}

// ------------------------------------------------------------------------------------------ scarf
function trail(img: Img, f: Facing, x: number, y: number, t: TrailP) {
  const n = 6, segLen = 1.75 * (t.len ?? 1);
  const pts: [number, number][] = [[x, y]];
  // droop: the cloth sags towards the ground the further it is from the neck (less when it flies)
  const droop = f === 'up' ? 0 : (Math.cos(t.a) > 0 ? 1 : -1) * 0.5 * (1 - Math.min(1, Math.abs(Math.sin(t.a)) * 0)) * (t.len && t.len > 1.05 ? 0.3 : 1);
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    const ang = t.a + droop * k + Math.sin((t.ph ?? 0) + i * 1.1) * (t.amp ?? 0.3) * k;
    const [px, py] = pts[i - 1];
    pts.push([px + Math.cos(ang) * segLen, py + Math.sin(ang) * segLen]);
  }
  ribbon(img, pts, (k) => 2.5 - k * 1.1, R5.crimson, { end: 'fork' });
}

export const kaiRig: PartyRig = {
  parts: {
    down: {
      head: headDown, torso: torsoDown, legs: legSet(leg, 2, 12),
      headAt: [8, 2], torsoAt: [10, 16], legsAt: [10, 23],
      backShoulder: [9, 17], frontShoulder: [21, 17],
      eyes: [[4, 10], [10, 10]],
      trailAt: [20, 17],
    },
    up: {
      head: headUp, torso: torsoUp, legs: legSet(leg, 2, 12),
      headAt: [8, 2], torsoAt: [10, 16], legsAt: [10, 23],
      backShoulder: [21, 17], frontShoulder: [9, 17],
      eyes: [],
      trailAt: [16, 17], trailFront: true,
    },
    side: {
      head: headSide, torso: torsoSide, legs: sideSet,
      headAt: [7, 2], torsoAt: [11, 16], legsAt: [0, 0],
      frontShoulder: [14, 17], backShoulder: [17, 17],
      eyes: [[13, 9]],
      trailAt: [12, 16],
    },
  },
  arms: {
    front: { upper: R5.navy, lower: R5.navy, hand: R5.leather },
    back: { upper: R5.navy, lower: R5.navy, hand: R5.leather },
  },
  skin: R5.skin,
  iris: R5.gold,
  lid: R5.skin[2],
  brow: R5.ash[1],
  weapon,
  sheath,
  trail,
};

// ------------------------------------------------------------------------------------------ moves
const SMEAR: [number, number, number] = [R5.crystal[2], R5.crystal[3], R5.crystal[4]];
/** grip point (centre of the fist) for a hand at (hx, hy) from a shoulder */
const grip = (f: Facing, arm: 'front' | 'back', hx: number, hy: number, tdx = 0) => {
  const P = kaiRig.parts[f];
  const [sx, sy] = arm === 'front' ? P.frontShoulder : P.backShoulder;
  return { x: sx + hx + tdx + 0.5, y: sy + hy + 0.5 };
};

export const kaiMoves: Moves = {
  carry: (p, kind) => (kind === 'dash' ? p : { ...p, sheathed: true }),
  trail: (kind, f, k) => {
    const sway = [0, 0.6, 1.2, 1.8][k % 4];
    const fast = kind === 'dash' || kind === 'attack';
    if (f === 'down') return { a: fast ? 0.05 : kind === 'walk' ? 0.35 : 0.6, ph: sway * 2 + k, amp: kind === 'idle' ? 0.35 : 0.7, len: fast ? 1.15 : 1 };
    if (f === 'up') return { a: PI / 2 + (kind === 'walk' ? (k % 2 ? 0.15 : -0.15) : 0.05), ph: sway * 2 + k, amp: kind === 'idle' ? 0.15 : 0.35, len: kind === 'idle' ? 0.95 : 1.05 };
    return { a: fast ? PI * 1.02 : kind === 'walk' ? PI * 0.9 : kind === 'jump' && k === 1 ? PI * 0.75 : PI * 0.7, ph: sway * 2 + k, amp: kind === 'idle' ? 0.35 : 0.7, len: fast ? 1.15 : 1 };
  },
  dash: (p) => {
    const g = grip(p.f, p.f === 'up' ? 'front' : p.f === 'down' ? 'back' : 'front', p.f === 'side' ? -3 : p.f === 'down' ? -2 : 2, 3, p.torsoDx ?? 0);
    return { ...p, wpn: { ...g, a: p.f === 'side' ? PI * 0.85 : p.f === 'down' ? PI * 0.75 : PI * 0.3, back: p.f !== 'up', hold: p.f === 'down' ? 'back' : 'front', len: 0.9 } };
  },
  attack: (f) => {
    if (f === 'down') {
      const W = (hx: number, hy: number, a: number, len = 0.8) => ({ ...grip(f, 'back', hx, hy), a, hold: 'back' as const, len });
      return [
        { f, legs: 1, eyes: 'focus', back: { hx: -3, hy: -4 }, front: { hx: 1, hy: 3 }, wpn: { ...W(-3, -4, -1.95), back: true } },
        { f, legs: 2, bob: 1, eyes: 'focus', back: { hx: 0, hy: 5 }, front: { hx: 1, hy: 2 }, wpn: W(0, 5, PI * 0.82), smear: { cx: 16, cy: 19, r: 12, a0: PI * 1.25, a1: PI * 0.8, w: 5, front: true, colors: SMEAR } },
        { f, legs: 2, bob: 1, back: { hx: 9, hy: 5 }, front: { hx: 2, hy: 3 }, wpn: W(9, 5, PI * 0.12), smear: { cx: 16, cy: 18, r: 11, a0: PI * 0.85, a1: PI * 0.1, w: 4, fade: true, front: true, colors: SMEAR } },
        { f, legs: 0, back: { hx: 6, hy: 5 }, front: { hx: 0, hy: 4 }, wpn: W(6, 5, PI * 0.3) },
      ];
    }
    if (f === 'up') {
      const W = (hx: number, hy: number, a: number, back = true, len = 0.9) => ({ ...grip(f, 'front', hx, hy), a, hold: 'front' as const, back, len });
      return [
        { f, legs: 1, front: { hx: 2, hy: -3 }, back: { hx: -1, hy: 3 }, wpn: W(2, -3, -0.4, false) },
        { f, legs: 2, bob: -1, front: { hx: -3, hy: -4 }, back: { hx: 0, hy: 3 }, wpn: W(-3, -4, -1.8), smear: { cx: 16, cy: 14, r: 14, a0: -PI * 0.05, a1: -PI * 0.6, w: 5, colors: SMEAR } },
        { f, legs: 2, bob: -1, front: { hx: -7, hy: -2 }, back: { hx: 0, hy: 4 }, wpn: W(-7, -2, -2.6), smear: { cx: 16, cy: 14, r: 14, a0: -PI * 0.3, a1: -PI * 0.95, w: 4, fade: true, colors: SMEAR } },
        { f, legs: 0, front: { hx: -4, hy: 2 }, back: { hx: 0, hy: 4 }, wpn: W(-4, 2, -2.2) },
      ];
    }
    const W = (hx: number, hy: number, a: number, tdx = 0, len = 0.9) => ({ ...grip(f, 'front', hx, hy, tdx), a, hold: 'front' as const, len });
    return [
      { f, legs: 0, eyes: 'focus', torsoDx: -1, headDx: -1, front: { hx: -3, hy: -3 }, back: { hx: -1, hy: 3 }, wpn: { ...W(-3, -3, -2.4, -1), back: true } },
      { f, legs: 7, torsoDx: 1, headDx: 1, eyes: 'focus', front: { hx: 5, hy: 0 }, back: { hx: -2, hy: 3 }, wpn: W(5, 0, -0.1, 1), smear: { cx: 17, cy: 20, r: 13, a0: -PI * 0.55, a1: 0.05, w: 5, front: true, colors: SMEAR } },
      { f, legs: 7, torsoDx: 1, headDx: 1, front: { hx: 5, hy: 3 }, back: { hx: -2, hy: 3 }, wpn: W(5, 3, 0.8, 1), smear: { cx: 17, cy: 20, r: 13, a0: -PI * 0.35, a1: PI * 0.3, w: 4, fade: true, front: true, colors: SMEAR } },
      { f, legs: 1, front: { hx: 3, hy: 4 }, back: { hx: -1, hy: 4 }, wpn: W(3, 4, 1.3) },
    ];
  },
  cast: () => [
    { f: 'down', eyes: 'closed', sheathed: true, back: { hx: 1, hy: 1 }, front: { hx: -1, hy: 1 }, post: (img) => { twinkle(img, 7, 14, 1); twinkle(img, 24, 13, 1); } },
    { f: 'down', eyes: 'closed', sheathed: true, bob: 1, back: { hx: 4, hy: 3 }, front: { hx: -4, hy: 3 }, post: (img) => orb(img, 15, 22, 2, R5.crystal) },
    { f: 'down', eyes: 'open', sheathed: true, back: { hx: -3, hy: 1 }, front: { hx: 3, hy: 1 }, post: (img) => { twinkle(img, 5, 18, 2); twinkle(img, 26, 18, 2); twinkle(img, 15, 1, 1); } },
  ],
  guard: () => ({ f: 'down', bob: 1, eyes: 'focus', back: { hx: 3, hy: 2 }, front: { hx: -3, hy: 2 }, wpn: { ...grip('down', 'back', 3, 2), a: -0.12, hold: 'back', len: 0.9 } }),
};
