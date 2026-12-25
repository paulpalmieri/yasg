// The three Librams: what Judgment is while you carry one. Each asks one thing of your hands.
//   the Pillar: keep it on them. It stays, and follows your aim.
//   Swords:     line them up. Five fall, from you to where you aim.
//   Mercy:      let them come close. It falls on you, throws them back and heals you.
// What a god, a nail, a soldier or a mirror adds to a Judgment happens once, where you aimed: for the five swords that is the one nearest to it.
import type { En, Sim } from './sim.ts';
import { NAIL } from './ways.ts';

export const BOOK = {
  pillar: { /** Seconds it stays, how fast it can follow you, how often it burns. */ last: 2, pace: 150, tick: .2, /** Its width beside a plain Judgment, the blow it comes down with, and each burn after that. */ wide: .74, first: .6, part: .17, /** A second one while the first still stands adds its time, up to this many times as much. */ most: 1.75 },
  swords: { n: 5, /** Seconds between two of them. */ gap: .045, wide: .6, part: .64, /** The row is never shorter than this, so that five swords are five swords. */ short: 95, /** And aiming without a hand, never shorter than this. */ least: 130 },
  mercy: { wide: 1.6, part: .8, /** Enough to put them down at the edge of the light. */ push: 460, /** Health for each foe, and the most there is to give. It fills again in as many seconds as a plain Judgment takes. */ heal: 2, most: 12, fill: 5 },
} as const;
/** What one Judgment has already given: nobody is frozen twice by it, and a charm pays once. */
export interface Once { foes: Set<En>; alms: number; graced: boolean }
export const once = (): Once => ({ foes: new Set(), alms: 0, graced: false });
export interface Beam { x: number; z: number; t: number; left: number; tick: number; r: number; d: number; j: Once; paid: boolean }
export interface Fall { x: number; z: number; wait: number; r: number; d: number; j: Once; n: number; /** It brings the gifts. */ mark: boolean; paid: boolean; alive: number }

