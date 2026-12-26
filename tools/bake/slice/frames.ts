// Carved metalwork for the interface: reliquary cards, their shutters, bars, slots and dividers.
// Everything is built from round mouldings lit from the upper left and cut into flat steps of one five-colour metal. No blending, no dots.
import { Cel, curve, type P } from '../cel.ts'; import { Img } from '../png.ts'; import { PATRONS } from '../../../src/sim/data.ts'; import { NICHE, METAL, TRIMS } from '../../../src/slice/sizes.ts';
const num = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = (c: number[]) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a: string, b: string, t: number) => { const p = num(a), q = num(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
export const INK = '#07060c'; const PANEL = '#100e16', TAU = Math.PI * 2;
export { METAL };
type XY = [number, number]; const L = (() => { const v = [-.52, -.66, .54], n = Math.hypot(...v); return v.map(q => q / n); })(); const step = (l: number) => (l > .95 ? 4 : l > .76 ? 3 : l > .44 ? 2 : l > .08 ? 1 : 0);
const line = (a: XY, b: XY): XY[] => [a, b], arc = (x: number, y: number, r: number, a: number, b: number, n = 24): XY[] => [...Array(n + 1).keys()].map(i => { const t = a + (b - a) * i / n; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; }), flip = (p: XY[], ax: number): XY[] => p.map(([x, y]) => [ax * 2 - x, y]), bez = (p: P[]): XY[] => curve(p, 10);
export class Work {
  c: Cel; n = 0; ink = new Set<number>(); constructor(w: number, h: number) { this.c = new Cel(w, h); }
  px(x: number, y: number, col: string) { const i = this.c.at(x, y); if (i >= 0) { this.c.c[i] = col; this.c.tag[i] = this.n; this.c.keep[i] = 1; } }
  rect(col: string, x: number, y: number, w: number, h: number) { this.n++; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, col); return this; }
  /** A round moulding along a path. */
  tube(R: string[], pts: XY[], w: number, edge = true) { this.n++; const c = this.c, r = w / 2; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const hit: [number, number, string][] = [], rim: XY[] = []; for (let y = Math.floor(y0 - r - 2); y <= y1 + r + 2; y++) for (let x = Math.floor(x0 - r - 2); x <= x1 + r + 2; x++) { let d = 1e9, nx = 0, ny = 0; const X = x + .5, Y = y + .5; for (let k = 0; k + 1 < pts.length; k++) { const [ax, ay] = pts[k], [bx, by] = pts[k + 1], dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((X - ax) * dx + (Y - ay) * dy) / q)) : 0, ex = X - ax - dx * t, ey = Y - ay - dy * t, e = Math.hypot(ex, ey); if (e < d) { d = e; nx = ex; ny = ey; } } if (d <= r) { const u = Math.min(1, d / r) * .96, l = d || 1; hit.push([x, y, R[step(nx / l * u * L[0] + ny / l * u * L[1] + Math.sqrt(1 - u * u) * L[2])]]); } else if (edge && d <= r + 1.05) rim.push([x, y]); } for (const [x, y] of rim) this.px(x, y, INK); for (const [x, y, k] of hit) this.px(x, y, k); void c; return this; }
  ball(R: string[], x: number, y: number, r: number, edge = true) { this.n++; for (let j = Math.floor(y - r - 2); j <= y + r + 2; j++) for (let i = Math.floor(x - r - 2); i <= x + r + 2; i++) { const a = (i + .5 - x) / r, b = (j + .5 - y) / r, q = a * a + b * b; if (q <= 1) this.px(i, j, R[step(a * L[0] + b * L[1] + Math.sqrt(1 - q) * L[2])]); else if (edge && Math.hypot(a, b) * r <= r + 1.05) this.px(i, j, INK); } return this; }
  /** Four petals and a boss: the small flower that holds every corner. */
  rose(R: string[], x: number, y: number, r = 2.4) { this.n++; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const X = Math.floor(x) + i, Y = Math.floor(y) + j; if ([[-1, 0], [1, 0], [0, -1], [0, 1]].some(([a, b]) => Math.hypot(X + .5 - x - a * r * .95, Y + .5 - y - b * r * .95) <= r + 1.1)) this.px(X, Y, INK); } for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) this.ball(R, x + a * r * .95, y + b * r * .95, r, false); return this.ball([R[0], R[1], R[3], R[4], R[4]], x, y, r * .72); }
  /** Hand-placed pixels. Digits are steps of the metal, k is ink. */
  stamp(R: string[], rows: string, x: number, y: number, mir = false) { this.n++; rows.trim().split(/\s+/).forEach((s, j) => { const q = mir ? [...s].reverse().join('') : s; [...q].forEach((ch, i) => { if (ch !== '.') this.px(x + i, y + j, ch === 'k' ? INK : R[+ch]); }); }); return this; }
  /** A leaf curling off a moulding. */
  curl(R: string[], p: P[], w = 2.4) { return this.tube(R, bez(p).slice(0, -10), w); }
  /** Lay a finished picture on top. */
  lay(q: Img, x: number, y: number) { this.n++; for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) { const o = (j * q.w + i) * 4; if (q.d[o + 3]) this.px(x + i, y + j, '#' + [0, 1, 2].map(b => q.d[o + b].toString(16).padStart(2, '0')).join('')); } return this; }
  img() { return this.c.img(); }
}
const LEAF = '..kkk. .k443k k43k3k k3222k .k21k. ..kk..', CROSS = '....kkk.... ....k4k.... ....k3k.... .kkkk3kkkk. .k443332221k .kkkk2kkkk. ....k2k.... ...k432k... ..k43321k.. ..kkkkkkk..';
export const CW = 148, CH = 232, CY = 24; /** Everything inside the carved border, which the shutters cover. */
export const IN = { x: 8, y: 8, w: 132, h: 216 }; const SILL = 103;
/** What the words stand on: a slab of dark stone, sunk into its frame. The frame throws its shadow along the top and the left, the worn edge on the far side catches the light, and the face keeps the marks of the chisel. `ember` is the light of a frame that still glows. */
export function slab(k: Work, x0: number, y0: number, w: number, h: number, ember = '', seed = 1) {
  const T = ['#06050a', '#0c0a12', '#13111b', '#181622', '#1e1b2a', '#2c283b', '#433d57'], hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); }, sm = (t: number) => t * t * (3 - 2 * t), soft = (a: number, s: number) => { const i = Math.floor(a), q = sm(a - i); return hash(i, s) * (1 - q) + hash(i + 1, s) * q; };
  const n2 = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = sm(x - i), b = sm(y - j); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; }, face = (x: number, y: number) => n2(x / 17 + y / 60, y / 11 - x / 40) * .72 + n2(x / 7 + 40, y / 5 + 9) * .28; k.n++;
  // how far the stone is worn away at each side
  const wear = (a: number, s: number) => Math.max(0, soft(a / 7, s) * 4.2 - 1.6) + soft(a / 2.6, s + 7) * .9; const solid = (x: number, y: number) => { const l = x, t = y, r = w - 1 - x, b = h - 1 - y; return l >= 1 + wear(y, 2) * .7 && t >= 1 + wear(x, 1) * .7 && r >= 2 + wear(y, 4) && b >= 2 + wear(x, 3) && (r + b > 6 + hash(1, 2) * 5) && (l + b > 5 + hash(3, 4) * 5) && (r + t > 5 + hash(5, 6) * 4); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = 0; if (solid(x, y)) { const v = face(x, y); c = v > .6 ? 4 : v > .4 ? 3 : 2; if (!solid(x + 1, y) || !solid(x, y + 1)) c = 6; else if (!solid(x + 2, y) || !solid(x, y + 2) || !solid(x + 1, y + 1)) c = 5; const s = Math.min(y - 5 - soft(x / 11, 21) * 2.5, (x - 4 - soft(y / 11, 22) * 2) * 1.2); if (s < 0) c = Math.min(c, 1); else if (s < 3) c = Math.min(c, 2); }
    let q = T[c]; if (ember) { const d = Math.min(x, y, w - 1 - x, h - 1 - y) - soft((x + y) / 9, 31) * 3; q = mix(q, ember, d < 1 ? .3 : d < 5 ? .17 : d < 11 ? .08 : d < 19 ? .03 : 0); } k.px(x0 + x, y0 + y, q);
  }
  // cracks run in from the edges and stop before the words
  const crack = (x: number, y: number, a: number, n: number, s: number) => { for (let i = 0; i < n; i++) { const X = Math.round(x), Y = Math.round(y); if (solid(X, Y)) { k.px(x0 + X, y0 + Y, T[0]); if (solid(X, Y + 1)) k.px(x0 + X, y0 + Y + 1, T[5]); } a += (hash(i, s) - .5) * 1.2; x += Math.cos(a); y += Math.sin(a); } };
  crack(w - 3, h * .22, 2.8, 15, 11); crack(2, h * .82, -.45, 13, 12); crack(w * .84, h - 3, -2, 11, 13); if (w > 160) crack(w * .4, h - 3, -1.2, 9, 15);
}
/** The reliquary: columns, a pointed arch over the saint, a sill that carries the seal, and a dark panel for the words. */
export function card(m: string): Img {
  const R = METAL[m], k = new Work(CW, CH + CY), y0 = CY, cx = CW / 2; k.rect(INK, 0, y0, CW, CH); const c = k.c, dk = R[0], md = R[1];
  // the slab for the words
  slab(k, 6, y0 + SILL + 3, CW - 12, CH - SILL - 9, m === 'blood' ? '#e8742c' : '', 'iron steel gold blood'.indexOf(m === 'violet' ? 'gold' : m) + 3);
  // spandrels: dark metal either side of the arch, a trefoil sunk into each
  const spring = y0 + 60, apex = y0 + 7, half = bez([[8, spring, 1], [10, spring - 18], [23, apex + 21], [47, apex + 8], [cx, apex - 3, 1]]).slice(0, 41); const inside = (x: number, y: number) => { for (let i = 0; i + 1 < half.length; i++) { const [ax, ay] = half[i], [bx, by] = half[i + 1]; if (x >= ax && x <= bx && bx > ax) return y > ay + (by - ay) * (x - ax) / (bx - ax); } return true; };
  for (let y = y0 + 6; y < y0 + SILL; y++) for (let x = 7; x < CW - 7; x++) { const q = x < cx ? x : CW - 1 - x; if (y > spring || q > 8 && inside(q + .5, y + .5)) { const i = c.at(x, y); c.c[i] = null; c.tag[i] = 0; } else { k.n = 900; k.px(x, y, dk); } }
  for (const s of [0, 1]) { const f = (x: number) => (s ? CW - x : x); k.ball([INK, INK, INK, INK, INK], f(19.5), y0 + 18.5, 6.4, false); k.tube([R[0], R[1], R[2], R[3], R[3]], arc(f(19.5), y0 + 18.5, 6, 0, TAU, 36), 2.2, false); for (const a of [0, 1, 2]) k.ball([R[0], R[1], R[2], R[3], R[4]], f(19.5) + Math.sin(a * TAU / 3) * 2.2, y0 + 18.8 - Math.cos(a * TAU / 3) * 2.2, 1.6, false); for (const [a, b, r] of [[31.5, 14.5, 2], [13.5, 32.5, 2], [41.5, 11.5, 1.4], [12, 40.5, 1.2]]) k.ball(R, f(a), y0 + b, r, false); }
  k.tube(R, [...half, ...flip(half, cx).reverse()], 4); for (const s of [0, 1]) { const p: XY[] = [[10, spring - 1], [10, y0 + SILL - 2]]; k.tube(R, s ? flip(p, cx) : p, 3); k.stamp(R, 'kkkkkk k3432k k2221k kkkkkk', s ? CW - 13 : 7, spring - 3, !!s); }
  // the border: two columns, a lintel and a plinth
  const b = 3.5; k.tube(R, [[b, y0 + b], [CW - b, y0 + b], [CW - b, y0 + CH - b], [b, y0 + CH - b], [b, y0 + b]], 5); for (const x of [b, CW - b]) for (const y of [y0 + 30, y0 + 62, y0 + SILL, y0 + 134, y0 + 166, y0 + 198]) k.stamp(R, 'kkkkkkk k34321k k23210k kkkkkkk', Math.round(x - 3.5), y - 2);
  // the gable with its leaves and flower
  const g: XY[] = [[36, y0 + 2], [cx, y0 - 13]]; for (let y = y0 - 13; y < y0 + 2; y++) for (let x = 36; x < CW - 36; x++) { const q = x < cx ? x : CW - 1 - x; if (y + .5 > y0 + 2 - (q + .5 - 36) * 15 / 38) { k.n = 901; k.px(x, y, dk); } } k.tube(R, [...g, ...flip(g, cx).reverse()], 3.4); for (const [a, b] of [[44, -8], [53, -12], [62, -15]]) { k.stamp(R, LEAF, a - 3, y0 + b).stamp(R, LEAF.split(' ').map(r => [...r].reverse().join('')).join(' ').replaceAll('43k3k', '43k3k'), CW - a - 3, y0 + b); } k.stamp(R, CROSS, 68, y0 - 22); k.rose(R, cx, y0 - 3.5, 1.7); k.tube(R, line([30, y0 + 3.5], [CW - 30, y0 + 3.5]), 5);
  // the sill
  k.tube(R, line([7, y0 + SILL], [CW - 7, y0 + SILL]), 5); for (const s of [0, 1]) { const f = (p: P[]): P[] => (s ? p.map(q => (q[2] ? [CW - q[0], q[1], 1] : [CW - q[0], q[1]]) as P) : p); void f; const X = (x: number) => (s ? CW - x : x), A = arc(48, y0 + SILL - 6, 4.6, Math.PI / 2, Math.PI * 2.1, 22); k.tube(R, s ? flip(A, cx) : A, 2.4); k.ball(R, X(48), y0 + SILL - 6, 1.6, false); k.ball(R, X(24), y0 + SILL, 2.4).ball(R, X(36), y0 + SILL, 2.4); }
  for (const [x, y] of [[6, y0 + 6], [CW - 6, y0 + 6], [6, y0 + CH - 6], [CW - 6, y0 + CH - 6]]) { k.rect(INK, x - 7, y - 7, 0, 0); k.rose(R, x, y, 2.7); } return k.img();
}
const dim = (h: string, k: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const EMB: Record<string, (k: Work, R: string[], x: number, y: number) => void> = {
  ember: (k, R, x, y) => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 2 ? 15 : 19; k.curl([R[0], R[1], R[2], R[3], R[4]], [[x + Math.sin(a) * 8, y - Math.cos(a) * 8, 1], [x + Math.sin(a + .16) * 13, y - Math.cos(a + .16) * 13], [x + Math.sin(a) * r, y - Math.cos(a) * r, 1]], 3); } k.ball(R, x, y, 8); k.ball([INK, INK, INK, INK, INK], x, y + 1, 3.4, false); k.stamp([R[1], R[1], R[2], R[3], R[4]], '..3.. .333. 33433 34443 .343.', Math.floor(x) - 2, Math.floor(y) - 2); },
  storm: (k, R, x, y) => { k.tube(R, arc(x, y, 14, 0, TAU, 48), 3); const p: XY[] = [[x + 5, y - 19], [x - 5, y - 1], [x + 3, y - 2], [x - 5, y + 19]]; k.tube([R[1], R[2], R[3], R[4], R[4]], p, 4); for (const s of [-1, 1]) { k.tube(R, line([x + s * 14, y - 4], [x + s * 14, y + 5]), 2.4); k.tube(R, arc(x + s * 14, y + 4, 4, 0, Math.PI, 10), 2.4); } },
  pale: (k, R, x, y) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, s = Math.sin(a), c = -Math.cos(a); k.tube(R, line([x, y], [x + s * 18, y + c * 18]), 2.6); for (const q of [-1, 1]) { const b = a + q * .8, X = x + s * 10, Y = y + c * 10; k.tube(R, line([X, Y], [X + Math.sin(b) * 6, Y - Math.cos(b) * 6]), 2.2); } } k.ball([R[1], R[2], R[3], R[4], R[4]], x, y, 4); },
  martyr: (k, R, x, y) => { for (const a of [-.75, .75, 0]) { const s = Math.sin(a), c = -Math.cos(a), S = METAL.iron; k.tube([S[1], S[2], S[3], S[4], S[4]], line([x - s * 8, y - c * 8], [x + s * 19, y + c * 19]), a ? 3 : 3.6); k.tube(METAL.gold, line([x - s * 8 - c * 5, y - c * 8 + s * 5], [x - s * 8 + c * 5, y - c * 8 - s * 5]), 2.6); k.tube(R, line([x - s * 10, y - c * 10], [x - s * 15, y - c * 15]), 2.8); k.ball(METAL.gold, x - s * 17, y - c * 17, 2); } k.ball(R, x, y, 5); k.stamp(R, '..4.. .343. 23432 .232.', Math.floor(x) - 2, Math.floor(y) - 2); },
  grave: (k, R, x, y) => { k.tube(R, arc(x, y, 16, .75, TAU - .75 + 0, 40).map(([a, b]) => [x + (b - y), y - (a - x)] as XY), 3); const B = ['#4b3b2c', '#8a7350', '#c9b585', '#f1e6c2', '#fffbe6']; k.ball(B, x, y - 2, 9.5); k.rect(B[2], x - 5, y + 5, 10, 6); k.stamp(B, 'kkkkkkkkkk k3k3k3k2kk k2k2k2k1kk kkkkkkkkkk', x - 5, y + 5); for (const s of [-1, 1]) k.ball([INK, INK, INK, INK, INK], x + s * 4 , y - 1, 2.6, false); k.stamp(B, '.kk. kkkk', x - 2, y + 2); for (const s of [-1, 1]) k.stamp([R[2], R[3], R[4], R[4], R[4]], '23 12', x + (s < 0 ? -5 : 3), y - 2); },
  relic: (k, R, x, y) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.tube(R, line([x + Math.sin(a) * 11, y - Math.cos(a) * 11], [x + Math.sin(a) * (i % 2 ? 15 : 20), y - Math.cos(a) * (i % 2 ? 15 : 20)]), 2.6); } k.tube(R, arc(x, y, 11, 0, TAU, 40), 3.4); k.rect(INK, x - 2, y - 5, 4, 4).rect(INK, x - 1, y - 1, 2, 6).rect(INK, x - 2, y + 4, 4, 2); },
};
/** Closed shutters in a patron's enamel. The game slides the two halves apart. */
export function shutter(id: string): Img {
  const W = IN.w, H = IN.h, k = new Work(W, H), Q = id === 'relic' ? METAL.gold : PATRONS[id as 'ember'].ramp, R = id === 'relic' ? METAL.gold : [dim(Q[0], .7), Q[1], Q[2], Q[3], Q[4]], G = METAL.bronze, cx = W / 2, cy = 92, bg = dim(Q[0], .44), lo = dim(Q[0], .3), hi = dim(Q[0], .72); k.rect(INK, 0, 0, W, H);
  for (const s of [0, 1]) { const x0 = s ? cx + 1 : 1, w = cx - 2; k.rect(bg, x0, 1, w, H - 2); // boards
    for (let q = 0; q < 4; q++) { const x = x0 + Math.round(q * w / 4); k.rect(lo, x + Math.round(w / 4) - 1, 1, 1, H - 2); k.rect(hi, x, 1, 1, H - 2); } }
  for (const s of [0, 1]) { const f = (p: XY[]) => (s ? flip(p, cx) : p); k.tube(G, f([[3, 3], [cx - 3, 3], [cx - 3, H - 3], [3, H - 3], [3, 3]]), 3); for (const y of [30, 160, 190]) { const u = y === 30 ? 1 : y === 190 ? -1 : 0; if (!u) continue; k.tube(G, f([[4, y], [40, y]]), 4); k.tube(G, f([...arc(40, y - 7, 7, Math.PI / 2, -Math.PI * .75, 18)]), 2.8); k.tube(G, f([...arc(40, y + 7, 7, -Math.PI / 2, Math.PI * .75, 18)]), 2.8); k.ball(G, s ? W - 52 : 52, y, 2.6); for (const x of [10, 20, 30]) k.ball([G[1], G[2], G[3], G[4], G[4]], s ? W - x : x, y, 1.6, false); } }
  k.ball([bg, bg, bg, bg, bg], cx, cy, 27); k.tube(G, arc(cx, cy, 26, 0, TAU, 64), 4); for (let i = 0; i < 8; i++) k.ball(G, cx + Math.sin((i + .5) / 8 * TAU) * 26, cy - Math.cos((i + .5) / 8 * TAU) * 26, 2.6); k.ball([lo, lo, lo, lo, lo], cx, cy, 22, false); EMB[id](k, R, cx, cy); return k.img();
}
/** A rule under a heading: a lozenge, two leaves, and a line that thins out. */
export function rule(m = 'gold'): Img { const R = METAL[m], k = new Work(190, 13), y = 6.5, cx = 95; for (const s of [0, 1]) { const f = (p: XY[]) => (s ? flip(p, cx) : p), q = (p: P[]) => (s ? p.map(v => (v[2] ? [cx * 2 - v[0], v[1], 1] : [cx * 2 - v[0], v[1]]) as P) : p); for (const [a, b, c] of [[4, 40, 1], [22, 60, 2], [40, 74, 3]]) { k.n++; for (let x = a; x < b; x++) { const X = s ? 189 - x : x; k.px(X, 5, INK); k.px(X, 6, R[c]); k.px(X, 7, INK); } } k.ball(R, s ? 187 : 3, y, 1.6); k.curl(R, q([[84, y, 1], [76, 2.6], [68, 3], [70, 6.4, 1]]), 2.2); k.curl(R, q([[84, y, 1], [76, 10.4], [68, 10], [70, 6.6, 1]]), 2.2); void f; } k.stamp(R, '....kkk.... ...k343k... ..k34432k.. .k3442221k. k344222211k .k3222211k. ..k22111k.. ...k111k... ....kkk....', 89, 2); return k.img(); }
/** Cresting along the edge of the dark when a choice comes up: pointed arches and leaves, repeating every 32 px. */
export function crest(): Img { const R = METAL.bronze, W = 32, H = 26, k = new Work(W * 3, H); k.rect(INK, 0, 0, W * 3, 9); for (let q = 0; q < 3; q++) { const x = q * W, a = bez([[x, 8, 1], [x + 2, 15], [x + 9, 19], [x + 16, 23, 1]]).slice(0, 31); for (let i = 0; i < W; i++) { const j = i < 16 ? i : W - 1 - i, yy = a.reduce((m, p) => (Math.abs(p[0] - x - j - .5) < Math.abs(m[0] - x - j - .5) ? p : m), a[0])[1]; for (let y = 8; y < yy; y++) k.px(x + i, y, INK); } } for (let q = 0; q < 3; q++) { const x = q * W, a = bez([[x, 8, 1], [x + 2, 15], [x + 9, 19], [x + 16, 23, 1]]).slice(0, 31); k.tube(R, [...a, ...flip(a, x + 16).reverse()], 2.6, false); } for (let q = 0; q < 3; q++) k.tube([R[0], R[0], R[1], R[1], R[2]], arc(q * W + 16, 12, 3.4, 0, TAU, 24), 1.6, false).ball(R, q * W + 16, 23, 1.8); k.tube(R, line([-9, 5.5], [W * 3 + 9, 5.5]), 3); for (let q = 0; q <= 3; q++) k.ball(R, q * W, 9, 2.8); for (let q = 0; q < 3; q++) k.ball(METAL.gold, q * W + 16, 5.5, 2.4); const o = new Img(W, H), s = k.img(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * s.w + x + W) * 4; if (s.d[i + 3]) o.d.set(s.d.slice(i, i + 4), (y * W + x) * 4); } return o; }
/** Corner of a panel, upper left. The others are cut from the mirrored shape so the light stays put. */
export function corner(m: string, sx: number, sy: number): Img { const R = METAL[m], N = 17, k = new Work(N, N), f = (p: XY[]): XY[] => p.map(([x, y]) => [sx ? N - x : x, sy ? N - y : y]); k.tube(R, f([[17, 3], [3, 3], [3, 17]]), 3); k.tube(R, f(bez([[4, 14, 1], [10, 13], [13, 10], [14, 4, 1]]).slice(0, 31)), 2.2); k.rose(R, sx ? N - 4.5 : 4.5, sy ? N - 4.5 : 4.5, 2); return k.img(); }
/** A niche for one skill: a square moulding, deep enough to throw a shadow on what lies in it. Its metal is the rarity of the blessing. `rim` is how wide the metal is: 3 in play, 2 where many stand side by side. */
export function niche(m: string, n = NICHE, rim = 3): Img {
  const k = new Work(n, n), R = METAL[m], c = n / 2, wide = rim > 2, inn = wide ? rim + 2 : rim + 1, mid = 1 + rim / 2, lit = (x: number, y: number, z: number) => x * L[0] + y * L[1] + z * L[2]; k.n++;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = Math.abs(x + .5 - c), Y = Math.abs(y + .5 - c), cut = (X + Y) - (n - 3.4), side = Math.max(X, Y), e = Math.min(n / 2 - side, -cut / Math.SQRT2 + .1); if (e < 0) continue;
    if (e < 1) { k.px(x, y, INK); continue; } if (e > inn) { /* the shadow of the rim, along the top and the left */ if (e < inn + 1 && (y < inn + 1 || x < inn + 1)) k.px(x, y, INK); continue; } if (e > rim + 1) { k.px(x, y, INK); continue; }
    const slope = (e - mid) / (rim / 2 + .2), corner = cut > -5.2 && Math.abs(X - Y) < 4, sx = corner ? .71 : X > Y ? 1 : 0, sy = corner ? .71 : X > Y ? 0 : 1, gx = Math.sign(x + .5 - c) * sx * -slope, gy = Math.sign(y + .5 - c) * sy * -slope, l = lit(gx * .92, gy * .92, Math.sqrt(Math.max(0, 1 - slope * slope * .85))); k.px(x, y, R[l > .92 ? 4 : l > .7 ? 3 : l > .4 ? 2 : l > .06 ? 1 : 0]);
  }
  // a rivet in each corner
  if (wide) for (const [a, b] of [[4, 4], [n - 4, 4], [4, n - 4], [n - 4, n - 4]]) k.ball(R, a, b, 2.1); else for (const [a, b] of [[1, 1], [n - 4, 1], [1, n - 4], [n - 4, n - 4]]) k.stamp(R, '343 432 321', a, b);
  return k.img();
}
/** The slim frame for the pause page and the end of a night. */
export const SLOT = 30, slot = (m: string) => niche(m, SLOT, 2);
/** A nail head for the corners of small plates. */
export const rivet = (m: string): Img => new Work(5, 5).stamp(METAL[m], '.kkk. k343k k432k k321k .kkk.', 0, 0).img();
/** The face of the stone every panel is cut from. Panels show as much of it as they need. */
export const FACE = { w: 324, h: 240 }; export function face(): Img { const k = new Work(FACE.w + 24, FACE.h + 24); slab(k, 0, 0, FACE.w + 24, FACE.h + 24, '', 5); const q = k.img(), o = new Img(FACE.w, FACE.h); o.blit(q, -12, -12); return o; }
/** A small skull for the count of the slain. */
export function skull(): Img { const k = new Work(11, 11); return k.stamp(['#38363f', '#5f6068', '#92979c', '#c9c8bd', '#f1ecd6'], '...kkkkk... .kk44433kk. k444433332k k43k333k32k k4kkk3kkk1k k3kkk3kkk1k .k332k322k. ..k3kkk2k.. ..k4k3k2k.. ...kkkkk...', 0, 0).img(); }
/** One charge of the dash: a small lozenge, burning or spent. */
export function charge(on: boolean): Img { const k = new Work(9, 9); return k.stamp(on ? METAL.gold : METAL.iron, on ? '....k.... ...k4k... ..k443k.. .k43412k. ..k321k.. ...k3k... ....k....' : '....k.... ...k2k... ..k3k1k.. .k2kkk1k. ..k1k2k.. ...k2k... ....k....', 0, 1).img(); }
/** Setting for a long bar. The middle is left open so any width can be cut from it. */
export function bar(m: string, w: number, h: number, crown = false): Img { const R = METAL[m], T = crown ? 11 : 0, k = new Work(w + 16, h + 8 + T), y = T + 4, x = 8; k.rect(INK, x, y, w, h); k.tube(R, [[x - 1, y - 1.5], [x + w + 1, y - 1.5]], 2.6); k.tube(R, [[x - 1, y + h + 1.5], [x + w + 1, y + h + 1.5]], 2.6); for (const s of [0, 1]) { const X = s ? x + w + 2 : x - 2, d = s ? 1 : -1; k.tube(R, [[X, y - 2], [X + d * 4, y + h / 2], [X, y + h + 2]], 3); k.ball(R, X + d * 4, y + h / 2, 2.4); } if (crown) { const c = x + w / 2; for (const s of [0, 1]) { const f = (p: P[]) => (s ? p.map(v => (v[2] ? [c * 2 - v[0], v[1], 1] : [c * 2 - v[0], v[1]]) as P) : p); k.curl(R, f([[c - 6, y - 2, 1], [c - 16, y - 8], [c - 26, y - 7], [c - 24, y - 2.5, 1]]), 2.6); } k.stamp(R, '.....kk..... ....k34k.... ....k43k.... ..kkk33kkk.. .k43322211k. .k33222211k. .k33222211k. .k32222111k. k3322221110k k3222211100k kkkkkkkkkkkk ....k32k.... .....kk.....', c - 6, 0); } const o = new Img(k.c.w, k.c.h); o.blit(k.img(), 0, 0, 1, true); return o; }
/** The Play plate. */
export function plate(m: string, fill: string): Img { const R = METAL[m], W = 148, H = 40, k = new Work(W, H), cy = H / 2; for (let y = 3; y < H - 3; y++) { const q = Math.abs(y + .5 - cy), i = Math.round(6 + q * .5); k.rect(fill, i, y, W - i * 2, 1); } for (const s of [0, 1]) { const f = (p: XY[]) => (s ? flip(p, W / 2) : p); k.tube(R, f([[W / 2, 4.5], [15, 4.5], [7, cy], [15, H - 4.5], [W / 2, H - 4.5]]), 3); k.tube(R, f([[W / 2, 9], [20, 9], [14.5, cy], [20, H - 9], [W / 2, H - 9]]), 1.2, false); k.ball(R, s ? W - 5.5 : 5.5, cy, 3.6); for (const y of [4.5, H - 4.5]) k.rose(R, s ? W - 17 : 17, y, 1.9); } for (const y of [4.5, H - 4.5]) k.stamp(R, '..kkkkk.. .k34432k. k3443221k .k32211k. ..kkkkk..', W / 2 - 4, Math.round(y - 2.5)); return k.img(); }
/** A key you can press: dark face, iron rim, and a lip that goes when it is down. Pressed keys turn to gold. The letter is written over it. */
export function cap(w: number, on: boolean): Img {
  const H = 17, R = on ? METAL.gold : METAL.iron, k = new Work(w, H), y0 = on ? 2 : 0, h = 13, face = on ? '#8f5a22' : '#1d1b22'; k.rect(INK, 1, y0, w - 2, H - y0); k.rect(INK, 0, y0 + 1, w, H - y0 - 2);
  k.rect(R[2], 1, y0 + 1, w - 2, h - 2); k.rect(R[3], 2, y0 + 1, w - 4, 1); k.rect(R[1], 2, y0 + h - 2, w - 4, 1); k.rect(R[4], 2, y0 + 1, 2, 1); k.rect(face, 2, y0 + 2, w - 4, h - 4); if (!on) { k.rect(R[1], 1, h - 1, w - 2, 2); k.rect(R[0], 1, h + 1, w - 2, 2); } else { k.rect(R[0], 1, y0 + h - 1, w - 2, 1); }
  return k.img();
}
/** A mouse from above. The button that matters is bronze, and gold when it is down. */
export function mouse(right: boolean, on: boolean): Img {
  const W = 15, H = 19, k = new Work(W, H), R = METAL.iron, B = on ? METAL.gold : METAL.bronze, half = (y: number) => (y < 6 ? Math.sqrt(Math.max(0, 1 - ((6 - y) / 6.4) ** 2)) : y > 12 ? Math.sqrt(Math.max(0, 1 - ((y - 12) / 7) ** 2)) : 1) * 7.5;
  k.n++; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x + .5 - W / 2, d = half(y + .5) - Math.abs(X), up = half(y - .5) - Math.abs(X), dn = half(y + 1.5) - Math.abs(X); if (d < 0) continue; const edge = d < 1 || up < 0 || dn < 0 || y === 0 || y === H - 1; const btn = y < 8, mine = btn && (right ? X > .6 : X < -.6); let c = edge ? INK : btn && Math.abs(X) < .6 || y === 8 ? INK : mine ? B[y < 3 ? 4 : y < 6 ? 3 : 2] : btn ? R[y < 3 ? 1 : 0] : X < -4 ? R[2] : X > 3 ? R[0] : R[1]; k.px(x, y, c); }
  // A separate knurled wheel makes the chosen half unmistakable.
  k.stamp(R, 'kkk k3k k1k k3k k1k kkk', 6, 3);
  k.stamp(B, '43 32', right ? 10 : 3, 2);
  k.stamp(R, '33221 21100', 5, 9);
  k.stamp(R, '21 2. 1.', 2, 10);
  return k.img();
}
/** A round pad button, or its stick. */
export function pad(stick: boolean, on: boolean): Img {
  const N = 17, k = new Work(N, N), R = on ? METAL.gold : METAL.iron, c = N / 2, y0 = on && !stick ? 1 : 0; k.n++; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x + .5 - c, Y = y + .5 - c - y0, d = Math.hypot(X, Y); if (d > 8.2) continue; k.px(x, y, d > 7.2 ? INK : d > 5.8 ? R[Y + X < -4 ? 3 : Y + X > 4 ? 1 : 2] : on && !stick ? '#8f5a22' : '#1d1b22'); }
  // A recessed thumb pad, with a bright shoulder and a dark centre.
  if (!stick) {
    k.stamp(R, '23443 11...', 5, y0 + 2);
    k.stamp(R, '01110', 6, y0 + 13);
  }
  if (stick) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x + .5 - c - (on ? 2 : 0), Y = y + .5 - c - (on ? 1 : 0), d = Math.hypot(X, Y); if (d < 4.4) k.px(x, y, d > 3.5 ? INK : d < 2.25 ? R[Y + X > 0 ? 2 : 1] : R[Y + X < -2 ? 4 : Y + X > 2 ? 2 : 3]); } return k.img();
}
/** The same button small enough to stand in front of a word. */
export function bead(): Img { const N = 13, k = new Work(N, N), R = METAL.iron, c = N / 2; k.n++; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x + .5 - c, Y = y + .5 - c, d = Math.hypot(X, Y); if (d < 6.6) k.px(x, y, d > 5.6 ? INK : d > 4.6 ? R[Y + X < -3 ? 4 : Y + X > 3 ? 1 : 2] : '#1d1b22'); } return k.img(); }
/** Marks on the line of the night: his bell, the place you fell, and what you won on the way. */
export function mark(n: string): Img {
  // A pierced gold ring and a silver star. They're still different at 1x
  // with no colour, when you scan the history of a whole run.
  const M: Record<string, [string[], string]> = {
    bell: [METAL.gold, '....kkk.... ...kk4kk... ..k44332k.. ..k43221k.. ..k43231k.. ..k32121k.. .k4322110k. k444333222k kk1111110kk ...k432k... ....kkk....'],
    fell: [['#342031','#9f2434','#e84644','#d8c8a9','#fff1d2'], '...kkk... ..k43k... kkk43kkkk k4433333k kkk21kkkk ...k3k... ...k3k... ..kk3kk.. .k34331k. kkkkkkkkk'],
    relic: [METAL.gold, '.kkkkk. k44332k k4kkk2k k3k4k2k k2kkk1k .k232k. ..kkk..'],
    virtue: [METAL.steel, '...k... ..k4k.. .kk4kk. k34443k .kk3kk. ..k2k.. ...k...'],
    haul: [METAL.gold, '..kkkkkkk.. .k4333332k. k430121032k k320000021k k444434333k k31k343k12k k32k3k2k11k k21k222k11k k322kkk222k .kkkkkkkkk.'],
  };
  const [R, p] = M[n], q = p.split(' ');
  return new Work(q[0].length, q.length).stamp(R, p, 0, 0).img();
}
export const FRAMES: Record<string, () => Img> = { ...Object.fromEntries(['bell', 'fell', 'relic', 'virtue', 'haul'].map(n => ['mark_' + n, () => mark(n)])), ...Object.fromEntries(['iron', 'steel', 'violet', 'blood'].map(m => ['card_' + m, () => card(m)])), ...Object.fromEntries([...Object.keys(PATRONS), 'relic'].map(p => ['shut_' + p, () => shutter(p)])), rule: () => rule(), crest, ...Object.fromEntries(['bronze', 'iron', 'steel', 'gold', 'violet', 'blood'].flatMap(m => [0, 1, 2, 3].map(q => [`corner_${m}_${q}`, () => corner(m, q & 1, q >> 1)]))), ...Object.fromEntries(Object.keys(METAL).flatMap(m => [['niche_' + m, () => niche(m)], ['mould_' + m, () => niche(m, 42)], ['slot_' + m, () => slot(m)], ['rivet_' + m, () => rivet(m)]])), face, skull, charge_0: () => charge(false), charge_1: () => charge(true), bar_boss: () => bar('gold', 288, 9, true), ...Object.fromEntries([false, true].flatMap(on => { const q = on ? 1 : 0; return [['cap_' + q, () => cap(15, on)], ['space_' + q, () => cap(44, on)], ['lmb_' + q, () => mouse(false, on)], ['rmb_' + q, () => mouse(true, on)], ['pad_' + q, () => pad(false, on)], ['stick_' + q, () => pad(true, on)]]; })), bead: () => bead(), plate_0: () => plate('gold', '#1b1218'), plate_1: () => plate('blood', '#3c1a16') };
