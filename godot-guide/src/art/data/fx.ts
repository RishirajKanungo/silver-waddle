// Effects in a Final Fantasy magic style: bright white/gold cores fading through each element's ramp to
// dithered transparent edges, with rings, sparkles and shards. One `play` animation per sheet, drawn
// procedurally frame by frame (sizes and frame counts are part of the asset contract).
import type { ArtModule } from '../types';
import { C, R5, Img, bayer, ellipse, line, poly, ring, rng, toRGBA, packSheet } from './lib';
import { COOL, INK, WHITE, burst, crystal, glow, oval, puff, rim, thin, twinkle } from './fxui_kit';

const PI = Math.PI;
const TAU = PI * 2;
const { crystal: CRY, gold: GLD, terracotta: TER, water: WAT, forest: FOR, earth: EAR, crimson: CRM, dusk: DSK, violet: VIO } = R5;

// ------------------------------------------------------------------------------------------- slash
/**
 * A crescent: the band between radius r and an inner edge whose width swells in the middle of the span
 * and tapers at both tips. `head` (0..1) is where the bright leading edge sits; behind it the band fades.
 */
function crescent(img: Img, cx: number, cy: number, r: number, a0: number, a1: number, wMax: number, fade: number) {
  const span = a1 - a0;
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      if (d > r + 0.5 || d < r - wMax - 1) continue;
      const along = ((((Math.atan2(dy, dx) - a0) % TAU) + TAU) % TAU);
      if (along > span) continue;
      const t = along / span; // 0 = tail, 1 = leading tip
      const w = wMax * Math.pow(Math.sin(PI * Math.min(1, t * 0.92 + 0.04)), 0.6) * (0.35 + 0.65 * t);
      const depth = (r + 0.5 - d) / Math.max(0.8, w);
      if (depth < 0 || depth > 1) continue;
      // fade the tail with an ordered dither
      if (t < fade && bayer(x, y) > t / fade) continue;
      const c = depth < 0.22 ? WHITE : depth < 0.45 ? CRY[4] : depth < 0.72 ? CRY[3] : depth < 0.9 ? CRY[2] : CRY[1];
      img.set(x, y, t > 0.55 && depth < 0.45 ? (depth < 0.3 ? WHITE : COOL) : c);
    }
}
function slash(k: number) {
  const img = new Img(32, 32);
  const cx = 14, cy = 17, r = 13;
  if (k === 0) {
    // the blade's first streak: a thin bright line with a gathering glint
    crescent(img, cx, cy, r, -PI * 0.92, -PI * 0.5, 2.5, 0.5);
    twinkle(img, 15, 4, 2, WHITE, CRY[4], CRY[3]);
  }
  if (k === 1) {
    crescent(img, cx, cy, r, -PI * 0.9, PI * 0.06, 7, 0.25);
    crescent(img, cx, cy, r - 4, -PI * 0.7, -PI * 0.1, 2, 0.4);
    twinkle(img, 27, 19, 3, WHITE, COOL, CRY[3]);
  }
  if (k === 2) {
    crescent(img, cx, cy, r, -PI * 0.55, PI * 0.28, 5, 0.6);
    for (const [x, y] of [[22, 6], [26, 11], [29, 25]]) twinkle(img, x, y, 1, WHITE, CRY[3]);
  }
  if (k === 3) {
    crescent(img, cx, cy, r, -PI * 0.05, PI * 0.33, 2.5, 0.9);
    for (const [x, y, s] of [[25, 4, 1], [30, 14, 1], [27, 28, 1], [19, 2, 0]]) twinkle(img, x, y, s, s ? WHITE : CRY[4], CRY[3]);
  }
  return k < 3 ? rim(img, CRY[0]) : img;
}

