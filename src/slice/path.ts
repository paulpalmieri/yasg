// The talents of the four classes, side by side. Every tree can always be spent on, and everything is free to change between runs. What a talent does is said beside it when you point at it.
// The trees are drawn in the finer pixels of the corners, so that they can be small. What is written on the page, and the tip, lie over them in the page's own pixels.
import { PATRONS, type Patron } from '../sim/data.ts';
import { above, DEEP, DEPTHS, GATE, KIN, ONCE, opened, points, rankOf, ranks, ROWS, says, settle, WAYS, type Gift, type Walk, type Way } from '../sim/ways.ts';
import { beside, HEADS, next, PLATE, plan, ROADS, seatAt, SEATS, trace, type Box, type Plan, type Road, type XY } from './pathmap.ts';
import type { Hud } from './hud'; import { aloud } from './inks.ts';

const INK = '#07060c', TXT = '#ece9d8', DIM = '#8c97a3', LT = '#eabd4f', HOT = '#fff0ae', FAINT = '#6c6d74', /** A point can go here. */ FREE = '#c4dc84', /** What is still missing. */ NEED = '#ef8a5a';
/** The colours of each class, from its shadow to its light: those of its icons. */
const FLOW: Record<string, string[]> = { headsman: ['#5a1220', '#9c1f30', '#d8404a', '#ff9a8c'], inquisitor: ['#3f3057', '#8059a6', '#d4a6ea', '#fbe4f6'], gravecaller: ['#344129', '#6f8843', '#c0e274', '#f2fbc0'], exorcist: ['#17435c', '#3490a4', '#8cebe4', '#e4fff8'] };
/** What the elements are called in the texts of the talents. */
const ELEMENT: Record<Patron, string> = { ember: 'Fire', storm: 'Lightning', pale: 'Frost', martyr: 'Blood', grave: 'Spirit' };
/** How much of its class's colour lies over the black behind a tree: one flat tone. */ const HUE = .16;
/** What runs in the connections, in pixels of the page: how fast, how far apart its lights are, a long one and a short one ahead of it, and how fast it fills a new connection. */ const LIQUID = { speed: 26, gap: 46, lights: [[0, 11], [13, 16]], pour: 190 } as const;
/** An empty connection, from its bed to its edge, and the same for one you point at. */ const DRY = [['#0d0b13', '#3d3a46'], ['#1b1822', '#918d98']];
/** Seconds a question waits for its second press. */ const ASK = 4;
const pts = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`, clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** One paragraph of a tip. */
export interface Line { s: string; c: string; /** The colour of the numbers in it. */ hi?: string; /** The large letters of a name. */ bold?: boolean; /** Air above it. */ gap?: number; /** Has buttons in it, `{ok}`, and is never broken. */ rich?: boolean; /** Stands at the right end of the same line. */ tag?: [string, string] }
/** What an action of this page did: a rank learned, points taken back, a question asked, another tree looked at, or nothing. */
export type Did = 'lit' | 'back' | 'ask' | 'turn' | '';

export class PathPage {
  H: Hud;
  /** The class you played last. */ on = '';
  merit: Record<string, number> = {};
  /** The talents of every class. Two ranks of one are the same name twice. */ got: Record<string, string[]> = {};
  /** What you point at, or where the keys are: a place in `SEATS`. */ look = 0;
  /** Kept from older saves. */ seen = 0;
  /** What was learned last, when, and whether it has all its ranks now. */ private hit = { id: '', t: -9, full: false };
  /** Something was asked and waits for a second press. */ private ask = { what: '', t: -9, n: 0 };
  /** A press on something that cannot be learned: what it needs lights up. */ private no = -9;
  /** The class the page was opened for. It wears the brighter frame. */ private mine = '';
  /** How far the row of trees is moved to the left, and where it is going. */ private pan = { x: 0, to: 0, t: 0, show: -1 };
  private P: Plan | null = null;
  /** The hand that drags it. */ private grip: { x: number; to: number; id: string; far: boolean } | null = null;
  /** A finger is used and not a mouse: the tip it opened stays, and has buttons. */ private finger = false; private tapped = -1;
  constructor(H: Hud) { this.H = H; }

  // ---------------------------------------------------------------- what you have
  /** Which tree the page is at. */ get at() { return SEATS[this.look].at; }
  get way(): Way { return WAYS[this.at]; }
  /** What was learned in a tree. */ private has(w: Way) { return this.got[w.id] ??= []; }
  private earned(w: Way) { return this.saved ? DEEP : points(this.merit[w.id] ?? 0); }
  /** Points of a class that are not spent. */ private spare(w: Way) { return this.earned(w) - this.has(w).length; }
  /** Another rank of this can be had, points aside. */ private room(w: Way, g: Gift) { return rankOf(this.has(w), g.id) < ranks(g) && opened(this.has(w), g, w); }
  private can(w: Way, g: Gift) { return this.spare(w) > 0 && this.room(w, g); }
  /** Points of a class that can be spent now, 0 when there is nothing to buy. */
  free(way: string) { const w = WAYS.find(q => q.id === way); return w && w.gifts.some(g => this.can(w, g)) ? this.spare(w) : 0; }
  /** The same for all classes together. */ get waiting() { return WAYS.reduce((n, w) => n + this.free(w.id), 0); }
  /** Something here waits for you. */ get ready() { return this.waiting > 0; }
  /** What goes into a run as this class. */ walkAs(way: string): Walk { return { way, got: [...this.got[way] ?? []] }; }
  /** A run as the class you played last is over. Returns how many points it brought. Nothing is earned with borrowed points. */
  earn(n: number) { const w = WAYS.find(q => q.id === this.on); if (!w || this.saved) return 0; const was = points(this.merit[w.id] ?? 0); this.merit[w.id] = (this.merit[w.id] ?? 0) + n; return points(this.merit[w.id]) - was; }

  load(s: string | null) {
    try {
      const q = JSON.parse(s ?? '{}'); /* what was earned on a class that has another name now */ for (const [was, now] of Object.entries(ONCE)) { if (q.merit?.[was]) q.merit[now] = Math.max(q.merit[now] || 0, q.merit[was]); if (q.on === was) q.on = now; }
      this.saved = null; this.seen = Number(q.seen) || 0; this.on = WAYS.some(w => w.id === q.on) ? q.on : '';
      for (const w of WAYS) { this.merit[w.id] = Math.max(0, Math.min(1e6, Math.floor(Number(q.merit?.[w.id])) || 0)); this.got[w.id] = settle(w, q.got?.[w.id], points(this.merit[w.id])); }
    } catch { /* a broken save starts over */ }
  }
  /** What is written down is always what the player earned, never what is being tried out. */
  get save() { return JSON.stringify({ on: this.on, merit: this.merit, got: this.saved ?? this.got, seen: this.seen }); }
  /** For trying builds: every class has all its points. What the player had waits here and comes back untouched. */ private saved: Record<string, string[]> | null = null; private tried: Record<string, string[]> | null = null;
  get all() { return !!this.saved; }
  set all(on: boolean) {
    if (on === this.all) return; const copy = (q: Record<string, string[]>) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, [...v]]));
    if (on) { this.saved = this.got; this.got = this.tried ?? copy(this.got); } else { this.tried = this.got; this.got = this.saved!; this.saved = null; }
    this.hit.t = this.ask.t = -9;
  }

  // ---------------------------------------------------------------- what you do
  /** Everything a press on this page can mean. `way12` is a press on that seat, `unway12` takes a rank back from it, `use` and `undo` do the same where the keys are, `reset` empties that tree and `reset2` another, `turn2` moves to a tree. */
  act(id: string): Did {
    const n = +id.replace(/^\D+/, ''), seat = SEATS[n];
    if (id === 'use') return this.use(); if (id === 'undo') return this.undo(); if (id === 'reset') return this.reset(this.at);
    if (/^(un)?way\d+$/.test(id) && seat) { this.point(n); return id[0] === 'u' ? this.undo() : this.use(); }
    if (/^reset\d$/.test(id)) return this.reset(n); if (/^turn\d$/.test(id)) { this.turn(n); return 'turn'; } return '';
  }
  /** Looks at something else. A question about the last one is over. */
  private point(i: number) { if (i !== this.look) this.ask.t = -9; this.look = i; }
  /** Learns a rank of what you look at. */
  use(): Did {
    const { way: w, g } = SEATS[this.look]; this.ask.t = -9; if (!g) return ''; if (!this.can(w, g)) { this.no = this.H.v.t; return ''; }
    this.got[w.id] = [...this.has(w), g.id]; this.hit = { id: g.id, t: this.H.v.t, full: rankOf(this.has(w), g.id) >= ranks(g) }; return 'lit';
  }
  /** What is left when one rank of this is taken back: whatever stood on it goes too. */
  private without(w: Way, g: Gift) { const L = [...this.has(w)]; L.splice(L.lastIndexOf(g.id), 1); return settle(w, L, 99); }
  private asked(what: string, n = 0) { const yes = this.asking === what; this.ask = yes ? { what: '', t: -9, n: 0 } : { what, t: this.H.v.t, n }; return yes; }
  /** The question that still waits. */ private get asking() { return this.ask.what && this.H.v.t - this.ask.t < ASK ? this.ask.what : ''; }
  /** Takes one rank back. If others stood on it, it asks first. */
  undo(): Did {
    const { way: w, g } = SEATS[this.look]; if (!g || !this.has(w).includes(g.id)) return '';
    const L = this.without(w, g), more = this.has(w).length - 1 - L.length; if (more > 0 && !this.asked('undo' + g.id, more)) return 'ask'; this.ask.t = -9; this.got[w.id] = L; if (this.hit.id === g.id) this.hit.t = -9; return 'back';
  }
  /** All points of one class back. The first press only asks. */
  reset(at = this.at): Did { const w = WAYS[at]; if (!w || !this.has(w).length) return ''; if (!this.asked('reset' + at)) return 'ask'; this.got[w.id] = []; this.hit.t = -9; return 'back'; }
  /** Goes to another tree. */
  turn(n: number) { n = (n + WAYS.length) % WAYS.length; this.point(this.first(n)); this.tapped = -1; this.pan.show = n; }
  /** Where the keys start in a tree: on the first talent a point can go into, or on its ability. */
  private first(at: number) { const w = WAYS[at], i = w.gifts.findIndex(g => this.can(w, g)); return HEADS[at] + i + 1; }
  /** Opens at a class: the one that is asked for, or the one you played last. */
  enter(way = this.on) { const n = Math.max(0, WAYS.findIndex(w => w.id === way)); this.mine = WAYS[n].id === way ? way : ''; this.ask.t = this.no = this.hit.t = -9; this.tapped = -1; this.grip = null; this.turn(n); this.pan.t = -1; }
  /** Up and down go from row to row, left and right through all four trees. */
  move(dx: number, dy: number) { this.point(next(this.look, Math.sign(dx), Math.sign(dy))); this.pan.show = this.at; }

  // ---------------------------------------------------------------- moving the row
  private set to(n: number) { this.pan.to = Math.max(0, Math.min(this.P?.max ?? 0, n)); this.pan.show = -1; }
  /** The wheel, in pixels of the page. True if there is anything to move. */
  wheel(d: number) { if (!this.P?.max) return false; this.to = this.pan.to + d * .8; return true; }
  get held() { return !!this.grip; }
  /** A finger can pull the row anywhere, a mouse only between the talents. True if the press belongs to the page now, and the button waits until it is let go. */
  grab(id: string, x: number, y: number, finger: boolean) {
    this.finger = finger; const p = this.P; if (!p || y >= p.foot || !(finger || !id && p.max > 0)) return false; this.grip = { x, to: this.pan.to, id, far: false }; return true;
  }
  pull(x: number) { const g = this.grip; if (!g) return; if (Math.abs(x - g.x) > 4) g.far = true; if (g.far && this.P?.max) { this.to = g.to + g.x - x; this.pan.x = this.pan.to; } }
  /** Lets go. Returns what was tapped: a finger looks first and learns with the second tap. */
  drop() {
    const g = this.grip; this.grip = null; if (!g || g.far) return ''; if (!this.finger || !g.id.startsWith('way')) { if (!/^(use|undo)$/.test(g.id)) this.tapped = -1; return g.id; }
    const i = +g.id.slice(3); if (this.tapped !== i) { this.tapped = i; this.point(i); return ''; } return g.id;
  }

  // ---------------------------------------------------------------- what is said
  /** Why no further rank can be had, or nothing if only a point is missing. */
  private why(w: Way, g: Gift): string[] {
    const L = this.has(w), n = GATE * (g.row - 1), have = above(L, g.row, w), q = g.needs ? w.gifts.find(x => x.id === g.needs)! : null, o: string[] = [];
    if (q && rankOf(L, q.id) < ranks(q)) o.push(ranks(q) > 1 ? `Needs ${pts(ranks(q))} in ${q.name}` : `Needs ${q.name}`); if (have < n) o.push(`Needs ${have}/${n} points in the rows above`); return o;
  }
  /** How far the next point of a class is. */
  private ahead(w: Way) { const n = this.earned(w), b = DEPTHS[n], left = b ? Math.ceil(b - (this.merit[w.id] ?? 0)) : 0; return this.saved ? 'Debug: all points' : !b ? 'All points earned' : n || this.merit[w.id] ? `Next point: play ${clock(left)} more` : `First point: play ${clock(left)}`; }
  private hint(can: boolean, some: boolean): Line[] {
    if (this.finger) return []; if (this.H?.dev !== 'mouse' && this.H?.dev) { const s = [can ? '{ok}Learn' : '', some ? '{t}Take back' : ''].filter(Boolean).join('   '); return s ? [{ s, c: can ? FREE : DIM, gap: 5, rich: true }] : []; }
    return [...can ? [{ s: 'Click to learn', c: FREE, gap: 4 }] : [], ...some ? [{ s: 'Right click to take back', c: DIM, gap: can ? 0 : 4 }] : []];
  }
  /** Everything the tip says about a seat. */
  tip(i: number): Line[] {
    const { way: w, g } = SEATS[i], o: Line[] = [];
    if (!g) {
      const [a, b] = w.kin, A = PATRONS[a].ramp, B = PATRONS[b].ramp, n = this.earned(w); o.push({ s: w.heart.name, c: '#ffffff', bold: true }, { s: 'Class ability, always active', c: LT }, { s: w.heart.text, c: TXT, hi: LT, gap: 3 });
      o.push({ s: `+${KIN}% ${ELEMENT[a].toLowerCase()} damage`, c: A[3], gap: 3 }, { s: `Talents: ${ELEMENT[a].toLowerCase()} and ${ELEMENT[b].toLowerCase()}`, c: B[3] }); return [...o, { s: DEPTHS[n] || this.saved ? `${n} of ${pts(DEEP)} earned` : `All ${pts(DEEP)} earned`, c: DIM, gap: 3 }, ...(DEPTHS[n] || this.saved ? [{ s: this.ahead(w), c: DIM }] : [])];
    }
    const L = this.has(w), n = rankOf(L, g.id), R = ranks(g), why = this.why(w, g), full = n >= R, can = this.can(w, g), E = g.el ? PATRONS[g.el].ramp : null, asks = this.asking === 'undo' + g.id;
    o.push({ s: g.name, c: E ? E[3] : '#ffffff', bold: true }, { s: `Rank ${n}/${R}`, c: full ? LT : can || n ? FREE : DIM, tag: g.el ? [ELEMENT[g.el], E![2]] : undefined });
    if (!full) for (const s of why) o.push({ s, c: this.H?.v && this.H.v.t - this.no < .16 ? '#ffffff' : NEED });
    o.push({ s: says(g, n), c: n || can ? TXT : '#b9b6aa', hi: E ? E[3] : LT, gap: 3 }); if (n && !full) { const [, sign, unit] = g.text.match(/([+-]?)\{\}([%s]?)/)!; o.push({ s: `Next rank: ${sign}${g.v![n]}${unit}`, c: FREE, hi: '#ffffff', gap: 2 }); }
    if (asks) return [...o, { s: `This also takes back ${pts(this.ask.n)} that need it. ${this.finger ? 'Tap again.' : this.H.dev === 'mouse' ? 'Right click again.' : 'Press again.'}`, c: NEED, hi: NEED, gap: 4 }, ...this.H.dev === 'mouse' ? [] : [{ s: '{t}Take them back', c: NEED, gap: 4, rich: true }]];
    if (!full && !why.length && this.spare(w) < 1) o.push({ s: `${this.earned(w) ? 'No points left. ' : ''}${this.ahead(w)}.`, c: DIM, hi: DIM, gap: 3 }); return [...o, ...this.hint(can, n > 0)];
  }
  /** The same for screen readers. */
  tell() {
    const { way: w } = SEATS[this.look]; if (this.asking.startsWith('reset')) return `Take back all points of ${WAYS[+this.asking.slice(5)].name}? Press again.`;
    const s = this.tip(this.look).filter(l => !l.rich && !/lick to /.test(l.s)).map(l => aloud(l.s).replace(/([^.?])$/, '$1.')).join(' '); return `${w.name}. ${s} ${pts(this.spare(w))} to spend.`;
  }

  // ---------------------------------------------------------------- how it looks
  draw() {
    const { H } = this, { v, W } = H, { per } = v.R, t = v.t, q = this.pan, p = this.P = plan(W, H.H, per), k = 1 - Math.pow(1 - Math.min(1, H.in / .3), 3), F = (n: number) => Math.round(n * per); v.R.under = true; v.R.clip = null;
    /* where the row is */ const gone = Math.max(0, Math.min(.05, t - q.t)); if (q.show >= 0) { const b = p.panels[q.show]; this.to = q.t < 0 ? b.x - p.panels[0].x : Math.max(b.x + b.w + 24 - W, Math.min(q.to, b.x - 24)); } q.to = Math.max(0, Math.min(p.max, q.to)); q.x += (q.to - q.x) * (1 - Math.exp(-gone * 15)); if (Math.abs(q.to - q.x) < .5 || q.t < 0) q.x = q.to; q.t = t;
    /* what is pointed at */ const mouse = H.dev === 'mouse', far = !!this.grip?.far; if (mouse && !this.grip && !this.finger && H.hot.startsWith('way')) this.point(+H.hot.slice(3)); if (!mouse) this.tapped = -1, this.finger = false; const now = far ? -1 : !mouse ? this.look : this.finger ? this.tapped : H.hot.startsWith('way') ? this.look : -1;
    H.dim(.84 * Math.min(1, H.in / .2), true);
    if (p.title) v.big('TALENTS', W >> 1, 7); else v.name('Talents', W >> 1, 5, TXT, 1); if (!mouse && W > 330) H.rich('{turn}Next class', Math.min(W, p.panels[3].x - q.x + p.panels[3].w) - 6, p.title ? 14 : 6, DIM, 2);
    const drop = Math.round((1 - k) * 12 * per); WAYS.forEach((w, i) => { const b = p.panels[i], x = b.x - q.x; if (x > W || x + b.w < 0) return; H.sharp.push(() => this.tree(p, i, F(x), F(b.y) + drop, F(b.w), F(b.h), now)); if (k > .5) this.head(p, i, x, b.y + drop / per, b.w, now); });
    if (p.max) this.edges(p); if (now >= 0 && k > .8) this.card(p, now);
  }
  /** The name of a class, what is spent and what is left, and the button that takes it all back. Everything that can be pointed at in its tree. */
  private head(p: Plan, i: number, x: number, y: number, w: number, now: number) {
    const { H } = this, { v } = H, W = WAYS[i], n = this.has(W).length, left = this.free(W.id), hot = now === HEADS[i], tx = Math.round(x + 8 + this.crest(p)), room = x + w - 8 - tx, long = WAYS.every(q => v.nameW(q.name) + 18 <= room), name = long ? W.name : W.name.replace(/^The /, ''), some = n > 0, asks = this.asking === 'reset' + i; x = Math.round(x);
    H.btn('way' + HEADS[i], x, y, w, p.head); v.name(name, tx, y + 6, hot ? HOT : '#ffffff'); if (some) { if (v.nameW(name) + 18 <= room) v.name(String(n), x + w - 8, y + 6, LT, 2); else v.text(String(n), x + w - 8, y + 7, LT, 2); }
    v.text(left ? `${left} to spend` : some ? this.spare(W) ? pts(this.spare(W)) + ' left' : 'All spent' : 'No points yet', tx, y + 17, left ? FREE : FAINT); if (some) { const word = asks ? 'Sure?' : 'Reset', key = '{x}' + word, s = H.dev !== 'mouse' && i === this.at && H.richW(key) + 52 < room ? key : word, tw = H.richW(s), o = H.btn('reset' + i, x + w - 12 - tw, y + 14, tw + 10, 13); H.rich(s, x + w - 8, y + 17, asks ? NEED : o ? HOT : FAINT, 2); }
    /* the talents */ const r = Math.ceil(p.R / p.per) + 2; SEATS.forEach((s, j) => { if (s.at !== i || !s.g) return; const [a, b] = seatAt(p, s.g); H.btn('way' + j, x + a / p.per - r, y + b / p.per - r, r * 2, r * 2); });
  }
  /** How wide the picture of a class is in the head of its tree. */
  private crest(p: Plan) { return Math.ceil((p.per > 1.2 ? 30 : 22) / p.per); }
  /** One tree, in finer pixels. */
  private tree(p: Plan, at: number, x: number, y: number, w: number, h: number, now: number) {
    const { H } = this, { v } = H, W = WAYS[at], C = FLOW[W.id], { per } = p, F = (n: number) => Math.round(n * per), top = F(p.head), t = v.t, near = now >= 0 && SEATS[now].at === at ? SEATS[now].g : null;
    /* black, with a little of the colour of the class in it */ v.rect(x, y, w, h, INK); v.rect(x + 4, y + top, w - 8, h - top - 4, C[0], HUE); H.carved(x, y, w, h, this.mine === W.id ? 'gold' : 'bronze');
    /* the head: darker, and under it how far the next point is */ v.rect(x + 4, y + 4, w - 8, top - 4, INK, .5); { const n = this.earned(W), a = DEPTHS[n - 1] ?? 0, b = this.saved ? 0 : DEPTHS[n], u = b ? ((this.merit[W.id] ?? 0) - a) / (b - a) : 1, s = per > 1.2 ? 3 : 2; v.rect(x + 4, y + top - 1, w - 8, s + 2, INK); v.rect(x + 4, y + top, w - 8, s, '#1b1922'); v.rect(x + 4, y + top, (w - 8) * u, s, C[1]); v.rect(x + 4, y + top, (w - 8) * u, 1, C[2]); }
    { const n = per > 1.2 ? 30 : 22, cx = x + F(5) + n / 2, cy = y + (top >> 1) + 1, hot = now === HEADS[at], f = n === 30 ? H.fx('slot_gold') : H.fx('slab_nook_s_gold'); if (hot) v.line(f, cx - n / 2, cy - n / 2, cy, [1, .94, .68]); v.icon((n === 30 ? 'i_' : 'slab_s_') + W.heart.id, cx, cy); v.spr(f, cx - n / 2, cy - n / 2); }
    /* connections lie under the frames. The ones you point at come last, over the others */ const L = this.has(W), mine = (r: Road) => !!near && (r.from === near || r.to === near), full = (g: Gift) => rankOf(L, g.id) >= ranks(g); const pipes = ROADS[at].map(r => ({ r, lit: mine(r), paint: this.pipe(trace(p, r), x, y, per, C, full(r.from), mine(r), r.from.id === this.hit.id ? (t - this.hit.t) * LIQUID.pour * per : 1e9) })).sort((a, b) => +a.lit - +b.lit);
    /* those that leave the same talent are painted layer by layer, so that they part cleanly */ const from = new Set(pipes.map(q => q.r.from)); for (const lit of [false, true]) for (const g of from) { const S = pipes.filter(q => q.r.from === g); if (S.some(q => q.lit) === lit) for (let k = 0; k < 3; k++) for (const q of S) q.paint[k](); }
    const kin = new Set<Gift>(); for (const r of ROADS[at]) if (mine(r)) kin.add(r.from === near ? r.to : r.from); const spare = this.spare(W) > 0; SEATS.forEach((s, j) => { if (s.at !== at || !s.g) return; const [a, b] = seatAt(p, s.g); this.seat(p, s.g, x + a, y + b, { n: rankOf(L, s.g.id), open: opened(L, s.g, W), can: spare && this.room(W, s.g), hot: j === now, kin: kin.has(s.g) }); });
    const since = t - this.hit.t, g = since < .5 && W.gifts.find(q => q.id === this.hit.id); if (g) { const [a, b] = seatAt(p, g); this.burst(x + a, y + b, p.R, since / .5, this.hit.full ? 1 : .65, C); }
  }
  /** One talent: its frame says what can be done, its picture whether you have it. */
  private seat(p: Plan, g: Gift, x: number, y: number, o: { n: number; open: boolean; can: boolean; hot: boolean; kin: boolean }) {
    const { v } = this.H, { R, cut } = p, m = ranks(g), full = o.n >= m, metal = full ? 'gold' : o.can ? 'green' : o.n ? 'iron' : 'bare', f = this.H.fx(`slab_nook_${cut}_${metal}`), young = g.id === this.hit.id && v.t - this.hit.t < .09, Y = o.hot ? y - 1 : y;
    if (o.hot) v.rect(x - R + 1, y + R - 1, R * 2, 2, INK, .8); if (o.hot || o.kin) v.line(f, x - R, Y - R, y, o.hot ? [1, 1, 1] : [.93, .74, .36], o.hot ? 1 : .7);
    const pic = v.a.fx[`slab_${cut}_${g.id}`], k = o.n ? [1, 1, 1] : o.can ? [.86, .86, .86] : o.open ? [.52, .52, .56] : [.27, .28, .34], up = o.hot ? 1.22 : 1; if (pic) { const q = v.a.frames[pic.f[0][0]]; v.R.push(x - (q[2] >> 1), Y - (q[3] >> 1), q[2], q[3], q[0], q[1], k[0] * up, k[1] * up, k[2] * up, 1, 0, 0, y); } else v.rect(x - R + 3, Y - R + 3, R * 2 - 6, R * 2 - 6, '#1b1922');
    v.spr(f, x - R, Y - R, young ? 1 : 0); if (!o.open && !o.n || m < 2) return;
    /* its ranks */ const s = `${o.n}/${m}`, w = v.textW(s) + 5, X = x + R - PLATE.in, T = y + R - PLATE.up; v.rect(X, T, w, PLATE.h, INK); v.rect(X + 1, T + 1, w - 2, PLATE.h - 2, full ? '#4a2f10' : o.can ? '#23331b' : '#1d1b24'); v.text(s, X + 3, T + 2, full ? '#ffdf86' : o.can ? '#d5f08e' : o.n ? '#d9d6ca' : '#8b8791', 0, false);
  }
  /** A connection: an empty channel until the talent it comes from has all its ranks. Then the colour of the class pours in and keeps running, a long light and a short one ahead of it. Returned in three layers: its outline, its walls, and what is in it. */
  private pipe(P: XY[], x: number, y: number, per: number, C: string[], open: boolean, lit: boolean, far: number): (() => void)[] {
    const { v } = this.H, n = P.length - 1, [a, b] = P[n], [c, d] = P[n - 1], side = b === d ? Math.sign(a - c) : 0, tip = Math.min(5, Math.max(2, Math.abs(a - c) + Math.abs(b - d) - 1)), S = P.map(q => [...q] as XY); if (side) S[n][0] -= side * tip; else S[n][1] -= tip;
    /* the part between two distances from its start, round every corner */
    const run = (wide: number, col: string, from = 0, to = 1e9) => { const h = wide / 2; let D = 0; for (let i = 0; i < n; i++) { const [x0, y0] = S[i], [x1, y1] = S[i + 1], len = Math.abs(x1 - x0) + Math.abs(y1 - y0), A = Math.max(i ? -h : 0, from - D), B = Math.min(len + (i < n - 1 ? h : 0), to - D), ux = Math.sign(x1 - x0), uy = Math.sign(y1 - y0); D += len; if (B <= A) continue; if (ux) v.rect(x + (ux > 0 ? x0 + A : x0 - B), y + y0 - h, B - A, wide, col); else v.rect(x + x0 - h, y + (uy > 0 ? y0 + A : y0 - B), wide, B - A, col); } };
    const head = (out: number, col: string) => { for (let i = -out; i < tip; i++) { const h = Math.max(1, Math.min(tip, tip - i)) + out; if (side) v.rect(x + a + side * (i - tip) - (side < 0 ? 1 : 0), y + b - h, 1, h * 2, col); else v.rect(x + a - h, y + b - tip + i, h * 2, 1, col); } };
    const [bed, edge] = DRY[+lit], up = +lit, all = S.reduce((l, [q, r], i) => (i ? l + Math.abs(q - S[i - 1][0]) + Math.abs(r - S[i - 1][1]) : 0), 0), there = open && far >= all;
    return [() => { run(6, INK); head(1, INK); }, () => { run(4, edge); if (open) run(4, C[up], 0, far); head(0, there ? C[2 + up] : edge); }, () => {
      run(2, bed); if (!open) return; run(2, C[1 + up], 0, far); /* it is in step with the ones above and below it */ const { gap, speed, lights } = LIQUID, g = gap * per, end = Math.min(all, far), s0 = (((this.H.v.t * speed * per - P[0][1] - P[0][0] * .6) % g) + g) % g; for (let s = s0 - g; s < end; s += g) for (const [i, j] of lights) run(2, C[2 + up], Math.round(s + i * per), Math.min(end, Math.round(s + j * per)));
      if (!there) run(4, C[3], Math.max(0, far - 4), far);
    }];
  }
  /** A rank is learned: a square of light opens round the frame, and splinters of it fly off and fall. */
  private burst(x: number, y: number, R: number, p: number, big: number, C: string[]) {
    const { v } = this.H, e = 1 - (1 - p) ** 3, r = R + 1 + e * 20 * big, c = p < .25 ? '#ffffff' : p < .55 ? C[3] : p < .8 ? C[2] : C[1];
    if (p < .85) { const n = (1 - p) * r * .8; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { v.rect(a < 0 ? x - r : x + r - n, y + b * r - 1, n, 2, c); v.rect(x + a * r - 1, b < 0 ? y - r : y + r - n, 2, n, c); } }
    for (let j = 0; j < 16 * big; j++) { const a = j * 2.4 + 1, s = (32 + j % 5 * 11) * big, n = p < .45 ? 3 : p < .75 ? 2 : 1; v.rect(x + Math.sin(a) * (R + s * e), y + Math.cos(a) * (R + s * e * .85) + 22 * p * p, n, n, C[p < .3 ? 3 : p < .7 ? 2 : 1]); }
  }
  /** The row goes on at this side: it falls into the dark there, and an arrow goes on to the next tree. */
  private edges(p: Plan) {
    const { H } = this, { v, W } = H, q = this.pan, y0 = p.panels[0].y - 2, h = p.panels[0].h + 4, bob = Math.floor(v.t * 2) % 2, X = (i: number) => p.panels[i].x - q.x;
    for (const s of [-1, 1]) {
      if (s < 0 ? q.x < 2 : q.x > p.max - 2) continue; const cut = p.panels.flatMap((b, i) => ((s < 0 ? X(i) < -2 : X(i) + b.w > W + 2) ? [i] : [])), to = s < 0 ? cut[cut.length - 1] : cut[0]; if (to === undefined) continue;
      for (let i = 1; i < 6; i++) v.rect(s < 0 ? 0 : W - i * 4, y0, i * 4, h, INK, .28); const hot = H.btn('turn' + to, s < 0 ? 0 : W - 20, y0, 20, h), x = s < 0 ? 4 - bob : W - 5 + bob, y = y0 + (h >> 1);
      for (let i = -1; i < 7; i++) v.rect(x - s * i, y - i - 1, 1, i * 2 + 3, INK); for (let i = 0; i < 6; i++) v.rect(x - s * i, y - i, 1, i * 2 + 1, hot ? HOT : LT);
    }
  }
  /** Where the tip of a seat opens, and its lines, broken to fit. */
  open(p: Plan, i: number) {
    const { H } = this, { v, W } = H, { at, g } = SEATS[i], b = p.panels[at], x = Math.round(b.x - this.pan.x), r = Math.ceil(p.R / p.per) + 1, lines = this.tip(i), w = Math.min(W - 6, 172), iw = w - 16;
    let box: Box = { x: Math.max(0, x), y: b.y, w: Math.min(W, x + b.w) - Math.max(0, x), h: p.head }; if (g) { const [a, c] = seatAt(p, g); box = { x: x + Math.round(a / p.per) - r, y: b.y + Math.round(c / p.per) - r, w: r * 2, h: r * 2 }; }
    const rows = lines.map(l => (l.rich ? [l.s] : H.wrap(l.s, l.tag ? iw - v.textW(l.tag[0]) - 6 : iw, l.bold))), buttons = this.finger && !!g, h = lines.reduce((n, l, j) => n + (l.gap ?? 0) + rows[j].length * (l.bold ? 11 : l.rich ? 12 : 10), 0) + 14 + (buttons ? 24 : 0), [X, Y] = beside(W, p.foot, box, w, h); return { box, tip: { x: X, y: Y, w, h } as Box, lines, rows, buttons };
  }
  /** The tip beside what you point at: ink, one line of metal, and the colour of the class along the top. */
  private card(p: Plan, i: number) {
    const { H } = this, { v } = H, { at, g } = SEATS[i], { tip: { x, y, w, h }, lines, rows, buttons } = this.open(p, i), iw = w - 16, X = x + 8; let Y = y + 8;
    v.rect(x, y, w, h, INK); v.rect(x + 1, y + 1, w - 2, h - 2, '#5a4632'); v.rect(x + 1, y + 1, w - 2, 1, '#8d6b42'); v.rect(x + 2, y + 2, w - 4, h - 4, '#100e17'); v.rect(x + 2, y + 2, w - 4, 1, FLOW[WAYS[at].id][1]);
    lines.forEach((l, j) => {
      Y += l.gap ?? 0; if (l.tag) v.text(l.tag[0], x + w - 8, Y, l.tag[1], 2);
      if (l.bold) for (const s of rows[j]) { v.name(s, X, Y, l.c); Y += 11; } else if (l.rich) { H.rich(l.s, X, Y + 1, l.c); Y += 12; } else Y = H.para(l.s, X, Y, l.tag ? iw - v.textW(l.tag[0]) - 6 : iw, l.c, l.hi ?? l.c, 10);
    });
    if (!buttons || !g) return; const { way } = SEATS[i], B = [...this.can(way, g) ? [['use', 'Learn']] : [], ...this.has(way).includes(g.id) ? [['undo', this.asking ? 'Sure?' : 'Take back']] : []], bw = (iw - 6) >> 1; B.forEach(([id, t], j) => H.button(id, t, X + j * (bw + 6), Y + 3, bw, 19));
  }
}
