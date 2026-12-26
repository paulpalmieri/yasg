// The class shrine. Set the glass back in the stone so its leadwork still
// catches the light from the votives at the foot of the window.
import { at, fbm, frame, moved, rng, rot, TAU, type V3 } from '../math.ts';
import { Model } from '../mesh.ts';
import { render, type Style } from '../raster.ts';
import { styleA } from '../styleA.ts';
import type { Painted } from './knight.ts';

const { abs, cos, sin, PI } = Math;
const style: Style = { ...styleA, floor: true, mats: { ...styleA.mats,
  ashlar: { ramp: ['#12121a', '#24252f', '#3a3d49', '#565a65', '#7b7f86', '#a9aaa4'], edge: 1, bias: -.02 },
  gilt: { ramp: ['#1c1413', '#37251a', '#5a3f22', '#836131', '#a98849'], edge: 1 },
  brass: { ramp: ['#281719', '#4d2e22', '#7e4c2b', '#a67137', '#ce9c51', '#ffdb84'], spec: .32, gloss: 12, edge: 1, weight: 1.13 },
  rim: { ramp: ['#492122', '#875028', '#c18834', '#f3c76e', '#ffe79a'], weight: 1.45, glow: .17 },
  pewter: { ramp: ['#151624', '#2e2f40', '#47495f', '#646679', '#888a96', '#b5b4b1'], edge: 1 },
  indigo: { ramp: ['#131329', '#232449', '#34386e', '#454d8b', '#6178ac'] },
  ruby: { ramp: ['#480e22', '#851736', '#bd2b3a', '#fa6747', '#ffab5c'], glow: .55 },
  lapis: { ramp: ['#151c4e', '#253e92', '#4264b4', '#78b8f5', '#daf5ff'], glow: .66 },
  honey: { ramp: ['#53300e', '#8f4918', '#be761e', '#efae37', '#ffe195'], glow: .6 },
  jade: { ramp: ['#0d2f3c', '#166066', '#2c8a83', '#68c5af', '#c8eed2'], glow: .6 },
  pearl: { ramp: ['#bab2a3', '#f4e3ba', '#fff9d8'], glow: .95 },
  socket: { ramp: ['#090810', '#0f0b12'], weight: 1.35 },
} };
const origin = (x: number, y: number, z: number, pitch = 0, yaw = 0, roll = 0) => rot(frame([x, y, z]), pitch, yaw, roll);
const worn = (u: number, v: number) => ({ tone: (fbm(u * 7, v * 8, 3, 7) - .5) * .24 });
const panes = ['ruby', 'lapis', 'jade', 'honey'];

// Fold the four petals into one octant. The dark gaps between diamonds
// belong to the backing, so they stay sharp at the final sprite size.
function glass(u: number, v: number) {
  const x = (u - .5) * 56, y = (v - .5) * 56, r = Math.hypot(x, y);
  if (r > 28) return { cut: true };
  const h = Math.min(abs(x), abs(y)), l = Math.max(abs(x), abs(y));
  if (r < 6 || l - h < 1) return;
  const petal = Math.hypot(l - 13.6, h);
  if (petal > 10.9 && petal < 12.5) return { mat: 'gilt', tone: -.11 };
  if (petal > 12.5) return r > 24 && abs(h - 12) < 3 ? { mat: 'indigo', tone: .24 } : undefined;
  const k = sin((l + h) * .57) * sin((l - h) * .57);
  if (abs(k) < .19 || petal > 9.9) return;
  const quadrant = Math.round((Math.atan2(y, x) + TAU) / (PI / 2)) % 4;
  return { mat: panes[quadrant], tone: (k < 0 ? -.36 : -.18) + .045 * (1 - petal / 11) };
}

