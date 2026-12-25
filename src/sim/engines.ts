// The second five miracles: a wheel that rolls through the crowd, a hand that falls from above, a splinter that leaps, a likeness at your back, and hands out of the ground. See POWERS.md; the first five are in miracles.ts.
// They keep the same laws: attack speed is how often, size is how large and how far, duration is how long, and each blow carries a share of what your sword carries.
import { GREAT } from './data.ts'; import type { En, Sim } from './sim.ts';
const TAU = Math.PI * 2, wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Burning Wheel. By rank: how many, how large, how fast. It rolls straight on until it is `far` from you (across, and into the picture), then comes home past your side, `side` away. Strike it and it goes where you aim, `quick` faster and `boost` harder for every blow of the rally. */
export const WHEEL = { n: [1, 1, 2], r: [15, 20, 20], v: [172, 196, 196], far: [265, 225], side: 20, turn: 6.2, lean: 1.9, again: .5, burn: 1.5, push: 80, stag: 1, quick: .17, boost: .25, most: 5, share: .35 } as const;
/** Catherine Wheel. Every `every` seconds `n` sparks fly off it, `far` at most. */
export const CATHERINE = { every: .24, n: 3, v: 250, far: 105, r: 7, hit: .4, burn: 1 } as const;
/** The Heavy Hand. By rank: how many, how wide. `fall` seconds from its shadow to the blow. A perfect dash calls one down on whoever struck at you. From rank two a shock runs out to `shock` times as far and does `soft` of the blow. */
export const FIST = { n: [1, 1, 2], r: [40, 46, 46], every: 3.7, see: 215, fall: .55, quick: .2, stag: 5, push: 150, shock: 1.8, soft: .4, share: 1 } as const;
/** Court in Session. Three blows on one spot, each wider. */
export const COURT = { n: 3, gap: .3, wide: [1, 1.35, 1.75], hit: .75 } as const;
/** The Splinter. By rank: how often it leaps, how many are thrown. `see` is the longest leap. Through a Frozen foe it becomes `split`, and the new ones do `part` of its harm. */
export const SPLINTER = { leaps: [4, 6, 6], n: [1, 1, 2], every: 2.1, v: 430, see: 135, first: 190, chill: 1, split: 3, part: .5, most: 20, share: .25 } as const;
/** The North Star. Six spears of ice run out from where a splinter ended. */
export const STAR = { arms: 6, r: 84, w: 11, grow: .2, last: .6, hit: 1.6, chill: 3, again: .9 } as const;
/** Blood Mirror. By rank: how many likenesses, how far they reach. Each strikes `late` after you, `off` behind you. */
export const MIRROR = { n: [1, 1, 2], reach: [58, 68, 68], half: 1.25, off: 34, late: .13, bleed: 1, share: .4 } as const;
/** Hall of Mirrors. A third strike calls `n` of them in a ring round where it fell, and all cut inward at once. */
export const HALL = { n: 6, r: 74, late: .2, reach: 62, half: .85, most: 3 } as const;
/** Hands of the Dead. By rank: how many graves, how wide, how long they hold. */
export const HANDS = { n: [1, 1, 2], r: [34, 43, 43], hold: [1.7, 2.1, 2.1], every: 3, /** Close, so that your third strike reaches whoever they hold. */ see: 125, rise: .22, tick: .4, heavy: .5, stay: .12, share: .3 } as const;
/** Mass Grave. How wide and how long; as it closes it bites once more, and takes whoever has less than `take` of its health (`elite` for the large ones) with it. */
export const PIT = { r: 92, hold: 2, every: 5, shut: 2.5, take: .25, elite: .1 } as const;

