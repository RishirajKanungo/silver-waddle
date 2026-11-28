// Pixel vignettes for lesson banners, the lesson-clear panel and the course map, drawn from the course's
// own sprite sheets. Each scene is a pure function of time, so it loops forever without state and the
// reduced-motion still frame is just one call. Backgrounds are cached per size; sprites are blits.
import { SHEETS, drawFrame, animFrame, animLength } from '../../art';
import { text } from '../../viz/game/draw';
import type { Scene } from './Stage';

type Ctx = CanvasRenderingContext2D;

// ------------------------------------------------------------------------------------- helpers
const INK = '#120d1c';
const tileIdx = (sheet: string, name: string) => SHEETS[sheet]?.tiles?.[name];
const has = (sheet: string) => !!SHEETS[sheet];

function tile(ctx: Ctx, sheet: string, name: string, x: number, y: number) {
  const i = tileIdx(sheet, name);
  if (i !== undefined) drawFrame(ctx, sheet, i, x, y);
}

function rnd(x: number, y: number, seed = 0) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Background period: field backgrounds repeat every P pixels so camera scenes can scroll them. */
const P = 256;
const bgCache = new Map<string, HTMLCanvasElement>();
function bg(kind: string, H: number, paint: (c: Ctx, w: number, h: number) => void) {
  const key = kind + ':' + H;
  let c = bgCache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = P;
    c.height = H;
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    paint(g, P, H);
    bgCache.set(key, c);
  }
  return c;
}
function blitBg(ctx: Ctx, c: HTMLCanvasElement, W: number, offset = 0) {
  const o = ((Math.round(offset) % P) + P) % P;
  for (let x = -o; x < W; x += P) ctx.drawImage(c, x, 0);
}

function grassAt(c: Ctx, x: number, y: number, seed: number) {
  const r = rnd(x, y, seed);
  tile(c, 'tiles_overworld', r < 0.6 ? 'grass' : r < 0.85 ? 'grass2' : 'grass3', x * 16, y * 16);
}

/** Meadow: trees along the top, flowers in the grass, an optional dirt path for the feet. */
function field(path: boolean): (H: number) => HTMLCanvasElement {
  return (H) =>
    bg('field' + (path ? 'P' : ''), H, (c, w, h) => {
      const rows = Math.ceil(h / 16);
      for (let y = 0; y < rows; y++) for (let x = 0; x < w / 16; x++) grassAt(c, x, y, 7);
      if (path) for (let x = 0; x < w / 16; x++) {
        tile(c, 'tiles_overworld', 'path_t', x * 16, h - 32);
        tile(c, 'tiles_overworld', 'path_b', x * 16, h - 16);
      }
      for (let x = 0; x < w / 16; x++) {
        const r = rnd(x, 1, 3);
        const name = r < 0.12 ? 'flowers' : r < 0.2 ? 'flowers2' : r < 0.26 ? 'pebbles' : r < 0.32 ? 'tall_grass' : '';
        if (name) tile(c, 'tiles_overworld', name, x * 16, 16);
      }
      // a few trees and bushes at the top edge (cut by the frame, as if the meadow continues)
      for (const tx of [1, 6, 11, 14]) {
        tile(c, 'tiles_overworld', 'tree_tl', tx * 16, -14);
        tile(c, 'tiles_overworld', 'tree_tr', tx * 16 + 16, -14);
        tile(c, 'tiles_overworld', 'tree_bl', tx * 16, 2);
        tile(c, 'tiles_overworld', 'tree_br', tx * 16 + 16, 2);
      }
      for (const bx of [4, 9]) tile(c, 'tiles_overworld', 'bush', bx * 16, 4);
    });
}
const FIELD = field(false);
const PATH = field(true);

/** Dungeon: wall top and face with the floor below. Torches are drawn per frame. */
function dungeon(H: number) {
  return bg('dungeon', H, (c, w, h) => {
    for (let x = 0; x < w / 16; x++) {
      tile(c, 'tiles_dungeon', 'wall_top_b', x * 16, 0);
      tile(c, 'tiles_dungeon', 'wall_face', x * 16, 16);
      for (let y = 2; y < Math.ceil(h / 16); y++) {
        const r = rnd(x, y, 11);
        tile(c, 'tiles_dungeon', r < 0.55 ? 'floor' : r < 0.78 ? 'floor2' : r < 0.95 ? 'floor3' : 'floor_cracked', x * 16, y * 16);
      }
    }
    // ambient occlusion under the wall
    c.fillStyle = 'rgba(18,13,28,0.28)';
    c.fillRect(0, 32, w, 2);
    c.fillStyle = 'rgba(18,13,28,0.14)';
    c.fillRect(0, 34, w, 2);
  });
}
function torches(ctx: Ctx, t: number, W: number, every = 96) {
  const f = Math.floor(t * 6) % 2 ? 'torch_f2' : 'torch';
  for (let x = 40; x < W; x += every) tile(ctx, 'tiles_dungeon', f, x, 16);
}

function shadow(ctx: Ctx, x: number, y: number, rx = 6) {
  ctx.fillStyle = 'rgba(18,13,28,0.3)';
  ctx.fillRect(Math.round(x - rx + 1), Math.round(y - 1), rx * 2 - 2, 3);
  ctx.fillRect(Math.round(x - rx), Math.round(y), rx * 2, 1);
}

