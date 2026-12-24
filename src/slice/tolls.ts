// What the harder runs look like in play: the standard over a formation, and bones that get up again. Rules in src/sim/tolls.ts, art in tools/bake/slice/tolls.ts.
import { REST, type Bones } from '../sim/tolls.ts'; import type { En, Ev, Sim } from '../sim/sim.ts'; import type { View } from './view';
type Queue = import('./view').Queue; type RGB = [number, number, number];
const BONE = ['#ede2bb', '#cbb88a', '#9d8562', '#6a5644'], DUST = ['#6f7880', '#4e5663', '#343a48'], EMBER: RGB = [1.5, .62, .25], GOLD = ['#ffffff', '#fff0ae', '#eabd4f', '#bd842a'];
/** Seconds before the bones stand up: first the eyes light, then they gather. A fallen standard lies `LIE` seconds and then the ground takes it. */
export const WAKE = 1.15, STIR = .55; const LIE = 2.4, SINK = .8;
/** Whatever holds the others up has this outline: a bell-bearer of the Abbot, and whoever leads a formation. */
export const SIGN: RGB = [234 / 255, 189 / 255, 79 / 255];
/** Where on his back each one carries the pole: across and behind him. */
const BACK: Record<string, number> = { brute: 9, pall: 6, thur: 5 };
export class Rules {
  private v: View; private down: { x: number; z: number; t: number }[] = []; private told = false; /** What was named tonight. */ private met = new Set<string>(); constructor(v: View) { this.v = v; }
  reset() { this.down = []; this.told = false; this.met.clear(); }
  event(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e; switch (e.k) {
      case 'scatter': { /* it comes down, and what it held together falls apart */ this.down.push({ x, z, t: 0 }); v.light(x, z, 40, 230, [1.6, 1.25, .6], 1.4, .6); v.burst(x, z, 46, 22, GOLD, 120, 120, .8); v.kick(5, .06); break; }
      case 'laid': v.burst(x, z, 5, 5, BONE, 80, 190, .45); v.throwOut('grit', x, z, 5, Math.atan2(x - S.p.x, z - S.p.z), 80, 1); break;
      default: break;
    }
  }
  /** A rule gets its word on the first three nights you meet it, once a night, when it is in front of you. */
  private meet(id: string, x: number, z: number, s: string, sub: string, e?: En) { const v = this.v, X = v.sx(x), Y = v.sy(z); if (this.met.has(id) || X < 24 || X > v.R.W - 24 || Y < 56 || Y > v.R.H - 24) return; this.met.add(id); const n = v.known[id] ?? 0; if (n > 2) return; v.known[id] = n + 1; v.onKnown(); v.due.unshift({ s, sub, T: 3.4, c: ['#eabd4f', '#80501b'], e }); }
  step(dt: number, S: Sim) {
    const v = this.v; for (const q of this.down) { const was = q.t; q.t += dt; if (was < .46 && q.t >= .46) { v.kick(2); for (let i = 0; i < 5; i++) v.add('puff', q.x + 18 + i * 11, q.z + 2 - (i % 2) * 5); } } this.down = this.down.filter(q => q.t < LIE + SINK);
    for (const e of S.en) if (e.chief && e.chief.out < 0 && e.dead < 0 && e.st !== 'rise') this.meet('standard', e.x, e.z, 'THE STANDARD', 'Fell who carries it and the rest will scatter', e);
    for (const b of S.restless.list) { if (b.t > .3) this.meet('restless', b.x, b.z, 'THE RESTLESS', 'Strike the bones before they get up'); const left = REST.wait - b.t; if (left < STIR && left + dt >= STIR) { v.burst(b.x, b.z, 3, 5, DUST, 50, 190, .5); v.sound.stir(b.x, b.z); } }
    if (!this.told && S.hearse.ghost) { this.told = true; v.due.unshift({ s: 'IT RIDES FOR HIM', sub: 'Let it run down his bell-bearers', T: 3.6, c: ['#eabd4f', '#80501b'], e: S.hearse.ghost }); }
  }
  /** Did this one leave bones that will get up again? */
  whole(e: Ev, S: Sim) { return S.restless.list.some(b => b.t < .1 && b.x === e.x && b.z === e.z); }
  private bones(b: Bones, q: Queue) {
    const v = this.v, cloth = b.id === 'wraith' || b.id === 'priest', A = v.a.chars[cloth ? 'shroud' : 'heap'], x = v.sx(b.x), y = v.sy(b.z), left = REST.wait - b.t; if (x < -40 || x > v.R.W + 40 || y < -30 || y > v.R.H + 30) return;
    const i = left < STIR ? A.stir.f[0][Math.min(A.stir.n - 1, Math.floor((1 - left / STIR) * A.stir.n))] : left < WAKE ? A.wake.f[0][0] : A.lie.f[0][0], up = Math.round(Math.max(0, 1 - b.t / .16) * 10); v.shad(i, x, y); q.push([b.z - 2, () => v.spr(i, x, y - up, 0, y, 1, 0, left < WAKE ? 1.06 : .82, left < WAKE ? 1.03 : .8, left < WAKE ? 1 : .82)]);
  }
  /** The standard on the back of whoever leads. Drawn behind him, so his body stays whole. */
  over(e: En, q: Queue, x: number, y: number, up: number) {
    const w = e.chief; if (!w || w.out >= 0 || e.dead >= 0) return; const v = this.v, A = v.a.chars.standard.wave, side = Math.sin(e.a) > 0 ? -1 : 1, i = A.f[0][Math.floor(v.t * A.fps + e.id * 3) % A.n], X = x + side * (BACK[e.f.id] ?? 6), /* he carries it high enough to be seen over any crowd */ Y = y - 16, rise = e.st === 'rise' ? Math.round((1 - Math.min(1, e.t / e.T)) ** 2 * 86) : 0;
    if (rise) q.push([e.z - 1.5, () => v.settle(i, X, Y, rise, 0)]); else { v.shad(i, X, y - 4); q.push([e.z - 1.5, () => { v.line(i, X, Y - up, y, SIGN); v.spr(i, X, Y - up, 0, y, 1, 0, 1.75, 1.66, 1.5); }]); }
  }
  draw(S: Sim, q: Queue) {
    const v = this.v; for (const b of S.restless.list) this.bones(b, q);
    for (const d of this.down) { const A = v.a.chars.standard.fall, i = A.f[0][Math.min(A.n - 1, Math.floor(d.t * A.fps))], x = v.sx(d.x), y = v.sy(d.z), k = Math.max(0, (d.t - LIE) / SINK), l = 1.1 - .45 * Math.min(1, Math.max(0, (d.t - .5) / .6)); if (!k) v.shad(i, x, y); q.push([d.z - 1, () => v.settle(i, x, y, Math.round(k * k * v.a.frames[i][3]), 0, l)]); }
  }
  /** The eyes give a little light before the bones move. */
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) { let n = 0; for (const b of S.restless.list) { const left = REST.wait - b.t; if (left < WAKE && n++ < 4) put(b.x, b.z + 5, 8, 46, EMBER, .7 * (1 - left / WAKE)); } }
}
