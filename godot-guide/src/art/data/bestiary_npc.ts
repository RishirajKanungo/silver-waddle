// Townsfolk on the shared 32×32 rig: Elder Maren (wide-brimmed hat, shawl, walking staff) and the
// merchant girl (headscarf, apron, ledger). Helper module, no ART.
import { C, Img, R5, blit, line, linePts, poly, type Ramp } from './lib';
import { charLegend, renderPose, type CharDef, type FacingParts, type Pose, type Weapon, g } from './rig';
import { walkCycle } from './poses';
import { INK, inkShadowEdge, rampOut, type Row } from './bestiary_kit';

const PI = Math.PI;
/** a five-step ramp without its outline shade, for the rig's four-shade grid characters */
const r4 = (r: readonly number[]): Ramp => [r[1], r[2], r[3], r[4]];

// ===================================================================================== Elder Maren
// felt hat (leather), silver hair (ash), mauve knitted shawl (dusk), olive dress (moss), gold brooch
const EL = charLegend({ hair: r4(R5.ash), skin: r4(R5.skin), a: r4(R5.moss), b: r4(R5.dusk), lea: r4(R5.leather), gold: r4(R5.gold) }, { k: INK, f: R5.forest[3], F: R5.rose[3] });

const elHeadDown = g(EL, `
  .......nnnn.......
  ......nNNOOn......
  .....nNNNNNNn.....
  ....n5gGGGgg5n....
  ..nnNNNNNNNNNNnn..
  lnNNNNNNNNNNNNNNNl
  .llqhHHHHHHHHhqll.
  ...hHHSSSSSSHHh...
  ...hHSSSSSSSSHh...
  ...hSSSSSSSSSSh...
  ...hsSSSSSSSSsh...
  ...qssSSzzSSssq...
  ....qsSSSSSSsq....
  ......ssssss......
`);
const elHeadUp = g(EL, `
  .......nnnn.......
  ......nNNNNn......
  .....nNNNNNNn.....
  ....n5gggggg5n....
  ..nnNNNNNNNNNNnn..
  lnNNNNNNNNNNNNNNnl
  .llqhHHHHHHHHhqll.
  ...hHHHYHHHHHHh...
  ...hHHHHHHHHHHh...
  ...hhHHHHHHHHhh...
  ...qhhHHHYHHhhq...
  ....qhhHHHHhhq....
  .....qhhhhhhq.....
  ......ssssss......
`);
const elHeadSide = g(EL, `
  ......nnnn........
  .....nNNOOn.......
  ....nNNNNNNn......
  ...n5gGGGGgg5.....
  .nnNNNNNNNNNNNnn..
  lNNNNNNNNNNNNNNNNl
  .llhHHHHHHHSSll...
  ..hHHHHHHSSSSS....
  .hHYhHHsSSSSSSS...
  .hHHhHzsSSSSSSS...
  ..hhhHssSSSSSSs...
  ...qhhsSSSSSSs....
  .....sssSSSss.....
  .......ssss.......
`);
const elTorsoDown = g(EL, `
  ...bpPPpb...
  .bpPRPPRPpb.
  bpPPPPPPPPpb
  bpPPpP5gpPpb
  .bppPPPPppb.
  .cCbpPPpbCc.
  .cCCbRRbCCc.
`);
const elTorsoUp = g(EL, `
  ...bpPPpb...
  .bpPPPPPPpb.
  bpPRPPPPPPpb
  bpPPPPPPPPpb
  .bpPPPPPPpb.
  .cCbpPPpbCc.
  .cCCbppbCCc.
`);
const elTorsoSide = g(EL, `
  ..bpPPb...
  .bpPRPPb..
  bpPPPPPPb.
  bpPPPPgPb.
  .bpPPPPpb.
  .cbpPPpCc.
  .cCbRbCCc.
`);
/** long skirt, front view: hem sways and a shoe peeks out on each step */
function skirtFront(step: number, dress: Ramp, shoe: Ramp): Img {
  const L = new Img(14, 6);
  for (let y = 0; y < 5; y++) {
    const w = 10 + Math.min(y, 3);
    const x0 = Math.floor((14 - w) / 2) + (y >= 3 ? [0, -1, 1, 0][step] * (y - 2) * 0.5 : 0);
    for (let i = 0; i < w; i++) {
      const x = Math.round(x0 + i);
      const k = y === 4 ? 0 : i < 2 ? 2 : i >= w - 2 ? 0 : (i + y) % 4 === 0 ? 0 : 1;
      L.set(x, y, dress[k + 1 > 3 ? 3 : k + 1] ?? dress[1]);
      if (i === 1 && y < 4) L.set(x, y, dress[3]);
    }
  }
  const feet: [number, number][] = step === 1 ? [[4, 5]] : step === 2 ? [[8, 5]] : [[4, 5], [8, 5]];
  for (const [x, y] of feet) {
    L.set(x, y, shoe[2]);
    L.set(x + 1, y, shoe[1]);
  }
  return L;
}
/** long skirt, side view: a 32×32 layer with the hem swinging and the feet stepping */
function skirtSide(near: number, far: number, dress: Ramp, shoe: Ramp, hipX = 16): Img {
  const L = new Img(32, 32);
  // feet first (behind the hem)
  for (const [fx, dark] of [[hipX + far, true], [hipX + near, false]] as [number, boolean][]) {
    L.set(fx, 29, dark ? shoe[0] : shoe[1]);
    L.set(fx + 1, 29, dark ? shoe[1] : shoe[2]);
    L.set(fx + 2, 29, shoe[0]);
  }
  const sway = Math.sign(near - far);
  poly(L, [[hipX - 3.5, 24], [hipX + 3.5, 24], [hipX + 4.5 + sway * 0.6, 28.6], [hipX - 4.5 + sway * 0.4, 28.6]], (x, y) => (x <= hipX - 3 ? dress[2] : y >= 28 ? dress[0] : (x + y) % 4 === 0 ? dress[1] : x >= hipX + 3 ? dress[1] : dress[2]));
  return L;
}

