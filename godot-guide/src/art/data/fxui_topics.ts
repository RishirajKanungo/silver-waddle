// Topic icons for the Codex (one per entry in src/content/topics.ts TOPIC_LIST, named by its `icon`).
// 16×16, shown at 2× and 3× on light and dark pages, so every icon has a dark ink outline, a white
// glint and the same lighting. Each topic group has an accent ramp that matches the Codex group colours:
// engine navy/water, math crystal, gameplay forest, combat crimson, systems gold, look & sound violet,
// production steel. Gold and white are shared accents.
import type { ArtModule } from '../types';
import { R5, Img, ballShade, ellipse, hline, line, poly, rect, toRGBA, packSheet, vline } from './lib';
import { INK, WHITE, rim, twinkle } from './fxui_kit';

const { steel: STL, gold: GLD, leather: LTH, crimson: CRM, crystal: CRY, water: WAT, forest: FOR, violet: VIO, earth: EAR, ash: ASH, navy: NAV, terracotta: TER, rose: ROS, moss: MOS } = R5;
type R = readonly number[];

// ------------------------------------------------------------------------------------------ helpers
const N = () => new Img(16, 16);
/** A lit ball with a white glint (light from the top-left). */
function ball(img: Img, cx: number, cy: number, r: number, ramp: R) {
  ballShade(img, cx, cy, r, r, [ramp[1], ramp[2], ramp[3], ramp[4]], { dither: false });
  img.set(Math.floor(cx - r * 0.45), Math.floor(cy - r * 0.45), WHITE);
}
/** A bevelled block: light top and left, dark bottom and right. */
function block(img: Img, x: number, y: number, w: number, h: number, ramp: R) {
  rect(img, x, y, w, h, ramp[2]);
  hline(img, x, x + w - 1, y, ramp[4]);
  vline(img, x, y, y + h - 1, ramp[3]);
  hline(img, x + 1, x + w - 1, y + h - 1, ramp[1]);
  vline(img, x + w - 1, y + 1, y + h - 1, ramp[1]);
}
const done = (img: Img) => rim(img, INK);

// --------------------------------------------------------------------------------------------- engine
function nodes() {
  const img = N();
  // the tree's links
  vline(img, 7, 5, 8, STL[3]);
  hline(img, 3, 12, 8, STL[3]);
  vline(img, 3, 8, 10, STL[3]);
  vline(img, 12, 8, 10, STL[3]);
  vline(img, 8, 5, 10, STL[2]);
  // root and children
  ball(img, 8, 3.5, 3, GLD);
  ball(img, 3.5, 12, 2.6, WAT);
  ball(img, 12.5, 12, 2.6, WAT);
  ball(img, 8, 12, 2, CRY);
  return done(img);
}
function script() {
  const img = N();
  // a page with a folded corner and coloured lines of code
  poly(img, [[2, 1], [11, 1], [14, 4], [14, 15], [2, 15]], ASH[4]);
  vline(img, 13, 5, 14, ASH[3]);
  hline(img, 3, 13, 14, ASH[3]);
  poly(img, [[11, 1], [14, 4], [11, 4]], ASH[2]);
  const rows: [number, number, number, number][] = [[4, 4, 8, WAT[2]], [4, 6, 6, GLD[2]], [6, 8, 11, NAV[2]], [6, 10, 9, CRM[2]], [4, 12, 7, WAT[2]]];
  for (const [x0, y, x1, c] of rows) hline(img, x0, x1, y, c);
  return done(img);
}
function input() {
  const img = N();
  // a gamepad: rounded body, d-pad and four face buttons
  ellipse(img, 4.5, 9, 3.6, 4.2, NAV[2]);
  ellipse(img, 11.5, 9, 3.6, 4.2, NAV[2]);
  rect(img, 4, 5, 8, 7, NAV[2]);
  hline(img, 3, 12, 5, NAV[3]);
  hline(img, 2, 4, 6, NAV[3]);
  for (let x = 5; x <= 12; x++) img.set(x, 11, NAV[1]);
  img.set(1, 9, NAV[3]);
  img.set(14, 10, NAV[1]);
  img.set(13, 12, NAV[1]);
  // d-pad
  hline(img, 2, 6, 8, ASH[4]);
  vline(img, 4, 6, 10, ASH[4]);
  img.set(4, 8, ASH[3]);
  // buttons
  img.set(12, 7, CRM[3]);
  img.set(10, 8, GLD[3]);
  img.set(14, 8, CRY[3]);
  img.set(12, 9, FOR[3]);
  return done(img);
}
function data() {
  const img = N();
  // a stack of three disks (a resource / database)
  for (const [y, top] of [[11, false], [7.5, false], [4, true]] as [number, boolean][]) {
    ellipse(img, 8, y + 1.5, 6, 2.2, WAT[1]);
    rect(img, 2, Math.round(y), 13, 2, WAT[2]);
    ellipse(img, 8, y, 6, 2.2, top ? WAT[3] : WAT[2]);
    if (top) {
      ellipse(img, 8, y, 3.5, 1, WAT[4]);
      img.set(5, Math.round(y) - 1, WHITE);
    }
  }
  img.set(3, 6, GLD[4]);
  img.set(3, 9, GLD[4]);
  img.set(3, 13, GLD[4]);
  return done(img);
}

