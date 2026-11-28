// Lyra Vale, mage and healer (sheet `mage`): long auburn hair in one thick side braid with a rose
// flower ornament, white-and-sky dress, short rose cropped jacket, gold pendant, light boots, green
// eyes, and a slender white staff topped with a blooming crystal flower.
import { Img, R5 } from './lib';
import { PI, orb, type Moves } from './party_poses';
import { FH, FW, legend, pg, ribbon, stamp, twinkle, type Facing, type PartyRig, type TrailP, type WeaponP } from './party_rig';

const A5 = R5.auburn;
/** auburn shifted one step darker: the grids' 1-4 read as deep shadow, base, light, highlight */
export const LYRA_HAIR = [A5[0], A5[0], A5[1], A5[2], A5[3]] as const;
export const LYRA_MATS = { hair: LYRA_HAIR, skin: R5.skin, a: R5.ash, b: R5.rose, c: R5.earth, m: R5.crystal, u: R5.gold, d: R5.water, e: R5.forest };
const K = legend(LYRA_MATS);
const ASH = R5.ash, WAT = R5.water, EAR = R5.earth;

// ------------------------------------------------------------------------------------------ heads
const headDown = pg(K, `
  ....122221....
  ..1233332221..
  .123344333221.
  .ij34433332221
  hji33333322211
  .hh23322222211
  12237778322211
  12877777773221
  12877777777621
  12777777777621
  12877777777621
  12.87776777.21
  ....667766....
`);
const headUp = pg(K, `
  ....122221....
  ..1233332221..
  .123344333221.
  .1234433332ij.
  12333333322hji
  12333322222hh.
  12333322222211
  12233222222211
  12223222222111
  11222222221111
  .112222222111.
  ..1122222111..
  ....677776....
`);
const headSide = pg(K, `
  .....12221....
  ...123333221..
  ..12334433321.
  .ij23344333321
  hji23333333221
  .hh23333322233
  12233332277783
  12223332177773
  1222332217777.
  12223221677778
  1122221167777.
  .11221.677767.
  ..111...66776.
`);

// ------------------------------------------------------------------------------------------ torsos
const torsoDown = pg(K, `
  .hii88ihg.
  hiidvwdihg
  hiiddeddhg
  ghidddcdhg
  .gDEEEEDg.
  .cddddddc.
`);
const torsoUp = pg(K, `
  .hiiiiihg.
  hiiiihhhhg
  hiihhhhhhg
  ghhhhhhhgg
  .gDEEEEDg.
  .cddddddc.
`);
const torsoSide = pg(K, `
  .hii88g.
  hiidwdhg
  hiiddDhg
  ghiddcdg
  .DEEEDC.
  .cdddcc.
`);

// ------------------------------------------------------------------------------------------ skirt
/** Front skirt and boots: an A-line skirt that sways, sky hem, boots peeking out. Fill only. */
function skirtFront(sway: number, dyL: number, dyR: number, back = false): Img {
  const o = new Img(12, 7);
  for (let y = 0; y < 5; y++) {
    const t = y / 4;
    const x0 = Math.round(1.5 - 1.5 * t + (y >= 3 ? sway : 0)), x1 = Math.round(10.5 + 1.5 * t + (y >= 3 ? sway : 0));
    for (let x = x0; x <= x1; x++) {
      const hem = y === 4;
      const R = hem ? WAT : ASH;
      let k = x <= x0 ? 4 : x >= x1 ? 2 : 3;
      if (!hem && !back && (x === 4 + Math.round(t) || x === 8 + Math.round(t * 1.5))) k = 2; // folds
      if (!hem && back && (x === 5 || x === 7 + Math.round(t))) k = 2;
      if (hem) k = x <= x0 + 1 ? 4 : x >= x1 - 1 ? 2 : 3;
      o.set(x, y, R[k]);
    }
  }
  const boot = (x: number, dy: number) => {
    if (dy < -1) return;
    o.set(x, 5 + dy, EAR[3]);
    o.set(x + 1, 5 + dy, EAR[2]);
    o.set(x, 6 + dy, EAR[2]);
    o.set(x + 1, 6 + dy, EAR[1]);
  };
  boot(3, dyL);
  boot(7, dyR);
  return o;
}
const skirtDown = [skirtFront(0, 0, 0), skirtFront(-1, 0, -1), skirtFront(1, -1, 0), skirtFront(0, -2, -2)];
const skirtUp = [skirtFront(0, 0, 0, true), skirtFront(-1, -1, 0, true), skirtFront(1, 0, -1, true), skirtFront(0, -2, -2, true)];

