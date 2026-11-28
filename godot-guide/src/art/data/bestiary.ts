// Bestiary extras: dialogue portraits for the townsfolk and the golem concept sprite.
import type { ArtModule } from '../types';
import { stillSheet } from './bestiary_kit';
import { golemConcept } from './bestiary_golem';
import { EXPRESSIONS, portrait } from './bestiary_portraits';

const faces = Object.fromEntries(EXPRESSIONS.map((e, i) => [e, i]));

export const ART: ArtModule = {
  sheets: [
    stillSheet('portrait_elder', 'portrait', 'Elder Maren (portrait)', 'assets/portraits/elder.png', 48, 48, () => EXPRESSIONS.map((e) => portrait('elder', e)), {
      tiles: faces,
      notes: 'Dialogue bust facing slightly right, 4 expressions left to right: neutral, smile, worried, surprised (see tiles). Flip horizontally when she speaks from the right.',
    }),
    stillSheet('portrait_merchant', 'portrait', 'Merchant girl (portrait)', 'assets/portraits/merchant.png', 48, 48, () => EXPRESSIONS.map((e) => portrait('merchant', e)), {
      tiles: faces,
      notes: 'Dialogue bust facing slightly right, 4 expressions left to right: neutral, smile, worried, surprised (see tiles).',
    }),
    stillSheet('art_golem', 'art', 'Ruin golem (concept)', 'assets/concept/golem.png', 96, 96, () => [golemConcept()], {
      notes: 'Boss reference for the pixel artist, 96×96 at rest: mossy carved plates bound around a floating shard core, runes half-lit to show the pattern. Not used in-game.',
    }),
  ],
};
