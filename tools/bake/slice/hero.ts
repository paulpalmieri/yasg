import { type V3, TAU, norm, clamp, lerp, mad, smooth, reach } from '../math.ts';
import { type Pose, az, rest, solve } from '../rig.ts';
import { HD } from '../styleA.ts';

type Motion = { n: number; fps: number; pose(t: number): Pose };
const pose = () => rest(HD);
const frame = (t: number, n: number) => Math.min(n - 1, Math.round(t*n));

// Asymmetric breath. The point takes a beat longer to rise than the shoulders.
// The weight stays on the back foot until the first cut.
function idle(t: number) {
  const p = pose(), a = TAU*t, inhale = Math.sin(a) - .16*Math.cos(a*2);
  const trail = Math.sin(a - .8), guard = Math.cos(a - .3);
  p.root = [0, -1.68 + .54*inhale, -.2];
  p.fL = [5.15, 0, 3.92]; p.fR = [-5.62, 0, -3.76];
  p.pyaw = -.12; p.twist = -.21; p.roll = .044;
  p.lean = .082 - .014*inhale; p.hy = -p.pyaw - p.twist*.35; p.hp = -.027 + .018*trail; p.hr = -p.roll*.5;
  p.hR = [-11.56, 27 + .58*trail, 3.94 + .38*guard];
  p.hL = [9.56, 27.4 + .52*inhale, 6.46 - .35*trail];
  p.eR = [-1, -.2, -.55]; p.eL = [1, -.54, -.75];
  p.wdir = az(-30 + guard*.55, -44 - .76*trail); p.wup = [1, 0, .23];
  p.cape = .18 + .035*trail; p.wave = .094; p.ph = t; p.x.wind = .16 + .09*Math.sin(a - 1.6);
  return p;
}

// Ankle reach, heel lift, boot pitch, pelvis height. Planted feet travel
// four pixels per drawing, exactly the distance advanced by the view.
// The second foot repeats half a cycle later. Lift the heel around the toe
// before bringing the knee through. The planted leg always bears the weight.
const WALK = [
  [7.6, .18, -.094, -2.05], [3.6, 0, 0, -2.61],
  [-.4, 0, 0, -1.68], [-4.4, 0, 0, -1.34],
  [-8.4, .94, .19, -2.05], [-8.15, 3.28, .54, -2.61],
  [-2.46, 3.84, .34, -1.68], [4.32, 2.46, -.09, -1.34],
];
const STRIDE = [
  [10, .25, -.13, -2.65], [6, 0, 0, -3.84],
  [2, 0, 0, -3.42], [-2, 0, 0, -2.49],
  [-6, .14, .025, -1.88], [-10, 1.42, .28, -1.97],
  [-12.85, 3.76, .64, -2.65], [-12.38, 6.69, .98, -3.84],
  [-7.3, 7.65, .94, -3.42], [-.36, 6.8, .57, -2.49],
  [6.8, 4.93, .12, -1.88], [11.46, 2.2, -.2, -1.97],
];
const CARRY = [
  [8.4, .19, -.1, -2.35], [2.4, 0, 0, -3.1], [-3.6, 0, 0, -1.7],
  [-9.6, 1.66, .33, -2.35], [-5.6, 5.84, .86, -3.1], [5.8, 3.1, -.08, -1.7],
];
function travel(t: number, cycle: number[][]) {
  const p = pose(), n = cycle.length, i = frame(t, n), loaded = cycle === CARRY, run = cycle === STRIDE;
  const [lz, ly, lp, bob] = cycle[i], [rz, ry, rp] = cycle[(i + n/2) % n];
  const a = TAU*t, turn = Math.cos(a - .24), plant = Math.sin(a + .15);
  const w = loaded ? 3.95 : run ? 3.13 : 3.64;
  p.fL = [w, ly, lz]; p.fR = [-w, ry, rz]; p.pL = lp; p.pR = rp;
  p.root = [plant*(run ? .73 : 1.04), bob, 0];
  p.pyaw = -turn*(run ? .18 : .12); p.twist = turn*(loaded ? .19 : run ? .37 : .27) - (loaded ? 0 : .12);
  p.lean = loaded ? -.09 : run ? .253 + .019*Math.sin(a*2 - .45) : .137 + .012*Math.sin(a*2);
  p.roll = -.041*plant; p.hr = -.5*p.roll; p.hp = loaded ? -.14 : run ? -.128 : -.072;
  p.hy = -p.pyaw - p.twist*.35 + .024*turn;
  if (loaded) {
    p.x.slab = 1;
    overhead(p, 116 - 1.4*Math.sin(2*a), 50 + bob*.48, 3.85);
  } else {
    // The free hand swings past the hip. The sword arm counterbalances it,
    // with a smaller, later swing so the steel feels heavy.
    const swing = Math.cos(a - .36), lag = Math.cos(a - .72);
    p.hL = [9.45 + .65*plant, (run ? 31 : 28.5) + .52*bob - (run ? 2.8 : 1.37)*swing + 2.45*swing*swing,
      (run ? 7.7 : 5.4) - swing*(run ? 9.54 : 6.36)];
    p.hR = [-11.6 - .42*plant, 28.1 + .56*bob + .64*lag, (run ? -3.74 : -1.32) + (run ? 4.12 : 2.8)*swing];
    p.eL = [1, -.84, -.88]; p.eR = [-1, -.29, -.74];
    p.wdir = run ? az(-151 + 3.4*lag, -28 - 3.2*lag) : az(-139 + 4*lag, -44 - 1.42*lag);
    p.wup = [.19, 1, .12];
  }
  p.cape = (run ? .706 : loaded ? .465 : .343) + (run ? .081 : .042)*Math.sin(2*a - .97);
  p.ph = t; p.x.wind = .12 - .12*Math.cos(a - .92); p.wave = run ? .205 : .122; p.sway = run ? 1.14 : .51;
  return p;
}

