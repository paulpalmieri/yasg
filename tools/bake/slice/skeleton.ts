/** The Exhumed. This is the common swordsman. The hooded archer keeps its
 * own silhouette, even though the bones underneath have the same lengths. */
import { type Frame, type V3, TAU, at, aim, frame, mad, moved, rot, sub, mix } from '../math.ts';
import { Model } from '../mesh.ts';
import { solve, type Joints, type Pose } from '../rig.ts';
import { SKD, styleA } from '../styleA.ts';
import type { Style } from '../raster.ts';

const { bone, steel, rust, rag, iron } = styleA.mats;
export const skeletonStyle: Style = {
  ...styleA,
  floor: true,
  ao: .45,
  shadow: .46,
  lineDepth: 2.7,
  rim: { ...styleA.rim!, amt: .34 },
  mats: {
    ...styleA.mats,
    ivory: { ...bone, ramp: ['#30232a', '#564140', '#85705c', '#b29b77', '#d7c79b', '#f2e7c4'], gain: 1, bias: .041 },
    rib: { ...bone, ramp: ['#443033', '#705343', '#a78965', '#ccb88c', '#e5d7af'], gain: .78, bias: .013, weight: 1.2, edge: 0 },
    joint: { ...bone, gain: .94, bias: .06, edge: 0 },
    hollow: { ramp: ['#0c090f', '#1d1118', '#352126'], weight: 2 },
    plate: {
      ...steel,
      ramp: ['#14121b', '#292735', '#43414c', '#655f62', '#938376', '#b29d7e'],
      gain: .96,
      bias: -.03,
      spec: .18,
      edge: 0,
    },
    binding: { ...rust, gain: .98, bias: .06, weight: 1.4 },
    scale: { ...iron, ramp: ['#2b1d22', '#4d2d27', '#623824', '#894524', '#aa6440'], bias: .04 },
    worn: { ...steel, ramp: ['#8c7460', '#b89c72', '#d2c19a', '#eadcb8'], bias: .03, weight: 2.1 },
    shroud: { ...rag, ramp: ['#17141e', '#2a2533', '#463b47', '#63535a', '#8c776e'], bias: .01 },
  },
};

function skull(m: Model, H: Frame, p: Pose) {
  // Flatten the temples, then step in sharply below the cheekbones. Keep the
  // dome continuous so it catches one broad patch of moonlight from behind.
  m.loft(
    'ivory',
    H,
    [
      { y: .2, rx: 2.45, rz: 1.68, z: 2.62 },
      { y: 1.6, rx: 2.78, rz: 2.1, z: 2.29 },
      { y: 2.6, rx: 4.26, rz: 4.42, z: -.02 },
      { y: 3.8, rx: 4.19, rz: 4.65, z: -.38 },
      { y: 5.2, rx: 4.78, rz: 5.21, z: -.48 },
      { y: 7.07, rx: 4.64, rz: 5, z: -.7 },
      { y: 8.53, rx: 3.65, rz: 4, z: -.89 },
      { y: 9.46, rx: 2, rz: 2.15, z: -1.02 },
      { y: 9.63, rx: .65, rz: .82, z: -1.1 },
    ],
    {
      group: 30,
      seg: 18,
      frag: (u, v) => {
        if (v > .56 && v < .83 && Math.abs(u - .342 + (Math.round(v * 13) % 2) * .019) < .014) return { tone: -.49 };
        if (v < .21 && v > .09 && Math.abs(u - .25) < .15 && Math.cos(88 * u) > .3) return { tone: -.36 };
      },
    }
  );
  // The hinges stay at the base of the skull as the lower teeth drop.
  const mandible = rot(moved(H, [0, .87, .04]), .085 + p.x.jaw * .46);
  m.ball('hollow', moved(H, [0, -.26, 2.51]), [2.26, 1.18, 1.53], { group: 30 });
  m.tube(
    'ivory',
    [
      [-2.95, .4, .12],
      [-2.34, -1.3, 2.1],
      [-1.32, -1.61, 3.8],
      [1.35, -1.61, 3.8],
      [2.5, -1.25, 2.1],
      [2.96, .4, .12],
    ].map((q) => at(mandible, q as V3)),
    (t) => .65 + Math.sin(t * Math.PI) * .22,
    { group: 30 }
  );
  for (const s of [-1, 1]) {
    const eye = rot(moved(H, [s * 2.08, 3.97, 3.87]), 0, s * .38, s * .12);
    m.ball('hollow', eye, [1.84, 1.82, 1.03], { group: 30 });
    m.limb('ivory', at(eye, [-1.5 * s, 1.22, .55]), at(eye, [1.3 * s, 1.48, .08]), .62, .78, { group: 30 });
    m.limb('ivory', at(eye, [.18 * s, -1.68, .22]), at(eye, [1.67 * s, -1.08, -.32]), .72, .62, { group: 30 });
    if (!p.x.dead) {
      const pupil = at(eye, [-.18 * s, -.14, 1.08]);
      m.mark(
        pupil,
        '#170f17',
        0,
        [
          [0, -1],
          [s, -1],
          [s, 0],
          [-s, 0],
          [0, 1],
          [s, 1],
        ],
        1.54
      );
      m.mark(pupil, p.x.hot ? '#ffca64' : '#ff8b38', .94, undefined, 1.54);
    }
  }
  if (!p.x.dead) {
    m.mark(at(H, [0, 2.16, 4.83]), '#271619', 0, undefined, 1.18);
    m.mark(
      at(H, [0, .46, 4.42]),
      '#d5bc8e',
      0,
      [
        [-1, 0],
        [1, 0],
      ],
      .95
    );
  }
  m.plate(
    'hollow',
    moved(H, [0, 2.16, 4.52]),
    [
      [0, 1.2],
      [-.89, -.62],
      [.89, -.62],
    ],
    .24,
    { group: 30 }
  );
}

