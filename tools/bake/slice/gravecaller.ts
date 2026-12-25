// What the Gravecaller brings into the world: his soldiers, the giant, the banner, the stone he calls with, bodies and bones.
// It lies on the effects sheet, which takes no light. So the light is painted from above rather than from one side, which lets the game turn a picture round, and src/slice/gravecaller.ts gives each soldier the light of the place he stands in.
import { type V3, type Frame, add, aim, at, clamp, frame, lerp, mix, moved, mul, noise, norm, rot, smooth, sub, TAU } from '../math.ts';
import { Model } from '../mesh.ts';
import { render, type Style } from '../raster.ts';
import { type Dims, type Joints, type Pose, az, boot, gait, keys, rest, solve } from '../rig.ts';
import { Img } from '../img.ts';
import type { Fx } from '../fx.ts';
import { S } from './foes.ts';
import { CLIMB, FACES, GIANT, LOOKS, MAN } from '../../../src/slice/tomb.ts';

type Add = (name: string, fps: number, frames: Fx[][]) => void;
const seq = (n: number) => [...Array(n).keys()];

/** Iron that has lain in wet earth, cloth the colour of the light down there, and bone that is colder than the enemy's. */
const T: Style = { ...S, light: [-.24, .84, .42], ground: [-.2, .9, .2], ink: '#04070a',
  rim: { dir: [.8, .5, -.4], steps: 1, mix: '#4fae8c', amt: .5, cut: .42 },
  mats: { ...S.mats,
    helm: { ramp: ['#090d13', '#141c26', '#24303c', '#3a4a55', '#5b6f75', '#8b9f9e', '#d3ddcf'], spec: .2, gloss: 26, edge: 1, gain: 1.12, bias: -.2, weight: 1.2 },
    rot: { ramp: ['#120c0e', '#2a1a1a', '#4a2c22', '#6d4430', '#8f6647'], gain: 1.1, bias: -.08 },
    coat: { ramp: ['#060d11', '#0d1e23', '#153539', '#1f5350', '#2f786c', '#55a88f'], gain: 1.12, bias: -.1, edge: 1 },
    dead: { ramp: ['#141a1c', '#2c3535', '#525e57', '#7e8a7a', '#abb49b', '#dfe4c8'], weight: 1.4, edge: 1, gain: 1.1, bias: -.1 },
    pale: { ramp: ['#1c2424', '#525e57', '#7e8a7a', '#abb49b', '#dfe4c8'], weight: 1.4, gain: 1.2, bias: .34 },
    edge: { ramp: ['#16202a', '#33454f', '#5c7680', '#93aeb0', '#cfe3da', '#f6fff6'], spec: .3, gloss: 14, weight: 1.9, gain: 1.25, bias: -.04, line: '#070c10' },
    wood: { ramp: ['#0c0a0e', '#1d1719', '#332725', '#4f3c33', '#745a48'], gain: 1.1 },
    soil: { ramp: ['#0b0809', '#1c1414', '#32251f', '#4c392d', '#6c5340'], gain: 1.1 },
    slab: { ramp: ['#080b10', '#131a21', '#212c34', '#35444b', '#53666a', '#7d9290'], gain: 1.12, bias: -.12, edge: 1 },
    glow: { ramp: ['#246a5c', '#4fae8c', '#9fe8c4', '#eafff2'], glow: 1, gain: 1.5, weight: 1.3 },
  } };

/** The giant leans over you, so its light comes from further in front, or all you would see is the shadow under its helm. */
const GT: Style = { ...T, light: [-.4, .66, .62], ground: [-.1, .8, .5], mats: { ...T.mats, dead: { ...T.mats.dead, bias: -.16, gain: 1.12 }, coat: { ...T.mats.coat, bias: -.16 }, wood: { ...T.mats.wood, bias: -.1 } } };
/** One picture of a model. `yaw` is an eighth of a turn. */
function shoot(m: Model, dir: number, size = 96, st = T): Fx { const b = render(m, dir * TAU / 8, st, size); return { col: b.col, ox: b.ox, oy: b.oy }; }
/** Where a point of a model falls in its picture, from the foot, and how near it is to you. */
const seen = (p: V3, dir: number): V3 => { const a = dir * TAU / 8, q = T.pitch * Math.PI / 180, z = -p[0] * Math.sin(a) + p[2] * Math.cos(a); return [p[0] * Math.cos(a) + p[2] * Math.sin(a), -(p[1] * Math.cos(q) - z * Math.sin(q)), p[1] * Math.sin(q) + z * Math.cos(q)]; };

// ================================================================ a soldier
const MD: Dims = { thigh: 10, shin: 10, ankle: 2.2, hip: 3.4, spine: 15, shoulder: 7, upper: 8.2, fore: 8.2, neck: 2.6 };

/** A blade with bites out of it. */
function brand(m: Model, grip: V3, dir: V3, up: V3) {
  const f = aim(grip, dir, up); m.limb('leather', at(f, [0, -4, 0]), at(f, [0, 2.6, 0]), 1.1, 1.1, { group: 90 }); m.ball('helm', moved(f, [0, -5, 0]), 1.6, { group: 91 }); m.limb('helm', at(f, [-4.6, 3, 0]), at(f, [4.6, 3, 0]), 1, 1, { group: 91 });
  m.plate('edge', moved(f, [0, 3.6, 0]), [[-2.5, 0], [-2.4, 6], [-1, 7.4], [-2.4, 9], [-2.3, 15], [-1.2, 16.6], [-2, 18], [0, 23], [2.1, 18], [2.4, 0]], 1.2, { ridge: true, group: 92, c: [0, 0] });
}
/** Whether a spot of a shield, from its middle out to 1, belongs to the bone cross on it. */
const crossed = (x: number, y: number) => Math.abs(x) < .16 && Math.abs(y) < .74 || Math.abs(y + .12) < .15 && Math.abs(x) < .56;
function shield(m: Model, J: Joints, look: number, face: V3, up: V3) {
  const o = add(J.ha[0], mul(face, 2.2)), z = norm(face), y = norm(sub(up, mul(z, up[0] * z[0] + up[1] * z[1] + up[2] * z[2]))), x: V3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], F: Frame = { o, x, y, z };
  if (look === 1) { m.plate('coat', moved(F, [0, -1, 0]), [[-6.6, 8], [-3.6, 10], [0, 10.7], [3.6, 10], [6.6, 8], [6.4, 1], [4.4, -7], [0, -13], [-4.4, -7], [-6.4, 1]], 1.1, { group: 70, frag: (u, v) => { const X = u * 2 - 1, Y = v * 2 - 1, w = v > .3 ? 1 : .35 + v * 2.1; return Math.abs(X) > w * .82 || v > .93 ? { mat: 'helm', tone: .1 } : crossed(X * .9, (Y - .16) * -.9) ? { mat: 'dead', tone: .14 } : { tone: -.05 }; } }); return; }
  // a dome of boards with an iron rim: seen from the front it is the largest thing he has
  const R = look === 2 ? 7.4 : 8.4; m.grid('wood', 28, 6, (u, w) => { const a = u * TAU, r = R * w; return at(F, [Math.cos(a) * r, Math.sin(a) * r, 2.4 * (1 - w * w)]); }, { wrap: true, group: 70, frag: (u, w) => { const a = u * TAU, X = Math.cos(a) * w, Y = Math.sin(a) * w; return w > .86 ? { mat: 'helm', tone: .12 } : w < .24 ? { mat: 'helm', tone: .2 } : look === 2 ? (X * Y > 0 ? { mat: 'coat', tone: .08 } : { mat: 'dead', tone: .02 }) : crossed(X, Y) ? { mat: 'dead', tone: .14 } : { mat: 'coat', tone: Math.abs((X * 2.4 + 9) % 1 - .5) < .08 ? -.25 : 0 }; } });
}
/** Where his eyes are: under the brim, the last thing in him that lives. */
const eyes = (J: Joints): V3[] => [-1, 1].map(s => at(J.head, [s * 1.9, 2.6, 4.6]));

