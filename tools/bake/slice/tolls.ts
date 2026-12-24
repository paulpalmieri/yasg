// What the harder runs bring: the standard over a formation, and bones that will not lie still.
import { type V3, at, frame, lerp, moved, noise, rot, smooth, TAU } from '../math.ts';
import { Model } from '../mesh.ts'; import type { Style } from '../raster.ts'; import type { Char } from '../registry.ts';
import { S } from './foes.ts'; import { sword } from '../styleA.ts';
const src = ['tools/bake/slice/tolls.ts', 'tools/bake/slice/foes.ts', 'tools/bake/styleA.ts'], O = frame([0, 0, 0]);
/** The cloth of a funeral banner: old linen, stained at the hem, so that it is the palest thing over a dark crowd. */
const T: Style = { ...S, mats: { ...S.mats, linen: { ramp: ['#2a1c20', '#4f3a34', '#7e6450', '#ab8f6c', '#cfb98e', '#ece0ba'], gain: 1.16, edge: 1 }, sable: { ramp: ['#0c0a12', '#17131f', '#262033', '#393149', '#554a66'], gain: 1.1, edge: 0 } } };

// ---------------------------------------------------------------- the standard: a church banner on a crossbar, with the Abbot's bell on it. `fall` is how far the pole has gone over
const TOP = 92, W = 10.5, H = 31;
/** The bell on the cloth, `x` across and `y` down, both from -1 to 1. */
const bell = (x: number, y: number) => { const q = Math.abs(x), t = (y + .74) / 1.08; if (y < -1.02) return false; if (y < -.74) return q < .15; if (t < 1) return q < .52 * Math.sqrt(Math.min(1, t * 2.6)) + .24 * t * t * t; if (y < .56) return q < .96; return y > .62 && y < .96 && q < .2; };
function standard(p: { t: number; fall?: number }): Model {
  const m = new Model(), t = p.t, k = p.fall ?? 0, P = rot(O, 0, 0, 0), up = (y: number, x = 0, z = 0): V3 => at(P, [x, y, z]);
  m.limb('bark', up(0), up(TOP + 3), 1.15, .95, { group: 1 }); for (const y of [30, 56]) m.limb('rust', up(y), up(y + 1.6), 1.7, 1.7, { group: 2 }); m.limb('bark', up(TOP, -W - 2.4), up(TOP, W + 2.4), .95, .95, { group: 3 }); for (const s of [-1, 1]) m.ball('gold', frame(up(TOP, s * (W + 2.8))), 1.7, { group: 4 });
  // a small spike over a ball: nothing holy is left on it
  m.ball('gold', frame(up(TOP + 4)), 2.1, { group: 5 }); m.loft('gold', moved(P, [0, TOP + 5.4, 0]), [{ y: 0, rx: 1.5, rz: 1.2 }, { y: 3, rx: 1.9, rz: .8 }, { y: 8.4, rx: .3, rz: .3 }], { group: 6, flat: true });
  for (const x of [-W + 1, -W / 2, 0, W / 2, W - 1]) m.limb('rust', up(TOP + .6, x, 1.2), up(TOP - 2, x, 1.5), .5, .5, { group: 7 });
  const sway = (u: number, v: number): V3 => { const a = TAU * (t - v * .62) + u * .9, b = v * v * (1 + k * 1.4); return [(u * 2 - 1) * W * (1 - .05 * v) + Math.sin(TAU * t - v * 1.8) * 2.4 * b, TOP - 2 - v * H + Math.abs(Math.sin(a)) * .8 * b, 2 + Math.sin(a) * 2.9 * (.12 + v) + Math.cos(u * TAU * 1.5 + TAU * t) * .8 * v]; };
  m.grid('linen', 40, 48, (u, v) => up(sway(u, v)[1], sway(u, v)[0], sway(u, v)[2]), { group: 10, frag: (u, v) => {
    const three = Math.abs((u * 3) % 1 - .5) * 2, tail = 1 - .2 * three * three, x = u * 2 - 1; if (v > tail || v > .5 && noise(u * 7 + 3, v * 6, 5) > .8 && Math.abs(x) > .55) return { cut: true };
    if (v > tail - .045 || v < .035 || Math.abs(x) > .93) return { mat: 'gold', tone: -.12 }; if (Math.abs(x) > .8 && Math.abs(x) < .86) return { mat: 'sable', tone: 0 }; if (bell(x / .72, (v - .4) / .3)) return { mat: 'sable', tone: v < .22 ? .12 : 0 };
    return { tone: (Math.sin(u * TAU * 1.5 + TAU * (t - v * .62)) > .55 ? .12 : 0) - Math.max(0, v - .55) * .55 }; } });
  if (k) m.transform(rot(O, 0, 0, -k * Math.PI / 2 * .97)); return m;
}
// ---------------------------------------------------------------- bones that lie together, as if somebody had laid them out. `up` is how far they have pulled themselves together again
/** A skull half as large again as on a body: down here it has to be the first thing you see. */
const skull = (m: Model, F: ReturnType<typeof frame>, on: number) => {
  m.ball('bone', moved(F, [0, 6.4, -.6]), [5.6, 5.2, 5.8], { group: 30 }); m.loft('bone', F, [{ y: 0, rx: 2.9, rz: 2.3, z: 2.4 }, { y: 1.8, rx: 3.8, rz: 3, z: 2.2 }, { y: 4, rx: 4.9, rz: 4, z: 1.4 }, { y: 6.4, rx: 5.3, rz: 4.3, z: 1.1 }], { group: 30 });
  for (const s of [-1, 1]) { const e = at(F, [s * 2.3, 4.4, 5.8]); m.mark(e, '#120a10', 0, [[0, -1], [s, -1], [0, 0], [s, 0], [0, 1], [s, 1], [-s, 0], [-s, -1]], 6); if (on) m.mark(e, on > .6 ? '#ffa94a' : '#e2632a', 1, on > .6 ? [[0, 0], [s, 0]] : [[0, 0]], 6); } m.mark(at(F, [0, 1.9, 5.6]), '#2a1719', 0, [[0, 0]], 5); m.mark(at(F, [0, .2, 4.8]), '#3b2826', 0, [[-1, 0], [1, 0]], 4);
};
function heap(p: { up: number; eye: number }): Model {
  const m = new Model(), k = smooth(p.up), l = (a: V3, b: V3): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], long = (a: V3, b: V3, g: number, r = 1.25) => { m.limb('bone', a, b, r, r * .88, { group: g }); for (const q of [a, b]) m.ball('bone', frame(q), r * 1.35, { group: g }); };
  long(l([-14, 1.4, 1.5], [-8, 3, 2]), l([-5, 1.8, 6], [-3, 9, 3]), 1); long(l([15, 1.4, 1], [8, 3, 2]), l([9.6, 1.6, 9.4], [3, 9, 3]), 2); long(l([-12, 1.4, -4], [-9, 8, -1]), l([-4.6, 2.4, -6.4], [-5, 15, 0]), 3, 1.1); long(l([13, 1.4, -3.4], [9, 8, -1]), l([5.6, 2, -6.6], [5, 15, 0]), 4, 1.1);
  const C = rot(frame(l([3.4, 4, -2.6], [0, 5, 0])), lerp(-.3, -.1, k), 0, lerp(1.38, 0, k)); m.ball('void', moved(C, [0, 5, 0]), [3.8, 4.6, 2.7], { group: 22 }); m.loft('bone', C, [{ y: 0, rx: 3.6, rz: 2.8 }, { y: 3, rx: 5, rz: 3.8 }, { y: 6.4, rx: 5.3, rz: 4 }, { y: 9.8, rx: 4.3, rz: 3.1 }], { group: 23, cap: false, frag: (u, w) => (Math.abs(u - .25) >= .035 && (w * 4.4 % 1) > .52 ? { cut: true } : undefined) });
  sword(m, l([-15, 1.2, 9.6], [-11, 3, 7]), [.96, .06 + k * .3, -.24], [0, 1, 0], 17, 1.7, { b: 'rust', g: 'rust', h: 'leather' }); skull(m, rot(frame(l([4.4, 1.8, 6], [0, 13.4, 3])), lerp(-.7, -.4, k), lerp(-.22, 0, k), lerp(.14, 0, k)), p.eye); return m;
}
function shroud(p: { up: number; eye: number }): Model {
  const m = new Model(), k = smooth(p.up), R = lerp(12.5, 8.6, k), Y = lerp(5.4, 17, k); m.grid('wraith', 48, 16, (u, w) => { const a = u * TAU, r = R * (.1 + .9 * Math.pow(w, lerp(.72, .5, k))) * (1 + .13 * Math.sin(a * 5 + 1) * w + .07 * Math.sin(a * 9) * w); return [Math.cos(a) * r, .5 + Y * Math.pow(1 - w, lerp(.7, .9, k)) + (Math.sin(a * 5 + 1.6) + 1) * .8 * (1 - w) * w * 2, Math.sin(a) * r * .72]; }, { wrap: true, group: 1, frag: (u, w) => (w > .82 + .18 * Math.abs(((u * 9) % 1) - .5) * 2 ? { cut: true } : { tone: (Math.sin(u * TAU * 5 + 1) > .35 ? .22 : -.05) + (1 - w) * .12 }) });
  const F = rot(frame([0, lerp(1.4, 9.6, k), lerp(5.6, 3.4, k)]), -.4); m.ball('void', moved(F, [0, 3.2, .2]), [3.7, 3.4, 2.4], { group: 20 }); if (p.eye) for (const s of [-1, 1]) m.mark(at(F, [s * 1.6, 3.4, 3.4]), p.eye > .6 ? '#ffa94a' : '#e2632a', 1, p.eye > .6 ? [[0, 0], [s, 0]] : [[0, 0]], 4); return m;
}
const STIR = { lie: { n: 1, fps: 1, pose: () => ({ up: 0, eye: 0 }) }, wake: { n: 1, fps: 1, pose: () => ({ up: 0, eye: .5 }) }, stir: { n: 5, fps: 9, pose: (t: number) => ({ up: Math.pow(t, 1.3), eye: 1 }) } };
export const tolls: Record<string, Char & { src: string[] }> = {
  S_standard: { style: T, build: standard, size: 220, dirs: 1, src, anims: { wave: { n: 8, fps: 8, pose: t => ({ t }) }, fall: { n: 6, fps: 13, pose: t => ({ t: t * .7, fall: t >= 1 ? 1 : Math.pow(t, 1.9) }) } } },
  S_heap: { style: T, build: heap, size: 72, dirs: 1, src, anims: STIR }, S_shroud: { style: T, build: shroud, size: 72, dirs: 1, src, anims: STIR },
};
