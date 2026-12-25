// The Abbot's altar with the great candle he is owed, and the candles he plants when you have taken it. Rules in src/sim/tithe.ts, light in src/slice/tithe.ts.
import { type V3, clamp, frame, lerp, noise, rot } from '../math.ts';
import { Model } from '../mesh.ts'; import type { Style } from '../raster.ts'; import type { Char } from '../registry.ts'; import { V, worn } from './haunts.ts'; import { GREAT_WICK, WICKS } from '../../../src/slice/wicks.ts';
const T: Style = { ...V, mats: { ...V.mats, /** The wax of the Abbot: dark as old blood, so it is never mistaken for a candle that somebody lit for you. */ tallow: { ramp: ['#2a0810', '#561020', '#8a1c28', '#b93a2c', '#e07a4a'], gain: 1.25, edge: 1 }, pall: { ramp: ['#120c18', '#231729', '#3a2440', '#573659', '#7d5478'], edge: 0 } } };
/** A thick candle on a spiked foot of gilt, wax run down its sides. `h` is what is left of it, 0 to 1. */
function great(m: Model, at: V3, tall: number, h: number, r: number, g: number) {
  const [x, y, z] = at, top = Math.max(1.2, tall * h); m.loft('gold', frame([x, y, z]), [{ y: 0, rx: r + 2.6, rz: r + 2.6 }, { y: 1, rx: r + 2.4, rz: r + 2.4 }, { y: 1.8, rx: r * .7, rz: r * .7 }, { y: 3.2, rx: r * .7, rz: r * .7 }, { y: 4, rx: r + 1.9, rz: r + 1.9 }, { y: 5, rx: r + 1.7, rz: r + 1.7 }], { group: g, seg: 18 });
  m.loft('tallow', frame([x, y + 5, z]), [{ y: 0, rx: r + .5, rz: r + .5 }, { y: 1, rx: r, rz: r }, { y: top - .6, rx: r * .94, rz: r * .94 }, { y: top, rx: r * .7, rz: r * .7 }], { group: g + 1, seg: 18, frag: (u, v) => ({ tone: v > .9 ? .5 : (noise(u * 9, v * top * .2, 7) - .5) * .26 }) });
  /* runs of wax: each one starts at the rim and ends in a drop */ for (let i = 0; i < 5; i++) { const a = i * 1.31 + .5, l = Math.min(top * .92, 3 + (i * 37 % 9) * tall * .05), X = Math.sin(a) * r * .96, Z = Math.cos(a) * r * .96; m.limb('tallow', [x + X, y + 5 + top - .4, z + Z], [x + X, y + 5 + top - l, z + Z], .8, 1.15, { group: g + 2, frag: () => ({ tone: .22 }) }); }
}
function altar({ lit = 1 }: { lit?: number }): Model {
  const m = new Model(), box = (y: number, q: V3, g: number, s: number) => m.box('ashlar', frame([0, y, 0]), q, { group: g, frag: worn(s, q[0] * 2, q[1] * 2, .8) }); box(1, [14.5, 1, 9.6], 1, 2); box(7, [9.6, 5, 5.6], 2, 5); box(12.9, [12.4, 1.1, 7.8], 3, 8);
  /* his colour hangs over the front, with a gold hem and a bell on it */ m.grid('pall', 20, 14, (u, w) => [lerp(-6.4, 6.4, u), lerp(14.1, 5, w), 7.9 + Math.sin(u * 15) * .28], { group: 5, frag: (u: number, v: number) => { const X = (u - .5) * 12.8, y = v * 9.1; if (v > .84 || Math.abs(X) > 5.5) return { mat: 'gilt', tone: .2 }; const bell = y > 1.8 && y < 6 && Math.abs(X) < (y < 4.6 ? .9 + (y - 1.8) * .5 : 2.7) || y >= 6 && y < 7 && Math.abs(X) < .7; return bell ? { mat: 'gold', tone: .2 } : { tone: Math.sin(u * 15) * .16 }; } }); m.grid('pall', 14, 8, (u, w) => [lerp(-6.4, 6.4, u), 14.15, lerp(-7.6, 7.9, w)], { group: 6, frag: (u: number) => (Math.abs(u - .5) > .43 ? { mat: 'gilt', tone: .2 } : { tone: .1 }) });
  if (lit) great(m, [0, 14.2, 0], GREAT_WICK.altar - 19.2, 1, 2.7, 10); else { /* he will find an empty foot */ m.loft('gold', frame([0, 14.2, 0]), [{ y: 0, rx: 5.3, rz: 5.3 }, { y: 1, rx: 5.1, rz: 5.1 }, { y: 1.8, rx: 1.9, rz: 1.9 }, { y: 3.2, rx: 1.9, rz: 1.9 }, { y: 4, rx: 4.6, rz: 4.6 }, { y: 5, rx: 4.4, rz: 4.4 }], { group: 10, seg: 18 }); m.limb('gold', [0, 19, 0], [0, 23.6, 0], .8, .2, { group: 11 }); }
  WICKS.tithe.forEach(([x, wy, z, t], i) => m.loft('bone', frame([x, wy, z]), [{ y: 0, rx: 2, rz: 2 }, { y: .8, rx: 1.4, rz: 1.4 }, { y: t, rx: 1.25, rz: 1.25 }], { group: 50 + i, seg: 10 })); return m;
}
function planted({ left = 1, cut = 0 }: { left?: number; cut?: number }): Model {
  const m = new Model(), tall = GREAT_WICK.floor - 5; if (!cut) { great(m, [0, 0, 0], tall, lerp(1 - GREAT_WICK.burns / tall, 1, left), 3.7, 1); return m; }
  /* struck through: the stump stays, the rest lies beside it */ great(m, [0, 0, 0], tall, .3, 3.7, 1); const f = rot(frame([9.5, 3, 4]), 0, .5, 1.46); m.loft('tallow', f, [{ y: -6, rx: 3.4, rz: 3.4 }, { y: 6, rx: 3.2, rz: 3.2 }, { y: 6.8, rx: 2, rz: 2 }], { group: 8, seg: 16, frag: (u, v) => ({ tone: (noise(u * 9, v * 3, 2) - .5) * .3 }) }); void clamp; return m;
}
const src = ['tools/bake/slice/tithe.ts', 'tools/bake/slice/haunts.ts', 'src/slice/wicks.ts', 'tools/bake/slice/foes.ts', 'tools/bake/styleA.ts'];
export const tithes: Record<string, Char & { src: string[] }> = {
  S_altar: { style: T, build: altar, size: 80, dirs: 1, src, anims: { lit: { n: 1, fps: 1, pose: () => ({ lit: 1 }) }, bare: { n: 1, fps: 1, pose: () => ({ lit: 0 }) } } },
  S_wax: { style: T, build: planted, size: 64, dirs: 1, src, anims: { burn: { n: 6, fps: 1, pose: t => ({ left: 1 - t * 6 / 5 }) }, cut: { n: 1, fps: 1, pose: () => ({ cut: 1 }) } } },
};
