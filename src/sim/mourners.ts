// The two who came for the funeral. The Pallbearer hides behind a coffin lid, the Thurifer whirls a burning censer on a chain.
// Each asks for something no other foe does: go round him, and step right up to him.
import type { En, Zone } from './sim.ts';

/** `front`: how far to either side the lid covers (radians). `through`: the share of a blow that gets past it. `turn`: how fast he comes round, radians a second. `aim`: the same while he heaves the lid up. `fwd`: where the lane begins. */
export const LID = { front: 1.2, through: .15, turn: 1.9, aim: 1.3, fwd: 9 };
/** `spin`: how long he whirls. `v`: how fast the censer goes round, radians a second. `walk`: how fast he comes at you meanwhile, the ring with him, until he is `near`. `wind`: the same while the chain runs out. */
export const CENSER = { spin: 2.2, v: 12.6, walk: 48, wind: 26, near: 22 };
/** Never more of the two together than this, and one more on the harder nights. `late`: luck has this many seconds to bring the first of each, then it comes anyway. */
export const MOURN = { most: 2, tier: 5, late: 15 };
/** What a lid does not stop: what falls from above, what burns or bleeds from within, what comes up from below. */
const PAST = new Set(['burn', 'bleed', 'field', 'coals', 'stoke', 'burst', 'cast', 'beam', 'tide', 'glass', 'stake', 'gavel', 'corner', 'zap', 'wrath', 'toll', 'curse', 'head', 'ice', 'steam', 'fist', 'hands', 'breath', 'stone']);

const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** The lid is up between you and him. When he heaves it over his head, and while it lies on the ground, it is not. */
export const lidded = (e: En) => e.f.id === 'pall' && e.st === 'chase' && !(e.frozen > 0) && e.dead < 0;
/** Would a blow of this kind, coming from there, land on the lid? */
export const parried = (e: En, src: string, fx: number, fz: number) => lidded(e) && !PAST.has(src) && Math.abs(turn(e.a, Math.atan2(fx - e.x, fz - e.z))) < LID.front;
/** Bring him round towards the hero, no faster than he can. Says how far he still has to go. */
export function face(e: En, x: number, z: number, step: number) { const d = turn(e.a, Math.atan2(x - e.x, z - e.z)); e.a += Math.max(-step, Math.min(step, d)); return Math.abs(d) - Math.min(Math.abs(d), step); }
/** Half the width of the lid along its length, from his feet (0) to its far end (1): narrow, widest at the shoulders, narrow again. */
export const coffin = (k: number) => k < .68 ? .56 + .44 * k / .68 : 1 - .4 * (k - .68) / .32;
/** Where the censer is while he whirls it. */
export const whirling = (z: Zone) => z.a + Math.max(0, z.t - z.dur) * CENSER.v;
