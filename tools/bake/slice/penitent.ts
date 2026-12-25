/** The Penitent. Same skeleton as the first style so the Crown of Cinders tracks
 * the brow, even in a dive. All measurements here are in world pixels. */
import { type V3, TAU, at, aim, frame, moved, rot, sub, mad, norm, len, lerp, clamp, smooth } from '../math.ts';
import { Model } from '../mesh.ts';
import { solve, type Joints, type Pose } from '../rig.ts';
import { HD, styleA } from '../styleA.ts';
import type { Style } from '../raster.ts';

const { steel, gold, hood, blade, cape } = styleA.mats;
// Keep the metal edges legible on the unlit side. The lining, wool and raised
// seams use the same reds, but only the hood gets the last orange step.
export const heroStyle: Style = {
  ...styleA, floor: true, ao: .5, shadow: .48, lineDepth: 2.65,
  rim: { ...styleA.rim!, amt: .34 },
  mats: { ...styleA.mats,
    harness: { ...steel, gain: .94, bias: -.071, spec: .12, edge: 0 },
    trim: { ...gold, gain: .94, bias: -.02, weight: 1.2 },
    wool: { ...cape, gain: 1.01, bias: .006, ramp: cape.ramp.slice(0, 5) },
    fold: { ...hood, gain: .99, bias: .016 },
    welt: { ...hood, gain: .87, bias: .1, weight: 1.3 },
    silver: { ...blade, bias: -.08, gain: 1, weight: 1.6 },
    edge: { ...blade, ramp: blade.ramp.slice(1), gain: .92, bias: .09, weight: 2 },
    dusk: { ...blade, ramp: ['#33265c', '#4a3f86', '#7061b8', '#8f7fd8', '#d9ceff'], gain: .95, bias: .01 },
    moon: { ...blade, ramp: ['#8f7fd8', '#d9ceff', '#f6f1ff'], gain: .84, bias: .17, glow: .23 },
    pewter: { ...steel, ramp: ['#282633','#454652','#737685','#a4a6ad','#cfcabd'], gain: .92, bias: -.07 },
    honed: { ...blade, ramp: ['#8c8987','#b7b2a6','#f1ecdc','#fffdf2'], gain: .8, bias: .13 },
    fuller: { ...steel, gain: .72, bias: -.06, weight: 1.8 },
  },
};

