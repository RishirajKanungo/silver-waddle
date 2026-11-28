// The skeleton knight (32×32, faces right): a rusted-armour skeleton with a tattered cape, a notched
// sword and a glowing eye socket. Drawn by a small bone rig: grids for the helm-skull and the cuirass,
// procedural limbs, cape and sword. Helper module, no ART.
import { C, Img, R5, blit, grid, linePts, rng, type Ramp } from './lib';
import { drawSmear, type Smear } from './rig';
import { INK, inkShadowEdge, rampOut, star, type Row } from './bestiary_kit';

const PI = Math.PI;
/** bone: outline, deep, shadow, base, light (warm ivory, violet shadows) */
const BONE: Ramp = [110, 111, 112, 113, C.white];
const ST = R5.steel;
const RU = R5.terracotta; // rust
const CAPE = R5.dusk;
const LEA = R5.leather;
const EMBER = R5.crimson;

const LG = {
  a: BONE[0], b: BONE[1], c: BONE[2], d: BONE[3], e: BONE[4],
  1: ST[0], 2: ST[1], 3: ST[2], 4: ST[3], 5: ST[4],
  r: RU[1], R: RU[2],
  k: INK, g: EMBER[3], G: EMBER[4],
  l: LEA[1], L: LEA[2], m: LEA[3],
};

// helm and skull in profile (facing right): a rusted sallet over the cranium, the face bone exposed
const HEAD = grid(`
  ....1111111..
  ..113445543..
  .1344444443..
  .13r4444333..
  12rR333322221
  12r2ddeeeed..
  .12rdkkkddda.
  .122dkgGkdda.
  ..12dkkkdeda.
  ...2bdddkdca.
  ....bcddddda.
  .....dkdkdk..
  .....bdddca..
  ......abba...
`, LG);
// glow states of the eye socket (pixels relative to the head grid)
const EYE_AT: [number, number] = [6, 7];

// rusted cuirass with a pauldron, over the spine; side view
const CUIRASS = grid(`
  ..12221..
  .1344431.
  1345543221
  1344rR3221
  .13443r321
  .1333332r1
  ..12222221
`, LG);
// lower spine, a scrap of mail skirt and the pelvis
const PELVIS = grid(`
  ...dc...
  ..lLmLl.
  .lLmLLLl
  ..bddcb.
`, LG);

export interface SkPose {
  /** whole-body offset */
  dx?: number;
  dy?: number;
  /** torso/head offset from the hips (lean) */
  tx?: number;
  ty?: number;
  /** extra head offset */
  hx?: number;
  hy?: number;
  /** hip position (frame coords) */
  hip?: [number, number];
  /** feet [near, far] heel positions (frame coords, y=29 on the ground) */
  feet?: [[number, number], [number, number]];
  /** hands, relative to the shoulders */
  front?: [number, number];
  back?: [number, number];
  /** sword angle (0 = pointing right, PI/2 = down) held in the front hand */
  sword?: number;
  /** no sword in hand */
  noSword?: boolean;
  swordLen?: number;
  smear?: Smear;
  cape?: number;
  eye?: 'idle' | 'bright' | 'flare' | 'dim' | 'off';
  /** draw a glint on the sword tip */
  glint?: boolean;
  /** the blade glows red-hot (1: the tip half, 2: all of it) */
  hot?: number;
  post?: (img: Img) => void;
}

/** a bone segment: 1 px base with a lit pixel at each end (a knob) */
function boneSeg(L: Img, a: [number, number], b: [number, number], knob = true) {
  const pts = linePts(a[0], a[1], b[0], b[1]);
  pts.forEach(([x, y], i) => L.set(x, y, i === 0 || i === pts.length - 1 ? BONE[4] : BONE[3]));
  if (knob) {
    L.set(b[0] + 1, b[1], BONE[2]);
  }
}