/** a gnarled walking staff with a curled crook and a sprig of herbs */
function walkingStaff(img: Img, w: Weapon) {
  const dx = Math.cos(w.a), dy = Math.sin(w.a);
  const len = 10, under = 9;
  const W = R5.leather;
  const pts = linePts(w.x - dx * under, w.y - dy * under, w.x + dx * len, w.y + dy * len);
  pts.forEach(([x, y], i) => img.set(x, y, i % 4 === 1 ? W[2] : W[3]));
  // crook: curls over the top towards the front
  const tx = Math.round(w.x + dx * len), ty = Math.round(w.y + dy * len);
  const s = Math.cos(w.a + PI / 2) >= 0 ? 1 : -1;
  for (const [ox, oy, c] of [[0, -1, W[3]], [1 * s, -2, W[4]], [2 * s, -2, W[3]], [3 * s, -1, W[2]], [3 * s, 0, W[2]], [2 * s, 1, W[1]]] as [number, number, number][]) img.set(tx + ox, ty + oy, c);
  // herbs and a little gold charm tied below the crook
  img.set(tx - s, ty + 1, R5.forest[3]);
  img.set(tx - s, ty + 2, R5.forest[2]);
  img.set(tx + s, ty + 2, R5.gold[3]);
}

function elderDef(): CharDef {
  const dress = r4(R5.moss), shoe = r4(R5.leather);
  const down: FacingParts = {
    head: elHeadDown, torso: elTorsoDown, legs: [0, 1, 2, 3].map((k) => skirtFront(k, dress, shoe)),
    headAt: [7, 3], torsoAt: [10, 17], legsAt: [9, 24], backShoulder: [9, 18], frontShoulder: [21, 18], eyes: [[5, 9], [11, 9]],
  };
  const up: FacingParts = { ...down, head: elHeadUp, torso: elTorsoUp, eyes: [] };
  const side: FacingParts = {
    head: elHeadSide, torso: elTorsoSide,
    legs: [skirtSide(1, -1, dress, shoe), skirtSide(3, -3, dress, shoe), skirtSide(0, 1, dress, shoe), skirtSide(-3, 3, dress, shoe), skirtSide(1, 0, dress, shoe)],
    headAt: [7, 3], torsoAt: [11, 17], legsAt: [0, 0], frontShoulder: [15, 18], backShoulder: [18, 18], eyes: [[12, 9]],
  };
  return { parts: { down, up, side }, sleeve: r4(R5.dusk), skin: r4(R5.skin), eye: [INK, R5.leather[2], R5.leather[3], C.white], weapon: (img, w) => walkingStaff(img, w) };
}

