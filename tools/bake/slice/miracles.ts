// What the miracles look like: solid things are modelled and take the light of the world, things made of light or fire are painted.
import { type V3, add, lerp, clamp, frame, rot, at, moved, TAU, noise } from '../math.ts';
import { Model } from '../mesh.ts'; import type { Style } from '../raster.ts'; import type { Char } from '../registry.ts'; import { Img } from '../png.ts'; import { Cel, type P } from '../cel.ts'; import type { Fx } from '../fx.ts';
import { keys } from '../rig.ts'; import { S } from './foes.ts'; import { hound, type HP } from './drafts.ts'; import { HALOS } from '../../../src/slice/sizes.ts';
const O = frame([0, 0, 0]), SP = .616, src = ['tools/bake/slice/miracles.ts', 'tools/bake/slice/foes.ts', 'tools/bake/styleA.ts'];
export const miracles: Record<string, Char & { src: string[] }> = {};

// ---------------------------------------------------------------- Whirling Axes: a headsman's axe, thrown flat. It spins about its own middle
const AIR: Style = { ...S, floor: false, shadow: .16, ao: .25, base: .3, contrast: 1.08 };
const axe = (t: number) => {
  const m = new Model(), A = moved(rot(rot(O, -1.24, 0, 0), 0, 0, -t * TAU), [0, -3, 0]); // it lies nearly flat, its face turned a little to you, and turns in its own plane
  m.limb('leather', at(A, [0, -15, 0]), at(A, [0, 13, 0]), 1.25, 1.1, { group: 1, frag: (_, w) => (w < .34 && Math.floor(w * 26) % 2 ? { tone: -.35 } : undefined) }); m.ball('bronze', moved(A, [0, -15.6, 0]), 1.9, { group: 2 }); m.limb('iron', at(A, [0, 13, 0]), at(A, [0, 17.4, 0]), 1.3, .25, { group: 3 }); m.box('iron', moved(A, [.2, 8.6, 0]), [2.1, 4.2, 1.9], { group: 3 });
  /* the blade: a deep beard below, a horn above, and an edge as long as a forearm */ const edge: [number, number][] = []; for (let i = 0; i <= 10; i++) { const a = lerp(-1.18, 1.02, i / 10); edge.push([3.4 + Math.cos(a) * 10.4, 7.6 + Math.sin(a) * 13.4]); }
  /* dark steel to where the smith stopped polishing, then a bright edge as wide as two fingers */ m.plate('steel', A, [[1.6, 5.2], [4.6, 1.2], ...edge.map(([x, y]): [number, number] => [x - 2.1, y]), [5, 14.6], [1.6, 12.2]], 1.7, { group: 4, frag: (u, w) => ({ tone: -.2 + (noise(u * 9, w * 9, 3) - .5) * .5 }) }); m.plate('blade', A, [...edge, ...edge.map(([x, y]): [number, number] => [x - 2.6, y]).reverse()], 1.1, { group: 6, frag: () => ({ tone: -.12 }) });
  /* and a short spike behind, or it would not be balanced */ m.plate('steel', A, [[-1.6, 11], [-1.6, 6.6], [-7.4, 9.4]], 1.4, { group: 5 }); return m;
};
miracles.S_axe = { style: AIR, size: 72, dirs: 1, src, build: (p: { t: number }) => axe(p.t), anims: { spin: { n: 12, fps: 24, pose: t => ({ t }) } } };

