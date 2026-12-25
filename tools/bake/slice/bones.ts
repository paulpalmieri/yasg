import { type V3, lerp, TAU } from '../math.ts';
import { rest, gait, keys, az } from '../rig.ts';
import { skeletonA, SKD, wraithA, wraithAAnims } from '../styleA.ts';
type A = Record<string, { n: number; fps: number; pose: (t: number) => any }>;
/** A daze has ten frames: two of being knocked silly, seven of one drunken circle, one of coming to. `hit` runs 1 to 0 over the first two, `up` is 1 on the last, `x` and `z` go round. */
export const reel = (t: number) => { const f = Math.round(t * 10), a = (f - 2) / 7 * TAU, on = f < 2 || f > 8 ? 0 : 1; return { hit: f === 0 ? 1 : f === 1 ? .45 : 0, up: f === 9 ? 1 : 0, x: on * Math.sin(a), z: on * Math.cos(a), late: on * Math.sin(a - 1.1) }; };

// The chase clock in View is scaled by the foe's speed. At 52 px/s and
// thirteen drawings per second, each planted foot travels four pixels.
// Load the side carrying the pauldron and snap the other knee through.
const step = [
  [7.6, .18, -.12, -2.05],
  [3.6, 0, 0, -2.89],
  [-.4, 0, 0, -1.61],
  [-4.4, 0, .03, -1.29],
  [-8.4, 1.18, .34, -2.32],
  [-8.3, 3.64, .69, -3.48],
  [-1.65, 4.65, .38, -2.35],
  [5.26, 2.45, -.1, -1.56],
];
function shuffle(t: number) {
  const p = rest(SKD),
    n = Math.round(t * 8) % 8,
    a = TAU * t;
  const [z, lift, pitch, load] = step[n],
    [rz, right, rpitch] = step[(n + 4) % 8];
  p.fL = [3.02, lift, z];
  p.fR = [-3.23, right, rz];
  p.pL = pitch;
  p.pR = rpitch;
  const c = Math.cos(a),
    swing = Math.cos(a - .61),
    rock = Math.sin(a - .2);
  p.root = [.85 * rock, load, 0];
  p.pyaw = -.14 * c;
  p.twist = .38 * c - .08;
  p.roll = .076 * rock - .075;
  p.lean = .34 - .065 * Math.cos(2 * a + .42) - .035 * rock;
  p.hp = -.711 - .046 * Math.cos(2 * a - .64);
  p.hr = .072 * rock;
  p.hy = -.35 * p.twist - p.pyaw;
  p.hR = [-9.1, 20.68 + 1.03 * swing, 5.31 + 2.67 * c];
  p.hL = [8.44, 28.96 - 1.13 * swing, 16.32 - 3.2 * c];
  p.eL = [1, -.72, -.3];
  p.eR = [-.91, -.33, -.63];
  p.wdir = az(-28 - 4 * swing, -9 + 4 * Math.sin(a + .3));
  p.wup = [-.93, .36, -.18];
  p.ph = t;
  p.sway = .79 + .29 * Math.sin(2 * a - .9);
  p.x.jaw = .25 + .16 * Math.sin(2 * a - .44);
  return p;
}

// Hold frame 5 high. Frame 6 must be fully extended because
// attackFrame can freeze there when a strike connects.
const slash = [
  // wrist x, y, z, blade bearing, elevation, twist, lean, hip z, drop, gape
  [-10, 22, 6, -36, -3, -.18, .27, 0, -2.14, .28],
  [-12, 25, 5, -58, 22, -.39, .19, -.7, -2.98, .33],
  [-12, 31, 2, -84, 41, -.55, .09, -1.35, -2.43, .46],
  [-10.6, 36.8, -1.7, -110, 58, -.73, -.03, -1.85, -1.96, .68],
  [-8.23, 41, -2.62, -137, 72, -.82, -.09, -2.18, -1.75, .87],
  [-7.45, 42.47, -2.86, -149, 76, -.87, -.12, -2.23, -1.76, .94],
  [-2.7, 25, 16.3, 4, -13, .37, .46, 2.38, -3.08, .96],
  [5, 20, 10, 83, -29, .83, .5, 2.47, -3.68, .56],
  [-5, 19, 10, 18, -39, .16, .34, .81, -2.59, .31],
];
function cleave(t: number) {
  const p = rest(SKD),
    f = Math.round(t * 9);
  const [x, y, z, azimuth, elevation, twist, lean, shift, depth, jaw] = slash[f];
  p.root = [.7 * twist, depth, shift];
  p.pyaw = .24 * twist;
  p.twist = twist;
  p.lean = lean;
  p.hp = -.41 - lean * .46;
  p.hy = -p.pyaw - .31 * twist;
  p.hr = -.1 * twist;
  p.roll = .12 * twist;
  p.fL = [4.25, 0, 6.12];
  p.fR = [-4.4, f === 6 ? .82 : 0, -5.51];
  p.pR = f === 6 ? .31 : 0;
  p.hR = [x, y, z];
  p.eR = [-.9, -.6, -.54];
  p.hL = [9.42 + 3 * twist, 24.2 - 5 * twist, 8.52 - 7.5 * twist];
  p.eL = [.95, -.81, -.43];
  p.wdir = az(azimuth, elevation);
  p.wup = f <= 1 ? [-.93, .36, -.18] : f === 6 ? [-.91, .56, -.1] : [-.89, .18, -.48];
  p.x.jaw = jaw;
  p.x.hot = f >= 3 && f <= 6 ? 1 : 0;
  p.ph = t;
  p.sway = shift * .35;
  return p;
}

function stagger(t: number) {
  const p = rest(SKD),
    { hit, up, x, z, late } = reel(t),
    slump = 1 - hit - .7 * up;
  p.root = [x * 2.08, -1.88 - 3.51 * slump, z * 1.52 - 3.82 * hit];
  p.lean = -.51 * hit + .42 * slump + .09 * z;
  p.roll = .19 * x;
  p.twist = .39 * hit - .22 * late;
  p.hp = -.84 * hit - .18 + .32 * slump - .27 * up;
  p.hr = .48 * late + .18 * slump;
  p.hy = .45 * hit + late * .26;
  p.fL = [4.52 + hit, hit * 3, 3 + hit * 4];
  p.fR = [-4.07, 0, -4 - hit];
  p.hR = [-9.78 - 2.53 * hit + 1.65 * x, 17.92 + 15 * hit + 2.35 * up, 4.2 + 2 * z];
  p.wdir = az(-34 + 6 * x - 16 * hit, -49 + 67 * hit + 20 * up);
  p.wup = [1, 0, 0];
  p.hL = [9.4 + hit * 3 + 1.7 * x, 17.5 + 14 * hit + 5.9 * up, 6.7 + late * 4.4];
  p.x.jaw = .86 - .6 * up + .15 * z;
  p.ph = t;
  p.sway = z * .6;
  return p;
}
export const skelAnims: A = {
  run: { n: 8, fps: 13, pose: shuffle },
  die: {
    n: 8,
    fps: 14,
    pose: (t) => {
      const p = shuffle(.125);
      p.lean = -.24;
      p.hL = [7.6, 26, 6];
      p.hR = [-6.4, 21.4, 2.6];
      p.wdir = az(-16, 29);
      p.x.dead = [.012, .18, .32, .49, .63, .76, .88, 1][Math.round(t * 8)];
      return p;
    },
  },
  atk: { n: 9, fps: 12, pose: cleave },
  daze: { n: 10, fps: 8, pose: stagger },
};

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
