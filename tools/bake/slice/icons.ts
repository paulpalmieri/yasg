// Icon drawings use a 24-unit grid. Rasterize at the requested size so the
// larger card and wardrobe cuts get real bevels and one-pixel engraving.
// Relief lights the shapes. Enamel adds coloured glass and edge reflections.
import { TALENTS, WALL } from './talents.ts';
import { enamel } from './enamel.ts';
import type { P } from '../cel.ts';
import type { Img } from '../png.ts';
import { INK, mix, Relief, type R3, disc, hoop, poly, rod } from './relief.ts';
import { BOON, PATRONS } from '../../../src/sim/data.ts';
export const IW = 24;
const TAU = Math.PI * 2;
const ST = ['#25233b', '#565876', '#a0b2cc', '#edf8fc'];
const BO = ['#5a3432', '#a97550', '#e6bc85', '#fff4cc'];
const WD = ['#341623', '#743526', '#b35c31', '#eaa45b'];
const GO = ['#6b291a', '#ba5c20', '#f5b345', '#fff1ac'];
const t3 = (r: string[], k = 0): R3 => [r[k], r[k + 1], r[k + 2]];
const pt = (s: string, soft: boolean): P[] =>
  s
    .trim()
    .split(/\s+/)
    .map(q => {
      const c = q.endsWith('!'),
        [x, y] = q.replace('!', '').split(',').map(Number);
      return (soft && !c ? [x, y] : [x, y, 1]) as P;
    });
/** The words the pictures below, and the signs of the map, are written in. */
export class Ic {
  c: Relief;
  R: string[];
  constructor(R: string[], W: number) {
    this.R = R;
    this.c = new Relief(IW, W);
  }
  /** Cut: a chiselled edge and a flat face. */
  s(r: R3 | string, p: string) {
    this.c.body(r, poly(pt(p, false), false), 'cut');
    return this;
  }
  /** Round: swells like flesh, cloth or bone. */
  r(r: R3 | string, p: string, fat = 5) {
    this.c.body(r, poly(pt(p, true), true), 'round', fat);
    return this;
  }
  o(r: R3 | string, x: number, y: number, a: number, b = a) {
    this.c.body(r, disc(x, y, a, b), 'round', 12);
    return this;
  }
  /** A coin, a lid: round, but flat on top. */
  plate(r: R3 | string, x: number, y: number, a: number, b = a) {
    this.c.body(r, disc(x, y, a, b), 'cut');
    return this;
  }
  /** A round hole. */
  hole(x: number, y: number, a: number, b = a, col = INK) {
    this.c.inlay(col, disc(x, y, a, b));
    return this;
  }
  hoop(r: R3 | string, x: number, y: number, a: number, b: number) {
    this.c.body(r, hoop(x, y, a, b), 'round');
    return this;
  }
  /** Fire, lightning and holy light: not lit, but shining on what is near. */
  g(col: string, p: string, soft = true) {
    this.c.body(col, poly(pt(p, soft), soft), 'glow');
    return this;
  }
  go(col: string, x: number, y: number, a: number, b = a) {
    this.c.body(col, disc(x, y, a, b), 'glow');
    return this;
  }
  /** Paint over whatever is there, without changing the outline. Ink digs a hole. */
  in(col: string, p: string, soft = false) {
    this.c.inlay(col, poly(pt(p, soft), soft));
    return this;
  }
  /** A thin line is engraved. From two pixels on it is a rod. */
  l(col: string, p: string, w = 1) {
    const q = pt(p, false).map(v => [v[0], v[1]] as [number, number]);
    if (w < 2) this.c.thread(col, q);
    else
      this.c.body(
        col,
        rod(
          q.map(v => [v[0] + w / 2, v[1] + w / 2] as [number, number]),
          w + 0.3,
        ),
        'round',
      );
    return this;
  }
  d(col: string, p: string) {
    for (const v of pt(p, false)) this.c.dot(col, ...this.c.at(v[0], v[1]));
    return this;
  }
  /** A straight point from (x, y), `a` turns clockwise from the top. */
  spike(col: R3 | string, x: number, y: number, a: number, r0: number, r1: number, w0: number, w1 = 0, hot = false) {
    const s = Math.sin(a),
      c = -Math.cos(a),
      q = (r: number, w: number): P => [x + s * r - c * w, y + c * r + s * w, 1];
    this.c.body(col, poly([q(r0, w0), q(r1, w1), q(r1, -w1), q(r0, -w0)], false), hot ? 'glow' : 'cut');
    return this;
  }
  /** Diagonal blade from the guard up to the right: a bright edge, a face in the light, a ridge, a face in shadow, and a long point. */
  blade(r: string[], x = 8, y = 15, n = 13, wide = 1) {
    const e = this.c,
      X = x + 0.5,
      Y = y + 0.5,
      hw = wide > 1 ? 1.95 : 1.25,
      len = n * Math.SQRT2 - 0.4,
      at = (i: number, j: number) => {
        const u = i - X,
          v = j - Y;
        return [(u - v) / Math.SQRT2, (u + v) / Math.SQRT2];
      },
      w = (t: number) => hw * Math.min(1, (len - t) / 4.2);
    const id = e.body(
        r[2],
        {
          test: (i, j) => {
            const [t, q] = at(i, j);
            return t > -1 && t < len && Math.abs(q) <= w(t) + 0.05;
          },
        },
        'flat',
      ),
      lite = mix(r[2], r[3], 0.45),
      px = Math.SQRT1_2 / e.K;
    for (let b = 0; b < e.W; b++)
      for (let a = 0; a < e.W; a++)
        if (e.tag[b * e.W + a] === id) {
          const [t, q] = at((a + 0.5) / e.K, (b + 0.5) / e.K),
            W = w(t);
          e.dot(q < -W + px * 1.05 || t > len - 1.6 ? r[3] : q < -px * 0.5 ? lite : q < px * 0.5 ? r[2] : q > W - px ? r[0] : r[1], a, b);
        }
    return this;
  }
  drop(x: number, y: number, h = 5) {
    const R = this.R;
    this.r([R[1], R[2], R[3]], `${x + 0.5},${y - 0.6}! ${x + 2.2},${y + h * 0.6} ${x + 0.5},${y + h + 0.8} ${x - 1.2},${y + h * 0.6}`);
    return this;
  }
  skull(x: number, y: number, k = 1, r = BO, eye = INK) {
    const p = local(x, y, k);
    this.r(t3(r, 1), p('-6,0 -5,-4 -2,-6 3,-6 6,-3 6,0 5,3 3,3 3,6 -3,6 -3,3 -5,3'), 4 * k);
    this.facet(r[1], p('0,-5 4,-4 6,-1 4,2 1,3 2,-2'));
    for (const s of [-1, 1]) {
      const a = local(x, y, k, s);
      this.facet(eye, a('1,-.4 5,-2 4.7,1 2,2 1,2'));
      this.facet(r[0], a('1,4 2,4 2,6 1,6'));
    }
    this.facet(INK, p('0,1 -1,3 1,3')).l(r[0], `${x - 1 * k},${y - 6 * k} ${x},${y - 4 * k}`);
    return this;
  }
  flame(x: number, y: number, h: number, w: number, lean = 0, cols = [this.R[1], this.R[2], this.R[3], this.R[4]]) {
    // The foot, the curl, then a separate white tongue folding back into it.
    const p = (path: string) =>
      path
        .split(' ')
        .map(v => {
          const [a, b] = v.split(',').map(Number);
          return `${x + (a * w) / 10 + (b * lean) / 20},${y - (b * h) / 20}`;
        })
        .join(' ');
    this.g(cols[0], p('-7,0 -10,6 -9,14 -6,9 -4,15 0,20 0,15 5,11 8,15 10,6 7,0'), false);
    this.g(cols[1], p('-6,0 -9,9 -5,6 0,16 6,9 8,11 7,4 4,0'), false);
    if (h > 5) this.g(cols[2], p('-4,0 -6,6 -2,4 1,11 5,5 4,1'), false);
    if (h > 9) this.g(cols[3], p('-3,0 -1,4 0,2 2,7 3,2 2,0'), false);
    return this;
  }
  bolt(p: string, w = 2, C = [this.R[2], this.R[3], this.R[4]]) {
    const q = pt(p, false).map(v => [v[0] + 0.5, v[1] + 0.5] as [number, number]);
    this.c.body(C[0], rod(q, w + 1.1), 'glow');
    this.c.body(C[1], rod(q, w + 0.1), 'glow');
    if (w > 1) this.c.body(C[2], rod(q, w * 0.5), 'glow');
    else
      this.c.thread(
        C[2],
        q.map(v => [v[0] - 0.5, v[1] - 0.5] as [number, number]),
        true,
      );
    return this;
  }
  /** Flat enamel laid between metal edges. Unlike an inlay it can overhang. */
  facet(col: string, p: string) {
    this.c.body(col, poly(pt(p, false), false), 'flat');
    return this;
  }
  star(x: number, y: number, h: number, col = '#fff6cd', w = h * 0.7) {
    const p = (a: number, b: number) => `${x + a},${y + b}`;
    this.g(col, [p(0, -h), p(0.8, -0.8), p(w, 0), p(0.8, 0.8), p(0, h), p(-0.8, 0.8), p(-w, 0), p(-0.8, -0.8)].join(' '), false);
    return this;
  }
  /** The centre of a cut stone is darker than the facets that turn into the light. */
  gem(x: number, y: number, w: number, h: number, r: string[]) {
    const p = (a: number, b: number) => `${x + w * a},${y + h * b}`;
    const a = p(0, -1),
      b = p(1, 0),
      c = p(0, 1),
      d = p(-1, 0),
      e = p(-0.18, 0.24);
    return this.facet(r[1], `${a} ${b} ${c} ${d}`)
      .facet(r[3], `${d} ${a} ${e}`)
      .facet(r[2], `${a} ${b} ${e}`)
      .facet(r[0], `${e} ${b} ${c}`);
  }
  /** A pointed hood. The deep face is cut into the lit folds. */
  cowl(r: string[], eyes: string, x = 12, y = 1, k = 1) {
    const p = local(x, y, k);
    this.s(t3(r), p('0,0 -5,3 -9,14 -7,17 -11,21 -3,19 0,22 9,20 7,15 9,13 6,4'));
    this.facet(r[2], p('-9,14 -4,4 0,1 4,5 0,4 -5,10 -6,14'));
    this.facet(INK, p('0,5 4,9 6,16 1,20 -4,16 -6,12'));
    this.facet(r[1], p('5,10 9,14 6,14 8,19'));
    this.facet(r[3], p('-8,15 -3,16 0,21 -4,19'));
    this.g(eyes, p('-4,11 -1,12 -1,14 -4,13'), false).g(eyes, p('4,11 1,12 1,14 4,13'), false);
    return this;
  }
  /** Three vanes with a dark slit at each joint. */
  wing(x: number, y: number, k: number, dir: number, r: string[]) {
    const p = local(x, y, k, dir);
    for (let j = 2; j >= 0; j--) {
      const tip = 10 - j * 1.4,
        top = -11 + j * 5,
        y0 = j * 2.8 - 2;
      this.s(t3(r), p(`0,${y0} ${tip},${top} ${tip - 1},${top + 4} 2,${y0 + 4} 0,${y0 + 3}`));
      this.facet(r[3], p(`0,${y0} ${tip},${top} ${tip - 1},${top + 2} 1,${y0 + 1}`));
    }
    return this;
  }
}
const local =
  (x: number, y: number, scale: number, dir = 1) =>
  (path: string) =>
    path
      .split(' ')
      .map(v => {
        const [a, b] = v.split(',').map(Number);
        return `${x + dir * a * scale},${y + b * scale}`;
      })
      .join(' ');
