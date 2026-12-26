// The sword in the stone that stands in the camp, and the three swords you
// choose from there. Steel is painted in its own upright space
// (u across, v up from the point), then sampled once per pixel, so a leaning
// blade keeps hard edges and never a blurred one.
import { Img } from '../img.ts';
import { frame, hash2, noise, rot, TAU } from '../math.ts';
import { Model } from '../mesh.ts';
import { render, type Baked, type Style } from '../raster.ts';
import { styleA } from '../styleA.ts';
import type { ArmId } from '../../../src/sim/arms.ts';
import { FORESHORTEN, groundPaint, STONE } from './courtyard.ts';
import type { Painted } from './knight.ts';

/** Dark to light. The first one is only for joints and undersides. */
const RAMP = {
  steel: ['#0d0c15', '#1d1f2d', '#30354a', '#474f66', '#667087', '#8a95a5', '#b2bac0', '#d9dcd8', '#fbf7e8'],
  old: ['#0d0d15', '#1a1d29', '#2a303e', '#3d4553', '#535d69', '#6d7880', '#8c969a', '#b3b8b4', '#dcd9c8'],
  black: ['#0a0a10', '#14141d', '#20222f', '#303546', '#454d61', '#626c80', '#8a95a4', '#bec5c8', '#f4f1e4'],
  gold: ['#1b0f10', '#3a1e16', '#65391c', '#965e24', '#c48a36', '#eabd4f', '#ffe08c', '#fff6d2'],
  bronze: ['#170f11', '#2f1d19', '#4f3121', '#744a2b', '#9a6a3c', '#c08e54', '#e2ba7c', '#fae7b8'],
  silver: ['#10111b', '#262a3b', '#434a60', '#677187', '#919cac', '#bcc5cb', '#e4e7e2', '#ffffff'],
  wine: ['#14080d', '#2b0f18', '#481722', '#6b2029', '#8f2f30', '#b5493b', '#d8745a'],
  hide: ['#110b0d', '#241516', '#3c241d', '#583726', '#785033', '#9c7046', '#c39a68'],
  night: ['#0b0a11', '#171723', '#272a3b', '#3b4157', '#565f78', '#7d889c'],
  iron: ['#0b0b12', '#191b26', '#2c303e', '#4a505f', '#7d8590', '#aeb3b3'],
  rust: ['#160e11', '#2f1d1b', '#523022', '#7b4a2e', '#a4683f'],
} as const;
type Ramp = readonly string[];
/** One point of a thing: its colours, how light, which way it faces, and whether it shines by itself. */
interface Ink { ramp: Ramp; k: number; nx?: number; nz?: number; glow?: number }
type Layer = (u: number, v: number) => Ink | null;
const OUTLINE = '#07060c';
const ink = (ramp: Ramp, k: number, nx = 0, nz = 1, glow = 0): Ink => ({ ramp, k, nx, nz, glow });

/** Paints the layers, the last one on top. Whatever lies over something else
 * throws a short shadow down on it. `lean` turns it about its foot. */
function forge(w: number, h: number, ox: number, oy: number, lean: number, layers: Layer[]) {
  const col = new Img(w, h), nrm = new Img(w, h);
  const c = Math.cos(lean), s = Math.sin(lean), top = new Int8Array(w * h).fill(-1), inks: (Ink | null)[] = Array(w * h).fill(null);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x + .5 - ox, Y = oy - y - .5, u = X * c + Y * s, v = Y * c - X * s;
    for (let i = layers.length - 1; i >= 0; i--) {
      const q = layers[i](u, v);
      if (q) { top[y * w + x] = i; inks[y * w + x] = q; break; }
    }
  }
  const at = (x: number, y: number) => x < 0 || y < 0 || x >= w || y >= h ? -1 : top[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, q = inks[i], me = top[i];
    if (!q) {
      const next = [i - 1, i + 1, i - w, i + w].find((j, n) => at(x + [-1, 1, 0, 0][n], y + [0, 0, -1, 1][n]) >= 0 && inks[j]);
      if (next === undefined) continue;
      const n = inks[next]!;
      col.hex(x, y, OUTLINE); nrm.set(x, y, 128 + Math.round((n.nx ?? 0) * 100), 190, 0);
      continue;
    }
    // Two rows under an overhang are dark, the next two half so.
    let k = q.k;
    if (!q.glow) {
      if (at(x, y - 1) > me || at(x, y - 2) > me) k -= 3;
      else if (at(x, y - 3) > me || at(x, y - 4) > me) k -= 1.4;
      if (at(x - 1, y) > me || at(x + 1, y) > me) k -= 1.2;
    }
    col.hex(x, y, q.ramp[Math.max(0, Math.min(q.ramp.length - 1, Math.round(k)))]);
    nrm.set(x, y, 128 + Math.round((q.nx ?? 0) * 110), 128 + Math.round((q.nz ?? 1) * 80), Math.round((q.glow ?? 0) * 255));
  }
  return { col, nrm, w, h, ox, oy };
}

