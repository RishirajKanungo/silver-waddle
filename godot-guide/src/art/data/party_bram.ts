// Bram Holt, guardian (sheet `guard`): broad and tall, deep tan skin, short dark beard, a scar across
// one brow, a terracotta cloth headband whose tails flutter, an olive gambeson under steel plates,
// one huge iron gauntlet, a steel tower shield with a gold crest and a heavy flanged mace.
import { Img, R5, blit } from './lib';
import { legSet } from './party_parts';
import { PI, impact, orb, type Moves } from './party_poses';
import { legend, pg, ribbon, stamp, twinkle, type Facing, type PartyRig, type Pose, type TrailP, type WeaponP } from './party_rig';
import { sideLegs, type SideLegStyle } from './party_parts';

const L5 = R5.leather;
/** dark hair and beard: leather one step darker */
export const BRAM_HAIR = [L5[0], L5[0], L5[1], L5[2], L5[3]] as const;
const T5 = R5.tan, M5 = R5.moss;
/** tan skin lifted one step so the face reads against the dark beard; `9` is the pale scar */
export const BRAM_SKIN = [T5[0], T5[2], T5[3], T5[4], R5.skin[3]] as const;
/** olive gambeson: moss one step darker */
export const BRAM_CLOTH = [M5[0], M5[0], M5[1], M5[2], M5[3]] as const;
export const BRAM_MATS = { hair: BRAM_HAIR, skin: BRAM_SKIN, a: BRAM_CLOTH, b: R5.terracotta, c: R5.leather, m: R5.steel, u: R5.gold, d: R5.stone };
const K = legend(BRAM_MATS);
const ST = R5.steel;

// ------------------------------------------------------------------------------------------ heads
const headDown = pg(K, `
  ...12222221...
  ..1233332221..
  .123333222211.
  .iiiiihhhhhgg.
  .hhhhhgggggfg.
  .278877777972.
  .271177771972.
  .677777777776.
  .677778877776.
  .212276672212.
  ..1222222221..
  ...11222211...
`);
const headUp = pg(K, `
  ...12222221...
  ..1233332221..
  .123333322211.
  .iiiiihhhhhgg.
  .hhhhhggihgfg.
  .233332222221.
  .233322222211.
  .223222222111.
  .122222221111.
  ..1222221111..
  ...67777776...
  ...66777766...
`);
const headSide = pg(K, `
  ....1222221...
  ..12333322221.
  .123333222221.
  fiiiiihhhhhgg.
  .hhhhhhgggggg.
  .212277777977.
  .212167777197.
  .2121677777778
  ..12167777777.
  ..11212222676.
  ...1122222221.
  ....11222211..
`);

// ------------------------------------------------------------------------------------------ torsos
const torsoDown = pg(K, `
  .stsrcdcbqrsq.
  sttsrcddccqrsq
  rssqcddccbbqrq
  ..cdddcccccb..
  ..cbbbbbbbbb..
  ..lmmmwxmmml..
  ..cddccccccb..
  ..cdcb..cccb..
`);
const torsoUp = pg(K, `
  .stsrcdcbqrsq.
  sttsrccccbqrsq
  rssqcdcccbbqrq
  ..cdccccccbb..
  ..cbbbbbbbbb..
  ..lmmmmmmmml..
  ..cdcccccccb..
  ..cdcb..cccb..
`);
const torsoSide = pg(K, `
  ..stsrcdc..
  .sttsrcddc.
  .rssqcddcc.
  ..cddcccb..
  ..cbbbbbb..
  ..lmmmmwm..
  ..cddcccb..
  ..cdcb.cb..
`);

// ------------------------------------------------------------------------------------------ legs
const leg = pg(K, `
  DCCB.
  DCCB.
  nnmml
  nmmml
  nmmml
  mmlll
`);
const SIDE: SideLegStyle = { pants: R5.stone, boot: R5.leather, w: 4, bootH: 3, cuff: R5.leather, toe: 2 };
const hip: [number, number] = [15, 23];
const S = (near: [number, number], far: [number, number], h: [number, number] = hip) => sideLegs(SIDE, h, near, far);
const sideSet = [
  S([16, 28], [13, 28]),
  S([18, 28], [11, 28]),
  S([15, 28], [15, 27]),
  S([12, 28], [17, 28]),
  S([16, 27], [14, 28]),
  S([17, 28], [12, 28], [15, 25]),
  S([17, 26], [13, 27]),
  S([20, 28], [10, 28], [15, 24]),
];

