// The large places of the map: which parts they are made of and where each part stands. The art is in tools/bake/slice/places.ts, the light in src/slice/places.ts.
/** One solid part. A long one (`w`) is a line from x-w to x+w with r round it. What is taller than 30 stops arrows. */
export interface Part { id: string; x: number; z: number; r: number; h: number; w?: number; d?: number; oz?: number }
export interface Place { /** Paving that lies under it. */ floor?: string; /** Nothing else stands this close to its middle. */ R: number; parts: Part[] }
export const PLACES: Record<string, Place> = {
  nave: { floor: 'nave_floor', R: 142, parts: [{ id: 'nave_wall', x: 0, z: -72, r: 13, w: 62, h: 110 }, { id: 'nave_altar', x: 0, z: -27, r: 11, w: 13, h: 20 }, { id: 'nave_pier1', x: -58, z: 2, r: 10, h: 62 }, { id: 'nave_pier2', x: 58, z: 2, r: 10, h: 28 }, { id: 'nave_pier4', x: -58, z: 66, r: 10, h: 20 }, { id: 'nave_pier3', x: 58, z: 66, r: 10, h: 44 }, { id: 'urns1', x: -84, z: -34, r: 7, w: 7, h: 0 }, { id: 'urns2', x: 88, z: 34, r: 7, w: 7, h: 0 }] },
  crypt: { floor: 'crypt_floor', R: 136, parts: [{ id: 'crypt', x: 0, z: -40, r: 10, w: 28, d: 15, oz: 12, h: 110 }, { id: 'crypt_coffin', x: 88, z: 12, r: 15, w: 12, h: 18 }, { id: 'crypt_rail', x: -78, z: 58, r: 5, w: 33, h: 26 }, { id: 'crypt_rail', x: 78, z: 66, r: 5, w: 33, h: 26 }, { id: 'urns2', x: -72, z: -30, r: 7, w: 7, h: 0 }, { id: 'urns1', x: -76, z: 22, r: 7, w: 7, h: 0 }] },
  saint: { floor: 'saint_floor', R: 140, parts: [{ id: 'saint_plinth', x: 0, z: -52, r: 8, w: 22, d: 13, h: 50 }, { id: 'saint_head', x: 64, z: 22, r: 19, w: 8, h: 44 }, { id: 'saint_hand', x: -66, z: 30, r: 14, h: 70 }, { id: 'urns1', x: 58, z: -44, r: 7, w: 7, h: 0 }, { id: 'urns2', x: -58, z: -30, r: 7, w: 7, h: 0 }] },
  oak: { R: 118, parts: [{ id: 'oak', x: 0, z: 0, r: 18, h: 130 }, { id: 'oak_graves', x: 62, z: 52, r: 7, w: 15, h: 16 }, { id: 'urns1', x: -64, z: 34, r: 7, w: 7, h: 0 }, { id: 'urns2', x: -30, z: 74, r: 7, w: 7, h: 0 }] },
};
/** One place in every square of this size. The start lies where four of them meet, so whichever way you walk there is one ahead, and each of the four is another kind. */
export const APART = 700; const KINDS = ['nave', 'oak', 'crypt', 'saint'];
export interface Site { k: string; x: number; z: number; /** -1 if it is laid out the other way round. */ m: number }
export const site = (i: number, j: number, h: (i: number, j: number, s: number) => number): Site => ({ k: KINDS[(((i + 2 * j) % 4) + 4) % 4], x: (i + .5) * APART + (h(i, j, 91) - .5) * 130, z: (j + .5) * APART + (h(i, j, 92) - .5) * 130, m: h(i, j, 93) < .5 ? 1 : -1 });
