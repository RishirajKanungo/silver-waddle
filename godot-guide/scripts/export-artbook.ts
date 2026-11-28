// Writes the art-direction pack to godot-guide/art-direction/: the mock screens, concept sprites,
// portraits, character and enemy sheets, the world scenes and a README brief for a pixel artist.
// Run: npm run artbook   (node --experimental-strip-types scripts/export-artbook.ts)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DATA_DIR, ROOT, encodePNG, loadModules } from './export-assets.ts';
import type { RGBAImage, SheetDef } from '../src/art/types.ts';
import { MOCKUPS, mockBattle, mockEquip, mockField, mockTitle, mockTownDialogue, type Lookup } from '../src/art/mockups.ts';

const OUT = join(ROOT, 'art-direction');

function scale(img: RGBAImage, k: number): RGBAImage {
  const w = img.w * k, h = img.h * k, data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const s = ((Math.floor(y / k) * img.w + Math.floor(x / k)) * 4), d = (y * w + x) * 4;
      data[d] = img.data[s];
      data[d + 1] = img.data[s + 1];
      data[d + 2] = img.data[s + 2];
      data[d + 3] = img.data[s + 3];
    }
  return { w, h, data };
}

/** put an image on a solid background (concept sprites and portraits read better on the window blue) */
function onBackground(img: RGBAImage, color: [number, number, number], pad = 0): RGBAImage {
  const w = img.w + pad * 2, h = img.h + pad * 2, data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = color[0];
    data[i * 4 + 1] = color[1];
    data[i * 4 + 2] = color[2];
    data[i * 4 + 3] = 255;
  }
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const s = (y * img.w + x) * 4;
      if (img.data[s + 3] < 128) continue;
      const d = ((y + pad) * w + x + pad) * 4;
      data.set(img.data.subarray(s, s + 4), d);
    }
  return { w, h, data };
}

function write(name: string, img: RGBAImage) {
  const f = join(OUT, name);
  mkdirSync(join(f, '..'), { recursive: true });
  writeFileSync(f, encodePNG(img));
  return name;
}

async function main() {
  const mods = await loadModules();
  const defs = new Map<string, { def: SheetDef; render: () => RGBAImage }>();
  for (const m of mods) for (const s of m.art.sheets) defs.set(s.def.id, s);
  const cache = new Map<string, RGBAImage>();
  const L: Lookup = (id) => {
    const s = defs.get(id);
    if (!s) return undefined;
    if (!cache.has(id)) cache.set(id, s.render());
    return { def: s.def, img: cache.get(id)! };
  };
  const world = (await import(pathToFileURL(join(DATA_DIR, 'world_scenes.ts')).href)) as Record<string, () => RGBAImage>;
  const scene = (k: string) => Object.entries(world).find(([n, f]) => typeof f === 'function' && n.toLowerCase().includes(k))?.[1]?.();
  const town = scene('town'), field = scene('field'), dungeon = scene('dungeon');
  const NAVY: [number, number, number] = [22, 30, 74];
  const files: string[] = [];

  const shots: Record<string, RGBAImage> = {
    title: mockTitle(L, field),
    town: mockTownDialogue(L, town),
    field: mockField(L, field),
    battle: mockBattle(L, dungeon),
    equip: mockEquip(L),
  };
  MOCKUPS.forEach((m, i) => {
    files.push(write(`screens/${i + 1}-${m.id}.png`, shots[m.id]));
    files.push(write(`screens/${i + 1}-${m.id}@3x.png`, scale(shots[m.id], 3)));
  });
  for (const [k, img] of Object.entries({ town, field, dungeon })) if (img) files.push(write(`world/${k}@2x.png`, scale(img, 2)));
  for (const id of ['art_kai', 'art_lyra', 'art_bram', 'art_golem']) {
    const s = L(id);
    if (s) files.push(write(`concept/${id.replace('art_', '')}@4x.png`, scale(onBackground(s.img, NAVY, 4), 4)));
  }
  for (const id of ['portrait_kai', 'portrait_lyra', 'portrait_bram', 'portrait_elder', 'portrait_merchant']) {
    const s = L(id);
    if (s) files.push(write(`portraits/${id.replace('portrait_', '')}@4x.png`, scale(onBackground(s.img, NAVY, 2), 4)));
  }
  for (const id of ['hero', 'mage', 'guard', 'villager', 'villager2', 'slime', 'bat', 'skeleton', 'golem']) {
    const s = L(id);
    if (s) files.push(write(`sheets/${id}@4x.png`, scale(s.img, 4)));
  }
  for (const id of ['tiles_overworld', 'tiles_town', 'tiles_dungeon', 'icons', 'ui_panel', 'ui_bars', 'logo_shardbound']) {
    const s = L(id);
    if (s) files.push(write(`kit/${id}@3x.png`, scale(s.img, 3)));
  }

  const readme = `# Shardbound art direction pack

Generated from the course's own sprite sheets by \`npm run artbook\` (see \`scripts/export-artbook.ts\`).
The same material, animated, is on the course's **Art Book** page. Everything here is original and CC0.

These images are the *target* for Shardbound's look, drawn as placeholders that already work in the
game. Use them to brief a pixel artist: they show proportions, palette identity, mood and screen
composition far better than a mood board of other games.

## Contents

- \`screens/\`: mock screens of the finished game at the real 320×180 resolution, plus 3× copies:
  ${MOCKUPS.map((m, i) => `${i + 1}. ${m.title}: ${m.caption}`).join('\n  ')}
- \`concept/\`: full-body concept sprites of Kai, Lyra and Bram (64×96) and the ruin golem (96×96), at 4×.
- \`portraits/\`: dialogue portraits, 48×48, four expressions each, at 4×.
- \`sheets/\`: the in-game character and enemy sprite sheets at 4× (the frame layout is in
  \`godot/starter/assets/README.md\`).
- \`world/\`: town, field and dungeon scenes assembled from the 16×16 tilesets, at 2×.
- \`kit/\`: tilesets, item icons, the window nine-slice, gauges and the logo, at 3×.

## The technical contract (keep it, so the game code keeps working)

- 320×180 game resolution, integer scaling, nearest-neighbour filtering.
- 16×16 tiles. Characters on 32×32 frames, about 26–29 px tall, feet at (16, 30); one animation per
  row; the animation names and frame counts listed in \`godot/starter/assets/README.md\`.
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

${files.map((f) => `- \`${f}\``).join('\n')}
`;
  writeFileSync(join(OUT, 'README.md'), readme);
  console.log(`wrote ${files.length} images and README.md to ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
