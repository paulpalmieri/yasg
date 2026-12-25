// The Coat of Nails on the screen: the nails that stand out round you as it fills, and the volley when a blow finds it full. The rules are in src/sim/coat.ts, the nails in tools/bake/slice/coat.ts.
// Plain iron with a warm streak behind it: not gold like the Inquisitor's nails of light, and never red.
import { type Ev, type Sim, TAU } from '../sim/sim'; import { COAT } from '../sim/coat'; import type { Queue, View } from './view'; import type { Put } from './miracles';
type RGB = [number, number, number];
const SPARK = ['#ffffff', '#ffe6c0', '#d6a444', '#80501b'], SUN: RGB = [1.6, 1.25, .8];
/** How many fly, and how long they stand in the ground. */ const FLY = 24, STAND = .55;
/** The order in which the places round you fill: no side is left bare for long. */ const SEAT = [3, 8, 1, 6, 10, 4, 0, 7, 2, 9, 5, 11];
/** Nails torn out of the coat: they hop off, fall and sink. */ interface Shed { x: number; z: number; t: number; n: number }
const HOP = .34, LIE = .6;
interface Burst { x: number; z: number; t: number; R: number; hard: number; jag: number[] }
export class Smith {
  private v: View; constructor(v: View) { this.v = v; }
  /** Since the last nail went in, and since the coat was full. */ private last = 9; private ready = 9; private out: Burst[] = []; private shed: Shed[] = [];
  reset() { this.last = this.ready = 9; this.out = []; this.shed = []; }
  event(e: Ev, S: Sim) {
    const v = this.v; if (e.k === 'stud') { this.last = 0; const a = (SEAT[e.n - 1] + .5) / COAT.most * TAU; v.spray(e.x + Math.sin(a) * 12, e.z + Math.cos(a) * 12, 15, a, .5, 3, 70, SPARK); if (e.full) { this.ready = 0; v.light(e.x, e.z, 24, 80, SUN, .9, .2); v.spray(e.x, e.z, 16, 0, 3.1, 8, 90, SPARK); } }
    if (e.k === 'shed') { this.shed.push({ x: e.x, z: e.z, t: 0, n: e.n }); v.spray(e.x, e.z, 15, 0, 3.1, 3 + e.n, 110, SPARK); }
    if (e.k === 'bristle') { const hard = Math.min(1, e.q / 50); this.out.push({ x: e.x, z: e.z, t: 0, R: e.r, hard, jag: Array.from({ length: FLY }, () => .84 + Math.random() * .16) }); /* sparks where the blow met the iron */ const a = Math.atan2(e.fx - e.x, e.fz - e.z); v.spray(e.x + Math.sin(a) * 10, e.z + Math.cos(a) * 10, 18, a, .9, 10 + Math.round(hard * 12), 230, SPARK); v.light(e.x, e.z, 26, 150 + hard * 90, SUN, 1.3 + hard * .6, .35); v.kick(4 + hard * 5, .05 + hard * .05); } void S;
  }
  step(dt: number, S: Sim) { this.last += dt; this.ready += dt; for (const b of this.out) b.t += dt; this.out = this.out.filter(b => b.t < b.R / COAT.v + STAND); for (const o of this.shed) o.t += dt; this.shed = this.shed.filter(o => o.t < HOP + LIE); void S; }
  ground(put: Put) { for (const b of this.out) { const r = Math.min(b.R, 8 + b.t * COAT.v), k = Math.max(0, 1 - b.t / (b.R / COAT.v + .12)); if (k > 0) { put(b.x, b.z, 0, 3, r, 0, 1, 0, [1, .9, .75], .9 * k); if (r > 34) put(b.x, b.z, 0, 3, r - 18, 0, 1, 0, [.84, .64, .27], .6 * k); } } }
  draw(S: Sim, q: Queue) {
    const v = this.v, p = S.p, A = v.a.fx; for (const b of this.out) if (b.t < .13) { const X = v.sx(b.x), Y = v.sy(b.z) - 18, I = A.clang.f[0][Math.floor(b.t / .045)]; /* behind you: you stand black and whole in front of it */ q.push([b.z - 1, () => v.spr(I, X, Y, 0, v.sy(b.z), 1, 3)]); } for (const b of this.out) for (let i = 0; i < FLY; i++) {
      const a = i / FLY * TAU, R = b.R * b.jag[i], r = Math.min(R, 8 + b.t * COAT.v), over = b.t - (R - 8) / COAT.v, f = b.t < .05 ? 0 : over < 0 ? 1 : over < STAND * .75 ? 2 : 3, x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r, X = v.sx(x), Y = v.sy(z) - (over < 0 ? Math.round(14 * (1 - r / R)) + 2 : 0), I = A.dart.f[i][f]; q.push([z, () => v.spr(I, X, Y, 0, v.sy(z), 1, over < 0 ? 3 : 0)]);
    }
    for (const o of this.shed) for (let i = 0; i < o.n; i++) { const d = SEAT[i], a = (d + .5) / COAT.most * TAU, k = Math.min(1, o.t / HOP), r = 14 + (20 + i * 7 % 17) * k, x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r, X = v.sx(x), Y = v.sy(z), up = Math.round(15 * (1 - k * k) + 16 * Math.sin(Math.PI * k)); q.push([z, () => k < 1 ? v.spr(A.stud.f[(d + Math.floor(k * 6)) % COAT.most][k < .3 ? 0 : 2], X, Y - up, 0, Y, 1, 3) : v.spr(A.dart.f[(d * 2) % FLY][o.t < HOP + LIE * .7 ? 2 : 3], X, Y, 0, Y, 1, 3)]); }
    if (!S.coat.on || p.act === 'dead' || !S.coat.n) return; const x = v.sx(p.x), y = v.sy(p.z) - 15; for (let i = 0; i < S.coat.n; i++) { const d = SEAT[i], a = (d + .5) / COAT.most * TAU, c = Math.cos(a), fresh = i === S.coat.n - 1 && this.last < .07, I = A.stud.f[d][fresh || S.coat.full && this.ready < .08 ? 0 : S.coat.full ? 2 : 1], X = x + Math.round(Math.sin(a) * 15), Y = y + Math.round(c * 9.5); q.push([p.z + (c < -.1 ? -.4 : .4), () => v.spr(I, X, Y, 0, v.sy(p.z), 1, 3)]); }
  }
}