function sword(m: Model, J: Joints) {
  const { p } = J, f = aim(J.ha[1], p.wdir, p.wup);
  const local = (x: number, y: number, z = 0) => at(f, [x, y, z]);
  const moon = p.x.moon ?? 0, slab = p.x.slab ?? 0;
  const length = 32 + 3.4*slab + 4.4*moon;
  const guard = slab > .5 ? 'pewter' : moon > .5 ? 'silver' : 'trim';
  m.limb(slab ? 'wool' : moon ? 'dusk' : 'leather', local(0, -8), local(0, 3.8), 1.05, 1, { group: 90 });
  m.loft(slab > .5 ? 'pewter' : 'trim', f, [
    { y: -10.6, rx: .4, rz: .4 }, { y: -8.7, rx: 1.95, rz: 1.95 },
    { y: -7.3, rx: 1.45, rz: 1.45 }, { y: -6.8, rx: 1, rz: 1 },
  ], { seg: 6, flat: true, group: 91 });
  // Swept quillons and a red stone seen from either face of the guard.
  for (const s of [-1, 1]) {
    const sweep = (1 - slab)*(.49 + .34*moon);
    m.tube(guard, [local(0, 3.6), local(3.2*s, 3.6 + .4*sweep),
      local(4.8*s, 3.6 + 1.4*sweep), local((5.85 + 1.65*slab)*s, 3.6 + 3.2*sweep)],
      t => 1.35 - .78*t*(1 - slab), { seg: 7, group: 91 });
    m.plate(moon > .5 ? 'dusk' : slab > .5 ? 'iron' : 'hood', moved(f, [0, 4.2, s*1.94]), [[-1.15, 0], [0, 1.8], [1.15, 0], [0, -1.6]], .34, { group: 91, ridge: true });
  }
  m.ball(guard, moved(f, [0, 4, 0]), [2.4, 2.6, 2], { group: 91 });
  // Width falls away along a straight centre line. Evensong has a long
  // needle point, with the last quarter tapering to a single bright pixel.
  const stations = [
    [4.4, 2.35, 1.14], [7, 2.63, 1.14], [9, 2.46, 1.08],
    [18, 2.29, .98], [26, 2.08, .9], [31, 1.43, .64], [35.4, .02, .02],
  ].map(([y, w, h]) => {
    const t = (y - 4.4)/31;
    const point = Math.min(1, (35.4 - y)/14);
    return [lerp(4.4, length, t), lerp(lerp(w, 2.05*point + .02, moon), 4.45 - .27*t, slab),
      lerp(lerp(h, .82*point + .02, moon), 1.25, slab)];
  });
  for (const s of [-1, 1]) {
    m.grid('silver', 2, stations.length - 1, (u, v) => {
      const [y, w, h] = stations[Math.round(v*(stations.length - 1))];
      return local((2*u - 1)*w, y, u === .5 ? s*h : 0);
    }, { flat: true, group: 92, frag: (u, v) => {
      const r = Math.abs(u - .5)*2;
      if (slab > .5) {
        if (v > .95) return { mat: 'iron' };
        if (u < .21 || u > .91) return { mat: 'honed' };
        return { mat: r < .19 && v > .14 && v < .89 ? 'iron' : 'pewter', tone: u < .5 ? .15 : 0 };
      }
      if (moon > .45) return { mat: u > .63 || v > .87 ? 'moon' : 'dusk', tone: u < .25 ? -.18 : .08 };
      if (r > .72 || v > .91) return { mat: 'edge' };
      if (r < .18 && v < .48 && v > .14) return { mat: 'fuller' };
      if (v < .23 && r < 1 - v*3) return { mat: 'trim' };
      return { tone: u < .5 ? .055 : -.07 };
    } });
  }
  if (slab) {
    const [y, w, h] = stations[stations.length - 1];
    m.plate('pewter', rot(moved(f, [0, y, 0]), Math.PI/2), [[-w, 0], [0, h], [w, 0], [0, -h]], .22, { group: 92 });
  }
}