// ---------------------------------------------------------------- pieces of a sword
interface Steel {
  ramp: Ramp; /** Point and guard. */ from: number; to: number; /** Half the width, from 0 at the point to 1 at the guard. */ half: (t: number) => number; /** How long the point is. */ tip: number;
  /** The engraved channel: half its width, and where it begins and ends. */ groove?: { half: number; from: number; to: number };
  /** How far the darker side of the blade begins from the middle. */ ridge?: number; /** Where the bevel begins, as a share of the half width. */ bevel?: number;
  /** Dents in the edges: height, depth, side. */ nicks?: [number, number, number][]; /** Reflections: height of the middle, how wide, how strong. */ sheen?: [number, number, number][];
  /** Long scratches: height, where across it begins, how far it runs, how steep. */ scars?: [number, number, number, number][]; seed?: number; rust?: number;
}
function blade(o: Steel): Layer {
  const { ramp, from, to, tip, groove: g, ridge = 0, bevel = .62, nicks = [], sheen = [], scars = [], seed = 1, rust = 0 } = o;
  return (u, v) => {
    if (v < from || v > to) return null;
    const t = (v - from) / (to - from), e = v - from < tip ? Math.sin(Math.min(1, (v - from) / tip) * Math.PI * .5) ** .82 : 1;
    let w = o.half(t) * e;
    for (const [y, d, side] of nicks) if (side * u > 0) w -= Math.max(0, d - Math.abs(v - y) * .8);
    if (Math.abs(u) > w) return null;
    const left = u < ridge, a = Math.abs(u) / w;
    if (g && Math.abs(u) < g.half && v > g.from && v < g.to) {
      // The wall on the right of a channel catches what the left one does not.
      const q = u / g.half;
      return ink(ramp, q < -.4 ? 0 : q < .45 ? 1 : 3, -q * .5, .9);
    }
    let k: number, nx: number;
    if (w - Math.abs(u) < 1.05) { k = left ? 7.6 : 4.6; nx = left ? -.75 : .75; }
    else if (a > bevel) { k = left ? 5.7 : 2.6; nx = left ? -.45 : .5; }
    else { k = left ? 4.5 : 3.6; nx = left ? -.12 : .16; }
    if (g && v > g.from && v < g.to && Math.abs(u) < g.half + 1) k += u < 0 ? 1.4 : -1;
    // Long slanting reflections with a hard edge on their upper side.
    const s = v + u * 1.15;
    for (const [mid, wide, much] of sheen) if (Math.abs(s - mid) < wide / 2) k += much;
    for (const [y, x, long, steep] of scars) if (u > x && u < x + long) {
      const d = v - y - (u - x) * steep; if (d >= 0 && d < 1.2) k -= 2.4; else if (d < 0 && d > -1.1) k += 1.5;
    }
    const wear = hash2(Math.floor(u + 60) >> 1, Math.floor(v) >> 2, seed);
    if (wear < .06) k -= .9; else if (wear > .975) k += .9;
    if (rust) {
      const low = Math.max(0, 1 - (v - from) / 46), high = Math.max(0, 1 - (to - v) / 24);
      if (noise(u * .3 + 9, v * .16, seed + 5) + Math.max(low, high * .8) * .42 > 1.08 - rust * .2) return ink(RAMP.rust, 1 + k * .42, nx);
    }
    return ink(ramp, k, nx);
  };
}
/** A bar across the sword. `mid` and `half` say where it lies and how thick it is, by the distance from the middle. */
function bar(ramp: Ramp, span: number, mid: (a: number) => number, half: (a: number) => number, o: { line?: boolean; studs?: number[] } = {}): Layer {
  return (u, v) => {
    const a = Math.abs(u); if (a > span) return null;
    const m = mid(a), h = half(a), q = (v - m) / h; if (Math.abs(q) > 1) return null;
    if (o.studs?.some(s => Math.hypot(a - s, v - m) < 1.5)) return ink(ramp, u < 0 ? 7 : 5);
    let k = h - (v - m) < 1.05 && q > 0 ? 6 : q > .3 ? 4.6 : q > -.35 ? 3.5 : 2;
    if (o.line && Math.abs(v - m) < .55 && a > 5 && a < span - 4) k = 1;
    if (span - a < 1.05) k += u < 0 ? 1.4 : -1;
    k += u < 0 ? .5 : -.45;
    return ink(ramp, k, u < 0 ? -.2 : .2, .9 - q * .35);
  };
}
/** What the hand holds: a wrap that winds up it, thinner in the middle than at its ends. */
function grip(ramp: Ramp, from: number, to: number, half: (t: number) => number, turn = 5, slope = .55): Layer {
  return (u, v) => {
    if (v < from || v > to) return null;
    const w = half((v - from) / (to - from)); if (Math.abs(u) > w) return null;
    const q = u / w, f = ((v + u * slope) % turn + turn) % turn;
    return ink(ramp, (q < -.72 ? 3 : q < -.1 ? 4.6 : q < .5 ? 3.4 : 1.8) - (f < 1.05 ? 2.2 : f < 2.2 ? -.5 : 0), q * .7);
  };
}
/** A collar round the grip or the blade. */
const collar = (ramp: Ramp, from: number, to: number, w: number): Layer => (u, v) =>
  v < from || v > to || Math.abs(u) > w ? null : ink(ramp, (to - v < 1.05 ? 5.6 : 3.6) + (u < -w * .3 ? 1 : u > w * .4 ? -1.5 : 0), u / w * .6);
