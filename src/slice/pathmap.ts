// Where the talents of a class stand on its stone, and the channels between them. The baker cuts the channels from this and the screen fills them from it.
import { GATE, WAYS, type Way } from '../sim/ways.ts';
type XY = [number, number];
/** Size of the stone. It is the same for every class: the heart at the top, and the rows below it. */
export const SW = 284, SH = 290;
/** The four columns, and the middle between them, where the heart is. */
export const COLS = [61, 115, 169, 223], MID = 142;
const TOP = 22, /** The deep classes have seven rows, the short ones four, over the same height. */ DEEP = { first: 58, step: 35 }, SHORT = { first: 80, step: 62 };
export const rowY = (w: Way, r: number): number => { const q = w.deep ? DEEP : SHORT; return r < 1 ? TOP : q.first + (r - 1) * q.step; };
export const rowsOf = (w: Way): number => (w.deep ? 7 : 4);
/** The line above a row: what lies under it is dark until the row opens. */
export const edgeOf = (w: Way, r: number): number => (r < 2 ? 0 : Math.round((rowY(w, r - 1) + rowY(w, r)) / 2));
/** A short class is always written in the same order: two, a pair, one, a pair, one, a pair. What stands close together is one choice. */
const SPREAD = [MID - 54, MID + 54, COLS[1], COLS[2], ...COLS, COLS[1], COLS[2]];
/** Middle of each frame. */
export const SEATS: Record<string, XY> = Object.fromEntries(WAYS.flatMap(w => [[w.heart.id, [MID, TOP]], ...w.gifts.map((g, i) => [g.id, [w.deep ? COLS[g.col ?? 0] : SPREAD[i], rowY(w, g.row)]])]));
/** Half of the largest frame, in a window that shows every pixel once. */ export const HALF = 15;
/** The plate with the ranks hangs on the lower right corner of a frame: from the middle of the frame, and its size. */
export const PLATE = { y: 3, w: 18, h: 11 } as const;

/** One channel that several talents share: out of each of `from` down to it, along it, and down into each of `to`. */
export interface Net { y: number; from: string[]; to: string[] }
export const NETS: Record<string, Net[]> = Object.fromEntries(WAYS.map(w => {
  const on = (r: number) => (r ? w.gifts.filter(g => g.row === r).map(g => g.id) : [w.heart.id]), n = w.deep ? 1 : 4;
  return [w.id, Array.from({ length: n }, (_, r) => ({ y: Math.round((rowY(w, r) + rowY(w, r + 1)) / 2), from: on(r), to: on(r + 1) }))];
}));

/** One channel from a talent to the one that needs it. It goes straight down when nobody stands between them. */
export interface Road { from: string; to: string; pts: XY[] }
/** How far beside a column a channel passes the talents that stand in its way. */ const LANE = 19;
/** Which way round. `side`: out of the left side of a frame and in again at the left side. `under`: out below it and in from above. */
const ROUND: Record<string, 'side' | 'left' | 'right'> = { u_banner: 'right', a_dust: 'left' };
const road = (w: Way, from: string, to: string): Road => {
  const [x, a] = SEATS[from], [X, b] = SEATS[to], between = w.gifts.some(g => { const [p, q] = SEATS[g.id]; return p === x && q > a && q < b; });
  if (x === X && !between) return { from, to, pts: [[x, a], [x, b]] };
  /* into the next column: down, across between the two rows, and down */ if (x !== X) { const y = b - (DEEP.step >> 1); return { from, to, pts: y - a > DEEP.step ? [[x, a], [x - LANE, a], [x - LANE, y], [X, y], [X, b]] : [[x, a], [x, y], [X, y], [X, b]] }; }
  const how = ROUND[to] ?? 'side', gap = DEEP.step >> 1, lane = how === 'right' ? x + LANE + 2 : x - LANE;
  return { from, to, pts: how === 'side' ? [[x, a], [lane, a], [lane, b], [X, b]] : [[x, a], [x, a + gap], [lane, a + gap], [lane, b - gap - 1], [X, b - gap - 1], [X, b]] };
};
export const ROADS: Record<string, Road[]> = Object.fromEntries(WAYS.map(w => [w.id, w.gifts.filter(g => g.needs).map(g => road(w, g.needs!, g.id))]));

/** Along the left edge of a deep class runs one more channel: every point spent fills a quarter of the way to the next row. */
export const GAUGE = { x: 11, top: DEEP.first, end: rowY(WAYS[2], 7), /** Middle of the words beside it. */ tag: 26 } as const;
/** Where the mark of a point stands in it, 0 to 24. */ export const markY = (n: number): number => Math.round(GAUGE.top + n / GATE * DEEP.step);

export interface Box { x: number; y: number; w: number; h: number }
/** Where everything on the page stands in a window of this size. The stone keeps its size: `h` of the stone is how much of it can be seen, and the rest is rolled into view. */
export function plan(W: number, H: number, n = WAYS.length): { stack: boolean; tabs: Box[]; stone: Box; panel: Box } {
  const stack = W < 440, per = stack ? 2 : n, gap = W < 560 ? 4 : 6, th = 25, tabs = Math.ceil(n / per) * (th + 3) - 3, /* the buttons under everything */ foot = H - 36;
  const tw = Math.min(136, Math.floor((W - 12 - gap * (per - 1)) / per)), x0 = Math.round((W - per * tw - (per - 1) * gap) / 2), air = W < 520 ? 6 : 18;
  const pw = stack ? Math.min(W - 16, 300) : Math.max(150, Math.min(226, W - SW - air - 8)), ph = stack ? Math.max(150, Math.min(196, foot - 3 - tabs - 6 - SH - 6)) : 0;
  const under = stack ? ph + 6 : 0, view = Math.min(SH, foot - 3 - tabs - 6 - under), y0 = Math.max(3, Math.round((foot - tabs - 6 - view - under) / 2)), Y = y0 + tabs + 6, X = Math.round(stack ? (W - SW) / 2 : (W - SW - air - pw) / 2);
  return { stack, tabs: Array.from({ length: n }, (_, i) => ({ x: x0 + i % per * (tw + gap), y: y0 + Math.floor(i / per) * (th + 3), w: tw, h: th })), stone: { x: X, y: Y, w: SW, h: view }, panel: stack ? { x: (W - pw) >> 1, y: Y + view + 6, w: pw, h: ph } : { x: X + SW + air, y: Y, w: pw, h: view } };
}
