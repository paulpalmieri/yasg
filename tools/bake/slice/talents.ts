// The pictures of the talents of all four classes. They are written in the words of `Ic` in icons.ts, one idea to a tile.
// The Gravecaller: old bone, black earth, rust and a cold green light. The Exorcist: silver, dark iron and violet glass.
import type { Ic } from './icons.ts'; import { rod, type R3 } from './relief.ts'; import { PATRONS } from '../../../src/sim/data.ts';
const TAU = Math.PI * 2, INK = '#07060c'; const t3 = (r: string[], k = 0): R3 => [r[k], r[k + 1], r[k + 2]];
export const BONE = ['#4a4030', '#978a66', '#d8cda2', '#f8f2d6'], EARTH = ['#130e0d', '#2b201a', '#4a382a', '#6b523c'], RUST = ['#35160f', '#7d381d', '#bb6936', '#e6a065'], GRAVE = ['#12343a', '#246a5c', '#4fae8c', '#9be8c4', '#eafff2'], IRON = ['#1b1a22', '#3f3f4a', '#74767f', '#b4b8ba'], WOOD = ['#2a1912', '#573621', '#8a5c38'];
export const SILVER = ['#363b52', '#7d85a2', '#c6ccde', '#ffffff'], DARK = ['#100e18', '#2a2738', '#4a475e', '#77738f'], GLASS = ['#1d1540', '#443a8c', '#7a6ed2', '#bab3f4', '#f2efff'], HIDE = ['#241a2c', '#4a3450', '#75577a'];
/** The colour of the wall behind each. */ export const WALL: Record<string, string> = { u_: '#1d4038', a_: '#38306a' };

/** Points turned clockwise by `a` and moved to x, y. */ export const turn = (p: [number, number][], x: number, y: number, a: number, k = 1) => p.map(([u, v]) => `${x + (u * Math.cos(a) - v * Math.sin(a)) * k},${y + (u * Math.sin(a) + v * Math.cos(a)) * k}`).join(' ');
/** A bone from one end to the other, with its two knuckles at each. */
const bone = (q: Ic, x: number, y: number, X: number, Y: number, w = 1.6, r: R3 = t3(BONE)) => { const l = Math.hypot(X - x, Y - y), u = (X - x) / l, v = (Y - y) / l, k = w * 1.05; q.r(r, `${x - v * w},${y + u * w}! ${X - v * w},${Y + u * w}! ${X + v * w},${Y - u * w}! ${x + v * w},${y - u * w}!`, 3); for (const [a, b] of [[x, y], [X, Y]]) for (const s of [-1, 1]) q.o(r, a - v * s * k, b + u * s * k, w * 1.15); return q; };
/** Skulls in single pixels, for pictures so small that a drawn one turns to mush: 1 to 3 are its tones, k its holes. */
const SKULLS = [
  ['.333.', '33332', '3k3k2', '33322', '.3k2.'],
  ['.33333.', '3333332', '3kk3kk2', '3kk3kk2', '333k322', '.3k3k2.'],
  ['..33333..', '.3333332.', '333333322', '3kk333kk2', '3kk333kk2', '3333k3322', '.3333322.', '..3k3k2..'],
  ['..3333333..', '.333333332.', '33333333322', '3kkk333kkk2', '3kkk333kkk2', '33kk333kk22', '.3333k3322.', '..3333322..', '..3k3k2k2..'],
  ['...3333333...', '.33333333332.', '3333333333322', '3333333333322', '3kkkk333kkkk2', '3kkkk333kkkk2', '33kkk333kkk22', '.33333k33322.', '..333kkk322..', '..333333322..', '..3k33k32k2..'],
];
/** Pixels set one by one inside a rim of ink, with their middle at x, y. Letters are looked up in `col`. */
const stamp = (q: Ic, x: number, y: number, rows: string[], col: Record<string, string>) => {
  const c = q.c, X = Math.round(x * c.K - rows[0].length / 2), Y = Math.round(y * c.K - rows.length / 2), at = (a: number, b: number) => rows[b]?.[a] ?? '.';
  c.body(INK, { test: (i, j) => { const a = Math.floor(i * c.K) - X, b = Math.floor(j * c.K) - Y; return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => at(a + u, b + v) !== '.'); } }, 'flat');
  rows.forEach((s, j) => [...s].forEach((ch, i) => { if (ch !== '.') c.dot(col[ch], X + i, Y + j); })); return q;
};
const skull = (q: Ic, x: number, y: number, k = 1, eye = INK, r = BONE) => {
  if (q.c.W >= 24) return q.skull(x, y, k, r, eye);
  const wide = 12 * k * q.c.K, best = SKULLS.reduce((a, b) => (Math.abs(b[0].length - wide) < Math.abs(a[0].length - wide) ? b : a)); return stamp(q, x, y, best, { 1: r[1], 2: r[2], 3: r[3], k: eye });
};
/** A hand of bone that comes up: the wrist at x, y. */
const hand = (q: Ic, x: number, y: number, k = 1, r: R3 = t3(BONE)) => { const P = (u: number, v: number) => `${x + u * k},${y + v * k}`, f = (a: number, b: number, c: number, d: number, e: number, g: number) => q.r(r, `${P(a - .9, b)}! ${P(c - .95, d)} ${P(e, g)}! ${P(c + .95, d)} ${P(a + .9, b)}!`, 2); q.r(r, `${P(-2, 6)}! ${P(-1.6, 1)} ${P(1.6, 1)} ${P(2, 6)}!`, 2); f(-2.6, -2, -5.6, -5, -6, -8.6); f(-1, -3, -2.4, -8, -2, -12); f(1, -3, 1.8, -8, 2.4, -12); f(2.8, -2, 5.6, -6, 5.6, -10); f(3, 0, 6.4, -1.6, 8.4, -4.4); q.r(r, `${P(-3.4, -2)} ${P(-2.6, 1.6)} ${P(2.6, 1.8)} ${P(3.8, -2)} ${P(1.6, -3.8)} ${P(-1.8, -3.8)}`, 3); return q; };
const mound = (q: Ic, p: string, lit = true) => { q.r(t3(EARTH), p, 5); if (lit) q.d(EARTH[3], '6,20 11,19 17,20 8,22 15,22'); return q; };
/** The edge of a blast: `n` points of light. */
const star = (q: Ic, x: number, y: number, n: number, r0: number, r1: number, r2: number, col: string, a0 = 0) => { q.g(col, Array.from({ length: n * 2 }, (_, i) => { const a = a0 + i / n / 2 * TAU, r = i % 2 ? r0 : i % 4 ? r1 : r2; return `${x + Math.sin(a) * r},${y - Math.cos(a) * r}`; }).join(' '), false); return q; };
/** A bolt: a long point, a waist and a short tail. It flies the way `a` turns it, clockwise from the top. */
const bolt = (q: Ic, x: number, y: number, a: number, k = 1, r: R3 = t3(SILVER, 0)) => { q.s(r, turn([[0, -9], [2.6, -3], [1.2, -1.6], [1.2, 5], [2.2, 8], [0, 6.6], [-2.2, 8], [-1.2, 5], [-1.2, -1.6], [-2.6, -3]], x, y, a, k)); q.l(SILVER[3], turn([[-.4, -7], [-.4, 4]], x - .5, y - .5, a, k)); return q; };
/** A plain splinter. */
const shard = (q: Ic, x: number, y: number, a: number, k = 1, r: R3 = t3(SILVER)) => q.s(r, turn([[0, -5], [1.8, 0], [.4, 4], [-1.6, 1]], x, y, a, k));
/** A mirror with a pointed frame: its middle, and half its width and height. */
const mirror = (q: Ic, x: number, y: number, a: number, b: number, lit = GLASS[2], deep = GLASS[1]) => { const P = (k: number, d = 0) => `${x},${y - (b - d) * k} ${x + (a - d) * k},${y - (b - d) * k * .45} ${x + (a - d) * k},${y + (b - d) * k * .6} ${x + (a - d) * k * .55},${y + (b - d) * k} ${x - (a - d) * k * .55},${y + (b - d) * k} ${x - (a - d) * k},${y + (b - d) * k * .6} ${x - (a - d) * k},${y - (b - d) * k * .45}`; q.s(t3(SILVER), P(1)).in(deep, P(1, 1.7)).in(lit, `${x - (a - 1.7) + .2},${y + b * .2} ${x + (a - 1.7) * .3},${y - (b - 1.7) * .8} ${x + (a - 1.7) - .2},${y - b * .3} ${x - (a - 1.7) + .2},${y + b * .55}`); return q; };

