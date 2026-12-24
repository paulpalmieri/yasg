// What burns, hangs and glows in the large places of the map. The baker models the candles and hooks from these lists and the view lights them, so a flame always sits on its wick.
export type Spot = [x: number, y: number, z: number, tall: number];
/** Candles of each part, in its own space: where they stand, on what height, and how tall they are. */
export const CANDLES: Record<string, Spot[]> = {
  nave_altar: [[-16, 19.6, -1, 10], [-12.4, 19.6, 3, 6], [15.6, 19.6, -2, 8], [12, 19.6, 2.6, 4], [16.8, 19.6, 4, 3]],
  saint_hand: [[-5, 38, 2.4, 9], [1.4, 37.6, 4.6, 5.4], [6, 37, .6, 7.4], [.6, 38.6, -1.6, 11.4]],
  oak_graves: [[-8, 0, 9, 5], [-4, 0, 11, 3.4], [9, 0, 10, 6], [12.6, 0, 8.4, 3.6]],
};
/** Where the oak's lanterns hang: the limb the chain is fixed to, and how long it is. */
export const HOOKS: Spot[] = [[-58, 104, 6, 40], [62, 100, 4, 34], [24, 82, 3, 22]];
export type Glow = { x: number; z: number; h: number; r: number; c: [number, number, number]; i: number; /** Fire flickers, what is below breathes, the moon does neither. */ k: 'fire' | 'soul' | 'moon' };
/** The light of a part. Fire is warm, teal is for the dead, and the moon comes through the window. */
export const GLOWS: Record<string, Glow[]> = {
  nave_wall: [{ x: 10, z: 44, h: 60, r: 120, c: [.5, .62, 1.1], i: .9, k: 'moon' }],
  nave_altar: [{ x: 0, z: 16, h: 30, r: 120, c: [1.7, .92, .4], i: .7, k: 'fire' }],
  crypt: [{ x: 0, z: 40, h: 16, r: 120, c: [.3, 1.25, 1.15], i: .95, k: 'soul' }],
  saint_hand: [{ x: 0, z: 14, h: 46, r: 135, c: [1.7, .92, .4], i: .85, k: 'fire' }],
  oak: [{ x: -58, z: 22, h: 52, r: 130, c: [1.8, .95, .38], i: 1, k: 'fire' }, { x: 62, z: 20, h: 52, r: 130, c: [1.8, .95, .38], i: 1, k: 'fire' }],
  oak_graves: [{ x: 0, z: 14, h: 14, r: 70, c: [1.6, .85, .36], i: .6, k: 'fire' }],
};