// --------------------------------------------------------------------------------------------- hit
function hit(k: number) {
  const img = new Img(16, 16);
  if (k === 0) {
    glow(img, 8, 8, 3, [GLD[3], GLD[4], WHITE]);
    twinkle(img, 8, 8, 4, WHITE, GLD[4], GLD[3]);
    return rim(img, TER[1]);
  }
  if (k === 1) {
    burst(img, 8, 8, 7, WHITE, GLD[3], TER[3]);
    glow(img, 8, 8, 3.2, [GLD[3], GLD[4], WHITE, WHITE]);
    for (const [x, y] of [[3, 4], [12, 3], [13, 12], [4, 12]]) img.set(x, y, GLD[4]);
    return rim(img, TER[1]);
  }
  if (k === 2) {
    // an impact ring breaking apart, with flying chips
    twinkle(img, 8, 8, 3, WHITE, GLD[4], GLD[3]);
    for (const [x, y, dx, dy] of [[2, 2, 1, 1], [13, 2, -1, 1], [13, 13, -1, -1], [2, 13, 1, -1]]) {
      img.set(x, y, WHITE);
      img.set(x + dx, y + dy, GLD[3]);
    }
    const o = rim(img, TER[1]);
    ring(o, 8, 8, 5, 6.1, (x, y, a) => (Math.round((a + PI) * 2.5) % 4 === 0 ? 0 : y < 8 ? GLD[4] : TER[3]));
    return o;
  }
  // last sparks drifting out, ring thinning
  ring(img, 8, 8, 6, 7.2, (x, y) => (bayer(x, y) < 0.35 ? TER[3] : 0));
  for (const [x, y] of [[1, 4], [13, 1], [15, 11], [3, 15], [8, 0]]) twinkle(img, x, y, 1, GLD[4], TER[3]);
  return img;
}

// -------------------------------------------------------------------------------------------- dust
/** Round, light earth-toned puffs with a brown sel-out so they read on bright grass and on stone. */
function dust(k: number) {
  const img = new Img(16, 16);
  const R = [EAR[2], EAR[3], EAR[4], EAR[4], R5.ash[4]];
  // [x, y, r] per puff; they grow, drift outwards and up, then shrink and break apart
  const P: [number, number, number][][] = [
    [[5, 12.5, 2.2], [10.5, 12.5, 2.4]],
    [[4, 11.5, 2.9], [11.5, 11.5, 3.1], [8, 10, 2.6]],
    [[2.8, 10.5, 2.6], [12.8, 10.2, 2.8], [8, 8, 2.4], [6, 12.5, 1.4]],
    [[2, 9, 1.6], [13.6, 8.6, 1.8], [8, 5.5, 1.5], [10.5, 12, 1]],
  ];
  for (const [x, y, r] of P[k]) puff(img, x, y, r, 1, R);
  const o = rim(img, k < 3 ? EAR[1] : EAR[2]);
  // a shadow line where the puff meets the ground
  if (k < 2) for (let x = 0; x < 16; x++) if (o.get(x, 14) && o.get(x, 13) !== EAR[1]) o.set(x, 14, EAR[1]);
  if (k === 1) {
    o.set(0, 8, EAR[2]);
    o.set(15, 7, EAR[2]);
  }
  if (k === 2) {
    o.set(0, 5, EAR[2]);
    o.set(15, 4, EAR[2]);
  }
  return o;
}

