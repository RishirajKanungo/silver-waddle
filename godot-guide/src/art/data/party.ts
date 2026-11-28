// The party: Kai (hero), Lyra (mage) and Bram (guard). In-game 32×32 sheets, 48×48 dialogue
// portraits and 64×96 concept sprites (the reference a pixel artist is briefed from), plus the
// Godot project icon. Built on the layered rig in ./party_rig.
import type { ArtModule } from '../types';
import { kaiMoves, kaiRig } from './party_kai';
import { lyraMoves, lyraRig } from './party_lyra';
import { bramMoves, bramRig } from './party_bram';
import { partySheet } from './party_poses';
import { PORTRAITS } from './party_portraits';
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