interface ActorOpts {
  flip?: boolean;
  alpha?: number;
  flash?: number;
  lift?: number;
  noShadow?: boolean;
}
/** A sprite at its feet position. `at` is the animation time. */
function actor(ctx: Ctx, id: string, anim: string, at: number, x: number, y: number, o: ActorOpts = {}) {
  if (!o.noShadow) shadow(ctx, x, y, id === 'golem' ? 14 : id === 'slime' || id === 'bat' ? 4 : 6);
  drawFrame(ctx, id, animFrame(id, anim, at), x, y - (o.lift ?? 0), { anchored: true, flipH: o.flip, alpha: o.alpha, flash: o.flash });
}

/** A one-shot effect started at t0 (nothing before or after it). */
function fx(ctx: Ctx, id: string, t0: number, t: number, x: number, y: number, flip = false) {
  const dt = t - t0;
  if (dt < 0 || dt >= animLength(id, 'play')) return;
  drawFrame(ctx, id, animFrame(id, 'play', dt), x, y, { anchored: true, flipH: flip });
}

function label(ctx: Ctx, s: string, x: number, y: number, color = '#f4f8ff', align: CanvasTextAlign = 'center') {
  text(ctx, s, x + 1, y + 1, INK, align);
  text(ctx, s, x, y, color, align);
}

/** A classic JRPG window: navy gradient, silver border, dark outer line. */
export function jrpgWindow(ctx: Ctx, x: number, y: number, w: number, h: number) {
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = INK;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = '#c8d2e6';
  ctx.fillRect(x + 2, y + 1, w - 4, h - 2);
  ctx.fillRect(x + 1, y + 2, w - 2, h - 4);
  const g = ctx.createLinearGradient(0, y + 2, 0, y + h - 2);
  g.addColorStop(0, '#36519a');
  g.addColorStop(1, '#141833');
  ctx.fillStyle = g;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
}

function px(ctx: Ctx, x: number, y: number, c: string, w = 1, h = 1) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}
function sparkle(ctx: Ctx, x: number, y: number, k: number, c = '#fff6b4') {
  px(ctx, x, y, c);
  if (k > 0) {
    px(ctx, x - k, y, c, k, 1);
    px(ctx, x + 1, y, c, k, 1);
    px(ctx, x, y - k, c, 1, k);
    px(ctx, x, y + 1, c, 1, k);
  }
}
/** A 1 px line, pixel by pixel. */
function pline(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, c: string) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) px(ctx, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
}
function arrow(ctx: Ctx, x0: number, y0: number, dx: number, dy: number, c: string) {
  const x1 = x0 + dx, y1 = y0 + dy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  for (const [ox, oy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) pline(ctx, x0 + ox, y0 + oy, x1 + ox, y1 + oy, INK);
  pline(ctx, x0, y0, x1, y1, c);
  for (const s of [-1, 1]) pline(ctx, x1, y1, x1 - ux * 4 + s * uy * 3, y1 - uy * 4 - s * ux * 3, c);
}
function glow(ctx: Ctx, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', String(a)));
  g.addColorStop(1, color.replace('A', '0'));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
const ping = (t: number, period: number) => {
  const u = (t % period) / period;
  return u < 0.5 ? u * 2 : 2 - u * 2;
};

// ------------------------------------------------------------------------------------- scenes
/** Kai walks along the path; dust puffs at his heels. */
const walk: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  actor(ctx, 'slime', 'idle', t, W * 0.82, 30);
  const span = W + 48;
  const xAt = (tt: number) => ((tt * 38) % span) - 24;
  for (let k = 1; k >= 0; k--) {
    const t0 = Math.floor(t / 0.45) * 0.45 - k * 0.45;
    fx(ctx, 'fx_dust', t0, t, xAt(t0) - 6, H - 15);
  }
  actor(ctx, 'hero', 'walk_side', t, xAt(t), H - 12);
};

/** The camera follows Kai: the meadow scrolls past, a camera frame eases after him. */
const camera: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W, t * 30);
  const x = Math.round(W * 0.45 + Math.sin(t * 0.9) * 10);
  actor(ctx, 'hero', 'walk_side', t, x, H - 12);
  // camera brackets, lagging behind like a smoothed Camera2D
  const cx = Math.round(W * 0.45 + Math.sin((t - 0.35) * 0.9) * 10);
  const bw = 40, bh = 34, x0 = cx - bw / 2, y0 = H - 12 - bh + 4;
  const c = '#fff6b4';
  for (const [ax, ay, sx, sy] of [[x0, y0, 1, 1], [x0 + bw, y0, -1, 1], [x0, y0 + bh, 1, -1], [x0 + bw, y0 + bh, -1, -1]]) {
    px(ctx, ax - (sx < 0 ? 1 : 0), ay - (sy < 0 ? 1 : 0), c, 5 * 1, 1);
    px(ctx, ax - (sx < 0 ? 5 : 0), ay - (sy < 0 ? 1 : 0), c, 5, 1);
    px(ctx, ax - (sx < 0 ? 1 : 0), ay - (sy < 0 ? 5 : 0), c, 1, 5);
  }
};

