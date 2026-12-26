// The page of the talents: what is carved into the stone behind each tree, the small frames its talents sit in, and their pictures in the smallest sizes there are.
// The carving is there to tell the four trees apart from the corner of your eye. It has five flat tones, all of them close to the stone, and lies under everything else.
import { Img } from '../png.ts'; import { WAYS } from '../../../src/sim/ways.ts'; import { NOOKS, SMALL } from '../../../src/slice/pathmap.ts'; import { METAL } from './frames.ts'; import { icon } from './icons.ts';
type XY = [number, number]; type Test = (x: number, y: number) => boolean;
const TAU = Math.PI * 2, INK = '#07060c';
/** The grid the carvings are written on. They are painted twice, for windows with few pixels and with many. */
const GW = 120, GH = 190, SCALE: [string, number][] = [['', 1.5], ['_l', 2.1]];
/** From the deepest cut to the lit edge. */
const TONE: Record<string, string[]> = {
  headsman: ['#0e090d', '#1b1015', '#28161c', '#361d24', '#4e2a31'], inquisitor: ['#0c0a0d', '#191512', '#252017', '#332b1d', '#4b3f28'],
  gravecaller: ['#080c0d', '#0f1919', '#162523', '#1f332f', '#2f4c44'], exorcist: ['#0b0912', '#161223', '#211c35', '#2d2748', '#443c68'],
};

const inside = (P: XY[]): Test => (x, y) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) q = !q; } return q; };
const disc = (x: number, y: number, a: number, b = a): Test => (X, Y) => ((X - x) / a) ** 2 + ((Y - y) / b) ** 2 <= 1;
const rod = (a: XY, b: XY, w: number, w2 = w): XY[] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = -(b[1] - a[1]) / l / 2, v = (b[0] - a[0]) / l / 2; return [[a[0] + u * w, a[1] + v * w], [b[0] + u * w2, b[1] + v * w2], [b[0] - u * w2, b[1] - v * w2], [a[0] - u * w, a[1] - v * w]]; };
const any = (...L: Test[]): Test => (x, y) => L.some(f => f(x, y)), not = (f: Test, g: Test): Test => (x, y) => f(x, y) && !g(x, y);
/** Turned round a point. */ const spin = (P: XY[], x: number, y: number, a: number): XY[] => P.map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]);

class Carving {
  T: string[]; K: number; W: number; H: number; c: (string | null)[];
  constructor(T: string[], K: number) { this.T = T; this.K = K; this.W = Math.round(GW * K); this.H = Math.round(GH * K); this.c = Array(this.W * this.H).fill(null); }
  /** A flat body, lit along the edge that looks at the light and dark along the other. `t` is the tone of its face, `lip` how wide its edges are. */
  body(f: Test, t = 2, lip = 1) {
    const { W, H, K, T } = this, m = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (f((x + .5) / K, (y + .5) / K)) m[y * W + x] = 1;
    const at = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x] === 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!m[i]) { /* it throws a thin shadow */ if ((at(x - 1, y) || at(x, y - 1) || at(x - 1, y - 1) || at(x + 1, y) || at(x, y + 1)) && this.c[i] !== T[0]) this.c[i] = T[0]; continue; } let e = 0; for (let d = 1; d <= lip && !e; d++) e = !at(x - d, y) || !at(x, y - d) ? 1 : !at(x + d, y) || !at(x, y + d) ? 2 : 0; this.c[i] = e === 1 ? T[Math.min(4, t + 2)] : e === 2 ? T[Math.max(0, t - 1)] : T[t]; }
    return this;
  }
  p(P: XY[], t = 2, lip = 1) { return this.body(inside(P), t, lip); }
  /** Cut in: dark, with light on its lower lip. */
  cut(f: Test) { const { W, H, K, T, c } = this, hit = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && f((x + .5) / K, (y + .5) / K), L: [number, string][] = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (hit(x, y)) L.push([i, T[0]]); else if (c[i] && (hit(x - 1, y) || hit(x, y - 1))) L.push([i, T[4]]); } for (const [i, q] of L) c[i] = q; return this; }
  /** A face of another tone, without an edge. */
  tint(P: XY[], t: number) { const { W, H, K, T, c } = this, f = inside(P); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (c[i] && c[i] !== T[0] && f((x + .5) / K, (y + .5) / K)) c[i] = T[t]; } return this; }
  img() { const o = new Img(this.W, this.H); this.c.forEach((q, i) => { if (q) o.hex(i % this.W, i / this.W | 0, q); }); return o; }
}

