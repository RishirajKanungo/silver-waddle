// Concept mockup screens for the art book: full 320×180 "screenshots" of Shardbound composed from the
// course's own sprite sheets (town, field, battle with the tactical menu, equipment menu, title).
// Pure TypeScript and deterministic, so the browser (art book page) and the Node exporter
// (scripts/export-artbook.ts) render identical images. Everything is drawn through a Lookup, so new
// art appears here automatically.
import type { RGBAImage, SheetDef } from './types';

export interface SheetSrc {
  def: SheetDef;
  img: RGBAImage;
}
export type Lookup = (id: string) => SheetSrc | undefined;

export const MW = 320, MH = 180;

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** An RGBA framebuffer with the handful of operations the mockups need. */
export class Frame {
  w: number;
  h: number;
  data: Uint8ClampedArray;
  constructor(w = MW, h = MH) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }
  image(): RGBAImage {
    return { w: this.w, h: this.h, data: this.data };
  }
  /** blend one pixel (a in 0..1) */
  px(x: number, y: number, c: RGB, a = 1) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const i = (y * this.w + x) * 4, d = this.data;
    if (a >= 1 || d[i + 3] === 0) {
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = a >= 1 ? 255 : Math.round(a * 255);
      return;
    }
    d[i] = d[i] + (c[0] - d[i]) * a;
    d[i + 1] = d[i + 1] + (c[1] - d[i + 1]) * a;
    d[i + 2] = d[i + 2] + (c[2] - d[i + 2]) * a;
    d[i + 3] = Math.max(d[i + 3], Math.round(a * 255));
  }
  rect(x: number, y: number, w: number, h: number, color: string, a = 1) {
    const c = hex(color);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a);
  }
  fill(color: string) {
    this.rect(0, 0, this.w, this.h, color);
  }
  /** vertical gradient between two colours */
  vgrad(x: number, y: number, w: number, h: number, top: string, bottom: string, a = 1) {
    const t = hex(top), b = hex(bottom);
    for (let j = 0; j < h; j++) {
      const k = h > 1 ? j / (h - 1) : 0;
      const c: RGB = [t[0] + (b[0] - t[0]) * k, t[1] + (b[1] - t[1]) * k, t[2] + (b[2] - t[2]) * k];
      for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a);
    }
  }
  /** copy a rectangle of an RGBA image (alpha-tested, optional flip, tint and opacity) */
  blit(src: RGBAImage, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, o: { flip?: boolean; tint?: string; alpha?: number } = {}) {
    const tint = o.tint ? hex(o.tint) : null;
    const al = o.alpha ?? 1;
    for (let j = 0; j < sh; j++)
      for (let i = 0; i < sw; i++) {
        const x = sx + (o.flip ? sw - 1 - i : i), y = sy + j;
        if (x < 0 || y < 0 || x >= src.w || y >= src.h) continue;
        const k = (y * src.w + x) * 4;
        const a = src.data[k + 3] / 255;
        if (a < 0.5) continue;
        this.px(dx + i, dy + j, tint ?? [src.data[k], src.data[k + 1], src.data[k + 2]], al);
      }
  }
  /** whole image */
  put(src: RGBAImage, dx: number, dy: number, o: { alpha?: number } = {}) {
    this.blit(src, 0, 0, src.w, src.h, dx, dy, o);
  }
  /** darken everything (for overlays) */
  dim(a: number, color = '#0a0c1e') {
    this.rect(0, 0, this.w, this.h, color, a);
  }
}

// ------------------------------------------------------------------------------------------ sprites
export function frameOf(L: Lookup, id: string, frame: number) {
  const s = L(id);
  if (!s) return null;
  const { def } = s;
  return { img: s.img, sx: (frame % def.cols) * def.frameW, sy: Math.floor(frame / def.cols) * def.frameH, w: def.frameW, h: def.frameH, def };
}

