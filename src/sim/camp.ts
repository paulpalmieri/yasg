// The camp: where you are between two runs. One small yard that fits on the screen, with six things in it to walk up to. Nothing here can hurt you, and time stands still.
import type { Place } from './places.ts';
export type SpotId = 'gate' | 'tree' | 'way' | 'bag' | 'tier' | 'tome';
/** Something you can use: where it stands, how near you have to be, and the size of its picture over the ground, in pixels. */
export interface Spot { id: SpotId; x: number; z: number; r: number; w: number; h: number }
export const SPOTS: Spot[] = [
  { id: 'gate', x: 0, z: -128, r: 54, w: 66, h: 72 }, { id: 'tree', x: -152, z: -26, r: 74, w: 120, h: 118 }, { id: 'way', x: 152, z: -26, r: 72, w: 100, h: 72 },
  { id: 'bag', x: -112, z: 98, r: 48, w: 66, h: 62 }, { id: 'tier', x: 112, z: 98, r: 46, w: 48, h: 42 }, { id: 'tome', x: 0, z: 116, r: 48, w: 76, h: 66 },
];
const rails = [-228, -152, -76, 76, 152, 228].map(x => ({ id: 'crypt_rail', x, z: -130, r: 5, w: 33, h: 26 }));
/** What stands in it. A part called `camp_` is only solid: the view draws it itself, because it opens or burns. */
export const CAMP: Place = { floor: 'nave_floor', R: 262, parts: [...rails,
  { id: 'camp_post', x: -27, z: -128, r: 8, h: 0 }, { id: 'camp_post', x: 27, z: -128, r: 8, h: 0 }, { id: 'camp_post', x: 0, z: -150, r: 8, w: 30, h: 0 },
  { id: 'oak', x: -152, z: -26, r: 18, h: 130 }, { id: 'saint_head', x: 152, z: -26, r: 19, w: 8, h: 44 }, { id: 'camp_chest', x: -112, z: 98, r: 12, w: 16, d: 6, h: 0 }, { id: 'camp_altar', x: 112, z: 98, r: 13, w: 5, h: 0 }, { id: 'camp_tome', x: 0, z: 110, r: 9, w: 21, d: 9, oz: 6, h: 0 },
  { id: 'brazier', x: -56, z: -98, r: 8, h: 0 }, { id: 'brazier', x: 56, z: -98, r: 8, h: 0 }, { id: 'brazier', x: -190, z: 92, r: 8, h: 0 }, { id: 'brazier', x: 190, z: 92, r: 8, h: 0 },
  { id: 'urns1', x: -216, z: 40, r: 7, w: 7, h: 0 }, { id: 'urns2', x: 222, z: 34, r: 7, w: 7, h: 0 }, /* the corners and the sides of the yard */ ...[-1, 1].flatMap(m => [{ id: 'pillar', x: m * 252, z: 146, r: 11, h: 40 }, { id: 'pillar', x: m * 262, z: -4, r: 11, h: 40 }, { id: 'tomb1', x: m * 250, z: 66, r: 7, h: 0 }, { id: 'tomb2', x: m * 254, z: 100, r: 7, h: 0 }, { id: 'tomb2', x: m * 252, z: -66, r: 7, h: 0 }, { id: 'tomb1', x: m * 190, z: 164, r: 7, h: 0 }, { id: 'tomb2', x: m * 140, z: 172, r: 7, h: 0 }])] };
/** How far you can walk, and where you come in: from the title, and through the gate after a run. */
export const YARD = { x: 226, z: [-122, 144], title: [0, -26, Math.PI], run: [0, -84, 0] } as const;
/** What you stand at, if anything: never two things at once. */
export const at = (x: number, z: number): Spot | null => { let b: Spot | null = null, d = 1; for (const s of SPOTS) { const k = Math.hypot(s.x - x, s.z - z) / s.r; if (k < d) { d = k; b = s; } } return b; };
/** Whether you have walked into the gate. */
export const gone = (x: number, z: number) => Math.abs(x) < 17 && z < -113;
/** The middle of the picture. It stands still while the whole yard fits, and only gives way in a window too small for it. */
export const gaze = (x: number, z: number, W: number, H: number, sp: number): { x: number; z: number } => { const a = Math.max(0, 252 - W / 2), b = Math.max(0, 176 - H / 2) / sp; return { x: Math.max(-a, Math.min(a, x)), z: Math.max(-16 - b, Math.min(-16 + b, z)) }; };
