// The Executioner: his Judgment is a great blade. It falls, executes whoever is nearly dead, stands in the ground, and flies when a third strike finds it. What each number is stands in ways.ts (`BLADE`), what each sword does with it in arms.ts (`DUET`).
import { DUET } from './arms.ts';
import { GREAT } from './data.ts';
import { LUNGE, type En, type Sim } from './sim.ts';
import { BLADE, Lore, type Walk } from './ways.ts';
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** A blade in the world. `st` says what it does now. */
export interface Great {
  id: number; x: number; z: number;
  /** `fall` until it lands (only those a Judgment did not bring itself), `stand` in the ground, `fly` thrown, `ring` round you, `spent` for a moment in the ground before it goes. */
  st: 'fall' | 'stand' | 'fly' | 'ring' | 'spent';
  /** Seconds in this state, and since it was called. */ t: number; age: number;
  /** Which way it flies, and which way it was last thrown. */ a: number;
  /** Size beside a plain one. */ k: number;
  /** Thrown by a third strike so often. */ throws: number;
  /** Called by a Judgment, by Wrath, or by an execution (Harvest). */ of: 'judge' | 'day' | 'reap';
  /** Falling: how long it takes, and on whom. */ late: number; on: En | null;
  /** Thrown: where it was struck, where this way began, how far it goes, how much of a throw's damage it does, and whether it is on its way back. */
  x0: number; z0: number; ox: number; oz: number; far: number; part: number; back: boolean;
  /** Whom it has hit on this way, and how many since it was struck. */ met: Set<number>; n: number;
  /** Round you: where it is on the circle, how wide that is, and when each enemy can be hit again. */ turn: number; wide: number; again: Map<number, number>;
  /** You have dashed through it since it last stood up (Pull It Free). */ pulled: boolean;
}
/** A head on its way to somebody else. */
export interface Head { x0: number; z0: number; x: number; z: number; e: En; t: number; dur: number; id: string }
/** A Judgment that has been called and still has to fall, whatever your hand does meanwhile. */
interface Due { x: number; z: number; t: number; paid: boolean }
/** A blade that is still in the air over the place where it will land. `left` is in seconds. */
export interface Coming { x: number; z: number; k: number; left: number; /** Your own Judgment. */ own: boolean }
/** What counts as the blade itself. */ const EDGE: ReadonlySet<string> = new Set(['cast', 'beam', 'fly']);

export class Headsman {
  private S: Sim; private lore = new Lore('headsman'); private ids = 1;
  blades: Great[] = []; heads: Head[] = []; private due: Due[] = []; private called: Due | null = null;
  /** An execution or a blade pulled free: the next strike is a third one. */ next = false;
  /** Executed by the last blow, the most by one, and in the whole run. */ took = 0; most = 0; taken = 0;
  /** Blades an execution has called since the last Judgment (Harvest). */ private reaped = 0;
  /** For the checks: how often one was thrown. */ thrown = 0;
  constructor(S: Sim) { this.S = S; }
  get on() { return this.lore.on; } has(id: string) { return this.lore.has(id); } v(id: string) { return this.lore.v(id); }
  begin(w: Walk) { this.lore.begin(w); }