/** draw a sheet frame; with anchored, (x, y) is the sprite's origin (feet) */
export function sprite(f: Frame, L: Lookup, id: string, frame: number, x: number, y: number, o: { anchored?: boolean; flip?: boolean; tint?: string; alpha?: number } = {}) {
  const r = frameOf(L, id, frame);
  if (!r) return;
  let dx = x, dy = y;
  if (o.anchored && r.def.origin) {
    dx -= o.flip ? r.w - r.def.origin[0] : r.def.origin[0];
    dy -= r.def.origin[1];
  }
  f.blit(r.img, r.sx, r.sy, r.w, r.h, Math.round(dx), Math.round(dy), o);
}

/** first frame of an animation (or a later one with k) */
export function animAt(L: Lookup, id: string, anim: string, k = 0) {
  const a = L(id)?.def.anims?.[anim];
  if (!a || !a.frames.length) return 0;
  return a.frames[k % a.frames.length];
}

export function tile(L: Lookup, id: string, name: string) {
  return L(id)?.def.tiles?.[name];
}

/** an elliptical soft shadow on the ground */
export function shadow(f: Frame, x: number, y: number, rx = 7, ry = 2.5, a = 0.35) {
  for (let j = -Math.ceil(ry); j <= Math.ceil(ry); j++)
    for (let i = -Math.ceil(rx); i <= Math.ceil(rx); i++) {
      const d = (i * i) / (rx * rx) + (j * j) / (ry * ry);
      if (d <= 1) f.px(x + i, y + j, [10, 8, 30], a * (d < 0.5 ? 1 : 0.7));
    }
}

// --------------------------------------------------------------------------------------------- text
/** Pixel text with the course font, a 1 px drop shadow, and the given colour. Returns the width. */
export function text(f: Frame, L: Lookup, s: string, x: number, y: number, color = '#ffffff', o: { shadow?: string | null; align?: 'left' | 'center' | 'right' } = {}) {
  const font = L('font_pixel');
  const cw = font?.def.frameW ?? 6;
  const width = s.length * cw;
  let cx = o.align === 'center' ? x - Math.floor(width / 2) : o.align === 'right' ? x - width : x;
  if (!font || !font.def.tiles) return width;
  const sh = o.shadow === undefined ? '#10102a' : o.shadow;
  for (const ch of s) {
    const idx = font.def.tiles[ch];
    if (idx !== undefined) {
      if (sh) sprite(f, L, 'font_pixel', idx, cx + 1, y + 1, { tint: sh });
      sprite(f, L, 'font_pixel', idx, cx, y, { tint: color });
    }
    cx += cw;
  }
  return width;
}

// ------------------------------------------------------------------------------------------ windows
/** JRPG window: the ui_panel nine-slice if present (8 px margins), else a drawn blue gradient window. */
export function windowBox(f: Frame, L: Lookup, x: number, y: number, w: number, h: number) {
  const p = L('ui_panel');
  if (p && p.def.frameW === 24) {
    const m = 8, S = 24;
    const parts: [number, number, number, number, number, number, number, number][] = [];
    // corners
    parts.push([0, 0, m, m, x, y, m, m], [S - m, 0, m, m, x + w - m, y, m, m], [0, S - m, m, m, x, y + h - m, m, m], [S - m, S - m, m, m, x + w - m, y + h - m, m, m]);
    for (const [sx, sy, sw, sh, dx, dy] of parts) f.blit(p.img, sx, sy, sw, sh, dx, dy);
    // edges and centre, tiled
    for (let dx = x + m; dx < x + w - m; dx += m) {
      const cw = Math.min(m, x + w - m - dx);
      f.blit(p.img, m, 0, cw, m, dx, y);
      f.blit(p.img, m, S - m, cw, m, dx, y + h - m);
    }
    for (let dy = y + m; dy < y + h - m; dy += m) {
      const ch = Math.min(m, y + h - m - dy);
      f.blit(p.img, 0, m, m, ch, x, dy);
      f.blit(p.img, S - m, m, m, ch, x + w - m, dy);
    }
    // centre: stretch the panel's centre column vertically so its gradient survives
    for (let j = 0; j < h - 2 * m; j++) {
      const sy = m + Math.floor((j / Math.max(1, h - 2 * m)) * m);
      for (let dx = x + m; dx < x + w - m; dx += m) f.blit(p.img, m, sy, Math.min(m, x + w - m - dx), 1, dx, y + m + j);
    }
    return;
  }
  f.vgrad(x + 1, y + 1, w - 2, h - 2, '#2c4aa8', '#101a52');
  f.rect(x + 1, y, w - 2, 1, '#e8ecf8');
  f.rect(x + 1, y + h - 1, w - 2, 1, '#a8b0cc');
  f.rect(x, y + 1, 1, h - 2, '#e8ecf8');
  f.rect(x + w - 1, y + 1, 1, h - 2, '#a8b0cc');
}