// ---------------------------------------------------------------------------------------- fireball
function fireball(k: number) {
  const img = new Img(16, 16);
  const R = rng(40 + k);
  const ramp = [TER[1], TER[2], TER[3], TER[4], GLD[3], GLD[4], WHITE];
  // the body is a chain of shrinking blobs trailing left; heat falls off with distance from the head
  const heat = new Float32Array(256);
  const add = (cx: number, cy: number, rr: number, h: number) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / rr;
        if (d < 1) heat[y * 16 + x] = Math.max(heat[y * 16 + x], h * (1 - d * 0.55));
      }
  };
  const ph = (k * PI) / 2;
  for (let i = 0; i <= 10; i++) {
    const s = i / 10;
    add(11 - s * 10, 8 + Math.sin(s * 5 + ph) * s * 2.4, 4.2 * Math.pow(1 - s, 0.75) + 0.6, 1 - s * 0.75);
  }
  // flame tongues licking backwards
  for (let i = 0; i < 2; i++) {
    const y = i ? 4.5 : 11.5, dy = i ? -1 : 1;
    for (let s = 0; s < 1; s += 0.1) add(8 - s * 6, y + dy * Math.sin(s * 3 + ph + i) * 1.4, 1.6 * (1 - s) + 0.3, 0.45 * (1 - s));
  }
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const h = heat[y * 16 + x];
      if (h <= 0.08) continue;
      let v = Math.min(0.999, h + (bayer(x, y) - 0.5) * 0.12);
      // the white core sits slightly forward and up (light from the top-left of the flame)
      if (Math.hypot(x + 0.5 - 11.5, y + 0.5 - 7.4) < 1.7) v = 0.999;
      img.set(x, y, ramp[Math.floor(v * ramp.length)]);
    }
  const o = rim(img, TER[0]);
  // embers left behind
  for (let i = 0; i < 3; i++) {
    const x = Math.round(1 + R() * 5), y = Math.round(3 + R() * 10);
    if (!o.get(x, y)) o.set(x, y, i ? GLD[3] : GLD[4]);
  }
  return o;
}

// --------------------------------------------------------------------------------------------- ice
/** One ice shard standing on the ground at (x, base), leaning by `lean`, height h, half-width w. */
function iceShard(img: Img, x: number, base: number, h: number, w: number, lean: number) {
  const tip: [number, number] = [x + lean, base - h];
  const pts: [number, number][] = [tip, [x + w + 0.5, base - h * 0.3], [x + w * 0.6, base + 0.6], [x - w * 0.6, base + 0.6], [x - w - 0.5, base - h * 0.35]];
  crystal(img, pts, tip, [x, base], [WAT[1], WAT[2], WAT[3], WAT[4]], WHITE);
}
function ice(k: number) {
  const img = new Img(16, 16);
  if (k < 3) {
    const s = [0.45, 0.85, 1][k];
    // frost on the ground
    oval(img, 8, 14, 3 + k * 2, 1.2 + k * 0.4, (a, x, y) => (Math.sin(a) < 0 ? (bayer(x, y) < 0.6 ? CRY[3] : 0) : WAT[3]));
    iceShard(img, 4, 14, 6 * s, 1.8, -1.5 * s);
    iceShard(img, 12, 14, 7 * s, 1.8, 1.5 * s);
    iceShard(img, 8, 14, 12 * s, 2.6, 0);
    const o = rim(img, WAT[0]);
    if (k >= 1) twinkle(o, 8, Math.round(14 - 12 * s), k === 2 ? 2 : 1, WHITE, COOL, CRY[3]);
    if (k === 2) {
      twinkle(o, 2, 5, 1, WHITE, CRY[3]);
      twinkle(o, 14, 3, 1, WHITE, CRY[3]);
    }
    return o;
  }
  // shatter: shards fly out from a cold flash, glittering dust left behind
  for (const [x, y, dx, dy] of [[3, 5, -1, -1], [12, 4, 1, -1], [2, 11, -1, 1], [13, 11, 1, 1], [8, 2, 0, -1]]) {
    poly(img, [[x, y], [x + dx * 2.5 + 0.5, y + dy * 2.5 + 0.5], [x + 1.5, y + 1.5]], WAT[3]);
    img.set(x, y, WHITE);
  }
  const o = rim(img, WAT[0]);
  glow(o, 8, 9, 3, [CRY[3], COOL, WHITE]);
  twinkle(o, 8, 9, 3, WHITE, COOL, CRY[3]);
  for (const [x, y] of [[6, 14], [11, 7], [4, 8], [12, 14]]) o.set(x, y, CRY[4]);
  return o;
}

