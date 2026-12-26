// The same knight as a shadow of himself. Blackened plate, a narrow hood with nothing in it but two eyes, a long torn coat over his legs, and a cape
// that is red only on the inside. He keeps every joint, every length and every moment of the knight (`knight.ts`), so the rules, the streaks and the feet agree with him too.
import { type V3, add, aim, at, clamp, lerp, mad, mix, moved, mul, norm, rot, smooth, sub, TAU } from '../math.ts';
import { Model } from '../mesh.ts';
import { boot, type Joints, type Pose, solve } from '../rig.ts';
import { HD, styleA } from '../styleA.ts';
import { type Baked, render, type Style } from '../raster.ts';
import type { Gait, GaitId, Upper } from './knight.ts';

// ---------------------------------------------------------------- how he moves
/** He hardly rises and falls, and his feet stay near the floor: he comes at you level, like something carried. Ground covered, share on the floor and landing point stay the knight's, or his feet would slide. */
const LOWER: Record<GaitId, Partial<Gait>> = {
  step: { kick: 1.6, knee: 2.6, drop: 4.6, bob: .45, yaw: .11, boot: 1.09 },
  walk: { kick: 1.8, knee: 2.6, drop: 2.8, bob: .5, yaw: .12, boot: 1.09 },
  run: { kick: 4.4, knee: 4.2, drop: 4.8, bob: .8, yaw: .16, boot: 1.09 },
  sprint: { kick: 5.2, knee: 4.4, drop: 5.1, bob: .85, yaw: .18, boot: 1.09 },
};
const gaits = new Map<GaitId, Gait>();
export function shadeGait(id: GaitId, g: Gait): Gait { let q = gaits.get(id); if (!q) gaits.set(id, q = { ...g, ...LOWER[id] }); return q; }

/** The blow waits longer and then falls faster. It lands at the same moment (`l`). */
export function shadeTime(t: number, l: number | undefined): number {
  if (!l) return t;
  return t < l ? l * Math.pow(t / l, 1.45) : l + (1 - l) * (1 - Math.pow(1 - (t - l) / (1 - l), 1.3));
}
const dir = (x: number, y: number, z: number): V3 => norm([x, y, z]);
/** What he does differently above the belt. `U` is the knight's own pose at this moment. */
export function shadeUpper(id: string, U: Upper, t: number, ph: number): Upper {
  if (id === 'idle') {
    // Shoulders forward, chin down, the sword hanging out to the side. Only the breath and the cloth move.
    const a = TAU * t, b = Math.sin(a), c = Math.sin(a - .8);
    return { ...U,
      lean: .235 - .014 * b, yaw: -.3 - .014 * c, roll: .035, hp: .03 - .02 * c, hy: .25,
      hR: [-13.2 - .16 * c, 26.6 + .3 * c, 5.4], hL: [11.4, 26.4 + .34 * c, 6.4], eR: [-1, .1, -.7], eL: [1, .1, -.8],
      wdir: dir(-.62, -.6 + .02 * Math.sin(a - 1.25), .5), wup: [.74, .6, .35],
      ry: -3.3 + b * .3, cape: .2 + c * .05, wave: .2, side: .1 + .1 * c, st: [6, -5.2, 5.8], hips: .5 };
  }
  if (id === 'rest') return { ...U, hp: U.hp + .16, wave: .24 };
  if (id === 'walk') return { ...U, lean: U.lean + .12, yaw: U.yaw * .6, roll: 0, hp: .02, cape: U.cape + .12, wave: .24 };
  if (id === 'run' || id === 'sprint') {
    // The blade is dragged behind him, close over the floor, and does not swing. The free arm hangs back at his side: held out in front it looks like part of the hood.
    // Shoulders and hands sink with the foot that lands, a moment after it, and the head stays level.
    const a = TAU * ph, swing = Math.cos(a - .18), load = Math.cos(2 * (a - .95)), late = Math.cos(2 * (a - 1.3)), k = id === 'run' ? .8 : 1;
    return { ...U,
      lean: (.62 + .025 * load) * k, yaw: .15 * swing - .16, roll: .03 * Math.sin(a + .1), hp: (-.3 - .03 * load) * k, hy: .13 - .02 * swing,
      hR: [-13 - .3 * swing, 25.6 - .6 * late, -6.4 + 1.7 * swing], hL: [11.6, 24.4 - .6 * late, .6 - 4.6 * swing],
      eR: [-1, .16, -.8], eL: [1, .1, -.9],
      wdir: dir(-.4, -.3 - .03 * Math.cos(2 * a - 3.2), -1), wup: [.3, 1, 0],
      cape: 1.28 - .05 * Math.cos(2 * a - 2), wave: .27, side: .1 * Math.sin(a - 1) };
  }
  if (id === 'atk1' || id === 'atk2') return { ...U, lean: U.lean * 1.25 + .07, hp: U.hp + .05, ry: U.ry - 1.3, cape: Math.min(1.5, U.cape * 1.2 + .06), wave: .28, st: [U.st[0] + 1.2, U.st[1] - 1.4, U.st[2] + .6] };
  if (id === 'dash') return { ...U, cape: 1.52, wave: .24 };
  if (id === 'halt' || id === 'skid') return { ...U, lean: U.lean + .1, wave: U.wave + .05 };
  return { ...U, wave: U.wave + .05 };
}