const ruby = ['#610f2b', '#ac1434', '#f63e45', '#ffb875'];
const dusk = ['#151326', '#35335f', '#786abc', '#cec3ff'];
const frost = ['#10415a', '#118990', '#60e5e8', '#f4ffff'];
const sea = ['#0d2b3d', '#1b6661', '#54b981', '#cef7ac'];
const blade = (q: Ic, r: string[], gem: string[], metal = GO) => {
  q.s(t3(WD), '1,21 7,14 10,17 4,23').blade(r, 8, 15, 14, 2);
  q.l(r[0], '10,15 16,9').l(r[3], '11,12 20,3');
  q.s(t3(metal), '2,9 6,10 7,13 11,17 14,18 15,22 10,20 3,13');
  q.gem(7.8, 16, 3, 3, gem).gem(2.8, 21.3, 2.4, 2.3, metal);
  return q;
};
// A helm in profile with a swept back crest. The trailing light is the path
// of a dash. A heavy still boot would be hard to tell from the armour.
const rush = (q: Ic, r: string[], trim: string[]) => {
  q.facet(r[1], '0,8 12,7 14,13 2,13 7,11').facet(r[2], '0,15 13,14 11,17 3,18 6,16');
  q.s(t3(r), '1,2 8,3 14,2 19,6 14,9 10,6 6,6');
  q.s(t3(trim), '7,12 10,7 15,5 20,7 22,12 20,13 22,19 15,22 9,21 12,18');
  q.facet(INK, '11,12 23,11 21,15 17,14 14,16').g(r[3], '14,13 22,12 18,14', false);
  q.facet(trim[1], '11,12 14,8 13,17 17,21 10,20 12,18');
  q.l(trim[3], '10,11 20,10').d(INK, '18,17 20,16 18,19 20,18');
  return q;
};
/** A wrought nail from its head down to its point. */
const nail = (q: Ic, x: number, y: number, X: number, Y: number, k = 1) => {
  const l = Math.hypot(X - x, Y - y),
    a = (X - x) / l,
    b = (Y - y) / l,
    p = (u: number, w: number) => `${x + a * u - b * w},${y + b * u + a * w}`;
  q.s(t3(GO), `${p(1, -1.7 * k)} ${p(1, 1.7 * k)} ${p(l * 0.7, 1.1 * k)} ${p(l, 0)} ${p(l * 0.7, -1.1 * k)}`)
    .l(GO[3], `${p(3, 0)} ${p(l * 0.8, 0)}`)
    .s(
      t3(GO, 1),
      `${p(-1.6 * k, 2.2 * k)} ${p(-0.4 * k, 4 * k)} ${p(1.5 * k, 3.6 * k)} ${p(1.9 * k, 0)} ${p(1.5 * k, -3.6 * k)} ${p(-0.4 * k, -4 * k)} ${p(-1.6 * k, -2.2 * k)}`,
    );
  return q;
};
// The brass corners and striped spine tie the closed librams together.
const binding = (q: Ic, r: string[]) => {
  q.s(t3(BO, 1), '3,3 19,2 22,5 22,22 4,22').l(BO[0], '5,20 20,20');
  q.s(t3(r), '2,1 20,1 20,19 2,19').facet(r[0], '6,3 18,3 18,17 6,17').l(r[2], '4,2 4,17');
  for (const y of [2, 16]) q.l(GO[2], `2,${y} 5,${y}`).l(GO[2], `16,${y} 19,${y}`);
  q.s(t3(GO), '18,8 22,8 22,12 18,12');
};
const D: Record<string, (q: Ic, R: string[]) => void> = {
  // ---- Saint Cinder
  em_strike: (q, R) => {
    q.g(R[1], '2,16 1,6 6,10 6,3 10,7 15,1 14,6 23,2 21,13 15,19 6,21', false);
    q.g(R[2], '3,14 4,10 7,12 8,6 11,9 17,4 15,11 21,7 18,14 8,20', false);
    q.g(R[3], '5,14 9,10 9,13 15,7 12,15 19,12 9,19', false);
    blade(q, [R[0], R[2], R[4], '#ffffff'], ruby).d(R[4], '2,4 11,3 19,16');
  },
  em_dash: (q, R) => {
    q.flame(7, 21, 15, 6, -5).flame(16, 19, 18, 6, -6);
    q.g(R[2], '2,23 8,17 20,12 22,14 16,20', false);
    q.facet('#3a1420', '3,22 9,17 16,15 20,13 23,14 16,19 11,19');
    q.g(R[4], '3,21 9,15 18,12 23,12 15,15 10,16', false).d(R[3], '4,4 8,7 19,5 18,20');
  },
  em_cast: (q, R) => {
    q.go(R[1], 12, 18, 11, 4).hole(12, 18, 9, 3).flame(12, 19, 19, 8, 1);
    for (const dir of [-1, 1]) {
      q.s(t3(WD), local(12, 18, 1, dir)('-10,-3 10,1 9,4 -10,0'));
      q.o(t3(WD, 1), 12 + dir * 9, 20, 1.8, 2).d(R[4], dir > 0 ? '19,8 21,5 18,14' : '3,11 7,5 5,2');
    }
  },
  em_wrath: (q, R) => {
    q.flame(12, 22, 22, 11, -2).cowl(['#270e19', '#801426', '#ea4323', '#ffaf33'], R[4], 12, 6, 0.8);
    q.g(R[3], '0,14 6,18 4,12 11,22 5,22', false).g(R[2], '12,23 21,14 20,19 24,15 20,22', false);
  },
  em_kindle: (q, R) => {
    q.flame(12, 15, 15, 7, 3).s(t3(ST), '1,12 23,12 17,18 7,18').s(t3(GO), '10,18 14,18 18,22 6,22');
    q.l(GO[2], '2,12 21,12').gem(12, 15, 3, 4, ruby).d(R[4], '5,4 3,9 20,7 17,3');
  },
  em_wild: (q, R) => {
    q.g(R[1], '1,21 1,7 5,15 8,4 9,11 17,0 15,9 23,3 20,14 24,12 17,22', false);
    q.g(R[2], '1,22 4,12 7,17 15,5 12,15 21,8 18,17 22,15 15,22', false);
    q.g(R[3], '2,23 8,14 8,18 16,11 13,19 18,16 14,22', false);
    q.g(R[4], '5,22 10,17 10,20 14,17 11,22', false).d(R[3], '4,6 6,2 12,3 19,3 21,17');
  },
  em_back: (q, R) => {
    for (let j = 0; j < 12; j++) q.spike(R[(j % 2) + 1], 10, 14, (j * TAU) / 12 + 0.27, 2, j % 2 ? 7 : 10, 3, 0, true);
    q.go(R[3], 10, 14, 4.5).star(10, 14, 7, R[4], 8);
    q.s(t3(ST, 1), '10,14 13,7 19,1 23,5 17,11').facet(ST[0], '10,14 21,3 23,5 17,11');
    q.s(t3(GO), '15,0 18,0 24,6 24,9');
  },
  em_fever: (q, R) => {
    q.flame(12, 15, 15, 9, 1).r(t3(ruby), '12,11! 16,7 21,9 20,15 12,22! 4,15 3,9 8,7', 5);
    q.l(R[4], '2,13 8,13 11,10 13,17 15,13 21,13').l(R[3], '9,13 11,11 13,18');
  },
  em_L: (q, R) => {
    q.flame(12, 15, 15, 7, 0);
    for (const s of [-1, 1]) q.flame(12 + s * 8, 14, 10, 3, s).s(t3(GO), local(12, 0, 1, s)('0,13 4,10 6,15 11,9 9,20 0,22'));
    q.s(t3(GO, 1), '3,17 12,19 21,17 21,20 12,23 3,20').gem(12, 15, 4, 7, GO).gem(12, 16, 2.3, 4, ruby);
    q.d(ruby[2], '5,18 18,18').star(12, 8, 4);
  },
  // ---- The Judge
  st_strike: (q, R) => {
    q.bolt('2,3 10,6 7,9 15,13 13,17 21,20', 1);
    blade(q, [R[0], R[1], R[3], R[4]], dusk, ST);
    q.g(R[4], '13,3 9,10 13,10 8,16 16,8 12,8', false).d(R[2], '4,8 16,17 22,13');
  },
  st_dash: (q, R) => {
    q.g(R[1], '0,6 11,2 23,11 9,21 2,21 12,12', false);
    q.g(R[2], '3,6 13,4 22,11 9,20 17,11', false);
    q.g(R[1], '0,12 9,9 15,12 0,21 6,14', false);
    q.facet(R[0], '9,2 17,2 12,8 19,10 2,23 7,14 0,14');
    q.g(R[4], '10,2 15,2 9,10 16,10 2,22 8,12 3,12', false);
    q.l(R[2], '1,5 5,5').l(R[3], '1,8 3,8').d(R[3], '16,19 21,14');
  },
  st_cast: (q, R) => {
    // A single bolt striking a ring on the ground.
    q.go(R[1], 12, 18, 11, 5).go(R[3], 12, 18, 10, 4).hole(12, 18, 8, 3);
    q.g(R[1], '12,1 21,1 14,8 20,8 9,20 11,12 5,12', false)
      .g(R[3], '13,1 19,1 12,9 18,9 10,19 13,11 7,11', false)
      .g(R[4], '15,1 18,1 11,9 17,9 10,18 14,10 8,10', false);
    q.star(10, 18, 3, R[4], 7).l(R[3], '3,12 6,15').l(R[2], '20,11 18,14');
  },
  st_wrath: (q, R) => {
    for (const [x, y, r] of [
      [6, 10, 5],
      [17, 9, 5],
      [11, 7, 6],
    ])
      q.o(t3(R), x, y, r);
    q.facet(R[0], '2,11 9,10 12,7 20,8 22,11 17,14 11,12 6,14');
    q.g(R[2], '9,10 16,9 12,14 18,13 7,24 10,17 5,17', false).g(R[4], '10,10 14,10 10,15 16,14 8,22 12,16 7,16', false);
    q.d(R[3], '2,16 4,19 20,15 17,19 18,21');
  },
  st_prec: (q, R) => {
    for (const s of [-1, 1]) q.wing(12 + s * 3, 12, 0.85, s, ST);
    q.s(t3(BO, 1), '1,12 8,6 16,6 23,12 16,18 8,18').o(t3(R), 12, 12, 5.4).hole(12, 12, 2.8);
    q.star(10, 10, 2.6, R[4]).gem(12, 3, 2, 3, GO).gem(12, 21, 2, 3, GO);
    q.l(INK, '2,12 7,7 15,7 21,12');
  },
  st_exec: (q, R) => {
    // A diagonal executioner's blade, with just enough room for both sockets.
    q.skull(11, 15, 1.22, [ST[0], R[2], R[3], R[4]]);
    q.facet('#111630', '2,6 22,1 22,6 2,14')
      .s(t3(ST, 1), '2,4 22,1 21,5 2,12')
      .facet(R[1], '3,5 19,3 4,10')
      .l(R[4], '2,11 20,5')
      .l(GO[2], '1,3 19,0')
      .star(17, 7, 3.8)
      .d(ruby[2], '3,13 5,15 19,9');
  },
  st_static: (q, R) => {
    q.o(t3(R), 12, 12, 7).hole(12, 12, 5.2, 5.2, '#141334');
    for (let i = 0; i < 5; i++) {
      const p = (r: number, a: number) => `${12 + Math.sin((i * TAU) / 5 + a) * r},${12 - Math.cos((i * TAU) / 5 + a) * r}`;
      q.bolt([p(11, 0.5), p(8, 0.1), p(5, 0.5), p(1, 0)].join(' '), 1);
    }
    q.star(12, 12, 5, R[4], 5);
  },
  st_cond: (q, R) => {
    q.bolt('1,5 7,9 3,10 10,13 12,15 20,9 16,8 22,4', 1.5);
    q.s(t3(ST, 1), '12,1 15,6 14,17 10,17 9,6')
      .facet(R[1], '12,1 15,7 14,17 12,17')
      .s(t3(GO), '5,14 12,16 19,14 18,18 14,19 13,23 11,23 10,19 6,18')
      .g(R[4], '12,0 13,8 12,16 11,8', false)
      .gem(12, 17, 2, 3, dusk)
      .star(12, 7, 5, R[4], 7)
      .d(R[3], '4,3 2,12 17,4 20,14');
  },
  st_L: (q, R) => {
    q.hoop(t3(GO), 12, 11, 8, 9.5);
    for (const s of [-1, 1]) {
      const p = local(12, 0, 1, s);
      q.s(t3(R, 1), p('6,6 10,6 9,18 7,14')).s(t3(GO), p('4,5 11,4 11,7 6,8'));
    }
    q.s(t3(ST, 1), '9,5 15,5 15,16 12,23 9,16').facet(R[1], '12,6 15,6 15,16 12,23');
    q.s(t3(GO, 1), '5,4 12,6 19,4 17,8 12,10 7,8').gem(12, 5, 3, 5, dusk).star(12, 16, 5, R[4], 4);
  },
  // ---- Sister Rime
  fr_strike: (q, R) => {
    q.g(R[1], '4,15 6,7 9,11 11,3 13,7 22,1 20,12 16,11 17,17 8,18', false);
    blade(q, frost, frost, ST);
    q.gem(5, 6, 2, 4, frost).gem(18, 16, 2, 5, frost).star(17, 5, 3, R[4]).d(R[3], '2,9 11,3 22,16');
  },
  fr_dash: (q, R) => {
    q.facet(R[0], '0,7 21,7 12,16 0,15 6,11');
    q.facet(R[2], '1,6 20,7 10,10 3,9 8,8').facet(R[2], '0,13 14,12 7,15');
    q.s(t3(ST), '2,21 12,15 22,12 18,19 10,22');
    for (const [x, y, w, h] of [
      [6, 18, 3, 5],
      [13, 14, 4, 8],
      [19, 10, 4, 9],
    ])
      q.gem(x, y, w, h, frost);
    q.star(14, 8, 3).d(R[3], '3,3 11,4 20,20');
  },
  fr_cast: (q, R) => {
    q.s(t3(frost), '1,8 7,1 18,2 23,9 20,21 8,23 2,17').facet(R[0], '5,8 13,3 20,7 20,16 13,21 5,17');
    q.skull(12, 12, 1.16, [R[0], R[1], R[2], R[3]]);
    q.facet(R[3], '2,8 7,1 17,2 8,4 5,8 3,16').facet(R[2], '21,6 23,13 17,21 13,22');
    q.l(R[3], '5,17 10,12 7,18 12,22').star(18, 6, 3.6, R[4]);
  },
  fr_wrath: (q, R) => {
    q.hoop(t3(frost), 12, 12, 7, 8);
    for (let j = 0; j < 6; j++) {
      const a = (j * TAU) / 6,
        p = (l: number, w: number) => `${12 + l * Math.sin(a) + w * Math.cos(a)},${12 - l * Math.cos(a) + w * Math.sin(a)}`;
      q.spike(R[2], 12, 12, a, 1, 12, 2.2, 0.5, true);
      for (const s of [-1, 1]) q.g(R[3], [p(5, 0), p(8, 3 * s), p(8, 1.7 * s), p(7, 0)].join(' '), false);
    }
    q.gem(12, 12, 5, 6, frost).star(12, 12, 4, R[4]);
  },
  fr_shat: (q, R) => {
    for (const [x, y, w, h] of [
      [5, 6, 4, 4],
      [14, 5, 4, 5],
      [20, 12, 3, 5],
      [16, 20, 3, 3],
      [5, 16, 4, 6],
    ])
      q.gem(x, y, w, h, frost);
    q.g(R[4], '3,13 9,10 8,6 12,10 21,5 15,12 18,15 13,14 9,22 10,14', false);
    q.d(R[2], '3,21 8,2 21,20 20,3');
  },
  fr_brit: (q, R) => {
    q.o(t3(frost), 12, 12, 10).facet(R[0], '3,8 9,10 11,2 12,9 19,3 15,10 22,14 15,13 17,21 11,15 4,21 9,13');
    q.l(R[4], '3,21 12,11 10,7 18,1').l(R[3], '12,11 17,12 23,6').l(R[2], '9,14 13,17 12,22');
    q.gem(3, 5, 2.5, 4, frost).gem(21, 18, 2.4, 4, frost);
  },
  fr_still: (q, R) => {
    q.s(t3(frost), '5,4 19,4 17,9 13,12 18,17 19,21 5,21 6,17 11,12 7,9');
    q.facet(R[0], '7,5 17,5 12,11').facet(R[3], '9,7 15,7 12,11').facet(R[3], '6,20 12,15 18,20');
    for (const y of [1, 20]) q.s(t3(ST, 1), `3,${y} 21,${y} 19,${y + 3} 5,${y + 3}`);
    q.gem(4, 11, 3, 6, frost).gem(20, 13, 3, 6, frost).star(12, 12, 3, R[4]);
  },
  fr_armor: (q, R) => {
    q.s(t3(ST, 1), '1,3 12,1 23,3 21,14 12,23 3,14');
    q.facet(R[0], '3,5 12,3 21,5 19,13 12,20 5,13').facet(R[1], '4,6 12,3 12,20 6,13');
    q.gem(12, 12, 4, 10, frost).gem(6, 9, 2, 5, frost).gem(18, 9, 2, 5, frost);
    q.l(R[4], '4,5 11,3 20,5').star(12, 9, 4);
  },
  fr_L: (q, R) => {
    // Black ice at the heart of a six-point corona.
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      q.spike(t3(frost), 12, 12, a + 0.52, 5, 10, 3)
        .spike(R[2], 12, 12, a, 6, 12, 3, 0.6, true)
        .spike(R[4], 12, 12, a, 8, 12, 1, 0.3, true);
    }
    q.hoop(t3(frost, 1), 12, 12, 5, 8)
      .go('#0d172c', 12, 12, 5.6)
      .facet('#234161', '8,12 11,7 16,10 12,10 9,15')
      .g(R[3], '8,13 9,9 13,7 16,8 11,9', false)
      .star(13, 13, 3.6, R[4]);
  },
  // ---- The Red Martyr
  bl_strike: (q, R) => {
    for (const s of [0, 4, 8]) q.g(R[2], `${s},2 ${s + 5},4 ${s + 15},18 ${s + 9},14`, false);
    blade(q, [R[0], R[2], R[4], '#fff7eb'], ruby, ST);
    q.drop(14, 15, 6).drop(19, 10, 5).d(R[4], '14,18 19,13');
  },
  bl_dash: (q, R) => {
    q.facet(R[1], '1,7 11,9 20,4 15,12 6,15 0,14 7,12');
    q.g(R[2], '0,19 8,16 15,10 23,2 20,13 15,18 6,22', false);
    q.g(R[3], '1,19 11,15 22,5 16,15 8,18', false).l(R[4], '7,17 14,14 20,8');
    q.drop(7, 2, 6).drop(18, 16, 6).d(R[3], '3,11 12,5 20,17');
  },
  bl_cast: (q, R) => {
    q.r(t3(BO, 1), '6,23! 5,16 2,10 4,9 8,13! 7,4 9,3 11,11! 12,1 14,2 14,11! 16,3 18,4 17,12! 20,6 22,7 19,17 16,23!', 5);
    q.l(BO[0], '8,13 10,16 9,19').l(BO[0], '17,13 15,16 16,18');
    q.r(t3(ruby), '13,8! 16,14 15,17 12,18 10,16 10,13').l(R[2], '12,17 13,22').d(R[4], '11,14 12,13');
  },
  bl_wrath: (q, R) => {
    q.hoop(t3(GO), 12, 10, 8.6, 9.7).go(R[2], 12, 10, 8).go('#230d21', 14, 8, 6.5);
    q.star(15, 7, 4, R[4]).drop(11, 16, 7).drop(5, 14, 5).drop(17, 13, 6);
    q.l(R[3], '5,9 6,14 10,16').d(R[4], '11,20 4,17 17,17');
  },
  bl_leech: (q, R) => {
    q.facet(INK, '2,7 12,4 22,7 20,16 12,20 4,16');
    q.s(t3(BO, 1), '4,8 9,7 7,16').s(t3(BO, 1), '15,7 20,8 17,16');
    q.r(t3(ruby), '1,10! 6,3 12,5! 17,3 23,10! 13,8 9,8');
    q.r(t3(ruby), '2,14! 7,17 18,17 22,14! 17,20 7,20');
    q.drop(6, 13, 9).l(R[3], '15,6 18,6 20,8');
  },
  bl_open: (q, R) => {
    q.s(t3(ST), '3,6 9,1 15,1 22,7 20,16 14,22 6,20 2,13');
    q.facet(R[1], '2,20 7,10 17,5 22,2 16,14 9,17').facet(INK, '4,18 11,10 19,6 14,13');
    q.l(R[3], '4,18 8,10 18,5').l(R[2], '9,17 17,13 20,6').drop(14, 13, 9);
    q.l(BO[2], '6,10 9,14').l(BO[2], '12,6 15,10');
  },
  bl_pen: (q, R) => {
    // Three lashes with iron barbs.
    for (const [x, y, u] of [
      [4, 3, 7],
      [11, 1, 14],
      [18, 3, 20],
    ]) {
      q.l(WD[1], `9,14 ${x},9 ${x - 1},${y + 2} ${u},${y}`, 2)
        .l(GO[1], `9,14 ${x},9 ${x - 1},${y + 2} ${u},${y}`)
        .s(t3(ST, 1), `${u - 3},${y + 1} ${u},${y - 1} ${u + 2},${y + 5} ${u - 1},${y + 3}`);
    }
    q.s(t3(WD, 1), '1,21 9,11 13,14 5,23')
      .l(GO[2], '6,10 13,16', 2)
      .gem(9, 14, 2, 3, ruby)
      .drop(16, 12, 7)
      .drop(21, 8, 4)
      .d(R[4], '16,16 21,10');
  },
  bl_vit: (q, R) => {
    q.s(t3(ruby), '8,9 6,2 9,1 12,8 14,3 20,3 20,5 16,6 14,12');
    q.r(t3(ruby), '4,9 8,5 15,7 20,10 18,21 15,23 5,17', 6);
    q.facet(R[0], '5,8 11,11 14,7 19,10 15,9 12,13 16,21 10,14 6,15 9,12');
    q.l(R[3], '5,8 10,12 14,20').l(R[4], '8,7 9,8').l(R[3], '14,10 16,7 20,6');
    q.g(R[3], '22,8 23,14 18,19 21,14', false).l(R[3], '2,11 3,16 9,21').d(R[4], '15,12 16,11 9,3');
  },
  bl_L: (q, R) => {
    q.s(t3(GO), '2,10 22,10 19,15 14,17 14,19 20,22 4,22 10,19 10,17 5,15');
    q.s(t3(GO, 1), '1,9 23,9 22,12 2,12').go(R[2], 12, 10, 9, 1.6).gem(12, 14, 3, 4, ruby);
    q.drop(11, 1, 9).star(11, 6, 3, R[4]);
    for (const s of [-1, 1]) q.l(GO[2], `${12 + s * 6},6 ${12 + s * 9},2`).l(R[3], `${12 + s * 9},10 ${12 + s * 9},16`);
  },
  // ---- Old Sexton
  gr_strike: (q, R) => {
    q.flame(15, 16, 16, 8, 1).skull(16, 8, 1.07, [R[0], R[1], R[2], R[3]]);
    blade(q, BO, sea, sea).g(R[3], '10,18 13,16 18,16 12,20 9,23', false);
  },
  gr_dash: (q, R) => {
    q.s(t3(R), '2,4 12,1 22,4 21,14 12,23 3,14').facet('#121520', '3,6 12,2 21,6 18,15 12,21 6,15');
    q.s(t3(BO), '10,3 14,3 12,22');
    for (const s of [-1, 1]) {
      const p = local(12, 0, 1, s);
      q.s(t3(BO, 1), p('0,5 6,4 9,7 8,11 6,7 0,8'));
      q.s(t3(BO, 1), p('0,10 5,8 8,12 6,15 5,11 1,13'));
      q.s(t3(BO, 1), p('0,15 5,13 6,16 4,18 4,16 0,19'));
    }
    q.gem(12, 10, 3, 5, sea).star(12, 10, 2.6, R[4]);
  },
  gr_cast: (q, R) => {
    q.hoop(t3(R), 12, 12, 9, 10);
    for (const s of [-1, 1]) q.skull(12 + s * 6, 16, 0.9, [BO[0], BO[0], BO[1], BO[2]]);
    q.skull(12, 8, 1.14).d(R[3], '8,8 15,8 3,16 9,16 14,16 20,16');
  },
  gr_wrath: (q, R) => {
    q.s(t3(ST), '12,17 12,5 16,2 20,3 22,6 21,19').l(INK, '16,5 17,13').l(INK, '14,8 19,7');
    q.go(R[1], 12, 19, 11, 4).go('#101619', 12, 19, 9, 2);
    q.s(t3(R, 1), '5,20 6,15 3,13 1,8 3,8 6,11 4,5 6,4 9,10 9,2 11,2 12,10 15,6 16,8 14,14 10,16 11,21');
    q.l(R[1], '6,11 8,14 8,19').d(R[3], '2,5 19,16 15,21 5,1');
  },
  gr_rest: (q, R) => {
    q.g(R[1], '2,23 5,17 3,9 9,3 18,2 22,7 20,16 17,13 15,21 12,16 8,22 7,19', false);
    q.cowl([R[0], R[1], R[2], R[3]], R[4], 12, 1, 0.93).l(R[3], '4,6 8,3 12,1 10,5');
  },
  gr_choir: (q, R) => {
    for (const s of [-1, 1]) {
      q.wing(12 + s * 3, 13, 0.88, s, BO);
      q.l(R[2], `${12 + s * 7},16 ${12 + s * 10},14 ${12 + s * 10},19`).o(t3(R, 1), 12 + s * 9, 20, 1.7, 1.3);
    }
    q.hoop(t3(GO), 12, 6, 3, 4.3).skull(12, 12, 0.96).hole(12, 16, 1.6, 2.3);
    q.d(R[3], '9,12 14,12');
  },
  gr_reap: (q, R) => {
    q.s(t3(WD, 1), '7,23 15,1 19,2 10,23').s(t3(BO, 1), '1,13 3,7 9,2 18,3 22,8 14,6 8,7');
    q.facet(R[2], '1,13 4,7 10,4 17,4 20,7 12,6 8,8');
    q.s(t3(ST), '14,2 18,2 17,8 13,7').gem(16, 5, 2, 3, sea);
    q.l(R[2], '19,8 18,14 20,17').drop(18, 15, 6).d(R[4], '18,19');
  },
  gr_thorn: (q, R) => {
    // The guard is a trio of spirits. The larger one is set in front.
    q.s(t3(sea), '1,4 12,1 23,4 21,15 12,23 3,15').facet('#0c171c', '3,6 12,3 21,6 19,14 12,21 5,14');
    for (const [x, y, k] of [
      [6, 4, 0.46],
      [18, 4, 0.46],
      [12, 7, 0.62],
    ]) {
      const p = local(x, y, k);
      q.facet(R[2], p('0,0 6,4 10,16 5,14 0,21 -9,14 -5,4'))
        .facet(R[3], p('-8,12 -5,4 0,0 5,5 0,4'))
        .facet(INK, p('0,5 7,12 0,20 -7,12'))
        .g(R[4], p('-4,10 4,10 0,14'), false);
    }
    q.l(R[2], '1,4 11,1 21,4').d(R[4], '1,4 11,1 21,4 8,19 14,19');
  },
  gr_L: (q, R) => {
    q.go(R[1], 16, 8, 7).go(R[3], 16, 8, 5);
    q.cowl([R[0], R[0], R[1], R[2]], R[4], 9, 3, 0.72);
    q.l(WD[2], '16,5 19,21', 2).s(t3(GO), '14,5 17,1 21,5 20,11 15,11').go(R[4], 17.5, 7, 1.7, 2.5);
    q.s(t3(WD, 1), '1,12 7,17 16,17 23,12 19,20 13,22 6,20');
    q.l(BO[2], '2,14 6,17 16,17 21,14').l(R[1], '2,22 8,22 13,21 21,22');
  },
  // ---- two patrons at once
  d_plasma: (q, R) => {
    q.flame(12, 21, 21, 10, -2);
    q.facet('#272568', '13,1 22,0 15,9 20,9 5,23 10,14 5,14');
    q.g('#86a4ff', '15,1 21,1 12,10 18,10 5,23 12,13 7,13', false);
    q.g('#fffaff', '16,1 19,1 11,11 16,11 8,20 13,12 9,12', false).d(R[4], '3,4 5,8 20,17');
  },
  d_steam: (q, R) => {
    q.flame(10, 21, 20, 9, -3).gem(16, 13, 6, 10, frost).gem(21, 6, 2, 4, frost);
    q.facet(frost[0], '11,10 16,5 13,13 19,11 12,20');
    q.star(12, 13, 9, R[4], 6).d(R[3], '3,7 5,3').d(frost[2], '18,2 21,20');
  },
  d_pact: (q, R) => {
    q.s(t3(WD, 1), '8,1 16,1 21,7 17,22 7,22 3,7').facet(WD[0], '9,3 15,3 19,8 16,20 8,20 5,8');
    q.skull(12, 9, 0.84, sea).s(t3(ruby), '3,12 12,16 21,12 17,19 7,19');
    q.l(R[3], '4,13 12,17 19,13').gem(12, 18, 3, 5, ruby);
  },
  d_super: (q, R) => {
    q.gem(6, 14, 5, 8, frost).gem(14, 12, 7, 12, frost).gem(19, 15, 4, 7, frost);
    q.facet('#100f2b', '14,2 19,10 15,22 7,19 9,8');
    q.g(R[2], '18,1 8,12 14,12 6,22 18,10 12,10', false).l(R[4], '17,1 10,11 16,11 9,19');
    q.d(frost[3], '4,11 20,13 7,6');
  },
  d_boil: (q, R) => {
    const B = PATRONS.martyr.ramp;
    q.flame(6, 22, 10, 5, -4)
      .flame(18, 22, 10, 5, 4)
      .flame(12, 23, 8, 6, 1)
      .r(t3(ST), '2,10! 22,10! 20,17 15,20 9,20 4,17')
      .plate(t3(GO), 12, 10, 11, 3)
      .go(B[1], 12, 10, 9, 2)
      .go(B[2], 12, 9, 8, 2);
    for (const [x, y, r] of [
      [6, 7, 2.4],
      [16, 5, 3],
      [11, 2, 1.4],
      [13, 9, 2],
    ]) {
      q.o([B[1], B[2], B[3]], x, y, r).d(B[4], `${x - 1},${y - 1}`);
    }
    q.l(B[2], '7,10 7,15', 2).l(B[3], '7,10 7,13').l(ST[2], '11,13 18,12');
  },
  d_wisp: (q, R) => {
    q.flame(12, 19, 19, 11, 1);
    q.skull(12, 14, 1.18, [sea[0], sea[1], sea[2], sea[3]]).d(R[3], '8,14 15,14 3,6 18,4');
    q.g(R[1], '3,14 5,20 10,23 5,22', false).g(R[2], '20,12 22,17 17,22', false);
  },
  d_rod: (q, R) => {
    q.r(t3(ruby), '12,1! 21,14 18,20 12,23 5,20 3,14', 6);
    q.facet(ruby[0], '12,2 20,13 18,18 13,19 15,13');
    q.g(ruby[3], '6,13 10,8 7,17', false);
    q.bolt('1,5 9,12 4,13 14,16 12,20 22,12', 1).star(14, 16, 3, R[4]);
  },
  d_crow: (q, R) => {
    q.go('#538350', 12, 11, 10).go('#192c32', 12, 11, 8);
    q.facet('#0e0d23', '1,21 7,11 9,5 14,3 18,5 23,10 17,10 17,16 21,21 13,18 7,22 8,19');
    q.s(t3(R), '2,20 7,9 10,5 14,4 18,6 12,8 14,10 9,10');
    q.facet(R[1], '12,11 15,11 16,17 12,15 9,18').s(t3(BO), '17,6 22,8 23,11 20,9 16,9');
    q.go('#c2ff7c', 14, 8, 1.2).l(R[3], '2,8 5,10 2,11 5,15').d(R[3], '7,3 19,14');
  },
  d_red: (q, R) => {
    q.gem(6, 12, 4.8, 9, frost).gem(16, 11, 6.5, 11, frost).gem(12, 13, 5, 10, ruby);
    q.facet(R[0], '7,14 13,11 20,4 17,11 11,15 9,19');
    q.l(R[4], '4,17 10,11 13,11 20,4').d(ruby[2], '2,5 20,19 18,21');
  },
  d_reap: (q, R) => {
    q.s(t3(WD), '18,1 21,3 9,23 6,22').s(t3(frost, 1), '1,12 4,5 11,2 21,3 17,8 11,6 7,7');
    q.facet(R[1], '5,6 11,4 17,5 16,8 10,6').gem(17, 5, 3, 4, frost);
    q.cowl(sea, BO[3], 17, 11, 0.54).d(R[3], '3,16 8,10 22,8');
  },
  // ---- the ash tree: things a pilgrim keeps, on grey ash
  m_edge: q => {
    q.s(t3(ST, 1), '5,17 5,10 12,1 19,10 19,17').facet(ST[0], '12,1 19,10 19,17 12,17');
    q.facet(ST[1], '7,10 12,2 12,16 7,16').l(ST[3], '11,5 11,14').l(ST[2], '16,10 16,14');
    q.s(t3(GO), '1,15 12,17 23,15 21,19 12,21 3,19').gem(12, 19, 3, 4, ruby).star(6, 8, 4);
  },
  m_keen: q => {
    q.facet(ST[0], '0,11 7,4 17,4 24,11 18,16 12,22 5,15');
    q.s(t3(BO, 1), '1,11 9,6 15,6 23,11 16,16 8,16');
    q.o(t3(GO), 12, 11, 5.4).hole(12, 11, 2.7).star(10, 9, 2.6);
    q.l(GO[2], '1,9 8,4 16,4 22,9').gem(12, 20, 2, 3, ruby).d(GO[3], '4,15 19,15');
  },
  m_long: q => {
    q.s(t3(WD, 1), '1,20 16,5 19,8 4,23').l(BO[2], '2,21 14,9');
    q.s(t3(ruby), '11,8 16,13 13,17 14,21 10,17 13,13 6,12 8,9');
    q.s(t3(ST, 1), '11,7 14,3 23,1 21,10 17,13').facet(ST[0], '14,10 23,1 20,10 17,13');
    q.l(GO[2], '10,7 16,13').l(WD[0], '3,18 5,20');
  },
  m_surge: q => {
    for (let i = 0; i < 9; i++) q.spike(i % 2 ? GO[1] : GO[2], 11, 17, (TAU * (i - 4)) / 16, 3, i % 2 ? 8 : 11, 1.75, 0, true);
    q.s(t3(GO), '5,5 12,1 21,8 13,15 5,9').facet(WD[1], '6,6 14,11 20,8 14,15 5,9');
    q.gem(11, 7, 4, 4, ruby).s(t3(ST), '0,18 8,15 10,20 8,23 2,21').s(t3(ST), '13,18 18,15 24,20 20,22 13,22');
    q.star(11, 17, 6);
  },
  m_hardy: q => {
    q.s(t3(ST, 1), '2,5 12,1 22,5 21,14 12,23 3,14');
    q.s(t3(WD, 1), '4,6 12,3 20,6 19,13 12,21 5,13');
    q.l(WD[0], '8,6 8,16').l(WD[0], '15,6 15,16').l(BO[2], '5,6 12,3 18,6');
    q.s(t3(GO), '5,10 12,7 19,10 13,13 12,19 11,13').gem(12, 11, 3, 4, sea);
  },
  m_lore: q => {
    for (let i = 0; i < 15; i++) {
      const a = ((i + 1) * TAU) / 16;
      q.o(t3(i % 4 === 0 ? GO : BO), 12 + Math.sin(a) * 9, 9 - Math.cos(a) * 7.6, 1.66);
    }
    q.s(t3(GO, 1), '11,12 13,12 13,15 17,15 17,18 13,18 13,23 11,23 11,18 7,18 7,15 11,15');
    q.gem(12, 16, 2, 2, ruby).star(12, 8, 4);
  },
  m_choice: q => {
    q.s(t3(BO, 1), '2,6 12,1 22,6 22,17 12,23 2,17');
    q.facet(BO[1], '12,12 22,6 22,17 12,23').facet(BO[3], '2,6 12,1 22,6 12,12');
    q.l(BO[0], '2,6 11,11 21,6').l(BO[0], '11,11 11,21');
    q.gem(12, 6, 3, 2, ruby);
    for (const [x, y] of [
      [5, 11],
      [9, 17],
      [15, 18],
      [17, 14],
      [19, 10],
    ])
      q.hole(x, y, 1.2, 1.4, ruby[0]);
  },
  m_fury: q => {
    q.wing(11, 12, 0.98, -1, GO).wing(13, 12, 0.98, 1, GO);
    q.s(t3(ST, 1), '9,15 9,6 12,0 15,6 15,15').facet(ST[1], '12,0 15,6 15,15 12,15');
    q.s(t3(GO), '6,15 18,15 18,17 13,18 13,23 11,23 11,18 6,17').gem(12, 16, 2, 3, ruby);
  },
  m_stride: q => {
    for (const [x, y] of [
      [6, 16],
      [16, 9],
    ]) {
      const p = local(x, y, 1);
      q.r(t3(BO, 1), p('-3,1 -4,-4 -1,-7 3,-6 4,-3 2,1'), 4).o(t3(WD, 1), x + 0.5, y + 4.6, 2.7, 2.2);
      q.l(WD[0], p('-3,-1 2,-2')).l(WD[0], p('-3,-4 3,-5'));
    }
    q.star(6, 5, 4).star(18, 19, 3).d(GO[2], '3,7 10,1 15,21');
  },
  m_breath: q => {
    q.hoop(t3(ST), 12, 12, 8, 9);
    q.facet('#1e2336', '1,6 18,6 20,16 1,16');
    q.l(ST[2], '1,8 12,8 15,5 14,2 11,2 10,4', 2).l(ST[3], '1,8 12,8 15,5');
    q.l(ST[1], '4,12 20,12 22,10 21,7 19,7', 2).l(ST[3], '4,12 20,12 22,10');
    q.l(ST[2], '0,15 12,15 16,18 15,21 12,21 11,19', 2).d(GO[2], '3,4 5,18 21,16');
  },
  m_flask: q => {
    q.s(t3(WD, 1), '9,1 15,1 14,6 10,6').o(t3(sea), 12, 15, 8.5, 8).s(t3(sea), '9,4 15,4 16,12 8,12');
    q.s(t3(GO), '7,4 17,4 17,7 7,7').r(t3(ruby), '5,13! 11,14 19,12! 18,18 12,22 6,19', 5);
    q.l(ruby[3], '7,13 11,14 17,13').l(sea[3], '5,16 6,11 8,10').gem(12, 17, 3, 4, GO);
  },
  m_mercy: q => {
    q.r(t3(ruby), '12,13! 6,7 7,3 10,2 12,4! 14,2 18,4 18,7');
    q.r(t3(BO, 1), '3,15! 9,13 14,15 19,13 23,10 22,14 16,19 11,21 3,19!', 4);
    q.s(t3(dusk), '1,13 6,14 6,22 1,23').l(GO[2], '5,14 5,21').l(BO[0], '10,16 15,17 19,14').star(9, 5, 2.5);
  },
  // ---- virtues
  v_reach: q => {
    q.hoop(t3(GO), 12, 12, 6.4, 8);
    for (let i = 0; i < 4; i++) q.spike(t3(BO, 1), 12, 12, (TAU * i) / 4, 5, 12, 3, 0.4);
    q.gem(12, 12, 5, 5, GO).star(12, 12, 3);
  },
  v_might: q => {
    q.s(t3(ST), '5,8 19,6 21,14 17,19 7,19 3,13');
    for (const [x, y] of [
      [4, 4],
      [8, 2],
      [12, 2],
      [16, 4],
    ]) {
      q.s(t3(ST, 1), `${x},${y} ${x + 3},${y} ${x + 4},11 ${x},12`).l(ST[0], `${x},7 ${x + 2},7`);
    }
    q.s(t3(ST, 1), '3,10 13,11 14,14 11,16 4,15').s(t3(GO), '5,17 19,17 20,22 4,22');
    q.gem(12, 19, 3, 3, ruby).l(GO[3], '5,18 9,18');
  },
  v_zeal: q => {
    for (const [x, y] of [
      [0, 15],
      [3, 19],
      [8, 22],
    ]) {
      q.s(t3(GO, 1), `${x},${y} ${x + 4},${y - 8} ${x + 15},${y - 15} ${x + 8},${y - 4}`);
      q.facet(GO[0], `${x + 1},${y} ${x + 15},${y - 15} ${x + 8},${y - 4}`);
    }
    q.star(17, 12, 3);
  },
  v_swift: q => {
    q.s(t3(WD, 1), '8,3 17,2 15,10 20,14 23,18 21,20 8,19 9,11');
    q.l(GO[2], '8,4 16,3', 2).l(INK, '10,18 21,19').l(BO[2], '15,12 12,16');
    q.wing(10, 13, 0.95, -1, BO).gem(10, 13, 3, 4, GO).l(GO[1], '1,21 15,21');
  },
  v_ready: q => {
    q.hoop(t3(GO, 1), 12, 4, 1.6, 3.4).o(t3(GO), 12, 13, 10).plate(t3(dusk), 12, 13, 8);
    for (let i = 0; i < 12; i++) q.spike(GO[3], 12, 13, (i * TAU) / 12, i % 3 ? 6.4 : 5, 7.6, 0.8, 0.5, true);
    q.l(BO[3], '7,9 12,13 16,8').l(ruby[2], '11,13 15,18').gem(12, 13, 2, 2, GO);
  },
  v_endure: q => {
    q.s(t3(GO), '8,16 16,16 18,22 6,22').hoop(t3(GO), 4, 12, 1.8, 3.4);
    q.s(t3(GO, 1), '4,10 14,12 22,7 23,9 17,17 11,19 5,16').o(t3(GO), 11, 11, 4, 2);
    q.l(WD[0], '6,13 12,15 17,13').gem(12, 16, 2, 3, sea);
    q.flame(20, 9, 9, 3.6, -3, ['#b2391a', '#f0762a', '#ffc35c', '#fff3c4']).d(GO[2], '15,4 21,1');
  },
  v_vigour: q => {
    q.r(t3(ruby), '12,22! 3,13 2,7 5,3 9,3 12,6! 15,3 19,3 22,7 21,12', 6);
    q.facet(ruby[0], '12,7 16,4 21,6 18,7 16,13 12,21');
    q.s(t3(GO, 1), '10,7 14,7 14,10 17,10 17,13 14,13 12,18 10,13 7,13 7,10 10,10');
    q.l(BO[3], '4,8 5,6 7,5');
  },
  v_call: q => {
    q.hoop(t3(GO), 12, 13, 8, 9.5);
    q.g(sea[1], '4,15 8,8 9,11 13,1 15,9 20,6 19,17 12,22', false);
    q.g(sea[2], '6,14 11,10 13,5 14,13 18,10 16,17 11,20', false);
    q.gem(12, 15, 4, 6, frost).star(12, 14, 4).d(sea[3], '4,4 17,2 21,8');
  },
  // ---- what you carry before any blessing
  b_strike: q => {
    // The starter sword in motion. Keep the point in silhouette against the trail.
    q.g('#852031', '0,17 3,9 13,3 5,10', false).g('#df5130', '8,23 17,17 23,8 22,14 17,21', false).l('#ffbd56', '13,21 18,17 21,12');
    q.s(t3(WD), '0,21 7,14 10,17 4,23')
      .gem(3, 21, 2.4, 2.6, GO)
      .s(t3(ST, 1), '6,13 17,3 23,1 21,8 11,18')
      .facet(ST[1], '8,15 23,1 21,8 11,18')
      .facet(ST[3], '6,13 17,3 23,1 17,5 9,15')
      .l(ST[0], '10,16 19,7')
      .l(ST[2], '13,15 20,8')
      .s(t3(GO), '1,9 6,10 8,14 14,18 15,23 11,20 4,14')
      .gem(8, 16, 3, 3, ruby)
      .star(17, 5, 3, '#fff6dd', 3);
  },
  b_dash: q => {
    // A helmet thrust forward. Separate the plume from the eye slit.
    const R = PATRONS.storm.ramp;
    q.facet(R[1], '0,9 11,8 10,12 2,12 5,10')
      .facet(R[2], '0,17 10,13 12,17 3,20 6,17')
      .facet(R[3], '0,14 14,12 8,14')
      .s(t3(R), '1,2 9,3 14,1 19,3 17,8 9,6 5,7')
      .l(R[3], '3,3 9,4 14,2')
      .s(t3(GO), '12,4 18,3 18,8 12,8');
    q.s(t3(ST), '6,14 9,8 15,5 20,7 22,11 21,13 23,17 16,22 8,20 12,18')
      .facet(ST[2], '6,14 10,8 16,6 20,8 15,8 12,12')
      .facet(ST[0], '8,15 15,11 14,17 18,21 10,20 12,18')
      .facet(INK, '11,12 23,10 21,15 18,14 14,16')
      .g(R[3], '14,13 23,11 20,13', false)
      .l(ST[3], '11,11 21,9')
      .l(ST[2], '15,15 17,20')
      .l(INK, '18,16 19,18')
      .l(INK, '20,15 21,17')
      .gem(11, 13, 2.4, 3, GO)
      .d(R[4], '3,13 6,10 17,12');
  },
  b_cast: q => {
    // Judgment falling on a circle. Steps of light lead down into the impact.
    q.go(dusk[1], 12, 18, 11, 4.6)
      .go(dusk[2], 12, 18, 10, 3.8)
      .hole(12, 18, 8.5, 2.8)
      .facet(dusk[1], '3,6 8,8 8,16 5,12')
      .facet(dusk[1], '21,6 16,8 16,16 19,12')
      .s(t3(ST, 1), '9,6 15,6 15,15 12,20 9,15')
      .facet(ST[1], '12,6 15,6 15,15 12,20')
      .l(ST[3], '10,8 10,14')
      .s(t3(GO), '10,0 14,0 13,7 11,7')
      .s(t3(GO, 1), '2,2 9,5 15,5 22,2 20,7 12,9 4,7')
      .gem(12, 6, 3, 4, dusk)
      .star(12, 18, 4, '#fffad3', 6)
      .d(dusk[3], '3,10 6,12 19,11 16,13');
  },
  b_wrath: q => {
    // The red jewel stays visible through the uncharged state of the meter.
    q.hoop(t3(GO, 1), 12, 8, 5.5, 7).flame(12, 12, 12, 4, 1, ['#ae2320', '#ff6726', '#ffbe41', '#ffe7a4']);
    for (const dir of [-1, 1]) {
      const p = local(12, 0, 1, dir);
      q.wing(12 + dir * 2, 14, 0.98, dir, GO)
        .facet('#8c2715', p('2,15 9,11 8,14 3,18'))
        .facet(GO[3], p('3,14 10,9 10,11 3,16'));
    }
    q.gem(12, 15, 6, 8, GO).gem(12, 15, 4.5, 6.5, ruby).star(11, 13, 3);
  },
  // ---- relics
  nail: q => {
    q.s(t3(ST, 1), '10,5 18,9 10,18 3,23 5,15').facet(ST[0], '14,7 18,9 10,18 3,23');
    q.s(t3(ST), '9,4 14,1 22,7 21,12 17,13 9,7').facet(ST[2], '10,4 14,1 22,7 19,10');
    q.gem(16, 5, 3, 2, ruby).facet(ruby[1], '3,23 5,16 8,15 10,18').l(ruby[2], '4,20 7,15').d(ruby[2], '12,19 11,21');
  },
  chalice: q => {
    q.s(t3(GO), '9,12 15,12 13,18 20,21 18,23 6,23 4,21 11,18');
    q.r(t3(GO), '3,5! 21,5! 19,11 15,14 9,14 5,11', 5).plate(t3(GO, 1), 12, 5, 10, 3).hole(12, 5, 8, 1.4, ruby[1]);
    q.l(INK, '14,6 11,9 14,11 12,13').l(ruby[2], '15,6 13,9 16,11 14,14').gem(12, 16, 2, 3, ruby);
    q.l(GO[2], '5,21 17,21').d(BO[3], '6,9 7,10').d(ruby[2], '17,14 17,16');
  },
  clapper: q => {
    q.hoop(t3(ST), 14, 5, 1.5, 4).s(t3(ST, 1), '12,6 16,7 13,16 8,14');
    q.s(t3(GO), '9,9 16,11 15,14 8,12').o(t3(GO, 1), 10, 17, 5.8).l(GO[0], '5,17 13,20');
    q.l(GO[2], '2,8 5,11').l(GO[3], '18,15 22,12').l(GO[1], '18,18 22,19').d(GO[3], '8,14 9,14');
  },
  glass: q => {
    q.s(t3(WD, 1), '2,1 22,1 20,5 4,5').s(t3(WD, 1), '4,19 20,19 22,23 2,23');
    q.s(t3(ST), '5,5 18,5 16,9 12,12 17,17 18,19 5,19 6,16 10,12 6,9');
    q.facet(GO[2], '7,6 16,6 11,11').facet(GO[2], '6,19 11,15 17,19');
    q.l(GO[3], '3,2 20,2').l(GO[3], '3,21 19,21').l(INK, '15,5 12,8 15,9 13,12');
    q.s(t3(ST, 1), '19,6 23,9 20,13').d(GO[2], '16,10 18,13 21,16 19,17').star(6, 6, 3);
  },
  feather: q => {
    q.s(t3(dusk), '4,20 4,14 8,7 8,12 11,4 17,2 22,1 21,9 15,12 20,11 16,16 9,17 12,18');
    q.facet(ST[0], '6,18 20,3 18,9 13,12 18,12 14,15 9,16');
    q.l(ST[2], '5,14 7,10').l(ST[3], '1,23 12,11 19,4').l(GO[2], '2,22 6,19');
    q.d(dusk[3], '6,5 14,4 16,3 19,17');
  },
  // what a hero wears
  g_sword: q => {
    q.s(t3(WD), '1,21 7,13 11,17 4,24')
      .s(t3(ST, 1), '5,12 16,2 23,1 22,8 12,19')
      .facet(ST[1], '8,15 23,1 22,8 12,19')
      .facet(ST[3], '5,12 16,2 21,1 16,4 7,14')
      .l(INK, '10,15 17,8')
      .l(ST[2], '13,16 20,9')
      .l(ST[3], '10,11 16,5')
      .s(t3(GO), '1,8 5,9 9,14 15,19 16,23 11,21 2,12')
      .s(t3(ruby), '2,10 7,13 5,17 0,18 3,15')
      .gem(8, 16, 3, 3, ruby)
      .gem(3, 21, 2.2, 2.4, GO)
      .d(GO[3], '7,15 3,21 11,18');
  },
  // slim and bent like a new moon, with a moon for a guard. The Long Silence has no point at all: a headsman's blade, a hand wide, with a grip for two
  g_even: q => {
    q.l(ST[1], '2,21 19,4', 2)
      .l(ST[3], '2,21 13,10')
      .r(t3(dusk, 1), '6,15! 9,10 15,4 23,1! 18,6 13,15 9,18!')
      .facet(dusk[1], '8,16 15,7 21,2 16,9 12,15')
      .l('#fff9dc', '6,14 10,9 16,4 22,1');
    // Negative crescent at the hilt, steel crescent at the tip.
    q.r(t3(ST, 1), '2,8! 4,12 7,15 12,18 16,17! 14,20 8,20 3,17 1,12')
      .l(ST[0], '1,12 3,16 7,19 11,19')
      .gem(7, 16, 2.6, 3, dusk)
      .gem(2, 22, 2, 2, ST)
      .star(15, 5, 3.6, dusk[3]);
  },
  g_hush: q => {
    q.s(t3(WD), '0,21 9,12 12,15 4,24').s(t3(ST), '5,12 17,0 23,6 22,10 12,19');
    q.facet('#2b2838', '8,13 19,2 23,6 21,10 13,18').facet(BO[2], '5,12 17,0 18,2 7,14');
    q.l(INK, '9,11 17,3').l(ST[2], '13,16 21,8').gem(16, 8, 2, 3, ruby);
    q.s(t3(ST), '3,9 6,10 14,18 15,21 10,19 5,14').l(ruby[2], '3,20 5,22');
  },
  g_book: q => {
    q.s(t3(ruby), '1,5 12,7 23,5 23,20 12,22 1,20');
    for (const dir of [-1, 1]) {
      const p = local(12, 0, 1, dir);
      q.r(t3(BO, 1), p('0,6 4,3 10,4 10,18 5,17 0,20'), 3);
      for (const y of [8, 11, 14]) q.l(BO[0], p(`2,${y} 5,${y - 1} 8,${y - 1}`));
    }
    q.l(BO[0], '11,6 11,19').s(t3(ruby), '10,16 13,16 14,23 12,22 10,23');
    q.gem(6, 8, 2.5, 3.5, ruby).l(GO[2], '17,11 17,16').l(GO[2], '15,13 19,13');
  },
  g_pillar: q => {
    q.s(t3(dusk), '1,11 12,14 23,11 23,20 12,23 1,20');
    for (const dir of [-1, 1]) {
      const p = local(12, 0, 1, dir);
      q.r(t3(BO, 1), p('0,14 5,10 10,11 10,19 5,18 0,21'), 3);
      q.l(BO[0], p('4,15 8,14'))
        .l(BO[0], p('4,17 8,16'))
        .g(dusk[2], p('2,15 2,0 6,1 4,5'), false)
        .l(dusk[3], p('6,2 5,8'))
        .d(dusk[3], p('8,6 9,9'));
    }
    q.g('#f4f7ff', '10,0 14,0 13,18 11,18', false).g('#9d9afa', '11,0 13,0 12,12', false).star(12, 14, 5, GO[3], 9).l(GO[2], '11,18 11,22');
  },
  g_swords: q => {
    binding(q, ST);
    for (const [x, y, n] of [
      [8, 7, 6],
      [15, 7, 6],
      [11.5, 4, 12],
    ]) {
      q.s(t3(ST, 1), `${x - 1},${y} ${x + 1.5},${y} ${x + 1},${y + n} ${x},${y + n + 2} ${x - 1},${y + n}`);
      q.l(GO[2], `${x - 2},${y + 1} ${x + 1},${y + 1}`);
    }
  },
  g_mercy: q => {
    binding(q, sea);
    q.s(t3(BO, 1), '11,14 6,10 6,6 10,9 12,4 14,9 18,6 18,10 13,14');
    q.l(sea[2], '7,14 11,16 16,14').l(GO[2], '11,10 11,17').d(BO[3], '8,9 15,9');
  },
  g_choir: q => {
    q.s(t3(dusk), '2,5 8,10 12,1 16,10 22,5 20,16 12,19 4,16');
    for (const x of [5, 12, 19]) {
      const y = x === 12 ? 1 : 4;
      q.s(t3(ST, 1), `${x - 3},${y + 7} ${x},${y} ${x + 3},${y + 7} ${x + 1},14 ${x - 1},14`).gem(x, y + 6, 2, 4, frost);
    }
    q.s(t3(ST), '2,11 12,13 22,11 21,16 12,19 3,16').l(ST[3], '3,11 12,13 20,11');
    for (const x of [6, 12, 18]) q.hole(x, x === 12 ? 16 : 14, 1.3, 1.7).l(frost[2], `${x},17 ${x},${x === 12 ? 22 : 20}`);
  },
  g_helm: q => {
    q.r(t3(ST), '3,8 5,3 11,1 17,2 21,7 20,18 13,23 5,20', 6);
    q.s(t3(ST), '3,8 12,10 21,8 20,18 12,23 4,18').facet(ST[0], '12,9 21,8 20,18 12,23');
    q.facet(INK, '3,9 12,11 21,9 20,12 12,14 4,12');
    q.s(t3(GO), '10,2 13,1 14,22 11,22').l(GO[2], '3,8 12,10 20,8');
    q.d(INK, '6,14 6,16 8,15 8,17').d(ST[2], '16,15 16,17 18,14 18,16').gem(12, 10, 2, 2, ruby);
  },
  g_hood: q => {
    q.s(t3(dusk), '1,22 5,14 4,11 7,4 12,1 17,4 20,11 19,15 23,22 15,21 12,23 9,21')
      .facet(dusk[2], '2,21 6,14 5,11 8,4 12,2 9,7 8,13 9,17')
      .facet(dusk[0], '13,2 17,6 20,13 18,16 21,21 17,19')
      .facet(INK, '5,13 12,5 19,13 16,16 12,19 8,16')
      .facet(dusk[1], '3,20 6,13 11,19 9,21')
      .facet(dusk[1], '13,19 18,14 21,21')
      .l(GO[2], '5,12 11,5 18,12')
      .l(GO[1], '6,15 11,19 17,15')
      .l(dusk[2], '4,20 8,18')
      .l(dusk[2], '15,18 20,20')
      .gem(12, 19, 3, 4, GO)
      .gem(12, 19, 1.4, 2.6, dusk)
      .d(BO[3], '9,8 15,8 11,5');
  },
  g_coat: q => {
    q.s(t3(IR), '1,8 6,3 12,6 18,3 23,8 20,13 18,12 18,20 12,23 6,20 6,12 4,13');
    q.facet(IR[0], '6,6 12,9 18,6 16,17 8,17').l(WD[1], '5,17 17,17', 2);
    for (const s of [-1, 1]) {
      const p = local(12, 0, 1, s);
      q.s(t3(ST), p('0,7 7,3 11,7 6,10')).l(ST[2], p('0,11 7,7'));
      for (const [x, y] of [
        [3, 9],
        [6, 11],
        [9, 9],
        [2, 16],
        [5, 16],
      ])
        q.spike(t3(ST, 1), 12 + s * x, y, s * 0.39, 0, 6, 1.4, 0.35);
    }
    q.gem(12, 18, 3, 3, GO).gem(12, 10, 1.8, 3, ruby);
  },
  g_mail: q => {
    q.s(t3(ST), '3,5 8,3 12,6 16,3 21,5 18,20 12,23 6,20');
    for (const s of [-1, 1]) {
      const p = local(12, 0, 1, s);
      q.s(t3(ST, 1), p('3,4 6,2 10,4 12,10 7,12 4,8')).s(t3(ST), p('0,8 6,6 7,12 0,16'));
      q.l(GO[2], p('1,15 6,12')).l(ST[0], p('1,17 6,15'));
    }
    q.l(WD[1], '6,18 17,18', 2).s(t3(GO), '10,7 14,7 12,17').gem(12, 10, 2, 3, ruby).gem(12, 19, 3, 2, GO);
  },
  g_robe: q => {
    q.r(t3(BO, 1), '8,1! 16,1! 20,4 23,13! 19,15! 18,11! 20,23! 4,23! 6,11! 5,15! 1,13! 4,4', 5);
    q.facet(dusk[0], '8,1 16,1 13,6 16,22 8,22 11,6');
    for (const s of [-1, 1]) {
      const p = local(12, 0, 1, s);
      q.s(t3(dusk), p('3,1 5,1 2,8 5,22 2,22 0,8')).l(GO[2], p('3,1 0,7 2,22')).l(GO[2], p('7,12 10,11'));
    }
    q.l(WD[1], '6,13 16,13', 2).gem(12, 14, 3, 4, GO).d(BO[3], '11,14 11,8 11,10');
  },
  g_steps: q => {
    q.s(t3(sea), '1,21 4,8 10,6 8,15 17,18 16,22 9,21 5,23');
    q.s(t3(WD, 1), '9,2 19,2 16,10 22,14 23,18 8,18 10,12');
    q.facet(WD[0], '15,6 18,5 16,10 22,14 20,16 14,12');
    q.l(BO[2], '8,3 17,5').l(BO[2], '10,8 17,6').l(BO[2], '9,10 15,12');
    q.l(WD[0], '8,17 22,17').d(sea[3], '3,10 2,14 6,20 13,21');
  },
  g_boots: q => {
    q.s(t3(ST), '3,3 14,1 16,6 14,11 22,17 23,21 4,21 6,12');
    q.s(t3(ST, 1), '2,2 15,1 16,6 10,10 4,7').l(GO[2], '4,6 10,8 15,5');
    q.gem(10, 5, 2, 3, ruby);
    q.l(ST[0], '5,11 13,10').l(ST[0], '5,14 13,13').l(WD[1], '4,20 21,20', 2);
    for (const x of [12, 15, 18]) q.s(t3(ST), `${x},${x - 1} ${x + 4},${x + 1} ${x + 2},19 ${x - 1},19`);
  },
  g_shoes: q => {
    q.s(t3(WD), '1,17 4,15 14,16 22,18 23,21 19,23 2,22');
    q.s(t3(BO), '3,16 11,14 21,18 21,20 3,19');
    q.s(t3(WD), '3,1 6,2 6,18 3,19').l(BO[2], '4,4 11,9 5,14').l(BO[2], '13,3 4,9 17,19', 2);
    q.l(WD[2], '3,5 12,2', 2).l(WD[2], '4,14 12,9', 2).l(WD[1], '18,16 15,20', 2);
    q.gem(12, 3, 2, 2, GO).gem(7, 12, 2, 3, GO);
  },
  mask: q => {
    q.s(t3(GO), '2,2 12,4 22,2 20,13 12,23 4,13').s(t3(BO, 1), '4,4 12,6 20,4 18,16 12,22 6,16');
    q.facet(BO[1], '12,7 20,5 17,15 12,21 14,15').facet(BO[3], '11,11 13,10 13,15 10,15');
    for (const s of [-1, 1]) {
      const p = local(12, 0, 1, s);
      q.facet(INK, p('1,11 7,8 5,12 2,12')).l(ruby[1], p('4,12 4,17')).d(ruby[2], p('4,14'));
    }
    q.l(INK, '9,17 11,16 14,17').gem(12, 5, 3, 4, ruby);
  },
  ring: q => {
    q.hoop(t3(GO), 12, 15, 4.6, 7.9);
    for (const s of [-1, 1]) q.wing(12 + s * 5, 10, 0.68, s, BO);
    q.s(t3(GO, 1), '5,7 8,2 16,2 19,7 12,13').gem(12, 6, 6, 5, ruby).star(9, 4, 2.6);
  },
  tome: q => {
    binding(q, dusk);
    q.s(t3(GO, 1), '10,5 13,5 13,8 17,8 17,11 13,11 13,16 10,16 10,11 7,11 7,8 10,8');
    q.gem(11.5, 9.5, 2, 2, ruby).l(ruby[2], '14,18 14,23', 2);
  },
  relic: q => {
    q.hoop(t3(GO), 12, 9, 6.5, 8);
    q.s(t3(GO, 1), '7,16 17,16 22,22 2,22').s(t3(WD), '5,18 19,18 21,20 3,20');
    q.r(t3(BO, 1), '9,17! 10,10! 9,5 12,3 15,6 14,11! 15,17!', 3);
    q.l(BO[0], '10,10 14,9').l(BO[1], '11,7 13,7').gem(12, 19, 3, 3, ruby);
    q.star(4, 8, 3).d(GO[3], '20,6 18,13 4,14');
  },
  whet: q => {
    q.s(t3(ST), '2,15 17,15 22,18 22,22 2,22').facet(ST[0], '3,18 22,18 22,22 3,22');
    q.l(ST[2], '4,20 14,20').s(t3(ST, 1), '5,14 18,1 23,4 11,14').facet(ST[1], '7,14 21,2 23,4 11,14');
    q.star(7, 14, 5, GO[3], 7).l(GO[2], '5,11 1,7').l(GO[2], '8,9 7,5').d(WD[3], '2,12 4,5 10,7');
  },
  candle: q => {
    q.s(t3(GO), '1,18 23,18 17,22 7,22').o(t3(GO), 12, 20, 3);
    q.s(t3(BO, 1), '7,9 17,11 17,19 7,19').l(BO[1], '11,12 11,15 10,16');
    q.r(t3(BO, 1), '6,8! 12,10 17,9 18,15 16,15 15,12 10,12 8,17 6,16', 2);
    q.flame(12, 10, 10, 3.6, 1, ['#b6271b', '#fc7825', '#ffd250', '#fffacd']).l(INK, '11,8 12,11');
    q.d(GO[2], '5,6 18,7 8,3 16,3').gem(12, 20, 2, 2, ruby);
  },
  chain: q => {
    for (const n of [6, 18]) q.hoop(t3(ST, 1), n, n, 2.6, 5.3);
    q.s(t3(ST), '5,9 9,5 19,15 15,19').facet(INK, '7,9 9,7 17,15 15,17');
    q.l(ST[3], '7,12 12,7').l(ST[1], '12,17 17,12');
    q.l(ruby[1], '5,11 5,16 3,19').d(ruby[2], '3,21 4,16 19,6 18,8');
  },
  eye: q => {
    q.o(['#55516a', '#bcbcc3', '#ffebdf'], 12, 12, 10).o(t3(frost), 10, 11, 6).hole(10, 11, 3);
    q.l(ruby[1], '16,4 15,7 18,10 17,13').l(ruby[1], '21,10 18,10').l(ruby[1], '4,16 8,17 10,21');
    q.star(8, 8, 3, '#ffffff').d(frost[3], '12,15 14,13 5,11');
  },
  coin: q => {
    q.o(t3(GO), 12, 12, 11).plate(t3(GO, 1), 12, 11, 10).plate(t3(WD), 12, 11, 8);
    q.skull(12, 11, 0.94, GO);
    for (let i = 0; i < 12; i++) q.spike(GO[i % 2 ? 1 : 3], 12, 11, (i * TAU) / 12, 8, 10, 0.6, 0.6);
    q.star(6, 5, 3);
  },
};
// ---- the miracles
Object.assign(D, {
  mi_axes: (q: Ic, R: string[]) =>
    q
      .r(R[1], '20,16! 20,20 14,23 7,22 2,17 1,10 4,4 10,1! 6,5 4,10 6,16 10,19 15,20')
      .r(R[2], '17,20! 12,22 7,20 3,15 3,9 6,4! 5,10 7,15 11,18')
      .l(WD[1], '7,20 16,7', 2)
      .l(WD[3], '7,19 15,7')
      .s(t3(GO), '5,19 8,19 8,22 5,22')
      .s([ST[0], ST[1], ST[2]], '12,3 15,5 14,9 10,6')
      .s([ST[0], ST[1], ST[2]], '14,4 18,1 21,4 21,10 18,14 16,11 14,10')
      .s([ST[2], ST[3], '#ffffff'], '17,0 20,0 23,4 23,10 20,15 17,15 20,11 21,7 20,3')
      .s([ST[0], ST[1], ST[3]], '14,2 17,4 16,9 13,8')
      .gem(15, 6, 2, 3, ruby)
      .star(21, 4, 3, R[4]),
  mi_moths: (q: Ic, R: string[]) => {
    for (const s of [-1, 1]) {
      const p = local(12, 0, 1, s);
      q.s(t3(ruby), p('0,12 5,11 9,16 7,22 2,19'));
      q.g(R[2], p('1,14 6,14 7,19 4,17'), false);
      q.s(t3(GO), p('0,10 7,4 11,3 10,11 6,15 0,13'));
      q.facet(R[1], p('1,11 9,5 8,11 5,13'))
        .o(t3(ruby), 12 + 6 * s, 9, 2.4)
        .go(R[4], 12 + 6 * s, 9, 1);
      q.l(BO[2], p('0,8 2,3 5,2'));
    }
    q.facet(INK, '12,6 14,10 12,21 10,10').gem(12, 11, 1.5, 4, GO);
  },
  mi_halo: (q: Ic, R: string[]) => {
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      q.spike(t3(R, 1), 12, 12, a, 7, 11.8, 2.6, 0.3);
    }
    q.hoop(t3(R, 1), 12, 12, 5.8, 9).hoop(t3(GO), 12, 12, 3.8, 5.4).star(12, 12, 3, R[4]);
    q.star(7, 6, 3, R[4]);
  },
  mi_breath: (q: Ic, R: string[]) => {
    q.hoop(t3(frost), 12, 12, 9.3, 11);
    q.facet(R[1], '1,6 10,3 20,6 13,6 21,10 8,10');
    q.s(t3(frost, 1), '1,10 12,8 17,5 14,11 5,13').s(t3(frost), '5,15 20,11 17,16 9,19 13,15');
    q.gem(17, 17, 2, 4, frost).star(7, 7, 3, R[4]).d(R[3], '4,16 8,20 19,8');
  },
  mi_hounds: (q: Ic, R: string[]) => {
    q.flame(17, 20, 19, 6, 4).s(t3(BO, 1), '16,2 18,6 17,11 13,14 2,14 1,11 7,8 11,7 13,4');
    q.s(t3(BO), '4,17 13,16 17,12 17,15 14,19 5,19').facet(INK, '2,14 13,14 14,16 1,17');
    q.facet(BO[0], '1,11 4,10 3,13').facet(INK, '9,9 15,7 13,11 10,11');
    q.go(R[3], 12, 9.5, 1.25).l(BO[3], '7,9 10,8');
    for (const x of [4, 7, 10]) q.facet(BO[3], `${x - 1},13 ${x + 1},13 ${x},17`);
  },
  // ---- and what they become
  up_axes: (q: Ic, R: string[]) => {
    q.hoop([R[0], R[1], R[2]], 12, 12, 9.6, 11.6);
    q.l(WD[1], '4,21 16,8', 2)
      .l(WD[3], '4,20 15,8')
      .l(WD[0], '20,21 8,8', 2)
      .l(WD[2], '20,20 9,8')
      .s(t3(GO), '3,20 5,20 5,22 3,22')
      .s(t3(GO), '19,20 21,20 21,22 19,22');
    q.s([ST[0], ST[1], ST[2]], '15,4 19,2 22,6 21,11 17,13 16,10 13,8').s(
      [ST[2], ST[3], '#ffffff'],
      '18,1 21,2 23,6 22,12 18,15 17,14 20,10 21,6',
    );
    q.s(['#1e1f2c', '#343a48', '#5d6674'], '9,4 5,2 2,6 3,11 7,13 8,10 11,8')
      .s([R[1], R[3], R[4]], '6,1 3,2 1,6 2,12 6,15 7,14 4,10 3,6')
      .gem(12, 13, 3, 4, ruby)
      .star(12, 12, 2);
  },
  up_moths: (q: Ic, R: string[]) => {
    // The phoenix has a hooked profile and a long, forked tail.
    for (const s of [-1, 1]) {
      const p = local(12, 0, 1, s);
      q.g(R[1], p('0,10 11,1 10,8 8,8 10,11 6,11 7,14 1,14'), false);
      q.wing(12 + s * 2, 12, 0.94, s, R);
    }
    q.g(R[2], '12,13 17,22 13,20 12,24 10,19 4,22', false);
    q.g(R[3], '10,16 9,8 7,5 11,6 14,3 18,7 14,7 13,12 15,17', false);
    q.g(R[4], '11,14 11,7 14,4 13,9 12,17', false).d(INK, '13,5');
  },
  up_halo: (q: Ic, R: string[]) => {
    q.l(R[1], '11,5 18,17 5,17 11,5', 2);
    q.l(R[4], '12,6 18,17 5,17 11,6');
    for (const [x, y] of [
      [12, 6],
      [6, 18],
      [18, 18],
    ]) {
      q.o(t3(R), x, y, 5.5).hoop(t3(R, 1), x, y, 3.6, 5.3).hole(x, y, 3.4).go(GO[2], x, y, 1);
    }
    q.star(12, 13, 3, GO[3]);
  },
  up_breath: (q: Ic, R: string[]) => {
    q.o(t3(dusk), 12, 12, 11).hole(12, 12, 9.5, 9.5, '#10142a');
    q.r(t3(frost, 1), '14,3! 6,5 4,11 6,16 12,19 18,16! 12,16 8,10 10,6');
    q.star(16, 9, 4, R[3]).d(R[2], '12,12 18,14 13,4');
    q.gem(6, 19, 2, 4, frost).gem(12, 20, 2, 4, frost).gem(18, 19, 2, 4, frost);
  },
  up_hounds: (q: Ic, R: string[]) => {
    // Full-face wolf mask. The ordinary hound has a long side profile.
    q.flame(12, 22, 19, 11);
    q.s(t3(BO), '2,1 9,6 15,6 22,1 20,11 22,16 17,15 12,22 7,15 2,16 4,11');
    for (const s of [-1, 1]) {
      const p = local(12, 0, 1, s);
      q.facet(BO[0], p('4,6 9,2 7,9')).facet(INK, p('1,13 7,9 5,14'));
      q.g(R[3], p('2,13 6,11 4,13'), false).facet(BO[3], p('0,15 3,17 2,20 0,19'));
    }
    q.facet(INK, '9,17 15,17 12,20').gem(12, 9, 2.5, 5, sea);
  },
});
// ---- the second five
const mill = (q: Ic, x: number, y: number, r: number, n: number, off = 0) => {
  for (let i = 0; i < n; i++) q.spike([ST[1], ST[2], ST[3]], x, y, (i / n) * TAU + off, r - 0.5, r + 3, 1.3, 0);
  for (let i = 0; i < 6; i++) q.spike(t3(WD, i % 2), x, y, (i / 6) * TAU + off, 0, r - 1, 1, 1);
  q.c.body(t3(WD, 1), hoop(x, y, r - 2.6, r), 'round', 3);
  q.plate([IR[1], IR[2], IR[3]], x, y, 2.2);
  return q;
};
/** A gauntlet from above, fingers down. */
const glove = (q: Ic, R: string[], x: number, y: number, k = 1) => {
  const p = (v: string) =>
    v
      .split(' ')
      .map(w => {
        const [a, b] = w.replace('!', '').split(',').map(Number);
        return `${(x + a * k).toFixed(1)},${(y + b * k).toFixed(1)}${w.endsWith('!') ? '!' : ''}`;
      })
      .join(' ');
  q.s([R[0], R[1], R[2]], p('4,-2 7.6,-.6 9.4,3 9.2,6.4 7.6,6.6 7,3.6 4.6,2'));
  for (const [a, b, l] of [
    [-5.3, 1, 7],
    [-2, 2, 9.4],
    [1.4, 2, 9.2],
    [4.7, 1, 6.6],
  ])
    q.s([R[1], R[3], R[4]], p(`${a - 1.35},${b} ${a + 1.35},${b} ${a + 1.2},${b + l - 1} ${a},${b + l} ${a - 1.2},${b + l - 1}`)).l(
      R[1],
      p(`${a - 1},${b + l * 0.5} ${a + 0.6},${b + l * 0.5}`),
    );
  q.s([R[1], R[3], '#ffffff'], p('-5.4,-3 5.2,-3 5.6,2.6 -6,2.6'))
    .s([R[0], R[2], R[3]], p('-4.2,-6 4,-6 4.6,-3 -4.8,-3'))
    .s(t3(GO), p('-5.8,-9 5.6,-9 5,-6 -5.2,-6'))
    .d(GO[2], p('0,-1'));
  return q;
};
/** The bones of a hand, reaching up from (x, y). */
const bones = (q: Ic, x: number, y: number, k: number, f = 1, dim = false) => {
  const C = dim ? [BO[0], BO[0], BO[1]] : [BO[0], BO[2], BO[3]],
    p = (a: number, b: number) => `${(x + a * k * f).toFixed(1)},${(y - b * k).toFixed(1)}`;
  q.s(C as R3, `${p(-1.4, 0)} ${p(1.4, 0)} ${p(1.1, 6)} ${p(-1.1, 6)}`).r(
    C as R3,
    `${p(-3, 6)}! ${p(3, 6)}! ${p(3.4, 10)}! ${p(-3.2, 10)}!`,
    3,
  );
  for (const [a, b, c, d, e, g] of [
    [-2.8, 9.6, -5, 13, -4, 16],
    [-1, 10, -1.8, 15, -0.4, 18],
    [1, 10, 1.6, 15, 3, 17.6],
    [2.8, 9.4, 5, 12.6, 6.4, 15],
  ])
    q.l(C[2], `${p(a, b)} ${p(c, d)} ${p(e, g)}`, k > 0.75 ? 2 : 1);
  q.l(C[1], `${p(-3, 7)} ${p(-6, 9.4)} ${p(-6.6, 12)}`, k > 0.75 ? 2 : 1);
  if (!dim) q.l(BO[0], `${p(-1, 7)} ${p(-1.2, 9)}`).l(BO[0], `${p(1, 7)} ${p(1.2, 9)}`);
  return q;
};
Object.assign(D, {
  mi_wheel: (q: Ic, R: string[]) => {
    q.g(R[1], '3,14 7,2 9,6 19,0 17,6 24,4 19,13 23,13 15,20', false);
    q.g(R[2], '4,15 9,5 10,10 16,4 15,10 22,7 14,19', false);
    q.g(R[3], '7,17 14,7 13,13 18,10 14,17', false);
    mill(q, 10, 14, 8, 10, 0.2);
    q.gem(10, 14, 3, 3, ruby);
  },
  up_wheel: (q: Ic, R: string[]) => {
    for (let i = 0; i < 4; i++) {
      const at = (r: number, a: number) => {
        const t = (i / 4) * TAU + a;
        return `${(12 + Math.sin(t) * r).toFixed(1)},${(12 - Math.cos(t) * r).toFixed(1)}`;
      };
      q.g(R[1], `${at(5, -0.5)} ${at(9, -0.35)} ${at(11.6, 0.3)} ${at(12.6, 1.05)}! ${at(9.4, 0.85)} ${at(6, 0.9)}`).g(
        R[3],
        `${at(5, -0.2)} ${at(8.6, 0)} ${at(10.4, 0.75)}! ${at(7.6, 0.6)} ${at(5, 0.6)}`,
      );
    }
    mill(q, 12, 12, 5.8, 8, 0.39);
    q.go(R[4], 12, 12, 1.3).star(12, 12, 4, R[4]);
  },
  mi_fist: (q: Ic, R: string[]) => {
    // A foreshortened gauntlet. Four knuckles make the bottom edge.
    q.go(R[1], 12, 20, 11, 3)
      .hole(12, 20, 9, 1.8)
      .s(t3(R), '5,2 19,0 17,9 7,9')
      .s(t3(GO), '4,4 19,2 20,6 5,9')
      .gem(12, 5, 3, 3, dusk)
      .s(t3(R), '4,9 18,6 22,14 19,18 6,20 3,16');
    for (const [x, y] of [
      [6, 13],
      [10, 12],
      [14, 11],
      [18, 10],
    ]) {
      const p = local(x, y, 1);
      q.s(t3(R, 1), p('0,0 3,-1 4,4 2,7 0,6 -1,3')).l(R[0], p('0,2 0,5'));
    }
    q.s(t3(R, 1), '1,12 5,8 11,9 13,12 10,14 7,12 5,17 2,16')
      .l(R[4], '3,11 5,9 10,10')
      .l(R[0], '6,13 11,14 13,12')
      .g(R[3], '0,18 7,20 20,17 23,14 20,20 10,22', false)
      .star(9, 20, 4, R[4], 7);
  },
  up_fist: (q: Ic, R: string[]) => {
    q.go(R[1], 12, 19, 12, 5).go(R[0], 12, 19, 10, 3);
    glove(q, R, 5.8, 7, 0.64);
    glove(q, R, 17.3, 7, 0.64);
    q.g(R[3], '0,18 7,18 5,13 10,17 12,11 14,17 21,14 17,18 23,19 11,21', false).star(12, 18, 5, R[4], 8);
  },
  mi_shard: (q: Ic, R: string[]) => {
    q.g(R[1], '3,2 13,5 19,13 23,23 13,19 5,12', false);
    q.facet(R[0], '4,3 14,11 23,23 12,18').facet(R[3], '3,2 14,6 23,23 12,10');
    q.l(R[4], '4,4 19,19').gem(17, 4, 3, 4, frost).gem(5, 17, 3, 5, frost);
    q.d(R[3], '9,21 2,11 21,8');
  },
  up_shard: (q: Ic, R: string[]) => {
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      q.spike(t3(frost), 12, 12, a, 2, 12, 3, 0.15);
      q.spike(R[4], 12, 12, a - 0.1, 4, 11, 1, 0.1, true);
    }
    q.gem(12, 12, 5, 6, dusk).star(12, 12, 4);
  },
  mi_mirror: (q: Ic, R: string[]) => {
    q.s(t3(GO), '9,16 15,16 13,23 11,23').o(t3(GO), 12, 10, 9, 10).o(t3(R), 12, 10, 7.3, 8.3);
    q.cowl(ruby, R[4], 12, 4, 0.6).l(R[3], '5,10 12,3').l(R[4], '6,12 10,8');
    q.gem(12, 18, 2, 3, ruby);
  },
  up_mirror: (q: Ic, R: string[]) => {
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      q.spike(t3(ST, 1), 12, 12, a, 3, 10, 0.5, 4).spike(t3(ruby), 12, 12, a, 4, 9, 0, 3).spike(t3(GO), 12, 12, a, 9, 12, 2, 0.3);
    }
    q.hole(12, 12, 5.5).r(t3(ruby), '12,6! 16,13 15,17 9,17 8,13').star(11, 13, 2, R[4]);
  },
  mi_hands: (q: Ic, R: string[]) => {
    q.go(R[0], 12, 18, 11, 5).go(R[1], 12, 18, 8, 3);
    bones(q, 12, 21, 1.06);
    q.s(t3(WD), '0,23 1,18 8,21 12,20 17,21 21,18 24,22');
    q.l(R[3], '2,17 6,19').l(R[2], '21,16 17,19').d(R[2], '2,12 4,15 19,14 22,11');
  },
  up_hands: (q: Ic, R: string[]) => {
    q.go(R[1], 12, 15, 11.6, 8.5).hole(12, 15, 10, 6.6);
    bones(q, 6, 18, 0.68, 1, true);
    bones(q, 18, 18, 0.68, -1, true);
    q.skull(12, 10, 1, BO).d(R[3], '9,10 14,10');
    q.g(R[2], '0,16 6,18 8,14 12,19 14,16 16,19 23,15 18,21 12,23 5,21', false).g(R[4], '4,19 11,21 19,19 12,22', false);
  },
});
/** Multitude: the loaves and the fishes. */
D.v_many = q => {
  const fish = (x: number, y: number, f: number) => {
    const X = (v: number) => (f > 0 ? x + v : x + 17 - v);
    q.s(
      [ST[0], ST[2], ST[3]],
      `${X(0)},${y + 3} ${X(3)},${y} ${X(8)},${y - 1} ${X(13)},${y + 2} ${X(17)},${y - 1} ${X(16)},${y + 3} ${X(17)},${y + 7} ${X(13)},${y + 4} ${X(8)},${y + 6} ${X(3)},${y + 5}`,
    )
      .l('#ffffff', `${X(4)},${y} ${X(8)},${y}`)
      .d(INK, `${X(3)},${y + 2}`)
      .l(ST[1], `${X(6)},${y + 1} ${X(6)},${y + 4}`);
  };
  fish(1, 3, 1);
  fish(5, 9, -1);
  for (const [x, y] of [
    [5, 17],
    [18, 17],
    [11, 19],
  ]) {
    q.s(
      ['#7a4a1c', '#bd842a', '#eabd4f'],
      `${x - 5},${y + 2} ${x - 3},${y - 2} ${x + 1},${y - 3} ${x + 4},${y - 1} ${x + 5},${y + 2} ${x + 3},${y + 4} ${x - 3},${y + 4}`,
    )
      .l('#7a4a1c', `${x - 1},${y - 2} ${x + 1},${y + 1}`)
      .l('#fff0ae', `${x - 3},${y - 1} ${x - 2},${y - 2}`);
  }
  q.star(5, 17, 3).d(GO[2], '17,3 1,9 21,14');
};
/** The path of the Headsman: bone, black iron, and chalk, which is the only white. */
const CK = ['#4a4640', '#8d877a', '#cdc5b0', '#f2ecd9', '#ffffff'],
  IR = ['#1c1b26', '#3c3e4c', '#646873', '#a9a99f'],
  RD = ['#4a0f18', '#8c1a2c', '#c0283a', '#ef6a62'],
  WHITE = '#ffffff';