/** Kai hops over rocks; optional dotted arc shows the parabola. */
const jump = (dots: boolean): Scene => (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  const span = W + 48, gap = 72;
  const x = ((t * 40) % span) - 24;
  const rocks: number[] = [];
  for (let r = 36; r < W + 24; r += gap) rocks.push(r);
  for (const r of rocks) tile(ctx, 'tiles_overworld', 'rock', r - 8, H - 24);
  let lift = 0, anim = 'walk_side', at = t;
  for (const r of rocks) {
    const u = (x - (r - 20)) / 36;
    if (u >= 0 && u <= 1) {
      lift = Math.sin(Math.PI * u) * 16;
      anim = 'jump_side';
      at = u < 0.5 ? 0 : 0.99 / (SHEETS.hero?.anims?.jump_side?.fps ?? 8);
      if (dots) for (let k = 0; k <= 12; k++) {
        const v = k / 12;
        if (k % 2 === 0) px(ctx, r - 20 + v * 36, H - 12 - 14 - Math.sin(Math.PI * v) * 16, '#fff6b4');
      }
    }
  }
  shadow(ctx, x, H - 12, lift > 6 ? 4 : 6);
  actor(ctx, 'hero', anim, at, x, H - 12, { lift, noShadow: true });
};

/** Kai slashes; the target flashes, is knocked back and shows a damage number. */
const slash = (target: 'skeleton' | 'slime', place: 'dungeon' | 'field'): Scene => (ctx, t, W, H) => {
  const period = 1.8, p = t % period, n = Math.floor(t / period);
  const shake = p > 0.2 && p < 0.28 ? 1 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  if (place === 'dungeon') {
    blitBg(ctx, dungeon(H), W);
    torches(ctx, t, W);
  } else blitBg(ctx, PATH(H), W);
  const cx = Math.round(W / 2), fy = H - 10;
  const hit = p >= 0.2 && p < 0.55;
  const knock = hit ? 2 : 0;
  if (target === 'skeleton') actor(ctx, 'skeleton', hit ? 'hurt' : 'idle', hit ? 0 : t, cx + 16 + knock, fy, { flip: true, flash: p < 0.3 && hit ? 0.8 : 0 });
  else actor(ctx, 'slime', hit ? 'hurt' : 'idle', hit ? 0 : t, cx + 14 + knock, fy, { flash: p < 0.3 && hit ? 0.8 : 0 });
  actor(ctx, 'hero', p < 0.5 ? 'attack_side' : 'idle_side', p < 0.5 ? p : t, cx - 12, fy);
  fx(ctx, 'fx_slash', n * period + 0.1, t, cx + 6, fy - 12);
  fx(ctx, 'fx_hit', n * period + 0.2, t, cx + 14, fy - 12);
  if (p > 0.2 && p < 1.3) {
    const crit = n % 3 === 2;
    const v = target === 'skeleton' ? (crit ? 48 : 24) : [18, 21, 17, 42][n % 4];
    const rise = Math.min(1, (p - 0.2) / 0.3) * 10;
    label(ctx, String(v), cx + 18, fy - 26 - rise, crit || v > 30 ? '#ffd650' : '#f4f8ff');
  }
  ctx.restore();
};

/** A slime hops in, a bat circles; an alert mark when the slime spots Kai. */
const ai: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  const kx = W * 0.26, fy = H - 12;
  const u = ping(t, 6);
  const sx = W * 0.86 - u * (W * 0.86 - kx - 30);
  actor(ctx, 'hero', 'idle_side', t, kx, fy);
  actor(ctx, 'slime', 'hop', t, sx, fy + 1, { flip: true });
  if (sx - kx < 60) {
    jrpgWindow(ctx, sx - 4, fy - 30, 9, 11);
    label(ctx, '!', sx + 1, fy - 21, '#ffd650');
  }
  const bx = W * 0.55 + Math.sin(t * 0.8) * W * 0.3, by = 14 + Math.sin(t * 3) * 4;
  actor(ctx, 'bat', 'fly', t, bx, by, { flip: Math.cos(t * 0.8) < 0, noShadow: true });
  shadow(ctx, bx, 40, 3);
};

/** ATB battle: three party members fill their gauges and act on the golem in turn. */
const battle: Scene = (ctx, t, W, H) => {
  blitBg(ctx, dungeon(H), W);
  torches(ctx, t, W, 120);
  const gx = Math.round(W * 0.27), gy = H - 4;
  const party = [
    { id: 'hero', x: W * 0.6, y: H - 8, period: 3.0, off: 0.4, kind: 'slash' },
    { id: 'mage', x: W * 0.74, y: H - 16, period: 3.6, off: 1.9, kind: 'cast' },
    { id: 'guard', x: W * 0.86, y: H - 6, period: 4.2, off: 3.1, kind: 'bash' },
  ];
  let flash = 0;
  const later: (() => void)[] = [];
  for (const m of party) {
    const q = (t + m.off) % m.period, act = m.period - 0.9, n = Math.floor((t + m.off) / m.period);
    const acting = q >= act;
    const a = q - act;
    const tBase = t - a; // when the action started
    let anim = 'idle_side', at = t, dx = 0;
    if (acting) {
      if (m.kind === 'cast') {
        anim = 'cast';
        at = Math.min(a, 0.35);
        const f = Math.min(1, Math.max(0, (a - 0.15) / 0.4));
        if (a > 0.15 && a < 0.55) {
          const fxp = m.x - 14 - f * (m.x - 14 - gx - 8);
          later.push(() => {
            glow(ctx, fxp, m.y - 16, 12, 'rgba(255,194,126,A)', 0.5);
            drawFrame(ctx, 'fx_fireball', animFrame('fx_fireball', 'play', a), fxp, m.y - 16, { anchored: true, flipH: true });
          });
        }
        later.push(() => fx(ctx, 'fx_explosion', tBase + 0.55, t, gx + 4, gy - 22));
        if (a > 0.55 && a < 0.8) flash = 1;
      } else {
        anim = 'attack_side';
        at = a * 1.2;
        dx = a < 0.6 ? -Math.min(1, a / 0.15) * (m.x - gx - 30) : -(m.x - gx - 30) * Math.max(0, 1 - (a - 0.6) / 0.25);
        later.push(() => fx(ctx, m.kind === 'slash' ? 'fx_slash' : 'fx_hit', tBase + 0.2, t, gx + 12, gy - 20, true));
        if (a > 0.2 && a < 0.4) flash = 1;
      }
    }
    void n;
    const x = m.x + dx;
    actor(ctx, m.id, anim, at, x, m.y, { flip: true });
    // ATB gauge over the head
    const fill = acting ? 1 : Math.min(1, q / act);
    const bx = Math.round(x - 7), by = Math.round(m.y - 31);
    px(ctx, bx - 1, by - 1, INK, 16, 4);
    px(ctx, bx, by, '#1e2236', 14, 2);
    px(ctx, bx, by, fill >= 1 ? (Math.floor(t * 8) % 2 ? '#fff6b4' : '#ffd650') : '#d8a020', Math.round(14 * fill), 2);
  }
  actor(ctx, 'golem', flash ? 'hurt' : 'idle', t, gx, gy, { flash: flash ? 0.6 : 0 });
  for (const f of later) f();
};

