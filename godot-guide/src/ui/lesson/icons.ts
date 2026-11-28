// Pixel-art UI icons for the lesson pages, authored as character grids in the game's v2 palette.
// Only fills are drawn by hand: an ink outline is added automatically around every shape (the same
// "sel-out on the background side" rule the sprites follow), so each grid keeps a 1 px empty margin.
// Rendered as inline SVG rects (crisp at any integer scale) or as a CSS data URI.

/** Hex colours from the v2 ramps in src/art/data/lib.ts (kept in sync by hand; this file is UI only). */
const PAL: Record<string, string> = {
  k: '#120d1c', // ink2 outline
  w: '#f4f8ff', W: '#c8d2e6', // ash 4 / 3
  s: '#b4c0d8', S: '#76829e', // steel 3 / 2
  g: '#ffd650', G: '#d8a020', y: '#fff6b4', // gold 3 / 2 / 4
  r: '#e65a48', R: '#b02a3a', // crimson 3 / 2
  b: '#5a82cc', B: '#36519a', l: '#a0c6f2', // navy 3 / 2 / 4
  c: '#66e6d8', C: '#1ea6b8', x: '#d4fff2', // crystal 3 / 2 / 4
  n: '#c0824a', N: '#8a5230', // leather 3 / 2
  p: '#f6deae', P: '#d6ac74', // earth 4 / 3 (parchment)
  v: '#b48cff', V: '#7a46d6', // violet 3 / 2
  e: '#5cae46', E: '#2c7a3c', f: '#aee070', // forest 3 / 2 / 4
  m: '#f08ab8', M: '#c04a86', // rose 3 / 2
  o: '#e68a48', O: '#b8522c', // terracotta 3 / 2
};

