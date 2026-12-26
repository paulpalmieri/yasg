// The great blade of the Executioner: broad iron, widest where it cuts, blunt at the end, with a red thread through its hole.
// It is a solid of flat faces. Every picture of it is the same solid turned and lit again, so it stays one heavy thing however it flies.
import { Img } from '../png.ts';
import type { Fx } from '../fx.ts';
import { GREATS, SPINS, STANDS } from '../../../src/slice/greats.ts';
import { relief, type V } from './solid.ts';
type Add = (n: string, fps: number, frs: Fx[][]) => void;
type P2 = [number, number];
const TAU = Math.PI * 2, seq = (n: number) => [...Array(n).keys()];

/** Dark, worn iron from the deepest shadow to a worn edge. */ const IRON = ['#0b090e', '#17141c', '#262230', '#393444', '#534d5c', '#79717c', '#a79e9f'];
/** The ground edge: bone, never blue. */ const PALE = ['#6e6459', '#a0937f', '#cfc2a6', '#efe4c8', '#fffaf0'];
/** Blood red: the groove, the thread and the wrapped grip. */ const RED = ['#2a060d', '#4f0b17', '#841322', '#bb1e2e', '#ec4540'];
const INK = '#07050a', T = 4;
/** Where the light comes from: over the left shoulder of whoever looks. */ const SUN: V = [-.46, .74, .49];

// ---------------------------------------------------------------- the solid
// `w` is across, `u` along from the cutting end to the ring, `t` through it.
/** The side that cuts, from the end to the collar, and how far in the iron begins. */ const EDGE: [number, number, number][] = [[-27, 2, 9], [-25.5, 15, 8.6], [-21.5, 35, 7], [-18, 56, 5.4], [-16.5, 80, 3.4]];
/** The back, with two notches in it. */ const BACK: P2[] = [[24, 17], [23, 30], [19, 32.5], [22, 36], [20, 51], [16.6, 53], [19, 56], [17, 80]];
const along = (L: readonly (readonly number[])[], u: number, k = 0) => { let i = 0; while (i < L.length - 2 && L[i + 1][1] < u) i++; const a = L[i], b = L[i + 1], q = Math.max(0, Math.min(1, (u - a[1]) / (b[1] - a[1]))); return a[k] + (b[k] - a[k]) * q; };