// ----------------------------------------------------------------------------------------------- math
function vector() {
  const img = N();
  // axes
  vline(img, 2, 3, 13, STL[3]);
  hline(img, 2, 13, 13, STL[3]);
  // the vector: a bold arrow from the origin
  line(img, 3, 12, 11, 4, CRY[3]);
  line(img, 4, 12, 12, 4, CRY[2]);
  line(img, 3, 11, 10, 4, CRY[4]);
  poly(img, [[14, 1], [14, 7.5], [7.5, 1]], CRY[3]);
  img.set(12, 2, WHITE);
  img.set(13, 2, CRY[4]);
  return done(img);
}
function physics() {
  const img = N();
  // a ball bouncing along parabolas: dotted path, the ball about to land, squash marks on the ground
  for (const [x, y] of [[1, 3], [2, 2], [3, 2], [4, 3], [5, 5], [6, 8]]) img.set(x, y, CRY[3]);
  ball(img, 10, 8.5, 3.4, CRY);
  hline(img, 1, 14, 14, EAR[3]);
  hline(img, 1, 14, 15, EAR[1]);
  const o = done(img);
  for (const [x, y] of [[6, 12], [14, 12], [7, 11], [13, 11]]) o.set(x, y, GLD[3]);
  return o;
}
function curve() {
  const img = N();
  // a small graph with an ease-in-out S curve
  rect(img, 1, 1, 14, 14, NAV[1]);
  for (let k = 4; k < 15; k += 4) {
    vline(img, k, 2, 14, NAV[2]);
    hline(img, 1, 14, k - 1, NAV[2]);
  }
  let py = 13;
  for (let x = 2; x <= 13; x++) {
    const t = (x - 2) / 11;
    const e = t * t * (3 - 2 * t);
    const y = Math.round(13 - e * 11);
    vline(img, x, Math.min(py, y), Math.max(py, y), CRY[3]);
    if (x > 2) img.set(x, y - 0 , CRY[4]);
    py = y;
  }
  img.set(2, 13, GLD[4]);
  img.set(13, 2, GLD[4]);
  return done(img);
}
function collision() {
  const img = N();
  // two overlapping boxes and an impact star where they meet
  block(img, 1, 6, 8, 8, CRY);
  block(img, 7, 2, 8, 8, NAV);
  for (let y = 6; y <= 9; y++) for (let x = 7; x <= 8; x++) img.set(x, y, CRM[3]);
  const o = done(img);
  twinkle(o, 8, 8, 2, WHITE, GLD[4], GLD[3]);
  return o;
}

