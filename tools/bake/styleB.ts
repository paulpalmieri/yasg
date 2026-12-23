import { type V3, add, sub, mul, mad, mix, lerp, norm, frame, rot, at, aim, ik, smooth, clamp, TAU, type Frame } from './math.ts';
import { Model } from './mesh.ts';
import type { Style } from './raster.ts';
import { type Dims, type Pose, rest, solve, gait, keys, az, boot, cloak } from './rig.ts';
const off = (f: Frame, p: V3): Frame => ({ ...f, o: at(f, p) });
type Anims = Record<string, { n: number; fps: number; pose: (t: number) => any }>;

/** Woodcut: three flat tones, solid ink, one hot rim light from the blood moon. */
export const styleB: Style = {
  key: 'B', pitch: 38, light: [-.7, .6, .38], ground: [-.6, .78, .1], shadow: .75, ao: .5, contrast: 1.5, base: .1, amp: .78, grad: .22, outline: 'ink', ink: '#08070d', inner: 3, lineDepth: 2.3,
  rim: { dir: [.92, .3, -.1], steps: 0, mix: '#e23a2c', amt: 1, cut: .5, gap: 7 },
  mats: {
    coat: { ramp: ['#08070d', '#1d1b33', '#3a3a63'], gain: 1.05, bias: .05 },
    coat2: { ramp: ['#08070d', '#1d1b33', '#3a3a63', '#8386ad'], edge: 1 },
    hat: { ramp: ['#1d1b33', '#3a3a63', '#3a3a63', '#8386ad'], edge: 1, bias: .1, gain: .8, line: '#08070d' },
    red: { ramp: ['#3d0a1c', '#8c1628', '#e23a2c'], edge: 0, bias: .12, weight: 1.25 },
    skin: { ramp: ['#1d1b33', '#8386ad', '#ecdfc2'] },
    bone: { ramp: ['#1d1b33', '#8386ad', '#ecdfc2'], weight: 1.4, bias: .16 },
    steel: { ramp: ['#1d1b33', '#8386ad', '#ecdfc2', '#ecdfc2'], weight: 1.9, gain: 1.4, bias: .05 },
    edge: { ramp: ['#8386ad', '#8386ad', '#ecdfc2'], gain: .25, bias: .06, weight: 2 },
    stone: { ramp: ['#08070d', '#1d1b33', '#3a3a63', '#8386ad'], edge: 1, bias: .16, gain: .85 },
    bark: { ramp: ['#08070d', '#1d1b33', '#3a3a63'], weight: 1.3 },
    iron: { ramp: ['#08070d', '#1d1b33', '#3a3a63'], weight: 1.5 },
    thorn: { ramp: ['#8c1628', '#e23a2c', '#ffa83d', '#ecdfc2'], glow: .8, bias: .06, weight: 1.4 },
    soul: { ramp: ['#8c1628', '#e23a2c', '#ffa83d', '#fff0b8'], glow: .9, gain: 1.7, bias: .02 },
    lamp: { ramp: ['#e23a2c', '#ffa83d', '#fff0b8'], glow: 1, bias: .2 },
    leaf: { ramp: ['#3d0a1c', '#8c1628', '#e23a2c'], bias: .05 },
    wood: { ramp: ['#08070d', '#3d0a1c', '#7a3b35'], weight: 1.7, bias: .1 },
    fur: { ramp: ['#08070d', '#1d1b33', '#3a3a63'], bias: .02 },
    rag: { ramp: ['#08070d', '#2a2140', '#5a4a68', '#ab93a0'], bias: .02 },
    void: { ramp: ['#08070d', '#08070d'] },
    flame: { ramp: ['#e23a2c', '#ffa83d', '#fff0b8'], glow: 1, weight: 1.6, bias: .3 },
  },
};
export function scythe(m: Model, grip: V3, dir: V3, up: V3, L: number, back = 14) {
  const f = aim(grip, dir, up); const pts: V3[] = []; for (let i = 0; i <= 8; i++) { const q = i / 8, y = lerp(-back, L, q); pts.push(at(f, [Math.sin(q * Math.PI * 1.6) * 1.3, y, 0])); }
  m.tube('wood', pts, () => 1.0, { group: 90 }); const tip = off(f, [Math.sin(1.6 * Math.PI) * 1.3, L - .5, 0]); m.ball('steel', tip, [1.8, 2, 1.6], { group: 91 });
  m.grid('steel', 14, 2, (u, w) => { const a = u * 1.5; const R = 21; const cx = -Math.sin(a) * R, cy = -(1 - Math.cos(a)) * R * .8; const wd = lerp(5.4, .3, Math.pow(u, 1.2)); return at(tip, [cx, cy + (w - .15) * wd, (w === .5 ? .7 : 0)]); }, { group: 92, frag: (_, w) => ({ mat: 'edge', tone: w < .5 ? .3 : -.12 }) });
}
const HD: Dims = { thigh: 13, shin: 13, ankle: 2.4, hip: 2.8, spine: 17, shoulder: 5.6, upper: 9, fore: 9, neck: 3.6 };
export function heroB(p: Pose): Model {
  const m = new Model(), d = HD, J = solve(d, p), { pelvis: P, chest: C, head: H } = J;
  for (const i of [0, 1]) { m.limb('coat', J.hip[i], J.knee[i], 2.4, 1.9, { group: 10 + i }); m.limb('coat2', J.knee[i], J.foot[i], 2.0, 1.7, { group: 12 + i }); boot(m, J, i, 'coat2', 1.9, 6.4, { group: 12 + i }); }
  // long coat: open at the front, tails kicked back by the stride
  const zb = Math.min(J.foot[0][2], J.foot[1][2], -2), sw = p.sway;
  m.grid('coat', 30, 12, (u, w) => { const th = Math.PI / 2 + .34 + u * (TAU - .68); const y = 4 - w * 25; const fl = Math.pow(w, 1.3); const r = lerp(4.6, 10.4, fl) * (1 + .1 * fl * Math.sin(th * 7 + .6)); const front = Math.sin(th); const kick = front < 0 ? zb * .55 * fl - sw * 5 * fl + Math.sin(TAU * (p.ph * 2 - w * .7)) * 1.6 * fl * (sw ? 1 : .3) : fl * Math.max(J.knee[0][2], J.knee[1][2], 0) * .5; return at(P, [Math.cos(th) * r, y + (front < 0 ? sw * 2.6 * fl * -front : 0), Math.sin(th) * r * .78 + kick * Math.abs(front)]); }, { group: 20, frag: (u, w) => { const e = Math.abs(((u * 6.5 + .2) % 1) - .5) * 2; if (w > .84 + .16 * e) return { cut: true }; if (Math.sin(u * TAU * 7 + 1) > .5 && w > .3) return { tone: -.3 }; } });
  m.loft('coat', C, [{ y: -4, rx: 4.3, rz: 3.4 }, { y: 1, rx: 4.6, rz: 3.7 }, { y: 6, rx: 5.6, rz: 4.3 }, { y: 10, rx: 5.6, rz: 4 }, { y: 12.4, rx: 3, rz: 2.8 }], { group: 21 });
  m.loft('red', P, [{ y: 2.4, rx: 4.9, rz: 3.9 }, { y: 4.6, rx: 4.8, rz: 3.8 }], { group: 22 }); m.mark(at(P, [0, 3.5, 4.1]), '#ecdfc2', 0, [[0, 0], [1, 0]]);
  for (const s of [-1, 1]) for (const y of [2.5, 6]) m.mark(at(C, [s * 1.9, y, 4.4]), '#8386ad', 0);
  for (const i of [0, 1]) { const s = i ? -1 : 1; m.limb('coat', J.sh[i], J.el[i], 2.3, 2.0, { group: 30 + i }); m.limb('coat', J.el[i], mix(J.el[i], J.ha[i], .72), 2.0, 2.7, { group: 32 + i }); m.ball('skin', frame(J.ha[i]), 1.9, { group: 34 + i }); m.loft('coat2', rot(off(C, [s * 4.6, 10.6, 0]), 0, 0, -s * .5), [{ y: 1.6, rx: 1, rz: 1.5 }, { y: 1, rx: 3.6, rz: 4 }, { y: -2, rx: 4.8, rz: 4.9 }], { group: 36 + i }); }
  // scarf wound around the collar, two tails streaming
  m.loft('red', C, [{ y: 9.8, rx: 4.6, rz: 4.1 }, { y: 11.6, rx: 5.2, rz: 4.8 }, { y: 14.2, rx: 4.6, rz: 4.5 }, { y: 15.6, rx: 3.8, rz: 3.9 }], { group: 42, shape: (th, t) => 1 + .05 * Math.sin(th * 3 + t * 6), frag: (u, w) => (Math.abs(((w * 3 + u) % 1) - .5) < .07 ? { tone: -.4 } : undefined) });
  for (const k of [0, 1]) { const o = at(C, [2.4 - k * 2, 12, -4]); const pts: V3[] = [o]; const n = 12; for (let i = 1; i <= n; i++) { const q = i / n; const a = p.cape * (.8 + .35 * q) + Math.sin(TAU * (p.ph - q * .9) + k * 1.3) * p.wave * 1.5 * (.3 + q); const l = pts[i - 1]; const st = (k ? 20 : 27) / n; pts.push([l[0] + Math.sin(TAU * (p.ph - q * .7) + k * 2) * .55 * q + (p.x.capeSide ?? 0) * st * .6, l[1] - Math.cos(a) * st, l[2] - Math.sin(a) * st]); } m.grid('red', 2, n, (u, w) => { const i = Math.round(w * n), s = u * 2 - 1; const wd = 1.5 + 1.3 * w; return [pts[i][0] + s * wd * .8, pts[i][1] + s * wd * .55, pts[i][2]]; }, { group: 44 + k, frag: (u, w) => (w > .92 && Math.abs(u - .5) < .3 ? { cut: true } : undefined) }); }
  // face lost in shadow beneath a wide hat
  m.ball('void', off(H, [0, 2.6, .2]), [3.7, 3.9, 3.9], { group: 50 });
  for (const s of [-1, 1]) { const e = at(H, [s * 1.7, 2.4, 3.9]); m.mark(e, '#e23a2c', 1, [[s, 0]], 4.5); m.mark(e, '#ffd98a', 1, [[0, 0]], 4.5); }
  const HF = rot(off(H, [0, 5.4, -.9]), .02 - p.hp * .3, 0, .06);
  m.grid('hat', 30, 4, (u, w) => { const th = u * TAU, r = lerp(4, 9.8, w); return at(HF, [Math.cos(th) * r, 1.1 - 2.4 * Math.pow(w, 2) + 1.7 * Math.pow(Math.abs(Math.cos(th)), 3) * w * w, Math.sin(th) * r * .93]); }, { wrap: true, group: 51 });
  m.grid('void', 30, 3, (u, w) => { const th = u * TAU, r = lerp(3, 9.4, w); return at(HF, [Math.cos(th) * r, .4 - 2.4 * Math.pow(w, 2) + 1.7 * Math.pow(Math.abs(Math.cos(th)), 3) * w * w, Math.sin(th) * r * .93]); }, { wrap: true, group: 52 });
  m.loft('hat', HF, [{ y: 0, rx: 4.8, rz: 4.7 }, { y: 3, rx: 4.5, rz: 4.4 }, { y: 6.6, rx: 3.7, rz: 3.6, z: .1 }, { y: 9.6, rx: 2.5, rz: 2.4, z: .1 }, { y: 11.4, rx: 1.1, rz: 1.1, z: -.5 }], { group: 53 });
  m.loft('red', HF, [{ y: .9, rx: 5, rz: 4.9 }, { y: 2.7, rx: 4.8, rz: 4.7 }], { group: 54, cap: false });
  scythe(m, J.ha[1], p.wdir, p.wup, 27, p.x.back ?? 14);
  return m;
}
export const heroBAnims: Anims = {
  idle: { n: 8, fps: 8, pose: (t) => { const p = rest(HD), b = Math.sin(TAU * t); p.root = [0, -.8 + b * .5, 0]; p.fL = [3.8, 0, 2.4]; p.fR = [-4.2, 0, -2.6]; p.twist = -.2; p.lean = .05 + b * .015; p.hp = -.4; p.hy = .12; p.hR = [-10.5, 30 + b * .6, 5]; p.hL = [6.5, 26 + b * .6, 7]; p.wdir = norm([-.14, 1, -.06]); p.wup = [.55, 0, 1]; p.x.back = 27; p.cape = .55 + b * .06; p.wave = .22; p.ph = t; return p; } },
  run: { n: 8, fps: 13, pose: (t) => { const p = rest(HD); gait(p, HD, t, { stride: 11.5, lift: 7.5, bob: 2.4, lean: .36, twist: .3, width: 2, arm: 8 }); const c = Math.cos(TAU * t), b = Math.cos(TAU * 2 * t); p.hR = [-8.5, 27 + b * .6, 1 + c * 2]; p.wdir = norm([-.3, .16 + b * .04, -1]); p.wup = [-1, .5, 0]; p.cape = 1.35 + b * .06; p.wave = .34; p.sway = 1; p.hp = -.5; return p; } },
  attack: { n: 8, fps: 18, pose: (t) => { const p = rest(HD); const [a, el, tw, le, r, h, cp] = keys(t, [[0, -100, 14, -.7, 0, 10, 33, .4], [.16, -138, 26, -1.05, -.08, 10, 36, .4], [.42, 25, -6, .35, .34, 14, 30, .8], [.58, 122, -8, 1, .3, 11, 30, 1.2], [.78, 136, -2, 1, .24, 10, 31, 1], [1, 60, 10, .35, .08, 9, 31, .6]], x => x); const d = az(a, el); p.root = [0, -3.4, lerp(-1.5, 3, smooth(t * 2.2))]; p.fL = [5, 0, 8]; p.fR = [-5, 0, -7.5]; p.pR = .35 * smooth(t * 2); p.twist = tw * .75; p.pyaw = tw * .35; p.lean = le; p.hy = -tw * .55; p.hp = -.42; const c: V3 = [Math.sin(tw) * 2, h, 2]; p.hR = add(c, mul(norm([d[0], 0, d[2]]), r)); p.wdir = d; p.wup = [0, 1, 0]; p.hL = sub(p.hR, mul(d, 8)); p.eL = [.6, -.8, -.2]; p.eR = [-.6, -.8, -.4]; p.cape = cp; p.wave = .3; p.ph = t; p.sway = .5; p.x.capeSide = -Math.sin(clamp((t - .2) / .5) * Math.PI) * .9; return p; } },
};

