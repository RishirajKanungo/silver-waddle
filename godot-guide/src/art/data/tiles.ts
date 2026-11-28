// Tilesets: overworld (top-down terrain for Godot terrains), the crystal-ruin dungeon, a side-view
// platform set and the town. The drawing lives in world_overworld.ts, world_dungeon.ts,
// world_platform.ts and town.ts; this module registers the sheets. Every texture is a function of the
// pixel position modulo 16, so neighbouring tiles meet seamlessly; corner terrains (path, water,
// cobbles) come from a field interpolated between the four tile corners, so two tiles that share a
// corner value also share the boundary.
import type { ArtModule, SheetDef } from '../types';
import { toRGBA } from './lib';
import type { Sheet } from './world_lib';
import { OVERWORLD_NOTES, overworldSheet } from './world_overworld';
import { DUNGEON_NOTES, dungeonSheet } from './world_dungeon';
import { PLATFORM_NOTES, platformSheet } from './world_platform';

function sheetEntry(id: string, title: string, file: string, make: () => Sheet, notes: string): ArtModule['sheets'][number] {
  const s = make();
  return {
    def: { id, kind: 'tileset', title, file, frameW: 16, frameH: 16, cols: s.cols, rows: s.rows, tiles: s.tiles, notes } satisfies SheetDef,
    render: () => toRGBA(make().img),
  };
}

export const ART: ArtModule = {
  sheets: [
    sheetEntry('tiles_overworld', 'Overworld tiles', 'assets/tiles/overworld.png', overworldSheet, OVERWORLD_NOTES),
    sheetEntry('tiles_dungeon', 'Dungeon tiles (crystal ruins)', 'assets/tiles/dungeon.png', dungeonSheet, DUNGEON_NOTES),
    sheetEntry('tiles_platform', 'Platformer tiles (side view)', 'assets/tiles/platform.png', platformSheet, PLATFORM_NOTES),
  ],
};
