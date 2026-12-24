import { type V3, frame, rot, TAU, D, lerp } from '../math.ts'; import { Model } from '../mesh.ts'; import { render, type Style } from '../raster.ts'; import { styleA } from '../styleA.ts'; import type { Fx } from '../fx.ts';
/** The Ferryman's boat. It is a ghost, so it is painted in the greens of the grave and takes no light but its own lantern: the one warm thing on it. */
const STYLE: Style = { ...styleA, floor: true, rim: undefined, ink: '#08120e', inner: 1, amp: .66, base: .2, shadow: .3, ao: .5, mats: {
  hull: { ramp: ['#14241b', '#1f3324', '#3f6b3a', '#7fae52', '#a9cb6a'], gain: 1.15, edge: 0 }, deep: { ramp: ['#0b1510', '#14241b', '#1f3324', '#2f5033'], bias: -.12 }, rail: { ramp: ['#3f6b3a', '#7fae52', '#c4dc84', '#f4f8d0'], gain: 1.2, bias: .12, weight: 1.6 },
  robe: { ramp: ['#14241b', '#24402a', '#3f6b3a', '#6b9a4a', '#a9cb6a'], gain: 1.2, bias: .04 }, void: { ramp: ['#050a08'] }, pole: { ramp: ['#3f6b3a', '#7fae52', '#c4dc84'], weight: 1.8 }, hand: { ramp: ['#7fae52', '#c4dc84', '#f4f8d0'], weight: 1.8 },
  cage: { ramp: ['#4d2a14', '#80501b', '#bd842a', '#eabd4f'], weight: 1.6 }, lamp: { ramp: ['#ffc35c', '#fff3c4', '#ffffff'], glow: 1, bias: .2, weight: 1.6 } } };
const A = -37, B = 41, half = (s: number) => 11.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 2.6)), .7) + .4, sheer = (s: number) => 8 + (s > 0 ? 11 : 8) * Math.pow(Math.abs(s), 3);
/** `t` runs 0 to 1 through one push of the pole. */
function boat(t: number): Model {
  const m = new Model(), w = Math.sin(t * TAU), c = Math.cos(t * TAU);
  const shell = (mat: string, k: number, lift: number, seams: boolean) => m.grid(mat, 16, 26, (u, v) => { const s = v * 2 - 1, W = half(s) * k, g = sheer(s), keel = 5.5 * Math.pow(Math.abs(s), 4) + lift, a = u * Math.PI; return [-Math.cos(a) * W, g - Math.pow(Math.sin(a), .8) * (g - keel), lerp(A, B, v)]; }, { frag: seams ? u => { const q = (u < .5 ? u : 1 - u) * 11 % 1; return { tone: q < .22 ? -.3 : 0 }; } : undefined });
  shell('hull', 1, 0, true); shell('deep', .86, 3.4, false);
  for (const x of [-1, 1]) m.tube('rail', Array.from({ length: 23 }, (_, i): V3 => { const s = i / 11 - 1; return [x * half(s), sheer(s) + .5, lerp(A, B, i / 22)]; }), () => 1.15);
  for (const z of [-3, 9, 21]) { const s = (z - A) / (B - A) * 2 - 1; m.box('hull', frame([0, sheer(s) - 2.4, z]), [half(s) * .84, .8, 1.7]); }
  // stem and stern, and the lantern that hangs from the curl of the stem
  m.tube('rail', [[0, 11, 38], [0, 19, 43.5], [0, 28, 45.5], [0, 34, 43.5], [0, 36, 39.5], [0, 34, 36.5]], q => lerp(1.9, 1, q)); m.tube('rail', [[0, 11, -35], [0, 18, -40], [0, 24, -40], [0, 27, -37]], q => lerp(1.8, .9, q));
  const L: V3 = [w * 1.6, 25.5, 36.5 + c * 1.1]; m.tube('cage', [[0, 34, 36.5], [L[0] * .6, 30.5, 36.5 + c * .5], [L[0], 29, L[2]]], () => .6); m.ball('lamp', frame(L), [3, 3.3, 3]); m.box('cage', frame([L[0], L[1] + 3.6, L[2]]), [2.7, .8, 2.7]); m.box('cage', frame([L[0], L[1] - 3.6, L[2]]), [2.5, .7, 2.5]); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.tube('cage', [[L[0] + x * 2.5, L[1] - 3.4, L[2] + z * 2.5], [L[0] + x * 2.5, L[1] + 3.4, L[2] + z * 2.5]], () => .45);
  // the Ferryman: he leans into the pole
  const z0 = -21, lean = 2.4 + w * 1.6, P0: V3 = [9 + w, 47, z0 + 9 + w * 3], P1: V3 = [13, -2, z0 - 15 - w * 3], on = (q: number): V3 => [lerp(P1[0], P0[0], q), lerp(P1[1], P0[1], q), lerp(P1[2], P0[2], q)];
  m.tube('pole', [P1, on(.35), on(.7), P0], () => .95); const f = frame([0, 3, z0]);
  m.loft('robe', f, [{ y: 0, rx: 6.8, rz: 6.4 }, { y: 8, rx: 5.8, rz: 5.4, z: lean * .3 }, { y: 17, rx: 5.2, rz: 4.4, z: lean * .7 }, { y: 23, rx: 5, rz: 3.8, z: lean }, { y: 26, rx: 2.6, rz: 2.6, z: lean * 1.1 }], { shape: th => 1 + Math.sin(th * 5 + w * .6) * .09 });
  const head: V3 = [0, 32.5, z0 + lean * 1.25 + .6]; m.ball('robe', frame(head), [4.5, 5.2, 4.7]); m.limb('robe', [head[0], head[1] + 3.6, head[2] - 1.2], [head[0], head[1] + 5.4, head[2] - 6], 2.6, .7); m.ball('void', frame([0, head[1] - .7, head[2] + 2.5]), [2.9, 3.5, 2.7]); m.mark([-1.2, head[1] - .2, head[2] + 5.3], '#f4f8d0', 1); m.mark([1.3, head[1] - .2, head[2] + 5.3], '#f4f8d0', 1);
  const h1 = on(.62), h2 = on(.48); m.limb('robe', [4.4, 25, z0 + lean], [h1[0] - 1, h1[1] - .5, h1[2]], 2.7, 2.2); m.limb('robe', [-3.4, 24.5, z0 + lean + 1], [h2[0] - 1.4, h2[1], h2[2] + .8], 2.6, 2); m.ball('hand', frame(h1), 1.7); m.ball('hand', frame(h2), 1.7);
  return m;
}
/** `d` is its heading in sixteenths, clockwise from down the screen. Frame 0 and 1 it comes up out of the floor bow first, 2 to 5 it sails, 6 and 7 it goes under. */
export function ferry(d: number, f: number): Fx {
  const m = boat(f < 2 || f > 5 ? .1 : (f - 2) / 4), [down, tip] = [[21, 20], [9, 10], [0, 1.5], [0, 0], [0, -1.5], [0, 0], [11, -9], [23, -16]][f]; const F = rot(frame([0, -down, 0]), -tip * D, 0, 0), big = (q: V3): V3 => [q[0] * 1.22, q[1] * 1.22, q[2] * 1.22]; m.transform({ o: F.o, x: big(F.x), y: big(F.y), z: big(F.z) });
  const b = render(m, d / 16 * TAU, STYLE, 160, .62); return { col: b.col, ox: b.ox, oy: b.oy } as Fx;
}
