// The camp chest. A hover inspects, one click swaps. The pointer never owns
// selection just because the tray has moved underneath it.
import { SLOTS, wearOf, type Item, type Lit } from '../sim/data.ts';
import { COLS, ROWS } from './bagmap.ts';
import { Chest, DIM, equipment, filters, HOT, orders, QC, six, TXT, type Line } from './chest.ts';
import { inspect, statTip, type Place } from './inspection.ts';
import { character, sheet } from './character.ts';
import { effigy } from './effigy.ts';
import type { Sim } from '../sim/sim.ts';
import type { Walk } from '../sim/ways.ts';
import { cap } from './pads.ts';
import type { Hud } from './hud';
export { Store, QC, markC } from './chest.ts';
type RGB = [number, number, number];
const gold = '#eabd60', dark = '#09070f';
const ghosts = ['g_sword', 'g_book', 'g_helm', 'g_mail', 'g_boots', 'chalice'];
const ink = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;

export class Bag extends Chest {
  H: Hud;
  private hovering = -1;
  private stacked = false;
  private stats?: ReturnType<typeof character>;
  private measured = -1;
  private talents: Lit = {};
  private walk: Walk | null = null;
  private tier = 0;
  private tuning?: Sim['tuning'];
  private flashed: Item | null = null;
  private menu: 'filter' | 'sort' | null = null;
  private counts: number[] = [];
  private choice = 0;
  private flashAt = 0;
  private seen: Item | null = null;
  private since = 0;
  constructor(H: Hud) { super(); this.H = H; }

  override enter(talents: Lit = {}, walk: Walk | null = null, tier = 0, tuning?: Sim['tuning']) {
    super.enter();
    this.menu = null;
    this.seen = this.flashed = null;
    this.hovering = this.measured = -1;
    this.talents = talents;
    this.walk = walk;
    this.tier = tier;
    this.tuning = tuning;
  }
  get hero() {
    if (!this.stats || this.measured !== this.revision) {
      this.stats = character(this.kit, this.talents, this.walk, this.tier, this.tuning);
      this.measured = this.revision;
    }
    return this.stats;
  }
  override use() {
    if (this.look < six && !this.it) {
      const filter = this.look + 1;
      this.browse('filter', filter === this.filter ? -filter : filter - this.filter);
      return false;
    }
    this.hovering = -1;
    if (!super.use()) return false;
    this.flashed = this.it;
    this.flashAt = this.H?.v.t ?? 0;
    return true;
  }
  override burn() {
    const ash = super.burn();
    if (ash) this.hovering = -1;
    return ash;
  }
  override browse(which: 'filter' | 'sort' | 'page', d = 1) {
    this.menu = null;
    super.browse(which, d);
    this.hovering = -1;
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
    this.hovering = -1;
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
    if (dx || dy) this.move(dx, dy, this.stacked);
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
    this.hovering = -1;
    if (!this.confirming && !this.menu && id.startsWith('place')) this.hovering = this.look = +id.slice(5);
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
    const stack = this.stacked = W < 440, columns = stack ? 2 : 4;
    const extra = H.H - (stack ? 495 : 270);
    const heading = extra >= 40 ? 36 : extra >= 24 ? 22 : 0;
    const w = Math.min(stack ? 310 : 524, W - 16);
    const h = Math.min(stack ? 504 : 276, H.H - 44 - heading);
    const x = (W-w) >> 1;
    const start = Math.max(4, Math.floor((H.H - 36 - h - heading) / 2));
    const y = start + heading + Math.round(6 * Math.max(0, 1 - H.in / .23) ** 3);
    const stats = stack ? 73 : h > 235 ? 51 : 43;
    const body = Math.floor((h - stats) / (stack ? 2 : 1));
    const left = stack ? w : Math.floor(w * .454);
    const X = stack ? x : x + left, Y = stack ? y + body : y;
    const width = stack ? w : w - left;

    H.dim(.81 * Math.min(1, H.in / .2));
    if (heading === 22) v.big('INVENTORY', W >> 1, start);
    if (heading === 36) H.head('INVENTORY', start);
    if (H.in < .035) return;

    H.frame(x,y,w,h);
    v.rect(x+5,y+5,left-(stack ? 10 : 6),body-6,'#0e0912',.61);
    if (stack) this.rule(x+6,Y,w-12);
    else {
      v.rect(X-2,y+5,4,body-5,dark);
      v.rect(X-1,y+5,1,body-5,'#805534');
      v.rect(X,y+5,1,body-5,'#422a25');
      for (const cy of [y+13,y+body-10]) H.put('mark_relic',X-4,cy-4);
    }
    const foot = y + h - stats;
    v.rect(x+5,foot+1,w-10,stats-6,'#0c0910',.7);
    this.rule(x+6,foot,w-12);
    const stat = sheet(H,this.hero.rows,x+10,foot+4,w-20,stats-12,columns);

    // Keep a tooltip only while its square owns the pointer. Neither the
    // blank page nor an item that slid under a resting mouse is inspected.
    const places: Place[] = [];
    const it = this.it;
    const over = v.R.over;
    const selected = !this.menu && (this.confirming || H.dev !== 'mouse' ||
      (this.hovering === this.look && over[0] >= 0 && over[1] >= 0));
    const mine = selected ? it ? SLOTS.findIndex(s => s.id === wearOf(it)) : this.look : -1;
    const center = x + (left >> 1);
    const size = Math.min(192, body-34, Math.floor((left - 89) * 1.65));
    effigy(v, center, y+10, size, this.worn, SLOTS[mine]?.id);
    const r = Math.min(21, Math.floor((body-60)/6), Math.floor(left / 10));
    const title = this.hero.name, nameY = y + body - 19, end = Math.round(v.nameW(title)/2) + 10;
    v.name(title, center, nameY, gold, 1);
    if (end + 17 < left/2 - r - 33) for (const d of [-1,1]) {
      const px = center + end*d;
      v.rect(px - (d < 0 ? 13 : 0), nameY+4, 13, 1, '#7b5034');
      v.rect(px-1,nameY+3,3,3,gold);
    }
    for (let row = 0; row < 3; row++) for (let col = 0; col < 2; col++) {
      const i = equipment[row][col], slot = SLOTS[i];
      const px = x + (col ? left - r - 14 : r + 14);
      const py = y + Math.round(7 + (row+.5)*(body-17)/3) - 4;
      places[i] = { x: px, y: py, r };
      this.square(i, places[i], this.worn.get(slot.id), selected, i === mine);
      v.text(slot.name, px, py+r+3, i === mine ? HOT : '#beaa92', 1);
    }

    const hints = H.H - (y+h) >= 55 && !this.menu && !this.confirming && this.any;
    this.trayPanel(X,Y,width,body,ash,places,selected,hints);
    const anchor = places[this.look];
    const visible = selected && anchor && (this.confirming || H.dev !== 'mouse' || H.hit(...over) === 'place'+this.look);
    if (this.seen !== (visible ? it : null)) { this.seen = visible ? it : null; this.since = v.t; }
    if (visible && it && v.t - this.since > .5) this.fresh.delete(it);
    if (visible) inspect(this, anchor, foot-4);
    else if (!this.menu && stat) statTip(this, stat.i, stat.x, foot-4);

    if (hints) {
      const verb = this.look < six && selected ? it ? 'Unequip' : 'Filter' : 'Equip';
      const text = H.dev === 'mouse' ? '{Left click}' + verb + '     {Right click}Sell'
        : (H.dev === 'pad' ? '{ok}' : '{Space}') + verb + '     {b}Sell';
      H.rich(text, W/2, y+h+7, DIM, 1);
    }
  }

