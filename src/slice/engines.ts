// The second five miracles on the screen: Burning Wheel, The Heavy Hand, The Splinter, Blood Mirror, Hands of the Dead, and what they become.
// The rules are in src/sim/engines.ts, the pictures in tools/bake/slice/engines.ts. Same law as the first five: the fight must still be readable with all of them going.
// So: nothing of yours on the floor is red, whatever would cover the hero turns to glass, and everything is gone a quarter of a second after it has done its work.
import { type En, type Ev, type Sim, TAU } from '../sim/sim'; import { FIST, HANDS, STAR } from '../sim/engines'; import type { View } from './view'; import { ray, type Put } from './miracles'; import { nearest, PALMS, SWEEP, WHEELS } from './sizes';
type RGB = [number, number, number]; type Queue = import('./view').Queue; type Pit = Sim['eng']['graves'][number];
const turn = (a: number, n: number) => ((Math.round(a / (TAU / n)) % n) + n) % n, hex = (c: string): RGB => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) as RGB;
const FIRE: RGB = [1.7, .75, .28], LAW: RGB = [.85, 1.05, 2], COLD: RGB = [.5, 1.3, 1.5], GORE: RGB = [1.7, .32, .34], GREEN: RGB = [.55, 1.1, .4], MOSS: RGB = [.1, .2, .08], /** Bone lit from below by the green of the grave: a skeleton that walks is never this colour. */ DEAD: RGB = [.72, .84, .6];
const EMBERS = ['#fff6d8', '#ffc35c', '#f0762a', '#a83427'], LIGHTS = ['#ffffff', '#eaf3ff', '#a9c8ff', '#5b6fd0'], RIMES = ['#ffffff', '#bdf2ee', '#6fd0d8', '#2f8a9e'], DROPS = ['#ef6a62', '#c0283a', '#7c1424', '#3d0a1c'], SOIL = ['#6d5440', '#4a382d', '#2c2220'], GLOW = hex('#8fd05a'), ICE = hex('#6fd0d8'), BLUE = hex('#8fa9ee'), PALE = hex('#dcebff');
/** The hand is in the picture for the last `drop` seconds of its fall, from `high` up; it lies `rest` seconds and is gone `gone` later. */
const PALM = { drop: .13, high: 230, rest: .1, gone: .2 };
/** How long a likeness takes to come apart. */
const LOSE = .14;
interface Reach { x: number; z: number; d: number; v: number; late: number; ph: number }
export class Marvels {
  private v: View; constructor(v: View) { this.v = v; }
  private t = 0; private n = 0; private dig = 0; private tick = 0; private spin = new WeakMap<object, { f: number; ran: number }>(); private been = new Map<object, { x: number; z: number; t: number }[]>(); private hands = new WeakMap<object, Reach[]>(); /** Whoever the earth has taken: no bones are thrown. */ taken = new Set<number>();
  reset() { this.taken.clear(); this.been.clear(); }