export function man(p: Pose, look: number): Model {
  const m = new Model(), J = solve(MD, p), { pelvis: P, chest: C, head: H } = J;
  for (const i of [0, 1]) {
    m.limb('dead', J.hip[i], J.knee[i], 1.7, 1.4, { group: 10 + i }); m.ball('helm', frame(J.knee[i]), 2.1, { group: 12 + i }); m.limb('helm', mix(J.knee[i], J.foot[i], .16), J.foot[i], 2, 1.6, { group: 12 + i, mid: 1.12 }); boot(m, J, i, 'leather', 1.9, 5.4, { group: 14 + i });
    m.limb('coat', J.sh[i], J.el[i], 2.3, 1.9, { group: 16 + i }); m.limb('dead', J.el[i], J.ha[i], 1.35, 1.1, { group: 18 + i }); m.ball('helm', frame(J.ha[i]), 1.9, { group: 18 + i });
  }
  // a surcoat that has rotted from the hem up, over a hauberk, over ribs
  const kz = [J.knee[0][2], J.knee[1][2]], zf = Math.max(kz[0], kz[1], 1), zb = Math.min(kz[0], kz[1], -1), ring = (y: number, r: number, k: number) => ({ y, rx: r, rz: lerp(r * .74, (zf - zb) / 2 + 2.6, k), z: lerp(0, (zf + zb) / 2 - p.sway * 2, k), x: Math.sin(TAU * p.ph) * k * .7 });
  m.loft('coat', P, [ring(2.6, 4.9, 0), ring(-1, 5.6, .15), ring(-5, 6.4, .6), ring(-9, 7, .9), ring(-12.5, 7.6, 1)], { group: 20, cap: false, seg: 30, shape: (th, t) => 1 + .1 * t * Math.sin(th * 6 + p.ph * TAU), frag: (u, w) => { const e = Math.abs((u * 7 + .3) % 1 - .5) * 2; return w > .5 + .5 * e ? { cut: true } : Math.abs(u - .25) < .045 ? { tone: .22 } : undefined; } });
  m.loft('leather', P, [{ y: .8, rx: 5.2, rz: 4.1 }, { y: 2.8, rx: 5.1, rz: 4 }], { group: 21 });
  m.ball('void', moved(C, [0, 5, 0]), [4.6, 5.6, 3.4], { group: 22 });
  m.loft('coat', C, [{ y: -3.4, rx: 4.7, rz: 3.7 }, { y: 1, rx: 5.2, rz: 4.2 }, { y: 5, rx: 6.2, rz: 4.8 }, { y: 8.4, rx: 6.4, rz: 4.7 }, { y: 11, rx: 5, rz: 3.8 }, { y: 12.4, rx: 2.8, rz: 2.6 }], { group: 23, frag: (u, w) => { const X = Math.abs(u - .25); /* through the tear in it you see what he is */ if (X < .085 && w > .3 && w < .68 && look !== 2) return (w * 11) % 1 > .5 ? { mat: 'void' } : { mat: 'dead', tone: .08 }; return X < .03 || Math.abs(w - .62) < .05 && X < .12 ? { mat: 'dead', tone: 0 } : undefined; } });
  for (const i of [0, 1]) { const s = i ? -1 : 1, pf = rot(moved(C, [s * (MD.shoulder + .4), MD.spine * .6 + .8, 0]), 0, 0, -s * .4); m.ball('helm', pf, [3.8, 3.1, 3.9], { group: 34 + i, frag: (_, w) => (w > .34 && w < .42 ? { tone: -.3 } : undefined) }); }
  // the skull, and what sits on it
  m.ball('void', moved(H, [0, 3.4, .4]), [3.7, 3.9, 3.9], { group: 40 }); m.loft('dead', H, [{ y: -2, rx: 1.7, rz: 1.5, z: 2 }, { y: -.2, rx: 2.6, rz: 2.2, z: 1.7 }, { y: 1.6, rx: 3.2, rz: 2.6, z: 1.5 }, { y: 4, rx: 3.9, rz: 3.3, z: .9 }], { group: 41 });
  m.mark(at(H, [0, .3, 4.2]), '#1b2322', 0, [[-1, 0], [1, 0]], 3); for (const s of [-1, 1]) m.mark(at(H, [s * 1.9, 2.6, 4.6]), '#070b0d', 0, [[0, -1], [0, 0], [s, 0], [s, -1], [-s, 0], [0, 1]], 4);
  const dent = (th: number, k: number) => 1 - .1 * k * Math.max(0, Math.cos(th - 2.3)) ** 6;
  if (look === 0) { /* a kettle: a round crown with a comb along it, and a brim that slopes down over his eyes and is beaten in on one side */
    const K = rot(moved(H, [0, .4, -.5]), -.1, 0, .08); m.loft('helm', K, [{ y: 2.6, rx: 7, rz: 7.4 }, { y: 3.3, rx: 6.9, rz: 7.3 }, { y: 5.7, rx: 4.9, rz: 5.2 }, { y: 7.6, rx: 4.7, rz: 5 }, { y: 9.4, rx: 3.9, rz: 4.2 }, { y: 10.8, rx: 2.4, rz: 2.7 }, { y: 11.4, rx: .7, rz: .9 }], { group: 42, shape: (th, t) => dent(th, 1.6 - t), frag: (u, w) => (w > .38 && w < .46 ? { tone: -.3 } : w < .3 && Math.cos((u - .42) * TAU) > .86 ? { mat: 'rot' } : undefined) });
    m.plate('helm', rot(K, 0, Math.PI / 2), [[-5, 6.4], [5, 6.4], [4.6, 9.4], [2.4, 12.3], [-2.4, 12.3], [-4.6, 9.4]], .5, { group: 47 });
  } else if (look === 1) { /* a hood of the same cloth, pointed at the back */
    m.grid('coat', 24, 11, (u, w) => { const th = -Math.PI / 2 + (u - .5) * TAU * .74, sd = Math.abs(u - .5) * 2, y = lerp(10.2, -3.2, w), rr = Math.sin(Math.min(1, w * 1.5 + .05) * Math.PI / 2), r = lerp(4.9, 6.4, w) * rr, bk = Math.pow(1 - sd, 1.5); return at(H, [Math.cos(th) * r, y - bk * (1 - rr) * .6, Math.sin(th) * r * 1.08 + Math.pow(sd, 5) * 1.9 - bk * (1 - w) * 2.8]); }, { group: 43, frag: u => (Math.abs(u - .5) > .43 ? { tone: .2 } : undefined) });
    m.loft('coat', C, [{ y: 13.4, rx: 3.6, rz: 3.4 }, { y: 10.8, rx: 7, rz: 5.2 }, { y: 6.6, rx: 8.4, rz: 5.8, z: -.4 }], { group: 44, cap: false, frag: (u, w) => (w > .7 + .3 * Math.abs(((u * 8) % 1) - .5) * 2 ? { cut: true } : undefined) });
  } else { /* a closed helm with a slit and half a crest */
    m.loft('helm', H, [{ y: -2.6, rx: 3.6, rz: 3.9, z: .8 }, { y: 1, rx: 4.6, rz: 4.9, z: .7 }, { y: 5, rx: 4.8, rz: 5, z: .4 }, { y: 8.6, rx: 3.9, rz: 4.1 }, { y: 10.2, rx: 1.4, rz: 1.6 }], { group: 45, shape: (th, t) => dent(th, t), frag: (u, w) => { const X = Math.abs(u - .25); return w > .49 && w < .59 && X < .16 ? { mat: 'void' } : X < .022 ? { tone: .25 } : w < .42 && X < .13 && (u * 46 % 1) < .4 && w > .26 ? { mat: 'void' } : undefined; } });
    m.plate('dead', rot(moved(H, [0, 9.4, -.6]), 0, Math.PI / 2), [[-4.6, -1.4], [3.8, 0], [3, 3.4], [.4, 4.6], [-1, 2.6], [-2.6, 4.2], [-4.4, 2.2]], .7, { group: 46 });
  }
  if (!p.x.bare) { brand(m, J.ha[1], p.wdir, p.wup); shield(m, J, look, norm([p.x.fx ?? .3, p.x.fy ?? .1, p.x.fz ?? 1]), norm([p.x.ux ?? 0, 1, 0])); }
  return m;
}
const base = () => { const p = rest(MD); p.hp = -.12; return p; };
/** He walks behind his shield, the sword up on his shoulder. */
const march = (t: number) => { const p = base(); gait(p, MD, t, { stride: 7.4, lift: 4.4, bob: 1.7, lean: .24, twist: .24, width: 3.2 }); const c = Math.cos(TAU * t); p.hp = -.3; p.hy = -c * .1; p.hL = [6.4, 25.4 - c * .8, 10.5]; p.eL = [1, -.4, 0]; p.hR = [-10.4, 25 + c * 1.2, 1.4 - c * 2.4]; p.wdir = norm([-.24, .92, -.42 + c * .16]); p.wup = [.2, 0, 1]; p.sway = 1.1; p.x.fx = .38; p.x.fy = .06; return p; };
/** The blow: back behind his head, over the top, and down past his knee. Six pictures, of which the fourth is the one that lands. */
const BLOW: [number, ...number[]][] = [[0, -34, 58, 11, 34, -.3, .06, -1.4, 26], [1, -96, 104, 8, 40, -.72, -.12, -3.2, 27], [2, -112, 112, 7, 41, -.84, -.16, -3.6, 28], [3, 14, 6, 14, 26, .3, .5, 5, 22], [4, 58, -34, 13, 19, .7, .56, 5.6, 21], [5, 20, 4, 11, 24, .22, .3, 2, 25]];
const blow = (f: number) => { const p = base(), [a, el, r, h, tw, le, z, sh] = keys(f, BLOW, x => x), d = az(a, el); p.root = [0, f > 2 && f < 5 ? -4.2 : -2, z]; p.fL = [4.8, 0, f > 2 ? 9.5 : 5]; p.fR = [-4.8, 0, f > 2 ? -6.5 : -5]; p.pR = f > 2 ? .5 : 0; p.lean = le; p.twist = tw; p.pyaw = tw * .32; p.hp = -.26 - le * .3; p.hy = -tw * .5; p.hR = add([-1.5, h, 2], mul(norm([d[0], .001, d[2]]), r)); p.wdir = d; p.wup = [0, 1, 0]; p.hL = [f > 2 ? 11 : 7.4, sh, f > 2 ? 3 : 9]; p.eL = [1, -.3, -.2]; p.x.fx = f > 2 ? 1 : .4; p.x.fy = .1; p.sway = z * .3; return p; };
/** In the air: knees up, shield out in front, the sword as far back as it goes. */
const leap = () => { const p = base(); p.root = [0, 1.5, 0]; p.lean = .3; p.hp = -.42; p.fL = [4, 10, 7]; p.fR = [-4, 5, -8]; p.pL = -.2; p.pR = 1; p.hR = [-8, 41, -5]; p.wdir = norm([-.16, .62, -1]); p.wup = [0, 1, 0]; p.eR = [-1, .4, -.4]; p.hL = [8, 28, 11]; p.x.fx = .4; p.x.fy = -.2; p.twist = -.5; p.sway = -2; return p; };
/** Out of the ground: an arm, then a head and a shoulder, then he hauls himself up on his shield and stands. `y` is how deep he still is. */
const RISE: { y: number; k: number }[] = [{ y: -31, k: 0 }, { y: -26, k: .1 }, { y: -18, k: .35 }, { y: -10, k: .62 }, { y: -3, k: .86 }];
const climb = (f: number) => { const p = base(), { k } = RISE[f], reach = 1 - smooth((k - .1) / .5); p.root = [Math.sin(f * 2.4) * 1.2, RISE[f].y, 0]; p.fL = [4, RISE[f].y + 4 * (1 - k), 3]; p.fR = [-4, RISE[f].y, -3]; p.lean = lerp(.1, .5, Math.sin(k * Math.PI)); p.hp = lerp(-.7, -.2, k); p.roll = .22 * reach; p.hR = [lerp(-4, -11, k), lerp(16, 26, k) + (f === 0 ? 2 : f === 1 ? 6 : 0), lerp(3, 4, k)]; p.wdir = norm([lerp(.1, -.5, k), 1, lerp(.3, -.2, k)]); p.wup = [1, 0, 0]; p.eR = [-1, .2, 0]; p.hL = [lerp(10, 7, k), f < 2 ? -20 : lerp(4, 24, k), 8]; p.eL = [1, .3, 0]; p.x.fx = .3; p.x.fy = lerp(.9, .1, k); return p; };

