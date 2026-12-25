// Miracles: powers that fight by themselves beside the hero, and that his hands make better. See POWERS.md.
// Every one of them obeys the hero's own numbers: attack speed is how often, size is how large and how far, duration is how long.
import type { En, Sim } from './sim.ts'; import { BOONS, GREAT } from './data.ts';
/** The miracles that have a last form. */
const RISING = BOONS.filter(b => b.rise).map(b => b.id);
const TAU = Math.PI * 2, wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Whirling Axes. By rank: how many, and how far from you they turn. `v` radians a second, `again` seconds before the same foe is cut again, `out` seconds a third strike sends them out, to `far` times the distance. `share` is how much of your strike's blessing each cut carries. */
export const AXES = { n: [2, 3, 4], r: [48, 56, 64], v: 3.7, size: 13, again: .36, out: .8, far: 1.95, push: 45, share: .2 } as const;
/** Cinder Moths. By rank: how many hatch at once. `see` is how far they look for a foe that is not burning. */
export const MOTHS = { n: [2, 3, 4], every: 2.3, dur: 4.5, v: 165, r: 22, burn: 2, see: 190, most: 14, kid: .3, share: .3 } as const;
/** Halo. By rank: how many, how wide, how far. A blow at one on its way back sends it out again, `boost` harder each time. */
export const HALO = { n: [1, 1, 2], r: [15, 20, 20], far: [180, 215, 215], every: 2.1, v: 350, near: 11, wait: 26, boost: .25, most: 4, share: .6 } as const;
/** Breath of Winter. By rank: how wide the ring is, and how many times wider the burst of a dash runs. Rest your blade and the ring grows to `wide`. */
export const BREATH = { r: [58, 72, 86], burst: [1.8, 1.8, 2.7], every: .5, chill: .5, rest: .3, wide: 1.45, grow: 1.1, v: 330, cold: 2.5, hit: .7, again: .6, share: .07 } as const;
/** Grave Hounds. By rank: how many, and how hard a bite shakes a foe. `leash` is how far from you they hunt. After a kill they run and bite `fast` times quicker for `frenzy` seconds. */
export const HOUNDS = { n: [2, 2, 3], stag: [1, 3, 3], v: 185, bite: .62, at: .5, leash: 235, frenzy: 2, fast: 1.5, reach: 13, push: 70, share: .5 } as const;

// ---- what they become at rank three beside their partner (`rise` in data.ts)
/** Headsman's Round. The outer ring turns the other way, `far` times as wide. A third strike makes the rings trade places in `trade` seconds, flying past their new place by `over`. A cut opens `bleed`, and beheads who has less than `head` of its health (`elite` for elites). */
export const ROUND = { far: 1.62, v: .72, trade: .55, over: .3, bleed: .35, head: .12, elite: .07 } as const;
/** Phoenix. A bird every `every` seconds, `sooner` seconds earlier for each foe that dies burning. `turn` radians a second is how sharply it banks, `again` seconds before it burns the same foe again. */
export const PHOENIX = { every: 7.5, sooner: .35, least: 2.4, dur: 2.5, v: 285, turn: 4.4, r: 27, hit: 2.6, burn: 7, again: .75, see: 270, share: .6 } as const;
/** Trinity. How many corners, how far they fly, how fast the figure turns, how thick a beam is; what share of a single halo's cut each of the three does, and a beam of that. */
export const TRINE = { n: 3, far: 165, v: 300, spin: 1.25, w: 4, hit: .72, cut: .4, share: .3 } as const;
/** The Long Dark. How many times faster it chills, how long an arrow hangs before it falls, how long the burst freezes, and how much harder the cold bites whoever is Frozen. */
export const NIGHT = { chill: 2, hang: .34, freeze: 1.5, bite: 2.2 } as const;
/** The Wild Hunt. Every `every` seconds `n` runners, from `back` behind you to `run` further on, `gap` apart. Each foe is bitten twice at most. */
export const HUNT = { every: 7.5, n: 9, back: 190, run: 560, gap: 25, v: 345, r: 13, hit: 1.4, stag: 3, push: 120, share: .5 } as const;

export interface Bird { x: number; z: number; a: number; t: number; T: number; /** When each foe was last burned. */ hit: Map<number, number>; /** How hard it banks, -1 to 1. */ bank: number }
export interface Trine { r: number; th: number; far: number; back: boolean; t: number; k: number; hit: Set<number> }
export interface Runner { x: number; z: number; a: number; ran: number; end: number; walk: number; lead: boolean; /** Whom it bit last. */ last?: number }

