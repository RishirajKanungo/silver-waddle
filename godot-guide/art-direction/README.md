# Shardbound art direction pack

Generated from the course's own sprite sheets by `npm run artbook` (see `scripts/export-artbook.ts`).
The same material, animated, is on the course's **Art Book** page. Everything here is original and CC0.

These images are the *target* for Shardbound's look, drawn as placeholders that already work in the
game. Use them to brief a pixel artist: they show proportions, palette identity, mood and screen
composition far better than a mood board of other games.

## Contents

- `screens/`: mock screens of the finished game at the real 320×180 resolution, plus 3× copies:
  1. Title screen: The logo over the world at dusk, with the three heroes in their concept poses.
  2. Brightwater, the starting town: Exploration and dialogue: the party meets Elder Maren; the dialogue window shows her portrait and a typed line.
  3. The cliffs above town: Top-down movement with real height: Kai jumps between cliff levels (sprite raised, shadow on the ground) while the party follows.
  4. Boss battle, tactical mode: The ruin golem is staggered at 210%. Time runs at 0.1×, Lyra’s Fire lands, and Kai picks Braver from the ability menu; the party HUD shows HP, MP and two ATB segments each.
  5. Equipment and shards: The main menu: party portraits, gear slots, linked shard sockets and the stat change preview.
- `concept/`: full-body concept sprites of Kai, Lyra and Bram (64×96) and the ruin golem (96×96), at 4×.
- `portraits/`: dialogue portraits, 48×48, four expressions each, at 4×.
- `sheets/`: the in-game character and enemy sprite sheets at 4× (the frame layout is in
  `godot/starter/assets/README.md`).
- `world/`: town, field and dungeon scenes assembled from the 16×16 tilesets, at 2×.
- `kit/`: tilesets, item icons, the window nine-slice, gauges and the logo, at 3×.

## The technical contract (keep it, so the game code keeps working)

- 320×180 game resolution, integer scaling, nearest-neighbour filtering.
- 16×16 tiles. Characters on 32×32 frames, about 26–29 px tall, feet at (16, 30); one animation per
  row; the animation names and frame counts listed in `godot/starter/assets/README.md`.
- Portraits 48×48. Enemies: slime and bat 16×16, skeleton 32×32, golem 48×48.

## Style rules

- One warm key light from the top-left; shadows lean violet/blue, lights lean warm. 3–4 tones per
  material; the brightest only on hair, metal, eyes and gems. No pillow shading.
- Selective outlines: each part in the darkest shade of its own colour; near-black only on the shadow
  side of the silhouette and for pupils.
- About 2.5 heads tall, expressive heads; each hero recognisable from the hair silhouette alone.
- Secondary motion (hair, scarf, braid, cape) lags one frame; anticipation before attacks; smear frames.
- The world is saturated and sunlit with small detail clusters; height reads through bright rims,
  darker faces and cast shadows.
- Interface: the classic JRPG blue gradient window with a light silver border and a pointing-hand cursor.

## What the artist may change, and what is the brief

Faces, costume detail, palette fine-tuning and animation timing are theirs to improve. The brief is
the silhouettes, each hero's colour identity (Kai: silver, crimson, navy. Lyra: auburn, rose, white.
Bram: tan, olive, steel), and readability at 1×. Ask for a paid style test first (Kai's idle and walk
in four directions plus a 6×4-tile patch of the town), judged in the game at 1×. Agree in writing on
full commercial rights and delivery as layered source files plus exported sheets.

## Files

- `screens/1-title.png`
- `screens/1-title@3x.png`
- `screens/2-town.png`
- `screens/2-town@3x.png`
- `screens/3-field.png`
- `screens/3-field@3x.png`
- `screens/4-battle.png`
- `screens/4-battle@3x.png`
- `screens/5-equip.png`
- `screens/5-equip@3x.png`
- `world/town@2x.png`
- `world/field@2x.png`
- `world/dungeon@2x.png`
- `concept/kai@4x.png`
- `concept/lyra@4x.png`
- `concept/bram@4x.png`
- `concept/golem@4x.png`
- `portraits/kai@4x.png`
- `portraits/lyra@4x.png`
- `portraits/bram@4x.png`
- `portraits/elder@4x.png`
- `portraits/merchant@4x.png`
- `sheets/hero@4x.png`
- `sheets/mage@4x.png`
- `sheets/guard@4x.png`
- `sheets/villager@4x.png`
- `sheets/villager2@4x.png`
- `sheets/slime@4x.png`
- `sheets/bat@4x.png`
- `sheets/skeleton@4x.png`
- `sheets/golem@4x.png`
- `kit/tiles_overworld@3x.png`
- `kit/tiles_town@3x.png`
- `kit/tiles_dungeon@3x.png`
- `kit/icons@3x.png`
- `kit/ui_panel@3x.png`
- `kit/ui_bars@3x.png`
- `kit/logo_shardbound@3x.png`