// ------------------------------------------------------------------------------------------ gameplay
function movement() {
  const img = N();
  // a winged boot dashing right, with speed lines
  hline(img, 0, 3, 6, FOR[3]);
  hline(img, 1, 4, 9, FOR[3]);
  hline(img, 0, 2, 12, FOR[3]);
  poly(img, [[6, 2], [10, 2], [10, 9], [14, 10], [15, 13], [5, 13], [5, 9]], LTH[3]);
  vline(img, 9, 3, 9, LTH[2]);
  hline(img, 5, 15, 13, LTH[1]);
  hline(img, 6, 10, 2, GLD[3]);
  hline(img, 5, 9, 8, GLD[3]);
  // a little wing at the heel
  poly(img, [[6, 4], [2, 2], [3, 5], [1, 5], [5, 7]], ASH[4]);
  img.set(3, 3, WHITE);
  return done(img);
}
function animation() {
  const img = N();
  // a film strip with three frames of a bouncing ball
  rect(img, 0, 3, 16, 10, ASH[1]);
  for (let x = 1; x < 16; x += 3) {
    img.set(x, 4, ASH[4]);
    img.set(x, 11, ASH[4]);
  }
  for (const [x, by] of [[1, 9], [6, 7], [11, 9]]) {
    rect(img, x, 5, 4, 6, FOR[1]);
    ellipse(img, x + 2, by, 1.6, by === 7 ? 1.6 : 1.3, by === 7 ? GLD[4] : GLD[3]);
  }
  return done(img);
}
function tilemap() {
  const img = N();
  // a 2×2 patch of tiles: grass, water, path and stone, with grid lines
  rect(img, 1, 1, 7, 7, FOR[3]);
  rect(img, 8, 1, 7, 7, WAT[3]);
  rect(img, 1, 8, 7, 7, EAR[3]);
  rect(img, 8, 8, 7, 7, STL[2]);
  for (const [x, y] of [[3, 3], [5, 5], [2, 6]]) img.set(x, y, FOR[4]);
  for (const [x, y] of [[10, 3], [11, 3], [12, 5], [13, 5]]) img.set(x, y, WAT[4]);
  for (const [x, y] of [[3, 10], [5, 12]]) img.set(x, y, EAR[4]);
  for (const [x, y] of [[10, 10], [12, 12], [9, 13]]) img.set(x, y, STL[3]);
  hline(img, 1, 14, 8, INK);
  vline(img, 8, 1, 14, INK);
  hline(img, 1, 7, 1, FOR[4]);
  return done(img);
}
function camera() {
  const img = N();
  // a viewfinder: frame corners around a focused subject
  for (const [x, y, dx, dy] of [[1, 1, 1, 1], [14, 1, -1, 1], [1, 14, 1, -1], [14, 14, -1, -1]]) {
    hline(img, x, x + dx * 3, y, FOR[4]);
    vline(img, x, y, y + dy * 3, FOR[4]);
  }
  ball(img, 8, 8, 3.6, FOR);
  ellipse(img, 8, 8, 1.6, 1.6, FOR[1]);
  img.set(7, 7, WHITE);
  // centre marks
  img.set(8, 2, FOR[3]);
  img.set(8, 13, FOR[3]);
  img.set(2, 8, FOR[3]);
  img.set(13, 8, FOR[3]);
  return done(img);
}
function state() {
  const img = N();
  // two states joined by arrows both ways
  ball(img, 3.5, 4, 2.8, FOR);
  ball(img, 12.5, 12, 2.8, GLD);
  line(img, 6, 3, 13, 7, ASH[4]);
  poly(img, [[14, 8.5], [11, 6], [14, 5.5]], ASH[4]);
  line(img, 10, 13, 3, 9, ASH[4]);
  poly(img, [[2, 7.5], [5, 10], [2, 10.5]], ASH[4]);
  return done(img);
}

