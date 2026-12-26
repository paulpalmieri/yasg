// The page of the talents: the small frames its talents sit in, and their pictures in the smallest sizes there are. Behind a tree there is only black with a little of its class's colour, drawn by the page itself.
import { Img } from '../png.ts'; import { WAYS } from '../../../src/sim/ways.ts'; import { NOOKS, SMALL } from '../../../src/slice/pathmap.ts'; import { METAL } from './frames.ts'; import { icon } from './icons.ts';
const INK = '#07060c';

/** A point can go in here. */ const GREEN = ['#121c10', '#2c4424', '#52803a', '#8dbb58', '#dcf0a0'];
/** The frame of one talent: a thin line of metal, lit from above, with its corners cut off. The picture stands three pixels in. */
export function nook(m: string, n: number): Img {
  const M = m === 'green' ? GREEN : METAL[m], o = new Img(n, n), e = n - 1; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.min(x, y, e - x, e - y), corner = Math.min(x, e - x) + Math.min(y, e - y); if (d > 2 || corner < 1) continue; if (d !== 1) { o.hex(x, y, INK); continue; } o.hex(x, y, corner === 2 ? M[4] : y === 1 ? M[4] : x === 1 ? M[3] : y === e - 1 ? M[1] : M[2]); } return o;
}
/** Everything the page is made of. Small pictures only of what stands on it. */
export const SLABS: Record<string, () => Img> = {
  ...Object.fromEntries(Object.entries(NOOKS).flatMap(([s, n]) => ['bare', 'iron', 'steel', 'gold', 'green'].map(m => [`slab_nook_${s}_${m}`, () => nook(m, n)]))),
  ...Object.fromEntries(WAYS.flatMap(w => [w.heart, ...w.gifts].flatMap(g => Object.entries(SMALL).map(([s, n]) => [`slab_${s}_${g.id}`, () => icon(g.id, false, n)])))),
};