/** The party; Lyra heals the others now and then. */
const party: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  const cx = W / 2, fy = H - 10, p = t % 3.2;
  actor(ctx, 'hero', 'idle_down', t, cx - 30, fy);
  actor(ctx, 'mage', p < 0.6 ? 'cast' : 'idle_down', p < 0.6 ? p : t, cx, fy - 4);
  actor(ctx, 'guard', 'idle_down', t + 0.3, cx + 30, fy);
  const t0 = t - p + 0.5;
  for (const x of [cx - 30, cx + 30]) {
    fx(ctx, 'fx_heal', t0, t, x, fy - 12);
    if (p > 0.6 && p < 1.6) label(ctx, '+32', x, fy - 30 - (p - 0.6) * 6, '#aee070');
  }
};

/** Lyra casts fire and ice at a slime in a dark room; the spell lights the walls. */
const cast: Scene = (ctx, t, W, H) => {
  blitBg(ctx, dungeon(H), W);
  torches(ctx, t, W, 140);
  ctx.fillStyle = 'rgba(28,14,54,0.42)';
  ctx.fillRect(0, 0, W, H);
  const period = 2.4, p = t % period, n = Math.floor(t / period), ice = n % 2 === 1;
  const lx = W * 0.26, sx = W * 0.74, fy = H - 10;
  const hit = p > 0.95 && p < 1.25;
  actor(ctx, 'slime', hit ? 'hurt' : 'idle', hit ? 0 : t, sx, fy, { flash: hit ? 0.7 : 0 });
  actor(ctx, 'mage', p < 0.6 ? 'cast' : 'idle_side', p < 0.6 ? p : t, lx, fy);
  if (p < 0.6) glow(ctx, lx + 8, fy - 22, 14, ice ? 'rgba(212,255,242,A)' : 'rgba(255,214,80,A)', 0.45);
  if (p > 0.45 && p < 0.95) {
    const f = (p - 0.45) / 0.5;
    const x = lx + 12 + f * (sx - lx - 16), y = fy - 14 - Math.sin(Math.PI * f) * 6;
    glow(ctx, x, y, 22, ice ? 'rgba(102,230,216,A)' : 'rgba(230,138,72,A)', 0.55);
    drawFrame(ctx, ice ? 'fx_ice' : 'fx_fireball', animFrame(ice ? 'fx_ice' : 'fx_fireball', 'play', p), x, y, { anchored: true });
  }
  const t0 = t - p + 0.95;
  if (p > 0.95 && p < 1.6) glow(ctx, sx, fy - 10, 30, ice ? 'rgba(102,230,216,A)' : 'rgba(255,194,126,A)', 0.5 * (1 - (p - 0.95) / 0.65));
  fx(ctx, ice ? 'fx_ice' : 'fx_explosion', t0, t, sx, fy - 10);
};

/** A chest opens; coins and a key rise out of it. */
const chest: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  const cx = Math.round(W / 2), fy = H - 12, p = t % 3.4;
  actor(ctx, 'hero', 'idle_side', t, cx - 22, fy);
  shadow(ctx, cx, fy, 7);
  const open = p > 0.9;
  drawFrame(ctx, 'objects', open ? animFrame('objects', 'chest_open', p - 0.9) : (tileIdx('objects', 'chest_closed') ?? 0), cx - 8, fy - 15);
  if (open && p < 3.0) {
    const u = Math.min(1, (p - 0.95) / 0.5);
    for (let k = 0; k < 3; k++) {
      const a = (k - 1) * 0.8, r = u * 14;
      const x = cx + Math.sin(a) * r - 8, y = fy - 18 - Math.cos(a) * r - u * 6 + Math.max(0, p - 1.6) * 10;
      if (y < fy - 14) drawFrame(ctx, 'objects', animFrame('objects', 'coin', t + k * 0.1), x, y);
    }
    const ky = fy - 22 - u * 14;
    drawFrame(ctx, 'objects', tileIdx('objects', 'key') ?? 0, cx - 8, ky - 8);
    sparkle(ctx, cx + 7, ky - 8, Math.floor(t * 8) % 3);
    sparkle(ctx, cx - 9, ky + 2, (Math.floor(t * 8) + 1) % 3);
  }
};

