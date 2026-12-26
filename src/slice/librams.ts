// The three Librams on the screen: the turning pillar, the five swords in a row, the lily that opens round you. The rules are in src/sim/librams.ts, the pictures in tools/bake/slice/librams.ts.
// Judgment keeps its own light: pale blue, gold for whoever walks a path, red when it was paid for in blood. But never red on the floor: that is where it hurts you.
import { type Ev, type Sim, TAU } from '../sim/sim'; import { BOOK } from '../sim/librams'; import { GOLD } from './inquisitor'; import type { View } from './view'; import type { Put } from './miracles';
type Queue = import('./view').Queue; type RGB = [number, number, number]; type Hue = 'storm' | 'gold' | 'martyr';
/** From the heart of the light to its edge. */ const RAMP: Record<Hue, string[]> = { storm: ['#ffffff', '#eaf3ff', '#a9c8ff', '#5b6fd0', '#2c2560'], gold: ['#fffdf2', '#fff0ae', '#eabd4f', '#bd842a', '#5c3312'], martyr: ['#ffffff', '#ffd0c0', '#ef6a62', '#a81f33', '#3d0a14'] };
const GLOW: Record<Hue, RGB> = { storm: [.62, .9, 1.9], gold: [1.7, 1.12, .5], martyr: [1.35, .62, .58] }, /** The same pictures, seen through blood. */ RED: RGB = [1.7, .34, .36];
/** How high the pillar rises, and how many edges it has. */ const HIGH = 176, FLUTES = 11, STANDS = .4, LILY = .56;
/** Seconds each of them is seen on its way down, and from how high. */ const FALL = .05, SKY = 210;
interface Edict { x: number; z: number; t: number; v: number; hue: Hue } interface Lily { x: number; z: number; t: number; r: number; hue: Hue } interface Gone { x: number; z: number; t: number; r: number; hue: Hue; turn: number }
export class Scribe {
  private v: View; constructor(v: View) { this.v = v; }
  private row: Edict[] = []; private lilies: Lily[] = []; private gone: Gone[] = []; private turn = 0; private wake = 0; private at: [number, number] = [0, 0];
  reset() { this.row = []; this.lilies = []; this.gone = []; this.turn = this.wake = 0; }
  private hue(S: Sim, paid?: boolean): Hue { return paid ? 'martyr' : S.law.on ? 'gold' : 'storm'; }
  event(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e; switch (e.k) {
      case 'pillar': { const h = this.hue(S, e.paid); if (e.x0 !== undefined) this.gone.push({ x: e.x0, z: e.z0, t: 0, r: e.r, hue: h, turn: this.turn }); v.weigh(x, z, e.r * 1.15, { hue: h, heavy: .95 }); v.blast(x, z, e.r, this.hue(S), 'g'); break; }
      case 'pillarout': { const h = this.hue(S, e.paid); this.gone.push({ x, z, t: 0, r: e.r, hue: h, turn: this.turn }); for (let i = 0; i < 9; i++) v.burst(x + (Math.random() - .5) * e.r, z + (Math.random() - .5) * e.r * .6, 10 + Math.random() * 90, 1, RAMP[h], 22, -70, .7); break; }
      case 'sword': { const h = this.hue(S, e.paid); this.row.push({ x, z, t: 0, v: (e.n * 2 + 1) % 3, hue: h }); /* five strokes of a hammer, the one you aimed hardest */ v.weigh(x, z, e.r, { hue: h, heavy: e.mark ? .72 : .3 }); this.crack(x, z, h); v.spray(x, z, 3, 0, 3.1, 5, 170, RAMP[h]); break; }
      case 'mercy': { const h = this.hue(S, e.paid); this.lilies.push({ x, z, t: 0, r: e.r, hue: h }); /* the floor gives way round you, not under you: what is heavy here is the light pushing outward */ v.weigh(x, z, e.r * .8, { hue: h, heavy: .85, n: e.foes.length }); v.blast(x, z, e.r, this.hue(S), 'g'); if (e.n > 0) for (const id of e.foes.slice(0, 8)) { const f = S.en.find(q => q.id === id); if (f) this.home(f.x, f.z, x, z); } break; }
    }
  }
  private crack(x: number, z: number, h: Hue) { const v = this.v; v.add('crack', x, z, 0, 0, 'g'); v.fx[v.fx.length - 1].c = h === 'storm' ? [.5, .95, 2.7] : h === 'gold' ? [1.5, 1.05, .45] : [1.2, .45, .7]; }
  /** What Mercy gives comes back to you from whoever it touched. */
  private home(x0: number, z0: number, x1: number, z1: number) { const v = this.v, a = Math.atan2(x1 - x0, z1 - z0), l = Math.hypot(x1 - x0, z1 - z0); for (let i = 0; i < 4; i++) { const u = i / 5; v.spray(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u, 16 + i * 3, a, .1, 1, 60 + l * 1.6, GOLD); } }
  /** Where they are about to land, and in how many seconds. */
  private coming(S: Sim): [number, number, number][] {
    const B = S.book, p = S.p, L: [number, number, number][] = B.falls.map(f => [f.x, f.z, f.wait]); if (!B.on || B.mercy || p.act !== 'cast' || p.hit) return L;
    B.plan(p.cx, p.cz).forEach(([x, z], i) => L.push([x, z, S.castHit - p.at + (B.swords ? i * BOOK.swords.gap : 0)])); return L;
  }
  step(dt: number, S: Sim) {
    for (const L of [this.row, this.lilies, this.gone]) for (const q of L) q.t += dt; this.row = this.row.filter(q => q.t < STANDS + .16); this.lilies = this.lilies.filter(q => q.t < LILY); this.gone = this.gone.filter(q => q.t < .2); this.turn += dt * 1.5;
    /* the petals come down flat, and the dust runs out from under them */ for (const l of this.lilies) if (l.t >= .15 && l.t - dt < .15) { this.v.jolt(3); for (let i = 0; i < 12; i++) { const a = (i + Math.random() * .5) / 12 * TAU; this.v.add('puff', l.x + Math.sin(a) * l.r * .95, l.z + Math.cos(a) * l.r * .95, 1); } }
    const b = S.book.beam; if (!b) { this.wake = 0; return; } const h = this.hue(S, b.paid); this.wake -= dt; if (this.wake > 0) return; this.wake = .035; /* where it is dragged it grinds the floor */ if (Math.hypot(b.x - this.at[0], b.z - this.at[1]) > 1.5 && b.t > .1) { const g = Math.atan2(this.at[0] - b.x, this.at[1] - b.z) + (Math.random() - .5) * 1.6; this.v.throwOut('grit', b.x + Math.sin(g) * b.r * .6, b.z + Math.cos(g) * b.r * .6, 2, g, 70, 1); if (Math.random() < .3) this.v.add('puff', b.x + Math.sin(g) * b.r * .8, b.z + Math.cos(g) * b.r * .8, 0, 0, 'g'); } this.at = [b.x, b.z]; const a = Math.random() * TAU; this.v.burst(b.x + Math.sin(a) * b.r * .8, b.z + Math.cos(a) * b.r * .8, 3, 1, RAMP[h].slice(0, 4), 26, -120, .6);
  }
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) { const b = S.book.beam; if (b) put(b.x, b.z + 6, 34, 130 + b.r * 1.6, GLOW[this.hue(S, b.paid)], 1.15 * Math.min(1, b.t / .1)); }
  ground(S: Sim, put: Put) { const b = S.book.beam; if (b) put(b.x, b.z, 0, 3, b.r, 0, 1, 0, this.rgb(RAMP[this.hue(S)][2]), .85); }
  private rgb(c: string): RGB { return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) as RGB; }
  draw(S: Sim, q: Queue) {
    const v = this.v, p = S.p, A = v.a.fx, b = S.book.beam; /** Your knight is never lost behind light. */ const thin = (x: number, z: number, w: number) => (z > p.z - 2 && z < p.z + 62 && Math.abs(x - p.x) < w ? .5 : 1);
    const h = this.hue(S, p.act === 'cast' && p.owed); for (const [x, z, left] of this.coming(S)) if (left > 0 && left <= FALL) {
      const X = v.sx(x), Y = v.sy(z), up = Math.round(left / FALL * SKY), c = h === 'martyr' ? RED : [1, 1, 1]; if (S.book.swords) { const I = A.edict.f[h === 'gold' ? 4 : 1][0]; q.push([z + 40, () => { v.rect(X - 3, Y - up - 190, 6, 110, RAMP[h][2], .8); v.spr(I, X, Y - up + 34, 0, Y, 1, 3, c[0], c[1], c[2]); }]); }
      else { /* the whole column comes down */ const w = Math.round(S.castR * BOOK.pillar.wide * .62); q.push([z + 40, () => this.solid(X, Y - up, w, h, 1)]); }
    }
    for (const e of this.row) { const f = e.t < .07 ? 1 : e.t < .24 ? 2 : e.t < STANDS ? 3 : e.t < STANDS + .08 ? 4 : 5, I = A.edict.f[(e.hue === 'gold' ? 3 : 0) + e.v][f], X = v.sx(e.x), Y = v.sy(e.z), c = e.hue === 'martyr' ? RED : [1, 1, 1], a = thin(e.x, e.z, 22); q.push([e.z, () => v.spr(I, X, Y, 0, Y, a, 3, c[0], c[1], c[2])]); }
    for (const l of this.lilies) {
      const f = l.t < .035 ? 0 : l.t < .08 ? 1 : l.t < .14 ? 2 : l.t < .3 ? 3 : l.t < .4 ? 4 : 5, k = Math.min(1, l.t / .16), out = l.r * (.12 + (.56 - .12) * (1 - (1 - k) ** 2)), n = l.r > 84 ? 24 : 12, sides = A.petal.f.length / 2, c = l.hue === 'martyr' ? RED : [1, 1, 1];
      for (let i = 0; i < n; i++) { const a = i / n * TAU, X0 = l.x + Math.sin(a) * out, Z0 = l.z + Math.cos(a) * out, I = A.petal.f[(l.hue === 'gold' ? sides : 0) + Math.round(i * sides / n) % sides][f], X = v.sx(X0), Y = v.sy(Z0), front = Math.cos(a) > .3 && f < 2 ? .45 : 1; q.push([Z0, () => v.spr(I, X, Y, 0, Y, front, 3, c[0], c[1], c[2])]); }
    }
    if (b) { /* it stands there at its full width at once, swells with the blow and settles */ const k = b.t < .05 ? 1.22 : b.t < .1 ? 1.12 : b.t < .15 ? .96 : 1, end = b.left < .12 ? .8 : 1, h = this.hue(S, b.paid), X = v.sx(b.x), Y = v.sy(b.z), see = thin(b.x, b.z, b.r * .6 + 8);
      /* solid when it lands. Then its heart thins, and you see who burns in it */ if (b.t < .22) { const u = b.t < .06 ? 1 : 1 - (b.t - .06) / .16; v.hushed(q, 0, .7).push([b.z + 40, () => this.solid(X, Y + Math.round(b.r * .2), Math.max(2, Math.round(b.r * .68 * u * u)), h, see * (b.t < .06 ? 1 : .85))]); }
      this.shaft(b.x, b.z, b.r, k * end, this.turn, RAMP[h], see, q); }
    for (const g of this.gone) this.shaft(g.x, g.z, g.r, [.6, .3, .1][Math.min(2, Math.floor(g.t / .06))], g.turn, RAMP[g.hue], 1, q);
  }
  /** The same column before it has opened: broad steps of light with a white heart, down to `Y`. */
  private solid(X: number, Y: number, w: number, h: Hue, a: number) { for (const [k, n, o] of [[1, 3, .5], [.72, 2, .8], [.4, 1, 1], [.2, 0, 1]]) { const x = Math.round(w * k); this.v.rect(X - x, Y - 400, x * 2 + 1, 400 + Math.round((1 - k) * w * .5), RAMP[h][n], o * a); } }
  /** A column of light, fluted like stone and turning slowly. `k` is how far it has opened. Light runs down its edges into the floor. */
  private shaft(x: number, z: number, r: number, k: number, turn: number, C: string[], thin: number, q: Queue) {
    const v = this.v, X = v.sx(x), Y = v.sy(z), w = Math.max(1, Math.round(r * .62 * k)), t = v.t; q.push([z, () => {
      if (k < .2) { v.rect(X - 1, Y - HIGH, 3, HIGH, C[1], thin); v.rect(X, Y - HIGH - 30, 1, HIGH + 30, C[0], thin); return; }
      const foot = (dx: number) => Math.round(Math.sqrt(Math.max(0, 1 - (dx / (w + .5)) ** 2)) * w * .5);
      /* the body: clear, so that whoever burns in it is seen, and thinner toward the top in three steps */ for (const [y0, y1, a] of [[0, 92, .34], [92, 136, .22], [136, HIGH, .11]]) for (let dx = -w; dx <= w; dx += 2) { const n = Math.min(2, w - dx + 1), d = y0 ? 0 : foot(dx); v.rect(X + dx, Y - y1, n, y1 - y0 + d, Math.abs(dx) > w * .62 ? C[3] : C[2], a * thin); }
      /* its edges, nearest ones bright */ for (let i = 0; i < FLUTES; i++) { const u = (i / FLUTES * TAU + turn) % TAU, near = Math.cos(u), dx = Math.round(Math.sin(u) * w); if (near < -.05) continue; const top = HIGH - 14 - ((i * 37) % 5) * 13, d = foot(dx), run = (t * 300 + i * 61) % (top + 40); v.rect(X + dx, Y - top, 1, top + d, near > .55 ? C[1] : C[2], (near > .55 ? .8 : .6) * thin); /* light running down */ const y = top - run; for (const [o, h, W] of [[0, 9, 2], [9, 12, 1]]) { const a = Math.min(top, y + o + h), b = Math.max(-d, y + o); if (a > b) v.rect(X + dx, Y - a, W, a - b, C[0], thin); } }
      v.rect(X - w, Y - HIGH + 30, 1, HIGH - 30 + foot(w), C[3], .9 * thin); v.rect(X + w, Y - HIGH + 30, 1, HIGH - 30 + foot(w), C[3], .9 * thin);
      /* where it stands */ for (let i = 0; i < 10; i++) { const u = i / 10 * TAU - turn * .8, c = Math.cos(u), h = 4 + (i * 7) % 5 + (c > 0 ? 0 : 3), sx = X + Math.round(Math.sin(u) * (w + 3)), sy = Y + Math.round(c * (w + 3) * .55); v.rect(sx - 1, sy - Math.ceil(h * .5), 3, Math.ceil(h * .5), C[2], thin); v.rect(sx, sy - h, 1, h, C[0], thin); }
    }]);
  }
}
/** How long the sword that stands where you aimed takes after the first: nail and crook come down with it. */
export const late = (S: Sim) => (S.book.swords ? BOOK.swords.gap * S.book.mark(S.p.cx, S.p.cz) : 0);