/** Side skirt: feet first, then the skirt flaring and swaying opposite to the stride. */
function skirtSide(sway: number, near: number | null, far: number | null, hipY = 22, hemY = 26, footY = 28): Img {
  const L = new Img(FW, FH);
  const foot = (x: number | null, dark: boolean, y = footY) => {
    if (x === null) return;
    const s = dark ? 1 : 0;
    for (let i = 0; i < 3; i++) L.set(x + i, y, EAR[2 - s - (i === 2 ? 0 : 0)]);
    L.set(x, y - 1, EAR[3 - s]);
    L.set(x + 1, y - 1, EAR[2 - s]);
  };
  foot(far, true, far !== null && far < 0 ? footY : footY);
  foot(near, false);
  for (let y = hipY; y <= hemY; y++) {
    const t = (y - hipY) / (hemY - hipY);
    const x0 = Math.round(12 - 2 * t + sway * t), x1 = Math.round(19 + 2 * t + sway * t);
    for (let x = x0; x <= x1; x++) {
      const hem = y === hemY;
      const R = hem ? WAT : ASH;
      const k = x <= x0 ? 4 : x >= x1 ? 2 : x === x1 - 3 ? 2 : 3;
      L.set(x, y, R[k]);
    }
  }
  return L;
}
const skirtSideSet = [
  skirtSide(0, 16, 13),
  skirtSide(-1, 19, 11),
  skirtSide(0, 15, null),
  skirtSide(1, 11, 18),
  skirtSide(0, null, 15),
  skirtSide(-1, 17, 13, 23, 27),
  skirtSide(-2, null, null, 22, 26),
  skirtSide(-2, 20, 11, 23, 27),
];

// ------------------------------------------------------------------------------------------ staff
const FLOWER = pg(K, `
  ..t..
  .srs.
  tsxst
  .qsq.
  ..q..
`);
/** The staff: slender white shaft, gold collar, crystal flower at the head end. */
export function lyraStaff(img: Img, x: number, y: number, a: number, len = 1) {
  const L = Math.round(14 * len), under = 5;
  stamp(img, x, y, a, L + 2, (u, v) => {
    if (u < -under - 0.5 || u > L + 0.5) return 0;
    if (Math.abs(v) > 0.62) return 0;
    if (u > L - 1.5) return R5.gold[3];
    return v > 0 ? ASH[4] : ASH[3];
  });
  const hx = Math.round(x + Math.cos(a) * (L + 2.5)), hy = Math.round(y + Math.sin(a) * (L + 2.5));
  FLOWER.each((fx, fy, c) => img.set(hx - 2 + fx, hy - 2 + fy, c));
}
function weapon(img: Img, wp: WeaponP) {
  lyraStaff(img, wp.x, wp.y, wp.a, wp.len ?? 1);
}

// ------------------------------------------------------------------------------------------ braid
function trail(img: Img, f: Facing, x: number, y: number, t: TrailP) {
  const n = 5, segLen = 1.7 * (t.len ?? 1);
  const pts: [number, number][] = [[x, y]];
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    const ang = t.a + Math.sin((t.ph ?? 0) + i * 1.0) * (t.amp ?? 0.2) * k;
    const [px, py] = pts[i - 1];
    pts.push([px + Math.cos(ang) * segLen, py + Math.sin(ang) * segLen]);
  }
  const A = LYRA_HAIR;
  // braided: alternating light and dark crossings along the length
  ribbon(img, pts, (k) => (k > 0.86 ? 1.6 : 3 - k * 0.6), A, { end: 'point', stripe: (k) => (k > 0.86 ? 0 : Math.floor(k * 9) % 2 ? 0 : 0) });
  // crossings: a darker diagonal tick every two pixels
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i];
    img.set(Math.round(px), Math.round(py), A[1]);
    img.set(Math.round(px) - 1, Math.round(py) - 1, A[3]);
  }
  // rose tie near the end
  const [ex, ey] = pts[n - 1];
  img.set(Math.round(ex), Math.round(ey), R5.rose[3]);
  img.set(Math.round(ex) + 1, Math.round(ey), R5.rose[2]);
  void f;
}