/** A round knob, lit from the upper left. */
const knob = (ramp: Ramp, cx: number, cy: number, r: number, k = 0): Layer => (u, v) => {
  const x = (u - cx) / r, y = (v - cy) / r, d = Math.hypot(x, y); if (d > 1) return null;
  const l = (-x * .62 + y * .74); return ink(ramp, 3.4 + k + l * 2.7 + (l > .72 && d < .92 ? 1 : 0), x * .7, .8 - y * .3);
};
/** A flat wheel with a rim, seen from in front. */
const wheel = (ramp: Ramp, cx: number, cy: number, r: number, inner: Ramp = ramp): Layer => (u, v) => {
  const x = u - cx, y = v - cy, d = Math.hypot(x, y); if (d > r) return null;
  const l = (-x * .62 + y * .74) / Math.max(1, d);
  if (d > r - 2.1) return ink(ramp, 4.3 + l * 2.4, x / r * .5);
  if (d > r - 3.2) return ink(ramp, 1.2 - l, -x / r * .4);
  return ink(inner, 2.6 - l * .9, 0);
};
/** A sign drawn as rows of text, its middle at cx, cy. Upright, however the sword leans. */
function sign(rows: string[], ramp: Ramp, tones: Record<string, number>, cx: number, cy: number, glow = 0): Layer {
  const w = rows[0].length, h = rows.length;
  return (u, v) => { const k = tones[rows[Math.floor(cy + h / 2 - v)]?.[Math.floor(u - cx + w / 2)]]; return k === undefined ? null : ink(ramp, k, 0, 1, glow); };
}

// ---------------------------------------------------------------- the three swords
/** The sizes they are painted in, in rows from the point to the pommel of the longest. The first is for the page of the great sword (`arm_…`), the second for a card (`armS_…`). */
export const ARM_SIZES = [168, 104] as const;
/** The measures below are for this many rows. */
const FULL = 188;
const SUN = ['...#...', '..#o#..', '.#oOo#.', '#oOOOo#', '.#oOo#.', '..#o#..', '...#...'];
const GEM = ['.#.', '#o#', '.#.'];
const SUNK = { '#': 1, o: 5, O: 7 };