const GRIDS = {
  // ---------------------------------------------------------------- cell kinds
  book: [
    '............',
    '..BBBBBBBB..',
    '..BbbbbbbBw.',
    '..BbBggBbBw.',
    '..BbgxcgbBw.',
    '..BbBggBbBw.',
    '..BbbbbbbBw.',
    '..BbbbbbbBw.',
    '..BbbbbbbBw.',
    '..BBBBBBBBw.',
    '...wwwwwwww.',
    '............',
  ],
  gamepad: [
    '............',
    '............',
    '............',
    '..llllllll..',
    '.bbwbbbbrbb.',
    '.bwwwbbgbeb.',
    '.bbwbbbbcbb.',
    '.bBBBBBBBBb.',
    '.BB......BB.',
    '............',
    '............',
    '............',
  ],
  wrench: [
    '............',
    '........ss..',
    '.........ss.',
    '......s..ss.',
    '......sssss.',
    '.....sSsss..',
    '....sSs.....',
    '...sSs......',
    '..sSs.......',
    '.sSs........',
    '.SS.........',
    '............',
  ],
  scroll: [
    '............',
    '.NnnnnnnnnN.',
    '..pppppppp..',
    '..pvvBBBpp..',
    '..pppppppp..',
    '..pCCCCppp..',
    '..pppppppp..',
    '..pBBvvvBp..',
    '..pppppppp..',
    '..PPPPPPPP..',
    '.NnnnnnnnnN.',
    '............',
  ],
  question: [
    '............',
    '....llll....',
    '..llwwwwbb..',
    '.lbwwbbwwbb.',
    '.bbbbbbwwbb.',
    '.bbbbbwwbbb.',
    '.bbbbwwbbbb.',
    '.bbbbbbbbbb.',
    '.BbbbwwbbbB.',
    '..BBbwwbBB..',
    '....BBBB....',
    '............',
  ],
  abacus: [
    '............',
    '.nnnnnnnnnn.',
    '.nrrSSSSggn.',
    '.nNNNNNNNNn.',
    '.nSSbbSSSSn.',
    '.nNNNNNNNNn.',
    '.nSSSrrSSSn.',
    '.nNNNNNNNNn.',
    '.nggSSSSeen.',
    '.nnnnnnnnnn.',
    '.N........N.',
    '............',
  ],
  sigma: [
    '............',
    '..vvvvvvvv..',
    '...vv....v..',
    '....vv......',
    '.....vv.....',
    '......vv....',
    '.....VV.....',
    '....VV......',
    '...VV....V..',
    '..VVVVVVVV..',
    '............',
    '............',
  ],
  hammer: [
    '............',
    '..ssssssss..',
    '.sswsssssSS.',
    '.SSSSnNSSSS.',
    '.....nN.....',
    '.....nN.....',
    '.....nN.....',
    '.....nN.....',
    '.....nN.....',
    '.....NN.....',
    '............',
    '............',
  ],
  quill: [
    '............',
    '........www.',
    '.......wwwW.',
    '......wwwW..',
    '.....wwwW...',
    '....wwwW....',
    '...wwWW.....',
    '...WW.......',
    '..S.........',
    '.S..........',
    '............',
    '............',
  ],
  brain: [
    '............',
    '...mmmmmm...',
    '..mmMmmMmm..',
    '.mmMmmmmMmm.',
    '.mmmmMMmmmm.',
    '.mMmmmmmMmm.',
    '.mmmMmmmmMm.',
    '..mmmmMmmm..',
    '...MMMMMM...',
    '.....MM.....',
    '............',
    '............',
  ],
  speech: [
    '............',
    '..wwwwwwww..',
    '.wwwwwwwwww.',
    '.wwwwwwwwww.',
    '.wwBwwBwwBw.',
    '.wwwwwwwwww.',
    '.WWwwwwwwWW.',
    '..WWWWWWWW..',
    '..WW........',
    '.W..........',
    '............',
    '............',
  ],
  chest: [
    '............',
    '............',
    '..nnnnnnnn..',
    '.nnnnnnnnnn.',
    '.gggggggggg.',
    '.nNnnggnnNn.',
    '.nNnngGnnNn.',
    '.nNnnnnnnNn.',
    '.nNnnnnnnNn.',
    '.GGGGGGGGGG.',
    '............',
    '............',
  ],
  // ---------------------------------------------------------------- callout tones
  crystal: [
    '............',
    '............',
    '.....cc.....',
    '....cxcC....',
    '...cxccCC...',
    '..cxcccCCC..',
    '..ccccCCCC..',
    '...ccCCCC...',
    '....cCCC....',
    '.....CC.....',
    '............',
    '............',
  ],
  bulb: [
    '............',
    '....gggg....',
    '...gyyggg...',
    '..gyggggGg..',
    '..ggggggGg..',
    '..gggggGGg..',
    '...ggggGg...',
    '....gGGg....',
    '....SSSS....',
    '....ssss....',
    '.....SS.....',
    '............',
  ],
  sword: [
    '............',
    '.........ss.',
    '........sws.',
    '.......sws..',
    '......sws...',
    '.....sws....',
    '..g.sws.....',
    '...gsS......',
    '...ngg......',
    '..n..g......',
    '.n..........',
    '............',
  ],
  pencil: [
    '............',
    '.........mm.',
    '........SmM.',
    '.......oSS..',
    '......ogo...',
    '.....ogo....',
    '....ogo.....',
    '...ogo......',
    '..ppo.......',
    '..pP........',
    '.k..........',
    '............',
  ],
  gear: [
    '............',
    '.....ss.....',
    '..s.ssss.s..',
    '..ssssssss..',
    '..sss..sss..',
    '.ssS....Sss.',
    '.sSS....SSs.',
    '..SSS..SSS..',
    '..SSSSSSSS..',
    '..S.SSSS.S..',
    '.....SS.....',
    '............',
  ],
  shield: [
    '............',
    '.ssssssssss.',
    '.srrrwwrrrs.',
    '.srrrwwrrrs.',
    '.srrrwwrrrs.',
    '.srrrwwrrrs.',
    '.sRrrrrrrRs.',
    '..sRrwwrRs..',
    '..sRRwwRRs..',
    '...sRRRRs...',
    '....ssss....',
    '............',
  ],
  ribbon: [
    '............',
    '...rrrrrr...',
    '...rwrrrr...',
    '...rwrrrr...',
    '...rrrrrr...',
    '...rrrrrr...',
    '...rrrrrr...',
    '...rRrrRr...',
    '...RR..RR...',
    '...R....R...',
    '............',
    '............',
  ],
  parchment: [
    '............',
    '..NnnnnnnN..',
    '..pppppppp..',
    '..pPPPPPpp..',
    '..pppppppp..',
    '..pPPPPppp..',
    '..pppppppp..',
    '..pPPPPPPp..',
    '..pppppRRp..',
    '..PPPPPRRP..',
    '..NnnnnnnN..',
    '............',
  ],
  // ---------------------------------------------------------------- UI
  clock: [
    '............',
    '....wwww....',
    '..wwwwwwww..',
    '.wwwwBwwwww.',
    '.wwwwBwwwww.',
    '.wwwwBBBwww.',
    '.wwwwwwwwww.',
    '.WwwwwwwwwW.',
    '..WWwwwwWW..',
    '....WWWW....',
    '............',
    '............',
  ],
  check: [
    '............',
    '............',
    '.........ee.',
    '........eeE.',
    '.......eeE..',
    '.ee...eeE...',
    '.eEe.eeE....',
    '..eEeeE.....',
    '...eEE......',
    '....E.......',
    '............',
    '............',
  ],
  lock: [
    '............',
    '....SSSS....',
    '...S....S...',
    '...S....S...',
    '..gggggggg..',
    '..ggggyggg..',
    '..gggk.ggg..',
    '..gggk.ggg..',
    '..ggggkggg..',
    '..GGGGGGGG..',
    '............',
    '............',
  ],
  hand: [
    '............',
    '............',
    '..wwww......',
    '.wwwwwwwwww.',
    '.Wwwwwwwwww.',
    '.WwwwwWWWW..',
    '.Wwwwwwww...',
    '.WwwwwWWW...',
    '.Wwwwwww....',
    '..WWWWWW....',
    '............',
    '............',
  ],
  sparkle: [
    '...........',
    '.....g.....',
    '.....g.....',
    '....gyg....',
    '...gyyyg...',
    '.ggyyyyygg.',
    '...gyyyg...',
    '....gyg....',
    '.....g.....',
    '.....g.....',
    '...........',
  ],
  gem: [
    '........',
    '...cc...',
    '..cxcC..',
    '.cxccCC.',
    '.ccCCCC.',
    '..cCCC..',
    '...CC...',
    '........',
  ],
  flag: [
    '............',
    '..wrrrrrr...',
    '..Srrwrrrr..',
    '..Srrrrrr...',
    '..SRRRRR....',
    '..S.........',
    '..S.........',
    '..S.........',
    '..S.........',
    '.SSS........',
    '............',
    '............',
  ],
  star: [
    '............',
    '.....gg.....',
    '.....gg.....',
    '....gyyg....',
    '.gggyyyyggg.',
    '..ggyyyygg..',
    '...gyyyyg...',
    '...ggGGgg...',
    '..ggG..Ggg..',
    '..gG....Gg..',
    '............',
    '............',
  ],
} as const;

