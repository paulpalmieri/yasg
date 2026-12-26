// A plain Judgment on the screen: a sword as tall as three men comes down, bites, stands and breaks. The rules are in src/sim/sim.ts (`judgment`), the picture in tools/bake/slice/fx.ts (`verdict`).
// What happens to the floor under it is `View.weigh`, which every class shares. The dark beat before a Judgment is here too, for all of them.
import { type Ev, type Sim } from '../sim/sim'; import type { Queue, View } from './view';
type RGB = [number, number, number];
/** Seconds the sword is in the air, how high it starts, and when its picture changes once it has landed. */
const FALL = .055, HIGH = 250, TURNS = [.034, .32, .42, .47, .54, .63];
/** How long the light goes down before a blow, and how fast it comes back after it. */
const DARK = { in: .1, out: .14 };
const PLAIN: RGB = [1, 1, 1], /** Paid for in blood. */ BLOOD: RGB = [1.7, .34, .36];
interface Fallen { x: number; z: number; t: number; paid: boolean }
export class Verdict {
  private v: View; constructor(v: View) { this.v = v; }
  /** The one on its way, seconds before it lands (below zero). */ private on: Fallen | null = null; private down: Fallen[] = [];
  /** How dark it is before the blow, 0 to 1. */ gloom = 0; private hush = 0;
  reset() { this.on = null; this.down = []; this.gloom = this.hush = 0; }
  /** A class with a Judgment of its own shows that instead. */
  private plain(S: Sim) { return !S.axe.on && !S.law.on && !S.grave.on && !S.silver.on && !S.book.on; }
  event(e: Ev, S: Sim) { if (e.k === 'cast' && this.plain(S)) this.on = { x: S.p.cx, z: S.p.cz, t: -S.castHit, paid: S.p.owed }; }
  land(x: number, z: number, r: number, paid: boolean) {
    /* the ones Rolling Thunder sends after it are lighter */ const first = !!this.on; this.on = null; this.down.push({ x, z, t: 0, paid });
    this.v.weigh(x, z, r, { hue: paid ? 'martyr' : 'storm', heavy: first ? 1 : .6 });
  }
  step(dt: number, S: Sim) {
    const p = S.p, left = S.castHit - p.at, waits = p.act === 'cast' && !p.hit;
    if (this.on) { /* a dash calls it off */ if (waits) this.on.t = -left; else this.on = null; }
    for (const q of this.down) { const was = q.t; q.t += dt; if (was < TURNS[2] && q.t >= TURNS[2]) this.shed(q); } this.down = this.down.filter(q => q.t < TURNS[5]);
    /* a nail is too quick for a dark beat */ this.hush = waits && !S.law.on && left < DARK.in ? 1 : 0;
    this.gloom = this.hush ? Math.min(1, this.gloom + dt / (DARK.in * .55)) : p.act === 'cast' && p.hit ? 0 : Math.max(0, this.gloom - dt / DARK.out);
  }
  /** It breaks under its own weight: splinters drop from every height of it. */
  private shed(q: Fallen) { const C = q.paid ? ['#ffd0c0', '#ef6a62', '#a81f33'] : ['#ffffff', '#a9c8ff', '#5b6fd0']; for (let i = 0; i < 7; i++) this.v.burst(q.x + (Math.random() - .5) * 18, q.z + 1, 12 + i * 15, 2, C, 34, 420, .55); }
  draw(S: Sim, q: Queue) {
    const v = this.v, F = v.a.fx.verdict.f[0], p = S.p;
    for (const e of this.on ? [this.on, ...this.down] : this.down) {
      const X = v.sx(e.x), Y = v.sy(e.z), c = e.paid ? BLOOD : PLAIN;
      /* your knight is never lost behind it */ const thin = e.z > p.z - 2 && e.z < p.z + 150 && Math.abs(e.x - p.x) < 24 ? .42 : 1;
      if (e.t < 0) {
        if (e.t < -FALL) continue; const up = Math.round(HIGH * (-e.t / FALL)), y = Y - up;
        q.push([e.z + 60, () => { this.trail(X, y - 150, 190, c, thin); v.spr(F[0], X, y, 0, Y, thin, 3, ...c); }]); continue;
      }
      const f = 1 + TURNS.findIndex(T => e.t < T), /* it quivers where it stuck */ quake = e.t < .2 && f > 1 ? Math.round(Math.cos((e.t - TURNS[0]) * 75) * 2.4 * (1 - e.t / .2)) : 0;
      (f > 1 ? v.hushed(q, 0, .5) : q).push([e.z + (f === 1 ? 40 : 1), () => { if (f === 1) this.trail(X, Y - 136, Math.round(150 * (1 - e.t / TURNS[0])) + 20, c, thin); v.spr(F[f], X + quake, Y, 0, Y, thin, 3, ...c); }]);
    }
  }
  /** The way it came, still bright in the air: a broad stroke and a thin one on each side, from `y` upwards. */
  private trail(X: number, y: number, h: number, c: RGB, a: number) {
    const v = this.v, L = c === BLOOD ? ['#ffd0c0', '#ef6a62', '#a81f33'] : ['#eaf3ff', '#a9c8ff', '#5b6fd0'];
    for (const [x, w, k, n] of [[-11, 22, .62, 1], [-5, 10, 1, 0], [-27, 3, .5, 2], [24, 3, .7, 2], [-19, 2, .8, 1], [18, 2, .42, 1]]) { const t = Math.round(h * k); v.rect(X + x, y - t, w, t, L[n], a); if (w > 6) v.rect(X + x + (w >> 2), y - t - 14, w >> 1, 14, L[n], a); }
  }
}
