// The Inquisitor: every Judgment drives a nail of light into the ground, and the third nail closes a window of glass on everybody between them. What each number is stands in ways.ts.
import { GREAT } from './data.ts'; import type { En, Sim } from './sim.ts'; import { LAW, NAIL, type Walk } from './ways.ts';
export type Spot = [number, number];
/** A nail in the ground, waiting for the others. `foot` was left by a dash. */
export interface Nail { x: number; z: number; t: number; foot: boolean }
/** A closed window: its corners, its middle, how many times as hard as a plain one it strikes, and its age. `struck` counts its blows, `again` is when it strikes next, -1 for never. */
export interface Pane { id: number; p: [Spot, Spot, Spot]; x: number; z: number; size: number; hit: number; tight: number; t: number; dur: number; struck: number; again: number; since: number; /** Seconds it still burns (The Pyre), and until its next tick. */ fire: number; tick: number }
/** The hammer on its way to the middle of a window. */
export interface Maul { gripLeft: boolean; corners: Pane['p']; x: number; z: number; t: number; r: number; hit: number; down: boolean; held: Map<En, number> }
const side = (x: number, z: number, a: Spot, b: Spot) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
const off = (x: number, z: number, a: Spot, b: Spot) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, k = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0; return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); };
/** Whether something as wide as `r` stands in the triangle or touches its edge. */
export const within = (p: Spot[], x: number, z: number, r: number) => { const a = side(x, z, p[0], p[1]), b = side(x, z, p[1], p[2]), c = side(x, z, p[2], p[0]); return (a >= 0 && b >= 0 && c >= 0 || a <= 0 && b <= 0 && c <= 0) && Math.abs(a + b + c) > 1 || Math.min(off(x, z, p[0], p[1]), off(x, z, p[1], p[2]), off(x, z, p[2], p[0])) < r; };
/** How big a triangle is, as the side of a square with the same floor, and how many times a Judgment it strikes for. */
export const sizeOf = (p: Spot[]) => Math.sqrt(Math.abs(side(p[2][0], p[2][1], p[0], p[1])) / 2);
export const hard = (size: number) => { const k = Math.max(0, Math.min(1, (size - NAIL.tight) / (NAIL.wide - NAIL.tight))); return NAIL.hard + (NAIL.soft - NAIL.hard) * k; };
export class Inquisitor {
  private S: Sim; on = false; private got = new Set<string>(); nails: Nail[] = []; panes: Pane[] = []; mauls: Maul[] = []; private drags: { e: En; x: number; z: number; t: number }[] = [];
  /** Seconds left in which blows hurt less (Asylum). */ safe = 0; /** Windows closed, and the most foes in one. */ closed = 0; most = 0; private uid = 1;
  constructor(S: Sim) { this.S = S; }
  begin(w: Walk) { this.on = w.way === 'inquisitor'; if (this.on) for (const g of w.got) this.got.add(g); }
  has(id: string) { return this.got.has(id); }
  /** While Wrath lasts, Judgment costs nothing (Last Judgment). */
  get endless() { return this.has('n_last') && this.S.p.wrath > 0; }
  /** For hands that cannot point at the ground: the three nails go round a foe instead of all into it. */
  spread(x: number, z: number): Spot { const [a, b] = NAIL.round[Math.min(2, this.nails.length)]; return [x + a, z + b]; }
  /** The sword found this many foes: the next Judgment comes sooner. */
  fed(n: number) { const p = this.S.p; if (this.on && n && p.casts < NAIL.holds) p.castT += Math.min(NAIL.most, n * NAIL.back); }
  /** A Judgment has fallen and killed this many. */
  fell(x: number, z: number, dead: number) { if (!this.on) return; const p = this.S.p; if (this.has('n_shut') && dead >= LAW.shut && p.casts < NAIL.holds && !this.endless) { p.casts++; this.S.emit('shut', x, z); } this.nail(x, z, false); }
  /** Witness: your dash leaves one where you stood. */
  dashed(x: number, z: number) { if (this.has('n_wit')) this.nail(x, z, true); }
  private nail(x: number, z: number, foot: boolean) { this.nails.push({ x, z, t: 0, foot }); this.S.emit('nail', x, z, { n: this.nails.length, foot }); if (this.nails.length >= 3) this.close(); }
  private close() {
    const S = this.S, p = this.nails.splice(0, 3).map(n => [n.x, n.z] as Spot) as Pane['p'], size = sizeOf(p), x = (p[0][0] + p[1][0] + p[2][0]) / 3, z = (p[0][1] + p[1][1] + p[2][1]) / 3, tight = 1 - Math.max(0, Math.min(1, (size - NAIL.tight) / (NAIL.wide - NAIL.tight))), stays = this.has('n_rose') ? LAW.rose.last * S.last() : this.has('n_pyre') ? LAW.pyre.last * S.last() : NAIL.fade; this.closed++;
    const w: Pane = { id: this.uid++, p, x, z, size, hit: hard(size), tight, t: 0, dur: stays + NAIL.shut, struck: 0, again: -1, since: 9, fire: 0, tick: 0 }; this.panes.push(w); S.emit('close', x, z, { id: w.id, tight, size });
    if (this.has('n_asyl') && within(p, S.p.x, S.p.z, 4)) { this.safe = LAW.asyl.last * S.last(); S.emit('asylum', S.p.x, S.p.z, { T: this.safe }); }
    /* the older windows ring with the new one, one after the other */ if (this.has('n_rose')) { let k = 0; for (const o of this.panes) if (o !== w && o.struck && o.dur - o.t > .1) o.again = NAIL.shut + ++k * LAW.rose.gap; while (this.panes.length > LAW.rose.most) this.panes.shift(); }
  }
  private strike(w: Pane, part: number) {
    const S = this.S, first = !w.struck++, L = S.en.filter(e => e.dead < 0 && e.st !== 'rise' && within(w.p, e.x, e.z, e.f.r + NAIL.near)); w.since = 0;
    const H = LAW.hammer, great = this.has('n_hammer');
    // Count the bodies as the glass closes. A Rose Window echo cannot call another hammer.
    const maul: Maul | null = first && (great || L.length >= H.foes)
      ? { gripLeft: S.p.x < w.x, corners: w.p, x: w.x, z: w.z, t: w.t, r: H.r * S.area(), hit: (great ? H.hit : H.small) * S.edge(), down: false, held: new Map() } : null;
    if (maul) this.mauls.push(maul);
    S.emit('glass', w.x, w.z, { id: w.id, n: L.length, tight: w.tight, size: w.size, first, hammer: !!maul }); if (first) this.most = Math.max(this.most, L.length);
    for (const e of L) {
      let damage = w.hit * part * (NAIL.glass * S.edge() + e.max * (e.f.id === 'boss' ? NAIL.abbot : e.elite || GREAT.has(e.f.id) ? NAIL.large : NAIL.of));
      // Leave the blow in the stone until contact. The corners break when the centre does.
      if (maul && !e.gate) {
        maul.held.set(e, damage * .75);
        damage *= .25;
      }
      S.hurtFoe(e, damage, 'glass', { stag: first ? 1.5 + w.tight * 1.5 : .5 }); if (e.dead >= 0 || e.gate) continue; if (this.has('n_conf')) { e.guilt = S.t + LAW.conf.last * S.last(); S.emit('guilt', e.x, e.z, { en: e.id }); } if (first && this.has('n_rack') && e.f.id !== 'boss') this.drags.push({ e, x: w.x, z: w.z, t: 0 }); }
    if (L.length) S.grace(first ? 3 : 1); if (first && this.has('n_tithe') && L.length >= LAW.tithe.foes) S.heal(LAW.tithe.heal); if (first && this.has('n_pyre')) w.fire = LAW.pyre.last * S.last();
  }
  /** `dt` is the hero's time. */
  step(dt: number) {
    if (!this.on) return; const S = this.S, stay = NAIL.stay * S.last(); this.safe = Math.max(0, this.safe - dt);
    if (this.nails.length) { for (const n of this.nails) n.t += dt; if (this.nails[0].t > stay) this.nails = this.nails.filter(n => n.t <= stay); }
    for (const m of this.mauls) m.t += dt;
    for (const w of this.panes) { w.t += dt; w.since += dt; if (!w.struck && w.t >= NAIL.shut) this.strike(w, 1); if (w.again > 0 && (w.again -= dt) <= 0) { w.again = -1; this.strike(w, LAW.rose.part); } if (w.fire > 0) { w.fire -= dt; if ((w.tick -= dt) <= 0) { w.tick = LAW.pyre.tick; for (const e of S.en) if (e.dead < 0 && e.st !== 'rise' && within(w.p, e.x, e.z, e.f.r)) S.hurtFoe(e, LAW.pyre.dps * LAW.pyre.tick * S.edge(), 'stake'); } } } this.panes = this.panes.filter(w => w.t < w.dur);
    if (this.drags.length) { for (const q of this.drags) { q.t += dt; const e = q.e, k = 1 - Math.exp(-dt * LAW.rack.v * (e.f.id === 'brute' ? .3 : e.elite ? .6 : 1)); if (e.dead < 0) { e.x += (q.x - e.x) * k; e.z += (q.z - e.z) * k; } } this.drags = this.drags.filter(q => q.t < LAW.rack.t && q.e.dead < 0); }
    for (const m of this.mauls) {
      if (m.down || m.t < LAW.hammer.late) continue;
      m.down = true;
      const struck = S.around(m.x, m.z, m.r);
      S.emit('gavel', m.x, m.z, { r: m.r, landed: struck.length > 0 || [...m.held.keys()].some(e => e.dead < 0) });
      S.wreck(m.x, m.z, m.r, S.p.x, S.p.z, 'heavy');
      for (const e of struck) {
        S.hurtFoe(e, m.hit + (m.held.get(e) ?? 0), 'gavel', { stag: 3, push: 150, fx: m.x, fz: m.z });
        m.held.delete(e);
      }
      // A runner who escaped the footprint owes only the rest of the glass damage.
      for (const [e, d] of m.held) if (e.dead < 0) S.hurtFoe(e, d, 'glass');
      m.held.clear();
    }
    this.mauls = this.mauls.filter(m => m.t < LAW.hammer.late + .8);
  }
  /** Who is being dragged, for the chains. */
  get racked() { return this.drags; }
}