export interface Moth { x: number; z: number; vx: number; vz: number; t: number; T: number; ph: number; /** The foe it flies to. */ to: En | null; think: number; /** It hatched from a death, so it carries no blessing. */ kid: boolean }
export interface Halo { x: number; z: number; a: number; d: number; far: number; back: boolean; /** Seconds on its way back. */ t: number; /** How often it was struck back. */ k: number; hit: Set<number> }
export interface Wave2 { x: number; z: number; r: number; R: number; hit: Set<number> }
export interface Hound { x: number; z: number; vx: number; vz: number; a: number; st: 'run' | 'bite' | 'heel'; t: number; T: number; to: En | null; done: boolean; /** Seconds of frenzy left. */ mad: number; walk: number; /** Seconds since it climbed out of the ground. */ up: number }

export class Miracles {
  private S: Sim; constructor(S: Sim) { this.S = S; }
  /** The axes: the angle of the first, seconds left of their flight outward, and when each foe may be cut again. */
  axes = { a: 0, out: 0, T: 1, cut: new Map<number, number>() };
  moths: Moth[] = []; private mothT = 1; private kidT = 0;
  halos: Halo[] = []; private haloT = .8;
  /** How much wider than usual the ring of cold is, and the bursts running out from it. */
  wide = 1; waves: Wave2[] = []; private breathT = 0; private waveT = 0;
  hounds: Hound[] = [];
  birds: Bird[] = []; private birdT = 0; trine: Trine | null = null; runners: Runner[] = []; private huntT = 0; private bitten = new Map<number, number>();
  /** The rings of the Headsman's Round: which one is outside, and seconds left of their trade. */
  round = { out: 1, t: 0 };
  /** Those that have ascended, so the moment is told once. */
  up = new Set<string>();
  /** One more of everything for each rank of Multitude. */
  private get many() { return this.S.virtues.get('v_many') ?? 0; }
  /** It has reached its last form. */
  is(id: string) { return this.S.risen(id); }
  /** Rank of a miracle, 0 if you do not have it. */
  rank(id: string) { return this.S.build.get(id)?.lv ?? 0; }
  private by<T>(id: string, v: readonly T[]): T { return v[Math.min(v.length, this.rank(id)) - 1]; }
  /** A blow that carries `share` of what your sword carries. What a blow sets off (bursts, arcs) carries nothing, so nothing runs for ever. */
  private blow(e: En, d: number, src: string, share: number, o: Parameters<Sim['hurtFoe']>[3] = {}) { const S = this.S, n = S.hurtFoe(e, d, src, o); if (share && e.dead < 0) S.carry(e, share); return n; }
  private get p() { return this.S.p; }
  /** Where they stand: beside you, or at the Shepherd's crook. */ private get o() { return this.S.flock; }
  private inside(q: { x: number; z: number }, m: number) { const A = this.S.arena; if (!A) return true; return Math.hypot(q.x - A.x, q.z - A.z) < this.S.rim - m; }