export class Librams {
  /** The pillar while it stands. There is never more than one. */ beam: Beam | null = null; /** Swords still on their way. */ falls: Fall[] = []; /** What Mercy has left to give. */ well: number = BOOK.mercy.most;
  /** Seconds a Pillar has burned somebody, foes struck by Swords, health given by Mercy: how well it was used. */ held = 0; struck = 0; given = 0;
  private S: Sim; constructor(S: Sim) { this.S = S; }
  get id() { return this.S.kit.get('libram')?.id ?? 'g_book'; }
  get pillar() { return this.id === 'g_pillar'; } get swords() { return this.id === 'g_swords'; } get mercy() { return this.id === 'g_mercy'; }
  /** It changes what Judgment is. The Psalter does not. */
  get on() { return this.pillar || this.swords || this.mercy; }
  private get part() { return 42 * (this.S.law.on ? NAIL.part : 1) * (1 + this.S.val('bl_cast') / 100); }
  /** Where a Judgment called down there would fall, and how wide: for the ring under your aim, the mark before it lands, and whoever plans one. */
  plan(x: number, z: number): [number, number, number][] {
    const S = this.S, p = S.p, R = S.castR; if (this.mercy) return [[p.x, p.z, R * BOOK.mercy.wide]]; if (this.pillar) return [[x, z, R * BOOK.pillar.wide]]; if (!this.swords) return [[x, z, R]];
    const n = BOOK.swords.n, d = Math.hypot(x - p.x, z - p.z), a = d > .5 ? Math.atan2(x - p.x, z - p.z) : p.a, L = Math.max(d, BOOK.swords.short); return Array.from({ length: n }, (_, i) => [p.x + Math.sin(a) * L * (i + 1) / n, p.z + Math.cos(a) * L * (i + 1) / n, R * BOOK.swords.wide]);
  }
  /** Which of the five stands where you aimed. */
  mark(x: number, z: number) { const p = this.S.p, n = BOOK.swords.n, d = Math.hypot(x - p.x, z - p.z); return Math.max(0, Math.min(n - 1, Math.round(d / Math.max(d, BOOK.swords.short) * n) - 1)); }
  /** Judgment has been called and falls now. */
  open(x: number, z: number) {
    const S = this.S, p = S.p, paid = p.owed;
    if (this.mercy) return this.shed(1, paid, true);
    if (this.swords) { const j = once(), alive = p.kills, m = this.mark(x, z); this.plan(x, z).forEach(([X, Z, r], i) => this.falls.push({ x: X, z: Z, wait: i * BOOK.swords.gap, r, d: this.part * BOOK.swords.part, j, n: i, mark: i === m, paid, alive })); return; }
    const B = BOOK.pillar, r = S.castR * B.wide, j = once(), alive = p.kills, last = B.last * S.last(), b = this.beam; this.beam = { x, z, t: 0, left: Math.min(last * B.most, last + (b?.left ?? 0)), tick: B.tick, r, d: this.part * B.part, j, paid };
    S.emit('pillar', x, z, { r, paid, x0: b?.x, z0: b?.z }); S.smite(x, z, r, this.part * B.first, { stag: S.law.on ? NAIL.stag : 3, push: 0 }, j); S.gifts(x, z, alive);
  }
  /** Mercy, on you. `gifts` is false for the ones Rolling Thunder sends after it. */
  shed(k: number, paid: boolean, gifts: boolean) {
    const S = this.S, p = S.p, M = BOOK.mercy, x = p.x, z = p.z, R = S.castR * M.wide * (gifts ? 1 : .85), alive = p.kills;
    const hit = S.smite(x, z, R, this.part * M.part * k, { stag: S.law.on ? NAIL.stag : 3, push: M.push }, once()), n = Math.min(Math.floor(this.well), hit.length * M.heal, Math.ceil(p.max - p.hp)); if (n > 0) { this.well -= n; this.given += n; S.heal(n); }
    S.emit('mercy', x, z, { r: R, n: Math.max(0, n), foes: hit.map(e => e.id), paid }); if (gifts) S.gifts(x, z, alive);
  }
  step(dt: number, ax: number, az: number) {
    if (!this.on) return; const S = this.S, p = S.p; this.well = Math.min(BOOK.mercy.most, this.well + BOOK.mercy.most / BOOK.mercy.fill * dt);
    for (const f of this.falls) { if ((f.wait -= dt) > 0) continue; const before = f.j.foes.size; S.emit('sword', f.x, f.z, { r: f.r, n: f.n, mark: f.mark, paid: f.paid }); S.smite(f.x, f.z, f.r, f.d, { stag: S.law.on ? NAIL.stag : 3, push: 24 }, f.j); this.struck += f.j.foes.size - before; if (f.mark) S.gifts(f.x, f.z, f.alive); } if (this.falls.length) this.falls = this.falls.filter(f => f.wait > 0);
    const b = this.beam; if (!b) return; const B = BOOK.pillar, d = Math.min(S.castFar, Math.hypot(ax - p.x, az - p.z)), a = Math.atan2(ax - p.x, az - p.z), tx = p.x + Math.sin(a) * d - b.x, tz = p.z + Math.cos(a) * d - b.z, l = Math.hypot(tx, tz), go = Math.min(l, B.pace * dt); if (l > .01) { b.x += tx / l * go; b.z += tz / l * go; }
    b.t += dt; b.left -= dt; b.tick -= dt; if (b.tick <= 0) { b.tick += B.tick; const hit = S.around(b.x, b.z, b.r); if (hit.length) this.held += B.tick; S.sear(b.x, b.z, b.r, b.d, hit, b.j); }
    if (b.left <= 0) { this.beam = null; S.emit('pillarout', b.x, b.z, { r: b.r, paid: b.paid }); }
  }
}
