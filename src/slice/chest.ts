// The chest has no capacity limit. Only its visible tray is limited, to five by four.
// Storage order is most recently put away first. Sorting the wardrobe never
// changes that order, even after saving and loading.
import { called, charmed, FIRST, mainOf, marked, PATRONS, PIECE, QUALITY, real, SLOT, SLOTS, wearOf, worthAsh, type Item, type Patron, type Wear } from '../sim/data.ts';
import { ARM, type ArmId } from '../sim/arms.ts';
import { COLS, ROOM } from './bagmap.ts';

export const DIM = '#a29ca8', HOT = '#fff0ae', TXT = '#ece9d8', UP = '#a9db88', DOWN = '#ff8876';
export const QC = ['#c5c6cb', '#80b7ff', '#d39bff', '#ffa354'];
export const markC = (id: string) => PATRONS[id.slice(2) as Patron]?.ramp[3] ?? '#a9c4f5';
export const WHY: Record<Wear, string> = { libram: 'Librams add Judgment damage.', helm: 'Helms charge Wrath faster.', mail: 'Armor adds health.', boots: 'Boots make you faster.', relic: 'Relics have a special effect.' };
/** How many places there are for what you wear. They come first, then the tray. */
export const seats = SLOTS.length;
const slot = (it: Item) => SLOTS.findIndex(s => s.id === wearOf(it));
const stat: Record<string, string> = {
  libram: 'Judgment damage',
  k_grace: 'Wrath charge', k_ox: 'Health', k_fleet: 'Movement speed',
  k_cruel: 'All damage', k_keen: 'Critical chance', k_vast: 'Attack size', k_quick: 'Attack speed',
  k_long: 'Effect duration', k_breath: 'Cooldown speed', k_mercy: 'Healing', k_ember: 'Fire damage',
  k_storm: 'Lightning damage', k_pale: 'Frost damage', k_martyr: 'Bleed damage', k_grave: 'Spirit damage',
};
const primary: Record<string, string> = { helm: 'k_grace', mail: 'k_ox', boots: 'k_fleet' };

/** A mark can add to the same stat as the base roll. Relic rules are
 * conditional or multiplicative and are described separately, never summed. */
function bonuses(it?: Item) {
  const values = new Map<string, number>();
  if (it) {
    const id = wearOf(it);
    if (it.v !== undefined) values.set(primary[id] ?? id, it.v);
    for (const [k, n] of it.m) values.set(k, (values.get(k) ?? 0) + n);
  }
  return values;
}
export function compare(it: Item, worn?: Item) {
  const a = bonuses(it), b = bonuses(worn);
  return [...new Set([...a.keys(), ...b.keys()])].map(key => ({
    key, label: stat[key], value: a.get(key) ?? 0, old: b.get(key) ?? 0, unit: key === 'k_ox' ? '' : '%'
  }));
}

// Short descriptions for reward cards in a small window.
export const short: Record<string, string> = {
  g_mercy: 'Judgment hits around you, pushes enemies back and heals 2 per hit, up to 12.',
  g_choir: 'Your kills and hits on elites, giants and the Abbot extend Wrath and strengthen its final wave.',
  g_coat: 'Third strikes add nails. A hit clears them. At 12, block the hit and fire the nails.',
  g_steps: 'Dash to leave a copy. It strikes with you and steps back to you. Shared targets take triple damage from it.',
};

export interface Line { s: string; c: string; hi?: string; b?: [string, string]; k?: string; gap?: number }

export class Store {
  items: Item[] = [];
  worn = new Map<Wear, Item>();
  fresh = new Set<Item>();
  /** Swords were items once. Those an old save still holds are sold while it loads: the ash they gave, and the one that was worn. Both are gone the next time, because no sword is ever saved again. */
  sold = 0;
  oldArm: ArmId | null = null;
  protected revision = 0;
  get any() { return this.items.length + this.worn.size > 0; }
  get kit() { return SLOTS.map(s => this.worn.get(s.id)).filter(q => !!q); }
  get all() { return [...this.worn.values(), ...this.items]; }

