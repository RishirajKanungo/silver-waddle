// Dialogue portraits (48×48 busts facing slightly right) for Elder Maren and the merchant girl, in four
// expressions: neutral, smile, worried, surprised. Built in layers, each with its own sel-out, then the
// face is painted per expression. Helper module, no ART.
import { C, Img, R5, blit, ellipse, line, poly, type Ramp } from './lib';
import { INK, formShade, inkShadowEdge, maskOf, rampOut } from './bestiary_kit';

export type Expr = 'neutral' | 'smile' | 'worried' | 'surprised';
export const EXPRESSIONS: Expr[] = ['neutral', 'smile', 'worried', 'surprised'];
type P2 = [number, number];
const N = 48;
const SK = R5.skin;

/** fill a polygon/ellipse mask, then shade it as a form with the given ramp */
function shape(draw: (m: Img) => void, ramp: Ramp, o: Parameters<typeof formShade>[2] = {}): Img {
  const m = new Img(N, N);
  draw(m);
  return formShade(m, ramp, o);
}
const polyM = (pts: P2[]) => (m: Img) => poly(m, pts, 1);
const layer = (...parts: Img[]) => {
  const o = new Img(N, N);
  for (const p of parts) blit(o, p, 0, 0);
  return o;
};

// ------------------------------------------------------------------------------------------ the face
interface FaceSpec {
  iris: Ramp;
  brow: number;
  /** near (left) and far (right) eye: top-left of the lash row */
  near: P2;
  far: P2;
  mouth: P2;
  age?: boolean;
  freckles?: boolean;
}
function head(): Img {
  const m = new Img(N, N);
  ellipse(m, 24.5, 22.5, 8.6, 9, 1);
  poly(m, [[16.5, 23], [33, 23], [32, 28], [29, 32.2], [26.5, 33.4], [22.5, 31.8], [18.2, 28]], 1);
  // the ear on the near side
  ellipse(m, 16.4, 25, 1.7, 2.6, 1);
  const o = new Img(N, N);
  m.each((x, y) => {
    // cel shading: lit face, a shadow band down the far cheek and under the jaw
    const far = x >= 31 - Math.max(0, (y - 22) * 0.35) || (x >= 30 && y < 20);
    let c = far ? SK[2] : SK[3];
    if (x <= 17 && y >= 23 && y <= 27) c = x === 16 && y === 25 ? SK[1] : SK[2]; // ear
    if (y >= 31 && x <= 23) c = SK[2];
    o.set(x, y, c);
  });
  // soft light on the near cheek
  for (const [x, y] of [[19, 27], [20, 27], [20, 28]] as P2[]) o.set(x, y, SK[4]);
  return o;
}
function neck(): Img {
  const o = new Img(N, N);
  poly(o, [[21.5, 30], [28, 30], [28.5, 39], [21, 39]], SK[2]);
  // the jaw's cast shadow
  for (let x = 21; x <= 28; x++) for (let y = 31; y <= 34; y++) if (o.get(x, y) && y <= 32 + (x > 25 ? 1 : 0)) o.set(x, y, SK[1]);
  return o;
}
/** eyes, brows, nose and mouth for one expression, painted straight onto the head layer */
function paintFace(img: Img, f: FaceSpec, e: Expr) {
  const I = f.iris;
  const [nx, ny] = f.near, [fx, fy] = f.far;
  const lid = (x: number, y: number, w: number, outer: -1 | 1) => {
    for (let i = 0; i < w; i++) img.set(x + i, y, INK);
    img.set(outer < 0 ? x - 1 : x + w, y + 1, INK); // lash flick at the outer corner
  };
  const openEye = (x: number, y: number, w: number, outer: -1 | 1, wide = false) => {
    const top = wide ? y - 1 : y;
    lid(x, top, w, outer);
    // iris looks right (towards where she faces); sclera shows on the left
    for (let j = 1; j <= (wide ? 4 : 3); j++)
      for (let i = 0; i < w; i++) {
        const sclera = i === 0 && w >= 4;
        let c = sclera ? R5.ash[4] : j === 1 ? I[1] : j === 2 ? I[2] : I[3];
        if (wide && (i === 0 || i === w - 1 || j === 4)) c = R5.ash[4];
        if (wide && j === 1) c = R5.ash[4];
        img.set(x + i, top + j, c);
      }
    // catch light
    img.set(x + (w >= 4 ? 2 : 1), top + (wide ? 2 : 1), C.white);
    if (wide) img.set(x + (w >= 4 ? 2 : 1), top + 3, INK);
    // lower lid
    for (let i = w >= 4 ? 1 : 0; i < w - 1; i++) img.set(x + i, top + (wide ? 5 : 4), SK[2]);
  };
  const happyEye = (x: number, y: number, w: number) => {
    // closed, curved up: ^
    for (let i = 0; i < w; i++) img.set(x + i, y + 1 + (i === 0 || i === w - 1 ? 1 : 0), INK);
    img.set(x + 1, y + 3, SK[2]);
  };
  // brows
  const brow = (x: number, y: number, w: number, inner: -1 | 1) => {
    for (let i = 0; i < w; i++) {
      const t = inner > 0 ? i / (w - 1) : 1 - i / (w - 1); // 0 outer .. 1 inner
      let dy = 0;
      if (e === 'smile') dy = t > 0.2 && t < 0.8 ? -1 : 0;
      if (e === 'worried') dy = t > 0.6 ? -1 : t < 0.25 ? 1 : 0;
      if (e === 'surprised') dy = -1 - (t > 0.2 && t < 0.8 ? 1 : 0);
      img.set(x + i, y + dy, f.brow);
    }
    if (e === 'worried') img.set(inner > 0 ? x + w : x - 1, y - 2, f.brow);
  };
  brow(nx - 1, ny - 2, 5, 1);
  brow(fx, fy - 2, 3, -1);
  if (e === 'smile') {
    happyEye(nx, ny, 4);
    happyEye(fx, fy, 3);
  } else {
    openEye(nx, ny, 4, -1, e === 'surprised');
    openEye(fx, fy, 3, 1, e === 'surprised');
    if (e === 'worried') {
      // lids droop at the outer corners
      img.set(nx, ny + 1, INK);
      img.set(fx + 2, fy + 1, INK);
    }
  }
  if (f.age) {
    // crow's feet, the lines under the eyes and beside the mouth
    img.set(nx - 2, ny + 2, SK[2]);
    img.set(nx - 2, ny + 3, SK[2]);
    img.set(nx + 1, ny + 5, SK[2]);
    img.set(nx + 2, ny + 5, SK[2]);
    img.set(f.mouth[0] - 3, f.mouth[1] - 1, SK[2]);
    img.set(f.mouth[0] - 3, f.mouth[1], SK[2]);
  }
  if (f.freckles) for (const [x, y] of [[nx + 1, ny + 6], [nx + 3, ny + 5], [fx - 1, fy + 6], [fx + 1, fy + 6]] as P2[]) img.set(x, y, SK[2]);
  // nose: a shadow on its far side and a lit tip
  const [mx, my] = f.mouth;
  img.set(mx + 2, my - 3, SK[2]);
  img.set(mx + 2, my - 2, SK[1]);
  img.set(mx + 1, my - 3, SK[4]);
  // blush for warm expressions
  if (e === 'smile' || e === 'surprised') {
    img.set(nx, ny + 5, R5.rose[3]);
    img.set(nx + 1, ny + 5, R5.rose[3]);
    img.set(fx + 1, fy + 5, R5.rose[3]);
  }
  // mouth
  const M: Record<Expr, [number, number, number][]> = {
    neutral: [[-1, 0, SK[1]], [0, 0, SK[1]], [1, 0, SK[1]]],
    smile: [[-2, -1, SK[1]], [-1, 0, INK], [0, 0, INK], [1, 0, INK], [2, -1, SK[1]], [0, 1, R5.crimson[2]], [-1, 1, R5.crimson[1]], [1, 1, R5.crimson[1]]],
    worried: [[-2, 1, SK[1]], [-1, 0, SK[1]], [0, 0, INK], [1, 0, SK[1]], [2, 1, SK[1]]],
    surprised: [[0, -1, INK], [-1, 0, INK], [1, 0, INK], [0, 0, R5.crimson[1]], [0, 1, INK]],
  };
  for (const [dx, dy, c] of M[e]) img.set(mx + dx, my + dy, c);
}

