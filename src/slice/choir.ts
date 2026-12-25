// The Crown of the Drowned Choir on the screen: the water that gathers round you while Wrath lasts, and the wave it becomes. The rules are in src/sim/choir.ts.
// It is always the same moonlit water, whoever gave you your Wrath: in fire it would be lost, and red on the floor means danger. The line on the ground is how far the wave would run if Wrath ended now.
import { type Ev, type Sim, TAU } from '../sim/sim'; import { CHOIR } from '../sim/choir'; import type { Queue, View } from './view'; import type { Put } from './miracles';
type RGB = [number, number, number];
const rgb = (c: string): RGB => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) as RGB;
/** From the deep to the foam. */ const WATER = ['#1b1f3f', '#3a4680', '#8495c4', '#d3dcf0', '#ffffff'], GLOW: RGB = [.95, 1.1, 1.55], /** Seconds the wave takes to fall down flat where it ends. */ FALLS = .26;
interface Surge { x: number; z: number; t: number; R: number; T: number; n: number; seed: number }
export class Chorister {
  private v: View; constructor(v: View) { this.v = v; }
  /** Where the line stands: it glides to where it belongs and never jumps. */ private line = 0; private waves: Surge[] = []; /** Until when the line is bright, because you just fed it. */ private lit = 0;
  reset() { this.line = this.lit = 0; this.waves = []; }
  private singing(S: Sim) { return S.choir.on && S.p.wrath > 0 && S.p.act !== 'dead'; }
  event(e: Ev, S: Sim) {
    const v = this.v; if (e.k === 'fed') { this.lit = .12; const a = Math.random() * TAU, r = this.line * .9; v.spray(S.p.x + Math.sin(a) * r, S.p.z + Math.cos(a) * r, 4, a + Math.PI, .2, 2, 110, WATER.slice(2)); }
    if (e.k === 'tide') { this.waves.push({ x: e.x, z: e.z, t: 0, R: e.r, T: e.r / CHOIR.v, n: e.n, seed: Math.floor(Math.random() * 97) }); v.light(e.x, e.z, 30, 120 + e.r, GLOW, 1.1 + e.n / 60, .5); v.kick(2 + e.n * .14, .02 + e.n * .001); v.spray(e.x, e.z, 6, 0, 3.1, 8 + Math.round(e.n / 2), 170 + e.r * .4, WATER.slice(2)); }
  }
  step(dt: number, S: Sim) { this.lit = Math.max(0, this.lit - dt); for (const w of this.waves) { const was = w.t; w.t += dt; /* it breaks where it ends */ if (was < w.T && w.t >= w.T) for (let i = 0, n = 10 + Math.round(w.R / 14); i < n; i++) { const a = (i + Math.random()) / n * TAU; this.v.spray(w.x + Math.sin(a) * w.R, w.z + Math.cos(a) * w.R, 14 + Math.random() * 12, a, .5, 2, 90 + Math.random() * 60, WATER.slice(2)); } } this.waves = this.waves.filter(w => w.t < w.T + FALLS); const to = this.singing(S) ? S.choir.reach : 0; this.line = to ? this.line + (to - this.line) * Math.min(1, dt * 9) : 0; }
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) { for (const w of this.waves) put(w.x, w.z, 20, 90 + Math.min(w.R, w.t * CHOIR.v) * 1.3, GLOW, .8 * Math.max(0, 1 - w.t / (w.T + .3))); void S; }
  ground(S: Sim, put: Put) { if (this.line > 8) { put(S.p.x, S.p.z, 0, 3, this.line, 0, 1, 0, rgb(WATER[this.lit > 0 ? 4 : 2]), this.lit > 0 ? .8 : .5); } for (const w of this.waves) { const k = w.t / (w.T + FALLS); /* ripples run after it */ const r = Math.min(w.R, w.t * CHOIR.v); [16, 30, 48].forEach((d, i) => { if (r - d > 8) put(w.x, w.z, 0, 3, r - d, 0, 1, 0, rgb(WATER[i ? 1 : 2]), [.75, .8, .5][i] * (1 - k * k)); }); } }
  draw(S: Sim, q: Queue) {
    const v = this.v, p = S.p, C = WATER; for (const w of this.waves) {
      const r = Math.min(w.R, w.t * CHOIR.v); if (r < 8) continue; const over = Math.max(0, w.t - w.T) / FALLS, u = r / w.R;
      /* it climbs as it runs, leans out over its own foot, and falls down flat where it ends */ const H = (12 + 25 * Math.sin(Math.min(1, u * 1.25) * Math.PI / 2)) * (.8 + w.n * .009) * (1 - over * over), curl = (2 + 9 * u) * (1 + over * .8), a0 = 1 - over * .55;
      const peaks = Math.max(5, Math.round(w.R * TAU / 58)), N = Math.max(24, Math.ceil(TAU * r * .82 / 2)), run = 12;
      for (let i = 0; i < N; i += run) { const z0 = w.z + Math.cos((i + run / 2) / N * TAU) * r; q.push([z0, () => { for (let j = i; j < Math.min(N, i + run); j++) {
        const a = j / N * TAU, s = Math.sin(a), c = Math.cos(a), k = 1 - Math.abs(Math.sin(a * peaks / 2 + w.seed)), h = Math.max(1, Math.round(H * (.52 + .4 * k * k + .08 * Math.sin(a * 5 + w.seed + w.t * 9)))), X = v.sx(w.x + s * r), Y = v.sy(w.z + c * r), over_ = (e: number): [number, number] => [Math.round(s * curl * e), Math.round(c * curl * e * .6)];
        const thin = Math.abs(X - v.sx(p.x)) < 16 && Y - h < v.sy(p.z) && Y > v.sy(p.z) - 44 ? .4 : 1, [mx, my] = over_(.35), [tx, ty] = over_(1), lo = Math.ceil(h * .5), hi = h - lo;
        /* its back slopes down to where you stand */ const bx = Math.round(-s * 7), by = Math.round(-c * 4.5), bh = Math.round(h * .6); if (u > .15) v.rect(X + bx, Y + by - bh, 3, bh, C[1], .42 * a0 * thin); /* the wall: clear enough to see who is behind it */ v.rect(X, Y - lo, 3, lo + 1, C[1], .62 * a0 * thin); v.rect(X + mx, Y - h + my, 3, hi, C[2], .55 * a0 * thin);
        /* light runs up it in threads, where the peaks are */ if (k > .55 && j % 3 === 0) v.rect(X + mx, Y - h + my + 2, 1, Math.max(1, h - 5), C[3], .8 * a0 * thin);
        /* the crest hangs over */ v.rect(X + tx, Y - h + ty - 1, 3, 2 + Math.round(k * 2 * u), C[4], a0 * thin); if (k > .4) v.rect(X + tx, Y - h + ty + 1 + Math.round(k * 2 * u), 3, 1, C[3], a0 * thin);
        /* and foam where it stands */ v.rect(X, Y, 3, 1, C[3], .9 * a0 * thin);
      } }]); }
    }
  }
}
