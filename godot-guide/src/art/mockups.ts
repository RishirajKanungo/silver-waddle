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
  const seg = (w - 10 - 3) / 2;
  for (let k = 0; k < 2; k++) gauge(f, x + 5 + k * (seg + 3), y + 20, Math.floor(seg), 2, Math.max(0, Math.min(1, atb - k)), '#ffc83a', '#fff2b0');
  text(f, L, String(mp[0]), x + w - 6, y + 17, '#8fe6ff', { align: 'right', shadow: null });
}
