// The bestiary: jelly slime, cave bat, skeleton knight and the ruin golem boss.
// Drawing lives in ./bestiary_small, ./bestiary_skeleton and ./bestiary_golem; this module registers the sheets.
import type { ArtModule } from '../types';
import { animSheet } from './bestiary_kit';
import { batRows, slimeRows } from './bestiary_small';
import { skeletonRows } from './bestiary_skeleton';
import { golemRows } from './bestiary_golem';

export const ART: ArtModule = {
  sheets: [
    animSheet('slime', 'enemy', 'Slime', 'assets/enemies/slime.png', 16, 16, 4, slimeRows, {
      origin: [8, 15],
      notes: 'A glossy jelly with a shard core. Rows: idle (3), hop (4: squash, stretch, air, land), hurt (1), die (4: the core floats free as it melts). Pivot at the base (8, 15).',
    }),
    animSheet('bat', 'enemy', 'Bat', 'assets/enemies/bat.png', 16, 16, 4, batRows, {
      origin: [8, 8],
      notes: 'Leathery cave bat with veined wings and red eyes. Flaps in 4 frames; pivot at the body centre (8, 8). Bob it with a sine wave for a fluttering flight path.',
    }),
    animSheet('skeleton', 'enemy', 'Skeleton knight', 'assets/enemies/skeleton.png', 32, 32, 4, skeletonRows, {
      origin: [16, 30],
      notes: 'Faces right (flip_h for left). The windup is the telegraph: it crouches, raises the notched sword behind its head, the blade glows red-hot and the eye socket flares. Attack frame 2 is the hit frame. Pivot (16, 30).',
    }),
    animSheet('golem', 'enemy', 'Ruin golem (boss)', 'assets/enemies/golem.png', 48, 48, 4, golemRows, {
      origin: [24, 46],
      notes: 'Boss, 48×48, faces the camera. Windup (3 frames) lifts both fists overhead while the runes light up one by one and the core blazes: the cue to dodge. Slam frame 2 is the impact. Stagger: the plates drift apart and the core dims, the punishable state. Pivot (24, 46).',
    }),
  ],
};
