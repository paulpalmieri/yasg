// The sword in the stone, in the camp. One thin line of light in its blade has the colour of the
// sword you have chosen, and climbs slowly. The candles at its foot are in camp.ts, with all the others.
import { CHANNEL, CLOTHS, GUARD, monolith, plinth, rag } from '../../tools/bake/slice/monolith.ts';
import type { ArmId } from '../sim/arms.ts';
import type { Queue, View } from './view';

type RGB = [number, number, number];
/** From dark to white-hot, and the light it throws on what stands round it. */
export const ARM_HUE: Record<ArmId, { ramp: string[]; lamp: RGB }> = {
  g_sword: { ramp: ['#5a3312', '#a8641c', '#eabd4f', '#fff3c4'], lamp: [2.4, 1.25, .34] },
  g_even: { ramp: ['#1f3d63', '#3f7fb8', '#8fd0f5', '#f2fcff'], lamp: [.4, 1.2, 2.3] },
  g_hush: { ramp: ['#5a1018', '#a8242a', '#ff6a4a', '#ffe6cf'], lamp: [2.4, .5, .3] },
};
/** Seconds from one rise of the light to the next, and how fast it climbs, in rows a second. */
const EVERY = 4.6, CLIMB = 16;
interface Art { sword: number; cloth: number[] }
const pictures = new WeakMap<View, Art>(), floors = new WeakMap<View, (x: number, y: number) => void>();
function art(v: View): Art {
  let a = pictures.get(v);
  if (!a) {
    const put = v.knight.install.bind(v.knight);
    pictures.set(v, a = { sword: put(monolith()), cloth: Array.from({ length: CLOTHS }, (_, i) => put(rag(i / CLOTHS))) });
  }
  return a;
}
/** The round paving under it. Laid with the rest of the yard, under all shadows. */
export function paveMonolith(v: View, x: number, z: number) {
  let lay = floors.get(v);
  if (!lay) {
    const { w, h, ox, oy, colour, normals } = plinth(), layer = v.R.groundLayer(w, h, colour, normals);
    floors.set(v, lay = (X, Y) => layer(X - ox, Y - oy));
  }
  lay(v.sx(x), v.sy(z));
}
/** `near` goes from 0 to 1 as you come up to it. */
export function drawMonolith(v: View, q: Queue, x: number, z: number, near: number, arm: ArmId, edge: (i: number) => void) {
  const X = v.sx(x), Y = v.sy(z);
  if (X < -110 || X > v.R.W + 60 || Y < -50 || Y > v.R.H + 100) return;
  const A = art(v), C = ARM_HUE[arm].ramp;
  v.shad(A.sword, X, Y); v.mass(A.sword, X, Y);
  q.push([z, () => {
    edge(A.sword);
    v.spr(A.sword, X, Y, 0, Y, 1, 0, 1, 1, 1, 4);
    // The light in the channel: always there, and a brighter piece of it on its way up.
    const { from, to } = CHANNEL, head = from + (v.t % EVERY) * CLIMB, rest = near > .5 ? 2 : 1;
    v.rect(X, Y - to, 1, to - from, C[rest], .85);
    const a = Math.max(from, head - 13), b = Math.min(to, head); if (b > a) v.rect(X, Y - b, 1, b - a, C[3], .95);
    v.spr(A.cloth[Math.floor(v.t * 7) % CLOTHS], X + 10, Y - GUARD - 1, 0, Y, 1, 0, 1, 1, 1, 4);
  }]);
}
/** The candles at its foot, and a little of the blade's own colour on the steel and the stone. */
export function monolithLamps(v: View, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void, x: number, z: number, near: number, arm: ArmId) {
  const pulse = .04 * Math.sin(v.t * 9 + x) * v.R.rig.flicker;
  put(x, z + 32, 30, 108, [1.6, .9, .4], .72 + near * .3 + pulse);
  put(x - 6, z + 16, 66, 74 + near * 14, ARM_HUE[arm].lamp.map(c => c * .5 + .35) as RGB, .5 + near * .35);
}
