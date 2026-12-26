// The inventory: the five niches you wear, above a page of the wardrobe.
import { called, SLOTS, wearOf, worthAsh, type Item, type Wear } from '../sim/data.ts';
import { WARDS, type Ward } from './bagmap.ts';
import { Chest, DIM, HOT, QC, seats, TXT, WHY, type Line } from './chest.ts';
import { FRAMES } from './sizes.ts';
import type { Hud } from './hud';
export { Store, QC, markC } from './chest.ts';

type RGB = [number, number, number];
/** What is cut into the velvet of an empty niche. */
const EMPTY: Record<Wear, string> = { libram: 'g_book', helm: 'g_helm', mail: 'g_mail', boots: 'g_boots', relic: 'chalice' };
const ink = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;

export class Bag extends Chest {
  H: Hud;
  private at = new WeakMap<Item, [number, number, number]>();
  constructor(H: Hud) { super(); this.H = H; }

  override enter() {
    this.at = new WeakMap();
    super.enter();
  }
  navigate(id: string) {
    if (id === 'page-' || id === 'page+') this.turn(id === 'page-' ? -1 : 1);
    else if (id === 'dismiss') this.cancel();
    else return false;
    return true;
  }
  describe() { return this.pages > 1 ? `Page ${this.page+1} of ${this.pages}. ${this.tell()}` : this.tell(); }
  key(k: string) {
    const dx = k === 'arrowright' || k === 'd' ? 1 : k === 'arrowleft' || k === 'a' ? -1 : 0;
    const dy = k === 'arrowdown' || k === 's' ? 1 : k === 'arrowup' || k === 'w' ? -1 : 0;
    if (this.confirming) {
      if (k === 'b' || k === 't') return 'burn';
      if (k === 'escape' || dx || dy) this.cancel();
      return '';
    }
    if (dx || dy) this.move(dx, dy);
    if (k === 'home' || k === 'end') this.turn(k === 'home' ? -this.pages : this.pages);
    if (k === 'enter' || k === ' ') return 'use';
    if ((k === 'b' || k === 't') && this.it) return 'burn';
    return ({ pageup: 'page-', pagedown: 'page+', e: 'way', r: 'again', escape: 'back' } as Record<string, string>)[k] ?? '';
  }
  pointer(id: string, button: number) {
    if (this.confirming) return button === 0 && id === 'burn' ? 'burn' : 'dismiss';
    if (button === 2 && id.startsWith('place')) {
      this.hover(id);
      return this.it ? 'burn' : '';
    }
    return button === 0 ? id : '';
  }
  hover(id: string) {
    if (!this.confirming && id.startsWith('place')) this.look = +id.slice(5);
  }
  /** An item's picture with a line of its quality round it, where the page draws in finer pixels: 24 of them wide, or 32 with `big`. */
  icon(it: Item, x: number, y: number, big = false) {
    const { v } = this.H, n = this.H.fx((big ? 'J_' : 'j_') + it.id), r = big ? 16 : 12;
    if (it.q) v.line(n, x - r, y - r, y, ink(QC[it.q]));
    v.spr(n, x - r, y - r);
  }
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

