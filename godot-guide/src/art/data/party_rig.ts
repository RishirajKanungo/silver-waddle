// A layered sprite rig for the party (Kai, Lyra, Bram), separate from ./rig so the enemies and NPCs
// built on that keep working. Heads, torsos and legs are hand-drawn palette-indexed string grids per
// facing. Arms, held weapons and the trailing cloth (scarf, braid, headband tails) are drawn per frame
// from a pose, so secondary motion can lag the body by a frame. Every part gets its own selective
// outline (its ramp's darkest shade) and the finished silhouette gets ink2 on its shadow side.
import { C, Img, blit, grid, outline, type Legend } from './lib';
import { drawSmear, type Smear } from './rig';

export type Facing = 'down' | 'up' | 'side';
export const FW = 32, FH = 32;
export const ORIGIN: [number, number] = [16, 30];
export const INK = C.ink2;
export type Ramp5 = readonly number[];

// ------------------------------------------------------------------------------------------ legend
/**
 * Material slots for the party grids. Each slot is five characters, dark (outline shade) to light:
 * `0-4` hair, `5-9` skin, `a-e` main cloth, `f-j` second cloth, `k-o` leather, `p-t` metal,
 * `u-y` accent (gems, gold), `A-E`, `F-J`, `K-O` extra materials. `#` is ink2.
 */
export const SLOTS = {
  hair: '01234', skin: '56789', a: 'abcde', b: 'fghij', c: 'klmno', m: 'pqrst', u: 'uvwxy', d: 'ABCDE', e: 'FGHIJ', f: 'KLMNO',
} as const;
export type Mats = Partial<Record<keyof typeof SLOTS, Ramp5>>;
export function legend(m: Mats, extra: Legend = {}): Legend {
  const lg: Legend = { '#': INK, ...extra };
  for (const [k, chars] of Object.entries(SLOTS)) {
    const r = m[k as keyof Mats];
    if (r) for (let i = 0; i < 5; i++) lg[chars[i]] = r[i];
  }
  return lg;
}
export const pg = (lg: Legend, s: string) => grid(s, lg);

// ------------------------------------------------------------------------------------------ helpers
export const layer = () => new Img(FW, FH);
/** Selective outline: each part outlined with its own ramp's darkest shade. */
export const ol = (img: Img) => outline(img);
/** Recolour the outer silhouette on the shadow side (right and bottom) with ink2. */
export function inkShadowSide(img: Img) {
  const o = img.clone();
  img.each((x, y) => {
    if (!img.get(x + 1, y) || !img.get(x, y + 1)) o.set(x, y, INK);
  });
  return o;
}

/**
 * Inverse-mapped shape drawing for weapons and props: for every pixel near (x, y), compute local
 * coordinates u (along angle `a`) and v (across, +v towards the key light) and ask `fn` for a colour.
 */
export function stamp(img: Img, x: number, y: number, a: number, reach: number, fn: (u: number, v: number, side: number) => number) {
  const ca = Math.cos(a), sa = Math.sin(a);
  // +v is the normal (-sin, cos); flip it so +v points towards the light (up-left)
  const litSign = sa - ca > 0 ? 1 : -1;
  const R = Math.ceil(reach) + 1;
  for (let py = Math.floor(y - R); py <= y + R; py++)
    for (let px = Math.floor(x - R); px <= x + R; px++) {
      const dx = px - x, dy = py - y;
      const u = dx * ca + dy * sa;
      const vRaw = -dx * sa + dy * ca;
      const c = fn(u, vRaw * litSign, litSign);
      if (c) img.set(px, py, c);
    }
}