// Break the long sweep from low guard to trailing sword into two poses.
// On braking play them backwards, letting the hem fall after the shoulders.
function shift(t: number) {
  const p = idle(0), off = t >= .5;
  p.root = [off ? .48 : .22, off ? -2.94 : -2.18, 0];
  p.fL = [4.85, 0, 4.65]; p.fR = [-4.7, off ? .94 : .22, -5.3];
  p.pR = off ? .18 : .04;
  p.lean = off ? .185 : .11; p.hp = -.066; p.twist = off ? .05 : -.12;
  p.hy = -p.pyaw - p.twist*.35;
  p.hR = [-11.7, off ? 28.1 : 27.68, off ? 1 : 2.93];
  p.hL = [9.56, 27.6, off ? 1.8 : 4.4];
  p.wdir = off ? az(-107, -53) : az(-63, -51);
  p.wup = off ? [.22, 1, .2] : [1, .36, .34];
  p.cape = off ? .38 : .24; p.wave = .095;
  return p;
}

function grip(p: Pose, hand: V3, dir: V3, up: V3) {
  // Constrain the two wrists together. Independent IK clamping would let
  // the lower hand slide off the pommel at the end of a wide cut.
  const [left, right] = solve(HD, p).sh, radius = (HD.upper + HD.fore)*.99;
  const offset = mad(left, dir, 5.35);
  p.hR = reach(offset, reach(right, hand, radius), radius);
  p.wdir = dir; p.wup = up; p.hL = mad(p.hR, dir, -5.35);
  p.eR = [-1, -.66, -.48]; p.eL = [1, -.6, -.48];
}
function overhead(p: Pose, elev: number, height: number, reach: number) {
  const [, y, z] = az(0, elev);
  grip(p, [-1.6, height, reach], norm([.049, y, z]), [1, 0, 0]);
}

