// Shared helpers from the first party pass, still used by other sprite modules (e.g. ./npcs):
// front and side leg sets for the ./rig characters, a KO frame and a sheet builder. The party
// itself (hero, mage, guard) now lives in ./party, built on the layered rig in ./party_rig.
import type { ArtModule, SheetDef } from '../types';
import { Img, blit, crop, mirrorX, rotate90, rowSheet, toRGBA, type Ramp } from './lib';
import { FH, FW, ORIGIN, renderPose, sideLegs, type CharDef } from './rig';
import { buildAnims } from './poses';

export function legsFront(leg: Img, dyL: number, dyR: number, gap = 2, w = 12) {
  const o = new Img(w, 6);
  const lx = Math.floor((w - (leg.w * 2 + gap)) / 2);
  blit(o, crop(leg, 0, -dyL, leg.w, leg.h), lx, 0);
  blit(o, crop(mirrorX(leg), 0, -dyR, leg.w, leg.h), lx + leg.w + gap, 0);
  return o;
}
/** front legs: stand, left lifted, right lifted, both tucked */
export const frontLegSet = (leg: Img, gap = 2, w = 12) => [legsFront(leg, 0, 0, gap, w), legsFront(leg, -1, 0, gap, w), legsFront(leg, 0, -1, gap, w), legsFront(leg, -2, -2, gap, w)];

/** side legs: stand, contact A, pass A, contact B, pass B, crouch, tuck, lunge */
export function sideLegSet(pants: Ramp, boots: Ramp, hipX = 15, hipY = 24, opts: { w?: number; bootLen?: number } = {}) {
  const H: [number, number] = [hipX, hipY];
  const S = (near: [number, number], far: [number, number], hip = H) => sideLegs(pants, boots, hip, near, far, opts);
  return [
    S([hipX, 29], [hipX - 1, 29]),
    S([hipX + 3, 29], [hipX - 3, 29]),
    S([hipX, 29], [hipX + 1, 28]),
    S([hipX - 3, 29], [hipX + 3, 29]),
    S([hipX + 1, 28], [hipX, 29]),
    S([hipX + 2, 29], [hipX - 2, 29], [hipX, hipY + 2]),
    S([hipX + 2, 27], [hipX - 2, 28]),
    S([hipX + 4, 29], [hipX - 4, 29], [hipX, hipY + 1]),
  ];
}

// ======================================================================================== KO pose
/** Lying flat: the side idle frame turned on its back, resting on the ground line. */
export function koFrame(ch: CharDef): Img {
  const stand = renderPose(ch, { f: 'side', eyes: 'ko', front: { hx: 1, hy: 4 }, back: { hx: -1, hy: 4 } });
  const r = rotate90(mirrorX(stand)); // head to the right, face up
  const out = new Img(FW, FH);
  // find the lowest opaque row and sit it on row 29
  let maxY = 0;
  r.each((_, y) => (maxY = Math.max(maxY, y)));
  blit(out, r, 0, 29 - maxY);
  return out;
}

// ======================================================================================== sheets
type SheetEntry = ArtModule['sheets'][number];
export function charSheet(id: string, title: string, file: string, ch: CharDef, style: 'sword' | 'staff' | 'shield', notes: string): SheetEntry {
  const make = () => buildAnims(ch, style, koFrame);
  const sheet = rowSheet(make(), 4, FW, FH);
  const def: SheetDef = { id, kind: 'character', title, file, frameW: FW, frameH: FH, cols: sheet.cols, rows: sheet.rows, anims: sheet.anims, origin: ORIGIN, notes };
  return { def, render: () => toRGBA(rowSheet(make(), 4, FW, FH).img) };
}

export const ART: ArtModule = { sheets: [] };
