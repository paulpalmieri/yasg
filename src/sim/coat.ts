// The Coat of Nails, the second Hallowed item: a blow you want.
//   It asks: can you stay whole for long enough, and which blow is worth taking then? Every third strike that lands drives a nail into the coat, and a blow that wounds you tears them all out again.
//   When it is full the next blow does nothing to you, and all the nails fly out: harder, the harder that blow would have been. An arrow wastes it, and the giant's hammer is what it was made for.
//   (Measured in pass 75: it is the swallowed blow that wins nights, not the nails. A coat that filled whatever happened won the average player 18 nights more in a hundred, and asked nothing.)
import type { En, Sim } from './sim.ts';

export const COAT = {
  /** Nails it holds. */ most: 12,
  /** How far they fly, how hard with nothing behind them, and what every point of the blow adds. */ r: 145, d: 100, each: 18, /** Whoever dealt the blow takes them that much harder, if they stand near enough to where it came from. */ back: 2, near: 46,
  /** Units a second they fly. */ v: 560, push: 260, stag: 5, /** Seconds nothing else can touch you. */ inv: .7,
} as const;
interface Volley { x: number; z: number; t: number; R: number; d: number; foe: En | null; hit: Set<En> }

export class Coat {
  /** Nails in it now. */ n = 0; volley: Volley | null = null;
  /** Blows it took tonight, what they would have cost you, and foes the nails struck. */ took = 0; spared = 0; struck = 0; /** Nails torn out of it. */ torn = 0;
  private S: Sim; constructor(S: Sim) { this.S = S; }
  get on() { return this.S.kit.get('mail')?.id === 'g_coat'; }
  get full() { return this.n >= COAT.most; }
  /** A third strike has landed. */
  drive() { if (!this.on || this.full) return; this.n++; this.S.emit('stud', this.S.p.x, this.S.p.z, { n: this.n, full: this.full }); }
  /** A blow has wounded you: they are torn out. */
  wounded() { if (!this.on || !this.n) return; const n = this.n; this.n = 0; this.torn += n; this.S.emit('shed', this.S.p.x, this.S.p.z, { n }); }
  /** A blow is about to wound you for `q`, from there. True if the coat takes it. */
  take(q: number, sx: number, sz: number): boolean {
    if (!this.on || !this.full || q <= 0) return false; const S = this.S, p = S.p, R = COAT.r * S.area(); this.n = 0; this.took++; this.spared += q; p.inv = Math.max(p.inv, COAT.inv);
    const foe = S.around(sx, sz, COAT.near).sort((a, b) => Math.hypot(a.x - sx, a.z - sz) - Math.hypot(b.x - sx, b.z - sz))[0] ?? null; this.volley = { x: p.x, z: p.z, t: 0, R, d: COAT.d + COAT.each * q, foe, hit: new Set() }; S.emit('bristle', p.x, p.z, { r: R, q, fx: sx, fz: sz }); return true;
  }
  step(dt: number) {
    const w = this.volley; if (!w) return; const S = this.S; w.t += dt; const r = Math.min(w.R, w.t * COAT.v);
    /* each of them once, as the nails reach them */ for (const e of S.around(w.x, w.z, r)) if (!w.hit.has(e)) { w.hit.add(e); this.struck++; S.hurtFoe(e, w.d * (e === w.foe ? COAT.back : 1), 'nails', { stag: COAT.stag, push: COAT.push, fx: w.x, fz: w.z }); }
    if (r >= w.R) { S.wreck(w.x, w.z, w.R, w.x, w.z, 'heavy'); S.restless.lay(w.x, w.z, w.R); this.volley = null; }
  }
}