/** A way to hold it: from the solid into the world, where `y` is up and `z` comes towards you. */
type Hold = (p: V) => V;
interface Look { /** Only the parts that glow. */ glow?: boolean; /** Cracked through. */ split?: boolean; /** Only what lies in this part of it. */ only?: (w: number, u: number) => boolean }
function solid(W: number, H: number, ox: number, oy: number, k: number, hold: Hold, look: Look = {}): Img {
  const world = (p: V) => hold([p[0] * k, p[1] * k, p[2] * k]);
  const { face, ink } = relief(W, H, p => { const [x, y, z] = world(p); return [ox + x, oy - .81 * y + .58 * z, .58 * y + .81 * z]; });
  const lit = (a: V, b: V, c: V, s: number) => { const [A, B, C] = [a, b, c].map(world), p = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], q = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) || 1; return s * (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) / l; };
  /** A flat face. `s` says which way it looks, `lift` makes it lighter or darker than the light alone would. */
  const plate = (pal: string[], s: number, lift: number, ...p: V[]) => {
    if (look.only && !look.only(p.reduce((q, v) => q + v[0], 0) / p.length, p.reduce((q, v) => q + v[1], 0) / p.length)) return;
    const l = Math.abs(lit(p[0], p[1], p[2], 1)) < 1e-9 ? 0 : lit(p[0], p[1], p[2], s), n = pal.length - 1; face(pal[Math.max(0, Math.min(n, Math.round((.42 + .5 * l) * n + lift)))], ...p);
  };
  const flat = (pal: string[], s: number, lift: number, up: number, ...p: P2[]) => plate(pal, 1, lift, ...(s > 0 ? p : [...p].reverse()).map(([w, u]): V => [w, u, s * (T + up)]));
  for (const s of [1, -1]) {
    /* the iron in slices, so that a piece of it can be cut out */ const cuts = [2, 3.5, 5, 8, 11, 14, 17, 23, 30, 32.5, 36, 43, 51, 53, 56, 64, 72, 80];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [a, b] = [cuts[i], cuts[i + 1]], wide = (u: number) => along(EDGE, u, 2), el = (u: number) => along(EDGE, u), end = (u: number) => (u < 17 ? -27 + (u - 2) / 15 * 51 : along(BACK, u)), upTo = (f: (u: number) => number) => (u: number) => Math.min(f(u), end(u)), mid = upTo(u => el(u) + wide(u) * .42), er = upTo(u => el(u) + wide(u)), back = (u: number) => Math.max(er(u), end(u) - 5 * Math.max(0, Math.min(1, (23 - u) / 6)));
      /** How thick it is there: nothing at the long edge and at the slanted end. */ const thick = (w: number, u: number) => T * Math.max(0, Math.min(1, (w - el(u)) / wide(u), u < 17 ? (end(u) - w) / 5 : 1));
      const strip = (l: (u: number) => number, r: (u: number) => number, pal: string[], lift: number) => { const q = ([[l(a), a], [r(a), a], [r(b), b], [l(b), b]] as P2[]).map(([w, u]): V => [w, u, s * thick(w, u)]); plate(pal, 1, lift, ...(s > 0 ? q : q.reverse())); };
      /* the long edge: a bright line, and behind it the ground steel. The slanted end is ground as well */ strip(el, mid, PALE, 1.5); strip(mid, er, PALE, -.9); strip(er, back, IRON, a > 60 ? .1 : -.25); if (a < 23) strip(back, end, PALE, -.4);
      if (a >= 17) {
        /* the groove runs through all of it */ if (a >= 17 && b <= 72) { const x = (q: number) => (u: number) => 2.4 - (u - 17) * .02 + q, up = (l: (u: number) => number, r: (u: number) => number, pal: string[], lift: number, h: number) => flat(pal, s, lift, h, [l(a), a], [r(a), a], [r(b), b], [l(b), b]); up(x(-3.6), x(3.6), IRON, -9, .14); up(x(-2.1), x(1.9), RED, .2, .2); }
      }
    }
    /* worn planes over the flat, and scratches along the cut */
    flat(IRON, s, .9, .06, [-15, 15], [-6, 15], [-3.5, 58], [-11, 58]); flat(IRON, s, -1, .06, [13, 27], [18.6, 27], [15, 79], [9, 79]); flat(IRON, s, 1.9, .1, [-14, 23], [-12.2, 21.6], [-5.6, 44], [-7.4, 44]); flat(IRON, s, 1.7, .1, [8, 20], [10, 20], [16, 28], [14, 28]);
    /* its end, blunt over the groove: a diamond, and the hole for the thread */ flat(IRON, s, -9, .22, [2.2, 63], [7.6, 69.5], [2, 76], [-3.6, 69.5]); flat(IRON, s, 2.2, .26, [2.2, 64.4], [6, 69.5], [2, 74.6], [-2, 69.5]); flat(IRON, s, -9, .3, [2.2, 66], [4.8, 69.5], [2, 73], [-.8, 69.5]);
    flat(RED, s, 1.2, .4, [.8, 69], [3.4, 69], [4.2, 80], [0, 80]);
    if (look.split) for (const [a, b, c, d] of [[-24, 26, -5, 32], [-5, 32, 3, 24], [3, 24, 23, 35], [-18, 56, 1, 53], [1, 53, 18, 63], [-5, 32, 1, 53], [7, 10, 3, 24]]) { const l = Math.hypot(c - a, d - b), x = (d - b) / l * 1.1, y = -(c - a) / l * 1.1; for (const [m, pal, up] of [[1.7, RED, .5], [.7, PALE, .6]] as const) flat([...pal], s, 9, up, [a - x * m, b - y * m], [c - x * m, d - y * m], [c + x * m, d + y * m], [a + x * m, b + y * m]); }
  }
  /* its back and its end have a thickness */
  plate(IRON, 1, 0, [24, 17, T], [18.6, 17, T], [18.6, 17, -T], [24, 17, -T]);
  for (let i = 0; i + 1 < BACK.length; i++) { const [a, b] = [BACK[i], BACK[i + 1]]; plate(IRON, 1, .7, [a[0], a[1], T], [a[0], a[1], -T], [b[0], b[1], -T], [b[0], b[1], T]); }
  const box = (pal: string[], lift: number, w: number, u0: number, u1: number, t: number, w1 = w, t1 = t) => {
    const a: V[] = [[-w, u0, t], [w, u0, t], [w, u0, -t], [-w, u0, -t]], b: V[] = [[-w1, u1, t1], [w1, u1, t1], [w1, u1, -t1], [-w1, u1, -t1]]; plate(pal, 1, lift, a[0], a[3], a[2], a[1]); plate(pal, 1, lift, ...b); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; plate(pal, 1, lift, a[i], a[j], b[j], b[i]); }
  };
  /* collar, grip and ring */
  box(IRON, .2, 18, 78.5, 81, 5.4, 22, 7.4); box(IRON, .9, 22, 81, 86, 7.4); box(PALE, -1.7, 22.5, 82.6, 84.2, 7.8); box(IRON, .1, 22, 86, 88.6, 7.4, 8, 5);
  for (let i = 0; i < 4; i++) { box(RED, -.5, 4.8, 88 + i * 4.6, 91.6 + i * 4.6, 4.2); box(RED, -2, 4, 91.6 + i * 4.6, 92.6 + i * 4.6, 3.4); } box(IRON, .8, 6.6, 106, 109, 5.4);
  for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const c = (j: number, r: number): V => [Math.cos((j + .5) / 8 * TAU) * r, 114.4 + Math.sin((j + .5) / 8 * TAU) * r, s * 2.4]; plate(IRON, 1, 1.6, ...(s > 0 ? [c(i, 3), c(i, 6.8), c(i + 1, 6.8), c(i + 1, 3)] : [c(i + 1, 3), c(i + 1, 6.8), c(i, 6.8), c(i, 3)])); if (s > 0) { const q = (j: number, r: number, t: number): V => { const v = c(j, r); return [v[0], v[1], t]; }; plate(IRON, 1, .6, q(i, 6.8, 2.4), q(i, 6.8, -2.4), q(i + 1, 6.8, -2.4), q(i + 1, 6.8, 2.4)); } }
  const im = new Img(W, H), at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? undefined : ink[x + y * W]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y); if (look.glow) { if (c && RED.includes(c) && y > 0) im.hex(x, y, '#ffffff'); continue; } if (c) im.hex(x, y, c); else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) im.hex(x, y, INK); }
  return im;
}

