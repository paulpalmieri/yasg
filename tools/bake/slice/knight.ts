// The knight in motion. His legs follow the ground he covers and his body follows the sword, each on its own, so any step can go with any blow. The game paints him with this while you play (`src/slice/knight.ts`).
import { type V3, add, sub, mul, mix, lerp, norm, rot, at, aim, mad, smooth, clamp, TAU, D } from '../math.ts';
import { Model } from '../mesh.ts'; import { type Pose, solve, boot, cloak, az } from '../rig.ts'; import { styleA, HD, heroBase, sword } from '../styleA.ts'; import { render, type Style } from '../raster.ts'; import { heroAnims } from './hero.ts';

/** How his feet move. C: ground covered in one cycle of two steps, duty: the share of it a foot stands, front: how far ahead of him it lands, off: how high the heel is when the toes leave, kick: how high it swings up behind him, knee: how high the foot is when the knee is in front. */
export interface Gait { C: number; duty: number; front: number; off: number; kick: number; knee: number; drop: number; bob: number; low: number; width: number; yaw: number }
export const GAITS = {
  /** Footwork under a blow: low, wide, one foot always down. */
  step: { C: 40, duty: .6, front: 11.5, off: 2.2, kick: 4.4, knee: 4.4, drop: 3.6, bob: .9, low: .02, width: 5, yaw: .14 },
  walk: { C: 46, duty: .6, front: 13, off: 2.8, kick: 5, knee: 4.6, drop: 1.8, bob: 1.1, low: .02, width: 3.4, yaw: .16 },
  run: { C: 72, duty: .35, front: 11, off: 4, kick: 14, knee: 10, drop: 2.6, bob: 3, low: .14, width: 2.5, yaw: .26 },
  sprint: { C: 96, duty: .27, front: 11.5, off: 4.6, kick: 17, knee: 13, drop: 3.4, bob: 3.2, low: .12, width: 2.1, yaw: .34 },
} satisfies Record<string, Gait>;
export type GaitId = keyof typeof GAITS;

/** A smooth line through key poses: it does not stop at each of them, as `keys` does. */
export function curve(t: number, ks: number[][]): number[] {
  const n = ks.length; if (t <= ks[0][0]) return ks[0].slice(1); if (t >= ks[n - 1][0]) return ks[n - 1].slice(1); let i = 1; while (ks[i][0] < t) i++;
  const a = ks[i - 1], b = ks[i], z = ks[Math.max(0, i - 2)], c = ks[Math.min(n - 1, i + 1)], h = b[0] - a[0], q = (t - a[0]) / h, q2 = q * q, q3 = q2 * q;
  return a.slice(1).map((v0, k) => { const v1 = b[k + 1], m0 = (v1 - z[k + 1]) / (b[0] - z[0] || 1) * h, m1 = (c[k + 1] - v0) / (c[0] - a[0] || 1) * h; return (2 * q3 - 3 * q2 + 1) * v0 + (q3 - 2 * q2 + q) * m0 + (3 * q2 - 2 * q3) * v1 + (q3 - q2) * m1; });
}
/** Where a foot is `q` of a cycle after it landed: along the way he goes, up, and how far the toes point down. */
export function foot(q: number, g: Gait): [number, number, number] {
  q = ((q % 1) + 1) % 1; const back = g.duty * g.C - g.front;
  if (q < g.duty) { const s = q / g.duty, o = smooth((s - .58) / .42); return [g.front - s * g.duty * g.C, o * g.off, s < .16 ? -(.16 - s) * 2 : o * .85]; }
  const [z, y, r] = curve((q - g.duty) / (1 - g.duty), [[0, -back, g.off, .85], [.2, -back - g.kick * .22, g.off + (g.kick - g.off) * .72, 1.35], [.42, -g.front * .35, g.kick, 1.1], [.64, g.front * .8, g.knee, .35], [.85, g.front * 1.32, g.knee * .4, -.22], [1, g.front, 0, -.32]]); return [z, Math.max(0, y), r];
}