export const TALENTS: Record<string, (q: Ic) => void> = {
  // ---- The Gravecaller
  u_rise: q => { q.go('#0e2a2c', 12, 12, 11.6, 11.6); for (let i = -3; i <= 3; i++) q.spike(GRAVE[1], 12, 22, i * .36, 8, i % 2 ? 17 : 21, 1.7, 0, true); hand(q, 12, 14.6, 1.2, [BONE[1], BONE[2], BONE[3]]); q.g(GRAVE[3], '3,21 6,19 12,20 18,19 21,21 18,23 6,23'); mound(q, '0,24! 0,21 4,19 7,21.6 9,24!'); mound(q, '24,24! 24,21 20,19 17,21.6 15,24!', false); q.r(t3(EARTH), '7,24! 9,21.4 12,22.4 15,21.4 17,24!', 4).d(GRAVE[4], '3,9 21,8').d(GRAVE[3], '2,14 22,13 5,4 19,3'); },
  u_bone: q => { bone(q, 5.4, 18.6, 18.6, 5.4, 2.6); for (const [x, y] of [[9.2, 14.8], [14.8, 9.2]]) q.s(t3(IRON, 1), turn([[-4.2, -1.3], [4.2, -1.3], [4.2, 1.3], [-4.2, 1.3]], x, y, Math.PI / 4)); q.d(IRON[3], '7,13 13,7').d(INK, '10,16 16,10').l(BONE[3], '5,15 7,13').l(BONE[3], '16,5 17,4'); },
  u_edge: q => { q.s(t3(BONE), '22,1 22,5 11,18 6,14').in(BONE[3], '22,1 7,14 9,15').l(BONE[0], '10,14 18,5').s(t3(RUST), '4,11 13,20 11,22 2,13').r(t3(BONE), '6,17! 8,19! 5,23 1,22 1,19', 3).l(RUST[0], '4,18 6,20').d(BONE[0], '15,12 18,8'); },
  u_fresh: q => {
    q.s(['#4c5254', '#8a9290', '#ccd4cc'], '5.4,24 5.4,7 8,2.6 12,1 16,2.6 18.6,7 18.6,24').in('#3a4042', '10.8,5 13.2,5 13.2,8 16,8 16,10.2 13.2,10.2 13.2,15 10.8,15 10.8,10.2 8,10.2 8,8 10.8,8');
    q.r(['#3a2418', '#7a5234', '#b8875a'], '0,24! 1,20.4 6,17 12,16.4 18,17 23,20.4 24,24!', 5).go(GRAVE[3], 2.6, 15, 1.2).go(GRAVE[3], 21.4, 13, 1.2).go(GRAVE[2], 3, 8, 1).go(GRAVE[2], 21, 5.4, 1);
  },
  u_wall: q => { const shield = (x: number, y: number, r: string[]) => q.s(t3(r), `${x - 4.6},${y - 7} ${x + 4.6},${y - 7} ${x + 4.6},${y + 2} ${x},${y + 9} ${x - 4.6},${y + 2}`).in(r[0], `${x - .8},${y - 6} ${x + .8},${y - 6} ${x + .8},${y + 6} ${x - .8},${y + 6}`).in(r[0], `${x - 3.6},${y - 3} ${x + 3.6},${y - 3} ${x + 3.6},${y - 1.4} ${x - 3.6},${y - 1.4}`); shield(5, 10, IRON.slice(1)); shield(19, 10, IRON.slice(1)); shield(12, 12.6, RUST); q.o(t3(BONE, 1), 12, 10.4, 2.2); },
  u_more: q => { const old = ['#332c22', '#6b6148', '#a0946f', '#c9bd94']; skull(q, 5, 13.4, .86, INK, old); skull(q, 19, 13.4, .86, INK, old); skull(q, 12, 13, 1.12); q.d(GRAVE[3], '9,11 14,11').d(GRAVE[2], '12,2 6,4 18,4 3,3 21,3'); },
  u_burst: q => { star(q, 12, 12, 8, 5, 9, 12, GRAVE[1]); star(q, 12, 12, 8, 3.6, 6.6, 8.6, GRAVE[2]); q.go(GRAVE[4], 12, 12, 3); bone(q, 3.4, 4.6, 7.6, 8.2, 1.2); bone(q, 20.8, 4, 16.6, 8.4, 1.2); bone(q, 3.6, 20, 8, 16, 1.2); bone(q, 20, 20.6, 16.4, 16.2, 1.2); },
  u_wide: q => {
    q.r(t3(BONE), '0,20.6! 1,16! 6,14.8 9,11 9.6,4.6! 17.4,12.4! 12.6,18 7,21.2 1.6,22.6!', 5).plate(t3(RUST), 13.6, 8.4, 5.4, 5.4).hole(14, 8, 3).s(t3(IRON, 1), '5,14 8,12.4 10.4,17.6 7,19.6');
    for (const a of [.1, .78, 1.46]) line(q, GRAVE[3], 2.2, [14 + Math.sin(a) * 7.6, 8 - Math.cos(a) * 7.6], [14 + Math.sin(a) * 10.6, 8 - Math.cos(a) * 10.6]);
  },
  u_drill: q => { q.r(t3(BONE), '1,2! 3,1! 12,9! 10,11!', 2).r(t3(BONE), '23,2! 21,1! 12,9! 14,11!', 2).o(t3(BONE, 1), 10.4, 9.6, 1.9).o(t3(BONE, 1), 13.6, 9.6, 1.9); q.s(t3(RUST), '3,13 21,13 19,23 5,23').plate(t3(BONE), 12, 13, 9.4, 3.2).l(IRON[3], '4,16 8,22').l(IRON[3], '8,22 12,17').l(IRON[3], '12,17 16,22').l(IRON[3], '16,22 20,16'); },
  u_leap: q => { q.g(GRAVE[1], '0,23 2,11 9,4 16,6 13,9 8,9 5,14 4,23').g(GRAVE[2], '1,23 4,12 10,5.6 15,7 9,9 5,14 4,23'); skull(q, 15.8, 11.4, 1.08); q.s(t3(EARTH, 1), '8,21 24,21 24,24 5,24').l(GRAVE[4], '13,20 9,17').l(GRAVE[4], '19,20 23,17').l(GRAVE[3], '10,21 5,20').l(INK, '12,22 15,23 19,22').l(GRAVE[3], '8,1 5,3').l(GRAVE[3], '3,6 1,9'); },
  u_give: q => { q.flame(12, 12, 12, 4.4, 1, [GRAVE[1], GRAVE[2], GRAVE[3], GRAVE[4]]); q.r(t3(BONE), '2,9! 4,9! 7,14 17,14 20,9! 22,9! 20,17 15,20 9,20 4,17', 4).r(t3(BONE), '9,19! 15,19! 15,24! 9,24!', 3); q.l(BONE[0], '7,16 7,18').l(BONE[0], '10,16 10,19').l(BONE[0], '13,16 13,19').l(BONE[0], '16,16 16,18'); },
  u_shard: q => { const s = (x: number, y: number, a: number, k: number) => q.s(t3(BONE), turn([[0, -9], [2.2, 0], [1, 6], [-1.2, 4.4], [-2.2, 1]], x, y, a, k)).l(BONE[3], turn([[-.6, -6], [-.6, 2]], x - .5, y - .5, a, k)); s(5.6, 14, -.55, .92); s(18.4, 14, .55, .92); s(12, 11, 0, 1.2); q.d(GRAVE[3], '3,21 8,22 16,22 21,20 12,20').d(GRAVE[2], '5,23 19,23 12,22'); },
  u_stead: q => {
    skull(q, 11.4, 13, 1.42);
    line(q, INK, 4.4, [22, 1.6], [3, 20.6]); q.s(t3(WOOD, 0), '21.4,1 23,2.6 6,19.6 4.4,18').s(t3(RUST, 1), '17,0 24,0 24,7 20.4,8 16,3.6').s(['#74767f', '#d4d8da', '#ffffff'], '0,24 3,15.4 8.6,21');
  },
  u_twice: q => { q.c.body([GRAVE[1], GRAVE[2], GRAVE[3]], { test: (x, y) => { const r = Math.hypot(x - 12, y - 12), a = Math.atan2(y - 12, x - 12); return r < 11.4 && r > 8.8 && !(a > -1.1 && a < -.3) && !(a > 2.05 && a < 2.85); } }, 'cut'); q.g(GRAVE[4], '13,-.6 20,2.8 14.6,7.4', false).g(GRAVE[4], '11,24.6 4,21.2 9.4,16.6', false); skull(q, 12, 11.8, .94); },
  u_rot: q => {
    q.g(GRAVE[1], '0,0! 24,0! 24,10 21.8,15 19.4,10 17,12 15.8,21 12.6,23.8 9.8,21 9,12 7,11 5.6,17.6 3,19 .8,16 0,9!').g(GRAVE[2], '0,0! 24,0! 23,8 21.6,12 19,7 15.8,10 14.4,19.4 12.6,21.6 11,19.4 10.4,10 7,8.4 4.4,15 3,16 1.8,13 0,6!');
    q.g(GRAVE[3], '0,0! 24,0! 22,3.4 17,5 9,5.4 4,4.2 0,4.4!').g(GRAVE[3], '11.6,16 13.4,16 13.6,19 12.6,20.4 11.6,19').g(GRAVE[3], '2.4,11 3.8,11 3.8,14 2.6,14');
    q.go(GRAVE[0], 14.6, 8.4, 1.5).go(GRAVE[0], 7.4, 7, 1.2).go(GRAVE[2], 20.4, 20.4, 2).go(GRAVE[4], 20, 19.8, .8).go(GRAVE[2], 5, 22.4, 1.2);
  },
  u_banner: q => { q.s(t3(WOOD), '4,2 6.4,2 6.4,24 4,24').s(t3(RUST), '6,4 21,3 19,8 22,12 18,15 20,20 15,17 11,20 9,17 6,18').s(t3(BONE), '3.6,0 7,0 7,3 3.6,3').l(RUST[0], '9,5 8,16').l(RUST[0], '18,5 17,13'); skull(q, 13, 9.8, .66); },
  u_bless: q => {
    star(q, 12, 12, 8, 8, 11.8, 12.4, '#8a6420'); q.go('#d8a53a', 12, 12, 8.6);
    for (const [x, y, X, Y] of [[5, 19, 19, 5], [5, 5, 19, 19]]) { line(q, INK, 5.6, [x, y], [X, Y]); bone(q, x, y, X, Y, 1.7, [BONE[1], BONE[3], '#ffffff']); }
  },
  u_big: q => { const ring = (a: number, b: number, r: R3) => q.c.body(r, { test: (x, y) => { const d = Math.hypot(x - 12, y - 12); return d < a && d > b; } }, 'round', 2); ring(11.8, 9.4, [GRAVE[1], GRAVE[2], GRAVE[3]]); star(q, 12, 12, 8, 4, 7.4, 8.6, GRAVE[1], .2); star(q, 12, 12, 8, 3, 5.4, 6.4, GRAVE[3], .2); q.go('#ffffff', 12, 12, 2.4); for (let i = 0; i < 4; i++) q.g(GRAVE[4], turn([[0, -12.4], [3, -8], [-3, -8]], 12, 12, i / 4 * TAU), false); },
  u_marrow: q => {
    q.r([GRAVE[1], GRAVE[2], GRAVE[3]], '12,23.4! 5,17 1,10 3,3.6 8.4,2.4 12,6! 15.6,2.4 21,3.6 23,10 19,17', 6);
    line(q, INK, 5.8, [6, 18], [18, 6]); bone(q, 6, 18, 18, 6, 1.8, [BONE[1], BONE[3], '#ffffff']);
  },
  u_day: q => { q.plate(['#1f6a5c', '#5fc09c', '#c4f4dc'], 12, 9, 8.8).in('#4aa888', '15,3 18,5 16,7 14,6').in('#4aa888', '5,10 7.6,9 8,12 6,13'); hand(q, 12, 18.4, .92); hand(q, 3.8, 21, .66, ['#3a3226', '#85795a', '#c4b88e']); hand(q, 20.4, 21, .66, ['#3a3226', '#85795a', '#c4b88e']); mound(q, '0,24! 0,22 5,20.6 12,22 19,20.6 24,22 24,24!', false); },
  u_pull: q => { q.go(GRAVE[0], 12, 12, 11.4); const arm = (a0: number, col: string, w: number) => q.g(col, [...Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = a0 + t * 3.6, r = 11.4 * (1 - t * .86); return `${12 + Math.sin(a) * r},${12 - Math.cos(a) * r}`; }), ...Array.from({ length: 9 }, (_, i) => { const t = 1 - i / 8, a = a0 + t * 3.6 + w * (1 - t * .2), r = 11.4 * (1 - t * .86) * .92; return `${12 + Math.sin(a) * r},${12 - Math.cos(a) * r}`; })].join(' ')); for (let i = 0; i < 3; i++) { arm(i / 3 * TAU, GRAVE[1], .95); arm(i / 3 * TAU + .2, GRAVE[3], .4); } q.go(INK, 12, 12, 2.6); },
  u_quick: q => { q.s(t3(WOOD), '12,1 18,2 23,8 17,22 10,23 8,8').s(['#573621', '#8a5c38', '#b98352'], '13,3 17,4 21,8.4 16,20 11.4,20.6 10,8').in(BONE[2], '14.6,6 16,6 15.4,9 17.6,9.4 17.2,11 15.2,10.6 14,17 12.4,17 13.6,10.4 11.8,10 12,8.6 14,9').l(GRAVE[3], '1,6 6,6').l(GRAVE[2], '0,11 6,11').l(GRAVE[3], '2,16 7,16').l(GRAVE[2], '3,21 8,21'); },
  u_giant: q => { q.go(GRAVE[0], 12, 10, 11.6, 10).r(t3(BONE), '0,24! 0,17 4,13 8,15 12,14 16,15 20,13 24,17 24,24!', 6).l(BONE[0], '5,18 5,23').l(BONE[0], '8,18 8,23').l(BONE[0], '15,18 15,23').l(BONE[0], '18,18 18,23').in(INK, '11,17 13,17 13,24 11,24'); q.r(t3(BONE), '5,6! 1,5 0,0! 4,2 8,3!', 3).r(t3(BONE), '19,6! 23,5 24,0! 20,2 16,3!', 3); skull(q, 12, 9, 1.36, GRAVE[4]); q.go(GRAVE[3], 8.2, 7.8, 1.6).go(GRAVE[3], 15.8, 7.8, 1.6).d(GRAVE[4], '8,7 15,7'); },
  u_legion: q => { for (const [x, y] of [[2, 3], [7, 0], [12, 2], [17, 0], [22, 3]]) q.l(WOOD[2], `${x},${y + 3} ${x},16`).s(t3(IRON, 1), `${x + .5},${y - 1} ${x + 2.4},${y + 3} ${x + .5},${y + 5} ${x - 1.4},${y + 3}`); const man = (x: number, y: number, k: number) => { skull(q, x, y, k); q.s(t3(RUST), `${x - 6.4 * k},${y - 1.4 * k} ${x - 5 * k},${y - 6.4 * k} ${x},${y - 8 * k} ${x + 5 * k},${y - 6.4 * k} ${x + 6.4 * k},${y - 1.4 * k} ${x},${y - 3.4 * k}`).d(GRAVE[4], `${Math.round(x - 2.6 * k - .6)},${Math.round(y - .2 * k)} ${Math.round(x + 2.6 * k - .4)},${Math.round(y - .2 * k)}`); }; man(4.4, 15, .74); man(19.6, 15, .74); man(12, 17, 1.02); },
  u_chain: q => { q.bolt('4,19 9,15 14,9 20,5', 2, [GRAVE[1], GRAVE[2], GRAVE[3]]); star(q, 4.2, 19.6, 7, 3, 5.2, 6.2, GRAVE[2], .3); star(q, 19.8, 4.4, 7, 3, 5.2, 6.2, GRAVE[2]); q.go(GRAVE[4], 4.2, 19.6, 2).go(GRAVE[4], 19.8, 4.4, 2); star(q, 12, 12, 10, 7.2, 10.4, 11.6, GRAVE[3], .2); q.hole(12, 12, 8, 8, '#0b1c1c'); skull(q, 12, 11.6, 1.12); q.d(GRAVE[4], '9,10 14,10'); },
  // ---- The Exorcist
  a_bolt: q => {
    q.g(GLASS[1], '0,24 1,17 9,9 15,15 7,23', false).g(GLASS[2], '1,23 4,16.6 10,11 13,14 7.4,20', false).g(GLASS[3], '3,21 7,16 11,12 12,13 8,17', false);
    bolt(q, 14.4, 9.6, Math.PI / 4, 1.5);
  },
  a_heavy: q => { const bar = (x: number, y: number) => q.s(t3(SILVER), `${x + 2},${y} ${x + 9},${y} ${x + 11},${y + 7} ${x},${y + 7}`).in(SILVER[3], `${x + 2.4},${y + .4} ${x + 8.8},${y + .4} ${x + 9},${y + 2} ${x + 2},${y + 2}`); bar(.6, 14.6); bar(12.4, 14.6); bar(6.4, 6); q.l(DARK[1], '1,22 23,22').d(GLASS[3], '4,4 20,6'); },
  a_quick: q => { for (const s of [-1, 1]) for (const [y, l, r] of [[4, 11.4, SILVER], [9, 10, SILVER], [14, 7.6, SILVER]] as [number, number, string[]][]) q.s(t3(r), `${12 + s * 3},${y + 2} ${12 + s * l},${y - 3} ${12 + s * (l - 2)},${y + 2.4} ${12 + s * 3},${y + 6}`); q.r(t3(HIDE), '8,2! 16,2! 16.6,10 15.4,22! 8.6,22! 7.4,10', 6).s(t3(SILVER), '7,1 17,1 17,4.4 7,4.4').s(t3(SILVER), '7.6,19 16.4,19 16.4,22.6 7.6,22.6').in(GLASS[2], '12,7 14.6,11.6 12,16.4 9.4,11.6').in(GLASS[4], '12,8 13,10 11,12 10.4,11.4').l(HIDE[0], '9,6 9,17'); },
  a_far: q => {
    q.g(GLASS[1], '0,8 8,8 8,16 0,16', false).g(GLASS[2], '2,10 8,10 8,14 2,14', false).g(GLASS[2], '0,2.6 9,2.6 9,4.6 0,4.6', false).g(GLASS[2], '0,19.4 9,19.4 9,21.4 0,21.4', false);
    q.s(t3(SILVER), '23.8,12 16,17 14,13.8 7,13.8 4,16.4 4,7.6 7,10.2 14,10.2 16,7').l(SILVER[3], '7,11 20,11');
  },
  a_bounce: q => {
    q.s(t3(DARK, 1), '0,0 4.4,0 4.4,24 0,24').s(t3(DARK, 1), '19.6,0 24,0 24,24 19.6,24');
    line(q, GLASS[2], 3.2, [16, 23.6], [6, 17], [18, 10.4], [11, 6]); line(q, GLASS[4], 1.3, [16, 23.6], [6, 17], [18, 10.4], [11, 6]);
    bolt(q, 9, 4.8, -1.05, .84);
  },
  a_split: q => {
    line(q, GLASS[2], 3, [12, 23.6], [12, 14]); line(q, GLASS[4], 1.3, [12, 23.6], [12, 14]);
    star(q, 12, 13.6, 7, 2.6, 5.4, 6.4, GLASS[2]); q.go(GLASS[4], 12, 13.6, 2.2);
    shard(q, 4.6, 8.4, -.75, 1.6); shard(q, 19.4, 8.4, .75, 1.6); shard(q, 12, 5.4, 0, 1.6);
  },
  a_glass: q => { mirror(q, 12, 11, 7.6, 11); q.s(t3(DARK, 1), '6,22 18,22 20,24 4,24').s(t3(DARK, 1), '11,20 13.4,20 13.4,23 11,23').d(SILVER[3], '10,7 9,8').d(GLASS[4], '14,13 13,14 12,15'); },
  a_gain: q => { const c = (x: number, k: number, r: R3) => q.s(r, `${x - 2.4 * k},${12 - 6 * k} ${x},${12 - 6 * k} ${x + 4 * k},12 ${x},${12 + 6 * k} ${x - 2.4 * k},${12 + 6 * k} ${x + 1.4 * k},12`); c(3, .72, [GLASS[0], GLASS[1], GLASS[2]]); c(9, 1.12, [GLASS[1], GLASS[2], GLASS[3]]); c(16.4, 1.66, t3(SILVER)); },
  a_stone: q => {
    q.s(['#3a3848', '#6c6a80', '#a4a2b4'], '13,24 13,8 15,4 19,2 24,2 24,24').in('#3a3848', '17.6,8 20,8 20,11 23,11 23,13.4 20,13.4 20,19 17.6,19 17.6,13.4 15,13.4 15,11 17.6,11');
    line(q, GLASS[2], 2.8, [1, 23], [12, 13.6]); line(q, GLASS[4], 1.2, [1, 23], [12, 13.6]);
    star(q, 12.4, 13.4, 7, 2.8, 5.6, 6.6, GLASS[3]); q.go('#ffffff', 12.4, 13.4, 2);
    bolt(q, 5.6, 6, -.78, .98);
  },
  a_sharp: q => { const s = (x: number, y: number, a: number, k: number) => q.s([GLASS[1], GLASS[2], GLASS[4]], turn([[0, -10], [2.6, 3], [0, 8], [-2.6, 3]], x, y, a, k)).in(GLASS[4], turn([[0, -9], [0, 7], [-2, 3]], x, y, a, k)); s(5.4, 14.6, -.42, .84); s(18.6, 14.6, .42, .84); s(12, 11.4, 0, 1.18); },
  a_two: q => { mirror(q, 6.4, 13.4, 5.2, 9.6, GLASS[1], GLASS[0]); mirror(q, 16.6, 10.6, 6, 10.4); q.s(t3(DARK, 1), '3,22.4 10,22.4 10,24 3,24').s(t3(DARK, 1), '13,20.6 20.4,20.6 20.4,22.6 13,22.6').d(SILVER[3], '15,6 14,7'); },
  a_catch: q => {
    q.c.body(GLASS[1], { test: (i, j) => { const r = Math.hypot(i - 12, j - 12.6), t = (Math.atan2(i - 12, 12.6 - j) + TAU) % TAU; return r < 11.2 && r > 6.8 && t < 4.9; } }, 'glow');
    q.c.body(GLASS[2], { test: (i, j) => { const r = Math.hypot(i - 12, j - 12.6), t = (Math.atan2(i - 12, 12.6 - j) + TAU) % TAU; return r < 10.2 && r > 7.8 && t < 4.9; } }, 'glow');
    q.g(GLASS[3], '-1,11.4 7.4,11.4 3,3.4', false); bolt(q, 12, 12.4, 0, .9);
  },
  a_wound: q => { q.r(t3(DARK), '12,1 19,3 22,10 20,18 12,23 4,18 2,10 5,3', 7).g(GLASS[3], '12,7 14,10 18,9 15,12.6 17,17 12,14.4 7,17 9,12.6 6,9 10,10', false).go(GLASS[4], 12, 12, 2); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .32; q.s(t3(SILVER), turn([[0, -4.4], [1.7, -8], [1.3, -12.4], [-1.3, -12.4], [-1.7, -8]], 12, 12, a)); } },
  a_crit: q => { q.s([GLASS[0], GLASS[1], GLASS[2]], '2,1 22,1 22,23 2,23').in(GLASS[2], '3,2 12,2 3,13').in(GLASS[3], '3,2 7,2 3,7'); for (const p of ['13,12 9,8 10,4 7,1', '13,12 18,9 19,5 22,3', '13,12 17,16 16,20 19,23', '13,12 9,15 8,19 4,23', '13,12 7,12 2,14', '18,9 22,11', '9,8 4,8', '9,15 12,20 11,23']) q.l(INK, p); q.go(GLASS[4], 13.4, 12.4, 1.8).l(GLASS[4], '14,11 17,8').l(GLASS[4], '12,14 10,16'); },
  a_step: q => {
    mirror(q, 10.4, 12, 8.8, 11.6); star(q, 10.6, 12.4, 7, 3.4, 6.4, 7, INK, .3);
    for (const [X, Y, a, k] of [[19.6, 5, .9, 1.2], [20.6, 12.4, 1.6, 1.2], [18.8, 19.6, 2.3, 1.2]]) shard(q, X, Y, a, k);
  },
  a_deep: q => { for (const [x, y, a] of [[7, 5.6, -.34], [12, 4, 0], [17, 5.6, .34]]) bolt(q, x, y + 1, a, .7); q.r(t3(HIDE), '5,10! 19,10! 22,17 20,23 4,23 2,17', 7).s(t3(DARK, 1), '4,9 20,9 20,12 4,12').plate(t3(SILVER), 12, 15, 2.6).hole(12, 15, 1).l(HIDE[0], '6,14 5,19').l(HIDE[0], '18,14 19,19'); },
  a_skin: q => {
    q.s(t3(SILVER), '2.4,2 8,1 9.8,4 14.2,4 16,1 21.6,2 21.8,6.6 18.8,9 19.6,13 17.4,17 20,23.6 4,23.6 6.6,17 4.4,13 5.2,9 2.2,6.6');
    q.in(SILVER[0], '11.4,6 12.6,6 12.6,23 11.4,23').l(SILVER[0], '5,13 8,14').l(SILVER[0], '18,13 15,14').l(SILVER[0], '6,18 17,18').in(GLASS[2], '12,6 15,9.6 12,13.2 9,9.6').in(GLASS[4], '12,7.2 13,9.4 12,10.4 10.8,9.4');
  },
  a_fine: q => {
    q.s(t3(DARK, 1), '0,20.4 24,20.4 24,24 0,24');
    const path: [number, number][] = [[0, 12], [4.4, 19], [9.6, 9.4], [14, 19], [18, 10]]; line(q, GLASS[2], 2.8, ...path); line(q, GLASS[4], 1.2, ...path);
    q.go(GLASS[4], 4.4, 19.2, 1.7).go(GLASS[4], 14, 19.2, 1.7); shard(q, 19.8, 6, .4, 1.5);
  },
  a_shine: q => { q.plate(t3(SILVER), 11.4, 13, 9.4).in(GLASS[1], '11.4,6 17,8.6 18.4,13 17,17.6 11.4,20 6,17.6 4.4,13 6,8.6', true).in(GLASS[2], '5,14 11,6.4 15,7.6 6,17', true); q.g(GLASS[4], '17,0 18.4,5.4 24,7 18.4,8.6 17,14 15.6,8.6 10,7 15.6,5.4', false).go('#ffffff', 17, 7, 1.7).d(GLASS[4], '8,17 13,17'); },
  a_full: q => { for (let i = 0; i < 6; i++) { const a = -.95 + i * .38; q.s(t3(SILVER), turn([[0, -18], [2, -13.4], [1.1, -12], [1.1, -3], [-1.1, -3], [-1.1, -12], [-2, -13.4]], 12, 20, a)); } q.r(t3(HIDE), '6,16 9,14 15,14 18,16 18,20 15,24! 9,24! 6,20', 5).l(HIDE[0], '10,16 10,19').l(HIDE[0], '14,16 14,19'); },
  a_rain: q => {
    q.g(GLASS[1], '0,0! 24,0! 24,6 19,8 14,6.4 9,8.6 4,6.4 0,8!').g(GLASS[2], '0,0! 24,0! 23,3.4 17,5 12,3.6 7,5.6 2,3.4');
    for (const [x, y] of [[4.4, 12.6], [12, 15.4], [19.6, 12.6]]) bolt(q, x, y, Math.PI, .92);
  },
  a_eye: q => { q.r(t3(SILVER), '0,12! 6,6 12,4 18,6 24,12! 18,18 12,20 6,18', 6).in(DARK[0], '2,12 7,8 12,6 17,8 22,12 17,16 12,18 7,16', true).c.body([GLASS[1], GLASS[2], GLASS[3]], { test: (x, y) => Math.hypot(x - 12, y - 12) < 5.2 }, 'round', 12); q.hole(12, 12, 2.4).d('#ffffff', '10,9 11,9 10,10').l(SILVER[2], '12,0 12,2').l(SILVER[2], '4,2 6,4').l(SILVER[2], '20,2 18,4'); },
  a_beam: q => { q.g(GLASS[2], '4,8.4 20,8.4 20,15.6 4,15.6', false).g(GLASS[3], '4,10 20,10 20,14 4,14', false).g('#ffffff', '4,11.2 20,11.2 20,12.8 4,12.8', false); mirror(q, 3.6, 12, 3.4, 10.8); mirror(q, 20.4, 12, 3.4, 10.8); q.d(GLASS[4], '9,6 14,17 12,5 11,18 15,7'); },
  a_comet: q => { q.g(GLASS[0], '24,24 6,20 1,12 2,4 8,1 15,3 20,10').g(GLASS[1], '23,23 7,18 3,11 4,5 9,3 15,6 19,12').g(GLASS[2], '21,21 9,17 5,10 6,6 10,5 14,8').g(GLASS[3], '18,18 9,14 6,9 9,6 13,8'); star(q, 9, 9, 8, 4.6, 7, 8.6, GLASS[3], .2); q.o(t3(SILVER), 9, 9, 4.8).go('#ffffff', 7.8, 7.6, 1.6); q.l(GLASS[4], '15,16 20,21').l(GLASS[4], '12,18 15,20').l(GLASS[4], '17,12 20,16').d('#ffffff', '20,3 3,20 22,8'); },
  a_dust: q => { q.go(GLASS[0], 12, 12, 11.9); star(q, 12, 12, 12, 4.4, 8, 11, GLASS[2]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + TAU / 24, r = i % 2 ? 9.6 : 7.4; shard(q, 12 + Math.sin(a) * r, 12 - Math.cos(a) * r, a, i % 2 ? .78 : .7, i % 2 ? t3(SILVER, 1) : [GLASS[1], GLASS[3], GLASS[4]]); } star(q, 12, 12, 8, 2.4, 4, 5.4, '#ffffff'); },
  a_echo: q => { mirror(q, 12, 12, 11.6, 11.8, GLASS[1], GLASS[0]); mirror(q, 12, 12.6, 7.8, 8.4, GLASS[2], GLASS[1]); mirror(q, 12, 13, 4.4, 5.4, GLASS[4], GLASS[3]); q.go('#ffffff', 12, 13, 1.4); },
};