// ---------------------------------------------------------------- its pictures
/** Upright with the cutting end down. `lean` in the picture, `yaw` round itself, and `deep` in the ground. */
const upright = (k: number, lean: number, yaw: number, deep: number): Hold => ([w, u, t]) => { const x = w * Math.cos(yaw) + t * Math.sin(yaw), z = -w * Math.sin(yaw) + t * Math.cos(yaw), y = (u - deep * k) * 1.12, c = Math.cos(lean), s = Math.sin(lean); return [x * c + y * s, y * c - x * s, z]; };
const room = (k: number) => { const W = Math.ceil(230 * k), H = Math.ceil(210 * k); return { W, H, ox: Math.floor(W / 2), oy: Math.floor(H * .62) }; };
/** In the ground: everything under the floor is cut away, along the crack it stands in. */
function stand(i: number, f: number, glow = false, split = false): Fx {
  const { size: k } = GREATS[i], q = room(k), side = f % 2 ? -1 : 1, lean = STANDS[f >> 1] * side, im = solid(q.W, q.H, q.ox, q.oy, k, upright(k, lean, .34 * side, 13), { glow, split, only: glow ? (_w, u) => u < 78 : undefined }); const reach = 26 * k;
  for (let y = 0; y < q.H; y++) for (let x = 0; x < q.W; x++) { const dx = (x + .5 - q.ox) / reach, floor = q.oy + 2 * k - dx * dx * 3 * k + ((x * 7 % 5) - 2) * .5; if (y > floor) im.d[(y * q.W + x) * 4 + 3] = 0; }
  return { col: im, ox: q.ox, oy: q.oy };
}
/** On its way down: a little askew, with its end just over the floor. */
const falling = (i: number): Fx => { const k = GREATS[i].size, q = room(k); return { col: solid(q.W, q.H, q.ox, q.oy, k, upright(k, .05, .3, 2)), ox: q.ox, oy: q.oy }; };
/** Thrown: it lies in the air and turns, and one side hangs lower, as heavy things do. */
function spin(i: number, f: number): Fx {
  const k = GREATS[i].size, q = room(k), a = f / SPINS * TAU, c = Math.cos(a), s = Math.sin(a), bank = .3, cb = Math.cos(bank), sb = Math.sin(bank);
  /* it turns round where its weight is, near the cutting end */ return { col: solid(q.W, q.H, q.ox, Math.floor(q.H / 2), k, ([w, u, t]) => { const l = u - 46 * k, x = l * s + w * c, z = l * c - w * s; return [x * cb + t * sb, x * sb - t * cb, z]; }), ox: q.ox, oy: Math.floor(q.H / 2) };
}
/** Six pieces it breaks into, each turning over in the air. */
const PARTS: ((w: number, u: number) => boolean)[] = [(w, u) => u < 23 && w < 0, (w, u) => u < 36 && w >= 0, (w, u) => u >= 23 && u < 56 && w < 0, (w, u) => u >= 36 && u < 56 && w >= 0, (_w, u) => u >= 56 && u < 78, (_w, u) => u >= 78], MID: P2[] = [[-14, 13], [12, 24], [-12, 40], [10, 46], [0, 68], [0, 98]];
function shard(i: number, f: number): Fx { const a = f / 6 * TAU, c = Math.cos(a), s = Math.sin(a), [mw, mu] = MID[i], only = PARTS[i]; return { col: solid(80, 80, 40, 40, .9, ([w, u, t]) => { const x = w - mw * .9, y = u - mu * .9; return [x * c - y * s, (x * s + y * c) * 1.05, t]; }, { only }), ox: 40, oy: 40 }; }