// The first two cuts share contact frames with all three weapons (25–30%
// of the beat). At the combo exit the blade is already wound for the return.
// angle, elevation, yaw, lean, drop, step, hand height, reach, train, wind
const CUT = [
  [-73, 2, -.58, .08, -3, -1, 32, 12, .29, .41],
  [-123, 32, -1.13, -.15, -4, -2.2, 39, 12.6, .21, .64],
  [-31, 8, -.46, .22, -4.9, 1.15, 34, 16, .43, .9],
  [35, -7, .52, .39, -5.7, 3.6, 31.7, 17.4, .72, -.09],
  [99, -13, 1.09, .37, -5.45, 4.25, 30, 13.4, .96, -.95],
  [125, -2, 1.25, .26, -4.4, 3.5, 31.5, 12.5, .82, -1.35],
  [89, -12, .82, .17, -3.3, 1.7, 30, 11.6, .64, -.83],
  [17, -33, .18, .1, -2.6, .2, 28.5, 10.4, .43, -.31],
];
const BACK = [
  [127, 5, 1.15, .16, -4, 1.8, 33, 12, .69, -1.16],
  [134, -16, 1.28, .12, -5.6, -.9, 30, 12.8, .45, -.85],
  [29, -9, .36, .34, -6.1, 1.3, 28.4, 16.3, .56, -.71],
  [-38, 6, -.51, .32, -4.86, 3.3, 33.2, 16.5, .82, .04],
  [-100, 19, -1.14, .15, -3.55, 3, 36, 13.7, .96, .9],
  [-126, 28, -1.22, .04, -3.2, 2, 38.2, 12.5, .84, 1.31],
  [-91, 6, -.9, .07, -2.9, .85, 34, 12.2, .53, 1.09],
  [-57, -24, -.43, .08, -2.5, -.2, 29.7, 11, .33, .72],
];
function sweep(t: number, back: boolean) {
  const p = pose(), i = frame(t, CUT.length), sign = back ? -1 : 1;
  const [a, el, yaw, lean, drop, step, y, r, trail, wind] = (back ? BACK : CUT)[i];
  const d = az(a);
  p.root = [Math.sin(yaw)*1.25, drop, step]; p.pyaw = yaw*.34; p.twist = yaw*.66;
  p.lean = lean; p.roll = sign*(.065 - .32*lean); p.hy = -.45*yaw; p.hp = -.18;
  p.fL = [6.1, 0, 7.1]; p.fR = [-6, Math.max(0, step*.48), -6.4]; p.pR = Math.max(0, step*.13);
  grip(p, [d[0]*r, y, 3.2 + d[2]*r], az(a, el), [.08, 1, .14]);
  p.cape = trail; p.wave = .26; p.ph = t; p.x.wind = wind; p.sway = trail;
  return p;
}

