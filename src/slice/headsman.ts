import { behindThreats, EDGE } from './impact';
// The Headsman on the screen. The rules are in src/sim/headsman.ts, the pictures in tools/bake/slice/chalk.ts.
// Everything of his is ivory, the one colour no god has and no warning uses: chalk on a neck, the cut along it, the light on his edges.
import { type En, type Ev, type Sim, LUNGE, TAU } from '../sim/sim'; import { GIFT, LINE } from '../sim/ways'; import type { Echo } from '../sim/headsman'; import type { View } from './view'; import type { Put } from './miracles'; import { nearest, SHADE } from './sizes';
type Queue = import('./view').Queue; type RGB = [number, number, number];
export const IVORY = ['#ffffff', '#f2ecd9', '#cdc5b0', '#8d877a'], LIGHT: RGB = [1.35, 1.25, 1.02], CHALK: RGB = [.95, .92, .85], DUSK: RGB = [.055, .05, .09];
/** What comes off, and how high the neck is over the feet. A giant has only its sack. */
const HEAD: Record<string, string> = { skel: 'skull', archer: 'skull', wraith: 'hood', priest: 'skull', brute: 'skull', pall: 'skull', thur: 'beak' }, NECK: Record<string, number> = { skel: 27, archer: 27, wraith: 26, priest: 30, brute: 40, pall: 34, thur: 36, hearse: 36, boss: 62, ringer: 62 };
const sixteenth = (a: number) => ((Math.round(a / (TAU / 16)) % 16) + 16) % 16;
type Edge = { x: number; z: number; h: number; side: number };
export class Axeman {
  private poised: Edge | null = null;
  get executing() { return this.poised !== null; }
  private blades: (Edge & { start: number })[] = [];

