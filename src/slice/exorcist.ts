// The Exorcist on the screen: silver in the air, the mirrors it multiplies in, splinters, comets and the beam. The rules are in src/sim/exorcist.ts, the pictures in tools/bake/slice/exorcist.ts.
// What has to be seen here is a path: where a bolt came from, whom it met, where it turned. So every flight leaves its line in the air for a moment, corner and all, and a bolt gets whiter with every turn.
// Silver has no warm tone and no point of fire, so nobody takes it for an arrow.
import { type En, type Ev, type Sim, TAU } from '../sim/sim'; import { SILVER } from '../sim/ways'; import type { Bolt } from '../sim/exorcist'; import type { View } from './view'; import type { Put } from './miracles'; import { late } from './librams'; import { CROWN } from './sizes'; import { heading, PANE, paneAt, SHEEN } from './silver';
type Queue = import('./view').Queue; type RGB = [number, number, number];
/** Silver with a breath of violet, from the brightest to the darkest. */
export const SILVERY = ['#ffffff', '#dfe2ff', '#a9a7e6', '#6a5fb4', '#2c2454'], GLASS: RGB = [.74, .72, 1], GLEAM: RGB = [.95, .9, 1.5];
const STONE = ['#ffffff', '#c6cddd', '#6f7880', '#4e5663'], SP = .616;
/** How high silver flies, how long the line of a flight stays, and how long a pane takes to come down and from how high. */
const HIGH = 18, STAYS = .34, DROP = .16, ABOVE = 170;
/** A flight that is still going on: the corners of its way since it last turned, across and into the screen, the newest last. */
interface Track { p: number[]; seen: number; heat: number; k: Bolt['k'] }
/** A flight that is over. */ interface Trace { p: number[]; t: number; heat: number; T: number; /** How much of it is shown, back from its end. */ most: number }
/** A piece of glass or iron on its way to the floor. */ interface Piece { n: string; k: number; x: number; z: number; h: number; vx: number; vz: number; vh: number; f: number; w: number; t: number; L: number; down: boolean }
/** How hot a bolt is, 0 to 2. */
const heat = (b: Bolt) => (b.k === 'comet' ? 2 : b.k === 'home' ? 0 : Math.min(2, b.n + (b.lit ? 1 : 0) + (b.heavy ? 1 : 0)));
export class Silversmith {
  private v: View; constructor(v: View) { this.v = v; }
  private tracks = new Map<number, Track>(); private traces: Trace[] = []; private pieces: Piece[] = []; private bursts: { n: string; d: number; x: number; z: number; h: number; t: number; loud: boolean }[] = [];
  /** A pane on its way down while the hand is raised, frames going back into the floor, and rings that run out over it. */ private panes: { x: number; z: number; t: number }[] = []; private sunk: { x: number; z: number; t: number }[] = []; private rings: { x: number; z: number; r: number; t: number; T: number; k: number }[] = [];
  private tick = 0; private flare = 9; private caught = 9; private full = 9; private lag: [number, number] = [0, 0]; private rainT = 0; private lights = 0;
  reset() { this.tracks.clear(); this.rung.clear(); this.lately.clear(); this.traces = []; this.pieces = []; this.bursts = []; this.panes = []; this.sunk = []; this.rings = []; this.flare = this.caught = this.full = 9; this.lag = [0, 0]; }
  private burst(n: string, x: number, z: number, h = HIGH, d = 0, loud = false) { /* the more stars there are, the smaller they get, and past a point there are no more */ if (n === 'ag_kink') { let k = 0; for (const b of this.bursts) if (b.n === n && b.t < .1) k++; if (k > 16 && !loud || k > 24) return; if (k > 5) { d = 0; loud = false; } } if (this.bursts.length < 70) this.bursts.push({ n, d, x, z, h, t: 0, loud }); }
  /** More of this than the eye can hold: two of a kind within a quarter of a second are enough. */ private lately = new Map<string, number[]>(); private crowded(k: string) { const L = (this.lately.get(k) ?? []).filter(t => this.v.t - t < .25 && t <= this.v.t); this.lately.set(k, L); if (L.length >= 2) return true; L.push(this.v.t); return false; }
  /** Light is dear: only so much of it in one frame. */ private shine(x: number, z: number, h: number, r: number, i: number, L: number) { if (this.lights++ < 3) this.v.light(x, z, h, r, GLEAM, i, L); }
  /** When something last went through each mirror, so that a stream of silver does not ring it like a bell. */ private rung = new Map<number, number>();
  /** The flight ends or turns here: its line stays a moment, and the next begins at the corner. */
  private corner(id: number, x: number, z: number) { const t = this.tracks.get(id); if (!t) return; t.p.push(x, z); this.leave(t, STAYS); t.p = [x, z]; }
  private leave(t: Track, T: number, most = 1e4) { if (t.p.length < 4 || this.traces.length > 90) return; this.traces.push({ p: t.p, t: 0, heat: t.k === 'comet' ? 3 : t.k === 'shard' ? -1 : t.heat, T, most }); }
  /** Glass flies: `n` pieces from a pane at `x`, `z`, thrown `a`-ward by `v`. */
  private glass(x: number, z: number, n: number, a: number, wide: number, v: number, big: boolean) { for (let i = 0; i < n && this.pieces.length < 150; i++) { const h = PANE.low + Math.random() * (PANE.top - PANE.low), q = a + (Math.random() + Math.random() - 1) * wide, s = v * (.3 + Math.random()); this.pieces.push({ n: big && i % 3 ? 'ag_shard' : 'ag_chip', k: i % 3, x: x + (Math.random() - .5) * 14, z: z + 1, h, vx: Math.sin(q) * s, vz: Math.cos(q) * s, vh: v < 40 ? Math.random() * 24 : 20 + Math.random() * (big ? 130 : 50), f: Math.random() * 8, w: (Math.random() < .5 ? -1 : 1) * (9 + Math.random() * 12), t: 0, L: .8 + Math.random() * .7, down: false }); } }
  /** A Judgment of his comes down: the pane hits the floor and stays standing. */
  land(x: number, z: number, r: number, paid: boolean) {
    const v = this.v; this.panes = []; if (paid) v.blast(x, z, r, 'martyr', 'g'); /* a wall of iron and glass as heavy as a church door */ v.weigh(x, z, r, { hue: paid ? 'martyr' : 'silver', heavy: .9 }); this.rings.push({ x, z, r: r * 1.35, t: 0, T: .26, k: 1 });
    v.light(x, z, 34, 190, GLEAM, 1.1, .34); v.spray(x, z, 3, 0, 3.1, 12, 210, SILVERY);
  }
  event(e: Ev, S: Sim) {
    if (!S.silver.on) return; const v = this.v, { x, z } = e; switch (e.k) {
      case 'cast': this.panes.push({ x: S.p.cx, z: S.p.cz, t: -late(S) }); break;
      case 'silverthrow': { const s = Math.sin(e.a), c = Math.cos(e.a); this.burst('ag_kink', x + s * 17, z + c * 17, HIGH + 4, e.third ? 1 : 0, true); v.spray(x + s * 16, z + c * 16, HIGH + 2, e.a, e.third ? .5 : .2, e.third ? 7 : 3, 220, SILVERY); if (e.third) v.light(x + s * 20, z + c * 20, 20, 90, GLEAM, .8, .14);
        /* Heavy Throw goes off like a shot, Shatter Ring all round you */ if (e.heavy) { v.shove(e.a, 3); v.spray(x + s * 18, z + c * 18, HIGH, e.a, .3, 8, 300, SILVERY); }
        if (e.ring) { this.rings.push({ x, z, r: 64, t: 0, T: .24, k: 1 }); v.light(x, z, 24, 170, GLEAM, 1.3, .24); for (let i = 0; i < 8; i++) this.burst('ag_kink', x + Math.sin(e.a + (i + .5) / 8 * TAU) * 24, z + Math.cos(e.a + (i + .5) / 8 * TAU) * 24, HIGH, 1, true); } break; }
      case 'silverhit': v.spray(x, z, HIGH, e.a, .5, e.of === 'comet' ? 5 : e.crit ? 4 : 1, e.of === 'comet' ? 210 : 150, SILVERY); if (e.of === 'comet') this.burst('ag_kink', x, z, HIGH, 1); break;
      case 'bounce': this.corner(e.id, x, z); if (e.of === 'shard') { this.burst('ag_kink', x, z); break; } this.burst('ag_kink', x, z, HIGH, e.n > 1 || e.lit ? 1 : 0); v.spray(x, z, HIGH, e.a, .3, 2, 200, SILVERY); this.shine(x, z, HIGH, 52 + 12 * Math.min(4, e.n), .55, .13); break;
      case 'boltgone': this.burst('ag_kink', x, z); break;
      case 'offstone': this.corner(e.id, x, z); this.burst('ag_kink', x, z, HIGH, 1); v.spray(x, z, HIGH - 2, e.a, 1.1, 9, 170, STONE); this.shine(x, z, HIGH, 84, .9, .16); break;
      case 'halved': this.corner(e.id, x, z); this.burst('ag_kink', x, z, PANE.spring - 1, 1); this.flare = 0; this.shine(x, z, 24, 80, .8, .15); break;
      case 'splinters': this.burst('ag_crash', x, z, 16); this.shine(x, z, 16, 80, .8, .16); this.glass(x, z, 2, e.a, 2.4, 120, false); break;
      case 'cometup': this.corner(e.id, x, z); if (!this.crowded('comet')) { this.burst('ag_crash', x, z, HIGH, 0, true); this.rings.push({ x, z, r: 34, t: 0, T: .22, k: .8 }); v.light(x, z, 20, 130, GLEAM, 1.2, .24); v.kick(1.6); } else this.burst('ag_kink', x, z, HIGH, 1); v.spray(x, z, HIGH, e.a, .6, 6, 260, SILVERY); break;
      case 'mirror': this.glass(x, z, 5, 0, 3.1, 70, false); break;
      case 'through': { this.corner(e.id, x, z); const id = Math.round(x * 7 + z * 131), was = this.rung.get(id) ?? -9; if (v.t - was < .14 && v.t >= was) break; this.rung.set(id, v.t); this.burst('ag_kink', x, z + 1, 26, 1, true); if (e.first) { v.spray(x, z, 26, e.a, .5, 6, 240, SILVERY); v.light(x, z, 28, 130, GLEAM, 1.1, .2); } this.rings.push({ x, z, r: SILVER.mirror.r + 12, t: 0, T: .2, k: .8 }); break; }
      case 'mirrorgone': if (e.broke) { const a = S.p.a; this.burst('ag_smash', x, z + 2, 26, 0, true); this.glass(x, z, 30, a, 1.5, 230, true); for (let i = 0; i < 7; i++) { const q = a + (Math.random() - .5) * 2.4, s = 60 + Math.random() * 120; this.pieces.push({ n: 'ag_scrap', k: i % 3, x: x + (i % 2 ? 11 : -11), z, h: 6 + i * 6, vx: Math.sin(q) * s, vz: Math.cos(q) * s, vh: 60 + Math.random() * 120, f: i, w: (i % 2 ? 1 : -1) * (6 + Math.random() * 6), t: 0, L: 1.2, down: false }); } this.rings.push({ x, z, r: 58, t: 0, T: .26, k: 1 }); v.light(x, z, 30, 230, GLEAM, 1.9, .36); v.kick(5, .05); v.bite(.045); } else { this.glass(x, z, 13, 0, 3.1, 30, true); this.sunk.push({ x, z, t: 0 }); v.light(x, z, 24, 80, GLEAM, .6, .2); } break;
      case 'woundopen': /* a whole hand can open ten at once: two are shown in full, the others as a flash */ if (this.crowded('wound')) { this.burst('ag_kink', x, z + 2, 24, 1); this.shine(x, z, 24, 90, .8, .16); break; } this.burst('ag_wound', x, z + 2, 24, 0, true); this.rings.push({ x, z, r: e.r, t: 0, T: .24, k: 1 }); v.light(x, z, 24, 150, GLEAM, 1.4, .24); v.spray(x, z, 24, 0, 3.1, 10, 230, SILVERY); v.kick(2.5, .02); break;
      case 'silvercaught': this.caught = 0; if (e.full) { this.full = 0; v.light(x, z, 34, 120, GLEAM, 1.1, .3); this.rings.push({ x, z, r: 26, t: 0, T: .24, k: 1 }); } break;
      case 'handout': v.light(x, z, 30, 90 + e.n * 6, GLEAM, .8, .2); break;
    }
  }
  step(dt: number, S: Sim) {
    this.lights = 0; if (!S.silver.on) return; const v = this.v, p = S.p; this.tick++; this.flare += dt; this.caught += dt; this.full += dt;
    for (const b of S.silver.bolts) { let t = this.tracks.get(b.id); if (!t) this.tracks.set(b.id, t = { p: [b.x, b.z], seen: 0, heat: 0, k: b.k }); t.seen = this.tick; t.heat = heat(b); t.k = b.k; const q = t.p, n = q.length, x = q[n - 2], z = q[n - 1]; if (x === b.x && z === b.z) continue;
      /* straight on: the last corner moves along. A turn makes a new one */ if (n >= 4) { const a = Math.atan2(x - q[n - 4], z - q[n - 3]), c = Math.atan2(b.x - x, b.z - z); if (Math.abs(Math.sin(a - c)) < .05 && Math.cos(a - c) > 0) { q[n - 2] = b.x; q[n - 1] = b.z; continue; } } q.push(b.x, b.z); if (q.length > 40) q.splice(0, 2); }
    for (const [id, t] of this.tracks) if (t.seen !== this.tick) { this.leave(t, t.k === 'comet' ? .3 : .16, t.k === 'comet' ? 120 : t.k === 'shard' ? 20 : 44); this.tracks.delete(id); }
    const old = <T extends { t: number }>(L: T[], T: (q: T) => number) => { for (const q of L) q.t += dt; return L.filter(q => q.t < T(q)); }; this.traces = old(this.traces, q => q.T); this.panes = old(this.panes, () => .3); this.sunk = old(this.sunk, () => .42); this.rings = old(this.rings, q => q.T); this.bursts = old(this.bursts, q => { const F = v.a.fx[q.n]; return F.n / F.fps; });
    for (const g of this.pieces) { g.t += dt; if (g.down) continue; g.x += g.vx * dt; g.z += g.vz * dt; g.h += g.vh * dt; g.vh -= 430 * dt; g.f += g.w * dt; if (g.h <= 0) { g.h = 0; if (g.vh < -70) { g.vh *= -.3; g.vx *= .45; g.vz *= .45; g.w *= .5; } else { g.down = true; } } } this.pieces = this.pieces.filter(g => g.t < g.L);
    { const k = 1 - Math.exp(-dt * 9); this.lag[0] += (p.vx - this.lag[0]) * k; this.lag[1] += (p.vz - this.lag[1]) * k; }
    if (S.silver.has('a_rain') && p.wrath > 0 && (this.rainT -= dt) <= 0) { this.rainT = .022; const X = p.x + (Math.random() - .5) * 420, Z = p.z + (Math.random() - .5) * 420; if (v.bits.length < 600) v.bits.push({ x: X, z: Z, h: 130, vx: 26, vz: 0, vh: -420, l: 0, L: .3, c: SILVERY.slice(1, 4), s: 1, g: 0, b: false, t: .035 }); }
  }
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) { const A = S.silver; if (!A.on) return; for (const m of A.mirrors) put(m.x, m.z + 9, 26, 84, GLASS, (.5 + .8 * Math.max(0, 1 - m.rang / .25)) * Math.min(1, m.t * 4)); let n = 0; for (const b of A.bolts) if (b.k === 'comet' && n++ < 3) put(b.x, b.z + 4, 18, 96, GLEAM, .75); }
  ground(S: Sim, put: Put) {
    const A = S.silver, M = SILVER.mirror; if (!A.on) return; for (const m of A.mirrors) { const up = Math.min(1, m.t / .2), left = m.T - m.t, dim = left < 1.5 && Math.floor(left * 7) % 2 ? .35 : 1, k = Math.max(0, 1 - m.rang / .25); put(m.x, m.z, 0, 3, M.r * (1.5 - .5 * up), 0, .9 + k, 0, GLASS, (.5 + .5 * k) * dim); }
    for (const [q, w] of A.beams) { const dx = w.x - q.x, dz = w.z - q.z, l = Math.hypot(dx, dz); if (l > 20) put(q.x, q.z, Math.atan2(dx, dz), 10, 0, l, SILVER.beam.w, 1, GLASS, .13); }
    for (const r of this.rings) if (r.t > 0) { const k = r.t / r.T, e = 1 - (1 - k) ** 3; put(r.x, r.z, 0, 3, r.r * (.3 + .7 * e), 0, 2.4 * (1 - k) + .5, 0, GLASS, r.k * (1 - k * k)); }
    if (A.shelter < 1 && S.p.act !== 'dead') put(S.p.x, S.p.z, 0, 3, 14, 0, 1.1, 0, GLASS, .8);
  }
  /** A straight line `w` thick between two places on the screen, in as few rectangles as it takes. */
  private rod(x0: number, y0: number, x1: number, y1: number, w: number, c: string, a: number) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const v = this.v, dx = x1 - x0, dy = y1 - y0, u = Math.abs(dx), h = Math.abs(dy), o = w >> 1; if (Math.max(x0, x1) < -9 || Math.min(x0, x1) > v.R.W + 9 || Math.max(y0, y1) < -9 || Math.min(y0, y1) > v.R.H + 9) return;
    if (u >= h) { const n = h + 1; for (let i = 0; i < n; i++) { const p = Math.round(dx * i / n), q = Math.round(dx * (i + 1) / n), l = Math.max(1, Math.abs(q - p)); v.rect(x0 + Math.min(p, q), y0 + (dy < 0 ? -i : i) - o, l, w, c, a); } }
    else { const n = u + 1; for (let i = 0; i < n; i++) { const p = Math.round(dy * i / n), q = Math.round(dy * (i + 1) / n), l = Math.max(1, Math.abs(q - p)); v.rect(x0 + (dx < 0 ? -i : i) - o, y0 + Math.min(p, q), w, l, c, a); } }
  }
  /** Part of a way, measured back from its end: from `s0` to `s1` pixels behind it. */
  private band(P: number[], up: number, s0: number, s1: number, w: number, c: string, a: number) {
    const v = this.v; let i = P.length - 2, x = v.sx(P[i]), y = v.sy(P[i + 1], up), s = 0; for (i -= 2; i >= 0 && s < s1; i -= 2) { const X = v.sx(P[i]), Y = v.sy(P[i + 1], up), l = Math.hypot(X - x, Y - y); if (l > 0 && s + l > s0) { const k0 = Math.max(0, (s0 - s) / l), k1 = Math.min(1, (s1 - s) / l); this.rod(x + (X - x) * k0, y + (Y - y) * k0, x + (X - x) * k1, y + (Y - y) * k1, w, c, a); } s += l; x = X; y = Y; }
  }
  private long(P: number[]) { let s = 0; for (let i = 2; i < P.length; i += 2) s += Math.hypot(P[i] - P[i - 2], (P[i + 1] - P[i - 1]) * SP); return s; }
  /** The line a flight has left: white at first, then thin, and it runs out towards the corner it led to. */
  private trace(t: Trace, q: Queue, many: number) {
    const k = t.t / t.T, l = Math.min(t.most, this.long(t.p)) * (1 - Math.max(0, k - .3) / .7) + 1, z = Math.max(t.p[1], t.p[t.p.length - 1]), H = t.heat; q.push([z + 7, () => {
      if (H === 3) { if (k < .4) this.band(t.p, HIGH, 0, l * .6, 5, SILVERY[3], .8); this.band(t.p, HIGH, 0, l, k < .6 ? 3 : 1, SILVERY[k < .25 ? 1 : k < .6 ? 2 : 3], 1 - k * .4); return; }
      if (H < 0) { this.band(t.p, HIGH - 2, 0, l, 1, SILVERY[3], .7); return; } if (k < .3 && many < .6) this.band(t.p, HIGH, 0, l, 3, SILVERY[H > 1 ? 2 : 3], H > 0 ? .95 : .6); this.band(t.p, HIGH, 0, l, 1, SILVERY[k < .22 - .15 * many ? 0 : k < .55 - .3 * many ? (H > 0 ? 1 : 2) : 3 - (H > 1 ? 1 : 0)], 1 - .5 * k); }]);
  }
  private bolt(b: Bolt, q: Queue, many: number) {
    const v = this.v, F = v.a.fx, X = v.sx(b.x), up = b.k === 'shard' ? HIGH - 2 : b.k === 'home' ? HIGH + 5 : HIGH, Y = v.sy(b.z, up), foot = v.sy(b.z); if (X < -130 || X > v.R.W + 130 || foot < -90 || foot > v.R.H + 120) return; const T = this.tracks.get(b.id), P = T?.p, h = many > .5 ? Math.min(1, heat(b)) : heat(b);
    if (b.k === 'comet') { const F2 = F.ag_comet, i = F2.f[heading(b.a)][Math.floor(v.t * F2.fps + b.id) % F2.n]; q.push([b.z + 12, () => { v.rect(X - 8, foot - 1, 16, 4, '#0a0a14', .4); if (P) { this.band(P, up, 60, 128, 1, SILVERY[3], .8); this.band(P, up, 12, 96, 3, SILVERY[3], .9); this.band(P, up, 8, 66, 5, SILVERY[3], 1); this.band(P, up, 8, 52, 3, SILVERY[2], 1); this.band(P, up, 6, 34, 3, SILVERY[1], 1); } v.spr(i, X, Y, 0, foot, 1, 3); }]); return; }
    if (b.k === 'shard') { const G = F.ag_chip, i = G.f[b.id % 3][Math.floor(b.t * 26 + b.id) % 8]; q.push([b.z + 8, () => { if (P) { this.band(P, up, 3, 13, 1, SILVERY[1], .9); this.band(P, up, 13, 24, 1, SILVERY[3], .8); } v.spr(i, X, Y, 0, foot, 1, 3); }]); return; }
    if (b.k === 'home') { q.push([b.z + 8, () => { if (P) { this.band(P, up, 0, 16, 3, SILVERY[3], .7); this.band(P, up, 0, 14, 1, SILVERY[0], 1); this.band(P, up, 14, 34, 1, SILVERY[2], .9); this.band(P, up, 34, 54, 1, SILVERY[3], .7); } else v.rect(X - 1, Y - 1, 3, 3, SILVERY[0]); }]); return; }
    const i = F.ag_bolt.f[h][heading(b.a)], fresh = b.lit && b.t < .2 ? 1 - b.t / .2 : 0, L = (22 + h * 13) * (1 - .45 * many); q.push([b.z + 9, () => {
      if (many < .3) v.rect(X - 3, foot, 6, 2, '#0a0a14', .4); if (P) { if (fresh) { /* a fan of light out of the glass */ const w = many > .3 ? 3 : fresh > .5 ? 7 : 5; this.band(P, up, 4, 120 - 50 * many, w, SILVERY[3], .55 + .4 * fresh); this.band(P, up, 4, 90 - 40 * many, w > 3 ? 3 : 1, SILVERY[1], 1); } else if (h && many < .8) { this.band(P, up, 6, L * .8, 3, SILVERY[4 - h], .9); } this.band(P, up, 6, L * .55, 1, SILVERY[0], 1); this.band(P, up, L * .55, L, 1, SILVERY[h ? 1 : 2], .9); this.band(P, up, L, L * 1.5, 1, SILVERY[3], .8); }
      v.spr(i, X, Y, 0, foot, 1, 3); }]);
  }
  /** Whoever stands before the glass is seen in it, one row of pixels at a time, so that nothing of them leaves the pane. */
  private seen(i: number, x: number, gap: number, X: number, Y: number, foot: number, dim: number) {
    const v = this.v, f = v.a.frames[i]; if (!f) return; const left = Math.round(x) - f[4], top = Y - PANE.low - Math.round(gap * .4) - f[5]; for (let h = PANE.low; h <= PANE.top; h++) { const w = Math.max(0, Math.round(paneAt(h) - .4)) - 1, y = Y - h, row = y - top; if (row < 0 || row >= f[3] || w <= 0) continue; const a = Math.max(left, X - w), b = Math.min(left + f[2], X + w + 1); if (b > a) v.R.push(a, y, b - a, 1, f[0] + a - left, f[1] + row, .8 * dim, .78 * dim, 1.35 * dim, 1, 3, 0, foot); }
  }
  /** The lowest `k` rows of a picture: something that grows out of the floor. */
  private grown(i: number, x: number, y: number, k: number, who = 0, l = 1) { const v = this.v, f = v.a.frames[i], h = Math.min(f[3], Math.round(k)); if (h > 0) v.R.push(x - f[4], y - f[5] + f[3] - h, f[2], h, f[0], f[1] + f[3] - h, l, l, l * 1.04, 1, 0, 0, y, who); }
  private mirror(m: Sim['silver']['mirrors'][number], S: Sim, q: Queue) {
    const v = this.v, F = v.a.fx, X = v.sx(m.x), Y = v.sy(m.z), left = m.T - m.t, iron = F.ag_frame.f[0][0], tall = v.a.frames[iron][3], grow = Math.min(1, Math.max(0, m.t - .04) / .2), up = tall * (1 - (1 - grow) ** 2.4); if (X < -60 || X > v.R.W + 60 || Y < -20 || Y > v.R.H + 90) return;
    /* its light on the floor before it */ v.spr(F.ag_pool.f[0][0], X, Y + 3, 0, Y, .3 * grow + .4 * Math.max(0, 1 - m.rang / .2), 3); v.mass(iron, X, Y);
    const folk = v.folk.filter(o => Math.abs(o[1] - X) < 26 && o[2] > Y - 1 && o[2] - Y < 34).slice(0, 3), hx = v.sx(S.p.x), hy = v.sy(S.p.z), me = Math.abs(hx - X) < 24 && hy > Y - 1 && hy - Y < 40 && S.p.act !== 'dead';
    q.push([m.z, () => {
      v.rect(X - 17, Y - 1, 36, 4, '#08070e', .5 * grow); const G = F.ag_glass, k = Math.floor((v.t + m.id * .37) * G.fps) % G.n; if (m.t < .05) v.spr(F.ag_light.f[0][0], X, Y, 0, Y, 1, 3); else { v.spr(G.f[0][k], X, Y, 0, Y, 1, 3); for (const o of folk) this.seen(o[0], o[1], o[2] - Y, X, Y, Y, .9); if (me) this.seen(v.heroLast, hx, hy - Y, X, Y, Y, 1.15); }
      const hot = Math.max(0, 1 - (m.t - .05) / .3), rang = Math.max(0, 1 - m.rang / .24), l = Math.max(hot, rang); if (m.t >= .05 && l > 0) { v.spr(F.ag_light.f[0][l > .62 ? 0 : l > .34 ? 1 : 2], X, Y, 0, Y, 1, 3); }
      if (left < 1.5) v.spr(F.ag_crack.f[0][left < .45 ? 2 : left < 1 ? 1 : 0], X, Y, 0, Y, 1, 3); this.grown(iron, X, Y, up, 4, 1 + .8 * rang); }]);
  }
  /** The line of light between two mirrors: taut, with a gleam that runs along it. */
  private beam(a: { x: number; z: number; t: number }, b: { x: number; z: number; t: number }, q: Queue) {
    const v = this.v, h = PANE.spring - 1, grow = Math.min(1, Math.max(0, Math.min(a.t, b.t) - .15) / .14); if (grow <= 0) return; const l = Math.hypot(b.x - a.x, (b.z - a.z) * SP), n = Math.max(1, Math.round(l / 34)), hot = Math.max(0, 1 - this.flare / .16), y = (u: number) => v.sy(a.z + (b.z - a.z) * u, h), x = (u: number) => v.sx(a.x + (b.x - a.x) * u);
    for (let i = 0; i < n; i++) { const u0 = i / n * grow, u1 = (i + 1) / n * grow, z = a.z + (b.z - a.z) * (u0 + u1) / 2; q.push([z, () => { const x0 = x(u0), y0 = y(u0), x1 = x(u1), y1 = y(u1); this.rod(x0, y0, x1, y1, 5 + (hot > .5 ? 2 : 0), SILVERY[3], .5 + .4 * hot); this.rod(x0, y0, x1, y1, 3, SILVERY[hot > .3 ? 1 : 2], .95); this.rod(x0, y0, x1, y1, 1, SILVERY[0], 1); /* the gleam */ const at = (v.t * 260 + i * 0) % 90, s0 = u0 * l, s1 = u1 * l; for (let s = at - 90; s < s1; s += 90) { const p = Math.max(s0, s), r = Math.min(s1, s + 13); if (r > p) this.rod(x(p / l), y(p / l), x(r / l), y(r / l), 3, SILVERY[0], 1); } }]); }
  }
  /** What he holds: silver standing in an arc behind his shoulders. When he can hold no more it lines up and shines. */
  private hand(S: Sim, q: Queue) {
    const v = this.v, A = S.silver, n = A.hand, p = S.p; if (!n || p.act === 'dead') return; const F = v.a.fx.ag_held, full = A.full || n >= A.holds, on = A.full, X = v.sx(p.x), Y = v.sy(p.z), step = Math.min(.36, 2.7 / Math.max(1, n - 1)), pop = Math.max(0, 1 - this.caught / .16), flash = this.full < .16, R = (on ? 25 + 3 * pop : 23) + Math.max(0, n - 8) * .7, dx = Math.max(-5, Math.min(5, -this.lag[0] * .035)), dy = Math.max(-3, Math.min(3, -this.lag[1] * .02));
    q.push([p.z - .7, () => { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * step, far = Math.abs(a), bob = full ? 0 : Math.sin(v.t * 3.4 + i * 1.7) * 1.4, r = R + bob + (i === n - 1 ? pop * 5 : 0), x = X + Math.round(Math.sin(a) * r + dx * (.5 + far * .4)), y = Y - 25 - Math.round(Math.cos(a) * r * .92 - dy), glint = on && Math.floor(v.t * 22) % (n + 9) === i; v.spr(F.f[on || pop > 0 && i === n - 1 ? 1 : 0][Math.max(0, Math.min(12, Math.round(6 + a / 1.9 * 6)))], x, y, flash || glint ? .8 : 0, Y, 1, 3); } }]);
  }
  /** Silver sticking in a big enemy, one nick for each bolt. The next one after the last opens it. */
  private nicks(S: Sim, q: Queue) {
    const v = this.v; for (const e of S.en) { const w = e.silver; if (!w || w.t <= S.t || e.dead >= 0 || e.st === 'rise') continue; const big = e.f.id === 'boss' || e.f.id === 'hearse' || e.f.id === 'brute' || e.f.id === 'pall' || e.f.id === 'thur' || !!e.elite; if (!big) continue; const X = v.sx(e.x), Y = v.sy(e.z), tall = (CROWN[e.f.id]?.[0] ?? 37) + (e.elite ? 26 : e.f.id === 'boss' ? 14 : 22), N = SILVER.wound.n - 1, x0 = X - Math.round(N * 5 / 2) + 1, last = w.t - S.t < .8 && Math.floor(v.t * 10) % 2; if (X < -20 || X > v.R.W + 20) continue;
      q.push([e.z + 30, () => { for (let i = 0; i < N; i++) { const x = x0 + i * 5, y = Y - tall; v.rect(x - 1, y - 1, 5, 9, '#0a0816', .9); if (i < w.n) { v.rect(x, y, 3, 2, SILVERY[last ? 2 : 1]); v.rect(x + 1, y, 1, 7, SILVERY[last ? 2 : 0]); v.rect(x + 1, y + 5, 1, 2, SILVERY[2]); } else v.rect(x + 1, y + 1, 1, 5, SILVERY[4]); } }]); }
  }
  draw(S: Sim, all: Queue) {
    const v = this.v, A = S.silver; if (!A.on) return; const q = v.hushed(all, 0, .3), low = v.hushed(all, 0, .6), many = Math.max(0, Math.min(1, (A.bolts.length - 24) / 50)), F = v.a.fx;
    /* what lies on the floor already is under everybody */ for (const g of this.pieces) { const X = v.sx(g.x), Y = v.sy(g.z), i = F[g.n].f[g.k][((Math.floor(g.f) % 8) + 8) % 8]; if (X < -20 || X > v.R.W + 20 || Y < -60 || Y > v.R.H + 60) continue; const a = Math.min(1, (g.L - g.t) / .25), Y2 = Y - Math.round(g.h); if (g.down) { const l = Math.sin(v.t * 9 + g.k * 2 + g.x) > .8 ? 1 : .55; v.spr(i, X, Y2, 0, Y, a, 3, l, l, l); } else low.push([g.z, () => v.spr(i, X, Y2, 0, Y, a, 3)]); }
    for (const o of this.sunk) { const i = F.ag_frame.f[0][0], X = v.sx(o.x), Y = v.sy(o.z), k = Math.round((o.t / .42) ** 1.6 * v.a.frames[i][3]); all.push([o.z, () => { v.rect(X - 17, Y - 1, 36, 4, '#08070e', .4); v.sink(i, X, Y, k, 0, 1, 1, 1); }]); }
    for (const f of this.panes) { if (f.t < 0 || f.t > DROP) continue; const u = f.t / DROP, X = v.sx(f.x), Y = v.sy(f.z), h = Math.round(ABOVE * (1 - u * u)), i = F.ag_light.f[0][0]; all.push([f.z, () => { for (const [k, a] of [[34, .2], [18, .45]] as const) v.spr(F.ag_light.f[0][1], X, Y - h - Math.round(k * u), 0, Y, a, 3); for (const x of [-9, -5, 6, 9]) v.rect(X + x, Y - h - 40 - 60 * u, 1, 40 + 50 * u, SILVERY[2], .7); v.spr(i, X, Y - h, 0, Y, 1, 3); }]); }
    for (const m of A.mirrors) this.mirror(m, S, all); for (const [a, b] of A.beams) this.beam(a, b, q); for (const t of this.traces) this.trace(t, low, many); for (const b of A.bolts) this.bolt(b, q, many); this.hand(S, all); this.nicks(S, all);
    for (const f of this.bursts) { const G = F[f.n], X = v.sx(f.x), Y = v.sy(f.z); (f.loud ? all : low).push([f.z + (f.n === 'ag_kink' ? 24 : 10), () => v.spr(G.f[f.d][Math.min(G.n - 1, Math.floor(f.t * G.fps))], X, Y - f.h, 0, Y, 1, 3)]); }
  }
}
void TAU; void SHEEN; export type { En };
