// The round map in the corner: a disc of dark slate held by the same iron as the globe, and the signs scratched on it.
import { Work, INK } from './frames.ts'; import { IRON } from './globe.ts'; import { type Img } from '../png.ts'; import { CHART } from '../../../src/slice/sizes.ts';
const LX = -.52, LY = -.66, LZ = .54, LN = Math.hypot(LX, LY, LZ), lit = (x: number, y: number, z: number) => (x * LX + y * LY + z * LZ) / LN;
const h = (a: number, b: number) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
/** Slate, lit from the upper left, split along its grain in a few long flat steps. It is quiet: the signs on it are what you look at. */
function plate(): Img {
  const n = CHART.n, c = n / 2, R = CHART.r, G = R + 3.2, OUT = G + 4.2, k = new Work(n, n), S = ['#0c0d14', '#12131c', '#181a25', '#20232f']; k.n++;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x + .5 - c, Y = y + .5 - c, r = Math.hypot(X, Y); if (r > OUT + 1) continue; const nx = X / (r || 1), ny = Y / (r || 1);
    if (r <= R) { /* the grain runs from the lower left to the upper right, in layers */ const g = X * .5 + Y + Math.sin(X * .16) * 1.6, layer = Math.floor(g / 9), edge = g - layer * 9, near = r > R - 2 && nx * LX + ny * LY > .2; k.px(x, y, S[near ? 0 : edge < 1 ? 3 : h(layer, 3) > .5 ? 2 : 1]); continue; }
    if (r > OUT || r < R + .9) { k.px(x, y, INK); continue; } if (r < G) { const e = (r - R) / (G - R); k.px(x, y, e < .55 ? '#0a0910' : nx * LX + ny * LY < -.25 ? '#221f2b' : '#131119'); continue; }
    const u = (r - G) / (OUT - G) * 2 - 1, z = Math.sqrt(Math.max(0, 1 - u * u * .92)), l = lit(nx * u * .96, ny * u * .96, z); k.px(x, y, r < G + .7 ? INK : IRON[l > .93 ? 4 : l > .74 ? 3 : l > .42 ? 2 : l > .05 ? 1 : 0]);
  }
  for (const [d, f] of [[-118, 1], [-32, 1], [64, 0], [171, 0]] as const) { const a = d / 180 * Math.PI, x = c + Math.cos(a) * (OUT - .9), y = c + Math.sin(a) * (OUT - .9); k.px(Math.floor(x), Math.floor(y), f ? '#15131b' : '#0d0b12'); }
  return k.img();
}
/** Signs, drawn by hand. `.` nothing, `#` the dark edge, a to d from shade to light. */
const SIGN: Record<string, [string[], string]> = {
  /* a tomb of grey stone, gold chains crossed over it, a red seal where they meet */ vault: [['#565a65', '#a9aaa4', '#eabd4f', '#d23a33'], '.#######.|#ccbbbcc#|#bccbccb#|#bbcdcbb#|#bccbccb#|#########|#a#a#a#a#|#aaaaaaa#|.#######.'],
  /* a bowl on a foot */ font: [['#6b1420', '#b93a2c', '#7b7f86', '#d8dcd6'], '.#######.|#dbbbbbd#|#cbbabbc#|.#cbabc#.|..#ccc#..|...#c#...|..#ccc#..|.#######.'],
  /* a child with a light */ soul: [['#46548a', '#a9bae4', '#ffd98a', '#ffffff'], '..####..|.#bbbb#.|.#dddd#.|.#adda#.|..#bb##.|.#ddd#c#|.#dddbc#|#dddda#.|#bbbba#.|.#####..'], /* her gate: an arch with day in it */ gate: [['#4e5663', '#9a9ea0', '#ffd98a', '#ffffff'], '...###...|..#bbb#..|.#bbabb#.|#bb#c#bb#|#b#cdc#a#|#b#cdc#a#|#b#cdc#a#|#b#cdc#a#|#bbbbbaa#|.#######.'],
  /* the Abbot's red candle on its gilt foot */ tithe: [['#8a1c28', '#d2483a', '#eabd4f', '#fff3c4'], '...#...|..#d#..|..#c#..|..###..|.#bba#.|.#bba#.|.#bba#.|#######|#ccccc#|.#####.'],
  /* a gabled house for a virtue */ shrine: [['#1b2452', '#4a5fc0', '#9fb4ee', '#edf6ff'], '....#....|...#d#...|..#ddd#..|.#dc#cd#.|.#d#b#d#.|.#c#b#c#.|.#c#a#c#.|.#######.'],
  /* a small casket */ casket: [['#80501b', '#bd842a', '#eabd4f', '#fff0ae'], '.......|.#####.|#ddddd#|#cbdbc#|#######|#ab#ba#|#aaaaa#|.#####.'],
  /* a black coach on two wheels, a cross on its roof */ hearse: [['#2e3047', '#6d6b88', '#eabd4f', '#ef6a4c'], '....c....|.#######.|#bbbbbbb#|#b#d#d#b#|#aaaaaaa#|###aaa###|#c#c#c#c#|.#c#.#c#.|..#...#..'],
  /* a skull, tinted by the kind of elite */ elite: [['#6f6a60', '#a8a294', '#d6d0c0', '#ffffff'], '.#####.|#ddddd#|#d#d#c#|#d#c#c#|.#ccc#.|.#b#b#.|..###..'],
  /* the four large places: worn into the slate, not lit */ nave: [['#343a48', '#4a5160', '#4a5160', '#5f6675'], '...d...|..dbd..|.db.bd.|.d...d.|.d...d.|.d...d.'], crypt: [['#343a48', '#4a5160', '#4a5160', '#5f6675'], 'ddddddd|d.....d|dbbbb.d|d.....d|d.bbbbd|ddddddd'],
  saint: [['#343a48', '#4a5160', '#4a5160', '#5f6675'], '..dd...|.dbbd..|.dbbd..|..dd...|.dbbbd.|dbbbbbd'], oak: [['#343a48', '#4a5160', '#4a5160', '#5f6675'], '..ddd..|.dbbbd.|dbbbbbd|.dbbbd.|...d...|..ddd..'],
};
const sign = ([C, rows]: [string[], string]): Img => { const L = rows.split('|'), k = new Work(L[0].length, L.length); k.n++; L.forEach((r, y) => [...r].forEach((q, x) => { if (q !== '.') k.px(x, y, q === '#' ? INK : C['abcd'.indexOf(q)]); })); return k.img(); };
/** You, turned eight ways: a pale arrowhead with a dark edge. */
const YOU = [ /* down */ '#######|#d#d#d#|#dd#dd#|.#ddd#.|.#ddd#.|..#d#..|...#...', /* down and right */ '.....#.|....#d#|....#d#|...#dd#|.##ddd#|#ddddd#|.#####.'];
const turned = (d: number): Img => { const g = YOU[d % 2].split('|').map(r => [...r]), N = 7, at = (x: number, y: number): string => { /* quarter turns against the clock: down, right, up, left */ let X = x, Y = y; for (let i = 0; i < d >> 1; i++) [X, Y] = [N - 1 - Y, X]; return g[Y][X]; }, k = new Work(N, N); k.n++; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = at(x, y); if (q !== '.') k.px(x, y, q === '#' ? INK : q === 'c' ? '#c9b98a' : '#fff6d8'); } return k.img(); };
export const CHARTS: Record<string, () => Img> = { chart: plate, ...Object.fromEntries(Object.entries(SIGN).map(([n, s]) => ['sign_' + n, () => sign(s)])), ...Object.fromEntries([...Array(8).keys()].map(d => ['you_' + d, () => turned(d)])) };