  // Choose a real collar near the middle of the marked pack. Snapshot it before
  // the physical blow can kill the front rank and remove their chalk.
  private raise(S: Sim, big: number): Edge | null {
    if (!S.axe.on) return null;
    const r = S.axe.reach(big), p = S.p;
    const marked = S.en.filter(e => e.dead < 0 && !e.gate && e.line &&
      Math.hypot(e.x - p.x, e.z - p.z) < r + e.f.r);
    if (marked.length < 3) return null;
    let x = 0, z = 0;
    for (const e of marked) { x += e.x; z += e.z; }
    x /= marked.length; z /= marked.length;
    // Bias the hilt away from the knight as he steps into the cut.
    x += Math.sign(x - p.x) * 24;
    const distance = (e: En) => (e.x - x) ** 2 + (e.z - z) ** 2;
    const neck = marked.reduce((a,b) => distance(a) < distance(b) ? a : b);
    return { x: neck.x, z: neck.z, side: neck.x < p.x ? 1 : 0, h: NECK[neck.f.id] ?? 27 };
  }
  private v: View; constructor(v: View) { this.v = v; }
  /** When each neck got its newest line, and when it was last cut. */ private drawn = new WeakMap<En, number>(); private count = { n: 0, t: 0, x: 0, z: 0 }; private cuts = 0;
  /** An arc of chalk running out over the floor. */ private arcs: { x: number; z: number; a: number; half: number; r: number; t: number }[] = []; /** The second Headsman after his blow has fallen. */ private after: { q: Pick<Echo, 'act' | 'x' | 'z' | 'a'>; t: number }[] = [];
  reset() { this.poised = null; this.blades = []; this.arcs = []; this.after = []; this.count = { n: 0, t: 0, x: 0, z: 0 }; }
  private who(S: Sim, id: number) { return S.en.find(e => e.id === id); }
  private fall() {
    const blade = this.poised, v = this.v;
    if (!blade) return;
    this.poised = null;
    this.blades.push({ ...blade, start: v.t });
    v.light(blade.x, blade.z, blade.h, 106, LIGHT, 1.15, .16);
    v.spray(blade.x, blade.z, blade.h, (blade.side ? -1 : 1) * Math.PI / 2, .28, 9, 235, IVORY);
  }
  // Evensong finds its last target at the end of the thrust.
  private untilCut(S: Sim) {
    return (S.atk('atk3').hit + (S.arm === 'g_even' ? LUNGE.go : 0)) / S.atkSpeed() - S.p.at;
  }
  event(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e; switch (e.k) {
      case 'swing': this.poised = e.n === 3 ? this.raise(S, e.big ?? 0) : null; break;
      case 'slam': this.fall(); break;
      case 'line': { const f = this.who(S, e.en); if (f) this.drawn.set(f, v.t); break; }
      case 'chalk': this.arcs.push({ x, z, a: e.a, half: e.half, r: e.r, t: 0 }); break;
      case 'axe': { const f = this.who(S, e.en), big = f?.f.id === 'brute' || f?.f.id === 'boss', h = NECK[f?.f.id ?? 'skel'] ?? 27; v.add(big ? 'severX' : 'sever', x, z + 2, h, Math.floor(Math.random() * 3), 't'); if (this.cuts++ < 6) v.spray(x, z, h, (Math.random() < .5 ? 1 : -1) * Math.PI / 2, .35, 5, 230, IVORY); v.light(x, z, h, big ? 120 : 74, LIGHT, .9, .16); break; }
      case 'headoff': { const c = HEAD[e.id]; this.count = { n: e.n, t: v.t, x: S.p.x, z: S.p.z }; if (!c || !v.parts) break; const a = Math.random() * TAU; v.gibs.push({ c: 'b_' + c, x, z, h: NECK[e.id] + 6, vx: Math.sin(a) * 26, vz: Math.cos(a) * 26, vh: 225 + Math.random() * 70, t: 0, L: 2.6, f: Math.random() * 8, w: (Math.random() < .5 ? -1 : 1) * (11 + Math.random() * 7), down: false, tint: [1.25, 1.2, 1.12], trail: ['#f2ecd9', '#8d877a', '#4a4640'], k: 0 }); break; }
      case 'reckon': if (S.arm === 'g_even') this.fall(); v.bite(.02 + Math.min(.05, e.n * .006)); v.kick(Math.min(6, 1 + e.n * .4)); v.light(x, z, 20, 120 + e.r * .6, LIGHT, .7 + Math.min(.6, e.n * .05), .3); break;
      case 'thud': v.add('spark', x, z + 2, 26, 0, 't'); v.spray(x, z, 26, Math.random() * TAU, 3, 5, 130, IVORY); break;
      case 'slab': { v.add('puff', x - 16, z + 2); v.add('puff', x + 16, z + 2); v.add('puff', x, z + 5); v.kick(4, .03); v.light(x, z, 14, e.r * 2.2, LIGHT, 1.1, .25); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + Math.random() * .4, q = 60 + Math.random() * 90; v.gibs.push({ c: i % 3 ? 'b_grit' : 'b_chip', x: x + Math.sin(a) * 14, z: z + Math.cos(a) * 12, h: 3, vx: Math.sin(a) * q, vz: Math.cos(a) * q, vh: 90 + Math.random() * 110, t: 0, L: .6 + Math.random() * .4, f: i, w: 13, down: false, tint: [1, 1, 1], trail: null, k: 0 }); } break; }
      case 'shade': v.light(x + Math.sin(e.a) * 50, z + Math.cos(e.a) * 50, 10, 120, LIGHT, .5, .3); break;
      case 'follow': v.burst(x, z, 26, 8, IVORY, 50, -30, .4); break;
      case 'still': v.kick(5, .05); v.light(x, z, 40, 420, LIGHT, 1.2, .35); break;
      case 'twin': { const third = e.act === 'atk3'; this.after.push({ q: { act: e.act, x, z, a: e.a }, t: 0 }); const d = ((Math.round(e.a / (TAU / 8)) % 8) + 8) % 8; v.add(third ? 'cleave' : e.act === 'atk1' ? 'slash' : 'back', x, z, 0, d); const f = v.fx[v.fx.length - 1]; if (f) { f.t = third ? .1 : .06; f.c = [.62, .6, .72]; } if (third) { v.kick(2); v.add('puff', x + Math.sin(e.a) * 26, z + Math.cos(e.a) * 26); } break; }
    }
  }
  step(dt: number, S: Sim) {
    if (this.poised && (S.p.act !== 'atk3' || this.untilCut(S) <= 0)) this.poised = null;
    if (this.blades.length) this.blades = this.blades.filter(b => (this.v.t - b.start) * EDGE.fps < EDGE.frames - EDGE.strike);
    this.cuts = 0; for (const a of this.arcs) a.t += dt; this.arcs = this.arcs.filter(a => a.t < .26); for (const a of this.after) a.t += dt; this.after = this.after.filter(a => a.t < .22);
    const c = this.count; if (c.n && this.v.t - c.t > .22) { if (c.n >= 5) this.v.pop(S.p.x, S.p.z, `${c.n} HEADS`, '#f2ecd9'); c.n = 0; }
    for (const s of S.axe.shades) if (Math.random() < dt * 30) this.v.spray(s.x, s.z, 3, s.a + Math.PI, .9, 1, 70, IVORY.slice(1));
  }
  ground(S: Sim, put: Put) {
    for (const s of S.axe.slabs) if (s.off < 0) put(s.x, s.z, 0, 3, s.r * Math.min(1, s.t / .15), 0, 1.1, 0, CHALK, .5);
  }
  /** The chalk on one neck, over the body it belongs to. `dx`, `dy` is how far that body leans. */
  collar(e: En, x: number, y: number, mid: number, dx: number, dy: number) {
    const v = this.v, n = e.line ?? 0; if (!n || e.dead >= 0) return; const big = e.f.id === 'brute' || e.f.id === 'boss' ? 1 : 0, since = v.t - (this.drawn.get(e) ?? -9), f = since < .1 ? 2 + n : n === LINE.most && (v.t * 1.6 + e.id * .37) % 1 < .14 ? 6 : n - 1;
    v.spr(v.a.fx.chalk.f[big][f], x + mid + Math.round(dx), y - (NECK[e.f.id] ?? 27) + Math.round(dy), 0, y, 1, 3);
  }
  draw(S: Sim, q: Queue, heroLayer = S.p.z) {
    const v = this.v, F = v.a.fx, A = v.a.chars.blade, H = S.axe;
    const edge = (b: Edge, frame: number) => {
      if (frame < 0 || frame >= EDGE.frames) return;
      const id = F.execution.f[b.side][frame], f = v.a.frames[id];
      const layer = behindThreats(S, b.z + 60, b.x - f[4] + f[2]/2, b.z*.616 - b.h - f[5] + f[3], f[2], f[3], heroLayer);
      const X = v.sx(b.x), Y = v.sy(b.z);
      q.push([layer, () => v.spr(id, X, Y - b.h, 0, Y, Math.min(1, .52 + frame * .25), 3)]);
    };
    if (this.poised) {
      const remaining = this.untilCut(S);
      edge(this.poised, EDGE.strike - Math.ceil(remaining * EDGE.fps));
    }
    for (const b of this.blades) edge(b, EDGE.strike + Math.floor((v.t - b.start) * EDGE.fps));
    for (const a of this.arcs) { /* the chalk flies: an arc of short strokes that thins as it goes */ const k = a.t / .26, r = 34 + (a.r - 34) * (1 - (1 - k) ** 2), n = Math.max(5, Math.round(a.half * r / 26)), c = IVORY[k < .35 ? 1 : k < .7 ? 2 : 3], X = v.sx(a.x), Y = v.sy(a.z, 14); q.push([a.z + 200, () => { for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, g = a.a + u * a.half, len = (1 - k) * .5 * a.half / n + .012; let px = 0, py = 0; for (let j = 0; j <= 8; j++) { const w = g + (j / 4 - 1) * len, x = Math.round(X + Math.sin(w) * r), y = Math.round(Y + Math.cos(w) * r * .616); if (j) v.rect(Math.min(px, x), Math.min(py, y), Math.abs(x - px) + 1, Math.abs(y - py) + 1, c); px = x; py = y; } } }]); }
    for (const s of H.shades) { const i = F['shade_' + nearest(SHADE, s.w / SHADE[0])].f[sixteenth(s.a)][Math.floor(v.t * 14) % 4]; v.spr(i, v.sx(s.x), v.sy(s.z), 0, v.sy(s.z), 1, 3); }
    for (const h of H.heads) { const k = Math.min(1, h.t / h.dur), c = v.a.chars['b_' + (HEAD[h.id] ?? 'skull')].idle, i = c.f[0][Math.floor(h.t * 26) % c.n], up = 27 + Math.sin(k * Math.PI) * 20, X = v.sx(h.x), Y = v.sy(h.z); q.push([h.z + 6, () => { for (let j = 1; j <= 5; j++) { const u = Math.max(0, k - j * .05), x = v.sx(h.x0 + (h.e.x - h.x0) * u), y = v.sy(h.z0 + (h.e.z - h.z0) * u, 27 + Math.sin(u * Math.PI) * 20); if (u > 0) v.rect(x - 1, y - 1, j < 3 ? 3 : 2, j < 3 ? 3 : 2, IVORY[Math.min(3, j >> 1)]); } v.spr(i, X, Y - up, 0, Y, 1, 3, 1.12, 1.08, 1); }]); }
    for (const s of H.slabs) { /* it hangs over the place, sways a little, and gleams when you are about to leave */ const X = v.sx(s.x), Y = v.sy(s.z), D = GIFT.slab.drop, up = s.off < 0 ? 66 + (1 - Math.min(1, s.t / .16)) * 26 : s.off < D ? 66 * (1 - (s.off / D) ** 2) : 0, g = (s.t * 1.3) % 1, f = s.off < 0 ? (g < .07 ? 1 : g < .14 ? 2 : 0) : s.off < D ? 3 : s.off < .42 ? 4 : s.off < .56 ? 5 : 6; q.push([s.z + (s.off < 0 ? 30 : 4), () => { if (f < 5) v.line(F.hang.f[0][f], X, Y - Math.round(up), Y, CHALK, s.off < 0 ? .9 : 1); v.spr(F.hang.f[0][f], X, Y - Math.round(up), 0, Y, 1, 3); }]); }
    /* the second Headsman: your own shape, all shadow, with a lit edge */ const him = (act: Echo['act'], x: number, z: number, a: number, k: number, fade: number) => { const n = act === 'atk3' && S.arm === 'g_even' ? 'lunge' : act === 'atk3' && S.arm === 'g_hush' ? 'fell' : act, P = A[n], d = ((Math.round(a / (TAU / 8)) % 8) + 8) % 8, i = P.f[d][Math.max(0, Math.min(P.n - 1, Math.floor(k * P.n)))], X = v.sx(x), Y = v.sy(z); q.push([z - .6, () => { v.line(i, X, Y, Y, fade < .5 ? [.95, .92, .85] : [.55, .53, .48]); v.spr(i, X, Y, 0, Y, 1, 4, ...DUSK); }]); };
    for (const e of H.echoes) { const c = S.atk(e.act), w = GIFT.twin.late / S.atkSpeed(); him(e.act, e.x, e.z, e.a, c.hit / c.T * (1 - Math.max(0, e.t) / w), 0); } for (const o of this.after) { const c = S.atk(o.q.act); if (o.t < .15 || Math.floor(o.t * 40) % 2) him(o.q.act, o.q.x, o.q.z, o.q.a, Math.min(.99, c.hit / c.T + o.t * 1.4), o.t / .22); }
  }
}
