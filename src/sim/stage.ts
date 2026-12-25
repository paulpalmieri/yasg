// The small scenes in the book: an empty field, one knight, and whoever is needed to show what a thing does. The same rules as in a run, so what you see is what you get.
import { FOES, PIECE, spread, wearOf, type Item } from './data.ts'; import { Bot, SKILLS } from './bot.ts'; import { HEARSE } from './hearse.ts'; import { BOSS_AT, type En, type Input, RAISE, Sim } from './sim.ts'; import type { Entry, Show } from './tome.ts';
const TAU = Math.PI * 2, STILL: Input = { mx: 0, mz: 0, ax: 0, az: 60, atk: false, cast: false, dash: false, wrath: false };
/** Seconds a scene plays before it starts again, how long the light takes to come up, and how long the end of a fight is shown. */
export const SCENE = { last: 26, fight: 60, fade: .3, end: 2.4 } as const;
const thing = (id: string, charm?: string): Item => { const p = PIECE.get(id); return p ? { id, q: p.own ? 3 : 2, m: [], v: spread(p.slot, p.own ? 2 : 2)[1], ...(charm ? { c: charm } : {}) } : { id, q: 2, m: [] }; };
export class Stage {
  readonly e: Entry; readonly s: Show; S!: Sim; /** Seconds into the scene, how light it is, and what the picture looks at. */ t = 0; k = 0; eye = { x: 0, z: 0 }; /** Counts the scenes, so that the view knows when a new one begins. */ take = 0;
  private bot: Bot | null = null; private wait = 0; private act = 0; private n = 0; private side = 1; private done = 0; private fresh = 0; private want = { x: 0, z: 0 };
  private readonly tier: number;
  constructor(e: Entry, tier = 0) { this.tier = tier; this.e = e; this.s = e.show; this.begin(); }
  private begin() {
    const s = this.s, S = this.S = new Sim(11 + this.take, this.tier, {}, s.kit ? s.kit.map(id => thing(id, wearOf(thing(id)) === wearOf(thing(s.kit![0])) ? s.charm : undefined)) : null, s.walk ?? null), q = S as any, p = S.p; this.take++; this.t = this.done = this.n = this.act = 0; this.side = 1; this.wait = .1; this.fresh = 0; this.want = { x: 0, z: 0 };
    /* nothing comes by itself */ S.wild = true; q.pc.clear(); S.propAt = () => null; S.hold = 1e9; S.t = 100; p.xp = -1e9; p.candle = false; S.hearse.came = true; Object.assign(S.haunts, { late: true, next: 9 }); q.shrineN = q.eliteN = q.waveN = 99; this.hush();
    for (const [id, r, lv] of s.hold ?? []) S.build.set(id, { r, lv }); for (const v of s.virtues ?? []) S.gain(v); if (s.kit?.includes('candle')) p.candle = true; if (s.low) p.hp = p.max * s.low; if (s.do === 'die') p.hp = 9;
    p.a = 0; if (s.do === 'duel') { this.bot = new Bot(SKILLS.expert, 3 + this.take); p.z = 34; } else this.bot = null;
    if (s.foe === 'boss') { S.t = BOSS_AT - .02; } else if (s.foe === 'hearse') { S.hearse.came = false; S.t = HEARSE.at - .01; } if (s.site) { const h = S.haunts.raise(s.site); h.x = 0; h.z = -26; p.z = 62; } if (s.shrine) { S.shrines.push({ x: 0, z: -14, v: s.shrine, t: 0, k: 0, on: false, lit: false, out: -1 }); p.z = 70; }
    for (let i = 0; i < (s.n ?? (s.bold || s.do === 'duel' ? 4 : 6)); i++) this.come(i); for (let i = 0; i < (s.crowd ?? 0); i++) { const e = this.put('skel', i * TAU / s.crowd! + .4, 92); e.hp = e.max = 60; } if (S.grave.on) this.muster(); this.eye = this.look();
  }
  /** What a Gravecaller has got ready before the scene begins, or a talent would show itself long after you have turned the page: some who stand already, some who lie. */
  private muster() {
    const S = this.S, G = S.grave, p = S.p, day = G.has('u_day') && this.s.do === 'wrath', full = G.has('u_giant') ? G.most : day ? 0 : 3, blows = G.has('u_burst') && !G.has('u_giant');
    for (let i = G.army.length; i < full; i++) { const a = 1.5 + (i - (full - 1) / 2) * .55, m = G.up(p.x + Math.sin(a) * 44, p.z + Math.cos(a) * 44); m.st = 'walk'; } /* they have served nearly all their time: these explode one after the other */ if (blows) G.army.forEach((m, i) => { m.t = Math.max(m.t, m.T - 1.5 - i * .9); });
    if (day || G.has('u_chain')) for (let i = G.bodies.length; i < 10; i++) { const a = day ? i * 2.4 : 1.5 + (i % 5 - 2) * .34, d = day ? 46 + i * 7 : 66 + Math.floor(i / 5) * 34; G.lay(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d * .82, 'skel', 0); }
  }
  /** The night sends nobody here. */ private hush() { const q = this.S as any; q.spawnT = q.throngT = 99; }
  private put(id: string, a: number, d: number, elite = '') { const S = this.S, p = S.p; const e = S.spawn(id, elite, true, [p.x * .5 + Math.sin(a) * d, p.z * .5 + Math.cos(a) * d * .82]); e.a = Math.atan2(p.x - e.x, p.z - e.z); return e; }
  private come(i = this.n) { const s = this.s, id = s.foe ?? 'skel'; if (id === 'boss' || id === 'hearse' || s.march) return; const far = s.do === 'duel' ? FOES[id].keep ? 120 : 84 : s.do === 'cast' || s.do === 'raise' || s.do === 'mirror' || s.do === 'nails' ? 78 : 58 + i % 3 * 17; const e = this.put(id, (s.do === 'cast' || s.do === 'raise' || s.do === 'mirror' || s.do === 'nails' ? 1.5 + (i % 5 - 2) * .3 : i * 2.4 + .7) + (s.do === 'duel' ? Math.PI : 0), far + (i * 7) % 12, s.elite ?? ''); e.hp = e.max = FOES[id].hp * (s.hp ?? 2) * (s.elite && id === 'skel' ? 3 : 1); this.n++; }
  private look() { const p = this.S.p; if (this.s.do !== 'duel') { /* it stands still until you come near the edge of the picture */ const c = (v: number, m: number) => v - Math.max(-m, Math.min(m, v)); return { x: c(p.x, 42), z: c(p.z, 24) - 8 }; } let x = p.x, z = p.z; const b = this.S.en.find(e => e.dead < 0 && (this.s.foe === e.f.id)); if (b && !this.s.march) { const d = Math.hypot(b.x - p.x, b.z - p.z), k = d > 1 ? Math.min(.5, 62 / d) : 0; x += (b.x - p.x) * k; z += (b.z - p.z) * k; } return { x, z: z - 8 }; }
  /** Those who can be struck, the nearest first. */ private near(): En[] { const p = this.S.p, d = (e: En) => Math.hypot(e.x - p.x, e.z - p.z); return this.S.en.filter(e => e.dead < 0 && e.st !== 'rise').sort((a, b) => d(a) - d(b)); }
  private input(dt: number): Input {
    const S = this.S, p = S.p, s = this.s, L = this.near(), b = L[0], i: Input = { ...STILL, ax: p.x + Math.sin(p.a) * 60, az: p.z + Math.cos(p.a) * 60 }, d = b ? Math.hypot(b.x - p.x, b.z - p.z) : 1e9; this.act += dt; const T = this.act;
    if (this.bot) { const o = this.bot.input(S); if (s.march && S.t < 101.4) return { ...o, atk: false, dash: false, cast: false }; return { ...o, wrath: false }; }
    const mid = () => { const c = L.slice(0, 5); return { x: c.reduce((a, e) => a + e.x, 0) / (c.length || 1), z: c.reduce((a, e) => a + e.z, 0) / (c.length || 1) }; }, aim = (q: { x: number; z: number }) => { i.ax = q.x; i.az = q.z; }, go = (x: number, z: number, near = 6) => { const q = Math.hypot(x - p.x, z - p.z); if (q > near) { i.mx = (x - p.x) / q; i.mz = (z - p.z) / q; } };
    /** Fight whoever is nearest, and drift back to the middle when nobody is. */ const fight = () => { if (!b) { go(0, 0, 12); return; } aim(b); if (d < 62) i.atk = true; else if (d < 130) go(b.x, b.z, 40); if (d >= 62 && d >= 130) go(0, 0, 12); },
      through = () => { /* a dash that crosses the crowd and comes back */ const m = b ? mid() : { x: this.side * 60, z: 0 }; let x = m.x - p.x, z = m.z - p.z; if (Math.hypot(p.x, p.z) > 46) { x = -p.x; z = -p.z; } const q = Math.hypot(x, z) || 1; i.mx = x / q; i.mz = z / q; i.dash = true; };
    switch (s.do) {
      case 'strike': fight(); break;
      case 'dash': p.dashes = Math.max(p.dashes, 1); if (T > 1.15 && b) { through(); this.act = 0; } break;
      case 'cast': if (b) aim(mid()); if (T > 1.5 && b) { p.casts = Math.max(p.casts, 1); i.cast = true; if (T > 1.62) this.act = 0; } break;
      case 'wrath': if (T > .9 && p.wrath <= 0 && L.length > 2 && this.fresh <= 0) { p.grace = 100; i.wrath = true; this.fresh = 9; } if (p.wrath > 0 || T > 3) fight(); if (S.law.on && p.wrath > 0 && b && Math.floor(T * 4) !== Math.floor((T - dt) * 4)) { aim(mid()); i.cast = true; } this.fresh -= dt; break;
      case 'auto': { const c = T % 9; if (c > 3.2 && c < 7.4) fight(); else if (c >= 7.4 && c - dt < 7.4) { p.dashes = 2; through(); } else if (c >= 8) go(0, 0, 10); break; }
      case 'mix': { const c = T % 4.6; if (c < dt) this.fresh = 0; if (c < 1.5 || c > 2 && c < 3 || c > 3.7) fight(); else if (c < 2) { if (this.fresh < 1) { p.dashes = 2; through(); this.fresh = 1; } } else if (b) { aim(mid()); if (this.fresh < 2) { p.casts = Math.max(1, p.casts); i.cast = true; if (p.act === 'cast' || c > 3.3) this.fresh = 2; } } break; }
      case 'perfect': { const w = L.find(e => e.st === 'wind' && e.T - e.t < .1 && Math.hypot(e.x - p.x, e.z - p.z) < e.f.range + 22); if (w) { p.dashes = 2; const q = Math.hypot(w.x - p.x, w.z - p.z) || 1; i.mx = (w.x - p.x) / q; i.mz = (w.z - p.z) / q; i.dash = true; this.fresh = 2; } else if (this.fresh > 0) { this.fresh -= dt; fight(); } else go(0, 0, 14); break; }
      case 'stand': go(0, 0, 14); break;
      case 'hurt': if (T % 5.4 > 3.4) fight(); break;
      case 'charge': if (b) { aim(b); if (this.fresh > 0) this.fresh -= dt; else if (p.load >= RAISE.full + .03) this.fresh = .75; else i.atk = true; } if (d > 70 && b) go(b.x, b.z, 44); break;
      case 'nails': { const c = T % 4.4, m = this.want; if (c < dt || !m.x && b) { const q = b ? mid() : { x: 70, z: 0 }; m.x = q.x; m.z = q.z; p.casts = Math.max(p.casts, 3); } const R = [[-44, -24], [44, -24], [0, 46]], j = Math.floor((c - .2) / .4); if (c > .2 && j < 3) { aim({ x: m.x + R[j][0], z: m.z + R[j][1] }); if (Math.floor((c - .2) / .4) !== Math.floor((c - dt - .2) / .4)) i.cast = true; } else if (c > 2) fight(); break; }
      case 'raise': case 'mirror': { /* fight, a Judgment now and then, and a dash through what it left */ const c = T % 5, on = (q: number) => c >= q && c - dt < q; const more = [.9, 1.9].slice(0, S.silver.most - 1).findIndex(on); if (b && more >= 0) { /* more mirrors stand at his sides, so that beams run between them */ const m = mid(), q = Math.atan2(m.x - p.x, m.z - p.z) + (more ? -1.1 : 1.1); aim({ x: p.x + Math.sin(q) * 80, z: p.z + Math.cos(q) * 80 }); p.casts = Math.max(p.casts, 1); i.cast = true; } else if (S.grave.on && T > 1 && on(.05)) this.muster(); if (b && on(1.4)) { const m = mid(), q = Math.hypot(m.x - p.x, m.z - p.z) || 1, k = Math.min(1, 95 / q); aim({ x: p.x + (m.x - p.x) * k, z: p.z + (m.z - p.z) * k }); p.casts = Math.max(p.casts, 1); i.cast = true; } else if (on(4.2) && (S.grave.has('u_give') || S.silver.has('a_step'))) { const q = S.grave.army[0] ?? S.silver.mirrors[0]; if (q) { const l = Math.hypot(q.x - p.x, q.z - p.z) || 1; p.dashes = 2; i.mx = (q.x - p.x) / l; i.mz = (q.z - p.z) / l; i.dash = true; } } else fight(); break; }
      case 'run': { const a = this.t * 1.5; i.mx = Math.cos(a); i.mz = Math.sin(a); break; }
      case 'walk': { if (s.shrine || s.site) { go(0, s.site ? -4 : 6, 5); break; } const a = this.t * 1.15, x = Math.sin(a) * 74, z = Math.sin(a * 2) * 26; go(x, z, 3); if (b && d < 46) { aim(b); i.atk = true; } if (Math.floor(this.t / 2.6) !== Math.floor((this.t - dt) / 2.6)) i.dash = true; break; }
      case 'die': if (!p.candle) fight(); break;
    } return i;
  }
  step(dt: number) {
    const S = this.S, s = this.s, p = S.p, long = s.do === 'duel'; this.t += dt; this.hush(); if (S.state === 'level' || S.state === 'relic') S.choose(0); if (!s.bold && !long && s.do !== 'perfect' && s.do !== 'hurt' && s.do !== 'die') for (const e of S.en) e.cd = 9; else if (s.crowd) for (const e of S.en) if (!e.elite) e.cd = 9;
    if (s.march && S.t > 100.3 && !S.waves.length && !S.en.some(e => e.dead < 0)) S.muster(s.march);
    /* whoever fell is replaced, one after the other */ if (!s.site && !s.shrine && !s.march && S.state === 'play') { const n = S.en.filter(e => e.dead < 0 && (!s.crowd || e.elite)).length; if (n < (s.n ?? (s.bold || long ? 4 : 6)) && (this.wait -= dt) <= 0) { this.come(); this.wait = long ? 1.6 : .4; } }
    if (S.state === 'play' && s.do !== 'die') { if (s.low) { if (p.hp > p.max * Math.min(.95, s.low + .45)) p.hp = p.max * s.low; } else if (p.hp < p.max * .4) p.hp = p.max; }
    S.step(dt, S.state === 'play' ? this.input(dt) : STILL); const q = this.look(), k = 1 - Math.exp(-dt * (long ? 3 : 5)); this.eye.x += (q.x - this.eye.x) * k; this.eye.z += (q.z - this.eye.z) * k;
    /* the end: a fight that is over, a shrine that is lit, a candle that has burned, or simply long enough */ const over = S.state === 'dead' || S.state === 'won' || s.shrine && !S.shrines.some(o => o.out < 0) || s.do === 'die' && !p.candle || s.site && !S.haunts.list.some(h => h.out < 0) && s.site !== 'soul' || this.t > (long ? SCENE.fight : SCENE.last); if (over) this.done += dt; const end = this.t > SCENE.fight ? 0 : s.do === 'die' ? 5 : SCENE.end + (s.shrine || s.site ? 2 : 0);
    if (this.done > end + SCENE.fade) this.begin(); this.k = Math.max(0, Math.min(1, this.t / SCENE.fade, 1 - (this.done - end) / SCENE.fade));
  }
}
