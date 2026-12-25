// Places you walk to yourself: the Sealed Vault, the Blood Font, the Lost Soul (`soul.ts`) and the Abbot's Tithe (`tithe.ts`). The plan is in WORLD.md. Rules only: the looks are in src/slice/haunts.ts, the map in the corner in src/slice/chart.ts.
// None has a key of its own. You strike them or you stand at them, which is all you ever do in this game.
import { away, type En, type Sim } from './sim.ts'; import { FOES } from './data.ts'; import { gated, lead, SOUL, walks } from './soul.ts'; import { TITHE } from './tithe.ts';
const TAU = Math.PI * 2;
export type HauntKind = 'vault' | 'font' | 'soul' | 'tithe';
export interface Haunt {
  k: HauntKind; x: number; z: number; t: number; /** Heavy blows it has taken, and when the last one landed. */ dents: number; hit: number;
  /** `up` it waits, `awake` its band fights you, then what became of it. */ st: 'up' | 'awake' | 'open' | 'lost' | 'paid' | 'broken'; /** Seconds since that was decided, -1 until then. */ out: number;
  /** The vault: how many it holds bound, how many of them still stand, seconds until it sinks, and the ranks still in the ground. */ n: number; left: number; time: number; below: string[][];
  /** The font: how full it is, how much blood it asks in all (set by your health when you first bleed), and whether you bleed now. */ fill: number; owed: number; on: boolean;
  /** The child (`n` is how often the ground has opened before her, `owed` how long her way is in all): where her gate stands and whether it does yet, which way she looks, how far she has walked and whether she walks now, how much of her light is left, how many hands are on her (`time` is how long she has been wedged), and how far the light of the gate has run. */ gx: number; gz: number; met: boolean; a: number; walk: number; go: boolean; light: number; held: number; wave: number; /** Whom that light has touched. */ lain: Set<number>;
}
/** Two of the first three come up in a night, never the same twice; the Tithe comes late, when you know how strong you are. When each one comes up, the moment they sink unused (a minute before the Abbot), how far from you they rise and from each other, how many heavy blows they take. */
export const HAUNT = { at: [46, 160], until: 266, far: 500, more: 110, apart: 420, clear: 48, blows: 2, rise: .9 };
/** `T` seconds to kill the band. The next rank climbs out when no more than `few` of the last still stand. `hp` is their health next to a loner's. */
export const VAULT = { r: 29, T: 24, few: 1, hp: 2.3, xp: .6, ring: 78, lid: .6, stay: 8 };
/** It takes `cost` of the health you have now over `hold` seconds. Broken, it gives `sup` of all your health. */
export const FONT = { r: 13, reach: 36, hold: 2.4, cost: .25, sup: .34, stay: 5 };
export const solid = (h: Haunt) => ({ vault: VAULT.r, font: FONT.r, tithe: TITHE.r, soul: 0 })[h.k];
/** Everything of it that nobody walks through. */
export const stones = (h: Haunt): [x: number, z: number, r: number][] => (h.k === 'soul' ? (gated(h) ? [[h.gx - SOUL.arch, h.gz, SOUL.post], [h.gx + SOUL.arch, h.gz, SOUL.post]] : []) : [[h.x, h.z, solid(h)]]);
/** How long it stands there after it has been used. */
export const stays = (h: Haunt) => (h.st === 'lost' ? h.met ? 2.6 : 1.3 : h.k === 'vault' ? VAULT.stay : h.k === 'soul' ? SOUL.stay : h.k === 'tithe' ? TITHE.stay : FONT.stay);
/** Still something to walk to. */
export const waits = (h: Haunt) => h.st === 'up' || h.st === 'awake';
/** Who is bound to a vault at this time of the night, in three ranks. The last one brings its warden: the largest foe you have met by then. */
export const ranks = (t: number): string[][] => {
  const of = (id: string, n: number) => Array<string>(Math.floor(n)).fill(id), met = (id: string) => t >= FOES[id].from + 12, warden = ['thur', 'brute', 'pall'].filter(met)[Math.floor(t / 7) % 3] ?? (met('brute') ? 'brute' : met('pall') ? 'pall' : '');
  return [of('skel', 5 + t / 45), [...(met('wraith') ? of('wraith', 1.5 + t / 90) : []), ...(met('archer') ? of('archer', 1 + t / 120) : []), ...of('skel', met('archer') ? 2 + t / 100 : 5)], [...(warden ? [warden] : []), ...(t >= 200 ? ['priest'] : []), ...of('skel', (warden ? 3 : 7) + t / 60)]];
};

