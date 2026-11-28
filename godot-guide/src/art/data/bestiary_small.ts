// Small fry of the bestiary: the jelly slime and the cave bat (16×16 each). Helper module, no ART.
import { C, Img, R5, poly, symmetric } from './lib';
import { INK, selOut, star, type Row } from './bestiary_kit';

const W = R5.water; // jelly body
const K = R5.crystal; // the shard core inside the jelly

// ===================================================================================== slime
interface SlimePose {
  w: number;
  h: number;
  lift?: number;
  dx?: number;
  eyes?: 'open' | 'blink' | 'hurt' | 'happy';
  mouth?: 'grin' | 'open' | 'flat';
  /** lighten the whole body one step (hit flash / dying) */
  pale?: boolean;
  /** core offset relative to the body */
  coreDy?: number;
  drops?: [number, number][];
}

function slime(p: SlimePose): Img {
  const img = new Img(16, 16);
  const ground = 14 - (p.lift ?? 0);
  const cx = 8 + (p.dx ?? 0);
  const top = ground - Math.round(p.h) + 1;
  const h = ground - top + 1;
  const half = p.w / 2;
  const hwAt = (y: number) => {
    const t = (y - top + 0.5) / h;
    const k = 0.6;
    let f = t < k ? Math.sqrt(Math.max(0, 1 - ((k - t) / k) ** 2)) : 1;
    if (y === ground) f -= 0.5 / half; // round off the bottom corners
    return half * f;
  };
  const inside = (x: number, y: number) => y >= top && y <= ground && Math.abs(x + 0.5 - cx) < hwAt(y);
  const cyC = top + h * 0.6;
  const shade = p.pale ? 1 : 0;
  for (let y = top; y <= ground; y++)
    for (let x = 0; x < 16; x++) {
      if (!inside(x, y)) continue;
      const nx = (x + 0.5 - cx) / half, ny = (y + 0.5 - cyC) / (h * 0.62);
      const v = -0.6 * nx - 0.75 * ny; // light from the top-left
      let k = v > 0.15 ? 3 : v > -0.55 ? 2 : 1;
      // light passes through the jelly and glows just above the floor (translucency)
      if (y === ground - 1 && nx > -0.45 && nx < 0.25) k = 3;
      // the shadow side keeps a darker rim inside the outline
      if ((!inside(x + 1, y) || !inside(x, y + 1)) && nx > 0.1) k = 1;
      img.set(x, y, W[Math.min(4, k + shade)]);
    }
  // the shard core floating inside
  const kx = Math.round(cx + 2), ky = ground - 2 + (p.coreDy ?? 0);
  if (h >= 6) {
    img.set(kx + 1, ky, K[4]);
    img.set(kx + 2, ky, K[2]);
    img.set(kx + 1, ky + 1, K[2]);
    img.set(kx + 2, ky + 1, K[1]);
  }
  // tiny bubbles
  if (h >= 8) {
    img.set(Math.round(cx - half * 0.55), ground - 2, W[4]);
    img.set(Math.round(cx + half * 0.55), top + Math.round(h * 0.45), W[3 + shade > 4 ? 4 : 3 + shade]);
  }
  // glossy highlight, big and soft: a bright 2×2 with a white hot spot
  const hx = Math.round(cx - half * 0.55), hy = top + Math.max(1, Math.round(h * 0.18));
  img.set(hx, hy, C.white);
  img.set(hx + 1, hy - 1, W[4]);
  img.set(hx - 1, hy + 1, W[4]);
  if (h >= 9) {
    img.set(hx + 2, hy - 1, W[4]);
    img.set(hx - 1, hy + 2, W[4]);
  }
  // face
  const ey = top + Math.max(2, Math.round(h * 0.38));
  const ex0 = Math.round(cx - 3.5), ex1 = Math.round(cx + 1.5);
  const eyes = p.eyes ?? 'open';
  for (const ex of [ex0, ex1]) {
    if (eyes === 'open') {
      img.set(ex, ey, INK);
      img.set(ex + 1, ey, C.white);
      img.set(ex, ey + 1, INK);
      img.set(ex + 1, ey + 1, INK);
    } else if (eyes === 'blink') {
      img.set(ex, ey + 1, INK);
      img.set(ex + 1, ey + 1, INK);
    } else if (eyes === 'happy') {
      img.set(ex, ey + 1, INK);
      img.set(ex + 1, ey, INK);
      img.set(ex + 2, ey + 1, INK);
    }
  }
  if (eyes === 'hurt') {
    // > <
    img.set(ex0, ey - 1, INK);
    img.set(ex0 + 1, ey, INK);
    img.set(ex0, ey + 1, INK);
    img.set(ex1 + 1, ey - 1, INK);
    img.set(ex1, ey, INK);
    img.set(ex1 + 1, ey + 1, INK);
  }
  const my = ey + 2 + (eyes === 'hurt' ? 1 : 0);
  const mouth = p.mouth ?? 'grin';
  const mx = Math.round(cx - 0.5);
  if (mouth === 'grin') {
    img.set(mx - 1, my, INK);
    img.set(mx, my + 1, INK);
    img.set(mx + 1, my, INK);
    img.set(mx + 1, my + 1, C.white); // a tiny fang
  } else if (mouth === 'open') {
    img.set(mx, my, INK);
    img.set(mx + 1, my, INK);
    img.set(mx, my + 1, C.red1);
    img.set(mx + 1, my + 1, INK);
  } else {
    img.set(mx, my, INK);
    img.set(mx + 1, my, INK);
  }
  for (const [x, y] of p.drops ?? []) {
    img.set(x, y, W[4]);
    img.set(x, y + 1, W[3]);
  }
  return selOut(img);
}

