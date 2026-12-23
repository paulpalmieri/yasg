// The reliquary's measures, shared by the baker that paints it and the screen that fills it.
export const BW = 224, BH = 212; /** The body of the cabinet. */ export const BOX = { x: 12, y: 70, w: 200, h: 126 };
/** Middle of the sunburst above. */ export const SUN: [number, number] = [112, 38];
/** Middle of the relic in each niche, row by row. */
export const NICHE: [number, number][] = [...Array(12).keys()].map(i => [38 + i % 4 * 49.33 | 0, 95 + Math.floor(i / 4) * 41]);
