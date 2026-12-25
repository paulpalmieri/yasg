// The nails of the Coat of Nails: standing out of you while it fills, in the air, and in the ground where they fall.
import { Cel, type P } from '../cel.ts'; import type { Fx } from '../fx.ts';
const TAU = Math.PI * 2, SP = .62, IRON = ['#0d0b10', '#34323b', '#6c6d74', '#c9cdca', '#ffffff'], HOT = ['#5c3312', '#d6a444', '#ffe6c0', '#ffffff'];
/** Sides a nail is painted from: round you, and in the air. */ export const ROUND = 12, AIR = 24;
/** One in your coat, pointing away from you. 0: just driven in, white. 1: it stands there. 2: the coat is full and every point shines. */
export function stud(d: number, f: number): Fx {
  const W = 26, H = 26, gx = 13, gy = 13, c = new Cel(W, H), /* none stands straight in front of you or straight behind */ a = (d + .5) / ROUND * TAU, ux = Math.sin(a), uy = Math.cos(a) * SP - .1, l = Math.hypot(ux, uy), x = ux / l, y = uy / l, L = f === 0 ? 11 : 9, at = (t: number, w: number): P => [gx + x * t - y * w, gy + y * t + x * w, 1];
  c.part(1, IRON[0], [at(-1.6, -3), at(1.4, -3), at(1.6, -2), at(L + 1.4, 0), at(1.6, 2), at(1.4, 3), at(-1.6, 3)], 1);
  c.part(2, f === 0 ? IRON[4] : IRON[1], [at(-.6, -2), at(.8, -2), at(.8, 2), at(-.6, 2)], 1).part(3, f === 0 ? IRON[4] : IRON[2], [at(.8, -1.2), at(L, 0), at(.8, 1.2)], 1);
  /* light falls from above */ if (f) { const up = x > 0 ? -1 : 1; c.on([2, 3], IRON[3], [at(-.6, up * 1.9), at(L, up * .2), at(L, 0), at(-.6, up * .5)], 1); if (f === 2) { const [px, py] = at(L - .4, 0); c.dot(IRON[4], [Math.round(px), Math.round(py)], [Math.round(px - x), Math.round(py - y)]); } }
  return { col: c.clean().img(), ox: gx, oy: gy };
}
/** One in the air, seen from above with the light it drags. 0: as it leaves. 1: in flight. 2: it stands in the ground. 3: it sinks. */
export function dart(d: number, f: number): Fx {
  const W = 108, H = 84, gx = 54, gy = 42, c = new Cel(W, H), a = d / AIR * TAU, ux = Math.sin(a), uy = Math.cos(a) * SP, l = Math.hypot(ux, uy), x = ux / l, y = uy / l;
  if (f < 2) {
    const at = (t: number, w: number): P => [gx + x * t - y * w, gy + y * t + x * w, 1], T = f ? 38 : 18; c.part(1, HOT[0], [at(-T, 0), at(-2, -2.6), at(-2, 2.6)], 1).part(2, HOT[1], [at(-T * .8, 0), at(-2, -1.7), at(-2, 1.7)], 1).part(6, HOT[2], [at(-T * .5, 0), at(-2, -.9), at(-2, .9)], 1);
    c.part(3, IRON[0], [at(-4.6, -4.4), at(-1.2, -4.4), at(-1, -3), at(16.6, 0), at(-1, 3), at(-1.2, 4.4), at(-4.6, 4.4)], 1).part(4, f ? IRON[3] : IRON[4], [at(-3.6, -3.4), at(-1.8, -3.4), at(-1.8, 3.4), at(-3.6, 3.4)], 1).part(5, f ? IRON[3] : IRON[4], [at(-1.8, -2), at(15, 0), at(-1.8, 2)], 1); if (f) c.on(5, IRON[4], [at(-1.8, -2), at(15, 0), at(-1.8, 0)], 1);
  } else {
    /* it stands leaning the way it came, its point in the floor */ const h = f === 2 ? 11 : 5, lx = -ux * 5 * h / 11, at = (t: number, w: number): P => [gx + lx * t + w, gy - h * t - uy * 2 * t, 1];
    c.part(1, IRON[0], [at(-.05, 0), at(.86, -2), at(.86, -3.4), at(1.16, -3.4), at(1.16, 3.4), at(.86, 3.4), at(.86, 2)], 1).part(2, IRON[2], [at(0, 0), at(.88, -1.1), at(.88, 1.1)], 1).part(3, IRON[1], [at(.88, -2.3), at(1.08, -2.3), at(1.08, 2.3), at(.88, 2.3)], 1); c.on([2, 3], IRON[3], [at(0, -.4), at(1.1, -2.4), at(1.1, -.6), at(.5, -.2)], 1); c.part(4, '#1a1318', [[gx - 3, gy, 1], [gx, gy - 1, 1], [gx + 3, gy, 1], [gx, gy + 1.4, 1]], 1);
  }
  return { col: c.clean().img(), ox: gx, oy: gy };
}
/** Where a blow meets the iron: one hard star, then its splinters. */
export function clang(f: number): Fx {
  const W = 132, H = 104, gx = 66, gy = 52, c = new Cel(W, H), at = (a: number, r: number): P => [gx + Math.sin(a) * r, gy + Math.cos(a) * r * .8, 1], star = (tag: number, col: string, n: number, out: number, inn: number, turn: number, uneven: number) => c.part(tag, col, Array.from({ length: n * 2 }, (_, i) => at(turn + i / (n * 2) * TAU, i % 2 ? inn : out * (i % 4 ? uneven : 1))), 1);
  if (f === 0) { star(1, HOT[1], 8, 60, 15, .2, .62); star(2, HOT[2], 8, 52, 12, .2, .6); star(3, HOT[3], 8, 40, 9, .2, .6); }
  if (f === 1) { star(1, HOT[1], 8, 62, 7, .2, .66); star(2, HOT[3], 8, 50, 4, .2, .6); }
  if (f === 2) for (let i = 0; i < 8; i++) { const a = .2 + i / 8 * TAU, o = i % 2 ? 40 : 60; c.part(1, HOT[1], [at(a, o), at(a - .05, o - 14), at(a, o - 20), at(a + .05, o - 14)], 1).part(2, HOT[3], [at(a, o - 3), at(a - .02, o - 13), at(a + .02, o - 13)], 1); }
  return { col: c.clean().img(), ox: gx, oy: gy };
}
