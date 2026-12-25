// The round map in the corner: a disc of dark slate held by the same iron as the globe, and the signs on it. Nothing else is on it: no ground, no crowd. Only you, the places you can walk to, chests, elites and the Hearse.
// It is painted in the finer pixels of the corners, once for each size in `TRIMS`. The smallest has signs of its own, drawn by hand.
import { Work, INK } from './frames.ts'; import { Ic } from './icons.ts'; import type { R3 } from './relief.ts'; import { IRON } from './globe.ts'; import { type Img } from '../png.ts'; import { METAL, TRIMS } from '../../../src/slice/sizes.ts';
const LX = -.52, LY = -.66, LZ = .54, LN = Math.hypot(LX, LY, LZ), lit = (x: number, y: number, z: number) => (x * LX + y * LY + z * LZ) / LN, TAU = Math.PI * 2;
const h = (a: number, b: number) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
/** Slate, lit from the upper left, split along its grain in a few long flat steps. It is quiet: what is on it is what you look at. A thin ring of iron leaves as much of it free as it can, and four studs say where north, east, south and west are. */
function plate(n: number, R: number): Img {
  const c = n / 2, OUT = c - 1, G = R + (OUT - R) * .42, k = new Work(n, n), S = ['#0a0b11', '#101119', '#141620', '#1b1d29'], grain = R / 2.6; k.n++;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x + .5 - c, Y = y + .5 - c, r = Math.hypot(X, Y); if (r > OUT + 1) continue; const nx = X / (r || 1), ny = Y / (r || 1);
    if (r <= R) { /* the grain runs from the lower left to the upper right, in layers */ const g = X * .5 + Y + Math.sin(X * .11) * 2.4, layer = Math.floor(g / grain), edge = g - layer * grain, near = r > R - 2.5 && nx * LX + ny * LY > .1; k.px(x, y, S[near ? 0 : edge < 1 ? 3 : h(layer, 3) > .5 ? 2 : 1]); continue; }
    if (r > OUT || r < R + 1) { k.px(x, y, INK); continue; } if (r < G) { const e = (r - R) / (G - R); k.px(x, y, e < .6 ? '#0a0910' : nx * LX + ny * LY < -.25 ? '#221f2b' : '#131119'); continue; }
    const u = (r - G) / (OUT - G) * 2 - 1, z = Math.sqrt(Math.max(0, 1 - u * u * .92)), l = lit(nx * u * .96, ny * u * .96, z); k.px(x, y, r < G + .8 ? INK : IRON[l > .93 ? 4 : l > .74 ? 3 : l > .42 ? 2 : l > .05 ? 1 : 0]);
  }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, m = (G + OUT) / 2, w = (OUT - G) / 2 + .9; k.ball(METAL.bronze, c + Math.sin(a) * m, c - Math.cos(a) * m, i ? w * .8 : w + .3); }
  return k.img();
}
/** Signs for the smallest size, drawn by hand. `.` nothing, `#` the dark edge, a to i the colours in front of it. */
const SIGN: Record<string, [string, string]> = {
  /* a tomb of grey stone, gold chains crossed over it, a red seal where they meet */
  vault: ['#4a4e5a #7b8088 #a9aca9 #dddfd4 #eabd4f #96611f #d23a33 #ff8a6a', '.###########.|#dddddddddcb#|#dccccccccbb#|#############|#cebbbbbbbeb#|#cfebbbbbefa#|#cbfe###efba#|#cbb#hgg#bba#|#cbb#ggg#bba#|#cbef###feba#|#ceebbbbbeea#|#baaaaaaaaaa#|.###########.'],
  /* a bowl of blood on a foot */
  font: ['#565b66 #8a8f96 #b9bdbb #ece9d8 #7a1624 #c2362e #ff8a6a', '.###########.|#deeeeeeeeeb#|#deffgffffeb#|#cdefffffebb#|#############|.#dccccccba#.|..#dcccbba#..|...##cbb##...|....#dba#....|....#cba#....|...#dccba#...|..#dcccbba#..|..#########..'],
  /* a child with a light */
  soul: ['#28304e #46548a #7e92c8 #c9d6f2 #fff1dc #ffb23e #fff6d8 #b0742a', '...#####.....|..#cbbbc#....|.#cbbbbbc#.#.|.#cbeeebc##f#|.#cbaeabc##g#|.#bbeeebb##g#|..#bdddb#.#h#|.#cddddcc##h#|#cdd#dddccch#|#cdddddcc####|#cddddddcb#..|#bcccccccb#..|.#########...'],
  /* her gate: an arch with day in it */
  gate: ['#4e5663 #7b8088 #b4b8ba #dddfd4 #c9822c #ffd98a #ffffff', '....#####....|..##ddccb##..|.#dcc###bbb#.|.#dc#fff#ba#.|#dc#ffgff#ba#|#dc#fgggf#ba#|#cc#fgggf#ba#|#dc#fgggf#ba#|#dc#fgggf#ba#|#cc#fgggf#ba#|#dc#efffe#ba#|#ccbbbbbbbba#|#############'],
  /* the Abbot's red candle on its gilt foot */
  tithe: ['#6d1420 #a3242a #d2483a #f59a74 #eabd4f #ffb23e #fff6d8 #8f5c1e', '......#......|.....#f#.....|....#fgf#....|....#fgf#....|.....#g#.....|...#######...|...#dcccb#...|...#dccba#...|...#dcccb#...|...#dcdba#...|.##dccccba##.|#eeeeeeeeehh#|.###########.'],
  /* a small house with a blue light in it */
  shrine: ['#1b2452 #3a4da0 #5f78d0 #9fb4ee #e6eeff #8fd0ff #ffffff', '......#......|.....#e#.....|....#edc#....|...#eddcc#...|..#edd#ccb#..|.#edd#f#ccb#.|####d#f#c####|..#d#fgf#b#..|..#d#fgf#b#..|..#d#fgf#b#..|..#d#fff#b#..|.#edddccccb#.|.###########.'],
  /* a small casket */
  casket: ['#4d2a14 #7a4a1c #a86a26 #d6a444 #f8e2a0 #fff6d8', '..#########..|.#deccccced#.|#ddebcccbedc#|#dcebcccbedb#|#eeeeedeeeed#|#####ede#####|#dceb#f#bedb#|#dcebb#bbedb#|#ccdbbbbbdcb#|#badaaaaadba#|.###########.'],
  /* a black coach on two wheels, a cross on its roof */
  hearse: ['#24263a #3e4058 #6d6b88 #a9a6c4 #eabd4f #ef6a4c #ffc39a', '......#e#......|.....#eee#.....|......#e#......|..###########..|.#dcccccccccb#.|.#############.|.#cb#ff#ff#ba#.|.#cb#fg#fg#ba#.|.#cb#ff#ff#ba#.|.#bbbbbbbbbba#.|#eeeeeeeeeeeee#|.##ccc###ccc##.|..#cec#.#cec#..|..#ccc#.#ccc#..|...###...###...'],
  /* a skull, tinted by the kind of elite */
  elite: ['#6f6a60 #8f897c #b0aa9a #d6d0c0 #ffffff', '..#######..|.#eeeeedd#.|#eeeeeeddc#|#ee##e##dc#|#e###e###c#|#e###d###c#|#dde#e#ddb#|.#ddeddcb#.|..#c#c#c#..|..#c#c#b#..|...#####...'],
};
/** The same signs for the two finer sizes, painted like the icons of the skills: one plain thing each, lit from the upper left, on a field of 24. */
const ROCK: R3 = ['#4a4e5a', '#8a9098', '#e2e3d8'], GILT: R3 = ['#7a4a16', '#d99a34', '#fff0b0'], RED: R3 = ['#6d1420', '#c8362e', '#ff9a7a'];
const GOLD = ['#6b3f14', '#b57622', '#f0bf48', '#fff2b0', '#ffffff'];
const DRAWN: Record<string, (q: Ic) => void> = {
  vault: q => q.s(ROCK, '2,4 22,4 22,23 2,23').s(ROCK, '0,1 24,1 24,6 0,6').l('#e8b040', '3,7 20,21', 2.6).l('#e8b040', '19,7 2,21', 2.6).plate(RED, 12, 14.4, 5).in('#ffd0b0', '9,12 12,11 10,14'),
  font: q => q.s(ROCK, '1,4 23,4 20,13 15,16 15,18 20,23 4,23 9,18 9,16 4,13').in('#5c0e1a', '3,4 21,4 20,8 4,8').in('#d8342e', '4,5 20,5 19,8 5,8').in('#ff9a7a', '6,5 11,5 10,6 6,6'),
  soul: q => q.r(['#46548a', '#8fa2d6', '#eaf0ff'], '9,11 14,11 18,23! 3,23!').o(['#28304e', '#46548a', '#8fa2d6'], 11, 7, 6.4).o(['#c99a7a', '#f4d3b4', '#fff4e4'], 11.6, 8.4, 3.9).d('#28304e', '10,8 13,8').s(['#a89a78', '#e8dcb8', '#fffaf0'], '19,13 22,13 22,21 19,21').g('#ff9a34', '20.5,4! 23.4,9 22,13 19,13 17.6,9').g('#fff3c4', '20.5,7! 21.6,10 21,12 20,12 19.4,10'),
  gate: q => q.s(ROCK, '2,23 2,9 5,4 9,1 15,1 19,4 22,9 22,23').g('#ffb648', '6,23! 6,10 8,7 12,5 16,7 18,10 18,23!').g('#fff3c4', '9,23! 9,12 12,8 15,12 15,23!'),
  tithe: q => q.s(GILT, '2,18 22,18 19,23 5,23').s(RED, '7,9 17,9 17,19 7,19').s('#ff9a7a', '6,8 9,8 9,14 7,14').g('#ff9a34', '12,-1! 15.8,4.6 14.8,7.6 12,9 9.2,7.6 8.2,4.6').g('#fff3c4', '12,2.6! 13.8,5.8 12.8,8 11.2,8 10.2,5.8'),
  shrine: q => q.s(ROCK, '3,10 21,10 21,23 3,23').s(['#1b2452', '#4a62c4', '#b4c8ff'], '12,0 24,11 0,11').g('#5fb4ff', '8,22! 8,15 12,12 16,15 16,22!').g('#ffffff', '10.6,21! 10.6,16 12,14.6 13.4,16 13.4,21!'),
  casket: q => q.s(['#5a3018', '#a0642c', '#e0a45c'], '1,11 23,11 23,22 1,22').r(['#5a3018', '#b0702e', '#f0b86a'], '1,12! 1,7 5,3 19,3 23,7 23,12!').s(GILT, '4,3 8,3 8,22 4,22').s(GILT, '16,3 20,3 20,22 16,22').s(GILT, '0,10 24,10 24,13 0,13').plate(GILT, 12, 13, 3.4).in(INK, '11,12 13,12 13,15 11,15'),
  hearse: q => q.s(['#24263a', '#4a4c68', '#9a97b8'], '3,7 21,7 21,17 3,17').s(['#24263a', '#5c5c7c', '#b4b0cc'], '1,4 23,4 21,8 3,8').s(GILT, '11,-1 13,-1 13,5 11,5').s(GILT, '9,1 15,1 15,3 9,3').in('#ef5a3c', '6,10 11,10 11,15 6,15').in('#ef5a3c', '13,10 18,10 18,15 13,15').in('#ffb08a', '6,10 9,10 6,13').in('#ffb08a', '13,10 16,10 13,13').plate(GILT, 6.5, 19, 4.4).plate(GILT, 17.5, 19, 4.4).hole(6.5, 19, 2.6).hole(17.5, 19, 2.6).in('#d99a34', '5.6,18 7.4,18 7.4,20 5.6,20').in('#d99a34', '16.6,18 18.4,18 18.4,20 16.6,20'),
  elite: q => { q.r(['#6f6a60', '#b8b2a2', '#ffffff'], '12,0 20,2 23,9 21,15 18,16! 18,23! 6,23! 6,16! 3,15 1,9 4,2'); q.hole(7.4, 10.6, 3.1, 3.4).hole(16.6, 10.6, 3.1, 3.4).in(INK, '12,13 14,17 10,17'); for (const x of [9, 12, 15]) q.in('#6f6a60', `${x - .5},19 ${x + .5},19 ${x + .5},23 ${x - .5},23`); },
};
const drawn = (n: string, W: number): Img => { const q = new Ic(GOLD, W); DRAWN[n](q); return q.c.img(null); };
const sign = ([cols, rows]: [string, string]): Img => { const C = cols.split(' '), L = rows.split('|'), k = new Work(L[0].length, L.length); k.n++; L.forEach((r, y) => { if (r.length !== L[0].length) throw new Error(`row ${y} of a sign is ${r.length} wide, not ${L[0].length}: ${r}`); [...r].forEach((q, x) => { if (q !== '.') k.px(x, y, q === '#' ? INK : C['abcdefghi'.indexOf(q)]); }); }); return k.img(); };
/** You, turned eight ways: a pale arrowhead with a dark edge. */
const YOU = [ /* down */ '##.....##|#d##.##c#|#ddd#ccc#|#dddcccc#|.#ddccc#.|.#ddccc#.|..#dcc#..|..#dcc#..|...###...', /* down and right */ '......##.|.....#dd#|....#ddd#|...#dddd#|...#dddd#|.##ddddd#|#ccccddd#|#ccccccd#|.#######.'];
const turned = (d: number): Img => { const g = YOU[d % 2].split('|').map(r => [...r]), N = 9, at = (x: number, y: number): string => { /* quarter turns against the clock: down, right, up, left */ let X = x, Y = y; for (let i = 0; i < d >> 1; i++) [X, Y] = [N - 1 - Y, X]; return g[Y][X]; }, k = new Work(N, N); k.n++; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = at(x, y); if (q !== '.') k.px(x, y, q === '#' ? INK : q === 'c' ? '#e0c890' : '#fffaf0'); } return k.img(); };
/** The same arrow for the finer sizes: a long head with a notch behind, one side in the light. */
const head = (d: number, N: number): Img => { const c = N / 2, a = d * Math.PI / 4, X = Math.sin(a), Y = Math.cos(a), R = c - 1, k = new Work(N, N), side = (x: number, y: number) => { const f = (x + .5 - c) * X + (y + .5 - c) * Y, s = (x + .5 - c) * Y - (y + .5 - c) * X, w = (R - f) * .46; return f <= R && Math.abs(s) <= w && f >= -R * .78 + Math.max(0, R * .5 - Math.abs(s)) * .55 ? s : null; }; k.n++; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = side(x, y); if (s !== null) k.px(x, y, s * (Y * -LX + X * LY > 0 ? -1 : 1) > 0 ? '#fffaf0' : '#d9bd80'); else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => side(x + i, y + j) !== null)) k.px(x, y, INK); } return k.img(); };
export const CHARTS: Record<string, () => Img> = { ...Object.fromEntries(Object.values(TRIMS).map(T => ['chart_' + T.id, () => plate(T.chart.n, T.chart.r)])), ...Object.fromEntries(Object.entries(SIGN).flatMap(([n, s]) => Object.values(TRIMS).map(T => ['sign_' + n + '_' + T.id, () => T.id === 'c' ? sign(s) : drawn(n, n === 'elite' ? Math.round(T.chart.sign * .72) : T.chart.sign)]))), ...Object.fromEntries([...Array(8).keys()].flatMap(d => [[`you_${d}_a`, () => head(d, 17)], [`you_${d}_b`, () => head(d, 13)], [`you_${d}_c`, () => turned(d)]])) };
