// What the Hearse looks like in play. Rules in src/sim/hearse.ts, art in tools/bake/slice/hearse.ts.
// The horses and the coach are two pictures that meet at the hitch, each with its own heading, so the coach swings out behind the team the way a real one does.
import { HEARSE } from '../sim/hearse.ts'; import type { En, Ev, Sim } from '../sim/sim.ts'; import type { View } from './view';
type Queue = import('./view').Queue; type RGB = [number, number, number];
const TAU = Math.PI * 2, turnTo = (a: number, n: number) => ((Math.round(a / TAU * n) % n) + n) % n;
const hex = (c: string): RGB => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) as RGB;
const WOOD = ['#8a6a4c', '#5a4432', '#33261f'], STONE = ['#a9aaa4', '#7b7f86', '#565a65'], GOLD = ['#ffffff', '#fff0ae', '#eabd4f', '#bd842a'], FIRE = ['#fff3c4', '#ffc35c', '#f0762a', '#b2391a'];
const LAMP: RGB = [1.7, 1, .42], SUN: RGB = [1.9, 1.35, .55], BLAZE: RGB = [1.9, .8, .3];
/** The four wheels, from the hitch: along the coach and to the side. */
const WHEELS: [number, number][] = [[-14, -12], [-14, 12], [-38, -13], [-38, 13]];
/** How long the wreck lies there before the ground takes it. */
const LIE = 2.6, SINK = 1.1;
interface Wreck { x: number; z: number; a: number; cab: number; t: number }
export class Rider {
  private v: View; private legs = 0; private spin = 0; private dust = 0; private wreck: Wreck | null = null; private hit = -9; private from = 0; private lit = 0; private named = false; private stride = 0; constructor(v: View) { this.v = v; }
  reset() { this.legs = this.spin = this.dust = this.lit = 0; this.wreck = null; this.hit = -9; this.named = false; }
  event(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e, H = S.hearse; switch (e.k) {
      case 'hearse': v.kick(3, 0); break;
      case 'gallop': { v.kick(4, .02); for (let i = 0; i < 6; i++) v.add('puff', x - Math.sin(e.a) * (10 + i * 7) + (i % 2 ? 9 : -9) * Math.cos(e.a), z - Math.cos(e.a) * (10 + i * 7) - (i % 2 ? 9 : -9) * Math.sin(e.a)); break; }
      case 'overturn': { const tree = e.of === 'tree' || e.of === 'oak'; v.kick(10, .11); v.quake(x, z, 6, 260); v.light(x, z, 24, 190, LAMP, 1.4, .3); v.blast(x, z, 80, 'bone', 'g'); v.spray(x, z, 26, e.a + Math.PI, 2.2, 26, 230, tree ? WOOD : STONE); v.spray(x, z, 22, e.a, 1.6, 18, 260, GOLD); v.throwOut(tree ? 'splint' : 'chip', x, z, 26, e.a, 150, 7); v.throwOut('grit', x, z, 16, e.a + Math.PI, 90, 6); for (let i = 0; i < 9; i++) v.add('puff', x + Math.sin(i * .7) * (14 + i * 3), z + Math.cos(i * .7) * (10 + i * 2)); break; }
      case 'heave': v.kick(3); for (let i = 0; i < 5; i++) v.add('puff', x + (i - 2) * 13, z + 4 - (i % 2) * 8); break;
      case 'ablaze': this.lit = v.t; v.kick(6, .06); v.light(x, z, 26, 230, BLAZE, 1.7, .7); v.burst(x, z, 16, 44, FIRE, 130, 60, .9); break;
      case 'hit': if (e.foe === 'hearse' && e.src === 'strike') { this.hit = v.t; this.from = Math.atan2(x - e.fx, z - e.fz); } break;
      case 'die': if (e.id === 'hearse') { this.wreck = { x, z, a: S.en.find(q => q.id === e.en)?.a ?? 0, cab: H.cab, t: 0 }; v.kick(12, .16); v.quake(x, z, 7, 300); v.light(x, z, 30, 280, SUN, 2, .8); v.blast(x, z, 86, 'gold', 'g'); v.burst(x, z, 24, 60, GOLD, 190, 170, 1.1); for (const [c, n] of [['chip', 6], ['splint', 8], ['rib', 0], ['bone', 7], ['shin', 5], ['ashrag', 4], ['link', 6]] as const) if (n) for (let i = 0; i < n; i++) v.throwOut(c, x + (Math.random() - .5) * 40, z + (Math.random() - .5) * 26, 18, Math.random() * TAU, 130, 1); } break;
      case 'gild': v.light(x, z, 28, 200, SUN, 1.6, .6); break;
      default: break;
    }
  }
  step(dt: number, S: Sim) {
    const v = this.v, H = S.hearse, e = H.e ?? H.ghost; if (this.wreck && (this.wreck.t += dt) > LIE + SINK) this.wreck = null; if (!e) return; if (!this.named && e === H.e && Math.abs(v.sx(e.x) - v.R.W / 2) < v.R.W / 2 && v.sy(e.z) > 0 && v.sy(e.z) < v.R.H) { this.named = true; v.due.unshift({ s: 'THE HEARSE', sub: 'It cannot turn. Let a tree or a pillar stop it', T: 4.4, c: ['#eabd4f', '#80501b'], e }); } const s = Math.sin(e.a), c = Math.cos(e.a), V = H.v;
    { /* a stride is one round of the drawing, so what you hear is what you see */ const n = Math.floor(this.legs / 8); if (n !== this.stride && V > 60) { this.stride = n; v.sound.hooves(e.x, e.z, e.st === 'act'); } } this.legs += dt * Math.min(26, V > 30 ? 6 + V / 14 : 6); this.spin += dt * Math.min(20, V / 3.1); if (V < 60 || (this.dust -= dt) > 0) return; const fast = e.st === 'act'; this.dust = fast ? .035 : .16;
    const side = Math.random() < .5 ? 12 : -12, back = 10 + Math.random() * 34, bx = e.x - Math.sin(H.cab) * back + Math.cos(H.cab) * side, bz = e.z - Math.cos(H.cab) * back - Math.sin(H.cab) * side; v.add('puff', bx, bz); if (fast) { v.spray(e.x + s * 26, e.z + c * 26, 3, e.a + Math.PI, 1.1, 3, 170, H.wild ? FIRE : GOLD.slice(1)); v.kick(1.6 * Math.max(0, 1 - Math.hypot(e.x - S.p.x, e.z - S.p.z) / 260)); }
  }
  /** Which two pictures, and whether it stands or lies. */
  pics(e: En, S: Sim): [team: number, coach: number] {
    const A = this.v.a.chars, H = S.hearse, d = turnTo(e.a, 16), D = turnTo(e.a, 8), C = turnTo(H.cab, 8), at = (q: { n: number; fps: number; f: number[][] }, i: number, t: number) => q.f[i][Math.floor(t * q.fps) % q.n], once = (q: { n: number; fps: number; f: number[][] }, i: number, t: number) => q.f[i][Math.max(0, Math.min(q.n - 1, Math.floor(t * q.fps)))];
    if (e.st === 'stag' || e.st === 'rec') {
      const down = A.teamdown, over = A.coachover, t = e.t, left = e.T - e.t; if (e.st === 'rec' && left < .42) { /* up again, the way it fell */ const n = Math.floor(left / .42 * 3); return [n > 0 ? down.fall.f[D][n - 1] : A.team.run.f[d][3], n > 0 ? over.fall.f[C][n - 1] : A.coach.roll.f[turnTo(H.cab, 16)][0]]; }
      /* they kick slowly at first, and wildly before they get up: that is how you see your time run out */ const fall = down.fall.n / down.fall.fps, k = e.st === 'rec' ? t * 15 : t < e.T - 1 ? (t - fall) * 5 : (e.T - 1 - fall) * 5 + (t - e.T + 1) * 11; return [e.st === 'stag' && t < fall ? once(down.fall, D, t) : down.kick.f[D][Math.floor(Math.max(0, k)) % down.kick.n], e.st === 'stag' ? once(over.fall, C, t) : over.fall.f[C][over.fall.n - 1]];
    }
    const T = A.team, z = H.lane, coach = A.coach.roll.f[turnTo(H.cab, 16)][Math.floor(this.spin) % 3]; if (H.v > 34) return [T.run.f[d][Math.floor(this.legs) % T.run.n], coach]; if (e.st === 'wind' && z) { const left = z.dur - z.t; return [left < HEARSE.lock ? T.rear.f[d][left > HEARSE.lock - .08 ? 0 : 1] : at(T.paw, d, e.t * 1.8), coach]; } return [at(T.paw, d, this.v.t), coach];
  }
  /** Called for it instead of what common foes get. */
  body(e: En, S: Sim, q: Queue) {
    if (e.dead >= 0) return; const v = this.v, H = S.hearse, [t, c] = this.pics(e, S), down = e.st === 'stag' || e.st === 'rec', since = v.t - this.hit, kx = since < .05 ? Math.round(Math.sin(this.from) * 2) : since < .1 ? Math.round(Math.sin(this.from)) : 0, x = v.sx(e.x) + kx, up = v.hop(e.x, e.z) >> 1, y = v.sy(e.z) - up, foot = v.sy(e.z), s = Math.sin(e.a), k = Math.cos(e.a), zt = e.z + k * 24, zc = e.z - Math.cos(H.cab) * 26, warn = e.st === 'wind' && !!H.lane && H.lane.dur - H.lane.t < HEARSE.lock, act = e.st === 'act';
    const edge = warn ? (Math.floor(v.t * 18) % 2 ? '#fff0ae' : '#ff8a35') : act ? '#ff8a35' : down && e.st === 'stag' ? (e.T - e.t < 1 && Math.floor(v.t * 8) % 2 ? '#ffffff' : '#eabd4f') : '', flash = e.flash > 0 ? /* it is so large that a full flash would be a white wall */ (v.t - this.hit < .07 ? .3 : .08) : 0, /* rime climbs its wheels and the horses' legs, never higher: the black coach has to stay a black coach */ frost = e.frozen > 0 ? 999 : e.chill > 0 ? Math.round(2 + Math.min(1, e.chill / S.brim(e)) * (down ? 5 : 11)) : 0, cuts = (e.bleed > 0 ? Math.max(1, Math.min(4, Math.floor(e.bleed))) : 0) + (e.curse > 0 ? 8 : 0);
    v.shad(t, x, v.sy(e.z)); v.shad(c, x, v.sy(e.z)); const put = (i: number, z: number) => { if (edge) q.push([z - .02, () => v.line(i, x, y, foot, hex(edge), 1, 2)]); q.push([z, () => v.spr(i, x, y, flash, foot, 1, 0, 1.2, 1.16, 1.18, 2, 0, 0, frost, cuts, frost || cuts ? 44 : 0)]); }; put(c, zc); put(t, zt);
    if (H.wild) { /* its wheels burn: flames that trail behind when it runs */ const F = v.a.fx, sc = Math.sin(H.cab), cc = Math.cos(H.cab), age = Math.min(1, (v.t - this.lit) / .3); WHEELS.forEach(([l, w], i) => { const wx = e.x + sc * l + cc * w * (down ? .4 : 1), wz = e.z + cc * l - sc * w * (down ? .4 : 1), A = F[age < 1 || act ? 'fireM' : 'fireS'], f = A.f[i % A.f.length][Math.floor(v.t * A.fps + i * 5) % A.n]; q.push([wz + (Math.abs(sc) > .7 && w < 0 === sc > 0 ? 14 : .5), () => v.spr(f, v.sx(wx), v.sy(wz) - 2, 0, v.sy(wz), 1, 3, ...v.mood.flame)]); if (act) v.spray(wx, wz, 8, e.a + Math.PI, .8, 1, 120, FIRE); }); }
    if (e.burn > 0) { const A = v.a.fx.fireS, n = e.burn < 4 ? 2 : 3; for (let i = 0; i < n; i++) { const l = -10 - i * 14, X = e.x + Math.sin(H.cab) * l, Z = e.z + Math.cos(H.cab) * l, f = A.f[(i + 1) % A.f.length][Math.floor(v.t * A.fps + i * 3) % A.n]; v.hushed(q, .05, .55).push([Z + 1, () => v.spr(f, v.sx(X), v.sy(Z) - (down ? 14 : 38), 0, v.sy(Z), 1, 3, ...v.mood.flame)]); } }
    /* the marks of a Headsman and an Inquisitor sit on the nearer horse, where its neck is */ const nx = x + Math.round(s * (down ? 30 : 32)); if (e.line) q.push([zt + .3, () => v.axeman.collar(e, nx, v.sy(e.z + k * 34) + (down ? 24 : 0), 0, 0, 0)]); q.push([zt + .4, () => v.glazier.brand(e, S, x, y - (down ? 24 : 40), foot)]);
    /* what its lane ends at stands out in gold: that is what will stop it */ const o = H.end?.o; if (o && (e.st === 'wind' || act) && o.at < 0) { const C = v.a.chars[o.id]; if (C?.idle) { const i = C.idle.f[0][0]; q.push([o.z - .02, () => v.line(i, v.sx(o.x), v.sy(o.z), v.sy(o.z), hex(Math.floor(v.t * 6) % 2 ? '#fff0ae' : '#eabd4f'))]); } }
  }
  draw(S: Sim, q: Queue) {
    const v = this.v, A = v.a.chars, w = this.wreck; if (w) { const T = A.teamdown.die, C = A.coachover.die, n = Math.min(T.n - 1, Math.floor(w.t * T.fps)), t = T.f[turnTo(w.a, 8)][n], c = C.f[turnTo(w.cab, 8)][n], x = v.sx(w.x), y = v.sy(w.z), k = Math.max(0, (w.t - LIE) / SINK), /* it goes dark, because what counts now is the gold */ l = 1 - .5 * Math.max(0, Math.min(1, (w.t - .35) / .6)), sink = (i: number) => Math.round(k * k * v.a.frames[i][3]); if (!k) { v.shad(t, x, y); v.shad(c, x, y); } q.push([w.z - Math.cos(w.cab) * 26 - 8, () => v.settle(c, x, y, sink(c), w.t < .06 ? .5 : 0, l)], [w.z + Math.cos(w.a) * 24 - 8, () => v.settle(t, x, y, sink(t), w.t < .06 ? .5 : 0, l)]); }
    const g = S.hearse.gold; if (g) { /* its coffin comes down out of the wreck, and the lid slides off */ const C = A.gravegold, x = v.sx(g.x), y = v.sy(g.z), h = g.t < .34 ? 52 * (1 - (g.t / .34) ** 2) : g.t < .5 ? 5 * Math.sin((g.t - .34) / .16 * Math.PI) : 0, n = Math.floor((g.t - .75) * C.open.fps), i = n < 0 ? C.idle.f[0][0] : C.open.f[0][Math.min(C.open.n - 1, n)]; if (h < 8) v.shad(i, x, y); q.push([g.z + 34, () => { v.line(i, x, y - Math.round(h), y, hex(g.t > .74 && Math.floor(v.t * 3) % 2 ? '#fff0ae' : '#eabd4f')); v.spr(i, x, y - Math.round(h), g.t > .74 && g.t < .8 ? .6 : 0, y, 1, 0, 1.1, 1.1, 1.05); if (g.t > .95) for (let j = 0; j < 8; j++) { const u = (v.t * .5 + j * .27) % 1, X = x - 3 + Math.round(Math.sin(j * 2.7) * 10); if (u < .86) v.rect(X, y - 13 - u * 26, 1, u < .5 ? 2 : 1, GOLD[u < .3 ? 1 : u < .6 ? 2 : 3]); } }]); }
  }
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) {
    const e = S.hearse.e ?? S.hearse.ghost, v = this.v; if (e && e.dead < 0) { const s = Math.sin(e.a), c = Math.cos(e.a), down = e.st === 'stag'; if (S.hearse.wild) put(e.x - s * 30, e.z - c * 30 + 8, 14, 170, BLAZE, .9 + .08 * Math.sin(v.t * 13)); else put(e.x - s * 8, e.z - c * 8 + 12, down ? 12 : 30, 150, LAMP, down ? .55 : .85); }
    const g = S.hearse.gold; if (g && g.t > .8) put(g.x, g.z + 12, 20, 130, SUN, Math.min(1, (g.t - .8) * 3) * (.75 + .05 * Math.sin(v.t * 8)));
  }
  /** A place that will stop it has no outline of its own: a ring of the same gold round its foot. */
  rings(S: Sim, put: (x: number, z: number, r: number, w: number, c: string, a: number) => void) { const e = S.hearse.e, o = S.hearse.end?.o; if (e && o && o.id === 'place' && (e.st === 'wind' || e.st === 'act')) put(o.x, o.z, o.r + 9, 1.6, Math.floor(this.v.t * 6) % 2 ? '#fff0ae' : '#eabd4f', 1); }
  /** One line over the gold while it lies there. */
  words(S: Sim) { const g = S.hearse.gold, v = this.v; if (!g || g.t < 1.1 || Math.hypot(g.x - S.p.x, g.z - S.p.z) > 130) return; v.text('Grave gold: gild a blessing', Math.max(80, Math.min(v.R.W - 80, v.sx(g.x))), Math.max(60, v.sy(g.z) - 52), '#fff0ae', 1); }
  /** It, or its gold, when it is off the screen: something to follow at the edge. */
  *near(S: Sim): Iterable<[x: number, y: number, gold: boolean]> { const v = this.v, H = S.hearse, o = H.e && H.e.dead < 0 ? H.e : H.ghost ?? H.gold; if (!o) return; const x = v.sx(o.x), y = v.sy(o.z, 16); if (x < -20 || x > v.R.W + 20 || y < -14 || y > v.R.H + 22) yield [x, y, !H.e && !H.ghost]; }
}
