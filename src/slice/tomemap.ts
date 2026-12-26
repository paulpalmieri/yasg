// The measures of the open book: the baker paints it to them, the game writes in it. Three sizes, so that it always fills the window.
export interface Box { x: number; y: number; w: number; h: number }
export interface Leaves { id: 'l' | 'm' | 's'; w: number; h: number; /** How much of the leather shows round the leaves. */ rim: number; /** Where the words go on the left leaf and on the right one. */ L: Box; R: Box; /** The window in the right leaf, in which the scene plays. */ pic: Box; /** Height of the heading, with the line under it. */ head: number; /** The tongues at the sides: how far they stick out, how high they are, from one to the next, and where the first one sits. */ tab: { w: number; h: number; step: number; y: number } }
const make = (id: Leaves['id'], w: number, h: number, rim: number, pad: number, gut: number, ph: number, head: number, tab: Leaves['tab']): Leaves => { const W = w / 2 - rim - pad - gut, H = h - 2 * rim - 2 * pad; return { id, w, h, rim, L: { x: rim + pad, y: rim + pad, w: W, h: H }, R: { x: w / 2 + gut, y: rim + pad, w: W, h: H }, pic: { x: w / 2 + gut, y: rim + pad, w: W, h: ph }, head, tab }; };
export const LEAVES: Leaves[] = [make('l', 700, 386, 9, 17, 22, 192, 46, { w: 26, h: 28, step: 40, y: 58 }), make('m', 556, 306, 8, 13, 17, 140, 38, { w: 23, h: 25, step: 32, y: 44 }), make('s', 370, 226, 6, 8, 11, 78, 20, { w: 12, h: 22, step: 28, y: 26 })];
/** The largest that fits, with its tongues and the buttons under it. */
export const leavesFor = (W: number, H: number) => LEAVES.find(q => W >= q.w + q.tab.w * 2 + 2 && H >= q.h + 32) ?? LEAVES[2];
/** Lines that are read as a list, one word or two before a colon: levels, classes. They stand closer together. */
const listed = (s: string) => /^(Level \d|[A-Z]\w+( \(best\))?):/.test(s);
/** The space under one of the texts on the right leaf. */
const gapAfter = (M: Leaves, text: string[], i: number) => (M.id !== 's' && i < text.length - 1 && !listed(text[i]) ? 4 : 1);
/** What stands on the right leaf from `y` down: as much as fits above `end`, where each text begins, and where they end. The smallest leaves leave the levels out where they would run off the page. */
export function telling(M: Leaves, e: { text: string[]; less?: string[][] }, y: number, end: number, wrap: (s: string, w: number) => string[]) {
  const lay = (text: string[]) => { let Y = y; const at = text.map((s, i) => { const top = Y; Y += wrap(s, M.R.w).length * 11 + gapAfter(M, text, i); return top; }); return { text, at, foot: Y }; };
  const all = [e.text, ...(e.less ?? []), ...(M.id === 's' ? [e.text.filter(s => !s.startsWith('Level'))] : [])].map(lay);
  /* a line is eleven high and its letters are eight */ return all.find(q => q.foot <= end + 3) ?? all[all.length - 1];
}
export interface Leaf<T> { names: { x: number; y: number; w: number; s: string }[]; at: { x: number; y: number; e: T }[] }
type Group<T> = { name: string; of: T[] }; const NAME = 12;
/** Two columns of rows, an icon and its name in each. A group stays in one column where it can. One that is too long for that takes both, side by side. */
export function list<T>(groups: Group<T>[], w: number, h: number, row: number): Leaf<T>[] {
  const out: Leaf<T>[] = [{ names: [], at: [] }], GAP = 4, W = Math.floor((w + 10) / 2); let c = 0, y = [0, 0]; const over = () => { out.push({ names: [], at: [] }); c = 0; y = [0, 0]; };
  for (const g of groups) { const n = g.of.length, tall = NAME + n * row; const put = (x: number, y0: number, L: T[]) => L.forEach((e, i) => out[out.length - 1].at.push({ x, y: y0 + NAME + i * row + row / 2, e }));
    if (tall > h) { /* what does not fit in both columns goes on overleaf */ const most = Math.floor((h - NAME) / row); for (let rest = g.of; rest.length;) { const m = Math.min(most, Math.ceil(rest.length / 2)), Y = Math.max(...y); if (Y && Y + NAME + m * row > h) over(); const y0 = Math.max(...y); out[out.length - 1].names.push({ x: 0, y: y0, w, s: g.name }); put(0, y0, rest.slice(0, m)); put(W, y0, rest.slice(m, m * 2)); rest = rest.slice(m * 2); y = [y0 + NAME + m * row + GAP, y0 + NAME + m * row + GAP]; } c = 0; continue; }
    if (y[c] + tall > h) { if (!c && y[1] + tall <= h) c = 1; else over(); } out[out.length - 1].names.push({ x: c * W, y: y[c], w: W - 10, s: g.name }); put(c * W, y[c], g.of); y[c] += tall + GAP; }
  return out;
}
/** Only the icons, side by side, for a window too small for names. Two groups share a line where they fit. */
export function grid<T>(groups: Group<T>[], w: number, h: number, cell: number, width: (s: string) => number): Leaf<T>[] {
  const per = Math.max(1, Math.floor(w / cell)), out: Leaf<T>[] = [{ names: [], at: [] }], GAP = 3; let y = 0, x = 0, high = 0;
  for (const g of groups) { const wide = Math.max(width(g.name) + 4, Math.min(per, g.of.length) * cell), rows = Math.ceil(g.of.length / per); if (x && (x + wide > w || rows > 1)) { x = 0; y += high + GAP; high = 0; }
    if (!x && y && y + NAME + cell * rows > h) { out.push({ names: [], at: [] }); y = 0; } const L = out[out.length - 1]; L.names.push({ x, y, w: wide, s: g.name }); g.of.forEach((e, i) => L.at.push({ x: x + (i % per) * cell, y: y + NAME + Math.floor(i / per) * cell + cell / 2, e })); high = Math.max(high, NAME + rows * cell); x += wide + 10; if (rows > 1) { x = 0; y += high + GAP; high = 0; } }
  return out;
}
