// The colours of the words in a stat line: numbers stand out, an element has its own colour, and what has to happen first ("3rd strike:") steps back. Used wherever the game says what something does.
/** What a word is about, its colour on the dark and its colour on the paper of the book. */
const WORDS: [RegExp, string, string][] = [
  [/^(burn(s|ing)?|fires?|flames?)$/i, '#f0862a', '#a03a0c'],
  [/^(chill(s|ed)?|freez(e|es|ing)|frozen|frost|ice)$/i, '#6fd0d8', '#175d74'],
  [/^(bleed(s|ing)?|blood)$/i, '#ef6a62', '#96142a'],
  [/^lightning$/i, '#8fa8ff', '#34439c'],
  [/^(spirits?|soldiers?|bod(y|ies)|cursed?)$/i, '#a9cf6a', '#33622e'],
  [/^(Judgments?|Wrath)$/, '#ffffff', '#1c0d06'],
];
/** A condition, up to its colon. */ const WHEN = ['#98a2ad', '#6a4a2f'];
const NUMBER = /^[+-]?\d[\d.]*([/-]\d[\d.]*)*[%sx]?$/;
/** Whether a word is a number, with whatever stands around it. */
export const number = (w: string) => NUMBER.test(w.replace(/[.,:;)]+$/, ''));
/** The lines of a text, broken by `wrap`, as words with their colours. `c` is the plain colour and `hi` the one of numbers. If both are the same, the text is of one colour throughout. */
export function inked(s: string, wrap: (s: string) => string[], c: string, hi: string, paper = false): [string, string][][] {
  return s.split('\n').flatMap(line => {
    let lead = line.split(' ').findIndex(w => w.endsWith(':')) + 1;
    return wrap(line).map(l => l.split(' ').map((w): [string, string] => {
      const when = lead-- > 0; if (c === hi) return [w, c];
      const bare = w.replace(/[.,:;)]+$/, ''), of = WORDS.find(([r]) => r.test(bare));
      return [w, of ? of[paper ? 2 : 1] : number(w) ? hi : when ? WHEN[+paper] : c];
    }));
  });
}
/** The same text for a screen reader: every line is a sentence. */
export const aloud = (s: string) => s.replace(/([^:.])\n/g, '$1. ').replaceAll('\n', ' ');