// angle, grip height and reach, lean, root drop and travel, drag. Keep
// the point down through hit-stop while the cloth catches up with the body.
const SLAM = [
  [59, 38, 10, .03, -3.4, -1, .56], [99, 47, 5, -.18, -2.4, -2, .41],
  [136, 51, 1, -.32, -2.4, -2, .19], [73, 48, 13, .02, -2, .5, .22],
  [-30, 17.5, 20, .69, -8.7, 5, 1.06], [-30, 16.7, 20.7, .8, -9.2, 5.4, 1.31],
  [-29, 17.1, 20.3, .78, -8.7, 5.15, 1.03], [-31, 18.1, 19, .68, -7, 4.4, .62],
  [-40, 22.8, 14.6, .41, -4.8, 2, .34], [-44, 26.4, 10, .22, -3, .5, .25],
];
const FALL = [
  [122, 50.2, 2.55, -.22, -2, -1, .21],
  [-26, 19.8, 21, .71, -8.7, 4.85, 1.11], [-22, 17.48, 21.3, .84, -9.8, 6.25, 1.39],
  [-21, 17, 21, .82, -9.8, 5.9, .88],
  [-27, 19.86, 18.4, .6, -6.7, 3.6, .32],
  [-38, 24.7, 14, .4, -4, 1.7, .24], [-40, 26.5, 9.5, .2, -3, .15, .21],
];
const RAISE = [
  [-36, 25.6, 10, .3, -4.5, -.4, .36], [-20, 28, 13, .36, -5.6, -2, .29],
  [45, 40, 15.5, .09, -3.8, -1.7, .17],
  [122, 50.8, 3.1, -.21, -1.65, -1.1, .13], [116, 49.5, 3.6, -.14, -2, -1, .21],
];
function hew(t: number, track: number[][]) {
  const p = pose(), i = frame(t, track.length);
  const [a, h, z, lean, drop, step, trail] = track[i], k = clamp((step + 1)/6);
  p.lean = lean; p.hp = -.17 - .13*k; p.pyaw = -.08; p.twist = -.07;
  p.root = [0, drop, step]; p.fL = [5.9, 0, 6 + 5*k]; p.fR = [-6, 2.55*k, -7.3 - k];
  p.pR = .74*k; p.cape = trail; p.sway = k*1.35; p.wave = .14 + .14*k; p.ph = t;
  p.x.wind = .18 + .29*Math.cos(t*TAU - 1);
  // The Long Silence broadens through the lift, then sheds the weight
  // on the last frames of recovery, back into the common guard.
  if (track === RAISE) p.x.slab = [0, .48, .85, 1, 1][i];
  if (track === FALL) p.x.slab = [1, 1, 1, 1, .84, .42, 0][i];
  overhead(p, a, h, z); return p;
}

function loft(t: number) {
  const p = hew(1, RAISE), b = Math.sin(t*TAU);
  p.root[1] += .56*b; p.lean -= .023*b; p.cape += .08*b; p.wave = .17; p.ph = t;
  p.x.wind = .34 + .24*Math.cos(t*TAU);
  overhead(p, 116 + .74*b, 49.5 + .52*b, 3.6);
  return p;
}

// Evensong hits on the second drawing. The free arm counterbalances the
// extended blade and comes back over the knee on the catch.
function lunge(t: number) {
  const p = pose(), i = frame(t, 7);
  const [drive, drop, step, pitch, reach, trail] = [
    [0, -6, -4.4, .14, -7, .31], [.81, -7, 5, .47, 21.8, .91],
    [1, -8, 8, .65, 26, 1.36], [1, -8.7, 8.6, .68, 26, 1.46],
    [.77, -7.6, 6, .48, 21, 1.1],
    [.39, -5.7, 3.2, .28, 14, .72], [.08, -3.1, .2, .16, 8, .38],
  ][i];
  p.root = [0, drop, step]; p.lean = pitch; p.twist = -.53 + drive*1.22;
  p.pyaw = -.12 + .45*drive; p.hp = -.17 - .17*drive; p.hy = -.54*p.twist;
  p.fL = [5.1, 0, lerp(5, 18, drive)]; p.fR = [-5, 5.2*drive, lerp(-7, -13.6, drive)];
  p.pR = .1 + drive*1.18;
  p.hR = [-11.6 + drive*8.75, i < 5 ? 31.6 : 29.5, reach];
  // Aim down the line of travel from the draw through the entire hit window.
  p.wdir = i < 5 ? [0, 0, 1] : i === 5 ? az(-8, -8) : az(-24, -31);
  p.x.moon = [.76, 1, 1, 1, 1, .62, 0][i];
  p.wup = [1, -.12, 0]; p.eR = [-1, -.4, -.6];
  p.hL = [9.5 + drive*4, 33 - 2*drive, 9.5 - drive*20]; p.eL = [1, .1, -.68];
  p.cape = trail; p.wave = .23; p.ph = t; p.x.wind = -.42*drive; p.sway = 2*drive;
  return p;
}

