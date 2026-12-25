// The camp chest. A hover inspects, one click swaps. The pointer never owns
// selection just because the tray has moved underneath it.
import { SLOTS, wearOf, worthAsh, type Item } from '../sim/data.ts';
import { COLS, ROWS, WARDS } from './bagmap.ts';
import { Chest, DIM, filters, HOT, orders, QC, six, TXT, type Line } from './chest.ts';
import { inspect } from './inspection.ts';
import { cap } from './pads.ts';
import type { Hud } from './hud';
export { Store, QC, markC } from './chest.ts';
type RGB = [number, number, number];
const gold = '#eabd60', dark = '#09070f';
const ghosts = ['g_sword', 'g_book', 'g_helm', 'g_mail', 'g_boots', 'chalice'];
const ink = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;

export class Bag extends Chest {
  H: Hud;
  private at = new WeakMap<Item, [number, number]>();
  private menu: 'filter' | 'sort' | null = null;
  private counts: number[] = [];
  private choice = 0;
  private was = 0;
  private seen: Item | null = null;
  private since = 0;
  constructor(H: Hud) { super(); this.H = H; }

  override enter() { super.enter(); this.menu = null; this.seen = null; this.at = new WeakMap(); }
  override browse(which: 'filter' | 'sort' | 'page', d = 1) {
    this.menu = null;
    super.browse(which, d);
    this.at = new WeakMap();
  }
  get choosing() { return !!this.menu; }
  private get options() { return this.menu === 'filter' ? filters : orders; }
  private get active() { return this.menu === 'filter' ? this.filter : this.order; }
  closeMenu() { this.menu = null; this.cancel(); }

  /** Navigation stays in the inventory. Only use and sale reach the save code. */
  navigate(id: string) {
    if (id === 'filter' || id === 'sort') {
      this.menu = this.menu === id ? null : id;
      this.choice = this.active;
      if (this.menu === 'filter') {
        this.counts = filters.map(() => 0);
        this.counts[0] = this.items.length;
        for (const item of this.items) {
          const slot = wearOf(item);
          this.counts[1 + SLOTS.findIndex(s => s.id === slot)]++;
        }
      }
    } else if (id.startsWith('choice') && this.menu) {
      this.browse(this.menu, +id.slice(6) - this.active);
    } else if (id === 'clearFilter') {
      this.browse('filter', -this.filter);
    } else if (id === 'page-' || id === 'page+') this.browse('page', id === 'page-' ? -1 : 1);
    else if (id === 'dismiss') this.closeMenu();
    else return false;
    return true;
  }
  describe() {
    if (this.menu === 'filter') return `${this.options[this.choice]}, ${this.counts[this.choice]} stored.`;
    if (this.menu) return this.options[this.choice];
    return `${this.filterName}, ${this.orderName}. Page ${this.page + 1} of ${this.pages}. ${this.tell()}`;
  }
  key(k: string) {
    const dx = k === 'arrowright' || k === 'd' ? 1 : k === 'arrowleft' || k === 'a' ? -1 : 0;
    const dy = k === 'arrowdown' || k === 's' ? 1 : k === 'arrowup' || k === 'w' ? -1 : 0;
    const ok = k === 'enter' || k === ' ';
    if (this.confirming) {
      if (k === 'b' || k === 't') return 'burn';
      if (k === 'escape' || dx || dy) this.cancel();
      return '';
    }
    if (this.menu) {
      if (dx || dy) this.choice = (this.choice + dx + dy + this.options.length) % this.options.length;
      else if (ok) return 'choice' + this.choice;
      else if (k === 'escape') this.closeMenu();
      else if (k === 'q' || k === 'f') return k === 'q' ? 'sort' : 'filter';
      return '';
    }
    if (dx || dy) this.move(dx, dy);
    if (k === 'home' || k === 'end') this.browse('page', k === 'home' ? -this.pages : this.pages);
    if (ok) return 'use';
    if ((k === 'b' || k === 't') && this.it) return 'burn';
    return ({ f: 'filter', q: 'sort', pageup: 'page-', pagedown: 'page+', e: 'way', r: 'again', escape: 'back' } as Record<string, string>)[k] ?? '';
  }
  pointer(id: string, button: number) {
    if (this.confirming) return button === 0 && id === 'burn' ? 'burn' : 'dismiss';
    if (this.menu && !id.startsWith('choice') && id !== 'filter' && id !== 'sort') return 'dismiss';
    if (button === 2 && id.startsWith('place')) {
      this.hover(id);
      return this.it ? 'burn' : '';
    }
    return button === 0 && id !== 'burn' ? id : '';
  }
  hover(id: string) {
    if (this.menu && id.startsWith('choice')) this.choice = +id.slice(6);
    if (!this.confirming && !this.menu && id.startsWith('place')) this.look = +id.slice(5);
  }
  /** An item's picture with a line of its quality round it, where the page draws in finer pixels. */
  icon(it: Item, x: number, y: number, pic = 'J_') { const { v } = this.H, n = this.H.fx(pic + it.id), r = pic === 'J_' ? 16 : 12; if (it.q) v.line(n, x - r, y - r, y, ink(QC[it.q])); v.spr(n, x - r, y - r); }
  /** Reward descriptions are measured before painting so every equip
   * button can sit on the same baseline without hiding the final line. */
  lines(lines: Line[], x: number, y: number, w: number, on = true, compact = false) {
    const { H } = this, v = H.v, step = compact ? 10 : 11;
    for (const l of lines) {
      y += compact ? Math.min(l.gap ?? 0, 2) : l.gap ?? 0;
      const indent = l.k ? 10 : 0, width = w - indent;
      const rows = H.wrap(l.s, width);
      if (on) {
        if (l.k) H.put('mark_' + l.k, x - 1, y);
        H.para(l.s, x + indent, y, width, l.c, l.hi, step);
      }
      y += rows.length * step;
      if (l.b) {
        const offset = v.textW(rows[rows.length - 1]) + 7;
        const fits = offset + v.textW(l.b[0]) <= width;
        if (!fits) y += step;
        if (on) v.text(l.b[0], x + indent + (fits ? offset : 0), y - step, l.b[1]);
      }
    }
    return y;
  }

