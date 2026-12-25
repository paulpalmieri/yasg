// The knight in motion. His legs follow the ground he covers and his body follows the sword, each on its own, so any step can go with any blow. The game paints him with this while you play (`src/slice/knight.ts`).
import { type V3, add, sub, mul, mix, lerp, norm, rot, at, aim, mad, smooth, clamp, TAU, D } from '../math.ts';
import { Model } from '../mesh.ts'; import { type Pose, solve, boot, cloak, az } from '../rig.ts'; import { styleA, HD, heroBase, sword } from '../styleA.ts'; import { render, type Style } from '../raster.ts';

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
interface Upper { lean: number; yaw: number; roll: number; hp: number; hy: number; hR: V3; hL: V3; eR: V3; eL: V3; wdir: V3; wup: V3; ry: number; rz: number; cape: number; wave: number; side: number; ph: number; /** Where his feet stand when he goes nowhere: front, back, how wide. */ st: [number, number, number]; /** How much his hips turn with the blow. */ hips: number; /** Where the blade came from, for the streak it leaves. */ was?: V3; /** Where his feet are when it matters more than a stance: how wide, how high, how far forward and how steep, the leading one and the other. */ legs?: [number, number, number, number, number, number, number, number]; /** Light in his free hand: a spark, then a star. */ palm?: number }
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
function slam(t: number, ks: number[][], dt: number, foot = .4, far = 14.5): Upper {
  const one = (q: number) => { const e = q * D; return norm([.06, Math.sin(e), Math.cos(e)] as V3); }, [el, h, z, le, ry, rz, cp] = curve(t, ks), d = one(el), hR: V3 = [-1.6, h, z], k = smooth((t - foot) / .06) * (1 - smooth((t - .76) / .24));
  return up({ lean: le, yaw: -.12, hp: -.2 - le * .35, hR, hL: [hR[0] + .6 - d[0] * 5.5, h - d[1] * 5.5, z - d[2] * 5.5], eR: [-1, -.5, -.3], eL: [1, -.5, -.3], wdir: d, wup: [1, 0, 0], ry, rz, cape: cp, wave: .2, ph: t, st: [lerp(7, far, k), lerp(-7, 1.5 - far, k), 5.4], hips: .5, was: one(curve(t - dt, ks)[0]) });
}
const dir = (x: number, y: number, z: number): V3 => norm([x, y, z]);
/** A dash is a leap. He coils over both feet, drives off the one behind him, flies stretched out with his body well off the ground, reaches down with the leading foot and comes down deep on it. A foot that stands goes back as fast as he goes forward: that, and his rise and fall, is what tells a leap from a slide. Lean, chin, chest, how high and how far forward he is, the leading foot (height, forward, how steep), the other one, the sword hand (side, height, forward), the blade, the free hand, cape. */
const DASH = [
  [0, .46, -.5, -.5, -8.6, -2, 0, 5, 0, 0, -5, .35, -13, 26, -4, -.62, -.3, -.75, 10.5, 27, 9, .1],
  [.1, .74, -.62, -.62, -6.4, 2.5, 6, 6, .3, 0, -15, 1, -13.5, 27, -8, -.66, -.14, -.8, 10, 28, 12, .35],
  [.2, .9, -.66, -.55, .6, 6, 12.5, 12, .35, 2, -22, 1.4, -13, 28, -11, -.55, .02, -.9, 10, 31, 15, .9],
  [.34, .88, -.6, -.4, 7.4, 6, 14.5, 20, -.05, 10.5, -21, 1.6, -13, 29, -12, -.46, .1, -.95, 11, 33, 16, 1.4],
  [.52, .74, -.5, -.3, 9, 4, 12.5, 23.5, -.42, 15, -17.5, 1.7, -13.5, 30, -11, -.5, .14, -.92, 13, 33, 13, 1.72],
  [.68, .5, -.36, -.22, 4.6, 1, 5.5, 23, -.5, 14, -11, 1.5, -14, 31, -8, -.6, .16, -.8, 14.5, 32, 9, 1.86],
  [.8, .34, -.2, -.2, -2, -1.4, 0, 17, -.25, 11, -5, 1.25, -14, 30.5, -5, -.66, .12, -.74, 14.5, 30, 6, 1.95],
  [.9, .42, -.26, -.24, -8, -.6, 0, 10, 0, 8, 1, 1, -13.4, 28, -5, -.62, .02, -.8, 13, 28, 5, 1.8],
  [1, .56, -.4, -.3, -9.4, 1, 0, 3.4, .1, 6, 7, .7, -12.8, 26.8, -6, -.54, -.06, -.84, 11.4, 27.6, 7, 1.5]];