// ---------------------------------------------------------------- what he wears
const on = (f: ReturnType<typeof rot>, p: V3) => ({ ...f, o: at(f, p) });
/** A torn edge: how much of the cloth is missing, from one side to the other. */
const torn = (T: number[], u: number) => { const i = clamp(u) * (T.length - 1), j = Math.min(T.length - 2, Math.floor(i)); return lerp(T[j], T[j + 1], i - j); };
const COAT = [.32, .04, .36, .1, .3, 0, .34];
const HEM = [15, 6, 11, 3, 9, 1, 10, 0, 7, 2, 11, 5, 15];
const NAPE = [.5, .1, .4, 0, .36, .06, .5];

function legs(m: Model, J: Joints, yaw: number) {
  const near = (J.hip[0][2] - J.hip[1][2]) * Math.cos(yaw) - (J.hip[0][0] - J.hip[1][0]) * Math.sin(yaw);
  for (const i of [0, 1]) {
    const F = (i ? near : -near) > 2.2, G = F ? 'greave2' : 'greave';
    m.limb(F ? 'hose2' : 'hose', J.hip[i], J.knee[i], 3.2, 2.4, { group: 10 + i });
    m.limb(G, mix(J.knee[i], J.foot[i], .06), J.foot[i], 2.35, 1.55, { group: 12 + i, mid: 1.14 });
    // the knee is a plate with a point, not a ball
    const k = aim(mad(J.knee[i], J.toe[i].z, .9), sub(J.hip[i], J.foot[i]), J.toe[i].z);
    m.plate(G, k, [[-2.1, -1.6], [0, -3.4], [2.1, -1.6], [2, 1.4], [0, 4.4], [-2, 1.4]], 1.8, { ridge: true, group: 14 + i, c: [0, 0] });
    boot(m, J, i, G, 1.9, 7.4);
  }
}
/** His coat: long, split in front, torn into strips. A leg that comes forward pushes it, and the rest streams behind him. */
function coat(m: Model, { pelvis: P, knee, p }: Joints) {
  const loc = (q: V3): V3 => { const e = sub(q, P.o); return [e[0] * P.x[0] + e[1] * P.x[1] + e[2] * P.x[2], e[0] * P.y[0] + e[1] * P.y[1] + e[2] * P.y[2], e[0] * P.z[0] + e[1] * P.z[1] + e[2] * P.z[2]]; };
  const K = [loc(knee[0]), loc(knee[1])], step = p.x.step ?? 0, beat = TAU * p.ph;
  for (const fr of [1, -1]) {
    const L = fr > 0 ? 18 : 21.5;
    m.grid('robe', 20, 8, (u, w) => {
      const s = u * 2 - 1, a = s * 1.42, side = s > 0 ? 0 : 1, kn = K[side], by = Math.min(1, Math.abs(s) * 1.6 + .12);
      const push = Math.max(0, fr * kn[2]) * by + Math.max(0, fr * K[1 - side][2]) * (1 - by) * .8, r = lerp(4.7, 7, w), wave = Math.sin(beat - 4 * w + s * 3) * p.wave * w * 3;
      const q = at(P, [Math.sin(a) * lerp(5.3, 8.4, w) * (1 + .05 * w * Math.cos(s * 11)) + kn[0] * .12 * w, 1.6 - w * L * (1 - Math.min(.4, push * .019)), fr * (Math.cos(a) * r + push * Math.min(1, w * 1.25) * .95 + .3) - w * w * step * (fr > 0 ? 5 : 8.5) + wave]);
      return [q[0], Math.max(.3, q[1]), q[2]];
    }, { group: 20 + (fr > 0 ? 0 : 5), frag: (u, w) => {
      const c = Math.abs(u - .5);
      if (fr > 0 && c < .015 + .13 * w * w) return { cut: true };
      if (w > 1 - torn(COAT, fr > 0 ? u : 1 - u)) return { cut: true };
      if (Math.abs(((u * 7.5 + .5) % 1) - .5) < .09 && w > .2) return { tone: -.2 };
      if (fr > 0 && c < .05 + .13 * w * w) return { tone: .1 };
    } });
  }
  m.loft('leather', P, [{ y: .4, rx: 5.5, rz: 4.6 }, { y: 2.8, rx: 5.3, rz: 4.4 }], { group: 22 });
  m.plate('brass', on(P, [0, 1.6, 4.7]), [[-1.7, .9], [0, -2.2], [1.7, .9], [0, 1.7]], .7, { group: 23 });
}
function plate(m: Model, { chest: C, sh, el, ha, d }: Joints) {
  // a narrow waist under a keeled chest
  m.loft('steel', C, [{ y: -4, rx: 4.5, rz: 3.5 }, { y: 0, rx: 4.7, rz: 4 }, { y: 4, rx: 6.3, rz: 5.2, z: .3 }, { y: 8, rx: 7.1, rz: 5.3, z: .3 }, { y: 11, rx: 5.8, rz: 4.2 }, { y: 13, rx: 3, rz: 2.8 }], {
    group: 24, shape: th => 1 + .13 * Math.pow(Math.max(0, Math.sin(th)), 10), frag: (_, w) => { const q = (w * 7.5) % 1; if (w < .56 && q < .2) return { tone: -.3 }; } });
  for (const i of [0, 1]) {
    const s = i ? -1 : 1, fore = sub(ha[i], el[i]), cuff = aim(el[i], fore);
    m.limb('mail', sh[i], el[i], 2.35, 1.95, { group: 30 + i });
    m.loft('steel', cuff, [{ y: -.6, rx: 1.6, rz: 1.7 }, { y: 1.2, rx: 2.75, rz: 2.6 }, { y: 5.6, rx: 1.75, rz: 1.7 }, { y: 7.2, rx: 1.95, rz: 1.8 }], { group: 32 + i, seg: 8, frag: (_, w) => (w > .6 && w < .74 ? { tone: -.3 } : undefined) });
    // the elbow ends in a point, away from his hand
    m.limb('steel', at(cuff, [0, 1, 0]), add(el[i], mul(norm(add(mul(norm(sub(el[i], sh[i])), .7), mul(norm(fore), -1))), 4)), 1.5, .2, { group: 32 + i });
    m.ball('steel', moved(cuff, [0, d.fore, 0]), [1.8, 2.3, 1.75], { group: 34 + i });
    // Plates over the shoulder with two claws that point down and out. Anything that points up stands beside his hood like an ear when he runs.
    const lift = smooth((el[i][1] - sh[i][1] + 7) / 11), f = rot(moved(C, [s * (d.shoulder + .5), d.spine * .6 + .6 + lift, 0]), 0, 0, s * (-.3 + lift * .5));
    m.loft('steel', f, [{ y: -4, rx: 3.7, rz: 3.9 }, { y: -1.7, rx: 4.6, rz: 4.7 }, { y: -1.2, rx: 4.1, rz: 4.2 }, { y: .6, rx: 4.7, rz: 4.9 }, { y: 2.8, rx: 3.1, rz: 3.6 }, { y: 4, rx: 1, rz: 1.4 }], {
      group: 36 + i, seg: 10, frag: (_, w) => (w >= .34 && w < .5 ? { tone: -.36 } : w < .34 ? { tone: -.12 } : undefined) });
    for (const [a, b, r] of [[[2.2, -.6, 0], [7.9, -4.4, .5], 2.1], [[2, -2.8, .4], [6, -7.6, .7], 1.7]] as [V3, V3, number][]) m.limb('steel', at(f, [a[0] * s, a[1], a[2]]), at(f, [b[0] * s, b[1], b[2]]), r, .15, { group: 36 + i });
  }
}
function hood(m: Model, { head: H, chest }: Joints, yaw: number) {
  /* his head hangs forward, lower than a man would carry it */ const head = moved(H, [0, -1.5, 1.5]);
  m.ball('void', moved(head, [0, 3, .6]), [4, 4.6, 4.2], { group: 40 });
  // height, width, depth, centre, half the opening. A low crown that falls away behind, and a brow that hangs over the dark.
  const rows = [[9.9, .2, .3, -3.6, 0], [9.5, 2, 2.4, -2.5, 0], [8.7, 3.4, 4, -1.4, 0], [7.4, 4.2, 5.1, -.5, .3], [5.6, 4.6, 5.6, 0, .74], [3.2, 4.7, 5.6, 0, .84], [.8, 5, 5.6, 0, .7], [-1.6, 6, 6.1, -.2, .44], [-3.8, 7.5, 6.9, -.5, .2]], n = rows.length - 1;
  m.grid('hood', 24, n, (u, w) => {
    const [y, rx, rz, z, gap] = rows[Math.round(w * n)], s = 2 * u - 1, a = s * (Math.PI - gap), brow = Math.pow(Math.max(0, -Math.cos(a)), 7) * Math.exp(-Math.pow((y - 7.2) / 1.5, 2)), fold = w * (.4 * Math.cos(5 * a) + .25 * Math.cos(9 * a));
    return at(head, [Math.sin(a) * (rx + fold), y - brow * .9, z - Math.cos(a) * (rz + fold) + brow * 1.7]);
  }, { group: 41, frag: (u, w) => {
    const e = Math.min(u, 1 - u);
    if (w > .74 && w > 1 - .26 * torn(NAPE, u)) return { cut: true };
    if (e < .03 && w > .36) return { tone: .16 };
    if (e < .09 && w > .36) return { tone: -.2 };
    if (w > .8) return { tone: -.12 };
  } });
  const facing = head.z[2] * Math.cos(yaw) - head.z[0] * Math.sin(yaw), side = head.x[2] * Math.cos(yaw) - head.x[0] * Math.sin(yaw);
  // two slits, higher at the outside
  for (const s of [-1, 1]) if (facing + side * s * .6 > .38) {
    const e = at(head, [s * 1.6, 3.5, 4.8]);
    m.mark(e, '#ffb14e', 1, facing > .8 ? [[0, 0], [s, -1]] : [[0, 0]], 2.4);
    m.mark(e, '#fff2cf', 1, undefined, 2.4);
  }
  m.loft('cape', chest, [{ y: 14.4, rx: 4.3, rz: 4.2 }, { y: 12.6, rx: 6.3, rz: 5.6 }, { y: 10.6, rx: 8.2, rz: 6.4 }, { y: 7.4, rx: 7.7, rz: 6.1 }], { group: 42, cap: false, shape: (a, t) => 1 + .08 * t * Math.cos(a * 6), frag: (u, w) => (w > .62 + .38 * torn(NAPE, (u * 2) % 1) ? { cut: true } : { tone: w < .3 ? -.16 : 0 }) });
}
/** The cape is two cloths: black outside, and the red inside that shows when it flies. */
function mantle(m: Model, { chest: c, p }: Joints) {
  const root = at(c, [0, 11.6, -5.2]), turn = p.pyaw + p.twist, back = Math.atan2(c.y[2], c.y[1]) + .13, rows = 14, len = 38, spine: V3[] = [[...root]], wind = p.cape, pull = clamp(wind / 1.35), beat = TAU * p.ph;
  for (let i = 1; i <= rows; i++) {
    const t = i / rows, wave = Math.sin(beat - 5.6 * t) * p.wave * (.18 + 1.25 * t), drag = Math.max(back * (1 - smooth((t - .17) / .35)), wind * (.48 + .74 * t) + wave), a = turn * (1 - .87 * smooth(t * 1.65)), side = (p.x.capeSide ?? 0) * t + Math.sin(beat - 3.4 * t + 1) * p.wave * t * .6, z = -Math.sin(drag);
    spine.push(mad(spine[i - 1], [side + Math.sin(a) * z, -Math.cos(drag), Math.cos(a) * z], len / rows));
  }
  const cut = (u: number, w: number, less: number) => w * len > len - torn(HEM, u) * (1 + .25 * pull) - less;
  for (const inner of [false, true]) m.grid(inner ? 'lining' : 'cape', 22, rows, (u, w) => {
    const s = u * 2 - 1, edge = Math.abs(s), t = smooth(w), a = turn * (1 - .78 * t), width = lerp(7.4, 12.6 - pull * 2.6, Math.pow(w, .7)), fold = Math.cos(3.35 * Math.PI * s + .38 * Math.sin(beat - 5 * w) * t), ripple = Math.sin(beat - w * 6 + s * 2.8) * p.wave * t;
    const x = s * width + .75 * ripple, v = spine[Math.round(w * rows)];
    // the lining lies just inside: in front of the cloth when it hangs, under it when it flies
    const z = edge * edge * (3.4 - 2 * t) + (fold - 1) * (.4 + w) - ripple * 2.4 + (inner ? .55 * (1 - pull * .6) : 0), y = -edge * 1.6 + pull * w * (1.6 * fold + 5.2 * ripple) + c.x[1] * x * (1 - t) - (inner ? .7 * pull : 0);
    return [v[0] + x * Math.cos(a) + z * Math.sin(a), Math.max(.25, v[1] + y), v[2] + z * Math.cos(a) - x * Math.sin(a)];
  }, { group: inner ? 51 : 50, noShadow: inner, frag: (u, w) => { if (cut(u, w, inner ? 2.4 : 0) || inner && Math.abs(u - .5) > .46) return { cut: true }; if (w < .12) return { tone: -.18 }; if (w > .6) return { tone: -.16 * smooth((w - .6) / .4) }; } });
  tails(m, spine, p);
}
/** His shadow does not end where the cloth does. Long tails grow out of the hem: they lie along the floor behind him when he stands, and stream when he runs. Whole shapes with an edge, never a haze. */
const TAILS = [[-.78, 13, 9], [-.3, 19, 10], [.2, 15, 11], [.68, 20, 9]];
function tails(m: Model, spine: V3[], p: Pose) {
  const wind = clamp(p.cape / 1.35), turn = (p.pyaw + p.twist) * .22, beat = TAU * p.ph, n = 6;
  TAILS.forEach(([side, long, row], i) => {
    const a = spine[row], b = spine[row + 2], w = lerp(8.4, 7, wind), fall = norm(sub(b, a)); let q: V3 = [a[0] + side * w * Math.cos(turn), a[1], a[2] - side * w * Math.sin(turn)]; const pts: V3[] = [q];
    for (let k = 1; k <= n; k++) {
      const t = k / n, sway = Math.sin(beat - 3.6 * t + i * 1.9) * (.25 + p.wave) * t, low = smooth((7 - q[1]) / 7);
      // near the floor it turns and runs along it
      const d = norm([fall[0] * .6 + sway + side * .22 * t, fall[1] * (1 - low) + Math.sin(beat - 4.4 * t + i * 2.4) * .3 * t * wind, fall[2] - low * .9 - .2]);
      q = mad(q, d, (long + 2 * wind) / n); q = [q[0], Math.max(.9, q[1]), q[2]]; pts.push(q);
    }
    m.tube('smoke', pts, t => 2.3 * Math.pow(1 - t, .8) + .12, { group: 60, seg: 6, noShadow: true });
  });
}
/** The same length and edge as the knight's sword. The guard is black iron, bent towards the blade like a claw. */
function sword(m: Model, { ha, p }: Joints) {
  const f = aim(ha[1], p.wdir, p.wup), g = moved(f, [0, 3.8, 0]);
  m.limb('leather', at(f, [0, -7, 0]), at(f, [0, 3.5, 0]), .95, .95, { group: 90 });
  m.plate('brass', moved(f, [0, -7.6, 0]), [[-1.5, .6], [0, -2.6], [1.5, .6], [0, 1.6]], 1.1, { group: 91 });
  m.plate('brass', g, [[-7.4, 4.4], [-5.9, .6], [-2, -1.2], [0, -2], [2, -1.2], [5.9, .6], [7.4, 4.4], [4.6, 1.8], [1.8, 1], [0, 2.4], [-1.8, 1], [-4.6, 1.8]], 1.05, { group: 91 });
  const S = [[4.7, 2.3, 1.1], [8, 2.75, 1.3], [26.5, 2.05, .95], [35, .02, .02]];
  for (const face of [-1, 1]) m.grid('blade', 2, 3, (u, w) => { const [h, r, ridge] = S[Math.round(w * 3)]; return at(f, [(u * 2 - 1) * r, h, u === .5 ? face * ridge : 0]); }, { group: 92, flat: true, frag: (u, w) => { if (u < .14 || u > .86) return { tone: .24 }; if (Math.abs(u - .5) < .12 && w < .6) return { tone: -.34 }; } });
}
function body(p: Pose, yaw = 0): Model {
  const m = new Model(), J = solve(HD, p);
  legs(m, J, yaw); coat(m, J); plate(m, J); hood(m, J, yaw); mantle(m, J); sword(m, J); return m;
}

