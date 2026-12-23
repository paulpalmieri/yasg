import { type V3, ik, add, sub, mul, mad, mix, lerp, norm, cross, frame, rot, at, aim, dirOf, smooth, clamp, TAU, D } from './math.ts';
import { Model } from './mesh.ts';
import type { Style } from './raster.ts';
import { type Dims, type Pose, type Joints, rest, solve, gait, keys, az, boot, cloak } from './rig.ts';

export const styleA: Style = {
  key: 'A', pitch: 38, light: [-.62, .68, .4], ground: [-.55, .8, .16], shadow: .5, ao: .55, contrast: 1.15, base: .13, amp: .74, grad: .16, outline: 'sel', ink: '#07060c', inner: 2, lineDepth: 2.6,
  rim: { dir: [.85, .35, -.45], steps: 1, mix: '#5b86b8', amt: .45, cut: .5 },
  mats: {
    steel: { ramp: ['#0f1018', '#1e2230', '#343c4e', '#525e72', '#7b8896', '#adb8bb', '#ece9d8'], spec: .26, gloss: 30, edge: 1, gain: 1.1, bias: -.16 },
    dark: { ramp: ['#0b0a12', '#151522', '#232536', '#363a4e', '#515768'], edge: 0 },
    mail: { ramp: ['#0d0d15', '#1b1d2a', '#2d3141', '#474d5e', '#6b7280'], spec: .2 },
    cape: { ramp: ['#17070f', '#310b18', '#55121f', '#7e1e23', '#a83427', '#cf5b34'], gain: 1.2, bias: -.02 },
    hood: { ramp: ['#17070f', '#310b18', '#55121f', '#7e1e23', '#a83427', '#cf5b34'], gain: 1.15, edge: 1 },
    leather: { ramp: ['#120b0c', '#251516', '#3f241b', '#623b25', '#8b5c36', '#b88951'] },
    gold: { ramp: ['#24110f', '#4d2a14', '#80501b', '#bd842a', '#eabd4f', '#fff0ae'], spec: .5, gloss: 14, gain: 1.2, weight: 1.35 },
    blade: { ramp: ['#1a1d2a', '#333b4d', '#5a687c', '#8b9bab', '#c3d0d3', '#f7f6ea'], spec: .2, gloss: 14, weight: 1.9, gain: 1.25, bias: -.08, line: '#0b0c14' },
    void: { ramp: ['#050409', '#09070f', '#0f0b17'] },
    bone: { ramp: ['#1c1418', '#3b2d2c', '#6a5644', '#9d8562', '#cbb88a', '#ede2bb'], weight: 1.5, edge: 1, gain: 1.15 },
    rust: { ramp: ['#170f12', '#33201d', '#5a3425', '#875234', '#b27d54', '#d9b98f'], spec: .3, weight: 1.6 },
    cowl: { ramp: ['#0c1016', '#16202a', '#233543', '#36505c', '#547680'], gain: 1.1 },
    rag: { ramp: ['#100f14', '#201e26', '#35323b', '#504b50', '#716a67'], weight: 1.1 },
    wraith: { ramp: ['#060910', '#0c141e', '#13242e', '#1d3c42', '#30605c', '#5b9382'], gain: 1.15, bias: -.04 },
    ghost: { ramp: ['#2f7d74', '#5bc2a4', '#a8f0c9', '#eafff0'], glow: 1, weight: 1.2 },
    stone: { ramp: ['#11121a', '#20232f', '#343a48', '#4e5663', '#6f7880', '#989e9c'], edge: 1, bias: -.04 },
    moss: { ramp: ['#0e1612', '#1b2a1c', '#2f4426', '#506332', '#7d8745'] },
    bark: { ramp: ['#0e0a0e', '#1c1519', '#302529', '#4b3b3a', '#6d5a50'], weight: 1.3 },
    iron: { ramp: ['#0b0b12', '#191b26', '#2c303e', '#4a505f', '#7d8590'], spec: .3, weight: 1.5 },
    soul: { ramp: ['#1c5a6e', '#2f9aa0', '#6fe0c4', '#e6fff2'], glow: .9, gain: 1.7, bias: .02 },
    lamp: { ramp: ['#f0762a', '#ffc35c', '#fff3c4'], glow: 1, bias: .2 },
    ember: { ramp: ['#b2391a', '#f0762a', '#ffc35c', '#fff3c4'], glow: 1 },
  },
};

