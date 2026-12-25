// The inventory: what you wear into the next night, and everything else you brought home. It is only open between runs.
import { FRAMES } from './sizes.ts';
import { called, charmed, FIRST, mainOf, marked, PATRONS, PIECE, QUALITY, real, SLOT, SLOTS, wearOf, worthAsh, type Item, type Patron, type Wear } from '../sim/data.ts'; import { COLS, ROOM, WARDS, type Ward } from './bagmap.ts'; import type { Hud } from './hud'; type RGB = [number, number, number];
const DIM = '#8c97a3', HOT = '#fff0ae', TXT = '#ece9d8', UP = '#9fd08a', DOWN = '#ef6a62'; /** The colour of each quality, as in every game of this kind: grey, blue, purple, orange. */ export const QC = ['#b9bdc0', '#74acff', '#c98cff', '#ff9a52'], QM = FRAMES; const six = SLOTS.length;
const ink = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
/** The colour of a mark: the god it belongs to, or pale blue when it serves any. */
export const markC = (id: string) => PATRONS[id.slice(2) as Patron]?.ramp[3] ?? '#a9c4f5';
/** What a slot is for, told where nothing is worn. */
const WHY: Record<Wear, string> = { weapon: 'Weapons add attack damage.', libram: 'Librams add Judgment damage.', helm: 'Helms charge Wrath faster.', mail: 'Armor adds health.', boots: 'Boots make you faster.', relic: 'Relics have a special effect.' };
/** One line of a card. `b` is a gain or a loss against what you wear, `k` the small mark before it, `gap` the room above. */
export interface Line { s: string; c: string; hi?: string; b?: [string, string]; k?: string; gap?: number }
/** Everything that is not on the shelf of a thief: rules without drawing, so the checks can read them. */
export class Store {
  items: Item[] = []; worn = new Map<Wear, Item>(); /** Found last night and not looked at yet. */ fresh = new Set<Item>(); /** Finds the bag has no room for yet. */ wait: Item[] = [];
  get any() { return this.items.length + this.worn.size + this.wait.length > 0; } get kit() { return SLOTS.map(s => this.worn.get(s.id)).filter(q => !!q); } get all() { return [...this.worn.values(), ...this.items, ...this.wait]; } get full() { return this.items.length >= ROOM; }
  /** Reads the save. `old` is the reliquary from before there were items: all its relics move in, and its own save is left alone. */
  load(s: string | null, old: string | null = null) {
    this.items = []; this.wait = []; this.worn.clear();     const list = (q: unknown) => (Array.isArray(q) ? q : []).map(real).filter(it => !!it); try { if (s) { const q = JSON.parse(s); const B = list(q.bag); this.items = B.slice(0, ROOM); this.wait.push(...B.slice(ROOM)); for (const it of list(q.worn)) if (!this.worn.has(wearOf(it)) && !this.rival(it)) this.worn.set(wearOf(it), it); else this.wait.push(it); this.wait.push(...list(q.wait)); } else { const q = JSON.parse(old ?? '{}'), L = Array.isArray(q.items) ? q.items : [], up = real(L[q.worn]); this.items = L.filter((_: unknown, i: number) => i !== q.worn || !up).map(real).filter((it: Item | null) => !!it).slice(0, ROOM); if (up) this.worn.set('relic', up); } } catch { /* a broken save starts over */ } this.settle(); this.fresh.clear();
  }
  get save() { return JSON.stringify({ bag: this.items, worn: [...this.worn.values()], wait: this.wait }); }
  /** By slot, the best first. */
  protected sort() { const at = (it: Item) => SLOTS.findIndex(s => s.id === wearOf(it)); this.items.sort((a, b) => at(a) - at(b) || b.q - a.q || (b.v ?? 0) - (a.v ?? 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)); }
  /** Finds go into the bag. What does not fit waits outside until there is room: nothing ever burns by itself. */
  add(L: Item[]) { this.fresh.clear(); this.wait.push(...L); this.settle(); }
  private settle() { while (!this.full && this.wait.length) { const it = this.wait.shift()!; this.items.push(it); this.fresh.add(it); } this.sort(); }
  /** Puts a thing on, and what was there goes into the bag. A thing you wear is taken off, if the bag has room. */
  wear(it: Item): boolean { const s = wearOf(it), was = this.worn.get(s); if (was === it) { if (this.full) return false; this.worn.delete(s); this.items.push(it); } else { const from = this.items.includes(it) ? this.items : this.wait, i = from.indexOf(it); if (i < 0) return false; from.splice(i, 1); const other = this.rival(it); this.worn.set(s, it); if (was) from.push(was); /* only one Hallowed thing at a time: the other goes back into the bag, or waits outside it */ if (other) { this.worn.delete(wearOf(other)); (this.full ? this.wait : this.items).push(other); } } this.fresh.delete(it); this.settle(); return true; }
  drop(it: Item) { const i = this.items.indexOf(it); if (i >= 0) this.items.splice(i, 1); else if (this.worn.get(wearOf(it)) === it) this.worn.delete(wearOf(it)); this.fresh.delete(it); this.settle(); }
  /** The Hallowed thing you would have to take off for this one. */
  rival(it: Item) { return PIECE.get(it.id)?.own ? [...this.worn.values()].find(q => q !== it && wearOf(q) !== wearOf(it) && PIECE.get(q.id)?.own) : undefined; }
  /** How many pieces of the First Watch you would have on with this one. */
  watch(it: Item) { return [...this.worn.values()].filter(q => wearOf(q) !== wearOf(it) && PIECE.get(q.id)?.set).length + 1; }
  /** What a card says about a thing, line by line, against what you wear in its place. */
  facts(it: Item): Line[] {
    const w = this.worn.get(wearOf(it)), d = PIECE.has(it.id) ? it.v! - (w && w !== it ? w.v! : 0) : 0, L: Line[] = [{ s: mainOf(it), c: TXT, hi: '#ffffff', ...(w && w !== it && PIECE.has(it.id) ? { b: [d > 0 ? `+${d}` : d < 0 ? `-${-d}` : 'the same', d > 0 ? UP : d < 0 ? DOWN : DIM] as [string, string] } : {}) }];
    /* what this one changes about how you fight comes before its numbers */ const rule = PIECE.get(it.id)?.rule; if (rule) L.push({ s: rule, c: '#e6eef4', hi: '#ffffff', gap: 5 });
    it.m.forEach((m, i) => L.push({ s: marked(m), c: markC(m[0]), hi: '#ffffff', k: PATRONS[m[0].slice(2) as Patron] ? 'relic' : 'virtue', gap: i ? 0 : 4 })); if (it.c) L.push({ s: charmed(it.c), c: '#ffc35c', hi: HOT, gap: 5 });
    { const o = this.rival(it); if (o && w !== it) L.push({ s: `You can equip only one Legendary. This replaces the ${called(o).replace(/^The /, '')}.`, c: DOWN, hi: DOWN, gap: 5 }); }
    if (PIECE.get(it.id)?.set) { const n = this.watch(it), on = w === it; L.push({ s: `${FIRST.name}, ${n} of 3${on ? '' : ' with this'}`, c: QC[1], hi: QC[1], gap: 5 }, { s: n >= 3 ? FIRST.three.replace('{v}', String(FIRST.edge)) : FIRST.two.replace('{v}', String(FIRST.ward)), c: n > 1 ? TXT : DIM, hi: n > 1 ? '#ffffff' : DIM }); } return L;
  }
}
/** The page. A place is 0 to 5 for the niches, then the bag. */
export class Bag extends Store {
  H: Hud; look = 0; /** Said under the card when a thing cannot be done. */ no = ''; private sure: Item | null = null; private at = new WeakMap<Item, [number, number, number]>(); constructor(H: Hud) { super(); this.H = H; }
  get it(): Item | null { return this.look < six ? this.worn.get(SLOTS[this.look].id) ?? null : this.items[this.look - six] ?? null; }
  private find(it: Item) { const i = this.items.indexOf(it); this.look = i >= 0 ? six + i : SLOTS.findIndex(s => s.id === wearOf(it)); }
  enter() { this.sure = null; this.no = ''; this.at = new WeakMap(); const n = this.items.findIndex(q => this.fresh.has(q)); this.look = n >= 0 ? six + n : 0; }
  /** Wear what you look at, or take it off. */
  use() { const it = this.it; this.sure = null; this.no = ''; if (!it) return false; if (!this.wear(it)) { this.no = 'Your inventory is full.'; return false; } this.find(it); return true; }
  /** Burn what you look at. The first call only asks. */
  burn() { const it = this.it; this.no = ''; if (!it) return 0; if (this.sure !== it) { this.sure = it; return 0; } this.sure = null; this.drop(it); if (this.look >= six) this.look = Math.max(six, Math.min(this.look, six + this.items.length - 1)); return worthAsh(it); }
  move(dx: number, dy: number) { this.sure = null; this.no = ''; const c = this.look % COLS + dx, r = Math.floor(this.look / COLS) + dy; if (c >= 0 && c < COLS && r >= 0 && r * COLS < six + ROOM) this.look = r * COLS + c; }
  tell() { const it = this.it; return it ? `${called(it)}, ${this.kind(it)}. ${this.facts(it).map(l => l.s + (l.b ? ` (${l.b[0]})` : '')).join('. ')}${this.worn.get(wearOf(it)) === it ? '. Equipped.' : ''}` : this.look < six ? `${SLOTS[this.look].name}: empty. ${WHY[SLOTS[this.look].id]}` : 'Empty slot.'; }
  kind(it: Item) { return `${QUALITY[it.q]} ${SLOT.get(wearOf(it))!.name.toLowerCase()}`; }
  /** An item's picture with a line of its quality round it, where the page draws in finer pixels. */
  icon(it: Item, x: number, y: number, pic = 'J_') { const { v } = this.H, n = this.H.fx(pic + it.id), r = pic === 'J_' ? 16 : 12; if (it.q) v.line(n, x - r, y - r, y, ink(QC[it.q])); v.spr(n, x - r, y - r); }
  /** The lines of a card. Returns where the next would stand. Without `on` it only measures. */
  lines(L: Line[], x: number, y: number, w: number, on = true) { const { H } = this, v = H.v; for (const l of L) { y += l.gap ?? 0; const ind = l.k ? 10 : 0, R = H.wrap(l.s, w - ind); if (on) { if (l.k) H.put('mark_' + l.k, x - 1, y); H.para(l.s, x + ind, y, w - ind, l.c, l.hi); if (l.b) { const s = R[R.length - 1], bx = x + ind + v.textW(s) + 8, k = bx + v.textW(l.b[0]) <= x + w; v.text(l.b[0], k ? bx : x + ind, y + (R.length - (k ? 1 : 0)) * 11, l.b[1]); if (!k) y += 11; } } else if (l.b && v.textW(R[R.length - 1]) + ind + 8 + v.textW(l.b[0]) > w) y += 11; y += R.length * 11; } return y; }
  draw() {
    const { H } = this, { v, W } = H, { per } = v.R, M = WARDS[per > 1.8 ? 0 : 1], q = (n: number) => n / per, BW = Math.ceil(q(M.w)), BH = Math.ceil(q(M.h)), low = H.H < 330, stack = W < 440, pw = stack ? Math.min(W - 16, 300) : 196, gap = low ? 10 : Math.min(22, W - 12 - BW - pw), X = Math.round(stack ? (W - BW) / 2 : (W - BW - gap - pw) / 2), room = H.H - 30, body = stack ? BH + 8 + 210 : Math.max(BH, 186), y0 = low ? 7 : Math.max(8, Math.round((room - body - 52) / 2)), Y = y0 + (low ? 34 : 50);
    const k = 1 - Math.pow(1 - Math.min(1, H.in / .4), 3), top = Y + Math.round((1 - k) * 26); H.dim(.86 * Math.min(1, H.in / .25)); H.head('INVENTORY', y0); const n = this.wait.length; if (!low || n) v.text(n ? `Your inventory is full. ${n > 1 ? `${n} finds wait` : 'One find waits'} until you sell something.` : 'Equipped items are used in your next run.', W >> 1, low ? H.H - 40 : y0 + 34, n ? HOT : DIM, 1); if (k < .12) return;
    if (H.hot.startsWith('place')) { const n = +H.hot.slice(5); if (n !== this.look) { this.look = n; this.sure = null; this.no = ''; } } const cur = this.it; if (cur && H.in > .5) this.fresh.delete(cur);
    const mine = cur ? SLOTS.findIndex(s => s.id === wearOf(cur)) : this.look < six ? this.look : -1; [...M.worn, ...M.bag].forEach(([x, y], i) => H.btn('place' + i, X + q(x - M.pitch[0] / 2), top + q(y - (i < six ? M.pitch[0] : M.pitch[1]) / 2), q(M.pitch[0]), q(i < six ? M.pitch[0] : M.pitch[1])));
    H.sharp.push(() => this.shelf(M, Math.round(X * per), Math.round(top * per), mine)); this.card(stack ? (W - pw) >> 1 : X + BW + gap, stack ? Y + BH + 8 : Y, pw, stack ? Math.min(210, room - Y - BH - 12) : room - Y - 2, stack ? 0 : Math.max(BH, 150));
  }
  /** The wardrobe and everything in it, in finer pixels, its corner at X,Y. */
  private shelf(M: Ward, X: number, Y: number, mine: number) {
    const { H } = this, v = H.v, cur = this.it, r = M.pic === 'J_' ? 16 : 12, [cw, ch] = M.cell, spot = (i: number): [number, number] => { const q = i < six ? M.worn[i] : M.bag[i - six]; return [X + q[0], Y + q[1]]; }; H.put(M.n, X, Y);
    SLOTS.forEach((s, i) => { const [x, y] = spot(i); if (!this.worn.has(s.id)) { /* cut into the velvet: what belongs here */ const n = H.fx(M.pic + (s.id === 'relic' ? 'chalice' : 'g_' + { weapon: 'sword', libram: 'book', helm: 'helm', mail: 'mail', boots: 'boots' }[s.id])); v.line(n, x - r, y - r, y, [.46, .17, .24]); v.spr(n, x - r, y - r, 0, y, 1, 4, .1, .035, .06); } });
    // the place you look at, and in the wardrobe above the one it would go to
    const [sx, sy] = spot(this.look), box = (x: number, y: number, a: number, b: number, c: string) => { v.rect(x - a + 1, y - b, a * 2 - 2, 1, c); v.rect(x - a + 1, y + b - 1, a * 2 - 2, 1, c); v.rect(x - a, y - b + 1, 1, b * 2 - 2, c); v.rect(x + a - 1, y - b + 1, 1, b * 2 - 2, c); }; if (this.look >= six) { if (cur) this.arch(M, ...spot(mine), '#eabd4f'); box(sx, sy, cw, ch, '#ffffff'); box(sx, sy, cw - 1, ch - 1, '#ffffff'); } else this.arch(M, sx, sy, '#ffffff');
    // everything slides to its place when something moves
    const dt = Math.min(.05, v.t - this.was); this.was = v.t; const draw = (it: Item, i: number) => { const [x, y] = spot(i), a = this.at.get(it) ?? [x - X, y - Y, 0], e = 1 - Math.exp(-dt * 17); a[0] += (x - X - a[0]) * e; a[1] += (y - Y - a[1]) * e; if (Math.hypot(x - X - a[0], y - Y - a[1]) < 1) { a[0] = x - X; a[1] = y - Y; } this.at.set(it, a); this.icon(it, Math.round(X + a[0]), Math.round(Y + a[1]), M.pic); if (this.fresh.has(it) && Math.floor(v.t * 3) % 2 === 0) H.put('mark_relic', x + r - 5, y - r - 1); };
    this.items.forEach((it, i) => draw(it, six + i)); SLOTS.forEach((s, i) => { const it = this.worn.get(s.id); if (it) draw(it, i); });
  }
  private was = 0;
  /** A bright line round a niche, two pixels wide. */
  private arch(M: Ward, x: number, y: number, c: string) { const v = this.H.v, R = M.arch - 1, t = y - Math.round(4 * M.u), b = y + Math.round(15 * M.u) - 2; for (const r of [R, R - 1]) { for (const s of [-r, r - 1]) v.rect(x + s, t, 1, b - t, c); v.rect(x - r + 1, b + r - R, r * 2 - 2, 1, c); for (let i = -r; i < r; i++) { const q = i + .5, h = Math.sqrt(Math.max(0, r * r - q * q)), n = Math.sqrt(Math.max(0, r * r - (Math.abs(q) + 1) ** 2)); v.rect(x + i, t - Math.round(h), 1, Math.max(1, Math.round(h) - Math.round(n)), c); } } }
  /** `h` is the most there is room for. A card is `least` tall, like the wardrobe beside it, and only grows when it has more to say. */
  private card(x: number, y: number, w: number, h: number, least: number) {
    const { H } = this, v = H.v, X = x + 13, iw = w - 26, it = this.it; if (least) { const names = it ? H.wrap(called(it), iw - H.size() - 7, true).length : 0; h = Math.min(h, Math.max(least, it ? this.lines(this.facts(it), X, Math.max(29 + names * 12, 18 + H.size()), iw, false) + 52 : 0)); } H.frame(x, y, w, h); if (!it) { const s = SLOTS[this.look]; v.name(s ? `No ${s.name.toLowerCase()}` : 'Empty slot', X, y + 15, '#ffffff'); const Y = H.para(s ? WHY[s.id] : 'You can win up to three items per run.', X, y + 32, iw, TXT) + 6; H.para('Win one for killing your first elite, one for reaching the Abbot, and one for beating him. The last is always Epic or Legendary.', X, Y, iw, DIM); return; }
    const on = this.worn.get(wearOf(it)) === it; const tx = H.slot(QM[it.q], it.id, X, y + 12), tw0 = x + w - 13 - tx; let Y = y + 13; for (const l of H.wrap(called(it), tw0, true)) { v.name(l, tx, Y + 1, QC[it.q]); Y += 12; } v.text(this.kind(it), tx, Y + 1, DIM); Y = Math.max(Y + 16, y + 18 + H.size());
    /* in a low window the two buttons share a row, and the set keeps only its name when there is no room for more */
    let L = this.facts(it); const need = (q: Line[]) => this.lines(q, X, Y, iw, false), short = need(L) > y + h - 48, foot = short ? 28 : 47; if (need(L) > y + h - foot) L = L.filter((_, i) => i < L.length - 1 || !PIECE.get(it.id)?.set); Y = this.lines(L, X, Y, iw);
    /* what you would be giving up, when there is room to say it */
    const w0 = this.worn.get(wearOf(it)); if (w0 && !on) { const T: Line[] = [{ s: `Equipped: ${called(w0)}`, c: DIM, hi: DIM, gap: 9 }, ...w0.m.map(m => ({ s: marked(m), c: DIM, hi: DIM, k: PATRONS[m[0].slice(2) as Patron] ? 'relic' : 'virtue' })), ...(w0.c ? [{ s: charmed(w0.c), c: DIM, hi: DIM }] : [])]; if (!PIECE.has(it.id)) T.splice(1, 0, { s: mainOf(w0), c: DIM, hi: DIM }); if (this.lines(T, X, Y, iw, false) <= y + h - foot - 3) { v.rect(X, Y + 4, iw, 1, '#2c283b'); this.lines(T, X, Y, iw); } }
    const s = this.sure === it ? `{b}Sure? ${worthAsh(it)}` : `{b}Burn: ${worthAsh(it)}`, long = this.sure === it ? `{b}Sure? Sell for ${worthAsh(it)}` : `{b}Sell for ${worthAsh(it)}`, wear = this.no || (on ? '{ok}Unequip' : '{ok}Equip'); if (short) { const a = Math.round(iw * .52); H.button('use', wear, X, y + h - 31, a, 21); const tw = H.richW(s) + 15, bx = X + a + Math.round((iw - a - tw) / 2) + 2, o = H.btn('burn', X + a + 3, y + h - 31, iw - a - 3, 21); H.rich(s, bx, y + h - 24, o || this.sure === it ? HOT : DIM); H.put('ash', bx + tw - 12, y + h - 27); return; }
    const by = y + h - 45; H.button('use', wear, X, by, iw, 21); const tw = H.richW(long) + 17, o = H.btn('burn', x + (w - tw) / 2 - 5, by + 22, tw + 10, 15); H.rich(long, x + (w - tw) / 2, by + 26, o || this.sure === it ? HOT : DIM); H.put('ash', x + (w + tw) / 2 - 13, by + 23);
  }
}