export function roseWindow(): Painted {
  const m = new Model();
  const face = origin(1, 34, -4, -.54, -.055, -.065);
  const point = (x: number, y: number, d = 0) => at(face, [x, y, d]);
  for (const s of [-1, 1]) {
    const foot = origin(s * 24, 0, 1, .04, s * .23, .03 * s);
    m.box('ashlar', moved(foot, [0, 1, 0]), [10.5, 2.1, 10], { frag: worn });
    m.box('ashlar', moved(foot, [0, 5, 0]), [9, 1.9, 8.5], { frag: worn });
    m.loft('ashlar', foot, [
      { y: 5, rx: 9, rz: 8 }, { y: 10, rx: 7, rz: 6 }, { y: 19, rx: 7, rz: 6 },
      { y: 23, rx: 9, rz: 7 }, { y: 26, rx: 8, rz: 7 },
    ], { seg: 8, flat: true, frag: worn });
    for (let i = 0; i < 3; i++) {
      const fin = origin(s * (29 + i * 3), 14 + i * 4, -1, 0, 0, -s * (.55 + i * .15));
      m.plate('ashlar', fin, [[0, -12], [4, 1], [0, 13], [-4, 3]], 3.1, { ridge: true, frag: worn });
      m.ball('brass', moved(fin, [0, 8, 2]), 1.4);
    }
  }
  m.box('ashlar', origin(0, 3, -4), [21, 4, 11], { frag: worn });
  m.box('ashlar', origin(0, 8, -3), [22, 2.2, 12], { frag: worn });

  const ring = (r: number, w: number, z: number, mat: string) => m.grid(mat, 90, 8, (u, v) => {
    const radius = r + w * cos(TAU * v);
    return point(radius * cos(u * TAU), radius * sin(u * TAU), z + w * sin(TAU * v));
  }, { wrap: true, frag: worn });
  ring(31, 3.8, 0, 'ashlar');
  ring(32, .82, 3.3, 'gilt');
  ring(27.5, 1.35, 2.4, 'pewter');
  m.grid('socket', 2, 2, (u, v) => point(56 * (u - .5), 56 * (v - .5)), { frag: glass });

  for (let i = 0; i < 4; i++) {
    const f = rot(face, 0, 0, i * PI / 2);
    for (const s of [-1, 1]) {
      const path: V3[] = [];
      for (let j = 0; j <= 20; j++) {
        const t = j / 20;
        path.push(at(f, [4 + 20 * t, s * (2 + 8.8 * sin(t * PI) ** .76 - 2 * t), 2]));
      }
      m.tube('gilt', path, t => .92 + t ** 4 * .5);
    }
    m.ball('rim', moved(f, [25, 0, 3]), [1.4, 1.4, 1.1]);
    m.plate('brass', moved(f, [31, 0, 3]), [[0, -3], [7, 0], [0, 3], [-3, 0]], 1.3, { ridge: true });
    const diagonal = rot(f, 0, 0, PI / 4);
    m.limb('pewter', at(diagonal, [14, 0, 1]), at(diagonal, [28, 0, 1]), 1.5, 2.6);
    m.ball('brass', moved(diagonal, [21, 0, 3]), 2.35);
  }
  ring(6.6, 1.1, 3.1, 'brass');
  m.ball('gilt', moved(face, [0, 0, 2]), [6, 6, 2]);
  for (const a of [0, PI / 2]) m.plate('rim', rot(moved(face, [0, 0, 4]), 0, 0, a), [[0, 10], [-2.2, 0], [0, -10], [2.2, 0]], 1, { ridge: true });
  m.ball('pearl', moved(face, [0, 0, 5.4]), 2.3);

  // Loose stones around the foot of the shrine.
  const rand = rng(51);
  for (let i = 0; i < 17; i++) {
    const a = rand() * PI, k = .83 + rand() * .28, size = 1 + rand() * 2.9;
    const rock = origin(cos(a) * 41 * k, size * .43, sin(a) * 17 * k, .2 - rand() * .55, rand() * 3, .33 - rand() * .8);
    m.box(i % 6 ? 'ashlar' : 'stone', rock, [size * 1.3, size * .7, size * .85], { frag: worn });
    if (i % 3 === 0) m.box('ashlar', moved(rock, [3, 0, 2]), [1.4, 1.3, 1.6]);
  }
  const { col, nrm, sh, ox, oy, sx, sy } = render(m, 0, style, 192);
  return { col: col.d, nrm: nrm.d, shade: sh.d, w: col.w, h: col.h, sw: sh.w, sh: sh.h, ox, oy, sx, sy, hx: 0, hy: 0 };
}
