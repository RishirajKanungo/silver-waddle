// The ruin golem boss: mossy plates of ancient carved stone held around a floating shard core.
// One scale-aware renderer draws both the 48×48 battle sheet (S = 1) and the 96×96 concept sprite
// (S = 2, extra masonry, cracks and flora). Faces the camera. Helper module, no ART.
import { C, Img, R5, bayer, blit, hash2, linePts, poly, tfbm, type Ramp } from './lib';
import { INK, inkShadowEdge, rampOut, star, type Row } from './bestiary_kit';

const ST = R5.stone; // warm ruin stone
const MO = R5.moss; // moss and lichen
const FO = R5.forest; // vines
const K = R5.crystal; // core, runes, eye

type P2 = [number, number];
export interface GolemPose {
  /** torso, head and shoulders drop by this much (breathing, impact) */
  bob?: number;
  /** whole body shift */
  dx?: number;
  /** fist centres (S = 1 coordinates); default hangs beside the legs */
  lf?: P2;
  rf?: P2;
  /** leg lift (pixels) */
  legL?: number;
  legR?: number;
  /** rune glow: 0 off, 1 waking, 2 lit, 3 white-hot */
  runes?: number;
  /** core: 0 dimmed (stagger), 1 calm, 2 bright, 3 blazing */
  core?: number;
  coreDy?: number;
  eye?: 'calm' | 'bright' | 'flare' | 'dim' | 'shut';
  /** head offset (tilt) */
  head?: P2;
  /** plates drift apart (stagger: the binding weakens) */
  drift?: number;
  /** the shoulders lift with raised arms */
  shrug?: number;
  post?: (img: Img, S: number) => void;
  /** concept-art detail */
  detail?: boolean;
}

const REST_L: P2 = [6, 36];
const REST_R: P2 = [42, 36];

// ------------------------------------------------------------------------------------------ plates
interface PlateOpts {
  moss?: number;
  /** rune polylines in S = 1 coordinates */
  runes?: P2[][];
  seed?: number;
  /** add carved masonry seams (concept detail) */
  seams?: boolean;
  /** 0..1: how much of the interior falls into shadow (bottom plates are darker) */
  dark?: number;
  vines?: number[];
  flowers?: P2[];
  /** carved lines that never glow (seams, fluting, knuckles), S = 1 coordinates */
  grooves?: P2[][];
  /** lichen specks on the surface (concept scale) */
  lichen?: boolean;
}

