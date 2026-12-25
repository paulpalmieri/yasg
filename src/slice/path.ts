// The page where you choose who you are: one class, its heart at the top of the stone, and the talents below it. Everything on it is free to change between runs.
import { above, GATE, meritOf, ONCE, opened, points, rankOf, ranks, says, settle, WAYS, type Gift, type Walk, type Way } from '../sim/ways.ts'; import { edgeOf, GAUGE, markY, NETS, plan, PLATE, ROADS, rowsOf, rowY, SEATS, SH, SW, type Box } from './pathmap.ts'; import type { Hud } from './hud';
type XY = [number, number];
const INK = '#07060c', TXT = '#ece9d8', DIM = '#8c97a3', LT = '#eabd4f', LINE = '#3a2c22', HOT = '#fff0ae', FAINT = '#6c6d74', /** A point can go here. */ FREE = '#c4dc84', /** What is still missing. */ NEED = '#dfa36a', COLD = [.6, .62, .7], /** Rows that are still closed. */ SHUT = [.5, .5, .58], /** What runs in the channels: his blood, or light. */ FLOW: Record<string, string[]> = { headsman: ['#5a1220', '#9c1f30', '#d8404a', '#ff9a8c'], inquisitor: ['#5a3410', '#a8641c', '#f0c050', '#fffbe6'], gravecaller: ['#12343a', '#246a5c', '#4fae8c', '#eafff2'], exorcist: ['#2c2454', '#6a5fb4', '#a9a7e6', '#ffffff'] };
/** How fast new light runs along a channel, in pixels a second. */ const RUN = 300;
/** Seconds a question waits for its second press. */ const ASK = 4;
const pts = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`;
export class PathPage {
  H: Hud; /** The class you play, or nothing. */ on = ''; merit: Record<string, number> = {}; /** The talents of every class. Two ranks of one are the same name twice. */ got: Record<string, string[]> = {}; /** Which class the page shows. */ at = 0; /** 0 is the heart, then the talents in the order they are written. -1 is the row of classes above the stone. */ look = 0; /** How many classes there were when you last opened this page. */ seen = 0;
  /** What was learned last, when, and whether it has all its ranks now. */ private hit = { id: '', t: -9, full: false };
  /** Something was asked and waits for a second press. */ private ask = { what: '', t: -9, n: 0 };
  /** The stone is taller than a low window: how far it is rolled up, and where it is going. */ private roll = { y: 0, to: 0, max: 0, t: 0, box: null as Box | null }; /** The hand that drags it. */ private grip: { y: number; to: number; id: string; look: number; far: boolean } | null = null;
  /** The light beside the rows, and the edge of the dark, on their way to where they belong. */ private sum = { way: '', n: 0, edge: 0, t: -9 };
  constructor(H: Hud) { this.H = H; }
  get way(): Way { return WAYS[this.at]; } /** The class shown is the one you play. */ get here() { return this.on === this.way.id; } get ids() { return [this.way.heart.id, ...this.way.gifts.map(g => g.id)]; }
  private get lit() { return this.got[this.way.id] ??= []; } private earned(w: Way) { return this.saved ? meritOf(w).length : points(this.merit[w.id] ?? 0, w); } private spare(w: Way) { return this.earned(w) - (this.got[w.id]?.length ?? 0); } get left() { return this.spare(this.way); }
  /** What goes into the next run, whichever class the page shows. */ get walk(): Walk | null { return this.on ? { way: this.on, got: [...this.got[this.on] ?? []] } : null; }
  /** Points of your own class that can be spent now. */ get waiting() { const w = WAYS.find(q => q.id === this.on); return w && this.open(w) ? this.spare(w) : 0; }
  /** Something here waits for you: a class never looked at, or a point to spend. */ get ready() { return this.seen < WAYS.length || this.waiting > 0; }
  /** Another rank of this can be had beside what is there, points aside. */ private room(w: Way, L: string[], g: Gift) { return rankOf(L, g.id) < ranks(g) && opened(L, g, w); }
  /** A point waits and there is something to spend it on. */ private open(w: Way) { const L = this.got[w.id] ?? []; return this.spare(w) > 0 && w.gifts.some(g => !(g.or && L.includes(g.or)) && this.room(w, L, g)); }
  load(s: string | null) { try { const q = JSON.parse(s ?? '{}'); /* what was earned on a class that has another name now */ for (const [was, now] of Object.entries(ONCE)) { if (q.merit?.[was]) q.merit[now] = Math.max(q.merit[now] || 0, q.merit[was]); if (q.on === was) q.on = now; } this.saved = null; this.seen = Number(q.seen) || 0; for (const w of WAYS) { this.merit[w.id] = Math.max(0, Math.min(1e6, Math.floor(Number(q.merit?.[w.id])) || 0)); this.got[w.id] = settle(w, q.got?.[w.id], points(this.merit[w.id], w)); } this.on = WAYS.some(w => w.id === q.on) ? q.on : ''; } catch { /* a broken save starts over */ } }
  /** What is written down is always what the player earned, never what is being tried out. */ get save() { return JSON.stringify({ on: this.saved?.on ?? this.on, merit: this.merit, got: this.saved?.got ?? this.got, seen: this.seen }); }
  /** For trying builds: every class has all its points. What the player had waits here and comes back untouched. */ private saved: { on: string; got: Record<string, string[]> } | null = null; private tried: Record<string, string[]> | null = null;
  get all() { return !!this.saved; }
  set all(on: boolean) {
    if (on === this.all) return; const copy = (q: Record<string, string[]>) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, [...v]]));
    if (on) { this.saved = { on: this.on, got: this.got }; this.got = this.tried ?? copy(this.got); } else { this.tried = this.got; this.got = this.saved!.got; this.on = this.saved!.on; this.saved = null; }
    this.hit.t = this.ask.t = -9;
  }
  /** A run as this class is over. Returns how many points it brought. Nothing is earned with borrowed points. */
  earn(n: number) { const w = WAYS.find(q => q.id === this.on); if (!w || this.saved) return 0; const was = points(this.merit[w.id] ?? 0, w); this.merit[w.id] = (this.merit[w.id] ?? 0) + n; return points(this.merit[w.id], w) - was; }
  private gift(): Gift | null { return this.look > 0 ? this.way.gifts[this.look - 1] : null; }
  /** Another rank may be learned now, with a point or in place of its other half. */
  private can(g: Gift) { return this.room(this.way, this.lit, g) && (this.left > 0 || !!g.or && this.lit.includes(g.or)); }
  /** The one thing to do with what you look at. */
  use(): 'walk' | 'lit' | '' {
    this.ask.t = -9; if (!this.here) { this.on = this.way.id; this.hit = { id: this.way.heart.id, t: this.H.v.t, full: true }; return 'walk'; }
    const g = this.gift(); if (!g || !this.can(g)) return ''; this.got[this.way.id] = [...this.lit.filter(q => q !== g.or), g.id]; this.hit = { id: g.id, t: this.H.v.t, full: rankOf(this.lit, g.id) >= ranks(g) }; return 'lit';
  }
  /** What is left when one rank of this is taken back: whatever stood on it goes too. */
  private without(g: Gift) { const L = [...this.lit]; L.splice(L.lastIndexOf(g.id), 1); return settle(this.way, L, 99); }
  private asked(what: string, n = 0) { const yes = this.ask.what === what && this.H.v.t - this.ask.t < ASK; this.ask = yes ? { what: '', t: -9, n: 0 } : { what, t: this.H.v.t, n }; return yes; }
  /** Take one rank back. If others stood on it, it asks first. On the heart: leave the class. */
  undo() {
    const g = this.gift(); if (!this.here || this.look < 0) return false; if (!g) { this.on = ''; return true; } if (!this.lit.includes(g.id)) return false;
    const L = this.without(g), more = this.lit.length - 1 - L.length; if (more > 0 && !this.asked('undo' + g.id, more)) return false; this.ask.t = -9; this.got[this.way.id] = L; if (this.hit.id === g.id) this.hit.t = -9; return true;
  }
  /** All points of this class back. The first press only asks. */
  reset() { if (!this.here || !this.lit.length || !this.asked('reset')) return false; this.got[this.way.id] = []; this.hit.t = -9; return true; }
  /** Looks at another class. */
  turn(n: number) { const was = this.at; this.at = (n + WAYS.length) % WAYS.length; if (this.at !== was) { this.hit = { id: '', t: -9, full: false }; this.ask.t = -9; this.roll.y = this.roll.to = 0; } if (this.look > 0) this.look = 0; }
  /** Opens on the class you play, or on one you have never seen. */ private fresh = 99;
  enter() { this.fresh = this.seen; this.at = Math.max(0, this.seen && this.seen < WAYS.length ? this.seen : WAYS.findIndex(w => w.id === this.on)); this.seen = WAYS.length; this.look = 0; this.roll.y = this.roll.to = 0; this.ask.t = -9; this.sum.way = ''; if (this.here) { const i = this.way.gifts.findIndex(g => this.can(g) && !(g.or && this.lit.includes(g.or))); if (i >= 0) this.look = i + 1; } this.follow(); }
  /** Up and down go row by row to whoever stands nearest. Left and right stay in the row, and at its end go on to whatever lies further that way. */
  move(dx: number, dy: number) {
    this.ask.t = -9; if (this.look < 0) { if (dx) this.turn(this.at + dx); else if (dy > 0) this.look = 0; return; }
    const L = this.ids, [x, y] = SEATS[L[this.look]]; let b = 1e9, n = this.look; L.forEach((id, i) => { const a = SEATS[id][0] - x, c = SEATS[id][1] - y, f = a * dx + c * dy; if (f <= 6) return; const d = dy ? f * 1e3 + Math.abs(a) : Math.abs(c) * 1e3 + f; if (d < b) { b = d; n = i; } });
    /* above the heart are the classes themselves */ this.look = dy < 0 && n === this.look ? -1 : n; this.follow();
  }
  /** Rolls the stone so that what you look at can be seen, with its neighbours above and below. */
  private follow() { const h = this.roll.box?.h ?? SH; if (this.look < 0) return; const y = SEATS[this.ids[this.look]][1], q = this.roll; q.to = Math.max(0, Math.min(SH - h, Math.max(y + 52 - h, Math.min(q.to, y - 52)))); }
  /** The wheel. True if there is anything to roll. */
  wheel(d: number) { const q = this.roll; if (q.max <= 0) return false; q.to = Math.max(0, Math.min(q.max, q.to + d * .5)); return true; }
  get held() { return !!this.grip; }
  /** A finger can pull the stone anywhere, a mouse only between the talents. True if the press belongs to the page now, and the button waits until it is let go. */
  grab(id: string, x: number, y: number, finger: boolean) { const b = this.roll.box; if (!b || x < b.x || x >= b.x + b.w || y < b.y || y >= b.y + b.h || !(finger || !id && this.roll.max > 0)) return false; this.grip = { y, to: this.roll.to, id, look: this.look, far: false }; return true; }
  pull(y: number) { const g = this.grip; if (!g) return; if (Math.abs(y - g.y) > 4) g.far = true; if (g.far && this.roll.max > 0) this.roll.y = this.roll.to = Math.max(0, Math.min(this.roll.max, g.to + g.y - y)); }
  /** Lets go. Returns what was tapped: a finger looks first and learns with the second tap. */
  drop() { const g = this.grip; this.grip = null; if (!g || g.far || !g.id) return ''; const i = +g.id.slice(3); if (g.look !== i) { this.look = i; return ''; } return g.id; }
  /** Why no further rank can be had, or nothing if it can. */
  private why(g: Gift): string {
    const w = this.way, L = this.lit; if (!w.deep) return opened(L, g, w) ? '' : 'Needs a talent in the row above';
    const n = GATE * (g.row - 1), have = above(L, g.row, w); if (have < n) return `Needs ${n} points in the rows above. You have ${have}.`;
    const q = g.needs ? w.gifts.find(x => x.id === g.needs)! : null; return q && rankOf(L, q.id) < ranks(q) ? ranks(q) > 1 ? `Needs ${ranks(q)} points in ${q.name}` : `Needs ${q.name}` : '';
  }
  private state(g: Gift): [string, string] {
    const L = this.lit, n = rankOf(L, g.id), other = g.or ? this.way.gifts.find(q => q.id === g.or)! : null; if (this.way.deep) return [`Rank ${n}/${ranks(g)}`, n >= ranks(g) ? LT : n || this.here && this.can(g) ? FREE : DIM];
    if (n) return ['Active', LT]; if (!opened(L, g, this.way)) return ['Locked', DIM]; if (other && L.includes(other.id)) return [`Replaces ${other.name}`, DIM]; return [other ? `Choose this or ${other.name}` : 'Available', FREE];
  }
  /** What the card says, for screen readers. */
  tell() {
    if (this.H?.v && this.H.v.t - this.ask.t < ASK) return this.question();
    const w = this.way, g = this.gift(); if (!g) return `${w.name}. ${w.heart.name}. ${w.heart.text} ${this.here ? `This is your class. ${pts(this.left)} to spend.` : 'Press to choose this class.'}`;
    const n = rankOf(this.lit, g.id), R = ranks(g), next = n && n < R ? ` Next rank: ${says(g, n + 1)}` : '', why = this.why(g);
    return `${g.name}. ${w.deep ? `Rank ${n} of ${R}` : this.state(g)[0]}. ${says(g, n)}${next} ${!this.here ? 'Choose the class first.' : `${n < R && why ? why.replace(/\.?$/, '. ') : ''}${pts(this.left)} left.`}`;
  }
  private question() { return this.ask.what === 'reset' ? 'Take all points back? Press again.' : `This also takes back ${pts(this.ask.n)} that need it. Press again.`; }

  draw() {
    const { H } = this, { v, W } = H, t = v.t, w = this.way, B = plan(W, H.H), { x: X, y: top, h: view } = B.stone, k = 1 - Math.pow(1 - Math.min(1, H.in / .4), 3), q = this.roll; v.R.clip = null; H.dim(.86 * Math.min(1, H.in / .25)); this.tabs(B.tabs);
    /* roll */ const gone = Math.max(0, Math.min(.05, t - q.t)); q.t = t; q.box = B.stone; q.max = Math.max(0, SH - view); q.to = Math.max(0, Math.min(q.max, q.to)); q.y += (q.to - q.y) * (1 - Math.exp(-gone * 16)); if (Math.abs(q.to - q.y) < .6 || H.in < .1) q.y = q.to;
    if (H.hot.startsWith('way') && !this.grip) { const i = +H.hot.slice(3); if (i !== this.look) this.ask.t = -9; this.look = i; } if (t - this.ask.t > ASK) this.ask.what = '';
    const Y = top - Math.round(q.y) + Math.round((1 - k) * 10), clip = [0, top, W, top + view] as [number, number, number, number], { per } = v.R; v.R.clip = clip; this.stone(X, Y, k, gone);
    if (k >= .7) { this.light(X, Y); this.words(X, Y); H.sharp.push(() => { v.R.clip = clip.map(n => Math.round(n * per)) as typeof clip; }); this.frames(X, Y, top, view); H.sharp.push(() => { v.R.clip = null; }); }
    v.R.clip = null; if (q.max > 0) this.edges(X, top, view); this.panel(B.panel);
  }
  /** The first row that is still closed, or one more than there are. */
  private shut() { const w = this.way, n = rowsOf(w); for (let r = 2; r <= n; r++) if (!w.gifts.some(g => g.row === r && (w.deep ? above(this.lit, r, w) >= GATE * (r - 1) : opened(this.lit, g, w)))) return r; return n + 1; }
  /** The stone itself: in the light down to the first closed row, in the dark below it. */
  private stone(X: number, Y: number, k: number, dt: number) {
    const v = this.H.v, w = this.way, f = v.a.frames[this.H.fx('slab_' + w.id)], r = this.shut(), s = this.sum, edge = r > rowsOf(w) ? SH : edgeOf(w, r);
    /* points in the channel beside the rows: four for every row that is open, and those that count for the next */ const n = !w.deep ? 0 : r > 7 ? GATE * 6 : GATE * (r - 2) + Math.min(GATE, above(this.lit, r, w) - GATE * (r - 2));
    if (s.way !== w.id + this.here) Object.assign(s, { way: w.id + this.here, n, edge, t: -9 }); if (edge > s.edge + 2 && s.t < 0) s.t = v.t; s.n += Math.max(-dt * 14, Math.min(dt * 7, n - s.n)); s.edge += (edge - s.edge) * (1 - Math.exp(-dt * 9)); if (Math.abs(edge - s.edge) < 1) { s.edge = edge; if (v.t - s.t > .6) s.t = -9; }
    const at = this.here ? Math.round(s.edge) : SH, part = (a: number, b: number, c: number[]) => { /* the picture was cropped to what is on it */ const p = Math.max(0, a + f[5]), q = Math.min(f[3], b + f[5]); if (q > p) v.R.push(X - f[4], Y - f[5] + p, f[2], q - p, f[0], f[1] + p, c[0] * k, c[1] * k, c[2] * k, 1, 3, 0, Y); }; part(0, at, this.here ? [1, 1, 1] : COLD); part(at, SH, SHUT);
    /* the dark steps back: a line of light runs along its edge */ if (this.here && s.t > 0 && at < SH) { const u = Math.min(1, (v.t - s.t) / .5), C = FLOW[w.id]; v.rect(X + 14, Y + at - 1, (SW - 28) * u, 1, C[2], 1 - u * .6); }
  }
  /** Light in the channels. It runs from the heart into the first of them, and on from every talent that has all its ranks. */
  private light(X: number, Y: number) {
    const v = this.H.v, w = this.way, C = FLOW[w.id], t = v.t, since = (t - this.hit.t) * RUN, L: { p: XY[]; d: number; far: number }[] = [], full = (id: string) => id === w.heart.id || rankOf(this.lit, id) >= ranks(w.gifts.find(g => g.id === id)!), ran = (id: string) => (id === this.hit.id ? since : 1e9);
    if (this.here) {
      for (const N of NETS[w.id]) { const S = N.from.filter(full).map(id => ({ id, x: SEATS[id][0], y: SEATS[id][1] })).sort((a, b) => a.x - b.x); if (!S.length) continue; const d = N.y - S[0].y, one = S.length === 1 ? ran(S[0].id) : 1e9, T = N.to.map(id => SEATS[id]), lo = Math.min(...T.map(q => q[0])), hi = Math.max(...T.map(q => q[0]));
        for (const s of S) L.push({ p: [[s.x, s.y], [s.x, N.y]], d: 0, far: ran(s.id) }); S.forEach((s, i) => { const a = i ? (S[i - 1].x + s.x) >> 1 : lo, b = i < S.length - 1 ? (S[i + 1].x + s.x) >> 1 : hi; if (a < s.x) L.push({ p: [[s.x, N.y], [a, N.y]], d, far: one }); if (b > s.x) L.push({ p: [[s.x, N.y], [b, N.y]], d, far: one }); });
        for (const [x, y] of T) L.push({ p: [[x, N.y], [x, y]], d: d + Math.min(...S.map(s => Math.abs(s.x - x))), far: one }); }
      for (const r of ROADS[w.id]) if (full(r.from)) L.push({ p: r.pts, d: 0, far: ran(r.from) }); if (w.deep) L.push({ p: [[GAUGE.x, GAUGE.top - 6], [GAUGE.x, GAUGE.end]], d: 0, far: markY(this.sum.n) - GAUGE.top + 6 });
    }
    const each = (f: (box: (a: number, b: number, col: string, wide: number, out?: number) => void, d: number, end: number, far: number) => void) => { for (const { p, d, far } of L) { let D = d; for (let i = 0; i + 1 < p.length && D < far; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1], n = Math.abs(x1 - x0) + Math.abs(y1 - y0), ux = Math.sign(x1 - x0), uy = Math.sign(y1 - y0), D0 = D; f((a, b, col, wide, out = 0) => { a = Math.max(a, D0 - out) - D0; b = Math.min(b, D0 + n + out, far) - D0; if (b <= a) return; const h = wide >> 1; if (ux) v.rect(X + (ux > 0 ? x0 + a : x0 - b + 1), Y + y0 - h, b - a, wide, col); else v.rect(X + x0 - h, Y + (uy > 0 ? y0 + a : y0 - b + 1), wide, b - a, col); }, D, D + n, far); D += n; } } };
    each((box, d, end) => box(d - 1, end + 2, C[0], 3, 2)); /* it runs: a long light and a short one behind it */ each((box, d, end, far) => { box(d, end, C[1], 1); for (let s = Math.floor(d / 46) * 46 + (t * 26) % 46 - 46; s < end; s += 46) { box(s, s + 11, C[2], 1); box(s - 5, s - 2, C[2], 1); } if (far < 9e8 && far < end) box(far - 4, far, C[3], 3); });
    /* arrows: they point at whoever needs what lies above */ const R = this.H.size() / 2; for (const r of ROADS[w.id]) { const on = this.here && full(r.from) && ran(r.from) > 60, [x, y] = SEATS[r.to], [a, b] = r.pts[r.pts.length - 2], side = b === y; const row = (i: number, n: number, c: string) => (side ? v.rect(X + x - Math.ceil(R) - 7 + i, Y + y - n, 1, n * 2 + 1, c) : v.rect(X + x - n, Y + y - Math.ceil(R) - 7 + i, n * 2 + 1, 1, c)); void a; for (let i = -1; i < 6; i++) row(i, Math.min(5, 5 - i), INK); for (let i = 0; i < 4; i++) row(i, 3 - i, on ? i ? C[2] : C[3] : FAINT); }
    /* the marks of the rows beside the stone */ if (w.deep) for (let r = 1; r <= 7; r++) { const y = Y + markY(GATE * (r - 1)), on = this.here && this.sum.n >= GATE * (r - 1) - .02; for (let i = -3; i <= 3; i++) v.rect(X + GAUGE.x - 3 + Math.abs(i), y + i, 7 - Math.abs(i) * 2, 1, INK); for (let i = -2; i <= 2; i++) v.rect(X + GAUGE.x - 2 + Math.abs(i), y + i, 5 - Math.abs(i) * 2, 1, on ? i < 0 ? C[3] : C[2] : '#2f2d38'); }
  }
  /** What is written on the stone: what a closed row needs, and one or the other. */
  private words(X: number, Y: number) {
    const v = this.H.v, w = this.way; if (w.deep && this.here) { const s = this.shut(); for (let r = s; r <= 7; r++) { const y = Y + rowY(w, r), c = r === s ? '#c9c4b4' : FAINT; v.name(String(GATE * (r - 1)), X + GAUGE.tag, y - 9, c, 1); v.text('points', X + GAUGE.tag, y + 2, r === s ? DIM : FAINT, 1); } }
    for (const g of w.gifts) if (g.or && SEATS[g.id][0] < SEATS[g.or][0]) { const [a, y] = SEATS[g.id], b = SEATS[g.or][0]; v.text('or', X + ((a + b) >> 1), Y + y - 3, this.here ? '#a7a4a0' : FAINT, 1); }
    /* the plate with the ranks hangs on the corner of the frame */ const R = Math.floor(this.H.size() / 2); for (const g of w.gifts) { const n = rankOf(this.lit, g.id), m = ranks(g); if (m < 2) continue; const [x, y] = SEATS[g.id], can = this.here && this.left > 0 && this.can(g), full = n >= m, young = g.id === this.hit.id && v.t - this.hit.t < .12, c = !this.here ? FAINT : full ? LT : can ? FREE : n ? TXT : FAINT, s = `${n}/${m}`, wide = v.textW(s) + 6, px = X + x + R - 2, py = Y + y + PLATE.y; v.rect(px, py, wide, PLATE.h, INK); v.rect(px + 1, py + 1, wide - 2, PLATE.h - 2, young ? '#ffffff' : full ? '#5a3a14' : can ? '#3c4a2a' : '#2b2934'); v.rect(px + 1, py + 2, wide - 3, PLATE.h - 4, young ? '#ffffff' : '#13111b'); v.text(s, px + 4, py + 2, young ? INK : c, 0, !young); }
  }
  private frames(X: number, Y: number, top: number, view: number) {
    const { H } = this, { v } = H, t = v.t, w = this.way, C = FLOW[w.id], L = this.ids, since = t - this.hit.t; L.forEach((id, i) => {
      const [ax, ay] = SEATS[id], x = X + ax, y = Y + ay, g = i ? w.gifts[i - 1] : null; { const a = Math.max(top, y - 17), b = Math.min(top + view, y + 17); if (b - a > 6) H.btn('way' + i, x - 17, a, 34, b - a); }
      const n = g ? rankOf(this.lit, id) : 1, full = !g || n >= ranks(g), can = this.here && !!g && this.can(g), wait = can && this.left > 0 && !(g!.or && this.lit.includes(g!.or)), way = !g || opened(this.lit, g, w), young = id === this.hit.id && since < .1; const beat = Math.floor((t * 1.5 + ay * .004) % 1 * 4);
      H.pip(!this.here ? n ? 'iron' : 'bare' : full ? g || this.at ? 'gold' : 'blood' : n ? 'steel' : way ? 'iron' : 'bare', id, x, y, { k: !this.here ? n ? .62 : .36 : n ? 1 : wait ? .85 : way ? .6 : .3, hot: this.look === i ? '#ffffff' : wait ? ['#5c6e3a', '#93ab5c', FREE, '#93ab5c'][beat] : '', white: young ? 1 : 0 });
    }); if (since < .6 && this.hit.id) this.burst(X + SEATS[this.hit.id][0], Y + SEATS[this.hit.id][1], since / .6, this.hit.full ? 1 : .6, C);
  }
  /** A rank is learned: a square of light opens round the frame, and splinters of it fly off and fall. */
  private burst(x: number, y: number, p: number, big: number, C: string[]) {
    const { H } = this, { v } = H, { per } = v.R, R = H.size() / 2; H.sharp.push(() => { const px = (a: number, b: number, w: number, h: number, c: string) => v.rect(Math.round(a * per), Math.round(b * per), Math.max(1, Math.round(w * per)), Math.max(1, Math.round(h * per)), c), e = 1 - (1 - p) ** 3, r = R + 2 + e * 15 * big, c = p < .25 ? '#ffffff' : p < .55 ? C[3] : p < .8 ? C[2] : C[1];
      if (p < .85) { const n = (1 - p) * r * .8; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { px(a < 0 ? x - r : x + r - n, y + b * r - .5, n, 1, c); px(x + a * r - .5, b < 0 ? y - r : y + r - n, 1, n, c); } }
      for (let j = 0; j < 16 * big; j++) { const a = j * 2.4 + 1, s = (22 + j % 5 * 8) * big, X = x + Math.sin(a) * (R + s * e), Y = y + Math.cos(a) * (R + s * e * .85) + 14 * p * p, n = p < .45 ? 2 : 1; px(X, Y, n, n, C[p < .3 ? 3 : p < .7 ? 2 : 1]); } });
  }
  /** Where the stone goes on above or below the window it is seen through. */
  private edges(X: number, top: number, view: number) {
    const v = this.H.v, q = this.roll, bob = Math.floor(v.t * 2) % 2; for (const [on, y, d] of [[q.y > 1, top, 1], [q.y < q.max - 1, top + view - 1, -1]] as const) { v.rect(X + 2, y, SW - 4, 1, on ? '#8b8577' : INK); if (!on) continue; for (const [i, a] of [[1, .75], [2, .5], [3, .5], [4, .25], [5, .25], [6, .25]]) v.rect(X + 2, y + d * i, SW - 4, 1, INK, a); const x = X + SW - 20, Y = y + d * (3 + bob); for (let i = -1; i < 5; i++) v.rect(x - 5 + i, Y + d * (4 - i) - (d < 0 ? 0 : 0), Math.max(1, 11 - i * 2), 1, INK); for (let i = 0; i < 4; i++) v.rect(x - 3 + i, Y + d * (3 - i), 7 - i * 2, 1, LT); }
  }
  /** One tab for every class, with its heart: the one you look at stands forward, and the one you play says so. */
  private tabs(T: Box[]) {
    const { H } = this, { v } = H, inset = T[0].w < 104 ? 8 : H.size() > T[0].h - 4 ? 32 : 9 + H.size(), /* all of them keep their first word, or none does */ long = WAYS.every(q => v.nameW(q.name) <= T[0].w - 6 - inset); WAYS.forEach((q, i) => { const { x, y, w, h } = T[i], now = i === this.at, hot = H.btn('turn' + i, x, y, w, h), mine = this.on === q.id, wait = mine && this.open(q), c = now ? '#ffffff' : hot ? HOT : '#a7a4a0', m = this.earned(q); H.frame(x, y, w, h); if (!now) v.rect(x + 2, y + 2, w - 4, h - 4, INK, hot ? .2 : .45); if (this.look < 0 && now || hot && !now) for (const [a, b, e, f] of [[x + 3, y + 3, w - 6, 1], [x + 3, y + h - 4, w - 6, 1], [x + 3, y + 3, 1, h - 6], [x + w - 4, y + 3, 1, h - 6]]) v.rect(a, b, e, f, HOT);
      const big = H.size() > h - 4, pic = w >= 104, tx = x + inset, name = long ? q.name : q.name.replace(/^The /, ''); if (pic) { if (big) v.icon('j_' + q.heart.id, x + 17, y + (h >> 1), now ? 1 : hot ? .8 : .55); else H.pip(now ? 'bronze' : 'iron', q.heart.id, x + 5 + H.size() / 2, y + h / 2, { k: now ? 1 : hot ? .8 : .55 }); } v.name(name, tx, y + 4, c); v.text(mine ? 'Your class' : i >= this.fresh && this.fresh > 0 ? 'New' : m ? `${pts(m)}${w >= 120 ? ' earned' : ''}` : 'Not played yet', tx, y + 14, mine ? LT : now ? DIM : '#6c7480'); if (wait) { v.rect(x + w - 11, y + h - 11, 7, 7, INK); v.rect(x + w - 10, y + h - 10, 5, 5, LT); }
      /* it points at the stone it belongs to */ if (now && T[T.length - 1].y === y) for (let k = 0; k < 4; k++) v.rect(x + (w >> 1) - 4 + k, y + h + k, 9 - k * 2, 1, LT); });
    const last = T[T.length - 1]; if (H.dev !== 'mouse' || last.x + last.w < H.W - 24) { if (last.x + last.w < H.W - 22) H.rich('{turn}', last.x + last.w + 6, last.y + (last.h >> 1) - 4, DIM, 0); }
  }
  private panel({ x, y, w, h }: Box) {
    const { H } = this, v = H.v, W = this.way, g = this.gift(), X = x + 13, iw = w - 26, m = this.merit[W.id] ?? 0, n = this.earned(W), on = this.here, C = FLOW[W.id], G = meritOf(W), low = h < 200; H.frame(x, y, w, h); if (h > 270) { v.text(W.says, X, y + 11, C[2]); y += 14; h -= 14; }
    /* how far along you are: points to spend, and the way to the next */ const a = G[n - 1] ?? 0, b = this.saved ? undefined : G[n]; let Y = y + (low ? 8 : 10); v.big(String(this.left), X, Y, 0); v.text(this.left === 1 ? 'point to spend' : 'points to spend', X + v.bigW(String(this.left)) + 5, Y + 5, DIM); v.text(`${n} of ${G.length}`, x + w - 13, Y + 5, n ? LT : DIM, 2); Y += 19; v.rect(X, Y, iw, 5, INK); H.bar(X + 1, Y + 1, iw - 2, 3, b ? (m - a) / (b - a) : 1, [C[0], C[1], C[2]]);
    const left = b ? Math.ceil(b - m) : 0; v.text(this.saved ? 'Debug: all points' : b ? `Next point: play ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} more` : 'All points earned', X, Y + 8, DIM); Y += low ? 18 : 21; v.rect(X, Y, iw, 1, LINE); Y += low ? 4 : 7;
    /* what you look at */ const id = g?.id ?? W.heart.id, r = g ? rankOf(this.lit, g.id) : 1, R = g ? ranks(g) : 1, full = r >= R, tx = H.slot(on && r ? full ? g || this.at ? 'gold' : 'blood' : 'steel' : 'iron', id, X, Y, on && r || !g ? 1 : .75), tw = x + w - 13 - tx, two = H.wrap(g?.name ?? W.heart.name, tw, true), [st, sc] = g ? this.state(g) : [on ? 'This is your class' : 'Main ability', on ? LT : DIM], say = H.wrap(st, tw), head = two.length * 11 + say.length * 10, high = Math.max(H.size() + 4, head + 3); { const q = Y + Math.max(0, (H.size() - head) >> 1); two.forEach((s, i) => v.name(s, tx, q + i * 11, '#ffffff')); say.forEach((s, i) => v.text(s, tx, q + two.length * 11 + 1 + i * 10, sc)); } Y += high + (low ? 1 : 4);
    const why = g && on && !full ? this.why(g) : '', line = (s: string, c: string, hi = c) => { Y = H.para(s, X, Y, iw, c, hi, 10) + (low ? 2 : 5); }; if (why) line(why, NEED); line(g ? says(g, r) : W.heart.text, on && r || !g ? TXT : '#c9c4b4', LT); if (g && r && !full) { v.text('Next rank:', X, Y, FREE); Y += 10; line(says(g, r + 1), DIM, '#c9c4b4'); } if (!g && !low) line(`Every run as this class earns talent points.`, DIM);
    this.keys(x, y, w, h, g, r, why);
  }
  /** What can be done: at the bottom of the card. */
  private keys(x: number, y: number, w: number, h: number, g: Gift | null, r: number, why: string) {
    const { H } = this, { v } = H, X = x + 11, iw = w - 22, by = y + h - 28, some = this.lit.length > 0, ask = v.t - this.ask.t < ASK ? this.ask.what : ''; if (!this.here) { H.button('use', '{ok}Choose class', X, by, iw, 20, true); return; }
    /* the small ones at the very bottom */ const small: [string, string, boolean][] = []; if (!g) small.push(['undo', '{t}Leave class', false]); else if (r) small.push(['undo', ask.startsWith('undo') ? '{t}Sure?' : ranks(g) > 1 ? '{t}Remove one' : '{t}Remove', ask.startsWith('undo')]); if (some) small.push(['reset', ask === 'reset' ? '{x}Sure? Take all back' : '{x}Reset', ask === 'reset']); const wide = small.map(q => H.richW(q[1]) + 12), sum = wide.reduce((a, b) => a + b, 0) + Math.max(0, small.length - 1) * 6; let sx = x + (w - sum) / 2; small.forEach(([id, s, hot], i) => { const o = H.btn(id, sx, by + 5, wide[i], 16); H.rich(s, sx + 6, by + 10, hot ? NEED : o ? HOT : DIM); sx += wide[i] + 6; });
    const mid = small.length ? by - 18 : by; if (ask.startsWith('undo')) { const L = H.wrap(`This also takes back ${pts(this.ask.n)} that need it.`, iw); L.forEach((s, i) => v.text(s, x + w / 2, mid + 10 - (L.length - 1) * 10 + i * 10, NEED, 1)); return; }
    if (!g || r >= ranks(g) || why) return; if (this.can(g)) H.button('use', this.way.deep ? r ? '{ok}Learn next rank' : '{ok}Learn' : g.or && this.lit.includes(g.or) ? '{ok}Choose this' : '{ok}Choose', X, mid, iw, 20); else v.text('No points left', x + w / 2, mid + 7, DIM, 1);
  }
}