function hoodAndMantle(m: Model, { chest: C, head: H, p }: Joints) {
  // A deep, pointed opening. Bring the brow up on the front seam so the
  // face still reads at the camera's 38 degree pitch.
  m.ball('void', moved(H, [0, 3.6, .48]), [3.84, 4.8, 4.2], { group: 40 });
  // Each ring is height, width, depth, offset and angle to the cheek.
  const rings = [
    [10.1, .4, .38, -2.75, 0], [9.4, 2.65, 3.52, -1.32, 0],
    [8.44, 3.7, 4.65, -.51, 0], [7.6, 4.27, 4.88, 0, .34],
    [6.36, 4.73, 4.86, .1, .62], [3.9, 4.96, 4.97, .06, .82],
    [.65, 5.26, 5.12, .26, .55], [-1.76, 5.68, 5.57, .16, .21],
    [-3.1, 6.56, 6.05, .13, 0],
  ];
  m.grid('fold', 32, rings.length - 1, (u, v) => {
    const [y, w, h, z, gap] = rings[Math.round(v*(rings.length - 1))];
    const a = (2*u - 1)*(Math.PI - gap), lip = Math.pow(Math.abs(2*u - 1), 9);
    const crease = .48*Math.sin(5*a + .8)*smooth(v*1.3);
    return at(H, [Math.sin(a)*(w + crease), y + lip*(v < .3 ? .95 : v < .46 ? 1.12 : -.38),
      z - (h + crease)*Math.cos(a) + lip*(v < .2 ? 0 : v < .31 ? 1.34 : 1.04)]);
  }, { group: 41, frag: (u, v) => {
    const e = Math.min(u, 1 - u);
    if (e < .034 && v > .19) return { mat: 'welt' };
    if (e > .12 && e < .17 && v > .35 && v < .73) return { tone: -.12 };
    if (e < .085 && v > .27 || e > .32 && e < .39 && v > .46) return { tone: -.17 };
    if (e > .47 && v > .15) return { tone: .09 };
  } });
  // Only the two pinpoints are visible in the shadow of the hood.
  if (!p.x.blind) for (const s of [-1, 1]) {
    m.mark(at(H, [s*1.52, 4.06, 4.76]), '#ffd27a', .8, undefined, 2.24);
  }
  // The collar folds over itself and fastens at the breastbone.
  m.loft('wool', C, [
    { y: 8, rx: 7.5, rz: 5.7 }, { y: 10.1, rx: 9.2, rz: 6.4 },
    { y: 11.6, rx: 8.5, rz: 6 }, { y: 12.2, rx: 7.2, rz: 5.5 },
    { y: 13.6, rx: 6.65, rz: 5.3 }, { y: 14.2, rx: 4.6, rz: 4.4 },
  ], { group: 42, shape: a => 1 + .044*Math.sin(a*7), frag: (_, v) => ({ tone: v > .36 && v < .52 ? -.17 : .04 }) });
  for (const s of [-1, 1]) {
    m.tube('fold', [at(C, [7.6*s, 11.7, 1]), at(C, [5.4*s, 10.6, 4.5]),
      at(C, [3*s, 9.35, 5.9]), at(C, [0, 8.7, 6.1])], t => 1.12 + .48*t, { group: 42 });
  }
  const pin = moved(C, [0, 8.25, 7.3]);
  m.plate('trim', pin, [[0, 1.56], [1.32, .3], [0, -1.6], [-1.32, .3]], .63, { ridge: true, group: 43 });
  m.mark(at(pin, [0, .35, 1]), '#fff0ae', .22, undefined, .7);
}

// Let the cloak keep travelling after the shoulders stop. The
// shoulders own the first row, gravity and the old heading own the hem.
function mantleTrain(m: Model, { chest: C, p }: Joints) {
  const start = at(C, [0, 11.7, -5.3]), n = 16, spine: V3[] = [start];
  const phase = p.ph*TAU, side = p.x.wind ?? 0, drag = p.cape, bury = p.x.down ?? 0;
  for (let i = 1; i <= n; i++) {
    const v = i/n, q = phase - v*4.9;
    const a = lerp(drag*(.62 + v*.6) + Math.sin(q)*p.wave*(.35 + v), .94 + .71*v, bury);
    const sway = side*v + p.wave*Math.cos(q + .2)*.55*v;
    const vec = norm([sway, -Math.cos(a), -Math.sin(a)]);
    const next = mad(spine[i - 1], vec, 35/n);
    next[1] = Math.max(.85, next[1]); spine.push(next);
  }
  m.grid('wool', 36, n, (u, v) => {
    const s = 2*u - 1, edge = Math.abs(s), h = spine[Math.round(v*n)];
    const wave = Math.sin(phase - 5.3*v + s*3.3), gust = p.wave*v;
    const width = 7.7 + 4.95*v + 2.1*bury*v;
    const fold = (Math.cos(s*10.2 + .35*wave*v) - 1)*(.72 + 1.48*v);
    const x = s*width + 2*gust*wave, wrap = edge*edge*5*(1 - v*.55);
    const yaw = (p.pyaw + p.twist)*(1 - .86*smooth(v*1.45));
    const a = drag*(.5 + .55*v), billow = fold + wrap - 1.15 + 3*gust*wave;
    return [
      h[0] + x*Math.cos(yaw) + billow*Math.sin(yaw),
      Math.max(.45, h[1] - billow*Math.sin(a) + 1.25*v*edge*edge + C.x[1]*x*(1 - v) - bury*v*22),
      h[2] - x*Math.sin(yaw) + billow*Math.cos(a)*Math.cos(yaw),
    ];
  }, { group: 50, frag: (u, v) => {
    const s = 2*u - 1, r = Math.abs(s);
    // A single heavy hem with two small tears. The broad dark colour
    // stays readable behind the legs even on the passing stride.
    const tip = .99 - .124*r*r - .052*Math.cos(11*s + .28)
      - .106*Math.max(0, 1 - Math.abs(s + .43)*11)
      - .08*Math.max(0, 1 - Math.abs(s - .71)*10) + .015*s;
    if (v > tip) return { cut: true };
    if (r > .93 || v > tip - .044) return { tone: -.14 };
    return { tone: v < .13 ? -.11 : .04 };
  } });
}