/** The party rests at a save crystal; motes rise from it. */
const save: Scene = (ctx, t, W, H) => {
  blitBg(ctx, dungeon(H), W);
  ctx.fillStyle = 'rgba(20,24,51,0.35)';
  ctx.fillRect(0, 0, W, H);
  const cx = Math.round(W / 2), fy = H - 10;
  glow(ctx, cx, fy - 10, 34, 'rgba(102,230,216,A)', 0.35 + Math.sin(t * 2.4) * 0.08);
  for (let k = 0; k < 10; k++) {
    const life = (t * 0.5 + k * 0.37) % 1;
    const x = cx + Math.sin(k * 2.3 + t) * 12, y = fy - 4 - life * 40;
    px(ctx, x, y, life < 0.6 ? '#d4fff2' : '#66e6d8');
  }
  actor(ctx, 'hero', 'idle_side', t, cx - 30, fy);
  actor(ctx, 'mage', 'idle_side', t + 0.4, cx + 28, fy - 3, { flip: true });
  actor(ctx, 'guard', 'idle_side', t + 0.2, cx + 50, fy + 1, { flip: true });
  shadow(ctx, cx, fy, 6);
  drawFrame(ctx, 'objects', animFrame('objects', 'save_crystal', t), cx - 8, fy - 22);
};

/** Kai talks to the elder; a dialogue window types out above her. */
const dialogue: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  const cx = W / 2, fy = H - 10, p = t % 4;
  actor(ctx, 'hero', 'idle_side', t, cx - 16, fy);
  actor(ctx, 'villager', 'idle_down', t, cx + 14, fy);
  const who = p < 2 ? 1 : 0;
  const msg = who ? 'The shard..?' : 'We will go.';
  const shown = msg.slice(0, Math.floor((p % 2) * 14));
  const bw = 6 * msg.length + 8, bx = who ? cx + 14 - bw / 2 : cx - 16 - bw / 2;
  jrpgWindow(ctx, Math.max(2, Math.min(W - bw - 2, bx)), 2, bw, 14);
  label(ctx, shown, Math.max(2, Math.min(W - bw - 2, bx)) + 4, 12, '#f4f8ff', 'left');
};

/** A battle menu with the pointing cursor, and the party's HP. */
const menu: Scene = (ctx, t, W, H) => {
  blitBg(ctx, dungeon(H), W);
  const fy = H - 8;
  const items = ['Attack', 'Magic', 'Item', 'Guard'];
  jrpgWindow(ctx, 6, 4, 54, 56);
  const sel = Math.floor(t / 0.9) % items.length;
  items.forEach((s, i) => label(ctx, s, 20, 16 + i * 12, i === sel ? '#fff6b4' : '#f4f8ff', 'left'));
  drawFrame(ctx, 'ui_cursor', animFrame('ui_cursor', 'bob', t), 9, 9 + sel * 12);
  const ids = ['hero', 'mage', 'guard'];
  const right = W - 8;
  ids.forEach((id, i) => {
    const x = right - 14 - (2 - i) * 34;
    if (x < 76) return;
    actor(ctx, id, 'idle_side', t + i * 0.3, x, fy, { flip: true });
    const hp = [0.8, 0.55, 0.95][i] - (i === 1 ? Math.max(0, Math.sin(t * 0.7)) * 0.3 : 0);
    px(ctx, x - 9, fy - 34, INK, 18, 4);
    px(ctx, x - 8, fy - 33, '#1e2236', 16, 2);
    px(ctx, x - 8, fy - 33, hp > 0.5 ? '#5cae46' : hp > 0.25 ? '#ffd650' : '#e65a48', Math.round(16 * hp), 2);
  });
};

/** Kai levels up in a pillar of light. */
const levelup: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  const cx = W / 2, fy = H - 12, p = t % 3;
  actor(ctx, 'slime', p < 0.6 ? 'die' : 'idle', p < 0.6 ? p : -1, cx + 40, fy, { alpha: p < 0.6 ? 1 - p / 0.6 : 0 });
  actor(ctx, 'hero', p > 0.3 && p < 0.9 ? 'jump_down' : 'idle_down', p > 0.3 && p < 0.9 ? 0 : t, cx, fy, { lift: p > 0.3 && p < 0.9 ? Math.sin(((p - 0.3) / 0.6) * Math.PI) * 6 : 0 });
  if (p > 0.3 && p < 1.6) glow(ctx, cx, fy - 14, 26, 'rgba(255,246,180,A)', 0.45);
  fx(ctx, 'fx_levelup', t - p + 0.3, t, cx, fy - 14);
  if (p > 0.6 && p < 2.6) label(ctx, 'LEVEL UP', cx, fy - 32 - Math.min(1, (p - 0.6) / 0.4) * 4, '#ffd650');
};

/** Kai walks a loop; his velocity is drawn as an arrow. */
const vectors: Scene = (ctx, t, W, H) => {
  blitBg(ctx, FIELD(H), W);
  // Godot-style axes in the corner
  arrow(ctx, 8, H - 8, 16, 0, '#e65a48');
  arrow(ctx, 8, H - 8, 0, -16, '#5cae46');
  const w = 0.9, cx = W / 2, cy = 42, rx = Math.min(70, W * 0.3), ry = 10;
  const x = cx + Math.cos(t * w) * rx, y = cy + Math.sin(t * w) * ry;
  const vx = -Math.sin(t * w) * rx * w, vy = Math.cos(t * w) * ry * w;
  const side = Math.abs(vx) > Math.abs(vy) * 2;
  actor(ctx, 'hero', side ? 'walk_side' : vy > 0 ? 'walk_down' : 'walk_up', t, x, y + 10, { flip: vx < 0 });
  const len = Math.hypot(vx, vy) || 1;
  arrow(ctx, Math.round(x), Math.round(y - 4), Math.round((vx / len) * 18), Math.round((vy / len) * 18), '#66e6d8');
};