/** Draw one stone plate (polygon in S = 1 coordinates) into its own outlined layer. */
function plate(S: number, W: number, pts: P2[], runeGlow: number, o: PlateOpts = {}): Img {
  const L = new Img(W, W);
  const sp = pts.map(([x, y]) => [x * S, y * S] as P2);
  poly(L, sp, 1);
  const seed = o.seed ?? 1;
  // weathering: chip a few pixels off the edges (concept scale only)
  if (S > 1) {
    const src = L.clone();
    src.each((x, y) => {
      const edge = !src.get(x + 1, y) || !src.get(x - 1, y) || !src.get(x, y + 1) || !src.get(x, y - 1);
      if (edge && hash2(x >> 1, y >> 1, seed + 5) > 0.84) L.set(x, y, 0);
    });
  }
  const ray = (x: number, y: number, dx: number, dy: number, cap: number) => {
    let k = 0;
    while (k < cap && L.get(x + dx * (k + 1), y + dy * (k + 1))) k++;
    return k;
  };
  const cap = 8 * S;
  const out = new Img(W, W);
  L.each((x, y) => {
    const up = ray(x, y, 0, -1, cap), lf = ray(x, y, -1, 0, cap), dn = ray(x, y, 0, 1, cap), rt = ray(x, y, 1, 0, cap);
    const a = up + lf + ray(x, y, -1, -1, cap), b = dn + rt + ray(x, y, 1, 1, cap);
    const v = (b - a) / Math.max(1, a + b); // +1 lit rim, -1 far side
    // the whole body is lit from the top-left: the far side sinks into shadow
    const gl = x / W - 0.5 + (y / W - 0.5) * 0.7;
    const grain = tfbm(x, y, W, 6 * S, seed, 2) - 0.5;
    let t = 2.35 + (v > 0.5 ? 0.55 : v < -0.3 ? -0.75 : 0) - gl * 1.7 - (o.dark ?? 0) * 0.6 + grain * (S > 1 ? 1.3 : 0.5);
    // bevels: lit top/left lip, dark bottom/right lip
    if (up === 0) t = lf < 3 * S || S > 1 ? 4 : 3;
    else if (up === 1 && S > 1) t = Math.max(t, 3);
    else if (lf === 0) t = 3;
    if (dn === 0 || rt === 0) t = 1;
    else if (S > 1 && (dn === 1 || rt === 1)) t = Math.min(t, 1.6);
    const k0 = Math.floor(t), f = t - k0;
    const k = Math.max(1, Math.min(4, f > (bayerT(x, y) * 0.8 + 0.1) ? k0 + 1 : k0));
    out.set(x, y, ST[k]);
  });
  // cracks: carved lines with a lit lip below
  const nCr = Math.max(1, Math.round((sp.length * S * S) / (S > 1 ? 4 : 3)));
  for (let c = 0; c < nCr; c++) {
    let x = Math.round(minX(sp) + hash2(c, seed, 7) * (maxX(sp) - minX(sp)));
    let y = Math.round(minY(sp) + hash2(seed, c, 9) * (maxY(sp) - minY(sp)));
    const len = (2 + Math.floor(hash2(c, c, seed) * 3)) * S;
    for (let k = 0; k < len; k++) {
      if (out.get(x, y) && out.get(x, y + 1) && out.get(x + 1, y)) {
        out.set(x, y, ST[1]);
        if (S > 1 && out.get(x + 1, y + 1) >= ST[2]) out.set(x + 1, y + 1, ST[3]);
      }
      x += hash2(x, y, seed + k) < 0.45 ? 1 : 0;
      y += 1;
    }
  }
  // masonry seams (concept detail)
  if (o.seams) {
    const y0 = minY(sp), y1 = maxY(sp);
    for (let y = y0 + 7 * S; y < y1 - 3 * S; y += 7 * S)
      for (let x = minX(sp); x <= maxX(sp); x++) if (out.get(x, y) && out.get(x, y - 1) && out.get(x, y + 1) && hash2(x >> 3, y, seed) > 0.3) {
        out.set(x, y, ST[1]);
        if (out.get(x, y + 1) > ST[1]) out.set(x, y + 1, ST[3]);
      }
  }
  // carved grooves: a dark cut with a lit lip below-right
  for (const r of o.grooves ?? []) {
    for (let i = 0; i + 1 < r.length; i++)
      for (const [x, y] of linePts(r[i][0] * S, r[i][1] * S, r[i + 1][0] * S, r[i + 1][1] * S)) {
        if (!out.get(x, y) || out.get(x, y) === ST[0]) continue;
        out.set(x, y, ST[1]);
        if (S > 1 && out.get(x + 1, y + 1) > ST[1]) out.set(x + 1, y + 1, ST[3]);
      }
  }
  if (o.lichen && S > 1)
    out.each((x, y, c) => {
      if (c === ST[2] || c === ST[3]) {
        const n = tfbm(x, y, W, 5, seed + 17, 2);
        if (n > 0.66) out.set(x, y, n > 0.72 && (x + y) & 1 ? MO[3] : MO[2]);
      }
    });
  // runes: carved grooves that fill with core light
  for (const r of o.runes ?? []) {
    for (let i = 0; i + 1 < r.length; i++) {
      const pts2 = linePts(r[i][0] * S, r[i][1] * S, r[i + 1][0] * S, r[i + 1][1] * S);
      for (const [x, y] of pts2) {
        if (!out.get(x, y)) continue;
        const c = runeGlow <= 0 ? ST[S > 1 ? 1 : 0] : runeGlow === 1 ? K[2] : runeGlow === 2 ? K[3] : C.white;
        out.set(x, y, c);
        if (S > 1) {
          // the groove's lit lip, or a halo of light around a glowing rune
          for (const [ax, ay] of [[1, 1], [1, 0], [0, 1]] as P2[]) {
            const q = out.get(x + ax, y + ay);
            if (!q || q === c || q === K[2] || q === K[3] || q === C.white) continue;
            if (runeGlow <= 0) {
              if (ax + ay === 2) out.set(x + ax, y + ay, ST[3]);
            } else out.set(x + ax, y + ay, runeGlow >= 2 ? K[2] : K[1]);
          }
        }
      }
    }
  }
  // moss on the upper surface, hanging vines, tiny flowers
  if (o.moss) {
    const depth = (x: number) => Math.max(1, Math.round((o.moss! + (tfbm(x, 0, W, 3 * S, seed + 2, 2) - 0.5) * 2.4) * S));
    for (let x = 0; x < W; x++) {
      let top = -1;
      for (let y = 0; y < W; y++) if (out.get(x, y)) {
        top = y;
        break;
      }
      if (top < 0) continue;
      const d = depth(x);
      for (let j = 0; j < d; j++) {
        if (!out.get(x, top + j)) break;
        const n = hash2(x, top + j, seed + 9);
        const litSide = x < W * 0.6;
        out.set(x, top + j, j === 0 ? (S > 1 && n > 0.7 && litSide ? MO[4] : litSide || n > 0.5 ? MO[3] : MO[2]) : j === d - 1 ? MO[1] : n > (litSide ? 0.6 : 0.8) ? MO[3] : MO[2]);
      }
      // a moss drip below the clump
      if (S > 1 && hash2(x, 1, seed) > 0.8 && out.get(x, top + d)) out.set(x, top + d, MO[1]);
    }
    for (const vx0 of o.vines ?? []) {
      const vx = Math.round(vx0 * S);
      let top = -1;
      for (let y = 0; y < W; y++) if (out.get(vx, y)) {
        top = y;
        break;
      }
      if (top < 0) continue;
      const len = (3 + Math.floor(hash2(vx, seed, 3) * 4)) * S;
      for (let j = 0; j < len; j++) {
        const y = top + depth(vx) + j;
        const x = vx + (S > 1 && (j >> 2) & 1 ? 1 : 0);
        out.set(x, y, j === len - 1 ? FO[2] : j % 3 === 0 ? FO[3] : FO[2]);
        // leaves along the vine (concept scale)
        if (S > 1 && j % 4 === 1) {
          out.set(x - 1, y, FO[3]);
          out.set(x - 2, y + 1, FO[2]);
        }
        if (S > 1 && j % 4 === 3) out.set(x + 1, y, FO[4]);
      }
    }
    for (const [fx, fy] of o.flowers ?? []) {
      const x = Math.round(fx * S), y = Math.round(fy * S);
      if (!out.get(x, y)) continue;
      out.set(x, y, R5.gold[3]);
      out.set(x - 1, y, R5.rose[3]);
      out.set(x + 1, y, R5.rose[2]);
      out.set(x, y - 1, R5.rose[4]);
      if (S > 1) {
        out.set(x, y + 1, R5.rose[2]);
        out.set(x + 2, y + 1, FO[3]);
        out.set(x - 2, y + 1, FO[3]);
      }
    }
  }
  return rampOut(out);
}
const bayerT = (x: number, y: number) => bayer(x, y);
const minX = (p: P2[]) => Math.floor(Math.min(...p.map((q) => q[0])));
const maxX = (p: P2[]) => Math.ceil(Math.max(...p.map((q) => q[0])));
const minY = (p: P2[]) => Math.floor(Math.min(...p.map((q) => q[1])));
const maxY = (p: P2[]) => Math.ceil(Math.max(...p.map((q) => q[1])));
const mir = (pts: P2[]): P2[] => pts.map(([x, y]) => [48 - x, y] as P2).reverse();
const shiftP = (pts: P2[], dx: number, dy: number): P2[] => pts.map(([x, y]) => [x + dx, y + dy] as P2);
/** a chamfered block centred at c, w × h, rotated by angle a */
function block(c: P2, w: number, h: number, a = 0, ch = 2): P2[] {
  const hw = w / 2, hh = h / 2;
  const base: P2[] = [[-hw + ch, -hh], [hw - ch, -hh], [hw, -hh + ch], [hw, hh - ch], [hw - ch, hh], [-hw + ch, hh], [-hw, hh - ch], [-hw, -hh + ch]];
  const ca = Math.cos(a), sa = Math.sin(a);
  return base.map(([x, y]) => [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca] as P2);
}