/** a JRPG gauge: dark trough, bright fill, 1 px highlight */
export function gauge(f: Frame, x: number, y: number, w: number, h: number, frac: number, fill: string, light: string) {
  f.rect(x - 1, y - 1, w + 2, h + 2, '#0a0c1e');
  f.rect(x, y, w, h, '#262a44');
  const fw = Math.round(w * Math.max(0, Math.min(1, frac)));
  f.rect(x, y, fw, h, fill);
  f.rect(x, y, fw, 1, light);
}

/** the pointing-hand cursor (ui_cursor), pointing right at (x, y) */
export function cursor(f: Frame, L: Lookup, x: number, y: number) {
  const c = L('ui_cursor');
  if (c) sprite(f, L, 'ui_cursor', 0, x - c.def.frameW, y - Math.floor(c.def.frameH / 2));
  else f.rect(x - 6, y - 2, 5, 4, '#ffffff');
}

/** a party member's battle HUD panel */
export function partyPanel(f: Frame, L: Lookup, x: number, y: number, w: number, name: string, hp: [number, number], mp: [number, number], atb: number, active = false) {
  windowBox(f, L, x, y, w, 28);
  text(f, L, (active ? '>' : '') + name, x + 5, y + 4, active ? '#ffe680' : '#ffffff');
  text(f, L, String(hp[0]), x + w - 6, y + 4, '#ffffff', { align: 'right' });
  const hpFrac = hp[0] / hp[1];
  gauge(f, x + 5, y + 14, w - 10, 2, hpFrac, hpFrac > 0.5 ? '#3ec46a' : hpFrac > 0.25 ? '#e8c43a' : '#e0483a', '#bff5c8');
  // two ATB segments on the left, MP on the right
  const seg = Math.floor((w - 10 - 30 - 3) / 2);
  for (let k = 0; k < 2; k++) gauge(f, x + 5 + k * (seg + 3), y + 21, seg, 2, Math.max(0, Math.min(1, atb - k)), '#ffc83a', '#fff2b0');
  text(f, L, String(mp[0]), x + w - 6, y + 18, '#8fe6ff', { align: 'right' });
}

// ------------------------------------------------------------------------------------------- scenes
/** A background: a 320×180 (or larger, cropped at ox, oy) image, or a flat colour while the world art is missing. */
export function background(f: Frame, bg: RGBAImage | undefined, ox = 0, oy = 0, fallback = '#3e6b3a') {
  if (bg) f.blit(bg, ox, oy, Math.min(MW, bg.w - ox), Math.min(MH, bg.h - oy), 0, 0);
  else f.fill(fallback);
}

/** a character standing at its feet (x, y) with a ground shadow */
function actor(f: Frame, L: Lookup, id: string, anim: string, x: number, y: number, o: { k?: number; flip?: boolean; shadowR?: number } = {}) {
  shadow(f, x, y, o.shadowR ?? 7);
  sprite(f, L, id, animAt(L, id, anim, o.k ?? 0), x, y, { anchored: true, flip: o.flip });
}

