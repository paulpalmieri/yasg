// Puts one card together: its body, the ornament of its rarity and the sign of its kind.
import type { Slot } from '../../../src/sim/data.ts'; import { MADE, METALS_OF, type Stuff } from '../../../src/slice/deckmap.ts'; import { Aged, type Metal } from './aged.ts'; import { sign, type Piece } from './sign.ts'; import { move, TAU, turn } from './shapes.ts';
import * as C from './cloth.ts'; import * as W from './window.ts'; import * as G from './slab.ts';
/** Half the width of the hole the icon sits in: the sign is drawn round it. */ const HALF: Record<Stuff, number> = { cloth: 26, window: 38, slab: 26 };
/** How much larger than the card its body is, on each side: hilts, mouldings and frayed threads stand out. */ export const PAD: Record<Stuff, [number, number, number, number]> = { cloth: [26, 24, 22, 40], window: [20, 26, 20, 14], slab: [8, 6, 8, 8] };
export const SEAT: Record<Stuff, [number, number]> = { cloth: [C.CX, C.EY], window: [W.CX, W.EY], slab: [G.CX, G.EY] };
export const fresh = (s: Stuff, K: number) => { const [l, t, r, b] = PAD[s]; return new Aged(296 + l + r, 456 + t + b, l, t, K); };
export function body(s: Stuff, v: number, K: number) { const S = fresh(s, K); if (s === 'cloth') { C.sword(S, v); /* the cloth is a piece of its own: it falls from the sword */ S.now = 1; C.cloth(S, v); S.now = 0; } else if (s === 'window') W.window(S, v); else G.slab(S, v); return S; }
export const trim = (S: Aged, s: Stuff, v: number, m: Metal, part: (n: string) => number) => (s === 'cloth' ? C.clothTrim : s === 'window' ? W.windowTrim : G.slabTrim)(S, v, m, part);
/** What turns on the wheel is painted at every angle it takes: `turned` counts steps of 7.5 degrees. */ export const STEP = TAU / 48;
export const pieces = (k: Slot, turned = 0): Piece[] => { const s = MADE[k], [x, y] = SEAT[s]; return sign(k, HALF[s]).map(p => turned && (p.part === 'orbit' || p.part === 'spokes') ? { ...p, s: turn(p.s, turned * STEP) } : p).map(p => ({ part: p.part, s: move(p.s, x, y), cut: p.cut && move(p.cut, x, y) })); };
export const mark = (S: Aged, k: Slot, m: Metal, part: (n: string) => number, P = pieces(k)) => { const s = MADE[k]; (s === 'cloth' ? C.clothSign : s === 'window' ? W.windowSign : G.slabSign)(S, P, m, part); };
export { METALS_OF };