function ribs(m: Model, { chest: C, pelvis: P, head: H, sh }: Joints) {
  const pos = (x: number, y: number, z: number) => at(C, [x, y, z]);
  const lumbar = at(P, [0, 0, -.7]);
  m.limb('joint', lumbar, pos(0, 10, -1.66), 1.28, 1.18, { group: 20 });
  m.limb('joint', pos(0, 9, -.35), at(H, [0, 3, -.44]), 1.3, 1.51, { group: 20 });
  for (const y of [-1.4, .48, 2.35, 4.2, 6.1, 8, 9.95])
    m.ball('ivory', moved(C, [0, y, -2.16 - Math.sin((y - 1) * .31) * 1.47]), [1.15, .82, 1.2], { group: 20 });
  m.ball('void', moved(C, [0, 5.75, .12]), [4.46, 4.92, 3.86], { group: 20 });
  // Three crescents per side. The bottom pair breaks short of the breastbone.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 8.76 - 3.34 * i,
        w = 5.74 - Math.abs(1 - i) * .56,
        d = 4.58 - i * .12;
      const path = Array.from({ length: 10 }, (_, k) => {
        const t = k / 9,
          a = t * (Math.PI - (i === 2 ? .41 : 0));
        return pos(s * w * Math.sin(a), y + 1.23 - 1.18 * t - 1.29 * Math.sin(a), -d * Math.cos(a));
      });
      m.tube('rib', path, (t) => .62 - .09 * t, { group: 20, seg: 7 });
    }
    m.limb('ivory', sh[s > 0 ? 0 : 1], pos(.64 * s, 9.6, 3.5), 1.22, .87, { group: 20 });
    m.plate(
      'joint',
      rot(moved(C, [3.64 * s, 8.35, -2.78]), 0, -s * .55),
      [
        [-2, 1.4],
        [2, 1.8],
        [1.5 * s, -2.9],
      ],
      .72,
      { group: 20, ridge: true }
    );
  }
  m.limb('rib', pos(0, 9.8, 4.14), pos(0, 5.15, 4.53), .8, .53, { group: 20 });
}