  draw(ash = 0) {
    const { H } = this, { v, W } = H;
    const stack = W < 440, gap = W < 530 ? 7 : 12;
    const width = Math.min(stack ? 340 : 570, W - (W < 510 ? 12 : 32));
    const left = stack ? width : Math.min(232, Math.floor(width * .414));
    // Reserve room for the longest comparison before adding the title and rule.
    const extra = H.H - 36 - (stack ? 432 + gap : 221);
    const heading = extra >= 40 ? 36 : extra >= 26 ? 22 : 0;
    const space = H.H - heading - 40;
    const height = stack ? Math.min(238, Math.floor((space - gap) / 2)) : Math.min(254, space);
    const card = stack ? Math.min(248, space - height - gap) : height;
    const x = (W - width) >> 1;
    const start = Math.max(4, Math.floor((H.H - 36 - height - (stack ? gap + card : 0) - heading) / 2));
    const k = Math.max(0, 1 - H.in / .28);
    const y = start + heading + Math.round(8 * k ** 3);
    H.dim(.84 * Math.min(1, H.in / .2));
    if (heading === 22) v.big('INVENTORY', W >> 1, start);
    if (heading === 36) H.head('INVENTORY', start);
    if (H.in < .035) return;

    const it = this.it;
    if (this.seen !== it) { this.seen = it; this.since = v.t; }
    if (it && v.t - this.since > .5) this.fresh.delete(it);
    this.shelf(x, y, left, height, ash);
    const X = stack ? x : x + left + gap, Y = stack ? y + height + gap : y;
    const w = stack ? width : width - left - gap;
    inspect(this, X, Y, w, card);
    if (it && !this.menu) this.actions(it, X + 11, Y + card - 30, w - 22);
  }

