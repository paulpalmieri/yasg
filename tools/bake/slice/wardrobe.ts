// The inventory: six gilded niches for what you wear, over a chest of drawers for everything else. And the light behind a find.
import { type Img } from '../png.ts'; import { INK, METAL, Work } from './frames.ts'; import { BAG, BH, BW, CELL, WORN } from '../../../src/slice/bagmap.ts'; import { Img as Pic } from '../png.ts';
type XY = [number, number]; const TAU = Math.PI * 2, G = METAL.gold, B = METAL.bronze, VEL = ['#12080d', '#1f0c14', '#34111c', '#4d1826']; const arc = (x: number, y: number, r: number, a: number, b: number, n = 40): XY[] => [...Array(n + 1).keys()].map(i => { const t = a + (b - a) * i / n; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
/** Flat fill of whatever a test accepts. */
const fill = (k: Work, x0: number, y0: number, x1: number, y1: number, col: (x: number, y: number) => string | null) => { k.n++; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = col(x, y); if (c) k.px(x, y, c); } };
export function wardrobe(): Img {
  const k = new Work(BW, BH), x0 = 5, x1 = BW - 5, mid = 63, y1 = BH - 8; fill(k, x0, 8, x1, y1, () => '#160e13');
  // old oak behind the drawers: long boards, a knot here and there, the grain a shade darker
  const OAK = ['#1a100d', '#2a1a14', '#3a251b', '#4d3223'], hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; fill(k, x0, mid, x1, y1, (x, y) => { const row = Math.floor((y - mid) / 6), g = hash(Math.floor((x + row * 13) / 7), y), e = (y - mid) % 6; return e === 5 ? OAK[0] : g > .8 ? OAK[1] : e === 0 ? OAK[3] : OAK[2]; });
  // the niches: red velvet lit from above, a cushion, a gilded arch round each
  for (const [nx, ny] of WORN) { const w = 14, top = ny - 4, bot = ny + 15; fill(k, nx - w - 1, ny - 20, nx + w + 1, bot + 1, (x, y) => { const X = x + .5 - nx, Y = y + .5 - top; if (Y < 0 ? X * X + Y * Y > w * w : Math.abs(X) > w) return null; return Math.hypot(X, Math.min(0, Y)) / w > .82 ? VEL[0] : Math.hypot(X, Y - 3) < 9 ? VEL[2] : VEL[1]; });
    k.tube(G, [[nx - w, bot], [nx - w, top], ...arc(nx, top, w, Math.PI, TAU, 30), [nx + w, top], [nx + w, bot]], 2.6); k.tube(G, [[nx - w - 2, bot + 1], [nx + w + 2, bot + 1]], 3); }
  // the drawers: a sunk iron-edged place for each thing, light caught on the far edge
  for (const [cx, cy] of BAG) { const w = 16, h = CELL / 2 - 1; fill(k, cx - w, cy - h, cx + w, cy + h, (x, y) => { const a = x - (cx - w), b = y - (cy - h), c = cx + w - 1 - x, d = cy + h - 1 - y; if (Math.min(a, c) + Math.min(b, d) < 2) return null; /* the wall that lies in shadow above and to the left, the floor, and a worn lip that catches the light */ return !a || !b ? INK : !c || !d ? B[3] : c === 1 || d === 1 ? B[1] : b < 5 || a < 3 ? '#080509' : b < 7 || a < 5 ? '#0f090d' : '#190f13'; }); }
  // the frame: a lintel, a shelf under the names, posts with bands and a plinth
  for (const x of [x0, x1]) { k.tube(G, [[x, 8], [x, y1]], 5); for (const y of [mid + 28, mid + 88]) k.stamp(G, 'kkkkkkk k34321k k23210k kkkkkkk', Math.round(x - 3.5), y); } k.tube(G, [[x0 - 2, 7], [x1 + 2, 7]], 5); k.tube(B, [[x0, mid], [x1, mid]], 3); k.tube(G, [[x0 - 2, y1], [x1 + 2, y1]], 5); k.tube(B, [[x0 - 3, y1 + 4], [x1 + 3, y1 + 4]], 3); for (const x of [x0, x1]) { k.rose(G, x, 7, 2.2); k.rose(B, x, mid, 1.8); }
  for (let i = 0; i < 5; i++) k.stamp(G, '.kkk. k343k k232k .k2k. ..k..', 26 + i * 36 + 18 - 3, 11); return k.img();
}
/** Light behind a find: flat wedges with clean edges, turned a little further each frame. White, coloured by the screen. */
export function rays(f: number, n = 6): { col: Img; ox: number; oy: number } {
  const R = 60, im = new Pic(R * 2, R * 2), W = 12; for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) { const X = x + .5 - R, Y = y + .5 - R, d = Math.hypot(X, Y), a = ((Math.atan2(Y, X) / TAU + 1) * W + f / n) % 1, i = Math.floor(((Math.atan2(Y, X) / TAU + 1) * W + f / n)) % 2; const far = i ? R - 2 : R - 14; if (d < far && a < .5 && d > 8) im.set(x, y, 255, 255, 255, 255); }
  return { col: im, ox: R, oy: R };
}