/** What is under the floor is not there. `y` is where the floor is. */
const above = (m: Model): Model => { for (const p of m.parts) { let hi = -1e9; for (let i = 1; i < p.pos.length; i += 3) hi = Math.max(hi, p.pos[i]); if (hi < -1) p.tri = []; } return m; };
/** Every picture of a soldier in the order of `MAN`, with the pose it was made from. */
const POSES: Pose[] = [...seq(MAN.walk.n).map(f => march(f / MAN.walk.n)), ...seq(MAN.hit.n).map(f => blow(f)), leap(), ...seq(MAN.rise.n).map(f => climb(f))];
/** The two lights in his face as a picture of their own, so that the game can let them burn down. */
function gleam(p: Pose, dir: number): Fx {
  const im = new Img(40, 80), J = solve(MD, p), mid = seen(at(J.head, [0, 2.6, 0]), dir)[2]; let any = false;
  for (const e of eyes(J)) { const [x, y, z] = seen(e, dir); if (z < mid + 1.4 || e[1] < 0) continue; any = true; const X = Math.floor(x + 20), Y = Math.floor(y + 70); im.hex(X, Y, '#ffffff'); }
  if (!any) im.hex(20, 70, '#ffffff', 0); return { col: im, ox: 20, oy: 70 };
}
/** He comes apart: the iron drops where he stood and the bones go out from under it. */
function heapOf(look: number, f: number): Model { const p = march(.12); p.lean = .1; const m = man(p, look); m.shatter([.1, .3, .6, 1][f], 11 + look * 7, .62); return m; }