// ===================================================================================== Elder Maren
function elderBase(): { back: Img; body: Img; neck: Img; head: Img; front: Img; hat: Img } {
  const A = R5.ash, D = R5.dusk, F = R5.forest, L = R5.leather, G = R5.gold;
  // long silver hair gathered into a bun at the nape (behind the head)
  const back = layer(
    shape(polyM([[14, 16], [20, 13], [20, 34], [15, 37], [12, 30]]), A, { base: 2 }),
    shape((m) => ellipse(m, 12.5, 25, 4.4, 4.2, 1), A, { base: 2 }),
  );
  // bun wrap: a leather tie
  back.set(15, 24, L[2]);
  back.set(15, 25, L[1]);
  back.set(15, 26, L[2]);
  // the knitted shawl over a deep green dress
  const dress = shape(polyM([[17, 36], [32, 36], [30, 48], [19, 48]]), F, { base: 2 });
  const shawl = shape(polyM([[2, 48], [5, 41], [12, 36.5], [21, 35.5], [24.5, 44.5], [29, 35.5], [37, 36.5], [43, 41], [46, 48]]), D, { base: 2 });
  // knit rows and a fringe of tassels
  shawl.each((x, y, c) => {
    if ((y % 3 === 0 && (x + (y >> 1)) % 2 === 0) && c !== D[1]) shawl.set(x, y, D[1]);
  });
  for (let x = 3; x <= 45; x += 3) if (shawl.get(x, 47)) shawl.set(x, 47, D[3]);
  const body = layer(dress, shawl);
  // the gold brooch where the shawl crosses
  for (const [x, y, c] of [[24, 42, G[3]], [25, 42, G[2]], [24, 43, G[2]], [25, 43, G[1]], [24, 41, G[4]]] as [number, number, number][]) body.set(x, y, c);
  const hd = head();
  // hair: swept back from the face under the brim, a lock framing the near cheek
  const front = layer(
    shape(polyM([[15.5, 14], [33, 14], [33.5, 18], [29, 17.4], [24, 18.6], [19.5, 18], [17.5, 22], [17, 29], [15.4, 27], [15, 19]]), A, { base: 3, hi: 0.3 }),
  );
  // a few darker strands
  for (const [x, y] of [[18, 19], [18, 20], [21, 17], [26, 17], [30, 16], [16, 24]] as P2[]) if (front.get(x, y)) front.set(x, y, A[2]);
  // shadow of the brim across the brow
  hd.each((x, y) => {
    if (y <= 17) hd.set(x, y, SK[2]);
  });
  // the hat: a soft felt crown with a gold-buckled band, and a wide drooping brim
  const crown = shape(polyM([[15, 12], [16.5, 5.5], [21, 2.5], [28, 2.5], [32.5, 5.5], [34, 12]]), L, { base: 2 });
  for (let x = 15; x <= 34; x++) for (let y = 9; y <= 11; y++) if (crown.get(x, y)) crown.set(x, y, y === 9 ? L[1] : y === 10 ? D[3] : D[2]);
  for (const [x, y, c] of [[20, 9, G[3]], [21, 9, G[3]], [20, 10, G[2]], [21, 10, G[4]], [20, 11, G[2]], [21, 11, G[2]]] as [number, number, number][]) crown.set(x, y, c);
  const brim = new Img(N, N);
  ellipse(brim, 24.5, 13.2, 22.5, 4.2, (x, y) => {
    const t = (x - 2) / 45;
    if (y < 12.5) return t < 0.35 ? L[3] : L[2];
    return y > 14.5 ? L[1] : t < 0.25 ? L[3] : L[2];
  });
  // the brim droops at the ends
  for (const [x, y] of [[2, 15], [3, 15], [46, 15], [45, 15], [2, 16]] as P2[]) brim.set(x, y, L[1]);
  // a sprig of herbs tucked in the band
  for (const [x, y, c] of [[30, 8, F[3]], [31, 7, F[4]], [32, 6, F[3]], [31, 9, F[2]], [33, 7, R5.rose[3]]] as [number, number, number][]) crown.set(x, y, c);
  const hat = layer(rampOut(crown), rampOut(brim));
  return { back, body, neck: neck(), head: hd, front, hat };
}