  step(dt: number) {
    const S = this.S; if (this.p.act === 'dead') return; for (const id of RISING) if (!this.up.has(id) && this.is(id)) this.ascend(id);
    if (S.has('mi_axes')) this.whirl(dt); if (S.has('mi_moths') || this.moths.length) this.flutter(dt); if (S.has('mi_halo') || this.halos.length) this.throwing(dt); if (S.has('mi_breath') || this.waves.length) this.breathe(dt); if (S.has('mi_hounds')) this.hunt(dt); if (this.birds.length || S.has('mi_moths')) this.soar(dt); if (this.runners.length || S.has('mi_hounds')) this.course(dt);
  }
  /** It shows what it has become at once. */
  private ascend(id: string) {
    const S = this.S, p = this.p; this.up.add(id); S.emit('ascend', p.x, p.z, { id }); if (id === 'mi_axes') { this.axes.out = 0; this.round.t = ROUND.trade; } if (id === 'mi_moths') this.birdT = .35; if (id === 'mi_halo') { this.halos = []; this.haloT = .3; } if (id === 'mi_breath') { this.waveT = 0; this.dashed(); } if (id === 'mi_hounds') this.huntT = .35; S.eng.ascend(id);
  }
  /** The axes fly out, or the rings trade places. */
  private fling() { const S = this.S; if (this.is('mi_axes')) { const q = this.round; if (q.t <= 0) { q.t = ROUND.trade * S.last(); q.out = 1 - q.out; S.emit('axes', this.o.x, this.o.z, { r: this.ringR(1) }); } } else if (S.has('mi_axes')) { const q = this.axes; q.T = AXES.out * S.last(); /* flung again while they are out: they go on from where they are */ q.out = q.out > 0 ? Math.max(q.out, q.T * (1 - Math.min(.5, 1 - q.out / q.T))) : q.T; S.emit('axes', this.o.x, this.o.z, { r: this.axeR * AXES.far }); } }
  /** All of them act at once (Homecoming). */
  now() { const S = this.S; this.fling(); this.mothT = this.birdT = this.haloT = this.huntT = 0; this.waveT = 0; this.dashed(); for (const h of this.hounds) h.mad = HOUNDS.frenzy * S.last(); }
  /** Your blade has just landed. The third strike flings the axes out, and any strike turns a halo that is on its way back. */
  swung(third: boolean, a: number, reach: number) {
    const p = this.p, S = this.S; if (third) this.fling();
    const T = this.trine; if (T) { if (T.back && Math.abs(T.r - Math.hypot(this.o.x - p.x, this.o.z - p.z)) < reach + this.haloR) { T.k = Math.min(HALO.most, T.k + 1); T.back = false; T.t = 0; T.hit.clear(); for (const h of this.halos) h.hit.clear(); S.emit('trine', p.x, p.z, { k2: T.k, a }); } return; }
    for (const h of this.halos) { const d = Math.hypot(h.x - p.x, h.z - p.z); if (!h.back || d > reach + this.haloR) continue; if (d > 22 && !third && Math.abs(wrapA(Math.atan2(h.x - p.x, h.z - p.z) - a)) > 1.7) continue; h.k = Math.min(HALO.most, h.k + 1); this.send(h, a); S.emit('volley', h.x, h.z, { a, k2: h.k }); }
  }
  dashed() { const S = this.S, p = this.o; if (!S.has('mi_breath') || this.waveT > 0) return; this.waveT = BREATH.again; const r = this.breathR; for (let i = 0; i <= this.many; i++) this.waves.push({ x: p.x, z: p.z, r: r * .4 - i * 62, R: BREATH.r[this.rank('mi_breath') - 1] * S.area() * this.by('mi_breath', BREATH.burst), hit: new Set() }); S.emit('gust', p.x, p.z, { r }); }
  died(e: En) { const S = this.S; if (e.burn > 0) this.birdT -= PHOENIX.sooner; if (e.burn > 0 && S.has('mi_moths') && this.kidT <= 0 && this.moths.length < MOTHS.most) { this.kidT = MOTHS.kid; this.hatch(e.x, e.z, true); } }

  // ---------------------------------------------------------------- axes
  /** How far out they turn now. */
  get axeR() { const q = this.axes, u = q.out > 0 ? 1 - q.out / q.T : 0; return this.by('mi_axes', AXES.r) * this.S.area() * (1 + (AXES.far - 1) * Math.sin(Math.PI * Math.min(1, u))); }
  /** How far out a ring of the Headsman's Round turns: 1 is the ring that is outside now. They cross on their way and overshoot a little, so the trade can be seen. */
  ringR(outside: number) { const q = this.round, u = q.t > 0 ? 1 - q.t / (ROUND.trade * this.S.last()) : 1, s = u * u * (3 - 2 * u), k = outside ? s : 1 - s; return this.by('mi_axes', AXES.r) * this.S.area() * (1 + (ROUND.far - 1) * k + (outside ? ROUND.over * Math.sin(Math.PI * u) : 0)); }
  get axeN() { return this.rank('mi_axes') ? this.by('mi_axes', AXES.n) + this.many : 0; }
  /** Every axe in the air: where, its angle, and whether it belongs to the ring that turns the other way. */
  *blades(): Generator<[number, number, number, boolean]> { const n = this.axeN, two = this.is('mi_axes'); for (let i = 0; i < n * (two ? 2 : 1); i++) { const other = i >= n, a = (other ? -this.axes.a * ROUND.v : this.axes.a) + (i % n + (other ? .5 : 0)) / n * TAU, r = two ? this.ringR(+(other ? this.round.out === 1 : this.round.out === 0)) : this.axeR; yield [this.o.x + Math.sin(a) * r, this.o.z + Math.cos(a) * r, a, other]; } }
  private whirl(dt: number) {
    const S = this.S, q = this.axes, as = S.flock.pace(); q.out = Math.max(0, q.out - dt); this.round.t = Math.max(0, this.round.t - dt); const two = this.is('mi_axes'); /* never wrapped: the second ring turns by a part of it */ q.a += AXES.v * as * (q.out > 0 || this.round.t > 0 ? 1.35 : 1) * dt; const R = AXES.size * S.area(), v = S.val('mi_axes'), t = S.t; if (q.cut.size > 60) for (const [k, w] of q.cut) if (w < t) q.cut.delete(k);
    for (const [x, z, a, other] of this.blades()) for (const e of S.around(x, z, R)) { if ((q.cut.get(e.id) ?? -1) > t || e.st === 'rise') continue; q.cut.set(e.id, t + AXES.again / as); this.blow(e, v, 'axe', AXES.share, { push: AXES.push, stag: .5, fx: this.o.x, fz: this.o.z }); if (!two || e.dead >= 0 || e.gate) continue; S.addBleed(e, ROUND.bleed); if (e.dead < 0 && e.f.id !== 'boss' && e.hp < e.max * (e.elite || GREAT.has(e.f.id) ? ROUND.elite : ROUND.head)) { S.emit('behead', e.x, e.z, { id: e.f.id, a: a + (other ? -1 : 1) * Math.PI / 2 }); S.hurtFoe(e, e.hp + 1, 'axe', { crit: false }); } }
  }

