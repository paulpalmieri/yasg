// Where everything stands on the page of the talents: four trees side by side, each as tall as the window allows, and the arrows in them.
// The trees are drawn in the finer pixels of the corners (`per` of them to one of the page), so places in a tree are whole finer pixels from its own corner.
import { ROWS, WAYS, type Gift, type Way } from '../sim/ways.ts';
export type XY = [number, number]; export interface Box { x: number; y: number; w: number; h: number }
/** The frame of a talent and the picture in it, in finer pixels: `m` where two of them go into one pixel of the page, `s` where fewer do. */
export const NOOKS = { s: 22, m: 26 } as const, SMALL = { s: 16, m: 20 } as const; export type Cut = keyof typeof NOOKS;
/** The plate with the ranks, on the lower right corner of a frame: how far it reaches in over the frame, and its size. */
export const PLATE = { in: 10, up: 6, w: 18, h: 11 } as const;

/** Everything on the page that can be pointed at, from left to right: the ability of a class, then its talents as they are written. */
export interface Seat { id: string; /** Which tree. */ at: number; way: Way; /** Nothing for the ability at the top. */ g: Gift | null }
export const SEATS: Seat[] = WAYS.flatMap((way, at) => [{ id: way.heart.id, at, way, g: null }, ...way.gifts.map(g => ({ id: g.id, at, way, g }))]);
/** The first seat of each tree: its ability. */ export const HEADS = WAYS.map((_, i) => SEATS.findIndex(s => s.at === i));

/** An arrow from a talent to the one that needs it. Straight down where nobody stands between them, past them on one side where somebody does, and into the next column between two rows. */
export interface Road { from: Gift; to: Gift; how: 'down' | 'left' | 'right' | 'over' }
const lanes = (w: Way): Road[] => {
  const R = w.gifts.filter(g => g.needs).map((to): Road => { const from = w.gifts.find(g => g.id === to.needs)!, busy = w.gifts.some(g => g.col === to.col && g.row > from.row && g.row < to.row); return { from, to, how: from.col !== to.col ? 'over' : busy ? 'left' : 'down' }; }), side = R.filter(r => r.how === 'left');
  /* the space between two columns that one on this side runs through, and how many rows two of them share */ const gap = (r: Road, k: number) => r.from.col - 1 + k, shared = (a: Road, b: Road) => Math.min(a.to.row, b.to.row) - Math.max(a.from.row, b.from.row);
  /* which side each one passes on: never two beside each other on the same side or between the same two columns, and rather not one after the other */ let best = 1e9, pick = 0; for (let k = 0; k < 1 << side.length; k++) { let cost = 0; for (let i = 0; i < side.length; i++) { const a = side[i], r = k >> i & 1; cost += r * .1; for (let j = 0; j < i; j++) { const b = side[j], over = shared(a, b); if (gap(b, k >> j & 1) !== gap(a, r)) continue; cost += over > 0 ? 100 : over === 0 && b.from.col === a.from.col ? 1 : 0; } /* nor across one that goes over to another column */ for (const o of R) if (o.how === 'over' && a.from.row < o.to.row && a.to.row >= o.to.row && gap(a, r) >= Math.min(o.from.col, o.to.col) && gap(a, r) < Math.max(o.from.col, o.to.col)) cost += 10; } if (cost < best) { best = cost; pick = k; } }
  side.forEach((r, i) => { if (pick >> i & 1) r.how = 'right'; }); return R;
};
export const ROADS: Road[][] = WAYS.map(lanes);