/** Wide and straight: a flat cross of a guard, a wheel at the end, nothing that bends. */
function greatsword(k: number): Layer[] {
  const g = 118 * k, w = 11.6 * k, end = 164 * k, big = k > .8;
  return [
    blade({ ramp: RAMP.steel, from: 0, to: g, half: t => w * (.9 + .1 * t), tip: 21 * k, groove: { half: Math.max(1.5, 2.9 * k), from: 36 * k, to: g }, bevel: .66, sheen: [[96 * k, 15 * k, 1], [84 * k, 3 * k, 1], [42 * k, 19 * k, .9], [10 * k, 9 * k, .8]], seed: 3, nicks: big ? [[71, 1.8, -1], [48, 1.5, 1], [88, 1.3, 1]] : [] }),
    grip(RAMP.wine, g + 8 * k, end - 11 * k, t => (3.9 - Math.sin(t * Math.PI) * -.5) * k, 4.6 * Math.max(.8, k)),
    collar(RAMP.gold, g + 22 * k, g + 25 * k, 5 * k),
    bar(RAMP.gold, 27 * k, () => g + 4 * k, a => (a > 21 * k ? 5.4 : a > 18.6 * k ? 3 : 3.8) * k, { line: big, studs: big ? [24] : [] }),
    (u, v) => { const y = v - g - 3 * k, a = Math.abs(u) / k; return y > 7 * k || y < -13 * k || a > (y > 0 ? 7.5 : 7.5 + y / k * .56) ? null : ink(RAMP.gold, (a > (y > 0 ? 6.3 : 6.1 + y / k * .56) ? 5.6 : 3.4) + (u < 0 ? .7 : -1), u * .05); },
    ...(big ? [sign(SUN, RAMP.gold, SUNK, 0, g + 3.5)] : [sign(GEM, RAMP.gold, SUNK, 0, g + 2.5)]),
    wheel(RAMP.gold, 0, end - 6 * k, 8.6 * k, RAMP.wine),
    ...(big ? [sign(['..#..', '.#o#.', '#oOo#', '.#o#.', '..#..'], RAMP.gold, SUNK, 0, end - 6)] : []),
  ];
}
/** Thin as a needle, and nearly all of it is reach. The hand sits behind a cup. */
function rapier(k: number): Layer[] {
  const g = 132 * k, end = 175 * k, big = k > .8, cup = g + 1 * k, bow = (u: number, v: number) => {
    // The bow swings from the cup to the pommel, on the side of the fingers.
    const t = (v - cup - 4 * k) / (end - 8 * k - cup - 4 * k); if (t < 0 || t > 1) return null;
    const x = (11.5 * Math.sin(Math.pow(t, .72) * Math.PI) ** .62 + 1) * k, d = u - x;
    return Math.abs(d) > (big ? 1.25 : .9) ? null : ink(RAMP.silver, (d < 0 ? 5.6 : 3.2), .4);
  };
  return [
    blade({ ramp: RAMP.steel, from: 0, to: g, half: t => (1.4 + 1.7 * t) * Math.max(.8, k), tip: 12 * k, ridge: .3, bevel: .5, sheen: [[118 * k, 9 * k, 1.6], [88 * k, 22 * k, 1.2], [46 * k, 14 * k, 1.6]], seed: 8 }),
    grip(RAMP.night, cup + 12 * k, end - 9 * k, t => (2.7 + Math.sin(t * Math.PI) * .9) * k, 3.2 * Math.max(.8, k), .4),
    bow,
    bar(RAMP.silver, 25 * k, a => cup + 12.5 * k + (a > 12 * k ? (a - 12 * k) * .16 : 0), a => (a > 22 * k ? 2.7 : 1.5) * Math.max(.8, k)),
    knob(RAMP.silver, -25 * k, cup + 14.6 * k, 2.9 * k), knob(RAMP.silver, 25 * k, cup + 14.6 * k, 2.9 * k),
    // The cup: a bowl with a rolled rim, pierced where the light comes through.
    (u, v) => {
      const y = (v - cup) / (12 * k), a = Math.abs(u); if (y < 0 || y > 1) return null;
      const w = 15.5 * k * Math.sqrt(Math.max(0, 1 - (1 - y) ** 2)); if (a > w) return null;
      const q = u / w, rim = y > .84; if (rim) return ink(RAMP.gold, (y > .92 ? 5.8 : 3) + (u < 0 ? .8 : -.8), q * .5);
      const hole = big && y > .34 && y < .68 && [-8, 0, 8].some(c => Math.abs(u - Math.round(c * k)) < 1.1 - (y > .5 ? .5 : 0));
      return hole ? ink(RAMP.silver, 0, 0) : ink(RAMP.silver, (q < -.75 ? 3.6 : q < -.2 ? 5.7 : q < .35 ? 4.2 : 2.3) + (y < .16 ? -1.4 : 0), q * .8, .9);
    },
    collar(RAMP.gold, cup - 5 * k, cup + 1.5 * k, 3.4 * k),
    knob(RAMP.silver, 0, end - 5 * k, 5.2 * k), collar(RAMP.gold, end - 11.5 * k, end - 9 * k, 3.6 * k),
    ...(big ? [sign(GEM, RAMP.gold, SUNK, 0, end + .5)] : []),
  ];
}
/** Too much of everything: a grip for two hands and room to spare, a guard that slopes like a roof, a blade that grows wider towards you. */
function claymore(k: number): Layer[] {
  const g = 126 * k, end = 188 * k, big = k > .8;
  const slope = (a: number) => g + 5 * k - Math.max(0, a - 5 * k) * .5;
  return [
    blade({ ramp: RAMP.black, from: 0, to: g, half: t => (t > .88 ? 8 : t > .85 ? 8 + (.88 - t) / .03 * 9 : 17 - (.85 - t) * 7.5) * k, tip: 46 * k, groove: { half: Math.max(1.5, 2.3 * k), from: 46 * k, to: g * .855 }, bevel: .56, sheen: [[92 * k, 20 * k, 1], [75 * k, 4 * k, 1], [34 * k, 13 * k, 1]], seed: 5, nicks: big ? [[69, 2.8, -1], [44, 1.8, -1], [86, 2.4, 1], [33, 1.6, 1]] : [[69 * k, 1.6, -1]], scars: big ? [[52, 3, 9, .5]] : [] }),
    grip(RAMP.hide, g + 9 * k, end - 9 * k, t => (4.6 - t * .7) * k, 5.4 * Math.max(.8, k), -.6),
    collar(RAMP.bronze, g + 30 * k, g + 34 * k, 5.4 * k),
    collar(RAMP.bronze, g * .868, g * .868 + 3.6 * k, 9.6 * k),
    bar(RAMP.bronze, 27 * k, slope, a => (4.3 - a / k * .05) * k, { line: big }),
    // Four rings at the end of each arm, as they hang on the real ones.
    ...[-1, 1].flatMap(s => { const x = s * 28.5 * k, y = slope(28 * k) - 1 * k, r = 3.1 * k; return [[0, r], [0, -r], [s * r, 0]].map(([a, b]) => knob(RAMP.bronze, x + a, y + b, 2.75 * k, s < 0 ? .3 : -.5)); }),
    (u, v) => { const y = (v - g - 4 * k) / k, a = Math.abs(u) / k, w = 7.8 - Math.abs(y) * .62; return Math.abs(y) > 9 || a > w ? null : ink(RAMP.bronze, (w - a < 1.2 ? 5.4 : 3.2) + (u < 0 ? .7 : -1), u * .05); },
    sign(big ? ['..#..', '.#o#.', '#oOo#', '.#o#.', '..#..'] : GEM, RAMP.wine, { '#': 0, o: 4, O: 6 }, 0, g + (big ? 4.5 : 3.5) * k),
    knob(RAMP.bronze, 0, end - 6 * k, 7.4 * k), collar(RAMP.bronze, end - 14 * k, end - 11.5 * k, 5 * k),
    ...(big ? [sign(GEM, RAMP.wine, { '#': 1, o: 5 }, .5, end - 6)] : []),
  ];
}
const PATTERN: Record<ArmId, (k: number) => Layer[]> = { g_sword: greatsword, g_even: rapier, g_hush: claymore };
/** Half as wide as the widest of them, in the first size. */
const WIDE = 37;
/** One of the three swords, point down, `h` rows tall. The anchor is its point. */
export function swordArt(id: ArmId, h: number = ARM_SIZES[0]) {
  const k = h / FULL, half = Math.ceil(WIDE * k) + 1;
  return { ...forge(half * 2 + 1, h + 6, half + .5, h + 4, 0, PATTERN[id](k)), ox: half };
}

