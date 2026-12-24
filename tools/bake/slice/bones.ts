import { type V3, add, norm, mul, lerp, smooth, TAU } from '../math.ts';
import { rest, gait, keys, az } from '../rig.ts';
import { skeletonA, skeletonAAnims, SKD, wraithA, wraithAAnims } from '../styleA.ts';
type A = Record<string, { n: number; fps: number; pose: (t: number) => any }>;
/** A daze has ten frames: two of being knocked silly, seven of one drunken circle, one of coming to. `hit` runs 1 to 0 over the first two, `up` is 1 on the last, `x` and `z` go round. */
export const reel = (t: number) => { const f = Math.round(t * 10), a = (f - 2) / 7 * TAU, on = f < 2 || f > 8 ? 0 : 1; return { hit: f === 0 ? 1 : f === 1 ? .45 : 0, up: f === 9 ? 1 : 0, x: on * Math.sin(a), z: on * Math.cos(a), late: on * Math.sin(a - 1.1) }; };
export const skelAnims: A = { ...skeletonAAnims, atk: { n: 9, fps: 12, pose: t => { const p = rest(SKD); const [a, el, r, h, tw, le, z] = keys(t, [[0, -70, 20, 9, 25, -.3, .2, 0], [.3, -120, 62, 9, 36, -.85, -.12, -2], [.55, -128, 72, 9, 38, -.95, -.18, -3], [.64, 20, 5, 12, 27, .35, .42, 3], [.72, 95, -22, 10, 22, .85, .46, 4], [.86, 100, -28, 9, 21, .8, .38, 3], [1, -20, 0, 9, 24, 0, .25, 0]], x => x); const d = az(a, el); p.root = [0, -2, z]; p.fL = [4.6, 0, 6]; p.fR = [-4.6, 0, -5]; p.lean = le; p.twist = tw; p.pyaw = tw * .3; p.hp = -.45; p.hy = -tw * .5; p.hR = add([0, h, 2], mul(norm([d[0], .001, d[2]]), r)); p.wdir = d; p.wup = [0, 1, 0]; p.hL = [8, 24, 7 - tw * 5]; p.x.jaw = t > .3 && t < .8 ? 2 : .4; p.sway = z * .3; return p; } },
  // the skull is knocked back, then hangs. The sword's point drags on the ground and the knees knock
  daze: { n: 10, fps: 8, pose: t => { const p = rest(SKD), { hit: h, up: u, x, z, late } = reel(t), d = 1 - h - u * .6; p.root = [x * 2.6, -1.5 - d * 3.6 + Math.abs(x) * .8, z * 2 - h * 5]; p.lean = -.42 * h + d * .4 + z * .1; p.roll = x * .16; p.twist = h * .4 - late * .2; p.hp = -1.05 * h - .1 + d * .3 - u * .5; p.hr = late * .5 + d * .12; p.hy = h * .5 + late * .25;
    p.fL = [5 + h, h * 3, 3 + h * 5]; p.fR = [-4.6, 0, -4 - h * 2]; p.hR = add([-11 - h * 4, 17 + h * 13 + u * 5, 5 - h * 2], [x * 2, 0, z * 2]); p.wdir = norm([-.5 + x * .1 - h * .4, -.72 + h * 1.1 + u * .5, .42 - h * .2]); p.wup = [1, 0, 0]; p.hL = [10 + h * 5 + x * 3, 15 + h * 17, 5 - h * 2 + late * 4]; p.x.jaw = 2.2 - u * 1.6; p.sway = z; p.ph = t; return p; } } };
const bowPose = (p: any, draw: number, up = 0) => { p.twist = -.75; p.pyaw = -.35; p.hy = .75; p.hL = [3.5, 30 + up, 14.5]; p.hR = [lerp(1, -4.5, draw), 30.5 + up, lerp(12, .5, draw)] as V3; p.eR = [-1, .15, -.5]; p.eL = [1, -.4, 0]; p.x.draw = draw; return p; };
export const archerBuild = (p: any) => skeletonA(p, 'bow');
export const archerAnims: A = {
  run: { n: 8, fps: 10, pose: t => { const p = rest(SKD); gait(p, SKD, t, { stride: 6, lift: 4, bob: 1.5, lean: .2, twist: .2, width: 2.8 }); p.hp = -.45; const c = Math.cos(TAU * t); p.hL = [8, 22 + c, 8]; p.hR = [-7, 23 - c, 3]; p.x.draw = 0; return p; } },
  atk: { n: 9, fps: 12, pose: t => { const p = rest(SKD); const [dr, le] = keys(t, [[0, 0, .1], [.18, .15, .02], [.42, 1, -.06], [.56, 1, -.08], [.62, 0, .06], [1, 0, .1]], x => x); bowPose(p, dr); p.fL = [4, 0, 5.5]; p.fR = [-4.4, 0, -5]; p.root = [0, -1.8, 0]; p.lean = le; p.hp = -.4; p.x.arrow = t < .58 ? 1 : 0; return p; } },
  // the bow goes slack in his hand and his hood falls forward
  daze: { n: 10, fps: 8, pose: t => { const p = rest(SKD), { hit: h, up: u, x, z, late } = reel(t), d = 1 - h - u * .6; p.root = [x * 2.6, -1.5 - d * 3.4 + Math.abs(x) * .8, z * 2 - h * 5]; p.lean = -.4 * h + d * .42 + z * .1; p.roll = x * .16; p.twist = -.25 - h * .3 + late * .2; p.hp = -.95 * h + d * .22 - u * .4; p.hr = late * .45 - d * .1; p.hy = late * .25;
    p.fL = [4.8, 0, 4 + h * 2]; p.fR = [-5 - h, h * 3, -4 - h * 3]; p.hL = [10 + h * 4 + x * 2, 19 + h * 12 + u * 4, 8 + z * 2]; p.hR = [-10 - h * 4 + x * 3, 15 + h * 16, 4 + late * 4]; p.x.draw = 0; p.sway = z; p.ph = t; return p; } },
  die: { n: 8, fps: 14, pose: t => { const p = archerAnims.run.pose(.12); p.lean = -.2; p.x.die = t * 1.05 + .03; return p; } },
};
export const wraithBuild = wraithA;
export const wraithAnims: A = { ...wraithAAnims, atk: { n: 8, fps: 12, pose: t => ({ t: t * .6, l: keys(t, [[0, 0], [.3, -.8], [.54, -1], [.6, 1], [.74, 1.05], [1, 0]], x => x)[0] }) },
  // it loses its grip on the air: sinks, folds over itself and wavers like a flame in a draught
  daze: { n: 10, fps: 8, pose: t => { const { hit: h, up: u, x, z, late } = reel(t), d = 1 - h - u * .55; return { t: t * .8, z: { d, h, x, z, late } }; } } };
void smooth;