// -------------------------------------------------------------------------------------------- combat
function sword() {
  const img = N();
  // a broadsword with a crimson slash behind it
  for (let k = 0; k < 11; k++) {
    img.set(4 + k, 11 - k, STL[4]);
    img.set(5 + k, 11 - k, STL[3]);
    img.set(5 + k, 12 - k, STL[2]);
  }
  img.set(15, 0, STL[4]);
  line(img, 1, 8, 6, 13, GLD[3]);
  line(img, 2, 8, 7, 13, GLD[2]);
  line(img, 1, 14, 3, 12, LTH[2]);
  img.set(0, 15, GLD[3]);
  img.set(4, 11, CRM[3]);
  const o = done(img);
  // slash arc
  for (const [x, y] of [[2, 2], [3, 1], [5, 0], [1, 4], [1, 5]]) o.set(x, y, CRM[3]);
  for (const [x, y] of [[4, 1], [2, 3]]) o.set(x, y, CRM[4]);
  return o;
}
function atb() {
  const img = N();
  // a stopwatch: steel rim, crown button, a gold wedge filling clockwise and a white hand
  rect(img, 7, 0, 2, 2, STL[3]);
  img.set(7, 0, STL[4]);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const dx = x + 0.5 - 8, dy = y + 0.5 - 9;
      const d = Math.hypot(dx, dy);
      if (d > 6.6) continue;
      if (d > 5.4) {
        img.set(x, y, dx + dy < 0 ? STL[4] : STL[2]);
        continue;
      }
      const a = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
      const filled = a < Math.PI * 1.3;
      const tick = Math.abs(a / (Math.PI / 2) - Math.round(a / (Math.PI / 2))) < 0.08 && d > 3.6;
      img.set(x, y, tick ? NAV[0] : filled ? (d > 4.2 ? GLD[3] : GLD[4]) : NAV[1]);
    }
  line(img, 8, 9, 4, 5, WHITE);
  img.set(8, 9, CRM[3]);
  return done(img);
}
function ai() {
  const img = N();
  // an enemy slime that has spotted you: wide eyes and an alert mark
  ellipse(img, 7, 11, 6, 4.5, CRM[2]);
  ellipse(img, 6, 10, 4, 3, CRM[3]);
  img.set(4, 9, CRM[4]);
  img.set(5, 8, WHITE);
  hline(img, 2, 12, 15, CRM[1]);
  rect(img, 4, 10, 2, 2, INK);
  rect(img, 8, 10, 2, 2, INK);
  img.set(4, 10, WHITE);
  img.set(8, 10, WHITE);
  // the "!" bubble
  ellipse(img, 13, 3.5, 2.6, 3.2, ASH[4]);
  vline(img, 13, 1, 4, CRM[2]);
  img.set(13, 6, CRM[2]);
  return done(img);
}

// ------------------------------------------------------------------------------------------- systems
function stats() {
  const img = N();
  // three rising bars and an up arrow
  block(img, 1, 10, 4, 5, GLD);
  block(img, 6, 7, 4, 8, GLD);
  block(img, 11, 4, 4, 11, GLD);
  line(img, 1, 7, 9, 2, FOR[4]);
  poly(img, [[11, 0], [11, 4.5], [7, 1]], FOR[4]);
  img.set(10, 1, FOR[3]);
  return done(img);
}
function chest() {
  const img = N();
  // a treasure chest: arched wooden lid, gold bands and lock
  ellipse(img, 8, 6, 7, 4, LTH[3]);
  rect(img, 1, 6, 15, 8, LTH[2]);
  for (let x = 1; x < 16; x++) img.set(x, 6, LTH[1]);
  hline(img, 1, 15, 7, GLD[3]);
  hline(img, 3, 12, 3, LTH[4]);
  vline(img, 3, 3, 13, GLD[3]);
  vline(img, 12, 3, 13, GLD[2]);
  hline(img, 1, 15, 13, LTH[1]);
  rect(img, 7, 6, 2, 4, GLD[4]);
  img.set(7, 8, INK);
  img.set(8, 7, GLD[2]);
  return done(img);
}
function dialogue() {
  const img = N();
  // a speech bubble with three dots
  ellipse(img, 8, 6.5, 7, 5, ASH[4]);
  poly(img, [[3, 9], [7, 11], [2, 14.5]], ASH[4]);
  for (let x = 2; x < 14; x++) if (img.get(x, 11)) img.set(x, 11, ASH[3]);
  for (const x of [4, 8, 12]) {
    rect(img, x - 1, 6, 2, 2, GLD[2]);
    img.set(x - 1, 6, GLD[3]);
  }
  return done(img);
}
function save() {
  const img = N();
  // the save crystal (an FF-style save point) floating over a gold ring
  ellipse(img, 8, 14, 6, 1.6, GLD[2]);
  ellipse(img, 8, 13.8, 4, 0.9, GLD[4]);
  poly(img, [[8, 0.5], [12.5, 5], [8, 11.5], [3.5, 5]], (x, y) => (x < 8 ? (y < 5 ? CRY[4] : CRY[3]) : y < 5 ? CRY[3] : CRY[2]));
  line(img, 8, 1, 8, 10, CRY[4]);
  hline(img, 4, 12, 5, CRY[3]);
  img.set(6, 3, WHITE);
  img.set(7, 2, WHITE);
  img.set(5, 4, WHITE);
  const o = done(img);
  twinkle(o, 2, 3, 1, WHITE, GLD[3]);
  twinkle(o, 14, 8, 1, WHITE, GLD[3]);
  return o;
}