/** The broken block a sword stands in on that page. Its anchor is the middle of the slot. */
export function armBase() {
  const w = 62, h = 21, ox = 31, oy = 5, col = new Img(w, h), S = STONEWORK.mats.slab.ramp;
  const left = [6, 4, 3, 2, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 2, 2, 4, 7, 11], right = [9, 5, 3, 2, 2, 0, 0, 1, 1, 0, 0, 0, 2, 2, 1, 1, 2, 3, 3, 5, 14];
  for (let y = 0; y < h; y++) for (let x = left[y]; x < w - right[y]; x++) {
    const flake = hash2(x >> 2, y >> 1, 17), e = x === left[y] || x === w - right[y] - 1, u = Math.abs(x - ox + .5) / 17, d = Math.hypot(u, (y - oy) / 2.3);
    const crack = Math.abs(x - 44 - Math.round(Math.sin(y * .9) * 1.4)) < 1 || y > 8 && Math.abs(x - 17 + (y >> 2)) < 1;
    let k = y < 9 ? 3 + (flake > .86 ? 1 : flake < .1 ? -1 : 0) - (x > 40 ? 1 : 0) : y === 9 ? 4 : y > 18 ? 0 : 2 - (x > 36 ? 1 : 0) + (flake > .9 ? 1 : 0);
    if (y === 0) k = 4; if (crack) k = y < 9 ? 1 : 0; if (y === 9 && crack) k = 1; if (e || y === h - 1) k = 0;
    if (d < 1) k = 0; else if (d < 1.28 && y > oy) k = 4;
    col.hex(x, y, y > 11 && flake < .12 && !e ? '#2f4426' : S[Math.max(0, k)]);
  }
  return { col, ox, oy };
}
/** An empty setting for a rune: a ring of worn stone round a dark hollow, with the ghost of a sign in it. */
export function runeSeat() {
  const w = 23, c = 11, col = new Img(w, w), S = STONEWORK.mats.slab.ramp;
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const a = x - c, b = y - c, d = Math.abs(a) + Math.abs(b) > 14.5 ? 99 : Math.max(Math.abs(a), Math.abs(b), (Math.abs(a) + Math.abs(b)) * .76); if (d > 11) continue;
    const l = -a * .6 - b * .8, flake = hash2(x >> 1, y >> 1, 33);
    const ghost = Math.abs(a) + Math.abs(b) === 4 || a === 0 && Math.abs(b) < 7 && Math.abs(b) > 4;
    col.hex(x, y, d > 10 ? S[0] : d > 7.4 ? S[l > 4 ? 4 : l > -3 ? 3 : 2 - (flake < .3 ? 1 : 0)] : d > 6.4 ? S[l > 0 ? 0 : 3] : ghost ? '#262a38' : l > 3 ? '#0c0c13' : '#12131c');
  }
  return { col, ox: c, oy: c };
}