  // ---------------------------------------------------------------- what happened
  event(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e; switch (e.k) {
      case 'hit': if (e.src === 'wheel' && this.n++ < 5) v.spray(x, z, 14, Math.atan2(x - S.p.x, z - S.p.z), 1.6, 5, 160, EMBERS); else if (e.src === 'hands' && this.n++ < 5) v.spray(x, z, 8, Math.random() * TAU, 3, 3, 80, ['#ede2bb', '#9d8562', '#4a382d']); break;
      case 'rolls': v.light(x, z, 16, 150, FIRE, 1.1, .3); for (const s of [-1, 1]) v.add('puff', x + s * 7, z + 2); v.spray(x, z, 6, e.a + Math.PI, .9, 10, 130, EMBERS); break;
      case 'turned': v.spray(x, z, 6, Math.atan2(x - S.p.x, z - S.p.z), .8, 8, 130, EMBERS); v.add('puff', x, z + 1); break;
      case 'rally': v.add('peal', x, z, 16, 0, 't'); this.tint([1.5, .95, .5]); v.light(x, z, 16, 130 + e.k2 * 20, FIRE, 1.1 + e.k2 * .15, .24); v.shove(e.a, 2.4 + e.k2 * .4); v.bite(.035); v.spray(x, z, 14, e.a, .7, 12 + e.k2 * 3, 260, EMBERS); break;
      case 'embers': v.light(x, z, 18, 70, FIRE, .5, .12); break;
      case 'singe': if (this.n++ < 8) v.spray(x, z, 14, Math.random() * TAU, 3, 4, 90, EMBERS); break;
      case 'fist': this.fist(e, S); break;
      case 'flick': v.spray(x, z, 18, e.a, .4, 6, 200, RIMES); break;
      case 'splint': v.add('chip', x, z + 2, 16, turn(e.a, 4) % 2, 's'); if (this.n++ < 6) v.spray(x, z, 16, e.a, .6, 4, 170, RIMES); break;
      case 'prism': v.light(x, z, 18, 110, COLD, 1.1, .2); for (let i = 0; i < 3; i++) v.spray(x, z, 18, i / 3 * TAU + e.a, .12, 7, 230, RIMES); break;
      case 'star': v.light(x, z, 18, e.r * 1.9, COLD, 1.4, .5); v.kick(3); v.burst(x, z, 6, 16, RIMES, 120, 170, .5); break;
      case 'hall': v.light(x, z, 18, 170, GORE, .9, .35); break;
      case 'mirrored': { const third = e.act === 'atk3', hall = S.eng.twins.some(q => q.hall && q.x === x && q.z === z), size = nearest(SWEEP, e.r / 58), n = (hall ? 'back' : third ? 'cleave' : e.act === 'atk1' ? 'slash' : 'back') + ((hall || !third) && size ? '_' + size : ''); v.add(n, x, z, 0, turn(e.a, 8)); /* rose and not red: red on the floor and in the air belongs to whoever wants to kill you */ this.tint(hall ? [.78, .46, 1.05] : [.95, .54, 1.25], hall ? .09 : .05); if (this.n++ < 4) v.spray(x + Math.sin(e.a) * 24, z + Math.cos(e.a) * 24, 16, e.a, .7, 6, 180, DROPS); if (hall) v.kick(2); break; }
      case 'graves': v.light(x, z, 6, e.r * 2.4, GREEN, 1, .5); this.dirt(x, z, e.r, e.pit ? 34 : 14); if (e.pit) v.kick(3); break;
      case 'grip': if (this.dig++ < 5) this.dirt(x, z, 8, 4); break;
      case 'wrung': v.add('spark', x, z + 3, 12, 0, 't'); v.spray(x, z, 10, Math.random() * TAU, 3, 5, 150, ['#ffffff', '#ede2bb', '#9d8562', '#5f8f45']); break;
      case 'sealed': v.light(x, z, 8, e.r * 2.6, GREEN, 1.3, .45); v.kick(6); v.quake(x, z, 3, e.r * 1.5); this.dirt(x, z, e.r, 46); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; v.add('puff', x + Math.sin(a) * e.r * .8, z + Math.cos(a) * e.r * .8); } break;
      case 'under': this.taken.add(e.en); break;
    }
  }
  /** Colours the effect that was added last, and starts it `t` seconds in. */
  private tint(c: RGB, t = 0) { const f = this.v.fx[this.v.fx.length - 1]; if (f && f.t === 0) { f.c = c; f.t = t; } }
  /** Earth thrown up from inside a circle. */
  private dirt(x: number, z: number, r: number, n: number) { const v = this.v; for (let i = 0; i < n && v.bits.length < 640; i++) { const a = Math.random() * TAU, d = r * Math.sqrt(Math.random()), q = 14 + Math.random() * 40; v.bits.push({ x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, h: 2, vx: Math.sin(a) * q, vz: Math.cos(a) * q, vh: 70 + Math.random() * 110, l: 0, L: .4 + Math.random() * .3, c: SOIL, s: Math.random() < .5 ? 2 : 1, g: 380, b: true }); } }
  private fist(e: Ev, S: Sim) {
    const v = this.v, { x, z, r } = e, big = r > 60; v.kick(big ? 9 : 6, big ? .05 : .035); v.light(x, z, 30, r * 3.6, LAW, 1.7, .38); v.quake(x, z, big ? 5 : 4, r * 2.2); v.add('crack', x, z, 0, 0, 'g'); this.tint([.8, 1, 1.9]); /* of three blows on one spot only the last lights up the floor */ const last = !S.eng.falls.some(f => !f.done && f.x === x && f.z === z); if (last) v.blast(x, z, r * 1.15, 'storm', 's');
    for (let i = 0, n = big ? 14 : 9; i < n; i++) { const a = (i + Math.random() * .5) / n * TAU; v.add('puff', x + Math.sin(a) * r * .85, z + Math.cos(a) * r * .85); } for (let i = 0; i < (big ? 26 : 16); i++) { const a = Math.random() * TAU; v.spray(x + Math.sin(a) * r * .7, z + Math.cos(a) * r * .7, 3, a, .3, 1, 260, LIGHTS); }
  }

  // ---------------------------------------------------------------- time
  step(dt: number, S: Sim) {
    const v = this.v, E = S.eng; this.t += dt; this.n = this.dig = 0;
    for (const w of E.wheels) { /* six pictures to an eighth of a turn. It never skips more than two, or it would seem to roll backwards */ const s = this.spin.get(w) ?? { f: 0, ran: w.ran }; s.f += Math.min((w.ran - s.ran) / (E.wheelR * TAU / 8) * 6, dt * 120); s.ran = w.ran; this.spin.set(w, s); this.trace(w, w.x, w.z, .16); if (Math.random() < dt * 46) v.bits.push({ x: w.x - Math.sin(w.a) * 8, z: w.z - Math.cos(w.a) * 8, h: 4 + Math.random() * 26, vx: -Math.sin(w.a) * 50 + (Math.random() - .5) * 40, vz: -Math.cos(w.a) * 50 + (Math.random() - .5) * 40, vh: 20 + Math.random() * 40, l: 0, L: .35 + Math.random() * .3, c: ['#ffc35c', '#f0762a', '#a83427', '#4a1420'], s: Math.random() < .35 ? 2 : 1, g: -20, b: false }); }
    for (const s of E.shards) this.trace(s, s.x, s.z, .2); for (const [k, L] of this.been) { while (L.length && this.t - L[0].t > .26) L.shift(); if (!L.length) this.been.delete(k); }
    if ((this.tick -= dt) <= 0) { this.tick = .07; for (const g of E.graves) if (g.t < HANDS.rise + g.T && Math.random() < .7) { const a = Math.random() * TAU, d = g.r * Math.sqrt(Math.random()) * .8; v.bits.push({ x: g.x + Math.sin(a) * d, z: g.z + Math.cos(a) * d, h: 1, vx: 0, vz: 0, vh: 22 + Math.random() * 20, l: 0, L: .5 + Math.random() * .4, c: ['#f0f7c0', '#a9cb6a', '#5f8f45', '#2c4a2c'], s: 1, g: -8, b: false }); } }
    /* a likeness comes apart into drops */ for (const q of E.twins) if (q.t > q.T + (q.hall ? .05 : .3 - LOSE) && Math.random() < dt * (q.hall ? 40 : 90)) v.bits.push({ x: q.x + (Math.random() - .5) * 16, z: q.z + 1, h: 4 + Math.random() * 32, vx: Math.sin(q.a) * 20, vz: Math.cos(q.a) * 20, vh: 10, l: 0, L: .35 + Math.random() * .2, c: DROPS, s: Math.random() < .5 ? 2 : 1, g: 320, b: true });
  }
  private trace(k: object, x: number, z: number, keep: number) { let L = this.been.get(k); if (!L) this.been.set(k, L = []); L.push({ x, z, t: this.t }); while (this.t - L[0].t > keep) L.shift(); }

  // ---------------------------------------------------------------- on the ground
  ground(S: Sim, put: Put) {
    if (this.over(S)) return; const E = S.eng; for (const g of E.graves) { /* it tears open fast, and falls shut faster */ const u = Math.min(1, g.t / HANDS.rise), end = g.t - HANDS.rise - g.T, k = end > 0 ? Math.max(0, 1 - (end / (g.pit ? .3 : .42)) ** 2) : 1 - (1 - u) ** 3; if (k > .02) put(g.x, g.z, g.seed * .37, 12, g.r, k, this.t, end > 0 ? k : Math.min(1, u * 1.2), GLOW, 1); }
    /* where the hand will land. Blue and thin: only what can hurt you is red */ for (const f of E.falls) { if (f.done) { /* the shock runs out over the floor as one thin wave */ const u = (f.t - f.T) / .3; if (f.shock && u < 1) put(f.x, f.z, 0, 3, f.r * (1 + (FIST.shock - 1) * (1 - (1 - u) ** 2)), 0, 3.4 * (1 - u) + .8, 0, u < .4 ? PALE : BLUE, 1 - u * .6); continue; } if (f.k) continue; const k = f.t / f.T; put(f.x, f.z, 0, 3, f.r, 0, 1, 0, BLUE, .35 + .5 * k); put(f.x, f.z, 0, 3, f.r * (1.9 - .9 * k), 0, 1.4, 0, PALE, k); }
    for (const s of E.stars) { const left = s.T - s.t, g = s.t < STAR.grow ? 1 - (1 - s.t / STAR.grow) ** 2 : Math.min(1, left / .22); if (g > .02) put(s.x, s.z, s.a, 11, s.R, 0, 0, g, ICE, 1); }
  }

  // ---------------------------------------------------------------- between the bodies
  /** Your own shape at `k` of the way through a strike. All of it is dried blood with a lit edge, because you wear red: only one of you may be bright. */
  private him(S: Sim, act: 'atk1' | 'atk2' | 'atk3', x: number, z: number, a: number, k: number, al: number, q: Queue) {
    const v = this.v, A = v.a.chars.blade, P = A[act === 'atk3' && S.arm === 'g_even' ? 'lunge' : act === 'atk3' && S.arm === 'g_hush' ? 'fell' : act], i = P.f[turn(a, 8)][Math.max(0, Math.min(P.n - 1, Math.floor(k * P.n)))], X = v.sx(x), Y = v.sy(z); q.push([z - .6, () => { v.line(i, X, Y, Y, [.62, .1, .16], al * .9); v.spr(i, X, Y, 0, Y, al, 3, .5, .1, .13); }]);
  }
  /** Where the hands of one grave come up. The same grave always has the same ones. */
  private reach(g: Pit): Reach[] {
    let L = this.hands.get(g); if (L) return L; L = []; const rnd = (i: number) => { const s = Math.sin(g.seed * 12.9898 + i * 78.233) * 43758.5453; return s - Math.floor(s); }, n = Math.round(g.pit ? 13 * (g.r / 92) ** 1.5 : 4 * (g.r / 34) ** 1.5);
    for (let i = 0; i < n; i++) { /* round the edge, by the golden angle, so that whoever is held stands clear in the middle; all over the great one */ const a = i * 2.39996 + g.seed, d = g.r * (g.pit ? .9 * Math.sqrt((i + .8) / n) : .62 + .24 * rnd(i)); L.push({ x: g.x + Math.sin(a) * d, z: g.z + Math.cos(a) * d + 4, /* only the sides from which a hand looks like a hand */ d: 3 + Math.floor(rnd(i + 50) * 3), v: rnd(i + 90) < .5 ? 0 : 1, late: rnd(i + 20) * .16, ph: rnd(i + 70) * 8 }); } this.hands.set(g, L); return L;
  }
  /** How far down a hand still is, from 0 (out) to 1 (gone). */
  private low(g: Pit, late: number) { const end = g.t - HANDS.rise - g.T, up = Math.min(1, Math.max(0, g.t - .06 - late) / .16); return end > 0 ? Math.min(1, end / .22) : (1 - up) ** 2; }
  /** With the run, all of them are over: nothing hangs in the air behind the last page. */
  private over(S: Sim) { return S.p.act === 'dead' || S.state === 'won'; }
  draw(S: Sim, all: Queue) {
    if (this.over(S)) return; const v = this.v, E = S.eng, a = v.a, p = S.p;
    for (const w of E.wheels) {
      const q = v.hushed(all, .05, .55), F = a.chars['wheel_' + nearest(WHEELS, E.wheelR)].roll, f = Math.floor(this.spin.get(w)?.f ?? 0) % F.n, i = F.f[turn(w.a, 16)][f], X = v.sx(w.x), Y = v.sy(w.z), up = v.hop(w.x, w.z), k = w.k, c: RGB = [1.15 + .1 * k, 1.12 + .07 * k, 1.05 + .02 * k], L = this.been.get(w) ?? []; if (X < -70 || X > v.R.W + 70 || Y < -30 || Y > v.R.H + 90) continue; v.shad(i, X, Y);
      /* it passes behind you, never over you */ const by = (x: number, z: number) => Math.hypot(x - p.x, z - p.z) < 38; q.push([by(w.x, w.z) ? Math.min(w.z, p.z - .5) : w.z, () => { /* the faster the rally, the longer the fire it leaves in the air */ for (const [back, al] of [[.15, .22 + .05 * k], [.1, .36 + .06 * k], [.05, .52 + .05 * k]]) { const s = L.find(o => this.t - o.t <= back); if (s && Math.hypot(s.x - w.x, s.z - w.z) > 4) v.spr(i, v.sx(s.x), v.sy(s.z) - up, 0, v.sy(s.z), al * (by(s.x, s.z) ? .3 : 1), 4, .55 + .07 * k, .13 + .05 * k, .1); } if (k) v.line(i, X, Y - up, Y, k > 3 ? [1, .92, .6] : [.95, .5, .2]); v.spr(i, X, Y - up, 0, Y, 1, 0, ...c); }]);
    }
    for (const s of E.sparks) { const q = v.hushed(all, 0, .5), X = v.sx(s.x), Y = v.sy(s.z) - 13, l = Math.min(s.d, 15), x0 = X - Math.sin(s.a) * l, y0 = Y - Math.cos(s.a) * l * .616, old = s.d / s.far > .7; q.push([s.z, () => ray(v, x0, y0, X, Y, [['#a83427', 3], [old ? '#f0762a' : '#ffc35c', 2], ['#fff6d8', old ? 0 : 1]])]); }
    for (const f of E.falls) {
      const left = f.T - f.t, F = a.chars['palm' + (f.left ? 'L' : 'R') + '_' + nearest(PALMS, f.r)].fall, X = v.sx(f.x), Y = v.sy(f.z), after = f.t - f.T; if (left > PALM.drop) continue; const u = Math.max(0, left / PALM.drop), H = Math.round(u * (1.3 - .3 * u) * PALM.high), i = F.f[0][left > PALM.drop * .4 ? 0 : left > 0 ? 1 : 2], al = after < PALM.rest ? 1 : Math.max(0, 1 - (after - PALM.rest) / (f.k < 2 && S.risen('mi_fist') ? PALM.gone * .5 : PALM.gone));
      /* you are never lost behind it */ const over = p.z < f.z + 4 && p.z > f.z - f.r * 2.6 && Math.abs(p.x - f.x) < f.r * (p.z > f.z - f.r * .9 ? .85 : .42), show = al * (over ? .26 : 1), /* white for the blow itself, then cooling light */ q = v.hushed(all, .5 * Math.max(0, Math.min(1, (after - .05) / .12)), .4); if (show > .02) q.push([f.z + f.r * .5, () => { v.line(i, X, Y - H, Y + 14, [.1, .12, .3], show); v.spr(i, X, Y - H, 0, Y + 14, show, 3); }]);
    }
    for (const s of E.shards) { const q = v.hushed(all, 0, .45), L = this.been.get(s) ?? [], X = v.sx(s.x), Y = v.sy(s.z), i = a.fx.splinter.f[turn(s.a, 16)][0], al = s.lost > 0 ? Math.max(0, 1 - s.lost / .16) : 1; q.push([s.z - 40, () => v.spr(i, X, Y, 0, Y, .4 * al, 4, .02, .025, .05)]); q.push([s.z, () => { const n = L.length; for (let j = 1; j < n; j++) { const A = L[j - 1], B = L[j], k = j / n; ray(v, v.sx(A.x), v.sy(A.z) - 16, v.sx(B.x), v.sy(B.z) - 16, k > .66 ? [['#2f8a9e', 4], ['#bdf2ee', 2], ['#ffffff', 1]] : k > .33 ? [['#2f8a9e', 3], ['#bdf2ee', 1]] : [['#2f8a9e', 2], ['#6fd0d8', 1]], al); } v.spr(i, X, Y - 16, 0, Y, al, 3); }]); }
    for (const s of E.stars) { /* four spears to an arm, the large ones in the middle, each out as the frost passes it and gone from the tips in */ const left = s.T - s.t, q = v.hushed(all, .1, .5); for (let i = 0; i < STAR.arms; i++) for (let j = 0; j < 4; j++) { const u = [.24, .48, .72, .95][j], t = s.t - u * STAR.grow, out = left - (3 - j) * .03; if (t < 0 || out < 0) continue; const A = s.a + i / STAR.arms * TAU, x = s.x + Math.sin(A) * s.R * u, z = s.z + Math.cos(A) * s.R * u, F = a.fx['spear_' + [0, 1, 2, 2][j]], f = t < .035 ? 0 : t < .09 ? 1 : out > .13 ? 2 : out > .06 ? 3 : 4, X = v.sx(x), Y = v.sy(z); /* ice in front of you is clear ice */ const over = z > p.z - 2 && z < p.z + 62 && Math.abs(x - p.x) < 24; q.push([z, () => v.spr(F.f[turn(A, 16)][f], X, Y, 0, Y, over ? .3 : 1, 3)]); } }
    for (const w of E.twins) { const c = S.atk(w.act), hit = c.hit / c.T, k = w.t < w.T ? hit * w.t / w.T : Math.min(.96, hit + (w.t - w.T) * 1.25), stay = w.hall ? .17 : .3, fade = Math.min(1, (w.T + stay - w.t) / LOSE, w.hall ? w.t / .07 : 1), over = w.z > p.z && Math.abs(w.x - p.x) < 24 ? .62 : 1, q = v.hushed(all, 0, .3); this.him(S, w.act, w.x, w.z, w.a, k, Math.max(0, fade) * over * (w.hall ? .62 : 1), q); }
    for (const g of E.graves) { const q = v.hushed(all, 0, .3);
      for (const h of this.reach(g)) { const low = this.low(g, h.late); if (low >= 1) continue; const F = a.chars['claw_' + h.v].grope, i = F.f[h.d][Math.floor(this.t * F.fps + h.ph) % F.n], X = v.sx(h.x), Y = v.sy(h.z), cut = Math.round(low * a.frames[i][3]); q.push([h.z, () => { v.hem(i, X, Y, cut, MOSS); v.sink(i, X, Y, cut, 0, ...DEAD); }]); }
      /* one more has each of the held by the leg, two if it is large. In a full grave only every other one, or nobody could be told apart */ const full = g.held.length > 6; for (const [n, e] of g.held.entries()) if (!(full && n % 2 && e.f.id !== 'brute') && e.dead < 0 && (e.grip! > 0 || e.f.id === 'boss')) this.fetters(e, g, q);
    }
  }
  private fetters(e: En, g: Pit, q: Queue) { const v = this.v, a = v.a, wide = e.f.id === 'boss' ? 15 : e.f.id === 'brute' ? 12 : 6, low = Math.round(this.low(g, 0) * 18); for (const s of wide > 9 ? [-1, 1] : [e.id % 2 ? 1 : -1]) { const F = a.chars['claw_' + (s > 0 ? 1 : 0)].grip, i = F.f[s > 0 ? 3 : 5][Math.floor(this.t * F.fps + e.id * 3 + s + 9) % F.n], X = v.sx(e.x - s * wide), Y = v.sy(e.z) + 3; q.push([e.z + 4, () => { v.hem(i, X, Y, low, MOSS); v.sink(i, X, Y, low, 0, ...DEAD); }]); } }
  /** A body on its way down with the hands on it. */
  drag(e: En, i: number, x: number, y: number, q: Queue) { const v = this.v, a = v.a, tall = a.frames[i][3], k = Math.min(1, e.dead / .42), cut = Math.round(k * k * tall); if (cut >= tall) return; q.push([e.z, () => v.sink(i, x, y, cut, e.dead < .05 ? .6 : 0)]); for (const s of [-1, 1]) { const F = a.chars['claw_' + (s > 0 ? 1 : 0)].grip, c = F.f[s > 0 ? 3 : 5][Math.floor(this.t * F.fps + s + 9) % F.n], low = Math.round(Math.max(0, (k - .45) / .55) * 18); q.push([e.z + 4, () => v.sink(c, x - s * 8, y + 3, low, 0, ...DEAD)]); } }
  /** Light that goes with them. */
  lights(S: Sim, L: { x: number; z: number; h: number; r: number; c: RGB; i: number }[]) {
    if (this.over(S)) return; const E = S.eng, room = () => L.length < 27; for (const w of E.wheels) if (room()) L.push({ x: w.x, z: w.z + 8, h: 22, r: 105 + w.k * 14, c: FIRE, i: .85 + w.k * .1 }); for (const f of E.falls) if (room() && f.T - f.t < PALM.drop && f.t < f.T + .2) L.push({ x: f.x, z: f.z + 10, h: 40, r: f.r * 2.8, c: LAW, i: 1.1 }); for (const g of E.graves) if (room()) L.push({ x: g.x, z: g.z, h: 6, r: g.r * 1.9, c: GREEN, i: .75 * (1 - this.low(g, 0)) }); for (const s of E.stars) if (room()) L.push({ x: s.x, z: s.z, h: 16, r: s.R * 1.6, c: COLD, i: .7 * Math.min(1, (s.T - s.t) / .2) }); let n = 0; for (const s of E.shards) if (room() && n++ < 4) L.push({ x: s.x, z: s.z + 5, h: 16, r: 60, c: COLD, i: .5 });
  }
}