// ===================================================================================== merchant girl
// terracotta headscarf, dark brown hair, white blouse (ash), cream apron (earth), teal skirt (water)
const ME = charLegend({ hair: r4(R5.leather), skin: r4(R5.skin), a: r4(R5.ash), b: r4(R5.terracotta), lea: r4(R5.earth), pants: r4(R5.water), gold: r4(R5.gold) }, { k: INK });

const meHeadDown = g(ME, `
  ....bbbbbb....
  ..bpPPRRPPpb..
  .bpPRPPPPPPpb.
  .bPPPPPPPPPPb.
  bpPPPPPPPPPPpb
  bphhHHHHHHhhpb
  .hHHSSSSSSHHh.
  .hHSSSSSSSSHh.
  .hSSSSSSSSSSh.
  .hsSSSSSSSSsh.
  ..ssSSSSSSss..
  ...ssSSSSss...
  ....ssssss....
`);
const meHeadUp = g(ME, `
  ....bbbbbb....
  ..bpPPRRPPpb..
  .bpPPPPPPPPpb.
  .bPPPPPPPPPPb.
  bpPPPPPPPPPPpb
  bpPPPPPPPPPPpb
  .hpPPPPPPPPph.
  .hhpPPPPPPphh.
  .hHHpppppHHHh.
  .hhHHHHHHHHhh.
  ..hhHHHYHHhh..
  ...hhHHHHhh...
  ....qhhhhq....
`);
const meHeadSide = g(ME, `
  ...bbbbbb.....
  ..bpPPRRPb....
  .bpPPPPPPPb...
  bpPPPPPPPPPb..
  bpPPPPPPPPPpb.
  bpPPPPPhhHHSb.
  pbPPPhHSSSSSS.
  ppbPhHHsSSSSSS
  ..bhHHzsSSSSSS
  ...hhHssSSSSS.
  ...qhhhsSSSSs.
  .....sssSSss..
  .......ssss...
`);
const meTorsoDown = g(ME, `
  ...CDDDDC...
  .acDDTTDDca.
  .cCOOOOOOCc.
  .cCNOOOONCc.
  .cCNOOOONCc.
  .pPNNNNNNPp.
  ..lNNNNNNl..
`);
const meTorsoUp = g(ME, `
  ...CCCCCC...
  .acCDDDDCca.
  .cCCDDDDCCc.
  .cCCCPPCCCc.
  .cCCCCCCCCc.
  .pPPPPPPPPp.
  ..uUUUUUUu..
`);
const meTorsoSide = g(ME, `
  ..CDDDC...
  .cCDDTDc..
  .cCDDOOOc.
  .cCCDOONl.
  .cCCCOONl.
  .pPPPNNNl.
  ..uUUNNl..
`);
const meSkirtLeg = g(ME, `
  uUUV
  uUUV
  uUUU
  .TT.
  .lN.
  .ll.
`);

/** the ledger: a blue cloth-bound book with gold corners, held against the hip */
function ledger(img: Img, o: { x: number; y: number; back?: boolean; kind?: string }) {
  const B = R5.navy, G = R5.gold;
  const side = o.kind === 'side';
  const w = side ? 3 : 5, h = 6;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let c = j === 0 ? B[3] : i === 0 ? B[3] : i === w - 1 || j === h - 1 ? B[1] : B[2];
      if ((i === 0 || i === w - 1) && (j === 0 || j === h - 1)) c = G[3];
      img.set(o.x + i, o.y + j, c);
    }
  // page edges
  if (!side) for (let j = 1; j < h - 1; j++) img.set(o.x + w, o.y + j, j % 2 ? C.white : R5.ash[3]);
  else img.set(o.x + 1, o.y + 2, G[2]);
}