// ---- The Executioner and the Inquisitor. They are seen at 16 to 32 pixels: one thing to a tile, large, with a bright edge.
/** The Executioner: dark iron with an edge of bone, and blood. */
const BLADE = ['#2b2d3a', '#59607a', '#939db2'], EDGE = '#fff6df', HILT = ['#4a3022', '#92683e', '#d0a468'], BLOOD = ['#5a0d1a', '#b01a2c', '#f0383c', '#ffab90'], CREAM = ['#6e6552', '#c6b994', '#fff4d6'];
/** The Inquisitor: gold and white light, and a little violet lightning. */
const GOLD = ['#7a3812', '#d58c22', '#ffdc6e'], /** For what is only two pixels wide. */ THIN = ['#d58c22', '#ffdc6e', '#fff2b8'], LIGHT = '#fffdf0', PLATE = ['#4a5170', '#a3acc8', '#f4f8ff'], VIOLET = ['#4630a8', '#8a6cff', '#d8ccff', '#ffffff'];
const FIRE = PATRONS.ember.ramp, BOLT = PATRONS.storm.ramp, ICE = PATRONS.pale.ramp, GHOST = PATRONS.grave.ramp;
/** The great blade: wide, with a blunt end cut at a slant. The middle of its end is at x, y and points the way `a` turns it, clockwise from the top. `w` is half its width, `red` how far up the blood goes, `rim` an edge of ink to stand out from what is behind. */
const cleaver = (q: Ic, x: number, y: number, a: number, len: number, w: number, { grip = 5, red = 0, flip = 1, rim = false } = {}) => {
  const p = (...L: [number, number][]) => turn(L.map(([u, v]) => [u * flip, v]), x, y, a), wide = Math.max(.9, w * .28);
  if (rim) q.facet(INK, p([-w - 1, -1], [w + 1, w * .75 - 1], [w + 1, len - 1], [w + 2.8, len - 1], [w + 2.8, len + 2.8], [-w - 2.8, len + 2.8], [-w - 2.8, len - 1], [-w - 1, len - 1]));
  if (grip) q.s(t3(HILT), p([-wide, len], [wide, len], [wide, len + grip], [-wide, len + grip]));
  q.s(t3(BLADE), p([-w, 0], [w, w * .75], [w, len], [-w, len]));
  if (red) q.in(BLOOD[1], p([-w, 0], [w, w * .75], [w, red * .7], [w * .3, red * 1.1], [-w * .2, red * .6], [-w, red]));
  q.in(EDGE, p([-w, 0], [-w + Math.max(1, w * .3), 0], [-w + Math.max(1, w * .3), len], [-w, len]));
  q.s(t3(CREAM), p([-w - 1.8, len], [w + 1.8, len], [w + 1.8, len + 1.8], [-w - 1.8, len + 1.8]));
  if (grip) q.s(t3(CREAM), p([-wide - .6, len + grip], [wide + .6, len + grip], [wide + .6, len + grip + 1.6], [-wide - .6, len + grip + 1.6]));
  return q;
};
/** A flat shape that burns in three steps, each smaller than the last round x, y. */
const burning = (q: Ic, cols: string[], shape: [number, number][], x: number, y: number, k = [1, .68, .38], soft = false) => { cols.forEach((c, i) => q.g(c, shape.map(([u, v]) => `${x + (u - x) * k[i]},${y + (v - y) * k[i]}`).join(' '), soft)); return q; };
/** A part of a ring, from one angle to the other, clockwise from the top. */
const arc = (q: Ic, col: string | string[], x: number, y: number, r0: number, r1: number, a0: number, a1: number, flat = 1) => { q.c.body(col, { test: (i, j) => { const u = i - x, v = (j - y) / flat, r = Math.hypot(u, v), a = (Math.atan2(u, -v) - a0 + TAU * 2) % TAU; return r >= r0 && r <= r1 && a <= a1 - a0; } }, typeof col === 'string' ? 'glow' : 'cut'); return q; };
const line = (q: Ic, col: string, w: number, ...p: [number, number][]) => { q.c.body(col, rod(p, w), 'glow'); return q; };
/** An arrowhead with its point at x, y. */
const head = (q: Ic, r: R3 | string, x: number, y: number, a: number, w: number, h: number) => typeof r === 'string' ? q.g(r, turn([[0, 0], [w, h], [-w, h]], x, y, a), false) : q.s(r, turn([[0, 0], [w, h], [-w, h]], x, y, a));
/** A wrought nail from its head to its point. */
const nail = (q: Ic, x: number, y: number, X: number, Y: number, k = 1, r: string[] = GOLD) => {
  const l = Math.hypot(X - x, Y - y), a = Math.atan2(X - x, -(Y - y));
  return q.s(t3(r), turn([[0, 0], [1.5 * k, 4 * k], [1.7 * k, l], [-1.7 * k, l], [-1.5 * k, 4 * k]], X, Y, a)).s(t3(r), turn([[3.4 * k, l - 1.2 * k], [3.4 * k, l + 1 * k], [1.6 * k, l + 2.2 * k], [-1.6 * k, l + 2.2 * k], [-3.4 * k, l + 1 * k], [-3.4 * k, l - 1.2 * k]], X, Y, a));
};
/** A triangle of three beams that stands on its side: its middle, how far its corners are, and how thick it is. */
const court = (q: Ic, r: R3 | string, x: number, y: number, k: number, w: number) => { const far = (i: number, j: number) => Math.max(j - y, -.866 * (i - x) - .5 * (j - y), .866 * (i - x) - .5 * (j - y)); q.c.body(r, { test: (i, j) => { const d = far(i, j); return d <= k / 2 && d >= k / 2 - w; } }, typeof r === 'string' ? 'glow' : 'cut'); return q; };
/** A link of a chain, seen from the front. */
const link = (q: Ic, r: R3, x: number, y: number, a: number, len: number, w: number, thick: number) => { q.c.body(r, { test: (i, j) => { const u = (i - x) * Math.cos(a) + (j - y) * Math.sin(a), v = -(i - x) * Math.sin(a) + (j - y) * Math.cos(a), d = Math.hypot(Math.max(0, Math.abs(u) - len), v); return d <= w && d >= w - thick; } }, 'round', 2); return q; };

