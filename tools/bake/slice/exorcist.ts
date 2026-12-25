// What the Exorcist brings into the world: bolts, splinters, comets, mirrors and what they leave.
// Silver has five tones and a dark violet ink round it. It gets lighter from the outside in the more often it has bounced, so that momentum can be seen from across the screen.
import type { Fx } from '../fx.ts'; import { Img } from '../png.ts'; import { clamp, noise, rng, TAU } from '../math.ts';
import { FLAT, PANE, paneAt, SHEEN, TONES as T, TURNS } from '../../../src/slice/silver.ts';
type Add = (name: string, fps: number, frames: Fx[][]) => void;
const seq = (n: number) => [...Array(n).keys()], INK = T[0], IRON = ['#08070e', '#171622', '#2a2b3b', '#474b60', '#7d8399', '#c6cddd'];
/** The way something flies on the screen: along the floor, seen from above. `k` is how much shorter it looks. */
const way = (d: number): [number, number, number] => { const a = d / TURNS * TAU, x = Math.sin(a), y = Math.cos(a) * FLAT, l = Math.hypot(x, y); return [x / l, y / l, .55 + .45 * l]; };
/** Paints by asking, for each pixel, how far along (u) and across (w) the thing it lies. `w` is above nought on the side the light comes from. */
function along(d: number, S: number, f: (u: number, w: number, x: number, y: number) => string | null): Img {
  const im = new Img(S, S), o = S >> 1, [dx, dy, k] = way(d); let nx = -dy, ny = dx; if (nx * -.6 + ny * -.8 < 0) { nx = -nx; ny = -ny; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x - o, Y = y - o, c = f((X * dx + Y * dy) / k, X * nx + Y * ny, X, Y); if (c) im.hex(x, y, c); } return im;
}
/** Draws a line of one colour round everything there is. */
function rim(im: Img, c: string, only?: (x: number, y: number) => boolean): Img { const o = new Img(im.w, im.h); for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) if (!im.a(x, y) && (im.a(x - 1, y) || im.a(x + 1, y) || im.a(x, y - 1) || im.a(x, y + 1)) && (!only || only(x, y))) o.hex(x, y, c); o.blit(im, 0, 0); return o; }