/** A thick ribbon along a polyline, shaded across its width (lit edge, base, shaded edge). */
export function ribbon(img: Img, pts: [number, number][], width: (t: number) => number, ramp: Ramp5, opts: { end?: 'fork' | 'point' | 'flat'; stripe?: (t: number) => number } = {}) {
  const segs: { ax: number; ay: number; bx: number; by: number; t0: number; t1: number }[] = [];
  let total = 0;
  for (let i = 0; i + 1 < pts.length; i++) total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  let acc = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const l = Math.hypot(bx - ax, by - ay);
    segs.push({ ax, ay, bx, by, t0: acc / total, t1: (acc + l) / total });
    acc += l;
  }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const pad = 4;
  for (let y = Math.floor(Math.min(...ys) - pad); y <= Math.max(...ys) + pad; y++)
    for (let x = Math.floor(Math.min(...xs) - pad); x <= Math.max(...xs) + pad; x++) {
      let best = 1e9, bt = 0, bv = 0;
      for (const s of segs) {
        const vx = s.bx - s.ax, vy = s.by - s.ay;
        const l2 = vx * vx + vy * vy || 1;
        const k = Math.max(0, Math.min(1, ((x - s.ax) * vx + (y - s.ay) * vy) / l2));
        const qx = s.ax + vx * k, qy = s.ay + vy * k;
        const d = Math.hypot(x - qx, y - qy);
        if (d < best) {
          best = d;
          bt = s.t0 + (s.t1 - s.t0) * k;
          // signed side: +1 towards the light
          const nx = -vy, ny = vx;
          const side = (x - qx) * nx + (y - qy) * ny;
          const lit = -nx - ny > 0 ? 1 : -1;
          bv = Math.sign(side) * lit;
        }
      }
      const w = width(bt) / 2;
      if (best > w + 0.15) continue;
      if (bt >= 0.999 && opts.end === 'fork' && best < 0.6 && w > 0.9) continue;
      const edge = best > w - 0.85;
      let c = edge ? (bv > 0 ? ramp[3] : ramp[1]) : ramp[2];
      if (opts.stripe) {
        const s = opts.stripe(bt);
        if (s) c = s;
      }
      img.set(x, y, c);
    }
}

// ------------------------------------------------------------------------------------------ rig types
export type Eyes = 'open' | 'closed' | 'hurt' | 'ko' | 'focus' | 'wide';
export interface ArmP {
  /** hand position relative to the shoulder */
  hx: number;
  hy: number;
  hide?: boolean;
}
export interface WeaponP {
  x: number;
  y: number;
  /** direction of the business end (radians, 0 = right, PI/2 = down) */
  a: number;
  len?: number;
  /** draw behind the body */
  back?: boolean;
  /** which arm grips it (drawn over the weapon) */
  hold?: 'front' | 'back';
}
export interface TrailP {
  /** base angle the cloth hangs/flies at (radians) */
  a: number;
  /** wave phase and amount */
  ph?: number;
  amp?: number;
  /** length multiplier */
  len?: number;
}
export interface Pose {
  f: Facing;
  bob?: number;
  dx?: number;
  dy?: number;
  legs?: number;
  headDx?: number;
  headDy?: number;
  torsoDx?: number;
  eyes?: Eyes;
  front?: ArmP;
  back?: ArmP;
  wpn?: WeaponP;
  /** the weapon carried on the back / at the hip (when no weapon is in hand) */
  sheathed?: boolean;
  trail?: TrailP;
  smear?: Smear;
  off?: { x: number; y: number; kind?: string; back?: boolean };
  pre?: (img: Img) => void;
  post?: (img: Img) => void;
}

export interface FacingParts {
  head: Img;
  torso: Img;
  legs: Img[];
  headAt: [number, number];
  torsoAt: [number, number];
  legsAt: [number, number];
  frontShoulder: [number, number];
  backShoulder: [number, number];
  /** eye top-left positions in head-grid coordinates */
  eyes: [number, number][];
  /** neck point (frame coords at bob 0) where the trailing cloth starts */
  trailAt?: [number, number];
  /** trailing cloth in front of the body in this facing */
  trailFront?: boolean;
}
export interface ArmStyle {
  upper: Ramp5;
  lower: Ramp5;
  hand: Ramp5;
}
export interface PartyRig {
  parts: Record<Facing, FacingParts>;
  arms: { front: ArmStyle; back: ArmStyle };
  skin: Ramp5;
  iris: Ramp5;
  /** colour of the skin where eyes are erased (closed/hurt) */
  lid: number;
  brow?: number;
  weapon?: (img: Img, w: WeaponP, f: Facing) => void;
  sheath?: (img: Img, f: Facing, x: number, y: number, front: boolean) => void;
  trail?: (img: Img, f: Facing, x: number, y: number, t: TrailP) => void;
  offhand?: (img: Img, o: NonNullable<Pose['off']>, f: Facing) => void;
  /** extra per-frame detail on the head after the eyes (e.g. a hair rim that follows the bob) */
  headPost?: (head: Img, f: Facing, eyes: Eyes) => void;
}