  // ---------------------------------------------------------------- what it is worth
  /** Judgments you can hold, and blades that can stand. */ get holds() { return this.has('h_two') ? 2 : 1; } get stands() { return BLADE.most + (this.has('h_two') ? 1 : 0); }
  /** How much sooner Judgment comes back. */ get quick() { return this.v('h_quick') / 100; }
  private get great() { return this.has('h_great'); }
  /** How hard and how wide Judgment falls, beside a plain one. */
  get part() { return this.on ? BLADE.part * (1 + this.v('h_edge') / 100) * (this.great ? BLADE.great.part : 1) : 1; }
  get size() { return this.on ? (1 + this.v('h_wide') / 100) * (this.great ? BLADE.great.size : 1) : 1; }
  /** How large the blade itself is, and how far to each side it cuts while it flies. */ private get bulk() { return this.great ? BLADE.great.size : 1; } wide(b: Great) { return BLADE.fly.r * b.k * this.S.area(); }
  /** How far a third strike throws it. */ get far() { return BLADE.fly.far * (1 + this.v('h_far') / 100) * Math.sqrt(this.S.area()); }
  /** How far fear of it reaches, and safety. */ get near() { return BLADE.near * this.S.area(); }
  /** How near a blade has to stand for your third strike to reach it, whichever way you turn. */
  get grasp() { const S = this.S, A = S.atk('atk3'); return BLADE.reach + (S.arm === 'g_even' ? S.lunge + LUNGE.tip : (A.fwd + A.r) * S.area()); }
  /** Whether a third strike that way would find this one. */
  finds(b: Great, a: number) {
    const S = this.S, p = S.p, A = S.atk('atk3'), sn = Math.sin(a), cs = Math.cos(a), dx = b.x - p.x, dz = b.z - p.z, f = S.arm === 'g_even' ? Math.max(0, Math.min(S.lunge + LUNGE.tip, dx * sn + dz * cs)) : A.fwd * S.area();
    return b.st === 'stand' && Math.hypot(dx - sn * f, dz - cs * f) <= A.r * S.area() + BLADE.reach;
  }
  private beside(x: number, z: number) { const r = this.near; return this.blades.some(b => b.st === 'stand' && Math.hypot(b.x - x, b.z - z) < r); }
  /** What is left of a blow on you (In Its Shadow). */ get shelter() { const s = this.v('h_shade'); return s && this.beside(this.S.p.x, this.S.p.z) ? 1 - s / 100 : 1; }
  /** How fast this enemy still walks (Dread). */ pace(e: En) { const d = this.v('h_dread'); return d && this.beside(e.x, e.z) ? 1 - d / 100 : 1; }
  private large(e: En) { return !!e.elite || GREAT.has(e.f.id) || e.f.id === 'boss'; }
  /** What the class adds to a hit: the affinity of the falling blade, which is blood, and Dead Weight. */
  edge(e: En, src: string) { if (!EDGE.has(src)) return 1; return (src === 'fly' ? 1 : 1 + this.S.affinity('martyr') / 100) * (this.large(e) ? 1 + this.v('h_weight') / 100 : 1); }
  /** Whether the blade executes this one. Never the Abbot, and never through a shield. */
  doomed(e: En) { return e.dead < 0 && !e.gate && !(e.ward > 0) && e.f.id !== 'boss' && e.hp <= e.max * ((this.large(e) ? BLADE.large : BLADE.kill) + this.v('h_doom') / 100); }

