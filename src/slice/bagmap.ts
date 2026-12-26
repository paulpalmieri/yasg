// The inventory's measures, shared by the baker that paints the wardrobe and the screen that fills it. It is drawn in finer pixels, in two sizes.
/** ROOM is the size of one visible page. The chest has no item limit. One column stands under each arch. */
export const COLS = 5, ROWS = 4, ROOM = COLS * ROWS;
type XY = [number, number];
export interface Ward {
  /** Its name among the pictures. */ n: string; w: number; h: number;
  /** Middle of each of the five arched niches for what you wear, in the order of SLOTS, and of the places of the bag. */ worn: XY[]; bag: XY[];
  /** Half the width of a niche, how far it reaches above its middle (to the crown) and below it (to the sill). */ arch: number; up: number; down: number;
  /** Half the size of a place, and from one to the next. */ cell: XY; pitch: XY;
  /** The shelf between what you wear and the bag. */ mid: number;
}
/** `side` is the wood left and right of the outer columns, `top` what stands above the arches. */
const ward = (n: string, px: number, py: number, arch: number, side: number, top: number): Ward => {
  const up = arch + 5, down = arch, x0 = side + px / 2, wy = top + up, mid = wy + down + 7, y0 = mid + 3 + py / 2;
  const at = (i: number) => x0 + i * px;
  return {
    n, w: side * 2 + px * COLS, h: y0 + py * (ROWS - 1) + py / 2 + 11, arch, up, down, mid,
    worn: Array.from({ length: COLS }, (_, i): XY => [at(i), wy]),
    bag: Array.from({ length: ROOM }, (_, i): XY => [at(i % COLS), y0 + Math.floor(i / COLS) * py]),
    cell: [px / 2 - 2, py / 2 - 1], pitch: [px, py],
  };
};
export const WARDS = [ward('wardrobe_l', 44, 38, 18, 10, 15), ward('wardrobe_s', 36, 30, 14, 8, 13)];