// ------------------------------------------------------------------------------------------ eyes
export function drawEyes(head: Img, P: FacingParts, r: PartyRig, eyes: Eyes, side: boolean) {
  const I = r.iris, sk = r.skin;
  P.eyes.forEach(([ex, ey], k) => {
    const right = k === 1;
    if (side) {
      if (eyes === 'open' || eyes === 'focus' || eyes === 'wide') {
        head.set(ex, ey, INK);
        head.set(ex, ey + 1, I[2]);
        if (eyes === 'focus') head.set(ex, ey - 1, r.brow ?? sk[1]);
      } else if (eyes === 'hurt') {
        head.set(ex, ey, r.lid);
        head.set(ex, ey + 1, INK);
        head.set(ex - 1, ey, INK);
      } else {
        head.set(ex, ey, r.lid);
        head.set(ex, ey + 1, INK);
      }
      return;
    }
    const a = right ? ex + 1 : ex, b = right ? ex : ex + 1; // a = outer column, b = inner column
    if (eyes === 'open' || eyes === 'wide') {
      head.set(ex, ey, INK);
      head.set(ex + 1, ey, INK);
      head.set(a, ey + 1, I[1]);
      head.set(b, ey + 1, I[3]);
      if (eyes === 'wide') {
        head.set(a, ey - 1, r.brow ?? sk[1]);
      }
    } else if (eyes === 'focus') {
      head.set(ex, ey, INK);
      head.set(ex + 1, ey, INK);
      head.set(a, ey + 1, I[1]);
      head.set(b, ey + 1, I[3]);
      // a slanted brow
      head.set(b, ey - 1, r.brow ?? sk[1]);
    } else if (eyes === 'closed') {
      head.set(ex, ey, r.lid);
      head.set(ex + 1, ey, r.lid);
      head.set(ex, ey + 1, INK);
      head.set(ex + 1, ey + 1, INK);
    } else if (eyes === 'hurt') {
      head.set(ex, ey, r.lid);
      head.set(ex + 1, ey, r.lid);
      head.set(a, ey, INK);
      head.set(b, ey + 1, INK);
      head.set(a, ey + 1, r.lid);
    } else {
      head.set(ex, ey, INK);
      head.set(ex + 1, ey + 1, INK);
      head.set(ex + 1, ey, r.lid);
      head.set(ex, ey + 1, r.lid);
    }
  });
}

// ------------------------------------------------------------------------------------------ arms
/** A 2-px limb from the shoulder to the hand with a slight elbow bend, sleeve on top, hand last. */
export function drawArm(L: Img, sx: number, sy: number, hx: number, hy: number, st: ArmStyle) {
  const ex = sx + hx, ey = sy + hy;
  const len = Math.hypot(hx, hy);
  // elbow: pushed outward (away from the body centre x=16) on long arms
  const out = sx < 16 ? -1 : 1;
  const bend = len > 4 ? 1 : 0;
  const mx = Math.round(sx + hx * 0.5 + out * bend * (Math.abs(hy) >= Math.abs(hx) ? 1 : 0));
  const my = Math.round(sy + hy * 0.5 + bend * (Math.abs(hx) > Math.abs(hy) ? 1 : 0));
  const seg = (x0: number, y0: number, x1: number, y1: number, R: Ramp5) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const horiz = Math.abs(x1 - x0) > Math.abs(y1 - y0);
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
      if (horiz) {
        L.set(x, y, R[3]);
        L.set(x, y + 1, R[1]);
      } else {
        L.set(x, y, R[3]);
        L.set(x + 1, y, R[1]);
        if (i > 0 && i < n) L.set(x, y, R[2]);
      }
    }
  };
  seg(sx, sy, mx, my, st.upper);
  seg(mx, my, ex, ey, st.lower);
  // hand: 2×2 fist, lit top-left
  const H = st.hand;
  L.set(ex, ey, H[3]);
  L.set(ex + 1, ey, H[2]);
  L.set(ex, ey + 1, H[2]);
  L.set(ex + 1, ey + 1, H[1]);
}