// ---------------------------------------------------------------- the sword in the stone
// It stands in the camp among the other places you walk to, and is no taller than they are. A far larger one with chains and
// signs stood here first: it is kept in `saved/`, for a use of its own.
/** Rows above its foot: the stone it stands in, the guard, the top of the pommel. */
export const STEP = 9, GUARD = 53, CROWN = 85;
/** The channel in the blade, which carries the light. */
export const CHANNEL = { from: STEP + 6, to: GUARD - 8 };
const STAR = ['...#...', '...#...', '..#o#..', '##ooo##', '..#o#..', '...#...', '...#...'];
function great(): Layer[] {
  const g = GUARD;
  return [
    blade({ ramp: RAMP.old, from: 0, to: g + 2, half: t => 5.7 + 1.1 * t, tip: 1, groove: { half: 1.5, from: CHANNEL.from, to: CHANNEL.to }, bevel: .6, sheen: [[44, 9, 1], [35, 2.4, 1], [21, 8, .8]], nicks: [[24, 1.7, -1], [38, 1.3, 1], [30, 1.2, 1]], seed: 4, rust: .32 }),
    // Darker steel where the blade enters the guard.
    (u, v) => { const y = g - v, a = Math.abs(u), w = 7.6 - Math.max(0, y - 4) * 1.1; return y < 0 || y > 7 || a > w ? null : ink(a > w - 1.1 ? RAMP.bronze : RAMP.night, a > w - 1.1 ? (u < 0 ? 4.6 : 2.4) : u < 0 ? 2.8 : 1.7, u * .05); },
    grip(RAMP.wine, g + 4, CROWN - 11, t => 2.7 + Math.sin(t * Math.PI) * .5, 3.6, .7),
    collar(RAMP.bronze, g + 4, g + 6.4, 3.8), collar(RAMP.bronze, CROWN - 13.4, CROWN - 11, 3.6),
    bar(RAMP.bronze, 19, a => g + 2.6 - (a / 19) ** 2 * 1.8, a => a > 16.4 ? 3.7 : a > 14.8 ? 2 : 2.9, { line: false }),
    (u, v) => { const a = Math.abs(u), y = Math.abs(v - g - 2.4), d = a * .95 + y; return d > 5.6 ? null : ink(d < 2.4 ? RAMP.night : RAMP.bronze, d < 2.4 ? 1 : d > 4.4 ? (u < 0 ? 5.6 : 2.2) : u < 0 ? 4 : 2.8, u * .1); },
    wheel(RAMP.bronze, 0, CROWN - 6.6, 6.6, RAMP.night),
    sign(STAR, RAMP.bronze, { '#': 4.4, o: 6.4 }, 0, CROWN - 6.6),
  ];
}
/** The stone: two worn steps with moss in the joints, one corner gone. The same stone as the walls. */
const STONEWORK: Style = { ...styleA, mats: { ...styleA.mats,
  slab: { ramp: ['#12121a', '#24252f', '#3a3d49', '#565a65', '#7b7f86', '#a9aaa4'], edge: 1, bias: -.02 },
  slot: { ramp: ['#09090f', '#101018', '#181922'], weight: 1.2 },
} };
function stone(): Baked {
  const m = new Model(), eight = (cut: number) => (a: number) => { const q = TAU / 8, t = ((a % q) + q) % q - q / 2; return Math.cos(q / 2) / Math.cos(t) * (1 - cut * Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(a - .8), Math.cos(a - .8))) / .5)); };
  const worn = (seed: number) => (u: number, v: number) => { const n = noise(u * 26 + seed, v * 7, seed); return n > .8 ? { mat: 'moss', tone: -.1 } : { tone: (n - .5) * .34 }; };
  m.loft('slab', frame([0, 0, 0]), [{ y: 0, rx: 25.5, rz: 25.5 }, { y: 3.4, rx: 25.2, rz: 25.2 }, { y: 4.4, rx: 24, rz: 24 }], { shape: eight(.16), seg: 64, cap: true, frag: worn(3) });
  m.loft('slab', frame([0, 4.2, 0]), [{ y: 0, rx: 16.4, rz: 15.4 }, { y: 6.2, rx: 15.8, rz: 14.8 }, { y: 7.4, rx: 14.4, rz: 13.4 }], { shape: eight(.08), seg: 64, cap: true, frag: worn(8) });
  // The dark slit the blade goes into, and what broke off.
  m.box('slot', frame([0, 11.5, 0]), [8.6, .5, 2.6]);
  for (const [x, z, r, t] of [[21, 19, 2.6, .5], [27, 11, 1.8, 1.4], [-29, 7, 1.7, .2]]) m.box('slab', rot(frame([x, r * .5, z]), .2, t, .15), [r * 1.3, r * .7, r], { frag: worn(12) });
  return render(m, 0, STONEWORK, 96, .62);
}
/** The long shadow of something flat that stands upright, and what else lies in it. */
const [SX, SY, SZ] = styleA.ground, FALL = [-SX / SY / .788, -SZ / SY / .788 * FORESHORTEN];
function shadow(p: { col: Img; ox: number; oy: number }, more: Baked[] = []) {
  const W = 200, H = 110, ox = 70, oy = 70, d = new Uint8Array(W * H * 4); let x0 = W, x1 = 0, y0 = H, y1 = 0;
  const dot = (x: number, y: number) => { if (x < 0 || y < 0 || x >= W || y >= H) return; d.fill(255, (y * W + x) * 4, (y * W + x) * 4 + 4); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  for (let y = 0; y < p.col.h; y++) for (let x = 0; x < p.col.w; x++) if (p.col.a(x, y)) {
    const up = Math.max(0, p.oy - y), X = ox + x - p.ox + up * FALL[0], Y = oy + up * FALL[1];
    for (const e of [0, .5]) dot(Math.floor(X + e), Math.floor(Y - .4)), dot(Math.floor(X + e), Math.floor(Y + .6));
  }
  for (const b of more) for (let y = 0; y < b.sh.h; y++) for (let x = 0; x < b.sh.w; x++) if (b.sh.a(x, y)) dot(ox + x - b.sx, oy + y - b.sy);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) out.set(d.subarray(((y + y0) * W + x0) * 4, ((y + y0) * W + x0 + w) * 4), y * w * 4);
  return { sw: w, sh: h, sx: ox - x0, sy: oy - y0, shade: out };
}
const bare = (p: { col: Img; nrm: Img; ox: number; oy: number }): Painted => ({
  w: p.col.w, h: p.col.h, ox: p.ox, oy: p.oy, col: p.col.d, nrm: p.nrm.d, sw: 0, sh: 0, sx: 0, sy: 0, shade: new Uint8Array(0), hx: 0, hy: 0,
});
/** The sword and its stone in one picture. The anchor is the middle of the stone, on the floor. */
export function monolith(): Painted {
  const w = 80, h = 112, ox = 40, oy = 92, base = stone(), steel = forge(w, h, ox + .5, oy + 1, 0, great());
  // Nothing of the steel shows below the slit.
  for (let y = oy - STEP + 1; y < h; y++) for (let x = 0; x < w; x++) { steel.col.set(x, y, 0, 0, 0, 0); steel.nrm.set(x, y, 0, 0, 0, 0); }
  const col = new Img(w, h), nrm = new Img(w, h);
  for (const q of [{ ...base }, { col: steel.col, nrm: steel.nrm, ox, oy }]) { col.blit(q.col, ox - q.ox, oy - q.oy); nrm.blit(q.nrm, ox - q.ox, oy - q.oy); }
  return { ...bare({ col, nrm, ox, oy }), ...shadow({ col: steel.col, ox, oy }, [base]) };
}
/** A strip of red cloth tied to one arm of the guard, `phase` once round. */
export const CLOTHS = 8;
export function rag(phase: number): Painted {
  const w = 18, h = 30, ox = 4, oy = 3, col = new Img(w, h), nrm = new Img(w, h), long = 21, wide = 4;
  for (let j = 0; j < long; j++) {
    const t = j / long, off = Math.round(t * (Math.sin(phase * TAU - j * .2) * 1.8 + 1.6));
    for (let i = 0; i < wide; i++) {
      if (j >= long - [2, 0, 3, 5][i]) continue;
      const fold = (i + off + (j >> 3)) % 3, x = ox + i + off, y = oy + j;
      col.hex(x, y, RAMP.wine[j < 4 && j % 2 ? 2 : [4, 3, 2][fold]]); nrm.set(x, y, 128 + (i - 1.5) * 24, 205, 0);
    }
  }
  const on = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) on[i] = col.d[i * 4 + 3] ? 1 : 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!on[i] && (on[i - 1] || on[i + 1] || on[i - w] || on[i + w])) { col.hex(x, y, OUTLINE); nrm.set(x, y, 128, 190, 0); } }
  return bare({ col, nrm, ox, oy });
}

// ---------------------------------------------------------------- the ground
/** The round paving under it, the same as under the other places of the yard. */
export function plinth() {
  const w = 116, h = 76, ox = 58, oy = 38, g = groundPaint(w, h, ox, oy, 307);
  g.roundel(0, 0);
  for (const [x, y, n] of [[-44, 12, 5], [40, 18, 6], [30, -22, 4]]) g.tuft(x, y, n);
  return { w, h, ox, oy, colour: g.colour, normals: g.normals };
}
