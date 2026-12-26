import { Img } from '../png.ts'; import { Cel, type P } from '../cel.ts'; import { clamp, lerp, noise, rng, TAU } from '../math.ts'; import { type Fx, slash } from '../fx.ts'; import { PATRONS } from '../../../src/sim/data.ts'; import { THORN } from '../../../src/slice/sizes.ts';
import { BEDS } from '../../../src/slice/sizes.ts'; export { BEDS };
const done = (col: Img, ox: number, oy: number): Fx => ({ col, ox, oy }); const SP = .616, CP = .788, EMB = ['#4a1420', '#a83427', '#f0762a', '#ffc35c', '#fff6d8'];
/** Return stroke: the opposite sweep is the mirror image of the mirrored direction. */
export function back(d: number, f: number, m = 1, k = 'A'): Fx { const s = slash(k, (8 - d) % 8, f, m), w = s.col.w, o = new Img(w, s.col.h); for (let y = 0; y < o.h; y++) for (let x = 0; x < w; x++) { const i = (y * w + w - 1 - x) * 4; if (s.col.d[i + 3]) o.set(x, y, s.col.d[i], s.col.d[i + 1], s.col.d[i + 2]); } return done(o, w - 1 - s.ox, s.oy); }
/** The cleave seen end on, straight at the viewer or straight away. In true perspective it is a thin rod, so it is drawn as the crescent the eye expects: over the shoulder, out to the side, down in front. */
function chop(away: boolean, f: number, m: number, pal = EMB): Fx {
  const S = Math.ceil(96 * m) * 2, im = new Img(S, S), o = S / 2, oy = Math.round(118 * m), Z = new Float32Array(S * S).fill(-1), head = [.45, .92, 1, 1, 1][f], tail = [.04, .16, .46, .7, .87][f], er = [0, 0, .2, .46, .66][f], W = away ? 21 : 25;
  const B: [number, number][] = away ? [[16, -80], [-42, -100], [-62, -50], [-6, -17]] : [[-20, -82], [40, -98], [66, -34], [4, 26]], at = (q: number, k: 0 | 1) => { const p = 1 - q; return (p * p * p * B[0][k] + 3 * p * p * q * B[1][k] + 3 * p * q * q * B[2][k] + q * q * q * B[3][k]) * m; }, side = away ? -1 : 1, N = Math.round(420 * m), J = Math.round(56 * m);
  for (let i = 0; i <= N; i++) { const q = lerp(tail, head, i / N), s = (q - tail) / (head - tail), dx = at(q + .01, 0) - at(q - .01, 0), dy = at(q + .01, 1) - at(q - .01, 1), l = Math.hypot(dx, dy) || 1, nx = -dy / l * side, ny = dx / l * side, w = W * m * Math.pow(s, .6) * (f ? 1 : Math.min(1, .2 + (1 - s) * 3)) * (q > .86 ? lerp(1, .5, (q - .86) / .14) : 1);
    for (let j = 0; j <= J; j++) { const e = j / J; if (noise(q * 14 + f, e * w * .36, 4 + f) < er + e * .2 - .08) continue; if (e > .55 && noise(q * 3, e * w * .8, 9) < .3 + e * .2) continue; const x = Math.round(o + at(q, 0) + nx * e * w), y = Math.round(oy + at(q, 1) + ny * e * w); if (x < 0 || y < 0 || x >= S || y >= S) continue; const v = clamp((e < .14 ? 4 : e < .34 ? 3 : e < .6 ? 2 : 1) - (s < (pal === EMB ? .3 : .12 + e * .5) ? 1 : 0) - (f > 3 ? 1 : 0), 0, 4); if (v <= Z[y * S + x]) continue; Z[y * S + x] = v; im.hex(x, y, pal[v]); } }
  return done(im, o, oy);
}
const JUD = ['#3a2a6e', '#5b6fd0', '#a9c8ff', '#eaf3ff', '#ffffff'], GILT = ['#80501b', '#eabd4f', '#fff0ae'];
/** Judgment: a sword of light is driven into the ground, stands for a blink and breaks. */
/** How long the sword of a plain Judgment is, from the point to the pommel, and how much of that goes into the floor. */ export const VERDICT = { long: 160, deep: 21 };
/** The sword of a plain Judgment, as tall as three men and made of light. 0: it falls, whole, and the anchor is its point. From 1 on the anchor is where it went into the floor. 1: the white moment. 2: it stands, steel with light burning in the groove. 3: that light runs out through cracks. 4 to 6: it breaks under its own weight, and the pieces come down. */
export function verdict(f: number): Fx {
  const W = 168, H = 186, gx = 84, up = f ? VERDICT.deep : 0, gy = f ? 152 : 180, c = new Cel(W, H), hot = f < 2, blade = 116, r = rng(23);
  /** `t` up the sword from its point, `w` to its right. */ const at = (t: number, w: number, dx = 0, dy = 0): P => [gx + w + dx, gy + up - t + dy, 1];
  const wide = (t: number) => (t < 20 ? lerp(0, 10, t / 20) : lerp(10, 12.6, (t - 20) / (blade - 20)));
  const INKY = hot ? JUD[1] : '#1a1440', LEFT = hot ? '#ffffff' : JUD[2], RIGHT = hot ? JUD[3] : JUD[1], DEEP = hot ? '#ffffff' : '#2a2260';
  /** A length of the blade, both faces, the groove and the edge that catches the light. */
  const piece = (tag: number, a: number, b: number, dx = 0, dy = 0, skew = 0) => {
    const ring = (o: number, l: number, r: number): P[] => { const L: P[] = []; for (let i = 0; i <= 4; i++) { const t = lerp(a, b, i / 4); L.push(at(t + (i === 0 ? -skew : i === 4 ? skew : 0), Math.max(-wide(t) - o, l), dx, dy)); } for (let i = 4; i >= 0; i--) { const t = lerp(a, b, i / 4); L.push(at(t + (i === 0 ? skew : i === 4 ? -skew : 0), Math.min(wide(t) + o, r), dx, dy)); } return L; };
    c.part(tag, INKY, ring(1.3, -99, 99), 1).part(tag + 1, LEFT, ring(0, -99, 99), 1).on(tag + 1, RIGHT, [at(a - 9, .6, dx, dy), at(b + 9, .6, dx, dy), at(b + 9, 20, dx, dy), at(a - 9, 20, dx, dy)], 1);
    const g0 = Math.max(a, 26), g1 = Math.min(b, blade - 7); if (g1 > g0) { c.on(tag + 1, DEEP, [at(g0, -3, dx, dy), at(g0 - 5, 0, dx, dy), at(g0, 3, dx, dy), at(g1, 3, dx, dy), at(g1, -3, dx, dy)], 1); c.on(tag + 1, hot ? '#ffffff' : JUD[4], [at(g0, -1, dx, dy), at(g0, 1, dx, dy), at(g1, 1, dx, dy), at(g1, -1, dx, dy)], 1); }
    c.rim(tag + 1, hot ? '#ffffff' : JUD[3], -1, 0);
  };
  const hilt = (dx: number, dy: number) => {
    const G = hot ? [JUD[2], JUD[3], '#ffffff'] : GILT, dark = hot ? JUD[1] : '#2a160d', p = (t: number, w: number) => at(blade + t, w, dx, dy);
    c.part(40, dark, [p(-4.6, -9), p(-2.4, -25), p(-8.6, -32), p(-8.6, -39.6), p(13, -39.6), p(13, -32), p(8.6, -25), p(9.6, -9), p(9.6, 9), p(8.6, 25), p(13, 32), p(13, 39.6), p(-8.6, 39.6), p(-8.6, 32), p(-2.4, 25), p(-4.6, 9)], 1);
    c.part(41, G[1], [p(-3.2, -9), p(-1, -25), p(-7.2, -32), p(-7.2, -38.2), p(11.6, -38.2), p(11.6, -32), p(7.2, -25), p(8.2, -9), p(8.2, 9), p(7.2, 25), p(11.6, 32), p(11.6, 38.2), p(-7.2, 38.2), p(-7.2, 32), p(-1, 25), p(-3.2, 9)], 1).on(41, G[0], [p(1.6, -31), p(1.6, 31), p(-9, 40), p(-9, -40)], 1).rim(41, G[2], 0, -1).rim(41, G[2], -1, 0);
    c.part(42, dark, [p(7, -4.4), p(30, -3.8), p(30, 3.8), p(7, 4.4)], 1).part(43, hot ? JUD[3] : '#6d4a2a', [p(8, -3), p(30, -2.6), p(30, 2.6), p(8, 3)], 1); if (!hot) for (let i = 0; i < 4; i++) c.on(43, '#3f2718', [p(12 + i * 5, -4), p(15 + i * 5, 4), p(13.4 + i * 5, 4), p(10.4 + i * 5, -4)], 1);
    const [px, py] = p(35, 0); c.disc(44, dark, px, py, 7.4).disc(45, G[1], px, py, 6).disc(46, G[0], px + 1.4, py + 1.4, 4).disc(47, G[1], px, py, 3.6).rim(45, G[2], -1, 0).rim(45, G[2], 0, -1);
    c.part(48, dark, [p(12, 0), p(2.5, 8.6), p(-7, 0), p(2.5, -8.6)], 1).part(49, hot ? '#ffffff' : JUD[2], [p(9.6, 0), p(2.5, 6.4), p(-4.6, 0), p(2.5, -6.4)], 1); if (!hot) c.on(49, JUD[4], [p(9.6, 0), p(2.5, 0), p(2.5, -6.4)], 1);
  };
  /** Paving it threw up where it went in, in front of the blade. */
  const collar = (k: number) => { for (const [x, w, h, lean] of [[-15, 6, 9, -5], [14, 7, 11, 5], [-7, 6, 6, -2], [5, 6, 7, 2], [-24, 5, 4, -4], [23, 5, 5, 4]] as number[][]) { const y = gy + 5 - Math.abs(x) * .12, q = h * k; c.part(60, '#0d0b14', [[gx + x - w - 1, y + 1, 1], [gx + x + lean - 3, y - q - 1, 1], [gx + x + lean + 4, y - q + 1, 1], [gx + x + w + 1, y + 1, 1]], 1).part(61, '#3b4252', [[gx + x - w, y, 1], [gx + x + lean - 2, y - q, 1], [gx + x + lean + 3, y - q + 2, 1], [gx + x + w, y, 1]], 1).on(61, f < 3 ? JUD[2] : '#868f97', [[gx + x - w, y, 1], [gx + x + lean - 2, y - q, 1], [gx + x + lean + 3, y - q + 2, 1], [gx + x - w + 4, y, 1]], 1); } };
  // the clap of light it goes in with: low, wide and flat on the floor, so that nobody is hidden by it
  const clash = () => {
    const star = (R: number, q: number): P[] => Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU + .12, k = i % 2 ? q : R * (.66 + r() * .4); return [gx + Math.cos(a) * k, gy + 1 + Math.sin(a) * k * SP * .7, 1] as P; });
    c.part(1, JUD[1], star(80, 30), 1).part(2, JUD[2], star(64, 25), 1).part(3, '#ffffff', star(46, 19), 1);
  }; if (f === 1) clash();
  if (f > 1 && f < 5) c.part(5, '#08060d', [[gx - 19, gy + 2], [gx - 8, gy - 4], [gx + 8, gy - 4], [gx + 19, gy + 2], [gx + 6, gy + 7], [gx - 6, gy + 7]], 4);
  if (f < 4) {
    piece(10, 0, blade); hilt(0, 0);
    if (f === 3) for (const L of [[[-11, 40], [-2, 47], [3, 41], [12, 52]], [[-11, 74], [0, 68], [5, 76], [12, 70]], [[-10, 97], [1, 104], [6, 98], [12, 101]]]) c.line(JUD[4], L.map(([w, t]) => { const q = at(t, w); return [q[0], q[1]] as [number, number]; }), 2, [11]);
  } else if (f === 4) { piece(10, up, 46, 0, 0, 3); piece(20, 50, 76, -5, 7, 4); piece(30, 80, blade, 5, 11, 3); hilt(7, 14); }
  else { // pieces on their way down, then lying about
    const low = f === 6; for (let i = 0; i < 13; i++) { const s = i % 2 ? 1 : -1, t = low ? 0 : 6 + i * 7.4, x = gx + s * (low ? 7 + i * 3 : 4 + r() * 13), y = low ? gy + 3 - (i % 4) * 2.4 + r() * 4 : gy - t, l = (low ? 3.4 : 6.6) * (.6 + r() * .6), gold = !low && i > 9, a = low ? .2 : (r() - .5) * 1.4, sn = Math.sin(a), cs = Math.cos(a), q = (u: number, w: number): P => [x + u * cs - w * sn, y + (u * sn + w * cs) * (low ? .6 : 1), 1]; c.part(70, gold ? '#2a160d' : '#1a1440', [q(-l - 1.4, 0), q(0, -l * .8 - 1.4), q(l + 1.4, 0), q(0, l * .8 + 1.4)], 1).part(71, gold ? GILT[1] : low ? JUD[1] : JUD[2], [q(-l, 0), q(0, -l * .8), q(l, 0), q(0, l * .8)], 1).on(71, gold ? GILT[2] : low ? JUD[2] : JUD[4], [q(-l, 0), q(0, -l * .8), q(0, 0)], 1); }
  }
  // what is in the floor is not seen
  if (f) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y > gy + 3 - ((x - gx) / 12) ** 2 * 2 && c.tag[y * W + x] >= 10 && c.tag[y * W + x] < 50) c.c[y * W + x] = null;
  if (f === 1) c.part(4, '#ffffff', [[gx - 40, gy + 3, 1], [gx - 17, gy + 1, 1], [gx - 13, gy - 9, 1], [gx - 6, gy + 1, 1], [gx, gy - 5, 1], [gx + 7, gy + 1, 1], [gx + 14, gy - 11, 1], [gx + 18, gy + 1, 1], [gx + 42, gy + 4, 1], [gx + 16, gy + 9, 1], [gx, gy + 21, 1], [gx - 15, gy + 9, 1]], 1);
  if (f > 1 && f < 6) collar(1);
  return done(c.img(), gx, gy);
}
/** Final Verdict: a sword that hangs point down over somebody's head. `v` leans it, 3 is upright; the anchor is its point, so a fan of them all aim at the same skull. Frame 0 and 1 it is drawn out of the light, 2 it hangs, 3 to 5 a gleam runs down it, 6 it has been let go. */
export function doom(v: number, f: number): Fx {
  const W = 65, H = 66, gx = 32.5, gy = 60.5, c = new Cel(W, H), a = (v - 3) * .3, sn = Math.sin(a), cs = Math.cos(a), at = (t: number, w: number): P => [gx + sn * t + cs * w, gy - cs * t + sn * w, 1], xy = (t: number, w: number): [number, number] => { const q = at(t, w); return [q[0], q[1]]; }, L = 18;
  if (f === 0) { c.part(1, JUD[2], [at(2, 0), at(12, -1.6), at(26, 0), at(12, 1.6)], 1).line(JUD[4], [xy(5, 0), xy(22, 0)]); return done(c.img(), gx | 0, gy); }
  const hot = f === 1 || f === 6, blade = (g: number, side = 0): P[] => { const l = side > 0 ? 0 : -1, r = side < 0 ? 0 : 1; return [at(-g * 1.6, 0), at(5, (2.3 + g) * l), at(L, (2.7 + g) * l), at(L, (2.7 + g) * r), at(5, (2.3 + g) * r)]; };
  if (f === 6) c.part(9, JUD[1], [at(8, -3.4), at(54, 0), at(8, 3.4)], 1).part(10, JUD[2], [at(8, -1.8), at(42, 0), at(8, 1.8)], 1);
  c.part(1, hot ? JUD[2] : '#17112e', blade(1.1)).part(2, hot ? JUD[3] : JUD[1], blade(0)).on(2, hot ? JUD[4] : JUD[2], blade(.2, -1), 1);
  if (f >= 3 && f <= 5) { const y = [15, 10, 4.5][f - 3]; c.on(2, JUD[4], [at(y + 3, -4), at(y + 5, 4), at(y, 4), at(y - 2, -4)], 1); }
  const G = hot ? [JUD[2], GILT[2], '#ffffff'] : ['#2a1712', GILT[1], GILT[2]];
  c.part(3, G[0], [at(L - 1.2, -7), at(L + 3.6, -7), at(L + 3.6, 7), at(L - 1.2, 7)], 1).part(4, G[1], [at(L, -5.8), at(L + 2.4, -5.8), at(L + 2.4, 5.8), at(L, 5.8)], 1).line(G[2], [xy(L + 1.8, -5), xy(L + 1.8, 1.5)]);
  c.part(5, G[0], [at(L + 3, -1.9), at(L + 9.4, -1.9), at(L + 9.4, 1.9), at(L + 3, 1.9)], 1).part(6, hot ? GILT[1] : GILT[0], [at(L + 3, -.8), at(L + 8, -.8), at(L + 8, .8), at(L + 3, .8)], 1).disc(7, G[0], ...xy(L + 10, 0), 2.7).disc(8, G[1], ...xy(L + 10, 0), 1.6);
  return done(c.img(), gx | 0, gy);
}
/** Where it goes in: the sword stands in the foe for an instant, white, then breaks into splinters of light. The anchor is the wound. */
export function sentence(v: number, f: number): Fx {
  const W = 71, H = 84, gx = 35.5, gy = 58.5, c = new Cel(W, H), r = rng(40 + v), spike = (tag: number, col: string, an: number, a0: number, a1: number, w: number) => { const x = Math.sin(an), y = -Math.cos(an) * .8; c.part(tag, col, [[gx + x * a0, gy + y * a0, 1], [gx + x * lerp(a0, a1, .3) - y * w, gy + y * lerp(a0, a1, .3) + x * w, 1], [gx + x * a1, gy + y * a1, 1], [gx + x * lerp(a0, a1, .3) + y * w, gy + y * lerp(a0, a1, .3) - x * w, 1]], 1); };
  if (f < 3) {
    const n = 5, off = v * .6; for (let i = 0; i < n; i++) { const an = Math.PI * (.62 + .76 * i / (n - 1)) + (r() - .5) * .3 + off * .1, l = [17, 27, 31][f] * (.75 + r() * .4); spike(20 + i, f < 2 ? JUD[2] : JUD[1], an, [0, 7, 17][f], l, [3, 2.6, 1.8][f]); if (f < 2) spike(30 + i, JUD[4], an, [0, 9, 0][f], l * .78, [1.6, 1.2, 0][f]); }
    const w = [4.4, 3.4, 2.4][f], up = 24; c.part(1, f ? JUD[1] : JUD[2], [[gx - w, gy - up, 1], [gx + w, gy - up, 1], [gx + w * .6, gy, 1], [gx, gy + 5, 1], [gx - w * .6, gy, 1]], 1).part(2, f < 2 ? JUD[4] : JUD[3], [[gx - w + 1.2, gy - up, 1], [gx + w - 1.2, gy - up, 1], [gx, gy + 2, 1]], 1);
    if (f === 0) c.part(3, JUD[2], [[gx - 3, gy - up - 3, 1], [gx, 0, 1], [gx + 3, gy - up - 3, 1]], 1).line(JUD[4], [[gx, 12], [gx, gy - up]]);
    c.part(4, f ? '#2a1712' : JUD[2], [[gx - 7.5, gy - up - 4, 1], [gx + 7.5, gy - up - 4, 1], [gx + 7.5, gy - up + 1, 1], [gx - 7.5, gy - up + 1, 1]], 1).part(5, f ? GILT[1] : GILT[2], [[gx - 6, gy - up - 3, 1], [gx + 6, gy - up - 3, 1], [gx + 6, gy - up, 1], [gx - 6, gy - up, 1]], 1).part(6, f ? GILT[0] : GILT[2], [[gx - 1.4, gy - up - 9, 1], [gx + 1.4, gy - up - 9, 1], [gx + 1.4, gy - up - 4, 1], [gx - 1.4, gy - up - 4, 1]], 1).disc(7, f ? GILT[1] : GILT[2], gx, gy - up - 11, 2.4);
  } else for (let i = 0; i < 9; i++) { const y = lerp(gy - 32, gy - 2, (i + .5) / 9), s = i % 2 ? 1 : -1, d = (f - 2) * (4 + r() * 6), l = [4.6, 3.2, 1.9][f - 3] * (.7 + r() * .6), x = gx + s * d + (r() - .5) * 3, Y = y - (f - 3) * 5; c.part(20 + i, i < 3 ? GILT[1] : f === 3 ? JUD[3] : f === 4 ? JUD[2] : JUD[1], [[x, Y - l, 1], [x + l * .42, Y, 1], [x, Y + l, 1], [x - l * .42, Y, 1]], 1); }
  return done(c.img(), gx | 0, gy);
}
const BRZ = ['#1d1012', '#3a2118', '#614020', '#93672c', '#c79a48', '#f2d88a'], HELL = ['#3d0a1c', '#7c1424', '#c0283a', '#f0762a', '#ffc35c'];
/** The great bell of the last toll. Frame 0 falls, 1 strikes and squats, 2 to 4 it stands and hums, 5 to 7 it splits and goes out like coals. */
export function knell(f: number): Fx {
  const W = 180, H = 260, gx = 90, gy = H - 44, c = new Cel(W, H), r = rng(29), sx = f === 0 ? .92 : f === 1 ? 1.14 : f === 2 ? .97 : 1, sy = f === 0 ? 1.1 : f === 1 ? .84 : f === 2 ? 1.04 : 1, X = (x: number) => gx + x * sx, Y = (y: number) => gy + y * sy;
  if (f > 5) { // staves of bronze falling outward, each still curved like the wall it came from
    const q = f - 5; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + .3, out = (q === 1 ? 26 : 46) + r() * 10, hh = (q === 1 ? 30 : 15) * (.7 + r() * .6), w = (q === 1 ? 9 : 5) * (.7 + r() * .5), x = gx + Math.cos(a) * out, y = gy + Math.sin(a) * out * SP - (q === 1 ? 22 + r() * 22 : 2 + r() * 6), t = Math.cos(a) * (q === 1 ? .7 : 1.35) + (r() - .5) * .4, ux = Math.sin(t), uy = -Math.cos(t), vx = -uy, vy = ux, pt = (u: number, v: number): P => [x + ux * u * hh + vx * v * w, y + uy * u * hh + vy * v * w, 1]; const lit = Math.cos(a) < .2;
      c.part(40 + i, lit ? BRZ[4] : BRZ[2], [pt(-.5, -1), pt(-.1, -1.25), pt(.5, -.7), pt(.62, .1), pt(.38, .8), pt(-.1, 1.1), pt(-.6, .7), pt(-.38, .1)], 1); c.on(40 + i, lit ? BRZ[3] : BRZ[1], [pt(-.6, .1), pt(.7, .1), pt(.7, 1.4), pt(-.7, 1.4)], 1); c.rim(40 + i, BRZ[5], -1, 0).rim(40 + i, HELL[q === 1 ? 4 : 3], 0, 1); }
    for (let i = 0; i < 12; i++) { const a = r() * TAU, d = 20 + r() * 44, x = Math.round(gx + Math.cos(a) * d), y = Math.round(gy + Math.sin(a) * d * SP - (q === 1 ? r() * 60 : 8 + r() * 26)); c.line(HELL[q === 1 ? 4 : 3], [[x, y], [x + (r() < .5 ? 1 : -1), y + 2]], q === 1 ? 2 : 1); } return done(c.img(), gx, gy); }
  if (f === 0) for (const [x, w, h] of [[-30, 3, 60], [-14, 4, 92], [4, 5, 110], [20, 3, 80], [32, 2, 52]]) { const b = -78 + Math.abs(x) * 1.1; c.part(1, HELL[Math.abs(x) < 16 ? 2 : 1], [[X(x - w), Y(b), 1], [X(x + w), Y(b), 1], [X(x), Y(b - h), 1]], 1); }
  // the mouth, seen from above only as a glow under the lip
  const lip = (R: number, y: number, a0: number, a1: number, n = 18): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [X(Math.cos(a) * R), Y(y) + Math.sin(a) * R * SP * .72, 1] as P; });
  if (f > 0 && f < 5) c.part(2, f < 3 ? HELL[4] : HELL[3], lip(45, 3, 0, TAU, 30), 1);
  const L: [number, number][] = [[-9, -88], [-17, -84], [-22, -74], [-24, -56], [-27, -36], [-32, -18], [-40, -4]], side = (s: number) => L.map(([x, y]) => [X(x * -s), Y(y), 1] as P); const body: P[] = [...side(-1), ...lip(40, 0, Math.PI, 0), ...side(1).reverse()]; c.part(10, BRZ[3], body, 1);
  c.on(10, BRZ[4], [[X(-24), Y(-92), 1], [X(-6), Y(-92), 1], [X(-9), Y(-60), 1], [X(-12), Y(-30), 1], [X(-19), Y(26), 1], [X(-46), Y(26), 1], [X(-46), Y(-10), 1]], 1); c.on(10, BRZ[5], [[X(-16), Y(-86), 1], [X(-11), Y(-88), 1], [X(-16), Y(-56), 1], [X(-20), Y(-32), 1], [X(-29), Y(-4), 1], [X(-34), Y(-4), 1], [X(-24), Y(-36), 1], [X(-20), Y(-58), 1]], 1);
  c.on(10, BRZ[2], [[X(9), Y(-92), 1], [X(50), Y(-92), 1], [X(50), Y(30), 1], [X(24), Y(30), 1], [X(17), Y(-30), 1], [X(13), Y(-60), 1]], 1); c.on(10, BRZ[1], [[X(18), Y(-88), 1], [X(50), Y(-88), 1], [X(50), Y(26), 1], [X(36), Y(26), 1], [X(26), Y(-28), 1], [X(20), Y(-62), 1]], 1);
  // two raised bands, a row of crosses between them, and the thick lip
  const band = (R: number, y: number, h: number, hi: string, lo: string) => { const a = lip(R, y, Math.PI, 0), b = lip(R, y + h, 0, Math.PI); c.on(10, lo, [...a, ...b], 1); c.on(10, hi, [...lip(R, y, Math.PI, Math.PI * .52), ...lip(R, y + h, Math.PI * .52, Math.PI)], 1); };
  band(23, -73, 4, BRZ[5], BRZ[1]); band(28, -36, 4, BRZ[5], BRZ[1]); band(40, -7, 5, BRZ[5], BRZ[1]); for (let i = 0; i < 3; i++) { const a = Math.PI * (.74 - i * .24), x = Math.round(X(Math.cos(a) * 25)), y = Math.round(Y(-54) + Math.sin(a) * 25 * SP * .72), k = i > 2 ? BRZ[0] : BRZ[1]; c.line(k, [[x, y - 5], [x, y + 5]], 2).line(k, [[x - 3, y - 2], [x + 3, y - 2]], 2); }
  // crown and yoke
  c.part(20, BRZ[2], [[X(-10), Y(-84), 1], [X(-7), Y(-97), 1], [X(7), Y(-97), 1], [X(10), Y(-84), 1]], 1).rim(20, BRZ[4], -1, 0).rim(20, BRZ[5], 0, -1); c.part(21, BRZ[0], [[X(-3), Y(-88), 1], [X(-3), Y(-93), 1], [X(3), Y(-93), 1], [X(3), Y(-88), 1]], 1); c.rim(10, BRZ[5], -1, 0); c.rim(10, '#0f080b', 1, 0); c.rim(10, HELL[f < 3 ? 4 : 3], 0, 1, undefined, (_, y) => y > gy - 6);
  if (f === 1) for (const [a, q, w] of [[3.5, 52, 7], [2.7, 58, 6], [-.4, 54, 7], [.45, 60, 6], [1.2, 50, 5], [2, 52, 5]]) c.part(30, HELL[4], [[gx + Math.cos(a - .1) * q, gy + Math.sin(a - .1) * q * SP, 1], [gx + Math.cos(a) * (q + w * 3.4), gy + Math.sin(a) * (q + w * 3.4) * SP, 1], [gx + Math.cos(a + .1) * q, gy + Math.sin(a + .1) * q * SP, 1]], 1);
  if (f === 5 || f === 4) { const k = f === 5 ? 1 : .55, w = f === 5 ? 3 : 1, C = f === 5 ? HELL[4] : HELL[3]; c.line(C, ([[2, -84], [-4, -66], [5, -50], [-3, -32], [6, -14], [0, 18]] as [number, number][]).slice(0, Math.round(6 * k) + 1).map(([x, y]) => [Math.round(X(x)), Math.round(Y(y))]), w); if (f === 5) c.line(HELL[3], [[X(5), Y(-50)], [X(18), Y(-40)], [X(24), Y(-22)]].map(q => q.map(Math.round) as [number, number]), 2).line(HELL[3], [[X(-3), Y(-32)], [X(-16), Y(-20)], [X(-22), Y(2)]].map(q => q.map(Math.round) as [number, number]), 2); }
  return done(c.img(), gx, gy);
}
/** Light splitting the Abbot open from inside. Frames 0 to 7: one shaft after another breaks out. 8: all of him is light. 9 to 11: it flies apart. */
export function rend(f: number): Fx {
  const W = 440, H = 400, gx = 220, gy = 240, cy = gy - 46, c = new Cel(W, H), r = rng(77), C = ['#8a2f16', '#f0762a', '#ffc35c', '#fff3c4', '#ffffff'], N = 14;
  const S = Array.from({ length: N }, (_, i) => ({ a: i * 2.39996 + .5 + r() * .5, w: 2.6 + r() * 3.6, L: 96 + r() * 100, y: (r() - .5) * 40, x: (r() - .5) * 14, i })), shaft = (g: number, a: number, x: number, y: number, r0: number, r1: number, w: number, col: string) => { const X = (q: number, b: number): P => [x + Math.cos(a + b) * q, y + Math.sin(a + b) * q, 1]; c.part(g, col, [X(r0, 0), X(r0 + (r1 - r0) * .72, -w), X(r1, 0), X(r0 + (r1 - r0) * .72, w)], 1); }, beam = (g: number, a: number, x: number, y: number, L: number, w: number, col: string) => { const X = (q: number, o: number): P => [x + Math.cos(a) * q - Math.sin(a) * o, y + Math.sin(a) * q + Math.cos(a) * o, 1]; c.part(g, col, [X(-w, 0), X(w * .8, -w), X(L, 0), X(w * .8, w)], 1); };
  if (f < 8) { for (const z of [0, 1, 2]) S.slice(0, 2 + Math.round(f * 1.6)).forEach((s, k) => { const age = f - (k - 2) / 1.6, G = Math.min(1, .4 + age * .2), L = s.L * G, w = s.w * G * (1 + f * .07); beam(1 + z, s.a, gx + s.x, cy + s.y, L * [1, .78, .5][z], w * [1.5, 1, .55][z], C[z < 2 ? z + 1 : f > 4 ? 4 : 3]); }); return done(c.img(), gx, gy); }
  const k = f - 8, n = 18, star = (g: number, R0: number, R1: number, col: string) => { const p: P[] = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, q = i % 2 ? R0 : R1 * (.72 + .28 * Math.abs(Math.sin(i * 2.7))); p.push([gx + Math.cos(a) * q, cy + 10 + Math.sin(a) * q * .8, 1]); } c.part(g, col, p, 1); };
  if (k === 0) { star(1, 78, 196, C[1]); star(2, 64, 150, C[2]); star(3, 50, 112, C[3]); star(4, 34, 74, C[4]); } else for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + r() * .16, r0 = [0, 92, 140, 176][k] + r() * 26, L = [0, 66, 44, 22][k] * (.6 + r() * .7), w = [0, .05, .028, .014][k]; shaft(1 + i * 2, a, gx, cy + 10, r0, r0 + L, w, C[k === 3 ? 1 : 2]); if (k < 3) shaft(2 + i * 2, a, gx, cy + 10, r0 + 4, r0 + L * .7, w * .5, C[k === 1 ? 4 : 3]); }
  return done(c.img(), gx, gy);
}
/** The candle flame that lived in his cowl. Row 0 burns, row 1 goes out in a curl of smoke. */
export function wick(v: number, f: number): Fx {
  const c = new Cel(36, 60), x = 18, y = 50, s = Math.sin(f / 4 * TAU), T = (g: number, w: number, h: number, dx: number, col: string) => c.part(g, col, [[x - w, y - w * .6, 1], [x - w * .5, y + w * .5, 1], [x + w * .5, y + w * .5, 1], [x + w, y - w * .6, 1], [x + w * .35 + dx * .5, y - h * .6, 1], [x + dx, y - h, 1], [x - w * .55 + dx * .3, y - h * .5, 1]], 1);
  if (v === 0) { T(1, 7.2, 27 + s * 1.4, s * 2.6, '#f0762a'); T(2, 5, 18 + s, s * 1.6, '#ffc35c'); T(3, 2.8, 9.6, s * .5, '#fff3c4'); return done(c.img(), x, y); }
  if (f === 0) { T(1, 4.4, 14, 2, '#f0762a'); T(2, 2.6, 8, .8, '#ffc35c'); } else { const h = f * 7, col = ['', '#7d8494', '#5b6272', '#434a5a', '#343a48'][f] ?? '#343a48', q: [number, number][] = []; for (let i = 0; i <= 8; i++) { const u = i / 8; if (f > 2 && u < (f - 2) * .3) continue; q.push([Math.round(x + Math.sin(u * 5 + f) * 3.4 * u), Math.round(y - u * h - (f > 2 ? 4 : 0))]); } c.line(col, q, f < 3 ? 2 : 1); if (f === 1) c.line('#b2391a', [[x, y], [x, y + 1]], 2); }
  return done(c.img(), x, y);
}
/** Overhead cleave: a ribbon in the vertical plane of the facing, projected to the screen. */
export function cleave(d: number, f: number, m = 1, pal = EMB): Fx { if (d % 4 === 0) return chop(d === 4, f, m, pal); const S = Math.ceil(88 * m) * 2, im = new Img(S, S), o = S / 2, oy = Math.round(116 * m), yaw = d * TAU / 8, Z = new Float32Array(S * S).fill(-1); const head = [.45, .92, 1, 1, 1][f], tail = [.04, .16, .46, .7, .87][f], er = [0, 0, .2, .46, .66][f]; const N = Math.round(260 * m), J = Math.round(40 * m); for (let i = 0; i <= N; i++) { const q = lerp(tail, head, i / N), s = (q - tail) / (head - tail), a = lerp(158, -24, q) * Math.PI / 180, w = 23 * m * Math.pow(s, .6) * (f ? 1 : Math.min(1, .2 + (1 - s) * 3)); for (let j = 0; j <= J; j++) { const e = j / J, r = 55 * m - e * w, h = 25 + Math.sin(a) * r, fw = 6 + Math.cos(a) * r; if (h < 0) continue; if (noise(q * 14 + f, r * .36, 4 + f) < er + e * .2 - .08) continue; if (e > .55 && noise(q * 3, r * .8, 9) < .3 + e * .2) continue; for (let l = -3; l <= 3; l++) { const lat = l * 1.1 * (1 - e * .7) * s; const x = Math.round(o + Math.sin(yaw) * fw + Math.cos(yaw) * lat), y = Math.round(oy + (Math.cos(yaw) * fw - Math.sin(yaw) * lat) * SP - h * CP); if (x < 0 || y < 0 || x >= S || y >= S) continue; const v = clamp((e < .14 ? 4 : e < .34 ? 3 : e < .6 ? 2 : 1) - (s < (pal === EMB ? .3 : .12 + e * .5) ? 1 : 0) - (f > 3 ? 1 : 0) - (Math.abs(l) > 2 ? 1 : 0), 0, 4); if (v <= Z[y * S + x]) continue; Z[y * S + x] = v; im.hex(x, y, pal[v]); } } } return done(im, o, oy); }
/** Burst on the ground: a hard star, then a ring that snaps into tapering shards. No noise, only shapes. */
export function boom(R: string[], rad: number, f: number): Fx {
  const W = rad * 2 + 24, H = Math.ceil(W * .72) + 26, ox = W / 2, oy = H - rad * SP - 8 | 0, c = new Cel(W, H), at = (a: number, r: number): P => [ox + Math.cos(a) * r, oy + Math.sin(a) * r * SP, 1];
  const star = (col: string, r0: number, r1: number, n: number, o: number) => c.part(1, col, [...Array(n * 2).keys()].map(i => at(i / n * Math.PI + o, i % 2 ? r0 : r1 * (i % 4 ? .82 : 1))), 1);
  if (f < 2) { const k = [.5, .86][f] * rad; star(R[1], k * .62, k * 1.08, 12, .1); star(R[2], k * .52, k * .92, 12, .1); star(R[3], k * .4, k * .74, 12, .1); star(R[4], k * .26, k * (f ? .46 : .58), 12, .1); if (f) { c.part(2, R[0], [...Array(20).keys()].map(i => { const a = i / 20 * TAU; return [ox + Math.cos(a) * k * .2, oy + Math.sin(a) * k * .2 * SP]; })); for (let i = 0; i < c.c.length; i++) if (c.tag[i] === 2) c.c[i] = null; } }
  else { const q = f - 2, r = rad * [.94, 1, 1.03, 1.05, 1.06][q], th = rad * [.26, .17, .11, .07, .04][q], hw = [.36, .29, .22, .14, .07][q], n = 9; for (let i = 0; i < n; i++) { const a = i / n * TAU + .25 + (i % 3) * .07, h = hw * (.75 + (i * 7 % 5) * .1), shard = (col: string, R0: number, T: number, k: number) => { const O: P[] = [], I: P[] = []; for (let s = -4; s <= 4; s++) { const w = s / 4, b = a + w * h * k, t = T * (1 - w * w); O.push(at(b, R0)); I.unshift(at(b, R0 - t)); } c.part(1, col, [...O, ...I], 1); }; shard(R[q > 2 ? 0 : 1], r + 1.5, th + 2, 1.05); shard(R[q > 2 ? 1 : 2], r, th * .8, .95); if (q < 3) shard(R[q ? 3 : 4], r - th * .1, th * .42, .8); } }
  const r = rng(rad + 3); for (let i = 0; i < 12; i++) { const a = r() * TAU, k = rad * (.3 + r() * .72) * Math.min(1, .45 + f * .16), h = Math.max(0, Math.sin(clamp((f + .8) / 7.4) * Math.PI) * (14 + r() * 22)), x = Math.round(ox + Math.cos(a) * k), y = Math.round(oy + Math.sin(a) * k * SP - h), z = f < 4 ? 2 : 1; for (let j = 0; j < z; j++) for (let t = 0; t < z; t++) c.dot(R[clamp(4 - (f >> 1), 1, 4)], [x + t, y + j]); } return done(c.img(), ox, oy);
}
/** Wrath: wings of light. They unfold, hold for a breath, then every feather lets go. */
export function seraph(R: string[], f: number): Fx {
  const W = 230, H = 176, ox = 115, oy = 154, c = new Cel(W, H), u = [.3, .72, 1, 1.03, 1, 1, 1, 1][f], gone = [0, 0, 0, 0, 0, .3, .62, .9][f];
  const feather = (s: number, a: number, r0: number, L: number, w: number, tone: number, i: number) => { const d = gone * (26 + (i * 13 % 7) * 5), k = 1 - gone * .75, sx = Math.sin(a) * s, sy = -Math.cos(a), x = ox + s * 5 + sx * (r0 + d), y = 112 + sy * (r0 + d) + gone * gone * 16, l = L * k, q = (t: number, v: number): P => [x + sx * l * t - sy * s * v * w * k, y + sy * l * t + sx * s * v * w * k + (t - t * t) * l * .3]; const shape = (g: number, col: string) => c.part(1, col, [q(0, .35 * g), q(.35, .8 * g), q(.75, 1 * g), [...q(1, .1), 1] as P, q(.8, -.75 * g), q(.4, -.7 * g), q(0, -.35 * g)]); shape(1.35, R[0]); shape(1, R[tone]); c.part(1, R[Math.min(4, tone + 1)], [q(.05, .3), q(.4, .75), q(.78, .95), q(.95, .2), q(.7, .4), q(.35, .3)]); };
  for (const s of [-1, 1]) { const fan = (n: number, a0: number, a1: number, r0: number, L0: number, L1: number, w: number, tone: number, o: number) => { for (let i = 0; i < n; i++) { const k = i / (n - 1), a = 2.5 + (a0 + (a1 - a0) * k - 2.5) * Math.min(1, u); feather(s, a, r0 * u, (L0 + (L1 - L0) * Math.pow(k, .85)) * (.45 + .55 * u), w, tone, i + o); } }; fan(10, 2.35, .42, 18, 22, 82, 5.6, 1, 0); fan(8, 2.2, .5, 11, 17, 52, 4.8, 2, 10); fan(6, 2, .62, 4, 12, 30, 4, 3, 18); }
  return done(c.clean().img(), ox, oy);
}
/** The halo that stays while Wrath lasts: a gilt ring with turning rays, seen face on like an icon. */
export function nimbus(R: string[], f: number): Fx { const S = 51, c = new Cel(S, S), o = 25.5; for (let i = 0; i < 12; i++) { const a = (i + f / 6) / 12 * TAU, L = i % 2 ? 19 : 24.5; c.spike(1, R[1], o, o, a, 14, L, 2.6); c.spike(1, R[i % 2 ? 2 : 3], o, o, a, 14, L - 1.5, 1.4); } c.ring(1, R[1], o, o, 12, 16.4); c.ring(1, R[3], o, o, 13, 15.4); c.ring(1, R[4], o, o, 13.9, 14.7); return done(c.img(), 25, 25); }
/** Impact-frame rays. Only the shape matters: the game paints them in one flat colour. */
export function rays(k: number): Fx { const W = 420, H = 280, c = new Cel(W, H), r = rng(21); for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + r() * .1, L = 95 + r() * 130, w = (k ? 1.6 : 4) + r() * (k ? 2.5 : 5); c.part(1, '#ffffff', [[W / 2 + Math.cos(a) * L - Math.sin(a) * w, H / 2 + Math.sin(a) * L * .7 + Math.cos(a) * w, 1], [W / 2 + Math.cos(a) * L + Math.sin(a) * w, H / 2 + Math.sin(a) * L * .7 - Math.cos(a) * w, 1], [W / 2 + Math.cos(a) * (k ? 52 : 38), H / 2 + Math.sin(a) * (k ? 40 : 30), 1]], 1); } return done(c.img(), W / 2, H / 2); }
/** Cracked, glowing earth under a heavy blow. */
export function crack(f: number): Fx { const W = 116, H = 76, im = new Img(W, H), r = rng(12), c = [4, 3, 3, 2, 2, 1, 1, 0][f], gone = [0, 0, 0, 0, .2, .4, .6, .8][f]; for (let i = 0; i < 9; i++) { let a = i / 9 * TAU + r() * .4, x = 0, y = 0; const L = 24 + r() * 26; for (let s = 0; s < L * Math.min(1, .6 + f * .3); s++) { a += (r() - .5) * .7; x += Math.cos(a); y += Math.sin(a); const X = Math.round(58 + x), Y = Math.round(38 + y * SP); if (noise(X * .4, Y * .4, 5) < gone) continue; im.hex(X, Y, EMB[c]); if (s < L * .45) { im.hex(X, Y + 1, EMB[Math.max(0, c - 1)]); if (s < L * .2) im.hex(X + 1, Y, EMB[c]); } } } return done(im, 58, 38); }
/** Bone arrow in 16 headings, seen from the game camera. Its head is hot, like everything that is about to hurt you. */
export function arrow(d: number): Fx { const S = 41, im = new Img(S, S), a = d / 16 * TAU, dx = Math.sin(a), dy = Math.cos(a) * SP, C = ['#3b2d2c', '#6a5644', '#cbb88a']; const pt = (t: number, l: number, c: string) => im.hex(Math.round(20 + dx * t - dy * l), Math.round(20 + dy * t + dx * l), c); for (let t = -10; t <= 8; t += .4) pt(t, 0, t < -6 ? C[2] : C[1]); for (let t = -10; t <= -7; t += .5) { pt(t, 1.4, C[2]); pt(t, -1.4, C[2]); } for (let t = 7; t <= 12; t += .3) for (let l = -(12 - t) * .5; l <= (12 - t) * .5; l += .4) pt(t, l, t > 10 ? '#fff6d8' : '#ffc35c'); for (let t = -17; t < -10; t += .5) pt(t, 0, t > -13 ? '#ff8a35' : '#a83427'); const o = new Img(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; if (im.d[i + 3]) { o.set(x, y, im.d[i], im.d[i + 1], im.d[i + 2]); continue; } if (im.a(x + 1, y) || im.a(x - 1, y) || im.a(x, y + 1) || im.a(x, y - 1)) o.hex(x, y, '#0a1012'); } return done(o, 20, 20); }
/** Hunting spirit: a little burning skull. */
export function wisp(f: number, lit = false): Fx { /* by the Ferryman's lantern it burns gold, with only its edge still green */ const R = lit ? ['#2a1712', '#7fae52', '#eabd4f', '#fff3c4'] : PATRONS.grave.ramp, W = 19, H = 26, im = new Img(W, H), t = f / 8; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const h = (17 - y) / 17, X = x - 9 + Math.sin(TAU * (t - h * .9)) * 2.4 * Math.max(0, h); const d = Math.hypot(X, (y - 17) * (y < 17 ? .42 : 1)) / 6.6 + (noise(x * .4, y * .3 + t * 8, 3, 8) - .5) * .5; if (d > 1) continue; im.hex(x, y, R[d < .55 ? 3 : d < .78 ? 2 : 1]); } for (const [x, y] of [[6, 16], [7, 16], [6, 17], [7, 17], [11, 16], [12, 16], [11, 17], [12, 17], [9, 20], [7, 22], [9, 22], [11, 22]]) im.hex(x, y, R[0]); return done(im, 9, 18); }
export function cut(f: number): Fx { const S = 45, im = new Img(S, S), c = ['#ffc35c', '#fff6d8', '#ffffff'], L = [10, 21, 20, 16][f], I = [0, 0, 6, 12][f]; for (let s = -L; s <= L; s++) { if (Math.abs(s) < I) continue; const w = (1 - Math.abs(s) / 22) * [2.4, 2, 1.2, .5][f]; for (let q = -Math.floor(w); q <= Math.floor(w); q++) im.hex(Math.round(22 + s * .84), Math.round(22 - s * .55 + q), c[Math.abs(q) < 1 ? 2 : f < 2 ? 1 : 0]); } return done(im, 22, 22); }
/** Where the blade bites: a hard sliver along the swing that opens from the middle and is gone in a fifth of a second. `o` turns it in steps of 22.5 degrees. */
export function gash(o: number, f: number, big: boolean, pal = EMB): Fx {
  const S = big ? 109 : 75, c = new Cel(S, S), m = S / 2, a = o / 8 * Math.PI, dx = Math.cos(a), dy = Math.sin(a), L = (big ? 50 : 34) * [.58, 1, 1.03, 1.05, 1.06][f], W = (big ? 5.4 : 3.7) * [1.35, 1, .74, .5, .3][f], gap = [0, 0, .16, .46, .74][f];
  // a spindle with hollow flanks, so it stays needle sharp at both ends; `u` runs -1..1 along it
  const P = (t: number, w: number): P => [m + dx * t - dy * w, m + dy * t + dx * w, 1], prof = (u: number) => Math.pow(1 - Math.abs(u), 1.7) + .16 * (1 - Math.abs(u)), sliver = (col: string, l: number, w: number, u0: number, u1: number) => { const A: P[] = [], B: P[] = []; for (let k = 0; k <= 12; k++) { const u = lerp(u0, u1, k / 12), q = w * prof(u) * (gap ? Math.min(1, (Math.abs(u) - gap) * 9 + .12) : 1); A.push(P(u * l, q)); B.unshift(P(u * l, -q * .8)); } c.part(1, col, [...A, ...B], 1); };
  const lens = (col: string, l: number, w: number) => { if (!gap) sliver(col, l, w, -1, 1); else { sliver(col, l, w, -1, -gap); sliver(col, l, w, gap, 1); } };
  if (big && f < 3) { const l = [24, 20, 11][f], star = (col: string, r: number, w: number) => { for (const g of [-1, 1]) c.part(1, col, [P(w, 0), P(w * .3, g * r * .3), P(0, g * r), P(-w * .3, g * r * .3), P(-w, 0)], 1); }; star(pal[2], l, 6); star(pal[3], l * .86, 4.4); if (f < 2) star('#ffffff', l * .66, 3); }
  lens(pal[f > 2 ? 1 : 2], L, W * 1.55 + .5); if (f < 4) lens(pal[f > 2 ? 2 : 3], L * .92, W * 1.05); if (f < 3) lens('#ffffff', L * .82, W * .62);
  if (f && f < 4) for (let i = 0; i < 4; i++) { const g = i % 2 ? 1 : -1, t = g * L * (.4 + i * .15), w = g * (W + 2 + f * (1.6 + i * .5)), x = Math.round(m + dx * t - dy * w), y = Math.round(m + dy * t + dx * w); c.dot(pal[4 - (f >> 1)], [x, y], [x + Math.round(dx * g), y + Math.round(dy * g)]); }
  return done(c.img(), m | 0, m | 0);
}
/** One tongue of ground fire, looping over eight frames. A wave climbs each tongue and every inner layer follows a beat behind; a lick tears off the tip. */
export function fire(R: string[], h0: number, v: number, f: number): Fx {
  const W = Math.round(h0 + 16) | 1, H = Math.round(h0 * 1.55 + 8), c = new Cel(W, H), ox = W / 2, oy = H - 4, t = f / 8, s = v % 2 ? 1 : -1, candle = h0 < 10, w0 = h0 * .17 + (candle ? .5 : 2.6), A = h0 * .17;
  const mid = (u: number, ph: number, k: number) => Math.sin(TAU * (t - u * .62 + ph)) * A * k * Math.pow(u, 1.15);
  const lick = (col: string, x: number, h: number, w: number, ph: number, k = 1, bend = 0) => { const L: P[] = [], Q: P[] = [], n = 9; for (let i = 0; i <= n; i++) { const u = i / n, y = oy + (u < .12 ? 1.2 * (1 - u / .12) * -1 + 1.2 : 0) - u * h, X = ox + x + mid(u, ph, k) + bend * u * u, q = w * (u < .22 ? .74 + .26 * Math.sin(u / .22 * Math.PI / 2) : Math.pow(1 - (u - .22) / .78, .82)); L.push([X - q, y]); Q.unshift([X + q, y]); } const tip = L[n]; L[n] = [tip[0], tip[1], 1]; Q.shift(); c.part(1, col, [...L, ...Q, [ox + x + w * .45, oy + w * .3], [ox + x - w * .45, oy + w * .3]], 2); };
  const p0 = v * .29, br = (k: number) => .9 + .1 * Math.sin(TAU * (t * 2 + k)), side = (g: number, x: number, h: number, w: number, ph: number) => { lick(R[1], g * x, h * br(ph), w, ph, .8, g * 2.4); lick(R[2], g * x * .92, h * .62 * br(ph + .1), w * .6, ph - .06, .7, g * 1.4); };
  if (!candle) side(s, w0 * 1.15, h0 * .64, w0 * .74, p0 + .45); if (!candle) side(-s, w0 * .95, h0 * .42, w0 * .66, p0 + .8);
  lick(R[1], 0, h0 * br(p0), w0, p0); lick(R[2], 0, h0 * .8 * br(p0), w0 * .72, p0 - .04); lick(R[3], 0, h0 * .55 * br(p0 + .2), w0 * .48, p0 - .1, .8); if (h0 > 14) lick(R[4], 0, h0 * .3, w0 * .26, p0 - .14, .6);
  const q = (t + v * .37) % 1; if (q < .8 && !candle) { const y = oy - h0 * (.95 + q * .42), r = (1 + h0 * .05) * (1 - q * .9), x = ox + mid(1, p0 - q * .3, 1); c.part(1, R[q < .4 ? 2 : 1], [[x + r * .4 * s, y - r * 2.2, 1], [x + r, y], [x - r * .3 * s, y + r * 1.3, 1], [x - r, y]], 2); }
  return done(c.img(), ox | 0, oy);
}
/** One flame of the Crown of Cinders, running along the floor: a tall tongue in front and lower ones that lag behind it, melted into one body. Sixteen directions, a loop of six. */
export function runner(d: number, f: number): Fx {
  const W = 81, H = 72, ox = 40, oy = 50, c = new Cel(W, H), a = d / 16 * TAU, sx = Math.sin(a), cz = Math.cos(a), t = f / 6, L = [0, 5, 12, 18, 26, 34], T = [21, 26, 14, 17, 8, 5], Wd = [7.4, 6.6, 6.2, 4.6, 3.8, 2.2], back = [.3, .62, .5, .85, .7, .9];
  /* seen from the front or from behind it is as broad as it is long from the side: the tongues that lag stand left and right of the first and are torn outward */ const wide = Math.pow(Math.abs(cz), 4), off = [0, 6, -6, 8, -8.5, 1].map(v => v * wide), lag = 1 - .35 * wide;
  const lick = (col: string, k: number, h: number, w: number, q: number) => { const s = L[k] * lag, X0 = ox - sx * s + off[k], Y0 = oy - cz * s * SP, ph = t - k * .19 + q, n = 8, A: P[] = [], B: P[] = [], lean = -sx * h * back[k] + Math.sign(off[k]) * wide * h * (.24 + .05 * k), up = h * (1 - .2 * Math.abs(sx) * back[k]); for (let i = 0; i <= n; i++) { const u = i / n, x = X0 + lean * Math.pow(u, 1.7) + Math.sin(TAU * (ph - u * .7)) * h * .13 * u, y = Y0 - u * up, r = w * (u < .25 ? .72 + .28 * Math.sin(u / .25 * Math.PI / 2) : Math.pow(1 - (u - .25) / .75, .8)); A.push([x - r, y]); B.unshift([x + r, y]); } const tip = A[n]; A[n] = [tip[0], tip[1], 1]; B.shift(); c.part(1, col, [...A, ...B, [X0 + w * .5, Y0 + w * .34], [X0 - w * .5, Y0 + w * .34]], 2); };
  /* the one nearest to you is painted last, whichever way it runs */ const O = [0, 1, 2, 3, 4, 5].sort((p, q) => cz * (L[q] - L[p])), beat = (k: number) => .88 + .12 * Math.sin(TAU * (t * 2 - k * .23));
  for (const k of O) lick(EMB[1], k, T[k] * beat(k), Wd[k], 0); for (const k of O) if (k < 5) lick(EMB[2], k, T[k] * .78 * beat(k), Wd[k] * .72, -.05); for (const k of O) if (k < 4) lick(EMB[3], k, T[k] * .5 * beat(k), Wd[k] * .6, -.1); for (const k of O) if (k < 2) lick(EMB[4], k, T[k] * .27, Wd[k] * .42, -.14);
  /* sparks it sheds */ for (let i = 0; i < 3; i++) { const q = (t + i / 3) % 1, s = 16 + q * 24, x = Math.round(ox - sx * s + cz * (i - 1) * 4), y = Math.round(oy - cz * s * SP - 8 - q * 13); if (q < .85) c.dot(EMB[q < .4 ? 3 : 2], [x, y]); }
  return done(c.img(), ox, oy);
}
/** One link of the Abbot's chain, in sixteen slopes over a half turn. 0 seen flat: a ring with a hole. 1 seen on edge: a bar. */
export function link(d: number, edge: number): Fx {
  const im = new Img(15, 15), a = d / 16 * Math.PI, c = Math.cos(a), s = Math.sin(a), L = 4.1, W = edge ? 1.05 : 2.5; for (let pass = 0; pass < 2; pass++) for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) { const u = (x - 7) * c + (y - 7) * s, v = (y - 7) * c - (x - 7) * s, q = Math.hypot(Math.max(0, Math.abs(u) - (L - W)), v), on = q <= W && (edge || q >= W - 1.45 || Math.abs(u) > L - 1.2); if (!on) continue; if (pass === 0) { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) im.hex(x + i, y + j, '#0e0f16'); } else im.hex(x, y, y - 7 < -.6 * W + .4 ? '#c3ccd6' : y - 7 > .5 * W ? '#3b4252' : '#7c8796'); }
  return done(im, 7, 7);
}
/** A rib of the buried: it bursts out of the ground and curls outward over whoever stands there. `d` is the way it leans, in sixteenths, clockwise from down the screen. */
export function rib(d: number, f: number): Fx {
  const W = 58, H = 62, X = 29, Y = 40, im = new Img(W, H), a = d / 16 * TAU, sx = Math.sin(a), cz = Math.cos(a), up = [.42, 1.1, 1, 1, .62, .28][f], L = 17, T = 25, N = 60, at = (u: number): [number, number, number] => { const o = -3 + L * Math.pow(u, 1.9), h = T * Math.sin(Math.min(1, u * 1.04) * 1.95) * 1.02 - (1 - up) * T; return [X + sx * o, Y + cz * o * SP - h * CP, h]; }, w = (u: number) => lerp(2.7, .55, Math.pow(u, 1.3));
  const R = ['#0e120d', '#4a4a33', '#8f8a62', '#cfcba0', '#fbf8df']; for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= N; i++) { const u = i / N, [x, y, h] = at(u); if (h < -.5) continue; const [x1, y1] = at(Math.min(1, u + .02)), [x0, y0] = at(Math.max(0, u - .02)), l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, q = w(u) + (pass ? 0 : 1); for (let k = -q; k <= q; k += .4) { const px = Math.round(x + nx * k), py = Math.round(y + ny * k), side = (nx * k * -.6 + ny * k * -.8) / q; im.hex(px, py, pass ? R[h < 4 ? 1 : side > .35 ? 4 : side > -.3 ? 3 : 2] : R[0]); } }
  /* the clods it threw up lie round its foot */ if (f < 5) for (const [x, y, n] of [[-6, 0, 3], [-4, 2, 4], [1, 3, 3], [3, 1, 4]] as [number, number, number][]) for (let k = 0; k < n; k++) { im.hex(X + x + k, Y + y, k && k < n - 1 || n < 4 ? '#4a4636' : '#2c2b22'); im.hex(X + x + k, Y + y + 1, '#1b1c16'); }
  return done(im, X, Y);
}
/** The circlet of the Crown of Cinders: a ring of black iron with a glowing seam. 0 the half behind the head, 1 the half in front. */
export function circlet(front: number): Fx {
  const im = new Img(27, 13); for (let i = 0; i < 27; i++) { const u = (i - 13) / 10.5; if (Math.abs(u) > 1) continue; const y = 5 + (front ? 1 : -1) * Math.sqrt(1 - u * u) * 3.6, Y = Math.round(y); im.hex(i, Y, front ? '#7a3416' : '#4a1c14'); im.hex(i, Y + 1, front ? (i % 4 === 1 ? '#ffc35c' : '#e06a28') : '#6a2416'); im.hex(i, Y + 2, '#22100f'); if (front) im.hex(i, Y + 3, '#120809'); }
  return done(im, 13, 5);
}
/** A small flame of the crown. */
export function crownfire(v: number, f: number): Fx { const c = new Cel(17, 22), ox = 8, oy = 18, t = f / 6, h = 11 * (.92 + .08 * Math.sin(TAU * t * 2 + v)), s = Math.sin(TAU * (t + v * .37)) * 1.5, L = (col: string, k: number, w: number) => c.part(1, col, [[ox - w, oy - 1], [ox - w * .9, oy - h * k * .4], [ox - w * .2 + s * .4 * k, oy - h * k * .74], [ox + s * k, oy - h * k, 1], [ox + w * .7 + s * .3 * k, oy - h * k * .5], [ox + w, oy - 1.5], [ox, oy + .6]], 1); L(EMB[1], 1, 3.1); L(EMB[2], .8, 2.3); L(EMB[3], .52, 1.5); return done(c.img(), ox, oy); }
/** Burned stone under a fire: a ragged black stain whose cracks go from white-hot to dead. */
export function scorch(v: number, f: number): Fx {
  const W = 58, H = 38, c = new Cel(W, H), r = rng(31 + v * 17), n = 15, O: P[] = [], I: P[] = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = (i % 2 ? .78 : 1) * (.84 + r() * .2); O.push([29 + Math.cos(a) * 26 * k, 19 + Math.sin(a) * 26 * SP * k, i % 2 ? undefined : 1].filter(q => q !== undefined) as P); I.push([29 + Math.cos(a) * 19 * k, 19 + Math.sin(a) * 19 * SP * k]); }
  c.part(1, '#1a1016', O).part(1, '#0c070c', I); const hot = [[4, 3], [3, 2], [2, 1], [1, 0], [0, 0]][f], reach = [1, 1, .85, .6, 0][f]; for (let i = 0; i < 7; i++) { let a = i / 7 * TAU + r() * .6, x = 29, y = 19; const L = 11 + r() * 11; for (let s = 0; s < L; s++) { a += (r() - .5) * .9; x += Math.cos(a); y += Math.sin(a) * SP; if (s / L > reach) continue; const i0 = [Math.round(x), Math.round(y)] as [number, number]; if (c.at(...i0) >= 0 && c.c[c.at(...i0)]) c.dot(EMB[s < L * .5 ? hot[0] : hot[1]], i0); } }
  return done(c.img(), 29, 19);
}
/** Ground that burns, in the sizes a fire can have. `f` -1 is the black stain; 0 to 5 is the heat that wanders through its cracks, 6 to 8 the same cracks going cold. Two layers, so that pools that touch become one. */
export function bed(k: number, f: number): Fx {
  const R = BEDS[k], r = rng(401 + k * 23), W = R * 2 + 8, H = Math.ceil(R * SP * 2) + 8, im = new Img(W, H), cx = W / 2, cy = H / 2, n = Math.round(R * .62), edge = [...Array(n)].map((_, i) => (i % 2 ? .93 : 1.01) + (r() - .5) * .08);
  /* how far out a point lies: 1 is the ragged rim */ const out = (x: number, y: number) => { const X = x - cx, Y = (y - cy) / SP, a = (Math.atan2(Y, X) / TAU + 1) % 1 * n, i = Math.floor(a), q = a - i; return Math.hypot(X, Y) / R / (edge[i % n] * (1 - q) + edge[(i + 1) % n] * q); };
  const cell = R < 30 ? 11 : 14, P: number[][] = []; for (let z = -R - cell; z < R + cell; z += cell) for (let x = -R - cell; x < R + cell; x += cell) P.push([x + (r() - .5) * cell * .9, z + (r() - .5) * cell * .9, r()]);
  const near = (x: number, y: number) => { const X = x - cx, Y = (y - cy) / SP; let a = 1e9, b = 1e9, i = 0, j = 0; P.forEach((p, k) => { const d = Math.hypot(p[0] - X, p[1] - Y); if (d < a) { b = a; j = i; a = d; i = k; } else if (d < b) { b = d; j = k; } }); return [i, j]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = out(x, y); if (o > 1) continue; if (f < 0) { im.hex(x, y, o > .9 ? '#1d1218' : '#0d080d'); continue; } if (o > .94) continue; const [i, j] = near(x, y); if (near(x + 1, y)[0] === i && near(x, y + 1)[0] === i) continue;
    /* every crack has its own hour: heat goes round once in six pictures */ const u = P[Math.min(i, j)][2] * .6 + P[Math.max(i, j)][2] * .4, h = f < 6 ? .55 + o * 1.35 + (.55 + o * .5) * Math.sin((u * 3 + f / 6) * TAU) : [1.3, .3, -.6][f - 6] + o * (f < 7 ? .9 : .7); if (h < 0) continue; im.hex(x, y, EMB[Math.max(0, Math.min(3, Math.floor(h)))]); }
  return done(im, Math.round(cx), Math.round(cy));
}
export const RAMPS: Record<string, string[]> = { ...Object.fromEntries(Object.entries(PATRONS).map(([k, v]) => [k, v.ramp])), gold: ['#4d2a14', '#80501b', '#bd842a', '#eabd4f', '#fff0ae'] };
/** A shield of a warded elite, seen from eight sides as it circles: face, edge, and the dark inside. */
export function plate(k: number): Fx {
  const im = new Img(15, 19), a = k / 8 * TAU, c = Math.cos(a), s = Math.sin(a), H = [4, 5, 5, 5, 5, 5, 5, 5, 4, 4, 3, 2, 1, 0], w = Math.max(.18, Math.abs(c)), face = c > -.1;
  const body = (x: number, y: number) => y >= 0 && y < H.length && Math.abs(x) <= Math.max(Math.abs(c) < .2 ? 1 : 0, Math.round(H[y] * w));
  for (let y = -1; y <= H.length; y++) for (let x = -7; x <= 7; x++) {
    if (!body(x, y)) { if (body(x - 1, y) || body(x + 1, y) || body(x, y - 1) || body(x, y + 1)) im.hex(7 + x, 2 + y, '#0d1430'); continue; }
    const rim = !body(x - 1, y) || !body(x + 1, y) || !body(x, y - 1) || !body(x, y + 1), side = x + s * 2.4 < 0;
    let q = face ? side ? '#8fb0e6' : '#5b7cc4' : side ? '#34498c' : '#26356b'; if (rim) q = face ? y < 2 || side ? '#edf6ff' : '#b8d6ff' : '#5b7cc4';
    if (face && !rim && Math.abs(c) > .6 && (x === Math.round(-s * 1.4) && y > 1 && y < 10 || y === 4 && Math.abs(x + s * 1.4) < 2.6)) q = '#edf6ff';
    im.hex(7 + x, 2 + y, q);
  }
  return done(im, 7, 9);
}
// ---- what a giant does to the ground. Stone and dust only: gold is the hero's and red is a warning
const SLAB = ['#0d0b14', '#262a37', '#3b4252', '#596273', '#868f97', '#b3b8b6'], DUST = ['#2a2c37', '#454a56', '#666e78', '#8b9296'];
/** A paving stone levered out of the floor: a tilted plate with its worn top to the light and its broken edge below. `v` picks the shape, past 3 it leans the other way. It jumps up, hangs and drops back. */
export function heave(v: number, f: number): Fx {
  const W = 38, H = 32, gx = 19, gy = 25, up = [.5, 1, .92, .72, .4, .14][f], c = new Cel(W, H), n = v % 4, flip = v > 3 ? -1 : 1, dn = (1 - up) * 16;
  // top: the walked-on face, seen at a slant. thick: how far down the broken edge goes under it
  const [top, thick] = ([[[[-12, 1], [-5, -7], [9, -15], [6, -5]], 5], [[[-11, -2], [-1, -6], [12, -10], [5, 0]], 4], [[[-8, 0], [-4, -9], [6, -18], [5, -7]], 6], [[[-10, -1], [-4, -5], [8, -11], [7, -3]], 4]] as [[number, number][], number][])[n];
  const T = (x: number, y: number): P => [gx + x * flip, gy + y + dn, 1], [a, b, d, e] = top; c.part(1, SLAB[1], [T(a[0], a[1]), T(e[0], e[1]), T(d[0], d[1]), T(d[0] + 1, d[1] + thick), T(e[0] + 2, e[1] + thick + 9), T(a[0] + 3, a[1] + thick + 9)], 1).on(1, SLAB[2], [T(e[0], e[1]), T(d[0], d[1]), T(d[0] + 1, d[1] + thick), T(e[0] + 2, e[1] + thick + 9)], 1);
  c.part(2, SLAB[3], [T(...a), T(...b), T(...d), T(...e)], 1).on(2, SLAB[4], [T(b[0] - 2, b[1] - 2), T(d[0], d[1] - 2), T(d[0] - 1, d[1] + 3), T(b[0] + 3, b[1] + 3)], 1).rim(2, SLAB[5], 0, -1);
  const put = c.img(), im = new Img(W, H), edge = (x: number) => gy + [0, 1, 0, -1, 0, 1, 1, 0, -1][(x + v * 4) % 9], solid = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && y <= edge(x) && put.d[(y * W + x) * 4 + 3] > 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * W + x) * 4; if (solid(x, y)) im.set(x, y, put.d[q], put.d[q + 1], put.d[q + 2]); else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y + 1) || solid(x, y - 1) || y === edge(x) + 2 && solid(x, y - 2)) im.hex(x, y, SLAB[0]); } return done(im, gx, gy);
}
/** A ring on black water where the Ferryman's pole or keel went. It lies flat, breaks as it widens, and is never a full circle: a closed ring on the floor means a blow. */
export function ripple(v: number, f: number): Fx {
  const W = 71, H = 47, x = 35, y = 23, im = new Img(W, H), R = [5, 11, 16, 20, 23, 25][f], th = [3.4, 3, 2.5, 1.9, 1.4, 1][f], col = ['#f4f8d0', '#c4dc84', '#7fae52', '#7fae52', '#3f6b3a', '#3f6b3a'][f], dark = '#14241b', a0 = v * 2.1 + .4;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const X = i - x, Y = (j - y) / SP, d = Math.hypot(X, Y), a = Math.atan2(Y, X), open = Math.cos((a - a0) * 2) * .5 + .5, w = th * (1.15 - open * (.55 + f * .16)); if (w > .35 && Math.abs(d - R) < w / 2 + .3) im.hex(i, j, col); else if (f < 4 && d < R && d > R - th * 1.6 - 1.5 && w > .5) im.hex(i, j, dark); else if (f < 2 && d < R) im.hex(i, j, '#1f3324'); }
  return done(im, x, y);
}
/** The ground Judgment marks: the Judge's scales, burned into the floor. Its rim burns down like a fuse as its time runs out (frames 0 to 11). Then a blow is turned aside: it flares and flies apart (12 to 15). It lies over the red, because inside it the red does not count. */
export function stay(f: number): Fx {
  const R = 25, W = 71, H = 49, x = 35, y = 24, im = new Img(W, H), gone = f - 12, left = 1 - f / 12, E = JUD[1], B = JUD[3], rr = rng(77), forks = seqN(9).map(i => { const a = (i + .2 + rr() * .6) / 9 * TAU, l = 4 + rr() * 5, b = a + (rr() - .5) * .34; return [Math.cos(a) * (R - 1), Math.sin(a) * (R - 1), Math.cos(b) * (R + l * .55), Math.sin(b) * (R + l * .55), Math.cos(a + (rr() - .5) * .2) * (R + l), Math.sin(a + (rr() - .5) * .2) * (R + l)]; });
  // u, w: the floor seen from straight above, so everything on it is foreshortened alike
  const sd = (u: number, w: number, x0: number, y0: number, x1: number, y1: number) => { const dx = x1 - x0, dy = y1 - y0, t = clamp(((u - x0) * dx + (w - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(u - x0 - dx * t, w - y0 - dy * t); };
  const scales = (u: number, w: number) => Math.min(sd(u, w, 0, -13, 0, 13) - 1.1, sd(u, w, -12, -9, 12, -9) - 1.1, sd(u, w, -6, 14, 6, 14) - 1.3, Math.hypot(u, w + 14) - 2.6, ...[-12, 12].map(c => Math.min(sd(u, w, c, -9, c - 5, 3) - .55, sd(u, w, c, -9, c + 5, 3) - .55, Math.max(Math.hypot(u - c, w - 3) - 5.6, 3 - w)))) ;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let u = i - x, w = (j - y) / SP; const a = Math.atan2(w, u), d = Math.hypot(u, w), k = Math.floor(((a / TAU + 1.25) % 1) * 8), mid = ((k + .5) / 8 - .25) * TAU;
    if (gone > 0) { const q = [0, 3, 6, 8][gone]; u -= Math.cos(mid) * q; w -= Math.sin(mid) * q; const a2 = Math.atan2(w, u); if (Math.floor(((a2 / TAU + 1.25) % 1) * 8) !== k) continue; const d2 = Math.hypot(u, w), th = [0, 9, 5, 2.4][gone]; if (d2 > R || d2 < R - th) continue; im.hex(i, j, [B, JUD[2], E][gone - 1]); continue; }
    if (d > R) { if (forks.some(q => Math.min(sd(u, w, q[0], q[1], q[2], q[3]), sd(u, w, q[2], q[3], q[4], q[5]) + .25) < .8)) im.hex(i, j, gone === 0 ? B : f < 3 ? JUD[2] : E); continue; } const on = scales(u, w) < 0, edge = d > R - 2.6, burns = ((a / TAU + 1.25) % 1) < left, tip = burns && ((a / TAU + 1.25) % 1) > left - .035 && f > 0;
    if (gone === 0) { im.hex(i, j, on || edge ? '#ffffff' : JUD[2]); continue; }
    im.hex(i, j, edge ? (tip ? '#ffffff' : burns ? JUD[2] : '#2b2f6e') : on ? (f < 2 ? '#ffffff' : B) : d > R - 4.2 ? '#0e1028' : d < 15 && f < 2 ? '#2b2f6e' : '#171a3c');
  }
  return done(im, x, y);
}
/** A blow turned aside: a bell of light round you that takes it and splits. Only its edge is drawn, thickest where the light falls, so you are always seen inside. */
export function aegis(f: number): Fx {
  const W = 111, H = 104, x = 55, y = 84, im = new Img(W, H), rx = 27, ry = 52, N = 7, cuts = [0, .13, .3, .46, .61, .74, .89, 1], out = [0, 1.5, 7, 13, 18, 22][f], th = [5.4, 5, 5.6, 4.2, 2.8, 1.4][f], turn = [.0, .02, .1, .2, .3, .4][f];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let n = 0; n < N; n++) {
    if (f === 5 && n % 2) continue; const m = Math.PI * (cuts[n] + cuts[n + 1]) / 2, side = n % 2 ? 1 : -1, mx = Math.cos(m) * rx, my = Math.sin(m) * ry; let X = i - x - Math.cos(m) * out, Y = y - j - Math.sin(m) * out + (f > 2 ? (f - 2) ** 2 : 0);
    /* every splinter turns a little about its own middle */ const t = turn * side, c = Math.cos(t), q = Math.sin(t), ax = X - mx, ay = Y - my; X = mx + ax * c - ay * q; Y = my + ax * q + ay * c; if (Y < 0) continue; const a = Math.atan2(Y / ry, X / rx) / Math.PI; if (a < cuts[n] || a >= cuts[n + 1]) continue;
    const k = Math.hypot(X / rx, Y / ry), deep = (1 - k) * (rx * Math.abs(Math.cos(a * Math.PI)) + (ry * .62) * Math.sin(a * Math.PI)), w = th * (.5 + .5 * Math.max(0, Math.cos((a - .62) * Math.PI))); if (deep < 0 || deep > w) continue;
    im.hex(i, j, f === 0 ? '#ffffff' : f < 3 ? (deep < w * .5 ? '#ffffff' : JUD[2]) : f === 3 ? (deep < w * .4 ? JUD[3] : JUD[2]) : f === 4 ? JUD[2] : JUD[1]); break;
  }
  return done(im, x, y);
}
/** Dust pushed outward along the floor by something very heavy: a rolling wall of clouds that thins into tufts. */
export function dustring(f: number): Fx {
  const W = 156, H = 110, cx = 78, cy = 62, im = new Img(W, H), r = rng(77), R = [18, 31, 42, 50, 56, 60, 63, 65][f], big = [9, 12, 12, 10.5, 8.6, 6.6, 4.6, 2.8][f], N = 26;
  // heavy banks with gaps between them, so it breaks up as it rolls instead of thinning evenly
  const bank = (a: number) => .62 + .38 * Math.sin(a * 3 + .8) * Math.sin(a * 2 - .4), puffs = seqN(N).map(i => { const a = (i + r() * .8) / N * TAU, k = .88 + r() * .24, w = bank(a) + r() * .3; return { x: cx + Math.cos(a) * R * k, y: cy + Math.sin(a) * R * k * SP - f * .8, s: big * w, w }; }).filter(p => p.w > (f - 2) * .15 + .3);
  // one layer at a time, so the clouds melt into a single mass with one outline
  for (const [k, dx, dy, m, last] of [[0, 0, .12, 1, 9], [1, -.04, -.1, .86, 9], [2, -.2, -.34, .58, 5], [3, -.32, -.52, .28, 2]] as number[][]) if (f <= last) for (const p of puffs) { const q = p.s * m, X = p.x + p.s * dx, Y = p.y + p.s * dy; if (q < 1) continue; for (let y = Math.floor(Y - q); y <= Y + q; y++) for (let x = Math.floor(X - q); x <= X + q; x++) if (((x + .5 - X) / q) ** 2 + ((y + .5 - Y) / (q * .74)) ** 2 <= 1 && x >= 0 && y >= 0 && x < W && y < H) im.hex(x, y, DUST[k]); }
  return done(im, cx, cy);
}
const seqN = (n: number) => [...Array(n).keys()];
/** The floor split by a hammer: black gaps with a pale lip where the light catches the edge. It opens in two frames, stays, and is filled in from the ends. */
export function rift(v: number, f: number): Fx {
  const W = 112, H = 74, cx = 56, cy = 37, im = new Img(W, H), r = rng(41 + v * 23), reach = [.5, 1, 1, .72, .42, .2][f], fat = [1.2, 1, 1, .8, .6, .5][f], hole = new Uint8Array(W * H), put = (x: number, y: number) => { x = Math.round(x); y = Math.round(y); if (x > 0 && y > 0 && x < W - 1 && y < H - 1) hole[y * W + x] = 1; };
  const arm = (x: number, y: number, a: number, L: number, w: number, deep: number) => { for (let s = 0; s < L * reach; s++) { if (s % 7 === 0) a += (r() - .5) * 1.15; else r(); x += Math.cos(a); y += Math.sin(a) * SP; const q = w * (1 - s / L) * fat; for (let j = -q; j <= q; j += .5) put(x - Math.sin(a) * j, y + Math.cos(a) * j * SP); if (deep && s > 8 && s % 15 === 9) arm(x, y, a + (r() < .5 ? .9 : -.9), L * .36, w * .55, 0); } };
  const n = 7; for (let i = 0; i < n; i++) arm(cx, cy, i / n * TAU + (r() - .5) * .5 + v, 30 + r() * 22, 1.9, 1); if (f < 4) for (let y = -4; y <= 4; y++) for (let x = -7; x <= 7; x++) if ((x / 7.5) ** 2 + (y / 4.4) ** 2 < .8 + r() * .3) put(cx + x, cy + y);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!hole[y * W + x] && hole[(y - 1) * W + x]) im.hex(x, y, f < 3 ? SLAB[3] : SLAB[2]); for (let i = 0; i < W * H; i++) if (hole[i]) im.hex(i % W, Math.floor(i / W), '#08060d'); return done(im, cx, cy);
}
/** Your third strike splits the floor from under the blade and away from you. `d` is one of 16 headings. White hot for an instant, then it cools to black over nine steps. */
const HOT = ['#08060d', '#6e1f1c', '#b2391a', '#f0762a', '#ffc35c', '#fff3c4', '#ffffff'];
export function cleft(d: number, f: number, m = 1): Fx {
  const L = 88 * m, S = Math.ceil(L + 14) * 2, H = Math.ceil((L + 14) * SP) * 2, im = new Img(S, H), ox = S / 2, oy = H / 2, yaw = d / 16 * TAU, sx = Math.sin(yaw), cz = Math.cos(yaw), r = rng(31 + d);
  // the spine: a few long straight breaks, never a wobble. Side cracks leave at the breaks and point the way the blade went
  const u0 = 17, knot: [number, number][] = [[u0, 0]]; for (let i = 1, g = r() < .5 ? 1 : -1; i <= 6; i++, g = -g) knot.push([u0 + (L - u0) * i / 6 + (i < 6 ? (r() - .5) * 5 : 0), i < 6 ? g * (2.2 + r() * 2.6) : 0]);
  type Arm = { a: [number, number]; b: [number, number]; w0: number; w1: number; at: number }; const arms: Arm[] = [], prof = (u: number) => { const q = (u - u0) / (L - u0); return (q < .2 ? .3 + q / .2 * .7 : Math.pow(1 - (q - .2) / .8, .75)) * 6.6 * Math.sqrt(m); };
  for (let i = 0; i < 6; i++) arms.push({ a: knot[i], b: knot[i + 1], w0: prof(knot[i][0]), w1: prof(knot[i + 1][0]), at: knot[i][0] / L });
  const reach = [.7, 1, 1, 1, 1, 1, 1, .62, .3][f]; for (let i = 1; i < 6; i++) for (const g of i < 5 ? [-1, 1] : [i % 2 ? 1 : -1]) { const l = [0, 24, 20, 15, 11, 7][i] * m * (.7 + r() * .55) * reach, a = g * (.72 + r() * .45), e: [number, number] = [knot[i][0] + Math.cos(a) * l * .55, knot[i][1] + Math.sin(a) * l * .55], b = a - g * .38; arms.push({ a: knot[i], b: e, w0: 1.7, w1: 1, at: .5 }, { a: e, b: [e[0] + Math.cos(b) * l * .5, e[1] + Math.sin(b) * l * .5], w0: 1, w1: .3, at: .5 }); }
  // how wide it gapes, how thick the glowing lip is, and what each depth looks like, from the rim inward
  const fat = [1, 1.15, 1.05, 1, 1, .95, .9, .7, .5][f], lip = [0, 1.8, 1.3, 1, .8, 0, 0, 0, 0][f], C = [[3, 4, 6, 6], [2, 4, 5, 6], [2, 3, 4, 5], [1, 2, 3, 4], [1, 0, 2, 3], [0, 0, 1, 2], [0, 0, 0, 1], [0, 0, 0, 0], [0, 0, 0, 0]][f];
  if (!f) {
    const c = new Cel(S, H), at = (u: number, w: number): P => [ox + u * sx + w * cz, oy + (u * cz - w * sx) * SP, 1], q = m;
    const spear = (col: string, k: number, len: number) => { const t = 24 * q, w = 12 * q * k; c.part(1, col, [at(t - 14 * q * k, 0), at(t - 3 * q, -w * .62), at(t + 7 * q, -w), at(t + 20 * q, -w * .5), at(lerp(t, L, len), 0), at(t + 20 * q, w * .5), at(t + 7 * q, w), at(t - 3 * q, w * .62)], 1); };
    const barb = (col: string, k: number) => { for (const [u, l, w] of [[27, 27, 4.4], [43, 17, 3.2]]) for (const g of [-1, 1]) c.part(1, col, [at((u - w * k) * q, 0), at((u + l * .72 * k) * q, g * l * .8 * k * q), at((u + w * 1.5 * k) * q, 0)], 1); };
    barb(HOT[3], 1); spear(HOT[3], 1.3, 1.06); barb(HOT[4], .84); spear(HOT[4], 1, .98); barb(HOT[6], .55); spear(HOT[6], .66, .86); return done(c.img(), ox, oy);
  }
  const Z = new Int8Array(S * H).fill(-1); for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const X = x + .5 - ox, Y = (y + .5 - oy) / SP, u = X * sx + Y * cz, w = X * cz - Y * sx; let best = -1; if (u < u0 - 8 || u > L + 6) continue;
    for (const s of arms) { const vx = s.b[0] - s.a[0], vy = s.b[1] - s.a[1], l2 = vx * vx + vy * vy; if (l2 < .5) continue; const t = clamp(((u - s.a[0]) * vx + (w - s.a[1]) * vy) / l2), dx = u - s.a[0] - vx * t, dy = w - s.a[1] - vy * t, D = Math.hypot(dx, dy) * lerp(1, SP / Math.max(SP, Math.hypot((dx * sx + dy * cz), (dx * cz - dy * sx) * SP) / (Math.hypot(dx, dy) || 1)), .35), hw = Math.max(.72, lerp(s.w0, s.w1, t) * fat); if (D < hw + lip) best = Math.max(best, D > hw ? 0 : D > hw * .66 ? 1 : D > hw * .34 ? 2 : 3); }
    if (best >= 0) Z[y * S + x] = best;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) { const k = Z[y * S + x]; if (k >= 0) im.hex(x, y, HOT[C[k]]); else if (f > 3 && y > 0 && Z[(y - 1) * S + x] >= 0) im.hex(x, y, f < 6 ? SLAB[3] : SLAB[2]); }
  return done(im, ox, oy);
}
/** Shards of fire thrown up out of the split: one tall blade and its splinters, all with hollow flanks. Up at once, then they thin from the foot and break. `v` 0 to 2 lean left, none, right; past 2 the tall ones. */
export function spike(v: number, f: number): Fx {
  const tall = v > 2, k = tall ? 1.42 : 1, W = 78, H = 74, x = 39, y = 68, c = new Cel(W, H), lean = (v % 3 - 1) * .3, grow = [.7, 1, 1.05, 1.02, .98, .95][f], thin = [1.15, 1, .74, .5, .32, .2][f], foot = [0, 0, .05, .24, .5, .74][f];
  // where it stands, how tall, how wide, how far its tip leans
  const S: [number, number, number, number][] = [[-7, 21, 3.4, -.42], [8, 17, 3, .5], [3, 28, 3.6, .2], [0, 37, 4.6, 0]];
  const shard = (col: string, [bx, h0, w0, l0]: [number, number, number, number], len: number, fat: number) => { const h = h0 * k * grow, w = w0 * Math.sqrt(k) * thin * fat, X = x + bx * Math.sqrt(k), at = (t: number, g: number): P => [X + (l0 + lean) * h * t + g, y - h * t, 1], a = Math.min(foot, len - .1), mid = lerp(a, len, .3); c.part(1, col, [at(a, -w), at(mid, -w * .5), at(len, 0), at(mid, w * .5), at(a, w)], 1); };
  const R = [[EMB[2], EMB[3], '#ffffff'], [EMB[2], EMB[3], '#ffffff'], [EMB[1], EMB[2], EMB[3]], [EMB[1], EMB[2], EMB[3]], [EMB[1], EMB[2], ''], [EMB[0], EMB[1], '']][f];
  for (const s of S) { shard(R[0], s, 1, 1.35); shard(R[1], s, .86, .86); if (R[2]) shard(R[2], s, .64, .46); }
  return done(c.img(), x, y);
}
const GORE = ['#2a0710', '#5a0f1e', '#a81f33', '#ef6a62', '#ffd0c0', '#ffffff'];
/** A blow that got through to you. The long shard points back at whoever struck it, the splinters leave on the other side. `o` is one of 16 headings on the screen, clockwise from the right. */
export function wound(o: number, f: number): Fx {
  const S = 121, m = 60, c = new Cel(S, S), a = o / 16 * TAU, r = rng(5 + o), at = (g: number, k: number): P => [m + Math.cos(a + g) * k, m + Math.sin(a + g) * k * .86, 1];
  const shard = (col: string, g: number, k0: number, k1: number, w: number) => { const n: P = [-Math.sin(a + g), Math.cos(a + g) * .86, 1], q = (k: number, h: number): P => { const [x, y] = at(g, k); return [x + n[0] * h, y + n[1] * h, 1]; }, mid = lerp(k0, k1, .22); c.part(1, col, [q(k0, -w * .3), q(mid, -w), q(k1, 0), q(mid, w), q(k0, w * .3)], 1); };
  const tail = [[-9, 56, 7], [-7, 44, 5], [-4, 26, 3], [0, 0, 0]][f], out = [[6, 34, 2.7], [14, 46, 2.4], [28, 52, 1.8], [42, 57, 1.2]][f], bar = [17, 12, 0, 0][f], fan = [-.62, -.2, .24, .7].map(g => [Math.PI + g + (r() - .5) * .14, .72 + r() * .34] as const);
  const C = f < 1 ? [GORE[2], GORE[3], GORE[5]] : f < 2 ? [GORE[2], GORE[3], GORE[4]] : [GORE[1], GORE[2], GORE[3]];
  for (const [i, k, w] of [[0, 1, 1.5], [1, .86, .95], [2, .68, .48]] as const) { for (const [g, l] of fan) shard(C[i], g, out[0], out[0] + (out[1] - out[0]) * l * k, out[2] * w); if (bar) for (const g of [-1, 1]) shard(C[i], g * Math.PI / 2, 0, bar * k, 4.2 * w); if (tail[1]) shard(C[i], 0, tail[0] * k, tail[1] * k, tail[2] * w); }
  return done(c.img(), m, m);
}
/** Thorns that close in from the edge of the screen on the side you were hit from. `side` 0 top, 1 right, 2 bottom, 3 left. `v` is the shape, `l` how far it has grown. */
export function thorn(side: number, v: number, l: number): Fx {
  const h = THORN[l], w = 9 + l * 1.1, lean = [-.3, .12, .42][v] * h * .5, S = 48, c = new Cel(S, S), m = S / 2;
  const P0 = (x: number, y: number): P => side === 0 ? [m + x, y, 1] : side === 2 ? [m + x, S - y, 1] : side === 3 ? [y, m + x, 1] : [S - y, m + x, 1], body = (col: string, k: number, q: number, dx = 0) => c.part(1, col, [P0(-w * q + dx, -1), P0(-w * q * .46 + lean * .1 + dx, h * k * .24), P0(lean * .36 - 1.6 * q + dx, h * k * .6), P0(lean + dx, h * k), P0(lean * .36 + 2 * q + dx, h * k * .56), P0(w * q * .5 + lean * .1 + dx, h * k * .2), P0(w * q + dx, -1)], 1);
  body(GORE[2], 1, 1); body(GORE[1], .9, .8, 1); body(GORE[0], .72, .62, 1); return done(c.img(), side === 1 ? S : side === 3 ? 0 : m, side === 0 ? 0 : side === 2 ? S : m);
}
/** The first instant of a stone hammer on a stone floor: a hard white clap, close to the ground, gone in three frames. */
export function clap(f: number): Fx {
  const W = 96, H = 66, cx = 48, cy = 36, c = new Cel(W, H), r = rng(9), n = 13, out = [30, 42, 45][f], inn = [13, 17, 0][f]; const star = (R: number, q: number): P[] => seqN(n * 2).map(i => { const a = i / (n * 2) * TAU + .12, k = i % 2 ? q : R * (.7 + r() * .42); return [cx + Math.cos(a) * k, cy + Math.sin(a) * k * SP, 1]; });
  if (f < 2) c.part(1, '#868f97', star(out, inn), 1).part(2, '#d3d8d6', star(out * .74, inn * .8), 1).part(3, '#ffffff', star(out * .44, inn * .6), 1); else for (let i = 0; i < n; i++) { const a = i / n * TAU + .12 + r() * .1, k = out * (.8 + r() * .24), l = 5 + r() * 6; c.part(1, '#868f97', [[cx + Math.cos(a) * k, cy + Math.sin(a) * k * SP, 1], [cx + Math.cos(a + .05) * (k - l * .5), cy + Math.sin(a + .05) * (k - l * .5) * SP, 1], [cx + Math.cos(a) * (k - l), cy + Math.sin(a) * (k - l) * SP, 1], [cx + Math.cos(a - .05) * (k - l * .5), cy + Math.sin(a - .05) * (k - l * .5) * SP, 1]], 1); }
  return done(c.img(), cx, cy);
}
const WINE = PATRONS.martyr.ramp;
/** Red Communion: blood that waits for a dash. It stands up from its pool as one heavy drop, so it reads as something to take: what lies flat and red with a rim is what hurts. It breathes in six frames, and `v` 1 and 2 are the last seconds, when it sinks back. */
export function drop(v: number, f: number): Fx {
  const W = 25, H = 36, x = 12.5, y = 29, c = new Cel(W, H), b = Math.sin(f / 6 * TAU), h = [19 + b * 1.2, 13 + b * .8, 7.5 + b * .4][v], w = [5.6 - b * .35, 4.8 - b * .25, 3.9][v], low = y + 1.5 - (v < 2 ? 1 + b * .7 : 0);
  // a round belly and hollow shoulders up to a point; `g` is how much fatter, for the outline
  const body = (g: number): P[] => { const q = w + g, m = low - w; return [[x, m + q], [x - q * .74, m + q * .68], [x - q, m], [x - q * .66, m - (h - w) * .34], [x - .4 - g * .35, m - (h - w) * .72], [x + .3, m - (h - w) - g * 1.2, 1], [x + .9 + g * .35, m - (h - w) * .68], [x + q * .7, m - (h - w) * .3], [x + q, m], [x + q * .74, m + q * .68]]; }, m = low - w;
  c.part(1, '#1c050b', body(1.3)); c.part(2, WINE[2], body(0)); c.on(2, WINE[1], [[x + w * .3, m - h * .4], [x + w + 2, m - w], [x + w + 2, low + 2], [x - w * .8, low + 2], [x - w * .1, m + w * .55], [x + w * .5, m]]); if (v < 2) c.on(2, WINE[3], [[x - w * .15, m - w * .9], [x - w * .75, m - w * .2], [x - w * .62, m + w * .42], [x - w * .2, m - w * .1]]);
  const gx = Math.round(x - w * .5), gy = Math.round(m - w * .25); if (v < 2) c.dot('#ffffff', [gx, gy], [gx, gy + 1]); else c.dot(WINE[3], [gx, gy], [gx, gy + 1]);
  return done(c.img(), x | 0, y);
}
/** The pool under it: nearly black, without an edge of light, or it would be a warning. */
export function pool(v: number, f: number): Fx {
  const W = 53, H = 31, x = 26, y = 15, c = new Cel(W, H), k = [1, .88, .7, .46][f], S = ([[[0, 0, 12, 6.4], [-9, 2, 7, 3.6], [8, -2, 7.5, 3.8], [5, 4, 5, 2.4], [-19, -1, 2.6, 1.4], [17, 5, 2, 1.1]], [[0, 0, 11, 6], [9, 2, 7.5, 3.8], [-7, -2.5, 7, 3.4], [-6, 4, 4.5, 2.2], [19, -2, 2.4, 1.3], [-16, 5, 2.4, 1.2]], [[0, 0, 11.5, 6.6], [-8, -1, 8, 4], [6, 3.5, 7, 3.2], [9, -3, 5, 2.4], [-18, 4, 2.2, 1.2], [18, 1, 2.8, 1.5]]] as number[][][])[v];
  const lay = (tag: number, col: string, g: number) => S.forEach(([a, b, p, q]) => { if (p * k + g > 1.2) c.disc(tag, col, x + a * k, y + b * k, p * k + g, q * k + g * .7); });
  lay(1, '#1c050b', 1); lay(2, '#470c18', 0); if (f < 3) c.on(2, '#7c1424', [[x - 10 * k, y - .5], [x - 5 * k, y - 4.2 * k], [x + 4 * k, y - 4.6 * k], [x + 1 * k, y - 2.6 * k], [x - 5 * k, y - 1.6 * k]]);
  return done(c.img(), x, y);
}
/** One of the Martyr's seven swords, driven up out of the floor to its guard, then drawn back down. `v` leans it left, not at all, right. White hot while it cuts. */
export function sword(v: number, f: number): Fx {
  const W = 49, H = 66, gx = 24.5, gy = 60, c = new Cel(W, H), up = [.62, 1.1, 1.02, 1, .98, .66, .26][f], a = (v - 1) * .2, sn = Math.sin(a), cs = Math.cos(a), L = 45, off = (up - 1) * L, at = (t: number, w: number): P => [gx + sn * (t + off) + cs * w, gy - cs * (t + off) + sn * w, 1];
  const [rim, dark, lit, core] = [['#ef6a62', '#ffd0c0', '#ffffff', ''], ['#c0283a', '#ffd0c0', '#ffffff', ''], ['#7c1424', '#ef6a62', '#ffffff', '#c0283a'], ['#3d0a14', '#c98a86', '#f4ddd2', '#a81f33'], ['#3d0a14', '#a06a6c', '#d8bdb6', '#7c1424'], ['#3d0a14', '#7c4a50', '#a98a8a', '#5a0f1e'], ['#3d0a14', '#7c4a50', '#a98a8a', '']][f];
  const blade = (g: number, side = 0): P[] => { const l = side > 0 ? 0 : -1, r = side < 0 ? 0 : 1; return [at(4, (3.2 + g) * l), at(L * .78, (2.5 + g) * l), at(L + g * 2.4, 0), at(L * .78, (2.5 + g) * r), at(4, (3.2 + g) * r)]; };
  c.part(1, rim, blade(1.2)).part(2, dark, blade(0)).on(2, lit, blade(.2, -1), 1); if (core) c.line(core, [[at(8, 0)[0], at(8, 0)[1]], [at(L * .62, 0)[0], at(L * .62, 0)[1]]]);
  const G = f < 2 ? ['#80501b', '#fff0ae', '#ffffff'] : ['#4d2a14', '#bd842a', '#fff0ae']; c.part(3, G[0], [at(1, -9), at(6.4, -9), at(6.4, 9), at(1, 9)], 1).part(4, G[1], [at(2.2, -7.8), at(5.2, -7.8), at(5.2, 7.8), at(2.2, 7.8)], 1).line(G[2], [[at(5, -7)[0], at(5, -7)[1]], [at(5, 3)[0], at(5, 3)[1]]]).part(5, G[0], [at(-6, -2.2), at(1, -2.2), at(1, 2.2), at(-6, 2.2)], 1);
  /* the floor hides what has not come up yet, along a broken edge */
  const im = c.img(); for (let q = 0; q < W; q++) { const e = gy + [0, 1, 0, -1, 0, 0, 1][(q + v * 3) % 7]; for (let p = Math.max(0, e); p < H; p++) im.d[(p * W + q) * 4 + 3] = 0; } return done(im, gx | 0, gy);
}