/** two-bone IK: knee/elbow between root and end, bending towards `bend` (+1 forward/right, -1 back) */
function ik(root: [number, number], end: [number, number], l1: number, l2: number, bend: number): [number, number] {
  const dx = end[0] - root[0], dy = end[1] - root[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const a = Math.atan2(dy, dx);
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const t = a - bend * Math.acos(Math.max(-1, Math.min(1, cosA)));
  return [Math.round(root[0] + Math.cos(t) * l1), Math.round(root[1] + Math.sin(t) * l1)];
}

function leg(hip: [number, number], foot: [number, number], far: boolean): Img {
  const L = new Img(32, 32);
  const ankle: [number, number] = [foot[0], foot[1] - 2];
  const knee = ik(hip, ankle, 4.2, 4.2, -1);
  boneSeg(L, hip, knee, false);
  // knee cap
  L.set(knee[0], knee[1], BONE[4]);
  L.set(knee[0] + 1, knee[1], BONE[3]);
  // greave over the shin: 2 px of rusted steel
  const pts = linePts(knee[0], knee[1] + 1, ankle[0], ankle[1]);
  pts.forEach(([x, y], i) => {
    L.set(x, y, i === 0 ? ST[3] : ST[2]);
    L.set(x + 1, y, i % 3 === 2 ? RU[1] : ST[1]);
  });
  // sabaton pointing right
  const [fx, fy] = foot;
  for (let i = 0; i < 4; i++) {
    L.set(fx - 1 + i, fy - 1, i === 0 ? ST[3] : i === 3 ? ST[1] : ST[2]);
    L.set(fx - 1 + i, fy, i === 3 ? RU[1] : ST[1]);
  }
  L.set(fx + 3, fy, ST[1]);
  if (far) L.map((c) => (c === BONE[4] ? BONE[3] : c === BONE[3] ? BONE[2] : c === ST[3] ? ST[2] : c === ST[2] ? ST[1] : c));
  return rampOut(L);
}

function arm(sh: [number, number], hand: [number, number], far: boolean): Img {
  const L = new Img(32, 32);
  const elbow = ik(sh, hand, 3.6, 3.6, 1);
  boneSeg(L, sh, elbow, false);
  // rusted vambrace on the forearm
  const pts = linePts(elbow[0], elbow[1], hand[0], hand[1]);
  pts.forEach(([x, y], i) => L.set(x, y, i === 0 ? BONE[4] : i === pts.length - 1 ? BONE[3] : i === 1 ? ST[3] : ST[2]));
  // bony fist
  L.set(hand[0], hand[1], BONE[4]);
  L.set(hand[0] + 1, hand[1], BONE[3]);
  L.set(hand[0], hand[1] + 1, BONE[2]);
  L.set(hand[0] + 1, hand[1] + 1, BONE[2]);
  if (far) L.map((c) => (c === BONE[4] ? BONE[3] : c === BONE[3] ? BONE[2] : c === ST[2] ? ST[1] : c === ST[3] ? ST[2] : c));
  return rampOut(L);
}

/** a long notched sword, rusted near the guard */
function sword(grip: [number, number], a: number, len = 12, glint = false, hot = 0): Img {
  const L = new Img(32, 32);
  const dx = Math.cos(a), dy = Math.sin(a);
  const nx = -dy, ny = dx;
  const sgn = nx + ny >= 0 ? 1 : -1; // shaded side faces down-right
  const P = (t: number, o = 0): [number, number] => [Math.round(grip[0] + dx * t + nx * sgn * o), Math.round(grip[1] + dy * t + ny * sgn * o)];
  // pommel and grip
  L.set(...P(-2), LEA[3]);
  L.set(...P(-1), LEA[1]);
  L.set(...P(0), LEA[2]);
  // blade: lit edge + darker flat, notches bitten out of the edge
  const notches = new Set([5, 9]);
  for (let t = 2; t <= len; t += 0.5) {
    const ti = Math.round(t);
    const tip = t >= len - 0.5;
    const rust = ti === 3 || ti === 7;
    const heat = hot >= 2 || (hot === 1 && t > len * 0.55);
    L.set(...P(t), heat ? (tip ? EMBER[3] : EMBER[4]) : tip ? ST[3] : rust ? RU[2] : ST[4]);
    if (t < len - 1 && !notches.has(ti)) L.set(...P(t, 0.95), heat ? EMBER[2] : rust ? RU[1] : ST[2]);
  }
  // crossguard
  for (let k = -2; k <= 2; k++) {
    const x = Math.round(grip[0] + dx * 1.3 + nx * k * 0.8), y = Math.round(grip[1] + dy * 1.3 + ny * k * 0.8);
    L.set(x, y, k === 0 ? LEA[4] : k < 0 ? ST[3] : ST[1]);
  }
  const o = rampOut(L);
  if (glint) {
    const [gx, gy] = P(len);
    star(o, gx, gy, 2, C.white, R5.gold[3]);
  }
  return o;
}

/** a tattered cape hanging from the neck down the back */
function cape(neck: [number, number], hemY: number, sway: number, flare = 0): Img {
  const L = new Img(32, 32);
  const r = rng(5);
  const tears = [0, 2, 1, 3, 0, 2, 1].map((v) => v + Math.round(r() * 0.6));
  for (let y = neck[1]; y <= hemY + 3; y++) {
    const t = (y - neck[1]) / Math.max(1, hemY - neck[1]);
    // the cape widens and trails back (left) as it falls; sway moves the hem
    const back = Math.round(1 + t * (4 + flare) + t * t * sway);
    const x0 = neck[0] - back - 1, x1 = neck[0] + 1 - Math.round(t * 1.5);
    for (let x = x0; x <= x1; x++) {
      const col = x - x0;
      const hem = hemY - tears[col % tears.length];
      if (y > hem) continue;
      const fold = (col + Math.round(t * 2)) % 3 === 0;
      L.set(x, y, y >= hem - 1 ? CAPE[1] : fold ? CAPE[1] : col === 0 ? CAPE[3] : CAPE[2]);
    }
  }
  return rampOut(L);
}

export function skeleton(p: SkPose): Img {
  const out = new Img(32, 32);
  const dx = p.dx ?? 0, dy = p.dy ?? 0;
  const hip: [number, number] = [(p.hip?.[0] ?? 15) + dx, (p.hip?.[1] ?? 21) + dy];
  const tx = hip[0] - 15 + (p.tx ?? 0), ty = hip[1] - 21 + (p.ty ?? 0);
  const feet = p.feet ?? [[16, 29], [13, 29]];
  const frontSh: [number, number] = [17 + tx, 14 + ty];
  const backSh: [number, number] = [14 + tx, 14 + ty];
  const fh = p.front ?? [2, 6];
  const bh = p.back ?? [-1, 6];
  const handF: [number, number] = [frontSh[0] + fh[0], frontSh[1] + fh[1]];
  const handB: [number, number] = [backSh[0] + bh[0], backSh[1] + bh[1]];
  const headAt: [number, number] = [10 + tx + (p.hx ?? 0), 2 + ty + (p.hy ?? 0)];

  // back to front: cape, far arm, far leg, pelvis, near leg, torso, head, sword, near arm
  if (p.smear && !p.smear.front) drawSmear(out, p.smear);
  blit(out, cape([13 + tx, 12 + ty], 25 + Math.round(ty / 2), p.cape ?? 0, Math.max(0, -(p.cape ?? 0))), 0, 0);
  blit(out, arm(backSh, handB, true), 0, 0);
  blit(out, leg(hip, [feet[1][0] + dx, feet[1][1]], true), 0, 0);
  const pel = rampOut(PELVIS);
  blit(out, pel, hip[0] - 4, hip[1] - 3);
  blit(out, leg(hip, [feet[0][0] + dx, feet[0][1]], false), 0, 0);
  // spine between cuirass and pelvis
  out.set(hip[0], hip[1] - 4, BONE[3]);
  const cu = rampOut(CUIRASS);
  blit(out, cu, 11 + tx, 11 + ty);
  const head = HEAD.clone();
  const eye = p.eye ?? 'idle';
  const [ex, ey] = EYE_AT;
  if (eye === 'dim') {
    head.set(ex, ey, EMBER[1]);
    head.set(ex + 1, ey, INK);
  } else if (eye === 'off') {
    head.set(ex, ey, INK);
    head.set(ex + 1, ey, INK);
  } else if (eye === 'bright') {
    head.set(ex, ey, EMBER[4]);
    head.set(ex + 1, ey, EMBER[3]);
  }
  blit(out, rampOut(head), headAt[0], headAt[1]);
  if (!p.noSword) blit(out, sword(handF, p.sword ?? PI / 2 - 0.5, p.swordLen ?? 12, p.glint, p.hot ?? 0), 0, 0);
  blit(out, arm(frontSh, handF, false), 0, 0);
  if (p.smear?.front) drawSmear(out, p.smear);
  const o = inkShadowEdge(out);
  if (eye === 'flare' || eye === 'bright') {
    const x = headAt[0] + ex + 1, y = headAt[1] + ey;
    if (eye === 'flare') {
      // the telegraph: the socket blazes white-hot and a glint flashes off it, clear of the face
      o.set(x - 1, y, EMBER[4]);
      o.set(x, y, C.white);
      o.set(x - 1, y - 1, EMBER[3]);
      o.set(x, y + 1, EMBER[3]);
      star(o, x + 6, y - 3, 2, C.white, EMBER[3]);
      o.set(x + 4, y - 1, EMBER[3]);
    } else o.set(x, y, EMBER[4]);
  }
  p.post?.(o);
  return o;
}

// ------------------------------------------------------------------------------------ death pieces
function bonePile(stage: number): Img {
  const L = new Img(32, 32);
  const r = rng(11);
  // scattered long bones
  const bones: [number, number, number, number][] = [
    [8, 28, 14, 27], [17, 28, 23, 29], [12, 29, 18, 29], [20, 27, 24, 25], [6, 29, 9, 29],
  ];
  for (const [x0, y0, x1, y1] of bones) {
    const pts = linePts(x0, y0, x1, y1);
    pts.forEach(([x, y], i) => L.set(x, y, i === 0 || i === pts.length - 1 ? BONE[4] : BONE[3]));
  }
  // ribs: a few arcs
  for (let k = 0; k < 3; k++) {
    L.set(12 + k * 2, 26, BONE[3]);
    L.set(13 + k * 2, 25, BONE[4]);
  }
  // the cape crumpled underneath
  for (let x = 9; x <= 21; x++) if (r() > 0.25) L.set(x, 29, CAPE[2]);
  const o = new Img(32, 32);
  blit(o, rampOut(L), 0, 0);
  // the sword lying flat
  blit(o, sword([5, 28], -0.08, 12), 0, 0);
  // cuirass tipped over and the helm-skull on top
  blit(o, rampOut(CUIRASS), 13, 22);
  const head = HEAD.clone();
  if (stage >= 1) {
    head.set(EYE_AT[0], EYE_AT[1], INK);
    head.set(EYE_AT[0] + 1, EYE_AT[1], stage >= 2 ? INK : EMBER[1]);
  }
  blit(o, rampOut(head), 15, 18 + Math.min(stage, 1));
  const out = inkShadowEdge(o);
  if (stage >= 2) {
    // the last of the ember leaves as a wisp of smoke
    const wisp: [number, number, number][] = [[22, 23, EMBER[2]], [23, 21, R5.violet[2]], [22, 19, R5.violet[3]], [23, 17, R5.violet[2]], [24, 15, R5.violet[1]], [23, 13, R5.violet[1]]];
    for (const [x, y, c] of wisp) out.set(x, y, c);
  }
  return out;
}

export function skeletonRows(): Row[] {
  const idleSword = PI / 2 - 0.55;
  return [
    {
      name: 'idle', fps: 3, loop: true,
      frames: [
        skeleton({ sword: idleSword, cape: 0 }),
        skeleton({ ty: 1, sword: idleSword + 0.08, front: [2, 5], back: [-1, 5], cape: 1, eye: 'bright' }),
      ],
    },
    {
      name: 'walk', fps: 7, loop: true,
      frames: [
        skeleton({ feet: [[19, 29], [11, 29]], front: [3, 5], back: [-3, 5], sword: idleSword - 0.15, cape: 1 }),
        skeleton({ ty: -1, feet: [[16, 29], [15, 27]], front: [1, 6], back: [-1, 6], sword: idleSword, cape: 2 }),
        skeleton({ feet: [[12, 29], [18, 29]], front: [-1, 6], back: [1, 5], sword: idleSword + 0.2, cape: 1 }),
        skeleton({ ty: -1, feet: [[17, 27], [14, 29]], front: [1, 6], back: [-1, 6], sword: idleSword, cape: 0 }),
      ],
    },
    {
      // the telegraph: it rears back, the sword climbs over its head and the eye socket blazes
      name: 'windup', fps: 5, loop: false,
      frames: [
        skeleton({ dy: 1, tx: -1, hx: -1, feet: [[19, 29], [11, 29]], front: [-2, -4], back: [-3, 2], sword: -PI / 2 - 0.45, hot: 1, cape: -1, eye: 'bright' }),
        skeleton({ dy: 3, tx: -2, hx: -1, feet: [[21, 29], [9, 29]], front: [-4, -5], back: [-4, 1], sword: -PI + 0.55, hot: 2, cape: -2, eye: 'flare', glint: true, post: (i) => {
          // embers gathering on the blade
          for (const [x, y, c] of [[4, 3, EMBER[3]], [9, 1, EMBER[4]], [2, 8, EMBER[2]], [12, 0, EMBER[3]]] as const) i.set(x, y, c);
        } }),
      ],
    },
    {
      name: 'attack', fps: 12, loop: false,
      frames: [
        skeleton({ dy: 1, tx: 1, feet: [[21, 29], [11, 29]], front: [3, -4], back: [-3, 3], sword: -0.9, cape: 2, eye: 'bright', smear: { cx: 18, cy: 17, r: 12, a0: -PI * 0.62, a1: -PI * 0.32, w: 3, front: false, colors: [RU[1], RU[3], RU[4]] } }),
        skeleton({ dy: 2, tx: 2, hx: 1, feet: [[22, 29], [10, 29]], front: [5, 2], back: [-3, 3], sword: 0.45, cape: 3, eye: 'bright', smear: { cx: 18, cy: 18, r: 12, a0: -PI * 0.6, a1: PI * 0.15, w: 5, front: true, colors: [RU[1], RU[3], RU[4]] } }),
        skeleton({ dy: 2, tx: 2, hx: 1, feet: [[22, 29], [10, 29]], front: [4, 5], back: [-3, 4], sword: 1.15, cape: 2, smear: { cx: 18, cy: 18, r: 12, a0: -PI * 0.1, a1: PI * 0.3, w: 3, front: true, fade: true, colors: [RU[1], RU[2], RU[3]] } }),
      ],
    },
    {
      name: 'hurt', fps: 8, loop: false,
      frames: [
        skeleton({ tx: -2, hx: -2, hy: -2, feet: [[17, 29], [12, 29]], front: [-1, 2], back: [-4, 0], sword: -PI / 2 - 1.2, cape: 2, eye: 'dim', post: (i) => {
          // bone chips knocked loose
          i.set(24, 9, BONE[4]);
          i.set(26, 7, BONE[3]);
          i.set(23, 13, BONE[3]);
        } }),
      ],
    },
    {
      name: 'die', fps: 8, loop: false,
      frames: [
        skeleton({ dy: 2, tx: -1, ty: 1, hx: -1, hy: 1, feet: [[18, 29], [12, 29]], front: [0, 6], back: [-2, 6], sword: PI / 2 + 0.2, cape: 1, eye: 'dim' }),
        skeleton({ dy: 6, tx: 1, ty: 1, hx: 2, hy: 3, feet: [[20, 29], [9, 29]], front: [1, 7], back: [-1, 7], noSword: true, cape: 3, eye: 'dim', post: (i) => blit(i, sword([19, 28], 0.05, 11), 0, 0) }),
        bonePile(0),
        bonePile(2),
      ],
    },
  ];
}
