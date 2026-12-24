// The Hearse, the first mini boss (plan in WORLD.md). Rules only: what it looks like is in src/slice/hearse.ts.
// Two dead horses and a coach. It drives round you, draws a lane, and gallops down it. It cannot turn, so whatever solid stands in the lane overturns it.
import { away, type En, type Prop, type Sim, type Zone } from './sim.ts'; import { BOON } from './data.ts';
const TAU = Math.PI * 2, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const HEARSE = {
  /** The hour it comes, how far off it starts, and how fast it drives while it is far from you. */ at: 205, from: 430, haste: 235,
  /** The ring it drives round you, how fast, and how quickly the horses turn. */ ring: 162, trot: 126, turn: 2.5,
  /** Seconds it drives between two charges, and how much longer it waits for a clear way to you. */ rest: [.8, 1.5], wait: 1.7,
  /** Seconds the lane is on the ground, for how long of that it no longer follows you, and how long it lasts when it turns at once. */ aim: 1.2, lock: .38, again: .85,
  /** The charge: speed, half the lane, and how far the lane goes on behind you. */ v: 380, w: 17, past: 150, most: 460, least: 240,
  /** From the hitch to the horses' heads, and back to the end of the coach. */ nose: 42, tail: 46,
  /** Overturned: how long, how much more it takes, and the share of its health the fall costs it. Then it heaves itself up. */ open: 4, more: 1.5, fall: .07, heave: .95,
  /** Under this share of its health the wheels burn. Flames on its track: one every `gap` steps. */ wild: .5, gap: 22, r: 15, dur: 3,
  /** The share of the usual throng that comes while it lives. */ thin: .65, /** For so many seconds the night leaves you alone with it: no formations, no elites. Then they come as if it were not there. */ alone: 45,
  /** What it does to the dead that stand in its way. */ tread: 90,
} as const;
/** Clay, iron and gravestones go to pieces under it. Everything else that stands stops it. */
const GIVES = (o: Prop) => o.at >= 0 || o.id === 'brazier' || o.id === 'tomb1' || o.id === 'tomb2' || o.id === 'cross' || o.id.startsWith('urns');
/** What it breaks when it runs into it, so that you have to look for the next one. */
export const BREAKS = new Set(['tree', 'pillar']);
export interface Halt { /** How far the horses' heads get. */ len: number; /** What stops them there. */ o: Prop | null; x: number; z: number }

