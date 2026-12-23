// Attacks grow, and pixels must not stretch, so sweeps and blasts are painted at several sizes. The baker paints these and the view picks the nearest.
export const SWEEP = [1, 1.2, 1.4, 1.62];
/** Radii of the ground blasts, by colour: only the sizes the rules can ask for. */
export const BLAST: Record<string, number[]> = { ember: [36, 50, 64, 80], storm: [38, 54, 66, 80], pale: [48, 62, 78], martyr: [30, 48, 62], grave: [50, 64, 80], gold: [42, 70, 86] };
/** Sizes of the split your third strike leaves in the floor. */
export const CLEFT = [1, 1.28, 1.6];
/** How far a thorn reaches in from the edge of the screen when you are hurt. */
export const THORN = [5, 9, 14, 20, 27, 35];
export const nearest = (L: number[], v: number) => { let b = 0; for (let i = 1; i < L.length; i++) if (Math.abs(L[i] - v) < Math.abs(L[b] - v)) b = i; return b; };