/** A bat follows a sine curve; the trail shows the path. */
const curves: Scene = (ctx, t, W, H) => {
  blitBg(ctx, FIELD(H), W);
  const span = W + 40;
  const pos = (tt: number) => {
    const x = ((tt * 36) % span) - 20;
    return [x, 30 + Math.sin(tt * 2.4) * 14] as const;
  };
  for (let k = 14; k >= 1; k--) {
    const [x, y] = pos(t - k * 0.09);
    const [x2] = pos(t);
    if (x > x2) continue;
    px(ctx, x, y, k < 6 ? '#ffd650' : '#d8a020');
  }
  const [x, y] = pos(t);
  shadow(ctx, x, H - 8, 3);
  actor(ctx, 'bat', 'fly', t, x, y, { noShadow: true });
  // a slime bouncing on a spring
  const s = Math.abs(Math.sin(t * 3)) * Math.exp(-((t * 0.8) % 3)) * 14;
  actor(ctx, 'slime', 'idle', t, W * 0.8, H - 10, { lift: s });
};

/** Kai walks between crates; the collision shapes light up when they touch. */
const collision: Scene = (ctx, t, W, H) => {
  blitBg(ctx, FIELD(H), W);
  const cx = Math.round(W / 2), fy = H - 12, gap = Math.min(60, W * 0.3);
  const left = cx - gap, right = cx + gap;
  for (const x of [left, right]) {
    shadow(ctx, x + 8, fy, 7);
    drawFrame(ctx, 'objects', tileIdx('objects', 'crate') ?? 0, x, fy - 15);
  }
  const u = ping(t, 4.4);
  const x = left + 21 + u * (right - left - 26);
  const touching = u < 0.03 || u > 0.97;
  const flip = Math.floor(t / 2.2) % 2 === 1;
  actor(ctx, 'hero', touching ? 'idle_side' : 'walk_side', t, x, fy, { flip });
  const c = touching ? 'rgba(230,90,72,0.95)' : 'rgba(102,230,216,0.9)';
  ctx.strokeStyle = c;
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(x - 5) + 0.5, fy - 5 + 0.5, 10, 5);
  ctx.strokeStyle = touching ? c : 'rgba(102,230,216,0.6)';
  for (const bx of [left, right]) ctx.strokeRect(bx + 0.5, fy - 15 + 0.5, 15, 15);
};

/** The editor: a grid, a selected node and its move gizmo. */
const editor: Scene = (ctx, t, W, H) => {
  blitBg(ctx, FIELD(H), W);
  ctx.fillStyle = 'rgba(244,248,255,0.16)';
  for (let x = 0; x < W; x += 16) ctx.fillRect(x, 0, 1, H);
  for (let y = 0; y < H; y += 16) ctx.fillRect(0, y, W, 1);
  const x = Math.round(W / 2 + Math.sin(t * 0.8) * 24), fy = H - 12;
  actor(ctx, 'hero', 'idle_down', t, x, fy);
  ctx.strokeStyle = '#e68a48';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 11.5, fy - 29.5, 23, 30);
  arrow(ctx, x, fy, 20, 0, '#e65a48');
  arrow(ctx, x, fy, 0, -20, '#5cae46');
  px(ctx, x - 1, fy - 1, '#f4f8ff', 3, 3);
};

/** A state machine: Kai cycles idle, run, attack and dash, with the state's name over his head. */
const states: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  const cx = Math.round(W / 2), fy = H - 12;
  const seq: [string, string, number][] = [
    ['IDLE', 'idle_side', 1.4],
    ['RUN', 'walk_side', 1.4],
    ['ATTACK', 'attack_side', 0.6],
    ['DASH', 'dash_side', 0.5],
  ];
  const total = seq.reduce((a, s) => a + s[2], 0);
  let p = t % total, i = 0;
  while (p > seq[i][2]) p -= seq[i++][2];
  const [name, anim] = seq[i];
  if (anim === 'dash_side') {
    for (let k = 1; k <= 2; k++) actor(ctx, 'hero', anim, p, cx - k * 6, fy, { alpha: 0.35 / k, noShadow: true });
    fx(ctx, 'fx_dust', t - p, t, cx - 12, fy - 3);
  }
  actor(ctx, 'hero', anim, anim === 'attack_side' || anim === 'dash_side' ? p : t, cx, fy);
  if (anim === 'attack_side') fx(ctx, 'fx_slash', t - p + 0.1, t, cx + 16, fy - 12);
  const bw = name.length * 6 + 8;
  jrpgWindow(ctx, cx - bw / 2, 4, bw, 14);
  label(ctx, name, cx, 14, '#fff6b4');
};

