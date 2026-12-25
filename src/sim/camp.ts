// North is the open pilgrim road. Only the lit gate in the east starts a run.
import type { Place, Part } from './places.ts';
export const NAVE = -1600, ENTRY = -178;
export type SpotId = 'gate' | 'tree' | 'way' | 'bag' | 'tier' | 'tome' | 'nave';
export interface Spot { id: SpotId; x: number; z: number; r: number; w: number; h: number; /** Clickable paving in front, in projected pixels. */ front?: number }
export const SPOTS: Spot[] = [
  { id: 'gate', x: 228, z: ENTRY, r: 60, w: 68, h: 72 },
  { id: 'tree', x: -229, z: -82, r: 80, w: 138, h: 121 },
  { id: 'way', x: 251, z: 59, r: 76, w: 106, h: 71 },
  { id: 'bag', x: -248, z: 118, r: 55, w: 76, h: 50, front: 29 },
  { id: 'tier', x: 106, z: 200, r: 54, w: 86, h: 53, front: 27 },
  { id: 'tome', x: -98, z: 192, r: 52, w: 80, h: 61, front: 20 },
  { id: 'nave', x: 0, z: ENTRY, r: 56, w: 118, h: 67 },
];
export const spot = (id: SpotId) => SPOTS.find(s => s.id === id)!;
const gate = spot('gate');
const parts: Part[] = [];
const put = (id: string, x: number, z: number, r: number, h = 0, w = 0) => parts.push({ id, x, z, r, h, w });
const station = (name: SpotId, id: string, r: number, h = 0, w = 0, d = 0) => {
  const { x, z } = spot(name);
  parts.push({ id, x, z, r, h, w, d });
};
station('tree', 'oak', 18, 130);
station('way', 'saint_head', 19, 44, 8);
station('bag', 'camp_chest', 10, 0, 13, 5);
station('tier', 'camp_altar', 14, 0, 10);
station('tome', 'camp_tome', 9, 0, 21, 9);
for (let x = -304; x <= 304; x += 76) {
  if (x && x !== gate.x) put('crypt_rail', x, ENTRY, 5, 26, 33);
}
put('camp_post', gate.x, ENTRY - 22, 8, 0, 30);
for (const m of [-1, 1]) {
  put('camp_post', gate.x + m * 27, ENTRY, 8);
  put('brazier', gate.x + m * 49, ENTRY + 33, 8);
  put(m < 0 ? 'nave_pier1' : 'nave_pier3', m * 49, ENTRY + 4, 10, 54);
  put('brazier', m * 53, ENTRY + 42, 8);
  put('pillar', m * 338, ENTRY, 11, 40);
  put('pillar', m * 340, 5, 11, 40);
  put('pillar', m * 324, 218, 11, 40);
  put('brazier', m * 171, 168, 8);
  put('brazier', m * 312, 22, 8);
  put('tree', m * 374, 125, 8, 70);
  put('tomb1', m * 349, 161, 7, 14);
  put('oak_graves', m * 322, -68, 8, 14, 15);
  put('tomb2', m * 283, 256, 7, 14);
  put('cross', m * 208, 274, 8, 14);
  put('crypt_rail', m * 94, 285, 5, 26, 33);
}
put('urns1', spot('bag').x - 44, spot('bag').z - 7, 7, 0, 7);
put('urns2', spot('tome').x - 52, spot('tome').z + 24, 7, 0, 7);
put('oak_graves', -272, -34, 7, 16, 15);
put('saint_hand', 339, 110, 14, 70);
export const CAMP: Place = { floor: 'saint_floor', R: 416, parts };
export const YARD = { x: 312, z: [ENTRY + 7, 249], title: [0, -8, 0], run: [gate.x, ENTRY + 78, 0] } as const;

export const at = (x: number, z: number) => SPOTS.find(s => Math.hypot(s.x - x, s.z - z) < s.r) ?? null;
export const gone = (x: number, z: number) => Math.abs(x - gate.x) < 17 && z < ENTRY + 15;
const bound = (x: number, r: number) => Math.max(-r, Math.min(r, x));
export function confine(p: { x: number; z: number }) {
  // The break in the fence is a passage in both directions. The outer
  // edges of the churchyard meet the narrower lane beyond the fence.
  p.x = bound(p.x, p.z < ENTRY - 14 ? 101 : YARD.x);
  p.z = Math.max(Math.abs(p.x) > 101 ? YARD.z[0] : NAVE - 44, Math.min(YARD.z[1], p.z));
}
export function gaze(x: number, z: number, W: number, H: number, sp: number) {
  const dx = Math.max(0, 348 - W / 2), dz = Math.max(0, 204 - H / 2) / sp;
  const follow = Math.max(0, Math.min(1, (-z - 64) / 202));
  const t = follow * follow * (3 - 2 * follow);
  const mid = 23 + bound(z - 23, dz);
  // Give the records their own space beside the stained glass.
  const approach = Math.min(1, Math.max(0, (NAVE + 355 - z) / 250));
  const shift = Math.min(92, Math.max(0, 316 - W / 2)) * approach * approach * (3 - 2 * approach);
  return { x: bound(x, dx) * (1 - t) + shift, z: mid + (Math.max(NAVE - 54, z - 54) - mid) * t };
}
