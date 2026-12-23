// A small 2D painter for hand-placed pixel art. Every shape is one flat colour with a hard edge.
// Nothing is blended, dithered or resampled: what a shape covers is exactly what you see.
import { Img } from './png.ts';
export type P = [number, number] | [number, number, 1]; // a third value of 1 makes the point a sharp corner
const TAU = Math.PI * 2;
/** Closed curve through the points. Corners stay sharp, everything else is rounded. */
export function curve(pts: P[], step = 6): [number, number][] {
  const o: [number, number][] = [], n = pts.length; for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n]; const t0 = b[2] ? [c[0] - b[0], c[1] - b[1]] : [(c[0] - a[0]) / 2, (c[1] - a[1]) / 2], t1 = c[2] ? [c[0] - b[0], c[1] - b[1]] : [(d[0] - b[0]) / 2, (d[1] - b[1]) / 2];
    for (let k = 0; k < step; k++) { const t = k / step, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2; o.push([h0 * b[0] + h1 * t0[0] + h2 * c[0] + h3 * t1[0], h0 * b[1] + h1 * t0[1] + h2 * c[1] + h3 * t1[1]]); }
  } return o;
}
export class Cel {
  w: number; h: number; c: (string | null)[]; tag: Int16Array; keep: Uint8Array;
  constructor(w: number, h: number) { this.w = w; this.h = h; this.c = Array(w * h).fill(null); this.tag = new Int16Array(w * h); this.keep = new Uint8Array(w * h); }
  at(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x; }
  private span(pts: [number, number][], f: (i: number) => void) { let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) { const X: number[] = [], Y = y + .5; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= Y) !== (b[1] <= Y)) X.push(a[0] + (Y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let x = Math.max(0, Math.ceil(X[k] - .5)); x <= Math.min(this.w - 1, Math.floor(X[k + 1] - .5)); x++) f(y * this.w + x); } }
  /** A new part. Later shading can be limited to it by its number. */
  part(tag: number, col: string, pts: P[], step = 6) { this.span(curve(pts, step), i => { this.c[i] = col; this.tag[i] = tag; this.keep[i] = 0; }); return this; }
  /** Paint only over the given parts. This is how light and shadow planes are laid in. */
  on(tags: number | number[], col: string, pts: P[], step = 6) { const T = Array.isArray(tags) ? tags : [tags]; this.span(curve(pts, step), i => { if (T.includes(this.tag[i])) this.c[i] = col; }); return this; }
  disc(tag: number, col: string, x: number, y: number, r: number, ry = r) { for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (((i + .5 - x) / r) ** 2 + ((j + .5 - y) / ry) ** 2 <= 1) { const k = j * this.w + i; this.c[k] = col; this.tag[k] = tag; } return this; }
  ring(tag: number, col: string, x: number, y: number, r0: number, r1: number) { for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const d = Math.hypot(i + .5 - x, j + .5 - y); if (d >= r0 && d <= r1) { const k = j * this.w + i; this.c[k] = col; this.tag[k] = tag; } } return this; }
  /** One hand-placed pixel, safe from the clean-up pass. */
  dot(col: string, ...xy: [number, number][]) { for (const [x, y] of xy) { const i = this.at(x, y); if (i >= 0) { this.c[i] = col; this.keep[i] = 1; } } return this; }
  /** One-pixel line through points, no doubled corners. */
  line(col: string, pts: [number, number][], w = 1, tags?: number[]) { for (let k = 0; k + 1 < pts.length; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0); for (let s = 0; s <= n; s++) for (let q = 0; q < w; q++) { const x = Math.round(x0 + (x1 - x0) * s / n) + (flat ? 0 : q), y = Math.round(y0 + (y1 - y0) * s / n) + (flat ? q : 0), i = this.at(x, y); if (i >= 0 && (!tags || tags.includes(this.tag[i]))) { this.c[i] = col; this.keep[i] = 1; } } } return this; }
  /** Recolour the pixels of a part that face (dx,dy) and touch something else: rim light or a dark contour. */
  rim(tag: number, col: string, dx: number, dy: number, against?: number[], test?: (x: number, y: number) => boolean) { const hit: number[] = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x; if (this.tag[i] !== tag || test && !test(x, y)) continue; const j = this.at(x + dx, y + dy); if (j >= 0 && this.tag[j] !== tag && (!against || against.includes(this.tag[j]))) hit.push(i); } for (const i of hit) this.c[i] = col; return this; }
  /** Straight-sided spike: sword, ray, icicle. */
  spike(tag: number, col: string, x: number, y: number, a: number, r0: number, r1: number, w0: number, w1 = 0) { const s = Math.sin(a), c = -Math.cos(a), q = (r: number, w: number): P => [x + s * r - c * w, y + c * r + s * w, 1]; return this.part(tag, col, [q(r0, w0), q(r1, w1), q(r1, -w1), q(r0, -w0)], 1); }
  /** A tongue of flame with a curling tip. */
  tongue(tag: number, col: string, x: number, y: number, h: number, w: number, lean: number) { return this.part(tag, col, [[x - w * .7, y], [x - w, y - h * .28], [x - w * .45 + lean * .35, y - h * .62], [x + lean, y - h, 1], [x + w * .5 + lean * .55, y - h * .55], [x + w, y - h * .24], [x + w * .7, y], [x, y + h * .14]]); }
  /** Absorb stray single pixels, so every cluster is at least two pixels and looks placed. */
  clean() { for (let p = 0; p < 2; p++) { const s = this.c.slice(); for (let y = 1; y < this.h - 1; y++) for (let x = 1; x < this.w - 1; x++) { const i = y * this.w + x; if (this.keep[i] || !s[i]) continue; const n = [i - 1, i + 1, i - this.w, i + this.w]; if (n.some(j => s[j] === s[i])) continue; const m = new Map<string, number>(); for (const j of n) if (s[j]) m.set(s[j]!, (m.get(s[j]!) ?? 0) + 1); const b = [...m].sort((q, r) => r[1] - q[1])[0]; if (b) this.c[i] = b[0]; } } return this; }
  img() { const o = new Img(this.w, this.h); for (let i = 0; i < this.c.length; i++) if (this.c[i]) o.hex(i % this.w, Math.floor(i / this.w), this.c[i]!); return o; }
}
export const mirror = (pts: P[], axis: number): P[] => pts.map(p => (p[2] ? [axis * 2 - p[0], p[1], 1] : [axis * 2 - p[0], p[1]]) as P).reverse();
export const wave = (t: number, k = 0) => Math.sin(TAU * (t + k));