// ===================================================================================== merchant girl
function merchantBase(): { back: Img; body: Img; neck: Img; head: Img; front: Img; hat: Img } {
  const H = R5.leather, W = R5.water, A = R5.ash, E = R5.earth, T = R5.terracotta;
  // ponytail falling behind the shoulder
  const back = layer(shape(polyM([[13, 17], [19, 15], [19, 28], [16, 38], [12.5, 42], [11, 34], [12.5, 26]]), H, { base: 2 }));
  // blouse with a puffed sleeve, apron bib and straps
  const blouse = shape(polyM([[4, 48], [6, 41], [12, 37], [21, 36], [24.5, 40], [28, 36], [37, 37], [42, 41], [44, 48]]), A, { base: 3 });
  const apron = shape(polyM([[18, 40], [31, 40], [31.5, 48], [17.5, 48]]), E, { base: 3 });
  const strap = (pts: P2[]) => shape(polyM(pts), E, { base: 2 });
  const body = layer(blouse, apron, strap([[17.5, 37], [19.5, 37], [19.5, 41], [17.5, 41]]), strap([[29.5, 37], [31.5, 37], [31.5, 41], [29.5, 41]]));
  // collar ribbon and the apron's pocket stitches
  for (const [x, y, c] of [[23, 38, T[3]], [24, 38, T[2]], [25, 38, T[3]], [24, 39, T[1]], [22, 39, T[2]], [26, 39, T[2]]] as [number, number, number][]) body.set(x, y, c);
  line(body, 21, 44, 28, 44, E[1]);
  // the ledger hugged at the bottom edge
  const book = new Img(N, N);
  poly(book, [[31, 42], [42, 41], [43, 48], [32, 48]], R5.navy[2]);
  for (let x = 32; x <= 42; x++) book.set(x, 42, R5.navy[3]);
  for (let y = 43; y < 48; y++) book.set(42, y, C.white);
  for (const [x, y] of [[31, 42], [32, 42], [41, 41], [42, 41]] as P2[]) book.set(x, y, R5.gold[3]);
  line(book, 34, 45, 39, 45, R5.gold[2]);
  const hd = head();
  // bangs swept to the right under the kerchief, a lock in front of the ear
  const front = shape(polyM([[16, 15], [33, 15], [33.4, 19.5], [30.5, 18.2], [28.5, 20], [26, 18.6], [23.5, 20.5], [21, 18.6], [19, 21], [18.2, 27], [17.6, 31], [16, 27], [15.4, 20]]), H, { base: 2, hi: 0.3 });
  for (const [x, y] of [[22, 18], [27, 18], [31, 17], [17, 23]] as P2[]) if (front.get(x, y)) front.set(x, y, H[3]);
  // kerchief: knotted at the back, tails fluttering, white polka dots
  const scarf = shape(polyM([[15, 17], [15.5, 11], [19, 6.5], [25, 5], [31, 6.5], [34, 11], [34.5, 16], [26, 15.2], [18, 16]]), W, { base: 3 });
  const knot = shape((m) => {
    ellipse(m, 13.5, 14.5, 2.4, 2.2, 1);
    poly(m, [[12, 15], [7, 20], [9, 21], [13, 17]], 1);
    poly(m, [[12.5, 14], [6.5, 14.5], [7.5, 16.5], [12.5, 16]], 1);
  }, W, { base: 2 });
  for (const [x, y] of [[20, 9], [26, 7], [31, 10], [23, 13], [29, 14], [17, 13], [10, 15]] as P2[]) {
    if (scarf.get(x, y)) scarf.set(x, y, C.white);
    if (knot.get(x, y)) knot.set(x, y, C.white);
  }
  // a pencil tucked behind the ear
  const pencil = new Img(N, N);
  line(pencil, 13, 20, 19, 17, R5.gold[3]);
  pencil.set(19, 17, R5.earth[4]);
  pencil.set(20, 17, INK);
  pencil.set(13, 20, R5.rose[3]);
  const hat = layer(rampOut(knot), rampOut(scarf));
  // shadow of the bangs on the forehead
  hd.each((x, y) => {
    if (y <= 19) hd.set(x, y, SK[2]);
  });
  return { back, body: layer(body, rampOut(book)), neck: neck(), head: hd, front: layer(front, rampOut(pencil)), hat };
}

