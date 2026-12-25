// The candles round a vault: where they stand, on what height, how tall. Its time burns down with them. Shared by the baker and the view, so a flame always sits on its wick.
export const WICKS: Record<string, [x: number, y: number, z: number, tall: number][]> = { vault: [[-30.5, 0, 15, 6], [30.5, 0, 14, 8], [-31, 0, -10, 8], [31, 0, -11, 5], [-28, 0, 21, 3.4], [27.5, 0, 21.5, 4.4]],
  /** On the steps of the child's gate. */ gate: [[-27, 3, 9, 5], [27.5, 3, 8, 7], [24, 3, 12, 3.4]],
  /** Round the Abbot's altar, small ones that people left. */ tithe: [[-15.5, 0, 8, 4], [15, 0, 9, 6], [-18, 0, 3, 6.5]] };
/** The great candle on the altar, and each one he plants: where its wick is when it is whole, and how much of it burns down. */
export const GREAT_WICK = { altar: 38, floor: 27, burns: 19 };