// ---------------------------------------------------------------- hero: the Penitent
const HD: Dims = { thigh: 12.5, shin: 12, ankle: 2.6, hip: 3.6, spine: 18, shoulder: 7.4, upper: 8.6, fore: 8.6, neck: 3.4 };
export function sword(m: Model, grip: V3, dir: V3, up: V3, L: number, W: number, mats = { b: 'blade', g: 'gold', h: 'leather' }) {
  const f = aim(grip, dir, up); m.limb(mats.h, at(f, [0, -7, 0]), at(f, [0, 3, 0]), 1.0, 1.0, { group: 90 }); m.ball(mats.g, moved2(f, [0, -8, 0]), 1.7, { group: 91 });
  const g = moved2(f, [0, 3.4, 0]); m.limb(mats.g, at(g, [-5.4, .9, 0]), at(g, [5.4, .9, 0]), .95, .95, { group: 91 }); m.ball(mats.g, g, [2, 1.6, 1.5], { group: 91 });
  m.plate(mats.b, moved2(f, [0, 4.4, 0]), [[-W, 0], [-W * .82, 5], [-W * .9, L * .78], [0, L], [W * .9, L * .78], [W * .82, 5], [W, 0]], W * .55, { ridge: true, group: 92, c: [0, 0] });
}
const moved2 = (f: ReturnType<typeof frame>, p: V3) => ({ ...f, o: at(f, p) });

