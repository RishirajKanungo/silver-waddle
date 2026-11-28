// Assembly demos: small scenes built only from the environment tilesets, at the game's 320×180
// resolution. They show how the pieces fit (and are used as backdrops for concept mockups).
// Cast shadows are drawn by darkening the ground along its ramp, as a shadow layer would in Godot.
import type { RGBAImage } from '../types';
import { Img, blit, toRGBA } from './lib';
import { A, CR, D, GD, N, S, ST, Sheet, T, TC, TERRAIN, castShadow, shadePx } from './world_lib';
import { overworldSheet } from './world_overworld';
import { dungeonSheet } from './world_dungeon';
import { townSheet } from './town';
import { objectSheet } from './objects';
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
    const v = ['', '2', '3'][(x * 2 + 1) % 3], v2 = ['', '2', '3'][(x + 2) % 3];
    sc.tile(ow, edge ? 'cliff_face_r' : x === 2 ? 'cliff_face_ivy' : 'cliff_face' + v, x, 4);
    sc.tile(ow, edge ? 'cliff_face_r' : x === 7 ? 'cave' : 'cliff_face' + v2, x, 5);
    sc.tile(ow, edge ? 'cliff_base_r' : 'cliff_base' + v, x, 6);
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
  for (const [x, y, n] of [[6, 8, 'path2'], [9, 9, 'path3'], [12, 9, 'path2'], [16, 10, 'path3'], [15, 11, 'path2']] as const) sc.tile(ow, n, x, y);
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
/** a step decision with a narrow ordered-dither band around each whole step (t in 0..1) */
const ditherStep = (t: number, x: number, y: number) => (t < 0.3 ? 0 : t > 0.7 ? 1 : bayer(x, y) < (t - 0.3) / 0.4 ? 1 : 0);
function lightPass(img: Img, lights: [number, number, number][], ambient = -1.3, emissive: Set<number> = new Set()) {
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const c = img.get(x, y);
      if (!c || emissive.has(c)) continue;
      let l = ambient;
      for (const [lx, ly, r] of lights) {
        const d = Math.hypot(x - lx, (y - ly) * 1.15) / r;
        if (d < 1) l += (1 - d) * (1 - d) * 1.3;
      }
      // darkness in ramp steps, with a soft dithered edge between steps; light never washes out texture
      const f = Math.max(0, Math.min(2, -l));
      const steps = Math.floor(f) + ditherStep(f - Math.floor(f), x, y);
      if (steps > 0) img.set(x, y, darker(c, Math.min(2, steps)));
    }
}
/**
 * Coloured light (like PointLight2D over a CanvasModulate): near a fire the blue-grey stone takes the
 * warm-stone ramp at the same step, near a crystal the navy ramp at the same step, so the floor's
 * texture survives inside the pool. The pool fades out with an ordered dither.
 */
