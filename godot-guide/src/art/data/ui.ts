// Interface art: the bitmap font, the nine-slice window, the menu cursor and gauge bars.
import type { ArtModule, SheetDef } from '../types';
import { C, R5, Img, blit, grid, toRGBA, hline, vline } from './lib';

// ---------------------------------------------------------------------------------------- font
// 6×8 cells. Glyphs are 5 px wide with a 1 px gap; capitals are 7 px tall (rows 0-6), the x-height is
// 5 px (rows 2-6) and descenders use row 7. '#' is ink, everything else transparent.
const G: Record<string, string> = {
  ' ': '',
  '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..',
  '"': '.#.#.|.#.#.|.#.#.',
  '#': '.#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.',
  $: '..#..|.####|#.#..|.###.|..#.#|####.|..#..',
  '%': '##...|##..#|...#.|..#..|.#...|#..##|...##',
  '&': '.##..|#..#.|#.#..|.#...|#.#.#|#..#.|.##.#',
  "'": '..#..|..#..|..#..',
  '(': '...#.|..#..|.#...|.#...|.#...|..#..|...#.',
  ')': '.#...|..#..|...#.|...#.|...#.|..#..|.#...',
  '*': '.....|..#..|#.#.#|.###.|#.#.#|..#..',
  '+': '.....|..#..|..#..|#####|..#..|..#..',
  ',': '.....|.....|.....|.....|.....|.##..|..#..|.#...',
  '-': '.....|.....|.....|#####',
  '.': '.....|.....|.....|.....|.....|.##..|.##..',
  '/': '....#|....#|...#.|..#..|.#...|#....|#....',
  '0': '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.',
  '1': '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  '2': '.###.|#...#|....#|...#.|..#..|.#...|#####',
  '3': '#####|...#.|..#..|...#.|....#|#...#|.###.',
  '4': '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.',
  '5': '#####|#....|####.|....#|....#|#...#|.###.',
  '6': '..##.|.#...|#....|####.|#...#|#...#|.###.',
  '7': '#####|....#|...#.|..#..|.#...|.#...|.#...',
  '8': '.###.|#...#|#...#|.###.|#...#|#...#|.###.',
  '9': '.###.|#...#|#...#|.####|....#|...#.|.##..',
  ':': '.....|.##..|.##..|.....|.##..|.##..',
  ';': '.....|.##..|.##..|.....|.##..|..#..|.#...',
  '<': '...#.|..#..|.#...|#....|.#...|..#..|...#.',
  '=': '.....|.....|#####|.....|#####',
  '>': '.#...|..#..|...#.|....#|...#.|..#..|.#...',
  '?': '.###.|#...#|....#|...#.|..#..|.....|..#..',
  '@': '.###.|#...#|#.###|#.#.#|#.###|#....|.####',
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#',
  B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  C: '.###.|#...#|#....|#....|#....|#...#|.###.',
  D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
  E: '#####|#....|#....|####.|#....|#....|#####',
  F: '#####|#....|#....|####.|#....|#....|#....',
  G: '.###.|#...#|#....|#.###|#...#|#...#|.####',
  H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  I: '.###.|..#..|..#..|..#..|..#..|..#..|.###.',
  J: '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
  K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
  L: '#....|#....|#....|#....|#....|#....|#####',
  M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#',
  N: '#...#|#...#|##..#|#.#.#|#..##|#...#|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  P: '####.|#...#|#...#|####.|#....|#....|#....',
  Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#',
  R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  S: '.####|#....|#....|.###.|....#|....#|####.',
  T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
  V: '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  W: '#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.',
  X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..',
  Z: '#####|....#|...#.|..#..|.#...|#....|#####',
  '[': '.###.|.#...|.#...|.#...|.#...|.#...|.###.',
  '\\': '#....|#....|.#...|..#..|...#.|....#|....#',
  ']': '.###.|...#.|...#.|...#.|...#.|...#.|.###.',
  '^': '..#..|.#.#.|#...#',
  _: '.....|.....|.....|.....|.....|.....|.....|#####',
  '`': '.#...|..#..|...#.',
  a: '.....|.....|.###.|....#|.####|#...#|.####',
  b: '#....|#....|####.|#...#|#...#|#...#|####.',
  c: '.....|.....|.###.|#....|#....|#...#|.###.',
  d: '....#|....#|.####|#...#|#...#|#...#|.####',
  e: '.....|.....|.###.|#...#|#####|#....|.###.',
  f: '..##.|.#..#|.#...|####.|.#...|.#...|.#...',
  g: '.....|.....|.####|#...#|#...#|.####|....#|.###.',
  h: '#....|#....|#.##.|##..#|#...#|#...#|#...#',
  i: '..#..|.....|.##..|..#..|..#..|..#..|.###.',
  j: '...#.|.....|..##.|...#.|...#.|...#.|#..#.|.##..',
  k: '#....|#....|#..#.|#.#..|##...|#.#..|#..#.',
  l: '.##..|..#..|..#..|..#..|..#..|..#..|.###.',
  m: '.....|.....|####.|#.#.#|#.#.#|#.#.#|#.#.#',
  n: '.....|.....|#.##.|##..#|#...#|#...#|#...#',
  o: '.....|.....|.###.|#...#|#...#|#...#|.###.',
  p: '.....|.....|####.|#...#|#...#|####.|#....|#....',
  q: '.....|.....|.####|#...#|#...#|.####|....#|....#',
  r: '.....|.....|#.##.|##..#|#....|#....|#....',
  s: '.....|.....|.####|#....|.###.|....#|####.',
  t: '.#...|.#...|####.|.#...|.#...|.#..#|..##.',
  u: '.....|.....|#...#|#...#|#...#|#..##|.##.#',
  v: '.....|.....|#...#|#...#|#...#|.#.#.|..#..',
  w: '.....|.....|#...#|#...#|#.#.#|#.#.#|.#.#.',
  x: '.....|.....|#...#|.#.#.|..#..|.#.#.|#...#',
  y: '.....|.....|#...#|#...#|#...#|.####|....#|.###.',
  z: '.....|.....|#####|...#.|..#..|.#...|#####',
  '{': '...##|..#..|..#..|.#...|..#..|..#..|...##',
  '|': '..#..|..#..|..#..|..#..|..#..|..#..|..#..|..#..',
  '}': '##...|..#..|..#..|...#.|..#..|..#..|##...',
  '~': '.....|.....|.#...|#.#.#|...#.',
};

