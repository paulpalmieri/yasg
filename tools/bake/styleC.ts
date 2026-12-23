import { type V3, add, sub, mul, mix, lerp, norm, frame, rot, at, aim, smooth, clamp, TAU, type Frame } from './math.ts';
import { Model } from './mesh.ts';
import type { Style } from './raster.ts';
import { type Dims, type Pose, rest, solve, gait, keys, az, boot, cloak } from './rig.ts';
const off = (f: Frame, p: V3): Frame => ({ ...f, o: at(f, p) });
type Anims = Record<string, { n: number; fps: number; pose: (t: number) => any }>;

/** Storybook: big heads, saturated hue-shifted ramps, violet line work. */
export const styleC: Style = {
  key: 'C', pitch: 34, light: [-.55, .72, .45], ground: [-.5, .85, .12], shadow: .38, ao: .42, contrast: 1.12, base: .26, amp: .66, grad: .1, outline: 'sel', ink: '#170b33', inner: 2, lineDepth: 2.2,
  rim: { dir: [.88, .4, -.25], steps: 1, mix: '#ff8fd0', amt: .5, cut: .56 },
  mats: {
    hat: { ramp: ['#2a1259', '#43208a', '#6638bd', '#9159e6', '#c394ff'], bias: -.06, edge: 1 },
    dress: { ramp: ['#2a1259', '#43208a', '#6638bd', '#9159e6', '#c394ff'], bias: -.1 },
    cape: { ramp: ['#0f2a5c', '#14508a', '#1f86ae', '#3fc1c4', '#9af2dc'], bias: -.08, edge: 1 },
    gold: { ramp: ['#7a3412', '#c46a1a', '#f5b133', '#ffe27a', '#fffbd6'], weight: 1.4, bias: .05 },
    hair: { ramp: ['#6b1531', '#a82a30', '#e2572f', '#ff9440', '#ffcf73'], edge: 1, bias: -.02 },
    skin: { ramp: ['#a34a56', '#dd8469', '#ffbd90', '#ffe2ba'], bias: .16, gain: .8 },
    boot: { ramp: ['#331334', '#5c2440', '#94414a', '#c96d52'] },
    wood: { ramp: ['#3b1a38', '#6e3042', '#a85a48', '#dc935c'], weight: 1.7 },
    crystal: { ramp: ['#ff5fb4', '#ff9bd2', '#ffd9ef', '#ffffff'], glow: 1, weight: 1.5, bias: .1 },
    pump: { ramp: ['#7a1e35', '#bd3a27', '#f06a1f', '#ff9d2e', '#ffd45c'], bias: -.06, edge: 1 },
    leaf: { ramp: ['#0d3b47', '#15694f', '#36a14b', '#8fd656', '#d8f58a'], weight: 1.3 },
    cap: { ramp: ['#5b1160', '#96207c', '#d93a8a', '#ff6f97', '#ffb3b0'], bias: -.05, edge: 1 },
    stalk: { ramp: ['#7d5a8e', '#b893ae', '#ecd0c4', '#fff4df'], bias: .06 },
    spot: { ramp: ['#d9a9d0', '#fbdde2', '#fffaf0'], bias: .2 },
    foliage: { ramp: ['#2a1764', '#46309c', '#6f55cf', '#a088f0', '#d9ccff'], bias: -.02 },
    stone: { ramp: ['#3c2a68', '#5c4590', '#8a6fb5', '#bda3d6', '#eadcf2'], edge: 1, bias: -.04 },
    bark: { ramp: ['#33164a', '#5a2a5e', '#8a4668', '#c07a72'] },
    iron: { ramp: ['#1c1140', '#33246a', '#55439a', '#8d7bd0'], edge: 1, weight: 1.4 },
    soul: { ramp: ['#2a5fd0', '#3fc1f0', '#a4f4ff', '#ffffff'], glow: .9, gain: 1.7, bias: .02 },
    lamp: { ramp: ['#ffb347', '#ffe27a', '#fffbd6'], glow: 1, bias: .2 },
    flame: { ramp: ['#ff8a1f', '#ffd23f', '#fff7b8'], glow: 1, bias: .2, weight: 1.4 },
  },
};
const star = (R: number, r: number): [number, number][] => [...Array(10).keys()].map(i => { const a = i / 10 * TAU, q = i % 2 ? r : R; return [Math.sin(a) * q, Math.cos(a) * q]; });
const HD: Dims = { thigh: 5.6, shin: 5.4, ankle: 2, hip: 2.4, spine: 10, shoulder: 3.9, upper: 5, fore: 5, neck: 2 };
export function heroC(p: Pose): Model {
  const m = new Model(), J = solve(HD, p), { pelvis: P, chest: C, head: H } = J;
  for (const i of [0, 1]) { m.limb('skin', J.hip[i], J.knee[i], 1.7, 1.5, { group: 10 + i }); m.limb('boot', J.knee[i], J.foot[i], 1.7, 1.7, { group: 12 + i }); boot(m, J, i, 'boot', 2.0, 5.2, { group: 12 + i }); m.loft('gold', aim(J.knee[i], sub(J.foot[i], J.knee[i])), [{ y: -.5, rx: 2.1, rz: 2.1 }, { y: .9, rx: 2.1, rz: 2.1 }], { group: 14 + i }); }
  const zf = Math.max(J.knee[0][2], J.knee[1][2], 0), zb = Math.min(J.knee[0][2], J.knee[1][2], 0);
  m.grid('dress', 28, 8, (u, w) => { const th = u * TAU, k = Math.pow(w, .8), r = lerp(3.2, 7.4, k) * (1 + .09 * w * Math.sin(th * 7)); return at(P, [Math.cos(th) * r + Math.sin(TAU * p.ph) * w * .5, 3 - w * 9.4, Math.sin(th) * r * .85 + (Math.sin(th) > 0 ? zf : zb) * w * .5 - p.sway * w * 1.2]); }, { wrap: true, group: 20, frag: (u, w) => (w > .84 ? { mat: 'gold' } : Math.sin(u * TAU * 7 + 1) > .6 && w > .25 ? { tone: -.2 } : undefined) });
  m.loft('dress', C, [{ y: -3, rx: 3.1, rz: 2.6 }, { y: 1, rx: 3.2, rz: 2.7 }, { y: 5, rx: 3.8, rz: 3.1 }, { y: 7.4, rx: 2.6, rz: 2.3 }], { group: 21 }); m.loft('gold', P, [{ y: 2.6, rx: 3.6, rz: 3.1 }, { y: 4, rx: 3.5, rz: 3 }], { group: 22 });
  for (const i of [0, 1]) { m.limb('dress', J.sh[i], J.el[i], 1.9, 1.7, { group: 30 + i }); m.limb('dress', J.el[i], mix(J.el[i], J.ha[i], .75), 1.6, 2.4, { group: 30 + i }); m.ball('skin', frame(J.ha[i]), 1.7, { group: 34 + i }); }
  cloak(m, 'cape', off(C, [0, 6.8, -3]), { w0: 4.6, w1: 8.6, len: 17.5, drag: p.cape, wave: p.wave, ph: p.ph, folds: 2.5, wrap: .7, group: 50, side: p.x.capeSide ?? 0, seed: 1, trim: 'gold' });
  m.loft('cape', C, [{ y: 8.4, rx: 2.6, rz: 2.5 }, { y: 7, rx: 5, rz: 4.1 }, { y: 4.8, rx: 5.6, rz: 4.5 }], { group: 51, cap: false }); m.ball('gold', off(C, [0, 5.8, 4.3]), 1.2, { group: 52 });
  // head: round face, side locks, long hair swinging behind
  m.ball('skin', off(H, [0, 5.6, .5]), [6.7, 6.2, 6.2], { group: 40 });
  m.grid('hair', 26, 9, (u, w) => { const th = -Math.PI / 2 + (u - .5) * TAU * .66, sd = Math.abs(u - .5) * 2; const y = lerp(12.6, -3 - (1 - sd) * 4.5, w), rr = Math.sin(Math.min(1, w * 1.9 + .1) * Math.PI / 2), r = 7.3 * rr * (1 + .05 * Math.sin(u * 40)); const sw = Math.max(0, w - .45) * p.cape * 9; return at(H, [Math.cos(th) * r, y + sw * .4, Math.sin(th) * r * .98 + .4 - sw]); }, { group: 41, frag: (u, w) => (w > .82 + .18 * Math.abs(((u * 5) % 1) - .5) * 2 ? { cut: true } : Math.sin(u * TAU * 5) > .65 ? { tone: -.22 } : undefined) });
  m.grid('hair', 14, 5, (u, w) => { const s = u * 2 - 1, a = s * 1.35, r = 6.9; const y = lerp(11.6, 8.3 + .8 * Math.sin(u * 14) - Math.abs(s) * 5.4, w); return at(H, [Math.sin(a) * r * (.8 + .22 * w), y, Math.cos(a) * r * (.7 + .3 * w) + .3]); }, { group: 41, frag: u => (Math.sin(u * TAU * 3) > .75 ? { tone: -.2 } : undefined) });
  for (const s of [-1, 1]) { const e = at(H, [s * 2.9, 5.0, 6.3]); if (p.x.blink) m.mark(e, '#4a1640', 0, [[0, 1], [s, 1]], 3.4); else { m.mark(e, '#2a1046', 0, [[0, -1], [0, 0], [0, 1], [s, -1], [s, 0], [s, 1]], 3.4); m.mark(e, '#ffffff', 0, [[0, -1]], 3.4); m.mark(e, '#8a4ae0', 0, [[s, 1]], 3.4); } m.mark(at(H, [s * 4.4, 2.9, 5.2]), '#ff8f8f', 0, [[0, 0], [s, 0]], 2.6); }
  m.mark(at(H, [0, 2.3, 6.4]), '#a83a50', 0, undefined, 2.6);
  // enormous hat with a drooping, trailing tip
  const HF = rot(off(H, [0, 10.6, -1.9]), -.36, 0, .08); const droop = p.x.tip ?? 0;
  m.grid('hat', 34, 4, (u, w) => { const th = u * TAU, r = lerp(5.6, 11.4, w); return at(HF, [Math.cos(th) * r, .8 - 1.4 * w * w + 1.1 * Math.sin(th * 2 + .8) * w * w, Math.sin(th) * r * .94]); }, { wrap: true, group: 60, frag: (_, w) => (w > .88 ? { mat: 'gold' } : undefined) });
  const tip: V3[] = [[0, 0, 0], [0, 4, 0], [.2, 8, -.6], [.9 + droop, 11.8, -2.2], [2.4 + droop * 2, 14.2, -5], [4 + droop * 3, 14, -8.4], [4.8 + droop * 4, 11.6, -10.6]]; m.tube('hat', tip.map(q => at(HF, q)), q => [6.3, 5.7, 4.6, 3.4, 2.3, 1.4, .7][Math.round(q * 6)], { group: 61, seg: 16, frag: (_, w) => (w > .06 && w < .22 ? { mat: 'gold' } : undefined) });
  m.ball('gold', off(HF, tip[6]), 1.5, { group: 62 }); m.mark(at(HF, [0, 2.4, 6.4]), '#c46a1a', 0, [[-1, 0], [1, 0], [0, -1], [0, 1]], 3);
  // staff
  const f = aim(J.ha[1], p.wdir, p.wup), B = p.x.back ?? 9; m.limb('wood', at(f, [0, -B, 0]), at(f, [0, 13, 0]), .95, 1.05, { group: 90 }); m.grid('wood', 14, 6, (u, w) => { const a = -.35 + u * (Math.PI + .7) + Math.PI, q = w * TAU; const R = 3.6 + Math.cos(q) * .75; return at(f, [Math.cos(a) * R, 16.6 + Math.sin(a) * R, Math.sin(q) * .75]); }, { group: 90 }); m.plate('crystal', off(f, [0, 17.4, 0]), star(3.4, 1.6), 1, { group: 91 });
  return m;
}
export const heroCAnims: Anims = {
  idle: { n: 8, fps: 8, pose: t => { const p = rest(HD), b = Math.sin(TAU * t); p.root = [0, -.5 + b * .55, 0]; p.fL = [2.8, 0, 1]; p.fR = [-2.8, 0, -.8]; p.hp = -.3 - b * .03; p.hr = b * .03; p.hR = [-10, 14.5 + b * .6, 2.4]; p.hL = [6.6, 12.6 + b * .7, 2.6]; p.wdir = norm([-.34, 1, -.05]); p.wup = [0, 0, 1]; p.x.back = 14; p.cape = .22 + b * .04; p.wave = .12; p.ph = t; p.x.blink = t > .8 ? 1 : 0; p.x.tip = b * .4; return p; } },
  run: { n: 8, fps: 14, pose: t => { const p = rest(HD); gait(p, HD, t, { stride: 5.6, lift: 4.4, bob: 2.2, lean: .2, twist: .3, width: 2, arm: 5 }); const b = Math.cos(TAU * 2 * t), c = Math.cos(TAU * t); p.root[1] += 1.2; p.hR = [-7.6, 15 + b * .7, -1 + c * 1.6]; p.wdir = norm([-.5, .5 + b * .07, -.8]); p.wup = [0, 1, .3]; p.cape = .95 + b * .08; p.wave = .3; p.sway = 1; p.hp = -.42 + b * .04; p.x.tip = b * .9; return p; } },
  attack: { n: 8, fps: 18, pose: t => { const p = rest(HD); const [a, el, tw, le, r, h] = keys(t, [[0, -100, 20, -.7, 0, 6, 17], [.16, -140, 40, -1.05, -.1, 6, 20], [.42, 20, 0, .35, .25, 9, 15.5], [.58, 118, -6, 1, .2, 7, 15.5], [.78, 134, 0, 1, .16, 7, 16], [1, 50, 30, .3, .04, 6, 16]], x => x); const d = az(a, el); p.root = [0, -1 + Math.sin(clamp(t * 1.8) * Math.PI) * 2, lerp(-1, 2, smooth(t * 2.2))]; p.fL = [3, 0, 4]; p.fR = [-3, 0, -3.6]; p.twist = tw * .7; p.pyaw = tw * .4; p.lean = le; p.hy = -tw * .6; p.hp = -.36; const c: V3 = [Math.sin(tw), h, 1.5]; p.hR = add(c, mul(norm([d[0], 0, d[2]]), r)); p.wdir = d; p.wup = [0, 1, 0]; p.hL = sub(p.hR, mul(d, 4)); p.eL = [.6, -.8, -.2]; p.eR = [-.6, -.8, -.4]; p.cape = .5; p.wave = .25; p.ph = t; p.x.capeSide = -Math.sin(clamp((t - .2) / .5) * Math.PI) * .7; p.x.tip = -tw * 1.4; return p; } },
};

