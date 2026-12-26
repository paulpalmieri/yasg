// What is in your hands, and what its buttons are called. Rules and drawing stay elsewhere, so the checks can read this too.
export type Dev = 'mouse' | 'keys' | 'pad'; export type Make = 'xbox' | 'sony' | 'nintendo';
/** The make, from the name the browser gives the gamepad. Anything unknown has the letters most pads copy. */
export const makeOf = (id: string): Make => (/054c|dualshock|dualsense|playstation|^wireless controller/i.test(id) ? 'sony' : /057e|nintendo|switch|joy-?con|^pro controller/i.test(id) ? 'nintendo' : 'xbox');
const FACE: Record<Make, string[]> = { xbox: ['A', 'B', 'X', 'Y'], sony: ['✕', '○', '□', '△'], nintendo: ['B', 'A', 'Y', 'X'] }, SIDE: Record<Make, string[]> = { xbox: ['LB', 'RB', 'LT'], sony: ['L1', 'R1', 'L2'], nintendo: ['L', 'R', 'ZL'] };
/** What is printed on the button in a standard place: 0 to 3 are the four under the right thumb (bottom, right, left, top), 4 to 6 the left shoulder, the right one and the trigger under the left, 10 the left stick pressed in, 9 the one that pauses. */
export const printed = (m: Make, i: number): string => (i < 4 ? FACE[m][i] : i < 7 ? SIDE[m][i - 4] : /* the left stick, pressed in */ i === 10 ? m === 'sony' ? 'L3' : 'LS' : m === 'nintendo' ? '+' : '≡');
/** The same, for whoever listens instead of reading. */
export const spoken = (s: string): string => ({ '✕': 'Cross', '○': 'Circle', '□': 'Square', '△': 'Triangle', '≡': 'Menu', '+': 'Plus' })[s] ?? s;
/** Everything a menu asks for: the key that does it, and the place of the button that does. Written `{ok}` in a label. */
export const KEYS: Record<string, [string, number]> = { ok: ['Enter', 0], back: ['Esc', 1], e: ['E', 2], r: ['R', 3], t: ['T', 4], b: ['B', 4], o: ['O', 2], g: ['G', 3], f: ['F', 1], f2: ['F', 4], menu: ['Esc', 9], opt: ['O', 9], dash: ['Space', 0], wrath: ['Q', 1], turn: ['Q', 5], x: ['X', 6], strike: ['Left click', 2], cast: ['Right click', 3], prev: ['Q', 2], next: ['Tab', 3] };
/** What each button of a gamepad types on each screen, by place: 0 to 4, then the one that pauses. */
export function TYPES(mode: string): string[] {
  switch (mode) {
    case 'title': return ['Enter', '', '', '', '', 'o'];
    case 'camp': return ['Enter', ' ', '', 'r', '', 'Escape'];
    case 'tome': return ['', 'Escape', 'q', 'Tab', '', 'Escape'];
    case 'pause': return ['Enter', 'Escape', 'o', 'g', '', 'Escape'];
    case 'loot': return ['Enter', 'Escape', 'e', '', '', 'Escape'];
    case 'run': return ['Enter', 'Escape', '', 'r', '', 'Escape'];
    case 'bag': case 'tree': case 'way': return ['Enter', 'Escape', '', '', 't', 'Escape'];
    default: return ['Enter', 'Escape', '', '', '', 'Escape'];
  }
}

// Keyboards. The game goes by where a key is, so the same fingers work on every keyboard, and shows the letter that is printed there.
export type Board = 'auto' | 'qwerty' | 'azerty';
const SWAP: Record<string, string> = { Q: 'A', A: 'Q', W: 'Z', Z: 'W' }, FRENCH = /^(fr(?!-(ca|ch))|nl-be|wa|br)(-|$)/i;
/** `pick` is the choice in the options. `seen` is what each key was found to carry, by its place on an American keyboard. */
export const board = { pick: 'auto' as Board, seen: new Map<string, string>(), french: false };
/** What is printed on the key that carries `c` on an American keyboard. */
export const cap = (c: string): string => (!/^[A-Z]$/.test(c) || board.pick === 'qwerty' ? c : board.pick === 'azerty' ? SWAP[c] ?? c : board.seen.get(c) ?? (board.french ? SWAP[c] ?? c : c));
export const boardName = (): string => (cap('Q') === 'A' ? 'AZERTY' : cap('Y') === 'Z' ? 'QWERTZ' : 'QWERTY');
type Press = { key: string; code: string; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean };
/** Which key was pressed, named as on an American keyboard. A gamepad types without a place, so there the name is all there is. */
export const typed = (e: Press): string => ('+-='.includes(e.key) ? e.key : /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : /^(Digit|Numpad)\d$/.test(e.code) ? e.code.slice(-1) : e.key.toLowerCase());
/** Every key pressed says what is printed on it. One of the four that change places tells for all of them. */
export function learn(e: Press) {
  if (!/^Key[A-Z]$/.test(e.code) || !/^[a-z]$/i.test(e.key) || e.altKey || e.ctrlKey || e.metaKey) return; const at = e.code[3], c = e.key.toUpperCase(); board.seen.set(at, c); if (!SWAP[at]) return;
  if (c === SWAP[at]) for (const q in SWAP) board.seen.set(q, SWAP[q]); else if (c === at && 'QA'.includes(at)) for (const q of 'QAW') board.seen.set(q, q);
}
/** Ask the browser first. One that cannot tell leaves the language, until the first key is pressed. */
export async function findBoard() {
  board.french = FRENCH.test(navigator.language ?? ''); try { const m: Iterable<[string, string]> | undefined = await (navigator as any).keyboard?.getLayoutMap?.(); if (m) for (const [code, c] of m) if (/^Key[A-Z]$/.test(code) && /^[a-z]$/i.test(c)) board.seen.set(code[3], c.toUpperCase()); } catch { /* not allowed here */ }
}
