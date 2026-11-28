// A small shape painter for the larger party art (48×48 portraits, 64×96 concept sprites).
// Shapes (polygons, ellipses, tapered strokes) are stacked in z order; each has a five-step ramp.
// Every shape is lit as a rounded volume from the top-left (its height comes from the distance to
// its own edge, so light edges face the key light and the far edges fall into shadow, never a
// pillow), quantised to the ramp's 1..4 shades. Where a shape tucks behind another, the hidden one
// gets a dark contact line; the silhouette gets a selective outline (ink2 on the shadow side) and
// its inside corners are anti-aliased with the ramp's dark step. Details (eyes, mouth, stitching)
// are then placed by hand with `px` and small grids.
import { Img, linePts } from './lib';
import { INK, type Ramp5 } from './party_rig';

export interface ShapeOpts {
  /** rounding radius in px: larger = softer, rounder form (default 3) */
  round?: number;
  /** add to the light value (brighter or darker overall) */
  bias?: number;
  /** allow the highlight step (ramp[4]) */
  shine?: boolean;
  /** contact line colour step where this shape is covered by a later one (0 = darkest, 1 = soft, -1 = none) */
  line?: number;
  /** draw an outline along this shape's edge even where it touches other shapes */
  edge?: boolean;
  /** flatten: 0 = full volume, 1 = flat base colour */
  flat?: number;
  /** extra directional ramp across the shape: light falls off towards +y (0..1) */
  fall?: number;
  /** fixed light vector override */
  light?: [number, number, number];
}
interface Shape {
  ramp: Ramp5;
  o: ShapeOpts;
  mask: Uint8Array;
}

export class Painter {
  w: number;
  h: number;
  shapes: Shape[] = [];
  id: Int16Array;
  /** hand-placed pixels after shading (palette index, 0 = clear) */
  over = new Map<number, number>();
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.id = new Int16Array(w * h).fill(-1);
  }
  private add(ramp: Ramp5, o: ShapeOpts, test: (x: number, y: number) => boolean) {
    const mask = new Uint8Array(this.w * this.h);
    const k = this.shapes.length;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (test(x + 0.5, y + 0.5)) {
          mask[y * this.w + x] = 1;
          this.id[y * this.w + x] = k;
        }
    this.shapes.push({ ramp, o, mask });
    return k;
  }
  poly(ramp: Ramp5, pts: [number, number][], o: ShapeOpts = {}) {
    return this.add(ramp, o, (x, y) => inPoly(pts, x, y));
  }
  ellipse(ramp: Ramp5, cx: number, cy: number, rx: number, ry: number, o: ShapeOpts = {}) {
    return this.add(ramp, o, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
  }
  /** Any predicate. */
  region(ramp: Ramp5, test: (x: number, y: number) => boolean, o: ShapeOpts = {}) {
    return this.add(ramp, o, test);
  }
  /** A tapered stroke along a quadratic curve a -> c (control b), width w0 at a and w1 at c. */
  strand(ramp: Ramp5, a: [number, number], b: [number, number], c: [number, number], w0: number, w1: number, o: ShapeOpts = {}) {
    const N = 40;
    const P: [number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      P.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]]);
    }
    return this.add(ramp, o, (x, y) => {
      for (let i = 0; i < N; i++) {
        const [ax, ay] = P[i], [bx, by] = P[i + 1];
        const vx = bx - ax, vy = by - ay;
        const l2 = vx * vx + vy * vy || 1;
        const k = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l2));
        const t = (i + k) / N;
        const d = Math.hypot(x - (ax + vx * k), y - (ay + vy * k));
        if (d <= (w0 + (w1 - w0) * t) / 2) return true;
      }
      return false;
    });
  }
  /** A spike: base centre a, tip c, bending through b, width w at the base tapering to a point. */
  spike(ramp: Ramp5, a: [number, number], b: [number, number], c: [number, number], w: number, o: ShapeOpts = {}) {
    return this.strand(ramp, a, b, c, w, 0.4, o);
  }
  /** pixels that only land on one shape (checked after every shape is placed) */
  onShape: [number, number, number][] = [];
  /** A line drawn only where shape `k` is visible (stitching, quilting, folds). */
  lineOn(k: number, x0: number, y0: number, x1: number, y1: number, c: number) {
    for (const [x, y] of linePts(x0, y0, x1, y1)) if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.onShape.push([y * this.w + x, c, k]);
  }
  px(x: number, y: number, c: number) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.over.set(y * this.w + x, c);
  }
  /** Stamp a small grid (palette indices, 0 skipped) at (x, y). */
  stamp(g: Img, x: number, y: number) {
    g.each((gx, gy, c) => this.px(x + gx, y + gy, c));
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number) {
    for (const [x, y] of linePts(x0, y0, x1, y1)) this.px(x, y, c);
  }
  /** id of the visible shape at a pixel */
  at(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.id[y * this.w + x] : -1;
  }

  render(): Img {
    const { w, h } = this;
    const out = new Img(w, h);
    const L0 = [-0.55, -0.75, 0.7];
    // per-shape distance field -> height -> light
    const light = new Float32Array(w * h);
    this.shapes.forEach((s, k) => {
      const R = s.o.round ?? 3;
      const d = distField(s.mask, w, h);
      const H = (i: number) => {
        const v = Math.min(d[i], R) / R;
        return R * Math.sqrt(1 - (1 - v) * (1 - v));
      };
      const L = s.o.light ?? L0;
      const ln = Math.hypot(L[0], L[1], L[2]);
      let y0 = h, y1 = 0;
      for (let i = 0; i < w * h; i++)
        if (s.mask[i]) {
          const y = Math.floor(i / w);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (this.id[i] !== k) continue;
          const hx = (x + 1 < w && s.mask[i + 1] ? H(i + 1) : 0) - (x > 0 && s.mask[i - 1] ? H(i - 1) : 0);
          const hy = (y + 1 < h && s.mask[i + w] ? H(i + w) : 0) - (y > 0 && s.mask[i - w] ? H(i - w) : 0);
          const nx = -hx / 2, ny = -hy / 2, nz = 1;
          const nl = Math.hypot(nx, ny, nz);
          let v = (nx * L[0] + ny * L[1] + nz * L[2]) / (nl * ln);
          const flat = s.o.flat ?? 0;
          v = v * (1 - flat) + (L[2] / ln) * flat;
          if (s.o.fall) v -= s.o.fall * ((y - y0) / Math.max(1, y1 - y0) - 0.4);
          light[i] = v + (s.o.bias ?? 0);
        }
    });
    // smooth the light inside each shape so band edges run clean
    for (let pass = 0; pass < 3; pass++) {
      const src = light.slice();
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x, k = this.id[i];
          if (k < 0) continue;
          let sum = src[i] * 2, n = 2;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const j = (y + dy) * w + x + dx;
            if (this.at(x + dx, y + dy) === k) {
              sum += src[j];
              n++;
            }
          }
          light[i] = sum / n;
        }
    }
    // quantise
    for (let i = 0; i < w * h; i++) {
      const k = this.id[i];
      if (k < 0) continue;
      const s = this.shapes[k];
      const v = light[i];
      const step = v > 0.93 && s.o.shine ? 4 : v > 0.74 ? 3 : v > 0.42 ? 2 : 1;
      out.px[i] = s.ramp[step];
    }
    // clean-up: a lone pixel whose four neighbours (same shape) agree on another shade takes it
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x, k = this.id[i];
        if (k < 0) continue;
        const ns = [i - 1, i + 1, i - w, i + w];
        if (ns.some((j) => this.id[j] !== k)) continue;
        const c0 = out.px[ns[0]];
        if (c0 !== out.px[i] && ns.every((j) => out.px[j] === c0)) out.px[i] = c0;
      }
    // contact lines: a covered shape darkens where it meets the shape in front of it
    const res = out.clone();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x, k = this.id[i];
        if (k < 0) continue;
        const s = this.shapes[k];
        const ln = s.o.line ?? 0;
        if (ln < 0) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = this.at(x + dx, y + dy);
          if (j > k || (s.o.edge && j >= 0 && j !== k)) {
            // only if the front shape is a different material or explicitly edged
            const f = this.shapes[j];
            if (f.ramp === s.ramp && !f.o.edge && !s.o.edge) {
              res.px[i] = s.ramp[Math.max(1, ln + 1)];
            } else res.px[i] = s.ramp[ln];
            break;
          }
        }
      }
    // hand pixels
    for (const [i, c, k] of this.onShape) if (this.id[i] === k) res.px[i] = c;
    for (const [i, c] of this.over) res.px[i] = c;
    return finishOutline(res, this.id, this.shapes.map((s) => s.ramp));
  }
}