// ------------------------------------------------------------------------------------------ core
function drawCore(img: Img, S: number, cx: number, cy: number, level: number) {
  const r: Ramp = level <= 0 ? [K[0], K[0], K[1], K[1], K[2]] : level === 1 ? K : level === 2 ? [K[1], K[2], K[3], K[4], C.white] : [K[2], K[3], K[4], C.white, C.white];
  const hw = 3 * S, hh = 5 * S;
  // a soft ring of light on the cavity walls; the middle stays dark so the crystal reads
  if (level > 0) {
    const R = (level >= 2 ? 8 : 7) * S;
    for (let y = cy - R; y <= cy + R; y++)
      for (let x = cx - R; x <= cx + R; x++) {
        if (img.get(x, y) !== GLOW_SLOT) continue;
        const d = Math.hypot((x - cx) / 0.8, y - cy) / R;
        if (d > 1) continue;
        let k = level >= 3 ? (d < 0.6 ? 2 : 1) : d > 0.7 ? 0 : d < 0.45 ? 1 : -1;
        if (level === 1 && (x + y) & 1) k--;
        if (k >= 0) img.set(x, y, [K[1], K[2], K[3]][k]);
      }
  }
  // the crystal: a long diamond with four facets and a lit spine
  for (let y = -hh; y <= hh; y++)
    for (let x = -hw; x <= hw; x++) {
      if (Math.abs(x) / hw + Math.abs(y) / hh > 1) continue;
      const left = x < 0, upper = y < 0;
      let k = upper ? (left ? 3 : 2) : left ? 2 : 1;
      if (x === 0 || (S > 1 && x === -1)) k = upper ? 4 : 3;
      if (Math.abs(x) / hw + Math.abs(y) / hh > 0.8) k = Math.max(0, k - 1);
      img.set(cx + x, cy + y, r[k]);
    }
  img.set(cx - S, cy - 3 * S, level <= 0 ? r[3] : C.white);
  if (S > 1) {
    img.set(cx - 2, cy - 5, r[4]);
    img.set(cx - 3, cy - 2, r[4]);
  }
}
/** a placeholder colour for the dark cavity so the halo only paints inside it */
const GLOW_SLOT = R5.violet[0];