export const lyraRig: PartyRig = {
  parts: {
    down: {
      head: headDown, torso: torsoDown, legs: skirtDown,
      headAt: [9, 3], torsoAt: [11, 16], legsAt: [10, 22],
      backShoulder: [10, 17], frontShoulder: [21, 17],
      eyes: [[3, 8], [9, 8]],
      trailAt: [21, 13], trailFront: true,
    },
    up: {
      head: headUp, torso: torsoUp, legs: skirtUp,
      headAt: [9, 3], torsoAt: [11, 16], legsAt: [10, 22],
      backShoulder: [21, 17], frontShoulder: [10, 17],
      eyes: [],
      trailAt: [11, 13],
    },
    side: {
      head: headSide, torso: torsoSide, legs: skirtSideSet,
      headAt: [9, 3], torsoAt: [12, 16], legsAt: [0, 0],
      frontShoulder: [15, 17], backShoulder: [17, 17],
      eyes: [[11, 8]],
      trailAt: [15, 14], trailFront: true,
    },
  },
  arms: {
    front: { upper: R5.rose, lower: R5.skin, hand: R5.skin },
    back: { upper: R5.rose, lower: R5.skin, hand: R5.skin },
  },
  skin: R5.skin,
  iris: R5.forest,
  lid: R5.skin[2],
  brow: R5.auburn[1],
  weapon,
  trail,
};

// ------------------------------------------------------------------------------------------ moves
const grip = (f: Facing, arm: 'front' | 'back', hx: number, hy: number, tdx = 0) => {
  const P = lyraRig.parts[f];
  const [sx, sy] = arm === 'front' ? P.frontShoulder : P.backShoulder;
  return { x: sx + hx + tdx + 0.5, y: sy + hy + 0.5 };
};
const SPARK = (img: Img, x: number, y: number, s = 2) => twinkle(img, x, y, s, R5.crystal[4], R5.crystal[3]);

