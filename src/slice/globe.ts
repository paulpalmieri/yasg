// The globe of blood at the foot of the screen: how full it is, how the blood moves, and how it is drawn. The art is in `tools/bake/slice/globe.ts`.
import { GLASS, HOLD, SOUL, TOP } from './sizes.ts'; import type { View } from './view'; import type { Sim } from '../sim/sim';
/** How flat the surface looks: 0 is seen from the side, 1 from straight above. */
const FLAT_ = .32, RISE = Math.sqrt(1 - FLAT_ * FLAT_);
/** One pixel column of a globe `k` full: where the far edge of the surface is, where its near edge is, both from the top of the glass. A column the surface does not reach is full (0, 0) or missing. `lean` tips it, in pixels at the wall, `swell` is the height of the waves. */
export function pour(k: number, lean: number, swell: number, t: number): [number, number, number][] {
  const o: [number, number, number][] = []; if (k <= 0) return o; const h = (Math.min(1, k) * 2 - 1) * GLASS, rx = Math.sqrt(Math.max(0, GLASS * GLASS - h * h)), y = GLASS - h * RISE;
  for (let i = 0; i < GLASS * 2; i++) { const x = i + .5 - GLASS; if (Math.abs(x) >= rx) { if (h > 0) o.push([i, 0, 0]); continue; } const s = Math.sqrt(1 - (x / rx) ** 2) * rx * FLAT_, w = x / GLASS * lean + Math.sin(x * .2 + t * 2.6) * swell + Math.sin(x * .13 - t * 1.7) * swell * .6; o.push([i, Math.round(Math.max(0, y - s + w)), Math.round(Math.max(1, y + s + w))]); }
  return o;
}

/** What you just lost, in the moment before the last of it is gone. */
const EBB = ['#a8443a', '#d8745a', '#ffc39a'];
/** Below this share of your health the blood beats. */
const LOW = .3;
export class Globe {
  /** How far the blood leans, how fast it is tipping, how high its waves are, and what they come to rest at. */
  private lean = 0; private tip = 0; private swell = .5; private vx = 0; private vz = 0; private hp = 1; /** Health a moment ago, which drains away. */ lag = 1; private xp = 0; private t = 0; private up = 0; private lvl = 1; private beat = 0; private sip = 0;
  reset() { this.lean = this.tip = this.vx = this.vz = this.xp = this.up = this.sip = 0; this.swell = .5; this.hp = this.lag = 1; this.lvl = 1; }
  tick(dt: number, S: Sim) {
    const p = S.p, h = Math.max(0, p.hp / p.max), k = (r: number) => 1 - Math.exp(-dt * r); this.t += dt; this.up = Math.max(0, this.up - dt); this.sip = Math.max(0, this.sip - dt); if (p.lvl > this.lvl) this.up = .5; this.lvl = p.lvl;
    // a blow makes waves and leaves a pale layer that drains. What you win back rises more gently
    if (h < this.hp - .004) this.swell = Math.max(this.swell, Math.min(3.4, 1.2 + (this.hp - h) * 9)); else if (h > this.hp + .03) this.swell = Math.max(this.swell, 1.3); this.hp += (h - this.hp) * k(h < this.hp ? 40 : 9); this.lag = h > this.lag ? this.hp : Math.max(h, this.lag + (h - this.lag) * k(3) - dt * .07); this.swell += (.5 - this.swell) * k(2.2);
    // it is a liquid: it stays behind when you set off and runs ahead when you stop
    if (dt > 0) { const n = Math.min(3, Math.ceil(dt / .012)), q = dt / n, dx = Math.max(-520, Math.min(520, p.vx - this.vx)), dz = Math.abs(p.vz - this.vz); this.vx = p.vx; this.vz = p.vz; this.tip += dx * .125; /* up and down only makes waves */ if (dz > 60) this.swell = Math.max(this.swell, Math.min(2.2, .5 + dz * .004)); for (let i = 0; i < n; i++) { this.tip += (-this.lean * 95 - this.tip * 5.5) * q; this.lean = Math.max(-7, Math.min(7, this.lean + this.tip * q)); } }
    this.xp += (p.xp / p.need - this.xp) * k(p.xp / p.need < this.xp ? 7 : 12); const low = h < LOW && p.act !== 'dead'; this.beat = low ? (this.beat + dt / (.62 + h * 1.6)) % 1 : 0;
  }
  private pourIn(v: View, x: number, y: number, m: string, k: number, sunk = false, T = TOP[m]) {
    const f = v.a.frames[v.a.fx['globe_' + m].f[0][0]]; for (const [i, a, b] of pour(k, this.lean, this.swell, this.t)) { const e = Math.round(Math.sqrt(GLASS * GLASS - (i + .5 - GLASS) ** 2)), t0 = GLASS - e, b0 = GLASS + e, near = Math.min(b0, Math.max(t0, b)), far = Math.max(t0, Math.min(near, a)); if (b0 > near) v.R.push(x + i, y + near, 1, b0 - near, f[0] + i, f[1] + near, 1, 1, 1, 1, 0, 0, y); if (b <= 0 || near <= t0) continue; if (sunk) { v.rect(x + i, y + near - 1, 1, 1, T[2]); continue; } if (near - far > 2) v.rect(x + i, y + far + 1, 1, near - far - 2, T[1]); if (near - far > 1) v.rect(x + i, y + far, 1, 1, T[0]); v.rect(x + i, y + near - 1, 1, 1, T[2]); }
  }
  /** `x`,`y` is the corner of the iron. */
  draw(v: View, S: Sim, x: number, y: number) {
    const p = S.p, put = (n: string, X: number, Y: number) => v.spr(v.a.fx[n].f[0][0], X, Y), gx = x + HOLD.x - GLASS, gy = y + HOLD.y - GLASS, ward = Math.min(.5, p.ward / p.max), full = Math.min(1, this.hp + ward), lag = this.lag > this.hp + .012, b = this.beat, thud = b > 0 && b < .13 || b > .24 && b < .36; /* close to death the whole glass lights up with each beat */ v.spr(v.a.fx.globe_hollow.f[0][0], gx, gy, 0, gy, 1, 0, thud ? 4.2 : 1, thud ? 1.1 : 1, thud ? 1.3 : 1);
    if (lag) this.pourIn(v, gx, gy, 'pale', Math.min(1, this.lag + ward), false, this.lag - this.hp < .06 ? EBB : undefined); if (ward > 0) this.pourIn(v, gx, gy, 'ward', full, lag); this.pourIn(v, gx, gy, thud ? 'beat' : 'blood', full - ward, lag || ward > 0); put('globe_shine', gx, gy); put('globe_hold', x, y);
    const n = Math.round(Math.min(1, this.xp) * SOUL.n); if (this.up > .22) put('globe_risen', x, y); else if (n > 0) put('globe_soul_' + n, x, y); put('globe_claws', x, y); v.text(String(p.lvl), x + HOLD.x + .5, y + Math.round(HOLD.stud) - 4, this.up > 0 ? '#ffffff' : '#ece9d8', 1);
  }
}