Object.assign(TALENTS, {
  // ---- The Executioner
  h_blade: q => {
    cleaver(q, 12, 22, Math.PI, 15.4, 5, { grip: 3.4 });
    q.in(BLOOD[1], '7,17.4 9,16 11,18.4 13.4,16.6 15.4,14.6 17,16 17,24 7,24').in(BLOOD[2], '15,15.4 17,15.4 17,24 15,24').r(t3(EARTH, 1), '0,24! 0,21.4 5,19.6 8,21.6 12,21 16,21.6 19,19.6 24,21.4 24,24!', 4);
    line(q, BLOOD[2], 1.2, [0, 23], [6, 21.8]); line(q, BLOOD[2], 1.2, [24, 23], [18, 21.8]);
  },
  h_edge: q => {
    cleaver(q, 20.4, 3.6, Math.PI / 4, 17, 4.7, { grip: 4.6 });
  },
  h_blood: q => {
    q.r(t3(BLOOD), '12,.5! 16,7 20,14 18,21 12,23.4 6,21 4,14 8,7', 8);
    q.g(BLOOD[3], '8.4,12 10,9.6 10,14 11,18 8,17 7,14.6');
  },
  h_far: q => {
    burning(q, [BLOOD[2], BLOOD[3]], [[17, 5.4], [17, 18.6], [7, 19.4], [0, 20.4], [5, 16.6], [2, 14.6], [0, 12], [2, 9.4], [5, 7.4], [0, 3.6], [7, 4.6]], 17, 12, [1, .6]);
    cleaver(q, 23.6, 12, Math.PI / 2, 12.4, 4.6, { grip: 4.4, rim: true });
  },
  h_wide: q => {
    cleaver(q, 12, 22.4, Math.PI, 16.4, 3.8, { grip: 3 });
    burning(q, [BLOOD[1], BLOOD[2]], [[0, 14.6], [5.4, 9], [5.4, 20.2]], 3.6, 14.6, [1, .62]); burning(q, [BLOOD[1], BLOOD[2]], [[24, 14.6], [18.6, 9], [18.6, 20.2]], 20.4, 14.6, [1, .62]);
  },
  h_doom: q => {
    q.s(t3(CREAM), '4,3 20,3 20,21 4,21').s(t3(CREAM), '2,1 22,1 22,4.6 2,4.6').s(t3(CREAM), '2,19.4 22,19.4 22,23 2,23');
    skull(q, 12, 11, .9, CREAM[2], ['#2a0c14', '#5a0d1a', '#7c1424', '#b01a2c']);
    q.plate(t3(BLOOD), 18.4, 19, 3.6);
  },
  h_open: q => {
    for (const [x, y, k] of [[5.6, 11, .8], [12.2, 12, 1.05], [19, 13, .8]]) {
      burning(q, [BLOOD[1], BLOOD[2], BLOOD[3]], [[x + 4.6 * k, y - 11 * k], [x + 3.4 * k, y + 1 * k], [x - 4.6 * k, y + 11 * k], [x - 3.2 * k, y - 1 * k]], x, y, [1, .7, .34]);
    }
  },
  h_quick: q => {
    q.s(t3(PLATE), '6,3 18,3 17.6,8 13.4,12 17.6,16 18,21 6,21 6.4,16 10.6,12 6.4,8').in(INK, '7.6,4 16.4,4 16,7.4 12.6,11 12.6,13 16,16.6 16.4,20 7.6,20 8,16.6 11.4,13 11.4,11 8,7.4');
    q.g(BLOOD[2], '8.6,6.6 15.4,6.6 12.4,10.6 12.4,16 16.2,18 16.2,20 7.8,20 7.8,18 11.6,16 11.6,10.6', false);
    q.s(t3(CREAM), '4,.6 20,.6 20,4 4,4').s(t3(CREAM), '4,20 20,20 20,23.4 4,23.4');
  },
  h_dread: q => {
    q.r(t3(CREAM), '12,.6 18.6,3 20.4,9 18,15 16,21 12,23.6 8,21 6,15 3.6,9 5.4,3', 7);
    for (const s of [-1, 1]) q.hole(12 + s * 3.9, 8.6, 2.3, 3).go(BLOOD[2], 12 + s * 3.8, 9.4, 1.1);
    q.hole(12, 17.4, 2.5, 4);
  },
  h_roll: q => {
    burning(q, [BLOOD[1], BLOOD[2]], [[0, 23], [1, 13], [7, 5], [15, 2], [16, 18], [8, 17], [5, 23]], 9, 11, [1, .72], true);
    skull(q, 15.4, 12, 1.3, INK, ['#6e6552', '#a89c7c', '#e2d6b2', '#fff8e0']);
  },
  h_fire: q => { q.flame(12, 23.4, 23, 11.4, 0, [FIRE[1], FIRE[2], FIRE[3], FIRE[4]]); },
  h_back: q => {
    arc(q, BLOOD[1], 13, 13, 4.4, 9.8, 0, Math.PI); arc(q, BLOOD[2], 13, 13, 5.6, 8.6, 0, Math.PI);
    q.g(BLOOD[1], '0,20 8.4,14.4 8.4,17.4 13.4,17.4 13.4,22.8 8.4,22.8 8.4,24', false).g(BLOOD[2], '2.4,20 7,16.8 7,18.6 13.4,18.6 13.4,21.6 7,21.6 7,23', false);
    cleaver(q, 17, 6, Math.PI / 2, 11, 4.4, { grip: 3.4, rim: true });
  },
  h_shade: q => {
    q.s(t3(BLADE), '2,1.6 22,1.6 22,12 18,18.6 12,23.4 6,18.6 2,12').in('#1d1e29', '4,3.6 20,3.6 20,11.6 16.6,17 12,20.8 7.4,17 4,11.6');
    q.s(t3(BLOOD), '8,7.4 16,7.4 16,14 8,17.4').s(t3(CREAM), '6,6 18,6 18,8.4 6,8.4').s(t3(CREAM), '10.8,3.2 13.2,3.2 13.2,6 10.8,6');
  },
  h_rite: q => {
    q.r(t3(BLOOD), '12,23.4! 5,17 1,10 3,3.6 8.4,2.4 12,6! 15.6,2.4 21,3.6 23,10 19,17', 6);
    q.s(t3(CREAM), '10.4,6 13.6,6 13.6,9.4 17,9.4 17,12.6 13.6,12.6 13.6,18 10.4,18 10.4,12.6 7,12.6 7,9.4 10.4,9.4');
  },
  h_hunger: q => {
    q.r(t3(BLOOD), '12,1 20,3 23.6,11 21,20 12,23.4 3,20 .4,11 4,3', 4).in(INK, '12,5 18,6 20.6,11.4 18.6,18 12,20 5.4,18 3.4,11.4 6,6', true);
    for (const [x, h] of [[5.6, 6], [9.8, 8], [14.2, 8], [18.4, 6]]) q.s(t3(CREAM), `${x - 2.1},4.4 ${x + 2.1},4.4 ${x},${4.4 + h}`).s(t3(CREAM), `${x - 2.1},20 ${x + 2.1},20 ${x},${20 - h * .8}`);
  },
  h_step: q => {
    q.s(t3(BLADE), '7,14 17,14 17,24 7,24').in(EDGE, '7,16 8.8,16 8.8,24 7,24').s(t3(CREAM), '3.6,12.4 20.4,12.4 20.4,15.6 3.6,15.6');
    q.s(t3(HILT), '10,3 14,3 14,12.6 10,12.6').l(HILT[0], '10,6 13,5').l(HILT[0], '10,9 13,8').plate(t3(BLOOD), 12, 2.6, 3);
    for (const s of [-1, 1]) burning(q, [BLOOD[1], BLOOD[2]], [[12 + s * 8, 1], [12 + s * 11.6, 6], [12 + s * 9.4, 6], [12 + s * 9.4, 11], [12 + s * 6.6, 11], [12 + s * 6.6, 6], [12 + s * 4.4, 6]], 12 + s * 8, 5.6, [1, .5]);
    q.r(t3(EARTH, 1), '0,24! 0,21 4,19 7,20 9,22.4 15,22.4 17,20 20,19 24,21 24,24!', 4);
  },
  h_shock: q => {
    burning(q, [BLOOD[1], BLOOD[2], FIRE[3]], [[0, 7], [7, 12], [4.6, 1], [10, 10], [14, 10], [19.4, 1], [17, 12], [24, 7], [20, 24], [4, 24]], 12, 19, [1, .8, .54]);
    cleaver(q, 12, 19.4, Math.PI, 21, 3.7, { grip: 0, rim: true });
    q.s(['#4a3a34', '#8a7466', '#c4ae98'], '0,15 7.6,20.4 8.4,24 0,24').s(['#4a3a34', '#8a7466', '#c4ae98'], '24,15 16.4,20.4 15.6,24 24,24').s(['#4a3a34', '#8a7466', '#c4ae98'], '2.4,8.6 5.4,9.6 4,12.4').s(['#4a3a34', '#8a7466', '#c4ae98'], '21.6,8.6 18.6,9.6 20,12.4');
  },
  h_follow: q => {
    const moon = (col: string, k: number, d: number) => q.c.body(col, { test: (x, y) => Math.hypot(x - 9, y - 15) < k && Math.hypot(x - 9 + d, y - 15 - d) > k - .2 }, 'glow');
    moon(BLOOD[1], 14.4, 5.2); moon(BLOOD[2], 13.8, 3.8); moon(EDGE, 13.2, 2.4); moon(BLOOD[1], 7.4, 2.4); moon(EDGE, 7, 1.2);
  },
  h_trail: q => {
    cleaver(q, 21.6, 3, Math.PI * .3, 10.6, 3.7, { grip: 3 });
    q.flame(5, 24, 17, 5.4, .4, [FIRE[1], FIRE[2], FIRE[3], FIRE[4]]).flame(13, 24, 11, 4.4, .4, [FIRE[1], FIRE[2], FIRE[3], FIRE[4]]).flame(20, 24, 7, 3.4, .4, [FIRE[1], FIRE[2], FIRE[3], FIRE[4]]);
  },
  h_gain: q => {
    const c = (x: number, k: number, r: R3) => q.s(r, `${x - 3 * k},${12 - 6 * k} ${x},${12 - 6 * k} ${x + 4.4 * k},12 ${x},${12 + 6 * k} ${x - 3 * k},${12 + 6 * k} ${x + 1.4 * k},12`);
    c(3, .7, [BLOOD[0], BLOOD[0], BLOOD[1]]); c(8.6, 1.15, t3(BLOOD)); c(16.4, 1.75, t3(CREAM));
  },
  h_weight: q => {
    q.hoop(t3(BLADE), 12, 5.6, 2.2, 5).s(t3(BLADE), '6.4,8 17.6,8 22.6,23 1.4,23');
    skull(q, 12, 15.4, .86, INK, ['#6e6552', '#a89c7c', '#e2d6b2', '#fff8e0']);
  },
  h_day: q => {
    star(q, 12, 11, 10, 7.4, 11.8, 11.8, BLOOD[1]); q.go(BLOOD[2], 12, 11, 7.6).go(FIRE[2], 12, 11, 5.8);
    cleaver(q, 12, 23.6, Math.PI, 16, 3.6, { grip: 4, rim: true });
  },
  h_two: q => { cleaver(q, 6.2, 23.4, Math.PI, 14.6, 3.5, { grip: 3 }); cleaver(q, 17.8, 20.4, Math.PI, 14.6, 3.5, { grip: 3 }); },
  h_great: q => {
    q.s(t3(WOOD), '3,3 6.4,3 6.4,24 3,24').s(t3(WOOD), '17.6,3 21,3 21,24 17.6,24').s(t3(WOOD), '1,.6 23,.6 23,4 1,4');
    q.s(t3(BLADE), '5.6,5.4 18.4,5.4 18.4,11 5.6,17').in(EDGE, '18.4,9.4 18.4,11.4 5.6,17.4 5.6,14.8');
    q.s(t3(BLOOD), '5,19 19,19 19,24 5,24').hole(12, 19.4, 2.8);
  },
  h_reap: q => {
    q.s(t3(CREAM), '6.4,2 9.4,2 7.6,24 4.4,24').s(t3(CREAM), '2,12 11,12.8 11,15.2 2,14.4');
    q.s(t3(BLADE), '4,.4 13,0 20,3.4 23.8,10 23.4,18 19.4,12 14.4,9 5,8').in(BLOOD[2], '4,5.6 14.6,6.4 20,10 23.6,17.8 19.4,12 14.4,9 5,8').in(EDGE, '5,.4 13,0 20,3.4 23.8,10 19,5 13,2 5,2.2');
  },
  h_storm: q => {
    for (const s of [0, Math.PI]) for (const [col, a, b, w] of [[BLOOD[1], 0, 2.5, 3.4], [BLOOD[2], .8, 2.5, 2.4]] as [string, number, number, number][]) q.c.body(col, { test: (i, j) => { const r = Math.hypot(i - 12, j - 12), t = (Math.atan2(i - 12, 12 - j) - s - .9 + TAU * 2) % TAU; return t > a && t < b && r < 11.7 && r > 11.7 - w * (t / b) - .3; } }, 'glow');
    cleaver(q, 18, 6, Math.PI / 4, 11, 4, { grip: 4 });
  },
  // ---- The Inquisitor
  n_nail: q => {
    burning(q, [VIOLET[0], VIOLET[1]], [[0, 23.6], [12, 9], [24, 23.6]], 12, 19, [1, .74]);
    nail(q, 3.6, 8, 10.6, 22, 1); nail(q, 20.4, 8, 13.4, 22, 1); nail(q, 12, 2.8, 12, 22.6, 1.35);
    q.go(LIGHT, 12, 21.6, 3.4, 2);
  },
  n_firm: q => {
    q.s(t3(PLATE), '7,17 17,17 18,24 6,24');
    for (const [x, y] of [[4.6, 4], [8.6, 2.6], [12.6, 2.6], [16.6, 4]]) q.r(t3(GOLD), `${x - .8},${y + 1}! ${x + .4},${y - .6} ${x + 2.8},${y - .6} ${x + 4},${y + 1}! ${x + 4},13! ${x - .8},13!`, 3);
    q.r(t3(GOLD), '3.6,11! 20.6,11! 20,16 17.6,19! 6.6,19! 4,16', 4).r(t3(GOLD), '3.4,9! 11,9.4 14.4,11 13.6,14 5,14.6! 3.4,13', 3);
  },
  n_storm: q => { burning(q, [VIOLET[0], VIOLET[1], VIOLET[3]], [[15.6, 0], [3.4, 13.4], [10, 13.4], [6.6, 24], [20.6, 9], [13.4, 9], [19, 0]], 12, 11.6, [1, .76, .44]); },
  n_long: q => { nail(q, 4.2, 4.2, 23, 23, 1.7); },
  n_rack: q => {
    for (let i = 0; i < 4; i++) q.s(t3(THIN), turn([[0, -3], [4, -7], [1.6, -7], [1.6, -12], [-1.6, -12], [-1.6, -7], [-4, -7]], 12, 12, i * TAU / 4));
    q.go(VIOLET[1], 12, 12, 2.8).go(LIGHT, 12, 12, 1.8);
  },
  n_fed: q => {
    for (const s of [0, Math.PI]) { arc(q, t3(THIN), 12, 12, 7.8, 11.6, s + .6, s + 2.6); head(q, t3(THIN), 12 + Math.sin(s + .06) * 9.6, 12 - Math.cos(s + .06) * 9.6, s - Math.PI * .43, 4.6, 6.2); }
    nail(q, 12, 7.4, 12, 18.4, 1.05, PLATE);
  },
  n_heavy: q => {
    q.s(t3(WOOD), '1,20.4 11.6,9.6 14.4,12.4 3.6,23'); q.s(t3(PLATE), '5.6,8.4 13.4,.6 23.4,10.6 15.6,18.4');
    q.s(t3(GOLD), '4.4,7.4 12.4,-.6 15,2 7,10').s(t3(GOLD), '14,17 22,9 24.6,11.6 16.6,19.6');
  },
  n_wit: q => {
    q.r(t3(GOLD), '0,12! 5,5 12,2.4 19,5 24,12! 19,19 12,21.6 5,19', 5).in(LIGHT, '2.4,12 7,7.4 12,5.4 17,7.4 21.6,12 17,16.6 12,18.6 7,16.6', true);
    q.go(VIOLET[0], 12, 12, 6).go(VIOLET[1], 12, 12, 4.6).in(INK, '9,7 15,7 15,9 13.4,9.4 13,14 12,17.4 11,14 10.6,9.4 9,9').d(LIGHT, '8,9 8,10');
  },
  n_conf: q => {
    q.s(t3(GOLD), '1.4,24 1.4,9 5.6,3 12,.4 18.4,3 22.6,9 22.6,24').in(VIOLET[1], '4.4,24 4.4,9.6 7.8,5.6 12,3.8 16.2,5.6 19.6,9.6 19.6,24');
    q.s(['#3a2216', '#7a4c2c', '#b07c4a'], '12,5.4 16,9 17,14 19.6,18 19.6,24 4.4,24 4.4,18 7,14 8,9').in(INK, '12,8.4 14.6,11 14.6,15 12,18 9.4,15 9.4,11').d(GOLD[2], '10,12 13,12');
  },
  n_shut: q => {
    q.hoop(t3(PLATE), 12, 8, 4, 7.2).s(t3(PLATE), '4.8,8 8,8 8,12 4.8,12').s(t3(PLATE), '16,8 19.2,8 19.2,12 16,12');
    q.s(t3(GOLD), '2.6,10.4 21.4,10.4 21.4,23.4 2.6,23.4').hole(12, 15.4, 2.4).in(INK, '10.8,16 13.2,16 14,21 10,21');
  },
  n_fire: q => { q.flame(12, 23.4, 23, 11.4, 0, ['#c8641a', '#ffb52e', '#ffe98c', '#ffffff']); },
  n_four: q => { for (const x of [3.6, 9.2, 14.8]) nail(q, x, 4, x, 20, .84, THIN); nail(q, 20.4, 4, 20.4, 23.8, .9, [VIOLET[1], VIOLET[2], VIOLET[3]]); },
  n_asyl: q => {
    q.s(t3(PLATE), '2,2 22,2 22,12 18,18.6 12,23.4 6,18.6 2,12').in(VIOLET[0], '4,4 20,4 20,11.6 16.6,17 12,20.8 7.4,17 4,11.6');
    court(q, t3(GOLD), 12, 12, 8.4, 2.4);
  },
  n_tithe: q => { q.plate(t3(GOLD), 12, 12, 11.4).c.body(t3(GOLD, 0), { test: (x, y) => { const d = Math.hypot(x - 12, y - 12); return d < 11.4 && d > 9; } }, 'round', 2); q.r(t3(BLOOD, 0), '12,18.6! 7,14.4 6,9.8 9,7.4 12,9.6! 15,7.4 18,9.8 17,14.4', 4); },
  n_pyre: q => {
    q.s('#2a0d10', '12,1 23.6,22.4 .4,22.4').flame(12, 21, 14, 6.4, 0, [FIRE[1], FIRE[2], FIRE[3], FIRE[4]]); court(q, t3(GOLD), 12, 15.6, 15.4, 2.6);
  },
  n_swift: q => {
    for (const s of [-1, 1]) for (const [y, x, h] of [[11, 7, 3], [7.4, 9.4, 3.4], [3.4, 11.4, 4]]) q.s(['#8a94b8', '#e2e8fa', '#ffffff'], `${12 + s},${y + 1} ${12 + s * x},${y - 2.6} ${12 + s * (x - 2)},${y + h - 1} ${12 + s},${y + h + 1.6}`);
    q.s(t3(GOLD), '10.4,6 13.6,6 13.6,19 12,24 10.4,19').s(t3(GOLD), '7,5 17,5 17,7.6 7,7.6').s(t3(GOLD), '10.6,0 13.4,0 13.4,5 10.6,5').l(LIGHT, '11,9 11,20');
  },
  n_tight: q => { court(q, VIOLET[0], 12, 15.6, 15, 1.9); court(q, VIOLET[1], 12, 15.6, 10.4, 1.7); q.g(GOLD[2], '12,9 17.6,18.8 6.4,18.8', false).g(LIGHT, '12,12 15,17.4 9,17.4', false); },
  n_arc: q => {
    for (const p of [[[12, 9], [14.4, 5.6], [10, 4], [12.6, 0]], [[7.6, 16], [3.4, 16.4], [5.4, 20], [.4, 23.4]], [[16.4, 16], [20.6, 16.4], [18.6, 20], [23.6, 23.4]]] as [number, number][][]) { line(q, VIOLET[1], 3.2, ...p); line(q, LIGHT, 1.3, ...p); }
    q.s(t3(GOLD), '12,6.6 18.6,18 5.4,18').in(INK, '12,11.4 14.6,15.8 9.4,15.8');
  },
  n_broad: q => {
    q.s(t3(WOOD), '10.4,12 13.6,12 13.6,24 10.4,24').s(t3(PLATE), '3,2 21,2 21,12.6 3,12.6').s(t3(GOLD), '1,1 5,1 5,13.6 1,13.6').s(t3(GOLD), '19,1 23,1 23,13.6 19,13.6');
    head(q, VIOLET[2], .6, 19, -Math.PI / 2, 4, 5.6); head(q, VIOLET[2], 23.4, 19, Math.PI / 2, 4, 5.6);
  },
  n_step: q => {
    q.r(t3(GOLD), '8,1! 16,1! 15.6,11 19,14.6 23,17 23.4,21! 7,21! 8,11', 5).s(t3(PLATE), '6.4,20.4 23.6,20.4 23.6,23.4 6.4,23.4').s(t3(PLATE), '7,.6 17,.6 17,4 7,4');
    for (const [y, x] of [[7, 1.6], [12, 0], [17, 1.6]]) q.g(VIOLET[2], `${x},${y} 6,${y} 6,${y + 1.8} ${x},${y + 1.8}`, false);
  },
  n_last: q => {
    q.s(t3(BLOOD), '5,14 14,10.4 14,22 9.6,18.6 5,23').s(t3(GOLD), '1,12 12,8 17,1.6 23.4,13.6 14,13 2,16.4').s(t3(GOLD), '15.6,.4 18.6,-.4 24,12.6 21.4,14.6').s(t3(GOLD), '0,11 3,10.4 4.4,16.4 1.4,17.4');
  },
  n_after: q => {
    for (const [r, col] of [[12, VIOLET[0]], [8.8, VIOLET[1]], [5.6, LIGHT]] as [number, string][]) arc(q, col, 12, 16, r - 1.9, r, 0, TAU, .62);
    q.s(t3(WOOD), '10.4,0 13.6,0 13.6,7 10.4,7').s(t3(GOLD), '6.4,5 17.6,5 17.6,15 6.4,15').in(GOLD[0], '6.4,8 17.6,8 17.6,9 6.4,9');
  },
  n_reach: q => {
    q.s([VIOLET[0], VIOLET[0], VIOLET[1]], '0,7 4,6 4,21 0,22').s(t3(PLATE), '3,5.4 6.4,5.4 6.4,21.6 3,21.6');
    q.r(t3(GOLD), '6,7! 13,6.4! 14,8 14,17 12.4,19.6! 6,20!', 4).r(t3(THIN), '10,7.4! 20,8! 21.4,9.7 20,11.4! 10,11.4!', 2);
    for (const [y, x] of [[11.8, 15.6], [14.6, 15], [17.2, 14]]) q.r(t3(GOLD), `9,${y}! ${x - 1},${y}! ${x},${y + 1.3} ${x - 1},${y + 2.7}! 9,${y + 2.7}!`, 2);
    q.star(20.4, 17, 4.6, LIGHT, 3.4).star(18, 3, 2.6, VIOLET[2], 2);
  },
  n_rose: q => {
    q.plate(t3(GOLD), 12, 12, 11.6).hole(12, 12, 9.4);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6, x = 12 + Math.sin(a) * 6, y = 12 - Math.cos(a) * 6; q.go(i % 2 ? VIOLET[1] : '#ff4a4a', x, y, 2.7).go(i % 2 ? VIOLET[2] : '#ffc0a0', x, y, 1.1); }
    q.go('#ffdc6e', 12, 12, 2.6).go(LIGHT, 12, 12, 1.4);
  },
  n_hammer: q => {
    burning(q, ['#b06a18', '#ffdc6e', LIGHT], [[0, 13], [5, 17], [5, 11], [10, 16], [18, 16], [22, 11.6], [21, 17.4], [24, 19], [20, 24], [2, 24], [0, 20]], 12, 21.6, [1, .84, .62]);
    const p = (...L: [number, number][]) => turn(L, 9.4, 10, -.42);
    q.s(t3(WOOD), p([4, -1.9], [17, -1.9], [17, 1.9], [4, 1.9])).s(t3(GOLD), p([-5, -8], [5, -8], [5, 8], [-5, 8])).s(t3(THIN), p([-6.2, -9.4], [6.2, -9.4], [6.2, -5.6], [-6.2, -5.6])).s(t3(THIN), p([-6.2, 5.6], [6.2, 5.6], [6.2, 9.4], [-6.2, 9.4]));
  },
  n_chain: q => {
    link(q, t3(GOLD), 6.6, 17.4, -Math.PI / 4, 2.4, 6, 3); link(q, t3(GOLD), 17.4, 6.6, -Math.PI / 4, 2.4, 6, 3);
    q.s(t3(PLATE), turn([[-1.9, -5.6], [1.9, -5.6], [1.9, 5.6], [-1.9, 5.6]], 12, 12, Math.PI / 4));
  },
  // ---- The elements of the other two
  u_grave: q => {
    burning(q, [GHOST[1], GHOST[2], GHOST[3]], [[12, .6], [18, 2.6], [20.4, 9], [21, 17], [22.6, 23.4], [17.4, 21], [14.6, 23.6], [11.6, 20.6], [8.6, 23.6], [6, 20.6], [1.4, 22.6], [3.4, 15], [3.6, 8], [6, 2.6]], 11.6, 9.6, [1, .8, .5], true);
    q.hole(8.4, 9.6, 1.9, 2.6).hole(15, 9.6, 1.9, 2.6).hole(11.8, 15.4, 1.6, 2.2);
  },
  u_cold: q => {
    for (const [a, l, w] of [[-.95, 13, 2], [-.42, 18, 2.3], [.08, 20, 2.5], [.56, 17, 2.2], [1.1, 12, 1.9]]) q.s([ICE[1], ICE[2], ICE[4]], turn([[0, -l], [w, -l * .6], [w * .7, 0], [-w * .7, 0], [-w, -l * .6]], 11.6, 21.6, a));
    q.r([ICE[0], ICE[1], ICE[2]], '4.6,24! 5,18.6 9,16.6 15,16.6 18.4,18.6 19,24!', 5);
  },
  a_frost: q => {
    for (let i = 0; i < 6; i++) { const p = (r: number, d: number): [number, number] => [12 + Math.sin(i * TAU / 6 + d) * r, 12 - Math.cos(i * TAU / 6 + d) * r]; line(q, ICE[2], 2.4, [12, 12], p(10.6, 0)); line(q, ICE[2], 2, p(6, 0), p(9.6, .42)); line(q, ICE[2], 2, p(6, 0), p(9.6, -.42)); }
    for (let i = 0; i < 6; i++) line(q, ICE[4], 1, [12, 12], [12 + Math.sin(i * TAU / 6) * 10.4, 12 - Math.cos(i * TAU / 6) * 10.4]);
    q.go(ICE[4], 12, 12, 2.4);
  },
  a_spark: q => {
    burning(q, [BOLT[1], BOLT[2], BOLT[4]], [[15.6, 0], [3.4, 13.4], [10, 13.4], [6.6, 24], [20.6, 9], [13.4, 9], [19, 0]], 12, 11.6, [1, .76, .44]);
  },
} satisfies Record<string, (q: Ic) => void>);

