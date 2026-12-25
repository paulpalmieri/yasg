// The Pilgrim's Last Steps: the two cuts that meet in whoever stood between him and you.
import { Cel, type P } from '../cel.ts'; import type { Fx } from '../fx.ts';
const CUT = ['#6b4a26', '#e0b06a', '#fff0d0', '#ffffff'];
/** Two blades through the same body, one from each side; `big` for giants and the Abbot. 0: they meet. 1: they are through. 2: only the ends are left. */
export function between(big: number, f: number): Fx {
  const W = 84, H = 72, gx = 42, gy = 36, c = new Cel(W, H), blade = (tag: number, a: number, from: number, to: number, w: number, col: string) => { const x = Math.cos(a), y = Math.sin(a), k = big ? 1 : .56; from *= k; to *= k; w *= big ? 1 : .72; const at = (t: number, o: number): P => [gx + x * t - y * o, gy + y * t + x * o, 1], m = (from + to) / 2; c.part(tag, col, [at(from, 0), at(m - 3, -w), at(m + 3, -w), at(to, 0), at(m + 3, w), at(m - 3, w)], 1); };
  for (const [i, a] of [-.62, Math.PI + .62].entries()) {
    if (f === 0) { blade(1 + i * 3, a, -26, 30, 4.4, CUT[1]); blade(2 + i * 3, a, -23, 27, 3, CUT[2]); blade(3 + i * 3, a, -18, 22, 1.7, CUT[3]); }
    if (f === 1) { blade(1 + i * 3, a, -14, 36, 2.8, CUT[1]); blade(2 + i * 3, a, -10, 33, 1.6, CUT[3]); }
    if (f === 2) { blade(1 + i * 3, a, 16, 37, 1.5, CUT[0]); blade(2 + i * 3, a, 20, 35, .9, CUT[1]); }
  }
  if (f === 0) { const q = big ? 7 : 4; c.part(9, CUT[3], [[gx - q, gy, 1], [gx, gy - q + 1, 1], [gx + q, gy, 1], [gx, gy + q - 1, 1]], 1); }
  return { col: c.clean().img(), ox: gx, oy: gy };
}
