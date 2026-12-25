// What two of the Librams leave in the air: the five swords, and the lily that opens round you. The Pillar is all straight light and is drawn by src/slice/librams.ts.
import { Cel, type P } from '../cel.ts'; import type { Fx } from '../fx.ts'; import type { Img } from '../png.ts';
const done = (col: Img, ox: number, oy: number): Fx => ({ col, ox, oy }), SP = .62, TAU = Math.PI * 2;
/** From the edge of the light to its heart: Judgement as it always was, and as it is on a path. */
export const LIGHT = [['#2c2560', '#5b6fd0', '#a9c8ff', '#eaf3ff', '#ffffff'], ['#5c3312', '#bd842a', '#eabd4f', '#fff0ae', '#fffdf2']];
const HILT = ['#4d2a14', '#bd842a', '#fff0ae'];
/** One of the five. It drops, bites, stands and breaks. `v` leans it: the row should look thrown, not planted. */
export function edict(k: number, v: number, f: number): Fx {
  const L = LIGHT[k], W = 46, H = 108, gx = 23, gy = 98, c = new Cel(W, H), a = [-.13, .02, .15][v], up = [34, 0, 0, 0, 0, 0][f], len = 43, sn = Math.sin(a), cs = Math.cos(a), hot = f < 2;
  /** `t` up the sword from the floor, `w` to its right. */ const at = (t: number, w: number): P => [gx + sn * (t + up) + cs * w, gy - cs * (t + up) + sn * w, 1];
  if (f === 0) for (const [w, h, n] of [[0, 62, 2.4], [-5, 40, 1], [5, 48, 1]]) c.part(1, w ? L[1] : L[2], [at(28, w - n), at(28, w + n), at(28 + h, w)], 1);
  if (f === 1) { /* where it bites */ for (const [dx, h] of [[-15, 8], [-9, 17], [9, 15], [15, 7]]) c.part(2, Math.abs(dx) > 10 ? L[1] : L[2], [[gx + dx * .4 - 1.6, gy + 1, 1], [gx + dx, gy - h, 1], [gx + dx * .4 + 1.6, gy + 1, 1]], 1); c.part(3, L[3], [[gx - 13, gy, 1], [gx, gy - 4, 1], [gx + 13, gy, 1], [gx, gy + 4, 1]], 1); c.part(3, L[4], [[gx - 7, gy, 1], [gx, gy - 2.4, 1], [gx + 7, gy, 1], [gx, gy + 2.4, 1]], 1); }
  if (f > 1 && f < 5) { /* the stone it stands in */ c.part(2, '#1a1318', [[gx - 8, gy + 1.6, 1], [gx - 4, gy - 1.6], [gx + 4, gy - 1.6], [gx + 8, gy + 1.6, 1], [gx, gy + 3.6]], 3); c.part(3, L[f === 2 ? 2 : 1], [[gx - 4, gy + .4, 1], [gx, gy - 1.4, 1], [gx + 4, gy + .4, 1], [gx, gy + 1.8, 1]], 1); }
  if (f < 4) {
    const w0 = 4.2, w1 = 3.1, E = hot ? L[3] : L[1], M = hot ? L[4] : L[3], D = hot ? L[3] : f === 2 ? L[2] : L[2];
    c.part(10, hot ? L[2] : L[0], [at(-1, 0), at(9, -w1 - 1.2), at(len, -w0 - 1.2), at(len, w0 + 1.2), at(9, w1 + 1.2)], 1); c.part(11, E, [at(0, 0), at(9, -w1), at(len, -w0), at(len, w0), at(9, w1)], 1); c.on(11, M, [at(0, 0), at(9, -w1), at(len, -w0), at(len, 0)], 1); c.on(11, D, [at(8, -.7), at(len, -.7), at(len, 1.6), at(8, 1.4)], 1);
    const G = hot ? [L[2], L[4], L[4]] : HILT; c.part(12, G[0], [at(len - 1.4, -10.6), at(len + 5, -12), at(len + 5, 12), at(len - 1.4, 10.6)], 1); c.part(13, G[1], [at(len, -9.4), at(len + 3.8, -10.4), at(len + 3.8, 10.4), at(len, 9.4)], 1); c.on(13, G[2], [at(len + 2.4, -10.4), at(len + 3.8, -10.4), at(len + 3.8, 4), at(len + 2.4, 4)], 1);
    c.part(14, G[0], [at(len + 4, -2.6), at(len + 14, -2.4), at(len + 14, 2.4), at(len + 4, 2.6)], 1); c.part(15, hot ? L[4] : '#6d4a2a', [at(len + 5, -1.4), at(len + 13, -1.3), at(len + 13, 1.3), at(len + 5, 1.4)], 1); const [px, py] = at(len + 16, 0); c.disc(16, G[0], px, py, 3.4); c.disc(17, G[1], px, py, 2.3); c.dot(G[2], [Math.round(px - 1), Math.round(py - 1)]);
  } else { /* it breaks upward, piece by piece */ for (const [t0, t1, w, d] of f === 4 ? [[6, 15, 3, -2], [18, 28, 3.6, 3], [31, 40, 4, -3], [44, 50, 9, 1]] : [[14, 19, 1.6, -5], [28, 34, 2, 6], [43, 48, 2, -6], [54, 58, 1.6, 4]]) { c.part(10, L[1], [at(t0, d - w), at(t0 + 3, d + w), at(t1, d + w), at(t1 - 3, d - w)], 1); c.part(11, f === 4 ? L[3] : L[2], [at(t0 + 1, d - w + 1), at(t0 + 3, d + w - 1.4), at(t1 - 1, d + w - 1.4), at(t1 - 3, d - w + 1)], 1); } }
  return done(c.clean().img(), gx, gy);
}
/** How many sides a petal is painted from. */
export const SIDES = 12;
/** A petal of the lily, seen from one of twelve sides, standing on its foot. It opens outward, lies down and thins away. */
export function petal(k: number, d: number, f: number): Fx {
  const L = LIGHT[k], W = 88, H = 84, gx = 44, gy = 56, c = new Cel(W, H), a = d / SIDES * TAU, up = [1.36, 1.02, .6, .22, .06, .04][f], bend = [.1, .5, .75, .55, .2, .1][f], len = [25, 33, 37, 38, 38, 38][f], wide = [4.6, 7, 8.2, 8, 4.6, 1.7][f];
  /* its spine: out along the floor and up, bending over toward the tip */ const N = 12, sp: [number, number][] = [[0, 0]]; for (let i = 0; i < N; i++) { const th = up - bend * (i / N); const [h, v] = sp[i]; sp.push([h + Math.cos(th) * len / N, Math.max(0, v + Math.sin(th) * len / N)]); }
  const at = (i: number, w: number): P => { const [h, v] = sp[i]; return [gx + Math.sin(a) * h + Math.cos(a) * w, gy + Math.cos(a) * h * SP - Math.sin(a) * w * SP - v, 1]; }, W0 = (u: number) => wide * Math.sin(Math.PI * Math.pow(u, .72)) * (1 - u * .12);
  const leaf = (l: number, r: number, i0 = 0, i1 = N): P[] => { const o: P[] = []; for (let i = i0; i <= i1; i++) o.push(at(i, W0(i / N) * l)); for (let i = i1; i >= i0; i--) o.push(at(i, W0(i / N) * r)); return o; };
  /* the side of it that faces up and left is in the light */ const flip = Math.cos(a) - Math.sin(a) * .4 < 0, hot = f < 2, body = [L[3], L[3], L[2], L[2], L[1], L[1]][f], lit = [L[4], L[4], L[3], L[3], L[2], L[2]][f], edge = [L[2], L[1], L[1], L[1], L[0], L[0]][f];
  const i0 = [0, 0, 0, 0, 2, 5][f]; c.part(1, edge, leaf(-1.24, 1.24, i0), 1).part(2, body, leaf(-1, 1, i0), 1); if (f < 5) c.on(2, lit, flip ? leaf(0, 1.2, i0) : leaf(-1.2, 0, i0), 1);
  if (f < 4) { const q = Array.from({ length: N - 3 }, (_, i) => { const v = at(i + 1, 0); return [v[0], v[1]] as [number, number]; }); c.line(hot ? L[4] : f === 2 ? L[4] : L[3], q, 1, [2]); }
  return done(c.clean().img(), gx, gy);
}
