// The Shepherd: a Judgment plants your crook, and your miracles leave you and fight round it. Dash through it to take them home. What each number is stands in ways.ts.
import { GREAT } from './data.ts'; import type { En, Sim } from './sim.ts'; import { FLOCK, FOLD, type Walk } from './ways.ts';
/** What fights by itself. Only these are led by the crook. */
export const LED: ReadonlySet<string> = new Set(['axe', 'moth', 'phoenix', 'halo', 'breath', 'hound', 'hunt', 'wheel', 'spark', 'fist', 'splinter', 'star', 'likeness', 'hands']);
/** The crook in the ground. `t` is its age, `n` the notches in it, `hits` the blows since the last one, `full` the seconds since it could hold no more, -1 before. */
export interface Crook { x: number; z: number; t: number; n: number; hits: number; full: number; /** Seconds since anybody was near it. */ idle: number }
/** Stakes round the place where it was planted. `held` is who stands inside. */
export interface Fold { x: number; z: number; r: number; t: number; T: number; held: Set<number> }
/** The flock on its way, from one end to the other. */
export interface Drove { rush?: boolean; x0: number; z0: number; x1: number; z1: number; t: number; met: Set<number> }
export class Shepherd {
  private S: Sim; on = false; private got = new Set<string>(); crook: Crook | null = null; folds: Fold[] = []; private droves: Drove[] = [];
  /** Where the miracles stand now, while they are not simply beside you. */ private at: { x: number; z: number } | null = null; private from = { x: 0, z: 0 }; private go = 1;
  /** Seconds left in which they hurry (Whistle). */ quick = 0; private cut = new Map<number, number>(); private shorn = 0; /** Times it was planted, and taken up by a dash. */ sown = 0; taken = 0;
  constructor(S: Sim) { this.S = S; }
  begin(w: Walk) { this.on = w.way === 'shepherd'; if (this.on) for (const g of w.got) this.got.add(g); }
  get charges(): readonly Drove[] { return this.droves; }
  has(id: string) { return this.got.has(id); }
  /** Where your miracles stand: beside you, at the crook, or somewhere between. Without this path it is always you. */
  get x() { return this.at ? this.at.x : this.S.p.x; } get z() { return this.at ? this.at.z : this.S.p.z; }
  /** How far this one is from the lantern it is walking to, or 0. `d` is how far it is from you: whoever is close to you comes for you. */
  drawn(e: En, d: number): number { const c = this.crook; if (!c || d < FLOCK.lure.you || e.st !== 'chase' || e.elite || e.w || e.bear || GREAT.has(e.f.id) || e.f.id === 'boss' || e.f.id === 'hearse') return 0; const q = Math.hypot(c.x - e.x, c.z - e.z); return q < FLOCK.lure.r * this.S.area() ? q || .01 : 0; }
  /** Seconds its lantern still burns. */ get burns() { return this.crook ? Math.max(0, FLOCK.lure.last * this.S.last() - this.crook.t) : 0; }
  /** They are not at your side. */ get away() { return !!this.at; } /** They have reached the crook. */ get there() { return !!this.crook && this.go >= 1; }
  /** How far round the crook its light falls. */ get ring() { return FLOCK.ring * this.S.area(); }
  /** You stand in the light of your crook. */ get beside() { const c = this.crook, p = this.S.p; return !!c && Math.hypot(c.x - p.x, c.z - p.z) < this.ring; }
  /** How much sooner everything you do comes round (Night Watch). */ get watch() { return this.has('f_watch') && this.beside ? FLOCK.watch : 0; }
  /** How often your miracles act. */ pace() { return this.S.atkSpeed() * (this.quick > 0 ? 1 + FLOCK.whistle.more : 1) * (this.has('f_vesper') && this.S.p.wrath > 0 ? FLOCK.vesper : 1); }
  /** How much harder this blow is, because it falls round the crook. */ edge(src: string) { return this.there && LED.has(src) ? 1 + FLOCK.more : 1; }
  /** Blows on you, while they are at your side (Shelter). */ get shelter() { return this.has('f_shelter') && !this.at ? FLOCK.shelter : 1; }
  private send(x: number, z: number) { this.from = { x: this.x, z: this.z }; this.go = 0; this.at = { ...this.from }; if (this.has('f_drove')) { this.droves.push({ x0: this.from.x, z0: this.from.z, x1: x, z1: z, t: 0, met: new Set() }); this.S.emit('drove', this.from.x, this.from.z, { x1: x, z1: z }); } }
  /** A Judgment has fallen here. */
  plant(x: number, z: number) {
    if (!this.on) return; const S = this.S, A = S.arena; if (A) { const d = Math.hypot(x - A.x, z - A.z), m = S.rim - 14; if (d > m) { x = A.x + (x - A.x) / d * m; z = A.z + (z - A.z) / d * m; } }
    if (this.crook) this.reckon(); this.send(x, z); this.crook = { x, z, t: 0, n: 0, hits: 0, full: -1, idle: 0 }; this.sown++; S.emit('plant', x, z, { x0: this.from.x, z0: this.from.z, r: this.ring });
    if (this.has('f_fold')) { const T = FOLD.last * S.last(), r = FOLD.r * S.area(); this.folds.push({ x, z, r, t: 0, T, held: new Set() }); S.emit('fold', x, z, { r, T }); }
  }
  /** It comes out of the ground, by your hand or because you left it behind. */
  private take(mine: boolean) { const S = this.S, p = S.p, c = this.crook; if (!c) return; if (mine) {
      this.taken++; this.reckon();
      // Carry the dash through the lantern. A timed return never sends out a charge.
      const x1 = c.x + p.dx * FLOCK.drove.reach, z1 = c.z + p.dz * FLOCK.drove.reach;
      this.droves.push({x0: c.x, z0: c.z, x1, z1, t: 0, met: new Set(), rush: true});
      S.emit('drove', c.x, c.z, {x1, z1, rush: true});
    }
    this.crook = null; this.send(p.x, p.z); S.emit('fetch', c.x, c.z, { mine, x1: p.x, z1: p.z }); if (mine && this.has('f_home')) { S.mir.now(); S.eng.now(); S.emit('homecoming', p.x, p.z); } }
  /** Every step of a dash. */
  pass() { const c = this.crook, p = this.S.p; if (c && c.t > FLOCK.settle && Math.hypot(c.x - p.x, c.z - p.z) < FLOCK.reach) this.take(true); }
  swung(third: boolean) { if (this.on && third && this.has('f_whistle')) { if (this.quick <= 0) this.S.emit('whistle', this.x, this.z); this.quick = FLOCK.whistle.last * this.S.last(); } }
  /** One of them has struck somebody. */
  struck(e: En, src: string) { if (!LED.has(src)) return; if (this.has('f_shear') && ++this.shorn >= FLOCK.shear.blows) { this.shorn = 0; this.S.heal(FLOCK.shear.heal); this.S.emit('shorn', this.x, this.z); } const c = this.crook; if (!c || !this.there || !this.has('f_tally') || c.n >= FLOCK.tally.most) return; if (Math.hypot(e.x - c.x, e.z - c.z) > this.ring * 1.6) return; if (++c.hits >= FLOCK.tally.every) { c.hits = 0; c.n++; if (c.n >= FLOCK.tally.most) c.full = 0; this.S.emit('notch', c.x, c.z, { n: c.n }); } }
  /** Every notch falls at once (The Tally). */
  private reckon() { const c = this.crook, S = this.S; if (!c || !c.n) return; const n = c.n, r = FLOCK.tally.r * S.area(); c.n = 0; S.emit('tally', c.x, c.z, { n, r, full: n >= FLOCK.tally.most }); S.wreck(c.x, c.z, r * .6, c.x, c.z, 'heavy'); for (const e of S.around(c.x, c.z, r)) if (e.st !== 'rise') S.hurtFoe(e, n * (FLOCK.tally.hit * S.edge() + e.max * (e.f.id === 'boss' ? FLOCK.tally.abbot : e.elite || GREAT.has(e.f.id) ? FLOCK.tally.large : FLOCK.tally.of)), 'tally', { stag: n >= FLOCK.tally.most ? 3 : 1.5, push: 120, fx: c.x, fz: c.z }); }
  /** `dt` is the hero's time. */
  step(dt: number) {
    if (!this.on) return; const S = this.S, p = S.p; this.quick = Math.max(0, this.quick - dt); const c = this.crook;
    if (c) { c.t += dt; if (c.full >= 0) c.full += dt; const A = S.arena; c.idle = this.there && !S.en.some(e => e.dead < 0 && Math.hypot(e.x - c.x, e.z - c.z) < this.ring * 1.5) ? c.idle + dt : 0; if (this.burns <= 0 || c.idle > FLOCK.lure.idle || Math.hypot(c.x - p.x, c.z - p.z) > FLOCK.far || A && Math.hypot(c.x - A.x, c.z - A.z) > S.rim) this.take(false); }
    if (this.at) { const to = this.crook ?? p; this.go = Math.min(1, this.go + dt / FLOCK.go); const u = this.go, s = u * u * (3 - 2 * u); if (u >= 1 && !this.crook) this.at = null; else { this.at.x = this.from.x + (to.x - this.from.x) * s; this.at.z = this.from.z + (to.z - this.from.z) * s; } }
    for (const d of this.droves) { const was = d.t; d.t += dt; const L = Math.hypot(d.x1 - d.x0, d.z1 - d.z0) || 1, ux = (d.x1 - d.x0) / L, uz = (d.z1 - d.z0) / L, lead = Math.min(1, d.t / FLOCK.go) * L; if (was > FLOCK.go) continue; for (const e of S.en) { if (e.dead >= 0 || e.gate || e.st === 'rise' || d.met.has(e.id)) continue; const f = (e.x - d.x0) * ux + (e.z - d.z0) * uz; if (f < -8 || f > lead + 8 || Math.abs((e.x - d.x0) * uz - (e.z - d.z0) * ux) > FLOCK.drove.w * S.area() + e.f.r) continue; d.met.add(e.id); S.emit('trod', e.x, e.z, { rush:d.rush, first:d.met.size===1, en: e.id, a: Math.atan2(ux, uz) }); S.hurtFoe(e, (d.rush ? FLOCK.drove.rush : FLOCK.drove.hit) * S.edge(), d.rush ? 'stampede' : 'drove', { stag: 2, push: 80, fx: e.x - ux * 12, fz: e.z - uz * 12 }); } } this.droves = this.droves.filter(d => d.t < FLOCK.go + .05);
    for (const f of this.folds) { f.t += dt; if (f.t < FOLD.up) continue; for (const e of S.en) { if (e.dead >= 0 || e.f.id === 'boss' || e.f.id === 'hearse' || e.st === 'rise') { f.held.delete(e.id); continue; } const x = e.x - f.x, z = e.z - f.z, d = Math.hypot(x, z) || 1, m = f.r - e.f.r * .5; if (!f.held.has(e.id)) { if (d < m && f.t < f.T * (e.elite || GREAT.has(e.f.id) ? FOLD.great : 1)) f.held.add(e.id); continue; } if ((e.elite || GREAT.has(e.f.id)) && f.t > f.T * FOLD.great) { f.held.delete(e.id); continue; } if (d > m) { e.x = f.x + x / d * m; e.z = f.z + z / d * m; } } } this.folds = this.folds.filter(f => f.t < f.T);
    if (this.crook && this.there && this.has('f_cord') && p.act !== 'dead') this.sweep();
  }
  /** The cord of light between you and the crook. */
  private sweep() { const S = this.S, p = S.p, c = this.crook!, dx = c.x - p.x, dz = c.z - p.z, l2 = dx * dx + dz * dz; if (l2 < 26 * 26) return; for (const e of S.en) { if (e.dead >= 0 || e.gate || e.st === 'rise' || (this.cut.get(e.id) ?? -1) > S.t) continue; const u = Math.max(0, Math.min(1, ((e.x - p.x) * dx + (e.z - p.z) * dz) / l2)); if (Math.hypot(e.x - p.x - dx * u, e.z - p.z - dz * u) > e.f.r + FLOCK.cord.w) continue; this.cut.set(e.id, S.t + FLOCK.cord.again); S.emit('corded', e.x, e.z, { en: e.id, a: Math.atan2(dx, dz) }); S.hurtFoe(e, FLOCK.cord.hit * S.edge(), 'cord', { stag: .6 }); } if (this.cut.size > 80) for (const [k, t] of this.cut) if (t < S.t) this.cut.delete(k); }
}
