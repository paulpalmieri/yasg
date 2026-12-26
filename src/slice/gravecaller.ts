// The Gravecaller on the screen: bodies that wait, soldiers, explosions, the banner and the giant. The rules are in src/sim/gravecaller.ts, the pictures in tools/bake/slice/gravecaller.ts, their measures in tomb.ts.
// Grave light is cold and green, and it always comes from below. Nothing of his is red, and nothing of his lies over a warning.
import { type Ev, type Sim, TAU } from '../sim/sim'; import type { Body, Giant, Man } from '../sim/gravecaller'; import { GRAVE } from '../sim/ways'; import type { View } from './view'; import type { Put } from './miracles';
import { behindThreats } from './impact'; import { CLIMB, FACES, GIANT, MAN } from './tomb';
type Queue = import('./view').Queue; type RGB = [number, number, number];
interface Lamp { x: number; z: number; h: number; r: number; c: RGB; i: number }
/** Grave light, from the brightest to the darkest. */
export const TOMB = ['#eafff2', '#9fe8c4', '#4fae8c', '#246a5c', '#12343a'], GHOST: RGB = [.42, .95, .74], WISP: RGB = [.5, 1.35, 1];
const EARTH = ['#6c5340', '#4c392d', '#32251f'], CHIPS = ['#dfe4c8', '#abb49b', '#7e8a7a'], RIM = TOMB.map(hex);
function hex(c: string): RGB { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** What lies on the floor is drawn before everything that stands on it. */
const FLOOR = -1e5; /** How flat the world lies. */ const SP = .616;
/** The stone comes up, stands a moment and goes down again. Seconds, and how tall it is. */
const STONE = { up: .055, over: .1, stay: .46, down: .2, tall: 50 };
/** How fast the light runs along the floor, and how long the cracks stay open. */
const VEIN = { v: 1500, least: .05, most: .13, stay: .5 };

interface Stone { x: number; z: number; r: number; t: number; paid: boolean }
/** A crack in the floor: short level strokes from where the stone stands to where somebody lies. */
interface Vein { x: number; z: number; t: number; T: number; run: [number, number, number, number][] }

/** Something that flies from one place to another in a bow: a soldier into the giant, a mote to you. */
interface Flight { x: number; z: number; x1: number; z1: number; t: number; T: number; look: number; high: number }
/** An explosion that has gone off. */
interface Boom { x: number; z: number; r: number; t: number; big: boolean }
/** A hand that comes up on the Day of the Dead. */
interface Hand { x: number; z: number; t: number; k: number }

export class Sexton {
  private v: View; constructor(v: View) { this.v = v; }
  private lit: Lamp[] = []; private stones: Stone[] = []; private veins: Vein[] = []; private hub = { x: 0, z: 0, t: 9 };
  /** Who has just been told where to go, and for how long he shows it. */ private told = 0;
  private cuts: { x: number; z: number; d: number; t: number }[] = [];
  private booms: Boom[] = []; private flights: Flight[] = []; private hands: Hand[] = []; private day = { x: 0, z: 0, r: 0, t: 9 };
  /** Where a Judgment is about to come up. */ private open: { x: number; z: number; r: number; t: number }[] = [];
  /** Somebody your slam has got up, and the beats of the War Drum. */ private woken: { x: number; z: number; t: number }[] = []; private beats: { x: number; z: number; t: number }[] = [];
  /** Whom they are sent at. */ private mark = { en: 0, x: 0, z: 0, r: 0, t: 9 };
  /** Which way the giant is turned, and which foot it stood on last. */ private turned = false; private foot = -1; private swaps: { x: number; z: number; x1: number; z1: number; t: number }[] = [];
  reset() { this.stones = []; this.veins = []; this.cuts = []; this.lit = []; this.hub.t = 9; this.told = 0; this.booms = []; this.flights = []; this.hands = []; this.swaps = []; this.open = []; this.woken = []; this.beats = []; this.day.t = this.mark.t = 9; this.foot = -1; }

  // ---------------------------------------------------------------- Judgment is a call from below
  /** A Judgment has fallen here: a grave stone breaks through the floor. */
  land(x: number, z: number, r: number, paid: boolean) {
    const v = this.v; this.stones.push({ x, z, r, t: 0, paid }); this.hub = { x, z, t: 0 };
    v.weigh(x, z, r, { hue: paid ? 'martyr' : 'grave', heavy: .95 });
    v.light(x, z, 12, 190, WISP, 1.6, .34); v.burst(x, z + 6, 6, 14, EARTH, 120, 300, .6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; v.spray(x + Math.sin(a) * r * .8, z + Math.cos(a) * r * .8, 2, a, .3, 2, 120, TOMB); }
  }
  private crack(x0: number, z0: number, x1: number, z1: number) {
    const v = this.v, X = x1 - x0, Y = v.sy(z1) - v.sy(z0), L = Math.hypot(X, Y); if (L < 6) return; const n = Math.max(2, Math.round(L / 11)), px = -Y / L, py = X / L, run: Vein['run'] = [];
    /* bends, not waves: a crack in stone goes straight and then turns */ const pts: [number, number][] = [[0, 0]]; for (let i = 1; i < n; i++) { const u = i / n, w = (Math.random() - .5) * 11 * Math.sin(u * Math.PI) ** .5; pts.push([X * u + px * w, Y * u + py * w]); } pts.push([X, Y]);
    const stroke = (a: [number, number], b: [number, number], u0: number, u1: number, w: number) => { const m = Math.max(1, Math.ceil(Math.abs(b[1] - a[1]) || 1)), dx = (b[0] - a[0]) / m; for (let i = 0; i < m; i++) { const x = a[0] + dx * i, y = Math.round(a[1] + (b[1] - a[1]) * (i + .5) / m); run.push([Math.round(Math.min(x, x + dx)), y, Math.max(w, Math.round(Math.abs(dx)) + 1), u0 + (u1 - u0) * i / m]); } };
    for (let i = 1; i < pts.length; i++) { stroke(pts[i - 1], pts[i], (i - 1) / n, i / n, 2); if (i < pts.length - 1 && i % 2) { const a = pts[i], s = Math.random() < .5 ? 1 : -1, l = 6 + Math.random() * 9; stroke(a, [a[0] + X / L * l * .8 + px * s * l * .7, a[1] + Y / L * l * .8 + py * s * l * .7], i / n, i / n + .16, 1); } }
    this.veins.push({ x: x0, z: z0, t: 0, T: Math.max(VEIN.least, Math.min(VEIN.most, L / VEIN.v)), run });
  }

  event(e: Ev, S: Sim) {
    if (!S.grave.on) return; const v = this.v, { x, z } = e; switch (e.k) {
      case 'cast': for (const [X, Z, r] of S.book.plan(S.p.cx, S.p.cz)) this.open.push({ x: X, z: Z, r, t: 0 }); break;
      case 'gravecall': this.open = []; if (this.hub.t > .02) this.hub = { x, z, t: 0 }; break;
      case 'raised':
        if (this.hub.t < .02 && !e.again) this.crack(this.hub.x, this.hub.z, x, z);
        v.light(x, z, 10, 84, WISP, 1.1, .5); v.burst(x, z, 2, 9, EARTH, 70, 260, .5); v.spray(x, z, 4, 0, 3.1, 5, 90, TOMB); break;
      case 'mended': if (this.hub.t < .02) this.crack(this.hub.x, this.hub.z, x, z); v.burst(x, z, 8, 6, TOMB, 40, -60, .6); v.light(x, z, 14, 60, WISP, .8, .3); break;
      case 'slamraise': { /* Wake Up: your blade splits the floor as far as the body, and he is thrown out of it */
        this.crack(e.x0, e.z0, x, z); this.woken.push({ x, z, t: 0 }); v.quake(x, z, 3, 80); v.kick(2.4, .015); v.light(x, z, 16, 130, WISP, 1.6, .4); v.burst(x, z, 4, 12, EARTH, 130, 300, .6);
        for (let i = 0; i < 4; i++) { const a = (i + Math.random() * .5) / 4 * TAU; v.add('heave', x + Math.sin(a) * 15, z + Math.cos(a) * 15, 0, Math.floor(Math.random() * 4) + (Math.sin(a) < 0 ? 4 : 0)); v.fx[v.fx.length - 1].rate = .6; } break;
      }
      case 'wardrum': /* two beats run out from you, and everybody of yours looks up */ this.beats.push({ x, z, t: 0 }, { x, z, t: -.13 }); this.told = .45; v.quake(x, z, 3, 190); v.jolt(4); v.light(x, z, 20, 170, WISP, 1.1, .4); break;
      case 'ordered': { const q = S.en.find(o => o.id === e.en); this.told = .45; this.mark = { en: e.en, x, z, r: (q?.f.r ?? 9) + 13, t: 0 }; v.light(x, z, 18, 80, WISP, .8, .25); break; }
      case 'manleap': v.add('puff', x, z + 1); break;
      case 'manswing': this.cuts.push({ x, z, d: e.a, t: -.29 / S.grave.pace(x, z) }); break;
      case 'manhit': if (+e.id! < 0) { v.spray(x, z, 44, Math.atan2(x - e.fx, z - e.fz), 1, 5, 110, CHIPS); break; } if (+e.id! > 0) { const a = Math.atan2(x - e.fx, z - e.fz); v.spray(x, z, 18, a, .8, 3, 90, CHIPS); } break;
      case 'manland': v.add('puff', x, z + 1); v.kick(1.2); break;
      case 'manfell': v.burst(x, z, 16, 6, CHIPS, 70, 260, .5); v.light(x, z, 14, 60, WISP, .6, .3); break;
      case 'boneburst': {
        const big = e.r > 56 || +e.n! > 1; this.booms.push({ x, z, r: e.r, t: 0, big }); v.light(x, z, 18, 100 + e.r, WISP, big ? 1.7 : 1.2, .24); v.burst(x, z, 12, big ? 12 : 7, CHIPS, 190, 260, .5); v.burst(x, z, 4, 5, EARTH, 110, 300, .5);
        /* a chain is felt as a roll, not as a blow each time */ v.kick(big ? 4 : 2.2, big ? .016 : 0); if (big) v.quake(x, z, 3, e.r * 2); break; }
      case 'offered': { const p = S.p; v.light(p.x, p.z, 24, 90, WISP, 1.2, .25); for (let i = 0; i < 5; i++) this.flights.push({ x: x + (i - 2) * 5, z, x1: p.x, z1: p.z, t: -i * .02, T: .16, look: -1, high: 12 + i * 4 }); break; }
      case 'instead': this.swaps.push({ x, z, x1: e.x1, z1: e.z1, t: 0 }); v.light(x, z, 26, 150, WISP, 1.7, .3); v.spray(x, z, 20, Math.atan2(e.fx - x, e.fz - z), .9, 10, 170, TOMB); v.kick(3.4, .05); v.pop(x, z, 'Shielded', TOMB[1]); break;
      case 'marrow': for (let i = 0; i < 4; i++) this.flights.push({ x: x + (i - 1.5) * 4, z, x1: S.p.x, z1: S.p.z, t: -i * .035, T: .3, look: -1, high: 20 + i * 5 }); break;
      case 'dayofdead': { this.hub = { x, z, t: 0 }; this.day = { x, z, r: e.r, t: 0 }; for (let i = 0; i < 34; i++) { const d = Math.sqrt((i + .7) / 34) * e.r * .96, a = i * 2.4; this.hands.push({ x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, t: -d / 620, k: i % 2 }); } v.light(x, z, 20, 330, WISP, 2.1, .7); v.kick(5, .04); v.quake(x, z, 4, e.r * 1.4); break; }
      case 'flag': v.burst(x, z, 4, 8, EARTH, 90, 280, .5); break;
      case 'joined': this.flights.push({ x, z, x1: e.x1, z1: e.z1, t: -Math.random() * .1, T: .3, look: e.id % 3, high: 46 }); v.light(x, z, 16, 70, WISP, 1, .3); v.burst(x, z, 14, 5, CHIPS, 80, 240, .5); break;
      case 'giantup': this.foot = -1; v.light(x, z, 40, 260, WISP, 1.8, .9); v.quake(x, z, 3.4, 220); v.kick(3.6, .02); v.burst(x, z, 4, 18, EARTH, 130, 300, .7); break;
      case 'giantwind': v.light(x, z, 70, 90, WISP, .8, .5); break;
      case 'giantslam': for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3 + Math.random() * .4; this.crack(x, z, x + Math.sin(a) * e.r * .95, z + Math.cos(a) * e.r * .95); v.add('puff', x + Math.sin(a) * e.r * .7, z + Math.cos(a) * e.r * .7); } this.booms.push({ x, z, r: e.r, t: 0, big: true }); v.light(x, z, 14, 230, WISP, 2, .3); v.burst(x, z, 6, 22, EARTH, 190, 320, .7); v.quake(x, z, 5, e.r * 3); v.kick(7, .04); break;
      case 'giantfell': v.light(x, z, 40, 200, WISP, 1.5, .5); v.burst(x, z, 40, 26, CHIPS, 150, 260, .8); v.kick(5, .03); v.quake(x, z, 4, 200); for (let i = 0; i < 6; i++) v.add('puff', x + Math.sin(i) * 26, z + Math.cos(i) * 20); break;
    }
  }
  step(dt: number, S: Sim) {
    if (!S.grave.on) return; this.hub.t += dt; this.told = Math.max(0, this.told - dt); this.day.t += dt; this.mark.t += dt; for (const L of [this.stones, this.veins, this.cuts, this.booms, this.flights, this.hands, this.swaps, this.open, this.woken, this.beats]) for (const q of L) q.t += dt;
    this.stones = this.stones.filter(s => s.t < STONE.stay + STONE.down); this.veins = this.veins.filter(q => q.t < q.T + VEIN.stay); this.cuts = this.cuts.filter(c => c.t < .1); this.booms = this.booms.filter(b => b.t < .24); this.flights = this.flights.filter(f => f.t < f.T); this.hands = this.hands.filter(h => h.t < 1.05); this.swaps = this.swaps.filter(w => w.t < .26); this.open = this.open.filter(o => o.t < .3); this.woken = this.woken.filter(o => o.t < .4); this.beats = this.beats.filter(o => o.t < .42);
    /* Quick March: dust under their feet */ if (S.grave.march > 1) for (const m of S.grave.men) if (m.st === 'walk' && m.mv > 60 && Math.random() < dt * 5) this.v.add('puff', m.x - Math.sin(m.a) * 8, m.z - Math.cos(m.a) * 8 + 1, 1);
    const v = this.v; if (this.mark.t < .5) { const q = S.en.find(e => e.id === this.mark.en); if (q) { this.mark.x = q.x; this.mark.z = q.z; } }
    for (const f of S.grave.fuses) if (f.pull && f.t <= dt * 1.01) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + Math.random() * .5, d = f.r * (1.1 + Math.random() * .7); this.flights.push({ x: f.x + Math.sin(a) * d, z: f.z + Math.cos(a) * d, x1: f.x, z1: f.z, t: -Math.random() * .04, T: f.T - f.t, look: -1, high: 3 }); }
    const g = S.grave.giant; if (g && g.st === 'walk' && g.mv > 0) { const n = Math.floor(g.walk / GIANT.walk.C * 2); if (n !== this.foot) { if (this.foot >= 0) { const a = g.a + (n % 2 ? 1.2 : -1.2), x = g.x + Math.sin(a) * 13, z = g.z + Math.cos(a) * 13; v.add('puff', x, z + 2); v.quake(x, z, 3, 70); v.kick(1.5); if (g.hp < g.max * .5) v.burst(g.x, g.z, 50, 3, CHIPS, 50, 240, .6); } this.foot = n; } }
  }
  /** `L` is every light there is. His soldiers are painted without light, so he looks up himself how light it is where they stand. */
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void, L: Lamp[]) {
    this.lit = L; if (!S.grave.on) return; for (const s of this.stones) put(s.x, s.z + 10, 20, 150, WISP, .9 * clamp((STONE.stay + STONE.down - s.t) / STONE.down));
  }
  /** The light at a spot in even steps, so that nobody shimmers when he walks past a torch. */
  private shade(x: number, z: number): RGB {
    const A = this.v.mood.look.ambient, c: RGB = [A[0] * 1.08, A[1] * 1.08, A[2] * 1.02]; for (const l of this.lit) { const a = 1 - Math.hypot(l.x - x, l.z - z, l.h - 16) / l.r; if (a > 0) for (let i = 0; i < 3; i++) c[i] += l.c[i] * l.i * a * a * .72; }
    return c.map(q => Math.round(Math.min(1.16, Math.max(.58, q)) * 10) / 10) as RGB;
  }

  // ---------------------------------------------------------------- pictures that can be turned round
  /** Like `View.spr`, and turned round if `back` is set. */
  private put(i: number, x: number, y: number, back: boolean, foot: number, flash = 0, a = 1, mode = 0, c: RGB = [1, 1, 1], who = 0) {
    const v = this.v; if (!back) { v.spr(i, x, y, flash, foot, a, mode, c[0], c[1], c[2], who); return; } const f = v.a.frames[i], R = v.R; let right = x + f[4] + 1, w = f[2], sx = f[0] + w - 1; const left = right - w; if (right <= 0 || left >= R.W) return;
    /* the renderer leaves out what begins beyond an edge, so what hangs over one is cut here */ if (left < 0) w += left; if (right > R.W) { const o = right - R.W; right -= o; w -= o; sx -= o; } R.push(right, y - f[5], -w, f[3], sx, f[1], c[0], c[1], c[2], a, mode, flash, foot, who);
  }
  private rim(i: number, x: number, y: number, back: boolean, foot: number, c: RGB, a = 1) { for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.put(i, x + p, y + q, back, foot + q, 0, a, 4, c); }

  // ---------------------------------------------------------------- soldiers
  private man(m: Man, S: Sim, q: Queue) {
    const v = this.v, F = v.a.fx, X = v.sx(m.x), Y = v.sy(m.z), d = Math.round(m.a / TAU * 8) & 7, back = d >= FACES, dir = back ? 8 - d : d, left = m.T - m.t, low = m.st !== 'rise' && m.st !== 'fall' && left < 3.5, gone = low && Math.floor(v.t * (left < 1.2 ? 16 : 9)) % 3 === 0;
    let sheet = F['man_' + m.look], eyes = F.man_eyes, row = dir, f = 0, up = 0, flash = 0;
    if (m.st === 'fall' && m.at < 0) { /* In Your Place: he stands in the blow with his shield up */ this.stand(m, S, q, sheet.f[dir][MAN.hit.at + 5], eyes.f[dir][MAN.hit.at + 5], X, Y, back, 0, m.at < -.14 ? .8 : 0, RIM[0], 1, false); return; }
    if (m.st === 'fall') { const n = Math.min(3, Math.floor(m.at / .07)), i = F['man_fall_' + m.look].f[0][n], c = this.shade(m.x, m.z), k = m.at > .42 ? Math.round((m.at - .42) / .28 * 22) : 0; q.push([m.z - 2, () => v.sink(i, X, Y + 3, k, m.at < .06 ? .8 : 0, c[0], c[1], c[2])]); return; }
    if (m.st === 'rise') { const D = d >= 3 && d <= 5 ? 1 : 0, u = (m.at - .08) / .47; if (u < 0) return; sheet = F['man_rise_' + m.look]; eyes = F.man_eyes_rise; row = D; f = Math.min(MAN.rise.n - 1, Math.floor(u * MAN.rise.n)); flash = u < .1 ? .15 : 0; const flip = CLIMB[D] === 1 ? d > 4 : d === 5; this.stand(m, S, q, sheet.f[row][f], eyes.f[row][f], X, Y, flip, up, flash, RIM[1], 1, false); return; }
    if (m.st === 'hit') { const t = m.at * S.grave.pace(m.x, m.z); f = MAN.hit.at + (t < .07 ? 0 : t < .19 ? 1 : t < .28 ? 2 : t < .37 ? 3 : t < .48 ? 4 : 5); }
    else if (m.st === 'leap') { const L = Math.hypot(m.x1 - m.x0, m.z1 - m.z0), T = Math.max(.16, L / 420), u = clamp(m.at / T); f = MAN.leap.at; up = Math.round(Math.sin(u * Math.PI) * Math.min(26, 6 + L * .16)); }
    else if (m.mv > 4) f = Math.floor(m.walk / MAN.walk.C * MAN.walk.n + m.id) % MAN.walk.n; else { f = 2; up = Math.floor(v.t * 1.6 + m.id * .37) % 2 ? 1 : 0; }
    if (m.hurt < .09) flash = .75; const drum = S.grave.drumT > 0 && Math.floor(v.t * 7) % 2 === 0, hot = this.told > .2 && m.st !== 'leap' || drum; this.stand(m, S, q, sheet.f[row][f], eyes.f[row][f], X, Y, back, up, flash, hot ? RIM[0] : S.grave.emboldened(m.x, m.z) || S.grave.drumT > 0 ? RIM[1] : low ? RIM[4] : RIM[3], gone ? .25 : 1, gone);
  }
  private stand(m: Man, S: Sim, q: Queue, i: number, e: number, X: number, Y: number, back: boolean, up: number, flash: number, line: RGB, eye: number, gone: boolean) {
    const v = this.v, c = this.shade(m.x, m.z); if (gone) for (let k = 0; k < 3; k++) c[k] *= .8; v.shad(v.a.chars.skel.run.f[0][0], X, Y, up > 4 ? .6 : 1);
    /* nobody of yours ever stands between you and yourself */ const p = S.p, over = m.z > p.z && m.z < p.z + 58 && Math.abs(m.x - p.x) < 21 && p.act !== 'dead';
    v.hushed(q, 0, .28).push([over ? p.z - 1 + (m.z - p.z) * .01 : m.z, () => { this.rim(i, X, Y - up, back, Y, line); this.put(i, X, Y - up, back, Y, flash, 1, 0, c, 3); /* from behind there is nothing to see */ if (v.a.frames[e]) this.put(e, X, Y - up, back, Y, 0, 1, 3, eye < 1 ? RIM[3] : RIM[0], 3); }]);
  }

  // ---------------------------------------------------------------- what waits to be got up
  /** The bodies the next Judgment would get up, if it fell where you point. They are the ones that burn. */
  private called(S: Sim): Body[] { const v = this.v, p = S.p; if (p.casts <= 0 || p.act === 'dead') return []; const x = v.aim[0] - p.x, z = v.aim[1] - p.z, k = Math.min(1, S.castFar / (Math.hypot(x, z) || 1)); return S.grave.answer(p.x + x * k, p.z + z * k); }
  private body(b: Body, S: Sim, q: Queue, heard: boolean) {
    const v = this.v, left = S.grave.keeps - b.t; if (b.t < .3 || left <= 0) return; const F = v.a.fx, X = v.sx(b.x), Y = v.sy(b.z), kind = Math.abs(Math.round(b.x * 3.1 + b.z)) % 3, back = Math.round(b.x) % 2 === 0, i = F.grave_body.f[0][kind], hot = b.lit >= 0, c = this.shade(b.x, b.z), out = Math.round(Math.max(0, 1 - (b.t - .3) / .14) * 9 + (left < .5 ? (1 - left / .5) * 12 : 0));
    if (left < 2.5 && !hot && Math.floor(v.t * 7) % 3 === 0) for (let n = 0; n < 3; n++) c[n] *= .6; if (!heard && !hot) for (let n = 0; n < 3; n++) c[n] *= .8; const w = F.grave_wisp, wi = w.f[0][(Math.floor(v.t * w.fps) + kind * 2 + Math.abs(Math.round(b.z))) % w.n];
    v.hushed(q, .06, .3).push([b.z, () => { if (out > 0) { v.sink(i, X, Y, out, 0, c[0], c[1], c[2]); return; } if (hot) this.rim(i, X, Y, back, Y, RIM[Math.floor(v.t * 24) % 2]); else if (heard) this.rim(i, X, Y, back, Y, RIM[2]); this.put(i, X, Y, back, Y, hot ? .7 : 0, 1, 0, c); if (heard) v.spr(wi, X, Y - 13, 0, Y, 1, 3, 1, 1, 1); }]);
  }

  private stone(s: Stone, S: Sim, q: Queue) {
    const v = this.v, F = v.a.fx, X = v.sx(s.x), Y = v.sy(s.z), t = s.t, end = STONE.stay, i = F.grave_stone.f[0][t < .17 ? 0 : t < end ? 1 : 2], k = t < STONE.up ? Math.round(STONE.tall * (1 - t / STONE.up) ** 2) : t > end ? Math.round(STONE.tall * ((t - end) / STONE.down) ** 1.6) : 0, lift = t > STONE.up && t < STONE.over ? 4 : 0, f = t < STONE.up ? 0 : t < end ? 1 : 2, E = F.grave_earth.f, a = clamp((end + STONE.down - t) / .08);
    const layer = behindThreats(S, s.z, s.x, s.z * SP, 44, STONE.tall + 4); q.push([layer - .4, () => v.spr(E[2][f], X, Y, t < .05 ? .5 : 0, Y, a)], [layer, () => { v.sink(i, X, Y - lift, k, t < .07 ? .8 : 0, 1, 1, 1); }], [layer + .4, () => v.spr(E[3][f], X, Y + 1, t < .05 ? .5 : 0, Y, a)]);
  }
  private vein(c: Vein, q: Queue) {
    const v = this.v, X = v.sx(c.x), Y = v.sy(c.z), u = c.t / c.T, old = clamp((c.t - c.T) / VEIN.stay); q.push([FLOOR, () => { for (const lip of [true, false]) for (const [x, y, w, at] of c.run) { if (at > u || old > .55 && at < (old - .55) / .45) continue; const fresh = u - at < .3 && u < 1.2; /* a dark lip above, light in the gap */ const wide = old < .4 ? 2 : 1; if (lip) { v.rect(X + x - 1, Y + y - 1, w + 2, wide + 2, '#050a0c'); continue; } v.rect(X + x, Y + y, w, wide, fresh ? TOMB[0] : old < .3 ? TOMB[1] : old < .6 ? TOMB[2] : TOMB[3]); if (old < .3) v.rect(X + x, Y + y, w, 1, TOMB[0]); } }]);
  }

  // ---------------------------------------------------------------- explosions
  private boom(b: Boom, S: Sim, q: Queue) { const v = this.v, f = v.a.fx.bone_burst.f[b.big ? 1 : 0][Math.min(3, Math.floor(b.t / .055))], X = v.sx(b.x), Y = v.sy(b.z); v.hushed(q, 0, .3).push([behindThreats(S, b.z + 6, b.x, b.z * SP + b.r * .5, b.r * 2, b.r * 1.3), () => v.spr(f, X, Y, 0, Y, 1, b.t < .05 ? 3 : 0)]); }
  /** Before it goes off with Grave Pull the ground opens and drags at everything. */
  private maw(x: number, z: number, u: number, q: Queue) { const v = this.v, X = v.sx(x), Y = v.sy(z), w = Math.round(5 + 13 * u), h = Math.round(w * .6); q.push([FLOOR + 1, () => { for (let y = -h; y <= h; y++) { const l = Math.round(w * Math.sqrt(1 - (y / (h + .5)) ** 2)); v.rect(X - l - 1, Y + y, l * 2 + 3, 1, TOMB[y < 0 ? 1 : 3]); } for (let y = -h + 1; y < h; y++) { const l = Math.round(w * Math.sqrt(1 - (y / (h + .5)) ** 2)) - 1; v.rect(X - l, Y + y, l * 2 + 1, 1, '#04080a'); } }]); }
  private fly(f: Flight, q: Queue) {
    if (f.t < 0) return; const v = this.v, u = f.t / f.T, k = u * u * (1.6 - .6 * u), x = f.x + (f.x1 - f.x) * k, z = f.z + (f.z1 - f.z) * k, X = v.sx(x), Y = v.sy(z), up = Math.round(Math.sin(u * Math.PI) * f.high + (f.look < 0 ? 14 * u : 30 * u));
    if (f.look >= 0) { const i = v.a.fx['man_fall_' + f.look].f[0][u < .3 ? 1 : 2]; q.push([z + 30, () => { this.rim(i, X, Y - up, false, Y, RIM[1]); v.spr(i, X, Y - up, u > .7 ? .7 : .2, Y); }]); return; }
    const w = Math.max(0, u - .22), wk = w * w * (1.6 - .6 * w), X0 = v.sx(f.x + (f.x1 - f.x) * wk), Y0 = v.sy(f.z + (f.z1 - f.z) * wk) - Math.round(Math.sin(w * Math.PI) * f.high + 14 * w), Y1 = Y - up; q.push([z + 8, () => { for (let i = 4; i >= 0; i--) { const t = i / 4; v.rect(X + (X0 - X) * t, Y1 + (Y0 - Y1) * t, i ? 1 : 2, i ? 1 : 2, TOMB[i > 2 ? 2 : i ? 1 : 0]); } }]);
  }

  // ---------------------------------------------------------------- the banner, the giant and the Day of the Dead
  private flag(S: Sim, q: Queue) {
    const v = this.v, f = S.grave.flag; if (!f) return; const F = v.a.fx.grave_flag, i = F.f[0][Math.floor(v.t * F.fps) % F.n], X = v.sx(f.x), Y = v.sy(f.z), left = f.T - f.t, k = Math.round(f.t < .1 ? 62 * (1 - f.t / .1) : left < .22 ? 66 * (1 - left / .22) : 0), c = this.shade(f.x, f.z), layer = behindThreats(S, f.z, f.x, f.z * SP, 26, 68); q.push([layer, () => { v.hem(i, X, Y, k, RIM[3]); v.sink(i, X, Y, k, f.t < .14 ? .7 : 0, c[0], c[1], c[2]); }]);
  }
  private giant(g: Giant, S: Sim, q: Queue) {
    const v = this.v, F = v.a.fx, X = v.sx(g.x), Y = v.sy(g.z), left = g.T - g.t, c = this.shade(g.x, g.z), blow = g.at * S.grave.pace(g.x, g.z); let i = 0, back = this.turned, shake = 0, flash = g.hurt < .06 ? .4 : 0;
    if (g.st === 'rise' || g.st === 'fall') { const up = g.st === 'rise', f = up ? (g.at < .1 ? -1 : g.at < .34 ? 0 : g.at < .52 ? 1 : g.at < .66 ? 2 : 3) : Math.min(3, Math.floor(g.at / .11)); if (f < 0) return; back = Math.sin(g.a) < 0; if (up) this.turned = back; i = F.giant_rise.f[up ? 0 : 1][f]; if (up && !f) flash = .3; const k = up ? 0 : Math.round(clamp((g.at - .6) / .3) * 40); if (k) { q.push([g.z - 3, () => v.sink(i, X, Y, k, 0, c[0], c[1], c[2])]); return; } }
    else {
      /* it does not flicker from side to side when it walks straight at you */ if (Math.abs(Math.sin(g.a)) > .2) this.turned = Math.sin(g.a) < 0; back = this.turned; const n = Math.cos(g.a), row = n > .5 ? 0 : n > -.5 ? 1 : 2, L = F.giant.f[row];
      if (g.st === 'hit') { const f = blow < .15 ? 0 : blow < GRAVE.giant.at - .03 ? 1 : blow < .72 ? 2 : blow < 1.08 ? 3 : 4; i = L[GIANT.hit.at + f]; if (f === 1 && blow > .34) shake = Math.floor(v.t * 40) % 2 ? 1 : -1; if (f === 2 && blow < GRAVE.giant.at + .05) flash = .3; } else i = L[g.mv > 0 ? Math.floor(g.walk / GIANT.walk.C * GIANT.walk.n) % GIANT.walk.n : 0];
    }
    const layer = behindThreats(S, g.z + 6, g.x, g.z * SP + 14, 70, 100), ebb = left < 3 && g.st !== 'fall' && Math.floor(v.t * (left < 1 ? 14 : 8)) % 3 === 0, line = S.grave.drumT > 0 ? RIM[Math.floor(v.t * 7) % 2] : S.grave.emboldened(g.x, g.z) ? RIM[1] : ebb ? RIM[4] : RIM[2]; v.R.shadow(v.a.frames[v.a.chars.brute.run.f[0][0]], X, Y, .7, 1.25);
    v.hushed(q, 0, .12).push([layer, () => { this.rim(i, X + shake, Y, back, Y, line); this.put(i, X + shake, Y, back, Y, flash, 1, 0, c, 3); }]);
  }
  private hand(h: Hand, S: Sim, q: Queue) {
    if (h.t < 0) return; const v = this.v, C = v.a.chars['claw_' + h.k].grope, i = C.f[Math.abs(Math.round(h.x)) % 8][Math.floor(h.t * 9 + Math.abs(h.x)) % C.n], X = v.sx(h.x), Y = v.sy(h.z), k = Math.round(h.t < .12 ? 26 * (1 - h.t / .12) : h.t > .75 ? 30 * (h.t - .75) / .3 : 0), tall = Math.round(46 * Math.sin(clamp(h.t / .3) * Math.PI));
    v.hushed(q, .05, .3).push([behindThreats(S, h.z, h.x, h.z * SP, 16, 30), () => { if (tall > 0) { v.rect(X - 3, Y - tall, 7, tall, TOMB[2], .5); v.rect(X - 1, Y - tall - 5, 3, tall + 5, TOMB[0], .85); } v.hem(i, X, Y, k, RIM[2]); v.sink(i, X, Y, k, h.t < .1 ? .8 : 0, .7, 1.15, 1); }]);
  }
  /** One of yours has taken your place: his likeness runs in from where he stood. */
  private swap(w: { x: number; z: number; x1: number; z1: number; t: number }, q: Queue) { const v = this.v, i = v.a.fx.man_0.f[2][MAN.leap.at], back = w.x < w.x1; for (let n = 0; n < 4; n++) { const u = (n + .5) / 4, a = clamp(1 - Math.abs(w.t / .16 - u) * 1.5); if (a <= 0) continue; const x = w.x1 + (w.x - w.x1) * u, z = w.z1 + (w.z - w.z1) * u, X = v.sx(x), Y = v.sy(z); q.push([z - 1, () => this.put(i, X, Y, back, Y, 0, a * .85, 4, RIM[n > 2 ? 0 : 1])]); } }
  /** Whom they are sent at: four corners that close round his feet. */
  private aimed(q: Queue) {
    const m = this.mark, v = this.v; if (m.t > .5) return; const k = 1 + 1.3 * (1 - clamp(m.t / .1)) ** 2, X = v.sx(m.x), Y = v.sy(m.z), w = Math.round(m.r * k), h = Math.round(m.r * .62 * k), c = m.t < .14 ? TOMB[0] : m.t < .38 ? TOMB[1] : TOMB[2], n = m.t > .44 ? 3 : 6;
    /* the near corners lie over whoever stands before him, the far ones under his feet */
    for (const sy of [-1, 1]) q.push([sy < 0 ? FLOOR + 2 : m.z + 26, () => { for (const sx of [-1, 1]) for (const [col, o] of [['#04080a', 1], [c, 0]] as const) for (let i = 0; i <= n; i++) { const x = X + sx * (w - i), y = Y + sy * h, x2 = X + sx * w, y2 = Y + sy * (h - Math.min(i, 3)); v.rect(x - o, y - o, 1 + o * 2, 1 + o * 2, col); v.rect(x2 - o, y2 - o, 1 + o * 2, 1 + o * 2, col); } }]);
    /* and a point that drops on his head: this one */ const top = Y - Math.round(30 + m.r * 1.5) - Math.round(16 * (1 - clamp(m.t / .1)) ** 2); q.push([m.z + 26, () => { for (const [col, o] of [['#04080a', 1], [c, 0]] as const) for (const up of [0, 5]) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) v.rect(X + s * i - o, top - i - up - o, 1 + o * 2, 2 + o * 2, col); }]);
  }
  private rotten(S: Sim, q: Queue) { const v = this.v, i = v.a.fx.grave_rot.f[0][0]; let n = 0; for (const e of S.en) { if (!e.rot || e.rot <= S.t || e.dead >= 0 || n++ > 14) continue; const X = v.sx(e.x), Y = v.sy(e.z), up = Math.round(36 + e.f.r * 1.3) + (Math.floor(v.t * 3 + e.id) % 2); v.hushed(q, .05, .3).push([e.z + .2, () => v.spr(i, X, Y - up, 0, Y, e.rot! - S.t < .6 && Math.floor(v.t * 12) % 2 ? .3 : 1, 3)]); } }

  ground(S: Sim, put: Put) { const G = S.grave; if (!G.on) return; { const f = G.flag; if (f && (f.T - f.t > 1.4 || Math.floor(this.v.t * 8) % 2)) put(f.x, f.z, 0, 3, f.r * (1 - (1 - clamp(f.t / .16)) ** 3), 0, 1, 0, GHOST, .62); }
    for (const o of this.open) put(o.x, o.z, 0, 3, o.r * (1.25 - .25 * clamp(o.t / .12)), 0, 1.8, 0, GHOST, .5 + 3 * o.t);
    for (const b of this.booms) if (b.t < .2) { const u = clamp(b.t / .07); put(b.x, b.z, 0, 3, b.r * (.5 + .5 * u), 0, b.t < .08 ? 2.8 : 1.4, 0, b.t < .06 ? [.92, 1, .95] : GHOST, b.t < .1 ? 1 : 1 - (b.t - .1) / .1); }
    for (const f of G.fuses) if (f.pull && f.t >= 0) { const u = clamp(f.t / f.T); put(f.x, f.z, 0, 3, f.r * (1.8 - 1.5 * u * u), 0, 1.4, 0, GHOST, .5 + .5 * u); }
    if (this.day.t < .5) { const u = clamp(this.day.t / .42); put(this.day.x, this.day.z, 0, 3, this.day.r * (1 - (1 - u) ** 2), 0, 3.2 - 2 * u, 0, GHOST, 1 - clamp((this.day.t - .3) / .2)); }
    for (const o of this.beats) if (o.t >= 0) { const u = clamp(o.t / .34); put(o.x, o.z, 0, 3, 26 + 150 * (1 - (1 - u) ** 2), 0, 3 - 2 * u, 0, GHOST, .9 * (1 - u)); }
    for (const o of this.woken) { const u = clamp(o.t / .3); put(o.x, o.z, 0, 3, 8 + 24 * (1 - (1 - u) ** 3), 0, 2.4 - u, 0, GHOST, 1 - u); }
    for (const s of this.stones) if (s.t < .3) { const u = clamp(s.t / .09), k = 1 - (1 - u) ** 2; put(s.x, s.z, 0, 3, s.r * (.4 + .6 * k), 0, s.t < .13 ? 3.4 : 1.6, 0, s.t < .1 ? [.92, 1, .95] : GHOST, s.t < .13 ? 1 : 1 - (s.t - .13) / .17); }
  }
  draw(S: Sim, q: Queue) {
    const v = this.v, G = S.grave; if (!G.on) return; for (const c of this.veins) this.vein(c, q); for (const s of this.stones) this.stone(s, S, q); { const L = this.called(S); for (const b of G.bodies) this.body(b, S, q, L.includes(b)); } for (const m of G.men) this.man(m, S, q);
    for (const c of this.cuts) if (c.t >= 0) { const d = Math.round(c.d / TAU * 8) & 7, back = d >= FACES, i = v.a.fx.man_cut.f[back ? 8 - d : d][c.t < .045 ? 0 : 1], X = v.sx(c.x), Y = v.sy(c.z); v.hushed(q, 0, .35).push([c.z + 4, () => this.put(i, X, Y, back, Y, 0, .9, 3)]); }
    for (const m of G.men) if (m.st === 'rise') { const X = v.sx(m.x), Y = v.sy(m.z), f = m.at < .12 ? 0 : m.at < .3 ? 1 : 2, E = v.a.fx.grave_earth.f; if (m.at > .06) q.push([m.z - .5, () => v.spr(E[0][f], X, Y)], [m.z + .5, () => v.spr(E[1][f], X, Y + 1)]); if (m.at < .2) { const h = Math.round(34 * Math.sin(clamp(m.at / .2) * Math.PI)); q.push([m.z - .6, () => { v.rect(X - 3, Y - h, 7, h, TOMB[2], .55); v.rect(X - 1, Y - h - 4, 3, h + 4, TOMB[0], .9); }]); } }
    for (const f of G.fuses) if (f.pull && f.t >= 0) this.maw(f.x, f.z, clamp(f.t / f.T), q); for (const b of this.booms) this.boom(b, S, q); for (const f of this.flights) this.fly(f, q); for (const h of this.hands) this.hand(h, S, q); for (const w of this.swaps) this.swap(w, q);
    /* the floor gives way before the stone comes */ for (const o of this.open) this.maw(o.x, o.z, clamp(o.t / .16) * 1.2, q); this.aimed(q); this.flag(S, q); if (S.grave.has('u_rot')) this.rotten(S, q); if (G.giant) this.giant(G.giant, S, q);
  }
}