// -------------------------------------------------------------------------------------- look & sound
function ui() {
  const img = N();
  // a little window with menu lines and the hand cursor
  rect(img, 2, 1, 13, 14, VIO[1]);
  for (let y = 2; y < 14; y++) hline(img, 3, 13, y, y < 6 ? NAV[3] : y < 10 ? NAV[2] : NAV[1]);
  hline(img, 2, 14, 1, ASH[4]);
  vline(img, 2, 1, 14, ASH[4]);
  hline(img, 2, 14, 14, ASH[2]);
  vline(img, 14, 1, 14, ASH[2]);
  for (const y of [4, 7, 10]) hline(img, 7, 12, y, ASH[4]);
  // cursor on the middle entry
  const o = done(img);
  for (const [x, y, c] of [[1, 6, ASH[4]], [2, 6, ASH[4]], [3, 6, ASH[4]], [4, 7, ASH[4]], [1, 7, ASH[4]], [2, 7, ASH[4]], [3, 7, ASH[4]], [1, 8, ASH[3]], [2, 8, ASH[3]], [0, 6, INK], [0, 7, INK], [0, 8, INK], [4, 6, INK], [5, 7, INK], [4, 8, INK], [3, 8, INK], [1, 9, INK], [2, 9, INK], [1, 5, INK], [2, 5, INK], [3, 5, INK]] as [number, number, number][])
    o.set(x, y, c);
  return o;
}
function audio() {
  const img = N();
  // a pair of beamed notes
  rect(img, 5, 2, 9, 2, VIO[3]);
  hline(img, 5, 13, 2, VIO[4]);
  vline(img, 5, 2, 11, VIO[3]);
  vline(img, 13, 2, 10, VIO[3]);
  ellipse(img, 3.5, 12, 2.6, 2, VIO[2]);
  ellipse(img, 11.5, 11, 2.6, 2, VIO[2]);
  img.set(2, 11, VIO[4]);
  img.set(10, 10, VIO[4]);
  hline(img, 6, 12, 5, VIO[2]);
  return done(img);
}
function shader() {
  const img = N();
  // a material ball: half shaded with the palette ramp, half with a glowing rim light
  ballShade(img, 8, 8, 6.5, 6.5, [VIO[1], VIO[2], VIO[3], VIO[4]], { dither: false });
  for (let y = 0; y < 16; y++)
    for (let x = 8; x < 16; x++) {
      if (!img.get(x, y)) continue;
      const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8);
      img.set(x, y, d > 5.4 ? CRY[4] : d > 4.4 ? CRY[3] : (x + y) % 2 ? CRY[1] : CRY[2]);
    }
  img.set(5, 4, WHITE);
  img.set(4, 5, WHITE);
  vline(img, 8, 2, 13, ASH[4]);
  return done(img);
}
function particles() {
  const img = N();
  // an emitter spraying sparks of different sizes
  ball(img, 3.5, 12, 2.5, VIO);
  const o = done(img);
  twinkle(o, 11, 4, 3, WHITE, GLD[4], GLD[2]);
  twinkle(o, 6, 5, 1, WHITE, CRY[3]);
  twinkle(o, 13, 11, 1, WHITE, ROS[3]);
  for (const [x, y, c] of [[8, 9, GLD[3]], [9, 1, CRY[3]], [15, 6, VIO[3]], [3, 2, GLD[3]], [10, 13, CRY[3]]] as [number, number, number][]) o.set(x, y, c);
  return o;
}
function light() {
  const img = N();
  // a lantern with a warm flame and rays
  rect(img, 5, 4, 6, 9, GLD[4]);
  ellipse(img, 8, 8.5, 1.8, 2.8, TER[3]);
  ellipse(img, 8, 9, 1, 1.6, WHITE);
  vline(img, 5, 4, 12, LTH[2]);
  vline(img, 10, 4, 12, LTH[2]);
  hline(img, 4, 11, 3, LTH[3]);
  hline(img, 4, 11, 13, LTH[1]);
  hline(img, 6, 9, 2, LTH[2]);
  hline(img, 7, 8, 1, LTH[2]);
  const o = done(img);
  for (const [x, y] of [[1, 8], [2, 3], [14, 8], [13, 3], [2, 13], [13, 13]]) o.set(x, y, GLD[4]);
  o.set(0, 8, GLD[3]);
  o.set(15, 8, GLD[3]);
  return o;
}