function leap(t: number, ks: number[][], wave: number): Upper { const [le, hp, yw, ry, rz, fy, fz, fp, by, bz, bp, rx, rh, rf, wx, wy, wz, lx, lh, lf, cp] = curve(t, ks); return up({ lean: le, yaw: yw, hp, hy: -yw * .8, hR: [rx, rh, rf], hL: [lx, lh, lf], eR: [-1, .3, -.6], eL: [1, -.1, -.5], wdir: dir(wx, wy, wz), wup: [.3, 1, 0], ry, rz, cape: Math.min(cp, 1.52), wave, ph: t, legs: [3.4, Math.max(0, fy), fz, fp, 3.6, Math.max(0, by), bz, bp], hips: .5 }); }
/** He lands running: the weight comes up out of his knees while his legs already follow the ground, and the cape falls past him. The same columns, without his feet. */
const LAND = [[0, .7, -.5, -.3, -9.2, 1.4, -12.8, 26.6, -6, -.52, -.08, -.85, 11, 27.6, 8, 1.42], [.3, .74, -.54, -.26, -7.4, 1.6, -12.4, 25.6, -6, -.4, -.12, -.9, 10, 28, 10, 1.2], [.65, .68, -.5, -.18, -4.4, .8, -12, 25, -6, -.32, -.16, -.95, 9.6, 28.4, 9, 1.24], [1, .61, -.44, -.14, -2.4, 0, -11.8, 25, -5.4, -.27, -.12, -1, 9.4, 28, 8, 1.34]];
function land(t: number, ph: number): Upper { const [le, hp, yw, ry, rz, rx, rh, rf, wx, wy, wz, lx, lh, lf, cp] = curve(t, LAND), c = Math.cos(TAU * ph) * t; return up({ lean: le, yaw: yw + c * .3, hp, hy: -(yw + c * .3) * .7, hR: [rx, rh, rf + c * 2.4], hL: [lx, lh, lf - c * 8], eR: [-1, .3, -.8], eL: [.8, -.5, -1], wdir: dir(wx, wy, wz), wup: [.3, 1, 0], ry, rz, cape: cp, wave: .26, ph: t, hips: .3 }); }
/** He lands and stays: one long, low skid on the leading foot with the other knee near the ground and his free hand down, the sword held out behind him. Then he rises. Columns as in `DASH`. */
const SKID = [
  [0, .6, -.5, -.36, -10, 1, 0, 8, 0, 3, -7, 1, -13.4, 27, -5, -.6, -.04, -.8, 11, 25, 9, 1.8],
  [.14, .66, -.62, -.5, -12.6, 0, 0, 12, -.12, .4, -13, 1.25, -14.6, 28, -5, -.82, .02, -.56, 9.5, 21, 14, 1.3],
  [.34, .52, -.5, -.56, -12.2, -1, 0, 12, -.06, 0, -13.5, 1.2, -15, 29, -4, -.86, .06, -.5, 10, 21.5, 14, .42],
  [.6, .3, -.2, -.5, -7.6, -.8, 0, 9.6, 0, 0, -9.6, .7, -13.8, 28.6, 0, -.74, -.2, .3, 10.4, 26, 11, .02],
  [.82, .14, 0, -.4, -3.6, -.2, 0, 6, 0, 0, -6, .3, -12, 27.4, 4, -.52, -.5, .72, 9.8, 27.6, 7.6, .1],
  [1, .07, .04, -.36, -1.9, 0, 0, 3.6, 0, 0, -3.5, 0, -11.2, 26.8, 5, -.4, -.62, .78, 9.6, 27.6, 6.4, .14]];
