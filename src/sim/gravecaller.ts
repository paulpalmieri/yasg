// The Gravecaller: who you kill leaves a body, your Judgment gets the bodies up, and they fight for you until they fall or blow up. What each number is stands in ways.ts.
import { DUET } from './arms.ts'; import { GREAT } from './data.ts'; import { gap, type En, type Sim, type Zone } from './sim.ts'; import { GRAVE, Lore, type Walk } from './ways.ts';
/** Somebody who can be got up again. `lit` counts down to when it blows up by itself, -1 while nothing has set it off. */
export interface Body { x: number; z: number; t: number; of: string; lit: number; /** It came to you by a soldier who fell twice. */ gen: number }
/** One of yours. `st` is what he does and `at` how long he has done it. */
export interface Man { id: number; x: number; z: number; a: number; /** Seconds he has served, and how many he has. */ t: number; T: number; hp: number; max: number; st: 'rise' | 'walk' | 'hit' | 'leap' | 'fall'; at: number; /** Whom he goes for. */ en: number; cd: number; done: boolean; mv: number; walk: number; /** Where a leap began and where it ends. */ x0: number; z0: number; x1: number; z1: number; /** Seconds since he was last hit. */ hurt: number; /** Which of the looks he has. */ look: number; /** He came with Wrath and goes with it. */ lent: boolean }
/** All of them in one. */
export interface Giant { x: number; z: number; a: number; t: number; T: number; hp: number; max: number; st: 'rise' | 'walk' | 'hit' | 'fall'; at: number; done: boolean; mv: number; walk: number; /** How many went into it. */ n: number; hurt: number; en: number }
export interface Flag { x: number; z: number; r: number; t: number; T: number }
/** An explosion that is about to happen. */
interface Fuse { x: number; z: number; t: number; T: number; k: number; r: number; pull: boolean }
/** What your army kills with. */
export const ARMY: ReadonlySet<string> = new Set(['bones', 'boneburst', 'giant']);
const small = (e: En) => !e.elite && !e.bear && !e.gate && !GREAT.has(e.f.id) && e.f.id !== 'boss' && e.f.id !== 'hearse';
export class Gravecaller {
  private S: Sim; private lore = new Lore('gravecaller'); bodies: Body[] = []; men: Man[] = []; giant: Giant | null = null; flag: Flag | null = null; fuses: Fuse[] = [];
  private ids = 1; /** Seconds the last order still holds, and whom it names. */ order = 0; prey = 0; private best = 0; /** Seconds until one of them can take a blow for you again. */ steadT = 0; private fed = 0; private third = 0; private offered = -1; /** Seconds until your slam raises somebody again (Wake Up), and in which they hit harder (War Drum). */ wakeT = 0; drumT = 0;
  /** For the end of a run and the checks: got up, fallen, killed by them. */ raised = 0; lost = 0; slain = 0;
  constructor(S: Sim) { this.S = S; }
  get on() { return this.lore.on; } has(id: string) { return this.lore.has(id); } v(id: string) { return this.lore.v(id); }
  begin(w: Walk) { this.lore.begin(w); }
  /** How many can serve you at once. */ get most() { return GRAVE.most + this.v('u_more') + (this.has('u_legion') ? GRAVE.legion.more : 0); }
  /** Those who still stand. */ get army() { return this.men.filter(m => m.st !== 'fall'); }
  /** How far round a Judgment bodies hear it. */ get call() { return this.S.castR * GRAVE.call * (1 + this.v('u_wide') / 100); }
  /** How long a body can be raised. */ get keeps() { return GRAVE.body + this.v('u_fresh'); }
  /** How much sooner Judgment comes back. */ get quick() { return this.v('u_quick') / 100; }
  /** Blows on you while they stand round you (Shield Wall). */
  get shelter() { const w = this.v('u_wall'); if (!w) return 1; const p = this.S.p; let n = this.giant && this.giant.st !== 'fall' && Math.hypot(this.giant.x - p.x, this.giant.z - p.z) < GRAVE.wall.near ? 3 : 0; for (const m of this.men) if (m.st !== 'fall' && Math.hypot(m.x - p.x, m.z - p.z) < GRAVE.wall.near) n++; return n >= GRAVE.wall.men ? 1 - w / 100 : 1; }
  /** Somebody whom an explosion has rotted takes more from everything. */ edge(e: En) { return e.rot && e.rot > this.S.t ? 1 + this.v('u_rot') / 100 : 1; }
  /** Somebody of yours who stands here is under the banner. */ emboldened(x: number, z: number) { return this.under(x, z); }
  private under(x: number, z: number) { const f = this.flag; return !!f && Math.hypot(f.x - x, f.z - z) < f.r; }
  /** With the Rapier they do everything sooner (Quick March). */ get march() { return this.on && this.S.arm === 'g_even' ? 1 + DUET.gravecaller.g_even.faster : 1; }
  /** How fast one of them swings at this place. */ pace(x: number, z: number) { return this.S.atkSpeed() * this.march * (1 + this.v('u_drill') / 100) * (this.under(x, z) ? 1 + GRAVE.banner.faster : 1); }
  private hit(k = 1) { return k * this.S.edge() * (1 + this.v('u_edge') / 100) * (this.drumT > 0 ? 1 + DUET.gravecaller.g_hush.more : 1); }
  private inside(x: number, z: number, pad = 10): [number, number] { const S = this.S, A = S.arena; if (A) { const d = Math.hypot(x - A.x, z - A.z), m = S.rim - pad; if (d > m) return [A.x + (x - A.x) / d * m, A.z + (z - A.z) / d * m]; } return [x, z]; }
  /** Somebody has died. `src` says of what. */
  fell(e: En, src: string) {
    if (!this.on || e.f.id === 'boss') return; const S = this.S; if (ARMY.has(src)) { this.slain++; const m = this.v('u_marrow'); if (m && ++this.fed >= GRAVE.marrow) { this.fed = 0; S.heal(m); S.emit('marrow', e.x, e.z, { n: m }); } if (this.has('u_legion') && ++this.third >= GRAVE.legion.third && this.army.length < Math.min(GRAVE.cap, this.most)) { this.third = 0; this.up(e.x, e.z); return; } }
    this.lay(e.x, e.z, e.f.id, 0);
  }
  lay(x: number, z: number, of: string, gen: number) { if (this.bodies.length >= GRAVE.bodies) this.bodies.shift(); this.bodies.push({ x, z, t: 0, of, lit: -1, gen }); }
  up(x: number, z: number, lent = false, life = 1) {
    const S = this.S; [x, z] = this.inside(x, z); const k = 1 + this.v('u_bone') / 100, /* a part of a blow still has to be struck */ hp = GRAVE.man.blows * k, m: Man = { id: this.ids++, x, z, a: S.p.a, t: 0, T: GRAVE.man.last * k * S.last() * life, hp, max: hp, st: 'rise', at: 0, en: 0, cd: .1 * (this.ids % 4), done: false, mv: 0, walk: 0, x0: x, z0: z, x1: x, z1: z, hurt: 9, look: this.ids % 3, lent }; this.men.push(m); this.raised++; S.emit('raised', x, z, { id: m.id }); return m;
  }
  /** The bodies that would hear a Judgment at this spot: the nearest few. */ answer(x: number, z: number) { return this.bodies.filter(b => b.lit < 0 && Math.hypot(b.x - x, b.z - z) < this.call).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, GRAVE.rise); }
  /** A Judgment has fallen here. */
  judged(x: number, z: number) {
    if (!this.on) return; const S = this.S; [x, z] = this.inside(x, z, 16); S.emit('gravecall', x, z, { r: this.call });
    if (this.has('u_banner')) { this.flag = { x, z, r: GRAVE.banner.r * S.area(), t: 0, T: GRAVE.banner.last * S.last() }; S.emit('flag', x, z, { r: this.flag.r }); }
    if (this.has('u_giant') && !this.giant && this.army.length >= this.most) { this.merge(x, z); return; }
    const L = this.answer(x, z), room = Math.min(GRAVE.cap, this.most) - this.army.length;
    this.bodies = this.bodies.filter(b => !L.includes(b)); const spots: [number, number][] = L.map(b => [b.x, b.z]); while (spots.length < GRAVE.least) { const a = S.rnd() * Math.PI * 2; spots.push([x + Math.sin(a) * 18, z + Math.cos(a) * 18]); }
    spots.forEach(([X, Z], i) => { if (i < room) this.up(X, Z); else this.mend(); });
  }
  /** No room for more: whoever has served longest is as good as new again. */
  private mend() { const old = this.army.filter(m => m.st !== 'rise').sort((a, b) => (b.t / b.T) - (a.t / a.T))[0]; if (old) { old.t = 0; old.hp = old.max; this.S.emit('mended', old.x, old.z, { id: old.id }); } }
  /** Your slam shakes the nearest body awake (Wake Up). It waits for a body: with none in reach nothing is used up. */
  private wake() {
    const S = this.S, p = S.p; let b: Body | null = null, near = this.call;
    for (const q of this.bodies) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (q.lit < 0 && d < near) { near = d; b = q; } }
    if (!b) return; this.wakeT = DUET.gravecaller.g_sword.every; this.bodies = this.bodies.filter(q => q !== b);
    if (this.army.length >= Math.min(GRAVE.cap, this.most)) { this.mend(); return; }
    const m = this.up(b.x, b.z); S.emit('slamraise', m.x, m.z, { id: m.id, x0: p.x, z0: p.z });
  }
  /** Day of the Dead: everybody at once, and those who are too many go when Wrath does. */
  wrath() {
    if (!this.has('u_day')) return; const S = this.S, p = S.p, R = 240 * S.area(), L = this.bodies.filter(b => b.lit < 0 && Math.hypot(b.x - p.x, b.z - p.z) < R).slice(-Math.max(0, GRAVE.cap - this.army.length) || this.bodies.length);
    S.emit('dayofdead', p.x, p.z, { r: R, n: L.length }); this.bodies = this.bodies.filter(b => !L.includes(b)); for (const b of L) if (this.army.length < GRAVE.cap) this.up(b.x, b.z, this.army.length >= this.most);
  }
  private merge(x: number, z: number) {
    const S = this.S, L = this.army; let cx = 0, cz = 0; for (const m of L) { cx += m.x / L.length; cz += m.z / L.length; } const near = Math.hypot(cx - S.p.x, cz - S.p.z) < 300 ? [cx, cz] : [S.p.x, S.p.z], /* in front of the stone and the banner, not in them */ mx = near[0] + (x - near[0]) * .35, mz = near[1] + (z - near[1]) * .35, side = mx < x ? -1 : 1, close = Math.hypot(mx - x, mz - z) < 52, [gx, gz] = this.inside(close ? x + side * 36 : mx, close ? z + 36 : mz, 30); for (const m of L) S.emit('joined', m.x, m.z, { x1: gx, z1: gz, id: m.id }); this.men = this.men.filter(m => m.st === 'fall');
    this.giant = { x: gx, z: gz, a: S.p.a, t: 0, T: GRAVE.giant.last * S.last(), hp: GRAVE.giant.blows, max: GRAVE.giant.blows, st: 'rise', at: 0, done: false, mv: 0, walk: 0, n: L.length, hurt: 9, en: 0 }; S.emit('giantup', gx, gz, { n: L.length });
  }
  /** Your blade has found somebody. The largest of them is the one they are sent at. */
  met(e: En, third: boolean) { if (this.on && third && e.dead < 0 && !e.gate && (!this.best || (this.S.en.find(q => q.id === this.best)?.max ?? 0) < e.max)) this.best = e.id; }
  swung(third: boolean, any: number, big = 0) {
    if (!this.on || !third) return; const S = this.S;
    if (S.arm === 'g_sword' && this.wakeT <= 0) this.wake();
    if (S.arm === 'g_hush' && big >= 1) { this.drumT = DUET.gravecaller.g_hush.last * S.last(); S.emit('wardrum', S.p.x, S.p.z, { n: this.army.length + (this.giant ? 1 : 0) }); }
    const e = S.en.find(q => q.id === this.best && q.dead < 0); this.best = 0; if (!any || !e) return; this.prey = e.id; this.order = GRAVE.order * S.last(); if (this.men.length || this.giant) S.emit('ordered', e.x, e.z, { en: e.id }); /* they turn as one */ for (const m of this.men) if (m.st === 'walk') { m.a = Math.atan2(e.x - m.x, e.z - m.z); m.en = e.id; }
    if (this.has('u_leap')) for (const m of this.men) if (m.st === 'walk' || m.st === 'hit') { const d = Math.hypot(e.x - m.x, e.z - m.z); if (d > GRAVE.leap.far * S.area() || d < 8) continue; const a = Math.atan2(e.x - m.x, e.z - m.z) + (S.rnd() - .5) * .5, l = Math.max(6, d - e.f.r * .6); m.st = 'leap'; m.at = 0; m.x0 = m.x; m.z0 = m.z; [m.x1, m.z1] = this.inside(m.x + Math.sin(a) * l, m.z + Math.cos(a) * l); m.a = a; S.emit('manleap', m.x, m.z, { id: m.id }); }
  }
  /** Every step of a dash: through one of yours, and he is spent (Offering). */
  pass() { if (!this.has('u_give')) return; const S = this.S, p = S.p; for (const m of this.men) if (m.st !== 'fall' && Math.hypot(m.x - p.x, m.z - p.z) < GRAVE.burst.near) { this.drop(m, GRAVE.burst.offer); if (this.offered !== S.m.dashes) { this.offered = S.m.dashes; p.dashes = Math.min(S.maxDash, p.dashes + 1); S.emit('offered', m.x, m.z); } } }
  /** One of them steps in and takes his share of a blow meant for you (In Your Place). Returns what is left of it. */
  stead(sx: number, sz: number): number { if (this.steadT > 0 || !this.has('u_stead')) return 1; const p = this.S.p, m = this.army.filter(q => q.st !== 'rise').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!m) return 1; this.steadT = GRAVE.stead; /* he stands where the blow comes from, takes it, and falls there */ const x0 = m.x, z0 = m.z, a = Math.atan2(sx - p.x, sz - p.z); [m.x, m.z] = this.inside(p.x + Math.sin(a) * 15, p.z + Math.cos(a) * 15); m.a = a; this.S.emit('instead', p.x, p.z, { x1: x0, z1: z0, fx: sx, fz: sz, id: m.id }); this.drop(m, 1, GRAVE.guard); m.at = -GRAVE.guard; return GRAVE.left; }
  /** He falls. With Bone Burst he does not go quietly. */
  private drop(m: Man, k = 1, late = 0) {
    if (m.st === 'fall') return; const S = this.S; m.st = 'fall'; m.at = 0; this.lost++; S.emit('manfell', m.x, m.z, { id: m.id, a: m.a }); if (this.has('u_burst') || k > 1) this.light(m.x, m.z, k, late); const c = this.v('u_twice'); if (c && !m.lent && S.rnd() * 100 < c) this.lay(m.x, m.z, 'skel', 1);
  }
  private light(x: number, z: number, k: number, late = 0) { const S = this.S, pull = this.has('u_pull'), r = GRAVE.burst.r * S.area() * (1 + this.v('u_big') / 100); this.fuses.push({ x, z, t: 0, T: late + (pull ? k < 1 ? GRAVE.burst.quick : GRAVE.burst.drag : .04), k, r, pull }); }
  private burst(f: Fuse) {
    const S = this.S; S.emit('boneburst', f.x, f.z, { r: f.r, n: f.k }); S.wreck(f.x, f.z, f.r * .7, f.x, f.z, 'heavy'); const rot = this.v('u_rot');
    for (const e of S.around(f.x, f.z, f.r)) { if (e.st === 'rise') continue; if (rot) e.rot = S.t + GRAVE.rot * S.last(); S.hurtFoe(e, GRAVE.burst.hit * f.k * S.edge() * (1 + this.v('u_shard') / 100), 'boneburst', { stag: GRAVE.burst.stag, push: GRAVE.burst.push, fx: f.x, fz: f.z }); }
    if (!this.has('u_chain')) return; let n = 0; for (const b of this.bodies) if (b.lit < 0 && Math.hypot(b.x - f.x, b.z - f.z) < f.r + 8 && n++ < 4) b.lit = GRAVE.chain.late * (1 + n * .4);
  }
  /** Whom this one walks to instead of you, and how far that is. `d` is how far you are. */
  draws(e: En, d: number): { x: number; z: number; q: number; r: number; id: number } | null {
    if (!this.on || d < GRAVE.taunt.you || !small(e) || e.w || e.f.keep) return null; const g = this.giant; if (g && g.st !== 'fall') { const q = Math.hypot(g.x - e.x, g.z - e.z); if (q < GRAVE.giant.draw * this.S.area() && q < d + 60) return { x: g.x, z: g.z, q, r: 20, id: -1 }; }
    let b: Man | null = null, bd: number = GRAVE.taunt.r; for (const m of this.men) { if (m.st === 'fall' || m.st === 'rise') continue; const q = Math.hypot(m.x - e.x, m.z - e.z); if (q < bd && q < d) { bd = q; b = m; } } if (!b) return null; let n = 0; for (const o of this.S.en) if (o !== e && o.dead < 0 && o.prey === b.id) n++; return n >= GRAVE.taunt.on ? null : { x: b.x, z: b.z, q: bd, r: 6, id: b.id };
  }
  /** An enemy's blow on one of them has landed. */
  mauled(e: En) { const id = e.prey; e.prey = 0; if (id === -1) { const g = this.giant; if (g && g.st !== 'fall') { g.hp--; g.hurt = 0; this.S.emit('manhit', g.x, g.z, { id: -1, fx: e.x, fz: e.z }); } return; } const m = this.men.find(q => q.id === id); if (m && m.st !== 'fall' && Math.hypot(m.x - e.x, m.z - e.z) < e.f.range + e.f.r + 14) this.wound(m, 1, e.x, e.z); }
  private wound(m: Man, n: number, fx: number, fz: number) { if (m.st === 'rise' || m.st === 'fall') return; m.hurt = 0; this.S.emit('manhit', m.x, m.z, { id: m.id, fx, fz }); m.hp -= this.under(m.x, m.z) ? n / GRAVE.banner.tougher : n; if (m.hp <= 0) this.drop(m); }
  /** Marked ground goes off under them. */
  swept(z: Zone) { if (!this.on || z.dmg <= 0) return; const big = z.src?.f.id === 'boss' || z.src?.f.id === 'brute'; for (const m of [...this.men]) if (this.S.inside(z, m.x, m.z, 5)) this.wound(m, big ? 2 : 1, z.x, z.z); const g = this.giant; if (g && g.st !== 'fall' && this.S.inside(z, g.x, g.z, 14)) { g.hp -= big ? 4 : 1; g.hurt = 0; } }
  /** `dt` is the hero's time. */
  step(dt: number) {
    if (!this.on) return; const S = this.S, p = S.p; this.order = Math.max(0, this.order - dt); this.steadT = Math.max(0, this.steadT - dt); this.wakeT = Math.max(0, this.wakeT - dt); this.drumT = Math.max(0, this.drumT - dt); if (this.flag && (this.flag.t += dt) >= this.flag.T) this.flag = null;
    for (const b of this.bodies) { b.t += dt; if (b.lit >= 0 && (b.lit -= dt) < 0) { b.t = 1e9; this.light(b.x, b.z, GRAVE.chain.part); } } this.bodies = this.bodies.filter(b => b.t < this.keeps && Math.hypot(b.x - p.x, b.z - p.z) < 700);
    for (const f of this.fuses) { f.t += dt; if (f.pull && f.t < f.T) for (const e of S.around(f.x, f.z, f.r * 1.8)) if (small(e) && e.st !== 'rise') { const x = f.x - e.x, z = f.z - e.z, d = Math.hypot(x, z) || 1, k = Math.min(d, 260 * dt) / d; e.x += x * k; e.z += z * k; } if (f.t >= f.T) this.burst(f); } this.fuses = this.fuses.filter(f => f.t < f.T);
    const wild = p.wrath > 0; const foes = S.en.filter(e => e.dead < 0 && !e.gate && e.st !== 'rise' && Math.hypot(e.x - p.x, e.z - p.z) < 420), told = this.order > 0 ? foes.find(e => e.id === this.prey) : undefined, claims = new Map<number, number>(); let slot = 0; const up = this.army.length;
    for (const m of this.men) {
      m.at += dt; m.hurt += dt; if (m.st === 'fall') continue; m.t += dt; if (m.t >= m.T || m.lent && !wild) { this.drop(m); continue; } if (m.st === 'rise') { if (m.at >= .55) { m.st = 'walk'; m.at = 0; } continue; } const i = slot++;
      if (m.st === 'leap') { const L = Math.hypot(m.x1 - m.x0, m.z1 - m.z0), T = Math.max(.16, L / GRAVE.leap.v), u = Math.min(1, m.at / T); m.x = m.x0 + (m.x1 - m.x0) * u; m.z = m.z0 + (m.z1 - m.z0) * u; if (u >= 1) { m.st = 'walk'; m.at = 0; m.cd = .5; const r = GRAVE.leap.r * S.area(); S.emit('manland', m.x, m.z, { id: m.id, r }); for (const e of S.around(m.x, m.z, r)) this.strike(e, GRAVE.leap.more, m.x, m.z); } continue; }
      const pace = this.pace(m.x, m.z); m.cd -= dt * pace;
      if (m.st === 'hit') { if (!m.done && m.at * pace >= GRAVE.man.at) { m.done = true; const e = foes.find(q => q.id === m.en && q.dead < 0); if (e && Math.hypot(e.x - m.x, e.z - m.z) < GRAVE.man.reach + e.f.r + 14) this.strike(e, 1, m.x, m.z); } if (m.at * pace >= GRAVE.man.at + .28) { m.st = 'walk'; m.at = 0; } m.mv = 0; continue; }
      /* whom he goes for: the one you named, or the nearest with the fewest on him already */ let e = told && Math.hypot(told.x - m.x, told.z - m.z) < GRAVE.man.see * 1.6 ? told : undefined; if (!e) { let bd: number = GRAVE.man.see; for (const q of foes) { if (Math.hypot(q.x - p.x, q.z - p.z) > GRAVE.man.leash) continue; const d = Math.hypot(q.x - m.x, q.z - m.z) + (claims.get(q.id) ?? 0) * (GREAT.has(q.f.id) || q.f.id === 'boss' ? 6 : 34) - (q.id === m.en ? 18 : 0); if (d < bd) { bd = d; e = q; } } } m.en = e?.id ?? 0; if (e) claims.set(e.id, (claims.get(e.id) ?? 0) + 1);
      const home = Math.hypot(p.x - m.x, p.z - m.z); if (home > 520) { /* left behind: he comes up beside you */ const a = p.a + Math.PI + (i - up / 2) * .5; [m.x, m.z] = this.inside(p.x + Math.sin(a) * 40, p.z + Math.cos(a) * 40); m.st = 'rise'; m.at = .2; S.emit('raised', m.x, m.z, { id: m.id, again: true }); continue; }
      let tx: number, tz: number, stop: number; if (e) { tx = e.x; tz = e.z; stop = GRAVE.man.reach + e.f.r; } else { /* round you, a little behind */ const a = p.a + Math.PI + (i - (up - 1) / 2) * Math.min(.7, 4 / Math.max(1, up)); tx = p.x + Math.sin(a) * 40; tz = p.z + Math.cos(a) * 40; stop = 7; }
      const x = tx - m.x, z = tz - m.z, d = Math.hypot(x, z) || 1; if (d <= stop) { m.mv = 0; if (e) { m.a = Math.atan2(x, z); if (m.cd <= 0) { m.st = 'hit'; m.at = 0; m.done = false; m.cd = GRAVE.man.every; S.emit('manswing', m.x, m.z, { id: m.id, a: m.a }); } } else m.a += Math.atan2(Math.sin(p.a - m.a), Math.cos(p.a - m.a)) * Math.min(1, dt * 6); }
      else { const v = Math.min((d - stop) / dt, GRAVE.man.v * (e ? 1 : home > 90 ? 1.35 : .8) * S.pace() * this.march); m.a = Math.atan2(x, z); m.mv = v; m.x += x / d * v * dt; m.z += z / d * v * dt; m.walk += v * dt; }
    }
    this.apart(dt); this.men = this.men.filter(m => m.st !== 'fall' || m.at < .7); this.stride(dt, foes);
  }
  private strike(e: En, k: number, fx: number, fz: number) { const S = this.S, M = GRAVE.man; S.hurtFoe(e, this.hit(M.hit * k), 'bones', { stag: M.stag * k, push: M.push * k, fx, fz }); if (e.dead < 0) S.carry(e, M.share + this.v('u_bless') / 100); }
  /** They stand beside each other and not in stone. */
  private apart(dt: number) {
    const S = this.S, L = this.men; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.st === 'fall' || a.st === 'leap') continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.st === 'fall' || b.st === 'leap') continue; const x = b.x - a.x, z = b.z - a.z, q = Math.hypot(x, z), m = GRAVE.man.apart; if (q < m && q > .01) { const k = (m - q) * .5 * Math.min(1, dt * 14) / q; a.x -= x * k; a.z -= z * k; b.x += x * k; b.z += z * k; } }
      /* and not where you stand: you have to see yourself */ { const x = a.x - S.p.x, z = a.z - S.p.z, q = Math.hypot(x, z), m = GRAVE.man.room; if (q < m) { const k = (m - q) * Math.min(1, dt * 12) / (q || 1); a.x += (q ? x : 1) * k; a.z += z * k; } }
      for (const o of S.touch(a.x, a.z)) { const [x, z] = gap(o, a.x, a.z), q = Math.hypot(x, z), m = o.r + 5; if (q < m && q > .01) { a.x += x / q * (m - q); a.z += z / q * (m - q); /* and on round it */ const s = a.id % 2 ? 1 : -1; a.x -= z / q * s * a.mv * dt * .7; a.z += x / q * s * a.mv * dt * .7; } } [a.x, a.z] = this.inside(a.x, a.z); }
  }
  /** The giant walks, and brings its fists down on everybody round it. */
  private stride(dt: number, foes: En[]) {
    const g = this.giant, S = this.S, p = S.p, G = GRAVE.giant; if (!g) return; /* you never stand under it */ if (g.st === 'walk') { const x = g.x - p.x, z = g.z - p.z, q = Math.hypot(x, z); if (q < G.room) { const k = (G.room - q) * Math.min(1, dt * 7) / (q || 1); g.x += (q ? x : 1) * k; g.z += z * k; } } g.at += dt; g.hurt += dt; if (g.st === 'fall') { if (g.at > .9) this.giant = null; return; } g.t += dt; if (g.t >= g.T || g.hp <= 0) { this.crumble(g); return; } if (g.st === 'rise') { if (g.at >= .8) { g.st = 'walk'; g.at = 0; } return; }
    const pace = this.pace(g.x, g.z), r = G.r * S.area();
    if (g.st === 'hit') { g.mv = 0; if (!g.done && g.at * pace >= G.at) { g.done = true; const x = g.x + Math.sin(g.a) * 20, z = g.z + Math.cos(g.a) * 20; S.emit('giantslam', x, z, { r, a: g.a }); S.wreck(x, z, r, g.x, g.z, 'heavy'); for (const e of S.around(x, z, r)) { S.hurtFoe(e, this.hit(G.hit * (.7 + g.n * .06)), 'giant', { stag: G.stag, push: G.push, fx: g.x, fz: g.z }); if (e.dead < 0) S.carry(e, .5 + this.v('u_bless') / 100); } } if (g.at * pace >= G.every) { g.st = 'walk'; g.at = 0; } return; }
    const told = this.order > 0 ? foes.find(e => e.id === this.prey) : undefined; let e = told, bd = G.see as number; if (!e) for (const q of foes) { const d = Math.hypot(q.x - g.x, q.z - g.z) - (GREAT.has(q.f.id) || q.elite || q.f.id === 'boss' ? 60 : 0); if (d < bd) { bd = d; e = q; } } g.en = e?.id ?? 0; const x = (e?.x ?? p.x) - g.x, z = (e?.z ?? p.z) - g.z, d = Math.hypot(x, z) || 1; g.a = Math.atan2(x, z); if (e && d < r * .8 + e.f.r) { g.st = 'hit'; g.at = 0; g.done = false; S.emit('giantwind', g.x, g.z, { a: g.a }); return; } if (!e && d < 60) { g.mv = 0; return; } g.mv = G.v * (d > 260 ? 2 : 1) * this.march; g.x += x / d * g.mv * dt; g.z += z / d * g.mv * dt; g.walk += g.mv * dt; [g.x, g.z] = this.inside(g.x, g.z, 24);
  }
  private crumble(g: Giant) { const S = this.S; g.st = 'fall'; g.at = 0; S.emit('giantfell', g.x, g.z, { n: g.n }); if (this.has('u_burst')) this.light(g.x, g.z, 2); const n = Math.min(g.n, Math.max(0, Math.min(GRAVE.cap, this.most) - this.army.length)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.up(g.x + Math.sin(a) * 24, g.z + Math.cos(a) * 24, false, .6); } }
  /** Bodies near a spot, for whoever wants to know where a Judgment pays. */
  near(x: number, z: number) { let n = 0; for (const b of this.bodies) if (b.lit < 0 && Math.hypot(b.x - x, b.z - z) < this.call) n++; return n; }
}
