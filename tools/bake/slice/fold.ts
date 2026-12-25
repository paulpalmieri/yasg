// What the Shepherd leaves on the screen: his crook with its lantern, the stakes of the Fold, and the lambs of light that run when the flock is on its way.
import { Cel, type P } from '../cel.ts'; import type { Fx } from '../fx.ts'; import type { Img } from '../png.ts';
const done = (col: Img, ox: number, oy: number): Fx => ({ col, ox, oy });
const INK = '#120a0c', WOOD = ['#2a1712', '#4c2c1c', '#7a4c2c', '#b07c48'], IRON = ['#1c1b26', '#3c3e4c', '#6f7382', '#b4b7c0'], WOOL = ['#6d5a4a', '#b39c7c', '#e6d7b4', '#fff8e4'];
/** Candlelight: from what it leaves on wood to the heart of the flame. */
export const LAMP = ['#4a240e', '#9a5418', '#ec9a34', '#ffd27a', '#fff6da'];
const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];
/** The hook, from the shaft over the top and curling in again. */
const HOOK: [number, number][] = [[22, 34], [21, 28], [20.6, 22], [21.6, 16], [25, 11.4], [30, 9.6], [35, 11], [38.4, 15], [38.8, 20], [36.4, 24], [33, 25]];
const thick = (c: Cel, tag: number, col: string, L: [number, number][], w: (u: number) => number) => { for (let k = 0; k + 1 < L.length; k++) { const [ax, ay] = L[k], [bx, by] = L[k + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2); for (let i = 0; i <= n; i++) { const u = i / n; c.disc(tag, col, ax + (bx - ax) * u, ay + (by - ay) * u, w((k + u) / (L.length - 1))); } } };
/** The lantern, hanging from (x, y), `s` pixels to the side. lit: 0 nearly out, 1 low, 2 and 3 burning. */
function lantern(c: Cel, x: number, y: number, s: number, lit: number) {
  const X = Math.round(x + s), Y = y + 5; c.line(INK, [[x, y], [X, Y - 1]]); c.line(IRON[2], [[x, y + 1], [X, Y - 1]]);
  c.part(20, INK, [[X - 6, Y + 4, 1], [X - 2, Y - 1, 1], [X + 3, Y - 1, 1], [X + 7, Y + 4, 1], [X + 7, Y + 17, 1], [X - 6, Y + 17, 1]], 1); c.part(21, IRON[1], [[X - 5, Y + 4, 1], [X - 1, Y, 1], [X + 2, Y, 1], [X + 6, Y + 4, 1]], 1); c.on(21, IRON[2], [[X - 5, Y + 4, 1], [X - 1, Y, 1], [X, Y, 1], [X - 2, Y + 4, 1]], 1);
  const g = [LAMP[0], LAMP[1], LAMP[2], LAMP[2]][lit]; c.part(22, g, box(X - 4, Y + 5, X + 5, Y + 14), 1); if (lit) c.on(22, [LAMP[0], LAMP[2], LAMP[3], LAMP[3]][lit], box(X - 2, Y + 6, X + 3, Y + 14), 1);
  /* the flame */ const F = lit === 3 ? [[X, Y + 6], [X, Y + 7], [X + 1, Y + 8]] : [[X + 1, Y + 6], [X, Y + 7], [X, Y + 8]]; if (lit > 1) { c.part(23, LAMP[4], box(X - 1, Y + 8, X + 2, Y + 13), 1); c.dot(LAMP[4], ...F as [number, number][]); } else if (lit) c.part(23, LAMP[3], box(X, Y + 10, X + 1, Y + 13), 1); else c.dot(LAMP[2], [X, Y + 12]);
  /* the bars and the foot */ for (const q of [-5, 5]) c.part(24, IRON[1], box(X + q, Y + 4, X + q + 1, Y + 15), 1); c.part(25, IRON[1], box(X - 5, Y + 14, X + 6, Y + 16), 1); c.part(25, IRON[2], box(X - 5, Y + 14, X + 1, Y + 15), 1);
}
/** His crook. Frames: falling, striking, burning twice, the lantern swung left and right, guttering twice, pulled out, and only its light left. */
export function crook(f: number): Fx {
  const W = 56, H = 104, c = new Cel(W, H), dy = 14, y = 92, L = HOOK.map(([a, b]) => [a, b + dy] as [number, number]);
  if (f === 9) { for (const [a, b, h] of [[22, 80, 7], [22, 60, 9], [21, 40, 7], [27, 26, 4], [37, 32, 5]]) { c.part(1, LAMP[2], [[a, b - h, 1], [a + 2, b, 1], [a, b + h * .8, 1], [a - 2, b, 1]], 1); c.line(LAMP[4], [[a, b - h + 2], [a, b]]); } return done(c.img(), 22, y); }
  if (f === 0 || f === 8) for (const [dx, a, b, w] of f ? [[0, 40, 96, 2.4], [-5, 60, 92, 1], [6, 64, 94, 1]] : [[0, 0, 34, 3], [-6, 10, 40, 1.1], [15, 2, 26, 1.3]]) c.part(9, dx ? LAMP[2] : LAMP[3], f ? [[22 + dx - w, a, 1], [22 + dx + w, a, 1], [22 + dx, b, 1]] : [[22 + dx, a, 1], [22 + dx + w, b, 1], [22 + dx - w, b, 1]], 1);
  if (f === 1) for (const [dx, h] of [[-13, 7], [-8, 15], [8, 14], [13, 8]]) c.part(9, LAMP[Math.abs(dx) > 9 ? 2 : 3], [[22 + dx * .35 - 1.4, y + 1, 1], [22 + dx, y - h, 1], [22 + dx * .35 + 1.6, y + 1, 1]], 1);
  /* the shaft: a peeled branch, a little crooked, iron at the foot */ const shaft: [number, number][] = [[22, 34 + dy], [22.6, 46 + dy], [21.8, 60 + dy], [22.2, 72 + dy], [22, y]]; thick(c, 1, INK, shaft, u => (u > .93 ? 2 : 3)); thick(c, 1, INK, L, u => 3.4 - u * .7);
  thick(c, 2, WOOD[2], shaft, () => 1.9); thick(c, 3, WOOD[2], L, u => 2.3 - u * .6); c.rim(2, WOOD[0], 1, 0, [1]); c.rim(3, WOOD[0], 0, 1, [1]); c.rim(2, WOOD[3], -1, 0, [1]); c.rim(3, WOOD[3], 0, -1, [1]); for (const q of [52, 64, 77]) c.dot(WOOD[1], [21, q], [22, q], [22, q + 1]);
  c.part(4, INK, [[18.6, y - 13, 1], [25.6, y - 13, 1], [24, y, 1], [22, y + 3, 1], [20, y, 1]], 1); c.part(5, IRON[2], [[19.8, y - 12, 1], [22, y - 12, 1], [22, y + 1, 1], [20.6, y - 1, 1]], 1); c.part(5, IRON[1], [[22, y - 12, 1], [24.4, y - 12, 1], [23, y, 1], [22, y + 1, 1]], 1);
  if (f && f < 8) { c.part(10, '#1a1318', [[14, y + 2, 1], [18, y - 2], [22, y - 3], [27, y - 1.6], [31, y + 2, 1], [22, y + 4]], 3); c.part(11, '#2c2028', [[17, y - .6], [21, y - 2.2], [24, y - 1.4], [20, y + .6]], 3); }
  /* a strip of fleece tied under the hook, one end hanging */ c.part(6, INK, [[17.6, 48, 1], [26.4, 47, 1], [26.6, 54, 1], [21, 55, 1], [19.4, 66], [16, 64, 1], [17.4, 55, 1]], 3); c.part(7, WOOL[2], [[18.6, 49, 1], [25.4, 48, 1], [25.6, 53, 1], [18.8, 54, 1]], 1); c.on(7, WOOL[3], box(18, 48, 21.6, 51), 1); c.on(7, WOOL[1], box(24, 47, 27, 55), 1); c.line(WOOL[1], [[19, 51], [25, 50]]); c.part(8, WOOL[2], [[18.8, 54, 1], [20.4, 54, 1], [18.6, 64, 1], [17, 63, 1]], 1);
  if (f === 1) { c.on([2, 3, 5, 7, 8], LAMP[4], box(0, 0, W, H), 1); } lantern(c, 33, 25 + dy, f === 4 ? -4 : f === 5 ? 4 : 0, f === 6 ? 0 : f === 7 ? 1 : f === 3 ? 3 : 2);
  return done(c.img(), 22, y);
}
/** A stake of the Fold, cut to a point. Low ones stand in front, so that whoever is held is seen. Frames: breaking through, standing, going under. */
export function stake(kind: number, f: number): Fx {
  const W = 17, H = 40, c = new Cel(W, H), x = 8, y = 34, full = kind > 1 ? 15 : 27, h = f === 1 ? full : f === 0 ? full * .62 : full * .4, lean = kind % 2 ? 1.6 : -1.2, t = y - h;
  if (f === 0) for (const [dx, k] of [[-5, 9], [5, 11], [-2, 14]]) c.part(9, WOOD[1], [[x + dx * .5 - 1.4, y, 1], [x + dx, y - k, 1], [x + dx * .5 + 1.4, y, 1]], 1);
  c.part(1, INK, [[x + lean, t - 1.6, 1], [x + lean * .8 + 4, t + 7, 1], [x + 4, y + 1.4, 1], [x - 4, y + 1.4, 1], [x + lean * .8 - 4, t + 7, 1]], 1); c.part(2, WOOD[2], [[x + lean, t, 1], [x + lean * .8 + .4, t + 6, 1], [x + .4, y, 1], [x - 2.9, y, 1], [x + lean * .8 - 2.9, t + 7, 1]], 1); c.part(3, WOOD[1], [[x + lean, t, 1], [x + lean * .8 + 2.9, t + 7, 1], [x + 2.9, y, 1], [x + .4, y, 1], [x + lean * .8 + .4, t + 6, 1]], 1);
  /* the cut is pale and catches the lantern */ c.on(2, WOOL[2], [[x + lean, t - 1, 1], [x + lean * .8 + 1, t + 6, 1], [x + lean * .8 - 4, t + 7, 1]], 1); c.on(3, WOOL[1], [[x + lean, t - 1, 1], [x + lean * .8 + 4, t + 7, 1], [x + lean * .8, t + 6, 1]], 1); if (h > 14) c.line(WOOD[3], [[x - 2, t + 10], [x - 2, y - 4]]); if (h > 20) c.dot(WOOD[0], [x, t + 14], [x + 1, t + 14], [x - 1, t + 19]);
  /* the earth it stands in */ c.part(4, '#1a1318', [[x - 6, y + 1, 1], [x - 3, y - 1.4], [x + 3, y - 1.4], [x + 6, y + 1, 1], [x, y + 3]], 3); return done(c.img(), x, y);
}
/** A lamb of light at a gallop. view: 0 to the right, 1 to the left, 2 towards you, 3 away. */
export function lamb(view: number, f: number): Fx {
  const W = 27, H = 24, c = new Cel(W, H), side = view < 2, y = 20, hop = [0, 2, 3, 1][f], b = y - 8 - hop, m = view === 1 ? -1 : 1, X = (v: number) => 13 + v * m, D = LAMP[1], leg = (x0: number, x1: number, q: number) => c.line(D, [[Math.round(x0), Math.round(b + 3)], [Math.round(x1), Math.round(y - q)]], 2);
  if (side) { const S = [[-3, 4], [1, 1], [5, -5], [0, 0]][f]; leg(X(-4), X(-4 - S[0]), hop * .6); leg(X(-2), X(-2 - S[0] * .6), hop); leg(X(4), X(4 + S[1]), hop * .6); leg(X(6), X(6 + S[1] * .6), hop); } else { const s = f % 2 ? 1 : -1; leg(10, 10, Math.max(0, s) * 2 + hop * .5); leg(15, 15, Math.max(0, -s) * 2 + hop * .5); }
  const fleece = side ? [[-5, 0, 4.2], [-1, -2, 4.8], [3.4, -1, 4.4], [0, 1.4, 4.4]] : [[-2.6, 0, 4.4], [2.6, 0, 4.4], [0, -3, 4.6], [0, 1.4, 4.4]]; for (const [dx, dy, r] of fleece) c.disc(1, D, X(dx), b + dy, r + 1.1); for (const [dx, dy, r] of fleece) c.disc(2, LAMP[3], X(dx), b + dy, r); for (const [dx, dy, r] of fleece) c.disc(2, LAMP[4], X(dx) - .8, b + dy - 1.2, r * .66);
  /* a dark face, long in the nose, with the ears held out to the sides */ const F = '#38180c'; if (view === 3) c.part(2, LAMP[3], [[12, b - 1], [15, b - 1], [14.6, b + 3], [12.4, b + 3]]);
  else if (side) { const hx = X(8), hy = b - 3.6; c.part(3, F, [[hx - m * 2.4, hy - 2.6], [hx + m * 1.4, hy - 2.8], [hx + m * 4.8, hy + 1.4], [hx + m * 4, hy + 3.6], [hx + m * .6, hy + 2.8], [hx - m * 2.2, hy + 1.6]]); c.part(4, LAMP[1], [[hx - m * 1, hy - 1.8, 1], [hx - m * 4.4, hy - .6, 1], [hx - m * 3.6, hy + 1.2, 1], [hx - m * .6, hy, 1]], 1); c.dot(LAMP[4], [Math.round(hx + m), Math.round(hy - 1)]); }
  else { const hy = b + 1; c.part(3, F, [[11, hy - 2.6, 1], [16, hy - 2.6, 1], [16, hy + 1], [15, hy + 5], [12, hy + 5], [11, hy + 1]]); c.part(4, F, [[11.4, hy - 2, 1], [7.4, hy - 1.4, 1], [8, hy + .6, 1], [11.4, hy, 1]], 1); c.part(4, F, [[15.6, hy - 2, 1], [19.6, hy - 1.4, 1], [19, hy + .6, 1], [15.6, hy, 1]], 1); c.dot(LAMP[4], [12, Math.round(hy)], [14, Math.round(hy)]); }
  return done(c.img(), 13, y);
}
