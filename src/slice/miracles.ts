// The miracles on the screen. The rules are in src/sim/miracles.ts, the pictures in tools/bake/slice/miracles.ts.
// They fly and run between the bodies and never in front of the hero, and what they leave behind is gone in a quarter of a second: with four of them going, the fight must still be readable.
import { type Ev, type Sim, TAU } from '../sim/sim'; import { BREATH } from '../sim/miracles'; import type { View } from './view'; import { HALOS, nearest } from './sizes';
type RGB = [number, number, number]; type Queue = [number, () => void][];
/** A piece of the ground: x, z, angle, kind, radius, half or length, width, progress, colour, strength. */
export type Put = (x: number, z: number, a: number, k: number, r: number, h: number, w: number, g: number, c: RGB, s: number) => void;
interface Spot { x: number; z: number; t: number }
const eighth = (a: number) => ((Math.round(a / (TAU / 8)) % 8) + 8) % 8, DARK: RGB = [.02, .025, .05], hex = (c: string): RGB => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) as RGB;
const RIME = hex('#6fd0d8'), RIMED = hex('#bdf2ee'), SNOW = hex('#ffffff'), GREEN: RGB = [.55, 1.1, .4], BLUE: RGB = [.8, 1, 1.9], FIRE: RGB = [1.7, .75, .28], COLD: RGB = [.5, 1.3, 1.5];
/** Steel close behind the axe, the colour of what it cut further back. */
const SWISH = ['#ffffff', '#c3d0d3', '#a81f33'], WAKE = .19;
/** How high each of them is over the floor. */
const UP = { axe: 15, moth: 20, halo: 13 };
/** How far a hound gets with one whole gallop. */
const STRIDE = 62;

export class Wonders {
  private v: View; constructor(v: View) { this.v = v; }
  private t = 0; /** Where the edge of each axe was, newest last. */ private wake: Spot[][] = []; private was = new Map<object, Spot[]>(); /** Seconds since the last breath of cold. */ private breath = 9; private ring = 0; private spark = 0; private ghost = 0; private hits = 0;
  reset() { this.wake = []; this.was.clear(); this.breath = 9; this.ring = 0; }