// ------------------------------------------------------------------------------------------ shield & mace
const shieldFront = pg(K, `
  .tssssq.
  tsrrrrrq
  srrrxrrq
  srrwyxrq
  srwxyxwq
  srrwxwrq
  srrrwrrq
  srrrrrrq
  .srrrrq.
  ..sqqq..
`);
const shieldBack = pg(K, `
  .qqqqqq.
  qrrrrrrq
  qrmmmmrq
  qrrlrrrq
  qrrlrrrq
  qrmmmmrq
  qrrrrrrq
  qrrrrrrq
  .qrrrrq.
  ..qqqq..
`);
const shieldSide = pg(K, `
  ts.
  tsq
  srq
  sxq
  swq
  srq
  srq
  srq
  .sq
  .q.
`);
function offhand(img: Img, o: NonNullable<Pose['off']>) {
  const s = o.kind === 'back' ? shieldBack : o.kind === 'side' ? shieldSide : shieldFront;
  blit(img, s, Math.round(o.x - s.w / 2), Math.round(o.y - s.h / 2));
}
const MACE_HEAD = pg(K, `
  .s.s.
  stsrq
  .srq.
  srqqq
  .q.q.
`);
export function bramMace(img: Img, x: number, y: number, a: number, len = 1) {
  const L = Math.round(7 * len);
  stamp(img, x, y, a, L + 2, (u, v) => {
    if (u < -2.5 || u > L + 0.5 || Math.abs(v) > 0.62) return 0;
    if (u < -1.5) return R5.gold[3];
    return v > 0 ? L5[3] : L5[2];
  });
  const hx = Math.round(x + Math.cos(a) * (L + 2)), hy = Math.round(y + Math.sin(a) * (L + 2));
  MACE_HEAD.each((fx, fy, c) => img.set(hx - 2 + fx, hy - 2 + fy, c));
}
function weapon(img: Img, wp: WeaponP) {
  bramMace(img, wp.x, wp.y, wp.a, wp.len ?? 1);
}

// ------------------------------------------------------------------------------------------ headband tails
function trail(img: Img, f: Facing, x: number, y: number, t: TrailP) {
  for (const [dy, ph, len] of [[0, 0, 1], [1, 1.3, 0.8]] as const) {
    const n = 4, segLen = 1.6 * (t.len ?? 1) * len;
    const pts: [number, number][] = [[x, y + dy]];
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      const ang = t.a + dy * 0.35 * (f === 'side' ? -1 : 1) + Math.sin((t.ph ?? 0) + ph + i * 1.2) * (t.amp ?? 0.3) * k;
      const [px, py] = pts[i - 1];
      pts.push([px + Math.cos(ang) * segLen, py + Math.sin(ang) * segLen]);
    }
    ribbon(img, pts, (k) => 1.9 - k * 0.5, R5.terracotta, { end: 'point' });
  }
}

export const bramRig: PartyRig = {
  parts: {
    down: {
      head: headDown, torso: torsoDown, legs: legSet(leg, 2, 14),
      headAt: [9, 3], torsoAt: [9, 15], legsAt: [9, 23],
      backShoulder: [9, 17], frontShoulder: [21, 17],
      eyes: [[3, 7], [9, 7]],
      trailAt: [21, 7],
    },
    up: {
      head: headUp, torso: torsoUp, legs: legSet(leg, 2, 14),
      headAt: [9, 3], torsoAt: [9, 15], legsAt: [9, 23],
      backShoulder: [21, 17], frontShoulder: [9, 17],
      eyes: [],
      trailAt: [17, 8], trailFront: true,
    },
    side: {
      head: headSide, torso: torsoSide, legs: sideSet,
      headAt: [8, 3], torsoAt: [10, 15], legsAt: [0, 0],
      frontShoulder: [14, 17], backShoulder: [17, 17],
      eyes: [[11, 7]],
      trailAt: [8, 6],
    },
  },
  arms: {
    // the back (right) arm wears the huge iron gauntlet; the front arm carries the shield
    back: { upper: BRAM_CLOTH, lower: ST, hand: ST },
    front: { upper: BRAM_CLOTH, lower: ST, hand: R5.tan },
  },
  skin: R5.tan,
  iris: R5.earth,
  lid: T5[3],
  brow: BRAM_HAIR[1],
  weapon,
  offhand,
  trail,
};

// ------------------------------------------------------------------------------------------ moves
const grip = (f: Facing, arm: 'front' | 'back', hx: number, hy: number, tdx = 0) => {
  const P = bramRig.parts[f];
  const [sx, sy] = arm === 'front' ? P.frontShoulder : P.backShoulder;
  return { x: sx + hx + tdx + 0.5, y: sy + hy + 0.5 };
};
const shieldAt = (f: Facing, dx = 0, dy = 0, kind?: string): Pose['off'] =>
  f === 'down' ? { x: 22 + dx, y: 23 + dy, kind: kind ?? 'front' } : f === 'up' ? { x: 9 + dx, y: 22 + dy, kind: kind ?? 'back' } : { x: 21 + dx, y: 22 + dy, kind: kind ?? 'side' };