function harness(m: Model, J: Joints) {
  const { chest: C, pelvis: P, p } = J;
  for (const i of [0, 1]) {
    const s = i ? -1 : 1, knee = J.knee[i], foot = J.foot[i], toe = J.toe[i];
    m.limb('dark', J.hip[i], knee, 3.25, 2.45, { group: 10 + i });
    const leg = aim(foot, sub(knee, foot));
    m.loft('harness', leg, [
      { y: -.4, rx: 2, rz: 2.15 }, { y: 1.5, rx: 2.1, rz: 2.3 },
      { y: 2.4, rx: 1.93, rz: 2 }, { y: 7.5, rx: 2.5, rz: 2.65 },
      { y: 10.1, rx: 2.8, rz: 2.68 }, { y: 11, rx: 2.3, rz: 2.3 },
    ], { group: 12 + i, seg: 10, flat: true, frag: (_, v) => v > .34 && v < .46 ? { mat: 'dark' } : undefined });
    m.ball('steel', moved(leg, [0, 11.6, 1.1]), [2.8, 2.5, 2.15], { group: 14 + i });
    m.box('dark', moved(toe, [0, -1.56, 1.58]), [1.89, 1.04, 3.52], { group: 16 + i });
    m.ball('harness', moved(toe, [0, -.78, 3.34]), [2.16, 1.65, 2.68], { group: 16 + i });

    const sh = J.sh[i], el = J.el[i], ha = J.ha[i];
    m.limb('mail', sh, el, 2.8, 2.4, { group: 30 + i });
    m.ball('steel', frame(el), 2.56, { group: 30 + i });
    const arm = aim(ha, sub(el, ha)), L = len(sub(ha, el));
    m.loft('harness', arm, [
      { y: .9, rx: 2.15, rz: 2.05 }, { y: 2.3, rx: 2.22, rz: 2.1 },
      { y: L*.64, rx: 2.62, rz: 2.62 }, { y: L*.83, rx: 2.85, rz: 2.78 },
      { y: L*.9, rx: 2.45, rz: 2.35 },
    ], { group: 32 + i, seg: 10, flat: true, frag: (_, v) => v > .18 && v < .32 ? { mat: 'leather' } : undefined });
    m.ball('dark', arm, [2.38, 2.5, 2.3], { group: 34 + i });
    m.ball('steel', moved(arm, [s*.83, .4, .45]), [1.84, 1.75, 1.92], { group: 34 + i });
    if (!i && p.x.open > .5) {
      // Splayed gauntlet for Judgment, thumb towards the hood.
      for (const finger of [-1, 0, 1]) {
        m.limb('harness', at(arm, [finger, -1.3, 0]), at(arm, [finger*2.15, -5 + Math.abs(finger), .4]), .95, .63, { group: 34 });
      }
      m.limb('trim', ha, at(arm, [-3.35, -1.8, .2]), 1.2, .78, { group: 34 });
    }
    // Compact overlapping plates, tucked under the mantle.
    const lift = clamp((el[1] - sh[1] + 8)/15);
    const plate = rot(moved(C, [s*7.9, 11.6 + lift, 0]), 0, 0, -s*(.39 - .31*lift));
    m.ball('harness', moved(plate, [s*.35, -1.68, 0]), [4.16, 2.62, 4.2], { group: 36 + i });
    m.loft('steel', plate, [
      { y: -1.96, rx: 4.18, rz: 4.23 }, { y: -1.26, rx: 4.68, rz: 4.79 },
      { y: -.22, rx: 4.53, rz: 4.56 }, { y: 1.82, rx: 3.94, rz: 4.06 },
      { y: 3.2, rx: 2.57, rz: 2.75 }, { y: 3.69, rx: 1.32, rz: 1.35 },
    ], { group: 38 + i, seg: 12, frag: (_, v) => {
      if (v < .15) return { mat: 'dark' };
      if (v < .30) return { mat: 'trim' };
      if (v < .37) return { tone: -.19 };
    } });
  }
  m.loft('harness', C, [
    { y: -4, rx: 5.6, rz: 4.35 }, { y: -1.1, rx: 6, rz: 4.65 },
    { y: .1, rx: 5.8, rz: 4.5 }, { y: 1.2, rx: 6.26, rz: 4.88 },
    { y: 4, rx: 7.1, rz: 5.6 }, { y: 8, rx: 7.65, rz: 5.5 },
    { y: 12.5, rx: 5.5, rz: 4.4 },
  ], { group: 24, seg: 16, flat: true, shape: a => 1 + .11*Math.pow(Math.max(Math.sin(a), 0), 8),
    frag: (_, v) => v > .34 && v < .432 ? { tone: -.25 } : { tone: .08 } });
  m.loft('leather', P, [{ y: .6, rx: 6.3, rz: 5.2 }, { y: 3.65, rx: 6.08, rz: 5.05 }], { group: 22 });
  m.box('trim', moved(P, [0, 2.1, 5.32]), [1.93, 1.52, .66], { group: 23 });
  m.box('leather', moved(P, [0, 2.1, 6]), [1, .53, .3], { group: 23 });

  // Short, dark skirt over the thighs and a separate pointed front oriflamme.
  // Follow the leading knee without sticking the tail to the leg.
  const k = J.knee, lead = Math.max(k[0][2], k[1][2], 2) - P.o[2], trail = Math.min(k[0][2], k[1][2], -2) - P.o[2];
  const hip = (v: number) => ({
    y: 1 - 11.4*v, rx: 6.1 + 2.5*v, rz: lerp(4.92, (lead - trail)*.46 + 2.55, v),
    z: v*((lead + trail)*.5 - p.sway),
  });
  m.loft('dark', P, [hip(0), hip(.4), hip(.78), hip(1)], { group: 20, cap: false,
    shape: (a, v) => 1 + v*.085*Math.sin(7*a),
    frag: (_, v) => v > .82 && v < .92 ? { mat: 'mail' } : undefined });
  m.grid('wool', 8, 10, (u, v) => {
    const s = u*2 - 1, q = hip(Math.min(1, v*1.35)), fly = p.sway*v*v;
    const pos = at(P, [s*(2.76 + .45*v) + v*v*Math.sin(TAU*p.ph - v*2)*(.48 + p.sway),
      1.1 - v*15.3 + fly, q.z + q.rz + .9 - s*s*.6 - fly*1.7 + .48*Math.sin(v*5)]);
    pos[1] = Math.max(.45, pos[1]); return pos;
  }, { group: 21, frag: (u, v) => {
    const e = Math.abs(u*2 - 1), b = v + e*.19;
    if (b > 1) return { cut: true };
    if (e > .74 && b < .86) return { mat: 'trim' };
    return { tone: .16 };
  } });
}

export function heroBuild(p: Pose) {
  const m = new Model(), J = solve(HD, p);
  harness(m, J);
  mantleTrain(m, J);
  hoodAndMantle(m, J);
  sword(m, J);
  return m;
}