// ------------------------------------------------------------------------------------------ golem
export function golem(p: GolemPose, S = 1): Img {
  const W = 48 * S;
  const img = new Img(W, W);
  const bob = p.bob ?? 0;
  const dx = p.dx ?? 0;
  const rg = p.runes ?? 0;
  const drift = p.drift ?? 0;
  const det = !!p.detail;
  const put = (L: Img) => blit(img, L, 0, 0);
  const T = (pts: P2[], ddx = 0, ddy = 0) => shiftP(pts, dx + ddx, bob + ddy);
  const side = <X,>(s0: -1 | 1, left: X, right: X) => (s0 < 0 ? left : right);

  // ---- legs: broken column drums with heavy plinth feet; they stay planted while the torso bobs
  const leg = (sd: -1 | 1, lift: number) => {
    const col: P2[] = [[16, 33], [22.5, 33], [22, 41], [16.5, 41]];
    const foot: P2[] = [[14, 40], [24.5, 40], [25, 46], [13.5, 46]];
    const flute: P2[][] = [[[18, 34], [18, 40]], [[20.5, 34], [20.5, 40]]];
    const m = (q: P2[]) => shiftP(sd < 0 ? q : mir(q), dx, -lift);
    put(plate(S, W, m(col), 0, { seed: 30 + sd, dark: 0.35, grooves: flute.map(m), lichen: det }));
    put(plate(S, W, m(foot), rg, { seed: 40 + sd, moss: lift ? 0 : 0.8, runes: [m([[16, 43.5], [22, 43.5]])], lichen: det }));
  };
  leg(-1, p.legL ?? 0);
  leg(1, p.legR ?? 0);

  // ---- waist: a lintel stone with a belt of runes
  put(plate(S, W, T([[16.5, 29], [31.5, 29], [30, 35], [18, 35]]), rg, { seed: 5, dark: 0.3, runes: [T([[19, 32], [21, 32], [22, 33], [26, 33], [27, 32], [29, 32]])], lichen: det }));

  // ---- arms: shoulder -> upper arm -> forearm -> fist, segments floating apart on the core's light
  const lf = p.lf ?? REST_L, rf = p.rf ?? REST_R;
  const raised = (f: P2) => f[1] < 20;
  const armParts = (sd: -1 | 1, f: P2) => {
    const sh: P2 = [side(sd, 8 - drift, 40 + drift), 15 + bob];
    const fx = f[0] + dx, fy = f[1] + (raised(f) ? 0 : bob * 0.5);
    const ang = Math.atan2(fy - sh[1], fx - sh[0]);
    const at = (t: number): P2 => [sh[0] + (fx - sh[0]) * t + dx * (1 - t), sh[1] + (fy - sh[1]) * t];
    const g = 1 + drift * 0.6;
    const ua = at(0.3), fa = at(0.64);
    const out: Img[] = [];
    out.push(plate(S, W, block([ua[0] - Math.cos(ang) * g * 0.5, ua[1] - Math.sin(ang) * g * 0.5], 6, 7, ang - Math.PI / 2, 2), 0, { seed: 50 + sd, dark: 0.2 }));
    // forearm: a heavy bracer stone with a chevron rune
    const fr: P2[] = [[fa[0] - 1.5 * sd, fa[1] - 2], [fa[0] + 0.5 * sd, fa[1]], [fa[0] - 1.5 * sd, fa[1] + 2]];
    out.push(plate(S, W, block(fa, 8, 9, ang - Math.PI / 2, 2.5), rg, { seed: 60 + sd, moss: raised(f) ? 0 : 0.6, runes: [fr], lichen: det }));
    // fist: knuckles towards the camera, a thumb on the inner side
    const cy = fy + g * 0.3;
    const fist = block([fx, cy], 10, 8, 0, 1.6);
    const kn: P2[][] = [[[fx - 4, cy - 0.5], [fx + 4, cy - 0.5]], [[fx - 1.7, cy], [fx - 1.7, cy + 3.5]], [[fx + 0.8, cy], [fx + 0.8, cy + 3.5]], [[fx + 3.2, cy], [fx + 3.2, cy + 3.5]]];
    if (sd > 0) for (const k of kn) for (const q of k) q[0] = 2 * fx - q[0] - 0.5;
    out.push(plate(S, W, fist, rg, { seed: 70 + sd, dark: 0.1, moss: raised(f) ? 0.7 : 0, grooves: kn, lichen: det }));
    const thumb = block([fx - sd * 5.2, cy - 1], 3, 4, 0, 1);
    out.push(plate(S, W, thumb, 0, { seed: 80 + sd }));
    const glow = (t: number) => {
      if (p.core === 0) return;
      const q = at(t);
      return { x: Math.round(q[0] * S), y: Math.round(q[1] * S), c: rg >= 2 ? K[4] : K[3] };
    };
    return { parts: out, seams: [glow(0.16), glow(0.48), glow(0.82)] };
  };
  const LA = armParts(-1, lf), RA = armParts(1, rf);
  const drawArm = (A: typeof LA) => {
    for (const L of A.parts) put(L);
  };
  const seamLights = () => {
    for (const s0 of [...LA.seams, ...RA.seams]) if (s0 && !img.get(s0.x, s0.y)) {
      img.set(s0.x, s0.y, s0.c);
      if (S > 1) img.set(s0.x + 1, s0.y, K[2]);
    }
  };
  // raised arms go behind the shoulders (the fists come forward over them, drawn later)
  const armOnly = (A: typeof LA) => {
    for (const L of A.parts.slice(0, 2)) put(L);
  };
  const fistOnly = (A: typeof LA) => {
    for (const L of A.parts.slice(2)) put(L);
  };
  if (raised(lf)) armOnly(LA);
  if (raised(rf)) armOnly(RA);

  // ---- torso: a ruined archway of stones; the core floats in the arch
  const AC: P2 = [24, 19.5]; // arch centre
  const AR = 5.6;
  const arc = (a0: number, a1: number, r: number, n = 6): P2[] => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [AC[0] + Math.cos(a) * r, AC[1] + Math.sin(a) * r] as P2;
  });
  const cav: P2[] = [...arc(Math.PI, 2 * Math.PI, AR, 10), [29.6, 27.5], [24, 29], [18.4, 27.5]];
  const cavL = new Img(W, W);
  poly(cavL, T(cav).map(([x, y]) => [x * S, y * S] as P2), GLOW_SLOT);
  blit(img, cavL, 0, 0);
  const ccx = Math.round((24 + dx) * S), ccy = Math.round((21.5 + bob + (p.coreDy ?? 0)) * S);
  drawCore(img, S, ccx, ccy, p.core ?? 1);
  if ((p.core ?? 1) > 0) {
    for (const [ox, oy] of [[-5, -4], [4, 5]] as P2[]) {
      const x = ccx + ox * S, y = ccy + oy * S;
      img.set(x, y, ST[3]);
      img.set(x + 1, y, ST[2]);
      if (S > 1) {
        img.set(x, y + 1, ST[2]);
        img.set(x + 1, y + 1, ST[1]);
        img.set(x, y - 1, ST[4]);
      }
    }
  }
  // chest plates: the arch's two springers, their inner edge following the arch
  const chestL: P2[] = [[11, 13], [20.5, 10.5], ...arc(-Math.PI * 0.62, -Math.PI, AR + 0.2, 4), [18.3, 27], [20.5, 29.6], [16, 30], [12, 22]];
  const vous = (sd: -1 | 1): P2[][] => [-0.82, -0.94].map((t) => {
    const a = sd < 0 ? Math.PI * (1 + t + 1) : -Math.PI * (t + 1) + Math.PI;
    void a;
    const ang = sd < 0 ? Math.PI * (2 + t) : -Math.PI * (1 + t);
    return [[AC[0] + Math.cos(ang) * (AR + 0.5), AC[1] + Math.sin(ang) * (AR + 0.5)], [AC[0] + Math.cos(ang) * (AR + 5), AC[1] + Math.sin(ang) * (AR + 5)]] as P2[];
  });
  put(plate(S, W, T(chestL, -drift * 0.5), rg, { seed: 11, moss: 0.9, flowers: [[13, 13.3]], vines: [12], seams: det, grooves: vous(-1).map((g) => T(g, -drift * 0.5)), lichen: det, runes: [T([[14, 18], [16, 20], [14, 22], [15, 26]], -drift * 0.5)] }));
  put(plate(S, W, T(mir(chestL), drift * 0.5), rg, { seed: 12, moss: 0.9, vines: [36], seams: det, grooves: vous(1).map((g) => T(g, drift * 0.5)), lichen: det, runes: [T([[34, 18], [32, 20], [34, 22], [33, 26]], drift * 0.5)] }));
  put(plate(S, W, T([[19.5, 28.5], [28.5, 28.5], [27.5, 31], [20.5, 31]]), 0, { seed: 13, dark: 0.5 }));

  // ---- head: a carved stone mask with a broken crest and a glowing visor, sunk between the shoulders
  const hd = p.head ?? [0, 0];
  const hx = hd[0], hy = hd[1] - drift;
  const headPts: P2[] = [[19, 3.5], [29, 3.5], [30.5, 6], [31, 8.5], [30, 13], [18, 13], [17, 8.5], [17.5, 6]];
  // horns sweeping out from the temples; the right one snapped off long ago
  const hornL: P2[] = [[18.6, 7], [15.6, 5.2], [14, 1.6], [17, 3.2], [19.6, 4.2]];
  const hornR: P2[] = [[29, 4.2], [31.4, 3.2], [32.6, 4.4], [31.8, 6], [29.6, 7]];
  put(plate(S, W, T(hornL, hx, hy), 0, { seed: 24 }));
  put(plate(S, W, T(hornR, hx, hy), 0, { seed: 25 }));
  const H = plate(S, W, T(headPts, hx, hy), rg >= 2 ? rg : 0, { seed: 21, moss: 1.2, flowers: [[26.5, 4.3]], lichen: det, runes: [T([[23, 5.6], [24, 4.6], [25, 5.6]], hx, hy)],
    grooves: [T([[21.5, 11], [21.5, 12.4]], hx, hy), T([[24, 11], [24, 12.4]], hx, hy), T([[26.5, 11], [26.5, 12.4]], hx, hy), T([[24, 7.5], [24, 9.5]], hx, hy)] });
  // brow ridge, and two deep-set eyes that burn with core light
  const vy = Math.round((8 + bob + hy) * S);
  for (let x = Math.round((18.5 + dx + hx) * S); x <= Math.round((29.5 + dx + hx) * S); x++) {
    if (H.get(x, vy - S) && H.get(x, vy - S) !== ST[0]) H.set(x, vy - S, ST[4]);
    if (S > 1 && H.get(x, vy - S + 1)) H.set(x, vy - S + 1, ST[3]);
  }
  const eye = p.eye ?? 'calm';
  for (const ex of [20, 25.5]) {
    const x0 = Math.round((ex + dx + hx) * S), w = 3 * S, h = 2 * S;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const inner = i >= Math.floor(S / 2) && i < w - Math.ceil(S / 2) && j >= h - S - (S > 1 ? 1 : 0) && j < h;
        let c: number = ST[0];
        const centre = (ex < 24 ? i >= w - 2 * S : i < 2 * S) && j >= h - S;
        if (eye === 'calm') c = centre ? (j === h - 1 && i % 2 ? K[3] : K[4]) : inner ? K[2] : ST[0];
        else if (eye === 'bright') c = centre ? C.white : inner ? K[4] : K[1];
        else if (eye === 'flare') c = centre || inner ? C.white : K[3];
        else if (eye === 'dim') c = centre ? K[1] : ST[0];
        else c = j === h - 1 ? ST[1] : ST[0];
        H.set(x0 + i, vy + j, c);
      }
  }
  put(H);
  // the keystone collar under the head
  put(plate(S, W, T([[17, 11.8], [31, 11.8], [29.5, 14.5], [18.5, 14.5]]), rg, { seed: 23, dark: 0.2, lichen: det }));
  put(plate(S, W, T([[21.6, 12.5], [26.4, 12.5], [25.6, 15.8], [22.4, 15.8]]), rg, { seed: 26, runes: [T([[24, 13.5], [24, 14.8]])] }));

  // ---- shoulders: huge mossy pauldrons carved with a ring rune
  const pauldron0: P2[] = [[1.5, 13], [3.5, 9], [9, 7.5], [15, 8.5], [18, 12], [17, 17], [11, 19.5], [4, 19]];
  const pauldron = shiftP(pauldron0, 0, -(p.shrug ?? 0));
  put(plate(S, W, T(pauldron, -drift), rg, { seed: 31, moss: 1.6, vines: [4, 8, 14], flowers: [[7, 7.6]], seams: det, lichen: det, runes: [T([[6, 13], [9, 11], [12, 13], [9, 15], [6, 13]], -drift, -(p.shrug ?? 0))] }));
  put(plate(S, W, T(mir(pauldron), drift), rg, { seed: 32, moss: 1.6, vines: [35, 41, 44], flowers: det ? [[42, 8.6]] : [], seams: det, lichen: det, runes: [T([[42, 13], [39, 11], [36, 13], [39, 15], [42, 13]], drift, -(p.shrug ?? 0))] }));

  if (!raised(lf)) drawArm(LA);
  else fistOnly(LA);
  if (!raised(rf)) drawArm(RA);
  else fistOnly(RA);
  seamLights();

  // the core lights the inner faces of the arch around it
  if ((p.core ?? 1) > 0) {
    const lit = new Map<number, number>([[ST[1], K[1]], [ST[2], K[2]], [ST[3], K[3]], [ST[4], K[4]]]);
    const reach = S;
    const src = img.clone();
    const open = (x: number, y: number) => cavL.get(x, y) && !lit.has(src.get(x, y)) && src.get(x, y) !== ST[0];
    src.each((x, y, c) => {
      if (!lit.has(c)) return;
      let near = 99;
      for (let j = -reach - 1; j <= reach + 1; j++)
        for (let i = -reach - 1; i <= reach + 1; i++) if (open(x + i, y + j) && Math.max(Math.abs(i), Math.abs(j)) < near) near = Math.max(Math.abs(i), Math.abs(j));
      if (near > reach + 1) return;
      // only faces that look towards the core (the arch's inner rim), not the stone hiding behind it
      if (near <= 1 || (near === 2 && (x + y) & 1)) img.set(x, y, lit.get(c)!);
    });
  }
  const o = inkShadowEdge(img);
  p.post?.(o, S);
  return o;
}

