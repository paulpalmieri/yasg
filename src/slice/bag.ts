// The camp chest. A hover inspects, one click swaps. The pointer never owns
// selection just because the tray has moved underneath it.
import { SLOTS, wearOf, type Item, type Lit } from '../sim/data.ts';
import { COLS, ROWS } from './bagmap.ts';
import { Chest, DIM, equipment, filters, HOT, orders, QC, six, TXT, type Line } from './chest.ts';
import { inspect, type Place } from './inspection.ts';
import { character, sheet } from './character.ts';
import { alcove } from './effigy.ts';
import { carve, engraving, miniatures } from './miniatures.ts';
import type { Sim } from '../sim/sim.ts';
import type { Walk } from '../sim/ways.ts';
import { cap } from './pads.ts';
import type { Hud } from './hud';
export { Store, QC, markC } from './chest.ts';
type RGB = [number, number, number];
const gold = '#eabd60', dark = '#09070f';
const ghosts = ['g_sword', 'g_book', 'g_helm', 'g_mail', 'g_boots', 'chalice'];
const ink = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;

const clasp = carve([
  '......k......',
  '.....kvk.....',
  '....kwvuk....',
  'kk.ktvutsk.kk',
  'uukvursuuktuu',
  'ssktusrtuksss',
  'kk.kutttsk.kk',
  '....kutsk....',
  '.....ktk.....',
  '......k......',
]);
const left = 186, right = 198, height = 196, gap = 6, pitch = 29;
const metal = ['#625554', '#415582', '#663c81', '#a65429'];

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
    const stack = this.stacked = W < left + right + gap + 8;
    const x = (W - (stack ? left : left + right + gap)) >> 1;
    const y = Math.max(4, (H.H - 32 - (stack ? height * 2 + gap : height)) >> 1);
    const X = stack ? (W - right) >> 1 : x + left + gap;
    const Y = stack ? y + height + gap : y;
    H.dim(.78 * Math.min(1, H.in / .16));
    if (H.in < .035) return;

    const it = this.it, over = v.R.over;
    const selected = !this.menu && (this.confirming || H.dev !== 'mouse' ||
      (this.hovering === this.look && over[0] >= 0 && over[1] >= 0));
    const mine = selected && it ? SLOTS.findIndex(s => s.id === wearOf(it)) : -1;
    const places: Place[] = [];
    const center = x + left/2;
    this.panel(x, y, left, this.hero.name);
    alcove(v, center, y+28);
    equipment.forEach((pair,row) => pair.forEach((i,col) => {
      places[i] = { x: center + (col ? 62 : -62), y: y+45+row*33 };
      this.square(i, places[i], this.worn.get(SLOTS[i].id), selected, i === mine);
    }));
    v.rect(x+6, y+132, left-12, 58, '#0f0b13', .66);
    v.rect(x+7, y+133, left-14, 1, '#594037');
    clasp.draw(v, center, y+134);
    sheet(H, this.hero.rows, center, y+141);

    this.panel(X, Y, right, 'Chest');
    this.trayPanel(X,Y,ash,places,selected);
    const anchor = places[this.look];
    const visible = selected && anchor && (this.confirming || H.dev !== 'mouse' || H.hit(...over) === 'place'+this.look);
    if (this.seen !== (visible ? it : null)) { this.seen = visible ? it : null; this.since = v.t; }
    if (!it || !visible) return;
    if (v.t - this.since > .5) this.fresh.delete(it);
    if (this.confirming || H.dev !== 'mouse' || v.t - this.since >= .14) inspect(this, anchor);
  }

  private panel(x: number, y: number, w: number, title: string) {
    const { H } = this, v = H.v, center = x + w/2;
    v.rect(x+2, y+3, w, height, '#05040a', .64);
    H.frame(x, y, w, height);
    v.rect(x+6, y+6, w-12, height-12, '#100c15', .39);
    // A red leather name strip caught under the corners of the bronze frame.
    v.rect(x+14, y+6, w-28, 17, '#2b101b');
    v.rect(x+14, y+7, w-28, 2, '#451822');
    v.rect(x+14, y+20, w-28, 2, '#1f0c16');
    v.rect(x+9, y+23, w-18, 2, dark);
    v.rect(x+9, y+23, w-18, 1, '#825738');
    for (const d of [-1,1]) {
      const px = center + d*(w/2-17);
      v.rect(px-1, y+11, 3, 10, '#0f0810');
      v.rect(px, y+10, 1, 12, '#70442b');
      clasp.draw(v, px, y+16);
    }
    v.name(title, center, y+10, '#ffdc91', 1);
  }

  private trayPanel(x: number, y: number, ash: number, places: Place[], selected: boolean) {
    const { H } = this, v = H.v, X = x+12, end = x+right-12;
    const grid = y+51, foot = y+176, items = this.tray;
    const buttons = H.make === 'sony' ? ['R1', 'L2'] : H.make === 'nintendo' ? ['R', 'ZL'] : ['RB', 'LT'];
    const control = (id: 'filter' | 'sort', label: string, start: number, key: string) => {
      const hot = H.btn(id, start, y+28, 84, 19) || this.menu === id;
      const hint = H.dev === 'mouse' ? '' : '{' + (H.dev === 'keys' ? cap(key) : buttons[id === 'filter' ? 0 : 1]) + '}';
      v.rect(start, y+29, 84, 17, hot ? '#483023' : '#0e0b13');
      v.rect(start+1, y+46, 82, 1, hot ? gold : '#503637');
      H.rich(hint + label, start+6, y+34, hot || (id === 'filter' && this.filter) ? HOT : TXT);
      for (let j = 0; j < 3; j++) v.rect(start+73+j, y+36+j, 5-j*2, 1, hot ? HOT : gold);
    };
    control('filter', this.filter ? this.filterName : 'All items', X, 'F');
    control('sort', this.orderName, end-84, 'Q');

    if (this.menu) {
      this.options.forEach((s, i) => {
        const Y = grid+i*17, hot = i === this.choice;
        const count = this.menu === 'filter' ? this.counts[i] : undefined;
        const color = hot ? HOT : count === 0 ? DIM : TXT;
        H.btn('choice'+i, X, Y, end-X, 17);
        v.rect(X, Y, end-X, 16, hot ? '#573421' : dark, .85);
        if (this.active === i) H.put('mark_relic', X+5, Y+4);
        v.text(i === 0 && this.menu === 'filter' ? 'All items' : s, X+20, Y+5, color);
        if (count !== undefined) v.text(String(count), end-10, Y+5, color, 2);
      });
      v.text(this.menu === 'filter' ? 'Filter by slot' : 'Sort by', X+4, foot, DIM);
      H.rich('{back}Cancel', end-4, foot, H.btn('dismiss', end-65, foot-6, 65, 18) ? HOT : TXT, 2);
      return;
    }

    if (this.filter && !items.length) {
      v.text('No ' + this.filterName.toLowerCase() + ' in the chest.', x + right/2, y+91, TXT, 1);
      H.button('clearFilter', 'Show all items', x + right/2-55, y+109, 110);
    } else {
      for (let k=0; k<COLS*ROWS; k++) {
        const i = six+k;
        places[i] = { x: X+14+k%COLS*pitch, y: grid+14+Math.floor(k/COLS)*pitch };
        this.square(i, places[i], items[k], selected);
      }
    }
    H.put('ash', X, foot-2);
    v.text(ash + ' ash', X+17, foot, '#e1c592');
    if (this.pages > 1) {
      const s = (this.page+1) + ' / ' + this.pages;
      v.text(s, end-23, foot, TXT, 2);
      for (const d of [-1, 1]) {
        const px = d === 1 ? end-9 : end-38-v.textW(s);
        const enabled = this.page + d >= 0 && this.page + d < this.pages;
        const hot = enabled && H.btn(d < 0 ? 'page-' : 'page+', px-11, foot-6, 22, 18);
        for (let j=-4; j<=4; j++) v.rect(px + d*(2-Math.abs(j)), foot+j+3, 2, 1, hot ? HOT : enabled ? gold : '#675044');
      }
    } else {
      const n = this.results.length;
      v.text(n === 1 ? '1 item' : n + ' items', end-2, foot, DIM, 2);
    }
  }

  private square(i: number, at: Place, item: Item | undefined, selected: boolean, match = false) {
    const { H } = this, v = H.v, worn = i < six;
    const { x, y } = at, X=x-13, Y=y-13;
    if (item || worn) H.btn('place'+i, X-1, Y-1, pitch, pitch);
    const on = selected && i === this.look;
    const lit = on || match || (item && this.flashed === item && v.t-this.flashAt < .22);
    const q = item?.q ?? 0;
    const edge = on ? this.confirming ? '#ff8264' : HOT : lit ? gold : q ? metal[q] : worn ? '#99643a' : '#513736';
    // Oak dividers with a small jewel set into the lower lip.
    v.rect(X-1,Y-1,29,29,'#08060d');
    v.rect(X,Y,27,27,edge);
    if (!lit) {
      v.rect(X,Y+1,1,25,'#09060e',.44);
      v.rect(X+1,Y+26,26,1,'#09060e',.34);
    }
    v.rect(X+1,Y+1,25,25,'#0a080e');
    v.rect(X+2,Y+3,23,22,worn ? '#25121c' : '#160f15');
    v.rect(X+2,Y+25,23,1,edge,.7);
    if (q || lit) v.rect(X+2,Y+2,23,23,lit ? gold : QC[q], lit ? .14 : .064);
    if (q) {
      v.rect(x-3,y+11,7,3,'#0b0710');
      v.rect(x-1,y+10,3,5,'#0b0710');
      v.rect(x-2,y+12,5,1,metal[q]);
      v.rect(x-1,y+11,3,3,metal[q]);
      v.rect(x-1,y+12,3,1,QC[q]);
      v.rect(x,y+11,1,2,HOT);
    }
    if (worn || lit) for (const a of [-1,1]) for (const b of [-1,1]) {
      const m=x+12*a, n=y+12*b;
      v.rect(m-(a>0?3:1),n-1,5,3,lit ? edge : '#63412e');
      v.rect(m-1,n-(b>0?3:1),3,5,lit ? edge : '#63412e');
      v.rect(m-a,n-b,1,1,'#ad773e');
      v.rect(m,n,1,1,lit ? '#ffffff' : '#e8b862');
    }
    const pic = miniatures[item?.id ?? ghosts[i]];
    pic?.draw(v, x, y, item ? undefined : engraving);
    if (item && this.fresh.has(item)) {
      v.rect(x+6,y-9,6,1,gold);
      v.rect(x+9,y-12,1,6,gold);
      v.rect(x+8,y-10,3,3,HOT);
    }
  }
}
