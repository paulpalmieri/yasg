// What the harder runs add (plan in WORLD.md, names and texts in TOLLS in data.ts). Rules only.
import type { En, Sim } from './sim.ts'; import { GREAT, type March } from './data.ts';
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Who carries the standard of each formation, and who does while the night is young. */
export const CHIEF: Record<March, string> = { noose: 'brute', tide: 'pall', flight: 'thur', rank: 'pall', cortege: 'thur' }, YOUNG = 100;
/** How long the dead reel when the one who led them falls. */
export const REEL = 1.2;
/** How much harder every blow lands at each toll. It climbs faster near the top, where you own the most. Fire you stand in (candles, cinders) only gets the even part: it is a push, not a blow. */
export const HARM = (tier: number, fire = false) => 1 + tier * .085 + (fire ? 0 : tier * tier * .026);
/** No single blow takes more than this share of your health, at any toll and any hour: the harder runs punish the second mistake, never the first. */
export const WORST = .7;
/** How much more the dead take, for the same reason. The Abbot only gets the even part: his fight is long enough. */
export const BULK = (tier: number, abbot = false) => 1 + tier * .11 + (abbot ? 0 : tier * tier * .021);
/** How the dead press harder at each toll: how many more may strike at once, near and from afar, and how much sooner each strikes again. */
export const PRESS = { near: .34, far: .3, soon: .045 };
/** The last toll: how much more the bell-bearers take. The Hearse runs them down at once. */
export const DEVOUT = 2;
/** Seconds the bones lie there before they stand up, how many may lie at once, and what is left of them. `crowd` is how many foes there may be before the ground keeps the rest. */
export const REST = { wait: 2.6, most: 9, hp: .6, crowd: 80, reach: 8 };
/** What fights by itself without your hand in it. What your blows call (lightning, spirits, frost) counts as yours. */
export const ITSELF: ReadonlySet<string> = new Set(['axe', 'moth', 'phoenix', 'halo', 'breath', 'hound', 'hunt', 'wheel', 'spark', 'fist', 'splinter', 'star', 'hands', 'under', 'behead']);
export interface Bones { x: number; z: number; id: string; weak: boolean; t: number }
/** The Restless: what your miracles kill gets up once more, unless a blow of your own finds its bones first. */
export class Restless {
  private S: Sim; list: Bones[] = []; /** For the measuring tools: how many lay down, were laid to rest, and stood up. */ fell = 0; laid = 0; rose = 0; constructor(S: Sim) { this.S = S; }
  died(e: En, src: string) {
    const S = this.S; if (!S.pays('restless') || !ITSELF.has(src) || e.risen || e.elite || e.bear || e.gift || e.band || e.gate || GREAT.has(e.f.id) || e.f.id === 'boss' || S.hush && !S.boss || this.list.length >= REST.most) return;
    this.fell++; const b: Bones = { x: e.x, z: e.z, id: e.f.id, weak: e.weak, t: 0 }; this.list.push(b); S.emit('unquiet', e.x, e.z);
  }
  /** A blow of your own over this ground. */
  lay(x: number, z: number, r: number, fx = x, fz = z, half = 9, aim = 0) {
    const S = this.S; if (!this.list.length) return; let n = 0; this.list = this.list.filter(b => { if (Math.hypot(b.x - x, b.z - z) > r + REST.reach || half < 9 && Math.hypot(b.x - fx, b.z - fz) > 16 && Math.abs(wrap(Math.atan2(b.x - fx, b.z - fz) - aim)) > half) return true; n++; S.emit('laid', b.x, b.z); return false; }); if (n) { this.laid += n; S.grace(n * .8); }
  }
  step(dt: number) {
    const S = this.S; if (S.hush && !S.boss) { this.list = []; return; } let up = false; for (const b of this.list) if ((b.t += dt) >= REST.wait) up = true; if (!up) return;
    this.list = this.list.filter(b => { if (b.t < REST.wait) return true; if (S.en.length > REST.crowd) return false; const e = S.spawn(b.id, '', true, [b.x, b.z]); e.a = Math.atan2(S.p.x - b.x, S.p.z - b.z); e.hp = e.max = e.max * REST.hp; e.weak = b.weak; e.risen = true; this.rose++; return false; });
  }
}