  /** Accept the former overflow queue and the original reliquary, including duplicates. */
  load(s: string | null, old: string | null = null) {
    this.items = [];
    this.worn.clear();
    this.fresh.clear();
    this.sold = 0;
    this.oldArm = null;
    this.revision++;
    const sword = (it: Item) => ARM.has(it?.id) && [0, 1, 2].includes(it.q) && Array.isArray(it.m);
    const list = (q: unknown): Item[] => {
      const found: Item[] = Array.isArray(q) ? q : [];
      for (const it of found) if (sword(it)) this.sold += worthAsh(it);
      return found.map(real).filter(it => !!it);
    };
    try {
      if (s) {
        const q = JSON.parse(s), waiting = list(q.wait).reverse();
        this.items = waiting.concat(list(q.bag));
        this.fresh = new Set(waiting);
        if (Array.isArray(q.worn)) this.oldArm = (q.worn as Item[]).find(sword)?.id as ArmId ?? null;
        for (const it of list(q.worn)) {
          if (!this.worn.has(wearOf(it)) && !this.rival(it)) this.worn.set(wearOf(it), it);
          else this.items.push(it);
        }
      } else {
        const q = JSON.parse(old ?? '{}'), L = Array.isArray(q.items) ? q.items : [];
        const up = real(L[q.worn]);
        this.items = list(L.filter((_: unknown, i: number) => i !== q.worn || !up));
        if (up) this.worn.set('relic', up);
      }
    } catch { /* unreadable save */ }
  }
  get save() { return JSON.stringify({ bag: this.items, worn: [...this.worn.values()] }); }
  add(finds: Item[]) {
    this.items = finds.concat(this.items);
    this.fresh = new Set(finds);
    this.revision++;
  }
  wear(it: Item) {
    const s = wearOf(it), was = this.worn.get(s);
    if (was === it) {
      this.worn.delete(s);
      this.items.unshift(it);
    } else {
      const i = this.items.indexOf(it);
      if (i < 0) return false;
      this.items.splice(i, 1);
      const other = this.rival(it);
      if (other) { this.worn.delete(wearOf(other)); this.items.unshift(other); }
      if (was) this.items.unshift(was);
      this.worn.set(s, it);
    }
    this.fresh.delete(it);
    this.revision++;
    return true;
  }
  drop(it: Item) {
    const i = this.items.indexOf(it);
    if (i >= 0) this.items.splice(i, 1);
    else if (this.worn.get(wearOf(it)) === it) this.worn.delete(wearOf(it));
    else return false;
    this.fresh.delete(it);
    this.revision++;
    return true;
  }
  /** The Hallowed thing you would have to take off for this one. */
  rival(it: Item) { return PIECE.get(it.id)?.own ? [...this.worn.values()].find(q => q !== it && wearOf(q) !== wearOf(it) && PIECE.get(q.id)?.own) : undefined; }
  /** How many pieces of the First Watch you would have on with this one. */
  watch(it: Item) { return [...this.worn.values()].filter(q => wearOf(q) !== wearOf(it) && PIECE.get(q.id)?.set).length + 1; }
  /** What a card says about a thing, line by line, against what you wear in its place. */
  facts(it: Item, brief = false, compareRoll = true): Line[] {
    const slot = wearOf(it), p = PIECE.get(it.id), equipped = this.worn.get(slot);
    const worn = equipped === it ? undefined : equipped;
    const rows = compare(it, worn);
    const lines: Line[] = [];
    if (!p) lines.push({ s: mainOf(it), c: TXT, hi: '#ffffff' });
    else {
      const row = rows[0], d = row.value - row.old;
      const line: Line = { s: SLOT.get(slot)!.text.replace('{v}', String(row.value)), c: TXT, hi: '#ffffff' };
      if (compareRoll && worn) line.b = [d > 0 ? '+' + d : d < 0 ? String(d) : 'same', d > 0 ? UP : d < 0 ? DOWN : DIM];
      lines.push(line);
      if (p.rule) lines.push({ s: (brief && short[it.id]) || p.rule, c: '#e6eef4', hi: '#ffffff', gap: 5 });
    }
    for (const [i, m] of it.m.entries()) {
      if (p && m[0] === primary[slot]) continue; // already included in the total
      const patron = PATRONS[m[0].slice(2) as Patron];
      lines.push({ s: marked(m), c: markC(m[0]), hi: '#ffffff', k: patron ? 'relic' : 'virtue', gap: i ? 0 : 4 });
    }
    if (it.c) lines.push({ s: charmed(it.c), c: '#ffc35c', hi: HOT, gap: 5 });
    const other = this.rival(it);
    if (other) lines.push({ s: 'Only one Legendary. Removes ' + called(other) + '.', c: DOWN, hi: DOWN, gap: 5 });
    if (p?.set) {
      const n = this.watch(it);
      lines.push({ s: `${FIRST.name}, ${n} of 3`, c: QC[1], hi: QC[1], gap: 5 });
      lines.push({ s: n >= 3 ? FIRST.three.replace('{v}', String(FIRST.edge)) : FIRST.two.replace('{v}', String(FIRST.ward)),
        c: n > 1 ? TXT : DIM, hi: n > 1 ? '#ffffff' : DIM });
    } else if (worn && PIECE.get(worn.id)?.set && this.watch(worn) > 1) {
      lines.push({ s: `Lose the ${this.watch(worn)}-piece First Watch bonus.`, c: DOWN, hi: DOWN, gap: 5 });
    }
    return lines;
  }
}