/** Title screen: logo over a dimmed world, the three heroes' concept sprites, "Press start". */
export function mockTitle(L: Lookup, bg?: RGBAImage): RGBAImage {
  const f = new Frame();
  background(f, bg, 0, 0, '#1c2448');
  f.vgrad(0, 0, MW, MH, '#0a0c24', '#2a1c48', 0.55);
  const logo = L('logo_shardbound');
  if (logo) f.put(logo.img, Math.round((MW - logo.img.w) / 2), 10);
  else text(f, L, 'SHARDBOUND', MW / 2, 30, '#ffd650', { align: 'center' });
  const heroes = ['art_lyra', 'art_kai', 'art_bram'];
  heroes.forEach((id, i) => {
    const s = L(id);
    if (!s) return;
    const x = 160 + (i - 1) * 84 - s.img.w / 2, y = MH - s.img.h + (i === 1 ? 4 : 10);
    shadow(f, Math.round(x + s.img.w / 2), MH - 2, 18, 4, 0.4);
    f.put(s.img, Math.round(x), Math.round(y));
  });
  text(f, L, 'PRESS START', MW / 2, 62, '#ffffff', { align: 'center' });
  return f.image();
}

/** Town: the party meets Elder Maren; a dialogue window with her portrait. */
export function mockTownDialogue(L: Lookup, bg?: RGBAImage): RGBAImage {
  const f = new Frame();
  background(f, bg, 0, 0, '#5a8a4a');
  actor(f, L, 'villager', 'idle_down', 160, 84);
  actor(f, L, 'villager2', 'idle_side', 230, 96, { flip: true });
  actor(f, L, 'hero', 'idle_up', 160, 110);
  actor(f, L, 'mage', 'idle_up', 138, 116);
  actor(f, L, 'guard', 'idle_up', 184, 118);
  // dialogue window with the full 48×48 portrait
  const bx = 6, by = 124, bw = MW - 12, bh = 52;
  windowBox(f, L, bx, by, bw, bh);
  const p = L('portrait_elder');
  if (p) {
    f.rect(bx + 5, by + 2, 48, 48, '#0e1438', 0.5);
    sprite(f, L, 'portrait_elder', 1, bx + 5, by + 2);
  }
  text(f, L, 'Elder Maren', bx + 60, by + 7, '#ffd650');
  text(f, L, 'The shard in the old well has woken.', bx + 60, by + 19, '#ffffff');
  text(f, L, 'If the ruin golem stirs, Brightwater', bx + 60, by + 29, '#ffffff');
  text(f, L, 'will not last the night.', bx + 60, by + 39, '#ffffff');
  cursor(f, L, bx + bw - 6, by + bh - 7);
  return f.image();
}

/** Field: Kai mid-jump between cliff levels, the party following, a slime ahead; small HUD. */
export function mockField(L: Lookup, bg?: RGBAImage): RGBAImage {
  const f = new Frame();
  background(f, bg, 0, 0, '#4f8f40');
  actor(f, L, 'slime', 'idle', 236, 118, { shadowR: 6 });
  actor(f, L, 'slime', 'hop', 262, 136, { k: 1, shadowR: 6 });
  actor(f, L, 'bat', 'fly', 214, 62, { k: 1, shadowR: 4 });
  // Kai jumping: shadow on the ground, sprite raised by z
  shadow(f, 150, 120, 6, 2, 0.4);
  sprite(f, L, 'hero', animAt(L, 'hero', 'jump_side', 0), 150, 104, { anchored: true });
  actor(f, L, 'mage', 'walk_side', 112, 126, { k: 1 });
  actor(f, L, 'guard', 'walk_side', 88, 132, { k: 2 });
  // compact field HUD
  windowBox(f, L, 4, 4, 96, 40);
  text(f, L, 'Kai', 10, 9, '#ffffff');
  gauge(f, 40, 12, 54, 2, 0.86, '#3ec46a', '#bff5c8');
  text(f, L, 'Lyra', 10, 19, '#ffffff');
  gauge(f, 40, 22, 54, 2, 1, '#3ec46a', '#bff5c8');
  text(f, L, 'Bram', 10, 29, '#ffffff');
  gauge(f, 40, 32, 54, 2, 0.64, '#3ec46a', '#bff5c8');
  windowBox(f, L, MW - 74, 4, 70, 16);
  const coin = tile(L, 'icons', 'coin');
  if (coin !== undefined) sprite(f, L, 'icons', coin, MW - 72, 4);
  text(f, L, '1,250 G', MW - 8, 8, '#ffd650', { align: 'right' });
  return f.image();
}