  // ---------------------------------------------------------------- moths
  private hatch(x: number, z: number, kid: boolean) { const S = this.S, a = S.rnd() * TAU, T = MOTHS.dur * S.last(); this.moths.push({ x, z, vx: Math.sin(a) * 95, vz: Math.cos(a) * 95, t: 0, T, ph: S.rnd() * TAU, to: null, think: .18 + S.rnd() * .12, kid }); S.emit('hatch', x, z, { kid }); }
  private flutter(dt: number) {
    const S = this.S, p = this.o; this.kidT -= dt; if (S.has('mi_moths') && (this.mothT -= dt * S.flock.pace()) <= 0) { if (S.en.some(e => e.dead < 0 && !e.gate && Math.hypot(e.x - p.x, e.z - p.z) < 260)) { this.mothT = MOTHS.every; for (let i = this.by('mi_moths', MOTHS.n) + this.many; i > 0 && this.moths.length < MOTHS.most; i--) this.hatch(p.x, p.z, false); } else this.mothT = .2; }
    const see = MOTHS.see * S.area(); for (const m of this.moths) {
      m.t += dt; m.think -= dt; if (m.to && (m.to.dead >= 0 || m.to.gate)) { m.to = null; m.think = Math.min(m.think, .05); }
      if (m.think <= 0) { m.think = .35; /* the nearest that does not burn yet and that no other moth has chosen. If all burn, the nearest */ let b: En | null = null, bd = 1e9; for (const e of S.en) { if (e.dead >= 0 || e.gate || e.st === 'rise') continue; const d = Math.hypot(e.x - m.x, e.z - m.z); if (d > see) continue; const w = d + (e.burn > 0 ? 260 : 0) + (this.moths.some(o => o !== m && o.to === e) ? 120 : 0); if (w < bd) { bd = w; b = e; } } m.to = b; }
      const e = m.to, wob = Math.sin(m.t * 11 + m.ph) * .9 + Math.sin(m.t * 4.7 + m.ph * 2) * .5, ox = e ? e.x : p.x + Math.sin(m.ph + S.t * 1.7) * 38, oz = e ? e.z : p.z + Math.cos(m.ph + S.t * 1.7) * 38, d = Math.hypot(ox - m.x, oz - m.z) || 1; /* it zigzags, but flies straight for the last steps, or it would circle its foe */ const a = Math.atan2(ox - m.x, oz - m.z) + wob * Math.min(1, d / 70), v = MOTHS.v * (e ? 1 : .6), k = 1 - Math.exp(-dt * 7); m.vx += (Math.sin(a) * v - m.vx) * k; m.vz += (Math.cos(a) * v - m.vz) * k; m.x += m.vx * dt; m.z += m.vz * dt;
      if (e && m.t > .15 && Math.hypot(e.x - m.x, e.z - m.z) < e.f.r + 6) { m.t = 99; const R = MOTHS.r * S.area(), v2 = S.val('mi_moths'); S.emit('moth', e.x, e.z, { r: R }); for (const o of S.around(e.x, e.z, R)) { this.blow(o, v2 * (o === e ? 1 : .6), 'moth', m.kid || o !== e ? 0 : MOTHS.share); S.addBurn(o, MOTHS.burn); } }
    }
    this.moths = this.moths.filter(m => m.t < m.T);
  }