// ---------------------------------------------------------------- hound: all legs and teeth
export function houndB(p: { t: number; die?: number }): Model {
  const m = new Model(), t = p.t, b = Math.sin(TAU * t), c = Math.cos(TAU * t); const arch = c * .28;
  const hip: V3 = [0, 17.5 + b * 1.6, -9 + arch * 3], sh: V3 = [0, 18.5 - b * 1.4, 8 - arch * 2], mid: V3 = [0, 18.6 + arch * 7, -.5];
  const sp: V3[] = []; for (let i = 0; i <= 8; i++) { const q = i / 8; sp.push(mix(mix(hip, mid, q), mix(mid, sh, q), q)); }
  m.tube('fur', [mad(hip, [0, 0, 1], -2.5), ...sp, mad(sh, [0, .2, 1], 2.5)], q => q < .03 || q > .97 ? .8 : 3.9 + 2.3 * Math.pow(Math.sin(clamp((q - .3) / .75) * Math.PI), 1) + .5 * Math.cos(q * 9), { group: 1, seg: 14, frag: (u) => (Math.sin(u * TAU * 5) > .7 ? { tone: -.2 } : undefined) });
  for (let i = 0; i < 6; i++) { const q = i / 6, o = sp[2 + i]; const f = aim(add(o, [0, 3.4, 0]), [0, 1, -.95], [0, 0, 1]); m.loft('fur', f, [{ y: -1, rx: 1.3, rz: 1.8 }, { y: 4.4 - q, rx: .15, rz: .15 }], { group: 2 }); }
  const step = (ph: number): [number, number] => { ph = ((ph % 1) + 1) % 1; return ph < .45 ? [lerp(9, -10, ph / .45), 0] : [lerp(-10, 9, smooth((ph - .45) / .55)), Math.sin((ph - .45) / .55 * Math.PI) * 7.5]; };
  const legs: [V3, number, number, number][] = [[sh, 1, 0, 1], [sh, -1, .13, 1], [hip, 1, .5, -1], [hip, -1, .62, -1]];
  legs.forEach(([o, s, ph, k], i) => { const [z, y] = step(t + ph); const a: V3 = add(o, [s * 3.3, -1, 0]), ft: V3 = [s * 3.8, 1.3 + y, o[2] + z * .92 + k]; const kn = ik(a, ft, 9.4, 9.6, [s * .1, 0, k > 0 ? -1 : 1]); m.limb('fur', a, kn, 2.9, 1.7, { group: 10 + i }); m.limb('fur', kn, ft, 1.6, 1.15, { group: 10 + i }); m.limb('fur', ft, add(ft, [0, -.3, 2.6]), 1.15, .8, { group: 10 + i }); });
  const hd = add(sh, [0, 7 - b * 1.1, 8.2]); m.limb('fur', add(sh, [0, 1, 0]), hd, 4.6, 3.3, { group: 3 }); const H = rot(frame(hd), .02 + b * .06);
  m.ball('fur', off(H, [0, 1, .6]), [4, 3.5, 4.1], { group: 4 }); m.loft('fur', rot(off(H, [0, .8, 2.4]), Math.PI / 2 - .05), [{ y: 0, rx: 2.9, rz: 2.1 }, { y: 4, rx: 2.1, rz: 1.6 }, { y: 7.8, rx: 1.4, rz: 1.1 }], { group: 4 }); m.loft('fur', rot(off(H, [0, -1.3, 1.6]), Math.PI / 2 + .5), [{ y: 0, rx: 1.8, rz: 1 }, { y: 6.6, rx: .8, rz: .55 }], { group: 5 });
  m.loft('red', rot(off(H, [0, -.4, 1.8]), Math.PI / 2 + .24), [{ y: 0, rx: 1.3, rz: .9 }, { y: 5, rx: .7, rz: .5 }], { group: 6 }); for (const s of [-1, 1]) { for (const q of [3.6, 5.6, 7.4]) m.limb('bone', at(H, [s * 1.1, -.1, 2 + q]), at(H, [s * 1, -1.7, 2.2 + q]), .5, .25, { group: 7 }); m.loft('fur', rot(off(H, [s * 2, 2.7, -.6]), -.6, 0, -s * .25), [{ y: 0, rx: 1.3, rz: .9 }, { y: 4.8, rx: .1, rz: .1 }], { group: 8 }); m.mark(at(H, [s * 1.7, 2.1, 3.3]), '#ffa83d', 1, [[0, 0], [-s, 0]], 2.6); }
  const tl: V3[] = [mad(hip, [0, 0, 1], -2)]; for (let i = 1; i <= 7; i++) { const q = i / 7, a = 1.25 + Math.sin(TAU * (t - q * .5)) * .3; tl.push(add(tl[i - 1], [Math.sin(TAU * t - q * 3) * .4, -Math.cos(a) * 2 + .7, -Math.sin(a) * 2.2])); } m.tube('fur', tl, q => 1.6 * (1 - q) + .35, { group: 9 });
  if (p.die) { const q = smooth(p.die * 1.25); m.transform(rot(frame([0, 3.6 * q, 0]), 0, 0, 1.5 * q)); for (const pt of m.parts) for (let i = 1; i < pt.pos.length; i += 3) pt.pos[i] = Math.max(.2, pt.pos[i] + Math.sin(clamp(p.die * 1.6) * Math.PI) * 5); if (p.die > .45) m.dissolve((p.die - .45) * 1.7, 0, 12); }
  return m;
}
export const houndBAnims: Anims = { run: { n: 8, fps: 15, pose: t => ({ t }) }, die: { n: 8, fps: 13, pose: t => ({ t: .2 + t * .2, die: t + .05 }) } };