// ---------------------------------------------------------------- Grave Hounds: bones around a green fire
const G: Style = { ...S, mats: { ...S.mats, wake: { ramp: ['#2c4a2c', '#5f8f45', '#a9cb6a', '#f0f7c0'], gain: 1.2, glow: 1, edge: 0 } } };
const at0 = (): HP => ({ y: 15.5, pitch: 0, feet: [[3.6, 0, 10], [-3.6, 0, 8], [3.2, 0, -12], [-3.2, 0, -9]], hp: .1, hy: 0, jaw: .15, tail: .5, ph: 0, ally: true });
const swing = (t: number, o: number, len: number, up: number): [number, number] => { const a = TAU * (t + o); return [Math.cos(a) * len, Math.max(0, Math.sin(a)) * up]; };
miracles.S_ghound = { style: G, size: 128, src: [...src, 'tools/bake/slice/drafts.ts'], build: (p: HP) => hound(p), anims: {
  /** A full gallop: both hind legs drive together, the back bends and opens. */
  run: { n: 8, fps: 16, pose: t => { const p = at0(); p.feet = [0, .13, .46, .58].map((o, i) => { const [z, y] = swing(t, o, 10.5, 7), s = i % 2 ? -1 : 1; return [s * 3.1, y, (i > 1 ? -9.5 : 9.5) + z] as V3; }); p.pitch = Math.sin(TAU * t) * .17; p.y = 15.4 + Math.cos(TAU * 2 * t) * 1.6; p.hp = .1 - Math.sin(TAU * t) * .16; p.jaw = .25 + .14 * Math.sin(TAU * 2 * t); p.tail = .12; p.ph = t; return p; } },
  /** It drops its shoulders, snaps, and tears its head to the side. */
  bite: { n: 8, fps: 16, pose: t => { const p = at0(), [y, pi, j, z, hy, hp] = keys(t, [[0, 15, 0, .2, 0, 0, .05], [.2, 12, .12, .9, -4, -.2, -.35], [.42, 15.5, -.2, 1.1, 7, 0, .1], [.52, 14.4, -.1, .02, 9, .15, .3], [.68, 13.6, 0, .02, 6, .6, .34], [.82, 14, 0, .04, 4, -.45, .28], [1, 15, 0, .2, 0, 0, .1]]); p.y = y; p.pitch = pi; p.jaw = j; p.z = z; p.hy = hy; p.hp = hp; p.feet = [[3.8, 0, 10 + z * .9], [-3.8, 0, 8 + z * .6], [3.4, 0, -11 + z * .2], [-3.4, 0, -9 + z * .1]]; p.tail = .8; p.ph = t; return p; } },
  /** At your heel: it breathes, looks about, and its tail never rests. */
  heel: { n: 8, fps: 7, pose: t => { const p = at0(); p.y = 15.3 + Math.sin(TAU * t) * .45; p.hy = Math.sin(TAU * t) * .32; p.hp = .02 + Math.cos(TAU * t) * .05; p.jaw = .2 + .12 * Math.sin(TAU * 2 * t); p.tail = .55; p.ph = t; return p; } },
} };