function fontSheet() {
  const img = new Img(16 * 6, 6 * 8);
  for (let code = 32; code <= 126; code++) {
    const ch = String.fromCharCode(code);
    const rows = G[ch].split('|');
    const i = code - 32;
    const ox = (i % 16) * 6, oy = Math.floor(i / 16) * 8;
    rows.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) if (r[x] === '#') img.set(ox + x, oy + y, C.white);
    });
  }
  // the font is pure white so it can be tinted (modulate) to any colour
  const data = new Uint8ClampedArray(img.w * img.h * 4);
  img.px.forEach((c, k) => {
    if (c) data.set([255, 255, 255, 255], k * 4);
  });
  return { w: img.w, h: img.h, data };
}

const fontTiles: Record<string, number> = {};
for (let code = 32; code <= 126; code++) fontTiles[String.fromCharCode(code)] = code - 32;

// ---------------------------------------------------------------------------------------- panel
// The classic JRPG window: a 2 px light-silver border with rounded 2 px corners, a dark keyline on
// either side of it, and a deep blue body that darkens from top to bottom. Every row of the body is a
// single colour, so the nine-slice edges and centre stretch without smearing a pattern.
const PANEL_CORNER = [
  '..ooo', //
  '.oAAA',
  'oAABB',
  'oABnn',
  'oABn.',
];
const { water: WAT, navy: NAV } = R5;
const PANEL_BODY = [
  WAT[2], WAT[2], NAV[2], NAV[2], // rows 4-7 (top slice, fixed)
  NAV[2], C.blu1, WAT[1], WAT[1], NAV[1], NAV[1], C.blu0, C.blu0, // rows 8-15 (centre, stretched: each row becomes a band)
  WAT[0], WAT[0], NAV[0], NAV[0], // rows 16-19 (bottom slice, fixed)
];
function panel() {
  const img = new Img(24, 24);
  const lit = { o: C.ink2, A: R5.steel[4], B: R5.steel[3], n: R5.navy[0] };
  const shade = { o: C.ink2, A: R5.steel[3], B: R5.steel[2], n: R5.navy[0] };
  for (let y = 0; y < 24; y++)
    for (let x = 0; x < 24; x++) {
      const fx = x < 12 ? x : 23 - x, fy = y < 12 ? y : 23 - y;
      let ch: string;
      if (fx < 5 && fy < 5) ch = PANEL_CORNER[fy][fx];
      else if (fy < 4 && fy <= fx) ch = 'oABn'[fy];
      else if (fx < 4) ch = 'oABn'[fx];
      else ch = '.';
      if (ch === '.') {
        if (fx >= 4 && fy >= 4) img.set(x, y, PANEL_BODY[y - 4]);
        continue;
      }
      // light from the top-left: the bottom and right of the frame take the darker silver
      const onBottom = y >= 12 && fy <= fx, onRight = x >= 12 && fx < fy;
      const bottomLeftDiag = y >= 12 && x < 12 && fx === fy;
      const pal = onBottom || onRight || bottomLeftDiag ? shade : lit;
      img.set(x, y, pal[ch as keyof typeof pal]);
    }
  return img;
}

