// Assembly demos: small scenes built only from the environment tilesets, at the game's 320×180
// resolution. They show how the pieces fit (and are used as backdrops for concept mockups).
// Cast shadows are drawn by darkening the ground along its ramp, as a shadow layer would in Godot.
import type { RGBAImage } from '../types';
import { Img, blit, toRGBA } from './lib';
import { A, CR, GD, Sheet, T, TC, TERRAIN, castShadow, shadePx } from './world_lib';
import { overworldSheet } from './world_overworld';
import { dungeonSheet } from './world_dungeon';
import { darker, lighter, bayer } from './lib';

export const SCENE_W = 320, SCENE_H = 180;

/** A scene being composed in palette space. */
export class Scene {
  img: Img;
  w: number;
  h: number;
  private props: { y: number; draw: () => void }[] = [];
  constructor(w = SCENE_W, h = SCENE_H) {
    this.w = w;
    this.h = h;
    this.img = new Img(w, h);
  }
  /** draw a tile at tile coordinates */
  tile(sh: Sheet, name: string | number, tx: number, ty: number) {
    blit(this.img, sh.get(name), tx * T, ty * T);
  }
  /** draw a tile at pixel coordinates */
  at(sh: Sheet, name: string | number, x: number, y: number) {
    blit(this.img, sh.get(name), x, y);
  }
  /** a block of tiles named prefix_tl, prefix_tr... given as rows of suffixes, at pixel (x, y) */
  blockAt(sh: Sheet, names: string[][], x: number, y: number) {
    names.forEach((r, j) => r.forEach((n, i) => n && this.at(sh, n, x + i * T, y + j * T)));
  }
  /** queue a prop: drawn after the ground, in order of its foot y (Y-sort) */
  prop(footY: number, draw: () => void) {
    this.props.push({ y: footY, draw });
  }
  shadow(cx: number, cy: number, rx: number, ry: number, n = 1) {
    castShadow(this.img, cx, cy, rx, ry, n);
  }
  shade(x: number, y: number, n = 1) {
    shadePx(this.img, x, y, n);
  }
  flush() {
    this.props.sort((a, b) => a.y - b.y).forEach((p) => p.draw());
    this.props = [];
  }
  rgba(): RGBAImage {
    this.flush();
    return toRGBA(this.img);
  }
}

const KEY: Record<string, string> = Object.fromEntries(TERRAIN.map(([n, cn]) => [cn.join(''), n]));
/**
 * Paint a corner terrain (Godot's Match Corners): `cells` marks painted cells; a corner belongs to
 * the terrain when any painted cell touches it, and each cell takes the tile whose corners match.
 * Returns which cells were drawn with a terrain tile.
 */
export function paintTerrain(sc: Scene, sh: Sheet, prefix: string, cells: boolean[][], ox = 0, oy = 0, full?: string) {
  const H = cells.length, Wd = cells[0].length;
  const painted = (x: number, y: number) => y >= 0 && x >= 0 && y < H && x < Wd && cells[y][x];
  const corner = (cx: number, cy: number) => (painted(cx - 1, cy - 1) || painted(cx, cy - 1) || painted(cx - 1, cy) || painted(cx, cy) ? 1 : 0);
  const out: boolean[][] = cells.map((r) => r.map(() => false));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < Wd; x++) {
      const cn = [corner(x, y), corner(x + 1, y), corner(x, y + 1), corner(x + 1, y + 1)];
      const k = cn.join('');
      if (k === '0000') continue;
      const name = k === '1111' && full ? full : `${prefix}_${KEY[k]}`;
      sc.tile(sh, name, ox + x, oy + y);
      out[y][x] = true;
    }
  return out;
}
/** cells from a picture: '#' (or any char in `on`) marks a painted cell */
export const cellsOf = (rows: string[], on = '#') => rows.map((r) => [...r].map((ch) => on.includes(ch)));

/** deterministic variant pick for ground fill */
const pick = <V,>(arr: V[], x: number, y: number) => arr[((x * 7 + y * 13 + ((x * y) % 5)) % arr.length + arr.length) % arr.length];