export interface Wheel { x: number; z: number; /** Where it rolls. */ a: number; home: boolean; /** Which side of you it will pass on. */ side: number; /** Blows of this rally. */ k: number; t: number; /** How far it has rolled, for its spokes. */ ran: number; hit: Map<number, number>; spark: number; th: number; /** Nearest it has been to you on this way home. */ near: number; /** Whom it leans towards as it leaves you. */ lean?: En }
export interface Spark { x: number; z: number; a: number; d: number; far: number }
export interface Fall { x: number; z: number; t: number; T: number; r: number; /** Which blow of the three, and which hand. */ k: number; left: boolean; hit: number; shock: boolean; done: boolean }
export interface Shard { x: number; z: number; a: number; to: En | null; last: En | null; left: number; t: number; /** Seconds without a foe to fly to. */ lost: number; /** It came out of a Frozen foe, or has become three already. */ kid: boolean; split?: boolean; d: number }
export interface Star { x: number; z: number; a: number; t: number; T: number; R: number; hit: Set<number> }
export interface Likeness { act: 'atk1' | 'atk2' | 'atk3'; x: number; z: number; a: number; t: number; T: number; /** It keeps to your side: how far round you it stands. -1: it stands still. */ round: number; r: number; half: number; hit: number; done: boolean; /** One of the six. */ hall?: Map<number, number> }
export interface Grave { x: number; z: number; r: number; t: number; T: number; tick: number; pit: boolean; held: En[]; seed: number }

export class Engines {
  private S: Sim; constructor(S: Sim) { this.S = S; }
  wheels: Wheel[] = []; sparks: Spark[] = [];
  falls: Fall[] = []; private fistT = 1.2; private left = false; private called = 0;
  shards: Shard[] = []; stars: Star[] = []; private shardT = .8; private threw = 0; private starT = 0;
  twins: Likeness[] = [];
  graves: Grave[] = []; private graveT = 1;
  private get many() { return this.S.virtues.get('v_many') ?? 0; }
  private is(id: string) { return this.S.risen(id); }
  rank(id: string) { return this.S.build.get(id)?.lv ?? 0; }
  private by<T>(id: string, v: readonly T[]): T { return v[Math.max(1, Math.min(v.length, this.rank(id))) - 1]; }
  /** A blow that carries `share` of what your sword carries. */
  private blow(e: En, d: number, src: string, share: number, o: Parameters<Sim['hurtFoe']>[3] = {}) { const S = this.S, n = S.hurtFoe(e, d, src, o); if (share && e.dead < 0) S.carry(e, share); return n; }
  private live(e: En) { return e.dead < 0 && !e.gate && e.st !== 'rise'; }
  /** The spot within `see` of you with most foes inside `R`, away from the spots already taken. Large foes count for more. */
  private thick(see: number, R: number, taken: { x: number; z: number }[] = []): En | null {
    const p = this.S.flock, L = this.S.en.filter(e => this.live(e) && Math.hypot(e.x - p.x, e.z - p.z) < see); let b: En | null = null, bs = 0;
    for (const e of L) { if (taken.some(q => Math.hypot(q.x - e.x, q.z - e.z) < R * 1.5)) continue; let v = 0; for (const o of L) if (Math.hypot(o.x - e.x, o.z - e.z) < R) v += o.f.id === 'boss' ? 5 : o.elite || GREAT.has(o.f.id) ? 2.5 : 1; v -= Math.hypot(e.x - p.x, e.z - p.z) / see * .5; if (v > bs) { bs = v; b = e; } } return b;
  }

  step(dt: number) {
    const S = this.S; if (S.p.act === 'dead') return; this.called -= dt; this.threw -= dt; this.starT -= dt;
    if (S.has('mi_wheel') || this.wheels.length) this.roll(dt); if (this.sparks.length) this.fly(dt); if (S.has('mi_fist') || this.falls.length) this.judge(dt); if (S.has('mi_shard') || this.shards.length) this.leap(dt); if (this.stars.length) this.shine(dt); if (this.twins.length) this.mimic(dt); if (S.has('mi_hands') || this.graves.length) this.bury(dt);
  }
  /** It shows what it has become at once. */
  /** All of them act at once (Homecoming). */
  now() { const S = this.S, p = S.p; this.fistT = this.shardT = this.graveT = 0; for (const w of this.wheels) { w.home = true; w.near = 1e9; w.k = Math.min(WHEEL.most, w.k + 2); w.hit.clear(); } this.mirror('atk3', p.x, p.z, 9, S.edge() * 26); }
  ascend(id: string) { const p = this.S.p; if (id === 'mi_fist') this.fistT = .35; if (id === 'mi_shard') { this.starT = STAR.again; this.open(p.x, p.z, 0); } if (id === 'mi_hands') this.graveT = .35; if (id === 'mi_mirror') this.hall(p.x, p.z, p.a, this.S.edge() * 13); }