  draw() {
    const { H } = this, { v, W } = H, { per } = v.R, M = WARDS[per > 1.8 ? 0 : 1], q = (n: number) => n / per, BW = Math.ceil(q(M.w)), BH = Math.ceil(q(M.h));
    const low = H.H < 330, stack = W < 440, pw = stack ? Math.min(W - 16, 300) : 196, gap = low ? 10 : Math.min(22, W - 12 - BW - pw), X = Math.round(stack ? (W - BW) / 2 : (W - BW - gap - pw) / 2);
    const room = H.H - 30, body = stack ? BH + 8 + 210 : Math.max(BH, 186), y0 = low ? 7 : Math.max(8, Math.round((room - body - 52) / 2)), Y = y0 + (!low ? 50 : this.pages > 1 ? 46 : 34);
    const k = 1 - Math.pow(1 - Math.min(1, H.in / .4), 3), top = Y + Math.round((1 - k) * 26); H.dim(.86 * Math.min(1, H.in / .25)); H.head('INVENTORY', y0);
    if (this.pages > 1) {
      const label = `${this.page+1} / ${this.pages}`, cy = y0 + 36;
      v.text(label, W >> 1, cy-3, TXT, 1);
      for (const d of [-1, 1]) {
        const px = (W >> 1) + d * (14 + Math.ceil(v.textW(label)/2));
        const enabled = this.page + d >= 0 && this.page + d < this.pages;
        const hot = enabled && H.btn(d < 0 ? 'page-' : 'page+', px-11, cy-8, 22, 17);
        for (let j=-4; j<=4; j++) v.rect(px+d*(2-Math.abs(j)), cy+j, 2, 1, hot ? HOT : enabled ? '#eabd4f' : '#675044');
      }
    } else if (!low) v.text('Equipped items are used in your next run.', W >> 1, y0+34, DIM, 1);
    if (k < .12) return;
    const cur = this.it;
    if (cur && H.in > .5) this.fresh.delete(cur);
    const mine = cur ? SLOTS.findIndex(s => s.id === wearOf(cur)) : this.look < seats ? this.look : -1;
    [...M.worn, ...M.bag].forEach(([x, y], i) => {
      const [px, py] = M.pitch, up = i < seats ? M.up + 2 : py / 2, h = i < seats ? M.up + M.down + 6 : py;
      H.btn('place' + i, X + q(x - px / 2), top + q(y - up), q(px), q(h));
    });
    H.sharp.push(() => this.shelf(M, Math.round(X * per), Math.round(top * per), mine)); this.card(stack ? (W - pw) >> 1 : X + BW + gap, stack ? Y + BH + 8 : Y, pw, stack ? Math.min(210, room - Y - BH - 12) : room - Y - 2, stack ? 0 : Math.max(BH, 150));
  }
  /** The wardrobe and everything in it, in finer pixels, its corner at X,Y. */
  private shelf(M: Ward, X: number, Y: number, mine: number) {
    const { H } = this, v = H.v, cur = this.it, r = 12, [cw, ch] = M.cell;
    const spot = (i: number): [number, number] => { const q = i < seats ? M.worn[i] : M.bag[i - seats]; return [X + q[0], Y + q[1]]; };
    H.put(M.n, X, Y);
    SLOTS.forEach((s, i) => {
      if (this.worn.has(s.id)) return;
      /* cut into the velvet: what belongs here */ const [x, y] = spot(i), n = H.fx('j_' + EMPTY[s.id]);
      v.line(n, x - r, y - r, y, [.46, .17, .24]); v.spr(n, x - r, y - r, 0, y, 1, 4, .1, .035, .06);
    });
    // the place you look at, and in the wardrobe above the one it would go to
    const [sx, sy] = spot(this.look), box = (x: number, y: number, a: number, b: number, c: string) => { v.rect(x - a + 1, y - b, a * 2 - 2, 1, c); v.rect(x - a + 1, y + b - 1, a * 2 - 2, 1, c); v.rect(x - a, y - b + 1, 1, b * 2 - 2, c); v.rect(x + a - 1, y - b + 1, 1, b * 2 - 2, c); };
    if (this.look >= seats) { if (cur) this.arch(M, ...spot(mine), '#eabd4f'); box(sx, sy, cw, ch, '#ffffff'); box(sx, sy, cw - 1, ch - 1, '#ffffff'); } else this.arch(M, sx, sy, '#ffffff');
    // everything slides to its place when something moves
    const dt = Math.min(.05, v.t - this.was); this.was = v.t;
    const draw = (it: Item, i: number) => {
      const [x, y] = spot(i), a = this.at.get(it) ?? [x - X, y - Y, 0], e = 1 - Math.exp(-dt * 17);
      a[0] += (x - X - a[0]) * e; a[1] += (y - Y - a[1]) * e; if (Math.hypot(x - X - a[0], y - Y - a[1]) < 1) { a[0] = x - X; a[1] = y - Y; }
      this.at.set(it, a); this.icon(it, Math.round(X + a[0]), Math.round(Y + a[1]));
      if (this.fresh.has(it) && Math.floor(v.t * 3) % 2 === 0) H.put('mark_relic', x + r - 1, y - r - 3);
    };
    this.tray.forEach((it, i) => draw(it, seats + i)); SLOTS.forEach((s, i) => { const it = this.worn.get(s.id); if (it) draw(it, i); });
  }
  private was = 0;
  /** A bright line round a niche, two pixels wide. */
  private arch(M: Ward, x: number, y: number, c: string) {
    const v = this.H.v, R = M.arch - 1, t = y - M.up + M.arch, b = y + M.down - 2;
    for (const r of [R, R - 1]) {
      for (const s of [-r, r - 1]) v.rect(x + s, t, 1, b - t, c);
      v.rect(x - r + 1, b + r - R, r * 2 - 2, 1, c);
      for (let i = -r; i < r; i++) { const q = i + .5, h = Math.sqrt(Math.max(0, r * r - q * q)), n = Math.sqrt(Math.max(0, r * r - (Math.abs(q) + 1) ** 2)); v.rect(x + i, t - Math.round(h), 1, Math.max(1, Math.round(h) - Math.round(n)), c); }
    }
  }
  /** `h` is the most there is room for. A card is `least` tall, like the wardrobe beside it, and only grows when it has more to say. */
  private card(x: number, y: number, w: number, h: number, least: number) {
    const { H } = this, v = H.v, X = x + 13, iw = w - 26, it = this.it;
    if (!it) {
      H.frame(x, y, w, least || h);
      const slot = SLOTS[this.look];
      v.name(slot ? `No ${slot.name.toLowerCase()}` : 'Empty slot', X, y+15, '#ffffff');
      const Y = H.para(slot ? WHY[slot.id] : 'You can win up to three items per run.', X, y+32, iw, TXT) + 6;
      H.para('Win one for killing your first elite, one for reaching the Abbot, and one for beating him. The last is always Epic or Legendary.', X, Y, iw, DIM);
      return;
    }
    const names = H.wrap(called(it), iw-H.size()-7, true);
    const start = Math.max(29 + names.length*12, 18 + H.size());
    let lines = this.facts(it, false, false);
    const need = (compact = false) => this.lines(lines, X, start, iw, false, compact);
    if (need() + 34 > h) lines = this.facts(it, true, false);
    const compact = need() + 34 > h;
    const body = need(compact), short = body + 48 > h;
    if (least) h = Math.min(h, Math.max(least, body + (short ? 34 : 52)));
    H.frame(x, y, w, h);
    const tx = H.slot(FRAMES[it.q], it.id, X, y+12);
    names.forEach((name, i) => v.name(name, tx, y+14+i*12, QC[it.q]));
    v.text(this.kind(it), tx, y+14+names.length*12, DIM);
    this.lines(lines, X, y+start, iw, true, compact);
    const wear = this.look < seats ? 'Unequip' : 'Equip';
    const value = worthAsh(it);
    const sell = this.confirming ? `{b}Sure? ${value}` : short ? `{b}Sell ${value}` : `{b}Sell for ${value}`;
    const a = short ? Math.round(iw*.52) : iw;
    H.button('use', wear, X, y+h-(short ? 31 : 45), a, 21);
    const tw = H.richW(sell) + 17, bx = Math.round(X + (iw + (short ? a : 0) - tw)/2);
    const by = y+h-(short ? 24 : 19);
    const hot = H.btn('burn', bx-3, by-4, tw+6, 16);
    H.rich(sell, bx, by, hot || this.confirming ? HOT : DIM);
    H.put('ash', bx+tw-13, by-3);
  }
}
