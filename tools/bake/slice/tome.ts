// The great book in the camp: it lies shut on a stone stand, opens as you come near, and turns its own leaves. The pages you read are painted in leaves.ts.
import { type Frame, type V3, at, frame, lerp, moved, noise, rot } from '../math.ts';
import { Model } from '../mesh.ts'; import type { Style } from '../raster.ts'; import type { Char } from '../registry.ts'; import { V, worn } from './haunts.ts';
const T: Style = { ...V, /* moonlight only on its outline: across a leaf seen edge on it turned the paper grey */ rim: V.rim && { ...V.rim, gap: 9 }, mats: { ...V.mats,
  /** Old leather, dyed the blue of a clear night. */ hide: { ramp: ['#0c0918', '#181236', '#291f5c', '#41368a', '#6f64c0'], gain: 1.15, edge: 1 },
  /** Leaves: they carry a little light of their own, or nobody would call it magic. */ leaf: { ramp: ['#54422e', '#8c7150', '#c0a271', '#e2cd9c', '#f6e8c2'], gain: 1.25, glow: .42, edge: 0 },
  /** What is written in it. */ script: { ramp: ['#2a1712', '#4a2a1c', '#74422a', '#96603c'], glow: .2, edge: 0 }, spell: { ramp: ['#5a2ab0', '#7a3fd0', '#9a5cf0', '#b88cff'], glow: 1, edge: 0 },
} };
const W = 31, D = 20.5, /** Thickness of all its leaves. */ TH = 9, /** How far the desk leans towards you. */ LEAN = .46, UP = 30;
/** Lines of writing, a letter painted large, and on the right a sign that shines. `side` -1 is the left leaf. */
const write = (side: number) => (u: number, v: number) => { const x = u * W, y = v * D * 2, m = x > 4 && x < W - 4 && y > 4 && y < D * 2 - 4; if (!m) return { tone: (noise(u * 5, v * 6, 3) - .5) * .2 }; const row = Math.floor((y - 4) / 3), in_ = (y - 4) % 3;
  if (side > 0) { const X = x - W / 2 - .3, Y = y - 13.6, r = Math.hypot(X, Y) * .82; if (r < 7) { const a = Math.atan2(X, -Y), star = Math.abs(((a / Math.PI * 1.5 + 9) % 1) - .5); return r > 5.4 && r < 6.8 || r < 5.2 && star < .1 + (5.2 - r) * .028 || r < 1.3 ? { mat: 'spell', tone: .25 } : { tone: .12 }; } if (y < 25) return { tone: .05 }; }
  else if (y < 15 && x < 15) return x < 13 && y < 13 ? { mat: x > 6 && x < 11 && y > 6 && y < 11 && Math.abs(x - 8.5) + Math.abs(y - 8.5) < 3.4 ? 'gilt' : 'hide', tone: .3 } : { tone: .05 };
  const end = row % 4 === 3 ? 16 : W - 5 - (row * 7 % 4); return in_ < 1.3 && x < end && noise(x * 1.7, row * 5.1, 9) > .24 ? { mat: 'script' } : { tone: .06 + (noise(u * 5, v * 6, 3) - .5) * .16 }; };
/** The cover: gilded corners cut on the slant, a line tooled round it, and a stone that shines in the middle of a ring. */
const board = (u: number, v: number) => { const X = (1 - Math.abs(u - .5) * 2) * (W / 2), Y = (1 - Math.abs(v - .5) * 2) * D, x = (u - .5) * W, y = (v - .5) * D * 2, r = Math.hypot(x, y), d = Math.abs(x) + Math.abs(y), c = X + Y; if (c < 9) return c > 7.7 ? { mat: 'gilt', tone: -.35 } : Math.hypot(X - 2.6, Y - 2.6) < 1.1 ? { mat: 'gilt', tone: 1 } : { mat: 'gilt', tone: .5 };
  if (d < 3) return { mat: 'spell', tone: x + y < -.4 ? .5 : .1 }; if (d < 4.6) return { mat: 'gilt', tone: .6 }; if (r > 7.4 && r < 8.7) return { mat: 'gilt', tone: .4 }; /* four points on the ring */ if (r >= 8.7 && r < 12 && Math.min(Math.abs(x), Math.abs(y)) < (12 - r) * .45) return { mat: 'gilt', tone: .5 };
  if (X > 1.5 && X < 2.5 && Y > 1.5 || Y > 1.5 && Y < 2.5 && X > 1.5) return { mat: 'gilt', tone: .4 }; return { tone: (noise(u * 13, v * 17, 5) - .5) * .16 - .06 }; };
