// The Penitent's clothes and sword. Work in the same model space as his
// joints so the folds, inlay and edges all cast shadows and take torchlight.
import { type V3, at, aim, clamp, lerp, mad, moved, rot, smooth, sub, TAU } from '../math.ts';
import type { Model } from '../mesh.ts';
import type { Joints } from '../rig.ts';

export function armour(m: Model, { chest, sh, el, ha, d }: Joints) {
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    m.limb('mail', sh[i], el[i], 2.45, 2.15, { group: 30 + i });
    const cuff = aim(el[i], sub(ha[i], el[i]));
    m.loft('steel', cuff, [
      { y: .2, rx: 2, rz: 2.1 }, { y: 1.8, rx: 2.8, rz: 2.7 },
      { y: 5.7, rx: 2.05, rz: 1.95 }, { y: 6.7, rx: 2.2, rz: 2.1 },
      { y: 7.3, rx: 1.8, rz: 1.8 },
    ], { group: 32 + i, seg: 10, frag: (_, w) => w > .62 && w < .75 ? { mat: 'leather' } : undefined });
    m.ball('steel', moved(cuff, [0, d.fore, 0]), [2.25, 2.45, 2.1], { group: 34 + i });

    // A peaked upper shell and a sliding lame over the mail. Lift the
    // outer edge when the arm goes up to bring the sword overhead.
    const lift = smooth((el[i][1] - sh[i][1] + 7) / 11);
    const shell = rot(moved(chest, [s * (d.shoulder + .7), d.spine * .6 + .8 + lift, 0]), 0, 0, s * (-.34 + lift * .52));
    m.loft('steel', shell, [
      { y: -3.7, rx: 4.1, rz: 4.2 }, { y: -2.6, rx: 4.6, rz: 4.6 },
      { y: -1.6, rx: 4.1, rz: 4.1 }, { y: -1.1, rx: 5.3, rz: 5.3 },
      { y: .2, rx: 5.25, rz: 5.2 }, { y: 2.8, rx: 3.8, rz: 4.1 },
      { y: 4.2, rx: 1.5, rz: 2, x: -s * .5 },
    ], {
      group: 36 + i, seg: 12, shape: a => 1 + .07 * Math.cos(4 * a),
      frag: (_, w) => {
        if (w >= .48 && w < .617) return { mat: 'brass', tone: .12 };
        if (w >= .32 && w < .48) return { tone: -.34 };
        if (w < .32) return { tone: -.1 };
      },
    });
  }
}

export function hood(m: Model, { head, chest }: Joints, yaw: number) {
  // The face sits well inside the opening. The crown sweeps back to a
  // point while the two cheeks fall on either side of the gorget.
  m.ball('void', moved(head, [0, 3.6, .9]), [4.1, 4.8, 4.3], { group: 40 });
  const profile = [
    // height, width, depth, centre, opening (half-angle)
    [10.6, .2, .4, -2.6, 0], [9.4, 3.3, 4.4, -.9, 0],
    [8.3, 4.5, 5, -.5, 0], [7, 4.95, 5.55, 0, .66],
    [4.5, 5.1, 5.9, .1, .82], [1.5, 5.35, 6, .1, .72],
    [-1, 5.8, 6.15, 0, .56], [-3.6, 6.5, 6.7, -.1, .34],
  ];
  m.grid('hood', 24, profile.length - 1, (u, w) => {
    const [y, rx, rz, z, gap] = profile[Math.round(w * (profile.length - 1))];
    const s = 2 * u - 1, a = s * (Math.PI - gap), edge = Math.abs(s);
    const fold = w * (.42 * Math.cos(5 * a) + .25 * Math.cos(8 * a));
    const lip = Math.pow(edge, 8);
    return at(head, [Math.sin(a) * (rx + fold), y + lip * (.8 - w * 2.3),
      z - Math.cos(a) * (rz + fold) + lip * (1.2 - w) * Math.min(1, w * 6)]);
  }, {
    group: 41, frag: (u, w) => {
      const seam = Math.min(u, 1 - u);
      if (seam < .035 && w > .2) return { tone: .12 };
      if (seam < .085 && w > .29) return { tone: -.16 };
      if (w > .78 - .13 * Math.abs(u - .5)) return { tone: -.28 };
    },
  });
  // Only put an ember in the visible side of the face. At profile the
  // far eye mustn't bleed through the side of the hood.
  const facing = head.z[2] * Math.cos(yaw) - head.z[0] * Math.sin(yaw);
  const side = head.x[2] * Math.cos(yaw) - head.x[0] * Math.sin(yaw);
  for (const s of [-1, 1]) if (facing + side * s * .6 > .38)
    m.mark(at(head, [s * 1.65, 3.45, 5.1]), '#ffdd8a', 1, undefined, 1.6);

  // A double roll of wool, dark under the hood and turned back over
  // the shoulders. The brass fastening is the high point of the tabard.
  m.loft('cape', chest, [
    { y: 14.8, rx: 4.7, rz: 4.6 }, { y: 13, rx: 6.6, rz: 5.9 },
    { y: 12, rx: 6.3, rz: 5.8 }, { y: 10.7, rx: 8.6, rz: 6.6 },
    { y: 8.8, rx: 7.3, rz: 5.8 },
  ], { group: 42, cap: false, shape: (a, t) => 1 + .07 * t * Math.cos(a * 6),
    frag: (_, w) => ({ tone: w < .25 || w > .75 ? -.15 : w > .5 ? .08 : -.05 }) });
  m.ball('brass', moved(chest, [0, 10.1, 6.5]), [1.9, 2.1, .9], { group: 43 });
}

