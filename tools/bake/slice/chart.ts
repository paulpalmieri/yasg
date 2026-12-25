// The round map in the corner: a disc of dark slate held by the same iron as the globe, and the signs on it. The game draws the ground plan and the foes on it itself.
// It is painted in the finer pixels of the corners, once for each size in `TRIMS`. The signs are the same in all of them.
import { Work, INK } from './frames.ts'; import { IRON } from './globe.ts'; import { type Img } from '../png.ts'; import { METAL, TRIMS } from '../../../src/slice/sizes.ts';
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
/** Signs, drawn by hand. `.` nothing, `#` the dark edge, a to i the colours in front of it. */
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
  /* something that heals */
  flask: ['#6b1420 #c2362e #ff8a6a #ffe6d2', '..###..|.#dcb#.|##bbb##|#dcbbb#|##bbb##|.#bba#.|..###..'],
};
/** What stands on the ground, no larger than it has to be: you read them together, as a place. */
const SPOT: Record<string, [string, string]> = {
  tree: ['#3a2c28 #5c463a #7d604c', 'c.b.b|.cb.a|b.cb.|.bb..|..b..|..ba.'], pillar: ['#343a4c #50586e #7c86a0', 'ccb|cbb|bba'], tomb: ['#2c3142 #434a60 #656e88', '.c.|cbb|cba|cba'], cross: ['#2c3142 #434a60 #656e88', '.c.|cbb|.b.|.b.'],
  urns: ['#4a2c1e #75482c #a06a3e', 'cb.|bac|.ba'], fire: ['#4a3228 #d8702c #ffd27a', '.b.|.c.|bcb|.a.'], oak: ['#2c2422 #4c3a32 #6e5444', '..c...b..|c..c.b..b|.cc.cb.b.|c.cccbbb.|.cbcbbb.b|..cbbbba.|...cba...|..ccbaa..|.b..b..a.'], /* one of the dead, and a large one */ foe: ['#8a231c #e2503c #ff9a7a', '####|#cb#|#ba#|####'], ogre: ['#8a231c #e2503c #ff9a7a', '#####|#ccb#|#cbb#|#bba#|#####'], wisp: ['#5fd4bd', 'a'],
};
const sign = ([cols, rows]: [string, string]): Img => { const C = cols.split(' '), L = rows.split('|'), k = new Work(L[0].length, L.length); k.n++; L.forEach((r, y) => { if (r.length !== L[0].length) throw new Error(`row ${y} of a sign is ${r.length} wide, not ${L[0].length}: ${r}`); [...r].forEach((q, x) => { if (q !== '.') k.px(x, y, q === '#' ? INK : C['abcdefghi'.indexOf(q)]); }); }); return k.img(); };
/** You, turned eight ways: a pale arrowhead with a dark edge. */
const YOU = [ /* down */ '##.....##|#d##.##c#|#ddd#ccc#|#dddcccc#|.#ddccc#.|.#ddccc#.|..#dcc#..|..#dcc#..|...###...', /* down and right */ '......##.|.....#dd#|....#ddd#|...#dddd#|...#dddd#|.##ddddd#|#ccccddd#|#ccccccd#|.#######.'];
const turned = (d: number): Img => { const g = YOU[d % 2].split('|').map(r => [...r]), N = 9, at = (x: number, y: number): string => { /* quarter turns against the clock: down, right, up, left */ let X = x, Y = y; for (let i = 0; i < d >> 1; i++) [X, Y] = [N - 1 - Y, X]; return g[Y][X]; }, k = new Work(N, N); k.n++; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = at(x, y); if (q !== '.') k.px(x, y, q === '#' ? INK : q === 'c' ? '#e0c890' : '#fffaf0'); } return k.img(); };
export const CHARTS: Record<string, () => Img> = { ...Object.fromEntries(Object.values(TRIMS).map(T => ['chart_' + T.id, () => plate(T.chart.n, T.chart.r)])), ...Object.fromEntries(Object.entries(SIGN).map(([n, s]) => ['sign_' + n, () => sign(s)])), ...Object.fromEntries(Object.entries(SPOT).map(([n, s]) => ['spot_' + n, () => sign(s)])), ...Object.fromEntries([...Array(8).keys()].map(d => ['you_' + d, () => turned(d)])) };