// ---------------------------------------------------------------------------------------- cursor
function cursorFrames() {
  const lg = { o: C.ink2, W: R5.ash[4], s: R5.steel[3], d: R5.steel[2] };
  // a white pointing hand (index finger to the right, curled fingers below); fingertip at column 6, rows 2-3
  const hand = grid(
    `
    .oo....
    oWWoooo
    oWWWWWo
    oWWsooo
    oWWWWo.
    osWsoo.
    osWdo..
    .ooo...
  `,
    lg,
  );
  const f0 = new Img(8, 8), f1 = new Img(8, 8);
  blit(f0, hand, 0, 0);
  blit(f1, hand, 1, 0);
  return [f0, f1];
}

// ---------------------------------------------------------------------------------------- bars
type BarKind = 'hp' | 'mp' | 'atb' | 'atb_full' | 'stagger' | 'empty' | 'frame';
/** fill rows 1-4 inside the frame: highlight, two body rows, shade */
const BAR_ROWS: Record<Exclude<BarKind, 'frame'>, number[]> = {
  hp: [R5.forest[4], R5.forest[3], R5.forest[3], R5.forest[2]],
  mp: [R5.crystal[4], R5.crystal[3], R5.crystal[3], R5.crystal[2]],
  atb: [R5.gold[4], R5.gold[3], R5.gold[3], R5.gold[2]],
  atb_full: [C.white, R5.gold[4], R5.gold[4], R5.gold[3]],
  stagger: [R5.gold[3], R5.crimson[3], R5.crimson[2], R5.crimson[1]],
  empty: [C.ink2, R5.navy[0], R5.navy[0], R5.navy[1]],
};
function bar(kind: BarKind) {
  const img = new Img(48, 6);
  if (kind === 'frame') {
    // a silver rim with rounded ends; the 46×4 interior stays transparent
    hline(img, 1, 46, 0, R5.steel[3]);
    hline(img, 1, 46, 5, R5.steel[1]);
    vline(img, 0, 1, 4, R5.steel[2]);
    vline(img, 47, 1, 4, R5.steel[1]);
    img.set(1, 0, R5.steel[4]);
    img.set(0, 1, R5.steel[3]);
    return img;
  }
  const r = BAR_ROWS[kind];
  for (let k = 0; k < 4; k++) hline(img, 1, 46, 1 + k, r[k]);
  if (kind === 'atb')
    for (let x = 8; x < 46; x += 8) {
      vline(img, x, 1, 4, R5.gold[1]);
      img.set(x + 1, 1, C.white);
    }
  if (kind === 'atb_full') for (let x = 8; x < 46; x += 8) vline(img, x, 2, 4, R5.gold[2]);
  if (kind === 'stagger')
    for (let x = 3; x < 46; x += 6) {
      img.set(x, 2, R5.gold[4]);
      img.set(x + 1, 3, R5.gold[3]);
    }
  if (kind === 'empty') for (let x = 2; x < 46; x += 8) img.set(x, 4, R5.navy[2]);
  return img;
}