// ================================================================ what he calls with, and what lies about
const O = frame([0, 0, 0]);
/** The sign of the class: a hand held up out of the ground. `x` across and `y` up, both from -1 to 1. */
const palm = (x: number, y: number) => { if (y < -.1) return Math.abs(x) < .3 + (y < -.62 ? .12 : 0) && !(y > -.62 && y < -.5); if (y < .22) return Math.abs(x) < .44 || x < 0 && x > -.8 && Math.abs(y - .02 + (x + .44) * .7) < .13; const i = Math.round((x + .39) / .26); return i >= 0 && i < 4 && Math.abs(x - (-.39 + i * .26)) < .085 && y < [.68, .92, .86, .6][i]; };
/** The stone that comes up where Judgment falls. `hot` is how hard its carving burns. */
function stone(hot: number): Model {
  const m = new Model(), W = 17, F = rot(moved(O, [0, 0, 0]), -.06, 0, .035), g = hot > 1 ? 1 : hot;
  m.plate('slab', F, [[-W, -8], [-W, 40], [-14.6, 48], [-9, 55], [-2, 59.4], [1.6, 58], [3.4, 60], [9, 55.4], [12, 49.6], [15, 49], [W, 40], [W, -8]], 4.4, { group: 1, frag: (u, v) => { const x = u * 2 - 1, y = v * 68 - 8, Y = (y - 27) / 19, top = y > 40 ? Math.sqrt(Math.max(0, 1 - ((y - 40) / 20) ** 2)) : 1, q = Math.abs(x) / Math.max(.05, top);
    if (palm(x / .66, Y)) return { mat: 'glow', tone: g }; if (y > 5 && y < 55 && q > .78 && q < .86) return { mat: 'glow', tone: g - .28 }; if (y > 5 && y < 7 && q < .86) return { mat: 'glow', tone: g - .28 };
    /* a crack down one side, and the weather */ if (Math.abs(x - .62 + Math.sin(y * .5) * .05 + (y - 30) * .008) < .03 && y < 46) return { tone: -.4 }; return { tone: noise(u * 6, v * 11, 3) > .72 ? -.16 : q > .9 ? .16 : 0 }; } });
  m.box('slab', moved(F, [0, 1.5, 0]), [W + 3, 3.4, 5.6], { group: 2 }); return m;
}
/** The crust of the ground, broken from below and standing on edge. `big` is for the stone. Half of it lies behind what came up and half in front. */
function earth(big: boolean, front: boolean, f: number): Model {
  const m = new Model(), n = big ? 11 : 7, R = big ? 20 : 9, open = [.55, .95, 1.1][f], lean = [.5, .95, 1.22][f];
  for (let i = 0; i < n; i++) { const a = (i + .5 * noise(i, 2, 5)) / n * TAU + .35, z = Math.cos(a), q = noise(i * 3.7, big ? 4 : 9, 7), r = (big ? 8.4 : 5) * (.62 + q * .76); if ((z > .02) !== front) continue; const F = rot(rot(frame([Math.sin(a) * R * open, -.5, z * R * .62 * open]), 0, a, 0), lean + (q - .5) * .4, 0, (q - .5) * .7);
    m.plate(i % 3 === 1 ? 'soil' : 'slab', F, [[-r * .62, -1], [-r * .7, r * .5], [-r * .2, r * (.8 + q * .3)], [r * .34, r * .74], [r * .66, r * .34], [r * .55, -1]], big ? 2.4 : 1.6, { group: 1 + i }); }
  return m;
}
/** What is left of an enemy and can be got up again: a skull on two bones, a hand, a chest. */
function remains(k: number): Model {
  const m = new Model(), long = (a: V3, b: V3, g: number, r = 1.1) => { m.limb('dead', a, b, r, r * .9, { group: g }); for (const q of [a, b]) m.ball('dead', frame(q), r * 1.5, { group: g }); };
  if (k === 1) { for (const [x, z, r] of [[-5.6, 1, 2.4], [5.4, 0, 2.8], [0, 4, 2.6], [-2, -3, 2.8], [3, 3.4, 2]] as const) m.ball('soil', frame([x, .3, z]), [r * 1.2, r * .8, r], { group: 1 + Math.round(x + 8) }); m.limb('pale', [-.4, -2, 0], [.4, 8, .4], 1.9, 1.6, { group: 30 }); m.ball('pale', frame([.6, 10.6, .6]), [3.5, 2.8, 1.8], { group: 30 }); for (const [x, y, x2, y2] of [[-2, 12, -4.6, 17.4], [0, 12.6, -1, 19.4], [1.8, 12.4, 2.8, 18.8], [3, 10.6, 7, 14.4]] as const) m.limb('pale', [x, y, .8], [x2, y2, 2.4], 1.05, .85, { group: 30 }); return m; }
  if (k === 2) { const C = rot(moved(O, [-2.6, 2.6, 0]), .1, 0, 1.36); m.ball('void', moved(C, [0, 5, 0]), [3.6, 4.4, 2.6], { group: 22 }); m.loft('dead', C, [{ y: 0, rx: 3.4, rz: 2.7 }, { y: 3, rx: 4.8, rz: 3.6 }, { y: 6.4, rx: 5, rz: 3.8 }, { y: 9.8, rx: 4, rz: 3 }], { group: 23, cap: false, frag: (u, w) => (Math.abs(u - .25) >= .035 && (w * 4.4 % 1) > .52 ? { cut: true } : undefined) }); long([4, 1.2, 5], [11, 1.2, 1.6], 3); long([-6, 1, 5.4], [1.4, 1.2, 7], 4); }
  else { long([-10, 1.2, 4.6], [9, 1.4, -1.8], 1); long([-9, 1.4, -1.6], [10, 1.2, 5], 2); }
  const F = rot(moved(O, k ? [6.4, 1.6, -2.4] : [0, 2, 1]), -.62, k ? .5 : -.2, k ? .3 : .06); m.ball('dead', moved(F, [0, 5.4, -.5]), [4.7, 4.4, 4.9], { group: 30 }); m.loft('dead', F, [{ y: 0, rx: 2.5, rz: 2, z: 2 }, { y: 1.6, rx: 3.3, rz: 2.6, z: 1.9 }, { y: 3.6, rx: 4.2, rz: 3.4, z: 1.2 }, { y: 5.4, rx: 4.5, rz: 3.6, z: .9 }], { group: 30 });
  for (const s of [-1, 1]) m.mark(at(F, [s * 1.9, 3.7, 4.9]), '#07100f', 0, [[0, -1], [0, 0], [s, 0], [s, -1]], 6); m.mark(at(F, [0, 1.4, 4.6]), '#1b2322', 0, [[0, 0]], 5); return m;
}
/** A small tongue of grave light over what can be got up. Three sizes in one round of six. */
const WISP = [['..a..', '..b..', '.bb..', '.bab.', 'cbabc', 'cbbbc', '.ccc.'], ['.a...', '.....', '.bb..', '..bb.', '.babc', 'cbabc', '.ccc.'], ['.....', '...b.', '..b..', '.bbb.', 'cbab.', 'cbabc', '.ccc.'], ['...a.', '...b.', '..bb.', '.bbb.', '.babc', 'cbbbc', '.ccc.'], ['.....', '.b...', '..b..', '..bb.', 'cbabc', 'cbabc', '.ccc.'], ['..a..', '.....', '..bb.', '.bb..', '.babc', 'cbbbc', '.ccc.']];
/** The path a soldier's blade has left in the air: a thin crescent round him at the height of his belt. `f` is how much of it is gone. */
function cut(dir: number, f: number): Fx {
  const im = new Img(72, 60), ox = 36, oy = 44, a0 = dir * TAU / 8; for (let y = 0; y < 60; y++) for (let x = 0; x < 72; x++) { const X = x - ox, Y = (y - oy + 15) / .62, r = Math.hypot(X, Y); let d = Math.atan2(X, Y) - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); const u = (d + 1.25) / 2.3; if (u < f * .5 || u > 1) continue; const w = 6.4 * Math.pow(u, .8) * (1 - f * .5), R = 27 - (1 - u) * 3; if (r > R || r < R - w) continue; im.hex(x, y, r > R - w * .4 ? (f ? '#9fe8c4' : '#eafff2') : u > .6 && !f ? '#9fe8c4' : '#4fae8c'); }
  return { col: im, ox, oy };
}
/** The sign over somebody who is rotting: a heavy drop. */
const ROT = ['..k..', '.kbk.', '.kbk.', 'kbabk', 'kbbbk', '.kkk.'];
const drawn = (rows: string[], C: Record<string, string>, ox: number, oy: number): Fx => { const im = new Img(rows[0].length, rows.length); rows.forEach((r, y) => [...r].forEach((c, x) => { if (C[c]) im.hex(x, y, C[c]); })); return { col: im, ox, oy }; };
const wisp = (f: number): Fx => { const im = new Img(5, 7), C: Record<string, string> = { a: '#eafff2', b: '#9fe8c4', c: '#4fae8c' }; WISP[f].forEach((r, y) => [...r].forEach((c, x) => { if (C[c]) im.hex(x, y, C[c]); })); return { col: im, ox: 2, oy: 7 }; };