// --------------------------------------------------------------------------------------- explosion
function explosion(k: number) {
  const img = new Img(32, 32);
  const fire = [TER[2], TER[3], TER[4], GLD[3], GLD[4], WHITE];
  if (k === 0) {
    glow(img, 16, 16, 6, [GLD[3], GLD[4], WHITE, WHITE]);
    burst(img, 16, 16, 11, WHITE, GLD[4], GLD[3]);
    return rim(img, TER[1]);
  }
  if (k <= 2) {
    const r = k === 1 ? 9.5 : 12.5;
    // ragged fireball: radius wobbles with angle
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const dx = x + 0.5 - 16, dy = y + 0.5 - 16;
        const a = Math.atan2(dy, dx);
        const rr = r * (1 + 0.12 * Math.sin(a * 7 + k) + 0.06 * Math.sin(a * 13));
        const d = Math.hypot(dx + 1.2, dy + 1.2) / rr;
        if (Math.hypot(dx, dy) > rr) continue;
        const v = 1 - d + (bayer(x, y) - 0.5) * 0.15 + (k === 2 ? -0.12 : 0.05);
        img.set(x, y, fire[Math.max(0, Math.min(fire.length - 1, Math.floor(v * fire.length * 1.15)))]);
      }
    const o = rim(img, TER[0]);
    // shockwave ring
    ring(o, 16, 16, k === 1 ? 12 : 14.6, k === 1 ? 13 : 15.6, (x, y) => (k === 2 && bayer(x, y) > 0.6 ? 0 : y < 16 ? WHITE : GLD[4]));
    if (k === 2) for (let i = 0; i < 6; i++) twinkle(o, Math.round(16 + Math.cos(i * 1.05 + 0.4) * 14), Math.round(16 + Math.sin(i * 1.05 + 0.4) * 14), 1, WHITE, GLD[3]);
    return o;
  }
  // smoke billows that rise, shrink and break apart; the fire sinks into the middle; embers fly
  const smoke = [DSK[1], DSK[2], DSK[3], DSK[4]];
  const j = k - 3;
  const R = rng(17);
  const n = [7, 7, 5][j];
  for (let i = 0; i < n; i++) {
    const a = i * (TAU / n) + 0.3 + j * 0.2, d = 6 + j * 3;
    const r = [5.2, 4, 2.6][j] + R() * 0.8;
    puff(img, 16 + Math.cos(a) * d, 16 + Math.sin(a) * d * 0.7 - j * 2, r, 1, smoke);
  }
  if (j < 2) puff(img, 16, 14 - j * 3, [6, 4.5][j], 1, smoke);
  const o = rim(img, DSK[0]);
  if (j === 0) {
    glow(o, 16, 16, 5.5, [TER[2], TER[3], TER[4], GLD[3], GLD[4]], { soft: 0.5 });
    twinkle(o, 16, 16, 2, WHITE, GLD[4], GLD[3]);
  }
  if (j === 1) glow(o, 16, 15, 3.5, [TER[2], TER[3], GLD[3]], { soft: 0.5 });
  for (let i = 0; i < 7; i++) {
    const x = Math.round(3 + R() * 26), y = Math.round(3 + R() * 24) - j * 2;
    if (o.get(x, y) && j < 2) continue;
    if (j < 2 || i % 2) o.set(x, y, i % 3 ? GLD[3] : WHITE);
    if (j === 0) o.set(x, y + 1, TER[3]);
  }
  return o;
}