// ---------------------------------------------------------------- jack-sprout
const JD: Dims = { thigh: 4, shin: 4, ankle: 1.6, hip: 2, spine: 7, shoulder: 3, upper: 4.6, fore: 4.6, neck: 1 };
export function jackC(p: Pose): Model {
  const m = new Model(), J = solve(JD, p), { pelvis: P, chest: C, head: H } = J;
  for (const i of [0, 1]) { m.limb('wood', J.hip[i], J.knee[i], 1.1, 1, { group: 10 + i }); m.limb('wood', J.knee[i], J.foot[i], 1, 1, { group: 10 + i }); boot(m, J, i, 'wood', 1.4, 4.4, { group: 10 + i }); m.limb('wood', J.sh[i], J.el[i], 1, .95, { group: 16 + i }); m.limb('wood', J.el[i], J.ha[i], .95, .9, { group: 16 + i }); for (const q of [-1, 0, 1]) m.limb('wood', J.ha[i], add(J.ha[i], [q * 1.3, .8, 2.2]), .75, .4, { group: 16 + i }); }
  m.loft('leaf', P, [{ y: -4, rx: 3.6, rz: 3 }, { y: 0, rx: 3.3, rz: 2.8 }, { y: 5, rx: 2.8, rz: 2.4 }], { group: 20, frag: (u, w) => (w < .3 && w < .1 + .25 * Math.abs(((u * 5) % 1) - .5) * 2 ? { cut: true } : undefined) });
  m.grid('leaf', 30, 3, (u, w) => { const th = u * TAU, r = lerp(2, 5.8 + 1.8 * Math.cos(th * 6), w); return at(C, [Math.cos(th) * r, 5.8 - w * w * 2.6, Math.sin(th) * r * .9]); }, { wrap: true, group: 21 });
  const sq = p.x.sq ?? 0; m.grid('pump', 40, 14, (u, w) => { const th = u * TAU, a = w * Math.PI, g = 1 - .13 * Math.pow(Math.abs(Math.cos(th * 4)), 5); const r = Math.pow(Math.sin(a), .82) * 9 * g * (1 + sq * .1); return at(H, [Math.cos(th) * r, 7 + Math.cos(a) * 6.9 * (1 - sq * .13) - Math.pow(Math.max(0, Math.cos(a)), 8) * 1.4, Math.sin(th) * r * .96]); }, { wrap: true, group: 30, frag: u => (Math.abs(Math.cos(u * TAU * 4)) > .95 ? { tone: -.2 } : undefined) });
  m.tube('leaf', [[0, 12, 0], [.2, 14, -.2], [1, 16, -.8], [2.6, 17.2, -1]].map(q => at(H, q as V3)), q => 1.7 - q * .7, { group: 31 }); m.grid('leaf', 6, 3, (u, w) => at(H, [-1 - u * 6, 13.2 - u * u * 2.4 + Math.sin(u * 4) * .8, (w - .5) * 4.4 * Math.sin(u * 2.6 + .4)]), { group: 32 });
  for (const s of [-1, 1]) { const e = at(H, [s * 3.3, 8.6, 8.2]); m.mark(e, '#5c1230', 0, [[s, -2], [s * 2, -2], [0, -1], [-s, 0], [s * 2, 1], [0, 1], [s, 1]], 3.6); m.mark(e, '#ffe25a', 1, [[s, -1], [s * 2, -1], [0, 0], [s, 0], [s * 2, 0]], 3.6); m.mark(e, '#fffbd0', 1, [[s, 0]], 3.6); }
  const mo = at(H, [0, 4.4, 8.7]); m.mark(mo, '#5c1230', 0, [[-3, -1], [3, -1], [-2, -1], [2, -1], [-1, 0], [1, 0], [0, -1]], 3.8); m.mark(mo, '#ffb52e', 1, [[-3, 0], [-2, 0], [-2, 1], [-1, 1], [0, 0], [0, 1], [1, 1], [2, 1], [2, 0], [3, 0]], 3.8);
  if (p.x.die) m.shatter(p.x.die, 23, .8);
  return m;
}
export const jackCAnims: Anims = {
  run: { n: 8, fps: 12, pose: t => { const p = rest(JD); gait(p, JD, t, { stride: 4.4, lift: 3.4, bob: 1.8, lean: .12, twist: .35, width: 2.2 }); const c = Math.cos(TAU * t), b = Math.cos(TAU * 2 * t); p.root[1] += 1; p.hr = .16 * Math.sin(TAU * t); p.hp = -.16; p.hL = [6.5, 14 - c * 1.4, 5]; p.hR = [-6.5, 14 + c * 1.4, 5]; p.x.sq = b; return p; } },
  die: { n: 8, fps: 14, pose: t => { const p = jackCAnims.run.pose(.1); p.x.die = t * 1.05 + .03; return p; } },
};
// ---------------------------------------------------------------- gloomcap: squash and stretch hopper
export function shroomC(p: { t: number; die?: number }): Model {
  const m = new Model(), t = p.t; const air = clamp((t - .2) / .55), hop = t > .2 && t < .75 ? Math.sin(air * Math.PI) * 10 : 0; const sq = t <= .2 ? Math.sin(t / .2 * Math.PI * .5) * .32 : t < .75 ? -.2 * Math.cos(air * Math.PI) * (air < .5 ? 1 : .4) : .34 * Math.sin((t - .75) / .25 * Math.PI); const X = 1 + sq * .55, Y = 1 - sq * .75; const F = rot(frame([0, hop, 0]), t > .2 && t < .75 ? lerp(-.18, .2, air) : .02);
  m.loft('stalk', F, [{ y: .6, rx: 4.2 * X, rz: 4 * X }, { y: 2.6 * Y, rx: 5.4 * X, rz: 5.2 * X }, { y: 8 * Y, rx: 5.0 * X, rz: 4.8 * X }, { y: 13 * Y, rx: 4.2 * X, rz: 4 * X }], { group: 1 }); for (const s of [-1, 1]) m.ball('stalk', off(F, [s * 2.6 * X, 1, 1.8 + (hop ? -1 : 0)]), [2, 1.3, 2.8], { group: 2 + s });
  const cy = 12.4 * Y, K = rot(off(F, [0, cy, -.8]), -.34); const cap = (u: number, w: number): V3 => { const th = u * TAU, a = w * 1.72, r = Math.sin(Math.min(a, 1.57)) * 9.8 * X * (w > .92 ? .93 : 1); return at(K, [Math.cos(th) * r, Math.cos(a) * 8.4 * Y + (w > .85 ? -(w - .85) * 10 : 0), Math.sin(th) * r]); };
  const spots: [number, number, number][] = [[.02, .5, .2], [.2, .62, .17], [.36, .42, .19], [.53, .6, .2], [.7, .44, .19], [.86, .66, .17], [.12, .2, .15], [.62, .16, .15]];
  m.grid('cap', 36, 14, cap, { wrap: true, group: 5, frag: (u, w) => { for (const [a, b, r] of spots) { let d = Math.abs(u - a); d = Math.min(d, 1 - d) * TAU * Math.sin(Math.min(1.57, w * 1.72)); if (Math.hypot(d, (w - b) * 1.72) < r * 1.25) return { mat: 'spot' }; } return w > .9 ? { tone: -.22 } : undefined; } });
  for (let k = 0; k < 1; k++) m.grid('stalk', 24, 2, (u, w) => { const th = u * TAU, r = lerp(4, 9 * X, w); return at(K, [Math.cos(th) * r, -.6 * Y + w * .4, Math.sin(th) * r]); }, { wrap: true, group: 6, frag: u => ({ tone: Math.sin(u * TAU * 14) > 0 ? -.45 : -.2 }) });
  for (const s of [-1, 1]) { const e = at(F, [s * 2.4 * X, 6.2 * Y, 5]); if (t > .72 && t < .95) m.mark(e, '#4b1f55', 0, [[0, 0], [s, 0]], 3.4); else { m.mark(e, '#3a1450', 0, [[0, 0], [0, 1], [s, 0], [s, 1], [-s, -1], [0, -1]], 3.6); m.mark(e, '#ffffff', 0, [[0, 0]], 3.6); } m.mark(at(F, [s * 3.9 * X, 4 * Y, 4.4]), '#ff8fa5', 0, undefined, 3); }
  if (p.die) m.dissolve(p.die, 8, 7);
  return m;
}
export const shroomCAnims: Anims = { run: { n: 10, fps: 14, pose: t => ({ t }) }, die: { n: 8, fps: 14, pose: t => ({ t: .8, die: t * 1.02 + .05 }) } };
