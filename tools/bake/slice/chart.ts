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
/** At 13px the silhouette has to come first. Cut the openings by hand here
 * so the keyhole, candle wick and wheels don't close up from rounding. */
const SIGN: Record<string, [string, string]> = {
  vault: ['#303048 #616787 #adb8c7 #faf1d5 #ffc451 #ac5725 #e82338 #ffad76',
    '....#####....|..##ddcca##..|.#dcbbabbac#.|#dcbaaaaabbc#|#deea###feec#|#ccfe###efbb#|#cbafhhgfaba#|#cba#hgg#aba#|#bbafgggfaba#|#bcef###efba#|#beaa###aefa#|#dcbbbbbbbba#|#############'],
  font: ['#37304a #756882 #b3b0be #fff4d4 #76102d #e1253c #ff967a #ffcf69',
    '.....##......|....#f#......|....#gf#.....|.####fe####..|#dhhhggghhhc#|#dggfffffeec#|.#dcffffccb#.|..#bcfecab#..|...##fcb##...|....#dca#....|...#bhhba#...|..#ddccbba#..|..#########..'],
  soul: ['#202044 #414787 #8896d8 #d3ddff #fff4dc #ff942b #fffbad #b16738',
    '....##.......|...#dc#......|..#dccc#..#..|.#dcaaab##f#.|.#caeaeb##g#.|.#bb###a##g#.|.#dccbab##h#.|..#edcbccch#.|.#dcbacb####.|.#ccbacba#...|#dcba#bcb#...|#cb##.##ba#..|###.....###..'],
  gate: ['#4c4055 #8a7b80 #d2b88a #fff0ae #ee803b #ffcb57 #ffffdf',
    '.....###.....|....#ddc#....|...#dc#bc#...|..#daefeab#..|.#daefgfeab#.|.#cefgggfeb#.|#dbfgggggfab#|#c#fgggggf#a#|#b#fgggggf#b#|#c#fgggggf#a#|#b#efgggfe#a#|#dc#efffe#cb#|####.###.####'],
  tithe: ['#641334 #bc1d37 #fa5450 #ffe49a #ff9726 #fffcda #965326 #edb145',
    '.......##....|......#e#....|....##ee#....|....#efe#....|....#dfe#....|...#gbdbb#...|...#dcbca#...|...#dcbca#...|...#cbbca#...|...#cbbba#...|.#dhhhhhhhg#.|..#ggghggg#..|...#######...'],
  shrine: ['#333567 #5865ac #99b4fc #f5f8ff #56cfff #ffd268',
    '.....###.....|....##f##....|...#ddcca#...|..#dcbbbba#..|.#dcb#e#bba#.|#dca#eee#aba#|##da#ede#aa##|.#ca#ede#ab#.|.#ba#ede#aa#.|.#ca#eee#ab#.|.#ca##e##ab#.|#ddccbbbbbaa#|#############'],
  casket: ['#4a1f25 #9b4924 #de7a28 #ffc257 #fff8c4 #ffdd73',
    '..#########..|.#efebbbefc#.|#eddbcccbddb#|#fdbbaaabddb#|#efeeefffffd#|#bbb#ede#aaa#|#fdc#d#d#dbb#|#ddb#ddd#dba#|#cdbb###bdaa#|#fddccbbbcda#|.###########.'],
  hearse: ['#2b223e #494464 #857da3 #d4cbcf #ffbf63 #f04e2a #ffec98 #a25b38',
    '......###......|.....##e##.....|....#eeeee#....|..####heh####..|.#dcbbbbbbbba#.|#dcccccccccccb#|##a##ff#ff##a##|.#c#fgf#fgf#b#.|.#b#fff#fff#a#.|.#a#ffa#ffa#a#.|#eedeeeeeedehh#|.#dcch###dcch#.|.#c#e#b#b#e#b#.|.#b##bc#cb##b#.|..#ccb###ccb#..'],
  elite: ['#393541 #786f7c #b5adb0 #ede7db #ffffff',
    '...#####...|..#eeedd#..|.#eeeddcc#.|#edddddccb#|#ed##d##cb#|#d###c###b#|.#ddc#ccb#.|..#e###c#..|..#cdcdc#..|..#b#b#b#..|...#####...'],
};
/** Larger signs use the same material and facet vocabulary as the held items.
 * The elite is neutral so the map can tint the skull with its affix colour. */