// ================================================================ the giant: a whole company in one body
const GD: Dims = { thigh: 21, shin: 20, ankle: 7, hip: 10, spine: 34, shoulder: 23, upper: 26, fore: 26, neck: 1 };
/** A skull of any size. `eye` lights it. */
function skull(m: Model, F: Frame, k: number, g: number, eye = 0) {
  /* a big one wears a hood of coats under its crown, or all you would see from behind is a ball */ m.ball('dead', moved(F, [0, 5.4 * k, -.5 * k]), [4.7 * k, 4.4 * k, 4.9 * k], { group: g, frag: k > 1.6 ? (u, w) => { const f = Math.abs(u - .25); return f > .27 || w > .86 ? { mat: 'coat', tone: (Math.sin(u * TAU * 8 + w * 3) > .35 ? .16 : -.04) + (w > .8 ? -.1 : 0) } : f > .245 ? { mat: 'coat', tone: -.3 } : noise(u * 7, w * 6, 5) > .74 ? { tone: -.16 } : undefined; } : undefined }); m.loft('dead', F, [{ y: 0, rx: 2.5 * k, rz: 2 * k, z: 2 * k }, { y: 1.6 * k, rx: 3.3 * k, rz: 2.6 * k, z: 1.9 * k }, { y: 3.6 * k, rx: 4.2 * k, rz: 3.4 * k, z: 1.2 * k }, { y: 5.4 * k, rx: 4.5 * k, rz: 3.6 * k, z: .9 * k }], { group: g });
  const big = k > 1.6; for (const s of [-1, 1]) { const e = at(F, [s * 1.9 * k, (big ? 3.6 : 3.9) * k, (big ? 5 : 4.6) * k]); if (big) { m.ball('void', frame(at(F, [s * 1.85 * k, 3.5 * k, 3.9 * k])), [1.3 * k, 1.05 * k, 1.05 * k], { group: g + 1 }); if (eye) { m.mark(e, '#9fe8c4', 1, [[-1, 0], [0, 0], [1, 0], [0, 1], [-s, 1]], 14); m.mark(e, '#eafff2', 1, [[0, 0]], 15); } } else m.mark(e, eye ? '#9fe8c4' : '#07100f', eye, [[0, -1], [0, 0], [s, 0]], 6); }
  if (big) for (const x of [-1.5, -.5, .5, 1.5]) m.mark(at(F, [x * k * .8, .5 * k, 4 * k]), '#10191a', 0, [[0, 0], [0, 1]], 6);
}
/** A round shield nailed on, `n` is where it faces. */
function targe(m: Model, o: V3, n: V3, R: number, g: number, kind = 0) { const F = aim(o, n, [0, 1, .01]); /* boards, a broad iron rim with nails and a boss that stands out: smooth quarters of colour look like glass in the light down there */ m.grid('wood', 30, 8, (u, w) => { const a = u * TAU, r = R * w; return at(F, [Math.cos(a) * r, R * (.2 * (1 - w * w) + (w < .3 ? .2 : 0)), Math.sin(a) * r]); }, { wrap: true, group: g, frag: (u, w) => { const a = u * TAU, X = Math.cos(a) * w, Y = Math.sin(a) * w, gap = Math.abs((X * 2.6 + 9.5) % 1 - .5) < .09; return w > .8 ? { mat: 'helm', tone: (u * 8) % 1 < .24 ? .5 : .06 } : w < .3 ? { mat: 'helm', tone: .26 } : w < .38 ? { mat: 'void' } : gap ? { mat: 'wood', tone: -.4 } : (kind ? Math.abs(Y) < .17 : crossed(X, Y)) ? { mat: 'dead', tone: -.02 } : { mat: kind ? 'wood' : 'coat', tone: .16 }; } }); }
/** A limb of many bones bound side by side, with a rag round it. */
function bundle(m: Model, a: V3, b: V3, ra: number, rb: number, g: number, seed: number) {
  const F = aim(a, sub(b, a), [0, .1, 1]); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU + seed, x = Math.cos(t), z = Math.sin(t), A = add(a, sub(at(F, [x * ra * .58, -1.5 * (i % 2), z * ra * .58]), F.o)), B = add(b, sub(at(F, [x * rb * .58, 1.5 * (i % 3), z * rb * .58]), F.o)); m.limb('dead', A, B, ra * .5, rb * .46, { group: g }); }
  m.limb('coat', mix(a, b, .42), mix(a, b, .56), (ra + rb) * .52, (ra + rb) * .5, { group: g + 1 });
}
/** The crown sits back on its head: it walks bent over, and it has to be seen from behind too. */ const TILT = -.06;
function giant(p: Pose): Model {
  const m = new Model(), J = solve(GD, p), { pelvis: P, chest: C, head: H } = J;
  for (const i of [0, 1]) {
    const s = i ? -1 : 1, g = 100 + i * 20; bundle(m, J.hip[i], J.knee[i], 7.4, 6, g, i); bundle(m, J.knee[i], J.foot[i], 6.2, 6.6, g + 2, i + 2); targe(m, add(J.knee[i], mul(J.toe[i].z, 5.2)), add(J.toe[i].z, [0, .5, 0]), 7.4, g + 4, i);
    /* he walks on grave stones */ m.box('slab', moved(J.toe[i], [0, 1.2, 2.6]), [8, 4.4, 10], { group: g + 5 }); m.box('slab', rot(moved(J.toe[i], [s * 2, 5.4, -1]), .1, .3 * s, 0), [6, 2.6, 6.4], { group: g + 6 });
    bundle(m, J.sh[i], J.el[i], 7, 6.2, g + 7, i + 1); bundle(m, J.el[i], J.ha[i], 6.6, 8.6, g + 9, i + 4); const out = norm(sub(J.el[i], mix(J.sh[i], J.ha[i], .5))); targe(m, add(mix(J.el[i], J.ha[i], .5), mul(norm([s, .5, -.1]), 7)), norm([s, .55, .2]), 9.4, g + 11, 1 - i); void out;
    /* a fist of helms */ const D = norm(sub(J.ha[i], J.el[i])), K = aim(add(J.ha[i], mul(D, 6)), D, [0, .2, 1]); m.ball('slab', K, [9.4, 8.6, 9.4], { group: g + 12 }); for (const [x, y, z] of [[-6, 3.4, 5], [0, 4.4, 7.2], [6, 3.4, 5], [-5, 5, -4], [5, 5, -4]]) m.ball('helm', moved(K, [x, y, z]), [4, 3.8, 4], { group: g + 13 });
    targe(m, add(J.sh[i], [s * 5, 6.5, 0]), norm([s * .75, .85, .22]), 13.4, g + 14, i);
  }
  // what is left of their coats, hung round the hips, and a belt of the heads of those who are in there
  const ring = (y: number, r: number): { y: number; rx: number; rz: number } => ({ y, rx: r, rz: r * .78 }); m.loft('coat', P, [ring(4, 13), ring(-3, 14.6), ring(-11, 15.6), ring(-19, 16.4)], { group: 200, cap: false, seg: 44, shape: th => 1 + .07 * Math.sin(th * 7 + p.ph * TAU), frag: (u, w) => (w > .5 + .5 * Math.abs((u * 9 + .3) % 1 - .5) * 2 ? { cut: true } : { tone: Math.sin(u * TAU * 7) > .5 ? .12 : 0 }) });
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .72; skull(m, rot(frame(at(P, [Math.sin(a) * 13, 0, Math.cos(a) * 10.6])), 0, a, (i % 2 - .5) * .3), 1.12, 202 + i * 2); }
  // a cage of ribs with the light of the grave in it
  m.limb('dead', at(P, [0, 2, -4]), at(C, [0, 24, -5]), 4.2, 4.2, { group: 220 }); m.ball('glow', moved(C, [0, 9.6, 1]), [7, 8.4, 6], { group: 221 }); const rib = [{ y: -5, rx: 9.5, rz: 7.8 }, { y: 1, rx: 14, rz: 10.8 }, { y: 9, rx: 17, rz: 13 }, { y: 16, rx: 17, rz: 12.6 }, { y: 22, rx: 13, rz: 9.6 }, { y: 25, rx: 7, rz: 6 }];
  m.loft('dead', C, rib, { group: 222, cap: false, seg: 56, frag: (u, w) => { const front = Math.abs(u - .25), rear = Math.abs(u - .75); if (front < .02 || rear < .05) return { tone: .08 }; return ((w * 4.6 + front * 1.1) % 1) > .5 ? { cut: true } : { tone: 0 }; } });
  m.loft('helm', C, [{ y: 20.5, rx: 15.4, rz: 11.4 }, { y: 24, rx: 12, rz: 9.4 }, { y: 27.5, rx: 6.6, rz: 6.2 }], { group: 223, frag: (_, w) => (w < .14 ? { mat: 'rot' } : undefined) });
  // the blades he was buried with stand out of his back
  for (const [x, y, z, a, b, l] of [[-9, 20, -9, -.5, -.5, 1.5], [2, 23, -10, .06, -.7, 1.8], [11, 19, -9, .62, -.45, 1.4], [-2, 12, -11, -.2, -1, 1.2]]) { const F = aim(at(C, [x, y, z]), norm([a, 1, b]), [0, 0, 1]); m.plate('edge', F, [[-2.2 * l, 0], [-2 * l, 14 * l], [-.8 * l, 15.4 * l], [-1.8 * l, 17 * l], [0, 22 * l], [2 * l, 16 * l], [2.2 * l, 0]], 1.5, { ridge: true, group: 224, c: [0, 0] }); }
  // a great skull, sewn together out of many, and the swords of all of them for a crown
  const Q = moved(H, [0, -7, 6]), k = 3.1; skull(m, Q, k, 230, 1); const jaw = rot(moved(H, [0, -10.5 - (p.x.jaw ?? 0) * 3.4, 11]), .1 + (p.x.jaw ?? 0) * .3); m.box('dead', jaw, [7.4, 2.3, 6], { group: 234 });
  const K = rot(moved(Q, [0, 7.1 * k, -.7 * k]), TILT, 0, .07); m.loft('helm', K, [{ y: -1, rx: 14.2, rz: 14.8 }, { y: 0, rx: 15.2, rz: 15.8 }, { y: 4.6, rx: 14.8, rz: 15.4 }, { y: 5.4, rx: 13.4, rz: 14 }], { group: 236, cap: false, seg: 48, frag: (u, w) => (w > .3 && w < .72 && (u * 12 + .5) % 1 < .3 ? { mat: 'rot', tone: .2 } : noise(u * 9, w * 5, 8) > .8 ? { mat: 'rot' } : undefined) });
  /* a shroud hangs from it down his neck */ m.loft('coat', K, [{ y: 1, rx: 14.6, rz: 15.2 }, { y: -8, rx: 16.6, rz: 17 }, { y: -18, rx: 18.4, rz: 18 }, { y: -29, rx: 19.6, rz: 18.6 }], { group: 238, cap: false, seg: 44, shape: th => 1 + .05 * Math.sin(th * 9), frag: (u, w) => (Math.abs(u - .25) < .27 || w > .62 + .38 * Math.abs((u * 11 + .2) % 1 - .5) * 2 ? { cut: true } : { tone: Math.sin(u * TAU * 9) > .4 ? .12 : 0 }) });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = Math.sin(a), z = Math.cos(a), l = [1.2, .82, 1, .74, .92, .92, .74, 1, .82][i], F = aim(at(K, [x * 14.8, 2.4, z * 15.4]), norm([x * .34, 1, z * .3]), [x, 0, z]); m.plate(i % 3 ? 'edge' : 'pale', F, [[-2 * l, 0], [-1.8 * l, 9 * l], [0, 15.5 * l], [1.8 * l, 9 * l], [2 * l, 0]], 1.3, { ridge: true, group: 240 + i, c: [0, 0] }); }
  return m;
}
const huge = () => { const p = rest(GD); p.root = [0, -5, 0]; p.fL = [13, 0, 3]; p.fR = [-13, 0, -3]; p.lean = .34; p.hp = -.46; p.eL = [1, -.2, -.3]; p.eR = [-1, -.2, -.3]; return p; };
/** It walks like something that has never walked: the whole weight over one foot and then over the other. */
const tread = (t: number) => { const p = huge(), s = Math.sin(TAU * t); gait(p, GD, t, { stride: 17, lift: 9, bob: 3.4, lean: .36, twist: .24, width: 12 }); p.root = add(p.root, [s * 2.6, -5, 0]); p.roll = s * .07; p.hp = -.5; p.hL = [31, 24 + s * 3, 8 - s * 11]; p.hR = [-31, 24 - s * 3, 8 + s * 11]; p.eL = [1, .1, -.5]; p.eR = [-1, .1, -.5]; return p; };
/** Up with both fists, a moment at the top, and down with everything there is. */
const SLAM: [number, ...number[]][] = [[0, 24, 62, 6, .16, -5, 17], [1, 11, 118, -10, -.22, 0, 9], [2, 12, 8, 40, .92, -15, 15], [3, 13, 5, 38, .86, -14, 16], [4, 27, 30, 22, .5, -8, 25]];
const slam = (f: number) => { const p = huge(), [x, y, z, le, dy, w] = keys(f, SLAM, q => q); p.root = [0, dy, f === 1 ? -4 : f > 1 ? 3 : 0]; p.fL = [w < 12 ? 13 : 15, 0, 7]; p.fR = [-(w < 12 ? 13 : 15), 0, -6]; p.lean = le; p.hp = f === 1 ? -.1 : -.34 - le * .3; p.hL = [x, y, z]; p.hR = [-x, y - 2, z + 1]; p.eL = [1, .3, f === 1 ? .2 : -.4]; p.eR = [-1, .3, f === 1 ? .2 : -.4]; p.x.jaw = f === 1 || f === 2 ? 1 : 0; return p; };
/** All of it flies together and stands up. `f` 0 to 3. */
const made = (f: number) => { const p = tread(.1), k = [0, .35, .7, .95][f]; p.root = [0, lerp(-24, -6, k), 0]; p.lean = lerp(.9, .36, k); p.hL = [lerp(24, 31, k), lerp(8, 24, k), lerp(22, 8, k)]; p.hR = [-lerp(24, 31, k), lerp(8, 24, k), lerp(22, 8, k)]; const m = giant(p); m.shatter([.8, .44, .18, .05][f], 21, 1.3); return m; };
const unmade = (f: number) => { const p = tread(.6); p.root = [0, [-7, -13, -18, -20][f], 0]; p.lean = [.4, .6, .7, .7][f]; const m = giant(p); m.shatter([.12, .36, .68, 1][f], 33, 1.15); return m; };