function tintPass(img: Img, warm: [number, number, number][], cool: [number, number, number][], strength = 0.85) {
  const idx = new Map<number, number>();
  ST.forEach((c, k) => idx.set(c, k));
  const fall = (x: number, y: number, ls: [number, number, number][]) => {
    let v = 0;
    for (const [lx, ly, r] of ls) v = Math.max(v, 1 - Math.hypot(x - lx, (y - ly) * 1.15) / r);
    return v * v * strength;
  };
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const k = idx.get(img.get(x, y));
      if (k === undefined) continue;
      const wv = fall(x, y, warm), cv = fall(x, y, cool);
      const th = bayer(x, y) * 0.9 + 0.05;
      if (wv >= cv && wv > th) img.set(x, y, S[k]);
      else if (cv > th) img.set(x, y, N[k]);
    }
}
/** A crystal-ruin chamber: carved walls with torches and runes, a sealed floor, a pit, pillars and crystals. */
export function demoDungeon(): RGBAImage {
  const dg = dungeonSheet();
  const sc = new Scene();
  const COLS = 20, ROWS = 12;
  const floors = ['floor', 'floor', 'floor2', 'floor', 'floor4', 'floor', 'floor3', 'floor2', 'floor', 'floor_cracked', 'floor', 'floor'];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) sc.tile(dg, y === 3 ? 'floor_shadow' : pick(floors, x, y), x, y);
  // walls: back wall (row 0 top, rows 1-2 a 2-high face), side walls (2 columns), front wall (row 11)
  for (let x = 0; x < COLS; x++) {
    sc.tile(dg, x < 2 || x > 17 ? 'wall_top_c' : 'wall_top_b', x, 0);
    sc.tile(dg, x < 2 || x > 17 ? 'wall_top_c' : 'wall_top_t', x, 11);
  }
  for (let y = 1; y < 11; y++) {
    sc.tile(dg, 'wall_top_c', 0, y);
    sc.tile(dg, 'wall_top_r', 1, y);
    sc.tile(dg, 'wall_top_l', 18, y);
    sc.tile(dg, 'wall_top_c', 19, y);
  }
  sc.tile(dg, 'wall_inner_br', 1, 0);
  sc.tile(dg, 'wall_inner_bl', 18, 0);
  sc.tile(dg, 'wall_inner_tr', 1, 11);
  sc.tile(dg, 'wall_inner_tl', 18, 11);
  for (let i = 0; i < 16; i++) {
    const e = i === 0 ? '_l' : i === 15 ? '_r' : '';
    sc.tile(dg, i === 3 || i === 12 ? 'torch_top' : 'wall_face_top' + e, 2 + i, 1);
    const low = ['', '', '', '', '', 'wall_face_rune', '', 'door_open', '', '', 'wall_face_vein', '', '', 'wall_face_cracked', '', ''][i];
    sc.tile(dg, low || 'wall_face_base' + e, 2 + i, 2);
  }
  // steps up to the doorway
  sc.tile(dg, 'stairs_up', 9, 3);
  // the seal in the middle with veins running to it
  sc.blockAt(dg, [['seal_tl', 'seal_tr'], ['seal_bl', 'seal_br']], 9 * T, 6 * T);
  for (const x of [4, 5, 6, 7, 8]) sc.tile(dg, 'floor_vein', x, 7);
  for (const x of [11, 12]) sc.tile(dg, 'floor_vein', x, 7);
  sc.tile(dg, 'floor_vein_v', 9, 5);
  sc.tile(dg, 'floor_vein_v', 10, 8);
  sc.tile(dg, 'floor_vein_v', 10, 9);
  // pit at the right
  sc.blockAt(dg, [['pit_tl', 'pit_t', 'pit_tr'], ['pit_l', 'pit_c', 'pit_r'], ['pit_bl', 'pit_b', 'pit_br']], 14 * T, 8 * T);
  for (const x of [3, 4, 5]) sc.tile(dg, x === 4 ? 'spikes_down' : 'spikes_up', x, 10);
  sc.tile(dg, 'plate_down', 13, 5);
  // props
  const prop = (name: string | string[][], x: number, y: number, sh = 6) => {
    const rows = typeof name === 'string' ? [[name]] : name;
    sc.shadow(x + 3, y - 1, sh, 2.5);
    sc.prop(y, () => sc.blockAt(dg, rows, x - 8, y - rows.length * T));
  };
  prop([['pillar_top'], ['pillar_base']], 72, 94, 7);
  prop([['pillar_top'], ['pillar_base']], 248, 94, 7);
  prop([['pillar_broken_top'], ['pillar_broken_base']], 120, 160, 7);
  prop([['crystal_big_tl', 'crystal_big_tr'], ['crystal_big_bl', 'crystal_big_br']], 48, 88, 13);
  prop('crystal_small', 64, 92, 4);
  prop('crystal_cluster', 262, 120);
  prop('crystal_small', 274, 126, 4);
  prop('crystal_small', 210, 168, 4);
  prop('rubble', 216, 76);
  prop('rubble', 50, 150);
  const ob = objectSheet();
  sc.shadow(285, 81, 6, 2.5);
  sc.prop(82, () => sc.at(ob, 'chest_rare_closed', 272, 66));
  sc.shadow(196, 175, 5, 2);
  sc.prop(176, () => sc.at(ob, 'save_crystal', 184, 160));
  prop('brazier', 112, 104);
  prop('brazier', 208, 104);
  sc.flush();
  const glow = new Set<number>([...CR, ...TC.slice(2), ...GD.slice(2), A[4]]);
  // each light sits on its source: the two wall torches, the two braziers' flames, the seal, the big
  // crystal, the crystal cluster, the save crystal and the glowing vein and rune on the wall
  const fire: [number, number, number][] = [[8 + 5 * T, T + 6, 40], [8 + 14 * T, T + 6, 40], [112, 95, 38], [208, 95, 38]];
  const crystal: [number, number, number][] = [[160, 112, 32], [48, 72, 36], [192, 166, 24], [264, 112, 28], [8 + 12 * T, 2 * T + 8, 18], [8 + 7 * T, 2 * T + 8, 18]];
  lightPass(sc.img, [...fire, ...crystal], -0.8, glow);
  tintPass(sc.img, fire, crystal);
  return sc.rgba();
}

// ======================================================================================== town
/**
 * A town square: three houses (plaster with a terracotta roof, timber frame with slate, a stone shop
 * with an awning and a sign), a cobbled square with a fountain, a market stall, a well, lamp posts,
 * barrels, crates, planters and a bench.
 */