  // ---------------------------------------------------------------- what happened
  event(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e; switch (e.k) {
      case 'hit': if (e.src === 'axe' && this.hits++ < 5) v.spray(x, z, 18, Math.atan2(x - S.p.x, z - S.p.z) + 1.1, .7, 5, 170, ['#ffffff', '#ffc9bc', '#ef6a62', '#a81f33']); else if (e.src === 'halo' && this.hits++ < 6) { v.add('spark', x, z + 2, 17, 0, 't'); v.spray(x, z, 17, Math.random() * TAU, 3, 4, 130, ['#ffffff', '#dbe9ff', '#7f9cf0']); } break;
      case 'axes': v.light(x, z, 16, 150, [1.7, .5, .45], .8, .3); break;
      case 'hatch': v.burst(x, z, 16, e.kid ? 7 : 4, ['#fff6d8', '#ffc35c', '#f0762a', '#a83427'], 46, -20, .5); break;
      case 'moth': v.add('sear', x, z + 3, 15, Math.random() < .5 ? 0 : 1, 's'); v.light(x, z, 16, 84, FIRE, .85, .22); v.burst(x, z, 14, 5, ['#fff6d8', '#ffc35c', '#f0762a', '#6e1f1c'], 70, 60, .45); break;
      case 'halo': v.light(x, z, 16, 80, BLUE, .6, .16); break;
      case 'volley': v.add('peal', x, z, UP.halo, 0, 't'); v.light(x, z, 16, 120 + e.k2 * 18, BLUE, 1 + e.k2 * .15, .2); v.shove(e.a, 2 + e.k2 * .4); v.bite(.03); v.spray(x, z, UP.halo, e.a, .8, 8 + e.k2 * 2, 240, ['#ffffff', '#eaf3ff', '#a9c8ff', '#5b6fd0']); break;
      case 'caught': v.spray(x, z, 20, S.p.a, 3, 4, 70, ['#ffffff', '#a9c8ff', '#5b6fd0']); break;
      case 'breath': this.breath = 0; break;
      case 'gust': this.gust(e, S); break;
      case 'whelp': { for (const s of [-1, 1]) v.add('puff', x + s * 8, z + 2); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + Math.random(), q = 24 + Math.random() * 34; v.bits.push({ x: x + Math.sin(a) * 6, z: z + Math.cos(a) * 6, h: 2, vx: Math.sin(a) * q, vz: Math.cos(a) * q, vh: 70 + Math.random() * 60, l: 0, L: .6, c: ['#8f8a62', '#4a4636', '#2c2b22'], s: Math.random() < .5 ? 2 : 1, g: 300, b: true }); } v.light(x, z, 10, 80, GREEN, .9, .5); break; }
      case 'bite': v.add('fang', x, z + 4, 20, 0, 't'); v.spray(x, z, 18, e.a, 1, 5, 130, ['#ffffff', '#ede2bb', '#9d8562']); break;
      case 'howl': v.light(x, z, 14, 100, GREEN, 1.1, .35); v.burst(x, z, 18, 9, ['#f0f7c0', '#a9cb6a', '#5f8f45', '#2c4a2c'], 40, -40, .6); break;
    }
  }
  /** Ice comes up through the floor as the burst passes: a few spikes close to you, a crown of them where it ends, all leaning outward. */
  private gust(e: Ev, S: Sim) {
    const v = this.v, w = S.mir.waves[S.mir.waves.length - 1]; if (!w) return; v.light(e.x, e.z, 14, w.R * 1.7, COLD, 1.2, .4); v.kick(2); const from = w.r;
    for (const [u, n] of [[.56, 9], [.93, 17]]) { const m = Math.round(n * Math.sqrt(w.R / 110)), o = Math.random(); for (let i = 0; i < m && v.fx.length < 190; i++) { const a = (i + o + (Math.random() - .5) * .4) / m * TAU, r = w.R * (u + (Math.random() - .5) * .07); v.add('rimeup', e.x + Math.sin(a) * r, e.z + Math.cos(a) * r, 0, eighth(a)); v.fx[v.fx.length - 1].t = -Math.max(0, r - from) / BREATH.v; } }
    for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, q = 150 + Math.random() * 150; v.bits.push({ x: e.x + Math.sin(a) * 10, z: e.z + Math.cos(a) * 10, h: 4 + Math.random() * 12, vx: Math.sin(a) * q, vz: Math.cos(a) * q, vh: 20 + Math.random() * 40, l: 0, L: .3 + Math.random() * .25, c: ['#ffffff', '#bdf2ee', '#6fd0d8', '#2f8a9e'], s: 1, g: 60, b: false, t: .05 }); }
  }

  // ---------------------------------------------------------------- time
  step(dt: number, S: Sim) {
    const v = this.v, M = S.mir, p = S.p; this.t += dt; this.breath += dt; this.hits = 0; const want = M.breathR && p.act !== 'dead' ? 1 : 0; this.ring += Math.sign(want - this.ring) * Math.min(Math.abs(want - this.ring), dt * 3);
    /* the cutting edge of an axe, not its middle */ for (let i = 0; i < M.axeN; i++) { const L = this.wake[i] ??= [], [, , a] = M.axeAt(i), r = M.axeR + 9; L.push({ x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r, t: this.t }); while (L.length && this.t - L[0].t > WAKE) L.shift(); }
    for (const h of M.halos) { const L = this.was.get(h) ?? []; if (!L.length) this.was.set(h, L); L.push({ x: h.x, z: h.z, t: this.t }); while (this.t - L[0].t > .15) L.shift(); } for (const h of this.was.keys()) if (!M.halos.includes(h as never)) this.was.delete(h);
    if ((this.spark -= dt) <= 0) { this.spark = .05; for (const m of M.moths) if (Math.random() < .55) v.bits.push({ x: m.x - m.vx * .03, z: m.z - m.vz * .03, h: UP.moth, vx: -m.vx * .08, vz: -m.vz * .08, vh: -4, l: 0, L: .42, c: ['#ffc35c', '#f0762a', '#a83427', '#4a1420'], s: 1, g: 26, b: false }); }
    if ((this.ghost -= dt) <= 0) { this.ghost = .06; for (const h of M.hounds) if (h.mad > 0 && h.st !== 'heel' && h.up > .5) v.ghosts.push({ f: this.hound(h), x: h.x, z: h.z, t: 0, his: ['#7fae52', '#2c4a2c'] }); }
    /* snow drifts round you inside the ring */ if (this.ring > .5 && Math.random() < dt * 16) { const a = Math.random() * TAU, r = M.breathR * Math.sqrt(Math.random()) * .95; v.bits.push({ x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r, h: 16 + Math.random() * 16, vx: Math.cos(a) * 26 + p.vx * .3, vz: -Math.sin(a) * 26 + p.vz * .3, vh: -12, l: 0, L: 1, c: ['#2f8a9e', '#bdf2ee', '#6fd0d8', '#2f8a9e'], s: 1, g: 0, b: false }); }
  }

  // ---------------------------------------------------------------- on the ground
  ground(S: Sim, put: Put) {
    const M = S.mir, p = S.p; if (this.ring > .02 && M.breathR) put(p.x, p.z, this.t * .22, 8, M.breathR * (.4 + .6 * (1 - (1 - this.ring) ** 3)), 0, 0, Math.min(1, this.breath / .42), RIME, this.ring);
    for (const w of M.waves) { const k = w.r / w.R; put(w.x, w.z, 0, 3, w.r, 0, 3.2 * (1 - k) + .8, 0, k < .5 ? SNOW : RIMED, 1); if (w.r > 26) put(w.x, w.z, 0, 3, w.r - 14, 0, 1, 0, RIME, 1 - k * .5); }
  }

  // ---------------------------------------------------------------- between the bodies
  private hound(h: Sim['mir']['hounds'][number]) { const A = this.v.a.chars.ghound, d = eighth(h.a); return h.st === 'bite' ? A.bite.f[d][Math.min(A.bite.n - 1, Math.floor(h.t / h.T * A.bite.n))] : h.st === 'heel' ? A.heel.f[d][Math.floor(this.t * A.heel.fps) % A.heel.n] : A.run.f[d][Math.floor(h.walk / STRIDE * A.run.n) % A.run.n]; }
  draw(S: Sim, q: Queue) {
    const v = this.v, M = S.mir, a = v.a; if (S.p.act === 'dead') return;
    for (let i = 0; i < M.axeN; i++) { const [x, z, an] = M.axeAt(i), F = a.chars.axe.spin, k = F.f[0][(Math.floor((this.t * 2.6 * (M.axes.out > 0 ? 1.5 : 1) + i / M.axeN) * F.n) % F.n + F.n) % F.n], X = v.sx(x), Y = v.sy(z); void an; v.shad(k, X, Y, .8); q.push([z, () => { this.swish(this.wake[i] ?? [], S, M.axes.out > 0 ? 11 : 8); v.spr(k, X, Y - UP.axe, 0, Y, 1, 0, 1.25, 1.25, 1.25); }]); }
    for (const m of M.moths) { const F = a.fx.moth, i = F.f[eighth(Math.atan2(m.vx, m.vz))][Math.floor(this.t * F.fps + m.ph * 3) % F.n], X = v.sx(m.x), Y = v.sy(m.z), h = UP.moth + Math.sin(this.t * 9 + m.ph) * 2.5, up = Math.min(1, m.t / .2); q.push([m.z - 40, () => v.spr(i, X, Y, 0, Y, .4, 4, ...DARK)]); q.push([m.z, () => v.spr(i, X, Y - Math.round(h * up), 0, Y, 1, 3)]); }
    if (M.halos.length) { const i = nearest(HALOS, M.haloR), F = a.fx['halo_' + i], k = F.f[0][Math.floor(this.t * F.fps) % F.n]; for (const h of M.halos) { const X = v.sx(h.x), Y = v.sy(h.z), g = h.k / 4, /* each time you strike it back it turns more to gold */ c: RGB = [1 + .25 * g, 1 - .06 * g, 1 - .52 * g]; q.push([h.z - 40, () => v.spr(k, X, Y, 0, Y, .45, 4, ...DARK)]); const L = this.was.get(h) ?? []; q.push([h.z, () => { for (const [back, al] of [[.13, .14], [.085, .26], [.04, .45]]) { const s = L.find(o => this.t - o.t <= back); if (s && Math.hypot(s.x - h.x, s.z - h.z) > 3) v.spr(k, v.sx(s.x), v.sy(s.z) - UP.halo, 0, v.sy(s.z), al, 3, ...c); } v.spr(k, X, Y - UP.halo, 0, Y, 1, 3, ...c); }]); } }
    for (const h of M.hounds) { const i = this.hound(h), X = v.sx(h.x), Y = v.sy(h.z), tall = a.frames[i][3], low = h.up < .5 ? Math.round((1 - h.up / .5) ** 2 * tall) : 0, up = v.hop(h.x, h.z); if (low < 4) v.shad(i, X, Y); q.push([h.z, () => { if (low) return void v.sink(i, X, Y, low, 0); v.spr(i, X, Y - up, 0, Y, 1, 0, 1.3, 1.3, 1.3); }]); }
  }
  /** The crescent an axe cuts out of the air: bright and as wide as the blade where the blade is, red and thin where it has been. `L` is the path of its outer edge. */
  private swish(L: Spot[], S: Sim, wide: number) {
    const v = this.v, cx = v.sx(S.p.x), cy = v.sy(S.p.z) - UP.axe; for (const [part, tint] of [[1, 2], [.62, 1], [.3, 0]] as const) for (let j = L.length - 1; j > 0; j--) { const p = L[j], q = L[j - 1], x0 = v.sx(p.x), y0 = v.sy(p.z) - UP.axe, dx = v.sx(q.x) - x0, dy = v.sy(q.z) - UP.axe - y0, n = Math.max(1, Math.abs(dx), Math.abs(dy)); for (let s = 0; s < n; s++) { const k = (this.t - p.t + (p.t - q.t) * s / n) / WAKE, w = wide * part * (1 - k) - (1 - part) * k * 2; if (w < .6) continue; /* it narrows from the inside, so the outer edge stays a clean curve */ const x = x0 + dx * s / n, y = y0 + dy * s / n, l = Math.hypot(cx - x, cy - y) || 1, m = Math.max(1, Math.round(w)), ux = (cx - x) / l, uy = (cy - y) / l; if (Math.abs(ux) > Math.abs(uy)) v.rect(ux > 0 ? x : x - m + 1, y, m, 1, SWISH[tint]); else v.rect(x, uy > 0 ? y : y - m + 1, 1, m, SWISH[tint]); } }
  }
  /** Light that goes with them. */
  lights(S: Sim, L: { x: number; z: number; h: number; r: number; c: RGB; i: number }[]) { const M = S.mir, room = () => L.length < 26; for (const h of M.halos) if (room()) L.push({ x: h.x, z: h.z + 5, h: 16, r: 88, c: BLUE, i: .55 + h.k * .1 }); for (const h of M.hounds) if (room() && h.up > .2) L.push({ x: h.x, z: h.z + 6, h: 12, r: h.mad > 0 ? 70 : 54, c: GREEN, i: h.mad > 0 ? .5 : .36 }); let n = 0; for (const m of M.moths) if (room() && n++ < 5) L.push({ x: m.x, z: m.z + 5, h: 16, r: 58, c: FIRE, i: .42 }); }
}