// ================================================================ the banner
/** A pole with a crossbar and what the moths have left of the cloth. */
function standard(t: number): Model {
  const m = new Model(), TOP = 80, W = 12, L = 34, P = rot(O, 0, 0, -.05), up = (x: number, y: number, z = 0): V3 => at(P, [x, y, z]); m.limb('wood', up(0, -3), up(0, TOP + 2), 1.3, 1.05, { group: 1 }); m.limb('wood', up(-W - 2.6, TOP - 1.4), up(W + 2.6, TOP + .6), 1, 1, { group: 2 }); for (const y of [26, 48]) m.limb('coat', up(0, y), up(0, y + 2.4), 1.9, 1.9, { group: 3 });
  skull(m, rot(moved(P, [0, TOP + 2.4, -.4]), -.2, 0, .08), 1.02, 4, .8);
  m.grid('coat', 44, 48, (u, v) => { const a = TAU * (t - v * .6) + u * 1.1, b = v * v; return up((u * 2 - 1) * W + Math.sin(TAU * t - v * 1.8) * 3.2 * b, TOP - 2 - v * L + (u - .5) * 1.6, 2 + Math.sin(a) * 3.4 * (.1 + v)); }, { group: 10, frag: (u, v) => {
    const x = u * 2 - 1, n = Math.abs((u * 4 + .2) % 1 - .5) * 2, tail = [.98, .72, .9, .62, .98][Math.min(4, Math.floor(u * 4 + .2))] - .16 * n; if (v > tail || Math.hypot((x + .62) * 1.1, (v - .52) * 2.4) < .17 || Math.hypot(x - .72, (v - .3) * 2.6) < .12) return { cut: true };
    if (v < .045) return { mat: 'dead', tone: -.1 }; if (palm(x / .74, (.4 - v) / .3)) return { mat: 'dead', tone: .16 }; return { tone: (Math.sin(TAU * (t - v * .6) + u * 1.1) > .4 ? .16 : 0) - Math.max(0, v - .6) * .5 }; } });
  for (const [x, z, r] of [[-5, 2, 3.6], [4.6, 1, 4], [0, 5, 3.8], [-2, -4, 3.4], [6, 5, 2.4]] as const) m.ball('soil', frame([x, .2, z]), [r * 1.2, r * .7, r], { group: 40 + Math.round(x + 9) }); return m;
}