// ---------------------------------------------------------------- the bolt: a long nail with a cross for a hilt, point first
/** Half as wide as the bolt is here, from its tail at -10 to its point at 10. */
const blade = (u: number) => (u > 10.4 || u < -9.4 ? 0 : u > 1 ? 2.1 * (10.4 - u) / 9.4 : u > -3.6 ? 1.25 : u > -5.6 ? 4.3 : u > -8 ? .95 : 1.5);
export function bolt(d: number, heat: number): Fx {
  const S = 27, im = along(d, S, (u, w) => { const h = blade(u); if (!h || Math.abs(w) > h) return null; const hilt = u <= -3.6 && u > -5.6; if (heat > 1) return Math.abs(w) < h - 1.1 || u > 2 || !hilt ? T[5] : T[4]; if (u > 6.5) return T[5]; if (hilt) return w > 1.4 ? T[4] : w > -1.6 ? T[heat ? 5 : 4] : T[3 - (heat ? 0 : 1)]; return w > .35 ? T[5] : w > -.5 ? T[heat ? 5 : 4] : T[heat ? 4 : 3]; });
  let o = rim(im, heat === 0 ? T[1] : heat === 1 ? T[2] : T[3]); if (heat === 2) o = rim(o, T[2]); return { col: o, ox: S >> 1, oy: S >> 1 };
}
// ---------------------------------------------------------------- a chip of glass, tumbling: broad, on its edge, broad again
const CHIPS: [number, number][][] = [[[-4, 1.6], [-.6, -3.2], [4.4, .4], [.8, 2.2]], [[-3.4, -2], [3.8, -1.2], [-.8, 3.4]], [[-4.6, .2], [.4, -2], [4.4, 1.8], [-1.4, 1.8]]];
const inside = (P: [number, number][], x: number, y: number) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, e] = P[j]; if (b > y !== e > y && x < (c - a) * (y - b) / (e - b) + a) q = !q; } return q; };
export function chip(k: number, f: number, m = 1): Fx {
  const S = 15, o = 7, a = f / 8 * TAU, thin = .3 + .7 * Math.abs(Math.cos(a)), c = Math.cos(a * .5 + k), s = Math.sin(a * .5 + k), P = CHIPS[k].map(([x, y]): [number, number] => { const X = x * m, Y = y * thin * m; return [X * c - Y * s, X * s + Y * c]; }), im = new Img(S, S), lit = f % 4 === 1;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x - o, Y = y - o; if (!inside(P, X, Y)) continue; const v = X * -.55 + Y * -.8 + (f % 4 - 1.5) * .8; im.hex(x, y, lit ? T[5] : v > 1 ? T[5] : v > -.6 ? T[4] : v > -2.2 ? T[3] : T[2]); }
  if (!im.a(o, o)) im.hex(o, o, T[5]); return { col: rim(im, lit ? T[3] : T[1]), ox: o, oy: o };
}
// ---------------------------------------------------------------- where a bolt turns: a hard star, then its four points fly on without it
export function kink(f: number, big: boolean): Fx {
  const S = 41, o = 20, im = new Img(S, S), R = (big ? [9, 13, 15, 16, 17] : [6, 9, 11, 12, 13])[f], r0 = (big ? [0, 0, 5, 10, 14] : [0, 0, 3, 7, 10])[f], w0 = (big ? [4.4, 3.2, 2, 1.2, .7] : [3.2, 2.3, 1.4, .9, .6])[f];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x - o, Y = y - o, l = Math.hypot(X, Y); let c = -1;
    for (const [ux, uy, m] of [[1, 0, 1], [-1, 0, 1], [0, 1, .72], [0, -1, .72], [.7, .7, .5], [-.7, .7, .5], [.7, -.7, .5], [-.7, -.7, .5]] as const) { const u = X * ux + Y * uy, w = Math.abs(X * uy - Y * ux), L = R * m; if (u < r0 * m || u > L) continue; const q = w0 * (m < .6 ? .7 : 1) * (1 - (u - r0 * m) / (L - r0 * m + .01)) + .35; if (w <= q) c = Math.max(c, w <= q * .55 || f < 1 ? 5 - (f > 2 ? 1 : 0) : 3 - (f > 3 ? 1 : 0)); }
    if (f < 2 && l < w0 + .6) c = 5; if (c > 0) im.hex(x, y, T[c]); }
  return { col: f < 3 ? rim(im, T[2]) : im, ox: o, oy: o };
}
// ---------------------------------------------------------------- glass breaks: a white hole with a web of cracks, then its pieces fly out between bright rays
export function crash(f: number, big: boolean): Fx {
  const W = big ? 109 : 69, H = big ? 87 : 57, ox = W >> 1, oy = big ? 48 : 32, im = new Img(W, H), r = rng(big ? 41 : 17), n = big ? 15 : 10, M = big ? 1.7 : 1, u = f / 5, out = 1 - (1 - u) ** 2.4;
  const L = seq(n).map(i => ({ a: (i + r() * .7) / n * TAU, far: 15 + r() * 14, k: Math.floor(r() * 3), s: Math.floor(r() * 8), m: .55 + r() * .5, w: r() }));
  // rays of light through the cracks
  for (const p of L) { const r0 = out * p.far * M * .8, r1 = Math.min(1, .35 + u * 1.6) * p.far * M * 1.12, dx = Math.cos(p.a), dy = Math.sin(p.a) * .78; if (f > 3) continue; for (let t = r0; t < r1; t += .5) { const q = (t - r0) / (r1 - r0), x = Math.round(ox + dx * t), y = Math.round(oy + dy * t), c = T[q < .4 && f < 2 ? 5 : q < .7 ? 4 - (f > 2 ? 1 : 0) : 3 - (f > 1 ? 1 : 0)]; im.hex(x, y, c); if (q < .5 && f < 2) { im.hex(x + (Math.abs(dy) > .5 ? 1 : 0), y + (Math.abs(dy) > .5 ? 0 : 1), c); } } }
  if (f < 2) { const R = (f ? 6 : 8) * (big ? 1.5 : 1); for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) { const a = Math.atan2(y, x), q = R * (.72 + .4 * Math.abs(Math.cos(a * 3.5 + 1))), l = Math.hypot(x, y * 1.15); if (l < q) im.hex(ox + x, oy + y, l > q - 1.4 ? T[3] : l > q - 2.6 ? T[4] : T[5]); } }
  if (f > 0) for (const p of L) { const d = out * p.far * M * 1.25, c = chip(p.k, (p.s + f) % 8, (big ? 1.25 : 1) * p.m * (1 - u * .45)); im.blit(c.col, Math.round(ox + Math.cos(p.a) * d) - c.ox, Math.round(oy + Math.sin(p.a) * d * .78 + u * u * 7) - c.oy); }
  return { col: im, ox, oy };
}
// ---------------------------------------------------------------- the comet: a burning cross of silver with its own weather behind it
export function comet(d: number, f: number): Fx {
  const S = 61; const im = along(d, S, (u, w) => {
    // the fire: round in front, torn into tongues behind
    const back = u < 4 ? (4 - u) / 30 : 0, wave = Math.sin(u * .42 + f * 2.1 + w * .2) * 1.5 * back * 2, W = w + wave, tongue = noise(u * .16 + f * 5.3 + 40, W * .34 + 9, 5 + f), h = u > 4 ? Math.sqrt(Math.max(0, 1 - ((u - 4) / 9) ** 2)) * 9 : 9 * (1 - back) ** .7, q = h > 0 ? Math.abs(W) / h : 9;
    const cross = Math.abs(w) < .9 && u > -10 && u < 19 || Math.abs(u - 4) < 1 && Math.abs(w) < 13 - 0 && Math.abs(w) < 13; if (cross) return T[5];
    if (Math.abs(w) < 1.9 && u > -7 && u < 15 || Math.abs(u - 4) < 2 && Math.abs(w) < 10) return T[4];
    if (u < -26 || q > 1 || back > .15 && tongue < (back - .1) * .75 + q * .22) return null; const v = q + back * .75; return v < .3 ? T[5] : v < .52 ? T[4] : v < .8 ? T[3] : T[2]; });
  return { col: rim(im, T[1]), ox: S >> 1, oy: S >> 1 };
}
// ---------------------------------------------------------------- the mirror: a tall pane in a pointed frame of dark iron
/** How far this place is from the edge of the glass: below nought it is glass, above it iron. */
const edge = (x: number, h: number) => { const q = Math.min(1, Math.max(0, (h - PANE.spring) / (PANE.top - PANE.spring))); void q; if (h < PANE.low) return Math.max(PANE.low - h, Math.abs(x) - PANE.half); const { half, spring, top } = PANE, H = top - spring, R = (half * half + H * H) / (2 * half); return h <= spring ? Math.abs(x) - half : Math.hypot(Math.abs(x) + R - half, h - spring) - R; };
const MW = 47, MH = 64, MX = 23, MY = 58;
/** Only the iron: the pane is a hole. */
export function frame(): Fx {
  const im = new Img(MW, MH), G: number[] = new Array(MW * MH).fill(-1), put = (x: number, h: number, t: number) => { const X = MX + x, Y = MY - h; if (X >= 0 && Y >= 0 && X < MW && Y < MH) G[Y * MW + X] = t; };
  // its side, turned a little to the right: dark
  for (let h = 1; h <= PANE.all; h++) for (let x = -20; x <= 20; x++) { const e = edge(x - 2, h); if (e > -.5 && e <= 4 && h > 2) put(x, h, 1); }
  // the band round the glass, bevelled: the upper left catches the light
  for (let h = 3; h <= PANE.all; h++) for (let x = -20; x <= 20; x++) { const e = edge(x, h); if (e <= -.4 || e > 4.1) continue; const side = x < 0 ? 1 : -1, over = h > PANE.spring ? 1 : 0; put(x, h, e > 3.1 ? (side > 0 ? 4 : 2) : e > 1.7 ? (side > 0 ? 3 + (over && x < -2 ? 0 : 0) : 2) : e > .7 ? 2 : side > 0 ? 1 : 4); }
  // leaves of iron up the arch, and a small cross on its point
  for (const [h, s] of [[28, 1], [34, 1], [40, 1]]) { let x = 0; while (edge(x, h) < 4) x++; for (const g of [-1, 1]) for (const [a, b, t] of [[0, 0, 3], [1, 0, 3], [1, 1, 4], [2, 1, 4], [2, 2, 5], [1, 2, 3], [0, 1, 2], [3, 2, 2]]) put(g * (x + a * s), h + b, g < 0 ? t : Math.max(1, t - 2)); }
  for (let h = 44; h <= 53; h++) { put(-1, h, 4); put(0, h, 3); put(1, h, 1); } for (let x = -4; x <= 4; x++) { put(x, 50, x < 2 ? 5 : 3); put(x, 49, x < 1 ? 3 : 2); } for (const [x, h, t] of [[-5, 49, 3], [-5, 50, 4], [5, 49, 1], [5, 50, 2], [-1, 54, 4], [0, 54, 3]]) put(x, h, t);
  // two pillars with small caps carry it, and claws hold the floor
  for (const g of [-1, 1]) { for (let h = 2; h <= PANE.spring + 3; h++) { put(g * 12 - (g > 0 ? 0 : 0), h, g < 0 ? 4 : 3); put(g * 12 + 1, h, g < 0 ? 3 : 2); put(g * 12 - 1, h, g < 0 ? 3 : 2); } for (const [y, t] of [[PANE.spring + 4, 4], [PANE.spring + 5, 3], [14, 4], [15, 3]] as const) for (let x = -2; x <= 2; x++) put(g * 12 + x, y, x < 1 ? t + 1 : t - 1); for (const [q, y] of [[0, 6], [0, 7], [0, 8]]) put(g * 12 + q, PANE.spring + y, 4 - (y - 6)); }
  for (let x = -14; x <= 14; x++) { put(x, 5, x < -2 ? 5 : x < 7 ? 4 : 3); put(x, 4, 3); put(x, 3, 2); put(x, 2, 1); } for (const g of [-1, 1]) for (const [a, b, t] of [[13, 1, 3], [14, 1, 3], [15, 1, 4], [16, 0, 3], [17, 0, 4], [18, -1, 3], [15, 2, 4], [14, 2, 3], [16, 1, 4], [13, 0, 1], [14, 0, 1], [15, 0, 2], [19, -1, 2], [17, -1, 1], [16, -1, 1]]) put(g * a, b, g < 0 ? t : Math.max(1, t - 1));
  for (const [x, t] of [[-1, 5], [0, 4], [1, 2]]) { put(x, 4, t); put(x, 6, t); }
  for (let i = 0; i < G.length; i++) if (G[i] >= 0) im.hex(i % MW, Math.floor(i / MW), IRON[G[i]]);
  const glass = (x: number, y: number) => edge(x - MX, MY - y) <= -.4 && MY - y >= PANE.low; return { col: rim(im, IRON[0], (x, y) => !glass(x, y)), ox: MX, oy: MY };
}
/** Whether this pixel is glass. */
const pane = (x: number, h: number) => h >= PANE.low && h <= PANE.top && Math.abs(x) <= Math.max(0, Math.round(paneAt(h) - .4));
/** The glass: deep violet, with two bars of light that cross it from the upper left, and a paler edge all round. `f` is where the light is. */
export function glass(f: number): Fx {
  const im = new Img(MW, MH), t = f / SHEEN.n * 62 - 14; for (let h = 0; h <= PANE.top; h++) for (let x = -10; x <= 10; x++) { if (!pane(x, h)) continue; const e = edge(x, h), s = x + (PANE.top - h) * .62, b = s - t, k = (h - PANE.low) / (PANE.top - PANE.low);
    /* what always stands in it: a pale sky at the top, and far off a small window with the night behind it */ const w = Math.abs(x + 1) <= 3 - Math.max(0, h - 27) * .9 && h > 14 && h < 31, bar = x === -1 || h === 21; let c = k > .8 - x * .012 ? 3 : k > .5 - x * .025 ? 2 : k < .14 + x * .01 ? 2 : 1; if (c === 3) c = 2; if (w) c = bar ? 1 : 6;
    if (b > 0 && b < 6) c = 4; else if (b > 6.4 && b < 8.2) c = 3; else if (b > 11 && b < 12.6) c = 3; else if (e > -1.4) c = x < 0 || h > PANE.spring + 6 ? 3 : 2; if (b > 2 && b < 4) c = 5;
    im.hex(MX + x, MY - h, c === 1 ? '#2a2252' : c === 2 ? '#40367a' : c === 6 ? '#7d74bd' : T[c]); }
  return { col: im, ox: MX, oy: MY };
}
/** The pane as light: 0 white all through, 1 white with a violet edge, 2 only its edge. */
export function light(f: number): Fx { const im = new Img(MW, MH); for (let h = 0; h <= PANE.top + 2; h++) for (let x = -11; x <= 11; x++) { const e = edge(x, h); if (f === 0 ? e > 1.4 || h < PANE.low - 1 : !pane(x, h)) continue; im.hex(MX + x, MY - h, f === 0 ? (e > .2 ? T[3] : T[5]) : f === 1 ? (e > -1.4 ? T[3] : e > -2.8 ? T[4] : T[5]) : e > -1.3 ? T[5] : e > -2.4 ? T[4] : e > -3.6 ? T[3] : '#000001'); }
  if (f === 2) for (let i = 0; i < im.d.length; i += 4) if (im.d[i] === 0 && im.d[i + 1] === 0 && im.d[i + 2] === 1) im.d[i + 3] = 0; return { col: im, ox: MX, oy: MY }; }