/** Judgment: the free hand goes up, and brings it down. It is all the way down in the middle, when the light strikes. The free hand (side, height, forward), lean, chin, how deep, how far forward, the chest, the cape, the sword hand (height, forward), and where the blade points. */
const CAST = [[0, 9.6, 28, 6, .07, .02, -1.6, 0, -.3, .25, 27, 3, -.3, -.7, .5], [.13, 12.5, 32, -1, 0, -.1, -2.4, -1, -.5, .2, 27, 5, -.25, -.85, .4], [.31, 10.6, 52.5, 2, -.2, -.5, .2, -1.6, -.34, .12, 26.5, 5, -.2, -1, .15], [.41, 10, 53.5, 4.6, -.17, -.46, .4, -1, -.25, .12, 26.5, 4, -.2, -1, .05], [.5, 5, 32, 17, .4, .04, -5.2, 4, .42, 1.05, 27, -6, -.5, -.42, -.8], [.62, 5.2, 29, 16.4, .44, .02, -5.6, 4.2, .46, .9, 27.5, -7, -.52, -.34, -.9], [.8, 7.2, 28.6, 12, .28, 0, -3.8, 2.2, .1, .5, 27, -2, -.45, -.55, -.2], [1, 9.6, 28, 7, .1, .02, -2, .4, -.26, .3, 26.8, 3, -.4, -.62, .6]];
function cast(t: number): Upper { const [lx, lh, lz, le, hp, ry, rz, yw, cp, rh, rf, wx, wy, wz] = curve(t, CAST); return up({ lean: le, yaw: yw, hp, hy: -yw * .8, hR: [-11.4, rh, rf], hL: [lx, lh, lz], eL: [1, .1, -.1], eR: [-1, -.1, -.6], wdir: dir(wx, wy, wz), wup: [1, 0, .2], ry, rz, cape: cp, wave: .26, ph: t, st: [6, -6, 5.2], hips: .35, palm: t > .16 && t < .5 ? (t < .3 ? 1 : 2) : 0 }); }
/** Struck from the front (`HURT`) or from behind (`LURCH`). The first picture is the worst, the last nearly how he stands. How deep, how far forward, lean, chin, chest, sword hand, free hand (side, height, forward each), cape, the blade, and his feet: leading (height, forward), the other (height, forward). */
const HURT = [[0, -1.6, -4, -.44, -.95, .42, -17, 34, -4, 16, 37, 1, .04, -.8, .34, -.1, 3.4, 9, 0, -7], [.16, -2.4, -6, -.52, -.8, .46, -17.5, 35, -5, 16.5, 38, 0, .02, -.84, .42, -.1, 3, 8, 1.6, -10], [.42, -4.8, -5, -.22, -.3, .24, -15.5, 29.5, -1, 14, 32, 5, .3, -.72, -.1, .3, 0, 5, 0, -14], [.7, -4, -2, .2, .12, -.14, -13, 26, 3.6, 11, 27, 7.4, .36, -.55, -.42, .6, 0, 5.4, 0, -10], [1, -2.2, 0, .1, .06, -.34, -11.4, 26.8, 5, 9.6, 27.6, 6.4, .18, -.4, -.62, .78, 0, 3.6, 0, -4]];
const LURCH = [[0, -1.4, 4, -.24, -.9, -.26, -15, 31, -9, 14, 32, -8, 1.2, -.55, -.3, -.6, 2.8, 8, 1, -9], [.16, -3, 6, .1, -.5, -.3, -15.5, 28, -2, 14, 28, 2, 1.3, -.6, -.36, -.1, 1.6, 12, 1, -8], [.42, -5.4, 6, .56, .16, -.1, -14, 24.5, 8, 13, 23.5, 11, .9, -.5, -.6, .6, 0, 13, 0, -6], [.7, -4, 3, .34, -.04, -.18, -12.4, 25.6, 6, 11, 26, 8, .45, -.44, -.6, .7, 0, 9, 0, -5], [1, -2.2, .4, .12, .04, -.34, -11.4, 26.8, 5, 9.6, 27.6, 6.4, .2, -.4, -.62, .78, 0, 3.8, 0, -3.8]];
function reel(t: number, ks: number[][]): Upper { const [ry, rz, le, hp, yw, rx, rh, rf, lx, lh, lf, cp, wx, wy, wz, fy, fz, by, bz] = curve(t, ks); return up({ lean: le, yaw: yw, hp, hy: -yw * .5, hR: [rx, rh, rf], hL: [lx, lh, lf], eR: [-1, .1, -.5], eL: [1, .1, -.5], wdir: dir(wx, wy, wz), wup: [1, 0, .2], ry, rz, cape: cp, wave: .32, ph: t, side: yw * .8, legs: [5.4, Math.max(0, fy), fz, fy > .4 ? -.35 : 0, 5.6, Math.max(0, by), bz, bz < -8 ? .5 : .1], hips: .35 }); }
/** He stops: the foot in front holds, his weight goes back, and what he carries swings on past him. Lean, chin, chest, how deep, how far forward, the sword hand (side, height, forward), the blade, the free hand, cape, leading foot (forward, how steep), the other (height, forward, how steep). */
const HALT = [[0, .06, -.04, -.1, -3.6, -2, -12, 26, -3, -.42, -.45, -.6, 10.6, 28.6, 9, .6, 12, -.4, 1, -5.4, .6], [.3, -.17, .1, -.26, -4.8, -3.2, -13.4, 28, 5, -.72, -.4, .3, 12, 31, 9, -.02, 10, -.16, 0, -6, .5], [.62, -.02, .06, -.36, -3.6, -1.4, -12.4, 27.4, 7, -.5, -.44, .9, 11, 29, 7.6, .02, 7, 0, 0, -5, .2], [1, .07, .04, -.36, -1.9, 0, -11.2, 26.8, 5, -.4, -.62, .78, 9.6, 27.6, 6.4, .14, 3.6, 0, 0, -3.5, 0]];
function halt(t: number): Upper { const [le, hp, yw, ry, rz, rx, rh, rf, wx, wy, wz, lx, lh, lf, cp, fz, fp, by, bz, bp] = curve(t, HALT); return up({ lean: le, yaw: yw, hp, hy: -yw * .8, hR: [rx, rh, rf], hL: [lx, lh, lf], wdir: dir(wx, wy, wz), wup: [1, 0, .1], ry, rz, cape: cp, wave: .26 * (1 - t * .5), ph: t, side: Math.sin(t * Math.PI) * .3, legs: [5, 0, fz, fp, 4.8, Math.max(0, by), bz, bp], hips: .5 }); }
/** The end: he staggers, goes down on one knee behind his sword, holds on to it for a moment, and falls. How deep, how far forward, lean, chin, chest, the hands (side, height, forward), the blade, cape, leading foot (forward, how steep), the other. */
const DIE = [[0, -1.4, -3, -.34, -.7, .34, -15, 32, 0, -.7, -.1, .3, .06, 7, 0, -6, .2], [.09, -3, -1, .04, -.1, .1, -11, 28, 7, -.4, -.7, .5, .3, 9, 0, -7, .4], [.22, -10.5, 1, .24, .1, -.05, -2, 28.6, 12.5, -.06, -1, .05, .5, 9.5, 0, -11, 1.25], [.32, -12.4, 1.4, .34, .5, -.06, -1.6, 28, 13, -.02, -1, .02, .22, 9.5, 0, -12, 1.3], [.56, -12.8, 1.6, .4, .82, -.04, -1.6, 27, 13, 0, -1, .04, .16, 9.5, 0, -12, 1.3], [.68, -13.6, 3, .74, .8, -.12, -3.4, 24, 15, -.3, -.8, .5, .3, 6, .4, -12, 1.3], [.82, -17, 4, 1.26, .62, -.28, -9, 21, 17, -.5, -.1, .96, .7, -5, 1.2, -11.6, 1.3], [.9, -17.6, 4, 1.38, .5, -.3, -11, 24.4, 17.6, -.5, -.02, 1.08, .86, -9, 1.3, -11.4, 1.3], [1, -17.5, 4, 1.35, .55, -.3, -11, 24.5, 17.5, -.5, -.03, 1.1, .8, -9, 1.3, -11, 1.3]];
function die(t: number): Upper { const [ry, rz, le, hp, yw, x, h, z, wx, wy, wz, cp, ff, fp, bf, bp] = curve(t, DIE), k = smooth((t - .62) / .2), d = dir(wx, wy, wz), l: V3 = [x + 2.6, h + 1.6, z + .4], q = smooth((t - .06) / .12); return up({ lean: le, yaw: yw, hp, hR: [x, h, z], hL: mix(mix([15, 34, 0], l, q), [8, h - 1, 17], k), eR: [-1, .1, -.3], eL: [1, .1, -.3], wdir: d, wup: [1, 0, .2], ry, rz, cape: cp, wave: .16 * (1 - t), ph: t * .8, legs: [5, .2, ff, fp, 5.2, .3, bf, bp], hips: .3 }); }
/** The Long Silence. `LIFT` runs with how far the blade is raised: up over his head at once, then slowly further back while he winds himself up. `FELL` is what comes of it, and is down at .3. Columns as in `A3`. */
const LIFT = [[0, -30, 25, 12.5, .36, -4.6, 1, .35], [.1, 28, 36, 13.5, .12, -3.4, 0, .15], [.2, 104, 48.5, 6, -.16, -.4, -1.4, 0], [.28, 118, 49.8, 3.4, -.16, -.8, -1.4, .12], [1, 134, 48.4, .2, -.31, -3.6, -2.8, .04]];
const FELL = [[0, 134, 48.8, .2, -.31, -3, -2.8, .04], [.1, 140, 50, .4, -.34, .6, -2.4, .02], [.19, 100, 47.5, 6, -.04, -.4, 2, .9], [.26, 24, 32, 16, .46, -6, 6.4, 1.45], [.3, -14, 21, 17, .74, -9, 8, 1.5], [.36, -20, 18.4, 17, .82, -10, 8.4, 1], [.52, -18, 19, 17, .77, -9.4, 8.1, .42], [.72, -17, 19.6, 16.6, .72, -9, 7.8, .34], [.86, -7, 25, 13.4, .44, -5.4, 4.8, .3], [1, 30, 30.4, 9.6, .16, -2.6, 1, .25]];
const lift = (t: number, b = 0): Upper => { const U = slam(Math.min(1, t), LIFT, .06, 9), k = smooth((t - .28) / .72); return { ...U, ry: U.ry + b * .35, hR: add(U.hR, [0, b * .3, 0]), hL: add(U.hL, [0, b * .3, 0]), cape: U.cape + b * .03, wave: .14, st: [lerp(6, 7.6, k), lerp(-7, -9.4, k), 5.8] }; };
/** Evensong's third: he draws the sword back beside his face, throws himself after the point, and gathers himself again. The way he goes is in the rules: it begins at .17 and ends at .5. How far forward, how deep, lean, chest, the sword hand (side, height, forward), how steep the blade is, the free hand, cape, and his feet as in a dash. */
const LUNGE = [[0, -2, -3, .1, -.5, -11, 33, -2, -.12, 8, 33, 12, .3, 0, 5, 0, 0, -7, .2], [.07, -5, -5.6, .06, -1, -10, 38, -9, -.05, 7, 36, 17, .14, 0, 5, 0, 0, -9, 0], [.15, -5.4, -6.4, .16, -1.05, -10, 38, -10, -.04, 7, 36, 17, .35, 3, 8, -.3, 0, -10, .3], [.21, 4, -5, .58, .5, -5, 37, 20, -.02, 12, 31, -6, 1.35, 5, 16, -.3, 1, -15, 1.2], [.3, 6, -5.4, .68, .85, -3.4, 37, 26, -.02, 14, 31, -14, 1.55, 4.6, 20, -.45, 4, -18, 1.5], [.46, 6, -7, .66, .88, -3.2, 36, 26.4, -.02, 14.5, 30, -14.5, 1.5, 1, 18, -.2, 2, -17, 1.4], [.53, 8, -9.8, .6, .85, -3.4, 35.4, 26, -.03, 14.5, 29.6, -14, 1.1, 0, 16, 0, 0, -15, 1.1], [.66, 8, -9.3, .54, .8, -3.6, 34.6, 25, -.04, 14, 29.6, -13, .35, 0, 16, 0, 0, -14.5, 1], [.75, 7, -7.4, .42, .4, -6, 33, 19, -.1, 12.6, 29, -7, .28, 0, 13, 0, 0, -11, .7], [.88, 3, -4, .2, -.1, -9.4, 30, 10, -.3, 10.6, 28.4, 1, .28, 0, 8, 0, 1.2, -6, .4], [1, 0, -2, .09, -.33, -11, 27.2, 5.6, -.56, 9.7, 27.8, 6, .2, 0, 4, 0, 0, -3.6, 0]];
function lunge(t: number): Upper { const [rz, ry, le, tw, rx, rh, rf, we, lx, lh, lf, cp, fy, fz, fp, by, bz, bp] = curve(t, LUNGE); return up({ lean: le, yaw: tw, hp: -le * .5, hy: -tw * .75, hR: [rx, rh, rf], hL: [lx, lh, lf], eR: [-1, -.1, -.6], eL: [1, .1, -.3], wdir: dir(.02, we, 1), wup: [0, 1, 0], ry, rz, cape: cp, wave: .2, ph: t, side: tw * .4, legs: [4, Math.max(0, fy), fz, fp, 4, Math.max(0, by), bz, bp], hips: .4 }); }
/** Everything he does with his arms: how many pictures it has and how each looks. `ph` is where his legs are in their cycle. */
export const UPPER: Record<string, { n: number; pose: (t: number, ph: number) => Upper }> = {
  idle: { n: 12, pose: t => { const b = Math.sin(TAU * t), c = Math.sin(TAU * t - .9); return up({ lean: .07 + b * .012, yaw: -.36, roll: .02, hp: .04 - c * .02, hy: .3, hR: [-11.2, 26.8 + c * .7, 5], hL: [9.6, 27.6 + c * .7, 6.4], wdir: norm([-.4, -.62, .78]), ry: -1.7 + b * .5, cape: .15 + c * .03, wave: .12, ph: t, hips: .5 }); } },
  /** Nobody near, and nothing to do: both hands on the pommel, the point on the ground. */ rest: { n: 16, pose: t => { const b = Math.sin(TAU * t), c = Math.sin(TAU * t - .9); return up({ lean: .04 + b * .014, yaw: 0, hp: .22 + c * .035, hR: [-1.7, 31.2 + c * .5, 9.6], hL: [1.9, 32.8 + c * .5, 9.4], eR: [-1, -.35, -.3], eL: [1, -.35, -.3], wdir: [0, -1, .03], wup: [.86, 0, -.5], ry: -.7 + b * .35, cape: .14 + c * .05, wave: .17, side: Math.sin(TAU * t + 1.4) * .14, ph: t, st: [2, -1.6, 6], hips: 0 }); } },
  walk: { n: 1, pose: (_, ph) => { const c = Math.cos(TAU * ph), b = Math.cos(TAU * 2 * (ph - .06)); return up({ lean: .12, yaw: c * .16, roll: Math.sin(TAU * ph) * .025, hp: -.06, hy: -c * .1, hR: [-11.4, 26 - b * .5, 1 + c * 2.4], hL: [10, 27.4 - b * .4, 4 - c * 5], wdir: norm([-.34, -.62 + b * .02, -.62 - c * .06]), wup: [.3, 1, 0], eR: [-1, 0, -.8], cape: .4 + b * .04, wave: .2, ph }); } },
  run: { n: 1, pose: (_, ph) => { const c = Math.cos(TAU * ph), b = Math.cos(TAU * 2 * (ph - .2)); return up({ lean: .36 + b * .025, yaw: c * .3 - .1, roll: Math.sin(TAU * ph) * .045, hp: -.24, hy: -c * .2 + .06, hR: [-11.5, 26.4 - b * 1.3, -3.6 + c * 3], hL: [10, 28.6 + c * 1.2 - b * .8, 8 - c * 8.6], wdir: norm([-.34, -.3 + b * .09, -1]), wup: [.3, 1, 0], eR: [-1, .1, -.8], eL: [.8, -.5, -1], cape: 1 + b * .09, wave: .3, ph: ph * 2 }); } },
  sprint: { n: 1, pose: (_, ph) => { const c = Math.cos(TAU * ph), b = Math.cos(TAU * 2 * (ph - .2)); return up({ lean: .6 + b * .03, yaw: c * .34 - .16, roll: Math.sin(TAU * ph) * .05, hp: -.44, hy: -c * .22 + .1, hR: [-11.8, 25 - b * 1.4, -5.4 + c * 3], hL: [9.4, 28 + c * 2 - b, 12 - c * 10], wdir: norm([-.26, -.12 + b * .08, -1]), wup: [.3, 1, 0], eR: [-1, .3, -.8], eL: [.8, -.5, -1], cape: 1.34 + b * .07, wave: .26, ph: ph * 2 }); } },
  atk1: { n: 13, pose: t => cut(t + .5 / 13, A1, .075) }, atk2: { n: 13, pose: t => cut(t + .5 / 13, A2, .075) }, atk3: { n: 19, pose: t => slam(t + .5 / 19, A3, .05) },
  dash: { n: 11, pose: t => leap(t + .5 / 11, DASH, .2) }, land: { n: 8, pose: (t, ph) => land(t + .5 / 8, ph) }, skid: { n: 14, pose: t => leap(t + .5 / 14, SKID, .24) }, cast: { n: 12, pose: t => cast(t + .5 / 12) }, lunge: { n: 20, pose: t => lunge(t + .5 / 20) }, raise: { n: 18, pose: t => lift(t + .5 / 18) }, loft: { n: 8, pose: t => lift(1, Math.sin(TAU * t)) }, fell: { n: 20, pose: t => slam(t + .5 / 20, FELL, .035, .22, 16.5) }, halt: { n: 8, pose: t => halt(t + .5 / 8) }, hurt: { n: 7, pose: t => reel(t, HURT) }, lurch: { n: 7, pose: t => reel(t, LURCH) }, die: { n: 26, pose: t => die(t * 26 / 25) },
};
/** How far into each of its pictures a blow lands. Whatever the weapon and however fast, the blade is there when it hits. */ export const LANDS: Record<string, number> = { atk1: .352, atk2: .352, atk3: .425, fell: .3 }; /** The picture in which it holds for an instant if it met something. */ export const BITES: Record<string, number> = { atk1: .39, atk2: .39, atk3: .474, lunge: .3, fell: .33 };