const GOLD = (img: Img, x: number, y: number) => twinkle(img, x, y, 1, 2, R5.gold[3]);

function carry(p: Pose): Pose {
  const f = p.f, tdx = p.torsoDx ?? 0;
  const q: Pose = { ...p };
  if (f === 'down') {
    const a = p.back ?? { hx: -1, hy: 4 };
    q.back = a;
    q.wpn = { ...grip(f, 'back', a.hx, a.hy, tdx), a: PI / 2 + 0.35, hold: 'back' };
    q.front = { hx: 0, hy: 3 };
  } else if (f === 'up') {
    const a = p.front ?? { hx: 1, hy: 4 };
    q.front = a;
    q.wpn = { ...grip(f, 'back', 1, 4, tdx), a: PI / 2 - 0.35, hold: 'back', back: true };
    q.back = { hx: 1, hy: 4 };
  } else {
    const a = { hx: 1, hy: 4 };
    q.front = a;
    q.wpn = { ...grip(f, 'front', a.hx, a.hy, tdx), a: -PI + 0.6, hold: 'front', back: false };
  }
  q.off = { ...shieldAt(f, tdx, 0)! };
  return q;
}

export const bramMoves: Moves = {
  carry: (p) => carry(p),
  trail: (kind, f, k) => {
    const fl = [0, 1.4, 2.8, 4.2][k % 4];
    const fast = kind === 'dash' || kind === 'attack';
    if (f === 'down') return { a: fast ? 0.1 : 0.55, ph: fl, amp: kind === 'idle' ? 0.25 : 0.5 };
    if (f === 'up') return { a: PI / 2 + 0.25, ph: fl, amp: kind === 'idle' ? 0.2 : 0.4 };
    return { a: fast ? PI * 1.02 : PI * 0.78, ph: fl, amp: kind === 'idle' ? 0.25 : 0.5 };
  },
  attack: (f) => {
    const C = (p: Pose) => carry(p);
    if (f === 'down')
      return [
        { ...C({ f, legs: 0, bob: -1, eyes: 'focus' }), off: shieldAt(f, -2, -2) },
        { ...C({ f, legs: 1, bob: 1, eyes: 'focus' }), off: shieldAt(f, -4, 3), post: (img: Img) => impact(img, 19, 29) },
        { ...C({ f, legs: 1, bob: 1 }), off: shieldAt(f, -4, 3), post: (img: Img) => { GOLD(img, 12, 30); GOLD(img, 26, 29); } },
        { ...C({ f, legs: 0 }), off: shieldAt(f, -1, 1) },
      ];
    if (f === 'up')
      return [
        { ...C({ f, legs: 0, bob: 1 }), off: shieldAt(f, 2, 1) },
        { ...C({ f, legs: 1, bob: -1 }), off: shieldAt(f, 5, -6), post: (img) => impact(img, 14, 6) },
        { ...C({ f, legs: 1, bob: -1 }), off: shieldAt(f, 5, -6), post: (img) => { GOLD(img, 9, 4); GOLD(img, 20, 3); } },
        { ...C({ f, legs: 0 }), off: shieldAt(f, 2, -1) },
      ];
    return [
      { ...C({ f, legs: 0, eyes: 'focus', torsoDx: -1, headDx: -1 }), off: shieldAt(f, -3, 0) },
      { ...C({ f, legs: 7, torsoDx: 1, headDx: 1, eyes: 'focus' }), off: shieldAt(f, 5, 0), post: (img) => impact(img, 29, 21) },
      { ...C({ f, legs: 7, torsoDx: 1, headDx: 1 }), off: shieldAt(f, 5, 0), post: (img) => { GOLD(img, 29, 14); GOLD(img, 30, 27); } },
      { ...C({ f, legs: 1 }), off: shieldAt(f, 1, 0) },
    ];
  },
  cast: () => [
    { ...carry({ f: 'down', eyes: 'closed' }), back: { hx: 1, hy: -3 }, wpn: undefined, post: (img) => { twinkle(img, 6, 13, 1); twinkle(img, 25, 13, 1); } },
    { ...carry({ f: 'down', eyes: 'closed', bob: 1 }), back: { hx: 4, hy: 2 }, wpn: undefined, post: (img) => orb(img, 15, 22, 2, R5.gold) },
    { ...carry({ f: 'down', eyes: 'open' }), back: { hx: -3, hy: 1 }, wpn: undefined, post: (img) => { twinkle(img, 4, 18, 2); twinkle(img, 27, 17, 2); twinkle(img, 15, 1, 1); } },
  ],
  guard: () => ({ ...carry({ f: 'down', bob: 1, eyes: 'focus' }), off: { x: 16, y: 22, kind: 'front' } }),
};
