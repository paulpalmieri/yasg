// The Inquisitor: every Judgment drives a nail of light into the ground, and the third nail closes a window of glass on everybody between them. What each number is stands in ways.ts.
import { DUET } from './arms.ts'; import { GREAT } from './data.ts'; import type { En, Sim } from './sim.ts'; import { LAW, Lore, NAIL, type Walk } from './ways.ts';
export type Spot = [number, number];
/** A nail in the ground, waiting for the others. `foot` was left by a dash, `slam` by the Greatsword, and `kept` was the last of one triangle and is the first of the next (No Escape). */
export interface Nail { x: number; z: number; t: number; foot: boolean; slam: boolean; kept: boolean }
/** A closed window: its corners, its middle, how many times as hard as a plain one it strikes, and its age. `struck` counts its blows, `again` is when it strikes next, -1 for never. */
export interface Pane { id: number; p: [Spot, Spot, Spot]; x: number; z: number; size: number; hit: number; tight: number; t: number; dur: number; struck: number; again: number; since: number; /** Seconds it still burns (The Pyre), and until its next tick. */ fire: number; tick: number }
/** The hammer on its way to the middle of a window, or to a single nail (Hammer and Nail): `corners` are what its blow runs out to. */
export interface Maul { gripLeft: boolean; corners: Spot[]; /** It fell on one nail and not on a triangle. */ lone: boolean; x: number; z: number; t: number; r: number; hit: number; down: boolean; held: Map<En, number> }
const side = (x: number, z: number, a: Spot, b: Spot) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
const off = (x: number, z: number, a: Spot, b: Spot) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, k = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0; return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); };
/** Whether something as wide as `r` stands in the triangle or touches its edge. */
export const within = (p: Spot[], x: number, z: number, r: number) => { const a = side(x, z, p[0], p[1]), b = side(x, z, p[1], p[2]), c = side(x, z, p[2], p[0]); return (a >= 0 && b >= 0 && c >= 0 || a <= 0 && b <= 0 && c <= 0) && Math.abs(a + b + c) > 1 || Math.min(off(x, z, p[0], p[1]), off(x, z, p[1], p[2]), off(x, z, p[2], p[0])) < r; };
/** How big a triangle is, as the side of a square with the same floor, and how many times a Judgment it strikes for. */
export const sizeOf = (p: Spot[]) => Math.sqrt(Math.abs(side(p[2][0], p[2][1], p[0], p[1])) / 2);
/** 1 for the tightest, 0 for a wide one. */ export const tightOf = (size: number) => 1 - Math.max(0, Math.min(1, (size - NAIL.tight) / (NAIL.wide - NAIL.tight)));
export const hard = (size: number) => { const k = Math.max(0, Math.min(1, (size - NAIL.tight) / (NAIL.wide - NAIL.tight))); return NAIL.hard + (NAIL.soft - NAIL.hard) * k; };
/** The ground that will break round a hammer (Aftershock). */
export interface Shock { x: number; z: number; t: number; r: number; hit: number }
export class Inquisitor {
  private S: Sim; private lore = new Lore('inquisitor'); nails: Nail[] = []; panes: Pane[] = []; mauls: Maul[] = []; shocks: Shock[] = []; private drags: { e: En; x: number; z: number; t: number }[] = [];
  /** Seconds left in which blows hurt less (Asylum), in which you strike faster (Swift Justice), and until your slam leaves a nail again (Fourth Hand). */ safe = 0; swiftT = 0; slamT = 0; /** Windows closed, and the most foes in one. */ closed = 0; most = 0; private uid = 1;
  constructor(S: Sim) { this.S = S; }
  get on() { return this.lore.on; } has(id: string) { return this.lore.has(id); } v(id: string) { return this.lore.v(id); }
  begin(w: Walk) { this.lore.begin(w); }
  /** Judgments you can hold, how far away you can call one, how much more a guilty one takes, and how much sooner you strike after a triangle. */
  get holds() { return NAIL.holds + (this.has('n_four') ? 1 : 0); }
  get reach() { return 1 + this.v('n_reach') / 100; }
  get guilt() { return this.v('n_conf') / 100; }
  get swift() { return this.swiftT > 0 ? this.v('n_swift') / 100 : 0; }
  /** Seconds a nail waits for the others, and how wide and how hard the hammer falls. */
  get waits() { return (NAIL.stay + this.v('n_long')) * this.S.last(); }
  get maulR() { return LAW.hammer.r * this.S.area() * (1 + this.v('n_broad') / 100); }
  get maulHit() { return (this.has('n_hammer') ? LAW.hammer.hit : LAW.hammer.small) * this.S.edge() * (1 + this.v('n_heavy') / 100); }
  /** How hard a triangle strikes beside a plain one. All of Tight Court goes to the tightest, and less of it the wider they get. */
  force(size: number) { return hard(size) * (1 + this.v('n_firm') / 100) * (1 + this.v('n_tight') / 100 * tightOf(size)); }
  /** Your third strike is over. The Greatsword leaves a nail where it lands, and a Claymore held to the full calls the hammer down on a nail that stands there. */
  slammed(x: number, z: number, r: number, big: number, thrust: boolean) {
    if (!this.on || thrust) return;
    const D = DUET.inquisitor;
    if (this.S.arm === 'g_sword' && this.slamT <= 0) { this.slamT = D.g_sword.every; this.nail(x, z, 'slam'); }
    if (this.S.arm !== 'g_hush' || big < 1) return;
    let n: Nail | null = null, near = r + D.g_hush.reach;
    for (const q of this.nails) { const d = Math.hypot(q.x - x, q.z - z); if (d < near) { near = d; n = q; } }
    if (n) this.call(n.x, n.z, [[n.x, n.z]], true);
  }
  /** While Wrath lasts, Judgment costs nothing (Last Judgment). */
  get endless() { return this.has('n_last') && this.S.p.wrath > 0; }
  /** For hands that cannot point at the ground: the three nails go round a foe instead of all into it. */
  spread(x: number, z: number): Spot {
    /* the place furthest from the nails that stand already: one may be left from the last triangle, or from a dash */
    let to: Spot = [x, z], most = -1;
    for (const [a, b] of NAIL.round) { const d = Math.min(...this.nails.map(n => Math.hypot(n.x - x - a, n.z - z - b)), 1e4); if (d > most + .01) { most = d; to = [x + a, z + b]; } }
    return to;
  }
  /** The sword found this many foes: the next Judgment comes sooner. */
  fed(n: number) { const p = this.S.p; if (this.on && n && p.casts < this.holds) p.castT += Math.min(NAIL.most, n * NAIL.back) * (1 + this.v('n_fed') / 100) * (this.S.arm === 'g_even' ? 1 + DUET.inquisitor.g_even.fed : 1); }
  /** A Judgment has fallen and killed this many. */
  fell(x: number, z: number, dead: number) { if (!this.on) return; const p = this.S.p; if (this.has('n_shut') && dead >= LAW.shut && p.casts < this.holds && !this.endless) { p.casts++; this.S.emit('shut', x, z); } this.nail(x, z); }
  /** Witness: your dash leaves one where you stood. */
  dashed(x: number, z: number) { if (this.has('n_wit')) this.nail(x, z, 'foot'); }
  private nail(x: number, z: number, by: 'foot' | 'slam' | '' = '') {
    this.nails.push({ x, z, t: 0, foot: by === 'foot', slam: by === 'slam', kept: false });
    this.S.emit('nail', x, z, { n: this.nails.length, foot: by === 'foot', slam: by === 'slam' });
    if (this.nails.length >= 3) this.close();
  }
  private close() {
    const S = this.S, own = S.p, L = this.nails.splice(0, 3), p = L.map(n => [n.x, n.z] as Spot) as Pane['p'], size = sizeOf(p), x = (p[0][0] + p[1][0] + p[2][0]) / 3, z = (p[0][1] + p[1][1] + p[2][1]) / 3;
    const tight = tightOf(size), stays = this.has('n_rose') ? LAW.rose.last * S.last() : this.has('n_pyre') ? LAW.pyre.last * S.last() : NAIL.fade; this.closed++;
    const w: Pane = { id: this.uid++, p, x, z, size, hit: this.force(size), tight, t: 0, dur: stays + NAIL.shut, struck: 0, again: -1, since: 9, fire: 0, tick: 0 };
    // It waits anew. Two more have to fall before the next one closes, so this can never run by itself.
    if (this.has('n_chain')) this.nails.unshift({ ...L[2], t: 0, kept: true });
    this.panes.push(w); S.emit('close', x, z, { id: w.id, tight, size, kept: this.has('n_chain') });
    if (this.has('n_swift')) { const was = this.swiftT; this.swiftT = LAW.swift * S.last(); S.emit('swift', own.x, own.z, { T: this.swiftT, again: was > 0 }); }
    if (this.has('n_step') && own.dashes < S.maxDash) { own.dashes++; S.emit('footwork', own.x, own.z); }
    if (this.has('n_asyl') && within(p, own.x, own.z, 4)) { this.safe = LAW.asyl.last * S.last(); S.emit('asylum', own.x, own.z, { T: this.safe }); }
    /* the older windows ring with the new one, one after the other */ if (this.has('n_rose')) { let k = 0; for (const o of this.panes) if (o !== w && o.struck && o.dur - o.t > .1) o.again = NAIL.shut + ++k * LAW.rose.gap; while (this.panes.length > LAW.rose.most) this.panes.shift(); }
  }
  /** The hammer is on its way down. */
  private call(x: number, z: number, corners: Spot[], lone: boolean, t = 0): Maul {
    const m: Maul = { gripLeft: this.S.p.x < x, corners, lone, x, z, t, r: this.maulR, hit: this.maulHit, down: false, held: new Map() };
    this.mauls.push(m); if (lone) this.S.emit('called', x, z, { r: m.r }); return m;
  }
  /** Every corner of a new triangle strikes the nearest enemy who got away from it (Chain Lightning). */
  private arcs(w: Pane) {
    const S = this.S, d = this.v('n_arc') * S.edge(); if (!d) return;
    w.p.forEach(([x, z], k) => {
      let b: En | null = null, near: number = LAW.arc;
      for (const e of S.en) { if (e.dead >= 0 || e.gate || e.st === 'rise') continue; const q = Math.hypot(e.x - x, e.z - z) - e.f.r; if (q < near && !within(w.p, e.x, e.z, e.f.r + NAIL.near)) { near = q; b = e; } }
      if (!b) return; S.emit('arc', b.x, b.z, { x0: x, z0: z, en: b.id, n: k }); S.hurtFoe(b, d, 'corner', { stag: 1 });
    });
  }
  private strike(w: Pane, part: number) {
    const S = this.S, first = !w.struck++, L = S.en.filter(e => e.dead < 0 && e.st !== 'rise' && within(w.p, e.x, e.z, e.f.r + NAIL.near)); w.since = 0;
    // Count the bodies as the glass closes. A Rose Window echo cannot call another hammer.
    const maul = first && (this.has('n_hammer') || L.length >= LAW.hammer.foes) ? this.call(w.x, w.z, w.p, false, w.t) : null;
    S.emit('glass', w.x, w.z, { id: w.id, n: L.length, tight: w.tight, size: w.size, first, hammer: !!maul }); if (first) this.most = Math.max(this.most, L.length);
    for (const e of L) {
      let damage = w.hit * part * (NAIL.glass * S.edge() + e.max * (e.f.id === 'boss' ? NAIL.abbot : e.elite || GREAT.has(e.f.id) ? NAIL.large : NAIL.of));
      // Leave the blow in the stone until contact. The corners break when the centre does.
      if (maul && !e.gate) {
        maul.held.set(e, damage * .75);
        damage *= .25;
      }
      S.hurtFoe(e, damage, 'glass', { stag: first ? 1.5 + w.tight * 1.5 : .5 }); if (e.dead >= 0 || e.gate) continue; if (this.has('n_conf')) { e.guilt = S.t + LAW.conf * S.last(); S.emit('guilt', e.x, e.z, { en: e.id }); } if (first && this.has('n_rack') && e.f.id !== 'boss') this.drags.push({ e, x: w.x, z: w.z, t: 0 }); }
    if (L.length) S.grace(first ? 3 : 1); if (first && this.has('n_tithe') && L.length >= LAW.tithe) S.heal(this.v('n_tithe')); if (first && this.has('n_pyre')) w.fire = LAW.pyre.last * S.last(); if (first) this.arcs(w);
  }
  /** `dt` is the hero's time. */
  step(dt: number) {
    if (!this.on) return; const S = this.S, stay = this.waits; this.safe = Math.max(0, this.safe - dt); this.swiftT = Math.max(0, this.swiftT - dt); this.slamT = Math.max(0, this.slamT - dt);
    if (this.nails.length) { for (const n of this.nails) n.t += dt; if (this.nails[0].t > stay) this.nails = this.nails.filter(n => n.t <= stay); }
    for (const m of this.mauls) m.t += dt; for (const q of this.shocks) q.t += dt;
    for (const w of this.panes) { w.t += dt; w.since += dt; if (!w.struck && w.t >= NAIL.shut) this.strike(w, 1); if (w.again > 0 && (w.again -= dt) <= 0) { w.again = -1; this.strike(w, LAW.rose.part); } if (w.fire > 0) { w.fire -= dt; if ((w.tick -= dt) <= 0) { w.tick = LAW.pyre.tick; for (const e of S.en) if (e.dead < 0 && e.st !== 'rise' && within(w.p, e.x, e.z, e.f.r)) S.hurtFoe(e, LAW.pyre.dps * LAW.pyre.tick * S.edge(), 'stake'); } } } this.panes = this.panes.filter(w => w.t < w.dur);
    if (this.drags.length) { for (const q of this.drags) { q.t += dt; const e = q.e, k = 1 - Math.exp(-dt * LAW.rack.v * (e.f.id === 'brute' ? .3 : e.elite ? .6 : 1)); if (e.dead < 0) { e.x += (q.x - e.x) * k; e.z += (q.z - e.z) * k; } } this.drags = this.drags.filter(q => q.t < LAW.rack.t && q.e.dead < 0); }
    for (const m of this.mauls) {
      if (m.down || m.t < LAW.hammer.late) continue;
      m.down = true;
      const struck = S.around(m.x, m.z, m.r);
      S.emit('gavel', m.x, m.z, { r: m.r, lone: m.lone, landed: struck.length > 0 || [...m.held.keys()].some(e => e.dead < 0) });
      S.wreck(m.x, m.z, m.r, S.p.x, S.p.z, 'heavy');
      for (const e of struck) {
        S.hurtFoe(e, m.hit + (m.held.get(e) ?? 0), 'gavel', { stag: 3, push: 150, fx: m.x, fz: m.z });
        m.held.delete(e);
      }
      // A runner who escaped the footprint owes only the rest of the glass damage.
      for (const [e, d] of m.held) if (e.dead < 0) S.hurtFoe(e, d, 'glass');
      m.held.clear();
      if (this.has('n_after')) this.shocks.push({ x: m.x, z: m.z, t: m.t - LAW.hammer.late, r: m.r * LAW.after.r, hit: m.hit * LAW.after.part });
    }
    for (const q of this.shocks) if (q.t >= LAW.after.late) {
      S.emit('aftershock', q.x, q.z, { r: q.r }); S.wreck(q.x, q.z, q.r, q.x, q.z, 'heavy');
      for (const e of S.around(q.x, q.z, q.r)) if (e.st !== 'rise') S.hurtFoe(e, q.hit, 'gavel', { stag: 2, push: 90, fx: q.x, fz: q.z });
    }
    this.shocks = this.shocks.filter(q => q.t < LAW.after.late);
    this.mauls = this.mauls.filter(m => m.t < LAW.hammer.late + .8);
  }
  /** Who is being dragged, for the chains. */
  get racked() { return this.drags; }
}