/** One half of the leaves with its board, lying to one side of the spine. `a` is how far it has swung over, 0 flat on the right, PI flat on the left. `h` is how thick it is. */
function half(m: Model, F: Frame, a: number, h: number, g: number, side: number) {
  const f = rot(F, 0, 0, a), up = side; /* the board outside, the leaves on it */ m.box('hide', moved(f, [W / 2 + .7, -up * .7, 0]), [W / 2 + 1.3, .8, D + 1.5], { group: g, frag: board });
  /* the leaves rise from the spine, then fall away to the edge */ const top = (x: number) => h * (x < 2.4 ? .45 + .55 * Math.sin(x / 2.4 * Math.PI / 2) : 1) + Math.sin(Math.min(1, x / W) * Math.PI) * 1.1 - x / W * .5;
  m.grid('leaf', 22, 24, (u, v) => at(f, [u * W, up * (.1 + top(u * W)), lerp(-D, D, v)]), { group: g + 2, frag: write(side) });
  for (const z of [-1, 1]) m.grid('leaf', 14, 3, (u, v) => at(f, [u * W, up * (.1 + top(u * W) * v), z * D]), { group: g + 3, frag: (_: number, v: number) => ({ tone: (v * 5 % 1 > .5 ? -.45 : -.1) }) }); m.grid('leaf', 14, 3, (u, v) => at(f, [W, up * (.1 + top(W) * v), lerp(-D, D, u)]), { group: g + 3, frag: (_: number, v: number) => ({ tone: (v * 5 % 1 > .5 ? -.45 : -.1) }) });
}
/** `t` how far it is open, `l` a leaf on its way over, 0 none. */
function tome({ t, l }: { t: number; l: number }): Model {
  const m = new Model(), stone = (y: number, z: number, q: V3, g: number, s: number, a = 0) => m.box('ashlar', rot(frame([0, y, z]), a), q, { group: g, frag: worn(s, q[0] * 2, q[1] * 2, .82) });
  /* two steps, a pier with a blind arch cut in it, two small columns, and the desk leaning towards you */ stone(1.5, 1, [27, 1.5, 15], 1, 3); stone(4.2, 0, [23, 1.2, 12], 2, 6); stone(13, -2, [13, 8, 6.4], 3, 9); m.plate('void', frame([0, 6, 4.5]), [[-5, 0], [-5, 7], [0, 12], [5, 7], [5, 0]], .5, { group: 4 }); m.box('gilt', rot(frame([0, 11.4, 5.2]), 0, 0, Math.PI / 4), [1.7, 1.7, .6], { group: 9 });
  for (const s of [-1, 1]) m.loft('ashlar', frame([s * 18.4, 5.2, 5]), [{ y: 0, rx: 3, rz: 3 }, { y: 1.4, rx: 2.1, rz: 2.1 }, { y: 10, rx: 1.9, rz: 1.9 }, { y: 12, rx: 3.2, rz: 3.2 }], { group: 6 + s, seg: 12 }); stone(UP - 3, 0, [30, 1.6, 18], 8, 12, LEAN); m.box('gilt', moved(rot(frame([0, UP - 3, 0]), LEAN), [0, 2.4, 19]), [30, 1.6, 1.1], { group: 10, frag: (u: number) => ({ tone: Math.abs(u * 8 % 1 - .5) < .08 ? -.4 : .2 }) });
  const e = t * t * (3 - 2 * t), F = moved(rot(frame([0, UP + Math.sin(e * Math.PI) * 1.5, 0]), LEAN), [lerp(-W / 2, 0, e), .9 + e * 1.2, -.6]);
  half(m, F, 0, lerp(TH * .5, TH * .5, e), 20, 1); half(m, moved(F, [0, lerp(TH + 1.2, 0, e), 0]), lerp(0, Math.PI, e), TH * .5, 30, -1); m.limb('hide', at(F, [-.3, lerp(TH * .5, -.6, e), -D - 1.4]), at(F, [-.3, lerp(TH * .5, -.6, e), D + 1.4]), lerp(4, 1.7, e), lerp(4, 1.7, e), { group: 40 });
  if (t < .12) for (const z of [-7, 7]) m.box('gilt', moved(F, [W + .6, TH * .5 + .4, z]), [1.6, TH * .5 + 1.4, 1.7], { group: 42, frag: () => ({ tone: .4 }) });
  /* a red ribbon hangs out of it */ m.grid('wax', 2, 8, (u, v) => at(F, [1.4 + u * 1.8, lerp(TH * .5 + .6, -1.6, v * v), D + .3 + Math.sin(v * 2) * 2.6]), { group: 43 });
  if (l > 0) { /* one leaf turns by itself: its free edge lags behind */ const a = l * Math.PI; m.grid('leaf', 14, 10, (u, v) => { const q = a - Math.sin(l * Math.PI) * .9 * (1 - u) * (l < .5 ? -1 : 1) * .5 - Math.sin(l * Math.PI) * u * u * .55, r = u * (W - .8); return at(F, [Math.cos(q) * r, TH * .5 + .7 + Math.sin(q) * r, lerp(-D + .6, D - .6, v)]); }, { group: 50, frag: write(l < .5 ? 1 : -1) }); }
  return m;
}
const src = ['tools/bake/slice/tome.ts', 'tools/bake/slice/haunts.ts', 'tools/bake/slice/foes.ts', 'tools/bake/styleA.ts'];
export const tomes: Record<string, Char & { src: string[] }> = { S_tome: { style: T, build: tome, size: 128, dirs: 1, src, anims: { open: { n: 10, fps: 15, pose: t => ({ t: t * 10 / 9, l: 0 }) }, leaf: { n: 10, fps: 12, pose: t => ({ t: 1, l: (t * 10 + .5) / 10 }) } } } };