// ---------------------------------------------------------------- his paint
const IRON = ['#08080d', '#11121a', '#1c1e2a', '#2c303f', '#454c5e', '#6b7587', '#a9b4bf'], CLOTH = ['#07070b', '#0d0c13', '#15141d', '#201e2a', '#2f2c3c', '#474356'];
/** Nearly black. What makes him out is his edge (`moonlit`). */
const SHADE: Style = { ...styleA, floor: true, ink: '#040308', rim: undefined, mats: { ...styleA.mats,
  steel: { ramp: IRON, spec: .34, gloss: 26, edge: 1, gain: 1.05, bias: -.05 },
  greave: { ramp: IRON, spec: .26, gloss: 26, edge: 1, gain: .95, bias: .05 }, greave2: { ramp: IRON, spec: .06, gain: .7, bias: -.04 },
  hose: { ramp: IRON.slice(0, 5), gain: .8, bias: .02 }, hose2: { ramp: IRON.slice(0, 4), gain: .6, bias: -.04 },
  mail: { ramp: IRON.slice(0, 5), spec: .2, bias: -.02 }, leather: { ramp: ['#0a0709', '#160e10', '#261719', '#3a2422', '#53352c'] },
  robe: { ramp: CLOTH, gain: 1, bias: -.02, edge: 1 }, cape: { ramp: CLOTH, gain: 1.05, bias: 0, edge: 1 }, hood: { ramp: CLOTH, gain: 1.1, bias: .04, edge: 1 },
  smoke: { ramp: ['#0a0910', '#14121c', '#201d2b', '#2f2b3e'], gain: .8, bias: .04, edge: 1 },
  lining: { ramp: ['#16060b', '#2c0a12', '#4c0f19', '#701821', '#92232a'], gain: 1, bias: .08 },
  brass: { ramp: ['#0f0c10', '#1d1718', '#31261f', '#4e3a2a', '#77583a', '#a98756'], spec: .3, gloss: 18, weight: 1.3, bias: -.02 },
  blade: { ...styleA.mats.blade, ramp: ['#39414f', '#535f70', '#75838f', '#a0adb5', '#cfd8da', '#fbfaf0'] },
} };
const BLOOD = ['#0f050a', '#1f0810', '#360d17', '#52131e', '#701b25', '#92292c'];
/** What can be tried: all black, or with his old red left in the cowl, gone dark. */
const PAINT = [SHADE, { ...SHADE, mats: { ...SHADE.mats, hood: { ramp: BLOOD, gain: 1.15, bias: .04, edge: 1 }, lining: { ramp: BLOOD, gain: 1.1, bias: .14 } } }] satisfies Style[];