function puddle(w: number, drops: [number, number][], core?: [number, number]) {
  const img = new Img(16, 16);
  const cx = 8;
  for (let x = 0; x < 16; x++) {
    const d = Math.abs(x + 0.5 - cx) / (w / 2);
    if (d >= 1) continue;
    img.set(x, 14, d < 0.7 ? W[2] : W[1]);
    if (d < 0.75) img.set(x, 13, d < 0.3 ? W[4] : W[3]);
  }
  for (const [x, y] of drops) {
    img.set(x, y, W[4]);
    img.set(x, y + 1, W[2]);
  }
  const o = selOut(img);
  if (core) star(o, core[0], core[1], 1, K[4], K[2]);
  return o;
}

export function slimeRows(): Row[] {
  return [
    { name: 'idle', fps: 5, loop: true, frames: [slime({ w: 13, h: 10 }), slime({ w: 14, h: 9, coreDy: 1 }), slime({ w: 12.4, h: 10.6, coreDy: -1, eyes: 'blink' })] },
    {
      name: 'hop', fps: 10, loop: false,
      frames: [
        slime({ w: 15, h: 7, eyes: 'happy', mouth: 'flat' }),
        slime({ w: 10, h: 12, lift: 2, coreDy: 1 }),
        slime({ w: 12, h: 10, lift: 4, coreDy: -1, mouth: 'open' }),
        slime({ w: 15.4, h: 7, eyes: 'blink', mouth: 'flat', drops: [[1, 11], [14, 10]] }),
      ],
    },
    { name: 'hurt', fps: 8, loop: false, frames: [slime({ w: 14.5, h: 8, dx: -1, eyes: 'hurt', mouth: 'open', pale: true, drops: [[13, 4], [2, 6]] })] },
    {
      name: 'die', fps: 10, loop: false,
      frames: [
        slime({ w: 15.5, h: 6, eyes: 'hurt', mouth: 'open', pale: true }),
        puddle(15, [[2, 7], [13, 6], [5, 4], [11, 3]], [9, 9]),
        puddle(11, [[1, 3], [14, 2], [7, 1]], [9, 6]),
        (() => {
          const o = puddle(6, []);
          star(o, 9, 3, 2, C.white, K[3]);
          star(o, 4, 8, 1, K[4], K[2]);
          star(o, 13, 10, 1, K[4], K[2]);
          return o;
        })(),
      ],
    },
  ];
}