  private shelf(x: number, y: number, w: number, h: number, ash: number) {
    const { H } = this, { v } = H, { per } = v.R;
    const low = h < 228, inset = low ? 8 : 11;
    const cell = (w - inset * 2) / COLS, mid = (i: number) => x + inset + (i % COLS + .5) * cell;
    const head = y + (low ? 13 : 16), row = head + (low ? 22 : 26);
    const labels = cell >= v.textW('Weapon') + 1 && (h >= 222 || per > 1.2), band = row + (labels ? 29 : 19);
    const grid = band + (low ? 22 : 26), base = y + h - (low ? 26 : 31), dy = (base - grid) / ROWS;
    const X = x + inset + 3, right = x + w - inset - 3;
    const items = this.tray, it = this.it;
    const mine = it ? SLOTS.findIndex(s => s.id === wearOf(it)) : this.look;
    H.frame(x, y, w, h, undefined, undefined, '#1b1015');
    v.name('Equipped', X + 2, head, gold);
    v.text(ash + ' ash', right - 16, head, TXT, 2);
    H.put('ash', right - 13, head - 2);

    v.rect(x + 5, band - 2, w - 10, grid - band, dark, .7);
    v.rect(x + 7, band - 3, w - 14, 1, '#65452e');
    const cy = Math.round((band + grid) / 2) - 5;
    v.name('Chest', X, cy, gold);
    v.text(String(this.results.length), X + v.nameW('Chest') + 6, cy, TXT);
    const buttons = H.make === 'sony' ? ['R1', 'L2'] : H.make === 'nintendo' ? ['R', 'ZL'] : ['RB', 'LT'];
    const control = (id: 'filter' | 'sort', label: string, end: number, size: number, key: string) => {
      const o = H.btn(id, end - size, cy - 6, size, 19);
      const hint = H.dev === 'mouse' ? '' : '{' + (H.dev === 'keys' ? cap(key) : buttons[id === 'filter' ? 0 : 1]) + '}';
      const text = H.richW(hint + label) + 10 <= size ? hint + label : label;
      if (o) v.rect(end - size, cy - 5, size, 17, '#493123', .6);
      H.rich(text, end - 10, cy, o ? HOT : TXT, 2);
      for (let i = 0; i < 3; i++) v.rect(end - 6 + i, cy + 2 + i, 5 - i * 2, 1, o ? HOT : gold);
    };
    const btn = Math.min(69, Math.floor((w - inset * 2 - 51 - v.textW(String(this.results.length))) / 2));
    control('filter', this.filterName, right - btn - 3, btn, 'F');
    v.rect(right - btn - 2, cy - 2, 1, 11, '#65452e');
    control('sort', this.orderName, right, btn, 'Q');

    const foot = base + (low ? 9 : 12);
    const empty = !!this.filter && !items.length;
    if (this.menu) {
      const rowH = Math.min(22, Math.floor((base - grid) / this.options.length));
      const selected = this.active;
      this.options.forEach((s, i) => {
        const Y = grid + i * rowH;
        const ty = Y + Math.floor((rowH - 7) / 2);
        H.btn('choice' + i, X, Y, right - X, rowH);
        v.rect(X, Y, right - X, rowH - 1, i === this.choice ? '#573421' : dark, .85);
        const count = this.menu === 'filter' ? this.counts[i] : undefined;
        const color = i === this.choice ? HOT : count === 0 ? DIM : TXT;
        if (selected === i) H.put('mark_relic', X + 5, ty);
        v.text(s, X + 20, ty, color);
        if (count !== undefined) v.text(String(count), right - 10, ty, color, 2);
      });
      const title = this.menu === 'filter' ? 'Filter by slot' : 'Sort by';
      H.rich(H.dev === 'mouse' ? title : H.dev === 'pad' ? '{ok}Choose' : '{Space}Choose', X + 7, foot, TXT);
      H.rich('{back}Cancel', right - 7, foot, H.btn('dismiss', right - 67, foot - 6, 60, 18) ? HOT : DIM, 2);
    } else if (empty) {
      const middle = Math.floor((base + grid) / 2);
      v.text(`No ${this.filterName.toLowerCase()} in the chest.`, x + w / 2, middle - 17, TXT, 1);
      H.button('clearFilter', 'Show all items', Math.round(x + w / 2) - 55, middle, 110);
    } else {
      v.text(`Page ${this.page + 1} / ${this.pages}`, x + w / 2, foot, this.pages > 1 ? TXT : DIM, 1);
      for (const d of [-1, 1]) {
        const px = x + w / 2 + d * Math.round(w * .32);
        const enabled = this.page + d >= 0 && this.page + d < this.pages;
        const hot = enabled && H.btn(d < 0 ? 'page-' : 'page+', px - 20, foot - 6, 40, 18);
        for (let j = -4; j <= 4; j++) v.rect(px + d * (2 - Math.abs(j)), foot + j + 3, 2, 1, hot ? HOT : enabled ? gold : '#675044');
      }
    }
    const spots: [number, number][] = [];
    for (let i = 0; i < (this.menu || empty ? six : six + COLS * ROWS); i++) {
      const X = mid(i), Y = i < six ? row : grid + (Math.floor((i - six) / COLS) + .5) * dy;
      const a = i < six ? this.worn.get(SLOTS[i].id) : items[i - six];
      const size = i < six ? 25 : dy;
      if (a || i < six) H.btn('place' + i, X - cell / 2, Y - size / 2, Math.ceil(cell), Math.ceil(size));
      if (i < six && labels) v.text(SLOTS[i].name, X, Y + 14, i === mine ? HOT : DIM, 1);
      spots.push([Math.round(X * per), Math.round(Y * per)]);
    }
    H.sharp.push(() => this.drawSlots(spots, items, Math.floor(cell * per), Math.floor(dy * per), mine));
  }

