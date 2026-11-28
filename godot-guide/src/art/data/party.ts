// The party: Kai (hero), Lyra (mage) and Bram (guard). In-game 32×32 sheets, 48×48 dialogue
// portraits and 64×96 concept sprites (the reference a pixel artist is briefed from), plus the
// Godot project icon. Built on the layered rig in ./party_rig.
import type { ArtModule } from '../types';
import { Img, R5, bayer, blit, outline, poly, toRGBA } from './lib';
import { INK, twinkle } from './party_rig';
import { kaiMoves, kaiRig } from './party_kai';
import { lyraMoves, lyraRig } from './party_lyra';
import { bramMoves, bramRig } from './party_bram';
import { partySheet } from './party_poses';
import { PORTRAITS, kaiBust } from './party_portraits';
import { CONCEPTS } from './party_concept';

const NOTE = 'One animation per row (4 columns, 32×32). Side animations face right: set flip_h for left. Pivot at the feet: origin (16, 30).';

export const ART: ArtModule = {
  sheets: [
    partySheet('hero', 'Kai, the hero (sword)', 'assets/characters/kai.png', kaiRig, kaiMoves, `${NOTE} The broadsword rides on his back until he attacks, dashes or guards. Attacks are a 4-frame slash: wind-up, strike with a smear, follow-through, recover.`),
    partySheet('mage', 'Lyra, the mage (staff)', 'assets/characters/lyra.png', lyraRig, lyraMoves, `${NOTE} The flower staff is always in hand. Attacks are a two-handed staff jab that sparks at the crystal flower.`),
    partySheet('guard', 'Bram, the guard (shield and mace)', 'assets/characters/bram.png', bramRig, bramMoves, `${NOTE} The tower shield stays on his left arm and the mace in his gauntleted right hand. Attacks are a shield bash with an impact star.`),
    ...PORTRAITS,
    ...CONCEPTS,
  ],
};

/**
 * The 64×64 Godot project icon (res://icon.png): Kai's portrait in front of a glowing crystal shard on
 * a rounded night-blue tile. The exporter picks up PROJECT_ICON from whichever data module exports it.
 */
export function PROJECT_ICON() {
  const img = new Img(64, 64);
  const inTile = (x: number, y: number) => {
    const cx = Math.max(0, Math.abs(x - 31.5) - 24), cy = Math.max(0, Math.abs(y - 31.5) - 24);
    return Math.hypot(cx, cy);
  };
  const Nv = R5.navy, Vi = R5.violet;
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const d = inTile(x, y);
      if (d > 7.5) continue;
      // vertical night gradient with a soft glow behind the shard
      const glow = Math.hypot(x - 46, y - 22);
      const v = y / 63;
      let c: number = v < 0.3 ? Nv[1] : v < 0.62 ? (bayer(x, y) < (v - 0.3) / 0.32 ? Nv[0] : Nv[1]) : v < 0.8 ? Vi[0] : Nv[0];
      if (glow < 14) c = glow < 9 ? Nv[3] : Nv[2];
      img.set(x, y, c);
    }
  // the shard
  const shard = new Img(64, 64);
  const Cy = R5.crystal;
  poly(shard, [[47, 4], [58, 18], [54, 42], [42, 42], [38, 17]], (x, y) => (x < 46 ? (y < 20 ? Cy[4] : Cy[3]) : x < 48 ? Cy[4] : y < 24 ? Cy[3] : Cy[2]));
  blit(img, outline(shard), 0, 0);
  twinkle(img, 12, 10, 2, R5.crystal[4], R5.crystal[3]);
  twinkle(img, 58, 50, 1, R5.crystal[4], R5.crystal[3]);
  twinkle(img, 33, 6, 1, R5.gold[4], R5.gold[3]);
  blit(img, kaiBust(), 6, 14);
  // clip to the tile and draw its rim
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const d = inTile(x, y);
      if (d > 7.5) img.set(x, y, 0);
      else if (d > 6.5) img.set(x, y, INK);
      else if (d > 5.6 && (x < 32 || y < 32) && !img.get(x, y)) img.set(x, y, Nv[3]);
    }
  return toRGBA(img);
}