/** His blade, as large as a man, driven into the ground. */
const blade = (k: Carving) => {
  for (const [a, b, w] of [[[60, 164], [14, 178], 5], [[60, 166], [106, 180], 5], [[58, 160], [30, 160], 3], [[62, 160], [92, 162], 3]] as [XY, XY, number][]) k.p(rod(a, b, w, .6), 0);
  k.p([[31, 50], [89, 50], [89, 150], [80, 160], [70, 156], [60, 166], [50, 157], [40, 161], [31, 150]], 2, 2).tint([[34, 53], [60, 53], [60, 160], [50, 153], [40, 157], [34, 148]], 3).p(rod([60, 58], [60, 134], 7), 1).cut(disc(60, 145, 4));
  /* a bite out of the edge */ k.cut(inside([[89, 92], [83, 96], [85, 101], [89, 104]])).cut(inside([[31, 118], [36, 121], [31, 125]]));
  k.p([[18, 42], [24, 37], [96, 37], [102, 42], [102, 47], [96, 51], [24, 51], [18, 47]], 2, 2).p(rod([60, 10], [60, 38], 9), 1); for (const y of [15, 21, 27, 33]) k.cut(inside(rod([55, y + 2], [65, y - 1], 1.4))); k.body(disc(60, 8, 8), 2, 2).body(disc(60, 8, 3.4), 3);
  k.p([[2, 170], [16, 163], [34, 168], [46, 160], [58, 168], [72, 161], [88, 168], [104, 163], [118, 170], [112, 180], [90, 177], [70, 183], [44, 178], [24, 183], [8, 179]], 1, 2); for (const [x, y, s] of [[14, 154, 5], [102, 152, 6], [24, 146, 3], [95, 142, 3]]) k.p([[x - s, y + s * .4], [x - s * .2, y - s], [x + s, y - s * .2], [x + s * .4, y + s]], 2);
};
/** Three nails and the triangle they make. */
const nails = (k: Carving) => {
  const tri: XY[] = [[60, 12], [112, 116], [8, 116]], inn: XY[] = [[60, 29], [99, 109], [21, 109]]; k.body(not(inside(tri), inside(inn)), 1, 2);
  const nail = (x: number, y: number, a: number, l: number, s = 1) => { const P = (Q: XY[]) => spin(Q.map(([u, v]) => [u * s, v * s]), x, y, a); k.p(P([[-5, 0], [5, 0], [3.4, l * .62], [0, l], [-3.4, l * .62]]), 2, 2).tint(P([[-3.6, 2], [0, 2], [0, l * .9], [-2.4, l * .6]]), 3).p(P([[-13, -3], [-9, -9], [9, -9], [13, -3], [9, 3], [-9, 3]]), 2, 2).tint(P([[-9, -7], [7, -7], [10, -3], [-10, -3]]), 3); };
  nail(20, 62, -.62, 96); nail(100, 62, .62, 96); nail(60, 38, 0, 132, 1.12);
  for (const [x, y, s] of [[24, 172, 4], [97, 170, 5], [44, 184, 3], [80, 185, 3]]) k.p([[x - s, y + s * .4], [x - s * .2, y - s], [x + s, y - s * .2], [x + s * .4, y + s]], 1);
};
/** A skull, and two hands that come up below it. */
const skull = (k: Carving) => {
  const X = (P: XY[]) => P.map(([x, y]) => [120 - x, y] as XY);
  k.p([[60, 8], [80, 10], [97, 22], [104, 42], [101, 62], [93, 72], [95, 84], [84, 92], [82, 108], [38, 108], [36, 92], [25, 84], [27, 72], [19, 62], [16, 42], [23, 22], [40, 10]], 2, 3).tint([[60, 12], [40, 14], [26, 25], [20, 42], [22, 58], [34, 50], [46, 48], [60, 52]], 3);
  for (const m of [false, true]) { const f = (P: XY[]) => (m ? X(P) : P); k.cut(inside(f([[30, 56], [38, 50], [50, 53], [54, 63], [50, 74], [38, 77], [29, 70]]))); k.p(f([[25, 48], [38, 43], [55, 51], [54, 55], [38, 49], [27, 54]]), 2); k.cut(inside(f([[59, 74], [53, 86], [59, 87]]))); }
  for (let i = -3; i <= 3; i++) k.cut(inside(rod([60 + i * 6, 95], [60 + i * 6, 107], 1.5))); k.cut(inside(rod([39, 96], [81, 96], 1.2)));
  /* the crack */ k.cut(any(inside(rod([72, 11], [69, 24], 1.8)), inside(rod([69, 24], [76, 33], 1.6)), inside(rod([76, 33], [73, 42], 1.4, .6))));
  for (const m of [false, true]) { const f = (P: XY[]) => (m ? X(P) : P), bone = (a: XY, b: XY, w = 5) => { k.p(f(rod(a, b, w, w * .82)), 2); const [x, y] = f([b])[0]; k.body(disc(x, y, w * .62), 2); }; bone([24, 186], [26, 164], 10); for (const [a, b, c] of [[[17, 160], [7, 148], [6, 134]], [[22, 156], [17, 138], [19, 122]], [[28, 156], [30, 136], [33, 120]], [[34, 158], [42, 143], [46, 130]], [[36, 166], [47, 160], [53, 150]]] as [XY, XY, XY][]) { bone(a, b, 5); bone(b, c, 4.2); } k.p(f([[14, 166], [17, 156], [35, 154], [38, 166], [31, 172], [20, 172]]), 2, 2); }
  k.p([[2, 184], [14, 177], [30, 182], [46, 176], [60, 181], [76, 176], [92, 182], [106, 177], [118, 184], [112, 189], [8, 189]], 1, 2);
};
/** A mirror that breaks where the bolt goes through it. */
const mirror = (k: Carving) => {
  const out: XY[] = [[60, 4], [94, 38], [98, 112], [82, 150], [38, 150], [22, 112], [26, 38]], inn: XY[] = [[60, 17], [86, 43], [89, 110], [76, 141], [44, 141], [31, 110], [34, 43]];
  k.p([[34, 146], [86, 146], [92, 158], [28, 158]], 2, 2).p(rod([60, 156], [60, 176], 12), 1, 2).p([[32, 176], [88, 176], [98, 187], [22, 187]], 2, 2);
  k.p(out, 2, 2).p(inn, 1).tint([[36, 44], [60, 20], [70, 30], [36, 78]], 2).tint([[36, 96], [84, 48], [87, 62], [38, 112]], 2);
  const C: XY = [60, 84]; for (const P of [[C, [48, 66], [50, 44], [42, 34]], [C, [74, 70], [78, 50]], [C, [80, 92], [88, 104]], [C, [68, 106], [62, 124], [68, 140]], [C, [44, 96], [34, 112]], [C, [40, 80], [33, 70]], [[74, 70], [86, 66]], [[68, 106], [80, 122]], [[44, 96], [48, 118], [44, 138]]] as XY[][]) for (let i = 0; i + 1 < P.length; i++) k.cut(inside(rod(P[i], P[i + 1], 1.5, 1.1)));
  /* the bolt, down and to the right */ const a = Math.PI * .75, B = (Q: XY[]) => spin(Q, 60, 84, a); k.p(B([[0, -58], [9, -34], [4.4, -30], [4.4, 30], [10, 50], [0, 43], [-10, 50], [-4.4, 30], [-4.4, -30], [-9, -34]]), 3, 2);
  for (const [x, y, s, r] of [[14, 128, 9, .5], [106, 60, 7, -.6], [110, 150, 10, .9], [10, 64, 6, -.3], [104, 22, 5, .4]]) k.p(spin([[0, -s], [s * .42, 0], [0, s * .8], [-s * .36, s * .1]], x, y, r), 2);
};
const CARVE: Record<string, (k: Carving) => void> = { headsman: blade, inquisitor: nails, gravecaller: skull, exorcist: mirror };
export function slab(way: string, K = SCALE[0][1]): Img { const k = new Carving(TONE[way], K); CARVE[way](k); return k.img(); }