// ------------------------------------------------------------------------------------------ effects
function shock(img: Img, r: number, S = 1) {
  const cx = 24 * S, cy = 45 * S;
  for (let a = 0; a < Math.PI * 2; a += 0.05) {
    const x = Math.round(cx + Math.cos(a) * r * 1.7 * S), y = Math.round(cy + Math.sin(a) * r * 0.42 * S);
    if (y < cy - 3 * S || img.get(x, y)) continue;
    const k = Math.round(a * 20) % 4;
    img.set(x, y, k === 0 ? R5.earth[4] : k === 1 ? R5.earth[3] : k === 2 ? ST[3] : 0);
  }
}
function dust(img: Img, x: number, y: number, n: number) {
  const pts: [number, number, number][] = [[0, 0, R5.earth[3]], [1, -1, R5.earth[4]], [-1, -1, R5.earth[3]], [2, 0, R5.earth[2]], [-2, 0, R5.earth[2]], [0, -2, R5.earth[4]]];
  for (const [dx, dy, c] of pts.slice(0, n)) if (!img.get(x + dx, y + dy)) img.set(x + dx, y + dy, c);
}
function debris(img: Img, pts: P2[]) {
  for (const [x, y] of pts) {
    img.set(x, y, ST[3]);
    img.set(x + 1, y, ST[2]);
    img.set(x, y + 1, ST[1]);
  }
}