  // ---------------------------------------------------------------- a Judgment
  /** The hand has come down. The Guillotine falls a moment later than the hand, and then this answers for it. */
  waits(x: number, z: number) { if (!this.great) return false; this.due.push({ x, z, t: BLADE.great.late, paid: this.S.p.owed }); return true; }
  /** Every blade still in the air, for whoever draws it or gets out of the way. */
  get coming(): Coming[] {
    const S = this.S, p = S.p, o: Coming[] = []; if (!this.on) return o; const late = this.great ? BLADE.great.late : 0;
    if (p.act === 'cast' && !p.hit) o.push({ x: p.cx, z: p.cz, k: this.bulk, left: Math.max(0, S.castHit - p.at) + late, own: true });
    for (const d of this.due) o.push({ x: d.x, z: d.z, k: this.bulk, left: Math.max(0, d.t), own: true });
    for (const b of this.blades) if (b.st === 'fall') o.push({ x: b.x, z: b.z, k: b.k, left: Math.max(0, b.late - b.t), own: false });
    return o;
  }
  private put(o: Partial<Great> & { x: number; z: number; of: Great['of'] }): Great {
    const b: Great = { id: this.ids++, st: 'stand', t: 0, age: 0, a: this.S.p.a, k: this.bulk, throws: 0, late: 0, on: null, x0: o.x, z0: o.z, ox: o.x, oz: o.z, far: 0, part: 1, back: false, met: new Set(), n: 0, turn: 0, wide: 0, again: new Map(), pulled: false, ...o };
    this.blades.push(b); return b;
  }
  /** Inside the ring of candles, and never on top of you. */
  private settle(b: Great) {
    const S = this.S, A = S.arena, p = S.p; if (Math.hypot(b.x - p.x, b.z - p.z) < 12) b.z = p.z - 13;
    if (A) { const x = b.x - A.x, z = b.z - A.z, d = Math.hypot(x, z), m = S.rim - 24; if (d > m) { b.x = A.x + x / d * m; b.z = A.z + z / d * m; } }
  }
  /** There is only room for so many: the oldest one breaks, one that stands before one that flies. */
  private room() {
    const L = this.blades.filter(b => b.of === 'judge' && b.st !== 'spent'); if (L.length < this.stands) return;
    const old = L.find(b => b.st === 'stand') ?? L[0]; this.end(old, false);
  }
  /** A Judgment has fallen here and done its damage: now the blade itself. */
  judged(x: number, z: number, r: number) {
    if (!this.on) return; const S = this.S; this.room(); const b = this.put({ x, z, of: 'judge' }); this.settle(b);
    S.emit('blade', x, z, { id: b.id, r, size: b.k, of: b.of, bx: b.x, bz: b.z }); this.reaped = 0;
    /* whoever it killed outright has lost his head as well */ this.sentence(x, z, r, S.en.filter(e => e.dead === 0 && Math.hypot(e.x - x, e.z - z) < r + e.f.r)); if (this.has('h_shock')) this.shock(x, z, r);
  }
  /** Everyone under it: they bleed, and those who are nearly dead are executed. `fell` has died of the blow already. */
  private sentence(x: number, z: number, r: number, fell: En[]) {
    const S = this.S; if (S.state !== 'play') return; this.took = 0; const L = [...fell], hit = S.around(x, z, r); this.cut([...hit, ...fell]);
    for (const e of hit) if (this.doomed(e)) { S.m.by.head = (S.m.by.head ?? 0) + Math.max(0, e.hp); S.kill(e, 'head', x, z); L.push(e); }
    for (const e of L) if (e.f.id !== 'boss') this.head(e); if (this.took) S.emit('executed', x, z, { n: this.took });
  }
  /** What a touch of the blade does besides the wound: Open Wounds, and Hunger for whoever bled before it. */
  private cut(L: En[]) {
    const S = this.S, p = S.p, open = this.has('h_open'); let fed = 0;
    for (const e of L) { if (e.gate) continue; if (e.bleed > 0) fed++; if (open && e.dead < 0) S.addBleed(e, BLADE.bleed); }
    if (fed && this.has('h_hunger') && p.casts < S.maxCast) { p.castT += fed * BLADE.hunger; S.emit('hunger', p.x, p.z, { n: fed }); }
  }
  /** Somebody is executed. */
  private head(e: En) {
    const S = this.S, p = S.p; this.taken++; this.took++; this.most = Math.max(this.most, this.took); S.emit('headoff', e.x, e.z, { en: e.id, id: e.f.id, n: this.took });
    if (this.has('h_rite') && this.taken % BLADE.rite === 0) S.heal(this.v('h_rite'));
    if (this.has('h_follow') && !this.next) { this.next = true; S.emit('follow', p.x, p.z); }
    if (this.has('h_roll')) this.roll(e); if (this.has('h_reap')) this.reap(e);
  }
  private nearest(x: number, z: number, see: number, not: (e: En) => boolean): En | null {
    let b: En | null = null, bd = see; for (const o of this.S.en) { if (o.dead >= 0 || o.gate || o.st === 'rise' || not(o)) continue; const d = Math.hypot(o.x - x, o.z - z) - o.f.r; if (d < bd) { bd = d; b = o; } } return b;
  }
  private roll(e: En) {
    const S = this.S, K = BLADE.skull; if (this.heads.length >= K.most) return; const b = this.nearest(e.x, e.z, K.see * S.area(), o => this.heads.some(h => h.e === o)); if (!b) return;
    this.heads.push({ x0: e.x, z0: e.z, x: e.x, z: e.z, e: b, t: 0, dur: .14 + Math.hypot(b.x - e.x, b.z - e.z) / K.v, id: e.f.id }); S.emit('roll', e.x, e.z, { en: e.id });
  }
  /** Harvest: a smaller blade for the nearest one who does not have one coming. */
  private reap(e: En) {
    const S = this.S, K = BLADE.reap; if (this.reaped >= K.most) return; const b = this.nearest(e.x, e.z, K.see * S.area(), o => this.blades.some(q => q.st === 'fall' && q.on === o)); if (!b) return;
    this.reaped++; this.put({ x: b.x, z: b.z, of: 'reap', st: 'fall', late: K.late, on: b, k: this.bulk * K.size }); S.emit('reaping', b.x, b.z, { en: b.id });
  }
  private shock(x: number, z: number, r: number) {
    const S = this.S, K = BLADE.shock, R = r * K.r; S.emit('bladequake', x, z, { r: R });
    for (const e of S.around(x, z, R)) { if (e.gate) continue; S.hurtFoe(e, K.hit * S.edge(), 'quake', { stag: 1, push: 40, fx: x, fz: z }); if (e.dead < 0 && e.f.id !== 'boss') S.stagger(e, K.stun); }
  }
  /** Day of Reckoning: one blade for each of the five strongest. */
  wrath(_L: En[]) {
    if (!this.has('h_day')) return; const S = this.S, p = S.p, K = BLADE.day, rank = (e: En) => (e.f.id === 'boss' ? 2e9 : this.large(e) ? 1e9 : 0) + e.hp; this.reaped = 0;
    const L = S.around(p.x, p.z, K.r * S.area()).filter(e => !e.gate && e.st !== 'rise').sort((a, b) => rank(b) - rank(a)).slice(0, K.n);
    L.forEach((e, i) => this.put({ x: e.x, z: e.z, of: 'day', st: 'fall', on: e, late: BLADE.hit + i * K.gap + (this.great ? BLADE.great.late : 0) })); if (L.length) S.emit('reckoning', p.x, p.z, { n: L.length });
  }
  /** A blade no Judgment brought has landed. It does what the falling blade does, and if there is room one of Wrath stays. */
  private lands(b: Great) {
    const S = this.S, p = S.p, small = b.of === 'reap', r = S.castR * (small ? BLADE.reap.size : 1), d = 42 * S.castPart * (1 + S.val('bl_cast') / 100) * (small ? BLADE.reap.part : 1), { x, z } = b;
    const stay = b.of === 'day' && this.blades.filter(q => q.of === 'judge' && q.st !== 'spent').length < this.stands; b.t = 0; b.on = null; b.st = stay ? 'stand' : 'spent'; if (stay) { b.of = 'judge'; this.settle(b); }
    S.emit('blade', x, z, { id: b.id, r, size: b.k, of: small ? 'reap' : 'day', bx: b.x, bz: b.z });
    S.wreck(x, z, r, p.x, p.z, 'heavy'); S.restless.lay(x, z, r); S.tithe.strike(x, z, r); S.haunts.strike(x, z, r); const hit = S.around(x, z, r);
    for (const e of hit) S.hurtFoe(e, d, 'cast', { stag: BLADE.stag, push: BLADE.push * (small ? .4 : 1), fx: x, fz: z });
    this.sentence(x, z, r, hit.filter(e => e.dead >= 0)); if (!small && this.has('h_shock')) this.shock(x, z, r);
  }