// ================================================================ an explosion of bone
/** Splinters that fly outward and up in a hard star. Nothing in it is round but the light at the start. */
function shards(f: number, big: boolean): Fx {
  const R = big ? 62 : 44, S0 = R * 2 + 24, H = Math.round(R * 1.24) + 44, im = new Img(S0, H), ox = S0 / 2, oy = Math.round(R * .62) + 30, n = big ? 17 : 13, from = [0, .3, .56, .8][f], to = [.62, .9, 1.02, 1.06][f], lift = [10, 13, 9, 3][f] * (big ? 1.3 : 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < S0; x++) { const X = x + .5 - ox; /* the light under it */ const Y0 = (y + .5 - oy) / .62, r0 = Math.hypot(X, Y0) / R; if (f === 0 && r0 < .4) im.hex(x, y, r0 < .26 ? '#eafff2' : '#9fe8c4'); else if (f === 1 && r0 < .34 && r0 > .2) im.hex(x, y, '#4fae8c'); }
  for (let i = 0; i < n; i++) { const a = (i + .32 * Math.sin(i * 5.3)) / n * TAU, q = noise(i * 2.3, big ? 3 : 1, 12), L0 = from * (.86 + .28 * q), L1 = to * (.72 + .42 * q), w = (big ? 4.6 : 3.7) * (.7 + .6 * noise(i, 7, 3)) * [1, 1, .8, .5][f], dx = Math.sin(a), dz = Math.cos(a), hi = lift * (.6 + .8 * noise(i, 4, 9));
    const A = [ox + dx * R * L0, oy + dz * R * L0 * .62 - hi * (1 - L0 * .4)], B = [ox + dx * R * L1, oy + dz * R * L1 * .62 - hi], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / l, uy = (B[1] - A[1]) / l; const bone = i % 4 !== 3;
    for (let y = Math.floor(Math.min(A[1], B[1]) - w - 2); y <= Math.max(A[1], B[1]) + w + 2; y++) for (let x = Math.floor(Math.min(A[0], B[0]) - w - 2); x <= Math.max(A[0], B[0]) + w + 2; x++) { if (x < 0 || y < 0 || x >= S0 || y >= H) continue; const px = x + .5 - A[0], py = y + .5 - A[1], u = (px * ux + py * uy) / l, c = -px * uy + py * ux, W = w * (u < .3 ? .4 + u * 2 : (1 - u) / .7) ; if (u < -.03 || u > 1.03 || Math.abs(c) > W + 1) continue; const edge = Math.abs(c) > W; if (edge && im.a(x, y)) continue; im.hex(x, y, edge ? '#0a1112' : bone ? (c * (ux > 0 ? 1 : -1) < -W * .1 ? '#eef0dc' : '#8d947f') : (c * (ux > 0 ? 1 : -1) < 0 ? '#eafff2' : '#4fae8c')); } }
  return { col: im, ox, oy };
}