  /** Reuse the gilded, velvet-lined arch from the existing cabinet. The
   * drawers below it can now change pitch independently of the carving. */
  private drawSlots(spots: [number, number][], items: Item[], dx: number, dy: number, mine: number) {
    const { H } = this, v = H.v, M = WARDS[v.R.per > 1.8 ? 0 : 1];
    const f = v.a.frames[H.fx(M.n)], [nx, ny] = M.worn[0];
    const aw = M.arch + 3, ah = Math.floor(M.u * 19), r = M.pic === 'J_' ? 16 : 12;
    const w = Math.floor((dx - 4) / 2), h = Math.floor((dy - 4) / 2);
    const dt = Math.max(0, Math.min(.05, v.t - this.was)), ease = 1 - Math.exp(-dt * 20);
    this.was = v.t;
    const moving: (() => void)[] = [];
    const next = new WeakMap<Item, [number, number]>();
    const rival = this.it && this.rival(this.it);
    spots.forEach(([x, y], i) => {
      const on = this.look === i, worn = i < six;
      const item = worn ? this.worn.get(SLOTS[i].id) : items[i - six];
      const color = this.confirming ? '#ff8264' : HOT;
      if (worn) {
        v.R.push(x - aw, y - ah, aw * 2, ah + Math.round(17 * M.u), f[0] + nx - aw, f[1] + ny - ah - 2);
        if (!item) {
          const n = H.fx(M.pic + ghosts[i]);
          v.line(n, x - r, y - r, y, [.48, .2, .26]);
          v.spr(n, x - r, y - r, 0, y, 1, 4, .14, .045, .078);
        }
        if (on || i === mine || item && item === rival) this.corners(x, y, aw + 1, ah + 1, on ? color : item === rival ? '#ff8264' : gold);
      } else {
        const c = item ? QC[item.q] : '#574039';
        v.rect(x - w, y - h, w * 2, h * 2, dark);
        v.rect(x - w + 1, y - h + 1, w * 2 - 2, h * 2 - 2, c, on ? .23 : item ? .094 : .06);
        v.rect(x - w + 1, y - h + 1, w * 2 - 2, 3, dark, .68);
        v.rect(x - w, y + h - 1, w * 2, 1, c, item ? .8 : .58);
        v.rect(x + w - 1, y - h + 1, 1, h * 2 - 2, c, .29);
        if (on) this.corners(x, y, w, h, color);
      }
      if (!item) return;
      const [a, b] = this.at.get(item) ?? [x, y];
      const move = Math.hypot(a - x, b - y) > 1.4;
      const pos: [number, number] = move ? [a + (x - a) * ease, b + (y - b) * ease] : [x, y];
      next.set(item, pos);
      moving.push(() => {
        this.icon(item, Math.round(pos[0]), Math.round(pos[1]), M.pic);
        if (!move && this.fresh.has(item)) H.put('mark_relic', x + w - 9, y - h + 2);
      });
    });
    this.at = next;
    for (const put of moving) put();
  }

  private corners(x: number, y: number, w: number, h: number, c: string) {
    const v = this.H.v;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const X = x + a * w, Y = y + b * h;
      v.rect(X - (a > 0 ? 9 : 0), Y - (b > 0 ? 2 : 0), 9, 2, c);
      v.rect(X - (a > 0 ? 2 : 0), Y - (b > 0 ? 9 : 0), 2, 9, c);
    }
  }

  private actions(it: Item, x: number, y: number, w: number) {
    const H = this.H, v = H.v, price = worthAsh(it);
    v.rect(x, y - 3, w, 1, '#674833');
    if (this.confirming) {
      const half = Math.floor((w - 5) / 2);
      H.button('dismiss', '{back}Cancel', x, y, half, 20);
      H.button('burn', `{b}Sell for ${price} ash`, x + half + 5, y, half, 20, true, false);
      return;
    }
    const verb = this.look < six ? 'Unequip' : 'Equip';
    const sell = `Sell for ${price} ash`;
    if (H.dev === 'mouse') {
      // Draw the two mouse buttons at native pixel scale.
      for (const [label, right] of [[verb, false], [sell, true]] as const) {
        const mx = right ? x + w - v.textW(label) - 15 : x + 3;
        v.rect(mx + 1, y + 3, 7, 13, DIM);
        v.rect(mx, y + 4, 9, 11, DIM);
        v.rect(mx + 1, y + 4, 7, 11, dark);
        v.rect(mx + (right ? 5 : 1), y + 4, 3, 5, HOT);
        v.text(label, mx + 15, y + 6, TXT);
      }
    } else {
      H.rich(H.dev === 'pad' ? '{ok}' + verb : '{Space}' + verb, x + 2, y + 6, TXT);
      H.rich('{b}' + sell, x + w - 2, y + 6, TXT, 2);
    }
  }
}