const FACES: Record<'elder' | 'merchant', FaceSpec> = {
  elder: { iris: R5.leather, brow: R5.ash[2], near: [19, 22], far: [27, 22], mouth: [27, 30], age: true },
  merchant: { iris: R5.forest, brow: R5.leather[2], near: [19, 22], far: [27, 22], mouth: [27, 30], freckles: true },
};

export function portrait(who: 'elder' | 'merchant', e: Expr): Img {
  const b = who === 'elder' ? elderBase() : merchantBase();
  const hd = b.head.clone();
  paintFace(hd, FACES[who], e);
  const o = new Img(N, N);
  blit(o, rampOut(b.back), 0, 0);
  blit(o, rampOut(b.body), 0, 0);
  blit(o, rampOut(b.neck), 0, 0);
  blit(o, rampOut(hd), 0, 0);
  blit(o, rampOut(b.front), 0, 0);
  blit(o, b.hat, 0, 0);
  // surprise: a little sweat drop / shine
  if (e === 'worried') for (const [x, y, c] of [[35, 19, R5.water[4]], [35, 20, R5.water[3]], [34, 21, R5.water[3]], [35, 21, R5.water[2]]] as [number, number, number][]) o.set(x, y, c);
  return inkShadowEdge(o);
}
export { maskOf };