export class Haunts {
  private S: Sim; list: Haunt[] = []; private next = 0; private late = false; private order: HauntKind[] = [];
  constructor(S: Sim) { this.S = S; }
  /** The one that keeps you busy now: a vault whose band is out, or a child on her way. */
  get awake(): Haunt | null { return this.list.find(h => h.st === 'awake') ?? null; }
  /** The child who walks beside you. */
  get child(): Haunt | null { return this.list.find(walks) ?? null; }
  /** Puts one somewhere free, away from you, from the start and from the other. */
  raise(k: HauntKind, far = HAUNT.far, more = HAUNT.more): Haunt {
    const S = this.S, p = S.p; let x = 0, z = 0; const free = (c: number) => !S.props(x, z, c + 40).some(o => away(o, x, z) < o.r + c);
    for (let i = 0; i < 80; i++) { const a = S.rnd() * TAU, d = far + S.rnd() * more; x = p.x + Math.sin(a) * d; z = p.z + Math.cos(a) * d; if (free(i < 60 ? HAUNT.clear : 34) && (i > 70 || Math.hypot(x, z) >= HAUNT.apart && this.list.every(h => Math.hypot(h.x - x, h.z - z) >= HAUNT.apart))) break; }
    const h: Haunt = { k, x, z, t: 0, dents: 0, hit: -9, st: 'up', out: -1, n: 0, left: 0, time: 0, below: [], fill: 0, owed: 0, on: false, gx: x, gz: z, met: false, a: 0, walk: 0, go: false, light: 1, held: 0, wave: 0, lain: new Set() }; this.list.push(h); S.emit('haunt', x, z, { of: k }); return h;
  }
  step(dt: number) {
    const S = this.S, p = S.p; if (!this.order.length) { const L: HauntKind[] = ['vault', 'font', 'soul']; while (L.length) this.order.push(L.splice(Math.floor(S.rnd() * L.length), 1)[0]); }
    while (this.next < HAUNT.at.length && S.t >= HAUNT.at[this.next]) { const k = this.order[this.next++]; if (S.t < HAUNT.until && !S.hush) this.raise(k); }
    if (!this.late && S.t >= TITHE.at) { this.late = true; if (S.t < HAUNT.until && !S.hush) this.raise('tithe', TITHE.far, TITHE.more); }
    if (this.blows.length) { const L = this.blows; this.blows = []; for (const b of L) this.land(b); }
    for (const h of this.list) {
      h.t += dt; if (h.out >= 0) { const was = h.out; h.out += dt; /* first the lid, then what lay under it */ if (h.k === 'vault' && h.st === 'open' && was < VAULT.lid && h.out >= VAULT.lid) S.drop(h.x, h.z + VAULT.r + 20, 1); } const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz), r = solid(h);
      if (h.t > .5 && h.out < 3 && d < r && d > .01) { p.x = h.x + dx / d * r; p.z = h.z + dz / d * r; } if (gated(h)) for (const [x, z, q] of stones(h)) { const X = p.x - x, Z = p.z - z, l = Math.hypot(X, Z); if (l < q && l > .01) { p.x = x + X / l * q; p.z = z + Z / l * q; } }
      if ((h.st === 'up' || walks(h)) && (S.hush || h.st === 'up' && h.k !== 'tithe' && S.t >= HAUNT.until)) { this.end(h, 'lost'); continue; }
      if (h.k === 'soul') { lead(S, h, dt); continue; }
      if (h.k === 'tithe') { h.on = h.st === 'up' && h.t > HAUNT.rise && d < TITHE.reach && p.act === 'move'; /* only while your blade rests, so nobody strikes this bargain in the middle of a fight; and whoever steps back has decided nothing */ h.fill = Math.max(0, h.fill + (h.on ? dt / TITHE.hold : h.st === 'up' ? -dt : 0)); if (h.st === 'up' && h.fill >= 1) { h.fill = 1; S.tithe.take(); this.end(h, 'paid'); } continue; }
      if (h.k === 'vault') { if (h.st === 'awake') { h.time -= dt; if (h.left <= 0) this.open(h); else if (h.below.length && h.left - h.below.reduce((a, L) => a + L.length, 0) <= VAULT.few) this.climb(h); else if (h.time <= 0) { for (const e of S.en) if (e.band === h) e.band = null; this.end(h, 'lost'); } } continue; }
      h.on = h.st === 'up' && h.t > HAUNT.rise && d < FONT.reach && p.act !== 'dead'; if (!h.on) continue; if (!h.owed) h.owed = p.hp * FONT.cost;
      const was = Math.floor(h.fill * 4 + 1e-6), q = Math.min(1 - h.fill, dt / FONT.hold); h.fill += q; p.hp = Math.max(1, p.hp - h.owed * q); if (Math.floor(h.fill * 4 + 1e-6) > was && h.fill < 1 - 1e-6) S.emit('pour', h.x, h.z, { n: was + 1 });
      if (h.fill >= 1 - 1e-6) { h.fill = 1; S.m.fonts++; S.bless(); this.end(h, 'paid'); }
    }
    this.list = this.list.filter(h => h.out < stays(h));
  }
  /** A heavy blow of yours lands within `r` of x,z. It counts a step later, so the blow that frees the band does not land on them too. */
  strike(x: number, z: number, r: number) { if (this.list.length) this.blows.push([x, z, r]); }
  private blows: [number, number, number][] = [];
  /** The first blow cracks it, so a swing meant for somebody else decides nothing. */
  private land([x, z, r]: [number, number, number]) {
    const S = this.S; for (const h of this.list) { if (h.st !== 'up' || h.k !== 'vault' && h.k !== 'font' || h.t < HAUNT.rise || /* one great fight at a time */ h.k === 'vault' && S.hearse.e || S.t - h.hit < .25 || Math.hypot(h.x - x, h.z - z) > r + solid(h) * .7) continue; h.hit = S.t; h.dents++; S.emit('dent', h.x, h.z, { of: h.k, n: h.dents, fx: S.p.x, fz: S.p.z }); if (h.dents >= HAUNT.blows) if (h.k === 'vault') this.wake(h); else this.spill(h); }
  }
  end(h: Haunt, st: Haunt['st']) { h.st = st; h.out = 0; h.on = false; this.S.emit('haunted', h.x, h.z, { of: h.k, st }); }
  /** The seal is off: what was bound to it climbs out all round. */
  private wake(h: Haunt) {
    h.below = ranks(this.S.t); h.st = 'awake'; h.time = VAULT.T; h.n = h.left = h.below.reduce((a, L) => a + L.length, 0); this.S.emit('wake', h.x, h.z, { n: h.n }); this.climb(h);
  }
  private climb(h: Haunt) {
    const S = this.S, L = h.below.shift()!, a0 = S.rnd() * TAU; L.forEach((id, i) => { const e = S.spawn(id, '', true); for (let k = 0; k < 6; k++) { const a = a0 + (i + k * .35) / L.length * TAU, d = VAULT.ring + (i % 2) * 26 + k * 9; e.x = h.x + Math.sin(a) * d; e.z = h.z + Math.cos(a) * d; if (!S.props(e.x, e.z, 20).some(o => away(o, e.x, e.z) < o.r + e.f.r) && Math.hypot(e.x - S.p.x, e.z - S.p.z) > 34) break; } e.hp = e.max = e.max * VAULT.hp; e.T = .8 + i * .05; e.a = Math.atan2(S.p.x - e.x, S.p.z - e.z); e.band = h; }); S.emit('climb', h.x, h.z, { n: L.length, first: h.below.length === 2 });
  }
  /** One of its band fell. */
  fell(e: En) { const h = e.band; e.band = null; if (!h || h.st !== 'awake') return; h.left--; this.S.emit('unbound', e.x, e.z, { tx: h.x, tz: h.z, n: h.left }); }
  private open(h: Haunt) { this.S.m.vaults++; this.end(h, 'open'); }
  private spill(h: Haunt) { const S = this.S; S.heal(S.p.max * FONT.sup + h.fill * h.owed); S.m.spilt++; this.end(h, 'broken'); }
}
