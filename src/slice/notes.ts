// The damage written over a fight. One number for one thing you did: a blow, or a fire that is still burning.
// Pure bookkeeping, no drawing, so `npm run check` can hold it to its promises.

/** What a hit reports. The same fields as the `hit` event of the rules. */
export interface Hit { x: number; z: number; d: number; src: string; id: number; crit: boolean; big: boolean; elite?: boolean; foe?: string }
/** One blow. `x, y` is the middle of its foot, in pixels on the flat floor, so the camera does not matter. */
export interface Note { x: number; y: number; w: number; v: number; s: string; c: string; crit: boolean; t: number; big: boolean; id: number; src: string }
export type Kind = 'head' | 'fire' | 'storm' | 'frost' | 'blood' | 'grave' | 'dash' | 'glass' | 'beam' | 'silver';
/** Something that keeps hurting: it counts up while it is fed, then lifts off. `id` is the Abbot's, or -1 for a crowd, giants and all. */
export interface Run { kind: Kind; id: number; x: number; y: number; tx: number; ty: number; w: number; v: number; shown: number; quiet: number; age: number; out: number; clear: boolean; put: boolean }
/** How a number is written: a great blow in display capitals, any blow of yours in the name face, a running total in the quiet reading face. */
export type Hand = 'great' | 'blow' | 'run';
/** How much is written, in the order it is saved. `Totals` adds a crowd up into one number, `Big hits` keeps third strikes, Judgment and critical hits, `Every hit` gives each enemy its own. */
export const TALLY = ['Off', 'Totals', 'Big hits', 'Every hit'] as const, DIGITS = ['Small', 'Normal', 'Large'] as const;
/** How tall each hand is, and which one is used at each size. */
export const TALLNESS: Record<Hand, number> = { great: 15, blow: 10, run: 8 }; const SCALE: Record<Hand, Hand>[] = [{ great: 'blow', blow: 'run', run: 'run' }, { great: 'great', blow: 'blow', run: 'run' }, { great: 'great', blow: 'great', run: 'blow' }];
/** What the screen looks like now. `cost` says how bad it would be to write there: 0 is free. */
export interface Page { width(s: string, hand: Hand): number; hero: [number, number]; aim: [number, number]; /** Words already standing there, such as STAGGERED. */ words: { x: number; y: number; w: number }[]; /** Left, top and right edge of what is on screen, clear of the clock. */ edge: [number, number, number]; warned(x: number, y: number): boolean }

export const KINDS: Record<string, Kind> = { burn: 'fire', field: 'fire', coals: 'fire', burst: 'fire', tongue: 'fire', zap: 'storm', ice: 'frost', steam: 'frost', bleed: 'blood', spirit: 'grave', ferry: 'grave', curse: 'grave', dash: 'dash', axe: 'blood', wheel: 'fire', spark: 'fire', fist: 'storm', splinter: 'frost', star: 'frost', likeness: 'blood', hands: 'grave', moth: 'fire', phoenix: 'fire', halo: 'storm', breath: 'frost', hound: 'grave', hunt: 'grave', head: 'head', skull: 'head', shade: 'head', twin: 'head', stake: 'fire', glass: 'glass', corner: 'storm', beam: 'beam', /* the dead who serve you, and silver */ bones: 'grave', boneburst: 'grave', giant: 'grave', silver: 'silver', chip: 'silver', ray: 'silver', meteor: 'silver', wound: 'silver' };
/** Seconds a blow stays, how far it rises, when a run is over, how long it may count, how long it takes to leave. */
export const NOTE = { stay: .75, great: 1.1, rise: 9, still: .5, most: 2.6, leave: .45, least: 10, crowd: 3, reach: 95 };
const MARK = 9, MERGE = .22, /* more than this on the screen and the oldest goes */ FULL = 80;
/** Where a number starts above each foe's foot. The Abbot's counts stand `SIDE` beside him, away from the hero, so they never hide his face. */
const TALL: Record<string, number> = { boss: 98, brute: 72, pall: 56, thur: 58, hearse: 64 }, SIDE = 46;

export class Notes {
  list: Note[] = []; runs: Run[] = []; /** Places in `TALLY` and `DIGITS`: what the player chose in the options. */ mode = 1; size = 1;
  hand(h: Hand): Hand { return SCALE[this.size][h]; }
  private high(h: Hand) { return TALLNESS[this.hand(h)]; }
  clear() { this.list = []; this.runs = []; }