  // ---------------------------------------------------------------- halo
  get haloR() { return this.rank('mi_halo') ? this.by('mi_halo', HALO.r) * this.S.area() : 0; }
  private get haloFar() { return this.by('mi_halo', HALO.far) * this.S.area(); }
  private send(h: Halo, a: number) { h.a = a; h.d = 0; h.t = 0; h.back = false; h.far = this.haloFar; h.hit.clear(); }
  private throwing(dt: number) {
    const S = this.S, p = this.o, me = this.p; if (this.is('mi_halo')) return this.weave(dt); if (S.has('mi_halo') && !this.halos.length && (this.haloT -= dt * S.flock.pace()) <= 0) {
      const far = this.haloFar, c = S.en.filter(e => e.dead < 0 && !e.gate && e.st !== 'rise' && Math.hypot(e.x - p.x, e.z - p.z) < far).sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z)); if (c.length) { this.haloT = HALO.every; const way = (e: En) => Math.atan2(e.x - p.x, e.z - p.z), a0 = way(c[0]); const n = this.by('mi_halo', HALO.n) + this.many, went = [a0]; for (let i = 0; i < n; i++) { const o = i && c.find(e => went.every(a => Math.abs(wrapA(way(e) - a)) > Math.min(.9, 2.6 / n))), h: Halo = { x: p.x, z: p.z, a: 0, d: 0, far: 0, back: false, t: 0, k: 0, hit: new Set() }; if (i) went.push(o ? way(o) : a0 + i / n * TAU); this.send(h, went[i]); this.halos.push(h); S.emit('halo', p.x, p.z, { a: h.a }); } } else this.haloT = .15; }
    const R = this.haloR || HALO.r[0], v0 = S.val('mi_halo'); for (const h of this.halos) {
      if (!h.back) { const u = h.d / h.far, go = HALO.v * (1.15 - .95 * u * u) * dt; h.d += go; h.x += Math.sin(h.a) * go; h.z += Math.cos(h.a) * go; if (h.d >= h.far || !this.inside(h, 10)) { h.back = true; h.t = 0; h.hit.clear(); } }
      else { h.t += dt; const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz) || 1, /* it slows as it nears you, and once your blade is on its way it waits for it: striking it back is a matter of rhythm, not of luck */ go = Math.min(me.act.startsWith('atk') && !me.hit && Math.hypot(me.x - h.x, me.z - h.z) < 60 ? Math.max(0, d - HALO.wait) : d, HALO.v * Math.min(1.35, .25 + h.t * 2.6, .4 + d / 150) * dt); h.a = Math.atan2(dx, dz); h.x += dx / d * go; h.z += dz / d * go; if (d < HALO.near) h.d = -1; }
      for (const e of S.around(h.x, h.z, R)) { if (h.hit.has(e.id) || e.st === 'rise') continue; h.hit.add(e.id); this.blow(e, v0 * (1 + HALO.boost * h.k), 'halo', HALO.share, { stag: 1 + h.k * .5, fx: h.x, fz: h.z }); }
    }
    const n = this.halos.length; this.halos = this.halos.filter(h => h.d >= 0); if (this.halos.length < n) S.emit('caught', p.x, p.z);
  }

  // ---------------------------------------------------------------- the ring of cold
  get breathR() { return this.rank('mi_breath') ? this.by('mi_breath', BREATH.r) * this.S.area() * this.wide : 0; }
  private breathe(dt: number) {
    const S = this.S, p = this.o, to = this.p.rest > BREATH.rest ? BREATH.wide : 1; this.wide += Math.sign(to - this.wide) * Math.min(Math.abs(to - this.wide), dt * (to > this.wide ? BREATH.grow : 3)); this.waveT -= dt; const v = S.val('mi_breath'), night = this.is('mi_breath'); if (night) for (const s of S.shots) if (s.t > 0 && (s.hang !== undefined || Math.hypot(s.x - p.x, s.z - p.z) < this.breathR)) { s.hang = (s.hang ?? NIGHT.hang) - dt; const k = Math.exp(-dt * 10); s.vx *= k; s.vz *= k; if (s.hang <= 0) { s.t = 0; S.m.cut++; S.emit('fell', s.x, s.z, { a: Math.atan2(s.vx, s.vz) }); } }
    if (S.has('mi_breath') && (this.breathT -= dt * S.flock.pace()) <= 0) { this.breathT = BREATH.every; const L = S.around(p.x, p.z, this.breathR); for (const e of L) { this.blow(e, v * BREATH.every * (night && e.frozen > 0 ? NIGHT.bite : 1), 'breath', BREATH.share, { crit: false }); S.addChill(e, BREATH.chill * (night ? NIGHT.chill : 1)); /* what froze in the dark stays frozen there */ if (night && e.frozen > 0 && e.f.id !== 'boss' && !e.elite) e.frozen = Math.max(e.frozen, BREATH.every + .2); } S.emit('breath', p.x, p.z, { n: L.length }); }
    for (const w of this.waves) { w.r += BREATH.v * dt; if (w.r <= 0) continue; for (const e of S.around(w.x, w.z, w.r)) { if (w.hit.has(e.id)) continue; w.hit.add(e.id); this.blow(e, v * BREATH.hit, 'breath', 0, { push: 90, stag: 1, fx: w.x, fz: w.z }); if (night) S.freeze(e, NIGHT.freeze); else S.addChill(e, BREATH.cold); } } this.waves = this.waves.filter(w => w.r < w.R);
  }

  // ---------------------------------------------------------------- hounds
  private hunt(dt: number) {
    const S = this.S, p = this.o, me = this.p, as = S.flock.pace(), n = this.by('mi_hounds', HOUNDS.n) + this.many, leash = HOUNDS.leash * S.area(); while (this.hounds.length < n) { const a = me.a + Math.PI + (this.hounds.length - .5) * 1.4, x = p.x + Math.sin(a) * 34, z = p.z + Math.cos(a) * 34; this.hounds.push({ x, z, vx: 0, vz: 0, a: me.a, st: 'heel', t: 0, T: 1, to: null, done: true, mad: 0, walk: 0, up: 0 }); S.emit('whelp', x, z); }
    const mark = S.t < me.markT ? S.en.find(e => e.id === me.mark && e.dead < 0 && !e.gate) : undefined;
    this.hounds.forEach((h, i) => {
      h.up += dt; h.mad = Math.max(0, h.mad - dt); if (h.up < .5) return; const fast = h.mad > 0 ? HOUNDS.fast : 1, far = Math.hypot(h.x - p.x, h.z - p.z); if (far > 420) { h.x = p.x - Math.sin(me.a) * 30; h.z = p.z - Math.cos(me.a) * 30; h.up = 0; h.to = null; h.st = 'heel'; S.emit('whelp', h.x, h.z); return; }
      if (h.st === 'bite') { h.t += dt; const e = h.to; h.x += h.vx * dt; h.z += h.vz * dt; h.vx *= Math.exp(-dt * 7); h.vz *= Math.exp(-dt * 7); if (!h.done && h.t >= h.T * HOUNDS.at) { h.done = true; if (e && e.dead < 0 && Math.hypot(e.x - h.x, e.z - h.z) < e.f.r + HOUNDS.reach * 2) { S.emit('bite', e.x, e.z, { a: h.a }); this.blow(e, S.val('mi_hounds'), 'hound', HOUNDS.share, { stag: this.by('mi_hounds', HOUNDS.stag), push: HOUNDS.push, fx: h.x, fz: h.z }); if (e.dead >= 0) { if (h.mad <= 0) S.emit('howl', h.x, h.z); h.mad = HOUNDS.frenzy * S.last(); } } } if (h.t >= h.T) { h.st = 'run'; h.t = 0; } return; }
      /* they drop everything for the foe you struck last. Otherwise each takes the nearest that no other hound has */ let to = mark && Math.hypot(mark.x - p.x, mark.z - p.z) < leash ? mark : null; if (!to) { let bd = 1e9; for (const e of S.en) { if (e.dead >= 0 || e.gate || e.st === 'rise' || Math.hypot(e.x - p.x, e.z - p.z) > leash) continue; const d = Math.hypot(e.x - h.x, e.z - h.z) + (this.hounds.some(o => o !== h && o.to === e) ? 60 : 0) - (e === h.to ? 25 : 0); if (d < bd) { bd = d; to = e; } } } h.to = to;
      const side = me.a + Math.PI + (i - (n - 1) / 2) * 1.2, tx = to ? to.x : p.x + Math.sin(side) * 32, tz = to ? to.z : p.z + Math.cos(side) * 32, dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz) || 1, near = to ? to.f.r + HOUNDS.reach : 7;
      if (d < near) { if (to) { h.st = 'bite'; h.t = 0; h.T = HOUNDS.bite / as / fast; h.done = false; h.a = Math.atan2(dx, dz); h.vx = dx / d * 60; h.vz = dz / d * 60; } else { h.st = 'heel'; h.vx = h.vz = 0; h.a += wrapA(me.a - h.a) * Math.min(1, dt * 5); } return; }
      h.st = 'run'; const v = HOUNDS.v * fast * (to ? 1 : Math.min(1, .35 + d / 90)), k = 1 - Math.exp(-dt * 10); /* each keeps to its own side of the foe, so they do not run inside one another */ let px = 0, pz = 0; for (const o of this.hounds) if (o !== h) { const ox = h.x - o.x, oz = h.z - o.z, q = Math.hypot(ox, oz) || 1; if (q < 26) { px += ox / q * (26 - q) * 5; pz += oz / q * (26 - q) * 5; } }
      h.vx += (dx / d * v + px - h.vx) * k; h.vz += (dz / d * v + pz - h.vz) * k; h.x += h.vx * dt; h.z += h.vz * dt; h.walk += Math.hypot(h.vx, h.vz) * dt; if (Math.hypot(h.vx, h.vz) > 12) h.a = Math.atan2(h.vx, h.vz);
      for (const o of S.touch(h.x, h.z)) { const lx = o.w ? h.x - o.x - Math.max(-o.w, Math.min(o.w, h.x - o.x)) : h.x - o.x, lz = h.z - o.z, q = Math.hypot(lx, lz), m = o.r + 5; if (q < m && q > .01) { h.x += lx / q * (m - q); h.z += lz / q * (m - q); } }
    });
  }

  // ---------------------------------------------------------------- Phoenix
  private soar(dt: number) {
    const S = this.S, p = this.o; if (this.is('mi_moths') && !this.birds.length) { this.birdT -= dt * S.flock.pace(); const c = this.birdT > 0 ? [] : S.en.filter(e => e.dead < 0 && !e.gate && e.st !== 'rise' && Math.hypot(e.x - p.x, e.z - p.z) < 230); if (this.birdT <= 0 && c.length) { this.birdT = PHOENIX.every; const n = 1 + this.many, a0 = this.thick(c); for (let i = 0; i < n; i++) this.birds.push({ x: p.x, z: p.z, a: a0 + i / n * TAU, t: 0, T: PHOENIX.dur * S.last(), hit: new Map(), bank: 0 }); S.emit('phoenix', p.x, p.z, { a: a0 }); } }
    const R = PHOENIX.r * S.area(), v = S.val('mi_moths') * PHOENIX.hit; for (const b of this.birds) {
      b.t += dt; /* it wants whoever it has not burned lately, near, and not behind it */ let to: En | null = null, bd = 1e9; for (const e of S.en) { if (e.dead >= 0 || e.gate || e.st === 'rise' || b.t - (b.hit.get(e.id) ?? -9) < PHOENIX.again || Math.hypot(e.x - p.x, e.z - p.z) > PHOENIX.see) continue; const d = Math.hypot(e.x - b.x, e.z - b.z), w = d + Math.abs(wrapA(Math.atan2(e.x - b.x, e.z - b.z) - b.a)) * 70; if (w < bd) { bd = w; to = e; } }
      const want = to ? Math.atan2(to.x - b.x, to.z - b.z) : Math.atan2(p.x + Math.sin(b.a + .9) * 90 - b.x, p.z + Math.cos(b.a + .9) * 90 - b.z), turn = Math.max(-1, Math.min(1, wrapA(want - b.a) * 2.2)); b.bank += (turn - b.bank) * Math.min(1, dt * 9); b.a += b.bank * PHOENIX.turn * dt; const go = PHOENIX.v * Math.min(1, .35 + b.t * 2) * dt; b.x += Math.sin(b.a) * go; b.z += Math.cos(b.a) * go;
      for (const e of S.around(b.x, b.z, R)) { if (e.st === 'rise' || b.t - (b.hit.get(e.id) ?? -9) < PHOENIX.again) continue; b.hit.set(e.id, b.t); S.addBurn(e, PHOENIX.burn); this.blow(e, v, 'phoenix', PHOENIX.share, { push: 60, stag: 2, fx: b.x, fz: b.z }); }
    }
    const n = this.birds.length; for (const b of this.birds) if (b.t >= b.T) S.emit('spent', b.x, b.z, { a: b.a }); this.birds = this.birds.filter(b => b.t < b.T); if (n && !this.birds.length) this.birdT = Math.max(this.birdT, PHOENIX.least);
  }
  /** Which way most of them stand. */
  private thick(c: En[]) { const p = this.o; let best = 0, a = 0; for (const e of c) { const q = Math.atan2(e.x - p.x, e.z - p.z); let n = 0; for (const o of c) if (Math.abs(wrapA(Math.atan2(o.x - p.x, o.z - p.z) - q)) < .5) n++; if (n > best) { best = n; a = q; } } return a; }

  // ---------------------------------------------------------------- Trinity
  private weave(dt: number) {
    const S = this.S, p = this.o, me = this.p, far = TRINE.far * S.area(); if (!this.trine) { this.halos = []; if ((this.haloT -= dt * S.flock.pace()) > 0) return; if (!S.en.some(e => e.dead < 0 && !e.gate && e.st !== 'rise' && Math.hypot(e.x - p.x, e.z - p.z) < far)) { this.haloT = .15; return; } this.haloT = HALO.every; this.trine = { r: 4, th: me.a, far, back: false, t: 0, k: 0, hit: new Set() }; for (let i = 0; i < TRINE.n + this.many; i++) this.halos.push({ x: p.x, z: p.z, a: 0, d: 0, far, back: false, t: 0, k: 0, hit: new Set() }); S.emit('trine', p.x, p.z, { k2: 0, a: me.a }); }
    const T = this.trine, n = this.halos.length, R = this.haloR, v = S.val('mi_halo') * TRINE.hit * (1 + HALO.boost * T.k), rim = S.arena ? S.rim - 12 : 1e9; T.th += TRINE.spin * dt;
    if (!T.back) { const u = T.r / T.far; T.r += TRINE.v * (1.15 - .95 * u * u) * dt; if (T.r >= T.far) { T.back = true; T.t = 0; T.hit.clear(); for (const h of this.halos) h.hit.clear(); } }
    else { T.t += dt; /* like a single halo, they wait for a blade that is on its way */ T.r -= Math.min(me.act.startsWith('atk') && !me.hit && !this.S.flock.away ? Math.max(0, T.r - HALO.wait) : T.r, TRINE.v * Math.min(1.35, .25 + T.t * 2.6, .4 + T.r / 150) * dt); if (T.r < HALO.near) { this.trine = null; this.halos = []; S.emit('caught', p.x, p.z); return; } }
    this.halos.forEach((h, i) => { const a = T.th + i / n * TAU; h.x = p.x + Math.sin(a) * T.r; h.z = p.z + Math.cos(a) * T.r; if (S.arena) { const q = Math.hypot(h.x - S.arena.x, h.z - S.arena.z); if (q > rim) { h.x = S.arena.x + (h.x - S.arena.x) / q * rim; h.z = S.arena.z + (h.z - S.arena.z) / q * rim; } } h.a = a; h.back = T.back; h.k = T.k; h.t = T.t; for (const e of S.around(h.x, h.z, R)) { if (h.hit.has(e.id) || e.st === 'rise') continue; h.hit.add(e.id); this.blow(e, v, 'halo', HALO.share, { stag: 1 + T.k * .5, fx: h.x, fz: h.z }); } });
    if (T.r > 14) for (const e of S.en) { if (e.dead >= 0 || e.gate || e.st === 'rise' || T.hit.has(e.id)) continue; for (let i = 0; i < n; i++) { const A = this.halos[i], B = this.halos[(i + 1) % n], dx = B.x - A.x, dz = B.z - A.z, u = Math.max(0, Math.min(1, ((e.x - A.x) * dx + (e.z - A.z) * dz) / (dx * dx + dz * dz || 1))), qx = A.x + dx * u, qz = A.z + dz * u; if (Math.hypot(e.x - qx, e.z - qz) > e.f.r + TRINE.w * S.area()) continue; T.hit.add(e.id); S.emit('beam', e.x, e.z, { a: Math.atan2(dx, dz) }); this.blow(e, v * TRINE.cut, 'halo', TRINE.share, { stag: .5 }); break; } }
  }

  // ---------------------------------------------------------------- The Wild Hunt
  private course(dt: number) {
    const S = this.S, p = this.o, me = this.p; if (this.is('mi_hounds') && !this.runners.length && (this.huntT -= dt * S.flock.pace()) <= 0) {
      const c = S.en.filter(e => e.dead < 0 && !e.gate && e.st !== 'rise' && Math.hypot(e.x - p.x, e.z - p.z) < 280); if (!c.length) this.huntT = .2; else { this.huntT = HUNT.every; this.bitten.clear(); const mark = S.t < me.markT ? c.find(e => e.id === me.mark) : undefined, a = mark ? Math.atan2(mark.x - p.x, mark.z - p.z) : this.thick(c), sx = Math.sin(a), cz = Math.cos(a), gap = HUNT.gap * S.area();
        /* a wedge: the leader first, the others behind it on both sides, none quite in line */ for (let i = 0; i < HUNT.n + this.many * 3; i++) { const row = Math.ceil(i / 2), side = (i % 2 ? 1 : -1) * row * gap + (i ? (S.rnd() - .5) * 8 : 0), late = HUNT.back + row * 21 + (i ? S.rnd() * 14 : 0); this.runners.push({ x: p.x - sx * late + cz * side, z: p.z - cz * late - sx * side, a, ran: 0, end: late + HUNT.run, walk: S.rnd() * 60, lead: !i }); }
        for (const h of this.hounds) h.mad = HOUNDS.frenzy * S.last(); S.emit('hunt', p.x, p.z, { a }); } }
    const v = S.val('mi_hounds') * HUNT.hit, R = HUNT.r * S.area(); for (const h of this.runners) { const go = HUNT.v * dt; h.x += Math.sin(h.a) * go; h.z += Math.cos(h.a) * go; h.ran += go; h.walk += go; for (const e of S.around(h.x, h.z, R * (h.lead ? 1.5 : 1))) { const n = this.bitten.get(e.id) ?? 0; if (e.st === 'rise' || n >= 2 || h.last === e.id) continue; h.last = e.id; this.bitten.set(e.id, n + 1); S.emit('bite', e.x, e.z, { a: h.a, pack: true, lead: h.lead }); this.blow(e, v * (h.lead ? 2 : 1), 'hunt', HUNT.share, { stag: HUNT.stag, push: HUNT.push, fx: h.x - Math.sin(h.a) * 9, fz: h.z - Math.cos(h.a) * 9 }); } }
    this.runners = this.runners.filter(h => h.ran < h.end);
  }
}
