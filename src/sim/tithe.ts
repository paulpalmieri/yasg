// The Abbot's Tithe: you may carry off the candle he is owed. Then he wants it back. Rules only: the looks are in src/slice/tithe.ts (plan in WORLD.md).
// What it costs: he plants his candles in the ring, and each one bursts when it has burned down. What it pays: the chest from his gate is as Holy as his own, if he falls. If he does not, you have lost nothing but the fight.
import type { Sim, Zone } from './sim.ts';
/** The altar: it comes up at `at`, `far` from you, and stands until the silence. You take the candle by standing at it for `hold` seconds. */
export const TITHE = { at: 224, far: 330, more: 90, r: 11, reach: 34, hold: 1.8, stay: 4 };
/** One of his candles: it flies for `fly`, burns for `burn`, and the floor is red for the last `warn`. Burst, it leaves a pool of burning wax of `pool` for `lie` seconds, so every candle you leave him costs you ground. `first` seconds into the fight comes the first, then `n` of them every `every`, by the part of the fight. It stands `near` to `most` from you. Any blow of your own puts it out. */
export const WAX = { first: 3, every: [6, 6, 5.5], n: [1, 2, 2], pool: 40, lie: 9, fly: .5, burn: 4.6, warn: 1.2, r: 90, near: 74, most: 128, dmg: 1.2, reach: 8 };
export interface Wax { x: number; z: number; /** Where it was thrown from. */ fx: number; fz: number; t: number; st: 'burn' | 'out' | 'burst'; /** Seconds since it went out. */ off: number; zone: Zone | null }
export class Tithe {
  private S: Sim; /** You carry his candle. */ on = false; wax: Wax[] = []; private cd: number = WAX.first; constructor(S: Sim) { this.S = S; }
  take() { this.on = true; this.S.m.tithes++; this.S.emit('tithe', this.S.p.x, this.S.p.z); }
  /** He has fallen: what stood at his gate turns Holy. */
  pay() { const L = this.S.hoard, i = L.indexOf('gate'); if (this.on && i >= 0) L[i] = 'tithe'; }
  step(dt: number) {
    if (!this.on) return; const S = this.S, b = S.boss; for (const w of this.wax) { w.t += dt; if (w.off >= 0) w.off += dt; } if (this.wax.length) this.wax = this.wax.filter(w => w.off < .8);
    if (!b || b.dead >= 0) { for (const w of this.wax) if (w.st === 'burn') this.quench(w, 'gone'); return; }
    /* while he hides behind his ward, and while his bell goes round, there is enough to do */ const busy = b.st === 'rise' || b.gate || b.seq === 11 && (b.st === 'wind' || b.st === 'act');
    for (const w of this.wax) { if (w.st !== 'burn') continue; if (busy) { this.quench(w, 'gone'); continue; } const left = WAX.fly + WAX.burn - w.t;
      if (left <= WAX.warn && !w.zone) { w.zone = S.zone({ k: 'circle', x: w.x, z: w.z, r: WAX.r, dur: left, act: .12, dmg: b.dmg * WAX.dmg, src: b, wax: true }); S.zones.push(w.zone); S.emit('wind', w.x, w.z, { id: 'wax' }); }
      if (left <= 0) { w.st = 'burst'; w.off = 0; S.fields.push({ x: w.x, z: w.z, r: WAX.pool, dps: 0, burn: 0, t: -.12, dur: WAX.lie, tick: 0, foe: true, k: 'fire' }); S.emit('waxburst', w.x, w.z, { r: WAX.r }); } }
    if (busy) { this.cd = Math.max(this.cd, 2.4); return; } if ((this.cd -= dt) > 0) return; const k = Math.min(2, b.phase); this.cd = WAX.every[k]; for (let i = 0; i < WAX.n[k]; i++) this.plant();
  }
  /** Away from you and away from him, so that you have to choose. */
  private plant() {
    const S = this.S, p = S.p, b = S.boss!, A = S.arena!; let best = -1e9, x = A.x, z = A.z; for (let i = 0; i < 16; i++) { const a = (i + S.rnd()) / 16 * Math.PI * 2, d = WAX.near + S.rnd() * (WAX.most - WAX.near), X = p.x + Math.sin(a) * d, Z = p.z + Math.cos(a) * d, over = Math.max(0, Math.hypot(X - A.x, Z - A.z) - (S.rim - 26)), v = Math.min(120, Math.hypot(X - b.x, Z - b.z)) - over * 9 - this.wax.reduce((q, w) => q + (w.st === 'burn' ? Math.max(0, 120 - Math.hypot(w.x - X, w.z - Z)) : 0), 0); if (v > best) { best = v; x = X; z = Z; } }
    this.wax.push({ x, z, fx: b.x, fz: b.z, t: 0, st: 'burn', off: -1, zone: null }); S.emit('wax', x, z, { fx: b.x, fz: b.z });
  }
  private quench(w: Wax, how: 'cut' | 'gone') { w.st = 'out'; w.off = 0; if (w.zone) w.zone.done = true; this.S.emit('waxout', w.x, w.z, { how }); if (how === 'cut') this.S.m.snuffed++; }
  /** A blow of your own within `r` of x,z. */
  strike(x: number, z: number, r: number, fx = x, fz = z, half = 9, aim = 0) { for (const w of this.wax) if (w.st === 'burn' && w.t > WAX.fly && Math.hypot(w.x - x, w.z - z) < r + WAX.reach) { const a = Math.atan2(w.x - fx, w.z - fz) - aim; if (half < 9 && Math.hypot(w.x - fx, w.z - fz) > 16 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > half) continue; this.quench(w, 'cut'); } }
}