Object.assign(D, {
  /* the Inquisitor: gold and coloured glass on night blue */
  // ---- the Inquisitor
  n_nail: (q: Ic) => {
    q.l(dusk[2], '11,3 1,20 22,20 11,3').l(dusk[3], '12,6 4,19 19,19 12,6');
    nail(q, 4, 7, 10, 20, 0.68);
    nail(q, 20, 7, 14, 20, 0.68);
    nail(q, 12, 3, 12, 23, 1);
    q.gem(12, 4, 2, 2, dusk).star(12, 16, 4);
  },
  n_wit: (q: Ic) => {
    q.s(t3(BO, 1), '1,11 9,5 16,5 23,11 16,16 9,16').o(t3(dusk), 12, 11, 5).hole(12, 11, 3);
    q.l(ST[0], '1,10 9,5 16,5 22,10').l(dusk[3], '1,7 6,4').l(dusk[3], '21,7 17,4');
    nail(q, 12, 3, 12, 22, 0.88);
    q.star(12, 10, 3);
  },
  n_shut: (q: Ic) => {
    binding(q, ruby);
    q.s(t3(GO), '10,7 14,7 14,11 22,11 22,14 14,14 14,16 10,16');
    q.hoop(t3(GO, 1), 12, 8, 2.1, 3.8).s(t3(GO, 1), '8,9 16,9 16,16 8,16').hole(12, 12, 1.3, 1.8);
    q.d(GO[3], '8,5 17,6');
  },
  n_rack: (q: Ic) => {
    q.l(ST[2], '0,4 7,7', 2).l(ST[2], '23,4 16,7', 2);
    for (const p of ['1,5 2,4', '4,6 5,6', '22,5 21,4', '19,6 18,6']) q.d(ST[0], p);
    for (let i = 0; i < 8; i++) q.spike(t3(WD, i % 2), 12, 13, (i / 8) * TAU, 0, 11.4, 1.1, 1.1);
    q.c.body(
      t3(WD, 1),
      {
        test: (x, y) => {
          const r = Math.hypot(x - 12, y - 13);
          return r < 8.6 && r > 5.9;
        },
      },
      'round',
      2,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      q.d(ST[3], `${Math.round(11.5 + Math.sin(a) * 7.2)},${Math.round(12.5 - Math.cos(a) * 7.2)}`);
    }
    q.facet(WD[0], '6,16 12,6 18,16').l(GO[2], '6,16 12,6 18,16 6,16').plate(t3(GO), 12, 13, 2.8).gem(12, 13, 2, 3, dusk);
  },
  n_pyre: (q: Ic) => {
    q.flame(12, 22, 19, 11, 1, ['#851825', '#df3819', '#ff9e26', '#ffee87']);
    q.l(dusk[0], '11,1 1,19 22,19 11,1', 2).l(GO[3], '12,1 2,19 22,19 12,1');
    q.s(t3(WD), '11,7 13,7 13,17 11,17').l(INK, '8,10 15,10').star(12, 2, 3);
  },
  n_conf: (q: Ic) => {
    q.s(t3(WD), '2,22 2,8 6,3 12,1 18,3 22,8 22,22').facet(INK, '4,23 4,10 12,3 20,10 20,23');
    q.cowl(dusk, GO[3], 12, 5, 0.78);
    for (const s of [-1, 1]) q.l(GO[1], local(12, 0, 1, s)('8,22 -7,9')).l(GO[1], local(12, 0, 1, s)('2,22 -8,14'));
    q.gem(12, 4, 2, 3, GO);
  },
  n_asyl: (q: Ic) => {
    q.s(t3(ST), '1,4 12,1 23,4 21,15 12,23 3,15').facet(dusk[1], '3,6 12,3 21,6 19,14 12,21 5,14');
    q.s(t3(GO, 1), '12,4 20,16 4,16').facet(dusk[0], '12,8 16,14 8,14');
    q.star(12, 12, 4).d(ST[3], '4,6 19,6 11,18');
  },
  n_tithe: (q: Ic) => {
    // Rim of a gold coin seen almost edge-on. A votive heart on the face.
    for (const [x, y] of [
      [7, 19],
      [7, 15],
      [7, 11],
    ]) {
      q.plate(t3(GO), x, y + 1.6, 6.3, 3).plate(t3(GO, 1), x, y, 6.3, 3);
      q.l(WD[0], `${x - 4},${y + 2} ${x + 4},${y + 2}`).d(BO[3], `${x - 4},${y} ${x - 3},${y + 1}`);
    }
    q.o(t3(GO), 16, 14, 7, 8)
      .plate(t3(GO, 1), 15, 13, 7, 8)
      .plate(t3(WD), 15, 13, 5.7, 6)
      .r(t3(ruby), '15,18! 10,13 11,9 13,9 15,11! 17,9 19,10 20,13', 4)
      .d(BO[3], '12,11 13,10')
      .star(11, 7, 4)
      .l(GO[2], '16,1 16,3')
      .l(GO[1], '21,3 19,5');
  },
  n_last: (q: Ic) => {
    // The trumpet has an open bell, a hanging pennant and a point of light.
    q.s(t3(ruby), '5,12 15,9 18,19 14,17 11,23 7,21')
      .l(GO[2], '6,13 8,20 10,22')
      .l(GO[2], '13,12 16,18')
      .s(t3(GO), '1,13 13,8 18,1 20,3 23,16 19,15 14,12 2,16')
      .s(t3(GO, 1), '0,12 2,12 4,16 2,18')
      .l(GO[3], '4,12 13,8')
      .s(t3(GO, 1), '7,9 9,8 11,13 9,14')
      .facet(WD[0], '18,3 20,2 23,14 21,14 19,9')
      .gem(11, 16, 2, 3, GO)
      .star(15, 7, 4)
      .d(GO[3], '4,7 6,4 9,5');
  },
  n_rose: (q: Ic) => {
    q.plate(t3(ST), 12, 12, 11.6).hole(12, 12, 10.4);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8,
        x = 12 + Math.sin(a) * 7,
        y = 12 - Math.cos(a) * 7;
      q.o(t3(i % 2 ? ruby : dusk), x, y, 2.75).go(i % 2 ? ruby[3] : dusk[3], x, y, 0.96);
    }
    q.hoop(t3(GO), 12, 12, 3, 4.6).star(12, 12, 4, GO[3], 4);
  },
  n_hammer: (q: Ic) => {
    q.s(t3(WD, 1), '1,20 15,6 18,9 5,23').l(WD[0], '4,17 7,20').l(GO[2], '2,19 5,22');
    q.s(t3(ST), '6,7 13,1 23,11 17,18').facet(dusk[1], '9,8 14,4 21,11 16,16');
    q.s(t3(GO, 1), '4,7 12,0 15,3 7,10').s(t3(GO), '14,16 21,9 24,12 17,19');
    q.star(15, 10, 5, GO[3], 4).l(dusk[3], '18,21 22,22').d(GO[2], '13,20 15,22');
  },
  // ---- the Headsman
  h_line: (q: Ic) => {
    q.cowl(ruby, INK, 12, 1, 1.06).skull(12, 10, 0.97);
    q.facet(RD[1], '1,18 21,15 22,20 0,22');
    q.l(WHITE, '2,17 20,15').l(CK[2], '4,20 22,17').l(WHITE, '1,22 18,20').d(RD[3], '8,11 14,11');
  },
  h_roll: (q: Ic) => {
    q.g(RD[1], '1,3 18,8 17,18 0,19 6,16 1,12 8,12', false);
    q.skull(15, 11, 1.25).l(WHITE, '0,9 9,9').l(CK[2], '3,14 10,14');
    q.l(RD[3], '4,20 15,21 21,18').d(WHITE, '7,5 1,14 13,19');
  },
  h_rest: (q: Ic) => {
    rush(q, ruby, ST);
    q.l(WHITE, '2,13 7,13').l(CK[2], '0,17 10,17').l(RD[3], '3,21 7,21');
  },
  h_shadow: (q: Ic) => {
    q.cowl(['#161122', '#3d294f', '#91344f', '#fb795e'], WHITE, 12, 1, 0.87);
    q.s(t3(ruby), '1,8 6,16 17,16 23,10 20,19 11,23 5,20');
    q.g(WHITE, '1,8 5,14 11,17 18,16 23,10 20,17 13,20 6,18', false);
    q.l(RD[3], '2,7 4,10').d(RD[2], '1,13 4,19 20,7');
  },
  h_slab: (q: Ic) => {
    for (const x of [7, 16]) q.l(ST[2], `${x},0 ${x},7`).d(INK, `${x},2 ${x},5`);
    q.s(t3(ST), '3,6 21,6 21,12 3,21').facet(ST[3], '3,18 21,10 21,13 3,22');
    q.s(t3(WD), '2,5 22,5 22,8 2,8').d(GO[2], '5,6 18,6').l(RD[2], '7,20 7,22 9,21');
    q.gem(12, 7, 3, 4, ruby).star(17, 13, 3);
  },
  h_follow: (q: Ic) => {
    for (const [x, y, w] of [
      [4, 8, 1.5],
      [10, 5, 1.8],
      [18, 1, 2.8],
    ]) {
      q.s(t3(x === 18 ? ST : IR, x === 18 ? 1 : 0), `${x - w},${y + 4} ${x},${y} ${x + w},${y + 4} ${x + w},17 ${x - w},17`);
      q.l(GO[1], `${x - w - 2},16 ${x + w},16`, 2).l(WD[2], `${x - 1},18 ${x - 1},21`, 2);
    }
    q.l(WHITE, '16,5 16,14').star(19, 6, 3).gem(18, 17, 2, 3, ruby);
  },
  h_calm: (q: Ic) => {
    q.hoop(t3(IR, 1), 12, 11, 7, 8.6);
    q.s(t3(ST, 1), '10,5 12,0 14,5 14,13 10,13').facet(ST[1], '12,1 14,5 14,13 12,13');
    q.s(t3(GO), '3,10 12,12 21,10 20,14 4,14').s(t3(WD), '10,12 14,12 14,23 10,23');
    for (const x of [5, 9, 13, 17]) q.o(t3(ST), x + 1, 17, 2, 3);
    q.gem(12, 13, 2, 3, ruby).l(GO[2], '10,22 13,22');
  },
  h_rite: (q: Ic) => {
    q.hoop(t3(GO), 12, 10, 8, 9).r(t3(ruby), '12,23! 2,13 3,7 8,5 12,8! 16,5 21,7 22,13', 5);
    q.s(t3(BO, 1), '10,4 14,4 14,9 18,9 18,12 14,12 12,21 10,12 6,12 6,9 10,9');
    q.gem(12, 10, 2, 3, GO).d(BO[3], '5,8 17,6 6,13');
  },
  h_day: (q: Ic) => {
    for (let i = 0; i < 12; i++) q.spike(i % 2 ? RD[2] : GO[2], 12, 12, (i * TAU) / 12, 5, i % 2 ? 10 : 12, 2);
    q.go(INK, 12, 12, 7).skull(12, 12, 0.96);
    q.l(RD[2], '8,10 10,12').l(RD[2], '15,10 13,12').gem(12, 9, 1.6, 3, ruby);
  },
  h_block: (q: Ic) => {
    q.s(t3(WD), '1,15 19,15 19,23 1,23')
      .s(t3(WD, 1), '1,15 4,12 7,14 12,15 16,12 19,15 18,18 2,18')
      .l(WD[0], '4,18 4,22')
      .l(WD[0], '13,18 13,22')
      .l(WD[0], '16,18 16,21')
      .l(WD[1], '10,10 21,1', 3)
      .l(BO[2], '12,9 21,1')
      .s(t3(ST), '3,3 10,6 15,10 17,15 10,17 5,14 2,8')
      .facet(ST[3], '3,4 5,10 10,14 16,15 10,17 5,14 2,8')
      .facet(ST[0], '7,6 11,7 16,13 10,12')
      .gem(12, 9, 2, 3, GO)
      .l(RD[2], '5,14 8,16 8,21')
      .l(RD[3], '6,15 7,18')
      .d(BO[3], '4,10 5,11 15,5');
  },
  h_twin: (q: Ic) => {
    q.cowl(dusk, WHITE, 16, 1, 0.84).cowl(ruby, GO[3], 8, 4, 0.84);
    q.l(CK[2], '3,21 17,18 23,14').l(RD[3], '9,22 20,19');
  },
});