/** One picture of him, in whole numbers, so that it can be kept and shown again. */
export interface Shot { /** The way he faces, in sixteenths of a turn. */ d: number; /** What his body does, and which picture of it. */ up: string; f: number; /** What his legs do, how far through the cycle (sixteenths), which way he goes from where he faces (eighths), and how much of it is step and how much is stance (0 to 3). */ g: GaitId; ph: number; rel: number; k: number; /** How far he looks to a side while his body goes on, -2 to 2. */ look?: number }
export const PH = 16;

export function pose(s: Shot): Pose {
  const ph = s.ph / PH, U = UPPER[s.up].pose(s.f / UPPER[s.up].n, ph), g = GAITS[s.g], k = s.k / 3, p = heroBase();
  const psi = (s.rel > 4 ? s.rel - 8 : s.rel) * Math.PI / 4, back = Math.abs(psi) > Math.PI / 2 + .1, ly = clamp(back ? psi - Math.sign(psi) * Math.PI : psi, -1.1, 1.1) * .85 * k, c = Math.cos(TAU * ph), lead = c >= -1e-6;
  const L = U.legs, stand = (left: boolean): V3 => { const fore = left === lead, i = left ? 1 : -1; return L ? fore ? [i * L[0], L[1], L[2]] : [i * L[4], L[5], L[6]] : [i * U.st[2], 0, fore ? U.st[0] : U.st[1]]; }, tilt = (left: boolean) => (L ? L[left === lead ? 3 : 7] : 0) * (1 - k);
  const go = (left: boolean): [V3, number] => { const [z, y, r] = foot(ph + (left ? 0 : .5), g), w = (left ? 1 : -1) * g.width; return [[Math.cos(ly) * w + Math.sin(psi) * z, y, -Math.sin(ly) * w + Math.cos(psi) * z], back ? -r * .5 : r]; };
  const [aL, rL] = go(true), [aR, rR] = go(false); p.fL = mix(stand(true), aL, k); p.fR = mix(stand(false), aR, k); p.pL = rL * k + tilt(true); p.pR = rR * k + tilt(false); p.x.toe = ly;
  // whoever stands with one foot well behind him has that heel off the ground
  if (k < 1 && !L) for (const left of [true, false]) if (left !== lead) { const h = clamp((-U.st[1] - 6) / 8) * (1 - k); if (left) { p.pL += h * .8; p.fL[1] += h * 1.6; } else { p.pR += h * .8; p.fR[1] += h * 1.6; } }
  const bob = -g.drop - g.bob * Math.cos(TAU * 2 * (ph - g.low)), fight = UPPER[s.up].n > 1 && s.up !== 'idle' && s.up !== 'rest', ry = lerp(U.ry, fight ? Math.min(U.ry, bob) : bob, k);
  p.root = [Math.sin(TAU * ph) * .5 * k, ry, U.rz * (1 - k * .5)]; p.pyaw = ly - c * g.yaw * k + U.yaw * U.hips * (1 - k * .55); p.twist = U.yaw - p.pyaw; p.lean = U.lean; p.roll = U.roll; p.hp = U.hp; p.hy = U.hy + (s.look ?? 0) * .42;
  const lift: V3 = [0, ry, U.rz * (1 - k * .5) - U.rz]; p.hR = add(U.hR, lift); p.hL = add(U.hL, lift); p.eR = U.eR; p.eL = U.eL; p.wdir = U.wdir; p.wup = U.wup; p.cape = U.cape; p.wave = U.wave; p.ph = U.ph; p.x.capeSide = U.side; p.x.step = k; p.x.leg = ph; if (U.palm) p.x.palm = U.palm; if (U.was) { p.x.wx = U.was[0]; p.x.wy = U.was[1]; p.x.wz = U.was[2]; }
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
  cloak(m, 'cape', on(C, [0, 11.6, -5]), { w0: 7.6, w1: 13, len: 35, drag: p.cape, wave: p.wave, ph: p.ph, tatter: .2, seed: 2, folds: 3.5, wrap: .7, group: 50, side: p.x.capeSide ?? 0, back: Math.atan2(C.y[2], C.y[1]) + .14 });
  if (p.x.palm) { const q = add(J.ha[0], [0, 2.8, 0]), big = p.x.palm > 1; m.ball('holy', { ...P, o: q }, big ? 2.7 : 1.5, { group: 95 }); if (big) for (const [a, b] of [[1, 0], [-1, 0], [0, 1.25], [0, -1]]) m.limb('holy', q, add(q, [a * 5, b * 5, 0]), 1, .35, { group: 95 }); }
  sword(m, J.ha[1], p.wdir, p.wup, 31, 2.8); return m;
}
const GREY = ['#12131c', '#262b3b', '#414b60', '#64728a', '#8d9baa', '#bcc6c9', '#f0eedf'];
/** His own paint: what is on his legs is lighter than the rest of his steel, because they stand in the shadow of everything above them. */
export const KNIGHT: { style: Style; size: number; anchor: number } = { size: 152, anchor: .72, style: { ...styleA, mats: { ...styleA.mats, holy: { ramp: ['#ffd76a', '#fff0b0', '#fffbe6'], glow: 1, bias: .25 },
  greave: { ramp: GREY, spec: .3, gloss: 26, edge: 1, gain: .95, bias: .15 }, greave2: { ramp: GREY, spec: .1, gloss: 26, gain: .75, bias: .1 },
  hose: { ramp: ['#11111b', '#212434', '#363b50', '#525a72', '#747d92'], gain: .9, bias: .34 }, hose2: { ramp: ['#11111b', '#212434', '#363b50', '#525a72', '#747d92'], gain: .7, bias: .2 },
  /* his sword is the brightest thing he has: turned from the light it is steel, never black */ blade: { ...styleA.mats.blade, ramp: ['#444e60', '#606d80', '#7f8d9c', '#a6b3bb', '#d0dadb', '#f7f6ea'] },
} } };

