// The inventory's measures, shared by the baker that paints the wardrobe and the screen that fills it.
export const BW = 232, BH = 196; /** Six arched niches in a row for what you wear, in the order of SLOTS. Middle of the picture in each. */
export const WORN: [number, number][] = [...Array(6).keys()].map(i => [26 + i * 36, 33]);
/** The bag under them: 24 places, row by row. */
export const COLS = 6, ROWS = 4, ROOM = COLS * ROWS, CELL = 30;
export const BAG: [number, number][] = [...Array(ROOM).keys()].map(i => [26 + i % COLS * 36, 80 + Math.floor(i / COLS) * CELL]);
/** Where the name of each slot stands, under its niche. */
export const NAMES = 52;