// ---------------------------------------------------------------------------------------- production
function debug() {
  const img = N();
  // a bug under a magnifying glass
  ellipse(img, 6, 6, 5, 5, STL[3]);
  ellipse(img, 6, 6, 3.8, 3.8, CRY[4]);
  ellipse(img, 6.5, 6.5, 2, 2.4, CRM[2]);
  vline(img, 6, 4, 9, CRM[1]);
  img.set(5, 5, CRM[4]);
  for (const [x, y] of [[4, 5], [9, 5], [4, 8], [9, 8]]) img.set(x, y, INK);
  img.set(4, 3, WHITE);
  line(img, 10, 10, 14, 14, LTH[2]);
  line(img, 10, 11, 13, 14, LTH[1]);
  img.set(10, 10, STL[2]);
  return done(img);
}
function roadmap() {
  const img = N();
  // a planning map pinned with a flag: the route ends at the goal
  for (let y = 4; y <= 14; y++)
    for (let x = 1; x <= 14; x++) img.set(x, y, x < 5 ? EAR[4] : x < 10 ? EAR[3] : EAR[4]);
  vline(img, 5, 4, 14, EAR[2]);
  vline(img, 10, 4, 14, EAR[2]);
  for (const [x, y] of [[2, 12], [3, 11], [5, 11], [6, 10], [8, 10], [9, 9]]) img.set(x, y, STL[1]);
  // flag
  vline(img, 11, 1, 9, STL[3]);
  poly(img, [[12, 1], [15, 2.5], [12, 4.5]], CRM[3]);
  img.set(12, 1, CRM[4]);
  img.set(11, 9, STL[2]);
  return done(img);
}
function steam() {
  const img = N();
  // a rocket taking off: a generic launch icon
  poly(img, [[8, 0.5], [11, 4], [11, 10], [5, 10], [5, 4]], (x) => (x < 7 ? ASH[4] : x < 9 ? ASH[3] : ASH[2]));
  ellipse(img, 8, 5.5, 1.5, 1.5, CRY[3]);
  img.set(7, 5, WHITE);
  poly(img, [[5, 7], [2, 11], [5, 11]], STL[2]);
  poly(img, [[11, 7], [14, 11], [11, 11]], STL[1]);
  hline(img, 6, 10, 10, STL[2]);
  // exhaust
  ellipse(img, 8, 12.5, 2, 2, TER[3]);
  ellipse(img, 8, 12, 1, 1.2, GLD[4]);
  img.set(8, 15, TER[3]);
  hline(img, 6, 10, 0, 0);
  img.set(8, 0, ASH[4]);
  return done(img);
}

// -------------------------------------------------------------------------------------------- sheet
/** Tile order follows TOPIC_LIST in src/content/topics.ts. */
const TOPIC_ICONS: [string, () => Img][] = [
  ['nodes', nodes], ['script', script], ['input', input], ['data', data],
  ['vector', vector], ['physics', physics], ['curve', curve], ['collision', collision],
  ['movement', movement], ['animation', animation], ['tilemap', tilemap], ['camera', camera], ['state', state],
  ['sword', sword], ['atb', atb], ['ai', ai],
  ['stats', stats], ['chest', chest], ['dialogue', dialogue], ['save', save],
  ['ui', ui], ['audio', audio], ['shader', shader], ['particles', particles], ['light', light],
  ['debug', debug], ['map', roadmap], ['steam', steam],
];
const COLS = 7;
const ROWS = Math.ceil(TOPIC_ICONS.length / COLS);

void MOS;
void ASH;

export const ART: ArtModule = {
  sheets: [
    {
      def: {
        id: 'icons_topics',
        kind: 'icon',
        title: 'Topic icons',
        file: 'assets/ui/topic_icons.png',
        frameW: 16,
        frameH: 16,
        cols: COLS,
        rows: ROWS,
        tiles: Object.fromEntries(TOPIC_ICONS.map(([n], i) => [n, i])),
        notes:
          'One 16×16 icon per Codex topic, named by the topic\'s icon field. Dark outlines and a shared palette (each topic group has its own accent ramp) so they read at 2× and 3× on light and dark backgrounds. Use them for menu entries, quest logs or a help screen: an AtlasTexture per icon, filter off.',
      },
      render: () => toRGBA(packSheet(TOPIC_ICONS.map(([, f]) => f()), COLS, 16, 16, ROWS)),
    },
  ],
};
