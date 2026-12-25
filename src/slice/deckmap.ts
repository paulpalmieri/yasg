// What a card is made of, and where things stand on it, in units of the page. The baker paints by these measures and the game writes by them.
import type { Slot } from '../sim/data.ts';
export type Stuff = 'cloth' | 'window' | 'slab'; export type Metal = 'iron' | 'steel' | 'violet' | 'blood';
/** What you do with your own hands hangs on his sword. What heaven does stands in a window of the church. What works without you is cut into a grave. */
export const MADE: Record<Slot, Stuff> = { strike: 'cloth', dash: 'cloth', cast: 'window', wrath: 'window', legend: 'window', duo: 'window', miracle: 'slab', passive: 'slab' };
/** A card is this large, and `gap` lies between two of them. Hilts and mouldings stand out by `up` above and `down` below. */ export const CARD = { w: 148, h: 228, gap: 28, up: 13, down: 12 } as const;
/** The middle of the icon, the tops of the name, the kind and the words, the last line of the note, the number of the key, and how wide the words may be. */
export const LAY: Record<Stuff, { icon: number; name: number; tag: number; text: number; foot: number; num: number; w: number }> = {
  cloth: { icon: 81, name: 109, tag: 121, text: 134, foot: 193, num: 8, w: 108 }, window: { icon: 72, name: 117, tag: 129, text: 142, foot: 201, num: 220, w: 108 }, slab: { icon: 67, name: 113, tag: 126, text: 140, foot: 199, num: 215, w: 110 } };
/** Lines of words are this far apart. A card has room for five of them over its note. */ export const LINE = 11;
/** The cards are painted once for every number of fine pixels a unit can take: a window loads only its own. */
export const SIZES = { a: 2, d: 1.75, e: 5 / 3, b: 1.5, c: 1 } as const; export type Size = keyof typeof SIZES; export const sizeFor = (per: number): Size => (Object.keys(SIZES) as Size[]).reduce((p, q) => (Math.abs(SIZES[q] - per) < Math.abs(SIZES[p] - per) ? q : p));
/** How many different bodies there are of each, so that three of a kind are not three times the same. */ export const BODIES: Record<Stuff, number> = { cloth: 3, window: 2, slab: 3 };
/** Which metals each kind of power can come in. */
export const METALS_OF = (k: Slot): Metal[] => (k === 'legend' || k === 'duo' ? ['blood'] : k === 'miracle' ? ['iron', 'steel', 'violet', 'blood'] : ['iron', 'steel', 'violet']);
/** One piece of a card in its sheet: x, y, width, height, and where it stands from the corner of the card, all in fine pixels. */
export type Piece = [number, number, number, number, number, number];
/** The wheel of an auto power takes this many steps until its rim, and its spokes, look the same again. */ export const RIM = 4, SPOKES = 6;
/** The light round a sign, in this many steps. */ export const HALO = 4;
/** Three cards always stand side by side. In a small window they are drawn in finer pixels, words and all. Only a window too small to play in goes without. */
export const plan = (R: { per: number; FW: number; FH: number }, W: number, H: number) => { const wide = 3 * CARD.w + 30; return W >= wide && H >= 298 ? { fine: false, size: sizeFor(R.per) } : R.per > 1.2 && R.FW >= wide && R.FH >= 50 * R.per + 250 ? { fine: true, size: 'c' as Size } : null; };