function shroud(m: Model, { pelvis: P, p, knee }: Joints) {
  m.loft(
    'joint',
    P,
    [
      { y: -1.9, rx: 2.55, rz: 2.1 },
      { y: 1.75, rx: 4.84, rz: 3.26 },
      { y: 2.81, rx: 4.28, rz: 2.65 },
    ],
    { group: 21 }
  );
  const high = Math.max(knee[0][2], knee[1][2], 1) - P.o[2],
    low = Math.min(knee[0][2], knee[1][2], 0) - P.o[2];
  m.grid(
    'shroud',
    28,
    8,
    (u, v) => {
      const a = TAU * u,
        side = Math.cos(a),
        k = Math.sin(a),
        fly = v * v * p.sway;
      const r = 4.87 + v * (1.72 + .66 * Math.cos(7 * a + .25 * Math.sin(TAU * p.ph - 4 * v)));
      return at(P, [r * side + fly * .52, 1.26 - 9.78 * v + .61 * side + fly, k * r * .74 + (k > 0 ? high : low) * v * .78 - fly * 1.52]);
    },
    {
      group: 21,
      wrap: true,
      frag: (u, v) => {
        const gap = Math.min(1, Math.abs(u - .34) * 17, Math.abs(u - .12) * 21, Math.abs(u - .77) * 15);
        const hem = .64 + .19 * Math.cos(TAU * (u * 3 + .4)) + .15 * Math.sin(TAU * (u * 7 - .17)) - .36 * (1 - gap);
        if (v > hem) return { cut: true };
        if (u < .19 || u > .91) return { tone: -.14 };
      },
    }
  );
  const belt = rot(moved(P, [0, 1.21, 0]), 0, 0, -.12);
  m.loft(
    'leather',
    belt,
    [
      { y: -1.28, rx: 5.34, rz: 4.25 },
      { y: 1.06, rx: 5.06, rz: 3.84 },
    ],
    { group: 21 }
  );
  m.plate(
    'binding',
    moved(belt, [-1, 0, 4.12]),
    [
      [-1.57, -1.42],
      [1.57, -1.42],
      [1.57, 1.42],
      [-1.57, 1.42],
    ],
    .55,
    { group: 21, ridge: true }
  );
  // A single tail streams off the unarmoured hip. Kept short so the far
  // ankle is visible through the stride.
  m.grid(
    'shroud',
    6,
    7,
    (u, v) => {
      const q = 2 * u - 1,
        r = TAU * p.ph - 3 * v;
      return at(P, [
        4.17 + 2.56 * v + q * 1.5 + .86 * v * Math.sin(r),
        1.36 - 13.32 * v + p.sway * v * v,
        1.66 - .82 * q + q * q * .6 - 4.9 * v - 2.2 * v * p.sway + Math.sin(r),
      ]);
    },
    { group: 21, frag: (u, v) => (v > .78 + .22 * u - .14 * Math.max(0, 1 - 7 * Math.abs(u - .54)) ? { cut: true } : { tone: .073 }) }
  );
}