/** Exterior selective outline + inside-corner anti-aliasing. */
function finishOutline(img: Img, id: Int16Array, ramps: Ramp5[]): Img {
  const { w, h } = img;
  const o = img.clone();
  const rampOf = (x: number, y: number) => {
    const k = x >= 0 && y >= 0 && x < w && y < h ? id[y * w + x] : -1;
    return k >= 0 ? ramps[k] : null;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (img.get(x, y)) continue;
      const nb: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      let hit: Ramp5 | null = null, shadowSide = false, count = 0;
      for (const [dx, dy] of nb) {
        if (!img.get(x + dx, y + dy)) continue;
        count++;
        hit ??= rampOf(x + dx, y + dy);
        // the shape lies up/left of this pixel -> this is its bottom/right edge
        if (dx === -1 || dy === -1) shadowSide = true;
      }
      if (!count) continue;
      o.set(x, y, shadowSide ? INK : hit ? hit[0] : INK);
    }
  // inside-corner AA: a fill pixel with outline on two orthogonal sides takes the dark step
  const aa = o.clone();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!img.get(x, y)) continue;
      const r = rampOf(x, y);
      if (!r) continue;
      const isOut = (xx: number, yy: number) => !img.get(xx, yy);
      const l = isOut(x - 1, y), rr = isOut(x + 1, y), u = isOut(x, y - 1), d = isOut(x, y + 1);
      if ((l && u) || (u && rr) || (rr && d) || (d && l)) {
        const c = img.get(x, y);
        const k = r.indexOf(c);
        if (k >= 2 && !(l && rr) && !(u && d)) aa.set(x, y, r[Math.max(1, k - 1)]);
      }
    }
  return aa;
}

/** Chamfer distance (px) from each mask pixel to the nearest outside pixel. */
function distField(mask: Uint8Array, w: number, h: number) {
  const INF = 1e6;
  const d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = mask[i] ? INF : 0;
  const a = 1, b = 1.414;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!d[i]) continue;
      let v = d[i];
      v = Math.min(v, (x > 0 ? d[i - 1] : 0) + a, (y > 0 ? d[i - w] : 0) + a, (x > 0 && y > 0 ? d[i - w - 1] : 0) + b, (x + 1 < w && y > 0 ? d[i - w + 1] : 0) + b);
      d[i] = v;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (!d[i]) continue;
      let v = d[i];
      v = Math.min(v, (x + 1 < w ? d[i + 1] : 0) + a, (y + 1 < h ? d[i + w] : 0) + a, (x + 1 < w && y + 1 < h ? d[i + w + 1] : 0) + b, (x > 0 && y + 1 < h ? d[i + w - 1] : 0) + b);
      d[i] = v;
    }
  return d;
}

export function inPoly(pts: [number, number][], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