  // ---------------------------------------------------------------- the third strike finds it
  /** A strike begins. One that was given does not give the next. */
  swung(n: number) { if (n === 3) this.next = false; }
  /** A strike has found everyone it finds: `x`, `z` is the middle of it, for a lunge the place where it began. */
  closed(third: boolean, x: number, z: number, a: number, r: number, big: number, thrust: boolean) {
    if (!this.on) return; const S = this.S, p = S.p, D = DUET.headsman, light = !third; if (light && S.arm !== 'g_even') return;
    const half = S.atk('atk1').half + .3, near = r + BLADE.reach, lane = thrust ? Math.hypot(p.x - x, p.z - z) + LUNGE.tip : 0, sn = Math.sin(a), cs = Math.cos(a);
    for (const b of this.blades) {
      if (b.st !== 'stand') continue; const dx = b.x - x, dz = b.z - z, on = Math.max(0, Math.min(lane, dx * sn + dz * cs)), d = Math.hypot(dx - sn * on, dz - cs * on); if (d > near) continue;
      if (light && d > 18 && Math.abs(turn(a, Math.atan2(dx, dz))) > half) continue; const full = S.arm === 'g_hush' && big > .995;
      if (third) b.throws++; this.thrown++; Object.assign(b, { st: 'fly', t: 0, a, x0: b.x, z0: b.z, ox: b.x, oz: b.z, back: false, n: 0, far: this.far * (light ? D.g_even.part : full ? D.g_hush.far : 1), part: (light ? D.g_even.part : 1) * (full ? 1 + D.g_hush.hit : 1) * (S.arm === 'g_sword' ? 1 + D.g_sword.hit : 1) }); b.met.clear();
      S.emit('bladefly', b.x, b.z, { id: b.id, a, size: b.k, light, full, n: b.throws });
    }
  }
  /** What one hit of a thrown blade does, before anything of yours is added. */
  private weight(b: Great) { return BLADE.fly.hit * b.part * (this.great ? BLADE.great.part : 1) * this.S.edge(); }
  /** Whoever stands on the way it has just come, each once. */
  private through(b: Great, x: number, z: number) {
    const S = this.S, F = BLADE.fly, w = this.wide(b), dx = b.x - x, dz = b.z - z, l2 = dx * dx + dz * dz || 1, a = Math.atan2(dx, dz), sn = Math.sin(a), cs = Math.cos(a), gain = this.v('h_gain') / 100, hit: [number, En][] = [];
    for (const e of S.en) { if (e.dead >= 0 || e.gate || b.met.has(e.id)) continue; const u = Math.max(0, Math.min(1, ((e.x - x) * dx + (e.z - z) * dz) / l2)); if (Math.hypot(e.x - x - dx * u, e.z - z - dz * u) < w + e.f.r) hit.push([u, e]); }
    hit.sort((p, q) => p[0] - q[0]); for (const [, e] of hit) { b.met.add(e.id); S.hurtFoe(e, this.weight(b) * (1 + gain * b.n), 'fly', { stag: F.stag, push: F.push, fx: e.x - sn * 14, fz: e.z - cs * 14 }); b.n++; }
    if (hit.length) this.cut(hit.map(q => q[1])); S.wreck(b.x, b.z, w * .7, b.x - sn * 9, b.z - cs * 9, 'heavy'); S.restless.lay(b.x, b.z, w); S.tithe.strike(b.x, b.z, w);
  }
  /** Fire where it has been (Burning Trail). Where some of it burns already, that burns on. */
  private burn(b: Great) {
    if (!this.has('h_trail')) return; const S = this.S, T = BLADE.trail, dur = T.last * S.last(), old = S.fields.find(f => f.trail && Math.hypot(f.x - b.x, f.z - b.z) < T.r * 1.2);
    if (old) { old.dur = Math.max(old.dur, old.t + dur); return; } S.fields.push({ x: b.x, z: b.z, r: T.r * S.area() * Math.sqrt(b.k), dps: T.dps * S.edge(), burn: 1, t: 0, dur, tick: 0, foe: false, k: 'fire', trail: true });
  }
  /** It has flown as far as it goes. */
  private arrived(b: Great) {
    const S = this.S; if (b.throws >= BLADE.throws) { this.end(b, true); return; } if (b.throws) b.pulled = false; b.st = 'stand'; b.t = 0; this.settle(b); S.emit('bladestand', b.x, b.z, { id: b.id, size: b.k, a: b.a });
  }
  private end(b: Great, broke: boolean) { this.blades = this.blades.filter(q => q !== b); this.S.emit('bladegone', b.x, b.z, { id: b.id, size: b.k, a: b.a, broke, st: b.st }); }
  /** One step of a thrown blade. It leaves like a stone from a sling and is slow where it turns. */
  private fly(b: Great, dt: number, harm = true) {
    const S = this.S, F = BLADE.fly, x = b.x, z = b.z, storm = this.has('h_storm'); let end = false;
    if (b.back && storm) { /* home to you, faster and faster */ const p = S.p, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1, R = BLADE.storm.r * Math.sqrt(S.area()) * Math.sqrt(b.k), go = Math.min(Math.max(0, d - R), F.v * 1.3 * Math.min(1, .15 + b.t * 2.2) * dt); b.x += dx / d * go; b.z += dz / d * go; end = d - go <= R + 1; }
    else { const l = b.back ? Math.hypot(b.x0 - b.ox, b.z0 - b.oz) : b.far, u = Math.min(1, b.t * F.v / Math.max(40, l)), k = b.back ? u * u * (3 - 2 * u) : 1 - (1 - u) ** 1.7, a = b.back ? Math.atan2(b.x0 - b.ox, b.z0 - b.oz) : b.a; b.x = b.ox + Math.sin(a) * l * k; b.z = b.oz + Math.cos(a) * l * k; end = u >= 1; }
    const A = S.arena; if (A) { const X = b.x - A.x, Z = b.z - A.z, d = Math.hypot(X, Z), m = S.rim - 24; if (d > m) { b.x = A.x + X / d * m; b.z = A.z + Z / d * m; if (!b.back) end = true; } }
    if (harm) { this.through(b, x, z); this.burn(b); } if (!end) return;
    if (!b.back && (storm || this.has('h_back'))) { b.back = true; b.t = 0; b.ox = b.x; b.oz = b.z; b.met.clear(); S.emit('bladeturn', b.x, b.z, { id: b.id }); return; }
    if (storm && b.back) { b.st = 'ring'; b.t = 0; b.turn = Math.atan2(b.x - S.p.x, b.z - S.p.z); b.wide = Math.hypot(b.x - S.p.x, b.z - S.p.z); b.again.clear(); b.met.clear(); S.emit('bladering', b.x, b.z, { id: b.id }); return; } this.arrived(b);
  }
  /** Blade Storm: round you, and everyone it meets is hit again and again, but only bleeds once. */
  private ring(b: Great, dt: number, harm = true) {
    const S = this.S, p = S.p, K = BLADE.storm, R = K.r * Math.sqrt(S.area()) * Math.sqrt(b.k), w = this.wide(b); b.wide += (R - b.wide) * (1 - Math.exp(-dt * 9)); b.turn += K.turn * dt; b.x = p.x + Math.sin(b.turn) * b.wide; b.z = p.z + Math.cos(b.turn) * b.wide; b.a = b.turn + Math.PI / 2;
    if (harm) { const fresh: En[] = []; for (const e of S.around(b.x, b.z, w)) { if (e.gate || (b.again.get(e.id) ?? -9) > b.t) continue; b.again.set(e.id, b.t + K.again); S.hurtFoe(e, this.weight(b) * K.part, 'fly', { stag: 1, push: 50, fx: p.x, fz: p.z }); if (!b.met.has(e.id)) { b.met.add(e.id); fresh.push(e); } } if (fresh.length) this.cut(fresh); this.burn(b); }
    if (b.t >= K.last * S.last()) this.arrived(b);
  }

