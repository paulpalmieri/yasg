import { type V3, type Frame, add, sub, mul, mad, mix, norm, lerp, smooth, clamp, frame, rot, at, aim, moved, TAU, D, noise } from '../math.ts';
import { Model } from '../mesh.ts'; import type { Style } from '../raster.ts';
import { type Dims, type Joints, type Pose, rest, solve, gait, keys, az, boot, cloak } from '../rig.ts';
import { styleA } from '../styleA.ts';
type A = Record<string, { n: number; fps: number; pose: (t: number) => any }>;
export const S: Style = { ...styleA, floor: true, mats: { ...styleA.mats,
  robe: { ramp: ['#1a1518', '#352b2c', '#5c4d47', '#8d7c69', '#bdae90', '#e6dcbd'], gain: 1.1, bias: -.05 },
  flesh: { ramp: ['#17131a', '#2f2830', '#51464a', '#786a65', '#a39482', '#cdbfa2'], gain: 1.12 },
  bronze: { ramp: ['#1a1210', '#38241a', '#614020', '#93672c', '#c79a48', '#f2d88a'], spec: .45, gloss: 16, gain: 1.15, weight: 1.2 },
  black: { ramp: ['#08080d', '#12121b', '#1e1f2c', '#2f3242', '#474d5e', '#687082'], gain: 1.15, edge: 0 },
  hex: { ramp: ['#5a2a6e', '#9a4ab0', '#e08ae0', '#ffe0ff'], glow: 1, weight: 1.3 },
} };
export const grow = (m: Model, k: number) => m.transform({ o: [0, 0, 0], x: [k, 0, 0], y: [0, k, 0], z: [0, 0, k] });
/** Floor-length robe whose hem follows the feet. */
function robe(m: Model, J: Joints, mat: string, o: { r0: number; r1: number; top: number; folds: number; tat: number; group: number; lift?: number }) {
  const { pelvis: P, p } = J, H = P.o[1] - (o.lift ?? .4); const zf = Math.max(J.foot[0][2], J.foot[1][2], 2), zb = Math.min(J.foot[0][2], J.foot[1][2], -2); const n = 9;
  const rings = [...Array(n + 1)].map((_, i) => { const k = i / n, q = smooth(k), y = lerp(o.top, -H, k), r = lerp(o.r0, o.r1, Math.pow(k, .8)); return { y, rx: r, rz: lerp(r * .8, Math.max(r * .72, (zf - zb) / 2 + 3), q), z: lerp(0, (zf + zb) / 2 - p.sway * 2, q), x: Math.sin(TAU * p.ph - k * 2) * k * .9 }; });
  const f: Frame = { o: P.o, x: norm([P.x[0], 0, P.x[2]]), y: [0, 1, 0], z: norm([P.z[0], 0, P.z[2]]) };
  m.loft(mat, f, rings, { group: o.group, cap: false, seg: 40, shape: (th, t) => 1 + .1 * t * Math.sin(th * o.folds + p.ph * TAU), frag: (u, w) => { const e = Math.abs(((u * 13.3) % 1) - .5) * 2; if (w > 1 - o.tat * (.3 + .7 * e)) return { cut: true }; return { tone: Math.sin(u * TAU * o.folds) > .72 ? -.1 * w : 0 }; } });
  return (k: number) => { const i = Math.min(n, Math.round(k * n)), r = rings[i]; return { f, y: r.y, z: r.z + r.rz, x: r.x }; };
}
const sleeve = (m: Model, mat: string, sh: V3, el: V3, ha: V3, r: number, g: number) => { m.limb(mat, sh, el, r, r * 1.05, { group: g }); const f = aim(el, sub(ha, el), [0, 1, 0]), L = Math.hypot(...sub(ha, el)); m.grid(mat, 14, 6, (u, w) => { const a = u * TAU, q = lerp(r, r * 1.55, w), dn = Math.max(0, -Math.sin(a)) * w * r * .9; return at(f, [Math.cos(a) * q * .85, L * .93 * w, Math.sin(a) * q - dn]); }, { wrap: true, group: g }); };