/** Oath of the Vigil: crested great helm with a lit visor. */
function helm(m: Model, H: ReturnType<typeof frame>) {
  m.loft('steel', H, [{ y: -2.6, rx: 3.9, rz: 4.1, z: .4 }, { y: 1, rx: 4.5, rz: 4.9, z: .5 }, { y: 5, rx: 4.7, rz: 5.0, z: .3 }, { y: 8.4, rx: 4.2, rz: 4.4 }, { y: 10.2, rx: 2.4, rz: 2.6 }], { group: 41, frag: (u, w) => (Math.abs(w - .62) < .03 ? { tone: -.3 } : Math.abs(u - .25) < .02 ? { tone: .2 } : undefined) });
  m.loft('gold', H, [{ y: 5.6, rx: 4.85, rz: 5.15, z: .3 }, { y: 6.6, rx: 4.8, rz: 5.05, z: .3 }], { group: 43, cap: false });
  m.grid('cape', 4, 12, (u, w) => { const a = lerp(1.15, -1.75, w), R = 6.2 + 3.4 * Math.sin(w * Math.PI) * u; return at(H, [(u - .5) * .4, 4.2 + Math.cos(a) * R, .2 + Math.sin(a) * R - w * w * 3.5]); }, { group: 44, frag: (u, w) => ({ tone: Math.sin(w * 46) * .12 + u * .1 }) });
  for (const s of [-1, 1]) m.plate('gold', rot(moved2(H, [s * 4.9, 5.4, -.6]), .1, s * 1.35, s * .12), [[0, -1], [-3, 1], [-6.6, 5.4], [-4, 4.6], [-4.6, 7.6], [-2, 5.6], [-.6, 7], [1, 2]], .5, { group: 45 + (s > 0 ? 1 : 0) });
  for (const x of [-2, -1, 1, 2]) m.mark(at(H, [x * .95, 3.6, 5.2]), Math.abs(x) === 1 ? '#e8fbff' : '#7fc4f0', 1, undefined, 3);
}
/** Oath of Ash: a hot iron halo of spikes. */
function halo(m: Model, H: ReturnType<typeof frame>) {
  const F = rot(moved2(H, [0, 6.4, -4.2]), -.12); m.grid('iron', 28, 5, (u, w) => { const a = u * TAU, q = w * TAU, R = 8.6 + Math.cos(q) * .75; return at(F, [Math.cos(a) * R, Math.sin(a) * R, Math.sin(q) * .75]); }, { group: 46, wrap: true });
  for (let i = 0; i < 9; i++) { const a = (i / 8 - .06) * Math.PI * 1.12 - .02, c = Math.cos(a), s = Math.sin(a), L = i % 2 ? 11.6 : 13.6; m.limb('iron', at(F, [c * 8.6, s * 8.6, 0]), at(F, [c * L, s * L, 0]), .75, .3, { group: 46 }); m.mark(at(F, [c * L, s * L, .4]), i % 2 ? '#f0762a' : '#ffc35c', 1, undefined, 3); }
}
export function heroA(p: Pose, v = 0): Model {
  const m = new Model(), d = HD, J = solve(d, p); const { pelvis: P, chest: C, head: H } = J;
  // legs
  for (const i of [0, 1]) {
    m.limb('dark', J.hip[i], J.knee[i], 3.1, 2.4, { group: 10 + i }); m.limb('steel', mix(J.knee[i], J.foot[i], .08), J.foot[i], 2.5, 1.9, { group: 12 + i, mid: 1.12 });
    m.ball('steel', aim(mad(J.knee[i], [0, 0, 1], .6), sub(J.foot[i], J.hip[i])), [2.3, 2.5, 2.4], { group: 14 + i }); boot(m, J, i, 'steel', 2.2, 6.2);
  }
  // tabard skirt: rings follow the legs so knees push the cloth
  const kz = [J.knee[0][2], J.knee[1][2]], zf = Math.max(kz[0], kz[1], 1), zb = Math.min(kz[0], kz[1], -1); const sw = p.sway;
  const ring = (y: number, r: number, k: number) => ({ y, rx: r, rz: lerp(r * .78, (zf - zb) / 2 + 3, k), z: lerp(0, (zf + zb) / 2 - sw * 2, k), x: Math.sin(TAU * p.ph) * k * .6 });
  m.loft('dark', P, [ring(2.2, 5.2, 0), ring(-1, 5.9, .1), ring(-5, 6.6, .55), ring(-9.5, 7.4, .85), ring(-13, 8, 1)], { group: 20, cap: false, seg: 32, shape: (th, t) => 1 + .09 * t * Math.sin(th * 8 + p.ph * TAU), frag: (u, w) => { const e = Math.abs(((u * 11) % 1) - .5) * 2; if (w > .84 + .15 * e) return { cut: true }; } });
  // crimson front cloth
  const fz = (y: number, k: number) => { const r = ring(y, 6.2 + k * 1.8, k); return r.z + r.rz; };
  m.grid('cape', 4, 7, (u, w) => { const s = u * 2 - 1, k = [0, .1, .3, .55, .75, .9, 1, 1][Math.round(w * 7)]; const y = 1.5 - w * 17; return at(P, [s * lerp(2.6, 3.3, w), y, fz(y, k) + .9 - s * s * .7 + Math.sin(TAU * (p.ph * 2 - w)) * .4 * w]); }, { group: 21, frag: (u, w) => (w > .8 + .18 * (1 - Math.abs(u * 2 - 1)) ? { cut: true } : Math.abs(u * 2 - 1) > .72 && w < .8 ? { mat: 'gold' } : undefined) });
  m.loft('leather', P, [{ y: .6, rx: 5.7, rz: 4.5 }, { y: 3, rx: 5.6, rz: 4.4 }], { group: 22 }); m.ball('gold', moved2(P, [0, 1.8, 4.6]), [1.7, 1.6, .8], { group: 23 });
  // torso
  m.loft('steel', C, [{ y: -4, rx: 4.9, rz: 3.8 }, { y: 0, rx: 5.2, rz: 4.3 }, { y: 4, rx: 6.4, rz: 5.2, z: .3 }, { y: 8, rx: 6.9, rz: 5.1, z: .3 }, { y: 11, rx: 5.6, rz: 4.1 }, { y: 13, rx: 3, rz: 2.8 }], { group: 24, shape: (th) => 1 + .05 * Math.pow(Math.max(0, Math.sin(th)), 6), frag: (u, w) => (Math.abs(w - .44) < .03 ? { tone: -.25 } : undefined) });
  // arms
  for (const i of [0, 1]) {
    const s = i ? -1 : 1; m.limb('mail', J.sh[i], J.el[i], 2.5, 2.1, { group: 30 + i }); m.limb('steel', mix(J.el[i], J.ha[i], .12), J.ha[i], 2.35, 1.75, { group: 32 + i, mid: 1.1 }); m.ball('steel', frame(J.ha[i]), 2.0, { group: 34 + i });
    const pf = rot(moved2(C, [s * (d.shoulder + .6), d.spine * .6 + 1, 0]), 0, 0, -s * .42); m.ball('steel', pf, [4.5, 3.7, 4.5], { group: 36 + i, frag: (_, w) => (w > .27 && w < .33 ? { tone: -.28 } : w < .12 ? { tone: .06 } : undefined) }); m.loft('gold', pf, [{ y: -1.7, rx: 4.5, rz: 4.5 }, { y: -.7, rx: 4.75, rz: 4.75 }], { group: 36 + i, cap: false });
  }
  if (v === 1) helm(m, H); else {
  m.ball('hood', moved2(H, [0, 4.6, -.9]), [4.1, 4.9, 3.6], { group: 41 });
  // hood: outer shell with an opening, black interior, burning eyes
  m.ball('void', moved2(H, [0, 3.6, .6]), [3.7, 4.4, 3.9], { group: 40 });
  m.grid('hood', 28, 14, (u, w) => {
    const th = -Math.PI / 2 + (u - .5) * TAU * .78, side = Math.abs(u - .5) * 2, y = lerp(9.2, -3.4, w); const rr = Math.sin(Math.min(1, w * 1.55 + .06) * Math.PI / 2);
    const r = lerp(4.5, 6.1, Math.max(0, w - .55) / .45) * rr * (1 + .05 * w * Math.sin(side * 15)), lip = Math.pow(side, 5), back = Math.pow(1 - side, 1.5);
    return at(H, [Math.cos(th) * r, y + lip * .8 * (1 - w) - back * (1 - rr) * 1.5, Math.sin(th) * r * 1.08 + lip * 1.7 + .3 - back * (1 - w) * 1.6]);
  }, { group: 41, frag: (u, w) => { const e = Math.abs(u - .5) * 2; if (e > .9) return { tone: .1 }; if (e > .62 && e < .7 && w > .3) return { tone: -.2 }; if (e > .3 && e < .36 && w > .45) return { tone: -.15 }; } });
  m.grid('hood', 10, 4, (u, w) => { const s = u * 2 - 1, a = s * 1.3; return at(H, [Math.sin(a) * lerp(4.2, 3.7, w), 3.4 + Math.cos(a) * lerp(5.6, 4.6, w), 3.0 + w * 1.7 - s * s * 1.2]); }, { group: 41, frag: () => ({ tone: .08 }) });
  for (const s of [-1, 1]) m.mark(at(H, [s * 1.6, 4.0, 4.4]), '#ffd27a', 1, undefined, 3);
  }
  if (v === 2) halo(m, H);
  // mantle over the shoulders
  m.loft('cape', C, [{ y: 14.4, rx: 3.6, rz: 3.4 }, { y: 12.8, rx: 6.2, rz: 5.2 }, { y: 9.2, rx: 8.6, rz: 6.4, z: -.3 }], { group: 42, cap: false, shape: (th, t) => 1 + .06 * t * Math.sin(th * 9) });
  m.ball('gold', moved2(C, [0, 10.2, 5.8]), 1.2, { group: 43 });
  cloak(m, 'cape', moved2(C, [0, 11.6, -5]), { w0: 7.6, w1: 13, len: 35, drag: p.cape, wave: p.wave, ph: p.ph, tatter: .2, seed: 2, folds: 3.5, wrap: .7, group: 50, side: p.x.capeSide ?? 0 });
  sword(m, J.ha[1], p.wdir, p.wup, 31, 2.8);
  return m;
}
export const heroBase = () => { const p = rest(HD); return p; };
export const heroAAnims: Record<string, { n: number; fps: number; pose: (t: number) => Pose }> = {
  idle: { n: 8, fps: 8, pose: (t: number) => { const p = heroBase(); const b = Math.sin(TAU * t); p.root = [0, -1 + b * .55, 0]; p.fL = [4.6, 0, 3]; p.fR = [-5, 0, -3]; p.twist = -.28; p.pyaw = -.12; p.lean = .06 + b * .015; p.hp = .05 - b * .02; p.hy = .2; p.hR = [-11.5, 27 + b * .8, 4]; p.hL = [9.5, 28 + b * .7, 6]; p.wdir = norm([-.42, -.62, .75]); p.wup = [1, 0, .2]; p.cape = .16 + b * .03; p.wave = .11; p.ph = t; return p; } },
  run: { n: 8, fps: 14, pose: (t: number) => { const p = heroBase(); gait(p, HD, t, { stride: 10.5, lift: 7, bob: 2.4, lean: .3, twist: .34, width: 2.6, arm: 8 }); const b = Math.cos(TAU * 2 * t); p.hR = [-11, 26 + b, -4 + Math.cos(TAU * t) * 2.5]; p.wdir = norm([-.42, -.26 + b * .06, -1]); p.wup = [.3, 1, 0]; p.eR = [-1, .1, -.8]; p.cape = .95 + Math.sin(TAU * 2 * t) * .06; p.wave = .3; p.sway = 1.8; p.hp = -.2; return p; } },
  attack: { n: 8, fps: 18, pose: (t: number) => attackA(t, false) },
};
const SWEEP: [number, ...number[]][] = [[0, -105, 10, -.75, -.02, 11, 35, .1], [.16, -140, 22, -1.05, -.08, 11, 37, .05], [.42, 20, -4, .35, .3, 15, 32, .3], [.58, 118, -8, 1.0, .28, 12, 32, .7], [.78, 132, -4, 1.0, .22, 11, 32, .5], [1, 60, -30, .35, .08, 10, 30, .2]];
export function attackA(t: number, _run: boolean, ks = SWEEP) {
  const p = heroBase(); const [a, el, tw, le, r, hgt, cp] = keys(t, ks, (x) => x);
  const d = az(a, el); p.root = [0, -2.6, lerp(-1.5, 2.5, smooth(t * 2.2))]; p.fL = [5.5, 0, 7]; p.fR = [-5.5, 0, -6.5]; p.pR = .35 * smooth(t * 2); p.twist = tw * .75; p.pyaw = tw * .35; p.lean = le; p.hy = -tw * .55;
  const c: V3 = [Math.sin(tw) * 2, hgt, 2]; p.hR = add(c, mul(norm([d[0], 0, d[2]]), r)); p.wdir = d; p.wup = [0, 1, 0]; p.hL = sub(p.hR, mul(d, 5.5)); p.eL = [.6, -.8, -.2]; p.eR = [-.6, -.8, -.4];
  p.cape = .15 + cp * .6; p.wave = .22; p.ph = t; p.x.capeSide = -Math.sin(clamp((t - .2) / .5) * Math.PI) * .8; return p;
}