  // ---------------------------------------------------------------- a dash, and time
  /** A Judgment that has been called falls, even if you are gone when it does. */
  dashed() { if (!this.called) return; const c = this.called; this.called = null; this.due.push({ ...c, t: c.t + (this.great ? BLADE.great.late : 0) }); }
  /** Every step of a dash: through a blade that stands, and it is yours to swing (Pull It Free). Once each time it stands up. */
  pass() {
    if (!this.has('h_step')) return; const S = this.S, p = S.p;
    for (const b of this.blades) { if (b.st !== 'stand' || b.pulled || b.t < .05 || Math.hypot(b.x - p.x, b.z - p.z) > 17 * b.k + 5) continue; b.pulled = true; this.next = true; p.dashes = Math.min(S.maxDash, p.dashes + 1); S.emit('pull', b.x, b.z, { id: b.id, a: p.a }); }
  }
  /** `dt` is the hero's time. */
  step(dt: number) {
    if (!this.on) return; const S = this.S, p = S.p; this.called = p.act === 'cast' && !p.hit ? { x: p.cx, z: p.cz, t: Math.max(0, S.castHit - p.at), paid: p.owed } : null;
    if (this.due.length) { const now = this.due.filter(d => (d.t -= dt) <= 0); this.due = this.due.filter(d => d.t > 0); for (const d of now) { const owed = p.owed; p.owed = d.paid; S.judgment(d.x, d.z); p.owed = owed; } }
    for (const h of this.heads) { h.t += dt; const k = Math.min(1, h.t / h.dur); h.x = h.x0 + (h.e.x - h.x0) * k; h.z = h.z0 + (h.e.z - h.z0) * k; if (k >= 1 && h.e.dead < 0) { S.emit('thud', h.e.x, h.e.z, { en: h.e.id }); S.hurtFoe(h.e, BLADE.skull.hit * S.edge(), 'skull', { stag: 2, push: 70, fx: h.x0, fz: h.z0 }); } }
    this.heads = this.heads.filter(h => h.t < h.dur);
    for (const b of [...this.blades]) { b.t += dt; b.age += dt; switch (b.st) {
      case 'fall': if (b.on && b.late - b.t > .07) { /* it may still move with whom it was meant for */ b.x = b.on.x; b.z = b.on.z; } if (b.t >= b.late) this.lands(b); break;
      case 'stand': if (b.t >= BLADE.stay * S.last()) this.end(b, false); break;
      case 'fly': this.fly(b, dt); break;
      case 'ring': this.ring(b, dt); break;
      case 'spent': if (b.t >= .5) this.end(b, false); break;
    } }
  }
  /** The run is over: nothing falls any more, and what is in the air comes to rest. */
  rest(dt: number) { if (!this.on) return; this.due = []; this.heads = []; this.called = null; this.blades = this.blades.filter(b => b.st !== 'fall'); for (const b of [...this.blades]) { b.t += dt; if (b.st === 'fly') this.fly(b, dt, false); else if (b.st === 'ring') this.arrived(b); } }
}
