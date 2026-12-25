// The globe of blood at the foot of the screen: how full it is, how the blood moves, and how it is drawn. The art is in `tools/bake/slice/globe.ts`.
import { GLASS, SOUL, TOP, type Trim } from './sizes.ts'; import type { View } from './view'; import type { Sim } from '../sim/sim';
/** How flat the surface looks: 0 is seen from the side, 1 from straight above. */
const FLAT_ = .32, RISE = Math.sqrt(1 - FLAT_ * FLAT_);
/** One pixel column of a globe `k` full: where the far edge of the surface is, where its near edge is, both from the top of the glass. A column the surface does not reach is full (0, 0) or missing. `lean` tips it, in pixels at the wall, `swell` is the height of the waves, both on a globe of 24. `G` is the radius it is drawn in. */
export function pour(k: number, lean: number, swell: number, t: number, G = GLASS): [number, number, number][] {
  const o: [number, number, number][] = []; if (k <= 0) return o; const u = G / GLASS, h = (Math.min(1, k) * 2 - 1) * G, rx = Math.sqrt(Math.max(0, G * G - h * h)), y = G - h * RISE;
  for (let i = 0; i < G * 2; i++) { const x = i + .5 - G; if (Math.abs(x) >= rx) { if (h > 0) o.push([i, 0, 0]); continue; } const s = Math.sqrt(1 - (x / rx) ** 2) * rx * FLAT_, X = x / u, w = (x / G * lean + Math.sin(X * .2 + t * 2.6) * swell + Math.sin(X * .13 - t * 1.7) * swell * .6) * u; o.push([i, Math.round(Math.max(0, y - s + w)), Math.round(Math.max(1, y + s + w))]); }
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
  private pourIn(v: View, D: Trim, x: number, y: number, m: string, k: number, sunk = false, T = TOP[m]) {
    const G = D.glass, two = D.u > 1.5 ? 2 : 1, f = v.a.frames[v.a.fx[`globe_${m}_${D.id}`].f[0][0]]; for (const [i, a, b] of pour(k, this.lean, this.swell, this.t, G)) { const e = Math.round(Math.sqrt(G * G - (i + .5 - G) ** 2)), t0 = G - e, b0 = G + e, near = Math.min(b0, Math.max(t0, b)), far = Math.max(t0, Math.min(near, a)); if (b0 > near) v.R.push(x + i, y + near, 1, b0 - near, f[0] + i, f[1] + near, 1, 1, 1, 1, 0, 0, y); if (b <= 0 || near <= t0) continue; const lip = Math.min(two, near - t0); if (sunk) { v.rect(x + i, y + near - lip, 1, lip, T[2]); continue; } if (near - far > lip + 1) v.rect(x + i, y + far + 1, 1, near - far - 1 - lip, T[1]); if (near - far > 1) v.rect(x + i, y + far, 1, 1, T[0]); v.rect(x + i, y + near - lip, 1, lip, T[2]); }
  }
  /** `x`,`y` is the corner of the iron, in finer pixels. */
  draw(v: View, S: Sim, D: Trim, x: number, y: number) {
    const p = S.p, H = D.hold, put = (n: string, X: number, Y: number) => v.spr(v.a.fx[n].f[0][0], X, Y), id = '_' + D.id, gx = x + H.x - D.glass, gy = y + H.y - D.glass, ward = Math.min(.5, p.ward / p.max), full = Math.min(1, this.hp + ward), lag = this.lag > this.hp + .012, b = this.beat, thud = b > 0 && b < .13 || b > .24 && b < .36; /* close to death the whole glass lights up with each beat */ v.spr(v.a.fx['globe_hollow' + id].f[0][0], gx, gy, 0, gy, 1, 0, thud ? 4.2 : 1, thud ? 1.1 : 1, thud ? 1.3 : 1);
    if (lag) this.pourIn(v, D, gx, gy, 'pale', Math.min(1, this.lag + ward), false, this.lag - this.hp < .06 ? EBB : undefined); if (ward > 0) this.pourIn(v, D, gx, gy, 'ward', full, lag); this.pourIn(v, D, gx, gy, thud ? 'beat' : 'blood', full - ward, lag || ward > 0); put('globe_shine' + id, gx, gy); put('globe_hold' + id, x, y);
    const n = Math.round(Math.min(1, this.xp) * SOUL.n); if (this.up > .22) put('globe_risen' + id, x, y); else for (let i = 0; i < n; i++) put(`globe_${i === n - 1 ? 'tip' : 'soul'}${id}_${i}`, x, y); put('globe_claws' + id, x, y); const c = this.up > 0 ? [1, 1, 1] : [.93, .91, .85]; const L = String(p.lvl), X = x + H.x + .5, Y = y + Math.round(H.stud); if (D.id === 'a') v.big(L, X, Y - 10, 1, c[0], c[1], c[2]); else if (D.id === 'b') v.name(L, X, Y - 5, this.up > 0 ? '#ffffff' : '#ece9d8', 1); else v.text(L, X, Y - 4, '#ece9d8', 1);
  }
}