export type IconName = keyof typeof GRIDS;

type Px = [x: number, y: number, color: string];
const cache = new Map<string, { w: number; h: number; px: Px[] }>();

/** The icon's pixels with the automatic outline (4-neighbour, ink2). */
export function iconPixels(name: IconName) {
  const hit = cache.get(name);
  if (hit) return hit;
  const g = GRIDS[name] as readonly string[];
  const h = g.length, w = g[0].length;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : g[y][x]);
  const px: Px[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ch = at(x, y);
      if (ch !== '.') px.push([x, y, PAL[ch] ?? PAL.k]);
      else if ([at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((n) => n !== '.' && n !== 'k')) px.push([x, y, PAL.k]);
    }
  const out = { w, h, px };
  cache.set(name, out);
  return out;
}

/** SVG markup: horizontal runs of one colour are merged into one rect. */
export function iconSvg(name: IconName): string {
  const { w, h, px } = iconPixels(name);
  const rows = new Map<number, Px[]>();
  for (const p of px) (rows.get(p[1]) ?? rows.set(p[1], []).get(p[1])!).push(p);
  let body = '';
  for (const [y, ps] of rows) {
    ps.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < ps.length; ) {
      let j = i + 1;
      while (j < ps.length && ps[j][0] === ps[j - 1][0] + 1 && ps[j][2] === ps[i][2]) j++;
      body += `<rect x="${ps[i][0]}" y="${y}" width="${j - i}" height="1" fill="${ps[i][2]}"/>`;
      i = j;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${body}</svg>`;
}

const uris = new Map<string, string>();
/** CSS url() value for an icon, for ::before badges on markup this module does not render. */
export function iconUri(name: IconName) {
  let u = uris.get(name);
  if (!u) {
    u = `url("data:image/svg+xml,${encodeURIComponent(iconSvg(name))}")`;
    uris.set(name, u);
  }
  return u;
}

export const iconSize = (name: IconName) => {
  const { w, h } = iconPixels(name);
  return { w, h };
};