/** What his body does above the belt. Hands are given for a man who stands straight: his rise and fall is added later. */
interface Upper { lean: number; yaw: number; roll: number; hp: number; hy: number; hR: V3; hL: V3; eR: V3; eL: V3; wdir: V3; wup: V3; ry: number; rz: number; cape: number; wave: number; side: number; ph: number; /** Where his feet stand when he goes nowhere: front, back, how wide. */ st: [number, number, number]; /** How much his hips turn with the blow. */ hips: number; /** Where the blade came from, for the streak it leaves. */ was?: V3 }
const E0: V3 = [1, -.2, -.6], swap = (v: V3): V3 => [-v[0], v[1], v[2]];
const up = (o: Partial<Upper>): Upper => ({ lean: 0, yaw: 0, roll: 0, hp: 0, hy: 0, hR: [-11, 27, 4], hL: [9.5, 28, 6], eR: swap(E0), eL: E0, wdir: [0, -1, .2], wup: [1, 0, 0], ry: 0, rz: 0, cape: .16, wave: .11, side: 0, ph: 0, st: [3.4, -3.4, 4.8], hips: .3, ...o });

/** A cut across: `ks` are time, azimuth and height of the blade, turn of the chest, lean, how far out and how high the hands are, how deep he goes, how far forward, and the cape. */
function cut(t: number, ks: number[][], dt: number): Upper {
  const [a, el, tw, le, r, h, ry, rz, cp, hp] = curve(t, ks), d = az(a, el), tr = tw, c: V3 = [Math.sin(tr) * 2.6, h, 2 + Math.cos(tr) * 1.2]; const hR = add(c, mul(norm([d[0], d[1] * .25, d[2]]), r)), w = curve(t - dt, ks);
  return up({ lean: le, yaw: tw, hy: -tw * .72, hp: hp ?? 0, hR, hL: sub(hR, mul(d, 5.6)), eR: [-.6, -.9, -.3], eL: [.6, -.9, -.2], wdir: d, wup: [0, 1, 0], ry, rz, cape: cp, wave: .2, ph: t, side: -Math.sin(clamp((t - .2) / .55) * Math.PI) * .9 * Math.sign(ks[ks.length - 1][1] - ks[0][1]), st: [8.5, -8, 5.4], hips: .45, was: az(w[0], w[1]) });
}
const A1 = [[0, -112, 0, -.55, .08, 10.5, 30, -2, -.5, .3], [.12, -138, 20, -1, 0, 9.5, 35, -2.4, -1.6, .2], [.26, -152, 28, -1.22, -.06, 9, 37, -2, -2, .12], [.33, -78, 14, -.75, .14, 14, 35, -3.6, .6, .3], [.4, 34, -5, .35, .32, 16, 32, -4.8, 3.4, .75], [.5, 118, -12, 1.02, .34, 13, 31, -4.8, 3.6, .9], [.62, 142, -10, 1.14, .28, 11, 31, -4, 3, .6], [.78, 134, -10, 1, .2, 11, 31, -3, 2, .4], [1, 112, -16, .7, .12, 11, 31, -2.2, .6, .25]];
const A2 = [[0, 112, -14, .7, .1, 11, 31, -2.2, .4, .3], [.12, 138, 14, 1, .02, 10.5, 35, -2.4, -.8, .2], [.26, 150, 26, 1.14, -.04, 10, 37.5, -2, -1.4, .12], [.33, 74, 16, .7, .12, 14, 36, -3.4, .8, .3], [.4, -34, 0, -.35, .28, 16, 34, -4.6, 3.4, .75], [.5, -112, -4, -.98, .3, 13.5, 33, -4.6, 3.6, .9], [.62, -134, 2, -1.1, .22, 12, 34, -3.8, 3, .6], [.78, -126, 8, -.95, .16, 11.5, 34, -3, 2, .4], [1, -100, 24, -.6, .1, 10.5, 33, -2.2, .6, .25]];
/** The blow from above. `ks`: time, the blade in degrees from level, how high and how far out the hands are, lean, how deep and how far forward he goes, the cape. */
const A3 = [[0, 62, 33, 8, .06, -1.6, -.5, .3], [.12, 96, 42, 5, -.1, -1.8, -1.6, .15], [.26, 138, 48.5, 1.4, -.26, -.2, -2.2, .06], [.36, 142, 49, 1, -.28, .4, -1.6, .04], [.415, 84, 45, 9.5, .16, -2, 3, .4], [.45, -4, 27, 17, .58, -7.4, 7, 1.25], [.53, -17, 20.5, 16.5, .7, -8.6, 7.6, 1.1], [.72, -16, 20.5, 16.5, .66, -8.2, 7.4, .45], [.86, -6, 26, 13, .4, -5, 4.4, .3], [1, 34, 31, 9.5, .14, -2.4, 1, .25]];
function slam(t: number, ks: number[][], dt: number): Upper {
  const one = (q: number) => { const e = q * D; return norm([.06, Math.sin(e), Math.cos(e)] as V3); }, [el, h, z, le, ry, rz, cp] = curve(t, ks), d = one(el), hR: V3 = [-1.6, h, z], k = smooth((t - .4) / .06) * (1 - smooth((t - .76) / .24));
  return up({ lean: le, yaw: -.12, hp: -.2 - le * .35, hR, hL: [hR[0] + .6 - d[0] * 5.5, h - d[1] * 5.5, z - d[2] * 5.5], eR: [-1, -.5, -.3], eL: [1, -.5, -.3], wdir: d, wup: [1, 0, 0], ry, rz, cape: cp, wave: .2, ph: t, st: [lerp(7, 14.5, k), lerp(-7, -13, k), 5.4], hips: .5, was: one(curve(t - dt, ks)[0]) });
}
/** Everything he does with his arms: how many pictures it has and how each looks. `ph` is where his legs are in their cycle. */
export const UPPER: Record<string, { n: number; pose: (t: number, ph: number) => Upper }> = {
  idle: { n: 12, pose: t => { const b = Math.sin(TAU * t), c = Math.sin(TAU * t - .9); return up({ lean: .07 + b * .012, yaw: -.36, roll: .02, hp: .04 - c * .02, hy: .3, hR: [-11.2, 26.8 + c * .7, 5], hL: [9.6, 27.6 + c * .7, 6.4], wdir: norm([-.4, -.62, .78]), ry: -1.7 + b * .5, cape: .15 + c * .03, wave: .12, ph: t, hips: .5 }); } },
  walk: { n: 1, pose: (_, ph) => { const c = Math.cos(TAU * ph), b = Math.cos(TAU * 2 * (ph - .06)); return up({ lean: .12, yaw: c * .16, roll: Math.sin(TAU * ph) * .025, hp: -.06, hy: -c * .1, hR: [-11.4, 26 - b * .5, 1 + c * 2.4], hL: [10, 27.4 - b * .4, 4 - c * 5], wdir: norm([-.34, -.62 + b * .02, -.62 - c * .06]), wup: [.3, 1, 0], eR: [-1, 0, -.8], cape: .4 + b * .04, wave: .2, ph }); } },
  run: { n: 1, pose: (_, ph) => { const c = Math.cos(TAU * ph), b = Math.cos(TAU * 2 * (ph - .2)); return up({ lean: .36 + b * .025, yaw: c * .3 - .1, roll: Math.sin(TAU * ph) * .045, hp: -.24, hy: -c * .2 + .06, hR: [-11.5, 26.4 - b * 1.3, -3.6 + c * 3], hL: [10, 28.6 + c * 1.2 - b * .8, 8 - c * 8.6], wdir: norm([-.34, -.3 + b * .09, -1]), wup: [.3, 1, 0], eR: [-1, .1, -.8], eL: [.8, -.5, -1], cape: 1 + b * .09, wave: .3, ph: ph * 2 }); } },
  sprint: { n: 1, pose: (_, ph) => { const c = Math.cos(TAU * ph), b = Math.cos(TAU * 2 * (ph - .2)); return up({ lean: .6 + b * .03, yaw: c * .34 - .16, roll: Math.sin(TAU * ph) * .05, hp: -.44, hy: -c * .22 + .1, hR: [-11.8, 25 - b * 1.4, -5.4 + c * 3], hL: [9.4, 28 + c * 2 - b, 12 - c * 10], wdir: norm([-.26, -.12 + b * .08, -1]), wup: [.3, 1, 0], eR: [-1, .3, -.8], eL: [.8, -.5, -1], cape: 1.34 + b * .07, wave: .26, ph: ph * 2 }); } },
  atk1: { n: 13, pose: t => cut(t + .5 / 13, A1, .075) }, atk2: { n: 13, pose: t => cut(t + .5 / 13, A2, .075) }, atk3: { n: 19, pose: t => slam(t + .5 / 19, A3, .05) },
};
/** His older poses, still used where nothing above the belt has changed. */
const old = (id: string, t: number): Upper => { const p: Pose = heroAnims[id].pose(t), l = p.fL[2] >= p.fR[2]; return up({ lean: p.lean, yaw: p.pyaw + p.twist, roll: p.roll, hp: p.hp, hy: p.hy, hR: sub(p.hR, [0, p.root[1], 0]), hL: sub(p.hL, [0, p.root[1], 0]), eR: p.eR, eL: p.eL, wdir: p.wdir, wup: p.wup, ry: p.root[1], rz: p.root[2], cape: p.cape, wave: p.wave, side: p.x.capeSide ?? 0, ph: p.ph, st: [l ? p.fL[2] : p.fR[2], l ? p.fR[2] : p.fL[2], Math.abs(p.fL[0])], hips: .3 }); };