// -------------------------------------------------------------------------------------------- heal
/** A hollow bubble of green light with a white glint on its lit side. */
function bubble(img: Img, x: number, y: number, r: number) {
  ring(img, x + 0.5, y + 0.5, r - 0.4, r + 0.6, (px, py) => (px + py < x + y ? FOR[4] : FOR[3]));
  img.set(x - Math.round(r * 0.5), y - Math.round(r * 0.5), WHITE);
  if (r < 2) img.set(x, y, FOR[4]);
}
function heal(k: number) {
  const img = new Img(16, 16);
  // the gathering ring at the feet: green-white in front, gold behind; it breaks into dashes as it fades
  if (k < 3) {
    const rx = [3.5, 6, 7.2][k], ry = rx * 0.34;
    oval(img, 8, 13.5, rx, ry, (a) => {
      if (k === 2 && Math.floor((a / TAU) * 14) % 2) return 0;
      return Math.sin(a) > 0 ? FOR[4] : GLD[3];
    });
  }
  const o = rim(img, FOR[1]);
  // bubbles of light rise and pop into sparkles; gold glitter mixed in
  const rise: [number, number, number, number][] = [[5, 9, 0.6, 2], [11, 10, 1.3, 1], [9, 9, 1.9, 2], [3, 8, 2.5, 1], [12, 7, 2.9, 1]];
  rise.forEach(([x, y0, t0, r], i) => {
    const age = k - t0;
    if (age < 0 || age > 2.6) return;
    const y = Math.round(y0 - age * 2.4);
    if (y < 1) return;
    if (age > 1.8) twinkle(o, x, y, 1, WHITE, i % 2 ? GLD[3] : FOR[4]);
    else bubble(o, x, y, r);
  });
  if (k === 0) {
    twinkle(o, 3, 9, 1, WHITE, FOR[4]);
    twinkle(o, 13, 10, 1, WHITE, GLD[3]);
  }
  if (k >= 2 && k <= 4) twinkle(o, [0, 0, 14, 2, 10][k], [0, 0, 9, 5, 2][k], 2, WHITE, GLD[4], GLD[2]);
  if (k === 5) {
    twinkle(o, 8, 2, 1, WHITE, GLD[3]);
    twinkle(o, 4, 4, 1, WHITE, FOR[4]);
    o.set(13, 5, GLD[4]);
  }
  return o;
}

// ----------------------------------------------------------------------------------------- stagger
/** A five-point star, 7×7 (big) or 5×5, with its own gold outline and a white heart. */
const STAR7 = ['...o...', '..oLo..', 'ooLWYoo', 'oLLYYDo', '.oYYDo.', '.oYoDo.', '.oo.oo.'];
const STAR5 = ['..o..', '.oLo.', 'oLWYo', '.oYDo', '.o.o.'];
function star(img: Img, x: number, y: number, rows: string[]) {
  const n = rows.length, h = Math.floor(n / 2);
  const col: Record<string, number> = { o: GLD[1], L: GLD[4], W: WHITE, Y: GLD[3], D: GLD[2] };
  rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) if (r[i] !== '.') img.set(x - h + i, y - h + j, col[r[i]]);
  });
}
function staggerStars(k: number) {
  const img = new Img(16, 16);
  const stars = [0, 1, 2]
    .map((s) => {
      const a = (k / 4) * TAU + (s * TAU) / 3 + 0.3;
      return { x: Math.round(8 + Math.cos(a) * 5.2), y: Math.round(8.5 + Math.sin(a) * 2.4), z: Math.sin(a) };
    })
    .sort((a, b) => a.z - b.z);
  for (const s of stars) {
    if (s.z > 0.4) star(img, s.x, s.y, STAR7);
    else if (s.z > -0.5) star(img, s.x, s.y, STAR5);
    else {
      twinkle(img, s.x, s.y, 1, GLD[4], GLD[2]);
    }
  }
  img.set([3, 12, 13, 2][k], [3, 2, 4, 3][k], WHITE);
  return img;
}

