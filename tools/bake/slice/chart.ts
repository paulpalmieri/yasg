// The round map in the corner: a disc of dark slate held by the same iron as the globe, and the signs on it. Nothing else is on it: no ground, no crowd. Only you, the places you can walk to, chests, elites and the Hearse.
// It is painted in the finer pixels of the corners, once for each size in `TRIMS`. The smallest has signs of its own, drawn by hand.
import { Work, INK } from './frames.ts'; import { paint } from './iron/brush.ts'; import { markers } from './iron/markers.ts'; import { IRON } from './globe.ts'; import { type Img } from '../png.ts'; import { METAL, TRIMS } from '../../../src/slice/sizes.ts';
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
  vault: ['#272334 #50495d #c3bfc1 #fff5dd #efbc71 #88502f #d32b40 #fca17f',
    '....#####....|..##ddcca##..|.#dcbbabbac#.|#dcbaaaaabcc#|#deea###feec#|#ccfe###efbb#|#cbafhhgfaba#|#cbagg#ggaba#|#bbafg#gfaba#|#bcef###efba#|#beaa###aefa#|#dcbbbbbbbba#|#############'],
  font: ['#272334 #867d89 #c3bfc1 #fff5dd #651126 #d32b40 #fca17f #efbc71',
    '.....##......|....#f#......|....#gf#.....|.####fe####..|#dhhhggghhhc#|#dggfffffeec#|.#dcffffccb#.|..#bffecab#..|...#gfcb##...|....#dca#....|...#bhhba#...|..#ddccbba#..|..#########..'],
  soul: ['#151837 #4658ab #628de9 #dfebff #fff5dd #ff8922 #fff6b5 #c28648',
    '....##.......|...#dc#......|..#dccc#..#..|.#dcaaab##f#.|.#caeaeb##g#.|.#bb###a##g#.|.#dccbab##h#.|..#edcbccch#.|.#dccccccb##.|.#ccbacba#...|#dcba#bcb#...|#cb##.##ba#..|###.....###..'],
  gate: ['#50495d #867d89 #efbc71 #fff5dd #e75217 #ffd054 #fff6b5',
    '.....###.....|....#ddc#....|...#dc#bc#...|..#daefeab#..|.#daefgfeab#.|.#cefgggfeb#.|#dbfgggggfab#|#c#fgggggf#a#|#b#fgggggf#b#|#c#fgggggf#a#|#b#efgggfe#a#|#dc#efffe#cb#|####.###.####'],
  tithe: ['#4c2724 #b31830 #ff8161 #ffe39d #ff8922 #fff6b5 #88502f #efbc71',
    '.......##....|......#e#....|....##ee#....|....#efe#....|....#dfe#....|...#gbdbb#...|...#dcbca#...|...#dcbca#...|...#cbbca#...|...#cbbba#...|.#dhhhhhhhg#.|..#ggghggg#..|...#######...'],
  shrine: ['#272334 #4658ab #9dc5ff #dfebff #628de9 #efbc71',
    '.....###.....|....##f##....|...#ddcca#...|..#dcbbbba#..|.#dcb#e#bba#.|#dca#eee#aba#|##da#ede#aa##|.#ca#ede#ab#.|.#baedddeaa#.|.#ca#ede#ab#.|.#ca##e##ab#.|#ddccbbbbbaa#|#############'],
  casket: ['#4c2724 #88502f #c28648 #efbc71 #fff7d3 #ffe39d',
    '..#########..|.#efebbbefc#.|#eddbcccbddb#|#fdbbaaabddb#|#efeeefffffd#|#bbb#ede#aaa#|#fdc#d#d#dbb#|#ddb#ddd#dba#|#cdbb###bdaa#|#fddccbbbcda#|.###########.'],
  hearse: ['#272334 #50495d #867d89 #c3bfc1 #efbc71 #e75217 #fff6b5 #88502f',
    '......###......|.....##e##.....|....#eeeee#....|..####heh####..|.#dcbbbbbbbba#.|#dcccccccccccb#|##a##ff#ff##a##|.#c#fgf#fgf#b#.|.#c#fgf#fgf#b#.|.#a#ffa#ffa#a#.|#eedeeeeeedehh#|.#dcch###dcch#.|.#c#e#b#b#e#b#.|.#b##bc#cb##b#.|..#ccb###ccb#..'],
  elite: ['#272334 #50495d #867d89 #c3bfc1 #fff5dd',
    '...#####...|..#eeedd#..|.#eeeddcc#.|#edddddccb#|#ed##d##cb#|#d###c###b#|.#ddc#ccb#.|..#e###c#..|..#cdcdc#..|..#b#b#b#..|...#####...'],
};
const drawn = (n: string, W: number): Img => paint('sign_' + n, markers[n], W, true);
const sign = ([cols, rows]: [string, string]): Img => { const C = cols.split(' '), L = rows.split('|'), k = new Work(L[0].length, L.length); k.n++; L.forEach((r, y) => { if (r.length !== L[0].length) throw new Error(`row ${y} of a sign is ${r.length} wide, not ${L[0].length}: ${r}`); [...r].forEach((q, x) => { if (q !== '.') k.px(x, y, q === '#' ? INK : C['abcdefghi'.indexOf(q)]); }); }); return k.img(); };
/** You, turned eight ways: a pale arrowhead with a dark edge. */
const YOU = [ /* down */ '##.....##|#d##.##c#|#ddd#ccc#|#ddddccc#|.#ddcdc#.|.#ddccc#.|..#ddc#..|...#d#...|....#....', /* down and right */ '......##.|.....#dd#|....#ddd#|...#dddc#|...#ddcc#|.##ddccc#|#dddcccc#|#ccccccc#|.#######.'];
const turned = (d: number): Img => { const g = YOU[d % 2].split('|').map(r => [...r]), N = 9, at = (x: number, y: number): string => { /* quarter turns against the clock: down, right, up, left */ let X = x, Y = y; for (let i = 0; i < d >> 1; i++) [X, Y] = [N - 1 - Y, X]; return g[Y][X]; }, k = new Work(N, N); k.n++; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = at(x, y); if (q !== '.') k.px(x, y, q === '#' ? INK : q === 'c' ? '#e99728' : '#ffffdc'); } return k.img(); };
/** The same arrow for the finer sizes: a long head with a notch behind, one side in the light. */
const head = (d: number, N: number): Img => { const c = N / 2, a = d * Math.PI / 4, X = Math.sin(a), Y = Math.cos(a), R = c - 1, k = new Work(N, N), side = (x: number, y: number) => { const f = (x + .5 - c) * X + (y + .5 - c) * Y, s = (x + .5 - c) * Y - (y + .5 - c) * X, w = (R - f) * .46; return f <= R && Math.abs(s) <= w && f >= -R * .78 + Math.max(0, R * .5 - Math.abs(s)) * .55 ? s : null; }; k.n++; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = side(x, y); if (s !== null) k.px(x, y, s * (Y * -LX + X * LY > 0 ? -1 : 1) > 0 ? '#ffffdc' : Math.abs(s) < 1.3 ? '#ffda70' : '#e18421'); else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => side(x + i, y + j) !== null)) k.px(x, y, INK); } return k.img(); };
export const CHARTS: Record<string, () => Img> = { ...Object.fromEntries(Object.values(TRIMS).map(T => ['chart_' + T.id, () => plate(T.chart.n, T.chart.r)])), ...Object.fromEntries(Object.entries(SIGN).flatMap(([n, s]) => Object.values(TRIMS).map(T => ['sign_' + n + '_' + T.id, () => T.id === 'c' ? sign(s) : drawn(n, n === 'elite' ? Math.round(T.chart.sign * .72) : T.chart.sign)]))), ...Object.fromEntries([...Array(8).keys()].flatMap(d => [[`you_${d}_a`, () => head(d, 17)], [`you_${d}_b`, () => head(d, 13)], [`you_${d}_c`, () => turned(d)]])) };