// ---------------------------------------------------------------------------------------- module
const FONT: SheetDef = {
  id: 'font_pixel',
  kind: 'font',
  title: 'Pixel font (6×8)',
  file: 'assets/ui/font_pixel.png',
  frameW: 6,
  frameH: 8,
  cols: 16,
  rows: 6,
  tiles: fontTiles,
  notes:
    'Printable ASCII 32–126, white so it can be tinted. In Godot import it as Font Data (Image Font): columns 16, rows 6, character ranges "32-126"; capitals are 7 px tall with a 1 px descender row.',
};

const BAR_KINDS: BarKind[] = ['hp', 'mp', 'atb', 'atb_full', 'stagger', 'empty', 'frame'];

export const ART: ArtModule = {
  sheets: [
    { def: FONT, render: fontSheet },
    {
      def: {
        id: 'ui_panel',
        kind: 'ui',
        title: 'Window panel (nine-slice)',
        file: 'assets/ui/panel.png',
        frameW: 24,
        frameH: 24,
        cols: 1,
        rows: 1,
        notes:
          'The classic JRPG window: a deep blue body that darkens from top to bottom inside a 2 px light-silver border with rounded corners. A 24×24 nine-slice with 8 px margins: NinePatchRect patch_margin_left/top/right/bottom = 8, or a StyleBoxTexture with texture_margin_* = 8, axis_stretch = Stretch (keeps the gradient smooth) and content_margin_* about 6 so text clears the border. Draw white text with a 1 px dark shadow on it.',
      },
      render: () => toRGBA(panel()),
    },
    {
      def: {
        id: 'ui_cursor',
        kind: 'ui',
        title: 'Menu cursor',
        file: 'assets/ui/cursor.png',
        frameW: 8,
        frameH: 8,
        cols: 2,
        rows: 1,
        anims: { bob: { frames: [0, 1], fps: 4, loop: true } },
        notes: 'A white pointing hand that nudges right and back (bob). The fingertip is at (6, 3) in frame 0; place it just left of the selected menu item.',
      },
      render: () => {
        const [a, b] = cursorFrames();
        const o = new Img(16, 8);
        blit(o, a, 0, 0);
        blit(o, b, 8, 0);
        return toRGBA(o);
      },
    },
    {
      def: {
        id: 'ui_bars',
        kind: 'ui',
        title: 'Gauge bars',
        file: 'assets/ui/bars.png',
        frameW: 48,
        frameH: 6,
        cols: 1,
        rows: 7,
        tiles: { hp_fill: 0, mp_fill: 1, atb_fill: 2, atb_full: 3, stagger_fill: 4, empty: 5, frame: 6 },
        notes:
          'Gauges with a dark trough and bright fills: HP green, MP crystal, ATB gold segments (atb_full brightens when the gauge is ready), stagger crimson with gold. For a TextureProgressBar use an AtlasTexture per row: texture_under = empty, texture_progress = a fill, texture_over = frame. Fills sit inside the 1 px silver frame (46×4 interior); tint the HP fill yellow and red with modulate as HP drops.',
      },
      render: () => {
        const o = new Img(48, 42);
        BAR_KINDS.forEach((k, i) => blit(o, bar(k), 0, i * 6));
        return toRGBA(o);
      },
    },
  ],
};