function dash(t: number) {
  const p = pose(), i = frame(t, 6);
  // Load, launch, stretch, pass, heel strike, settle. No extra trail painted
  // into the pose: the game takes its afterimages from these silhouettes.
  const [pitch, drop, step, lz, ly, rz, ry, sword, drag] = [
    [.51, -7, -1.7, 8, 0, -8, 0, -114, .56],
    [.92, -7.2, 1, 7, 6, -14, 2, -145, 1.06],
    [.98, -6.7, 3, 4, 9, -17, 7, -163, 1.47],
    [.85, -6, 4, 11, 6, -13, 9, -161, 1.56],
    [.66, -8, 3, 15, 0, -7, 5, -146, 1.46],
    [.38, -5.2, 1, 10, 0, -6, 1, -131, 1.02],
  ][i];
  p.root = [0, drop, step]; p.lean = pitch; p.hp = -.46*pitch; p.twist = -.51; p.pyaw = -.19;
  p.hy = .32; p.roll = -.12; p.fL = [4.1, ly, lz]; p.fR = [-4.3, ry, rz];
  p.pL = i === 4 ? -.29 : ly*.06; p.pR = .12 + .121*ry;
  p.hR = [-11.7, 24.7, -9.5]; p.eR = [-1, .25, -.6];
  p.hL = [7.6, 27 + 8*pitch, 5 + 13.2*pitch]; p.eL = [1, -.5, -.8];
  p.wdir = az(sword, -17 + 21*(drag - .55)); p.wup = [.24, 1, 0];
  p.cape = drag; p.wave = .3; p.ph = t; p.x.wind = .38; p.sway = 2.45;
  return p;
}

function cast(t: number) {
  const p = pose(), i = frame(t, 6);
  const [hand, lift, z, lean, drop, trail] = [
    [7, 32, 7, .12, -3, .31], [5, 40, 10, -.04, -4, .23],
    [11, 55, 6, -.22, -2, .46],
    [13, 57, 6, -.19, -1.7, .9], [13, 42, 17, .08, -3.5, .75],
    [10, 33, 11, .13, -2.8, .42],
  ][i];
  const k = clamp((lift - 34)/22);
  p.fL = [6, 0, 5]; p.fR = [-5.8, 0, -5]; p.root = [0, drop, 0];
  p.lean = lean; p.twist = -.36; p.pyaw = -.12; p.roll = .07 + k*.15;
  p.hy = .39; p.hp = -.15 - .39*k; p.hL = [hand, lift, z]; p.eL = [1, -.2, -.3];
  p.hR = [-11.7, 27 + k*1.5, 3.5 - 8*k]; p.wdir = az(-31 - 94*k, -42 - 8*k); p.wup = [.7, .81, .25];
  p.cape = trail; p.wave = .24; p.x.wind = .4 + .44*k; p.ph = t; p.x.open = k;
  return p;
}

function recoil(t: number, behind: boolean) {
  const p = pose(), i = frame(t, 3);
  const [dz, drop, lean, nod, hand, height, angle, elevation, trail] = (behind ? [
    [5.1, -1.5, -.09, -.61, -9, 32, -122, -9, 1.15],
    [5.8, -6, .62, .18, 8, 23.8, -72, -32, .94],
    [2.4, -4.1, .34, -.13, 7, 26.5, -46, -38, .56],
  ] : [
    [-5.2, -1.6, -.49, -.74, -5, 35, -101, 13, .05],
    [-4.3, -5.2, -.21, -.47, 1, 29, -76, -21, .29],
    [-1.4, -4.6, .21, -.04, 5, 25, -53, -37, .55],
  ])[i];
  p.root = [behind ? 1 : -1, drop, dz]; p.lean = lean; p.hp = nod; p.hr = -.19 + i*.075;
  p.twist = (behind ? -.39 : .47)*(1 - .5*i); p.roll = .1 - i*.06;
  p.fL = [6, !behind && !i ? 4 : 0, behind ? 10 : 6]; p.pL = behind || i ? 0 : -.41;
  p.fR = [-5.7, behind ? 3 - i : 0, -8]; p.pR = behind ? .97 - .32*i : 0;
  p.hR = [-17 + 2.1*i, height, hand]; p.hL = [16 - 2.4*i, height + 1, hand + 2];
  p.wdir = az(angle, elevation); p.wup = [.19, 1, .31];
  p.cape = trail; p.wave = .3; p.ph = t; p.x.wind = (behind ? -1 : 1)*(.18 + .32*i); p.sway = trail;
  return p;
}