export const lyraMoves: Moves = {
  carry: (p) => {
    const f = p.f;
    const c = f === 'down' ? { arm: 'back' as const, hx: -1, hy: 3, a: -PI / 2 - 0.06, back: false } : f === 'up' ? { arm: 'front' as const, hx: -2, hy: 3, a: -PI / 2 - 0.04, back: true } : { arm: 'back' as const, hx: -8, hy: 3, a: -PI / 2 - 0.1, back: true };
    const arm = { hx: c.hx, hy: c.hy };
    const g = grip(f, c.arm, c.hx, c.hy + (p.bob ?? 0) * 0, p.torsoDx ?? 0);
    return { ...p, [c.arm]: arm, wpn: { x: g.x, y: g.y, a: c.a, back: c.back, hold: c.arm } };
  },
  trail: (kind, f, k) => {
    const sw = [0, 1, 0, -1][k % 4];
    const fast = kind === 'dash' || kind === 'attack';
    if (f === 'down') return { a: PI / 2 + 0.12 + (kind === 'walk' ? sw * 0.12 : fast ? -0.3 : k * 0.05), ph: k * 1.5, amp: 0.25 };
    if (f === 'up') return { a: PI * 0.6 + (kind === 'walk' ? sw * 0.12 : 0), ph: k * 1.5, amp: 0.2 };
    return { a: fast ? PI * 0.85 : PI * 0.45 + (kind === 'walk' ? sw * 0.15 : k * 0.05), ph: k * 1.5, amp: 0.25 };
  },
  dash: (p) => {
    const f = p.f;
    const g = grip(f, f === 'up' ? 'front' : 'back', f === 'side' ? -3 : -2, 3, p.torsoDx ?? 0);
    return { ...p, wpn: { ...g, a: f === 'side' ? PI - 0.4 : -PI / 2 - 0.2, back: f !== 'down', hold: f === 'up' ? 'front' : 'back' } };
  },
  attack: (f) => {
    if (f === 'down') {
      const W = (x: number, y: number, len = 0.55) => ({ x, y, a: PI / 2, hold: 'back' as const, len });
      return [
        { f, legs: 0, bob: -1, eyes: 'focus', back: { hx: 4, hy: -2 }, front: { hx: -4, hy: -1 }, wpn: W(14.5, 15.5, 0.45) },
        { f, legs: 1, bob: 1, eyes: 'focus', back: { hx: 5, hy: 4 }, front: { hx: -4, hy: 4 }, wpn: W(15.5, 21.5, 0.5), post: (img) => SPARK(img, 16, 30, 2) },
        { f, legs: 1, bob: 1, back: { hx: 5, hy: 4 }, front: { hx: -4, hy: 4 }, wpn: W(15.5, 21.5, 0.5), post: (img) => { SPARK(img, 12, 29, 1); SPARK(img, 20, 30, 1); } },
        { f, legs: 0, back: { hx: 3, hy: 3 }, front: { hx: -3, hy: 4 }, wpn: W(13.5, 20.5, 0.42) },
      ];
    }
    if (f === 'up') {
      const W = (x: number, y: number, len: number) => ({ x, y, a: -PI / 2 + 0.08, hold: 'front' as const, len });
      return [
        { f, legs: 0, bob: 1, back: { hx: -2, hy: 2 }, front: { hx: 1, hy: 2 }, wpn: W(11.5, 21.5, 0.75) },
        { f, legs: 1, bob: -1, back: { hx: -3, hy: -2 }, front: { hx: 1, hy: -3 }, wpn: W(11.5, 15.5, 0.9), post: (img) => SPARK(img, 13, 1, 2) },
        { f, legs: 1, bob: -1, back: { hx: -3, hy: -2 }, front: { hx: 1, hy: -3 }, wpn: W(11.5, 15.5, 0.9), post: (img) => { SPARK(img, 10, 2, 1); SPARK(img, 17, 3, 1); } },
        { f, legs: 0, back: { hx: -1, hy: 3 }, front: { hx: 1, hy: 2 }, wpn: W(11.5, 20.5, 0.8) },
      ];
    }
    const W = (hx: number, hy: number, tdx: number, len = 0.85) => ({ ...grip(f, 'front', hx, hy, tdx), a: 0, hold: 'front' as const, len });
    return [
      { f, legs: 0, eyes: 'focus', torsoDx: -1, headDx: -1, front: { hx: -4, hy: 2 }, back: { hx: -1, hy: 2 }, wpn: { ...W(-4, 2, -1, 0.7), a: -0.15 } },
      { f, legs: 7, torsoDx: 1, headDx: 1, eyes: 'focus', front: { hx: 3, hy: 2 }, back: { hx: 1, hy: 2 }, wpn: W(3, 2, 1), post: (img) => SPARK(img, 30, 20, 2) },
      { f, legs: 7, torsoDx: 1, headDx: 1, front: { hx: 3, hy: 2 }, back: { hx: 1, hy: 2 }, wpn: W(3, 2, 1), post: (img) => { SPARK(img, 28, 17, 1); SPARK(img, 30, 24, 1); } },
      { f, legs: 1, front: { hx: 0, hy: 3 }, back: { hx: 0, hy: 3 }, wpn: { ...W(0, 3, 0, 0.75), a: -0.6 } },
    ];
  },
  cast: () => {
    const W = (x: number, y: number, a = -PI / 2) => ({ x, y, a, hold: 'back' as const, len: 0.8 });
    return [
      { f: 'down', eyes: 'closed', back: { hx: -1, hy: -1 }, front: { hx: -2, hy: 1 }, wpn: W(9.5, 16.5), post: (img) => SPARK(img, 9, 2, 1) },
      { f: 'down', eyes: 'closed', bob: -1, back: { hx: 1, hy: -5 }, front: { hx: -4, hy: -4 }, wpn: W(11.5, 12.5), post: (img) => { orb(img, 12, 1, 2, R5.crystal); SPARK(img, 6, 4, 1); SPARK(img, 18, 2, 1); } },
      { f: 'down', eyes: 'open', back: { hx: 3, hy: 2 }, front: { hx: 1, hy: 3 }, wpn: W(13.5, 19.5, PI / 2 + 0.6), post: (img) => { SPARK(img, 4, 28, 2); SPARK(img, 2, 22, 1); SPARK(img, 8, 31, 1); } },
    ];
  },
  guard: () => ({ f: 'down', bob: 1, eyes: 'focus', back: { hx: 0, hy: 2 }, front: { hx: -2, hy: 2 }, wpn: { x: 10.5, y: 21.5, a: -0.12, hold: 'back', len: 1.0 } }),
};