/** A place is 0..4 for equipped slots, then 5..24 for the visible page.
 * Keep actions bound to item identity, including copies with identical rolls. */
export class Chest extends Store {
  look = 0;
  page = 0;
  private cached = -1;
  private list: Item[] = [];
  private sure: Item | null = null;
  private wheelTravel = 0;
  private lastWheel = -Infinity;

  get confirming() { return !!this.sure; }
  // The original wardrobe groups like pieces together, best rolls first.
  // Leave the stored list alone, including the order of identical finds.
  get results() {
    if (this.cached !== this.revision) {
      this.list = this.items.slice().sort((a,b) => slot(a) - slot(b) || b.q - a.q ||
        (b.v ?? 0) - (a.v ?? 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      this.cached = this.revision;
    }
    return this.list;
  }
  get pages() { return Math.max(1, Math.ceil(this.results.length / ROOM)); }
  get tray() { return this.results.slice(this.page * ROOM, (this.page + 1) * ROOM); }
  get it(): Item | null {
    return this.look < seats ? this.worn.get(SLOTS[this.look].id) ?? null : this.results[this.page * ROOM + this.look - seats] ?? null;
  }
  private locate(it: Item) {
    const index = this.results.indexOf(it);
    if (index >= 0) { this.page = Math.floor(index / ROOM); this.look = seats + index % ROOM; }
    else { this.page = Math.min(this.page, this.pages - 1); this.look = slot(it); }
  }
  enter() {
    this.sure = null;
    this.page = this.wheelTravel = 0;
    this.cached = -1;
    const find = this.results.find(it => this.fresh.has(it)) ?? this.results[0] ?? this.kit[0];
    if (find) this.locate(find);
    else this.look = 0;
  }
  turn(d: number) {
    this.cancel();
    this.page = Math.min(this.pages - 1, Math.max(0, this.page + d));
    this.look = this.results.length ? seats : 0;
  }
  wheel(pixels: number, time: number) {
    if (this.confirming || this.pages < 2) return false;
    if (time - this.lastWheel > 180 || pixels * this.wheelTravel < 0) this.wheelTravel = 0;
    this.lastWheel = time;
    this.wheelTravel += pixels;
    if (Math.abs(this.wheelTravel) < 70) return false;
    const prev = this.page;
    this.turn(Math.sign(this.wheelTravel));
    this.wheelTravel = 0;
    return prev !== this.page;
  }
  use() {
    const it = this.it;
    this.cancel();
    if (!it || !this.wear(it)) return false;
    this.locate(it);
    return true;
  }
  cancel() { this.sure = null; }
  burn() {
    const it = this.it;
    if (!it) return 0;
    if (this.sure !== it) { this.sure = it; return 0; }
    this.cancel();
    if (!this.drop(it)) return 0;
    if (this.look >= seats) {
      this.page = Math.min(this.page, this.pages - 1);
      this.look = this.results.length ? Math.min(this.look, seats + this.tray.length - 1) : slot(it);
    }
    return worthAsh(it);
  }
  move(dx: number, dy: number) {
    this.cancel();
    // The five worn slots form the top row, directly above the five columns.
    if (dx === 1 && this.look === seats + ROOM - 1 && this.page + 1 < this.pages) this.turn(1);
    else if (dx === -1 && this.look === seats && this.page) {
      this.turn(-1);
      this.look = seats + ROOM - 1;
    } else {
      const col = this.look % COLS + dx, row = Math.floor(this.look / COLS) + dy;
      if (col >= 0 && col < COLS && row >= 0 && row * COLS < seats + ROOM) this.look = row * COLS + col;
    }
  }
  kind(it: Item) { return `${QUALITY[it.q]} ${SLOT.get(wearOf(it))!.name.toLowerCase()}`; }
  tell() {
    const it = this.it;
    if (!it) return this.look < seats ? `${SLOTS[this.look].name} empty. ${WHY[SLOTS[this.look].id]}` : 'Empty slot.';
    const worn = this.worn.get(wearOf(it));
    const status = worn === it ? 'Equipped.' : '';
    return [called(it), this.kind(it), ...this.facts(it, false, false).map(l => l.s), status].filter(Boolean).join('. ').replaceAll('..', '.');
  }
}