/** Halfway between two poses. */
function between(a: Pose, b: Pose, q: number): Pose {
  const n = (x: number, y: number) => lerp(x, y, q), v = (x: V3, y: V3) => mix(x, y, q), u = (x: V3, y: V3) => { const m = mix(x, y, q); return Math.hypot(...m) < .2 ? (q < .5 ? x : y) : norm(m); }, x: Record<string, number> = { ...b.x };
  for (const k of ['toe', 'capeSide', 'step', 'palm']) if (a.x[k] !== undefined || b.x[k] !== undefined) x[k] = n(a.x[k] ?? 0, b.x[k] ?? 0);
  return { root: v(a.root, b.root), pyaw: n(a.pyaw, b.pyaw), lean: n(a.lean, b.lean), twist: n(a.twist, b.twist), roll: n(a.roll, b.roll), hp: n(a.hp, b.hp), hy: n(a.hy, b.hy), hr: n(a.hr, b.hr), fL: v(a.fL, b.fL), fR: v(a.fR, b.fR), pL: n(a.pL, b.pL), pR: n(a.pR, b.pR), hL: v(a.hL, b.hL), hR: v(a.hR, b.hR), eL: v(a.eL, b.eL), eR: v(a.eR, b.eR), wdir: u(a.wdir, b.wdir), wup: u(a.wup, b.wup), cape: n(a.cape, b.cape), wave: n(a.wave, b.wave), sway: n(a.sway, b.sway), ph: b.ph, x };
}
/** The playable knight uses the long stride from his first step. */
export const RUN_GAIT = 'sprint' as const;
export function runningCut(from: string, to: string) {
  return from === RUN_GAIT && (to === 'raise' || BITES[to] !== undefined)
    || to === RUN_GAIT && BITES[from] !== undefined;
}
/** The room a picture has on his sheet, and the room his shadow has. */ export const SLOT = [96, 96, 112, 64] as const;
/** What the game asks for: a picture, and while he changes from one thing to another also the picture he comes from and the fraction of the way to the new pose. */
export interface Ask extends Shot { from?: Shot; b?: number }
/** A painted picture: colour, normals and the shadow on the ground, each with where his feet are in it, and where the top of his head is. */
export interface Painted { w: number; h: number; ox: number; oy: number; col: Uint8Array; nrm: Uint8Array; sw: number; sh: number; sx: number; sy: number; shade: Uint8Array; hx: number; hy: number }
const CAP = 11.5, cp = Math.cos(styleA.pitch * D), sp = Math.sin(styleA.pitch * D);
/** Keep the cape trailing behind the shoulders as he brakes and pushes off. */
function blendedPose(a: Ask): Pose {
  const to = pose(a);
  if (!a.from || !a.b) return to;
  const from = pose(a.from), t = a.b;
  if (!runningCut(a.from.up, a.up)) return between(from, to, t);
  const p = between(from, to, t);
  // Coming out of the first cut, the sword is on the other side of the
  // torso. Carry the grip in front of the belt on its way back to the hip.
  if (from.hR[0] * to.hR[0] < 0) {
    const arc = Math.sin(Math.PI * t);
    p.hR[2] += 14 * arc;
    p.hL[2] += 5 * arc;
    const yaw = lerp(Math.atan2(from.wdir[0], from.wdir[2]), Math.atan2(to.wdir[0], to.wdir[2]), t);
    const dip = lerp(Math.asin(from.wdir[1]), Math.asin(to.wdir[1]), t) - arc * .63;
    p.wdir = [Math.sin(yaw) * Math.cos(dip), Math.sin(dip), Math.cos(yaw) * Math.cos(dip)];
  }
  const lag = t * t * (2 - t);
  p.cape = lerp(from.cape, to.cape, lag);
  p.ph = from.ph + (to.ph - from.ph - Math.round(to.ph - from.ph)) * lag;
  return p;
}
export function paint(a: Ask): Painted {
  const p = blendedPose(a), yaw = a.d * Math.PI / 8, r = render(knight(p, yaw), yaw, KNIGHT.style, KNIGHT.size, KNIGHT.anchor), n = r.nrm.d;
  for (let i = 0; i < n.length; i += 4) if (n[i + 3]) { n[i] = Math.min(255, Math.round(n[i] / 16) * 16); n[i + 1] = Math.min(255, Math.round(n[i + 1] / 16) * 16); n[i + 2] = Math.min(255, Math.round(n[i + 2] / 32) * 32); }
  const [x, y, z] = at(solve(HD, p).head, [0, CAP, 0]), Z = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return { w: r.col.w, h: r.col.h, ox: r.ox, oy: r.oy, col: r.col.d, nrm: n, sw: r.sh.w, sh: r.sh.h, sx: r.sx, sy: r.sy, shade: r.sh.d, hx: Math.round(x * Math.cos(yaw) + z * Math.sin(yaw)), hy: Math.round(y * cp - Z * sp) };
}
/** Where the point of his sword is in a picture, from where he stands: to the right, and up. */
export function point(s: Shot): [number, number] { const p = pose(s), yaw = s.d * Math.PI / 8, [x, y, z] = add(solve(HD, p).ha[1], mul(norm(p.wdir), 35)); return [Math.round(x * Math.cos(yaw) + z * Math.sin(yaw)), Math.round(y * cp - (-x * Math.sin(yaw) + z * Math.cos(yaw)) * sp)]; }
/** The pictures that stay in the sheet, for his doubles and for the book. They are taken from the same poses. */
const still = (n: number, fps: number, s: (i: number) => Omit<Shot, 'd'>) => ({ n, fps, pose: (t: number) => pose({ d: 0, ...s(Math.round(t * n) % n) }) }), stand = { g: 'step' as GaitId, ph: 0, rel: 0, k: 0 };
export const BAKED: Record<string, { n: number; fps: number; pose: (t: number) => Pose }> = {
  idle: still(8, 6, i => ({ up: 'idle', f: Math.round(i * 1.5), ...stand })), run: still(8, 11, i => ({ up: 'run', f: 0, g: 'run', ph: i * 2, rel: 0, k: 3 })),
  atk1: still(8, 15, i => ({ up: 'atk1', f: [0, 2, 3, 4, 5, 6, 8, 11][i], ...stand })), atk2: still(8, 15, i => ({ up: 'atk2', f: [0, 2, 3, 4, 5, 6, 8, 11][i], ...stand, ph: 8 })), atk3: still(10, 12, i => ({ up: 'atk3', f: [0, 2, 4, 7, 8, 9, 11, 13, 15, 17][i], ...stand })),
  dash: still(4, 18, i => ({ up: 'dash', f: [1, 3, 5, 8][i], ...stand })), cast: still(6, 18, i => ({ up: 'cast', f: i * 2 + 1, ...stand })), hurt: still(3, 14, i => ({ up: 'hurt', f: [0, 3, 5][i], ...stand })), lurch: still(3, 14, i => ({ up: 'lurch', f: [0, 3, 5][i], ...stand })), die: still(10, 11, i => ({ up: 'die', f: [0, 2, 5, 8, 13, 17, 19, 21, 23, 25][i], ...stand })),
  lunge: still(8, 18, i => ({ up: 'lunge', f: [1, 3, 6, 8, 11, 13, 16, 18][i], ...stand, ph: 8 })), raise: still(6, 20, i => ({ up: 'raise', f: i, ...stand })), loft: still(8, 7, i => ({ up: 'loft', f: i, ...stand })), bear: still(8, 10, i => ({ up: 'loft', f: i, g: 'walk', ph: i * 2, rel: 0, k: 3 })), fell: still(9, 16, i => ({ up: 'fell', f: [1, 5, 7, 9, 11, 13, 15, 17, 19][i], ...stand })),
};