export interface Plan {
  per: number; /** The four trees, in pixels of the page, before anything is moved. */ panels: Box[]; /** How far the row can be moved to the left. */ max: number; /** How high the head of a tree is, in pixels of the page. */ head: number; cut: Cut;
  /** Half a frame, in finer pixels. */ R: number; /** Middle of each column and each row, in finer pixels from the corner of its tree. */ cols: number[]; rows: number[]; /** How far beside a column an arrow passes: in the middle between two of them. */ lane: number; /** The line of the buttons: nothing of the page reaches below it. */ foot: number; /** Height of the title, or 0 where it is only a line. */ title: number;
}
const MAX = 172, SIDE = 5;
/** Where everything stands in a window of this size. Nothing here ever scrolls up or down: the rows move closer. */
export function plan(W: number, H: number, per: number, n = WAYS.length): Plan {
  const MIN = per < 1.2 ? 147 : 112, foot = H - 35, tall = H >= 330, top = tall ? 28 : 17, pad = 6, gap = W < 560 ? 4 : W < 760 ? 6 : 10, fit = Math.floor((W - pad * 2 - gap * (n - 1)) / n);
  /* too narrow for all of them: some are whole, and the next one looks in at the edge */ const seen = Math.max(1, Math.floor((W - pad - 18) / (Math.max(MIN, 124) + gap))), w = fit >= MIN ? Math.min(MAX, fit) : Math.min(MAX, Math.floor((W - pad - 18) / seen) - gap), all = w * n + gap * (n - 1);
  const head = 31, room = foot - top, step = Math.min(50, (room - head - 5) / ROWS), h = Math.min(room, Math.round(head + 5 + step * ROWS)), y = top + Math.round((room - h) / 2), x0 = fit >= MIN ? Math.round((W - all) / 2) : pad;
  const cut: Cut = per > 1.9 || per < 1.2 && step >= 36 && w >= 170 ? 'm' : 's', R = NOOKS[cut] / 2, /* the last plate has to stay inside as well */ pitch = Math.min(38, (w - SIDE * 2) / 4, (w / 2 - (R - PLATE.in + PLATE.w + 5) / per) / 1.5), F = (q: number) => Math.round(q * per);
  return { per, panels: Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + gap), y, w, h })), max: fit >= MIN ? 0 : Math.max(0, all + pad * 2 - W), head, cut, R, cols: [0, 1, 2, 3].map(c => F(w / 2 + (c - 1.5) * pitch)), rows: Array.from({ length: ROWS }, (_, r) => F(head + 1 + (r + .5) * step)), lane: Math.round(Math.min(pitch * per / 2, F(w / 2 - 1.5 * pitch) - 7)), foot, title: tall ? 1 : 0 };
}
/** Middle of a talent, in finer pixels from the corner of its tree. */
export const seatAt = (p: Plan, g: Gift): XY => [p.cols[g.col], p.rows[g.row - 1]];
/** The way an arrow takes, from the edge of one frame to the edge of the other. */
export function trace(p: Plan, r: Road): XY[] {
  const [x, y] = seatAt(p, r.from), [X, Y] = seatAt(p, r.to), { R } = p, off = Math.round(R * .42);
  if (r.how === 'down') return [[x, y + R], [X, Y - R]];
  if (r.how === 'over') { const m = Math.round(Y - (p.rows[1] - p.rows[0]) / 2) - 1; return [[x, y + R], [x, m], [X, m], [X, Y - R]]; }
  const s = r.how === 'left' ? -1 : 1, l = x + s * p.lane; return [[x + s * R, y + off], [l, y + off], [l, Y - off], [X + s * R, Y - off]];
}
/** Where a tip of this size opens beside something: to its right, to its left, or above or below it where neither side has room. It never covers it, and never leaves the window. */
export function beside(W: number, foot: number, b: Box, w: number, h: number): XY {
  const gap = 5, y = Math.max(3, Math.min(foot - h - 1, b.y - 3)); if (b.x + b.w + gap + w <= W - 3) return [b.x + b.w + gap, y]; if (b.x - gap - w >= 3) return [b.x - gap - w, y];
  const x = Math.max(3, Math.min(W - w - 3, b.x + (b.w >> 1) - (w >> 1))), up = b.y - gap - h; return [x, up >= 3 ? up : b.y + b.h + gap];
}
/** The next seat in a direction. Up and down stay in the tree and go to the nearest one in the next row. Left and right stay in the row and go on into the next tree. */
export function next(i: number, dx: number, dy: number): number {
  const s = SEATS[i], row = (q: Seat) => q.g?.row ?? 0, col = (q: Seat) => q.g?.col ?? 0, near = (L: number[], c: number) => L.reduce((b, j) => (b < 0 || Math.abs(col(SEATS[j]) - c) < Math.abs(col(SEATS[b]) - c) ? j : b), -1), all = SEATS.map((_, j) => j);
  if (dy) { const L = all.filter(j => SEATS[j].at === s.at && (row(SEATS[j]) - row(s)) * dy > 0); if (!L.length) return i; const r = L.reduce((m, j) => Math.min(m, Math.abs(row(SEATS[j]) - row(s))), 99); return near(L.filter(j => Math.abs(row(SEATS[j]) - row(s)) === r), col(s)); }
  const mine = all.filter(j => SEATS[j].at === s.at && row(SEATS[j]) === row(s) && (col(SEATS[j]) - col(s)) * dx > 0); if (mine.length) return near(mine, col(s)); const L = all.filter(j => SEATS[j].at === s.at + dx && row(SEATS[j]) === row(s)); return L.length ? near(L, dx > 0 ? 0 : 3) : i;
}
