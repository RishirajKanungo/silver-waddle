// The game's title logo: "SHARDBOUND" in bold gold lettering with a light steel rim and a dark outline,
// set over a tall crystal shard and a steel blade, in the manner of a JRPG title screen.
import type { ArtModule } from '../types';
import { R5, Img, hline, line, poly, toRGBA } from './lib';
import { INK, WHITE, crystal, twinkle } from './fxui_kit';

const { steel: STL, gold: GLD, crystal: CRY, navy: NAV } = R5;
const W = 160, H = 48;

/**
 * Display letters, 11×15: each is a 5×7 design scaled 2× and thickened one pixel right and down, so
 * every stem is 3 px. Only the letters of the title are needed.
 */
const BASE: Record<string, string> = {
  S: '.####|#...#|#....|.###.|....#|#...#|.###.',
  H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#',
  R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
  B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
  N: '#...#|##..#|##..#|#.#.#|#..##|#..##|#...#',
};
function letter(ch: string): Img {
  const rows = BASE[ch].split('|');
  const img = new Img(11, 15);
  rows.forEach((r, y) => {
    for (let x = 0; x < 5; x++)
      if (r[x] === '#') for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) img.set(x * 2 + i, y * 2 + j, 1);
  });
  return img;
}

function logo() {
  const img = new Img(W, H);
  // ------------------------------------------------------------------- the crystal shard behind
  const cx = 80;
  // side shards first (behind the main one)
  crystal(img, [[66, 10], [71, 4], [74, 12], [72, 40], [68, 40]], [71, 4], [70, 40], CRY, CRY[4]);
  crystal(img, [[86, 12], [89, 4], [94, 10], [92, 40], [88, 40]], [89, 4], [90, 40], CRY, CRY[4]);
  // the main shard: a crown of facets on top, three long faces (lit, middle, shadow) and a point below
  poly(img, [[cx - 10, 10], [cx - 3, 0], [cx + 3, 0], [cx + 10, 10], [cx + 8, 40], [cx, 47], [cx - 8, 40]], (x, y) => {
    const u = x + 0.5 - cx;
    if (y < 10) {
      // crown facets
      if (u < -3 + y * 0.1) return y < 5 ? CRY[4] : CRY[3];
      if (u < 3) return y < 4 ? WHITE : CRY[4];
      return y < 6 ? CRY[3] : CRY[2];
    }
    if (u < -3) return y < 22 ? CRY[3] : CRY[2];
    if (u < 3) return y < 22 ? CRY[4] : CRY[3];
    return y < 30 ? CRY[2] : CRY[1];
  });
  hline(img, cx - 9, cx + 9, 10, CRY[4]);
  line(img, cx - 3, 1, cx - 3, 44, CRY[4]);
  line(img, cx + 3, 1, cx + 3, 44, CRY[2]);
  img.set(cx - 1, 2, WHITE);
  img.set(cx - 6, 7, WHITE);
  // outline the crystals in their own darkest shade
  const shards = img.clone();
  shards.each((x, y) => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!shards.get(x + dx, y + dy)) img.set(x + dx, y + dy, CRY[0]);
  });

  // ------------------------------------------------------------------- the blade under the title
  const by = 37;
  hline(img, 8, 151, by, STL[4]);
  hline(img, 8, 151, by + 1, STL[3]);
  hline(img, 9, 150, by + 2, STL[2]);
  line(img, 151, by, 155, by + 1, STL[4]);
  line(img, 151, by + 2, 155, by + 1, STL[2]);
  img.set(156, by + 1, STL[3]);
  // the hilt on the left: guard, grip, pommel
  for (let y = by - 3; y <= by + 5; y++) {
    img.set(8, y, GLD[3]);
    img.set(9, y, GLD[2]);
  }
  hline(img, 3, 7, by + 1, NAV[2]);
  hline(img, 3, 7, by, NAV[3]);
  hline(img, 3, 7, by + 2, NAV[1]);
  img.set(2, by + 1, GLD[3]);
  img.set(1, by + 1, GLD[2]);
  img.set(2, by, GLD[4]);
  // outline blade and hilt
  const blade = new Img(W, H);
  img.each((x, y, c) => {
    if (y >= by - 3 && y <= by + 5 && (x < 66 || x > 94) && c !== CRY[0]) blade.set(x, y, c);
  });
  blade.each((x, y) => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!blade.get(x + dx, y + dy) && !img.get(x + dx, y + dy)) img.set(x + dx, y + dy, INK);
  });

  // ------------------------------------------------------------------- the lettering
  const word = 'SHARDBOUND';
  const lw = 11, gap = 2;
  const total = word.length * lw + (word.length - 1) * gap;
  const x0 = Math.floor((W - total) / 2), y0 = 15;
  const mask = new Img(W, H);
  [...word].forEach((ch, i) => {
    const L = letter(ch);
    L.each((x, y) => mask.set(x0 + i * (lw + gap) + x, y0 + y, 1));
  });
  const inMask = (x: number, y: number) => mask.get(x, y) === 1;
  // extrusion: a 2 px navy-steel drop to the lower right
  for (let k = 2; k >= 1; k--)
    mask.each((x, y) => {
      if (!inMask(x + k, y + k)) img.set(x + k, y + k, k === 2 ? NAV[0] : STL[1]);
    });
  // steel rim (1 px) and an ink outline (1 px) around the rim
  const rimCells: [number, number][] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (inMask(x, y)) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => inMask(x + dx, y + dy))) rimCells.push([x, y]);
    }
  const isRim = new Set(rimCells.map(([x, y]) => y * W + x));
  for (const [x, y] of rimCells) {
    const below = y > y0 + 7;
    img.set(x, y, below ? STL[3] : STL[4]);
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (inMask(x, y) || isRim.has(y * W + x)) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isRim.has((y + dy) * W + x + dx) && x + dx >= 0 && x + dx < W)) {
        const cur = img.get(x, y);
        // keep the extrusion visible on the lower right; outline everything else
        if (cur === NAV[0] || cur === STL[1]) continue;
        img.set(x, y, INK);
      }
    }
  // gold face: a vertical gradient with a bright band at the top and a bevel on each stroke
  mask.each((x, y) => {
    const t = (y - y0) / 14;
    let c = t < 0.34 ? GLD[4] : t < 0.7 ? GLD[3] : GLD[2];
    if (!inMask(x, y - 1)) c = t < 0.34 ? WHITE : GLD[4];
    else if (!inMask(x, y + 1)) c = GLD[1];
    else if (!inMask(x + 1, y) && t >= 0.34) c = t < 0.7 ? GLD[2] : GLD[1];
    img.set(x, y, c);
  });

  // ------------------------------------------------------------------- sparkles
  twinkle(img, cx - 3, 4, 3, WHITE, CRY[4], CRY[3]);
  twinkle(img, 148, 11, 2, WHITE, GLD[4], GLD[3]);
  twinkle(img, 12, 9, 2, WHITE, CRY[4], CRY[3]);
  twinkle(img, 100, 44, 1, WHITE, CRY[3]);
  twinkle(img, 58, 43, 1, WHITE, GLD[3]);
  return img;
}


export const ART: ArtModule = {
  sheets: [
    {
      def: {
        id: 'logo_shardbound',
        kind: 'art',
        title: 'Shardbound logo',
        file: 'assets/ui/logo.png',
        frameW: W,
        frameH: H,
        cols: 1,
        rows: 1,
        notes:
          'The title logo: bold gold lettering with a light steel rim, a dark outline and a navy drop, over a tall crystal shard and a steel blade. Transparent background; show it on the title screen with a TextureRect (filter off, integer scale).',
      },
      render: () => toRGBA(logo()),
    },
  ],
};