/** Signals: Kai pulls a lever, a pulse runs along the wire and the door opens. */
const signals: Scene = (ctx, t, W, H) => {
  blitBg(ctx, dungeon(H), W);
  const cx = Math.round(W / 2), fy = H - 10, p = t % 3.2;
  const lx = cx - 34, dx = cx + 34;
  const on = p > 0.5;
  tile(ctx, 'tiles_dungeon', p > 1.5 ? 'door_open' : 'door_closed', dx - 8, 16);
  // the wire
  for (let x = lx + 8; x < dx - 8; x += 3) px(ctx, x, 40, on ? '#d8a020' : '#514c68');
  if (p > 0.5 && p < 1.5) {
    const x = lx + 8 + ((p - 0.5) / 1) * (dx - lx - 16);
    glow(ctx, x, 40, 7, 'rgba(255,214,80,A)', 0.9);
    px(ctx, x - 1, 39, '#fff6b4', 3, 3);
  }
  shadow(ctx, lx, 46, 5);
  drawFrame(ctx, 'objects', tileIdx('objects', on ? 'lever_on' : 'lever_off') ?? 0, lx - 8, 32);
  actor(ctx, 'hero', p > 0.3 && p < 0.7 ? 'attack_side' : 'idle_side', p > 0.3 && p < 0.7 ? p - 0.3 : t, lx - 18, fy);
  if (p > 1.5) actor(ctx, 'slime', 'idle', t, dx, fy);
};

/** The party plays through their animations side by side, like an animation preview. */
const lineup: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  const cx = W / 2, fy = H - 12;
  const cyc = (id: string, a: string, len = animLength(id, a) + 0.4) => (t % len);
  actor(ctx, 'hero', 'walk_down', t, cx - 36, fy);
  actor(ctx, 'mage', 'cast', cyc('mage', 'cast'), cx, fy);
  actor(ctx, 'guard', 'attack_down', cyc('guard', 'attack_down'), cx + 36, fy);
};

/** The party travels; the world scrolls past. `lead` places Kai as a fraction of the width. */
export const journeyAt = (lead: number): Scene => (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W, t * 28);
  const x = Math.round(W * lead), fy = H - 11;
  actor(ctx, 'guard', 'walk_side', t + 0.2, x - 52, fy);
  actor(ctx, 'mage', 'walk_side', t + 0.1, x - 26, fy - 1);
  actor(ctx, 'hero', 'walk_side', t, x, fy);
};
export const journey = journeyAt(0.58);

/** Victory: the party hops in turn under level-up light. */
export const victory: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(20,24,51,0.55)');
  g.addColorStop(1, 'rgba(20,24,51,0.05)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2, fy = H - 10;
  const ids = ['guard', 'hero', 'mage'];
  ids.forEach((id, i) => {
    const x = cx + (i - 1) * 34;
    const ph = (t + i * 0.35) % 1.6;
    const lift = ph < 0.5 ? Math.sin((ph / 0.5) * Math.PI) * 7 : 0;
    shadow(ctx, x, fy, lift > 3 ? 4 : 6);
    actor(ctx, id, lift ? 'jump_down' : 'idle_down', lift ? (ph < 0.25 ? 0 : 0.2) : t, x, fy, { lift, noShadow: true });
    fx(ctx, 'fx_levelup', 0.2 + i * 0.25, t, x, fy - 14);
  });
  for (let k = 0; k < 8; k++) {
    const life = (t * 0.6 + k * 0.29) % 1;
    sparkle(ctx, cx + Math.sin(k * 7.1) * W * 0.4, 6 + life * 30, life < 0.3 ? 1 : 0, k % 2 ? '#fff6b4' : '#d4fff2');
  }
};

