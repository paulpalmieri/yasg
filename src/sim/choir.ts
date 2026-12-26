// The Crown of the Drowned Choir, the first Hallowed item: what Wrath becomes while you wear it.
//   It asks: how long can you keep them singing? Wrath lasts for as long as you feed it with your own hands, and it grows thirstier the longer it burns.
//   Everything you fed it stands round you as water. When Wrath ends, that water breaks over whoever is near.
// What fights by itself feeds it nothing, so it is never a Wrath that runs while you watch.
import { GREAT } from './data.ts'; import type { En, Sim } from './sim.ts';

export const CHOIR = {
  /** For this long it drinks as Wrath always did. From then on, that much faster every second. */ calm: 4, thirst: .08,
  /** Seconds a kill by your own hand gives, one of the throng, something great. It never holds more than a whole Wrath. */ kill: .75, weak: .36, great: 2.4,
  /** Seconds a strike gives that lands on somebody great, so that it can be fed in front of the Abbot too, and how often at most. */ blow: .4, every: .12,
  /** The wave at the end: how far and how hard with nothing in it, what each thing you fed it adds, and how many it can hold. */ r: 80, more: 3.6, d: 60, each: 20, most: 40, /** Units a second the wave runs. */ v: 420, push: 260,
} as const;
/** Done by you: your blade, your dash, Judgment, Wrath, and whatever only happens because one of them landed. */
const HAND: ReadonlySet<string> = new Set(['strike', 'cast', 'beam', 'dash', 'wrath', 'zap', 'burst', 'likeness', 'pilgrim', 'head', 'skull', 'fly', 'quake', 'glass', 'gavel', 'corner', 'stake', 'tally', 'cord', 'tongue', 'tide']);
export const great = (e: En) => !!e.elite || e.f.id === 'boss' || GREAT.has(e.f.id);
export interface Wave { x: number; z: number; t: number; R: number; d: number; n: number; hit: Set<En> }

export class Choir {
  /** Seconds this Wrath has lasted. */ held = 0; /** What you fed it: one for each foe, half for one of the throng. */ fed = 0; /** The wave that is running out. */ wave: Wave | null = null;
  /** The longest Wrath of the night, and foes the waves struck: how well it was worn. */ best = 0; broke = 0;
  private next = 0; private S: Sim; constructor(S: Sim) { this.S = S; }
  get on() { return this.S.kit.get('helm')?.id === 'g_choir'; }
  /** Seconds of Wrath that a second costs. */
  get thirst() { return this.on ? 1 + Math.max(0, this.held - CHOIR.calm) * CHOIR.thirst : 1; }
  /** How far the wave would run if Wrath ended now. */
  get reach() { return (CHOIR.r + CHOIR.more * Math.min(CHOIR.most, this.fed)) * this.S.area(); }
  begin() { this.held = this.fed = this.next = 0; }
  private feed(T: number, n: number) { const p = this.S.p, a = Math.floor(this.fed); p.wrath = Math.min(this.S.wrathT, p.wrath + T); this.fed += n; if (Math.floor(this.fed) > a) this.S.emit('fed', p.x, p.z, { n: this.fed }); }
  died(e: En, src: string) { if (this.on && this.S.p.wrath > 0 && HAND.has(src)) this.feed(great(e) ? CHOIR.great : e.weak ? CHOIR.weak : CHOIR.kill, great(e) ? 3 : e.weak ? .5 : 1); }
  struck(e: En, src: string) { if (this.on && src === 'strike' && this.S.p.wrath > 0 && e.dead < 0 && this.S.t >= this.next && great(e)) { this.next = this.S.t + CHOIR.every; this.feed(CHOIR.blow, .5); } }
  /** Wrath has just ended. */
  end() { if (!this.on) return; const S = this.S, p = S.p, n = Math.min(CHOIR.most, this.fed); this.wave = { x: p.x, z: p.z, t: 0, R: this.reach, d: CHOIR.d + CHOIR.each * n, n, hit: new Set() }; S.emit('tide', p.x, p.z, { r: this.wave.R, n }); }
  step(dt: number) {
    if (!this.on) return; const S = this.S, w = this.wave; if (S.p.wrath > 0) { this.held += dt; this.best = Math.max(this.best, this.held); }
    if (!w) return; w.t += dt; const r = Math.min(w.R, w.t * CHOIR.v);
    /* it strikes each of them once, on the step its crest reaches them */ for (const e of S.around(w.x, w.z, r)) if (!w.hit.has(e)) { w.hit.add(e); this.broke++; S.hurtFoe(e, w.d, 'tide', { stag: 3, push: CHOIR.push, fx: w.x, fz: w.z }); }
    if (r >= w.R) { S.wreck(w.x, w.z, w.R, w.x, w.z, 'heavy'); S.restless.lay(w.x, w.z, w.R); this.wave = null; }
  }
}
