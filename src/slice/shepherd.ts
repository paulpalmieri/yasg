// The Shepherd on the screen: his crook and its lantern, the ring of its light, the stakes, the lambs, the cord and the notches. The rules are in src/sim/shepherd.ts, the pictures in tools/bake/slice/fold.ts.
// Candlelight on dark wood and pale fleece. Nothing of his is red, and his ring is thin: the ground belongs to warnings.
import { type Ev, type Sim, TAU } from '../sim/sim'; import { FLOCK } from '../sim/ways'; import type { View } from './view'; import type { Put } from './miracles'; import { late } from './librams';
type Queue = import('./view').Queue; type RGB = [number, number, number];
export const LAMP = ['#fff6da', '#ffd27a', '#ec9a34', '#9a5418', '#4a240e'], FLEECE = ['#fff8e4', '#e6d7b4', '#b39c7c'], AMBER: RGB = [1, .72, .34], CANDLE: RGB = [1.7, 1.02, .46], /** A little brighter than a brazier: the dead come to it. */ LANTERN: RGB = [2.7, 1.5, .62]; const WITHY = ['#120a0c', '#7a4c2c', '#b07c48'];
const HIGH = 250, DROP = .07, POSTS = 22; /** Where the lantern hangs over its foot, and how high the cord is tied. */ const HANG = 11, KNOT = 46;
interface Run { x0: number; z0: number; x1: number; z1: number; t: number; T: number }
export class Herdsman {
  private v: View; constructor(v: View) { this.v = v; }
  private falling: { x: number; z: number; t: number }[] = []; private out: { x: number; z: number; t: number }[] = []; private runs: Run[] = []; private cuts: { x: number; z: number; t: number; h: number }[] = []; /** How long the cord still blazes from the last one it cut. */ private hot = 0; private glint = 0; private beside = 0;
  reset() { this.falling = []; this.out = []; this.runs = []; this.cuts = []; this.hot = this.glint = this.beside = 0; }
  /** A Judgement comes down: the crook goes into the ground. */
  land(x: number, z: number, r: number, paid: boolean) { const v = this.v; v.blast(x, z, r, paid ? 'martyr' : 'gold', 'g'); v.add('crack', x, z, 0, 0, 'g'); v.fx[v.fx.length - 1].c = [1.4, .92, .42]; v.light(x, z, 26, 170, CANDLE, 1.2, .3); v.spray(x, z, 4, 0, 3.1, 8, 180, LAMP); v.kick(2.4, .012); this.falling = []; }
  event(e: Ev, S: Sim) {
    if (!S.flock.on) return; const v = this.v, { x, z } = e; switch (e.k) {
      case 'cast': this.falling.push({ x: S.p.cx, z: S.p.cz, t: -late(S) }); break;
      case 'plant': this.motes(e.x0, e.z0, x, z); break;
      case 'fetch': this.out.push({ x, z, t: 0 }); this.motes(x, z, e.x1, e.z1); if (e.mine) { v.burst(x, z, 30, 10, LAMP, 80, 60, .4); v.light(x, z, 34, 130, CANDLE, 1, .25); v.kick(1.6); } break;
      case 'homecoming': v.blast(x, z, 62, 'gold', 'g'); v.light(x, z, 30, 210, CANDLE, 1.5, .4); v.burst(x, z, 18, 18, LAMP, 130, 40, .5); v.kick(3, .02); break;
      case 'whistle': v.light(x, z, 40, 110, CANDLE, .7, .25); for (let i = 0; i < 6; i++) v.spray(x, z, 26, i / 6 * TAU, .12, 1, 150, LAMP); break;
      case 'fold': for (let i = 0; i < POSTS; i += 2) { const a = i / POSTS * TAU; v.spray(x + Math.sin(a) * e.r, z + Math.cos(a) * e.r, 3, a, 1.2, 2, 70, ['#4c2c1c', '#7a4c2c', '#2a1712']); } v.quake(x, z, 1.6, e.r * 1.6); break;
      case 'drove': { this.runs.push({ x0: x, z0: z, x1: e.x1, z1: e.z1, t: 0, T: FLOCK.go }); const l = Math.hypot(e.x1 - x, e.z1 - z); for (let u = 20; u < l; u += 34) v.add('puff', x + (e.x1 - x) * u / l, z + (e.z1 - z) * u / l); break; }
      case 'trod': v.spray(x, z, 8, e.a, .7, 4, 130, FLEECE); v.add('puff', x, z + 1); break;
      case 'notch': this.glint = .16; break;
      case 'tally': { const n = e.n as number, q = n / FLOCK.tally.most; for (let i = 0; i < n; i++) { const a = i * 2.4, d = e.r * .82 * Math.sqrt((i + .5) / n); this.cuts.push({ x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, t: -i * .014, h: 44 + 26 * q }); } v.blast(x, z, e.r, 'gold', 'g'); v.light(x, z, 40, 150 + 190 * q, CANDLE, 1 + .7 * q, .4); v.burst(x, z, 24, 6 + n * 2, LAMP, 90 + 90 * q, 90, .6); v.kick(2 + 5 * q, .012 + .03 * q); if (e.full) v.quake(x, z, 2.6, e.r * 2.4); break; }
      case 'corded': this.hot = .12; v.spray(x, z, 18, e.a + Math.PI / 2, 2.4, 3, 120, LAMP); break;
      case 'shorn': { const p = S.p; v.burst(p.x, p.z, 26, 7, FLEECE, 34, -16, .8); v.light(p.x, p.z, 26, 80, CANDLE, .6, .3); break; }
    }
  }
  /** Sparks along the way the flock takes. */
  private motes(x0: number, z0: number, x1: number, z1: number) { const v = this.v, a = Math.atan2(x1 - x0, z1 - z0), l = Math.hypot(x1 - x0, z1 - z0), n = Math.min(14, Math.round(l / 14)); for (let i = 0; i < n; i++) { const u = (i + Math.random()) / n; v.spray(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u, 18 + Math.random() * 14, a, .16, 1, 190, LAMP); } }
  step(dt: number, S: Sim) {
    if (!S.flock.on) return; for (const L of [this.falling, this.out, this.runs, this.cuts]) for (const q of L) q.t += dt; this.falling = this.falling.filter(f => f.t < .2); this.out = this.out.filter(o => o.t < .2); this.runs = this.runs.filter(r => r.t < r.T + .34); this.cuts = this.cuts.filter(c => c.t < .3);
    this.hot = Math.max(0, this.hot - dt); this.glint = Math.max(0, this.glint - dt); this.beside += ((S.flock.beside ? 1 : 0) - this.beside) * Math.min(1, dt * 9);
  }
  /** The lantern lights what stands round it. */
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) { const c = S.flock.crook; if (c && c.t > .04) { const k = this.low(S); put(c.x + HANG, c.z + 9, 26, 195, LANTERN, (.35 + .7 * k) * (.96 + .04 * Math.sin(this.v.t * 9))); } }
  /** 1 while it burns, less and less in its last second. */
  private low(S: Sim) { return Math.min(1, S.flock.burns / 1.1); }
  ground(S: Sim, put: Put) { const c = S.flock.crook; if (!c || c.t < .05 || /* the stakes show it */ S.flock.folds.some(f => f.x === c.x && f.z === c.z)) return; const grow = 1 - (1 - Math.min(1, c.t / .22)) ** 3, watch = S.flock.has('f_watch'); put(c.x, c.z, 0, 3, S.flock.ring * grow, 0, 1, 0, AMBER, (.34 + (watch ? .16 + .5 * this.beside : 0)) * this.low(S)); }
  private crook(x: number, z: number, f: number, up: number, q: Queue, S: Sim, then?: (X: number, Y: number) => void) { const v = this.v, i = v.a.fx.crook.f[0][f], X = v.sx(x), Y = v.sy(z), p = S.p, over = z > p.z && z < p.z + 58 && Math.abs(x + 6 - p.x) < 20; q.push([z, () => { v.spr(i, X, Y - Math.round(up), 0, Y, over ? .62 : 1, 3); then?.(X, Y); }]); }
  draw(S: Sim, q: Queue) {
    const v = this.v, F = S.flock; if (!F.on) return; const c = F.crook, A = v.a.fx;
    for (const f of this.falling) this.crook(f.x, f.z, 0, HIGH * Math.max(0, 1 - f.t / DROP), q, S);
    if (c) { const t = c.t, sway = [4, 2, 5, 3], f = t < .05 ? 1 : t < 1.2 ? sway[Math.floor(t / .13) % 4] : F.burns < 1.1 ? (Math.floor(F.burns * 7) % 2 ? 6 : 7) : Math.floor(v.t * 6.5) % 7 < 2 ? 3 : 2; this.crook(c.x, c.z, f, 0, q, S, (X, Y) => { /* the notches in it, from the iron upward */ for (let i = 0; i < c.n; i++) { const y = Y - 17 - i * 2, hot = c.full >= 0 || i === c.n - 1 && this.glint > 0; v.rect(X - 2, y, 5, 1, hot ? LAMP[0] : LAMP[1]); } }); }
    for (const o of this.out) this.crook(o.x, o.z, o.t < .07 ? 8 : 9, o.t * 160, q, S);
    if (c && F.there && F.has('f_cord') && S.p.act !== 'dead') this.cord(S, q);
    for (const f of F.folds) this.pen(f.x, f.z, f.r, f.t, f.T, q);
    for (const r of this.runs) { const dx = r.x1 - r.x0, dz = r.z1 - r.z0, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, n = Math.max(3, Math.min(8, Math.round(l / 30))), view = Math.abs(ux) > Math.abs(uz) * .8 ? (ux > 0 ? 0 : 1) : uz > 0 ? 2 : 3; for (let i = 0; i < n; i++) { const T = r.T + .06, k = (r.t - i * .034) / T; if (k <= 0 || k >= 1) continue; const s = ((i * 3) % 5 - 2) * 9, x = r.x0 + dx * k - uz * s, z = r.z0 + dz * k + ux * s, a = Math.min(1, k * 6, (1 - k) * 6), I = A.lamb.f[view][(Math.floor(r.t * 22) + i) % 4], X = v.sx(x), Y = v.sy(z); q.push([z, () => v.spr(I, X, Y, 0, Y, a, 3)]); } }
    /* every notch comes down as a stroke of light */ for (const k of this.cuts) { if (k.t < 0) continue; const u = k.t / .3, X = v.sx(k.x), Y = v.sy(k.z), h = Math.round(k.h * (1 - u * u)), w = u < .22 ? 5 : u < .55 ? 3 : 1; q.push([k.z + 2, () => { v.rect(X - (w >> 1) - 1, Y - h, w + 2, h, LAMP[2], .5 * (1 - u)); v.rect(X - (w >> 1), Y - h, w, h, u < .3 ? LAMP[0] : LAMP[1], 1 - u * .6); if (u < .4) v.rect(X - 5, Y - 1, 11, 2, LAMP[1], 1 - u); }]); }
  }
  /** The cord, twisted out of two strands, from your hand to the crook. It hangs a little, and lights up where it has just cut. */
  private cord(S: Sim, q: Queue) {
    const v = this.v, p = S.p, c = S.flock.crook!, x0 = v.sx(p.x), y0 = v.sy(p.z) - 19, x1 = v.sx(c.x), y1 = v.sy(c.z) - KNOT, n = Math.max(2, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), sag = 5 + n * .05, hot = this.hot > 0, flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0), run = Math.floor(v.t * 90), at = (u: number): [number, number] => [Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag)];
    for (let i = 5; i < n; i += 14) { const m = Math.min(n, i + 14), z = p.z + (c.z - p.z) * i / n; q.push([z, () => { for (let j = i; j < m; j++) { const [X, Y] = at(j / n); if (flat) v.rect(X, Y - 1, 1, hot ? 5 : 4, LAMP[4]); else v.rect(X - 1, Y, hot ? 5 : 4, 1, LAMP[4]); } for (let j = i; j < m; j++) { const [X, Y] = at(j / n), w = j % 6 < 3, g = (j - run % 60 + 600) % 60 < 7, col = g || hot ? LAMP[0] : LAMP[1]; if (flat) { v.rect(X, Y + (w ? 0 : 1), 1, 1, col); v.rect(X, Y + (w ? 1 : 0), 1, 1, hot ? LAMP[1] : LAMP[2]); } else { v.rect(X + (w ? 0 : 1), Y, 1, 1, col); v.rect(X + (w ? 1 : 0), Y, 1, 1, hot ? LAMP[1] : LAMP[2]); } } }]); }
  }
  /** Stakes with withies between them: tall at the back, low in front. */
  private pen(x: number, z: number, r: number, t: number, T: number, q: Queue) {
    const v = this.v, L: [number, number, number, number, number][] = []; for (let i = 0; i < POSTS; i++) { const a = i / POSTS * TAU, c = Math.cos(a), age = t - Math.abs(((i * 7) % POSTS) / POSTS) * .09, left = T - t - ((i * 5) % POSTS) / POSTS * .1, f = age < .07 ? 0 : left < .1 ? 2 : 1; L.push([x + Math.sin(a) * r, z + c * r, (c > .1 ? 2 : 0) + i % 2, f, age > 0 && left > 0 ? 1 : 0]); }
    L.forEach(([X, Z, k, f, on], i) => { if (!on) return; const I = v.a.fx.stake.f[k][f], sx = v.sx(X), sy = v.sy(Z); q.push([Z, () => v.spr(I, sx, sy, 0, sy, 1, 3)]); const n = L[(i + 1) % POSTS]; if (f !== 1 || n[3] !== 1 || !n[4]) return; const ex = v.sx(n[0]), ey = v.sy(n[1]), low = k > 1 || n[2] > 1, m = Math.max(1, Math.abs(ex - sx), Math.abs(ey - sy)), flat = Math.abs(ex - sx) >= Math.abs(ey - sy); q.push([Math.max(Z, n[1]) + .2, () => { for (const [h, col] of low ? [[6, 1]] : [[8, 1], [15, 2]]) for (let j = 0; j <= m; j++) { const u = j / m, X = Math.round(sx + (ex - sx) * u), Y = Math.round(sy + (ey - sy) * u) - h + (j % 8 < 4 ? 0 : 1); if (flat) { v.rect(X, Y - 1, 1, 4, WITHY[0]); v.rect(X, Y, 1, 2, WITHY[col]); } else { v.rect(X - 1, Y, 4, 1, WITHY[0]); v.rect(X, Y, 2, 1, WITHY[col]); } } }]); });
  }
}
