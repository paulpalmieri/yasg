// The measures of what the Gravecaller calls up. The baker paints by them (tools/bake/slice/gravecaller.ts) and the game shows by them (src/slice/gravecaller.ts).
/** A soldier is painted from five sides. The other three are the same pictures turned round. */
export const FACES = 5;
/** He climbs out of the ground from two sides only: toward you and away. */
export const CLIMB = [1, 3] as const;
/** Kettle helm and round shield, hood and long shield, closed helm and small shield. */
export const LOOKS = 3;
/** His pictures in the order they lie on the sheet: where each act begins and how many it has. */
export const MAN = { walk: { at: 0, n: 6, /** Ground he covers in one round of two steps. */ C: 30 }, hit: { at: 6, n: 6, /** The one in which the blade lands. */ land: 3 }, leap: { at: 12, n: 1 }, /** These lie apart, under `man_rise_`. */ rise: { at: 13, n: 5 } } as const;
/** The giant is painted from three sides, in eighths of a turn: toward you, to the side and away. The rest is turned round. It walks in six pictures and strikes in five, of which the third lands. */
export const GIANT = { faces: [.8, 2, 3.2], walk: { at: 0, n: 6, C: 88 }, hit: { at: 6, n: 5 } } as const;