  /** Everything that was hit in one step. `slam` is the third strike, whose total is written large, at the end of the blow. */
  add(hits: Hit[], page: Page, slam: { x: number; y: number } | null, sp: number) {
    const blows = new Map<string, Hit[]>(), few = this.mode === 2, each = this.mode === 3; if (few) hits = hits.filter(h => !KINDS[h.src] && (h.crit || h.src === 'cast' || !!slam && (h.src === 'strike' || h.src === 'stoke')));
    for (const h of hits) { /* a blow a ward stops in full is no number */ if (h.d <= 0) continue; const k = KINDS[h.src]; if (k) this.feed(k, h, page, sp); else { const s = h.src === 'stoke' ? 'strike' : h.src, L = blows.get(s); if (L) L.push(h); else blows.set(s, [h]); } }
    for (const [src, L] of blows) {
      const by = new Map<number, Hit>(); for (const h of L) { const q = by.get(h.id); if (q) { q.d += h.d; q.crit ||= h.crit; } else by.set(h.id, { ...h }); }
      const all = [...by.values()], great = all.filter(h => h.big || h.elite), small = all.filter(h => !h.big && !h.elite);
      for (const h of great) this.own(h, src, page, sp);
      if (each || small.length < NOTE.crowd) { for (const h of small) this.own(h, src, page, sp); continue; }
      const n = small.length, v = small.reduce((s, h) => s + h.d, 0), big = src === 'strike' && !!slam, crit = small.some(h => h.crit);
      this.write(big ? slam!.x : small.reduce((s, h) => s + h.x, 0) / n, big ? slam!.y : Math.min(...small.map(h => h.z * sp)) - 44, v, crit, big, -3, src, page, true);
    }
  }
  private own(h: Hit, src: string, page: Page, sp: number) {
    const m = this.list.find(n => n.id === h.id && n.src === src && n.t < MERGE); if (m) { m.v += h.d; m.crit ||= h.crit; m.s = String(m.v) + (m.crit ? '!' : ''); m.w = page.width(m.s, this.hand(m.big ? 'great' : 'blow')); m.t = Math.min(m.t, .06); return; }
    this.write(h.x, h.z * sp - (TALL[h.foe ?? ''] ?? 42), h.d, h.crit, false, h.id, src, page, h.big || !!h.elite);
  }
  private write(x: number, y: number, v: number, crit: boolean, big: boolean, id: number, src: string, page: Page, must: boolean) {
    const s = String(v) + (crit ? '!' : ''), w = page.width(s, this.hand(big ? 'great' : 'blow')), at = this.place(x, y, w, this.high(big ? 'great' : 'blow'), page, must); if (!at) return; if (this.list.length >= FULL) this.list.shift();
    this.list.push({ x: at[0], y: at[1], w, v, s, c: crit ? '#ffc35c' : big ? '#fff6d8' : '#ece9d8', crit, t: 0, big, id, src });
  }
  /** A tick joins the count of its kind: on the same great foe, or on the crowd near it. */
  private feed(kind: Kind, h: Hit, page: Page, sp: number) {
    const his = h.foe === 'boss', id = his ? h.id : -1, x = h.x + (his ? (page.hero[0] > h.x ? -SIDE : SIDE) : 0), y = h.z * sp - (his ? 58 : TALL[h.foe ?? ''] ?? 44), same = this.runs.filter(r => r.kind === kind && r.id === id && !r.out), near = same.map(r => [r, Math.hypot(r.tx - x, r.ty - y)] as const).sort((a, b) => a[1] - b[1])[0];
    if (near && (id >= 0 || near[1] < NOTE.reach || same.length > 1)) { const r = near[0], k = id >= 0 ? .5 : .18; r.v += h.d; r.quiet = 0; r.tx += (x - r.tx) * k; r.ty += (y - r.ty) * (id >= 0 ? .5 : y < r.ty ? .3 : .06); return; }
    this.runs.push({ kind, id, x, y, tx: x, ty: y, w: 0, v: h.d, shown: 0, quiet: 0, age: 0, out: 0, clear: false, put: false });
  }

