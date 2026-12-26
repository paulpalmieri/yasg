// How large the pictures of the great blade are. Shared by the baker (tools/bake/slice/greatblade.ts) and the game (headsman.ts).
/** A small one (Harvest), a plain one, and The Guillotine. `stands` counts the ways it leans while it stands, `spins` how many of the turns of a thrown one are left out. */
export const GREATS = [{ size: .64, stands: 1, spins: 0 }, { size: .88, stands: 5, spins: 1 }, { size: 1.4, stands: 4, spins: 2 }];
/** Turns of a thrown blade. */ export const SPINS = 24;
/** How far it leans, in radians: at rest, as it hits, too far, and on its way up from lying flat. Each once to the right and once to the left. */
export const STANDS = [.15, .04, .24, .62, 1.05];
/** How high the ring stands over the ground, how far out it is when it lies, and how high it flies. */ export const RING = { up: 76, out: 58, fly: 20 };