const MOON = [[164, 192, 226], [98, 128, 170]], /** How much of its own light the edge has, and the rest of him: he must be found on a black floor. */ EDGE = 208, SELF = 64;
/** Cold light along everything of him that is turned up or to the right, one pixel wide. A bit of edge that joins nothing is left dark, or a torn hem would be a row of dots. */
function moonlit({ col, nrm }: Baked) {
  const { w, h, d } = col, n = nrm.d, full = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0, on = new Uint8Array(w * h);
  // his outline is the last pixel before nothing, and the edge is the one inside it
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (!full(x, y) || n[i + 2] > 200) continue; if (!n[i + 2]) n[i + 2] = SELF;
    const up = full(x, y - 1) && !full(x, y - 2), right = full(x + 1, y) && !full(x + 2, y), rim = !full(x, y - 1) || !full(x + 1, y) || !full(x - 1, y) || !full(x, y + 1);
    if (!rim && (up || right)) on[y * w + x] = up ? 1 : 2;
  }
  const seen = new Uint8Array(w * h);
  for (let k = 0; k < on.length; k++) if (on[k] && !seen[k]) {
    const run = [k]; seen[k] = 1;
    for (let q = 0; q < run.length; q++) { const x = run[q] % w, y = (run[q] - x) / w; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, j = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && on[j] && !seen[j]) { seen[j] = 1; run.push(j); } } }
    if (run.length < 5) continue;
    for (const j of run) { const c = MOON[on[j] - 1], i = j * 4; if (d[i] + d[i + 1] + d[i + 2] > c[0] + c[1] + c[2]) continue; const red = d[i] > 1.7 * d[i + 1] && d[i] > 40; for (let q = 0; q < 3; q++) d[i + q] = red ? [176, 62, 56][q] : c[q]; n[i + 2] = EDGE; }
  }
}
/** One picture of him. `dark` says which paint: 1 or 2. */
export function dusk(p: Pose, yaw: number, dark: number, size: number, anchor: number): Baked { const r = render(body(p, yaw), yaw, PAINT[dark - 1], size, anchor); moonlit(r); return r; }