  /** How bad it is to write here: over the hero, over a warning, over another number or your aim. */
  cost(x: number, y: number, w: number, h: number, page: Page, self?: Note | Run) {
    const l = x - w / 2 - 2, r = x + w / 2 + 2, t = y - h - NOTE.rise, b = y + 1, [hx, hy] = page.hero, [ax, ay] = page.aim, [el, et, er] = page.edge; let c = l < el || r > er || t < et ? 2 : 0;
    if (l < hx + 12 && r > hx - 12 && t < hy + 5 && b > hy - 46) c += 4; if (l < ax + 7 && r > ax - 7 && t < ay + 7 && b > ay - 7) c += 1;
    for (const q of [l, x, r]) if (page.warned(q, y - 4) || page.warned(q, y - 4 - NOTE.rise)) { c += 3; break; }
    const hit = (o: { x: number; y: number; w: number }, oh: number) => o !== self && l < o.x + o.w / 2 && r > o.x - o.w / 2 && t < o.y && b > o.y - oh - NOTE.rise;
    for (const q of page.words) if (hit(q, 15)) c += 2; for (const n of this.list) if (hit(n, this.high(n.big ? 'great' : 'blow'))) c += 1; for (const q of this.runs) if (q.put && q.clear && hit(q, this.high('run'))) c += 1; return c;
  }
  /** The nearest free place, or nothing. `must` takes the least bad one instead, for the numbers you are counting on. */
  private place(x: number, y: number, w: number, h: number, page: Page, must: boolean, self?: Run): [number, number] | null {
    const up = h + NOTE.rise + 2, by = Math.max(w + 5, 24); let best: [number, number] | null = null, low = 99;
    for (const [i, j] of [[0, 0], [-.6, .4], [.6, .4], [0, 1], [-1.1, 0], [1.1, 0], [-1, 1], [1, 1], [0, 2], [-1.8, .6], [1.8, .6], [-1, 2], [1, 2], [0, 3], [-2.6, 0], [2.6, 0], [-1, 3], [1, 3], [0, 4], [-2.6, 1.5], [2.6, 1.5], [0, 5]] as const) { const q: [number, number] = [x + i * by, y - j * up], c = this.cost(q[0], q[1], w, h, page, self); if (!c) return q; if (c < low) { low = c; best = q; } }
    /* each enemy its own: they may touch, but never cover you or a warning */ return must || this.mode === 3 && low < 3 ? best : null;
  }

  update(dt: number, page: Page) {
    for (const n of this.list) { n.t += dt; /* a warning that opens under a small number sends it away */ if (!n.big && this.over(n, page) || this.under(n, page)) n.t += dt * 3; }
    this.list = this.list.filter(n => n.t < (n.big ? NOTE.great : NOTE.stay));
    for (const r of this.runs) {
      r.quiet += dt; r.age += dt; r.shown = Math.min(r.v, r.shown + Math.max(1, (r.v - r.shown) * Math.min(1, dt * 14))); r.w = page.width(String(Math.round(r.shown)), this.hand('run')) + MARK; if (r.out) { r.out += this.under(r, page) ? dt * 4 : dt; r.shown = r.v; continue; }
      if (r.quiet > NOTE.still || r.age > NOTE.most) { r.out = dt; r.shown = r.v; if (r.v < NOTE.least) r.out = 99; continue; }
      if (r.v < NOTE.least) continue; if (r.put && r.clear && Math.hypot(r.tx - r.x, r.ty - r.y) < 46 && !this.cost(r.x, r.y, r.w, this.high('run'), page, r)) continue;
      const at = this.place(r.tx, r.ty, r.w, this.high('run'), page, r.id >= 0, r); if (at) { [r.x, r.y] = at; r.put = true; } r.clear = !!at;
    }
    this.runs = this.runs.filter(r => r.out < NOTE.leave);
  }
  private over(n: Note, page: Page) { const [hx, hy] = page.hero, y = n.y - this.lift(n) - 4; return Math.abs(n.x - hx) < 10 + n.w / 2 && y < hy && y > hy - 42 || page.warned(n.x, y); }
  /** A word came down on top of it. */
  private under(n: { x: number; y: number; w: number }, page: Page) { return page.words.some(q => Math.abs(q.x - n.x) < (q.w + n.w) / 2 && n.y > q.y - 22 && n.y - 17 < q.y); }
  /** How far a number has risen. */
  lift(n: Note) { const k = Math.min(1, n.t / (n.big ? NOTE.great : NOTE.stay)); return NOTE.rise * (1 - Math.pow(1 - k, 3)); }
}