// ---------------------------------------------------------------- skeleton: the Exhumed
const SD: Dims = { thigh: 10.5, shin: 10.5, ankle: 2, hip: 2.6, spine: 15, shoulder: 5.6, upper: 8, fore: 8, neck: 3 };
/** Archer kit: cowl, short cape, quiver, and a bow that really bends with the draw. */
function bowKit(m: Model, J: Joints, p: Pose) {
  const { chest: C, head: H } = J, draw = p.x.draw ?? 0, g = J.ha[0], b = 3.2 * draw, T: V3 = add(g, [0, 11.5 - b * .5, -3 - b]), B: V3 = add(g, [0, -11.5 + b * .5, -3 - b]), S: V3 = draw > .02 ? J.ha[1] : mix(T, B, .5);
  m.tube('bark', [T, add(g, [0, 8, .2]), add(g, [0, 3, 1.6]), add(g, [0, -3, 1.6]), add(g, [0, -8, .2]), B], t => .55 + .6 * Math.sin(t * Math.PI), { group: 60, seg: 6 }); m.limb('ghost', T, S, .32, .32, { group: 61, noShadow: true }); m.limb('ghost', B, S, .32, .32, { group: 61, noShadow: true });
  if (p.x.arrow) { const d = norm(sub(add(g, [0, 0, 6]), S)); m.limb('bark', S, add(S, mul(d, 17)), .5, .5, { group: 62 }); m.mark(add(S, mul(d, 18)), '#a8f0c9', 1, draw > .8 ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, 0]], 4); }
  m.grid('cowl', 24, 10, (u, w) => { const th = -Math.PI / 2 + (u - .5) * TAU * .74, sd = Math.abs(u - .5) * 2, y = lerp(10.4, -2.4, w), rr = Math.sin(Math.min(1, w * 1.5 + .05) * Math.PI / 2), r = lerp(4.9, 6.2, w) * rr, bk = Math.pow(1 - sd, 1.5); return at(H, [Math.cos(th) * r, y - bk * (1 - rr), Math.sin(th) * r * 1.08 + Math.pow(sd, 5) * 1.6 - bk * (1 - w) * 2.6]); }, { group: 63, frag: u => (Math.abs(u - .5) > .44 ? { tone: .14 } : undefined) });
  m.loft('cowl', C, [{ y: 14, rx: 3.4, rz: 3.2 }, { y: 11, rx: 6.6, rz: 5 }, { y: 6.5, rx: 7.6, rz: 5.4, z: -.4 }], { group: 64, cap: false, shape: (th, t) => 1 + .08 * t * Math.sin(th * 8), frag: (u, w) => (w > .72 + .28 * Math.abs(((u * 9) % 1) - .5) * 2 ? { cut: true } : undefined) });
  const Q = rot(moved2(C, [-3.4, 6, -5]), -.2, 0, .5); m.loft('leather', Q, [{ y: -7, rx: 1.7, rz: 1.7 }, { y: 6, rx: 2.3, rz: 2.3 }], { group: 65, seg: 10 }); for (const [x, z] of [[-.8, 0], [.8, .4], [0, -.9]]) m.limb('bone', at(Q, [x, 5, z]), at(Q, [x * 1.5, 10, z]), .5, .7, { group: 66 });
}
export const SKD = SD;
export function skeletonA(p: Pose, kind: 'sword' | 'bow' = 'sword'): Model {
  const m = new Model(), J = solve(SD, p), { pelvis: P, chest: C, head: H } = J;
  for (const i of [0, 1]) {
    m.limb('bone', J.hip[i], J.knee[i], 1.25, 1.0, { group: 10 + i }); m.ball('bone', frame(J.knee[i]), 1.55, { group: 10 + i }); m.limb('bone', J.knee[i], J.foot[i], 1.15, .9, { group: 12 + i }); boot(m, J, i, 'bone', 1.25, 5, { group: 14 + i });
    m.limb('bone', J.sh[i], J.el[i], 1.15, .95, { group: 16 + i }); m.ball('bone', frame(J.el[i]), 1.35, { group: 16 + i }); m.limb('bone', J.el[i], J.ha[i], 1.0, .85, { group: 18 + i }); m.ball('bone', frame(J.ha[i]), [1.7, 1.7, 1.5], { group: 18 + i }); m.ball('bone', frame(J.sh[i]), 1.8, { group: 16 + i });
  }
  m.loft('bone', P, [{ y: -1.5, rx: 2.4, rz: 1.8 }, { y: 1, rx: 4.0, rz: 2.7 }, { y: 2.6, rx: 3.4, rz: 2.2 }], { group: 20 });
  m.limb('bone', at(P, [0, 1, -.6]), at(C, [0, 12, -1.2]), 1.15, 1.1, { group: 21 });
  m.ball('void', moved2(C, [0, 6, 0]), [3.6, 4.6, 2.6], { group: 22 });
  m.loft('bone', C, [{ y: 1.2, rx: 3.5, rz: 2.7 }, { y: 4, rx: 4.8, rz: 3.7 }, { y: 7.4, rx: 5.1, rz: 3.9 }, { y: 10.6, rx: 4.1, rz: 3.0 }, { y: 11.6, rx: 2.4, rz: 2 }], { group: 23, cap: false, frag: (u, w) => { const sternum = Math.abs(u - .25) < .035; const k = w * 4.4; return !sternum && (k % 1) > .5 ? { cut: true } : undefined; } });
  m.limb('bone', J.sh[0], J.sh[1], 1, 1, { group: 24 });
  // skull: cranium, brow, cheeks, teeth, hand-placed sockets
  m.ball('bone', moved2(H, [0, 5, -.5]), [4.3, 4.0, 4.6], { group: 30 }); m.loft('bone', H, [{ y: .2, rx: 2.3, rz: 1.8, z: 1.9 }, { y: 1.4, rx: 3.0, rz: 2.4, z: 1.8 }, { y: 3.2, rx: 3.9, rz: 3.2, z: 1.1 }, { y: 5, rx: 4.1, rz: 3.4, z: .9 }], { group: 30 });
  m.loft('bone', rot(moved2(H, [0, -.3 - (p.x.jaw ?? 0), .6]), .12), [{ y: -1.4, rx: 1.7, rz: 1.5, z: 1.6 }, { y: 0, rx: 2.4, rz: 2.3, z: .9 }], { group: 31, frag: () => ({ tone: -.12 }) });
  for (const s of [-1, 1]) { const e = at(H, [s * 1.8, 3.6, 4.2]); m.mark(e, '#120a10', 0, [[0, -1], [s, -1], [0, 0], [s, 0], [0, 1]], 3.4); m.mark(e, '#ff8a35', 1, [[0, 0]], 3.4); }
  m.mark(at(H, [0, 1.9, 4.3]), '#2a1719', 0, undefined, 3); m.mark(at(H, [0, .1, 3.9]), '#3b2826', 0, [[-1, 0], [1, 0]], 3);
  // rags
  const sw = p.sway; m.grid('rag', 12, 6, (u, w) => { const th = u * TAU, r = 4.2 + w * 1.6 + .35 * Math.sin(th * 5) * w; return at(P, [Math.cos(th) * r, 1.4 - w * 10, Math.sin(th) * r * .8 - w * w * sw * 2 + (Math.sin(th) > 0 ? Math.max(J.knee[0][2], J.knee[1][2], 0) * .5 * w : Math.min(J.knee[0][2], J.knee[1][2], 0) * .4 * w)]); }, { wrap: true, group: 26, frag: (u, w) => { const e = Math.abs(((u * 5.3 + .2) % 1) - .5) * 2; return w > .35 + .65 * e ? { cut: true } : undefined; } });
  m.grid('rag', 10, 6, (u, w) => { const s = u * 2 - 1; return at(C, [lerp(6.2, -4.6, w) + s * 1.7, lerp(12.4, -2.5, w) + s * 1.2, 4.4 - Math.pow(w * 2 - 1, 2) * 1.6]); }, { group: 27, frag: (u, w) => (w > .8 + .2 * Math.abs(((u * 3) % 1) - .5) * 2 ? { cut: true } : undefined) });
  if (kind === 'bow') bowKit(m, J, p); else sword(m, J.ha[1], p.wdir, p.wup, 20, 1.9, { b: 'rust', g: 'rust', h: 'leather' });
  if (p.x.die) m.shatter(p.x.die, 11);
  return m;
}
export const skeletonAAnims: Record<string, { n: number; fps: number; pose: (t: number) => Pose }> = {
  run: { n: 8, fps: 10, pose: (t) => { const p = rest(SD); gait(p, SD, t, { stride: 6.5, lift: 4, bob: 1.6, lean: .26, twist: .3, width: 2.8 }); const c = Math.cos(TAU * t); p.hp = -.5; p.hr = .14 * Math.sin(TAU * t); p.hy = .12 * c; p.hL = [6, 25 - c, 10 + c * 1.5]; p.hR = [-10, 24 + c, 3 - c * 2]; p.wdir = norm([-.75, .5 + c * .14, .3]); p.wup = [1, 0, 0]; p.sway = 1; p.x.jaw = .6 + .6 * Math.sin(TAU * t * 2); return p; } },
  die: { n: 8, fps: 14, pose: (t) => { const p = skeletonAAnims.run.pose(.12); p.lean = -.2; p.x.die = t * 1.05 + .03; return p; } },
};

