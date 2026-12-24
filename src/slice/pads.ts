// What is in your hands, and what its buttons are called. Rules and drawing stay elsewhere, so the checks can read this too.
export type Dev = 'mouse' | 'keys' | 'pad'; export type Make = 'xbox' | 'sony' | 'nintendo';
/** The make, from the name the browser gives the gamepad. Anything unknown has the letters most pads copy. */
export const makeOf = (id: string): Make => (/054c|dualshock|dualsense|playstation|^wireless controller/i.test(id) ? 'sony' : /057e|nintendo|switch|joy-?con|^pro controller/i.test(id) ? 'nintendo' : 'xbox');
const FACE: Record<Make, string[]> = { xbox: ['A', 'B', 'X', 'Y'], sony: ['✕', '○', '□', '△'], nintendo: ['B', 'A', 'Y', 'X'] }, SIDE: Record<Make, string> = { xbox: 'LB', sony: 'L1', nintendo: 'L' };
/** What is printed on the button in a standard place: 0 to 3 are the four under the right thumb (bottom, right, left, top), 4 the left shoulder, 9 the one that pauses. */
export const printed = (m: Make, i: number): string => (i < 4 ? FACE[m][i] : i === 4 ? SIDE[m] : m === 'nintendo' ? '+' : '≡');
/** The same, for whoever listens instead of reading. */
export const spoken = (s: string): string => ({ '✕': 'Cross', '○': 'Circle', '□': 'Square', '△': 'Triangle', '≡': 'Menu', '+': 'Plus' })[s] ?? s;
/** Everything a menu asks for: the key that does it, and the place of the button that does. Written `{ok}` in a label. */
export const KEYS: Record<string, [string, number]> = { ok: ['Enter', 0], back: ['Esc', 1], e: ['E', 2], r: ['R', 3], t: ['T', 4], b: ['B', 4], o: ['O', 2], g: ['G', 3], f: ['F', 1], f2: ['F', 4], menu: ['Esc', 9], opt: ['O', 9], dash: ['Space', 0], wrath: ['Q', 1], turn: ['Q', 4], strike: ['Left click', 2], cast: ['Right click', 3] };
/** What each button of a gamepad types on each screen, by place: 0 to 4, then the one that pauses. */
export const TYPES = (mode: string): string[] => (mode === 'title' ? ['Enter', 'f', 'e', 'r', 't', 'o'] : mode === 'over' ? ['Enter', 'Escape', 'e', 'r', 'f', 'Escape'] : mode === 'pause' ? ['Enter', 'Escape', 'o', 'g', '', 'Escape'] : ['Enter', 'Escape', 'e', 'r', 't', 'Escape']);