/** One picture of him, in whole numbers, so that it can be kept and shown again. */
export interface Shot { /** The way he faces, in sixteenths of a turn. */ d: number; /** What his body does, and which picture of it. */ up: string; f: number; /** What his legs do, how far through the cycle (sixteenths), which way he goes from where he faces (eighths), and how much of it is step and how much is stance (0 to 3). */ g: GaitId; ph: number; rel: number; k: number }
export const PH = 16;

export function pose(s: Shot): Pose {
  const ph = s.ph / PH, U = UPPER[s.up] ? UPPER[s.up].pose(s.f / UPPER[s.up].n, ph) : old(s.up, s.f / heroAnims[s.up].n), g = GAITS[s.g], k = s.k / 3, p = heroBase();
  const psi = (s.rel > 4 ? s.rel - 8 : s.rel) * Math.PI / 4, back = Math.abs(psi) > Math.PI / 2 + .1, ly = clamp(back ? psi - Math.sign(psi) * Math.PI : psi, -1.1, 1.1) * .85 * k, c = Math.cos(TAU * ph), lead = c >= -1e-6;
  const stand = (left: boolean): V3 => { const fore = left === lead; return [(left ? 1 : -1) * U.st[2], 0, fore ? U.st[0] : U.st[1]]; };
  const go = (left: boolean): [V3, number] => { const [z, y, r] = foot(ph + (left ? 0 : .5), g), w = (left ? 1 : -1) * g.width; return [[Math.cos(ly) * w + Math.sin(psi) * z, y, -Math.sin(ly) * w + Math.cos(psi) * z], back ? -r * .5 : r]; };
  const [aL, rL] = go(true), [aR, rR] = go(false); p.fL = mix(stand(true), aL, k); p.fR = mix(stand(false), aR, k); p.pL = rL * k; p.pR = rR * k; p.x.toe = ly;
  // whoever stands with one foot well behind him has that heel off the ground
  if (k < 1) for (const left of [true, false]) if (left !== lead) { const h = clamp((-U.st[1] - 6) / 8) * (1 - k); if (left) { p.pL += h * .8; p.fL[1] += h * 1.6; } else { p.pR += h * .8; p.fR[1] += h * 1.6; } }
  const bob = -g.drop - g.bob * Math.cos(TAU * 2 * (ph - g.low)), fight = !!UPPER[s.up]?.n && UPPER[s.up].n > 1 && s.up !== 'idle', ry = lerp(U.ry, fight ? Math.min(U.ry, bob) : bob, k);
  p.root = [Math.sin(TAU * ph) * .5 * k, ry, U.rz * (1 - k * .5)]; p.pyaw = ly - c * g.yaw * k + U.yaw * U.hips * (1 - k * .55); p.twist = U.yaw - p.pyaw; p.lean = U.lean; p.roll = U.roll; p.hp = U.hp; p.hy = U.hy;
  const lift: V3 = [0, ry, U.rz * (1 - k * .5) - U.rz]; p.hR = add(U.hR, lift); p.hL = add(U.hL, lift); p.eR = U.eR; p.eL = U.eL; p.wdir = U.wdir; p.wup = U.wup; p.cape = U.cape; p.wave = U.wave; p.ph = U.ph; p.x.capeSide = U.side; p.x.step = k; p.x.leg = ph; if (U.was) { p.x.wx = U.was[0]; p.x.wy = U.was[1]; p.x.wz = U.was[2]; }
  return p;
}
const on = (f: ReturnType<typeof rot>, p: V3) => ({ ...f, o: at(f, p) });
/** His body: the same knight, built so that each leg can be told from the other. */
export function knight(p: Pose, yaw = 0): Model {
  const m = new Model(), d = HD, J = solve(d, p), { pelvis: P, chest: C, head: H } = J, ph = p.x.leg ?? p.ph;
  /** The leg on your side of him is lighter than the one behind it. */ const near = (J.hip[0][2] - J.hip[1][2]) * Math.cos(yaw) - (J.hip[0][0] - J.hip[1][0]) * Math.sin(yaw), far = (i: number) => (i ? near : -near) > 2.2;
  for (const i of [0, 1]) {
    const F = far(i), G = F ? 'greave2' : 'greave'; m.limb(F ? 'hose2' : 'hose', J.hip[i], J.knee[i], 3.4, 2.6, { group: 10 + i }); m.limb(G, mix(J.knee[i], J.foot[i], .06), J.foot[i], 2.6, 1.8, { group: 12 + i, mid: 1.16 });
    m.ball(G, aim(mad(J.knee[i], J.toe[i].z, .7), sub(J.foot[i], J.hip[i])), [2.6, 2.8, 2.7], { group: 14 + i }); boot(m, J, i, G, 2.3, 6.8);
  }
  // the skirt of his coat, open at the sides: a flap in front and one behind, each pushed by the leg that is there
  const loc = (q: V3): V3 => { const e = sub(q, P.o); return [e[0] * P.x[0] + e[1] * P.x[1] + e[2] * P.x[2], e[0] * P.y[0] + e[1] * P.y[1] + e[2] * P.y[2], e[0] * P.z[0] + e[1] * P.z[1] + e[2] * P.z[2]]; };
  const K = [loc(J.knee[0]), loc(J.knee[1])];
  for (const fr of [1, -1]) {
    const L = fr > 0 ? 11 : 13; m.grid('dark', 14, 6, (u, w) => { const s = u * 2 - 1, a = s * 1.36, side = s > 0 ? 0 : 1, kn = K[side], near = Math.min(1, Math.abs(s) * 1.6 + .12); const push = Math.max(0, fr * kn[2]) * near + Math.max(0, fr * K[1 - side][2]) * (1 - near) * .8, r = lerp(4.7, 6.6, w); const y = 1.6 - w * L * (1 - Math.min(.35, push * .018)); return at(P, [Math.sin(a) * (lerp(5.4, 7.4, w)) + kn[0] * .12 * w, y, fr * (Math.cos(a) * r + push * w * .92 + .3) - w * w * (p.x.step ?? 0) * 1.4]); }, { group: 20 + (fr > 0 ? 0 : 5), frag: (u, w) => { const e = Math.abs(((u * 6) % 1) - .5) * 2; if (w > .82 + .16 * e) return { cut: true }; if (Math.abs(((u * 6 + .5) % 1) - .5) < .07 && w > .25) return { tone: -.16 }; } });
  }
  // the red cloth in front
  const f0 = Math.max(0, K[0][2], K[1][2]); m.grid('cape', 4, 7, (u, w) => { const s = u * 2 - 1; return at(P, [s * lerp(2.5, 3.2, w) + Math.sin(TAU * ph) * w * 1.2, 1.5 - w * 16 * (1 - Math.min(.3, f0 * .014)), 5.4 + f0 * w * .82 - s * s * .6 + Math.sin(TAU * (ph * 2 - w)) * .7 * w * (.3 + (p.x.step ?? 0))]); }, { group: 21, frag: (u, w) => (w > .8 + .18 * (1 - Math.abs(u * 2 - 1)) ? { cut: true } : Math.abs(u * 2 - 1) > .72 && w < .8 ? { mat: 'gold' } : undefined) });
  m.loft('leather', P, [{ y: .6, rx: 5.7, rz: 4.7 }, { y: 3, rx: 5.6, rz: 4.5 }], { group: 22 }); m.ball('gold', on(P, [0, 1.8, 4.8]), [1.7, 1.6, .8], { group: 23 });
  m.loft('steel', C, [{ y: -4, rx: 4.9, rz: 3.8 }, { y: 0, rx: 5.2, rz: 4.3 }, { y: 4, rx: 6.4, rz: 5.2, z: .3 }, { y: 8, rx: 6.9, rz: 5.1, z: .3 }, { y: 11, rx: 5.6, rz: 4.1 }, { y: 13, rx: 3, rz: 2.8 }], { group: 24, shape: th => 1 + .05 * Math.pow(Math.max(0, Math.sin(th)), 6), frag: (_, w) => (Math.abs(w - .44) < .03 ? { tone: -.25 } : undefined) });
  for (const i of [0, 1]) {
    const s = i ? -1 : 1; m.limb('mail', J.sh[i], J.el[i], 2.5, 2.1, { group: 30 + i }); m.limb('steel', mix(J.el[i], J.ha[i], .12), J.ha[i], 2.35, 1.75, { group: 32 + i, mid: 1.1 }); m.ball('steel', { ...P, o: J.ha[i] }, 2.0, { group: 34 + i });
    const pf = rot(on(C, [s * (d.shoulder + .6), d.spine * .6 + 1, 0]), 0, 0, -s * .42); m.ball('steel', pf, [4.5, 3.7, 4.5], { group: 36 + i, frag: (_, w) => (w > .27 && w < .33 ? { tone: -.28 } : w < .12 ? { tone: .06 } : undefined) }); m.loft('gold', pf, [{ y: -1.7, rx: 4.5, rz: 4.5 }, { y: -.7, rx: 4.75, rz: 4.75 }], { group: 36 + i, cap: false });
  }
  m.ball('hood', on(H, [0, 4.6, -.9]), [4.1, 4.9, 3.6], { group: 41 }); m.ball('void', on(H, [0, 3.6, .6]), [3.7, 4.4, 3.9], { group: 40 });
  m.grid('hood', 28, 14, (u, w) => {
    const th = -Math.PI / 2 + (u - .5) * TAU * .78, side = Math.abs(u - .5) * 2, y = lerp(9.2, -3.4, w), rr = Math.sin(Math.min(1, w * 1.55 + .06) * Math.PI / 2), r = lerp(4.5, 6.1, Math.max(0, w - .55) / .45) * rr * (1 + .05 * w * Math.sin(side * 15)), lip = Math.pow(side, 5), bk = Math.pow(1 - side, 1.5);
    return at(H, [Math.cos(th) * r, y + lip * .8 * (1 - w) - bk * (1 - rr) * 1.5, Math.sin(th) * r * 1.08 + lip * 1.7 + .3 - bk * (1 - w) * 1.6]);
  }, { group: 41, frag: (u, w) => { const e = Math.abs(u - .5) * 2; if (e > .9) return { tone: .1 }; if (e > .62 && e < .7 && w > .3) return { tone: -.2 }; if (e > .3 && e < .36 && w > .45) return { tone: -.15 }; } });
  m.grid('hood', 10, 4, (u, w) => { const s = u * 2 - 1, a = s * 1.3; return at(H, [Math.sin(a) * lerp(4.2, 3.7, w), 3.4 + Math.cos(a) * lerp(5.6, 4.6, w), 3.0 + w * 1.7 - s * s * 1.2]); }, { group: 41, frag: () => ({ tone: .08 }) });
  for (const s of [-1, 1]) m.mark(at(H, [s * 1.6, 4.0, 4.4]), '#ffd27a', 1, undefined, 3);
  m.loft('cape', C, [{ y: 14.4, rx: 3.6, rz: 3.4 }, { y: 12.8, rx: 6.2, rz: 5.2 }, { y: 9.2, rx: 8.6, rz: 6.4, z: -.3 }], { group: 42, cap: false, shape: (th, t) => 1 + .06 * t * Math.sin(th * 9) }); m.ball('gold', on(C, [0, 10.2, 5.8]), 1.2, { group: 43 });
  cloak(m, 'cape', on(C, [0, 11.6, -5]), { w0: 7.6, w1: 13, len: 35, drag: p.cape, wave: p.wave, ph: p.ph, tatter: .2, seed: 2, folds: 3.5, wrap: .7, group: 50, side: p.x.capeSide ?? 0 });
  sword(m, J.ha[1], p.wdir, p.wup, 31, 2.8); return m;
}
const GREY = ['#12131c', '#262b3b', '#414b60', '#64728a', '#8d9baa', '#bcc6c9', '#f0eedf'];
/** His own paint: what is on his legs is lighter than the rest of his steel, because they stand in the shadow of everything above them. */
export const KNIGHT: { style: Style; size: number; anchor: number } = { size: 152, anchor: .72, style: { ...styleA, mats: { ...styleA.mats,
  greave: { ramp: GREY, spec: .3, gloss: 26, edge: 1, gain: 1.05, bias: .06 }, greave2: { ramp: GREY, spec: .1, gloss: 26, gain: .8, bias: -.1 },
  hose: { ramp: ['#11111b', '#212434', '#363b50', '#525a72', '#747d92'], gain: 1.05, bias: .1 }, hose2: { ramp: ['#11111b', '#212434', '#363b50', '#525a72', '#747d92'], gain: .85, bias: -.06 },
} } };