// ---------------------------------------------------------------- wraith: the Unshriven
export function wraithA(p: { t: number; die?: number; l?: number }): Model {
  const lu = p.l ?? 0;
  const m = new Model(), t = p.t, b = Math.sin(TAU * t); const F = rot(frame([0, 33 + b * 1.6 - Math.max(0, lu) * 7, lu * 4]), .12 + .04 * b + lu * .62); const H = rot(moved2(F, [0, 10.8, 1.6]), -.42, Math.sin(TAU * t + 1) * .08);
  // body tapers into a trailing shroud
  m.grid('wraith', 26, 14, (u, w) => { const th = u * TAU; const k = w; const r = (k < .2 ? lerp(3, 7.2, smooth(k / .2)) : lerp(7.2, 2.4, Math.pow((k - .2) / .8, 1.1))) * (1 + .13 * k * Math.sin(th * 7 + t * TAU)); const y = 9 - k * 37, trail = -Math.pow(k, 1.8) * 15 + Math.sin(TAU * (t - k * .9)) * 2.4 * k, sx = Math.sin(TAU * (t - k * .7) + 1) * 2.2 * k; return at(F, [Math.cos(th) * r + sx, y, Math.sin(th) * r * .8 + trail]); }, { wrap: true, group: 1, frag: (u, w) => { const e = Math.abs(((u * 9.3 + .3) % 1) - .5) * 2; return w > .5 + .5 * e ? { cut: true } : { tone: -.1 - .12 * w + (Math.sin(u * TAU * 7) > .55 ? -.12 : 0) }; } });
  m.loft('wraith', F, [{ y: 11.5, rx: 3.2, rz: 3 }, { y: 9.6, rx: 7, rz: 5 }, { y: 5, rx: 8.6, rz: 6 }, { y: 1, rx: 8.8, rz: 6.2, z: -.6 }], { group: 2, cap: false, seg: 30, shape: (th, k) => 1 + .09 * k * Math.sin(th * 8), frag: (u, w) => (w > .5 + .5 * Math.abs(((u * 7.7) % 1) - .5) * 2 ? { cut: true } : undefined) });
  for (const s of [1, -1]) { const sh = at(F, [s * 5.6, 7, 0]), ha = at(F, [s * (11.4 - b * .7), 7.5 + Math.sin(TAU * t + s) * 1.8 + Math.max(0, -lu) * 7 + Math.max(0, lu) * 4, 9.5 + lu * 5]); const el = ik(sh, ha, 8, 8, [s, -.6, -.2]); m.limb('wraith', sh, el, 2.6, 2.9, { group: 4 + s }); m.grid('wraith', 10, 5, (u, w) => { const f = aim(el, sub(ha, el), [0, 1, 0]); const L = 7 * w, r = lerp(2.6, 3.7, w); const a = u * TAU; return at(f, [Math.cos(a) * r * .8, L, Math.sin(a) * r - w * 1.4]); }, { wrap: true, group: 4 + s, frag: (u, w) => (w > .7 + .3 * Math.abs(((u * 4) % 1) - .5) * 2 ? { cut: true } : undefined) }); const hf = aim(ha, sub(ha, el), [0, 1, 0]); m.limb('bone', mix(el, ha, .6), ha, .8, .9, { group: 8 + s }); for (const q of [-1, 0, 1]) { const k1 = at(hf, [q * 1.1, 2.4, .5]); m.limb('bone', ha, k1, .62, .55, { group: 8 + s }); m.limb('bone', k1, at(hf, [q * 1.7, 4.2, -.9]), .55, .3, { group: 8 + s }); } }
  // cowl
  m.ball('void', moved2(H, [0, 3.2, .4]), [3.6, 4.6, 3.9], { group: 20 }); m.ball('wraith', moved2(H, [0, 4.4, -1]), [4.2, 5, 3.8], { group: 21 });
  m.grid('wraith', 26, 12, (u, w) => { const th = -Math.PI / 2 + (u - .5) * TAU * .7, sd = Math.abs(u - .5) * 2, y = lerp(9.8, -4.5, w), rr = Math.sin(Math.min(1, w * 1.5 + .05) * Math.PI / 2), r = lerp(4.5, 6, w) * rr, lip = Math.pow(sd, 5), bk = Math.pow(1 - sd, 1.5); return at(H, [Math.cos(th) * r, y - bk * (1 - rr), Math.sin(th) * r * 1.1 + lip * 2 - bk * (1 - w) * 3]); }, { group: 21, frag: (u) => (Math.abs(u - .5) > .45 ? { tone: .12 } : undefined) });
  m.grid('wraith', 8, 3, (u, w) => { const s = u * 2 - 1, a = s * 1.25; return at(H, [Math.sin(a) * lerp(4.3, 3.6, w), 3.2 + Math.cos(a) * lerp(6, 4.8, w), 3 + w * 2.2 - s * s]); }, { group: 21 });
  for (const s of [-1, 1]) { const e = at(H, [s * 1.7, 3.6, 4]); m.mark(e, '#5bc2a4', 1, [[0, 0], [s, -1], [s, 0], [0, 1]], 3.4); m.mark(e, '#eafff0', 1, [[0, 0]], 3.4); } m.mark(at(H, [0, .4, 4]), '#2f7d74', 1, [[0, 0], [0, 1]], 3);
  if (p.die) m.dissolve(p.die, 6);
  return m;
}
export const wraithAAnims = { run: { n: 8, fps: 9, pose: (t: number) => ({ t }) }, die: { n: 8, fps: 14, pose: (t: number) => ({ t: t * .5, die: t * 1.02 + .06 }) } };