export class Hearse {
  private S: Sim; /** While it lives. */ e: En | null = null; came = false;
  /** Which way the coach points. It is pulled, so it always comes after the horses. */ cab = 0; /** Its speed. */ v = 0; /** How far it has rolled. */ way = 0;
  /** The horses wheel round to face you: it is about to draw its lane. */ halt = false; lane: Zone | null = null; /** What its lane ends at. */ end: Halt | null = null;
  wild = false; private side = 1; private more = 0; private left = 0; private mark = 0; private met = new Set<number>();
  /** The coffin it leaves, full of grave gold. */ gold: { x: number; z: number; t: number } | null = null;
  /** Seconds it lived and how often it fell, for the measuring tools. */ took = 0; falls = 0; misses = 0;
  constructor(S: Sim) { this.S = S; }
  /** The night holds its breath while you fight it, but not for ever. */
  get duel() { return !!this.e && this.took < HEARSE.alone; }
  /** It stands open: this is when to strike. */
  get open() { return !!this.e && this.e.st === 'stag'; }
  step(dt: number) {
    const S = this.S, p = S.p; if (!this.came && S.t >= HEARSE.at && !S.hush && !S.haunts.awake) this.arrive(); if (this.e && this.e.dead >= 0) { /* the night took it: it leaves nothing */ this.e = null; } if (this.e) this.took += dt;
    if (this.gold) { const g = this.gold; g.t += dt; if (S.hush) { this.gold = null; } else if (g.t > 1.1 && S.pend <= 0 && Math.hypot(g.x - p.x, g.z - p.z) < 25 && this.gild()) this.gold = null; }
  }
  arrive() {
    const S = this.S, p = S.p; this.came = true; const s = S.rnd() < .5 ? 1 : -1, a = s * (Math.PI / 2 + (S.rnd() - .5) * .7), e = this.e = S.spawn('hearse'); e.x = p.x + Math.sin(a) * HEARSE.from; e.z = p.z + Math.cos(a) * HEARSE.from; e.st = 'chase'; e.t = 0; e.a = this.cab = a + Math.PI; e.cd = 1.6; this.v = HEARSE.haste; this.side = S.rnd() < .5 ? 1 : -1; S.emit('hearse', e.x, e.z, {});
  }
  /** Everything solid near a line of this length. */
  private solids(x: number, z: number, a: number, len: number): Prop[] {
    const S = this.S, L = S.props(x + Math.sin(a) * len / 2, z + Math.cos(a) * len / 2, len / 2 + 30).filter(o => !GIVES(o)); const stand = (q: { x: number; z: number }, r: number) => L.push({ x: q.x, z: q.z, id: 'place', r, h: 40, at: -1, a: 0 });
    for (const h of S.haunts.list) if (h.out < 3) stand(h, h.k === 'vault' ? 25 : 13); for (const s of S.shrines) if (s.out < 0) stand(s, 10); return L;
  }
  /** How far it would get from here in this direction, and what would stop it. */
  halts(x: number, z: number, a: number, len: number): Halt {
    const L = this.solids(x, z, a, len), s = Math.sin(a), c = Math.cos(a); for (let d = 34; d < len; d += 4) for (const o of L) if (away(o, x + s * d, z + c * d) < o.r + HEARSE.w * .8) return { len: d, o, x: x + s * d, z: z + c * d }; return { len, o: null, x: x + s * len, z: z + c * len };
  }
  /** Called for it instead of what common foes do. `d` is how far you are. */
  move(e: En, d: number, dt: number) {
    const S = this.S, p = S.p, H = HEARSE, to = Math.atan2(p.x - e.x, p.z - e.z); const turn = (a: number, v: number) => { const q = wrap(a - e.a); e.a = wrap(e.a + clamp(q, -v * dt, v * dt)); return Math.abs(q); }, pull = (v: number, k: number) => { this.v += (v - this.v) * (1 - Math.exp(-dt * k)); };
    const roll = () => { const q = this.v * dt; e.x += Math.sin(e.a) * q; e.z += Math.cos(e.a) * q; this.way += q; e.walk = this.way; e.mv = this.v; this.cab = wrap(this.cab + clamp(Math.sin(e.a - this.cab) * (q / 34 + dt * .6), -.2, .2)); };
    if (!this.wild && e.hp < e.max * H.wild && e.st !== 'act' && e.st !== 'stag') { this.wild = true; S.emit('ablaze', e.x, e.z, {}); }
    if (e.st === 'stag') { this.v = 0; if (e.t >= e.T) { e.st = 'rec'; e.t = 0; e.T = H.heave; e.stun = 0; S.emit('heave', e.x, e.z, {}); } return; }
    if (e.st === 'rec') { this.v = 0; if (e.t >= e.T) this.drive(e); return; }
    if (e.st === 'wind') {
      const z = this.lane!; pull(0, 9); roll(); if (z.t < z.dur - H.lock) turn(to, 3.4); z.x = e.x; z.z = e.z; z.a = e.a; if (z.t < z.dur - H.lock + .02) this.end = this.halts(e.x, e.z, e.a, clamp(d + H.past, H.least, H.most)); z.len = this.end!.len;
      if (e.t >= e.T) { e.st = 'act'; e.t = 0; this.mark = 0; this.met.clear(); this.left = z.len - H.nose; z.act = this.left / H.v + .6; S.emit('gallop', e.x, e.z, { a: e.a }); } return;
    }
    if (e.st === 'act') {
      const was = this.left; this.v = H.v * Math.min(1, .35 + e.t * 5); const q = Math.min(was, this.v * dt), s = Math.sin(e.a), c = Math.cos(e.a); this.left -= q; e.x += s * q; e.z += c * q; this.way += q; e.walk = this.way; e.mv = this.v; this.cab = wrap(this.cab + Math.sin(e.a - this.cab) * Math.min(.3, q / 26)); this.tread(e, s, c);
      if (this.wild && (this.mark += q) >= H.gap) { this.mark -= H.gap; S.fields.push({ x: e.x - s * H.tail * .7, z: e.z - c * H.tail * .7, r: H.r, dps: 0, burn: 0, t: -.05, dur: H.dur, tick: 0, foe: true, k: 'fire' }); }
      if (this.left > 0) return; const z = this.lane; if (z) z.done = true; this.lane = null; if (this.end?.o) { this.crash(e, this.end); return; }
      this.misses++; if (this.wild && this.more > 0) { this.more--; e.st = 'chase'; e.t = 0; e.cd = 0; this.halt = true; } else this.drive(e); return;
    }
    // it drives round you, and turns in when the way is clear
    if (this.halt) { pull(0, 5); roll(); const q = turn(to, 4.6); if (q < .12 && this.v < 60) this.aim(e, d, this.more < 1 && this.wild ? H.again : H.aim); return; }
    const far = d > H.ring + 110, k = clamp((d - H.ring) / 60, -1, 1), ux = (e.x - p.x) / d, uz = (e.z - p.z) / d, w = 1 - Math.abs(k) * .85, tx = -uz * this.side * w - ux * k, tz = ux * this.side * w - uz * k; let want = Math.atan2(tx, tz); const L = this.solids(e.x, e.z, want, 110), free = (a: number) => [26, 52, 80].every(q => L.every(o => away(o, e.x + Math.sin(a) * q, e.z + Math.cos(a) * q) > o.r + 20));
    if (L.length && !free(want)) { const o = [.35, -.35, .75, -.75, 1.15, -1.15, 1.6, -1.6].find(q => free(want + q)); if (o !== undefined) want += o; }
    turn(want, H.turn * (far ? 1.2 : 1)); pull((far ? H.haste : H.trot) * Math.max(.45, 1 - e.chill * .08), far ? 3 : 2.2); roll(); if (e.cd <= 0 && d < H.ring + 70 && d > 70) { const way = this.halts(e.x, e.z, to, d).o; if (!way || e.cd < -H.wait) { this.halt = true; this.more = this.wild ? 1 : 0; } }
  }
  private drive(e: En) { const S = this.S, H = HEARSE; e.st = 'chase'; e.t = 0; e.cd = H.rest[0] + S.rnd() * (H.rest[1] - H.rest[0]); this.halt = false; this.more = 0; this.end = null; /* round you the way it already faces */ const p = S.p, x = e.x - p.x, z = e.z - p.z; this.side = -z * Math.sin(e.a) + x * Math.cos(e.a) >= 0 ? 1 : -1; }
  private aim(e: En, d: number, T: number) {
    const S = this.S, H = HEARSE; this.halt = false; e.st = 'wind'; e.t = 0; e.T = T; this.end = this.halts(e.x, e.z, e.a, clamp(d + H.past, H.least, H.most)); this.lane = S.zone({ k: 'line', x: e.x, z: e.z, a: e.a, len: this.end.len, w: H.w, dur: T, act: 9, dmg: e.dmg, src: e }); S.zones.push(this.lane); S.emit('wind', e.x, e.z, { id: 'hearse', T });
  }
  /** Under the hooves: whatever breaks, breaks, and the small dead are thrown aside. */
  private tread(e: En, s: number, c: number) {
    const S = this.S, H = HEARSE, x = e.x + s * H.nose * .7, z = e.z + c * H.nose * .7; S.wreck(x, z, 20, e.x, e.z, 'heavy'); for (const o of S.around(x, z, 17)) { if (o === e || this.met.has(o.id) || o.gate) continue; this.met.add(o.id); const side = Math.sign((o.x - e.x) * c - (o.z - e.z) * s) || 1; S.hurtFoe(o, H.tread, 'tread', { crit: false, stag: 5, push: 230, fx: o.x - s * 20 - c * side * 14, fz: o.z - c * 20 + s * side * 14 }); }
  }
  private crash(e: En, at: Halt) {
    const S = this.S, H = HEARSE, o = at.o!, broke = BREAKS.has(o.id); this.falls++; e.st = 'stag'; e.t = 0; e.T = H.open; e.stun = H.open; this.v = 0; this.halt = false; if (broke) S.topple(o, e.a); const d = Math.round(Math.min(e.hp - 1, e.max * H.fall)); if (d > 0) { e.hp -= d; S.m.by.fall = (S.m.by.fall ?? 0) + d; } e.flash = .06; S.emit('overturn', at.x, at.z, { a: e.a, of: o.id, broke, d });
  }
  /** It is broken for good. */
  fell(e: En) { const S = this.S; this.e = null; if (this.lane) this.lane.done = true; this.lane = null; S.m.hearse++; this.gold = { x: e.x, z: e.z, t: 0 }; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; S.souls.push({ x: e.x + Math.sin(a) * 26, z: e.z + Math.cos(a) * 22, v: 0, xp: e.f.xp / 8, t: 0 }); } for (const q of [-1, 1]) S.orbs.push({ x: e.x + q * 34, z: e.z + 14, t: 0 }); }
  /** Three of your blessings that are not of gold yet, the ones you built up most first. With nothing left to gild it is a casket. */
  private gild() {
    const S = this.S, L = [...S.build].filter(([id, q]) => q.r < 2 && !['legend', 'duo'].includes(BOON.get(id)!.slot)).map(([id, q]) => ({ b: BOON.get(id)!, w: q.lv + S.rnd() * 1.6 + (BOON.get(id)!.slot === 'strike' ? 1 : 0) })).sort((a, b) => b.w - a.w).slice(0, 3); if (!L.length) { S.drop(this.gold!.x, this.gold!.z + 18, 1); return true; }
    S.offers = L.map(q => ({ boon: q.b, r: 2, up: false, gild: true })); S.state = 'relic'; S.emit('gild', S.p.x, S.p.z); return true;
  }
}
