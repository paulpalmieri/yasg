// The globe of blood at the foot of the screen, the iron that holds it, and the ring round Wrath.
// It is lit like the world is: one warm light from the upper left, flat steps of a few tones, no dots. What glass does is painted too:
// it is dark where you look along its wall, and light that has passed through the blood gathers on the far side, low on the right.
// Everything is measured on a globe of 24 and painted `u` times as large, once for each size in `TRIMS`. Dark outlines stay one pixel wide.
import { Work, METAL, INK } from './frames.ts'; import { type Img } from '../png.ts'; import { GLASS, SEAL, SOUL, TRIMS, type Trim } from '../../../src/slice/sizes.ts';
const TAU = Math.PI * 2, LX = -.52, LY = -.66, LZ = .54, LN = Math.hypot(LX, LY, LZ), lit = (x: number, y: number, z: number) => (x * LX + y * LY + z * LZ) / LN;
/** What the globe can hold. From the darkest edge to the light that gathers low on the right. */
export const BLOOD: Record<string, string[]> = {
  blood: ['#1f060e', '#430c19', '#6b1420', '#912027', '#b93a2c', '#e2683f'], /* while it beats */ beat: ['#3a0712', '#6f1120', '#a31e28', '#d23a33', '#ef6a4c', '#ffab7a'],
  /* just lost */ pale: ['#6e3330', '#a8584a', '#d98670', '#f2ab8e', '#ffd2b6', '#fff0e2'], ward: ['#12241a', '#234230', '#3f6b3a', '#5f8f45', '#8fbb58', '#c9e08a'],
};
/** Worn metals: the same as on the cards, but as they look by torchlight. */
export const IRON = ['#15131b', '#2c2a33', '#4c4b54', '#7b7d84', '#b9bdbb'];
/** Every pixel of a round thing: where it is from the middle, and how far, in the measure of the small globe. */
const round = (k: Work, w: number, h: number, cx: number, cy: number, u: number, f: (x: number, y: number, X: number, Y: number, r: number) => string | null) => { k.n++; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x + .5 - cx) / u, Y = (y + .5 - cy) / u, c = f(x, y, X, Y, Math.hypot(X, Y)); if (c) k.px(x, y, c); } return k; };
/** A round moulding between two rings, with a thin line cut into it. */
const moulding = (X: number, Y: number, r: number, a: number, b: number, u: number) => { const nx = X / r, ny = Y / r, q = (r - a) / (b - a) * 2 - 1, z = Math.sqrt(Math.max(0, 1 - q * q * .92)), l = lit(nx * q * .96, ny * q * .96, z), i = l > .93 ? 4 : l > .74 ? 3 : l > .42 ? 2 : l > .05 ? 1 : 0; return r < a + .9 / u ? INK : IRON[u > 1.3 && Math.abs(r - a - (b - a) * .42) < .5 / u ? Math.max(0, i - 2) : i]; };
/** The groove: its near wall lies in shadow, its far wall catches light. */
const groove = (X: number, Y: number, r: number, a: number, w: number) => { const e = (r - a) / w; return e < .34 ? '#0a0910' : e > .7 && (X * LX + Y * LY) / r < -.25 ? '#221f2b' : '#131119'; };
/** A full globe of one liquid. The game cuts it off at the height it stands. */
export function filled(m: string, G = GLASS): Img {
  const N = G * 2, k = new Work(N, N), R = BLOOD[m];
  return round(k, N, N, G, G, G, (_x, _y, a, b, q) => { if (q > 1) return null;
    // the pool of light: a crescent that hugs the far wall
    const far = (a * .62 + b * .78) / (q || 1), glow = Math.max(0, far) * Math.exp(-(((q - .7) / .2) ** 2)), wall = q > .93 ? 1.5 : q > .84 ? .7 : 0, near = Math.max(0, -(a * .6 + b * .75)) * .9;
    return R[Math.max(0, Math.min(5, Math.round(2.72 + glow * 2.9 - wall * (1 - Math.max(0, far) * .45) - near)))]; }).img();
}
/** The empty glass: night inside it, a little of the light on its far wall. */
export function hollow(G = GLASS): Img { const N = G * 2, R = ['#07060c', '#0c0a13', '#12101b', '#1b1826', '#2a2638']; return round(new Work(N, N), N, N, G, G, G, (_x, _y, a, b, q) => { if (q > 1) return null; const far = (a * .62 + b * .78) / (q || 1); return R[q > .9 && far > .75 ? 4 : q > .8 && far > .6 ? 3 : q > .72 && far > .2 ? 2 : q > .55 ? 1 : 0]; }).img(); }
/** What the glass itself catches: a curved window high on the left, and its echo low on the right. */
export function shine(G = GLASS): Img { const N = G * 2; return round(new Work(N, N), N, N, G, G, G, (_x, _y, a, b, q) => { const t = Math.atan2(b, a) / TAU * 360; if (q > .97) return null; if (q > .74 && q < .87 && t > -158 && t < -112) return q > .83 || t < -152 || t > -118 ? '#d9b0a0' : '#fff1e2'; if (q > .74 && q < .87 && t > -105 && t < -98) return '#d9b0a0'; return q > .9 && t > 28 && t < 62 ? '#b0655a' : null; }).img(); }
/** Worn iron round the glass with a groove in it, a claw on each side and one on top, and below it the stud that carries your level. */
const G0 = GLASS + .9, G1 = G0 + SOUL.w, OUT = G1 + 4.4;
export function hold(T: Trim): Img {
  const { w, h, x: cx, y: cy, stud } = T.hold, u = T.u, p = 1 / u, k = new Work(w, h);
  round(k, w, h, cx, cy, u, (_x, _y, X, Y, r) => r > OUT + p || r < GLASS - .2 ? null : r > OUT || r < G0 ? INK : r < G1 ? groove(X, Y, r, G0, SOUL.w) : moulding(X, Y, r, G1, OUT, u));
  // wear: a few nicks in the rim where the light finds them
  for (const [d, n] of [[-128, 1], [-70, 1], [18, 0], [152, 0], [-14, 1]] as const) { const a = d / 360 * TAU, x = cx + Math.cos(a) * (OUT - .9) * u, y = cy + Math.sin(a) * (OUT - .9) * u; k.px(Math.floor(x), Math.floor(y), n ? '#15131b' : '#0d0b12'); }
  // the stud
  k.ball(IRON, cx, stud, 9.4 * u); return round(k, w, h, cx, stud, u, (_x, _y, X, Y, r) => r > 7.1 ? null : r > 7.1 - p ? INK : X * LX + Y * LY > 2.6 ? '#0a0910' : '#15131b').img();
}
/** The claws reach over the groove and hold the glass. The light of the souls runs under them. */
export function claws(T: Trim): Img {
  const { w, h, x: cx, y: cy } = T.hold, u = T.u, p = 1 / u, k = new Work(w, h), B = METAL.bronze;
  for (const d of [-90, 180, 0]) { const a = d / 360 * TAU, c = Math.cos(a), s = Math.sin(a), wide = (r: number) => (r > OUT + 1.6 ? 0 : r > G1 ? 4.6 - Math.max(0, r - OUT + 1.4) * .9 : 1.1 + (r - GLASS + 3) / (G1 - GLASS + 3) * 2.6), hit: [number, number, string][] = [], rim: [number, number][] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x + .5 - cx) / u, Y = (y + .5 - cy) / u, r = X * c + Y * s, q = -X * s + Y * c, W = wide(r); if (r < GLASS - 3 - 1.2 * p || r > OUT + 1.6 + p) continue; if (r >= GLASS - 3 && r <= OUT + 1.6 && Math.abs(q) <= W) { const v = q / (W + .3), z = Math.sqrt(1 - v * v), n = r > G1 ? Math.max(-1, Math.min(1, (r - (G1 + OUT) / 2) / 4)) * .5 : -.35, l = lit(-s * v * .9 + c * n, c * v * .9 + s * n, z * .8), cut = u > 1.3 && Math.abs(r - G1 - .6) < .55 / u; hit.push([x, y, B[cut ? 0 : l > .9 ? 4 : l > .68 ? 3 : l > .36 ? 2 : l > 0 ? 1 : 0]]); } else if (Math.abs(q) <= W + 1.1 * p || r < GLASS - 3 && Math.abs(q) < 1.1 + .5 * p) rim.push([x, y]); }
    k.n++; for (const [x, y] of rim) k.px(x, y, INK); for (const [x, y, q] of hit) k.px(x, y, q); }
  return k.img();
}
/** The souls you have gathered, as light in the groove. It leaves the stud on the left, runs over the top and comes home on the right. One picture for each of the SOUL.n steps, laid side by side by the game. `tip`: the bright end of it. */
export function soul(T: Trim, f: number, how: 'lit' | 'tip' | 'all'): Img {
  const { w, h, x: cx, y: cy } = T.hold, C = how === 'all' ? ['#6fe0c4', '#d6fff0', '#ffffff', '#ffffff'] : ['#123c4c', '#2a8a94', '#5fd4bd', '#d6fff0'], gap = SOUL.gap;
  return round(new Work(w, h), w, h, cx, cy, T.u, (_x, _y, X, Y, r) => { if (r < G0 || r >= G1) return null; let a = Math.atan2(-X, Y); if (a < 0) a += TAU; const q = (a - gap) / (TAU - gap * 2) * SOUL.n; if (q < 0 || q >= SOUL.n || how !== 'all' && Math.floor(q) !== f) return null; const e = (r - G0) / SOUL.w; return how === 'tip' ? C[3] : e < .3 ? C[1] : e < .68 ? C[2] : C[0]; }).img();
}
/** Wrath: the same iron and the same groove as the globe, filled with holy light by your blows, step by step. */
const a0 = SEAL.in + .9, a1 = a0 + SEAL.w, out = a1 + 4.2;
export function seal2(T: Trim): Img {
  const { n, u } = T.seal, k = new Work(n, n), c = n / 2, p = 1 / u; round(k, n, n, c, c, u, (_x, _y, X, Y, r) => r > out + p || r < SEAL.in ? null : r > out || r < a0 ? INK : r < a1 ? groove(X, Y, r, a0, SEAL.w) : moulding(X, Y, r, a1, out, u));
  for (const d of [45, 135, 225, 315]) { const a = d / 360 * TAU; k.ball(METAL.bronze, c + Math.cos(a) * (out - 1.7) * u, c + Math.sin(a) * (out - 1.7) * u, 2.5 * u); } return k.img();
}
export function grace(T: Trim, f: number, how: 'lit' | 'tip' | 'all'): Img {
  const { n, u } = T.seal, c = n / 2, C = ['#6d3f18', '#c98a2c', '#f3c955', '#fff6d8'], full = how === 'all';
  return round(new Work(n, n), n, n, c, c, u, (_x, _y, X, Y, r) => { if (r < a0 || r >= a1) return null; let a = Math.atan2(-X, Y); if (a < 0) a += TAU; const q = Math.min(SEAL.steps - 1, Math.floor(a / TAU * SEAL.steps)); if (!full && q !== f) return null; const e = (r - a0) / SEAL.w; return how === 'tip' ? C[3] : e < .3 ? C[full ? 2 : 1] : e < .7 ? C[full ? 3 : 2] : C[full ? 1 : 0]; }).img();
}
/** Rays behind the ring while Wrath is ready: long ones and short ones, breathing slowly. None of them reaches below the foot of the screen. */
export function glory(T: Trim, f: number): Img {
  const u = T.seal.u, N = Math.round(39 * u) * 2, G = ['#6d3f18', '#bd842a', '#eabd4f', '#fff3b8'], s = [0, 1, 2, 1][f], p = 1 / u;
  return round(new Work(N, N), N, N, N / 2, N / 2, u, (_x, _y, X, Y, r) => { const w0 = Math.atan2(X, -Y) / TAU * 16, i = Math.round(w0), a = w0 - i, long = ((i % 2) + 2) % 2 === 0, down = -Math.cos(i / 16 * TAU), len = Math.min(long ? 34 + s : 30 - s, down > 0 ? 24.6 / down : 99), w = 3.3 * (1 - (r - 21) / (len - 21)), d = Math.abs(a) / 16 * TAU * r; if (r < 21 || r > len + .6) return null; return d < w ? d < w * .42 && r < len - 4 ? G[3] : r < len - 5 ? G[2] : G[1] : d < w + 1.1 * p && w > -.4 ? INK : null; }).img();
}
const many = (n: number, f: (i: number) => [string, () => Img][]) => [...Array(n).keys()].flatMap(f);
export const GLOBE: Record<string, () => Img> = Object.fromEntries(Object.values(TRIMS).flatMap((T): [string, () => Img][] => { const q = '_' + T.id; return [
  ['globe_hollow' + q, () => hollow(T.glass)], ['globe_shine' + q, () => shine(T.glass)], ['globe_hold' + q, () => hold(T)], ['globe_claws' + q, () => claws(T)], ['globe_risen' + q, () => soul(T, 0, 'all')], ...Object.keys(BLOOD).map((m): [string, () => Img] => ['globe_' + m + q, () => filled(m, T.glass)]),
  ...many(SOUL.n, f => [[`globe_soul${q}_${f}`, () => soul(T, f, 'lit')], [`globe_tip${q}_${f}`, () => soul(T, f, 'tip')]]),
  ['grace_ring' + q, () => seal2(T)], ['grace_full' + q, () => grace(T, 0, 'all')], ...many(SEAL.steps, f => [[`grace_step${q}_${f}`, () => grace(T, f, 'lit')], [`grace_tip${q}_${f}`, () => grace(T, f, 'tip')]]), ...many(4, f => [[`grace_ray${q}_${f}`, () => glory(T, f)]]) ]; }));
