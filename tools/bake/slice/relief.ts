// Small pictures with real form. Every shape is given a height, and one torch at the upper left lights it, as it lights the world and the iron of the globe.
// What burns is not lit: it is the light. It shines on whatever lies near it. Colours move in flat steps, never in dots.
import { curve, type P } from '../cel.ts'; import { Img } from '../png.ts';
export type R3 = [string, string, string]; export const INK = '#0b080d'; const TAU = Math.PI * 2, SS = 4, L = (() => { const n = Math.hypot(.52, .66, .54); return [-.52 / n, -.66 / n, .54 / n]; })();
const num = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = (c: number[]) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number) => { const p = num(a), q = num(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); }; const lum = (h: string) => { const c = num(h); return (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255; };
/** Five tones of one material: shadow goes cool, light goes warm. */
const ramp = (r: R3 | string): string[] => typeof r === 'string' ? [mix(r, '#120a20', .66), mix(r, '#160c26', .36), r, mix(r, '#ffe8bc', .3), mix(r, '#fff4dc', .62)] : [mix(r[0], '#0e0818', .42), r[0], r[1], r[2], mix(r[2], '#fff8e6', .55)];
type Shape = { poly: [number, number][] } | { test: (x: number, y: number) => boolean };
interface Part { mat: string[]; how: 'round' | 'cut' | 'flat' | 'glow'; nx: Float32Array | null; ny: Float32Array | null; tilt: (x: number, y: number) => number }
/** Squared distance to the nearest empty cell, exact. */
function edt(m: Uint8Array, W: number): Float32Array {
  const big = 1e9, f = new Float32Array(W * W), d = new Float32Array(W), v = new Int32Array(W), z = new Float32Array(W + 1); for (let i = 0; i < f.length; i++) f[i] = m[i] ? big : 0;
  const pass = (at: (q: number) => number) => { let k = 0; v[0] = 0; z[0] = -big; z[1] = big; for (let q = 1; q < W; q++) { let s: number; do { const p = v[k]; s = (f[at(q)] + q * q - f[at(p)] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = big; } k = 0; for (let q = 0; q < W; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[at(v[k])]; } for (let q = 0; q < W; q++) f[at(q)] = d[q]; };
  for (let x = 0; x < W; x++) pass(q => q * W + x); for (let y = 0; y < W; y++) pass(q => y * W + q); return f;
}
/** Pictures are written on a grid of `N` and drawn `W` pixels wide. */
export class Relief {
  readonly N: number; readonly W: number; readonly K: number; parts: Part[] = [{ mat: [], how: 'flat', nx: null, ny: null, tilt: () => 0 }]; tag: Int16Array; own: (string | null)[]; /** What is painted by hand and gives light. */ hot: Uint8Array; /** Sunk places. */ pit: Uint8Array;
  constructor(N: number, W: number) { this.N = N; this.W = W; this.K = W / N; this.tag = new Int16Array(W * W); this.own = Array(W * W).fill(null); this.hot = new Uint8Array(W * W); this.pit = new Uint8Array(W * W); }
  private raster(s: Shape, res: number, f: (i: number) => void) {
    const k = res / this.N; if ('test' in s) { for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) if (s.test((x + .5) / k, (y + .5) / k)) f(y * res + x); return; }
    const p = s.poly; for (let y = 0; y < res; y++) { const Y = (y + .5) / k, X: number[] = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a[1] <= Y) !== (b[1] <= Y)) X.push(a[0] + (Y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } X.sort((a, b) => a - b); for (let q = 0; q + 1 < X.length; q += 2) for (let x = Math.max(0, Math.ceil(X[q] * k - .5)); x <= Math.min(res - 1, Math.floor(X[q + 1] * k - .5)); x++) f(y * res + x); }
  }
  /** A body. `round` swells like a cushion, up to `fat` wide. `cut` has a chiselled edge and a flat face. */
  body(mat: R3 | string | string[], s: Shape, how: Part['how'], fat = 5) {
    const id = this.parts.length, W = this.W, M = W * SS, e = SS * this.K; let nx: Float32Array | null = null, ny: Float32Array | null = null, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    if (how === 'round' || how === 'cut') {
      const m = new Uint8Array(M * M); this.raster(s, M, i => { m[i] = 1; }); const d = edt(m, M); let far = 0; for (const v of d) far = Math.max(far, v); far = Math.sqrt(far); const R = how === 'round' ? Math.min(far, fat * e) : Math.min(far, 1.5 * e), h = new Float32Array(M * M);
      for (let i = 0; i < h.length; i++) { const q = Math.min(R, Math.sqrt(d[i])); h[i] = how === 'round' ? Math.sqrt(Math.max(0, R * R - (R - q) ** 2)) * .92 : q * .95; }
      if (how === 'round') for (let t = 0; t < 3; t++) { const c = h.slice(), r = SS >> 1; for (let y = r; y < M - r; y++) for (let x = r; x < M - r; x++) { const i = y * M + x; if (m[i]) h[i] = (c[i] * 2 + c[i - r] + c[i + r] + c[i - r * M] + c[i + r * M]) / 6; } }
      nx = new Float32Array(W * W); ny = new Float32Array(W * W); const g = Math.max(1, Math.round(SS * .6)), H = (x: number, y: number) => x < 0 || y < 0 || x >= M || y >= M ? 0 : h[y * M + x];
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const X = x * SS + (SS >> 1), Y = y * SS + (SS >> 1), a = (H(X + g, Y) - H(X - g, Y)) / (2 * g), b = (H(X, Y + g) - H(X, Y - g)) / (2 * g), n = Math.sqrt(a * a + b * b + 1); nx[y * W + x] = -a / n; ny[y * W + x] = -b / n; }
    }
    this.raster(s, W, i => { this.tag[i] = id; this.own[i] = null; this.hot[i] = how === 'glow' ? 1 : 0; this.pit[i] = 0; x0 = Math.min(x0, i % W); x1 = Math.max(x1, i % W); y0 = Math.min(y0, i / W | 0); y1 = Math.max(y1, i / W | 0); });
    // a wide flat face is never one tone: the end near the torch is lighter
    const span = Math.max(4, x1 - x0 + y1 - y0), big = how === 'cut' ? Math.min(.34, span / W * .3) : .1; this.parts.push({ mat: Array.isArray(mat) && mat.length === 5 ? mat : ramp(mat as R3 | string), how, nx, ny, tilt: (x, y) => (.5 - (x - x0 + y - y0) / span) * big }); return id;
  }
  /** Paint over what is there. Ink digs a hole. */
  inlay(col: string, s: Shape) { this.raster(s, this.W, i => { if (!this.tag[i]) return; if (lum(col) < .06) { this.own[i] = col; this.pit[i] = 1; } else { this.own[i] = '~' + col; this.pit[i] = 0; } this.hot[i] = 0; }); }
  at(x: number, y: number): [number, number] { return [Math.round((x + .5) * this.K - .5), Math.round((y + .5) * this.K - .5)]; }
  /** One pixel in a colour of its own. In empty air it is a spark. */
  dot(col: string, x: number, y: number, hot = false) { const W = this.W; if (x < 0 || y < 0 || x >= W || y >= W) return; const i = y * W + x; if (!this.tag[i]) { this.tag[i] = -1; hot = hot || lum(col) > .45; } this.own[i] = col; this.pit[i] = 0; this.hot[i] = hot ? 1 : 0; }
  thread(col: string, pts: [number, number][], hot = false) { for (let k = 0; k + 1 < pts.length; k++) { const [x0, y0] = this.at(...pts[k]), [x1, y1] = this.at(...pts[k + 1]), n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let s = 0; s <= n; s++) this.dot(col, Math.round(x0 + (x1 - x0) * s / n), Math.round(y0 + (y1 - y0) * s / n), hot); } }
  /** Lights everything. `bg` is the colour of the niche behind, or null for the thing by itself. */
  img(bg: string | null): Img {
    const { W, K, tag, parts } = this, o = new Img(W, W), at = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= W ? 0 : tag[y * W + x], colour = (i: number): string | null => { if (!tag[i]) return null; const w = this.own[i]; if (w && w[0] !== '~') return w; const p = parts[tag[i]]; return w ? w.slice(1) : p.mat[2]; };
    // the light of what burns
    const lamps: [number, number, number[], number][] = []; for (let i = 0; i < W * W; i++) if (this.hot[i]) { const c = colour(i)!, q = num(c), lo = Math.min(...q) * .75, hi = Math.max(...q); /* even white fire throws coloured light */ lamps.push([i % W, i / W | 0, q.map(v => (v - lo) / (hi - lo) * hi), (.35 + lum(c) * .7) / (K * K)]); }
    const glow = (x: number, y: number): [number, string] => { let e = 0; const c = [0, 0, 0]; for (const [a, b, q, w] of lamps) { const d = ((x - a) ** 2 + (y - b) ** 2) / (K * K), k = w / (d + 5); if (d > 90) continue; e += k; for (let j = 0; j < 3; j++) c[j] += q[j] * k; } return [e, e ? hex(c.map(v => v / e)) : INK]; };
    const step = Math.max(1, Math.round(K * 1.2)), body = (i: number) => tag[i] !== 0;
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, t = tag[i], w = this.own[i]; if (!t) {
        const near = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1); if (near) { const hot = [[-1, 0], [1, 0], [0, -1], [0, 1]].every(([a, b]) => { const X = x + a, Y = y + b; return X < 0 || Y < 0 || X >= W || Y >= W || !tag[Y * W + X] || this.hot[Y * W + X]; }); if (!hot || !bg) { o.hex(x, y, INK); continue; } const [, c] = glow(x, y); o.hex(x, y, mix(c, '#14060e', .72)); continue; }
        if (!bg) continue;
        // the niche: hollow like a bowl, so its far wall is lit, with the shadow of the thing in it
        const u = (x + .5 - W / 2) / W * 2, v = (y + .5 - W / 2) / W * 2, f = (u * .62 + v * .78), r = Math.max(Math.abs(u), Math.abs(v)); let k = f > .78 && r > .6 ? 3 : f > .22 ? 2 : f > -.55 ? 1 : 0; if (x < step + 1 || y < step + 1) k = 0;
        const sh = step + 1; if (x >= sh && y >= sh && [0, 1].some(q => { const j = (y - sh + q) * W + x - sh + q; return body(j) && !this.hot[j]; })) k = -1; let c = mix(bg, '#08060e', [.62, .42, .2, 0][Math.max(0, k)]); if (k < 0) c = mix(bg, '#06040b', .8); const [e, q] = glow(x, y); c = mix(c, q, e > 2 ? .3 : e > 1.2 ? .2 : e > .62 ? .12 : e > .3 ? .05 : 0); o.hex(x, y, c); continue;
      }
      if (w && w[0] !== '~') { o.hex(x, y, w); continue; } const p = parts[t]; if (p.how === 'glow') { o.hex(x, y, w ? w.slice(1) : p.mat[2]); continue; }
      let l = p.nx ? p.nx[i] * L[0] + p.ny![i] * L[1] + Math.sqrt(Math.max(0, 1 - p.nx[i] ** 2 - p.ny![i] ** 2)) * L[2] : L[2]; l += p.tilt(x, y);
      // what lies on top throws a shadow down and to the right
      for (let q = 1; q <= step; q++) { const a = at(x - q, y - q); if (a > t && parts[a].how !== 'glow') { l -= .42; break; } } if (at(x - 1, y) > t && parts[at(x - 1, y)].how !== 'glow') l -= .1;
      // and light catches the lower lip of a hole
      if (x && y && this.pit[(y - 1) * W + x - 1] && !this.pit[i]) l += .3;
      const R = w ? ramp(w.slice(1)) : p.mat; let c = R[l > .95 ? 4 : l > .74 ? 3 : l > .34 ? 2 : l > .02 ? 1 : 0]; const [e, q] = glow(x, y); if (e > .55) c = mix(c, q, e > 1.8 ? .34 : e > 1.1 ? .24 : .13); o.hex(x, y, c);
    }
    return o;
  }
}
export const poly = (pts: P[], soft: boolean): Shape => ({ poly: curve(pts, soft ? 5 : 1) });
export const disc = (x: number, y: number, a: number, b = a): Shape => ({ test: (i, j) => ((i - x) / a) ** 2 + ((j - y) / b) ** 2 <= 1 });
export const hoop = (x: number, y: number, a: number, b: number): Shape => ({ test: (i, j) => { const d = Math.hypot(i - x, j - y); return d >= a && d <= b; } });
/** A thick line: a staff, a rope, a bone. */
export const rod = (pts: [number, number][], w: number): Shape => ({ test: (i, j) => { for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = pts[k], [c, d] = pts[k + 1], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((i - a) * u + (j - b) * v) / (u * u + v * v || 1))); if (Math.hypot(i - a - u * t, j - b - v * t) <= w / 2) return true; } return false; } });
export { TAU };
