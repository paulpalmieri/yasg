// The same church and clearing stand behind the title and between runs.
// South is down. Coordinates are also used by the painters and hit targets.
import type { Place, Part } from './places.ts';
export const NAVE = -32, CLOISTER = { x: 80, z: -130 }, BELL = { x: -118, z: -119 };
export type SpotId = 'gate' | 'arms' | 'tree' | 'way' | 'bag' | 'tier' | 'tome' | 'nave';
export interface Spot { id: SpotId; x: number; z: number; r: number; w: number; h: number; /** Clickable paving in front, in projected pixels. */ front?: number }
export const SPOTS: Spot[] = [
  { id: 'gate', x: 296, z: -48, r: 84, w: 108, h: 116, front: 24 },
  // Between the church and the gate, so you pass it on the way into a run.
  { id: 'arms', x: 186, z: 128, r: 58, w: 58, h: 88, front: 20 },
  { id: 'way', x: -162, z: 43, r: 77, w: 103, h: 74, front: 17 },
  { id: 'tree', x: -378, z: -110, r: 79, w: 146, h: 131 },
  { id: 'bag', x: -306, z: 317, r: 55, w: 76, h: 44, front: 29 },
  { id: 'tome', x: 83, z: 296, r: 52, w: 80, h: 61, front: 20 },
  { id: 'tier', x: 348, z: 274, r: 54, w: 86, h: 53, front: 27 },
  { id: 'nave', x: 0, z: NAVE - 43, r: 56, w: 120, h: 139, front: 21 },
];
export const spot = (id: SpotId) => SPOTS.find(s => s.id === id)!;
const gate = spot('gate');
export const TENT = { x: -378, z: 163 }, FIRE = { x: -157, z: 249 };
const parts: Part[] = [];
function put(id: string, x: number, z: number, r: number, h = 0, w = 0, d = 0) {
  parts.push({ id, x, z, r, h, w, d });
}
function station(name: SpotId, id: string, r: number, h = 0, w = 0, d = 0) {
  const { x, z } = spot(name);
  put(id, x, z, r, h, w, d);
}
station('tree', 'oak', 18, 130);
station('arms', 'camp_blade', 22, 44);
station('way', 'camp_rose', 19, 44, 8);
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
// The eastern graveyard runs uphill into the portal wall.
put('nave_pier2', 205, -113, 10, 28);
put('pillar', 422, -102, 11, 40);
put('tomb1', 351, -152, 7, 14);
put('tree', 441, -163, 8, 70);
put('tree', 205, -232, 8, 70);
put('tomb2', 409, 38, 7, 14);
put('oak_graves', 435, 81, 8, 14, 15);
put('tree', 458, 212, 8, 70);
put('urns2', 401, 275, 7, 0, 7);
put('nave_pier4', 417, 308, 10, 20);
put('cross', 437, 341, 7, 14);
put('tomb1', 262, 412, 7, 14);
put('tomb2', 285, 434, 7, 14);
put('crypt_rail', 186, 462, 5, 26, 33);
put('nave_pier2', 145, 467, 10, 28);
put('urns1', 135, 344, 7, 0, 7);
put('brazier', 193, 296, 8);

// An overgrown break in the south wall, then the travel camp at the wood.
put('tree', -62, 524, 8, 70);
put('crypt_rail', -118, 471, 5, 26, 33);
put('tomb1', -177, 461, 7, 14);
put('tree', -399, 463, 8, 70);
put('urns1', -367, 345, 7, 0, 7);
put('tree', -473, 165, 8, 70);
put('cross', -456, 75, 7, 14);
put('tomb2', -427, 26, 7, 14);
put('pillar', -463, -66, 11, 40);
put('oak_graves', -444, -108, 7, 16, 15);
put('urns2', -318, -137, 7, 0, 7);
put('tree', -432, -245, 8, 70);
put('cross', -348, -228, 7, 14);
put('tomb2', -331, -251, 7, 14);

// One standing arch to the east. A timber frame carries the salvaged bell.
put('crypt_rail', 116, -131, 5, 26, 33);
put('nave_pier1', CLOISTER.x, CLOISTER.z, 10, 62);
put('camp_bell', BELL.x, BELL.z, 9, 69, 24);
put('nave_pier4', -166, -131, 10, 20);
put('tree', -106, -267, 8, 70);
put('cross', -80, -191, 7, 14);
put('tomb1', -43, -192, 7, 14);
put('tomb2', 108, -169, 7, 14);
put('oak_graves', 145, -87, 7, 16, 15);
put('tree', -242, -179, 8, 70);
put('saint_hand', -229, 6, 14, 70);
put('urns2', -202, 97, 7, 0, 7);

export const CAMP: Place = { R: 655, parts };
export const YARD = { x: 427, z: [-129, 457], title: [0, 15, 0], run: [gate.x, gate.z + 99, 0] } as const;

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
  // The paths continue below the first view. Ease the framing south with
  // the knight, leaving the aisle in view until he reaches the outer paths.
  const dx = Math.max(0, 505 - W / 2), dz = Math.max(0, 309 - H / 2) / sp;
  return { x: bound(x * .58, dx), z: 31 + bound((z - 15) * .54, dz) };
}