export function golemRows(): Row[] {
  return [
    {
      name: 'idle', fps: 2.5, loop: true,
      frames: [golem({ core: 1 }), golem({ bob: 1, coreDy: -1, core: 2, lf: [7, 38], rf: [41, 38] })],
    },
    {
      name: 'walk', fps: 5, loop: true,
      frames: [
        golem({ legL: 3, dx: 1, lf: [8, 35], rf: [41, 38] }),
        golem({ bob: 1, lf: [7, 37], rf: [41, 37], post: (i) => { dust(i, 11, 45, 6); dust(i, 22, 45, 4); } }),
        golem({ legR: 3, dx: -1, lf: [7, 38], rf: [40, 35] }),
        golem({ bob: 1, lf: [7, 37], rf: [41, 37], post: (i) => { dust(i, 36, 45, 6); dust(i, 26, 45, 4); } }),
      ],
    },
    {
      // the big telegraph: both fists climb overhead, the runes light up one by one, the core blazes
      name: 'windup', fps: 4, loop: false,
      frames: [
        golem({ bob: 1, lf: [5, 24], rf: [43, 24], runes: 1, core: 2, eye: 'bright' }),
        golem({ bob: -1, shrug: 1, lf: [5, 11], rf: [43, 11], runes: 2, core: 2, coreDy: -1, eye: 'bright' }),
        golem({ bob: -2, shrug: 2, lf: [8, 5], rf: [40, 5], runes: 3, core: 3, coreDy: -1, eye: 'flare', post: (i) => { star(i, 2, 2, 2, C.white, K[3]); star(i, 45, 2, 2, C.white, K[3]); star(i, 24, 30, 1, C.white, K[3]); } }),
      ],
    },
    {
      name: 'slam', fps: 10, loop: false,
      frames: [
        golem({ bob: 0, lf: [14, 22], rf: [34, 22], runes: 3, core: 3, eye: 'flare', post: (i) => {
          // speed lines trailing the falling fists
          for (const x of [10, 13, 16, 32, 35, 38]) for (let y = 4; y < 14; y++) if (!i.get(x, y) && (y + x) % 3) i.set(x, y, y < 8 ? ST[2] : ST[3]);
        } }),
        golem({ bob: 3, lf: [15, 40], rf: [33, 40], runes: 3, core: 3, eye: 'flare', post: (i) => {
          shock(i, 9);
          debris(i, [[6, 33], [41, 31], [24, 38], [3, 40], [44, 41]]);
          star(i, 24, 43, 2, C.white, R5.gold[3]);
          star(i, 4, 36, 1, C.white, R5.earth[4]);
          star(i, 43, 35, 1, C.white, R5.earth[4]);
        } }),
        golem({ bob: 2, lf: [15, 40], rf: [33, 40], runes: 1, core: 2, eye: 'bright', post: (i) => { shock(i, 13); debris(i, [[2, 42], [45, 43]]); } }),
      ],
    },
    {
      name: 'hurt', fps: 8, loop: false,
      frames: [golem({ bob: -1, head: [-1, -1], lf: [6, 35], rf: [43, 34], core: 3, eye: 'shut', post: (i) => debris(i, [[30, 6], [34, 3], [12, 5], [38, 9]]) })],
    },
    {
      // the binding falters: plates drift apart, the core and the runes go dark
      name: 'stagger', fps: 3, loop: true,
      frames: [
        golem({ bob: 3, dx: -1, head: [-1, 2], drift: 1, lf: [9, 41], rf: [40, 41], core: 0, coreDy: 2, eye: 'dim', post: (i) => debris(i, [[20, 1], [29, 3]]) }),
        golem({ bob: 3, dx: 1, head: [1, 2], drift: 1, lf: [8, 41], rf: [39, 41], core: 0, coreDy: 3, eye: 'dim', post: (i) => debris(i, [[21, 3], [28, 0]]) }),
      ],
    },
  ];
}

/** The 96×96 concept sprite: the golem at rest at double resolution, runes half-lit to show the pattern. */
export function golemConcept(): Img {
  const o = golem({ core: 2, runes: 1, eye: 'bright', detail: true }, 2);
  // a few drifting motes of core light
  for (const [x, y, s] of [[30, 30, 1], [66, 26, 1], [48, 70, 1], [20, 52, 1], [78, 58, 1]] as [number, number, number][]) if (!o.get(x, y)) star(o, x, y, s, K[4], K[2]);
  return o;
}
export { INK };
