// One item, anchored beside its square. The same slip holds the sell
// confirmation, so the button can't follow the pointer to a different item.
import { called, worthAsh } from '../sim/data.ts';
import { HOT, QC } from './chest.ts';
import { carve } from './miniatures.ts';
import type { Bag } from './bag.ts';

export interface Place { x: number; y: number }
const rightClick = carve([
  '..ckvv.',
  '.cbkvwk',
  'cbakvvv',
  'cbakuuv',
  'ckkkkkc',
  'cbaaaac',
  'cbaaaac',
  '.caaac.',
  '..ccc..',
]);

export function inspect(B: Bag, at: Place) {
  const H = B.H, v = H.v, it = B.it;
  if (!it) return;
  const price = worthAsh(it), sell = B.confirming;
  const lines = B.facts(it, true, false);
  const title = called(it), c = QC[it.q];
  const w = sell ? 184 : 166, iw = w - 16;
  let name = H.wrap(title, iw, true);
  // Keep the suffix together when the name runs over the edge.
  const suffix = title.lastIndexOf(' of ');
  if (name.length > 1 && suffix > 0) {
    const split = H.wrap(title.slice(0, suffix) + '\n' + title.slice(suffix+1), iw, true);
    if (split.length <= name.length) name = split;
  }
  const head = 8 + name.length * 11;
  const body = head + 16, foot = sell ? 31 : 5;
  const compact = B.lines(lines, 0, body, iw, false) + foot > H.H - 37;
  const h = B.lines(lines, 0, body, iw, false, compact) + foot;
  const right = at.x + 18, left = at.x - 18 - w;
  const x = right + w <= H.W - 3 ? right : left >= 3 ? left : (H.W - w) >> 1;
  const target = x === right || x === left ? at.y - 17 :
    at.y * 2 < H.H - 30 ? at.y + 18 : at.y - 18 - h;
  const y = Math.max(3, Math.min(H.H - 34 - h, target));

  v.rect(x+2, y+3, w, h, '#060409', .68);
  v.rect(x, y, w, h, '#06050a');
  v.rect(x+1, y+1, w-2, h-2, c, .62);
  v.rect(x+2, y+2, w-4, h-4, '#100d15');
  name.forEach((s,i) => v.name(s, x+8, y+7+i*11, c));
  v.text(B.kind(it), x+8, y+head, '#b8afaa');
  if (!sell) {
    const value = price + ' ash';
    if (H.dev === 'mouse') rightClick.draw(v, x+w-16-v.textW(value), y+head+3);
    H.rich((H.dev === 'mouse' ? '' : '{b}') + value, x+w-8, y+head, HOT, 2);
  }
  v.rect(x+8, y+head+11, iw, 1, '#4d3940');
  B.lines(lines, x+8, y+body, iw, true, compact);
  if (sell) {
    const mouse = H.dev === 'mouse';
    H.button('dismiss', mouse ? 'Cancel' : '{back}Cancel', x+7, y+h-27, 66, 20, false, false);
    H.button('burn', (mouse ? '' : '{b}') + 'Sell for ' + price + ' ash', x+76, y+h-27, w-83, 20, true, false);
  }
}