// ===================================================================================== bat
const D = R5.dusk; // wing membrane
// fur: a dusky violet-brown, darker than the wings so the body reads on grass and on dungeon floors
const F = [R5.violet[0], R5.dusk[0], R5.dusk[1], R5.dusk[2], R5.dusk[3]] as const;
interface WingKey {
  wrist: [number, number];
  tips: [number, number][];
}
// left wing keys per flap phase (up, down-stroke, down, up-stroke); the body centre is x = 8
const WINGS: WingKey[] = [
  { wrist: [3, 2], tips: [[0, 0], [0, 5], [3, 8]] },
  { wrist: [2, 5], tips: [[0, 3], [0, 8], [3, 10]] },
  { wrist: [2, 9], tips: [[0, 12], [2, 14], [5, 12]] },
  { wrist: [2, 4], tips: [[0, 1], [0, 7], [4, 9]] },
];

function bat(phase: number, hurt = false): Img {
  const half = new Img(16, 16);
  const bob = [0, 1, 1, 0][phase];
  const { wrist, tips } = WINGS[phase];
  const sh: [number, number] = [6, 7 + bob];
  const wr: [number, number] = [wrist[0], wrist[1] + bob];
  const ts = tips.map(([x, y]) => [x, y + bob] as [number, number]);
  // membrane: shoulder -> wrist -> tips with scalloped edges -> back to the body
  const pts: [number, number][] = [sh, wr, ts[0]];
  for (let i = 1; i < ts.length; i++) {
    const a = ts[i - 1], b = ts[i];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    pts.push([mx + (sh[0] - mx) * 0.28, my + (sh[1] - my) * 0.18]);
    pts.push(b);
  }
  pts.push([7, 10 + bob]);
  poly(half, pts, (x, y) => {
    // lit from above: the panel under the arm bone is lighter, the trailing edge darker
    const t = (y - (wr[1] + (x - wr[0]) * 0.3)) / 6;
    return t < 0.25 ? D[3] : t < 1 ? D[2] : D[1];
  });
  // finger bones from the wrist (dark ridges), the arm bone lit along its top
  const bone = (a: [number, number], b: [number, number], c: number) => {
    const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1);
    for (let k = 0; k <= n; k++) half.set(Math.round(a[0] + ((b[0] - a[0]) * k) / n), Math.round(a[1] + ((b[1] - a[1]) * k) / n), c);
  };
  for (const t of ts) bone(wr, t, D[1]);
  bone(sh, wr, D[4]);
  half.set(wr[0], wr[1], D[4]);
  half.set(wr[0], wr[1] - 1, C.white); // the thumb claw
  // body: a small furry head-and-body, ears up, red eyes, fangs (left half; mirrored)
  const by = 8 + bob;
  const body: [number, number, number][] = [
    [5, -5, F[3]], [5, -4, F[2]], [6, -4, R5.rose[2]], [5, -3, F[2]], [6, -3, F[2]], [7, -3, F[3]],
    [5, -2, F[2]], [6, -2, F[3]], [7, -2, F[2]],
    [5, -1, F[1]], [6, -1, hurt ? INK : R5.crimson[4]], [7, -1, F[2]],
    [5, 0, F[1]], [6, 0, hurt ? F[2] : R5.crimson[3]], [7, 0, F[2]],
    [5, 1, F[1]], [6, 1, F[2]], [7, 1, hurt ? R5.crimson[1] : INK],
    [6, 2, C.white], [7, 2, F[1]],
    [6, 3, F[1]], [7, 3, F[2]],
    [7, 4, F[1]],
  ];
  for (const [x, y, c] of body) half.set(x, by + y, c);
  let o = symmetric(half, 16);
  if (hurt) o = o.map((c) => (c === D[2] ? D[3] : c === D[3] ? D[4] : c === F[1] ? F[2] : c === F[2] ? F[3] : c));
  return selOut(o);
}

export function batRows(): Row[] {
  return [
    { name: 'fly', fps: 12, loop: true, frames: [0, 1, 2, 3].map((k) => bat(k)) },
    { name: 'hurt', fps: 8, loop: false, frames: [bat(1, true)] },
  ];
}