/** Battle in tactical mode against the ruin golem: slowed time, the ability menu, stagger, party HUD. */
export function mockBattle(L: Lookup, bg?: RGBAImage): RGBAImage {
  const f = new Frame();
  background(f, bg, 0, 0, '#2a2440');
  // boss and party
  actor(f, L, 'golem', 'stagger', 222, 104, { shadowR: 18 });
  actor(f, L, 'hero', 'attack_side', 178, 112, { k: 1 });
  actor(f, L, 'mage', 'cast', 116, 98, { k: 1 });
  actor(f, L, 'guard', 'guard', 134, 128);
  // effects: a fire spell landing and a hit spark
  sprite(f, L, 'fx_fireball', animAt(L, 'fx_fireball', 'play', 3), 230, 50);
  sprite(f, L, 'fx_hit', animAt(L, 'fx_hit', 'play', 1), 186, 78);
  sprite(f, L, 'fx_stagger', animAt(L, 'fx_stagger', 'play', 2), 208, 36);
  // tactical mode: time slowed, the world tinted
  f.rect(0, 0, MW, MH, '#1a2a6a', 0.16);
  text(f, L, '1,962', 214, 52, '#ffd650', { align: 'center' });
  // enemy bar with stagger
  windowBox(f, L, 150, 4, 166, 26);
  text(f, L, 'Ruin Golem', 156, 8, '#ffffff');
  text(f, L, 'STAGGERED 210%', 310, 8, '#ffd650', { align: 'right' });
  gauge(f, 156, 19, 154, 2, 0.58, '#3ec46a', '#bff5c8');
  gauge(f, 156, 24, 154, 2, 1, '#e65a48', '#ffd650');
  // tactical banner
  windowBox(f, L, 4, 4, 94, 16);
  text(f, L, 'TACTICAL  x0.1', 9, 8, '#8fe6ff');
  // ability menu
  windowBox(f, L, 4, 92, 116, 54);
  text(f, L, 'Kai', 10, 96, '#ffd650');
  const rows: [string, string][] = [['Braver', '1'], ['Focused Thrust', '1'], ['Fire', '1'], ['Potion', 'x4']];
  rows.forEach(([name, cost], i) => {
    text(f, L, name, 18, 107 + i * 9, i === 0 ? '#ffffff' : '#c8d2e6');
    text(f, L, cost, 114, 107 + i * 9, '#ffd650', { align: 'right' });
  });
  cursor(f, L, 17, 110);
  // party HUD
  partyPanel(f, L, 4, 150, 102, 'Kai', [812, 999], [42, 60], 1.6, true);
  partyPanel(f, L, 109, 150, 102, 'Lyra', [640, 720], [118, 150], 0.7);
  partyPanel(f, L, 214, 150, 102, 'Bram', [1260, 1400], [24, 40], 2);
  return f.image();
}

