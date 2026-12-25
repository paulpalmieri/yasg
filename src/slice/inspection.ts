// Fixed item inspection pane. Show the two items in reading order, align
// comparable rolls, then keep the rules and charms under their own names.
import { called, charmed, FIRST, mainOf, PIECE, plain, QUALITY, SLOTS, wearOf, type Item } from '../sim/data.ts';
import { compare, DIM, DOWN, HOT, markC, QC, short, six, TXT, UP, WHY } from './chest.ts';
import type { Bag } from './bag.ts';
import { FRAMES } from './sizes.ts';

const brass = '#deb072', rule = '#694930', ink = '#090811';
export function inspect(B: Bag, x: number, y: number, w: number, h: number) {
  const H = B.H, v = H.v, it = B.it;
  const pad = w < 260 ? 10 : 13, X = x + pad, iw = w - 2 * pad, right = X + iw;
  H.frame(x, y, w, h);
  if (!it) {
    const slot = SLOTS[B.look];
    const center = x + w / 2;
    const c = v.a.chars.coffer.open;
    const foot = y + Math.round(h * .42);
    v.spr(c.f[0][c.n - 1], center, foot - 7, 0, foot, 1, 3);
    v.name(slot ? slot.name + ' slot' : 'Chest', center, foot + 9, HOT, 1);
    v.text(slot ? WHY[slot.id] : 'Keep the items you earn on each run.', center, foot + 23, TXT, 1);
    v.rect(X, foot + 39, iw, 1, rule);
    const tips = ['Kill your first elite', 'Reach the Abbot', 'Defeat the Abbot'];
    v.name('Earn chests', X, foot + 51, brass);
    tips.forEach((s, i) => {
      H.put('mark_haul', X, foot + 66 + i * 15);
      v.text(s, X + 17, foot + 68 + i * 15, TXT);
    });
    return;
  }
  const on = B.look < six, worn = on ? undefined : B.worn.get(wearOf(it));
  const other = B.rival(it), gap = 14;
  const col = worn ? Math.floor((iw - gap) / 2) : iw;
  const second = right - col, mid = Math.floor(x + w / 2);
  const items = worn ? [it, worn] : [it];
  const rows = compare(it, worn);
  const compact = !!worn && (h < 244 || iw < 248);
  const titleY = y + (compact ? 11 : 14);
  const headings = items.map((item, i) => {
    const tx = i ? second : X;
    let offset = H.size() + 6;
    const name = called(item);
    const bold = !compact && H.wrap(name, col - offset, true).length <= 2;
    if (compact && H.wrap(name, col - offset).length > 2) offset = 0;
    const lines = H.wrap(name, col - offset, bold);
    return { item, tx, offset, lines, bold };
  });
  const titleH = Math.max(H.size(), ...headings.map(t => 12 + t.lines.length * (t.bold ? 12 : 10)));
  const edge = titleY + titleH + (compact ? 2 : 5);
  if (worn) v.rect(mid, titleY - 1, 1, titleH, '#433440');
  for (const { item, tx, offset, lines, bold } of headings) {
    const label = item === worn || on ? 'Equipped' : 'Chest';
    if (offset) H.slot(FRAMES[item.q], item.id, tx, titleY + Math.floor((titleH - H.size()) / 2));
    const text = worn && item === it ? QUALITY[item.q] : label + '  /  ' + (worn ? QUALITY[item.q] : B.kind(item));
    v.text(v.textW(text) <= col - offset ? text : item === it ? QUALITY[item.q] : label, tx + offset, titleY, item === worn ? DIM : brass);
    lines.forEach((s, i) => {
      if (bold) v.name(s, tx + offset, titleY + 13 + 12 * i, QC[item.q]);
      else v.text(s, tx + offset, titleY + 12 + 10 * i, QC[item.q]);
    });
  }
  const effects = items.map(item => {
    const p = PIECE.get(item.id);
    const lines: [string, string][] = [];
    if (!p) lines.push([mainOf(item), TXT]);
    if (p?.rule) lines.push([worn && short[item.id] || p.rule, TXT]);
    if (item.c) lines.push([charmed(item.c), '#ffcd75']);
    if (p?.set) {
      const n = B.watch(item);
      lines.push([`First Watch  ${n}/3`, QC[1]]);
      lines.push([worn ? `2  Perfect dash +${FIRST.ward} shield` : `2  Perfect dash grants ${FIRST.ward} shield.`, n >= 2 ? TXT : DIM]);
      lines.push([worn ? `3  Shielded +${FIRST.edge}% dmg` : `3  Deal ${FIRST.edge}% more damage while shielded.`, n >= 3 ? TXT : DIM]);
    }
    return lines;
  });
  const warnings: string[] = [];
  if (other) {
    const message = 'Only one Legendary. Removes ' + plain(other) + '.';
    warnings.push(v.textW(message) <= iw ? message : 'Replaces ' + plain(other) + '.');
  }
  if (worn && PIECE.get(worn.id)?.set && !PIECE.get(it.id)?.set) {
    const n = B.watch(worn);
    if (n > 1) warnings.push(`Lose the ${n}-piece First Watch bonus.`);
  }
  const warning = warnings.flatMap(s => H.wrap(s, iw));
  const end = y + h - (compact ? 36 : 38) - (warning.length ? warning.length * 10 + 3 : 0);
  const count = (lines: [string, string][]) => lines.reduce((n, [s]) => n + H.wrap(s, col).length, 0);
  const need = Math.max(...effects.map(lines => count(lines) * 11 + Math.max(0, lines.length - 1) * 4));
  const tight = edge + 29 + rows.length * 13 + need > end;
  // Reserve at least one full glyph and its shadow per line of effects.
  // A swap can both break a set and displace another Legendary.
  const room = end - edge - 10 - Math.max(...effects.map(count)) * 9;
  const pitch = tight ? Math.max(9, Math.min(10, Math.floor(room / (rows.length + 1)))) : 13;
  let top = edge;
  v.rect(X, top, iw, 1, rule);
  if (rows.length) {
    const a = worn ? right - Math.round(iw * .36) : right - 4, b = right - Math.round(iw * .16);
    const label = top + (tight ? 4 : 7);
    v.text('Bonuses', X + 3, label, brass);
    if (worn) {
      v.text('Chest', a, label, brass, 2);
      v.text('Equipped', b, label, brass, 2);
      v.text('Change', right - 2, label, brass, 2);
    }
    top = label + pitch;
    rows.forEach(({ key, label, unit, value, old }, i) => {
      const delta = value - old;
      if (!(i % 2)) v.rect(X, top - 2, iw, pitch, ink, .53);
      v.text(label, X + 3, top, key.startsWith('k_') && (i || !it.v) ? markC(key) : TXT);
      v.text(value ? (worn ? '' : '+') + value + unit : '-', a, top, TXT, 2);
      if (worn) {
        v.text(old ? old + unit : '-', b, top, DIM, 2);
        v.text(delta ? (delta > 0 ? '+' : '') + delta + unit : '=', right - 2, top, delta > 0 ? UP : delta < 0 ? DOWN : DIM, 2);
      }
      top += pitch;
    });
    top += tight ? 1 : 4;
    v.rect(X, top, iw, 1, '#4b3941');
  }
  top += tight ? 5 : 8;
  if (worn && need) v.rect(mid, top, 1, Math.min(need, end - top), '#433440');
  effects.forEach((lines, i) => {
    let line = top;
    const ty = i ? second : X, n = count(lines);
    const step = Math.min(12, Math.max(9, Math.floor((end - top - Math.max(0, lines.length - 1) * 2) / Math.max(1, n))));
    const space = Math.max(0, Math.min(5, Math.floor((end - top - step * n) / Math.max(1, lines.length - 1))));
    for (const [s, c] of lines) line = H.para(s, ty, line, col, c, c === DIM ? DIM : HOT, step) + space;
  });
  warning.forEach((s, i) => v.text(s, X, end + 4 + i * 10, DOWN));
}
