// What the Pallbearer and the Thurifer look like in play: blows ringing off the lid, the lid coming down, the censer going round.
import { CENSER, lidded, whirling } from '../sim/mourners.ts'; import type { En, Ev, Sim, Zone } from '../sim/sim.ts'; import type { View } from './view';
const TAU = Math.PI * 2, WOOD = ['#d29c68', '#a86f45', '#7c4b32', '#542c24'], BRASS = ['#fff3c4', '#f8e2a0', '#d6a444', '#7c4b32'], EMBERS = ['#ffe6d2', '#ff8a6a', '#e2432f', '#a01c28', '#4a1020'], DUST = ['#6f7880', '#4e5663', '#343a48'], FIRE: [number, number, number] = [1.7, .5, .3];
/** Where the censer flies: how far from him, and how high. */
export const FLIES = { r: 51, h: 23 };
/** Is the censer going round right now? */
export const alight = (z: Zone) => z.k === 'band' && !z.done && z.t >= z.dur && z.t < z.dur + CENSER.spin;
export class Mourners {
  private v: View; private shed = 0; private rung = new Map<number, number>(); constructor(v: View) { this.v = v; }
  reset() { this.rung.clear(); this.shed = 0; }
  /** How far the lid is knocked back by the last blow on it, in pixels. */
  give(e: En) { const t = this.v.t - (this.rung.get(e.id) ?? -9); return t < .16 && lidded(e) ? Math.round(3 * (1 - t / .16)) : 0; }
  event(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e; switch (e.k) {
      case 'lid': { /* it rings, chips fly back at you, and nothing red: this blow did no good */ const a = Math.atan2(e.fx - x, e.fz - z), X = x + Math.sin(a) * 14, Z = z + Math.cos(a) * 12; this.rung.set(e.en, v.t); v.add('spark', X, Z + 2, e.hard ? 24 : 20, 0, 't'); v.spray(X, Z, 24, a, 1.1, e.hard ? 16 : 7, e.hard ? 190 : 130, BRASS); v.spray(X, Z, 18, a, 1.4, e.hard ? 9 : 3, 120, WOOD); v.light(X, Z, 22, e.hard ? 90 : 60, FIRE, .8, .14); if (e.hard) { v.throwOut('splint', X, Z, 24, a, 90, 2); v.kick(2, .03); } break; }
      case 'strike': { const k = e.zone as Zone; if (k.k === 'lid') { const s = Math.sin(k.a), c = Math.cos(k.a); for (let q = .15; q < 1.05; q += .17) for (const w of [-1, 1]) { const X = k.x + s * k.len * q + c * w * k.w * .8, Z = k.z + c * k.len * q - s * w * k.w * .8; v.add('puff', X, Z + 1); v.burst(X, Z, 2, 2, DUST, 70, 220, .5); } const X = k.x + s * k.len * .6, Z = k.z + c * k.len * .6; v.spray(X, Z, 6, k.a, 1.2, 14, 170, WOOD); v.throwOut('splint', X, Z, 8, k.a, 70, 3); v.light(X, Z, 12, 110, [.8, .75, .7], .9, .18); const d = Math.hypot(X - S.p.x, Z - S.p.z); v.kick(d < 130 ? 5 : 2, d < 90 ? .03 : 0); }
        else if (k.k === 'band') { v.light(k.x, k.z, 24, 150, FIRE, 1.1, .3); v.burst(k.x, k.z, 14, 10, EMBERS, 90, 160, .5); } break; }
      case 'die': if (e.id === 'thur') { /* what was in the censer goes everywhere */ v.burst(x, z, 16, 22, EMBERS, 120, 170, .8); v.light(x, z, 16, 120, FIRE, 1.2, .4); } break;
      default: break;
    }
  }
  step(dt: number, S: Sim) {
    /* embers come off the censer all the way round, so the ring is drawn in the air as well as on the floor */
    if ((this.shed -= dt) > 0) return; this.shed = .022; for (const z of S.zones) if (alight(z)) { const a = whirling(z), x = z.x + Math.sin(a) * FLIES.r, y = z.z + Math.cos(a) * FLIES.r; this.v.spray(x, y, FLIES.h, a - .5, .5, 2, 46, EMBERS); }
  }
  /** The light that goes round with it. */
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: [number, number, number], i: number) => void) { for (const z of S.zones) if (alight(z)) { const a = whirling(z); put(z.x + Math.sin(a) * FLIES.r, z.z + Math.cos(a) * FLIES.r, FLIES.h, 105, FIRE, 1.15); } }
}
export const turnOf = (a: number) => ((Math.round(a / (TAU / 24)) % 24) + 24) % 24;