// Heights along the torn edge, in units of cloth. The uneven tails let
// the two legs show through in succession as the weight changes sides.
const HEM = [7, 5, 5, 3, 7, 4, 2, 1, 5, 3, 2, 0, 1, 3, 3, 8, 5, 3, 1, 5, 4, 6, 8];
export function mantle(m: Model, { chest: c, p }: Joints) {
  const root = at(c, [0, 11.6, -5.5]), turn = p.pyaw + p.twist;
  const back = Math.atan2(c.y[2], c.y[1]) + .13;
  const rows = 14, len = 34, spine: V3[] = [[...root]];
  const wind = p.cape, pull = clamp(wind / 1.35);
  const beat = TAU * p.ph;
  // Follow the shoulders tightly at the collar. The bottom keeps moving
  // down the line of travel when the chest twists through a cut.
  for (let i = 1; i <= rows; i++) {
    const t = i / rows;
    const wave = Math.sin(beat - 5.6 * t) * p.wave * (.18 + 1.25 * t);
    const drag = Math.max(back * (1 - smooth((t - .17) / .35)), wind * (.48 + .74 * t) + wave);
    const a = turn * (1 - .87 * smooth(t * 1.65));
    const side = (p.x.capeSide ?? 0) * t + Math.sin(beat - 3.4 * t + 1) * p.wave * t * .6;
    const z = -Math.sin(drag);
    spine.push(mad(spine[i - 1], [side + Math.sin(a) * z, -Math.cos(drag), Math.cos(a) * z], len / rows));
  }
  m.grid('cape', 22, rows, (u, w) => {
    const s = u * 2 - 1, edge = Math.abs(s), t = smooth(w);
    const a = turn * (1 - .78 * t);
    const width = lerp(7.7, 13.2 - pull * 1.8, Math.pow(w, .7));
    const fold = Math.cos(3.35 * Math.PI * s + .38 * Math.sin(beat - 5 * w) * t);
    const ripple = Math.sin(beat - w * 6 + s * 2.8) * p.wave * t;
    const x = s * width + .75 * ripple;
    const z = edge * edge * (3.4 - 2 * t) + (fold - 1) * (.4 + w) - ripple * 2.4;
    const y = -edge * 1.6 + pull * w * (1.6 * fold + 5.2 * ripple) + c.x[1] * x * (1 - t);
    const v = spine[Math.round(w * rows)];
    return [v[0] + x * Math.cos(a) + z * Math.sin(a), Math.max(.25, v[1] + y), v[2] + z * Math.cos(a) - x * Math.sin(a)];
  }, {
    group: 50, frag: (u, w) => {
      const i = u * (HEM.length - 1), j = Math.floor(i);
      if (w * len > len - lerp(HEM[j], HEM[j + 1] ?? HEM[j], i - j)) return { cut: true };
      // The same sword inside a halo as the church standards. Flat
      // embroidery, much duller than metal, bending over the central fold.
      const x = Math.abs(u - .5) * 21, y = w * len - 12;
      if ((x < .75 && y >= -6 && y < 8) || (x < 3.9 && Math.abs(y + 1) < .7)) return { mat: 'thread' };
      if (Math.abs(x * x + y * y - 16) < 4.5 && Math.abs(y + 1) > 1.5) return { mat: 'thread', tone: -.16 };
      if (x > 8.6 && x < 9.6 && w < .78) return { tone: .085 };
      if (x >= 9.6 || w < .12) return { tone: -.18 };
      if (w > .65) return { tone: -.16 * smooth((w - .65) / .35) };
    },
  });
}

export function longsword(m: Model, { ha, p }: Joints) {
  const f = aim(ha[1], p.wdir, p.wup);
  m.limb('leather', at(f, [0, -7, 0]), at(f, [0, 3.5, 0]), 1, 1, { group: 90 });
  m.ball('brass', moved(f, [0, -7.8, 0]), [1.65, 2, 1.65], { group: 91 });
  const guard = moved(f, [0, 3.8, 0]);
  m.plate('brass', guard, [
    [-6.9, 1.8], [-6.7, -.1], [-2, -1.1], [0, -2.1], [2, -1.1],
    [6.7, -.1], [6.9, 1.8], [5, 1], [2, 1], [0, 2.4], [-2, 1], [-5, 1],
  ], 1.1, { group: 91 });
  m.ball('brass', guard, [2.05, 2.25, 1.65], { group: 91 });
  // Both bevels narrow all the way to the point. Keep the two edges
  // distinct even when the broad face of the steel turns out of the light.
  const sections = [[4.7, 2.6, 1.2], [8, 2.95, 1.35], [26.5, 2.12, .95], [35, .02, .02]];
  for (const face of [-1, 1]) m.grid('blade', 2, 3, (u, w) => {
    const [h, r, ridge] = sections[Math.round(w * 3)];
    return at(f, [(u * 2 - 1) * r, h, u === .5 ? face * ridge : 0]);
  }, { group: 92, flat: true, frag: (u, w) => {
    if (u < .14 || u > .86) return { tone: .24 };
    if (Math.abs(u - .5) < .1 && w < .55) return { tone: -.2 };
  } });
}
