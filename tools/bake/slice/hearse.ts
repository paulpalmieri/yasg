// The Hearse: two dead horses under black cloth, and the coach they pull. Both turn round the hitch between them, so the coach swings out behind the team.
import { type V3, add, sub, mix, lerp, smooth, clamp, frame, rot, at, aim, moved, dirOf, ik, reach, TAU, type Frame } from '../math.ts';
import { Model } from '../mesh.ts'; import type { Style } from '../raster.ts'; import type { Char } from '../registry.ts'; import { S } from './foes.ts'; import { MOURN } from './mourners.ts';
const H: Style = { ...S, mats: { ...S.mats, ...MOURN,
  lacquer: { ramp: ['#08070d', '#11101b', '#1c1b2a', '#2a2a3d', '#403f55', '#6f6c86'], spec: .42, gloss: 26, gain: .96, bias: -.08, edge: 1 },
  pall: { ramp: ['#08070d', '#12111c', '#1f1e2f', '#312f47', '#4a4863', '#6d6b88'], gain: 1.06, bias: -.04, edge: 1 },
  box: { ramp: ['#3a1f1a', '#5f3423', '#8c5532', '#b97c48', '#dba568'], gain: 1.25, bias: .12, weight: 1.6 },
  trim: { ramp: ['#24110f', '#4d2a14', '#80501b', '#bd842a', '#eabd4f'], spec: .4, gloss: 12, gain: 1.15, weight: 1.7 },
  coin: { ramp: ['#80501b', '#bd842a', '#eabd4f', '#fff0ae'], gain: 1.3, bias: .2, weight: 1.6 }, glint: { ramp: ['#eabd4f', '#fff0ae', '#fffbe6'], glow: .8, bias: .3, weight: 1.8 },
  plume: { ramp: ['#15111d', '#2a2236', '#443851', '#645370', '#8b7b94'], gain: 1.2, weight: 1.4 },
} };
// ---------------------------------------------------------------- the team
interface Gait { feet: V3[]; y: number; pitch: number; nod: number; /** The mane and the cloth in the wind, 0 standing to 1 flat out. */ wind: number; ph: number }
/** One foot through a stride of length L: a third of it on the ground, then through the air. */
const foot = (t: number, L: number, lift: number): [number, number] => { t = ((t % 1) + 1) % 1; if (t < .3) return [L * (.5 - t / .3), 0]; const u = (t - .3) / .7; return [L * (smooth(u) - .5), Math.sin(Math.PI * u) * lift]; };
/** Flat out: the hind feet land one after the other, then the front ones. */
const gallop = (t: number): Gait => { const f = (o: number, L: number, k: number) => foot(t + o, L, k), F: [number, number][] = [f(.5, 27, 9), f(.38, 27, 9), f(0, 26, 7), f(.9, 26, 7)]; return { feet: [[3.6, F[0][1], 13 + F[0][0]], [-3.6, F[1][1], 13 + F[1][0]], [3.6, F[2][1], -11 + F[2][0]], [-3.6, F[3][1], -11 + F[3][0]]], y: 29 + Math.sin(TAU * (t + .1)) * 1.7, pitch: Math.sin(TAU * (t + .3)) * .12, nod: .1 + Math.sin(TAU * (t + .4)) * .14, wind: 1, ph: t }; };
/** Waiting to be let go: one horse beats the ground, its head goes up and down. */
const paw = (t: number, lead: boolean): Gait => { const k = lead ? Math.max(0, Math.sin(TAU * t)) : 0, d = lead ? Math.sin(TAU * t + 1.2) : 0; return { feet: [[3.6, k * 13, 14 + d * 9], [-3.6, 0, 9], [3.6, 0, -11], [-3.6, 0, -8]], y: 28.4, pitch: -.04, nod: lead ? -.05 + Math.sin(TAU * t) * .38 : .3 + Math.sin(TAU * t + 2) * .22, wind: .12, ph: t }; };
/** The lane is set: they go up on their hind legs. `t` is how far up. */
const rear = (t: number, o = 0): Gait => ({ feet: [[3.6, 21 * t + 4 * o, 13 - 2 * o], [-3.6, 17 * t - 3 * o, 15 + 3 * o], [3.6, 0, -9], [-3.6, 0, -6]], y: 29 + 4 * t, pitch: -.66 * t, nod: -.1 + .5 * t, wind: .3, ph: .2 + o * .3 });
/** Thrown down, legs in the air. */
const flail = (t: number): Gait => { const k = (o: number) => Math.sin(TAU * (t + o)); return { feet: [[3.6, 9 + k(0) * 5, 16 + k(.2) * 5], [-3.6, 13 + k(.4) * 5, 13 + k(.6) * 5], [3.6, 9 + k(.5) * 5, -15 + k(.7) * 5], [-3.6, 12 + k(.1) * 5, -12 + k(.3) * 5]], y: 29, pitch: 0, nod: .1 + k(.25) * .35, wind: .5, ph: t }; };
function horse(m: Model, F0: Frame, g: Gait, id: number) {
  const B = rot(moved(F0, [0, g.y, 0]), g.pitch), W = (q: V3) => at(F0, q), G = id * 100, up = dirOf(B, [0, 1, 0]), fw = dirOf(B, [0, 0, 1]);
  // barrel: ribs show at the chest, the cloth hides the rest
  const R = aim(at(B, [0, -1, -15]), fw, up); m.loft('bone', R, [{ y: 0, rx: 4, rz: 4.6 }, { y: 6, rx: 5.6, rz: 6.6 }, { y: 16, rx: 5.6, rz: 7 }, { y: 25, rx: 5.2, rz: 6.8 }, { y: 29, rx: 3.6, rz: 5 }], { group: G + 1, frag: (u, w) => (w * 8.5 % 1 > .55 ? { mat: 'void' } : undefined) });
  // legs
  for (let i = 0; i < 4; i++) { const s = i % 2 ? -1 : 1, hind = i > 1, h = at(B, hind ? [s * 3.8, -2, -11] : [s * 3.8, -4, 10.5]), f = reach(h, W(add(g.feet[i], [0, 1.8, 0])), hind ? 28 : 25.4), z = (q: V3): V3 => dirOf(F0, q);
    if (hind) { const hock = add(f, z([0, 10, -3.4])), kn = ik(h, reach(h, hock, 18.6), 9.6, 9.4, z([s * .2, 0, 1])); m.limb('bone', h, kn, 3.2, 2, { group: G + 10 + i }); m.limb('bone', kn, hock, 2, 1.5, { group: G + 10 + i }); m.limb('bone', hock, f, 1.6, 1.15, { group: G + 10 + i }); }
    else { const kn = ik(h, f, 12.4, 13.2, z([s * .1, 0, 1])); m.limb('bone', h, kn, 2.6, 1.7, { group: G + 10 + i }); m.ball('bone', frame(kn), 1.9, { group: G + 10 + i }); m.limb('bone', kn, f, 1.5, 1.15, { group: G + 10 + i }); }
    m.loft('iron', frame(add(f, [0, -1.9, 0])), [{ y: 0, rx: 2.3, rz: 2.5 }, { y: 2.6, rx: 1.6, rz: 1.7 }], { group: G + 10 + i, seg: 10 }); }
  // the cloth: to the knees, torn at the hem, lifted by the wind
  const hang = (z: number) => 13.5 + (z < -9 ? 1 : 0), cloth = (u: number, w: number): V3 => { const a = (u - .5) * 2, z = lerp(-18, 14.5, w), s = Math.sign(a), k = Math.abs(a), over = Math.min(1, k / .42), q = Math.max(0, (k - .42) / .58), wide = 6.6 - Math.max(0, w - .8) * 6 - Math.max(0, .14 - w) * 9, sway = Math.sin(TAU * (g.ph * 1 + w * 1.3) + (s > 0 ? 0 : 1.7)) * (.5 + g.wind * 1.1) * q; return at(B, [s * (Math.sin(over * Math.PI / 2) * wide + q * 1.4 + sway * .5), Math.cos(over * Math.PI / 2) * 7.4 - .4 - q * hang(z) * (1 - g.wind * .1), z - q * g.wind * 3.4 + sway * .4]); };
  m.grid('pall', 22, 14, cloth, { group: G + 20, frag: (u, w) => { const k = Math.abs(u - .5) * 2, j = Math.abs((w * 5.2 + (u > .5 ? .3 : 0)) % 1 - .5) * 2; if (k > .8 + j * .2) return { cut: true }; if (Math.abs(k - .7) < .035) return { mat: 'trim' }; return k > .74 ? { tone: -.1 } : undefined; } });
  // neck and head
  const n0 = at(B, [0, 3, 13]), HD = rot(moved(B, [0, 15.5 - g.nod * 5, 24.5 + g.nod * 4]), .95 + g.nod), n1 = at(HD, [0, .2, -2.6]), mid = add(mix(n0, n1, .5), dirOf(B, [0, 1.6, -1.6])); m.tube('bone', [n0, mix(n0, mid, .6), mid, mix(mid, n1, .6), n1], q => lerp(4, 2.5, q), { group: G + 30, frag: (_, w) => (w * 7 % 1 > .62 ? { tone: -.34 } : undefined) });
  m.grid('pall', 10, 6, (u, w) => { const a = (u - .5) * 3.6, c = mix(n0, mid, w * 1.15), r = lerp(5.4, 4, w); return add(c, dirOf(B, [Math.sin(a) * r, Math.cos(a) * r * .8 + 1, -Math.cos(a) * r * .5])); }, { group: G + 21, frag: (u, w) => (Math.abs(w - .92) < .1 ? { mat: 'trim' } : undefined) });
  for (let i = 0; i < 5; i++) { const q = i / 4, c = add(mix(n0, n1, .22 + q * .74), dirOf(B, [0, 2.6, -2.2])); m.limb('plume', c, add(c, dirOf(B, [Math.sin(TAU * (g.ph + q * .4)) * 1.3, 2.4 - g.wind * 1.2, -4.4 - g.wind * 3.4])), 1.5, .4, { group: G + 32 }); }
  m.ball('bone', moved(HD, [0, .3, .6]), [3.3, 3.5, 4.4], { group: G + 40 }); const sn = aim(at(HD, [0, -.2, 2.6]), dirOf(HD, [0, -.08, 1]), dirOf(HD, [0, 1, 0])); m.loft('bone', sn, [{ y: -1, rx: 3, rz: 3 }, { y: 4, rx: 2.3, rz: 2.4 }, { y: 10, rx: 1.9, rz: 1.9 }, { y: 13.6, rx: 1.6, rz: 1.4 }], { group: G + 40, frag: (_, w) => (w > .52 && w < .62 ? { mat: 'leather' } : undefined) });
  const jw = aim(at(HD, [0, -2.5, 1.6]), dirOf(HD, [0, -.16, 1]), dirOf(HD, [0, 1, 0])); m.loft('bone', jw, [{ y: 0, rx: 2, rz: 1.2 }, { y: 6, rx: 1.3, rz: .9 }, { y: 11, rx: .9, rz: .6 }], { group: G + 41, frag: () => ({ tone: -.2 }) });
  for (const s of [-1, 1]) { m.mark(at(HD, [s * 2.4, .9, 3.2]), '#0b0810', 0, [[0, 0], [s, 0], [0, 1], [0, -1]], 3); m.mark(at(HD, [s * 2.4, .9, 3.2]), '#ff8a35', 1, [[0, 0]], 3.3); m.limb('bone', at(HD, [s * 1.5, 2.4, -2]), at(HD, [s * 2.2, 5.6, -2.6]), 1, .4, { group: G + 40 }); }
  // the plume on its brow
  const q0 = at(HD, [0, 3, 0]); for (const [x, l] of [[0, 13], [1.6, 10], [-1.6, 10]]) { const tip = add(q0, dirOf(B, [x * 1.5 + Math.sin(TAU * g.ph) * .8, l, -1 - g.wind * 6])); m.tube('plume', [q0, add(mix(q0, tip, .5), dirOf(B, [0, 1.6, 0])), tip], w => lerp(1, 2.5, Math.sin(w * Math.PI * .8)), { group: G + 42, seg: 6 }); } m.ball('trim', frame(q0), 1.3, { group: G + 43 });
  const T: V3[] = [0, 1, 2, 3].map(i => at(B, [Math.sin(TAU * (g.ph - i * .14)) * i * .8, 3 - i * lerp(4.6, 1.8, g.wind), -16 - i * lerp(1.6, 4.4, g.wind)])); m.tube('plume', T, w => lerp(1.4, 2.1, Math.sin(w * Math.PI)) * (1 - w * .4), { group: G + 34, seg: 6 });
}
/** Where the horses stand from the hitch: that far ahead, that far apart. */
const AHEAD = 24, APART = 8.6;
/** `t` 0 to 1: the legs go from under them, and they roll over to either side. */
function fallen(t: number, kick: number, die = 0): Model {
  const m = new Model(), k = smooth(clamp(t * 1.15)); for (const s of [-1, 1]) { /* both go over to the same side, one half on top of the other */ const F = rot(rot(frame([s * APART + (s > 0 ? 9 : 1) * k, lerp(0, s > 0 ? 7 : 10, k), AHEAD + (s > 0 ? -4 : 9) * k]), 0, (s > 0 ? -.34 : .3) * k), .5 * Math.sin(k * Math.PI), 0, -(s > 0 ? 1.5 : 1.26) * k); horse(m, F, k < .3 ? gallop(.3) : flail(kick + (s > 0 ? 0 : .37)), s > 0 ? 2 : 1); }
  m.limb('coffin', [0, 13 - 11 * k, -3], [3 * k, 20 - 17 * k, 38 - 6 * k], 1.25, 1.25, { group: 5 }); if (die) m.shatter(die, 7, 1.5); return m;
}
function team(a: Gait, b: Gait): Model {
  const m = new Model(); horse(m, frame([-APART, 0, AHEAD]), a, 1); horse(m, frame([APART, 0, AHEAD]), b, 2);
  m.tube('coffin', [[0, 13, -3], [0, 15, 12], [0, 18, 34], [0, 21, 40]], () => 1.25, { group: 5 }); m.limb('coffin', [-13, 17, 5], [13, 17, 5], 1.2, 1.2, { group: 6 }); m.limb('trim', [-APART, 20, 39], [APART, 20, 39], .8, .8, { group: 7 }); return m;
}
// ---------------------------------------------------------------- the coach
/** A wheel in the frame's x/y plane, turned by `a`. */
function wheel(m: Model, f: Frame, r: number, a: number, g: number) {
  const P = (q: number, k: number, z = 0) => at(f, [Math.cos(q) * k, Math.sin(q) * k, z]); m.grid('lacquer', 20, 4, (u, w) => { const q = u * TAU, c = w * TAU; return P(q, r + Math.cos(c) * 1.05, Math.sin(c) * 1.15); }, { group: g }); for (let i = 0; i < 6; i++) { const q = a + i / 6 * TAU; m.limb('trim', P(q, 1.4), P(q, r - .4), .72, .62, { group: g + 1 }); } m.ball('trim', { ...f }, [2, 2, 1.7], { group: g + 2 });
}
interface Ride { /** How far the wheels have turned, in radians. */ roll: number; /** It rocks from side to side. */ sway?: number; /** On its side: 0 upright, 1 lying. */ over?: number; /** Without its driver. */ alone?: boolean; whip?: number; die?: number }
function coach(p: Ride): Model {
  const m = new Model(), z0 = -27, Y = 9.5, body = frame([0, Y, z0]);
  for (const [z, r] of [[-15, 9.4], [14, 7.4]]) for (const s of [-1, 1]) wheel(m, { o: [s * 12.6, r + .8, z0 + z], x: [0, 0, 1], y: [0, 1, 0], z: [s, 0, 0] }, r, p.roll * 8.4 / r * (r > 8 ? 1 : 1), 10 + z + s * 2 + 40);
  m.box('iron', moved(body, [0, -.6, -15]), [12.4, .9, .9], { group: 1 }); m.box('iron', moved(body, [0, -1.6, 14]), [12.4, .9, .9], { group: 1 }); m.box('lacquer', moved(body, [0, 4.4, 0]), [9.8, 3, 21], { group: 2 }); m.box('trim', moved(body, [0, 7.8, 0]), [10.6, .8, 21.8], { group: 3 }); m.box('trim', moved(body, [0, 1.2, 0]), [10.2, .6, 21.4], { group: 3 });
  // the coffin on its bier, seen between the posts
  const C = aim([0, Y + 12.4, z0 - 15.5], [0, 0, 1], [0, 1, 0]); m.loft('box', C, [{ y: 0, rx: 5, rz: 4.6 }, { y: 20, rx: 7.4, rz: 5.2 }, { y: 30, rx: 5, rz: 4.6 }], { group: 4, seg: 6, noShadow: true }); m.limb('trim', at(C, [0, 6, 4.4]), at(C, [0, 25, 4.4]), .9, .9, { group: 5 }); m.limb('trim', at(C, [-3.6, 19.5, 4.4]), at(C, [3.6, 19.5, 4.4]), .9, .9, { group: 5 });
  // posts, a carved roof with a black valance, a finial on every corner
  for (const x of [-1, 1]) for (const z of [-20, 0, 20]) m.limb('lacquer', at(body, [x * 9, 8, z]), at(body, [x * 9, 25, z]), 1.2, 1.1, { group: 6 });
  m.grid('felt', 40, 3, (u, w) => { const q = u * 4, e = Math.floor(q) % 4, k = q - Math.floor(q), X = [lerp(-9.6, 9.6, k), 9.6, lerp(9.6, -9.6, k), -9.6][e], Z = [21, lerp(21, -21, k), -21, lerp(-21, 21, k)][e], d = w * (3.6 + Math.abs(Math.sin(u * 40 * Math.PI / 2)) * 3); return at(body, [X, 25.6 - d, Z]); }, { group: 7 });
  m.box('trim', moved(body, [0, 26, 0]), [11.2, .9, 22.6], { group: 8 }); m.grid('lacquer', 12, 10, (u, w) => { const a = (u - .5) * Math.PI, z = lerp(-21.6, 21.6, w), e = Math.pow(Math.min(1, (1 - Math.abs(w - .5) * 2) * 5), .5); return at(body, [Math.sin(a) * 10.4, 26.8 + Math.cos(a) * 5.2 * (.35 + e * .65), z]); }, { group: 9 });
  for (const x of [-1, 1]) for (const z of [-20.4, 20.4]) { const f = at(body, [x * 9.6, 27, z]); m.ball('trim', frame(f), 1.7, { group: 11 }); for (const q of [-1, 0, 1]) m.limb('plume', add(f, [0, 1, 0]), add(f, [q * 2, 7.6 - Math.abs(q) * 1.6, -1 - Math.abs(q)]), 1.3, .9, { group: 12 }); }
  m.limb('trim', at(body, [0, 32, -8]), at(body, [0, 40, -8]), .95, .95, { group: 13 }); m.limb('trim', at(body, [-3, 37, -8]), at(body, [3, 37, -8]), .95, .95, { group: 13 });
  // the box, its lamps and the man on it
  m.box('lacquer', moved(body, [0, 8, 24]), [8.6, 1, 4], { group: 14 }); m.box('lacquer', moved(body, [0, 3, 27.4]), [8, 4, .9], { group: 14 }); for (const s of [-1, 1]) { const l = at(body, [s * 11.6, 13, 21.5]); m.box('trim', frame(add(l, [0, 3.4, 0])), [2, .7, 2], { group: 15 }); m.ball('lamp', frame(l), [1.9, 2.7, 1.9], { group: 16, noShadow: true }); m.box('trim', frame(add(l, [0, -3.2, 0])), [1.7, .6, 1.7], { group: 15 }); }
  if (!p.alone) { const k = p.whip ?? 0, s = moved(body, [0, 9, 23]); m.loft('ashen', s, [{ y: 0, rx: 6.4, rz: 5.4, z: 1 }, { y: 6, rx: 5.4, rz: 4.6, z: .6 }, { y: 13, rx: 5.6, rz: 4, z: 1.4 }, { y: 16.5, rx: 3, rz: 2.8, z: 2.4 }], { group: 17, shape: th => 1 + Math.sin(th * 5) * .06 }); m.limb('ashen', at(s, [0, 5, 2]), at(s, [0, 1, 7.5]), 4.6, 3.8, { group: 17 });
    const h = moved(s, [0, 20.4, 3.4]); m.ball('ashen', h, [4.4, 4.6, 4.6], { group: 18 }); m.ball('void', moved(h, [0, -.6, 2.4]), [2.9, 3.4, 2.7], { group: 19 }); for (const x of [-1, 1]) m.mark(at(h, [x * 1.2, -.3, 5]), '#ff8a35', 1); /* a tall hat, as undertakers wear */ m.loft('lacquer', moved(h, [0, 3, -.6]), [{ y: 0, rx: 5.8, rz: 5.8 }, { y: .9, rx: 5.8, rz: 5.8 }, { y: 1, rx: 3.5, rz: 3.5 }, { y: 7.6, rx: 3.9, rz: 3.9 }], { group: 20 }); m.loft('ashen', moved(h, [0, 4, -.6]), [{ y: 0, rx: 3.75, rz: 3.75 }, { y: 1.5, rx: 3.75, rz: 3.75 }], { group: 21 });
    const h1 = at(s, [3.4, 8.4 + k * 9, 9 - k * 3]), h2 = at(s, [-3, 8, 9.6]); m.limb('ashen', at(s, [5, 13, 1]), h1, 2.4, 1.9, { group: 22 }); m.limb('ashen', at(s, [-5, 13, 1]), h2, 2.4, 1.9, { group: 22 }); m.ball('bone', frame(h1), 1.6, { group: 23 }); m.ball('bone', frame(h2), 1.6, { group: 23 }); m.tube('leather', [h1, add(h1, [2, 8 + k * 6, 5 - k * 9]), add(h1, [3, 11 + k * 8, 12 - k * 22])], w => lerp(.9, .5, w), { group: 24, seg: 5 }); }
  if (p.over) { const k = p.over, s = 1; /* it goes over the wheels of one side, and what was in it slides out */ const F = rot(frame([12.6 * s, 0, 0]), 0, 0, -s * Math.PI / 2 * k); m.transform({ ...F, o: add(F.o, [-12.6 * s * (1 - k) + 0 * k - 12.6 * s * k * .2, 0, 0]) }); m.transform(frame([-12.6 * s * (1 - k) * 0, Math.sin(Math.min(1, k) * Math.PI) * 3, 0]));
    if (k > .4) { const q = clamp((k - .4) / .6); m.marks = m.marks.filter(() => false); const d = frame([-14 * q - 6, 0, 2 + 8 * q]); const b = rot(moved(d, [0, 3, 0]), 1.45, .7, 0); m.loft('pall', b, [{ y: -11, rx: 5.6, rz: 2.4 }, { y: -4, rx: 4.6, rz: 3 }, { y: 4, rx: 5.2, rz: 3.2 }, { y: 8, rx: 3, rz: 2.4 }], { group: 60, shape: th => 1 + Math.sin(th * 5) * .1 }); for (const s of [-1, 1]) { const e = at(b, [s * 10, 8 + s * 4, -1.6]); m.limb('pall', at(b, [s * 4, 5, 0]), e, 2.1, 1.6, { group: 63 }); m.ball('bone', frame(e), 1.6, { group: 64 }); } m.ball('bone', moved(b, [0, 12, 0]), [3, 3.4, 3], { group: 61 }); m.loft('lacquer', rot(moved(d, [15, 1, 12]), .3, 0, .5), [{ y: 0, rx: 5.4, rz: 5.4 }, { y: .9, rx: 5.4, rz: 5.4 }, { y: 1, rx: 3.4, rz: 3.4 }, { y: 7, rx: 3.7, rz: 3.7 }], { group: 62 }); } }
  if (p.die) { /* its long gilded boards would fly about like cards */ m.parts = m.parts.filter(q => q.group !== 3 && q.group !== 8 && q.group !== 2); m.shatter(p.die, 11, 1.5); }
  if (p.sway) m.transform(rot(frame([0, 0, 0]), 0, 0, p.sway)); return m;
}
const src = ['tools/bake/styleA.ts', 'tools/bake/slice/hearse.ts', 'tools/bake/slice/foes.ts', 'tools/bake/slice/mourners.ts'], TIP = [.3, .72, 1.06, 1], one = { style: H, size: 260, src };
// ---------------------------------------------------------------- what it leaves: its coffin, and the gold in it
function grave(t: number): Model {
  const m = new Model(), F = aim([0, 1, -13], [0, 0, 1], [0, 1, 0]), k = smooth(t), R = [{ y: 0, rx: 6, rz: 4.6 }, { y: 17, rx: 9, rz: 5 }, { y: 28, rx: 6, rz: 4.6 }]; m.loft('box', moved(F, [0, 0, 4]), R, { group: 1, seg: 6 }); m.loft('void', moved(F, [0, 1.4, 5.6]), [{ y: 0, rx: 5, rz: 4 }, { y: 15.6, rx: 7.6, rz: 4.2 }, { y: 25.4, rx: 5, rz: 4 }], { group: 2, seg: 6 });
  if (t > .1) for (let i = 0; i < 34; i++) { const z = 3 + (i * 7.3 % 23), w = 5.4 - Math.abs(z - 15) * .16, x = ((i * 3.7) % 2 - 1) * w; m.ball(i % 4 ? 'coin' : 'glint', frame(at(F, [x, z, 9.4 + Math.cos(x / w * 1.4) * 1.9 * k])), [1.7, 1.1, 1.7], { group: 10 + i % 5 }); }
  const L = rot(moved(F, [-15 * k, 1.5 * k, lerp(9.6, 5.4, k)]), 0, -.95 * k, .16 * k); m.loft('box', L, R.map(q => ({ ...q, rz: 2 })), { group: 3, seg: 6 }); m.limb('trim', at(L, [0, 4, 2.2]), at(L, [0, 24, 2.2]), 1, 1, { group: 4 }); m.limb('trim', at(L, [-4.4, 17.5, 2.2]), at(L, [4.4, 17.5, 2.2]), 1, 1, { group: 4 }); m.transform(rot(frame([0, 0, 0]), 0, 1.05)); return m;
}
/** Upright they have 16 headings, because they must point down the lane. Lying down 8 are enough. */
export const hearse: Record<string, Char & { src: string[] }> = {
  S_team: { ...one, dirs: 16, build: (p: { a: Gait; b: Gait }) => team(p.a, p.b), anims: { run: { n: 8, fps: 16, pose: t => ({ a: gallop(t), b: gallop(t + .42) }) }, paw: { n: 4, fps: 6, pose: t => ({ a: paw(t, true), b: paw(t + .3, false) }) }, rear: { n: 2, fps: 6, pose: t => (t < .5 ? { a: rear(.55), b: rear(.35, .5) } : { a: rear(1, .4), b: rear(.86, -.6) }) } } },
  S_coach: { ...one, dirs: 16, build: (p: Ride) => coach(p), anims: { roll: { n: 3, fps: 12, pose: t => ({ roll: t * TAU / 6 }) } } },
  S_teamdown: { ...one, build: (p: { t: number; k: number; die?: number }) => fallen(p.t, p.k, p.die), anims: { fall: { n: 3, fps: 12, pose: t => ({ t: [.3, .7, 1][Math.round(t * 3)], k: t }) }, kick: { n: 4, fps: 7, pose: t => ({ t: 1, k: t }) }, die: { n: 5, fps: 11, pose: t => ({ t: 1, k: .2, die: .05 + t * .95 }) } } },
  S_gravegold: { ...one, size: 128, dirs: 1, build: (p: { t: number }) => grave(p.t), anims: { idle: { n: 1, fps: 1, pose: () => ({ t: 0 }) }, open: { n: 4, fps: 12, pose: t => ({ t: [.2, .6, .9, 1][Math.round(t * 4)] }) } } },
  S_coachover: { ...one, build: (p: Ride) => coach(p), anims: { fall: { n: 4, fps: 13, pose: t => ({ roll: t, over: TIP[Math.round(t * 4)], alone: t > .1 }) }, die: { n: 5, fps: 11, pose: t => ({ roll: 0, over: 1, alone: true, die: .05 + t * .95 }) } } },
};
