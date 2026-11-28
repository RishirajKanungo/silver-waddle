// Animation tables for the party rig. Frame purposes match the original party sheets (see ./poses)
// so lesson hit timing still lines up: attacks are wind-up, strike (smear), follow-through, recover.
// Each character supplies its own carry, attack, cast and guard poses; the rest is shared here.
import type { SheetDef } from '../types';
import { Img, blit, line, mirrorX, rotate90, rowSheet, toRGBA } from './lib';
import { FH, FW, ORIGIN, renderPose, twinkle, type Facing, type PartyRig, type Pose, type TrailP } from './party_rig';

export type AnimKind = 'idle' | 'walk' | 'attack' | 'dash' | 'jump' | 'cast' | 'hurt' | 'guard' | 'ko';
export interface Moves {
  /** add the carried weapon (or sheathed weapon / shield) to a non-attack pose */
  carry: (p: Pose, kind: AnimKind) => Pose;
  attack: (f: Facing) => Pose[];
  cast: () => Pose[];
  guard: () => Pose;
  /** cloth motion for frame k of an animation */
  trail: (kind: AnimKind, f: Facing, k: number) => TrailP | undefined;
  /** extra tweaks to dash poses (e.g. trailing weapon) */
  dash?: (p: Pose) => Pose;
}

export const PI = Math.PI;
/** Speed lines trailing a dash. */
export function streaks(img: Img, f: Facing) {
  const col = [98, 97, 88];
  if (f === 'side') [[16, 2, 6], [20, 0, 5], [24, 3, 7], [12, 1, 4]].forEach(([y, x0, len], k) => line(img, x0, y, x0 + len, y, col[k % 3]));
  else {
    const ys = f === 'down' ? [1, 3, 0, 0] : [23, 25, 26, 22];
    [[7, 6], [24, 6], [10, 4], [21, 3]].forEach(([x, len], k) => line(img, x, ys[k], x, ys[k] + len, col[k % 3]));
  }
}
/** A white-gold impact star. */
export function impact(img: Img, x: number, y: number) {
  twinkle(img, x, y, 2, 93, 92);
  img.set(x, y, 2);
  img.set(x - 2, y - 2, 92);
  img.set(x + 2, y + 2, 92);
  img.set(x + 2, y - 2, 91);
  img.set(x - 2, y + 2, 91);
}
/** A glowing orb of gathering magic. */
export function orb(img: Img, x: number, y: number, r: number, ramp: readonly number[]) {
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const d = Math.hypot(i, j);
      if (d > r + 0.3) continue;
      const k = d < r * 0.35 ? 4 : d < r * 0.7 ? 3 : 2;
      if (d > r * 0.7 && (i + j) & 1) continue;
      img.set(x + i, y + j, ramp[k]);
    }
}

export function walkPoses(f: Facing): Pose[] {
  return f === 'side'
    ? [
        { f, legs: 1, bob: 0, front: { hx: 2, hy: 4 }, back: { hx: -2, hy: 4 } },
        { f, legs: 2, bob: -1, front: { hx: 0, hy: 5 }, back: { hx: 0, hy: 5 } },
        { f, legs: 3, bob: 0, front: { hx: -2, hy: 4 }, back: { hx: 2, hy: 4 } },
        { f, legs: 4, bob: -1, front: { hx: 0, hy: 5 }, back: { hx: 0, hy: 5 } },
      ]
    : [
        { f, legs: 1, bob: -1, front: { hx: 0, hy: 4 }, back: { hx: 0, hy: 6 } },
        { f, legs: 0, bob: 0, front: { hx: 0, hy: 5 }, back: { hx: 0, hy: 5 } },
        { f, legs: 2, bob: -1, front: { hx: 0, hy: 6 }, back: { hx: 0, hy: 4 } },
        { f, legs: 0, bob: 0, front: { hx: 0, hy: 5 }, back: { hx: 0, hy: 5 } },
      ];
}

/** Lying flat: the side idle pose turned on its back, resting on the ground line. */
export function koFrame(r: PartyRig, m: Moves): Img {
  const stand = renderPose(r, m.carry({ f: 'side', eyes: 'ko', front: { hx: 2, hy: 4 }, back: { hx: -1, hy: 4 }, trail: m.trail('ko', 'side', 0) }, 'ko'));
  const rot = rotate90(mirrorX(stand));
  const out = new Img(FW, FH);
  let maxY = 0, minX = 99, maxX = 0;
  rot.each((x, y) => {
    maxY = Math.max(maxY, y);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
  });
  blit(out, rot, Math.round(16 - (minX + maxX + 1) / 2), 29 - maxY);
  return out;
}

