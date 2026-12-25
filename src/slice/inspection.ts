// One old-fashioned item tooltip. The slot is its anchor, so it never
// chases the pointer, and a pending sale stays put until answered.
import { called, SLOTS, worthAsh } from '../sim/data.ts';
import { HOT, QC, six, TXT, WHY } from './chest.ts';
import type { View } from './view';
import type { Bag } from './bag.ts';

export interface Place { x: number; y: number; r: number }
const brass = '#bd9255', ink = '#080811';

export function inspect(B: Bag, at: Place, bottom: number) {
  const H = B.H, v = H.v, it = B.it, slot = SLOTS[B.look];
  const w = Math.min(H.W - 12, it ? 196 : 158), iw = w - 20;
  const title = it ? called(it) : slot.name;
  const name = H.wrap(title, iw, true);
  const c = it ? QC[it.q] : brass;
  const head = 10 + 12 * name.length;
  const lines = it ? B.facts(it, true, false) : [{ s: WHY[slot.id], c: TXT }];
  const body = head + (it ? 22 : 4);
  const compact = B.lines(lines, 0, body, iw, false) + (B.confirming ? 40 : 10) > bottom - 8;
  const h = B.lines(lines, 0, body, iw, false, compact) + (B.confirming ? 37 : 8);
  const gap = at.r + 9;
  const right = at.x + gap, left = at.x - gap - w;
  const x = right + w <= H.W - 5 ? right : left >= 5 ? left : Math.max(5, Math.min(H.W - w - 5, at.x - w / 2));
  const below = x < right && x > left;
  const target = below ? at.y + gap + h < bottom ? at.y + gap : at.y - gap - h : at.y - 21;
  const y = Math.max(4, Math.min(bottom - h, target));
  frame(v, x, y, w, h, head, c);
  name.forEach((s,i) => v.name(s, x+10, y+10+i*12, c));
  if (it) {
    const label = B.kind(it) + (B.look < six ? '   Equipped' : '');
    v.text(label, x + 10, y + head + 2, '#c3b9ae');
    H.put('ash', x + w - 23, y + head);
    v.text(String(worthAsh(it)), x+w-26, y+head+2, HOT, 2);
    v.rect(x+10,y+head+14,iw,1,c,.32);
  }
  B.lines(lines, x+10, y+body, iw, true, compact);
  if (B.confirming && it) {
    const small = H.dev === 'mouse';
    H.button('dismiss', small ? 'Cancel' : '{back}Cancel', x+8, y+h-28, 69, 20, false, false);
    H.button('burn', (small ? '' : '{b}') + `Sell for ${worthAsh(it)} ash`, x+81, y+h-28, w-89, 20, true, false);
  }
}

function frame(v: View, x: number, y: number, w: number, h: number, head: number, c: string) {
  v.rect(x + 2, y + 3, w + 1, h + 1, '#030209', .75);
  v.rect(x, y, w, h, ink);
  v.rect(x+1,y+1,w-2,h-2,c,.62);
  v.rect(x+2,y+2,w-4,h-4,ink);
  v.rect(x+3,y+3,w-6,h-6,'#1b192a',.6);
  v.rect(x+3,y+3,w-6,head-3,c,.065);
  for (const X of [x+1,x+w-4]) for (const Y of [y+1,y+h-4]) v.rect(X,Y,3,3,c);
}

export function statTip(B: Bag, i: number, center: number, bottom: number) {
  const H = B.H, v = H.v, width = 168;
  const x = Math.max(5, Math.min(H.W-width-5, center-width/2));
  const effect = B.hero.details[i], h = H.wrap(effect,width-20).length * 11 + 35;
  const y = bottom-h;
  frame(v,x,y,width,h,22,brass);
  v.name(B.hero.rows[i].label,x+10,y+9,HOT);
  H.para(effect,x+10,y+26,width-20,TXT,HOT);
}