const ROCK: R3 = ['#35314d', '#80839e', '#e4dfd1'];
const GILT: R3 = ['#7a3116', '#e7962e', '#fff0b0'];
const RED: R3 = ['#690d23', '#d12536', '#ff8b65'];
const GOLD = ['#6b3f14', '#b57622', '#f0bf48', '#fff2b0', '#ffffff'];
const DRAWN: Record<string, (q: Ic) => void> = {
  vault: q => {
    q.s(ROCK,'2,22 2,7 6,3 12,1 19,3 22,7 22,22')
      .facet('#262037','6,21 6,9 12,5 18,9 18,21')
      .s(ROCK,'1,20 23,20 23,23 1,23').s(ROCK,'9,1 15,1 14,6 10,6');
    q.l(GOLD[2],'2,6 19,18',2).l(GOLD[2],'2,18 19,6',2);
    q.plate(RED,12,13,5).gem(12,13,3,4,['#891024','#ff3941','#ff8249','#ffe08e']);
    q.d('#fff6a4','4,8 18,8 6,16 16,16');
  },
  font: q => {
    q.s(ROCK,'4,22 9,18 9,13 15,13 15,18 20,22 20,23 4,23')
      .s(GILT,'8,16 16,16 16,19 8,19')
      .s(ROCK,'1,7 23,7 20,13 15,16 9,16 4,13')
      .plate(GILT,12,8,11,3).go('#830d23',12,8,9,2).go('#ff3744',11,8,7,1.3)
      .g('#e41e40','4,8 8,8 6,18 6,12',false)
      .g('#f62c41','12,0! 15,4 14,7 10,7 9,4').d('#ffe09c','11,3 10,4 6,9');
  },
  soul: q => {
    q.s(['#24204e','#6466a6','#cad2ff'],'1,23 4,12 2,9 6,3 10,1 14,4 16,11 13,13 17,21 11,19 9,22 7,19')
      .facet('#0d0a22','5,10 10,5 14,10 12,13 7,12')
      .l('#d6ddff','4,11 8,14 13,14').d('#fff9cf','8,9 11,9')
      .s(GILT,'18,11 21,11 21,21 18,21').l('#939edc','12,15 18,16',2)
      .g('#ff882c','21,3 23,9 22,12 17,12 16,10 17,5 18,8',false)
      .g('#ffffbc','20,7 21,12 18,12',false).l('#d3ddff','3,20 5,15');
  },
  gate: q => {
    q.s(ROCK,'1,23 1,10 4,5 12,0 20,5 23,10 23,23 19,23 19,10 12,5 5,10 5,23')
      .s(GILT,'9,1 15,1 13,6 11,6')
      .g('#ff963e','5,22 5,11 12,5 19,11 19,22',false)
      .g('#ffe276','6,22 8,11 12,7 16,11 18,22',false)
      .g('#ffffdf','9,22 12,8 15,22',false);
    for(const x of [0,18]) q.l('#e7c688',x+',10 '+(x+3)+',10',2).l('#ede2c9',x+',21 '+(x+3)+',21',2);
  },
  tithe: q => {
    q.s(RED,'6,8 18,8 18,20 6,20')
      .facet('#ff8c56','6,8 17,8 14,11 13,16 11,10 8,14 8,19 6,18')
      .s(GILT,'1,18 23,18 19,22 5,22').s(GILT,'9,21 15,21 16,23 8,23')
      .flame(12,9,10,4,3,['#c63021','#ff8823','#ffe176','#ffffe3'])
      .d('#fffad0','12,7 7,10 6,18');
  },
  shrine: q => {
    q.s(ROCK,'4,9 20,9 20,21 4,21').facet('#17132f','7,20 7,9 12,6 17,9 17,20')
      .s(['#312f6d','#6373bd','#c7e9ff'],'0,12 12,0 24,12 19,12 12,6 5,12')
      .s(ROCK,'2,20 22,20 23,23 1,23').gem(12,4,2,3,GOLD)
      .g('#42aeff','12,8 16,14 12,20 8,14',false).star(12,14,6,'#edffff',5);
  },
  casket: q => {
    q.s(['#50202a','#aa4920','#ed992b'],'1,21 1,8 5,3 19,3 23,8 23,21')
      .facet('#733425','2,8 22,8 22,20 2,20').l('#36101e','2,16 21,16');
    for (const x of [4,17]) q.s(GILT,x+',3 '+(x+3)+',3 '+(x+3)+',21 '+x+',21');
    q.s(GILT,'0,10 24,10 24,13 0,13')
      .g('#fff1a3','2,10 12,8 22,10 12,11',false)
      .plate(GILT,12,13,4).hole(12,12,1.5).l(INK,'11,12 11,15').star(6,7,4);
  },
  hearse: q => {
    q.s(['#242038','#5e567e','#aea4ca'],'3,6 21,6 21,17 3,17')
      .s(ROCK,'1,8 5,4 19,4 23,8').facet('#ffd058','11,0 13,0 13,2 16,2 16,4 13,4 13,6 11,6 11,4 8,4 8,2 11,2')
      .s(GILT,'1,15 23,15 22,18 2,18');
    for (const x of [8,16]) {
      q.go('#e93322',x,12,3,3.8).go('#ffbc4a',x,12,1.5,2.4);
      const a = x === 8 ? 6 : 18;
      q.plate(GILT,a,19,4.4).hole(a,19,2.7).go('#ffd365',a,19,1);
    }
  },
  elite: q => {
    q.r(['#686070','#cbc6bf','#ffffff'],'1,11 4,3 12,1 20,3 23,11 20,16 17,16! 17,22! 7,22! 7,16! 3,15')
      .facet(INK,'3,8 10,10 9,14 4,13').facet(INK,'21,8 14,10 15,14 20,13')
      .facet(INK,'12,13 14,17 10,17').l('#625767','11,1 9,4 11,5');
    for (const x of [9,14]) q.l('#423849',x+',18 '+x+',21');
  },
};
const drawn = (n: string, W: number): Img => { const q = new Ic(GOLD, W); DRAWN[n](q); return q.c.img(null); };
const sign = ([cols, rows]: [string, string]): Img => { const C = cols.split(' '), L = rows.split('|'), k = new Work(L[0].length, L.length); k.n++; L.forEach((r, y) => { if (r.length !== L[0].length) throw new Error(`row ${y} of a sign is ${r.length} wide, not ${L[0].length}: ${r}`); [...r].forEach((q, x) => { if (q !== '.') k.px(x, y, q === '#' ? INK : C['abcdefghi'.indexOf(q)]); }); }); return k.img(); };
/** You, turned eight ways: a pale arrowhead with a dark edge. */
const YOU = [ /* down */ '##.....##|#d##.##c#|#ddd#ccc#|#ddddccc#|.#ddcdc#.|.#ddccc#.|..#ddc#..|...#d#...|....#....', /* down and right */ '......##.|.....#dd#|....#ddd#|...#dddc#|...#ddcc#|.##ddccc#|#dddcccc#|#ccccccc#|.#######.'];
const turned = (d: number): Img => { const g = YOU[d % 2].split('|').map(r => [...r]), N = 9, at = (x: number, y: number): string => { /* quarter turns against the clock: down, right, up, left */ let X = x, Y = y; for (let i = 0; i < d >> 1; i++) [X, Y] = [N - 1 - Y, X]; return g[Y][X]; }, k = new Work(N, N); k.n++; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = at(x, y); if (q !== '.') k.px(x, y, q === '#' ? INK : q === 'c' ? '#e99728' : '#ffffdc'); } return k.img(); };
/** The same arrow for the finer sizes: a long head with a notch behind, one side in the light. */
const head = (d: number, N: number): Img => { const c = N / 2, a = d * Math.PI / 4, X = Math.sin(a), Y = Math.cos(a), R = c - 1, k = new Work(N, N), side = (x: number, y: number) => { const f = (x + .5 - c) * X + (y + .5 - c) * Y, s = (x + .5 - c) * Y - (y + .5 - c) * X, w = (R - f) * .46; return f <= R && Math.abs(s) <= w && f >= -R * .78 + Math.max(0, R * .5 - Math.abs(s)) * .55 ? s : null; }; k.n++; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = side(x, y); if (s !== null) k.px(x, y, s * (Y * -LX + X * LY > 0 ? -1 : 1) > 0 ? '#ffffdc' : Math.abs(s) < 1.3 ? '#ffda70' : '#e18421'); else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => side(x + i, y + j) !== null)) k.px(x, y, INK); } return k.img(); };
export const CHARTS: Record<string, () => Img> = { ...Object.fromEntries(Object.values(TRIMS).map(T => ['chart_' + T.id, () => plate(T.chart.n, T.chart.r)])), ...Object.fromEntries(Object.entries(SIGN).flatMap(([n, s]) => Object.values(TRIMS).map(T => ['sign_' + n + '_' + T.id, () => T.id === 'c' ? sign(s) : drawn(n, n === 'elite' ? Math.round(T.chart.sign * .72) : T.chart.sign)]))), ...Object.fromEntries([...Array(8).keys()].flatMap(d => [[`you_${d}_a`, () => head(d, 17)], [`you_${d}_b`, () => head(d, 13)], [`you_${d}_c`, () => turned(d)]])) };