// ---------------------------------------------------------------- the Candle Priest
const PD: Dims = { thigh: 12, shin: 12, ankle: 2.2, hip: 3, spine: 18, shoulder: 5.8, upper: 9, fore: 9, neck: 3.2 };
export function priest(p: Pose): Model {
  const m = new Model(), J = solve(PD, p), { pelvis: P, chest: C, head: H } = J; const front = robe(m, J, 'robe', { r0: 5.4, r1: 9.4, top: 3, folds: 9, tat: .07, group: 20 });
  m.loft('robe', C, [{ y: -4, rx: 5.2, rz: 4.1 }, { y: 2, rx: 5.6, rz: 4.5 }, { y: 7, rx: 6.4, rz: 4.7 }, { y: 11, rx: 5.2, rz: 4 }, { y: 13, rx: 2.8, rz: 2.7 }], { group: 21 }); m.loft('leather', P, [{ y: 1.4, rx: 5.7, rz: 4.6 }, { y: 3.4, rx: 5.6, rz: 4.5 }], { group: 22 });
  for (const s of [-1, 1]) m.grid('cape', 3, 9, (u, w) => { const q = front(w * .92); return at(q.f, [s * lerp(1.6, 4.2, w) + (u - .5) * 2.4 + q.x, q.y - .5, q.z + .7]); }, { group: 23, frag: (_, w) => (w > .84 && w < .9 ? { mat: 'gold' } : undefined) });
  m.loft('cape', C, [{ y: 13.6, rx: 3.6, rz: 3.4 }, { y: 11.8, rx: 6.6, rz: 5.2 }, { y: 7.4, rx: 7.8, rz: 5.9 }], { group: 24, cap: false, frag: (_, w) => (w > .82 ? { mat: 'gold' } : undefined) });
  for (const i of [0, 1]) { sleeve(m, 'robe', J.sh[i], J.el[i], J.ha[i], 2.6, 30 + i); m.ball('bone', frame(J.ha[i]), 1.7, { group: 34 + i }); }
  // cowl, hollow skull face, sun-disc halo
  m.ball('void', moved(H, [0, 3.4, .3]), [3.6, 4.4, 3.9], { group: 40 }); m.ball('bone', moved(H, [0, 4.2, 1.4]), [2.9, 3.4, 2.8], { group: 42 }); m.loft('bone', H, [{ y: -.6, rx: 1.4, rz: 1, z: 2.8 }, { y: 1.4, rx: 2, rz: 1.5, z: 2.6 }, { y: 3, rx: 2.5, rz: 2, z: 2 }], { group: 42 });
  m.grid('robe', 26, 12, (u, w) => { const th = -Math.PI / 2 + (u - .5) * TAU * .72, sd = Math.abs(u - .5) * 2, y = lerp(9.6, -3.6, w), rr = Math.sin(Math.min(1, w * 1.5 + .05) * Math.PI / 2), r = lerp(4.4, 5.8, w) * rr, bk = Math.pow(1 - sd, 1.5); return at(H, [Math.cos(th) * r, y - bk * (1 - rr), Math.sin(th) * r * 1.08 + Math.pow(sd, 5) * 1.6 - bk * (1 - w) * 1.4]); }, { group: 41, frag: u => (Math.abs(u - .5) > .44 ? { mat: 'gold' } : undefined) });
  const F = rot(moved(H, [0, 6, -4]), -.1); m.grid('gold', 30, 2, (u, w) => { const a = u * TAU, R = lerp(6.6, 8.8, w) + (w > .9 ? (Math.floor(u * 30) % 3 === 0 ? 2.2 : 0) : 0); return at(F, [Math.cos(a) * R, Math.sin(a) * R, 0]); }, { wrap: true, group: 43 });
  for (const s of [-1, 1]) { const e = at(H, [s * 1.35, 4.4, 4.3]); m.mark(e, '#1a0d18', 0, [[0, 0], [s, 0], [0, 1]], 3.4); m.mark(e, '#e08ae0', 1, [[0, 0]], 3.4); }
  // staff with a caged flame
  const g = J.ha[1], f = aim(g, p.wdir, p.wup), top = at(f, [0, 21, 0]); m.limb('bark', at(f, [0, -24, 0]), top, .85, .95, { group: 50 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; m.tube('gold', [0, .3, .7, 1].map(q => at(f, [Math.cos(a) * Math.sin(q * Math.PI) * 3.2, 21 + q * 8.4, Math.sin(a) * Math.sin(q * Math.PI) * 3.2] as V3)), () => .5, { group: 51, seg: 5 }); } const gl = p.x.glow ?? 0; m.ball('hex', moved(f, [0, 25, 0]), 1.5 + gl * 1.1, { group: 52 });
  if (gl > .1) { const h = add(J.ha[0], [0, 3.6, 0]); m.ball('hex', frame(h), .6 + gl * 1.9, { group: 53 }); }
  if (p.x.die) m.dissolve(p.x.die, 7, 8); return m;
}
const pBase = () => { const p = rest(PD); p.hR = [-10, 28, 5]; p.wdir = [0, 1, .04]; p.wup = [1, 0, 0]; p.hL = [6, 27, 6]; p.hp = -.3; return p; };
export const priestAnims: A = {
  run: { n: 8, fps: 8, pose: t => { const p = pBase(); const b = Math.sin(TAU * t); gait(p, PD, t, { stride: 4.5, lift: 1.5, bob: .8, lean: .12, twist: .14, width: 2.6 }); p.hp = -.36; p.hR = [-10.5, 28 + b * .8, 6]; p.wdir = norm([-.05 + b * .05, 1, .06]); p.wup = [1, 0, 0]; p.hL = [6.5, 26 - b, 7]; p.sway = 1; p.x.glow = .12; return p; } },
  atk: { n: 9, fps: 12, pose: t => { const p = pBase(); const [k, d] = keys(t, [[0, 0, 0], [.3, .8, 0], [.54, 1, 0], [.64, .3, 1], [.8, .1, 1], [1, 0, 0]]); p.lean = -.12 * k + .3 * d; p.hp = -.4 - k * .15 + d * .1; p.root = [0, k * .8 - d * 1.6, 0]; p.fL = [4, 0, 4]; p.fR = [-4, 0, -4]; p.hR = [-10 - k, 28 + k * 9 - d * 4, 6 + d * 6]; p.wdir = norm([-.1 * k, 1, .04 + d * .55 - k * .1]); p.wup = [1, 0, 0]; p.hL = [7 + k * 3.5, 27 + k * 20 - d * 5, 7 + d * 6]; p.eL = [1, -.2, 0]; p.x.glow = Math.max(k, .15); p.ph = t; return p; } },
  die: { n: 9, fps: 13, pose: t => { const p = priestAnims.run.pose(0); p.lean = -.25 - t * .2; p.hp = -.7; p.hL = [11, 34, 4]; p.hR = [-13, 32, 3]; p.x.glow = 1 - t; p.x.die = t * 1.02 + .05; return p; } },
};

// ---------------------------------------------------------------- the Tombbearer
const BD: Dims = { thigh: 11.5, shin: 11, ankle: 3, hip: 5.6, spine: 23, shoulder: 12, upper: 13, fore: 13, neck: 1.6 };
export function brute(p: Pose): Model {
  const m = new Model(), J = solve(BD, p), { pelvis: P, chest: C, head: H } = J;
  for (const i of [0, 1]) { const s = i ? -1 : 1; m.limb('flesh', J.hip[i], J.knee[i], 5.4, 4.2, { group: 10 + i }); m.limb('rag', mix(J.knee[i], J.foot[i], .1), J.foot[i], 4, 3.2, { group: 12 + i, mid: 1.1 }); boot(m, J, i, 'leather', 3.4, 8.5);
    m.limb('flesh', J.sh[i], J.el[i], 5, 4.1, { group: 30 + i, mid: 1.16 }); m.limb('flesh', J.el[i], J.ha[i], 4.3, 3.1, { group: 32 + i, mid: 1.22 }); m.loft('iron', aim(mix(J.el[i], J.ha[i], .56), sub(J.ha[i], J.el[i])), [{ y: 0, rx: 4.6, rz: 4.6 }, { y: 4.4, rx: 4.2, rz: 4.2 }], { group: 34 + i }); m.ball('flesh', frame(J.ha[i]), 3.4, { group: 36 + i }); m.ball('flesh', frame(add(J.sh[i], [0, 1, 0])), [5.8, 5.4, 5.8], { group: 30 + i });
    m.tube('iron', [at(C, [s * 9, 17, 1]), at(C, [s * 5.5, 10, 8.6]), at(C, [s * 1.4, 4, 9.6])], () => .95, { group: 38, frag: (_, w) => (Math.floor(w * 12) % 2 ? { tone: -.4 } : undefined) }); }
  m.loft('flesh', C, [{ y: -7, rx: 8.6, rz: 7.6, z: 1 }, { y: -2, rx: 9.6, rz: 8.8, z: 1.6 }, { y: 4, rx: 10.4, rz: 8.2, z: .8 }, { y: 10, rx: 12, rz: 8, z: 0 }, { y: 15, rx: 11, rz: 7.4, z: -.8 }, { y: 19, rx: 5.5, rz: 4.6, z: 0 }], { group: 24, frag: (u, w) => (Math.abs(u - .25) < .012 && w > .2 && w < .8 ? { tone: -.35 } : Math.abs(((w * 7) % 1) - .5) < .07 && Math.abs(u - .25) < .05 ? { mat: 'leather' } : undefined) });
  m.loft('rag', P, [{ y: 4, rx: 8.8, rz: 7.8 }, { y: 0, rx: 9.6, rz: 8.4 }, { y: -8, rx: 10.4, rz: 9, z: (J.knee[0][2] + J.knee[1][2]) * .3 }], { group: 26, cap: false, shape: (th, t) => 1 + .07 * t * Math.sin(th * 7), frag: (u, w) => (w > .66 + .34 * Math.abs(((u * 8) % 1) - .5) * 2 ? { cut: true } : undefined) }); m.loft('leather', P, [{ y: 2.4, rx: 9.2, rz: 8.2 }, { y: 5, rx: 9, rz: 8 }], { group: 27 }); m.ball('bone', moved(P, [0, 2.4, 9]), [2.4, 2.6, 1.6], { group: 28 });
  // iron sack-mask with a barred slit
  m.loft('iron', H, [{ y: -4, rx: 3.6, rz: 3.8, z: 1.6 }, { y: 0, rx: 4.6, rz: 4.8, z: 1.2 }, { y: 4.4, rx: 4.6, rz: 4.7, z: .6 }, { y: 7.6, rx: 3, rz: 3.2, z: 0 }], { group: 40, frag: (u, w) => (Math.abs(w - .62) < .035 ? { tone: -.35 } : Math.abs(((u * 9) % 1) - .5) < .06 && w > .7 ? { tone: .25 } : undefined) }); for (const s of [-1, 1]) m.mark(at(H, [s * 1.8, 2.8, 5.6]), '#ff8a35', 1, [[0, 0], [s, 0]], 3.4);
  // gravestone hammer
  if (!p.x.free) maul(m, aim(J.ha[1], p.wdir, p.wup)); grow(m, 1.26); return m;
}
/** His hammer: a gravestone on a beam. It is its own piece, because he drops it when he dies. */
export function maul(m: Model, f: Frame) {
  m.limb('bark', at(f, [0, -9, 0]), at(f, [0, 27, 0]), 1.5, 1.6, { group: 50 }); for (const y of [17, 27]) m.loft('iron', moved(f, [0, y, 0]), [{ y: -1.2, rx: 3, rz: 5.6 }, { y: 1.2, rx: 3, rz: 5.6 }], { group: 51, seg: 8 });
  const T = rot(moved(f, [0, 22, 0]), Math.PI / 2, 0, 0); m.plate('stone', T, [[-7.5, -11], [7.5, -11], [7.5, 6], [5.4, 10], [0, 12.4], [-5.4, 10], [-7.5, 6]], 4.4, { group: 52, frag: (u, v) => { const n = noise(u * 5, v * 7, 4); return n > .72 ? { mat: 'moss' } : { tone: (n - .5) * .3 - (Math.abs(u - .5) < .07 && v > .3 && v < .8 || Math.abs(v - .62) < .05 && Math.abs(u - .5) < .22 ? .35 : 0) }; } });
}
const bBase = () => { const p = rest(BD); p.lean = .34; p.hp = -.72; p.fL = [7.5, 0, 3]; p.fR = [-7.5, 0, -3]; return p; };
export const bruteAnims: A = {
  run: { n: 8, fps: 8, pose: t => { const p = bBase(); gait(p, BD, t, { stride: 8.5, lift: 5, bob: 3, lean: .36, twist: .3, width: 7 }); const c = Math.cos(TAU * t); p.hp = -.74; p.roll = Math.sin(TAU * t) * .1; p.hR = [-17, 24 + c * 1.5, 0]; p.wdir = norm([-.18, .06 + c * .05, -1]); p.wup = [1, 0, 0]; p.eR = [-1, .2, -.4]; p.hL = [17, 17 + Math.abs(c), 7 - c * 6]; return p; } },
  atk: { n: 11, fps: 12, pose: t => { const p = bBase(); const [el, hy, hz, le, ry] = keys(t, [[0, 60, 30, 10, .3, -2], [.3, 125, 52, 2, -.12, .5], [.55, 136, 55, 0, -.2, 1], [.63, 0, 24, 21, .75, -6], [.7, -16, 17, 21, .84, -8], [.86, -16, 17, 21, .82, -8], [1, 20, 26, 14, .4, -3]], x => x); const e = el * D; p.root = [0, ry, lerp(-2, 4, smooth(t * 1.8))]; p.fL = [8, 0, 8]; p.fR = [-8, 0, -8]; p.lean = le; const d: V3 = norm([.05, Math.sin(e), Math.cos(e)]); p.hR = [-3, hy, hz]; p.wdir = d; p.wup = [1, 0, 0]; p.hL = add([3, 0, 0], sub([0, hy, hz], mul(d, 7))); p.eL = [1, -.3, -.2]; p.eR = [-1, -.3, -.2]; return p; } },
  // struck dead: thrown back, the hammer goes, the knees give, the head sinks, and then the whole weight comes down flat and bounces once
  die: { n: 13, fps: 14, pose: t => { const p = bBase(); const [ry, le, hd, k, hx, hy, hz] = keys(t, [[0, 0, -.2, -.9, 0, 20, 36, 0], [.09, 0, -.4, -1.1, 0, 24, 42, -7], [.2, -3, -.3, -.9, .3, 22, 34, -4], [.31, -12.4, .06, -.2, 1, 17, 15, 5], [.38, -11.6, .02, .1, 1, 16, 14, 5], [.52, -12.4, .24, .7, 1, 14, 9, 9], [.62, -12.8, .4, .85, 1.1, 14, 8, 13], [.74, -15.4, .92, .9, 1.7, 17, 6, 26], [.83, -17.6, 1.16, 1, 2.2, 20, 2, 32], [.917, -16, 1.06, .9, 2.2, 20, 5, 31], [1, -17.6, 1.17, 1.05, 2.2, 20, 2, 32]]); p.root = [0, ry, k > 1 ? (k - 1) * 5 : 0]; p.lean = le; p.hp = hd; p.roll = t > .3 && t < .75 ? .07 : 0; const back = 3 - 12 * k; p.fL = [8, .5, back]; p.fR = [-8.5, .5, back - 2]; p.pL = p.pR = 1.2 * Math.min(1, k); p.hL = [hx, hy, hz]; p.hR = [-hx - 1, hy, hz - 2]; p.eL = [1, .2, -.4]; p.eR = [-1, .2, -.4];
    p.x.free = 1; return p; } },
  /** Up out of the ground, on the way to standing: the old slow slump, played backwards. */
  rise: { n: 4, fps: 10, pose: t => { const p = bBase(); const [ry, le, hy, k] = keys(1 - t, [[0, 0, .3, 26, 0], [.45, -11, .3, 22, 1], [1, -16, .9, 6, 1]]); p.root = [0, ry, k * 3]; p.lean = le; p.fL = [8, .5, lerp(3, -9, k)]; p.fR = [-8, .5, lerp(-3, -10, k)]; p.pL = p.pR = 1.2 * k; p.hR = [-17, hy, 8]; p.hL = [17, hy, 12]; p.wdir = norm([-.18, .1, -1]); p.wup = [1, 0, 0]; return p; } },
};

// ---------------------------------------------------------------- the Hollow Abbot
const AD: Dims = { thigh: 20, shin: 20, ankle: 3, hip: 5, spine: 30, shoulder: 11, upper: 15.5, fore: 15.5, neck: 5 };
/** His two horned plates with a gold cross and band, standing on `F`. */
export function mitre(m: Model, F: Frame) { for (const z of [2.6, -2.8]) m.plate('robe', rot(moved(F, [0, 0, z]), z > 0 ? -.12 : .1), [[-7, -2], [7, -2], [8.2, 8], [5, 14], z > 0 ? [2.4, 19] : [0, 22], z > 0 ? [.6, 15.6] : [-.2, 21.6], [-3.4, 18], [-5.4, 13], [-8.2, 8]], 1.3, { group: 43, frag: (u, w) => (Math.abs(u - .5) < .07 || (Math.abs(w - .46) < .05 && Math.abs(u - .5) < .3) || w < .12 ? { mat: 'gold' } : undefined) }); m.loft('gold', F, [{ y: -2.6, rx: 7.6, rz: 6.2 }, { y: .4, rx: 7.8, rz: 6.4 }], { group: 44, cap: false, seg: 26 }); }
/** The church bell on his crozier. It hangs along the up axis of `B`. */
export function handbell(m: Model, B: Frame) { m.loft('bronze', B, [{ y: 0, rx: 1.6, rz: 1.6 }, { y: .8, rx: 5, rz: 5 }, { y: 4, rx: 6.4, rz: 6.4 }, { y: 9.6, rx: 7.2, rz: 7.2 }, { y: 13.4, rx: 9, rz: 9 }, { y: 15.4, rx: 10.4, rz: 10.4 }], { group: 53, seg: 28, cap: false, frag: (_, w) => (Math.abs(w - .5) < .025 || Math.abs(w - .84) < .025 ? { tone: -.3 } : undefined) }); m.loft('void', B, [{ y: 15.2, rx: 9.6, rz: 9.6 }, { y: 14.8, rx: .1, rz: .1 }], { group: 54, cap: false }); m.ball('iron', moved(B, [0, 15.4, 0]), 2.4, { group: 55 }); }
export function abbot(p: Pose, v = 0): Model {
  const m = new Model(), J = solve(AD, p), { pelvis: P, chest: C, head: H } = J; const front = robe(m, J, 'black', { r0: 9.4, r1: 17, top: 5, folds: 11, tat: .12, group: 20 });
  m.loft('black', C, [{ y: -7, rx: 9, rz: 7.4 }, { y: 2, rx: 9.6, rz: 7.8 }, { y: 11, rx: 11.6, rz: 8.4 }, { y: 18, rx: 10, rz: 7.2 }, { y: 21, rx: 5, rz: 4.8 }], { group: 21 });
  m.grid('cape', 6, 14, (u, w) => { const q = front(w * .93), s = u * 2 - 1; return at(q.f, [s * lerp(4, 6.6, w) + q.x, q.y - .5, q.z + 1.1 - s * s * 1.2]); }, { group: 23, frag: (u, w) => { const e = Math.abs(u * 2 - 1); if (w > .9 + .1 * (1 - Math.abs(((u * 4) % 1) - .5) * 2)) return { cut: true }; if (e > .74) return { mat: 'gold' }; const cy = Math.abs(w - .62), cx = Math.abs(u - .5); if ((cx < .07 && w > .42 && w < .84) || (cy < .025 && cx < .26)) return { mat: 'gold' }; } });
  m.loft('leather', P, [{ y: 2, rx: 9.8, rz: 8 }, { y: 5.4, rx: 9.6, rz: 7.8 }], { group: 22 }); for (let i = 0; i < 4; i++) { const a = .7 + i * .62, q: V3 = [Math.cos(a) * 10, -2 - (i % 2) * 2.5, Math.sin(a) * 8.6]; m.ball('bone', moved(P, q), [2.1, 2.3, 2], { group: 24 }); m.mark(at(P, [q[0] * 1.16, q[1] + .2, q[2] * 1.2]), '#1c1418', 0, [[0, 0], [1, 0]], 3); }
  for (const i of [0, 1]) { sleeve(m, 'black', J.sh[i], J.el[i], J.ha[i], 4.6, 30 + i); const f = aim(J.ha[i], sub(J.ha[i], J.el[i])); m.limb('bone', mix(J.el[i], J.ha[i], .72), J.ha[i], 1.5, 1.7, { group: 34 + i }); if (i === 0) for (let q = -1.5; q <= 1.5; q++) { const k = at(f, [q * 1.4, 4, .6]); m.limb('bone', J.ha[i], k, .9, .8, { group: 34 }); m.limb('bone', k, at(f, [q * 2.2, 7.6, 2.4]), .75, .4, { group: 34 }); } else m.ball('bone', frame(J.ha[i]), 2.6, { group: 35 }); }
  // layered mantle with a gold hem
  m.loft('cape', C, [{ y: 23.6, rx: 5.6, rz: 5.2 }, { y: 20, rx: 11.6, rz: 8.8 }, { y: 11.5, rx: 15.4, rz: 10.4, z: -.4 }], { group: 25, cap: false, seg: 36, shape: (th, t) => 1 + .05 * t * Math.sin(th * 10), frag: (u, w) => (w > .84 ? { mat: 'gold' } : w > .68 && w < .73 ? { mat: 'gold' } : undefined) });
  cloak(m, 'cape', moved(C, [0, 18, -8]), { w0: 12.5, w1: 21, len: 62, drag: p.cape, wave: p.wave, ph: p.ph, tatter: .16, seed: 5, folds: 4.5, wrap: .7, group: 26, trim: 'gold', nv: 16 });
  // empty cowl with one candle flame burning inside it
  m.ball('void', moved(H, [0, 5.4, .2]), [6, 7.6, 5.6], { group: 40 }); m.grid('black', 30, 15, (u, w) => { const th = -Math.PI / 2 + (u - .5) * TAU * .74, sd = Math.abs(u - .5) * 2, y = lerp(15.4, -6, w), rr = Math.sin(Math.min(1, w * 1.5 + .05) * Math.PI / 2), r = lerp(7.3, 9.8, w) * rr, bk = Math.pow(1 - sd, 1.5); return at(H, [Math.cos(th) * r, y - bk * (1 - rr) * 2, Math.sin(th) * r * 1.08 + Math.pow(sd, 5) * 3 - bk * (1 - w) * 2]); }, { group: 41, frag: u => (Math.abs(u - .5) > .455 ? { mat: 'gold' } : undefined) });
  if (!p.x.out) { const k = Math.floor(p.ph * 4) % 2, e = at(H, [0, 4.6, 6.4]); m.mark(e, '#f0762a', 1, [[-1, 1], [1, 1], [-1, 0], [1, 0], [0, 2], [k ? -1 : 1, -1], [0, -3 - k], [-1, 2], [1, 2]], 5); m.mark(e, '#ffc35c', 1, [[0, 1], [0, -1], [0, -2], [-1, 1], [1, 1]], 5); m.mark(e, '#fff3c4', 1, [[0, 0], [0, 1]], 5); }
  if (v === 0) mitre(m, rot(moved(H, [0, 13, -1.4]), -.08));
  if (v === 1) for (const s of [-1, 1]) { const b = at(H, [s * 4.6, 12, -1]), pts: V3[] = [[0, 0, 0], [s * 5, 6, -2], [s * 11, 10, -2], [s * 14, 18, 0], [s * 12.6, 26, 2]].map(q => add(b, q as V3)); m.tube('bone', pts, t => lerp(1.7, .5, t), { group: 44 }); for (const [i, d] of [[1, [s * 2, 9, 3]], [2, [s * 3, 9, -2]], [2, [s * -1.4, 8, 4]], [3, [s * 6, 5, 1]]] as [number, V3][]) m.tube('bone', [pts[i], add(pts[i], mul(d, .55)), add(pts[i], add(d, [0, 1, 0]))], t => lerp(1.2, .35, t), { group: 44 }); }
  if (v === 2) { const F = rot(moved(H, [0, 9, -6.5]), -.1); m.grid('gold', 36, 5, (u, w) => { const a = u * TAU, q = w * TAU, R = 15 + Math.cos(q) * .95; return at(F, [Math.cos(a) * R, Math.sin(a) * R, Math.sin(q) * .95]); }, { wrap: true, group: 44 }); for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI * 1.1 - .16, b = at(F, [Math.cos(a) * 15, Math.sin(a) * 15, 0]), h = 5 + (i % 3) * 1.4; m.limb('bone', b, add(b, [0, h, 0]), 1.25, 1.1, { group: 45 + i }); m.mark(add(b, [0, h + 2.6, 0]), '#ffc35c', 1, [[0, 0], [0, 1]], 4); m.mark(add(b, [0, h + 3.4, 0]), '#f0762a', 1, [[0, -1]], 4); } }
  // bell flail: a crozier with a church bell on a short chain
  const f = aim(J.ha[1], p.wdir, p.wup), tip = at(f, [0, 34, 0]); m.limb('bark', at(f, [0, -20, 0]), at(f, [0, 31, 0]), 1.5, 1.6, { group: 50 }); m.tube('gold', [[0, 30, 0], [0, 36, 0], [0, 40, 3], [0, 39, 7], [0, 34.5, 8], [0, 32, 5]].map(q => at(f, q as V3)), t => lerp(1.7, 1, t), { group: 51 });
  const cf = p.x.cf ?? 0, dn = norm(mix([0, -1, 0], p.wdir, cf)), ch = at(f, [0, 35, 6]); void tip; m.tube('iron', [ch, mad(ch, dn, 3), mad(ch, dn, 6)], () => .8, { group: 52, frag: (_, w) => (w * 5 % 1 > .5 ? { tone: -.3 } : undefined) }); const B = aim(mad(ch, dn, 5.4), dn);
  handbell(m, B);
  if (p.x.die) m.dissolve(p.x.die, 12, 11); return m;
}
const aBase = () => { const p = rest(AD); p.hp = -.34; p.fL = [7, 0, 5]; p.fR = [-7, 0, -5]; p.hR = [-19, 46, 10]; p.wdir = norm([-.08, 1, .1]); p.wup = [1, 0, 0]; p.hL = [15, 42, 12]; p.cape = .2; p.wave = .1; return p; };
const swing = (t: number, ks: [number, ...number[]][]) => { const p = aBase(); const [a, el, r, h, tw, le, z, cf] = keys(t, ks, x => x); const d = az(a, el); p.root = [0, -4, z]; p.fL = [9, 0, 10]; p.fR = [-9, 0, -10]; p.lean = le; p.twist = tw; p.pyaw = tw * .35; p.hy = -tw * .5; p.hp = -.3 - le * .4; p.hR = add([Math.sin(tw) * 3, h, 3], mul(norm([d[0], .001, d[2]]), r)); p.wdir = d; p.wup = Math.abs(el) > 60 ? [1, 0, 0] : [0, -1, 0]; p.hL = sub(p.hR, mul(d, 12)); p.eL = [.7, -.6, -.2]; p.eR = [-.7, -.6, -.4]; p.x.cf = cf; p.cape = .2 + Math.max(0, z) * .06; p.wave = .2; p.ph = t; return p; };
export const abbotAnims: A = {
  run: { n: 8, fps: 7, pose: t => { const p = aBase(); const b = Math.sin(TAU * t); gait(p, AD, t, { stride: 8, lift: 3, bob: 1.6, lean: .16, twist: .16, width: 6 }); p.hp = -.42; p.hR = [-20, 46 + b, 11]; p.wdir = norm([-.1 + b * .04, 1, .12]); p.wup = [1, 0, 0]; p.hL = [16, 40 - b, 13]; p.cape = .42; p.wave = .16; p.sway = 1.4; p.x.cf = b * .08; return p; } },
  sweep: { n: 11, fps: 12, pose: t => swing(t, [[0, -60, 40, 16, 46, -.3, .1, 0, .1], [.3, -130, 28, 18, 50, -.95, -.05, -3, .3], [.55, -150, 22, 18, 50, -1.1, -.08, -4, .4], [.61, -20, 0, 20, 40, .1, .3, 3, 1], [.68, 95, -8, 18, 38, .95, .42, 5, 1], [.85, 128, -6, 16, 38, 1.05, .36, 4, .6], [1, 10, 40, 15, 44, .1, .15, 0, .1]]) },
  slam: { n: 11, fps: 12, pose: t => swing(t, [[0, 0, 70, 12, 48, -.1, .1, 0, 0], [.3, 0, 118, 6, 72, -.1, -.18, -3, .5], [.55, 0, 128, 4, 75, -.1, -.24, -4, .6], [.62, 0, 8, 24, 42, 0, .55, 5, 1], [.7, 0, -16, 26, 32, 0, .72, 7, .75], [.86, 0, -16, 26, 32, 0, .7, 7, .6], [1, 0, 50, 15, 44, 0, .2, 1, .1]]) },
  cast: { n: 9, fps: 10, pose: t => { const p = aBase(); const [k, d] = keys(t, [[0, 0, 0], [.35, 1, 0], [.55, 1.05, 0], [.64, .7, 1], [.8, .7, .6], [1, 0, 0]]); const sw = Math.sin(t * 26) * .22 * k; p.root = [0, k * 2 - d * 3, 0]; p.lean = -.1 * k + .12 * d; p.hp = -.4 - .2 * k; p.hR = [-17, 46 + k * 36 - d * 14, 11]; p.wdir = norm([-.05 + sw, 1, .3]); p.wup = [1, 0, 0]; p.hL = [15 + k * 9, 42 + k * 24 - d * 6, 12 - k * 2]; p.eL = [1, -.3, 0]; p.cape = .22 + k * .4; p.wave = .24; p.ph = t; return p; } },
  stun: { n: 6, fps: 7, pose: t => { const p = aBase(); const b = Math.sin(TAU * t); p.root = [0, -21 + b * .7, 0]; p.lean = .46 + b * .03; p.hp = .25; p.fL = [8, 0, 11]; p.fR = [-8, 1, -17]; p.pR = 1.1; p.hR = [-15, 38 + b * .5, 15]; p.wdir = norm([-.05, 1, .05]); p.wup = [1, 0, 0]; p.hL = [-10, 32, 16]; p.cape = .12; p.wave = .08; p.ph = t; return p; } },
  die: { n: 14, fps: 9, pose: t => { const p = abbotAnims.stun.pose(0); const k = smooth(t / .3); p.root = [0, lerp(-10, -23, k), 0]; p.lean = lerp(-.1, .62, smooth(t / .5)); p.hp = lerp(-.7, .4, smooth(t / .5)); p.hL = [14, lerp(60, 26, k), 14]; p.ph = t; p.wave = .12; if (t > .45) p.x.out = 1; if (t > .42) p.x.die = (t - .42) / .56; return p; } },
};
export const still: A = { idle: { n: 1, fps: 1, pose: () => abbotAnims.run.pose(.1) } };
void clamp;
