// The Headsman: every blow of the sword draws a chalk line on a neck, and the third strike cuts along all of them at once. What each number is stands in ways.ts.
import { GREAT } from './data.ts'; import { ATK, LUNGE, RAISE, type En, type Sim } from './sim.ts'; import { GIFT, LINE, type Walk } from './ways.ts';
const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** A cut on its way to a neck: `t` seconds from now, along `n` lines. `again` is how many lines the blow that sent it draws anew. */
interface Due { sweep: boolean; e: En; n: number; t: number; again: number }
/** A head on its way to the next foe. */
export interface Head { x0: number; z0: number; x: number; z: number; e: En; t: number; dur: number; id: string }
/** The third strike running on along the ground (Long Shadow). */
export interface Shade { x: number; z: number; a: number; d: number; far: number; w: number; met: Set<number> }
/** A blade over the place where a third strike fell, waiting for you to step away (The Hanging Blade). `t` is its age, `off` the time since it was let go, -1 before. */
export interface Slab { x: number; z: number; r: number; hit: number; t: number; off: number; on: boolean }
/** A blow of the second Headsman, `t` seconds from now. */
export interface Echo { t: number; act: 'atk1' | 'atk2' | 'atk3'; x: number; z: number; a: number; cx: number; cz: number; r: number; half: number; hit: number; far: number; big: number }
export class Headsman {
  private S: Sim; on = false; private got = new Set<string>(); private due: Due[] = []; heads: Head[] = []; shades: Shade[] = []; slabs: Slab[] = []; echoes: Echo[] = [];
  /** A head was taken: the next strike is a third one (Follow Through). */ next = false; private again = false; /** The dead stand still this much longer (The Block). */ still = 0;
  /** Heads taken by the strike under way, and in the whole run. */ private took = 0; taken = 0; most = 0; private fresh: En[] = []; private passed = new Set<number>();
  constructor(S: Sim) { this.S = S; }
  begin(w: Walk) { this.on = w.way === 'headsman'; for (const g of w.got) this.got.add(g); }
  has(id: string) { return this.got.has(id); }
  /** How far around you a third strike finds lines. */
  reach(big = 0) { return this.has('h_day') && this.S.p.wrath > 0 ? GIFT.far : LINE.reach * this.S.area() * (1 + RAISE.reach * big); }
  /** Another line on this neck. */
  draw(e: En, n = 1) { if (!this.on || e.dead >= 0 || e.gate || n <= 0) return; const had = e.line ?? 0, now = Math.min(LINE.most, had + n); if (now === had) return; e.line = now; this.S.emit('line', e.x, e.z, { en: e.id, n: now }); }
  /** The sword has found somebody. A foe with a line on its neck that falls to the sword loses its head as well. */
  struck(e: En, third: boolean) { if (!this.on) return; if (e.dead >= 0) { if ((e.line ?? 0) > 0 && e.f.id !== 'boss') this.head(e); } else if (third) this.fresh.push(e); }
  /** The same for everything the path itself strikes with. A neck whose turn has not come yet counts as well. */
  private felled(e: En) { if (e.dead < 0 || e.f.id === 'boss') return; const i = this.due.findIndex(q => q.e === e); if (i >= 0) this.due.splice(i, 1); else if (!e.line) return; e.line = 0; this.head(e); }
  /** A cut draws a line on everybody in front of you, much further than the blade itself goes. */
  chalk(x: number, z: number, a: number, half: number) { if (!this.on) return; const S = this.S, R = LINE.draw * S.area(); for (const e of S.en) { if (e.dead >= 0 || e.st === 'rise') continue; const dx = e.x - x, dz = e.z - z, l = Math.hypot(dx, dz); if (l < R + e.f.r && (l < 16 || Math.abs(wrapA(Math.atan2(dx, dz) - a)) < half)) this.draw(e); } S.emit('chalk', x, z, { a, half, r: R }); }
  /** A strike begins. Follow Through gives one, but does not give the next. */
  swung(n: number) { this.took = 0; if (n === 3) { this.again = this.next; this.next = false; } }
  /** The third strike is done finding foes: now it cuts along the lines, from the nearest outward, and draws a new one on whoever it struck itself. */
  closed(x: number, z: number, a: number, r: number, big: number, hit: number, thrust: boolean) {
    if (!this.on) return; const S = this.S, p = S.p, R = this.reach(big), struck = new Set(this.fresh), L = S.en.filter(e => e.dead < 0 && !e.gate && (e.line ?? 0) > 0 && Math.hypot(e.x - p.x, e.z - p.z) < R + e.f.r).sort((u, v) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(v.x - p.x, v.z - p.z)), gap = Math.min(LINE.gap, LINE.late / Math.max(1, L.length)), more = 1 + Math.round(RAISE.carry * big); let lines = 0;
    /* The Long Silence hardly ever cuts, so its slam draws the lines itself, all round */ const wide = big > 0 ? LINE.draw * S.area() * (.55 + big * .45) : 0, near = (e: En) => struck.has(e) || Math.hypot(e.x - p.x, e.z - p.z) < wide; L.forEach((e, i) => { lines += e.line!; this.due.push({ sweep: L.length >= 3, e, n: e.line!, t: .05 + i * gap, again: near(e) ? more : 0 }); e.line = 0; }); for (const e of S.en) if (e.dead < 0 && e.st !== 'rise' && near(e) && !L.includes(e)) this.draw(e, more); if (wide) S.emit('chalk', p.x, p.z, { a, half: Math.PI, r: wide }); this.fresh = [];
    if (L.length) S.emit('reckon', p.x, p.z, { n: L.length, lines, r: Math.min(R, 260) }); if (this.has('h_block') && lines >= GIFT.block.lines) { this.still = GIFT.block.still * S.last(); S.emit('still', p.x, p.z, { T: this.still }); }
    if (this.has('h_shadow')) { this.shades.push({ x: thrust ? p.x : p.x + Math.sin(a) * 30, z: thrust ? p.z : p.z + Math.cos(a) * 30, a, d: 0, far: GIFT.shadow.far * S.area() * (1 + RAISE.reach * big), w: GIFT.shadow.w * S.area() * (1 + big * .5), met: new Set() }); S.emit('shade', p.x, p.z, { a }); }
    if (this.has('h_slab')) { for (const s of this.slabs) if (s.off < 0) s.off = 0; this.slabs.push({ x: thrust ? p.x : x, z: thrust ? p.z : z, r: thrust ? ATK.atk3.r * S.area() : r, hit: hit * GIFT.slab.part, t: 0, off: -1, on: false }); }
  }
  /** Your shadow does what you just did, a beat later, from beside where you stood: on your left, and on your right for the back stroke. */
  echo(act: Echo['act'], cx: number, cz: number, r: number, half: number, hit: number, far: number, big: number) { if (!this.has('h_twin')) return; const p = this.S.p, w = act === 'atk2' ? -GIFT.twin.side : GIFT.twin.side, ox = Math.cos(p.a) * w, oz = -Math.sin(p.a) * w; this.echoes.push({ t: GIFT.twin.late / this.S.atkSpeed(), act, x: p.x + ox, z: p.z + oz, a: p.a, cx: cx + ox, cz: cz + oz, r, half, hit: hit * GIFT.twin.part, far, big }); }
  dashed() { this.passed.clear(); }
  /** No Rest: everyone the dash goes through. */
  pass() { const S = this.S, p = S.p; for (const e of S.around(p.x, p.z, 15 * S.area())) if (!this.passed.has(e.id)) { this.passed.add(e.id); this.draw(e); } }
  /** Day of Reckoning. */
  wrath(L: En[]) { if (this.has('h_day')) for (const e of L) this.draw(e, LINE.most); }
  /** One cut along the lines of one neck. */
  private cut(d: Due) {
    const S = this.S, e = d.e; if (e.dead >= 0 || e.gate) return; const boss = e.f.id === 'boss'; S.emit('axe', e.x, e.z, { en: e.id, n: d.n, sweep: d.sweep }); S.hurtFoe(e, (d.sweep ? LINE.sweep * S.edge() : 0) + d.n * (LINE.hit * S.edge() + e.max * (boss ? LINE.abbot : e.elite || GREAT.has(e.f.id) ? LINE.large : LINE.of)), 'head', { stag: 1 }); if (e.dead < 0 && !boss && e.hp < e.max * LINE.head) S.kill(e, 'head'); if (e.dead >= 0 && !boss) this.head(e); else this.draw(e, d.again);
  }
  /** A head has come off. */
  private head(e: En) {
    const S = this.S, p = S.p; this.taken++; this.took++; this.most = Math.max(this.most, this.took); S.emit('headoff', e.x, e.z, { en: e.id, id: e.f.id, n: this.took }); if (this.has('h_follow') && !this.again && !this.next) { this.next = true; S.emit('follow', p.x, p.z); } if (this.has('h_rite') && this.took === GIFT.rite.heads) S.heal(GIFT.rite.heal);
    if (this.has('h_roll') && this.heads.length < GIFT.roll.most) { let b: En | null = null, bd = GIFT.roll.see * S.area(); for (const o of S.en) { if (o.dead >= 0 || o.gate || o.st === 'rise' || this.heads.some(h => h.e === o) || this.due.some(q => q.e === o)) continue; const q = Math.hypot(o.x - e.x, o.z - e.z) + (o.line ?? 0) * 20; if (q > 14 && q < bd) { bd = q; b = o; } } if (b) { const h: Head = { x0: e.x, z0: e.z, x: e.x, z: e.z, e: b, t: 0, dur: .16 + bd / GIFT.roll.v, id: e.f.id }; this.heads.push(h); S.emit('roll', e.x, e.z, { en: e.id }); } }
  }
  private land(s: Slab) { const S = this.S; S.emit('slab', s.x, s.z, { r: s.r }); for (const e of S.around(s.x, s.z, s.r)) { S.hurtFoe(e, s.hit, 'slab', { stag: 3, push: 90, fx: s.x, fz: s.z }); this.felled(e); this.draw(e); } }
  /** The second Headsman's blow. */
  private twin(q: Echo) {
    const S = this.S, sn = Math.sin(q.a), cs = Math.cos(q.a), third = q.act === 'atk3'; S.emit('twin', q.x, q.z, { act: q.act, a: q.a, cx: q.cx, cz: q.cz, r: q.r, far: q.far, big: q.big });
    for (const e of [...S.en]) { if (e.dead >= 0) continue; const dx = e.x - q.x, dz = e.z - q.z; if (q.far) { const f = dx * sn + dz * cs; if (f < -6 || f > q.far + LUNGE.tip + e.f.r || Math.abs(dx * cs - dz * sn) > q.r + e.f.r) continue; } else { const l = Math.hypot(e.x - q.cx, e.z - q.cz); if (l > q.r + e.f.r || !third && l > 16 && Math.abs(wrapA(Math.atan2(dx, dz) - q.a)) > q.half) continue; } S.hurtFoe(e, q.hit, 'twin', { stag: 1, push: 40, fx: q.x, fz: q.z }); this.felled(e); } if (!third) this.chalk(q.x, q.z, q.a, q.half);
  }
  /** `dt` is the hero's time: nothing here waits for the dead. */
  step(dt: number) {
    if (!this.on) return; const S = this.S, p = S.p; this.still = Math.max(0, this.still - dt);
    if (this.due.length) { const now = this.due.filter(d => (d.t -= dt) <= 0); this.due = this.due.filter(d => d.t > 0); for (const d of now) this.cut(d); }
    for (const h of this.heads) { h.t += dt; const k = Math.min(1, h.t / h.dur); h.x = h.x0 + (h.e.x - h.x0) * k; h.z = h.z0 + (h.e.z - h.z0) * k; if (k >= 1 && h.e.dead < 0) { S.emit('thud', h.e.x, h.e.z, { en: h.e.id }); S.hurtFoe(h.e, GIFT.roll.hit * S.edge(), 'skull', { stag: 2, push: 70, fx: h.x0, fz: h.z0 }); this.felled(h.e); this.draw(h.e); } } this.heads = this.heads.filter(h => h.t < h.dur);
    for (const s of this.shades) { const v = GIFT.shadow.v * dt; s.d += v; s.x += Math.sin(s.a) * v; s.z += Math.cos(s.a) * v; for (const e of S.around(s.x, s.z, s.w)) if (!s.met.has(e.id)) { s.met.add(e.id); S.hurtFoe(e, GIFT.shadow.hit * S.edge(), 'shade', { stag: 2, push: 50, fx: s.x - Math.sin(s.a) * 12, fz: s.z - Math.cos(s.a) * 12 }); this.felled(e); this.draw(e); } } this.shades = this.shades.filter(s => s.d < s.far);
    for (const s of this.slabs) { s.t += dt; if (s.off >= 0) { const was = s.off; s.off += dt; if (was < GIFT.slab.drop && s.off >= GIFT.slab.drop) this.land(s); continue; } const near = Math.hypot(p.x - s.x, p.z - s.z) < s.r; if (near) s.on = true; if (s.t > GIFT.slab.still && (s.on && !near || s.t > GIFT.slab.last)) s.off = 0; } this.slabs = this.slabs.filter(s => s.off < .7);
    if (this.echoes.length) { const now = this.echoes.filter(q => (q.t -= dt) <= 0); this.echoes = this.echoes.filter(q => q.t > 0); for (const q of now) this.twin(q); }
  }
}