function limbs(m: Model, J: Joints) {
  for (const i of [0, 1]) {
    const s = i ? -1 : 1,
      thigh = { group: 10 + i },
      shin = { group: 12 + i },
      arm = { group: 14 + i },
      wrist = { group: 16 + i };
    const h = J.hip[i],
      k = J.knee[i],
      a = J.foot[i],
      f = J.toe[i],
      sh = J.sh[i],
      e = J.el[i],
      g = J.ha[i];
    m.limb('ivory', h, k, 1.38, 1.28, { ...thigh, mid: .78 });
    m.ball('joint', frame(k), [1.82, 1.49, 1.63], thigh);
    m.limb('ivory', k, a, 1.36, .97, { ...shin, mid: .82 });
    m.limb('joint', mix(k, a, .06), mad(mix(k, a, .89), [s, 0, 0], 1.17), .71, .55, shin);
    m.ball('ivory', f, [1.32, 1.24, 1.22], shin);
    m.limb('joint', at(f, [0, -.84, -1.15]), at(f, [0, -1.08, 2.76]), 1.25, 1.12, shin);
    for (const j of [-1, 0, 1]) m.limb('ivory', at(f, [j * .73, -1, 1.47]), at(f, [j * 1.16, -1.36, 3.94 - j * s * .43]), .64, .6, shin);
    m.ball('ivory', frame(sh), 2.02, arm);
    m.limb('ivory', sh, e, 1.36, 1.22, { ...arm, mid: .76 });
    m.ball('joint', frame(e), 1.57, arm);
    m.limb('ivory', e, g, 1.22, 1.03, { ...wrist, mid: .8 });
    const fore = aim(e, sub(g, e));
    m.limb('joint', at(fore, [1.02, 1.2, -.37]), at(fore, [.91, 7.3, .04]), .67, .61, wrist);
    if (i) {
      m.limb('leather', mix(e, g, .5), mix(e, g, .81), 1.63, 1.42, wrist);
      m.limb('binding', mix(e, g, .49), mix(e, g, .51), 1.68, 1.69, { ...wrist, squash: .81 });
      m.ball('ivory', frame(g), [1.95, 1.87, 1.86], wrist);
    } else {
      const palm = rot(frame(g), .18, -.15, -.4);
      m.ball('ivory', palm, [1.25, 1.74, 1.76], wrist);
      for (const j of [-1, 0, 1])
        m.tube(
          'ivory',
          [
            [.36, .1, j],
            [.27, -1.63, j * 1.49],
            [-.96, -2.72 + j * j * .5, j * 1.34],
          ].map((q) => at(palm, q as V3)),
          (t) => .64 - t * .21,
          { ...wrist, seg: 5 }
        );
      m.limb('joint', at(palm, [-.5, .4, .28]), at(palm, [-2.08, -.54, -.27]), .71, .54, wrist);
    }
  }
  const cap = rot(moved(J.chest, [-6.58, 9.22, 0]), 0, 0, .49);
  m.loft(
    'plate',
    cap,
    [
      { y: -2, rx: 3.8, rz: 4.1 },
      { y: -1.24, rx: 4.13, rz: 4.24 },
      { y: .08, rx: 3.97, rz: 4.18 },
      { y: 2.24, rx: 3.35, rz: 3.48 },
      { y: 3.13, rx: 1.83, rz: 2.35 },
      { y: 3.37, rx: .86, rz: 1.11 },
    ],
    { group: 15, seg: 12, frag: (u, v) => (v > .21 && v < .32 ? { mat: 'binding' } : undefined) }
  );
  m.ball('binding', moved(cap, [-1.31, .75, 3.84]), .86, { group: 15 });
  m.limb('scale', at(cap, [-3.9, .54, -.74]), at(cap, [-3.13, 2.4, -.54]), .38, .22, { group: 15 });
  if (!J.p.x.dead) m.mark(at(cap, [-1.27, .87, 4.14]), '#d5af74', .05, undefined, .62);
  m.tube(
    'binding',
    [-1.6, -.83, 0, .83, 1.6].map((t) => at(cap, [-4.17 * Math.cos(t), -.79, 4.24 * Math.sin(t)])),
    () => .42,
    { group: 15, seg: 5 }
  );
}

function sword(m: Model, { p, ha }: Joints) {
  const f = aim(ha[1], p.wdir, p.wup),
    pt = (x: number, y: number, z = 0) => at(f, [x, y, z]);
  const group = 40;
  m.limb('leather', pt(0, -5), pt(0, 3.6), .86, .94, { group });
  m.ball('binding', moved(f, [0, -5.7, 0]), 1.58, { group });
  m.tube('binding', [pt(-4.75, 2.46), pt(-3.3, 3.6), pt(2.74, 3.6), pt(4.35, 4.82)], (t) => .72 + .42 * Math.sin(Math.PI * t), { group });
  const shape = [
    [3.44, 1.92, 0],
    [6.76, 2.16, 0],
    [14.4, 2.12, .06],
    [18.65, 2.43, -.15],
    [23.25, .04, 1.64],
  ];
  for (const s of [-1, 1])
    m.grid(
      'scale',
      2,
      4,
      (u, v) => {
        const [y, w, off] = shape[Math.round(v * 4)];
        return pt(w * (2 * u - 1) + off, y, u === .5 ? s * 1.12 : 0);
      },
      {
        group,
        flat: true,
        frag: (u, v) => {
          const nick = Math.max(0, 1 - 10 * Math.abs(v - .54)) * .38 + Math.max(0, 1 - 22 * Math.abs(v - .73)) * .18;
          if (u < nick) return { cut: true };
          if (u < nick + .236 || v > .904) return { mat: 'worn' };
          if (u > .8 && v < .81) return { mat: 'iron' };
          return { tone: u > .53 ? -.14 : .04 };
        },
      }
    );
}

export function skeletonBuild(p: Pose) {
  const m = new Model(),
    J = solve(SKD, p);
  limbs(m, J);
  ribs(m, J);
  shroud(m, J);
  skull(m, J.head, p);
  sword(m, J);
  if (p.x.dead) m.shatter(p.x.dead, 11, .58);
  return m;
}