function die(t: number) {
  const p = pose(), i = frame(t, 8);
  // Brace on the sword, lose the brace, pitch forward. The cloth settles
  // after the hands. A small roll keeps the silhouette readable from above.
  const [drop, lean, nod, yaw, hand, point, cloth] = [
    [-2, -.34, -.55, .28, 32, 0, .35], [-5, -.11, -.15, .16, 29, .12, .23],
    [-11, .18, .24, .04, 26, .19, .16], [-15.5, .34, .39, -.13, 23, .29, .28],
    [-15.6, .58, .48, -.21, 20, .52, .6],
    [-16, 1.03, .42, -.23, 12, .77, .97], [-17, 1.54, .23, -.22, 4, .97, 1.19],
    [-17.4, 1.55, .19, -.22, 3.5, 1, .73],
  ][i];
  const k = smooth(t/.32), fall = smooth((t - .38)/.36);
  p.root = [1.1*fall, drop, k*3]; p.lean = lean; p.hp = nod; p.twist = yaw; p.roll = .29*fall;
  p.fL = [5.4, k*2.7, 5 - 10*k]; p.fR = [-6, k*2.4, -4 - 5*k]; p.pL = p.pR = 1.27*k;
  p.hR = [-10.3 - point*3, hand, 7 + point*13]; p.hL = [9.7, Math.max(3, hand - 3.5), 6 + point*13];
  p.wdir = az(-18 - 51*point, -Math.min(54, Math.asin(clamp((hand - 1.5)/32))*360/TAU));
  p.wup = [.42, 1, .21]; p.cape = cloth; p.wave = .16*(1 - fall); p.ph = t;
  p.x.wind = .4 + fall*.15; p.x.down = fall; p.x.blind = i >= 4 ? 1 : 0;
  return p;
}

export const heroAnims: Record<string, Motion> = {
  idle: { n: 6, fps: 4, pose: idle },
  shift: { n: 2, fps: 25, pose: shift },
  walk: { n: WALK.length, fps: 12, pose: t => travel(t, WALK) },
  run: { n: STRIDE.length, fps: 23.5, pose: t => travel(t, STRIDE) },
  atk1: { n: CUT.length, fps: 20, pose: t => sweep(t, false) },
  atk2: { n: BACK.length, fps: 20, pose: t => sweep(t, true) },
  atk3: { n: SLAM.length, fps: 16, pose: t => hew(t, SLAM) },
  lunge: { n: 7, fps: 16, pose: lunge },
  raise: { n: RAISE.length, fps: 21, pose: t => hew(t, RAISE) },
  loft: { n: 4, fps: 5, pose: loft },
  bear: { n: CARRY.length, fps: 12, pose: t => travel(t, CARRY) },
  fell: { n: FALL.length, fps: 12, pose: t => hew(t, FALL) },
  dash: { n: 6, fps: 27, pose: dash },
  cast: { n: 6, fps: 19, pose: cast },
  hurt: { n: 3, fps: 14, pose: t => recoil(t, false) },
  lurch: { n: 3, fps: 14, pose: t => recoil(t, true) },
  die: { n: 8, fps: 9, pose: die },
};