/** Main menu, equipment screen: portrait, gear slots with icons, shard sockets, stats with the change preview. */
export function mockEquip(L: Lookup): RGBAImage {
  const f = new Frame();
  f.vgrad(0, 0, MW, MH, '#0e1438', '#1c1040');
  windowBox(f, L, 4, 4, 112, 172);
  windowBox(f, L, 120, 4, 196, 92);
  windowBox(f, L, 120, 100, 196, 76);
  // left: the party list with portraits
  const party: [string, string, number, number][] = [['portrait_kai', 'Kai', 0.81, 0.7], ['portrait_lyra', 'Lyra', 0.89, 0.79], ['portrait_bram', 'Bram', 0.9, 0.6]];
  party.forEach(([pid, name, hp, mp], i) => {
    const y = 10 + i * 56;
    if (L(pid)) sprite(f, L, pid, 0, 8, y);
    text(f, L, name, 58, y + 4, i === 0 ? '#ffd650' : '#ffffff');
    text(f, L, 'Lv 24', 58, y + 14, '#c8d2e6');
    gauge(f, 58, y + 26, 50, 2, hp, '#3ec46a', '#bff5c8');
    gauge(f, 58, y + 32, 50, 2, mp, '#66e6d8', '#d4fff2');
  });
  cursor(f, L, 8, 30);
  // right top: equipment slots
  text(f, L, 'EQUIP', 126, 8, '#8fe6ff');
  const gear: [string, string, string][] = [['sword', 'Weapon', 'Riftbreaker'], ['armor', 'Armour', 'Ranger Coat'], ['ring', 'Accessory', 'Ember Band']];
  gear.forEach(([icon, slot, name], i) => {
    const y = 20 + i * 18;
    const t = tile(L, 'icons', icon);
    if (t !== undefined) sprite(f, L, 'icons', t, 126, y);
    text(f, L, slot, 146, y + 4, '#c8d2e6');
    text(f, L, name, 212, y + 4, '#ffffff');
  });
  // shard sockets (linked pairs)
  text(f, L, 'SHARDS', 126, 76, '#8fe6ff');
  const shards = ['shard_fire', 'shard_heal', 'shard_ice', 'gear_slot'];
  shards.forEach((s, i) => {
    const x = 170 + i * 22 + (i >= 2 ? 6 : 0);
    const t = tile(L, 'icons', s);
    if (t !== undefined) sprite(f, L, 'icons', t, x, 72);
    if (i % 2 === 0) f.rect(x + 16, 79, 6, 2, '#ffd650');
  });
  // right bottom: stats with the preview of a change
  text(f, L, 'STATUS', 126, 104, '#8fe6ff');
  const stats: [string, number, number][] = [['Attack', 142, 158], ['Magic', 64, 64], ['Defence', 88, 81], ['Spirit', 52, 60], ['Speed', 71, 71]];
  stats.forEach(([name, now, next], i) => {
    const y = 116 + i * 11;
    text(f, L, name, 128, y, '#c8d2e6');
    text(f, L, String(now), 228, y, '#ffffff', { align: 'right' });
    text(f, L, '>', 240, y, '#76829e');
    text(f, L, String(next), 278, y, next > now ? '#8ff0a0' : next < now ? '#ff8a7a' : '#ffffff', { align: 'right' });
  });
  const art = L('art_kai');
  if (art) f.put(art.img, 316 - art.img.w + 6, 176 - art.img.h, { alpha: 0.35 });
  return f.image();
}

export const MOCKUPS: { id: string; title: string; caption: string; needs: string }[] = [
  { id: 'title', title: 'Title screen', caption: 'The logo over the world at dusk, with the three heroes in their concept poses.', needs: 'field' },
  { id: 'town', title: 'Brightwater, the starting town', caption: 'Exploration and dialogue: the party meets Elder Maren; the dialogue window shows her portrait and a typed line.', needs: 'town' },
  { id: 'field', title: 'The cliffs above town', caption: 'Top-down movement with real height: Kai jumps between cliff levels (sprite raised, shadow on the ground) while the party follows.', needs: 'field' },
  { id: 'battle', title: 'Boss battle, tactical mode', caption: 'The ruin golem is staggered at 210%. Time runs at 0.1×, Lyra’s Fire lands, and Kai picks Braver from the ability menu; the party HUD shows HP, MP and two ATB segments each.', needs: 'dungeon' },
  { id: 'equip', title: 'Equipment and shards', caption: 'The main menu: party portraits, gear slots, linked shard sockets and the stat change preview.', needs: '' },
];