// ======================================================================================== field
/** A sunny field: a cliff plateau with stairs, a dirt path, a pond, trees, flowers and rocks. */
export function demoField(): RGBAImage {
  const ow = overworldSheet();
  const sc = new Scene();
  const COLS = 20, ROWS = 12;
  const grass = ['grass', 'grass', 'grass2', 'grass', 'grass3', 'grass', 'grass2', 'clover', 'grass', 'grass3', 'flowers', 'grass'];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) sc.tile(ow, pick(grass, x, y), x, y);
  // path from the stairs down to the bottom edge and off to the right
  paintTerrain(sc, ow, 'path', cellsOf([
    '                    ',
    '                    ',
    '                    ',
    '                    ',
    '                    ',
    '                    ',
    '                    ',
    '     ##             ',
    '     #####          ',
    '      ##########    ',
    '         ###########',
    '              ######',
  ]), 0, 0, undefined);
  // plateau: columns 0-8, top rows 0-2, lip row 3, face row 4, base row 5
  const PW = 9;
  for (let x = 0; x < PW; x++) {
    const edge = x === PW - 1 ? 'r' : '';
    for (let y = 0; y < 3; y++) if (edge) sc.tile(ow, 'cliff_r', x, y);
    sc.tile(ow, edge ? 'cliff_br' : 'cliff_b', x, 3);
    sc.tile(ow, edge ? 'cliff_face_r' : x === 2 ? 'cliff_face_ivy' : 'cliff_face', x, 4);
    sc.tile(ow, edge ? 'cliff_face_r' : x === 7 ? 'cave' : 'cliff_face', x, 5);
    sc.tile(ow, edge ? 'cliff_base_r' : 'cliff_base', x, 6);
  }
  // the plateau's cast shadow on the ground to its right
  for (let y = 3 * 16 + 4; y < 7 * 16 - 2; y++) for (let x = PW * 16; x < PW * 16 + 4 - (y > 100 ? 2 : 0); x++) sc.shade(x, y, x === PW * 16 ? 2 : 1);
  sc.tile(ow, 'flowers2', 1, 1);
  sc.tile(ow, 'flower_bed', 2, 2);
  sc.tile(ow, 'flowers3', 6, 1);
  // stairs down the face
  sc.tile(ow, 'stairs_top', 5, 3);
  sc.tile(ow, 'stairs', 5, 4);
  sc.tile(ow, 'stairs', 5, 5);
  sc.tile(ow, 'stairs_bottom', 5, 6);
  // pond
  paintTerrain(sc, ow, 'water', cellsOf([
    '                    ',
    '            ###     ',
    '           ######   ',
    '           #######  ',
    '            #####   ',
    '             ##     ',
    '                    ',
  ]), 0, 0, 'water');
  sc.tile(ow, 'lily', 13, 2);
  sc.tile(ow, 'water_rock', 16, 3);
  sc.tile(ow, 'reeds', 11, 4);
  // fence along the path
  sc.tile(ow, 'fence_l', 13, 8);
  sc.tile(ow, 'fence_m', 14, 8);
  sc.tile(ow, 'fence_m', 15, 8);
  sc.tile(ow, 'fence_r', 16, 8);
  // props, Y-sorted, with cast shadows falling to the lower right
  const tree = (kind: 'tree' | 'pine' | 'blossom', x: number, y: number) => {
    sc.shadow(x + 4, y - 1, 12, 4.5);
    sc.prop(y, () => sc.blockAt(ow, [[`${kind}_tl`, `${kind}_tr`], [`${kind}_bl`, `${kind}_br`]], x - 16, y - 30));
  };
  const small = (name: string, x: number, y: number, r = 6) => {
    sc.shadow(x + 2, y - 1, r, 2.5);
    sc.prop(y, () => sc.at(ow, name, x - 8, y - 16));
  };
  tree('tree', 24, 34);
  tree('pine', 104, 28);
  tree('blossom', 300, 120);
  tree('tree', 262, 160);
  tree('pine', 196, 26);
  tree('tree', 176, 120);
  small('bush', 136, 112);
  small('bush_berries', 152, 110);
  small('rock_big', 72, 42, 7);
  small('tall_grass', 230, 112);
  small('tall_grass', 246, 114);
  small('rock_mossy', 20, 132, 7);
  small('mushrooms', 210, 140);
  small('stump', 40, 168);
  small('pebbles', 120, 124, 0.1);
  small('tall_grass', 300, 80);
  sc.shadow(66, 158, 15, 3);
  sc.prop(160, () => sc.blockAt(ow, [['log_l', 'log_r']], 50, 145));
  sc.shadow(158, 172, 15, 4);
  sc.prop(174, () => sc.blockAt(ow, [['boulder_tl', 'boulder_tr'], ['boulder_bl', 'boulder_br']], 138, 144));
  return sc.rgba();
}