/** Everything of his on the effects sheet. The first index is a direction or a kind, the second a frame. */
export function sheet(add2: Add) {
  const acts = POSES.slice(0, MAN.walk.n + MAN.hit.n + 1), climbs = POSES.slice(MAN.rise.at);
  for (const look of seq(LOOKS)) {
    add2('man_' + look, 10, seq(FACES).map(d => acts.map(p => shoot(above(man(p, look)), d))));
    add2('man_rise_' + look, 10, CLIMB.map(d => climbs.map(p => shoot(above(man(p, look)), d))));
    add2('man_fall_' + look, 12, [seq(4).map(f => shoot(heapOf(look, f), 0, 110))]);
  }
  add2('man_eyes', 1, seq(FACES).map(d => acts.map(p => gleam(p, d)))); add2('man_eyes_rise', 1, CLIMB.map(d => climbs.map(p => gleam(p, d))));
  add2('man_cut', 24, seq(FACES).map(d => seq(2).map(f => cut(d, f))));
  add2('giant', 8, GIANT.faces.map(d => [...seq(GIANT.walk.n).map(f => tread(f / GIANT.walk.n)), ...seq(GIANT.hit.n).map(slam)].map(p => shoot(giant(p), d, 260, GT)))); add2('giant_rise', 8, [seq(4).map(f => shoot(made(f), 1, 260, GT)), seq(4).map(f => shoot(unmade(f), 1, 260, GT))]);
  add2('grave_flag', 8, [seq(6).map(f => shoot(standard(f / 6), 0, 180))]); add2('bone_burst', 20, [false, true].map(big => seq(4).map(f => shards(f, big))));
  add2('grave_stone', 1, [[1.3, .5, .2].map(h => shoot(stone(h), 0, 150))]);
  add2('grave_earth', 1, [false, true].flatMap(big => [false, true].map(front => seq(3).map(f => shoot(earth(big, front, f), 0)))));
  add2('grave_body', 1, [seq(3).map(k => shoot(remains(k), 0))]); add2('grave_rot', 1, [[drawn(ROT, { a: '#9fe8c4', b: '#4fae8c', k: '#07100f' }, 2, 6)]]); add2('grave_wisp', 11, [seq(WISP.length).map(wisp)]);
}
void clamp;
