import { md, gd } from '../types';
import type { Topic } from '../topics';

const GROUND_LAYER = gd`
class_name GroundLayer
extends TileMapLayer
## Reads per-tile data and paints terrain at run time.

## Terrain set and terrain indices, in the order the TileSet's Terrain Sets list them.
const TERRAIN_SET := 0
const WATER := 0


## The "surface" custom data of the tile under a world position: "grass", "sand", "stone" or "".
func surface_at(world_position: Vector2) -> String:
    var cell := local_to_map(to_local(world_position))
    var data := get_cell_tile_data(cell)
    if data == null:
        return ""  # no tile in this cell
    return str(data.get_custom_data("surface"))


## True when the cell's tile has a collision polygon on physics layer 0.
func is_solid(cell: Vector2i) -> bool:
    var data := get_cell_tile_data(cell)
    return data != null and data.get_collision_polygons_count(0) > 0


## Paints water; Godot picks edge tiles for the cells and their neighbours from the peering bits.
func add_water(cells: Array[Vector2i]) -> void:
    set_cells_terrain_connect(cells, TERRAIN_SET, WATER)


## The centre of a cell in world space, e.g. to place a chest on the grid.
func cell_center(cell: Vector2i) -> Vector2:
    return to_global(map_to_local(cell))
`;

export const TOPIC: Topic = {
  id: 'tilemaps',
  blurb: md`Shardbound's rooms are 16×16 tiles painted on \`TileMapLayer\` nodes: ground, decoration, a Y-sorted world layer and an above-player layer. A shared \`TileSet\` carries collision, terrains for automatic edges and custom data such as the surface type for footsteps.`,
  keyIdeas: [
    {
      title: 'TileMapLayer + TileSet',
      md: md`Each layer is its own \`TileMapLayer\` node (the old multi-layer \`TileMap\` node is deprecated since 4.3). Its \`TileSet\` resource holds the tile size (16×16), atlas sources made from sheets, and per-tile properties. Save the TileSet as a \`.tres\` and share it between rooms so a fix to one tile reaches every map.`,
    },
    {
      title: 'Collision and data per tile',
      md: md`Add a **physics layer** to the TileSet (on the \`world\` collision layer), then paint collision polygons onto tiles: full squares for rock, only the base for fences and trunks. Add a **custom data layer** (\`surface: String\`) and paint values; read them with \`get_cell_tile_data(cell).get_custom_data("surface")\`.`,
    },
    {
      title: 'Terrains choose edge tiles',
      md: md`A terrain set records which neighbours of each tile are the same terrain (peering bits). Paint with the terrain brush, or call \`set_cells_terrain_connect\` at run time, and Godot picks matching edges. *Match Sides* needs 16 tiles, *Match Corners* 16 (plain plus 15), *Match Corners and Sides* 47. Shardbound's water and paths use Match Corners.`,
    },
    {
      title: 'Layers and Y-sorting',
      md: md`Bottom to top: \`Ground\`, \`Decoration\` (never covers anyone), \`World\` (a Node2D with \`y_sort_enabled\` holding the player, NPCs, trees, plus a Y-sorted layer of tall tiles), \`AbovePlayer\` (roofs, canopies). Y-sorting draws children by \`position.y\`, so every origin must be at the feet; tiles sort by cell plus their *Y Sort Origin*.`,
    },
    {
      title: 'Rooms are scenes',
      md: md`Each room is a scene with its layers, a \`Spawns\` node of \`Marker2D\`s and door \`Area2D\`s. A door calls \`Transitions.change_room(path, spawn_name)\`; the new room's \`_ready\` places the player on the named marker and fits the camera limits to \`Ground.get_used_rect()\`. Bake a \`NavigationRegion2D\` over a room for enemy pathfinding.`,
    },
  ],
  api: [
    { name: 'TileMapLayer', use: md`One layer of tiles; one node per layer.` },
    { name: 'local_to_map(), map_to_local()', use: md`Convert between layer-local pixels and \`Vector2i\` cells (cell centre).` },
    { name: 'set_cell(cell, source, atlas, alt)', use: md`Place a tile from code; \`erase_cell(cell)\` removes it.` },
    { name: 'get_cell_source_id(), get_cell_atlas_coords()', use: md`What is in a cell; source $-1$ means empty.` },
    { name: 'get_cell_tile_data(cell)', use: md`The \`TileData\`: custom data, collision polygons, terrain.` },
    { name: 'TileData.get_custom_data(name)', use: md`Read a value painted on the tile (surface, damage, slow).` },
    { name: 'set_cells_terrain_connect()', use: md`Paint a terrain at run time with automatic edges.` },
    { name: 'get_used_rect(), get_used_cells()', use: md`The cells with tiles: camera limits, spawning, saving.` },
    { name: 'get_surrounding_cells(cell)', use: md`The neighbouring cells, for flood fills and puzzles.` },
    { name: 'y_sort_enabled', use: md`Draw children (or tiles) in order of y.` },
    { name: 'NavigationRegion2D, NavigationAgent2D', use: md`Bake walkable areas and follow paths with \`get_next_path_position()\`.` },
  ],
  formulas: [
    { name: 'Cell of a pixel position', tex: md`\text{cell} = \left(\left\lfloor \frac{x}{16} \right\rfloor,\ \left\lfloor \frac{y}{16} \right\rfloor\right)` },
    { name: 'Room size in pixels', tex: md`\text{limit}_{\text{right}} = o_x + \text{used.end}_x \cdot 16` },
  ],
  numbers: [
    ['Tile size', '16×16 px'],
    ['Screen', '320×180 = 20×11.25 tiles'],
    ['Match Sides / Corners / Corners and Sides', '16 / 16 / 47 tiles'],
    ['Tile collision', 'physics layer on world (1)'],
    ['Layer order', 'Ground, Decoration, World (y-sorted), AbovePlayer'],
  ],
  snippets: [{ title: 'Read tile data and paint terrain', file: 'scripts/ground_layer.gd', code: GROUND_LAYER }],
  pitfalls: [
    md`Using the deprecated \`TileMap\` node from old tutorials: use one \`TileMapLayer\` per layer.`,
    md`Passing a world position to \`local_to_map\`: convert with \`to_local\` first if the layer is offset.`,
    md`Tile collisions that do nothing: the TileSet's physics layer is not on \`world\`, or the player's mask lacks layer 1.`,
    md`Kai drawn in front of a tree he stands behind: an origin at the sprite centre instead of the trunk base.`,
    md`A terrain that paints wrong edges: a missing tile in the set, or peering bits painted on the wrong terrain.`,
  ],
  lessons: ['c04-1', 'c04-2', 'c03-2', 'k02-2', 'c04-3'],
  figure: { type: 'core.autotile', mode: 'corners' },
};