  // ---------------------------------------------------------------- the wheel
  get wheelR() { return this.by('mi_wheel', WHEEL.r) * this.S.area(); }
  private roll(dt: number) {
    const S = this.S, p = S.flock, me = S.p, as = S.flock.pace(), n = S.has('mi_wheel') ? this.by('mi_wheel', WHEEL.n) + this.many : 0, R = this.wheelR, v0 = S.val('mi_wheel');
    while (this.wheels.length < n) { const e = this.thick(260, 60), a = (e ? Math.atan2(e.x - p.x, e.z - p.z) : me.a) + (this.wheels.length ? Math.PI : 0); this.wheels.push({ x: p.x, z: p.z, a, home: false, side: 1, k: 0, t: 0, ran: 0, hit: new Map(), spark: 0, th: 0, near: 1e9 }); S.emit('rolls', p.x, p.z, { a }); }
    for (const w of this.wheels) {
      w.t += dt; const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz);
      if (!w.home) { /* the edge of the picture, or of the ring of fire */ if (Math.abs(dx) > WHEEL.far[0] && dx * Math.sin(w.a) < 0 || Math.abs(dz) > WHEEL.far[1] && dz * Math.cos(w.a) < 0 || S.arena && Math.hypot(w.x - S.arena.x, w.z - S.arena.z) > S.rim - R - 4 && (w.x - S.arena.x) * Math.sin(w.a) + (w.z - S.arena.z) * Math.cos(w.a) > 0) { w.home = true; w.near = 1e9; w.side = wrapA(w.a - Math.atan2(dx, dz)) > 0 ? 1 : -1; S.emit('turned', w.x, w.z); } }
      else { /* it leans round and makes for a point beside you, so that it never runs over you */ const to = Math.atan2(dx, dz), px = p.x + Math.cos(to) * WHEEL.side * w.side, pz = p.z - Math.sin(to) * WHEEL.side * w.side, q = wrapA(Math.atan2(px - w.x, pz - w.z) - w.a); w.a += Math.sign(q) * Math.min(Math.abs(q), WHEEL.turn * (1 + .15 * w.k) * as * dt); w.near = Math.min(w.near, d); /* past you: the rally is lost unless you struck it */ if (d < 90 && d > w.near + 6) { w.home = false; w.k = 0; w.t = 0; /* it leans to where most foes stand, as far as a rolling wheel can */ const e = this.thick(WHEEL.far[1], 60), q = e ? wrapA(Math.atan2(e.x - w.x, e.z - w.z) - w.a) : 9; w.lean = e && Math.abs(q) < WHEEL.lean ? e : undefined; } }
      if (!w.home && w.lean) { const e = w.lean, q = wrapA(Math.atan2(e.x - w.x, e.z - w.z) - w.a); if (!this.live(e) || w.t > .9 || Math.hypot(e.x - w.x, e.z - w.z) < R + e.f.r) w.lean = undefined; else w.a += Math.sign(q) * Math.min(Math.abs(q), WHEEL.turn * as * dt); }
      /* once your blade is on its way the wheel waits for it, so striking it is rhythm and not luck */ const wait = w.home && Math.hypot(me.x - w.x, me.z - w.z) < 58 && me.act.startsWith('atk') && !me.hit ? .3 : 1, go = this.by('mi_wheel', WHEEL.v) * as * (1 + WHEEL.quick * w.k) * wait * dt; w.x += Math.sin(w.a) * go; w.z += Math.cos(w.a) * go; w.ran += go; const t = S.t; if (w.hit.size > 60) for (const [k, q] of w.hit) if (q < t) w.hit.delete(k);
      for (const e of S.around(w.x, w.z, R)) { if ((w.hit.get(e.id) ?? -1) > t || e.st === 'rise') continue; w.hit.set(e.id, t + WHEEL.again); this.blow(e, v0 * (1 + WHEEL.boost * w.k), 'wheel', WHEEL.share, { stag: WHEEL.stag + w.k * .5, push: WHEEL.push, fx: w.x - Math.sin(w.a) * 12, fz: w.z - Math.cos(w.a) * 12 }); S.addBurn(e, WHEEL.burn); }
      if (this.is('mi_wheel') && (w.spark -= dt * as) <= 0) { w.spark = CATHERINE.every; w.th += .7; for (let i = 0; i < CATHERINE.n; i++) this.sparks.push({ x: w.x, z: w.z, a: w.th + i / CATHERINE.n * TAU, d: 0, far: CATHERINE.far * S.area() }); S.emit('embers', w.x, w.z, { a: w.th }); }
    }
    this.wheels.length = Math.min(this.wheels.length, n);
  }
  private fly(dt: number) {
    const S = this.S, v = S.val('mi_wheel') * CATHERINE.hit; for (const s of this.sparks) { s.d += CATHERINE.v * dt; s.x += Math.sin(s.a) * CATHERINE.v * dt; s.z += Math.cos(s.a) * CATHERINE.v * dt; if (s.d < 14) continue; const e = S.around(s.x, s.z, CATHERINE.r).find(e => this.live(e)); if (!e) continue; s.d = 1e9; S.emit('singe', s.x, s.z); S.hurtFoe(e, v, 'spark', { crit: false, soft: true }); S.addBurn(e, CATHERINE.burn); } this.sparks = this.sparks.filter(s => s.d < s.far);
  }

  // ---------------------------------------------------------------- the hand
  private drop(x: number, z: number, T: number, k = 0) { const S = this.S; this.left = !this.left; const f: Fall = { x, z, t: 0, T, r: this.by('mi_fist', FIST.r) * S.area() * (this.is('mi_fist') ? COURT.wide[k] : 1), k, left: this.left, hit: S.val('mi_fist') * (this.is('mi_fist') ? COURT.hit : 1), shock: this.rank('mi_fist') >= 2, done: false }; this.falls.push(f); S.emit('loom', x, z, { r: f.r, T }); }
  /** All that falls on one spot. */
  private sentence(x: number, z: number, T: number) { if (this.is('mi_fist')) for (let k = 0; k < COURT.n; k++) this.drop(x, z, T + k * COURT.gap, k); else this.drop(x, z, T); }
  private judge(dt: number) {
    const S = this.S; if (S.has('mi_fist') && (this.fistT -= dt * S.flock.pace()) <= 0) { const R = this.by('mi_fist', FIST.r) * S.area(), on: { x: number; z: number }[] = []; for (let i = this.by('mi_fist', FIST.n) + this.many; i > 0; i--) { const e = this.thick(FIST.see, R, on); if (!e) break; on.push({ x: e.x, z: e.z }); this.sentence(e.x, e.z, FIST.fall + (on.length - 1) * .16); } this.fistT = on.length ? FIST.every : .2; }
    for (const f of this.falls) {
      f.t += dt; if (f.done || f.t < f.T) continue; f.done = true; const wide = f.shock ? f.r * FIST.shock : f.r; S.emit('fist', f.x, f.z, { r: f.r, r2: f.shock ? wide : 0, nth: f.k, left: f.left });
      for (const e of S.around(f.x, f.z, wide)) { if (e.st === 'rise') continue; const in_ = Math.hypot(e.x - f.x, e.z - f.z) < f.r + e.f.r; this.blow(e, f.hit * (in_ ? 1 : FIST.soft), 'fist', in_ ? FIST.share : 0, { stag: in_ ? FIST.stag : 1, push: in_ ? FIST.push * .5 : FIST.push, fx: f.x, fz: f.z, soft: !in_ || f.k === 1 }); }
      S.wreck(f.x, f.z, f.r, f.x, f.z, 'heavy');
    }
    this.falls = this.falls.filter(f => f.t < f.T + .45);
  }
  /** A perfect dash: the hand comes down on whoever struck at you. */
  perfect(x: number, z: number) { const S = this.S; if (!S.has('mi_fist') || this.called > 0) return; this.called = 1; const e = S.around(x, z, 70).filter(e => this.live(e)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; this.sentence(e ? e.x : S.p.x, e ? e.z : S.p.z, FIST.quick); }

  // ---------------------------------------------------------------- the splinter
  private next(x: number, z: number, see: number, not: En | null, a?: number): En | null { let b: En | null = null, bd = 1e9; for (const e of this.S.en) { if (!this.live(e) || e === not) continue; const d = Math.hypot(e.x - x, e.z - z); if (d > see + e.f.r) continue; /* somebody else's foe is a worse one, or all three would fly together */ const w = d + (this.shards.some(s => s.to === e) ? 90 : 0) + (e.frozen > 0 ? -40 : 0) + (a === undefined ? 0 : Math.abs(wrapA(Math.atan2(e.x - x, e.z - z) - a)) * 90); if (w < bd) { bd = w; b = e; } } return b; }
  private cast(e: En, x: number, z: number, left: number, kid: boolean, last: En | null) { if (this.shards.length >= SPLINTER.most) return; this.shards.push({ x, z, a: Math.atan2(e.x - x, e.z - z), to: e, last, left, t: 0, lost: 0, kid, d: 0 }); }
  private toss(a?: number) { const S = this.S, p = S.flock, e = this.next(p.x, p.z, SPLINTER.first * S.area(), null, a); if (!e) return false; this.cast(e, p.x, p.z, this.by('mi_shard', SPLINTER.leaps), false, null); S.emit('flick', p.x, p.z, { a: Math.atan2(e.x - p.x, e.z - p.z) }); return true; }
  private leap(dt: number) {
    const S = this.S, see = SPLINTER.see * S.area(), v = S.val('mi_shard'); if (S.has('mi_shard') && (this.shardT -= dt * S.flock.pace()) <= 0) { let any = false; for (let i = this.by('mi_shard', SPLINTER.n) + this.many; i > 0; i--) any = this.toss() || any; this.shardT = any ? SPLINTER.every : .15; }
    for (const s of [...this.shards]) {
      s.t += dt; if (s.to && !this.live(s.to)) s.to = s.left > 0 ? this.next(s.x, s.z, see, s.last) : null; const e = s.to, go = SPLINTER.v * dt; if (e) s.a = Math.atan2(e.x - s.x, e.z - s.z); else s.lost += dt; s.x += Math.sin(s.a) * go; s.z += Math.cos(s.a) * go; s.d += go; if (!e) continue;
      if (Math.hypot(e.x - s.x, e.z - s.z) > e.f.r + go) continue; s.left--; const ice = e.frozen > 0; S.emit('splint', e.x, e.z, { a: s.a, ice }); this.blow(e, v * (s.kid ? SPLINTER.part : 1), 'splinter', SPLINTER.share, { stag: .5 }); S.addChill(e, SPLINTER.chill); s.last = e; s.to = s.left > 0 ? this.next(e.x, e.z, see, e) : null;
      if (ice && !s.kid && !s.split && s.left > 0) { S.emit('prism', e.x, e.z, { a: s.a }); for (let i = 1; i < SPLINTER.split; i++) { const o = this.next(e.x, e.z, see, e); if (o) this.cast(o, e.x, e.z, s.left, true, e); } s.split = true; }
      if (!s.to) { if (this.is('mi_shard') && this.starT <= 0) { this.starT = STAR.again; this.open(e.x, e.z, s.a); } s.lost = .001; }
    }
    this.shards = this.shards.filter(s => s.lost < .16);
  }
  private open(x: number, z: number, a: number) { const S = this.S, R = STAR.r * S.area(); this.stars.push({ x, z, a, t: 0, T: STAR.last, R, hit: new Set() }); S.emit('star', x, z, { a, r: R }); }
  private shine(dt: number) {
    const S = this.S, v = S.val('mi_shard') * STAR.hit; for (const s of this.stars) { s.t += dt; if (s.t > STAR.grow + .1) continue; const r = s.R * Math.min(1, s.t / STAR.grow); for (const e of S.around(s.x, s.z, r)) { if (s.hit.has(e.id) || e.st === 'rise') continue; const dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz), q = Math.abs(wrapA((Math.atan2(dx, dz) - s.a) * STAR.arms)) / STAR.arms; if (d > 14 && Math.sin(q) * d > STAR.w * S.area() + e.f.r) continue; s.hit.add(e.id); this.blow(e, v, 'star', 0, { stag: 2 }); S.addChill(e, STAR.chill); } } this.stars = this.stars.filter(s => s.t < s.T);
  }

  // ---------------------------------------------------------------- the likeness
  /** Your blade has just fallen: `d` is what the blow was worth, `cx, cz` where it fell. */
  mirror(act: Likeness['act'], cx: number, cz: number, half: number, d: number) {
    const S = this.S; if (!S.has('mi_mirror')) return; const p = S.p, third = act === 'atk3', n = this.by('mi_mirror', MIRROR.n) + this.many, hit = d * S.val('mi_mirror') / 100, r = this.by('mi_mirror', MIRROR.reach) * S.area();
    /* at the crook they turn to whoever is nearest there */ const e = S.flock.away ? this.next(S.flock.x, S.flock.z, r + MIRROR.off, null) : null, face = e ? Math.atan2(e.x - S.flock.x, e.z - S.flock.z) - TAU / (n + 1) : p.a; for (let i = 1; i <= n; i++) { const round = i / (n + 1) * TAU, a = face + round; this.twins.push({ act, x: S.flock.x + Math.sin(a) * MIRROR.off, z: S.flock.z + Math.cos(a) * MIRROR.off, a, t: 0, T: MIRROR.late / S.flock.pace(), round, r, half: third ? 9 : Math.min(half, MIRROR.half), hit, done: false }); }
    S.emit('likeness', S.flock.x, S.flock.z, { a: p.a, act }); if (third && this.is('mi_mirror')) S.flock.away ? this.hall(S.flock.x, S.flock.z, p.a, d) : this.hall(cx, cz, p.a, d);
  }
  private hall(cx: number, cz: number, a0: number, d: number) { const S = this.S, R = HALL.r * S.area(), hall = new Map<number, number>(); for (let i = 0; i < HALL.n; i++) { const a = a0 + (i + .5) / HALL.n * TAU; this.twins.push({ act: 'atk3', x: cx + Math.sin(a) * R, z: cz + Math.cos(a) * R, a: a + Math.PI, t: 0, T: HALL.late / S.flock.pace(), round: -1, r: HALL.reach * S.area(), half: HALL.half, hit: d * Math.max(20, S.val('mi_mirror')) / 100, done: false, hall }); } S.emit('hall', cx, cz, { r: R }); }
  private mimic(dt: number) {
    const S = this.S, p = S.flock; for (const q of this.twins) {
      q.t += dt; if (q.round >= 0 && !q.done) { const a = q.a; q.x = p.x + Math.sin(a) * MIRROR.off; q.z = p.z + Math.cos(a) * MIRROR.off; } if (q.done || q.t < q.T) continue; q.done = true; S.emit('mirrored', q.x, q.z, { a: q.a, act: q.act, r: q.r });
      for (const e of S.around(q.x, q.z, q.r)) { if (e.st === 'rise') continue; const dx = e.x - q.x, dz = e.z - q.z; if (q.half < 9 && Math.hypot(dx, dz) > 16 && Math.abs(wrapA(Math.atan2(dx, dz) - q.a)) > q.half) continue; if (q.hall) { const n = q.hall.get(e.id) ?? 0; if (n >= HALL.most) continue; q.hall.set(e.id, n + 1); } this.blow(e, q.hit, 'likeness', MIRROR.share, { stag: q.act === 'atk3' ? 2 : 1, push: q.hall ? 0 : 60, fx: q.x, fz: q.z }); if (this.rank('mi_mirror') >= 2) S.addBleed(e, MIRROR.bleed); }
    }
    this.twins = this.twins.filter(q => q.t < q.T + .3);
  }

  // ---------------------------------------------------------------- the hands
  private bury(dt: number) {
    const S = this.S, pit = this.is('mi_hands'); if (S.has('mi_hands') && (this.graveT -= dt * S.flock.pace()) <= 0) { const R = (pit ? PIT.r : this.by('mi_hands', HANDS.r)) * S.area(), on: Grave[] = []; for (let i = (pit ? 1 : this.by('mi_hands', HANDS.n)) + this.many; i > 0; i--) { const e = this.thick(HANDS.see, R, on); if (!e) break; const g: Grave = { x: e.x, z: e.z, r: R, t: 0, T: (pit ? PIT.hold : this.by('mi_hands', HANDS.hold)) * S.last(), tick: 0, pit, held: [], seed: Math.floor(S.rnd() * 1000) }; on.push(g); this.graves.push(g); S.emit('graves', g.x, g.z, { r: R, T: g.T, pit }); } this.graveT = on.length ? pit ? PIT.every : HANDS.every : .2; }
    const v = S.val('mi_hands'); for (const g of this.graves) {
      const was = g.t; g.t += dt; if (g.t < HANDS.rise) continue; const end = HANDS.rise + g.T; if (g.t < end) { for (const e of S.around(g.x, g.z, g.r - 4)) if (!g.held.includes(e) && e.st !== 'rise' && !e.gate) { g.held.push(e); const big = e.elite || GREAT.has(e.f.id); if (e.f.id !== 'boss') { S.seize(e, (end - g.t) * (big ? HANDS.heavy : 1)); S.emit('grip', e.x, e.z, { en: e.id }); } } }
      /* the first pull comes as they close */ if (g.t < end && (g.tick -= dt) <= 0) { g.tick = HANDS.tick; for (const e of g.held) if (this.live(e) && Math.hypot(e.x - g.x, e.z - g.z) < g.r + e.f.r + 8) this.blow(e, v, 'hands', HANDS.share, { soft: true }); }
      if (was < end && g.t >= end && g.pit) { S.emit('sealed', g.x, g.z, { r: g.r }); for (const e of S.around(g.x, g.z, g.r)) { if (e.st === 'rise' || e.gate) continue; const big = e.elite || GREAT.has(e.f.id); if (e.f.id !== 'boss' && e.hp < e.max * (big ? PIT.elite : PIT.take)) { S.emit('under', e.x, e.z, { en: e.id, id: e.f.id }); S.hurtFoe(e, e.hp + 1, 'hands', { crit: false }); } else this.blow(e, v * PIT.shut, 'hands', 0, { stag: 2 }); } }
    }
    this.graves = this.graves.filter(g => g.t < HANDS.rise + g.T + .5);
  }
  /** Your third strike has found a foe the dead are holding: it is struck again. */
  gripped(e: En, d: number) { if (!(e.grip! > 0) || e.dead >= 0) return; this.S.emit('wrung', e.x, e.z, { en: e.id }); this.blow(e, d, 'hands', 0, { stag: 1 }); }

  // ---------------------------------------------------------------- your hands
  /** Your blade has just landed, `reach` round you. */
  swung(third: boolean, a: number, reach: number) {
    const S = this.S, p = S.p; for (const w of this.wheels) { const d = Math.hypot(w.x - p.x, w.z - p.z); if (d > reach + this.wheelR || w.t < .35 || !w.home) continue; if (d > 24 && !third && Math.abs(wrapA(Math.atan2(w.x - p.x, w.z - p.z) - a)) > 1.75) continue; w.k = Math.min(WHEEL.most, w.k + 1); w.a = a; w.lean = undefined; w.home = false; w.t = 0; w.hit.clear(); S.emit('rally', w.x, w.z, { a, k2: w.k }); }
    if (third && S.has('mi_shard') && this.threw <= 0) { if (this.toss(a)) this.threw = .45; }
  }
}