/** Split ground. `front` is the rubble that stands before the blade and hides where it goes in. */
function ground(i: number, front: boolean): Fx {
  const k = GREATS[i].size, W = Math.ceil(150 * k) | 1, H = Math.ceil(80 * k) | 1, cx = W >> 1, cy = H >> 1, { face, ink } = relief(W, H, ([x, y, z]) => [cx + x * k, cy - .81 * y * k + .58 * z * k, .58 * y + .81 * z]), DUST = ['#0a080c', '#1a171d', '#2c2830', '#47414a', '#686069', '#8f8683'], rnd = (n: number) => { const q = Math.sin(n * 127.1 + 31.7) * 43758.5; return q - Math.floor(q); };
  if (!front) { /* long cracks, widest where it went in, and a dark mouth */
    const arms: [number, number][] = [[.05, 66], [.62, 34], [1.2, 30], [2.05, 36], [2.75, 40], [3.2, 64], [3.9, 32], [4.55, 34], [5.6, 38]];
    for (const [n, [a, l]] of arms.entries()) { let x = 0, z = 0, d = a; const steps = 5; for (let j = 0; j < steps; j++) { const w = 4.6 * (1 - j / steps), w1 = 4.6 * (1 - (j + 1) / steps), nx = x + Math.cos(d) * l / steps, nz = z + Math.sin(d) * l / steps, sx = -Math.sin(d), sz = Math.cos(d); face(DUST[3], [x + sx * (w + 1.6), 0, z + sz * (w + 1.6)], [nx + sx * (w1 + 1.2), 0, nz + sz * (w1 + 1.2)], [nx, 0, nz], [x, 0, z]); face(DUST[0], [x + sx * w, .1, z + sz * w], [nx + sx * w1, .1, nz + sz * w1], [nx - sx * w1, .1, nz - sz * w1], [x - sx * w, .1, z - sz * w]); x = nx; z = nz; d = a + (rnd(n * 9 + j) - .5) * 1.1; } }
    face(DUST[0], ...seq(10).map((j): V => [Math.cos(j / 10 * TAU) * (27 + rnd(j) * 4), .2, Math.sin(j / 10 * TAU) * (11 + rnd(j + 40) * 3)]));
  }
  /* slabs of floor, thrown up round it and leaning away: broken stone with a lit top and a dark face */
  for (let j = 0; j < 11; j++) {
    const a = (j + .3 + rnd(j) * .5) / 11 * TAU, z0 = Math.sin(a), before = z0 > .05; if (before !== front) continue;
    const r = 1 + rnd(j + 7) * .16, x = Math.cos(a) * 31 * r, z = z0 * 14 * r, w = 3.5 + rnd(j + 3) * 6, d = 3 + rnd(j + 5) * 2.4, h = (front ? 4 : 5) + rnd(j + 17) * (front ? 7 : 9), lx = Math.cos(a) * 6, tw = (rnd(j + 23) - .5) * .5;
    const P = (q: number, y: number, e: number): V => [x + Math.cos(tw) * q + lx * y / h, y, z + Math.sin(tw) * q + e + z0 * 4 * y / h], top = h * (.7 + rnd(j + 31) * .3), A = P(-w, 0, d), B = P(w, 0, d), C = P(w * .8, h, d * .5), D = P(-w * .7, top, d * .5), E = P(w * .9, h * .9, -d), F = P(-w * .8, top * .9, -d), G = P(w, 0, -d), I = P(-w, 0, -d);
    face(DUST[2], A, B, C, D); face(DUST[4], D, C, E, F); face(DUST[1], B, G, E, C); face(DUST[3], A, D, F, I); face(DUST[5], D, C, P(w * .82, h, d * .1), P(-w * .72, top, d * .1));
  }
  const im = new Img(W, H), at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? undefined : ink[x + y * W]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y); if (c) im.hex(x, y, c); else if (front && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) im.hex(x, y, INK); } return { col: im, ox: cx, oy: cy };
}

/** Everything of his on the effects sheet. */
export function sheet(add: Add) {
  GREATS.forEach((g, i) => {
    add('gb_stand_' + i, 1, [seq(g.stands * 2).map(f => stand(i, f))]); add('gb_glow_' + i, 1, [seq(2).map(f => stand(i, f, true))]); add('gb_fall_' + i, 1, [[falling(i)]]);
    add('gb_split_' + i, 1, [[ground(i, false), ground(i, true)]]); if (g.spins) add('gb_spin_' + i, 1, [seq(SPINS / g.spins).map(f => spin(i, f * g.spins))]);
  });
  add('gb_crack', 1, [[stand(1, 0, false, true), stand(1, 1, false, true)]]); add('gb_shard', 1, seq(6).map(i => seq(6).map(f => shard(i, f))));
}
