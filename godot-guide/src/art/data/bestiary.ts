// Bestiary extras: dialogue portraits for the townsfolk and the golem concept sprite.
import type { ArtModule } from '../types';
import { stillSheet } from './bestiary_kit';
import { golemConcept } from './bestiary_golem';

export const ART: ArtModule = {
  sheets: [
    stillSheet('art_golem', 'art', 'Ruin golem (concept)', 'assets/concept/golem.png', 96, 96, () => [golemConcept()], {
      notes: 'Boss reference for the pixel artist, 96×96 at rest: mossy carved plates bound around a floating shard core, runes half-lit to show the pattern. Not used in-game.',
    }),
  ],
};