// ------------------------------------------------------------------------------------------ compose
export function renderPose(r: PartyRig, p: Pose): Img {
  const P = r.parts[p.f];
  const side = p.f === 'side';
  const bob = (p.bob ?? 0) + (p.dy ?? 0);
  const dx = p.dx ?? 0;
  const tdx = dx + (p.torsoDx ?? 0);
  const out = layer();

  const head = P.head.clone();
  drawEyes(head, P, r, p.eyes ?? 'open', side);
  r.headPost?.(head, p.f, p.eyes ?? 'open');

  const L_legs = layer();
  blit(L_legs, P.legs[p.legs ?? 0] ?? P.legs[0], P.legsAt[0] + dx, P.legsAt[1] + (p.dy ?? 0));
  const L_torso = layer();
  blit(L_torso, P.torso, P.torsoAt[0] + tdx, P.torsoAt[1] + bob);
  const L_head = layer();
  blit(L_head, head, P.headAt[0] + dx + (p.headDx ?? 0), P.headAt[1] + bob + (p.headDy ?? 0));

  const fs = P.frontShoulder, bs = P.backShoulder;
  const front = p.front ?? { hx: 0, hy: 5 };
  const back = p.back ?? { hx: 0, hy: 5 };
  const arm = (s: [number, number], a: ArmP, st: ArmStyle) => {
    const L = layer();
    if (!a.hide) drawArm(L, s[0] + tdx, s[1] + bob, a.hx, a.hy, st);
    return ol(L);
  };
  const L_front = arm(fs, front, r.arms.front);
  const L_back = arm(bs, back, r.arms.back);

  let L_wpn = layer();
  if (p.wpn && r.weapon) {
    r.weapon(L_wpn, { ...p.wpn, x: p.wpn.x + dx, y: p.wpn.y + bob }, p.f);
    L_wpn = ol(L_wpn);
  }
  // sheathed weapon: behind the body except when it shows over the near side
  let L_sheathB = layer(), L_sheathF = layer();
  if (p.sheathed && r.sheath) {
    r.sheath(L_sheathB, p.f, tdx, bob, false);
    r.sheath(L_sheathF, p.f, tdx, bob, true);
    L_sheathB = ol(L_sheathB);
    L_sheathF = ol(L_sheathF);
  }
  let L_trail = layer();
  if (r.trail && P.trailAt) {
    r.trail(L_trail, p.f, P.trailAt[0] + tdx, P.trailAt[1] + bob, p.trail ?? { a: Math.PI / 2 });
    L_trail = ol(L_trail);
  }
  let L_off = layer();
  if (p.off && r.offhand) {
    r.offhand(L_off, { ...p.off, x: p.off.x + dx, y: p.off.y + bob }, p.f);
    L_off = ol(L_off);
  }

  // body: legs, torso, head each outlined so they separate, then outlined as one silhouette
  const body = layer();
  blit(body, ol(L_legs), 0, 0);
  blit(body, ol(L_torso), 0, 0);
  blit(body, ol(L_head), 0, 0);

  const hold = p.wpn?.hold;
  const ch = layer();
  if (!P.trailFront) blit(ch, L_trail, 0, 0);
  blit(ch, L_sheathB, 0, 0);
  if (p.wpn?.back) blit(ch, L_wpn, 0, 0);
  if (p.off?.back) blit(ch, L_off, 0, 0);
  // the back arm is behind the body in side view, beside it in front/back views
  if (side) blit(ch, L_back, 0, 0);
  blit(ch, body, 0, 0);
  blit(ch, L_sheathF, 0, 0);
  if (P.trailFront) blit(ch, L_trail, 0, 0);
  if (!side && hold !== 'back') blit(ch, L_back, 0, 0);
  if (!side && hold !== 'front') blit(ch, L_front, 0, 0);
  if (p.wpn && !p.wpn.back) blit(ch, L_wpn, 0, 0);
  if (!side && hold === 'back') blit(ch, L_back, 0, 0);
  if (side || hold === 'front') blit(ch, L_front, 0, 0);
  if (p.off && !p.off.back) blit(ch, L_off, 0, 0);
  p.pre?.(out);
  if (p.smear && !p.smear.front) drawSmear(out, p.smear);
  blit(out, inkShadowSide(ch), 0, 0);
  if (p.smear?.front) drawSmear(out, p.smear);
  p.post?.(out);
  return out;
}

/** A four-point twinkle in v2 colours. */
export function twinkle(img: Img, x: number, y: number, size = 1, col = 98, rim = 97) {
  img.set(x, y, col);
  for (let k = 1; k <= size; k++) {
    const c = k === size ? rim : col;
    img.set(x + k, y, c);
    img.set(x - k, y, c);
    img.set(x, y + k, c);
    img.set(x, y - k, c);
  }
}
