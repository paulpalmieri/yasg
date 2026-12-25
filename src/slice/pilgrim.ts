// The likeness the Pilgrim's Last Steps leave behind: you, made of the dust of the road. The rules are in src/sim/pilgrim.ts, the crossing cuts in tools/bake/slice/pilgrim.ts.
// The Second Headsman and the Blood Mirror are shadows that flash up beside you. This one is pale and stays, so it is lit from above and stands still; you alone have colour.
import { type Ev, type Sim, TAU } from '../sim/sim'; import type { Queue, View } from './view';
type RGB = [number, number, number];
const DUST = ['#fff0d0', '#d9ccb2', '#a89a84', '#6f6355'], EDGE: RGB = [.1, .085, .085], CUT: RGB = [1.25, 1.02, .72], GLOW: RGB = [1.3, 1, .66];
/** How long he takes to stand up out of the dust, and to fall back into it. */ const RISE = .16, FALL = .3; /** In his last seconds the wind takes him, from the top down. */ const WANE = 1.6, TALL = 44;
interface Lost { x: number; z: number; a: number; t: number }
const turn = (a: number, n: number) => ((Math.round(a / (TAU / n)) % n) + n) % n;
export class Wayfarer {
  private v: View; constructor(v: View) { this.v = v; }
  private lost: Lost[] = []; private crossed: { x: number; z: number; t: number; big: number }[] = []; private last: { x: number; z: number; a: number; act: 'atk1' | 'atk2' | 'atk3'; long: boolean; t: number } | null = null; /** His blade cuts the air in ash, so that only yours burns. */ private arcs: { x: number; z: number; d: number; n: string; t: number }[] = []; private seen: { x: number; z: number; a: number } | null = null;
  reset() { this.lost = []; this.crossed = []; this.arcs = []; this.last = this.seen = null; }
  private crumble(x: number, z: number, a: number) { this.lost.push({ x, z, a, t: 0 }); this.v.bits.push(...Array.from({ length: 14 }, () => ({ x: x + (Math.random() - .5) * 16, z: z + 1, h: 6 + Math.random() * 30, vx: (Math.random() - .5) * 34, vz: (Math.random() - .5) * 16, vh: 8 + Math.random() * 20, l: 0, L: .4 + Math.random() * .3, c: DUST, s: Math.random() < .5 ? 2 : 1, g: 220, b: true }))); }
  event(e: Ev) {
    const v = this.v, { x, z } = e; switch (e.k) {
      case 'left': if (this.seen) this.crumble(this.seen.x, this.seen.z, this.seen.a); this.last = null; v.add('puff', x, z + 2); break;
      case 'gone': if (this.seen) this.crumble(x, z, this.seen.a); this.last = null; break;
      case 'mimed': { const third = e.act === 'atk3', long = e.far > 0; this.last = { x, z, a: e.a, act: e.act, long, t: 0 }; if (!long) this.arcs.push({ x, z, d: turn(e.a, 8), n: third ? 'cleave' : e.act === 'atk1' ? 'slash' : 'back', t: 0 }); v.spray(x + Math.sin(e.a) * 22, z + Math.cos(e.a) * 22, 15, e.a, .7, third ? 9 : 5, 150, DUST); if (third) v.kick(2); break; }
      case 'between': if (this.crossed.length < 6) { this.crossed.push({ x, z, t: 0, big: +!!e.big }); v.light(x, z, 20, 70, GLOW, .9, .16); } v.spray(x, z, 18, e.a, 3.1, 4, 170, DUST); break;
    }
  }
  step(dt: number, S: Sim) {
    for (const o of this.lost) o.t += dt; this.lost = this.lost.filter(o => o.t < FALL); for (const o of this.crossed) o.t += dt; this.crossed = this.crossed.filter(o => o.t < .19); for (const o of this.arcs) o.t += dt; this.arcs = this.arcs.filter(o => o.t < .24); if (this.last) this.last.t += dt;
    const L = S.pilgrim.at; this.seen = L ? { x: L.x, z: L.z, a: L.a } : null;
    if (L && Math.random() < dt * 5) this.v.bits.push({ x: L.x + (Math.random() - .5) * 12, z: L.z + 1, h: 8 + Math.random() * 24, vx: 8, vz: 0, vh: 4, l: 0, L: .5, c: DUST.slice(1), s: 1, g: 60, b: true });
  }
  draw(S: Sim, q: Queue) {
    const v = this.v, A = v.a.chars.blade, F = v.a.fx; 
    /** He has every fold you have, in ash. `up`: how much of him stands. */
    const him = (n: string, d: number, k: number, x: number, z: number, up: number, bright: boolean) => { const P = A[n], i = P.f[d][Math.max(0, Math.min(P.n - 1, Math.floor(k * P.n)))], X = v.sx(x), Y = v.sy(z); q.push([z - .3, () => { if (up <= 0) return; if (up >= 1) v.line(i, X, Y, Y, bright ? CUT : EDGE); v.spr(i, X, Y, bright ? .3 : 0, Y, 1, 5, 1, 1, 1, 0, 0, 0, up < 1 ? Math.max(1, Math.round(TALL * up)) : 0); }]); };
    for (const o of this.lost) him('idle', turn(o.a, 8), 0, o.x, o.z, .96 * (1 - (o.t / FALL)), false); const L = S.pilgrim.at; if (L) { const left = Math.min(1, L.t / RISE, .3 + .7 * (L.T - L.t) / WANE), l = this.last, d = turn(L.a, 8); if (l) { const c = S.atk(l.act), n = l.act === 'atk3' && S.arm === 'g_even' ? 'lunge' : l.act === 'atk3' && S.arm === 'g_hush' ? 'fell' : l.act, k = c.hit / c.T + l.t / (c.T * .9); if (k < 1) him(n, d, k, L.x, L.z, left, l.t < .06); else { this.last = null; him('idle', d, (v.t * .9) % 1, L.x, L.z, left, false); } } else him('idle', d, (v.t * .9) % 1, L.x, L.z, left, false); }
    for (const o of this.arcs) { const E = F[o.n], X = v.sx(o.x), Y = v.sy(o.z), i = E.f[o.d % E.f.length][Math.min(E.n - 1, Math.floor((.12 + .88 * o.t / .24) * E.n))]; q.push([o.z + 1, () => v.spr(i, X, Y, 0, Y, 1, 5, 1.25, 1.2, 1.1)]); }
    for (const o of this.crossed) { const X = v.sx(o.x), Y = v.sy(o.z), i = F.between.f[o.big][Math.min(2, Math.floor(o.t / .06))]; q.push([o.z + 8, () => v.spr(i, X, Y - (o.big ? 24 : 17), 0, Y, 1, 3)]); }
  }
}