// ---------------------------------------------------------------- things of light and fire
const done = (col: Img, ox: number, oy: number): Fx => ({ col, ox, oy }), EMB = ['#4a1420', '#a83427', '#f0762a', '#ffc35c', '#fff6d8'], JUD = ['#3a2a6e', '#5b6fd0', '#a9c8ff', '#eaf3ff', '#ffffff'], GILT = ['#80501b', '#eabd4f', '#fff0ae'];
/** Cinder Moth, seen from above: four wings of flame on a white-hot body. `d` is where it flies, `f` how far its wings are up. */
export function moth(d: number, f: number): Fx {
  const W = 29, H = 25, ox = 14, oy = 13, c = new Cel(W, H), a = d / 8 * TAU, sx = Math.sin(a), cz = Math.cos(a), k = [1, .72, .3, .62][f], lift = [0, 2, 4.4, 1.4][f];
  /* along the body and across it, on the floor plane; the tips of the wings rise as they beat */ const at2 = (l: number, w: number, h: number): P => [ox + .5 + sx * l + cz * w, oy + .5 + (cz * l - sx * w) * .74 - h, 1];
  const wing = (s: number, g: number, col: string, q: number) => { c.part(g, col, [at2(1.6 * q, 0, 0), at2(5.4 * q, s * 6 * k * q, lift), at2(4 * q, s * 9.6 * k * q, lift * 1.3), at2(.2, s * 8 * k * q, lift), at2(-.6, s * 1, 0)], 1).part(g, col, [at2(0, 0, 0), at2(-.8 * q, s * 6.8 * k * q, lift * .9), at2(-4.6 * q, s * 6.4 * k * q, lift), at2(-5.6 * q, s * 3 * k * q, lift * .5), at2(-3, 0, 0)], 1); };
  for (const s of [-1, 1]) wing(s, 1, EMB[1], 1.16); for (const s of [-1, 1]) wing(s, 2, EMB[2], .94); for (const s of [-1, 1]) wing(s, 3, EMB[3], .58);
  const b = at2(3.6, 0, 0), e = at2(-4, 0, 0); c.line(EMB[4], [[Math.round(b[0] - .5), Math.round(b[1] - .5)], [Math.round(e[0] - .5), Math.round(e[1] - .5)]], 1); for (const s of [-1, 1]) { const h = at2(6.2, s * 2, 1); c.dot(EMB[3], [Math.round(h[0] - .5), Math.round(h[1] - .5)]); } return done(c.img(), ox, oy);
}
/** Halo: a saint's nimbus used as a blade. Two rings, eight bars between them and eight hooked teeth outside, flat in the air, with an edge of its own below. */
export function halo(size: number, f: number): Fx {
  const r = HALOS[size], R = r + 5, W = Math.ceil(R) * 2 + 3, H = Math.ceil(R * SP) * 2 + 7, ox = W >> 1, oy = (H >> 1) - 1, im = new Img(W, H), spin = -f / 4 * TAU / 8, T = 2.1 + r * .03;
  const kind = (i: number, j: number): number => { const u = i - ox, w = (j - oy) / SP, d = Math.hypot(u, w), a = Math.atan2(w, u) + spin, q = ((a / TAU * 8) % 1 + 1) % 1; if (d <= r && d >= r - T * 1.5) return d > r - T * .55 ? 3 : d > r - T * 1.05 ? 4 : 2; if (d > r && d < r + 5.4 * Math.pow(1 - q, 1.6) - .4 && q < .62) return d < r + 2.4 ? 3 : 2; if (d < r * .56 && d > r * .56 - T * .9) return d > r * .56 - T * .5 ? 3 : 2; const lat = Math.abs(q - .5) / 8 * TAU * d; if (d > r * .5 && d < r - T && lat < 1.05) return d < r * .7 && lat < .75 ? 5 : 2; return 0; };
  const C = ['', JUD[0], JUD[1], JUD[3], JUD[2], GILT[1]]; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = kind(i, j); if (k) im.hex(i, j, C[k]); else if (j > 1 && kind(i, j - 1)) im.hex(i, j, JUD[0]); } return done(im, ox, oy);
}
/** What is left where it turned or was struck: a ring of light thrown off, thin and gone at once. */
export function peal(f: number): Fx { const S2 = 91, H = 61, ox = 45, oy = 30, im = new Img(S2, H), r = [15, 27, 36, 42][f], w = [5, 3.4, 2, 1][f]; for (let j = 0; j < H; j++) for (let i = 0; i < S2; i++) { const d = Math.hypot(i - ox, (j - oy) / SP); if (Math.abs(d - r) > w) continue; const a = (Math.atan2((j - oy) / SP, i - ox) / TAU * 12 + 24) % 1; if (f > 1 && a < [0, 0, .3, .55][f]) continue; im.hex(i, j, f < 2 ? (Math.abs(d - r) < w * .45 ? JUD[4] : JUD[2]) : f === 2 ? JUD[2] : JUD[1]); } return done(im, ox, oy); }
const ICE = ['#173a4a', '#2f8a9e', '#6fd0d8', '#bdf2ee', '#ffffff'], BONE = ['#3b2d2c', '#9d8562', '#ede2bb', '#fffbe6'];
/** Where a moth lands it opens into a great moth of fire for an instant, then the wings tear into tongues and go out. */
export function sear(v: number, f: number): Fx {
  const W = 63, H = 55, ox = 31, oy = 32, c = new Cel(W, H), q = [.5, 1, 1.12, 1.18][f] ?? 1.2, tilt = [-.22, .2][v];
  const at2 = (x: number, y: number): P => { const s = Math.sin(tilt), k = Math.cos(tilt); return [ox + .5 + (x * k - y * s) * q, oy + .5 + (x * s + y * k) * q, 1]; };
  const wing = (s: number, g: number, col: string, k: number, cut: number) => { const w = (pts: [number, number][]) => pts.map(([x, y]) => at2(s * x * k, y * k + (1 - k) * -2)); if (cut < .5) c.part(g, col, w([[1, 0], [6, -13], [15, -22], [24, -21], [22, -12], [15, -4], [5, 1]]), 1).part(g, col, w([[1, 0], [9, 1], [17, 5], [17, 12], [11, 17], [8, 11], [3, 7]]), 1); else c.part(g, col, w([[17, -15], [21, -25], [25, -20], [22, -12]]), 1).part(g, col, w([[8, -9], [11, -19], [14, -12], [12, -6]]), 1).part(g, col, w([[11, 8], [15, 5], [17, 11], [12, 15]]), 1); };
  if (f < 3) { const L = [[1, 1], [2, .8], [3, .56], [4, .3]].slice(f === 2 ? 0 : 0, f === 2 ? 3 : 4); for (const [i, k] of L) for (const s of [-1, 1]) wing(s, i, EMB[f === 2 ? i - 1 || 1 : i], k, 0); c.part(5, f === 2 ? EMB[3] : EMB[4], [at2(0, -9), at2(2.4, 0), at2(0, 11), at2(-2.4, 0)], 1); }
  else for (const [i, k] of f === 3 ? [[1, 1.05], [2, .92]] : [[1, 1.1]]) for (const s of [-1, 1]) wing(s, i, EMB[f === 3 ? i : 1], k, 1);
  return done(c.img(), ox, oy);
}
/** A hound's bite: two curved rows of teeth, the fangs longest, that snap shut on one bright line. */
export function fang(f: number): Fx {
  const W = 33, H = 31, m = 16.5, c = new Cel(W, H), gap = [8.5, 2.2, 0][f] ?? 0; if (f < 3) for (const s of [-1, 1]) for (const [x0, len, w] of [[-8.6, 9.5, 2.2], [-3, 5, 1.7], [2.8, 5, 1.7], [8.4, 9.5, 2.2]]) { const x = m + x0 + (s > 0 ? 1.4 : 0), base = m + s * (gap + 7.5 - Math.abs(x0) * .22), tip = base - s * len, lean = -Math.sign(x0) * 1.6; c.part(1, BONE[0], [[x - w - 1, base + s, 1], [x + w + 1, base + s, 1], [x + lean, tip - s * 1.8, 1]], 1).part(2, BONE[2], [[x - w, base, 1], [x + w, base, 1], [x + lean, tip, 1]], 1).part(3, BONE[3], [[x - w, base, 1], [x - w + 1.7, base, 1], [x + lean, tip, 1]], 1); }
  if (f > 1) { const L = [13, 15, 9][f - 2], w = [1.6, 1.1, .6][f - 2]; c.part(5, f === 4 ? BONE[1] : BONE[3], [[m - L, m, 1], [m, m - w, 1], [m + L, m, 1], [m, m + w, 1]], 1); } return done(c.img(), m | 0, m | 0);
}
/** Ice driven up through the floor by the burst of a dash. `d` in eighths is the way it leans: always outward. */
export function rimeup(d: number, f: number): Fx {
  const W = 45, H = 44, ox = 22, oy = 33, c = new Cel(W, H), a = d / 8 * TAU, sx = Math.sin(a), cz = Math.cos(a), k = [.55, 1.12, 1, 1, .5][f] ?? 0;
  if (f < 5) for (const [o, h, w, l] of [[-7, 13, 3, .55], [6, 16, 3.4, .5], [-1, 25, 4.4, .42]] as number[][]) { const x = ox + .5 + cz * o, y = oy - sx * o * SP * .8, H2 = h * k, tx = x + sx * H2 * l, ty = y - H2 * (1 - .18 * Math.abs(sx)) + cz * H2 * l * .5; const g = c.part(1, ICE[0], [[x - w - 1, y + 1, 1], [x, y + 3, 1], [x + w + 1, y + 1, 1], [tx, ty - 2, 1]], 1); g.part(2, ICE[f === 0 ? 3 : 2], [[x - w, y, 1], [x, y + 2, 1], [x + w, y, 1], [tx, ty, 1]], 1).part(3, ICE[f < 2 ? 4 : 3], [[x - w, y, 1], [x - w * .2, y + 1, 1], [tx, ty, 1]], 1).part(4, ICE[1], [[x + w * .35, y + 1, 1], [x + w, y, 1], [tx, ty, 1]], 1); if (f === 3) c.line(ICE[0], [[x - w * .4, y - H2 * .3], [x + w * .5, y - H2 * .42]]); }
  else { const r = [0, 1, 2, 3, 4, 5]; for (const i of r) { const x = Math.round(ox + (i - 2.5) * 4.6 + (f - 5) * (i - 2.5)), y = Math.round(oy - 2 - (i * 7 % 5) + (f - 5) * 3); c.dot(ICE[f === 5 ? 3 : 2], [x, y], [x + 1, y]); if (f === 5) c.dot(ICE[4], [x, y - 1]); } } return done(c.img(), ox, oy);
}
void add; void clamp;