/** Cracks in it: more and more of them, out of one corner. */
export function cracks(f: number): Fx {
  const im = new Img(MW, MH), r = rng(11), dot = (x: number, h: number, c: string) => { if (pane(Math.round(x), Math.round(h))) im.hex(MX + Math.round(x), MY - Math.round(h), c); };
  const run = (x: number, h: number, a: number, l: number, deep: number) => { for (let i = 0; i < l; i++) { dot(x + 1, h, T[1]); dot(x, h, T[5]); x += Math.cos(a); h += Math.sin(a); if (i % 5 === 4) a += (r() - .5) * 1.3; if (deep && i % 7 === 5) run(x, h, a + (r() < .5 ? -1 : 1) * (.7 + r() * .5), l * .5, deep - 1); } };
  const from: [number, number, number, number][] = [[3, 24, 2.4, 17], [3, 24, -1.1, 18], [3, 24, .5, 9], [3, 24, -2.5, 15], [3, 24, 1.4, 15], [-5, 13, .2, 12], [-3, 34, -1.9, 10]]; for (const [x, h, a, l] of from.slice(0, [2, 4, 7][f])) run(x, h, a, l, f ? 1 : 0);
  for (let q = -1; q <= 1; q++) dot(3 + q, 24, T[5]); dot(3, 25, T[5]); dot(3, 23, T[5]);
  if (f === 2) for (const [P] of [[[[-8, 41], [-1, 41], [-3, 33], [-7, 30]]], [[[2, 14], [8, 17], [8, 7], [4, 7]]]] as [number, number][][][]) for (let h = 0; h < 44; h++) for (let x = -9; x < 10; x++) if (inside(P, x, h) && pane(x, h)) im.hex(MX + x, MY - h, '#0c0918');
  return { col: im, ox: MX, oy: MY };
}
/** A bar or a leaf of the iron, turning. */
export function scrap(k: number, f: number): Fx { const S = 23, o = 11, a = f / 8 * Math.PI, im = new Img(S, S), dx = Math.cos(a), dy = Math.sin(a), L = [9, 6, 7][k]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let X = x - o, Y = y - o; const u = X * dx + Y * dy, w = -X * dy + Y * dx + (k === 1 ? Math.abs(u) * .5 - 2 : k === 2 && u > 2 ? (u - 2) * .7 : 0); if (Math.abs(u) > L || Math.abs(w) > 1.6) continue; im.hex(x, y, IRON[(w * (dx > 0 ? 1 : -1) < -.5 ? 5 : w * (dx > 0 ? 1 : -1) < .6 ? 3 : 2)]); } return { col: rim(im, IRON[0]), ox: o, oy: o }; }
/** The light a standing mirror throws on the floor before it: its own arch, lying down. */
export function pool(): Fx { const W = 57, H = 37, im = new Img(W, H), ox = 28, oy = 6; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y - oy) / 28, X = x - ox - q * 5, w = q < 0 ? 0 : q < .62 ? 9 + q * 7 : (9 + .62 * 7) * Math.sqrt(Math.max(0, 1 - ((q - .62) / .38) ** 1.8)); if (q < 0 || q > 1 || Math.abs(X) > w) continue; const e = w - Math.abs(X), bar = Math.abs(X) < .8 || Math.abs(q - .42) < .025; im.hex(x, y, bar ? T[1] : e < 1.4 || q > .93 ? T[3] : T[2]); } return { col: im, ox, oy }; }
// ---------------------------------------------------------------- silver held in the hand: one bolt, standing on its point, leaning by its place in the arc
/** From far left (0) to far right (12), 6 is upright. `on` is lined up and shining. */
export function held(i: number, on: number): Fx {
  const S = 23, o = 11, a = (i - 6) / 6 * 1.9, dx = Math.sin(a), dy = -Math.cos(a), im = new Img(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x - o, Y = y - o, u = X * dx + Y * dy, w = X * -dy + Y * dx, h = u > 7.6 || u < -6.4 ? 0 : u > .6 ? 1.75 * (7.6 - u) / 7 : u > -2.6 ? 1.05 : u > -4 ? 3.1 : .95; if (!h || Math.abs(w) > h) continue; const l = w * dy > .3 || -w * dx > .5; im.hex(x, y, on ? (l || u > 2 ? T[5] : T[3]) : u > 4.6 ? T[5] : l ? T[4] : T[3]); }
  return { col: rim(im, on ? T[2] : T[1]), ox: o, oy: o };
}
// ---------------------------------------------------------------- the wound opens: silver comes out of the body on every side at once
export function wound(f: number): Fx {
  const W = 103, H = 83, ox = 51, oy = 47, im = new Img(W, H), r = rng(23), n = 14, u = f / 5, head = [.55, .92, 1, 1.04, 1.06, 1.08][f], tail = [0, .06, .24, .5, .74, .92][f]; const L = seq(n).map(i => ({ a: (i + .5 * r()) / n * TAU, l: (i % 2 ? 26 : 40) * (.86 + r() * .28), w: (i % 2 ? 2.3 : 3.6) }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - ox, Y = (y - oy) / .74; let c = -1; for (const p of L) { const dx = Math.cos(p.a), dy = Math.sin(p.a), q = (X * dx + Y * dy) / p.l, w = Math.abs(X * dy - Y * dx); if (q < tail || q > head) continue; const s = (q - tail) / (head - tail + .01), h = p.w * (s < .72 ? .45 + s * .75 : (1 - s) / .28) * (1 - u * .45); if (w <= h) c = Math.max(c, w < h * .42 ? 5 - (f > 3 ? 1 : 0) : (-X * dy * .6 + Y * dx > 0) === (dx > 0) ? 4 - (f > 2 ? 1 : 0) : 3 - (f > 3 ? 1 : 0)); }
    const l = Math.hypot(X, Y), R = [13, 10, 0, 0, 0, 0][f]; if (l < R) c = l < R - 3 ? 5 : l < R - 1.4 ? 4 : 3; if (c >= 0) im.hex(x, y, T[c]); }
  return { col: f < 4 ? rim(im, T[f < 2 ? 2 : 1]) : im, ox, oy };
}
/** Everything of his on the effects sheet. The first index is a direction or a kind, the second a frame. */
export function sheet(add: Add) {
  add('ag_bolt', 1, seq(3).flatMap(h => [seq(TURNS).map(d => bolt(d, h))])); add('ag_chip', 24, seq(3).map(k => seq(8).map(f => chip(k, f)))); add('ag_shard', 16, seq(3).map(k => seq(8).map(f => chip(k, f, 1.6))));
  add('ag_kink', 26, [seq(5).map(f => kink(f, false)), seq(5).map(f => kink(f, true))]); add('ag_crash', 22, [seq(6).map(f => crash(f, false))]); add('ag_smash', 20, [seq(6).map(f => crash(f, true))]);
  add('ag_comet', 14, seq(TURNS).map(d => seq(3).map(f => comet(d, f)))); add('ag_frame', 1, [[frame()]]); add('ag_glass', SHEEN.fps, [seq(SHEEN.n).map(glass)]); add('ag_light', 1, [seq(3).map(light)]); add('ag_crack', 1, [seq(3).map(cracks)]);
  add('ag_scrap', 16, seq(3).map(k => seq(8).map(f => scrap(k, f)))); add('ag_pool', 1, [[pool()]]); add('ag_held', 1, [seq(13).map(i => held(i, 0)), seq(13).map(i => held(i, 1))]); add('ag_wound', 25, [seq(6).map(wound)]);
}
void clamp;