  private rule(x: number, y: number, w: number) {
    const v = this.H.v;
    v.rect(x,y-2,w,4,dark);
    v.rect(x,y-1,w,1,'#755134');
    v.rect(x,y,w,1,'#382423');
    this.H.put('mark_relic', x + (w >> 1) - 4,y-4);
  }

  private trayPanel(x: number, y: number, w: number, h: number, ash: number, places: Place[], selected: boolean, hints: boolean) {
    const { H } = this, { v } = H;
    const inset = w > 248 ? 15 : 10;
    const X = x+inset, right = x+w-inset, cy = y+15;
    const base = y + h - 26, grid = y + 34;
    const items = this.tray;
    v.name('Chest', X+1, cy, gold);
    v.text(String(this.results.length), X+v.nameW('Chest')+7, cy, TXT);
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
    control('filter', this.filter || btn < 62 ? this.filterName : 'All items', right - btn - 3, btn, 'F');
    v.rect(right - btn - 2, cy - 2, 1, 11, '#65452e');
    control('sort', this.orderName, right, btn, 'Q');

    const foot = base + 9;
    const empty = !!this.filter && !items.length;
    if (this.menu) {
      const rowH = Math.min(22, Math.floor((base - grid) / this.options.length));
      const active = this.active;
      this.options.forEach((s, i) => {
        const Y = grid + i * rowH;
        const ty = Y + Math.floor((rowH - 7) / 2);
        H.btn('choice' + i, X, Y, right - X, rowH);
        v.rect(X, Y, right - X, rowH - 1, i === this.choice ? '#573421' : dark, .85);
        const count = this.menu === 'filter' ? this.counts[i] : undefined;
        const color = i === this.choice ? HOT : count === 0 ? DIM : TXT;
        if (active === i) H.put('mark_relic', X + 5, ty);
        v.text(i === 0 && this.menu === 'filter' ? 'All items' : s, X + 20, ty, color);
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
      const dx = (right-X)/COLS, dy = (base-grid)/ROWS;
      const r = Math.min(21,Math.floor((Math.min(dx,dy)-2)/2));
      for (let k=0; k<COLS*ROWS; k++) {
        const px = Math.round(X + (k%COLS+.5)*dx);
        const py = Math.round(grid + (Math.floor(k/COLS)+.5)*dy);
        const i = six+k;
        places[i] = { x:px, y:py, r };
        this.square(i, places[i], items[k], selected, false);
      }
      H.put('ash', X + 2, foot-2);
      v.text(ash + ' ash', X+19, foot, '#d6c9ac');
      if (this.pages > 1) {
        const s = `${this.page+1} / ${this.pages}`, end = right - 23;
        v.text(s, end, foot, TXT, 2);
        for (const d of [-1, 1]) {
          const px = d === 1 ? right - 9 : end - v.textW(s) - 15;
          const enabled = this.page + d >= 0 && this.page + d < this.pages;
          const hot = enabled && H.btn(d < 0 ? 'page-' : 'page+', px - 11, foot - 6, 22, 18);
          for (let j = -4; j <= 4; j++) v.rect(px + d * (2 - Math.abs(j)), foot + j + 3, 2, 1, hot ? HOT : enabled ? gold : '#675044');
        }
      } else if (!this.any) {
        v.text('Defeat an elite to earn gear', right-2, foot, DIM, 2);
      } else if (!hints && !this.confirming) {
        const key = H.dev === 'mouse' ? 'Right click' : H.say('b');
        v.text(key + ' to sell', right - 2, foot, DIM, 2);
      }
    }
  }

  private square(i: number, at: Place, item: Item | undefined, selected: boolean, match: boolean) {
    const H = this.H, v = H.v, worn = i < six;
    const { x, y, r } = at, X=x-r, Y=y-r, n=r*2+1;
    const on = selected && i === this.look;
    if (item || worn) H.btn('place'+i,X,Y,n,n);
    const q = item ? QC[item.q] : worn ? '#bb9056' : '#65504a';
    const flash = item && this.flashed === item ? Math.max(0,1-(v.t-this.flashAt)/.32) : 0;
    const rim = on ? this.confirming ? '#ff8264' : HOT : match ? gold : q;
    v.rect(X-1,Y-1,n+2,n+2,'#07060b');
    v.rect(X,Y,n,n,worn ? '#503123' : '#34262a');
    v.rect(X+1,Y+1,n-2,n-2,'#0b0810');
    v.rect(X+2,Y+2,n-4,n-4,worn ? '#23151b' : '#16121b');
    v.rect(X+2,Y+2,n-4,n-4,q, on ? .23 : flash*.3 + (item ? .085 : .016));
    v.rect(X+2,Y+2,n-4,2,dark,.7);
    v.rect(X+1,Y,n-2,1,rim,on || match ? 1 : item || worn ? .77 : .38);
    v.rect(X+1,Y+n-1,n-2,1,rim,on || match ? 1 : .45);
    for (const a of [-1,1]) {
      v.rect(x+a*r,Y+1,1,n-2,rim,on || match ? 1 : worn ? .55 : item ? .31 : .12);
      if (worn || on || match || flash) for (const b of [-1,1]) {
        const u=x+a*r,t=y+b*r;
        v.rect(u-(a>0?5:0),t,6,1,rim);
        v.rect(u,t-(b>0?5:0),1,6,rim);
        v.rect(u-a,t-b,1,1,rim);
        if (worn) {
          v.rect(u-(a>0?6:1),t-1,8,2,'#674329');
          v.rect(u-1,t-(b>0?6:1),2,8,'#674329');
          v.rect(u-(a>0?5:0),t,6,1,match || on ? HOT : '#c69052');
          v.rect(u,t-(b>0?5:0),1,6,match || on ? HOT : '#c69052');
          v.rect(u-2*a,t-2*b,2,2,'#8e5c38');
          v.rect(u-2*a,t-2*b,1,1,'#edc07e');
        }
      }
    }
    const big = r >= 19, pic = big ? 'J_' : 'j_', offset = big ? 16 : 12;
    if (!item) {
      if (worn) {
        const f = H.fx(pic+ghosts[i]);
        v.line(f,x-offset,y-offset,y,[.08,.04,.07]);
        v.spr(f,x-offset,y-offset,0,y,1,4,.28,.19,.15);
        v.spr(f,x-offset,y-offset,0,y,.31,0,.68,.5,.4);
      }
      return;
    }
    this.icon(item,x,y,pic);
    if (flash > 0) v.spr(H.fx(pic+item.id),x-offset,y-offset,0,y,flash*.72,4,1,.92,.75);
    if (this.fresh.has(item)) {
      const u=x+r-4, t=y-r+4, k=.7+.3*Math.sin(v.t*4+i);
      v.rect(u-3,t,7,1,gold,k); v.rect(u,t-3,1,7,gold,k);
      v.rect(u-1,t-1,3,3,HOT,k);
    }
  }
}