// ----------------------------------------------------------------------------------------- level up
function levelup(k: number) {
  const img = new Img(32, 32);
  const h = [6, 18, 29, 31, 31, 22][k];
  const w = [2, 4, 5, 5, 4, 2][k];
  // the pillar of light: vertical streaks of uneven height (white core, gold body, deeper gold edge)
  for (let x = 16 - w; x < 16 + w; x++) {
    const dx = Math.abs(x + 0.5 - 16) / w;
    const top = 31 - Math.round(h * (1 - dx * dx * 0.45) - ((x * 5 + k * 3) % 3));
    for (let y = Math.max(0, top); y < 31; y++) {
      let c = dx < 0.3 ? WHITE : dx < 0.6 ? GLD[4] : dx < 0.85 ? GLD[3] : GLD[2];
      if (y < top + 2) c = dx < 0.6 ? GLD[4] : GLD[3];
      img.set(x, y, c);
    }
  }
  // the ground ring expands: a gold band with a white inner ring in front
  if (k < 5) {
    const rx = [4, 7, 10, 12, 13.5][k];
    const ry = rx * 0.3;
    oval(img, 16, 28.5, rx, ry, (a, x, y) => (k >= 3 && Math.sin(a) < 0 && bayer(x, y) > 0.5 ? 0 : Math.sin(a) > 0 ? GLD[3] : GLD[2]), 0.02);
    if (k >= 1) oval(img, 16, 28.5, rx - 1.5, ry - 0.5, (a) => (Math.sin(a) > 0.2 ? WHITE : 0), 0.03);
  }
  const o = img;
  // sparkles spiral upwards; a few crystal ones for the shard theme
  const sp: [number, number, number][] = [[6, 24, 0], [26, 22, 1], [9, 15, 1], [24, 13, 2], [12, 7, 2], [21, 4, 3], [5, 9, 3], [27, 6, 4]];
  sp.forEach(([x, y0, t0], i) => {
    const age = k - t0;
    if (age < 0 || age > 2.5) return;
    const y = Math.round(y0 - age * 2);
    const big = age < 1.3 ? 2 : 1;
    if (i % 3 === 1) twinkle(o, x, y, big, WHITE, CRY[4], CRY[2]);
    else twinkle(o, x, y, big, WHITE, GLD[3], GLD[2]);
  });
  if (k === 2) burst(o, 16, 4, 4, WHITE, GLD[4], GLD[2]);
  return o;
}

// ---------------------------------------------------------------------------------------- module
function fxSheet(id: string, title: string, fw: number, n: number, draw: (k: number) => Img, fps: number, loop: boolean, notes: string): ArtModule['sheets'][number] {
  const make = () => packSheet(Array.from({ length: n }, (_, k) => draw(k)), n, fw, fw, 1);
  return {
    def: { id, kind: 'fx', title, file: `assets/fx/${id.replace(/^fx_/, '')}.png`, frameW: fw, frameH: fw, cols: n, rows: 1, origin: [fw / 2, fw / 2], anims: { play: { frames: Array.from({ length: n }, (_, k) => k), fps, loop } }, notes },
    render: () => toRGBA(make()),
  };
}

// keep the unused-import checker quiet for helpers some effects may drop in later passes
void ellipse;
void line;
void crystal;
void INK;
void CRM;
void VIO;
void C;

export const ART: ArtModule = {
  sheets: [
    fxSheet('fx_slash', 'Slash arc', 32, 4, slash, 15, false, 'A crystal-white sword crescent sweeping clockwise from the upper left, with a glint at the tip. Rotate or flip it to match the swing direction.'),
    fxSheet('fx_hit', 'Hit spark', 16, 4, hit, 15, false, 'A white-gold impact star, then a breaking ring and flying chips. Spawn at the point of contact on a hit; free it when the animation finishes.'),
    fxSheet('fx_dust', 'Dust puff', 16, 4, dust, 12, false, 'Footstep, landing and dash dust in earth tones with a dark rim, so it reads on grass and stone. Spawn at the feet.'),
    fxSheet('fx_fireball', 'Fireball', 16, 4, fireball, 12, true, 'A looping projectile flying right: white-gold core, terracotta flames licking back, embers behind. Rotate the node to aim it.'),
    fxSheet('fx_ice', 'Ice burst', 16, 4, ice, 10, false, 'Faceted ice shards grow from a frost ring and shatter into glittering fragments.'),
    fxSheet('fx_explosion', 'Explosion', 32, 6, explosion, 14, false, 'A white flash, a ragged fireball with a shockwave ring, then dusky smoke and embers.'),
    fxSheet('fx_heal', 'Heal sparkles', 16, 6, heal, 10, false, 'Cure: a green-and-gold ring gathers at the feet, a soft column of light rises, and green motes and gold sparkles float up.'),
    fxSheet('fx_stagger', 'Dazed stars', 16, 4, staggerStars, 8, true, 'Three gold stars circling the head while staggered; place above the head.'),
    fxSheet('fx_levelup', 'Level up', 32, 6, levelup, 10, false, 'A pillar of golden light with an expanding ring and rising gold and crystal sparkles; origin at the centre, place with the bottom at the feet.'),
  ],
};