// ======================================================================================== dungeon
/** Lighting pass: shift every pixel along its ramp by the light reaching it (torches, crystals). */
function lightPass(img: Img, lights: [number, number, number][], ambient = -1.3, emissive: Set<number> = new Set()) {
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const c = img.get(x, y);
      if (!c || emissive.has(c)) continue;
      let l = ambient;
      for (const [lx, ly, r] of lights) {
        const d = Math.hypot(x - lx, (y - ly) * 1.15) / r;
        if (d < 1) l += (1 - d * d) * 1.8;
      }
      // whole ramp steps with a narrow dithered band at each transition
      const v = Math.max(-2, Math.min(1, l));
      const band = (t: number) => (t < -0.15 ? 1 : t > 0.15 ? 0 : bayer(x, y) < 0.5 - t / 0.3 ? 1 : 0);
      const steps = v < -1 ? 1 + band(v + 1) : band(v);
      if (steps > 0) img.set(x, y, darker(c, steps));
      else if (v > 0.85 && bayer(x, y) < 0.5) img.set(x, y, lighter(c, 1));
    }
}
/** A crystal-ruin chamber: carved walls with torches and runes, a sealed floor, a pit, pillars and crystals. */
export function demoDungeon(): RGBAImage {
  const dg = dungeonSheet();
  const sc = new Scene();
  const COLS = 20, ROWS = 12;
  const floors = ['floor', 'floor', 'floor2', 'floor', 'floor4', 'floor', 'floor3', 'floor2', 'floor', 'floor_cracked', 'floor', 'floor4'];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      let n = pick(floors, x, y);
      if (y === 3) n = 'floor_shadow';
      sc.tile(dg, n, x, y);
    }
  // walls: back wall (rows 0-1 top, row 2 face), side walls (2 columns), front wall (row 11)
  for (let x = 0; x < COLS; x++) {
    sc.tile(dg, 'wall_top_c', x, 0);
    sc.tile(dg, x < 2 || x > 17 ? 'wall_top_c' : 'wall_top_b', x, 1);
    sc.tile(dg, x < 2 || x > 17 ? 'wall_top_c' : 'wall_top_t', x, 11);
  }
  for (let y = 2; y < 11; y++) {
    sc.tile(dg, 'wall_top_c', 0, y);
    sc.tile(dg, 'wall_top_r', 1, y);
    sc.tile(dg, 'wall_top_l', 18, y);
    sc.tile(dg, 'wall_top_c', 19, y);
  }
  sc.tile(dg, 'wall_inner_br', 1, 1);
  sc.tile(dg, 'wall_inner_bl', 18, 1);
  sc.tile(dg, 'wall_inner_tr', 1, 11);
  sc.tile(dg, 'wall_inner_tl', 18, 11);
  const face = ['wall_face_l', 'wall_face', 'wall_face', 'torch', 'wall_face', 'wall_face_rune', 'wall_face', 'door_open', 'wall_face', 'wall_face_vein', 'wall_face', 'torch', 'wall_face', 'wall_face_cracked', 'wall_face', 'wall_face_r'];
  face.forEach((n, i) => sc.tile(dg, n, 2 + i, 2));
  // the seal in the middle with veins running to it
  sc.blockAt(dg, [['seal_tl', 'seal_tr'], ['seal_bl', 'seal_br']], 9 * T, 6 * T);
  for (const x of [5, 6, 7, 8]) sc.tile(dg, 'floor_vein', x, 7);
  for (const y of [4, 5]) sc.tile(dg, 'floor_vein_v', 9, y);
  // pit at the right
  sc.blockAt(dg, [['pit_tl', 'pit_t', 'pit_tr'], ['pit_l', 'pit_c', 'pit_r'], ['pit_bl', 'pit_b', 'pit_br']], 13 * T, 7 * T);
  sc.tile(dg, 'spikes_up', 3, 9);
  sc.tile(dg, 'spikes_down', 4, 9);
  sc.tile(dg, 'spikes_up', 5, 9);
  sc.tile(dg, 'plate_down', 12, 4);
  // props
  const prop = (name: string | string[][], x: number, y: number, sh = 6) => {
    const rows = typeof name === 'string' ? [[name]] : name;
    sc.shadow(x + 3, y - 1, sh, 2.5);
    sc.prop(y, () => sc.blockAt(dg, rows, x - 8, y - rows.length * T));
  };
  prop([['pillar_top'], ['pillar_base']], 72, 92, 7);
  prop([['pillar_top'], ['pillar_base']], 232, 92, 7);
  prop([['pillar_broken_top'], ['pillar_broken_base']], 72, 168, 7);
  prop('crystal_cluster', 42, 76);
  prop('crystal_small', 54, 82, 4);
  prop('crystal_cluster', 276, 152);
  prop('crystal_small', 262, 160, 4);
  prop('rubble', 252, 76);
  prop('brazier', 120, 150);
  prop('brazier', 200, 150);
  sc.flush();
  const glow = new Set<number>([...CR, ...TC.slice(2), ...GD.slice(2), A[4]]);
  lightPass(sc.img, [
    [8 + 5 * T, 2 * T + 6, 52], [8 + 13 * T, 2 * T + 6, 52], [160, 112, 54], [120, 140, 40], [200, 140, 40],
    [42, 70, 34], [276, 146, 34], [8 + 7 * T, 2 * T + 8, 30], [8 + 11 * T, 2 * T + 8, 26],
  ], -1.3, glow);
  return sc.rgba();
}
