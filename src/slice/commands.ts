import { display, ROWS, snapped, type Row } from './tuning.ts';

// The prompt and inline editors both accept a displayed value, e.g. 85%.
// In the prompt, a unitless number is the underlying simulation value.
export const normalize = (s: string) => s.trim().toLowerCase().replace(/[\s._-]+/g, '');

export function findRow(name: string) {
  const key = normalize(name);
  return [...ROWS.values()].find(r => normalize(r.id) === key || normalize(r.label) === key);
}

export function parseValue(r: Row, text: string, inline = false) {
  const value = text.trim();
  if (r.choices) {
    const index = r.choices.findIndex(c => normalize(c) === normalize(value));
    if (index >= 0) return index;
  }
  const match = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(%|deg|EV|s|\/s)?$/i.exec(value);
  if (!match || (match[2] && match[2].toLowerCase() !== r.unit.trim().toLowerCase())) return;
  const n = Number(match[1]) / (r.unit === '%' && (inline || match[2]) ? 100 : 1);
  if (n < r.min || n > r.max || (r.choices && !Number.isInteger(n))) return;
  return snapped(r, n);
}

export function limits(r: Row) {
  return r.choices?.join(' / ') ?? display(r, r.min) + ' .. ' + display(r, r.max);
}

// Accept short identifiers, the human-facing name or a qualified setting.
// Use the longest exact match so "key warmth" never writes to "key".
export function assignment(line: string) {
  const words = line.trim().replace(/^set\s+/i, '').split(/[\s=]+/);
  for (let i = Math.min(4, words.length); i > 0; i--) {
    const r = findRow(words.slice(0, i).join(' '));
    if (r) return { r, value: words.slice(i).join(' ') };
  }
}
