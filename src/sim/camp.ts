// The same church and clearing stand behind the title and between runs.
// South is down. Coordinates are also used by the painters and hit targets.
import type { Place, Part } from './places.ts';
export const NAVE = -32, CLOISTER = { x: 79, z: -130 };
export type SpotId = 'gate' | 'tree' | 'way' | 'bag' | 'tier' | 'tome' | 'nave';
export interface Spot { id: SpotId; x: number; z: number; r: number; w: number; h: number; /** Clickable paving in front, in projected pixels. */ front?: number }
export const SPOTS: Spot[] = [
  { id: 'gate', x: 268, z: -52, r: 84, w: 108, h: 116, front: 24 },
  { id: 'way', x: -145, z: 47, r: 68, w: 103, h: 74, front: 17 },
  { id: 'tree', x: -282, z: -82, r: 79, w: 146, h: 131 },
  { id: 'bag', x: -221, z: 251, r: 55, w: 76, h: 44, front: 29 },
  { id: 'tome', x: 88, z: 242, r: 52, w: 80, h: 61, front: 20 },
  { id: 'tier', x: 277, z: 203, r: 54, w: 86, h: 53, front: 27 },
  { id: 'nave', x: 0, z: NAVE - 43, r: 56, w: 120, h: 139, front: 21 },
];
export const spot = (id: SpotId) => SPOTS.find(s => s.id === id)!;
const gate = spot('gate');
export const TENT = { x: -304, z: 143 }, FIRE = { x: -97, z: 211 };
const parts: Part[] = [];
function put(id: string, x: number, z: number, r: number, h = 0, w = 0, d = 0) {
  parts.push({ id, x, z, r, h, w, d });
}
function station(name: SpotId, id: string, r: number, h = 0, w = 0, d = 0) {
  const { x, z } = spot(name);
  put(id, x, z, r, h, w, d);
}
station('tree', 'oak', 18, 130);
station('way', 'saint_head', 19, 44, 8);
station('bag', 'camp_chest', 10, 0, 13, 5);
station('tier', 'camp_altar', 14, 0, 10);
station('tome', 'camp_tome', 9, 0, 21, 9);
put('camp_tent', TENT.x, TENT.z, 18, 0, 19, 7);
put('camp_fire', FIRE.x, FIRE.z, 17);
put('camp_log', FIRE.x - 33, FIRE.z + 20, 7, 0, 10);

// The arch is set into its own short stretch of ruined wall. The two
// piers protect the threshold so running past it never starts a fight.
put('camp_post', gate.x, gate.z - 13, 7, 0, 34);
for (const m of [-1, 1]) {
  put('camp_post', gate.x + m * 36, gate.z, 11);
  put('brazier', gate.x + m * 60, gate.z + 42, 8);
  put('crypt_rail', gate.x + m * 76, gate.z - 49, 5, 26, 33);
}
put('nave_pier2', 160, -118, 10, 28);
put('pillar', 373, -94, 11, 40);
put('tomb1', 317, -157, 7, 14);
put('tree', 380, -121, 8, 70);
put('tree', 185, -213, 8, 70);
put('tomb2', 348, 36, 7, 14);
put('oak_graves', 374, 67, 8, 14, 15);
put('tree', 390, 172, 8, 70);
put('urns2', 330, 204, 7, 0, 7);
put('nave_pier4', 346, 249, 10, 20);
put('cross', 361, 271, 7, 14);
put('tomb1', 211, 329, 7, 14);
put('tomb2', 238, 344, 7, 14);
put('crypt_rail', 154, 333, 5, 26, 33);
put('nave_pier2', 112, 338, 10, 28);
put('urns1', 145, 282, 7, 0, 7);
put('brazier', 173, 222, 8);
put('tree', -36, 393, 8, 70);
put('crypt_rail', -90, 352, 5, 26, 33);
put('tomb1', -142, 344, 7, 14);
put('tree', -361, 329, 8, 70);
put('urns1', -281, 257, 7, 0, 7);
put('tree', -387, 142, 8, 70);
put('cross', -373, 72, 7, 14);
put('tomb2', -347, 34, 7, 14);
put('pillar', -371, -39, 11, 40);
put('oak_graves', -341, -102, 7, 16, 15);
put('urns2', -219, -119, 7, 0, 7);
put('tree', -334, -208, 8, 70);
put('cross', -259, -184, 7, 14);
put('tomb2', -235, -207, 7, 14);

// Remnants of the cloister and the old burial ground behind the window.
for (const m of [-1, 1]) {
  put('crypt_rail', m * 113, -131, 5, 26, 33);
  put('nave_pier1', m * CLOISTER.x, CLOISTER.z, 10, 62);
}
put('nave_pier1', -151, -126, 10, 62);
put('tree', -99, -256, 8, 70);
put('cross', -99, -201, 7, 14);
put('tomb1', -43, -192, 7, 14);
put('tomb2', 108, -169, 7, 14);
put('oak_graves', 129, -65, 7, 16, 15);
put('tree', -190, -168, 8, 70);
put('saint_hand', -205, 18, 14, 70);
put('urns2', -182, 101, 7, 0, 7);

export const CAMP: Place = { R: 457, parts };
export const YARD = { x: 345, z: [-87, 313], title: [0, 15, 0], run: [gate.x, gate.z + 99, 0] } as const;

export const at = (x: number, z: number) => SPOTS.find(s => Math.hypot(s.x - x, s.z - z) < s.r) ?? null;
export const gone = (x: number, z: number) => Math.abs(x - gate.x) < 21 && z >= gate.z - 6 && z < gate.z + 14;
const bound = (x: number, r: number) => Math.max(-r, Math.min(r, x));
export function confine(p: { x: number; z: number }) {
  // Follow the uneven verges, keeping the space behind each tall wall out of play.
  p.x = bound(p.x, YARD.x);
  const chapel = NAVE - 12 - Math.max(0, Math.abs(p.x) - 78);
  const portal = gate.z - 6 - Math.max(0, Math.abs(p.x - gate.x) - 47);
  p.z = Math.max(YARD.z[0], chapel, portal, Math.min(YARD.z[1], p.z));
}
export function gaze(x: number, z: number, W: number, H: number, sp: number) {
  // Leave the entire clearing steady on a wide screen. Smaller windows
  // follow just far enough to reveal the edges, at the same pixel scale.
  const dx = Math.max(0, 389 - W / 2), dz = Math.max(0, 228 - H / 2) / sp;
  return { x: bound(x, dx), z: 31 + bound(z - 31, dz) };
}
