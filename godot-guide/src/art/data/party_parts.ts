// Shared limb builders for the party rig: front-view legs from one hand-drawn leg grid, and
// procedural side-view legs with tall boots. Fill only; the rig outlines each part.
import { Img, blit, crop, linePts, mirrorX, outline } from './lib';
import { FH, FW, type Ramp5 } from './party_rig';

/** Two legs side by side from one (left) leg grid. dyL/dyR < 0 lift that foot (the leg is cropped at the top). */
export function legPair(leg: Img, dyL: number, dyR: number, gap: number, w: number, rightLeg?: Img) {
  const o = new Img(w, leg.h);
  const lx = Math.floor((w - (leg.w * 2 + gap)) / 2);
  const R = rightLeg ?? mirrorX(leg);
  blit(o, crop(leg, 0, -dyL, leg.w, leg.h), lx, 0);
  blit(o, crop(R, 0, -dyR, R.w, R.h), lx + leg.w + gap, 0);
  return o;
}
/** stand, left lifted, right lifted, both tucked (jump) */
export const legSet = (leg: Img, gap: number, w: number, rightLeg?: Img) => [
  legPair(leg, 0, 0, gap, w, rightLeg),
  legPair(leg, -1, 0, gap, w, rightLeg),
  legPair(leg, 0, -1, gap, w, rightLeg),
  legPair(leg, -2, -2, gap, w, rightLeg),
];

export interface SideLegStyle {
  pants: Ramp5;
  boot: Ramp5;
  /** leg width in px */
  w?: number;
  /** boot shaft height above the ankle */
  bootH?: number;
  /** boot cuff colour row */
  cuff?: Ramp5;
  toe?: number;
}
/** One side-view leg pair: hip to each heel; feet rest on row `ground` (fill), toes point right. */
export function sideLegs(st: SideLegStyle, hip: [number, number], near: [number, number], far: [number, number]): Img {
  const w = st.w ?? 3, bh = st.bootH ?? 3, toe = st.toe ?? 2;
  const one = (foot: [number, number], dark: boolean) => {
    const L = new Img(FW, FH);
    const P = st.pants, B = st.boot;
    const sh = dark ? 1 : 0;
    const [fx, fy] = foot;
    const pts = linePts(hip[0], hip[1], fx, fy - 1);
    for (const [x, y] of pts)
      for (let i = 0; i < w; i++) {
        const boot = y >= fy - 1 - bh;
        const R = boot ? B : P;
        const k = i === 0 ? 3 : i === w - 1 ? 1 : 2;
        L.set(x - 1 + i, y, R[Math.max(1, k - sh)]);
      }
    // cuff line at the top of the boot
    if (st.cuff) for (let i = 0; i < w; i++) L.set(fx - 1 + i + Math.round((hip[0] - fx) * (bh / Math.max(1, fy - hip[1]))), fy - 1 - bh, st.cuff[i === 0 ? 3 : 2 - sh]);
    // foot: heel at fx-1, toe forward
    for (let i = -1; i < w - 1 + toe; i++) {
      L.set(fx + i, fy, B[i >= w - 1 ? 2 - sh : 1]);
      L.set(fx + i, fy - 1, B[i >= w - 1 ? 3 - sh : i === -1 ? 3 - sh : 2 - sh]);
    }
    return L;
  };
  // far leg, then the near leg with an outline only where it crosses the far leg
  const o = one(far, true);
  const n = one(near, false);
  const ring = outline(n);
  ring.each((x, y, c) => {
    if (!n.get(x, y) && o.get(x, y)) o.set(x, y, c);
  });
  blit(o, n, 0, 0);
  return o;
}
