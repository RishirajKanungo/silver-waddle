// Townsfolk: Elder Maren (`villager`) and the merchant girl (`villager2`), drawn in ./bestiary_npc.
import type { ArtModule } from '../types';
import { FH, FW, ORIGIN } from './rig';
import { animSheet } from './bestiary_kit';
import { townsfolkRows } from './bestiary_npc';

const NOTES = 'One animation per row (4 columns). Side walk faces right: flip_h for left. Pivot at the feet (16, 30). idle_side (last row) is for dialogue scenes.';

export const ART: ArtModule = {
  sheets: [
    animSheet('villager', 'npc', 'Elder Maren', 'assets/characters/villager.png', FW, FH, 4, () => townsfolkRows('elder'), {
      origin: ORIGIN,
      notes: 'Elder Maren: wide-brimmed felt hat, mauve shawl, olive dress and a gnarled walking staff. ' + NOTES,
    }),
    animSheet('villager2', 'npc', 'Merchant girl', 'assets/characters/villager2.png', FW, FH, 4, () => townsfolkRows('merchant'), {
      origin: ORIGIN,
      notes: 'The market merchant: terracotta headscarf, white blouse, cream apron, teal skirt and her ledger. ' + NOTES,
    }),
  ],
};