// ------------------------------------------------------------------------------------- regions (course map)
const water = (t: number) => (Math.floor(t * 3) % 3 === 0 ? 'water' : Math.floor(t * 3) % 3 === 1 ? 'water_f2' : 'water_f3');
const regionMeadow: Scene = (ctx, t, W, H) => {
  blitBg(ctx, FIELD(H), W);
  for (let x = 0; x < W; x += 16) tile(ctx, 'tiles_overworld', x === 0 ? 'fence_l' : 'fence_m', x, H - 16);
  actor(ctx, 'villager', 'idle_down', t, W * 0.7, H - 14);
  actor(ctx, 'slime', 'idle', t, W * 0.3, H - 20);
};
const regionRiver: Scene = (ctx, t, W, H) => {
  blitBg(ctx, FIELD(H), W);
  const w = water(t);
  for (let x = 0; x < W; x += 16) {
    tile(ctx, 'tiles_overworld', 'water_t', x, 16);
    tile(ctx, 'tiles_overworld', w, x, 32);
    tile(ctx, 'tiles_overworld', 'water_b', x, 48);
  }
  const bx = Math.round(W * 0.6 / 16) * 16;
  tile(ctx, 'tiles_overworld', 'bridge_v_top', bx, 16);
  tile(ctx, 'tiles_overworld', 'bridge_v_mid', bx, 32);
  tile(ctx, 'tiles_overworld', 'bridge_v_bottom', bx, 48);
  tile(ctx, 'tiles_overworld', 'lily', Math.round(W * 0.25 / 16) * 16, 32);
  actor(ctx, 'hero', 'walk_down', t, bx + 8, 30 + ((t * 10) % 30));
};
const regionCliffs: Scene = (ctx, t, W, H) => {
  blitBg(ctx, FIELD(H), W);
  for (let x = 0; x < W; x += 16) {
    tile(ctx, 'tiles_overworld', 'cliff_t', x, 0);
    tile(ctx, 'tiles_overworld', 'cliff_face', x, 16);
    tile(ctx, 'tiles_overworld', 'cliff_base', x, 32);
  }
  const span = W + 48, x = ((t * 34) % span) - 24;
  actor(ctx, 'hero', 'walk_side', t, x, H - 4);
};
const regionDungeon: Scene = (ctx, t, W, H) => {
  blitBg(ctx, dungeon(H), W);
  torches(ctx, t, W, 90);
  actor(ctx, 'skeleton', 'idle', t, W * 0.68, H - 6, { flip: true });
  actor(ctx, 'bat', 'fly', t, W * 0.35 + Math.sin(t) * 20, 28, { noShadow: true });
};
const regionTown: Scene = (ctx, t, W, H) => {
  blitBg(ctx, PATH(H), W);
  if (has('tiles_town')) {
    const names = ['market_stall', 'barrels', 'crates', 'lamp_post', 'well'];
    let x = 8;
    for (const n of names) {
      if (tileIdx('tiles_town', n) !== undefined) tile(ctx, 'tiles_town', n, x, 12);
      x += Math.max(24, W / 6);
    }
  }
  shadow(ctx, W * 0.3 + 8, H - 14, 7);
  drawFrame(ctx, 'objects', tileIdx('objects', 'chest_closed') ?? 0, W * 0.3, H - 29);
  actor(ctx, 'villager2', 'idle_down', t, W * 0.55, H - 12);
  shadow(ctx, W * 0.8 + 8, H - 12, 6);
  drawFrame(ctx, 'objects', animFrame('objects', 'save_crystal', t), W * 0.8, H - 30);
};
const regionCrystal: Scene = (ctx, t, W, H) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1c0e36');
  g.addColorStop(1, '#22305e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let k = 0; k < Math.floor(W / 6); k++) {
    const x = rnd(k, 1, 5) * W, y = rnd(k, 2, 5) * (H - 20);
    const tw = Math.sin(t * 2 + k) > 0.7;
    sparkle(ctx, x, y, tw && k % 4 === 0 ? 1 : 0, k % 3 ? '#ecdcff' : '#d4fff2');
  }
  for (let x = 0; x < W; x += 16) tile(ctx, 'tiles_overworld', 'grass3', x, H - 16);
  ctx.fillStyle = 'rgba(28,14,54,0.5)';
  ctx.fillRect(0, H - 16, W, 16);
  const cx = W / 2;
  glow(ctx, cx, H - 26, 30, 'rgba(102,230,216,A)', 0.4);
  drawFrame(ctx, 'objects', animFrame('objects', 'save_crystal', t), cx - 8, H - 34);
  actor(ctx, 'mage', 'idle_side', t, cx - 26, H - 6);
  actor(ctx, 'hero', 'idle_side', t, cx + 26, H - 6, { flip: true });
};

export const REGION: Record<string, Scene> = {
  godot: regionMeadow,
  math: regionRiver,
  core: regionCliffs,
  combat: regionDungeon,
  rpg: regionTown,
  ship: regionCrystal,
};

// ------------------------------------------------------------------------------------- choice
const BY_MODULE: Record<string, Scene> = {
  g01: editor,
  g02: states,
  g03: signals,
  g04: chest,
  m01: vectors,
  m02: jump(true),
  m03: curves,
  m04: collision,
  m05: slash('slime', 'field'),
  c01: lineup,
  c02: walk,
  c03: jump(false),
  c04: camera,
  c05: states,
  k01: slash('skeleton', 'dungeon'),
  k02: ai,
  k03: battle,
  k04: battle,
  k05: party,
  r01: levelup,
  r02: cast,
  r03: chest,
  r04: dialogue,
  r05: menu,
  r06: save,
  p01: cast,
  p02: journey,
  p03: journey,
  p04: battle,
};
const BY_PART: Record<string, Scene> = { godot: editor, math: vectors, core: walk, combat: slash('skeleton', 'dungeon'), rpg: chest, ship: cast };

/** The banner scene for a module (falls back to its part, then to the party's journey). */
export function sceneFor(moduleId: string, part?: string): Scene {
  return BY_MODULE[moduleId] ?? (part ? BY_PART[part] : undefined) ?? journey;
}

/** One-line description of the banner scene for screen readers. */
export const SCENE_LABEL: Record<string, string> = {
  g01: 'Kai selected in the editor with a move gizmo',
  g02: 'Kai switching between idle, run, attack and dash',
  g03: 'Kai pulls a lever and a signal opens a door',
  g04: 'Kai opens a treasure chest',
  m01: 'Kai walks a loop with his velocity drawn as an arrow',
  m02: 'Kai jumps over rocks along a parabola',
  m03: 'A bat flies along a sine curve',
  m04: 'Kai walks between crates with collision shapes shown',
  m05: 'Kai strikes a slime and damage numbers rise',
  c01: 'The party plays their animations',
  c02: 'Kai walks along a meadow path',
  c03: 'Kai jumps over rocks',
  c04: 'The camera follows Kai through a meadow',
  c05: 'Kai switching between idle, run, attack and dash',
  k01: 'Kai slashes a skeleton knight',
  k02: 'A slime hops toward Kai while a bat circles',
  k03: 'The party fights the golem with ATB gauges',
  k04: 'The party fights the golem with ATB gauges',
  k05: 'Lyra heals Kai and Bram',
  r01: 'Kai levels up',
  r02: 'Lyra casts fire and ice',
  r03: 'Kai opens a treasure chest',
  r04: 'Kai talks with the village elder',
  r05: 'A battle menu with a pointing cursor',
  r06: 'The party rests at a save crystal',
  p01: 'Lyra casts fire and ice in a dark room',
  p02: 'The party travels along a path',
  p03: 'The party travels along a path',
  p04: 'The party fights the golem',
};