export function demoTown(): RGBAImage {
  const tw = townSheet();
  const ow = overworldSheet();
  const sc = new Scene();
  const COLS = 20, ROWS = 12;
  const grass = ['grass', 'grass2', 'grass', 'grass3', 'grass', 'flowers', 'grass2', 'grass'];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) sc.tile(ow, pick(grass, x, y), x, y);
  // the cobbled square (Match Corners against grass)
  paintTerrain(sc, tw, 'cobble', cellsOf([
    '                    ',
    '                    ',
    '                    ',
    '                    ',
    '  ####   ##    ###  ',
    ' ################## ',
    ' ################## ',
    '###################',
    '###################',
    ' #################  ',
    '  ##############    ',
    '  #############     ',
  ]), 0, 0, 'cobble');
  // vary the fill
  for (const [x, y, n] of [[4, 7, 'cobble2'], [12, 9, 'cobble3'], [6, 10, 'cobble_drain'], [15, 6, 'cobble2'], [10, 10, 'cobble2']] as const) sc.tile(tw, n, x, y);
  // houses: roof block (ridge, slope, eave) over a 2-row wall
  const house = (x0: number, w: number, roof: string, wall: string, roofRows = 1) => {
    for (let i = 0; i < w; i++) {
      const e = i === 0 ? '_l' : i === w - 1 ? '_r' : '';
      sc.tile(tw, `${roof}_ridge${e}`, x0 + i, 0);
      for (let k = 0; k < roofRows; k++) sc.tile(tw, `${roof}${e}`, x0 + i, 1 + k);
      sc.tile(tw, `${roof}_eave${e}`, x0 + i, 1 + roofRows);
      sc.tile(tw, `wall_${wall}_top${e}`, x0 + i, 2 + roofRows);
      sc.tile(tw, `wall_${wall}${e}`, x0 + i, 3 + roofRows);
    }
    // the house's shadow on the ground in front of it and to its right
    const bottom = (4 + roofRows) * T;
    for (let x = x0 * T; x < (x0 + w) * T + 4; x++) for (let y = bottom; y < bottom + 3; y++) if (x < (x0 + w) * T || y < bottom + 2) sc.shade(x, y, y === bottom ? 2 : 1);
    for (let y = 2 * T; y < bottom; y++) for (let x = (x0 + w) * T; x < (x0 + w) * T + 4; x++) sc.shade(x, y, x === (x0 + w) * T ? 2 : 1);
  };
  house(1, 5, 'roof_red', 'plaster');
  house(7, 5, 'roof_slate', 'timber');
  house(14, 5, 'roof_red', 'stone');
  // overlays: chimneys and dormers, doors, windows, awning, sign
  sc.tile(tw, 'chimney', 4, 1);
  sc.tile(tw, 'dormer', 9, 1);
  sc.tile(tw, 'chimney', 15, 1);
  sc.tile(tw, 'window_box', 2, 3);
  sc.tile(tw, 'window', 4, 3);
  sc.tile(tw, 'door', 3, 4);
  sc.tile(tw, 'window_box', 5, 4);
  sc.tile(tw, 'window', 8, 3);
  sc.tile(tw, 'window_lit', 10, 3);
  sc.tile(tw, 'door_open', 9, 4);
  sc.tile(tw, 'window_box', 11, 4);
  sc.tile(tw, 'awning_red_l', 15, 3);
  sc.tile(tw, 'awning_red', 16, 3);
  sc.tile(tw, 'awning_red_r', 17, 3);
  sc.tile(tw, 'door_shop', 16, 4);
  sc.tile(tw, 'window', 18, 3);
  sc.tile(tw, 'sign_item', 14, 3);
  sc.tile(tw, 'window_lit', 15, 4);
  sc.tile(tw, 'window_lit', 17, 4);
  // props, Y-sorted, each with a shadow falling to the lower right
  const prop = (sh: Sheet, rows: string[][], x: number, y: number, rx = 6, ry = 2.5) => {
    if (rx > 0) sc.shadow(x + 3, y - 1, rx, ry);
    sc.prop(y, () => sc.blockAt(sh, rows, x - (rows[0].length * T) / 2, y - rows.length * T));
  };
  prop(tw, [['fountain_tl', 'fountain_t', 'fountain_tr'], ['fountain_l', 'fountain_c', 'fountain_r'], ['fountain_bl', 'fountain_b', 'fountain_br']], 152, 148, 24, 6);
  prop(tw, [['stall_tl', 'stall_t', 'stall_tr'], ['stall_bl', 'stall_b', 'stall_br']], 264, 152, 24, 4);
  prop(tw, [['well_tl', 'well_tr'], ['well_bl', 'well_br']], 48, 140, 13, 4);
  prop(tw, [['lamp_top'], ['lamp_bottom']], 104, 100, 4, 1.5);
  prop(tw, [['lamp_top'], ['lamp_bottom']], 212, 100, 4, 1.5);
  prop(tw, [['barrel']], 232, 92, 5);
  prop(tw, [['barrel_open']], 244, 94, 5);
  prop(tw, [['crate']], 300, 96, 6);
  prop(tw, [['crate_open']], 296, 108, 6);
  prop(tw, [['planter']], 24, 94, 6);
  prop(tw, [['planter']], 136, 92, 6);
  prop(tw, [['bench_l', 'bench_r']], 200, 140, 14, 3);
  prop(ow, [['blossom_tl', 'blossom_tr'], ['blossom_bl', 'blossom_br']], 300, 30, 12, 4);
  prop(ow, [['tree_tl', 'tree_tr'], ['tree_bl', 'tree_br']], 14, 182, 12, 4);
  prop(ow, [['bush']], 296, 178, 6);
  // a picket fence along the garden on the left
  for (const [x, n] of [[0, 'fence_m'], [1, 'fence_m'], [2, 'fence_r']] as const) sc.prop(6 * T + 15, () => sc.tile(tw, n, x, 6));
  return sc.rgba();
}