/** Halfway between two poses. */
function between(a: Pose, b: Pose, q: number): Pose {
  const n = (x: number, y: number) => lerp(x, y, q), v = (x: V3, y: V3) => mix(x, y, q), u = (x: V3, y: V3) => { const m = mix(x, y, q); return Math.hypot(...m) < .2 ? (q < .5 ? x : y) : norm(m); }, x: Record<string, number> = { ...b.x };
  for (const k of ['toe', 'capeSide', 'step']) if (a.x[k] !== undefined || b.x[k] !== undefined) x[k] = n(a.x[k] ?? 0, b.x[k] ?? 0);
  return { root: v(a.root, b.root), pyaw: n(a.pyaw, b.pyaw), lean: n(a.lean, b.lean), twist: n(a.twist, b.twist), roll: n(a.roll, b.roll), hp: n(a.hp, b.hp), hy: n(a.hy, b.hy), hr: n(a.hr, b.hr), fL: v(a.fL, b.fL), fR: v(a.fR, b.fR), pL: n(a.pL, b.pL), pR: n(a.pR, b.pR), hL: v(a.hL, b.hL), hR: v(a.hR, b.hR), eL: v(a.eL, b.eL), eR: v(a.eR, b.eR), wdir: u(a.wdir, b.wdir), wup: u(a.wup, b.wup), cape: n(a.cape, b.cape), wave: n(a.wave, b.wave), sway: n(a.sway, b.sway), ph: b.ph, x };
}
/** From which speed he runs and sprints, in units a second. There is a little room between up and down, or he would stumble from one into the other. */
export const PACE = { run: 58, sprint: 122, slack: 6 } as const;
/** The room a picture has on his sheet, and the room his shadow has. */ export const SLOT = [96, 96, 112, 64] as const;
/** What the game asks for: a picture, and while he changes from one thing to another also the picture he comes from and how far he is, in quarters. */
export interface Ask extends Shot { from?: Shot; b?: number }
/** A painted picture: colour, normals and the shadow on the ground, each with where his feet are in it, and where the top of his head is. */
export interface Painted { w: number; h: number; ox: number; oy: number; col: Uint8Array; nrm: Uint8Array; sw: number; sh: number; sx: number; sy: number; shade: Uint8Array; hx: number; hy: number }
const CAP = 11.5, cp = Math.cos(styleA.pitch * D), sp = Math.sin(styleA.pitch * D);
export function paint(a: Ask): Painted {
  const to = pose(a), p = a.from && a.b ? between(pose(a.from), to, a.b / 4) : to, yaw = a.d * Math.PI / 8, r = render(knight(p, yaw), yaw, KNIGHT.style, KNIGHT.size, KNIGHT.anchor), n = r.nrm.d;
  for (let i = 0; i < n.length; i += 4) if (n[i + 3]) { n[i] = Math.min(255, Math.round(n[i] / 16) * 16); n[i + 1] = Math.min(255, Math.round(n[i + 1] / 16) * 16); n[i + 2] = Math.min(255, Math.round(n[i + 2] / 32) * 32); }
  const [x, y, z] = at(solve(HD, p).head, [0, CAP, 0]), Z = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return { w: r.col.w, h: r.col.h, ox: r.ox, oy: r.oy, col: r.col.d, nrm: n, sw: r.sh.w, sh: r.sh.h, sx: r.sx, sy: r.sy, shade: r.sh.d, hx: Math.round(x * Math.cos(yaw) + z * Math.sin(yaw)), hy: Math.round(y * cp - Z * sp) };
}
/** The pictures that stay in the sheet, for his doubles and for the book. They are taken from the same poses. */
const still = (n: number, fps: number, s: (i: number) => Omit<Shot, 'd'>) => ({ n, fps, pose: (t: number) => pose({ d: 0, ...s(Math.round(t * n) % n) }) }), stand = { g: 'step' as GaitId, ph: 0, rel: 0, k: 0 };
export const BAKED: Record<string, { n: number; fps: number; pose: (t: number) => Pose }> = { ...heroAnims,
  idle: still(8, 6, i => ({ up: 'idle', f: Math.round(i * 1.5), ...stand })), run: still(8, 11, i => ({ up: 'run', f: 0, g: 'run', ph: i * 2, rel: 0, k: 3 })),
  atk1: still(8, 15, i => ({ up: 'atk1', f: [0, 2, 3, 4, 5, 6, 8, 11][i], ...stand })), atk2: still(8, 15, i => ({ up: 'atk2', f: [0, 2, 3, 4, 5, 6, 8, 11][i], ...stand, ph: 8 })), atk3: still(10, 12, i => ({ up: 'atk3', f: [0, 2, 4, 7, 8, 9, 11, 13, 15, 17][i], ...stand })),
};