/** Simpler drawings for pictures under 24 pixels, of those that do not survive being made that small. */
export const TINY: Record<string, (q: Ic) => void> = {
  h_doom: q => { q.s(t3(CREAM), '3,3 21,3 21,21 3,21').s(t3(CREAM), '1.5,0 22.5,0 22.5,3.6 1.5,3.6').s(t3(CREAM), '1.5,20.4 22.5,20.4 22.5,24 1.5,24'); skull(q, 12, 12, 1.12, CREAM[2], ['#2a0c14', '#5a0d1a', '#9c1a2a', '#c0283a']); },
  h_hunger: q => {
    q.r(t3(BLOOD), '12,.5 20,2 24,11 21,21 12,23.5 3,21 0,11 4,2', 4).in(INK, '3,4.5 21,4.5 21,19.5 3,19.5');
    const top = ['332332332332', '332332332332', '.2..2..2..2.', '.2..2..2..2.'], col = { 3: EDGE, 2: CREAM[1] }; stamp(q, 12, 7.4, top, col); stamp(q, 12, 17, top.slice(1).reverse(), col);
  },
  h_gain: q => { chevrons(q, BLOOD[1], BLOOD[2], EDGE); },
  h_weight: q => { q.hoop(t3(BLADE), 12, 4.8, 1.5, 4.8).s(t3(BLADE), '5.4,6 18.6,6 23,24 1,24'); skull(q, 12, 15, 1.12, INK, ['#6e6552', '#a89c7c', '#e2d6b2', '#fff8e0']); },
  n_fed: q => {
    q.c.body(GOLD[2], { test: (i, j) => { const u = Math.hypot(i - 12, j - 12.6), t = (Math.atan2(i - 12, 12.6 - j) + TAU) % TAU; return u < 11.3 && u > 7.4 && t < 4.9; } }, 'flat');
    q.facet(GOLD[2], '-1,11.6 7.6,11.6 3.2,3.6').facet(PLATE[2], '8.4,7.6 15.6,7.6 15.6,10 8.4,10').facet(PLATE[1], '10.5,10 13.5,10 13.5,15 12,18 10.5,15');
  },
  n_rose: q => {
    q.plate(t3(GOLD), 12, 12, 11.9).hole(12, 12, 9.4); const r = '#ff4a4a', v = VIOLET[1];
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4; q.go(r, 12 + Math.sin(a) * 6.2, 12 - Math.cos(a) * 6.2, 2.4).go(v, 12 + Math.sin(a + TAU / 8) * 6.4, 12 - Math.cos(a + TAU / 8) * 6.4, 1.9); } q.go('#ffe98c', 12, 12, 2.4);
  },
  u_quick: q => {
    q.s(['#573621', '#8a5c38', '#b98352'], '13,.6 19.4,.6 24,7.4 20.4,23.4 12,23.4 8.4,7.4').in(BONE[3], '14.8,4 17.6,4 17.6,7.4 21,7.4 21,10.2 17.6,10.2 17.6,18.6 14.8,18.6 14.8,10.2 11.4,10.2 11.4,7.4 14.8,7.4');
    for (const [y, w] of [[5.6, 6], [11.4, 7.4], [17.4, 8.4]]) q.g(GRAVE[3], `0,${y} ${w},${y} ${w},${y + 1.8} 0,${y + 1.8}`, false);
  },
  a_gain: q => { chevrons(q, GLASS[1], GLASS[2], SILVER[3]); },
  a_full: q => { for (let i = 0; i < 5; i++) { const a = -1.16 + i * .58; q.facet(i % 2 ? SILVER[2] : SILVER[3], turn([[0, -19.4], [2.4, -15], [1.3, -13], [1.3, -4], [-1.3, -4], [-1.3, -13], [-2.4, -15]], 12, 20, a)); } q.r(t3(HIDE), '6,17 9,15 15,15 18,17 18,21 15,24! 9,24! 6,21', 5); },
  u_giant: q => {
    q.go(GRAVE[0], 12, 10, 11.8, 10); for (const s of [-1, 1]) q.facet(BONE[2], `${12 + s * 5},7 ${12 + s * 12},5 ${12 + s * 11.6},-.4 ${12 + s * 8},2.4 ${12 + s * 5},2`);
    for (const s of [-1, 1]) { q.s(t3(BONE), `${12 + s * 1},24 ${12 + s * 1},18 ${12 + s * 11.9},17 ${12 + s * 11.9},24`); for (const k of [4.6, 8.4]) q.in(INK, `${12 + s * k - .7},20 ${12 + s * k + .7},20 ${12 + s * k + .7},24 ${12 + s * k - .7},24`); }
    skull(q, 12, 10.6, q.c.W < 20 ? 1.4 : 1.32, GRAVE[1]); q.go(GRAVE[4], 8.4, 10, 1.1).go(GRAVE[4], 15.8, 10, 1.1);
  },
  h_shade: q => {
    q.s(t3(BLADE), '1.5,1.5 22.5,1.5 22.5,12 18,19 12,24 6,19 1.5,12').in('#1d1e29', '4.5,4.5 19.5,4.5 19.5,11.6 16.6,17 12,20.8 7.4,17 4.5,11.6');
    q.facet(BLOOD[2], '7.5,9 16.5,9 16.5,13 7.5,17').facet(BLOOD[3], '7.5,9 9,9 9,16.4 7.5,17').facet(EDGE, '6,6.4 18,6.4 18,9 6,9').facet(EDGE, '10.5,3.4 13.5,3.4 13.5,6.4 10.5,6.4');
  },
  n_asyl: q => { q.s(t3(PLATE), '1.5,1.5 22.5,1.5 22.5,12 18,19 12,24 6,19 1.5,12').in(VIOLET[0], '4.5,4.5 19.5,4.5 19.5,11.6 16.6,17 12,20.8 7.4,17 4.5,11.6').facet(GOLD[2], '12,5 18.6,16.4 5.4,16.4').in(VIOLET[0], '12,9.8 14.4,14 9.6,14'); },
  a_quick: q => {
    for (const s of [-1, 1]) for (const [y, l] of [[3, 11.6], [10, 10.4]]) q.facet(y < 5 ? SILVER[3] : SILVER[2], `${12 + s * 4},${y + 2.6} ${12 + s * l},${y - 2.6} ${12 + s * (l - 1.6)},${y + 4} ${12 + s * 4},${y + 7.4}`);
    q.s(t3(HIDE), '7.5,1.5 16.5,1.5 16.5,22.5 7.5,22.5').facet(SILVER[2], '6.6,0 17.4,0 17.4,3.6 6.6,3.6').facet(SILVER[2], '6.6,20.4 17.4,20.4 17.4,24 6.6,24').facet(GLASS[3], '12,6.4 15,12 12,17.6 9,12');
  },
  u_banner: q => {
    q.s(t3(WOOD), '1.5,1 4.5,1 4.5,24 1.5,24').facet(RUST[2], '4.5,3 22.5,3 19.8,10 22.5,18 18,18 15,22 12,18 4.5,18').facet(RUST[1], '4.5,15 22,15 22.5,18 18,18 15,22 12,18 4.5,18').facet(BONE[2], '.6,0 5.4,0 5.4,2.6 .6,2.6');
    skull(q, 12.6, 10, q.c.W < 20 ? .84 : .72);
  },
};
/** And of those that only have to be simpler still under 20 pixels. */
export const TINIEST: Record<string, (q: Ic) => void> = {
  h_two: q => {
    for (const [X, y] of [[6, 4.5], [18, 1.5]]) {
      q.s(t3(BLADE), `${X - 3},${y + 4.5} ${X + 3},${y + 4.5} ${X + 3},${y + 18} ${X - 3},${y + 15}`).in(EDGE, `${X + 1.5},${y + 4.5} ${X + 3},${y + 4.5} ${X + 3},${y + 18} ${X + 1.5},${y + 17.4}`);
      q.facet(CREAM[2], `${X - 4.5},${y + 3} ${X + 4.5},${y + 3} ${X + 4.5},${y + 4.5} ${X - 4.5},${y + 4.5}`).facet(HILT[1], `${X - .8},${y - 1.5} ${X + .8},${y - 1.5} ${X + .8},${y + 3} ${X - .8},${y + 3}`);
    }
  },
  h_step: q => {
    q.s(t3(BLADE), '7.5,15 16.5,15 16.5,24 7.5,24').in(EDGE, '7.5,16 9,16 9,24 7.5,24').s(t3(CREAM), '3,12 21,12 21,15.6 3,15.6').s(t3(HILT), '10.5,3 13.5,3 13.5,12 10.5,12').facet(BLOOD[2], '9,0 15,0 15,4.4 9,4.4');
    for (const s of [-1, 1]) q.g(BLOOD[2], `${12 + s * 7.6},0 ${12 + s * 11.9},4.6 ${12 + s * 9.2},4.6 ${12 + s * 9.2},10.4 ${12 + s * 6.2},10.4 ${12 + s * 6.2},4.6 ${12 + s * 3.6},4.6`, false);
  },
  n_rack: q => {
    for (let i = 0; i < 4; i++) { const p = (...L: [number, number][]) => turn(L, 12, 12, i * TAU / 4); q.facet(GOLD[1], p([0, -3], [6, -9], [1.6, -9], [1.6, -12], [-1.6, -12], [-1.6, -9], [-6, -9])).facet(GOLD[2], p([0, -4.4], [3.6, -8], [.4, -8], [.4, -12], [-1.6, -12], [-1.6, -8], [-3.6, -8])); }
    q.go(LIGHT, 12, 12, 1.6);
  },
  n_chain: q => {
    const ring = (y: number) => q.c.body(t3(GOLD), { test: (i, j) => { const u = Math.abs(i - 12), v = Math.max(0, Math.abs(j - y) - 1.6), d = Math.hypot(u, v); return d < 5.3 && d > 2; } }, 'cut');
    ring(5.4); ring(18.6); q.facet(PLATE[2], '10.5,8.4 13.5,8.4 13.5,15.6 10.5,15.6').facet(PLATE[1], '12,8.4 13.5,8.4 13.5,15.6 12,15.6');
  },
  u_drill: q => {
    for (const s of [-1, 1]) line(q, INK, 4.4, [12 + s * 10, 1.6], [12 - s * 2, 11]); for (const s of [-1, 1]) q.facet(s < 0 ? BONE[3] : BONE[2], turn([[-1.3, -11], [1.3, -11], [1.3, 4], [-1.3, 4]], 12 + s * 3, 8.6, s * .9));
    q.s(t3(RUST), '3,13 21,13 19.5,24 4.5,24').plate([BONE[1], BONE[2], BONE[3]], 12, 12.6, 9.8, 3.4).facet(BONE[2], '3.6,18 20.4,18 20,20 4,20');
  },
  u_legion: q => {
    for (const X of [4, 12, 20]) q.facet(IRON[3], `${X - .9},9 ${X - .9},3 ${X - 1.8},3 ${X},-.6 ${X + 1.8},3 ${X + .9},3 ${X + .9},9`);
    const col = { R: RUST[3], r: RUST[2], o: RUST[1], 3: BONE[3], 2: BONE[2], k: INK };
    for (const X of [3.8, 20.2]) stamp(q, X, 12.6, ['.Rrr.', 'Rrrro', '3k3k2', '33322', '.3k2.'], col); stamp(q, 12, 17.4, ['.RRrrr.', 'RRrrrro', 'rrrrroo', '3kk3kk2', '3kk3kk2', '333k322', '.3k3k2.'], col);
  },
  a_frost: q => { const L = ['......4......', '....3.4.3....', '..3..343..3..', '...4..4..4...', '.3..4.4.4..3.', '..3..444..3..', '4444444444444'], M = [...L, ...L.slice(0, 6).reverse()], { c } = q, o = Math.round(c.W / 2 - 6.5); M.forEach((s, j) => [...s].forEach((h, i) => { if (h !== '.') c.dot(ICE[+h - 1], o + i, o + j, true); })); },
  a_crit: q => {
    q.s([GLASS[1], GLASS[2], GLASS[3]], '1.5,1.5 22.5,1.5 22.5,22.5 1.5,22.5').in(GLASS[3], '3,3 9,3 3,9');
    for (const p of [[[14, 10], [10.5, 5], [11.5, 1.5]], [[14, 10], [22.5, 6]], [[14, 10], [18, 16], [17, 22.5]], [[14, 10], [8, 13], [6, 22.5]], [[8, 13], [1.5, 11]], [[18, 16], [22.5, 18]]] as [number, number][][]) q.c.inlay(INK, rod(p, 1.5));
    q.go(GLASS[4], 14, 10, 2.3);
  },
  a_dust: q => {
    star(q, 12, 12, 8, 3.4, 6.4, 6.4, GLASS[2]);
    for (let i = 0; i < 8; i++) q.facet(i % 2 ? GLASS[3] : SILVER[3], turn([[0, -11.9], [1.7, -8.6], [.6, -6.4], [-.6, -6.4], [-1.7, -8.6]], 12, 12, i * TAU / 8)); q.go('#ffffff', 12, 12, 2.6);
  },
  a_wound: q => { q.go(GLASS[1], 12, 12, 7.4); star(q, 12, 12, 4, 3, 7, 7, GLASS[2]); for (let i = 0; i < 4; i++) q.facet(SILVER[i % 3 ? 2 : 3], turn([[0, -3.6], [2.8, -9], [1.7, -15.4], [-1.7, -15.4], [-2.8, -9]], 12, 12, i * TAU / 4 + TAU / 8)); q.go('#ffffff', 12, 12, 2.4); },
  h_day: q => {
    q.go(BLOOD[1], 12, 11, 12).go(BLOOD[2], 12, 11, 10.4).go(FIRE[2], 12, 11, 8);
    q.facet(INK, '4.4,4.4 19.6,4.4 19.6,9.2 18.2,9.2 18.2,24 5.8,24 5.8,9.2 4.4,9.2').s(t3(BLADE), '7.5,7.5 16.5,7.5 16.5,24 7.5,21').facet(EDGE, '14.6,7.5 16.5,7.5 16.5,24 14.6,23.4').facet(CREAM[1], '6,5.8 18,5.8 18,7.6 6,7.6').facet(HILT[1], '10.5,0 13.5,0 13.5,5.6 10.5,5.6');
  },
  u_wall: q => {
    const s = (X: number, y: number, k: number, r: string[]) => q.facet(INK, `${X - 5 * k - 1.2},${y - 1.2} ${X + 5 * k + 1.2},${y - 1.2} ${X + 5 * k + 1.2},${y + 9 * k} ${X},${y + 16 * k + 1.4} ${X - 5 * k - 1.2},${y + 9 * k}`).s(t3(r), `${X - 5 * k},${y} ${X + 5 * k},${y} ${X + 5 * k},${y + 9 * k} ${X},${y + 16 * k} ${X - 5 * k},${y + 9 * k}`);
    s(4.6, 2.4, .9, IRON.slice(1)); s(19.4, 2.4, .9, IRON.slice(1)); s(12, 5, 1.12, RUST.slice(1)); q.facet(BONE[3], '10.4,9.4 13.6,9.4 13.6,12.6 10.4,12.6');
  },
};
/** Three arrowheads, each larger than the last. */
function chevrons(q: Ic, ...cols: string[]) { cols.forEach((col, i) => { const h = [4.6, 7.4, 10.4][i], x = [7.4, 14.4, 23.4][i], w = [3, 3.4, 4.4][i]; q.facet(col, `${x - h * .75 - w},${12 - h} ${x - h * .75},${12 - h} ${x},12 ${x - h * .75},${12 + h} ${x - h * .75 - w},${12 + h} ${x - w},12`); }); }