// ---------------------------------------------------------------- lamplighter: carries its own light
const LD: Dims = { thigh: 9.5, shin: 9.5, ankle: 2, hip: 2.6, spine: 15, shoulder: 5.2, upper: 8.4, fore: 8.4, neck: 2.4 };
export function lampB(p: Pose): Model {
  const m = new Model(), J = solve(LD, p), { pelvis: P, chest: C, head: H } = J;
  for (const i of [0, 1]) { m.limb('rag', J.hip[i], J.knee[i], 2, 1.6, { group: 10 + i }); m.limb('skin', J.knee[i], J.foot[i], 1.4, 1.1, { group: 12 + i }); boot(m, J, i, 'skin', 1.4, 5, { group: 12 + i }); }
  const kz = Math.max(J.knee[0][2], J.knee[1][2], 0), kb = Math.min(J.knee[0][2], J.knee[1][2], 0);
  m.grid('rag', 28, 9, (u, w) => { const th = u * TAU, r = lerp(4.4, 7.6, w) * (1 + .1 * w * Math.sin(th * 6)); return at(P, [Math.cos(th) * r, 3 - w * 17, Math.sin(th) * r * .8 + (Math.sin(th) > 0 ? kz : kb) * w * .7]); }, { wrap: true, group: 20, frag: (u, w) => (w > .68 + .32 * Math.abs(((u * 6.3) % 1) - .5) * 2 ? { cut: true } : Math.sin(u * TAU * 6 + 1) > .55 && w > .2 ? { tone: -.28 } : undefined) });
  m.loft('rag', C, [{ y: -3, rx: 4.6, rz: 3.8 }, { y: 4, rx: 5.4, rz: 4.8, z: -.6 }, { y: 8.4, rx: 5.8, rz: 5, z: -1 }, { y: 11, rx: 3.4, rz: 3.2 }], { group: 21 }); m.limb('wood', at(P, [-4.4, 3, 2]), at(P, [4.4, 2.6, 2]), 1, 1, { group: 22 });
  for (const i of [0, 1]) { m.limb('rag', J.sh[i], J.el[i], 2.1, 1.9, { group: 30 + i }); m.limb('skin', J.el[i], J.ha[i], 1.3, 1.1, { group: 32 + i }); m.ball('skin', frame(J.ha[i]), 1.6, { group: 32 + i }); }
  m.ball('void', off(H, [0, 2.4, .8]), [3.4, 3.8, 3.4], { group: 40 }); m.ball('rag', off(H, [0, 3.4, -.8]), [4.1, 4.6, 3.9], { group: 41 });
  m.grid('rag', 24, 10, (u, w) => { const th = -Math.PI / 2 + (u - .5) * TAU * .74, sd = Math.abs(u - .5) * 2, y = lerp(8.4, -3.6, w), rr = Math.sin(Math.min(1, w * 1.5 + .06) * Math.PI / 2), r = lerp(4.4, 5.8, w) * rr; return at(H, [Math.cos(th) * r, y, Math.sin(th) * r * 1.08 + Math.pow(sd, 5) * 1.8 - Math.pow(1 - sd, 1.5) * (1 - w) * 2.8]); }, { group: 41 });
  m.grid('rag', 8, 3, (u, w) => { const s = u * 2 - 1, a = s * 1.25; return at(H, [Math.sin(a) * lerp(4.2, 3.6, w), 2.8 + Math.cos(a) * lerp(5.6, 4.6, w), 2.6 + w * 2 - s * s]); }, { group: 41 });
  for (const s of [-1, 1]) m.mark(at(H, [s * 1.5, 2.9, 4]), '#ecdfc2', 1, undefined, 4);
  // lantern on a chain
  const L = add(J.ha[0], [Math.sin(TAU * p.ph) * .8, -5.4, Math.cos(TAU * p.ph) * .9]); m.limb('wood', J.ha[0], add(L, [0, 2.6, 0]), .5, .5, { group: 60, noShadow: true }); m.loft('wood', frame(L), [{ y: 3.4, rx: .6, rz: .6 }, { y: 2.2, rx: 2.4, rz: 2.4 }, { y: 1.8, rx: 2.4, rz: 2.4 }], { group: 61, seg: 8 }); m.loft('flame', frame(L), [{ y: 1.8, rx: 1.8, rz: 1.8 }, { y: 0, rx: 2.1, rz: 2.1 }, { y: -1.8, rx: 1.8, rz: 1.8 }], { group: 62, seg: 8 }); m.loft('wood', frame(L), [{ y: -1.8, rx: 2.3, rz: 2.3 }, { y: -2.8, rx: 1.8, rz: 1.8 }], { group: 63, seg: 8 });
  // sickle
  const f = aim(J.ha[1], p.wdir, p.wup); m.limb('wood', at(f, [0, -2, 0]), at(f, [0, 5, 0]), .95, .95, { group: 64 }); m.grid('steel', 12, 2, (u, w) => { const a = -.5 + u * 3.6, R = 6.2, wd = lerp(2.6, .3, u) * (w - .5); return at(f, [-Math.cos(a) * (R + wd) + 5, 6 + Math.sin(a) * (R + wd) + 1.6, w === .5 ? .6 : 0]); }, { group: 65 });
  if (p.x.die) m.shatter(p.x.die, 5, .75);
  return m;
}
export const lampBAnims: Anims = {
  run: { n: 8, fps: 9, pose: t => { const p = rest(LD); gait(p, LD, t, { stride: 5.5, lift: 3.2, bob: 1.5, lean: .42, twist: .22, width: 2.6 }); const c = Math.cos(TAU * t); p.hp = -.62; p.hr = .16 * Math.sin(TAU * t); p.hL = [10, 27 + c * .6, 11]; p.hR = [-10, 20 + c, 3 - c * 2.4]; p.wdir = norm([-.55, .75 + c * .1, .4]); p.wup = [.4, 0, 1]; return p; } },
  die: { n: 8, fps: 13, pose: t => { const p = lampBAnims.run.pose(.1); p.x.die = t * 1.05 + .03; return p; } },
};