export function buildPartyAnims(r: PartyRig, m: Moves) {
  const rows: { name: string; frames: Img[]; fps: number; loop: boolean }[] = [];
  const R = (p: Pose) => renderPose(r, p);
  const tr = (kind: AnimKind, f: Facing, k: number, p: Pose): Pose => ({ ...p, trail: p.trail ?? m.trail(kind, f, k) });
  const add = (name: string, fps: number, loop: boolean, kind: AnimKind, poses: Pose[]) => rows.push({ name, fps, loop, frames: poses.map((p, k) => R(tr(kind, p.f, k, p))) });
  const F: Facing[] = ['down', 'up', 'side'];

  for (const f of F)
    add(`idle_${f}`, 3, true, 'idle', [
      m.carry({ f, bob: 0 }, 'idle'),
      m.carry({ f, bob: 1, front: { hx: 0, hy: 4 }, back: { hx: 0, hy: 4 } }, 'idle'),
    ]);
  for (const f of F) add(`walk_${f}`, 8, true, 'walk', walkPoses(f).map((p) => m.carry(p, 'walk')));
  for (const f of F) add(`attack_${f}`, 14, false, 'attack', m.attack(f));
  for (const f of F) {
    const poses: Pose[] =
      f === 'side'
        ? [
            { f, legs: 7, torsoDx: 1, headDx: 2, bob: 1, front: { hx: -3, hy: 3 }, back: { hx: -3, hy: 3 }, pre: (img) => streaks(img, f) },
            { f, legs: 1, torsoDx: 1, headDx: 2, bob: 0, front: { hx: -3, hy: 4 }, back: { hx: -2, hy: 4 }, pre: (img) => streaks(img, f) },
          ]
        : [
            { f, legs: 1, bob: 1, headDy: f === 'down' ? 1 : 0, front: { hx: 2, hy: 2 }, back: { hx: -2, hy: 2 }, pre: (img) => streaks(img, f) },
            { f, legs: 2, bob: 0, headDy: f === 'down' ? 1 : 0, front: { hx: 2, hy: 3 }, back: { hx: -2, hy: 3 }, pre: (img) => streaks(img, f) },
          ];
    add(`dash_${f}`, 12, true, 'dash', poses.map((p) => (m.dash ? m.dash(m.carry(p, 'dash')) : m.carry(p, 'dash'))));
  }
  add('jump_down', 10, false, 'jump', [
    m.carry({ f: 'down', bob: 2, eyes: 'focus', front: { hx: 1, hy: 3 }, back: { hx: -1, hy: 3 } }, 'jump'),
    m.carry({ f: 'down', dy: -4, legs: 3, front: { hx: 2, hy: -1 }, back: { hx: -2, hy: -1 } }, 'jump'),
  ]);
  add('jump_side', 10, false, 'jump', [
    m.carry({ f: 'side', bob: 2, legs: 5, torsoDx: 1, headDx: 1, eyes: 'focus', front: { hx: -2, hy: 3 }, back: { hx: -2, hy: 3 } }, 'jump'),
    m.carry({ f: 'side', dy: -4, legs: 6, front: { hx: 3, hy: -1 }, back: { hx: 2, hy: 0 } }, 'jump'),
  ]);
  add('cast', 8, false, 'cast', m.cast());
  add('hurt', 8, false, 'hurt', [
    m.carry({ f: 'down', dy: -1, headDy: -1, eyes: 'hurt', front: { hx: 3, hy: 1 }, back: { hx: -3, hy: 1 }, post: (img) => impact(img, 25, 9) }, 'hurt'),
    m.carry({ f: 'down', bob: 1, eyes: 'hurt', front: { hx: 1, hy: 4 }, back: { hx: -1, hy: 4 } }, 'hurt'),
  ]);
  rows.push({ name: 'ko', fps: 1, loop: false, frames: [koFrame(r, m)] });
  add('guard', 1, false, 'guard', [m.guard()]);
  return rows;
}

export function partySheet(id: string, title: string, file: string, r: PartyRig, m: Moves, notes: string) {
  let cache: ReturnType<typeof rowSheet> | null = null;
  const sheet = () => (cache ??= rowSheet(buildPartyAnims(r, m), 4, FW, FH));
  const s = sheet();
  const def: SheetDef = { id, kind: 'character', title, file, frameW: FW, frameH: FH, cols: s.cols, rows: s.rows, anims: s.anims, origin: ORIGIN, notes };
  return { def, render: () => toRGBA(sheet().img) };
}