Object.assign(D, TALENTS);

const fields: Record<string, string> = {
  b_strike: '#944147',
  b_dash: '#457fc2',
  b_cast: '#6654b9',
  b_wrath: '#ce6629',
  m: '#586181',
  v: '#a57b45',
  n: '#6059ba',
  h: '#a12842',
  g: '#6c5e79',
};
const relic = ['#4d2a14', '#80501b', '#bd842a', '#eabd4f', '#fff0ae'];
const material: Record<string, string[]> = { h: CK, n: GO };

export const ICONS = Object.keys(D);

/** Bare icons keep their ink outline and have no glass behind them. */
export function icon(id: string, bare = false, W = IW): Img {
  // An evolved miracle inherits the original's glass. A duo gets one pane
  // from each patron, in the same order as on the card.
  const boon = BOON.get(id.replace(/^up_/, 'mi_'));
  const family = id.split('_')[0];
  const ramp = boon ? PATRONS[boon.p].ramp : (material[family] ?? relic);
  const q = new Ic(ramp, W);
  D[id](q, ramp);
  const glass = boon ? ramp[2] : (fields[id] ?? fields[family] ?? WALL[id.slice(0, 2)] ?? '#a25c2d');
  return enamel(q.c, id, glass, bare, boon?.p2 && PATRONS[boon.p2].ramp[2]);
}