function merchantDef(): CharDef {
  const down: FacingParts = {
    head: meHeadDown, torso: meTorsoDown, legs: legsFront4(meSkirtLeg),
    headAt: [9, 5], torsoAt: [10, 17], legsAt: [10, 24], backShoulder: [9, 18], frontShoulder: [21, 18], eyes: [[3, 8], [9, 8]],
  };
  const up: FacingParts = { ...down, head: meHeadUp, torso: meTorsoUp, eyes: [] };
  const side: FacingParts = {
    head: meHeadSide, torso: meTorsoSide,
    legs: [skirtSide(1, -1, r4(R5.water), r4(R5.earth), 15), skirtSide(3, -3, r4(R5.water), r4(R5.earth), 15), skirtSide(0, 1, r4(R5.water), r4(R5.earth), 15), skirtSide(-3, 3, r4(R5.water), r4(R5.earth), 15), skirtSide(1, 0, r4(R5.water), r4(R5.earth), 15)],
    headAt: [9, 5], torsoAt: [11, 17], legsAt: [0, 0], frontShoulder: [15, 18], backShoulder: [17, 18], eyes: [[10, 8]],
  };
  return {
    parts: { down, up, side }, sleeve: r4(R5.ash), skin: r4(R5.skin), eye: [INK, R5.forest[2], R5.forest[3], C.white],
    offhand: (img, o) => ledger(img, o),
  };
}
/** front skirt + legs: stand, left step, right step, both tucked (merchant: knee-length skirt) */
function legsFront4(leg: Img): Img[] {
  const mk = (dl: number, dr: number) => {
    const o = new Img(12, 6);
    const put = (src: Img, x: number, d: number) => {
      for (let y = 0; y < src.h; y++) for (let i = 0; i < src.w; i++) {
        const c = src.get(i, y - d);
        if (c) o.set(x + i, y, c);
      }
    };
    put(leg, 1, dl);
    const m = new Img(leg.w, leg.h);
    leg.each((x, y, c) => m.set(leg.w - 1 - x, y, c));
    put(m, 7, dr);
    // the skirt hem across the top
    for (let x = 0; x < 12; x++) {
      o.set(x, 0, x < 2 ? R5.water[3] : R5.water[2]);
      o.set(x, 1, x === 0 || x === 11 ? R5.water[1] : (x + 1) % 4 === 0 ? R5.water[1] : R5.water[2]);
    }
    return o;
  };
  return [mk(0, 0), mk(-1, 0), mk(0, -1), mk(-1, -1)];
}

// ===================================================================================== animation
type Who = 'elder' | 'merchant';
function frames(who: Who) {
  const ch = who === 'elder' ? elderDef() : merchantDef();
  const R = (p: Pose) => inkShadowEdge(renderPose(ch, p));
  // what the hands hold
  const deco = (p: Pose): Pose => {
    if (who === 'elder') {
      if (p.f === 'down') return { ...p, front: { hx: 1, hy: 4 + ((p.front?.hy ?? 4) - 4) }, wpn: { x: 22, y: 22 + (p.bob ?? 0) * 0, a: -PI / 2, hold: 'front' } };
      if (p.f === 'up') return { ...p, back: { hx: -1, hy: 4 }, wpn: { x: 9, y: 22, a: -PI / 2, hold: 'back', back: true } };
      // side: staff planted ahead of her
      const lean = (p.front?.hx ?? 0) * 0.08;
      return { ...p, front: { hx: 3, hy: 3 }, wpn: { x: 18 + (p.front?.hx ?? 0), y: 21, a: -PI / 2 + lean, hold: 'front' } };
    }
    if (p.f === 'down') return { ...p, back: { hx: 1, hy: 3 }, off: { x: 6, y: 20 + (p.bob ?? 0) } };
    if (p.f === 'up') return { ...p, off: { x: 21, y: 20 + (p.bob ?? 0), back: true } };
    return { ...p, front: { hx: 1, hy: 3 }, off: { x: 16, y: 20 + (p.bob ?? 0), kind: 'side' } };
  };
  const walk = (f: 'down' | 'up' | 'side') => walkCycle(f).map((p) => R(deco(p)));
  return { R: (p: Pose) => R(deco(p)), walk };
}

export function townsfolkRows(who: Who): Row[] {
  const { R, walk } = frames(who);
  return [
    { name: 'idle_down', fps: 2.5, loop: true, frames: [R({ f: 'down' }), R({ f: 'down', bob: 1, front: { hx: 0, hy: 3 }, back: { hx: 0, hy: 3 }, eyes: who === 'elder' ? 'closed' : 'open' })] },
    { name: 'walk_down', fps: 7, loop: true, frames: walk('down') },
    { name: 'walk_up', fps: 7, loop: true, frames: walk('up') },
    { name: 'walk_side', fps: 7, loop: true, frames: walk('side') },
    // added: a side-facing idle for dialogue scenes (two people talking face each other)
    { name: 'idle_side', fps: 2.5, loop: true, frames: [R({ f: 'side', legs: 0 }), R({ f: 'side', legs: 0, bob: 1, front: { hx: 0, hy: 3 }, back: { hx: 0, hy: 3 } })] },
  ];
}
export { blit, line, rampOut };