/** A point can go in here. */ const GREEN = ['#121c10', '#2c4424', '#52803a', '#8dbb58', '#dcf0a0'];
/** The frame of one talent: a thin line of metal, lit from above, with its corners cut off. The picture stands three pixels in. */
export function nook(m: string, n: number): Img {
  const M = m === 'green' ? GREEN : METAL[m], o = new Img(n, n), e = n - 1; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.min(x, y, e - x, e - y), corner = Math.min(x, e - x) + Math.min(y, e - y); if (d > 2 || corner < 1) continue; if (d !== 1) { o.hex(x, y, INK); continue; } o.hex(x, y, corner === 2 ? M[4] : y === 1 ? M[4] : x === 1 ? M[3] : y === e - 1 ? M[1] : M[2]); } return o;
}
/** Everything the page is made of. Small pictures only of what stands on it. */
export const SLABS: Record<string, () => Img> = {
  ...Object.fromEntries(WAYS.flatMap(w => SCALE.map(([n, K]) => [`slab_${w.id}${n}`, () => slab(w.id, K)]))),
  ...Object.fromEntries(Object.entries(NOOKS).flatMap(([s, n]) => ['bare', 'iron', 'steel', 'gold', 'green'].map(m => [`slab_nook_${s}_${m}`, () => nook(m, n)]))),
  ...Object.fromEntries(WAYS.flatMap(w => [w.heart, ...w.gifts].flatMap(g => Object.entries(SMALL).map(([s, n]) => [`slab_${s}_${g.id}`, () => icon(g.id, false, n)])))),
};
