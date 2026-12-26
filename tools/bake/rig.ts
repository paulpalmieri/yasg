import { type V3, type Frame, add, sub, mul, mad, mix, lerp, norm, frame, rot, at, ik, reach, smooth, clamp, TAU, D, aim } from './math.ts';
import type { Model, Opt } from './mesh.ts';

/** How far his toes point out. */ export const SPLAY = .16;
export interface Dims { thigh: number; shin: number; hip: number; spine: number; shoulder: number; upper: number; fore: number; neck: number; ankle: number }
export interface Pose {
  root: V3; pyaw: number; lean: number; twist: number; roll: number; hp: number; hy: number; hr: number;
  fL: V3; fR: V3; pL: number; pR: number; hL: V3; hR: V3; eL: V3; eR: V3;
  wdir: V3; wup: V3; cape: number; wave: number; sway: number; ph: number; x: Record<string, number>;
}
export const rest = (d: Dims): Pose => ({
  root: [0, 0, 0], pyaw: 0, lean: 0, twist: 0, roll: 0, hp: 0, hy: 0, hr: 0, fL: [d.hip + 1, 0, 0], fR: [-d.hip - 1, 0, 0], pL: 0, pR: 0,
  hL: [d.shoulder + 3, d.thigh + d.shin + 1, 3], hR: [-d.shoulder - 3, d.thigh + d.shin + 1, 3], eL: [1, -.2, -1], eR: [-1, -.2, -1], wdir: [0, -1, .2], wup: [0, 0, 1], cape: .12, wave: .1, sway: 0, ph: 0, x: {},
});
export interface Joints { d: Dims; p: Pose; pelvis: Frame; chest: Frame; neck: V3; head: Frame; hip: V3[]; knee: V3[]; foot: V3[]; toe: Frame[]; sh: V3[]; el: V3[]; ha: V3[] }
/** index 0 = character's left (+x), index 1 = right (-x). */
export function solve(d: Dims, p: Pose): Joints {
  const legL = d.thigh + d.shin + d.ankle; const base = frame([p.root[0], legL * .985 + p.root[1], p.root[2]]);
  const pelvis = rot(base, p.lean * .35, p.pyaw, p.roll * .4); let chest = rot(frame(at(pelvis, [0, d.spine * .3, 0])), p.lean, p.pyaw + p.twist, p.roll);
  const neck = at(chest, [0, d.spine * .72, 0]); chest = { ...chest };
  const head = rot(frame(at(chest, [0, d.spine * .72 + d.neck, 0.4])), p.lean * .35 + p.hp, p.pyaw + p.twist * .35 + p.hy, p.roll * .5 + p.hr);
  const J: Joints = { d, p, pelvis, chest, neck, head, hip: [], knee: [], foot: [], toe: [], sh: [], el: [], ha: [] };
  [1, -1].forEach((s, i) => {
    const hip = at(pelvis, [s * d.hip, 0, 0]); const f0 = i ? p.fR : p.fL, pt = i ? p.pR : p.pL; const ly = p.x.toe /* the way his legs are turned, if that is not the way his body is */, ft = rot(frame([f0[0], f0[1] + d.ankle, f0[2]]), pt, (ly ?? p.pyaw * .6) + s * SPLAY);
    const ank = reach(hip, ft.o, (d.thigh + d.shin) * .998); const kn = ik(hip, ank, d.thigh, d.shin, ly === undefined ? [s * .25, .1, 1] : [s * .25 * Math.cos(ly) + Math.sin(ly), .1, Math.cos(ly) - s * .25 * Math.sin(ly)]);
    J.hip.push(hip); J.knee.push(kn); J.foot.push(ank); J.toe.push({ ...ft, o: ank });
    const sh = at(chest, [s * d.shoulder, d.spine * .6, 0]); const ha = reach(sh, i ? p.hR : p.hL, (d.upper + d.fore) * .995); const el = ik(sh, ha, d.upper, d.fore, i ? p.eR : p.eL);
    J.sh.push(sh); J.el.push(el); J.ha.push(ha);
  });
  return J;
}
/** Planted-foot gait. t in 0..1. */
export function gait(p: Pose, d: Dims, t: number, o: { stride: number; lift: number; bob: number; lean: number; twist: number; width?: number; swing?: number; arm?: number; hang?: number }) {
  const step = (ph: number): [number, number, number] => { ph = ((ph % 1) + 1) % 1; if (ph < .5) { const q = ph / .5; return [lerp(o.stride, -o.stride, q), 0, q > .7 ? (q - .7) * 2.2 : q < .15 ? -(.15 - q) * 2 : 0]; } const q = (ph - .5) / .5; return [lerp(-o.stride, o.stride, smooth(q)), Math.sin(Math.PI * Math.pow(q, .8)) * o.lift, lerp(1.0, -.3, q)]; };
  const w = o.width ?? d.hip; const a = step(t), b = step(t + .5); p.fL = [w, a[1], a[0]]; p.fR = [-w, b[1], b[0]]; p.pL = a[2]; p.pR = b[2];
  p.root = [Math.sin(TAU * t) * .5, -o.bob * (.5 + .5 * Math.cos(TAU * 2 * (t - .02))) - .4, 0]; const c = Math.cos(TAU * t);
  p.lean = o.lean + Math.sin(TAU * 2 * t) * .03; p.pyaw = -c * o.twist * .5; p.twist = c * o.twist; p.ph = t; p.roll = Math.sin(TAU * t) * .03;
  const A = o.arm ?? 0, sh = d.thigh + d.shin + d.spine * .6, hang = o.hang ?? (d.upper + d.fore) * .8;
  if (A) { const f = o.lean * 14; p.hL = [d.shoulder + 3, sh - hang + Math.abs(c) * 2 + (c < 0 ? 2 : 0), -c * A + f]; p.hR = [-d.shoulder - 3, sh - hang + Math.abs(c) * 2 + (c > 0 ? 2 : 0), c * A + f]; }
}
export const az = (deg: number, el = 0): V3 => { const a = deg * D, e = el * D; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
/** Piecewise keyframes over numeric tuples with per-segment easing. */
export function keys(t: number, ks: [number, ...number[]][], ease: (x: number) => number = smooth): number[] {
  if (t <= ks[0][0]) return ks[0].slice(1); for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const a = ks[i - 1], b = ks[i], q = ease((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((x, k) => lerp(x, b[k + 1], q)); } return ks[ks.length - 1].slice(1);
}
export function boot(m: Model, J: Joints, i: number, mat: string, r: number, L: number, o: Opt & { sole?: string } = {}) {
  const f = J.toe[i]; const an = J.d.ankle; const heel = at(f, [0, -an + r * .75, -L * .28]), toe = at(f, [0, -an + r * .62, L * .62]); m.limb(mat, heel, toe, r, r * .78, { ...o, group: o.group ?? 60 + i }); m.limb(mat, J.foot[i], at(f, [0, -an + r * .9, 0]), r * .95, r, { group: o.group ?? 60 + i });
}
/** Cloth sheet hanging from an arc of points, bending with drag and a travelling wave. */
export function cloak(m: Model, mat: string, f: Frame, o: { w0: number; w1: number; len: number; drag: number; wave: number; ph: number; wrap?: number; folds?: number; tatter?: number; lining?: string; trim?: string; seed?: number; side?: number; nv?: number; group?: number; y0?: number; z0?: number; freq?: number; /** How far his back leans forward. As long as the cloth lies on it, it can hang no steeper. */ back?: number }) {
  const nv = o.nv ?? 12, nu = 16; const spine: [number, number, number][] = [[0, 0, 0]]; let y = 0, z = 0, x = 0;
  for (let i = 1; i <= nv; i++) { const q = i / nv; let a = o.drag * (.35 + .8 * q) + Math.sin(TAU * (o.ph * (o.freq ?? 1) - q * .8)) * o.wave * (.25 + q); if (o.back !== undefined && q < .5) a = Math.max(a, o.back * Math.min(1, (.5 - q) * 5)); y -= Math.cos(a) * o.len / nv; z -= Math.sin(a) * o.len / nv; x += Math.sin(TAU * (o.ph - q * .5) + 1) * o.wave * .35 * o.len / nv + (o.side ?? 0) * q * o.len / nv; spine.push([x, y, z]); }
  const wrap = o.wrap ?? .5, folds = o.folds ?? 3, sd = o.seed ?? 0; const flat = frame(f.o); const yaw: Frame = { o: f.o, x: norm([f.x[0], f.x[1] * .5, f.x[2]]), y: [0, 1, 0], z: norm([f.z[0], 0, f.z[2]]) }; void flat;
  const T = o.tatter ?? 0;
  return m.grid(mat, nu, nv, (u, w) => {
    const s = u * 2 - 1, k = Math.round(w * nv), sp = spine[k]; const W = lerp(o.w0, o.w1, Math.pow(w, .8)); const fold = (Math.cos(s * Math.PI * folds + sd) - 1) * (.2 + 1.5 * w) * (o.w1 / 14);
    const c = Math.cos(s * wrap * 1.4), sn = Math.sin(s * wrap * 1.4) / Math.sin(wrap * 1.4);
    return at(yaw, [sp[0] + sn * W, (o.y0 ?? 0) + sp[1] - Math.abs(s) * 1.2 * (1 - w), (o.z0 ?? 0) + sp[2] + (1 - c) * W * 1.1 * (1 - w * .45) + fold]);
  }, { group: o.group, frag: (u, w) => {
    if (T) { const e = Math.abs(((u * 7 + sd * 1.7) % 1) - .5) * 2, e2 = Math.abs(((u * 13 + sd) % 1) - .5) * 2; if (w > 1 - T * (.25 + .5 * e + .35 * e2)) return { cut: true }; }
    if (o.trim && w > .9 - (T ? .2 : 0) && w < .955) return { mat: o.trim };
  } });
}
export { mix, clamp, aim, sub, mul, mad, add };
