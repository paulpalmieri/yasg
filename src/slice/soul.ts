// What the Lost Soul looks like in play: the child, the light she carries, and the gate it opens. Rules in src/sim/soul.ts, art in tools/bake/slice/soul.ts.
import { type Haunt, HAUNT, stays } from '../sim/haunts.ts'; import { gated, SOUL, walks } from '../sim/soul.ts'; import type { Ev, Sim } from '../sim/sim.ts'; import type { View } from './view'; import { WICKS } from './wicks.ts';
type Queue = import('./view').Queue; type RGB = [number, number, number]; const TAU = Math.PI * 2, dir8 = (a: number) => ((Math.round(a / (TAU / 8)) % 8) + 8) % 8;
const MOON = ['#ffffff', '#dbe5fa', '#a9bae4', '#7486bd'], DAY = ['#ffffff', '#fff0c4', '#ffd98a', '#e8b45a'], DUST = ['#6f7880', '#4e5663', '#343a48'], PALE: RGB = [.95, 1.12, 1.6], /** She is painted pale, so the lights round her must not wash her out. */ DIM: RGB = [.74, .78, .86], WARM: RGB = [1.7, .92, .4], SUN: RGB = [2, 1.55, .9];
/** Where the wick is in her pictures, in pixels from her feet, for each of the eight ways she can look (measured in the sheet). Seen from behind it stands out beside her shoulder, or you would never see her light on the way home. */
const UP: [number, number][] = [[-1, -9], [5, -10], [8, -14], [9, -16], [9, -16], [-9, -16], [-9, -14], [-6, -9]];
const WICK = { sit: [[0, -3], [7, -4], [10, -9], [9, -11], [9, -11], [-9, -11], [-11, -10], [-7, -5]] as [number, number][], stand: UP, walk: UP, bow: [[-1, -2], [5, -3], [8, -7], [8, -9], [8, -9], [-8, -9], [-9, -7], [-7, -4]] as [number, number][] }; type Pose = keyof typeof WICK;
/** The way she is drawn: never straight from behind, so her light always shows. */
const looks = (a: number) => { const d = dir8(a); return d !== 4 ? d : Math.sin(a) >= 0 ? 3 : 5; };
export class Child {
  private v: View; /** Her light goes over to whoever holds her, one spark at a time. */ private sparks: { x: number; z: number; tx: number; tz: number; t: number }[] = []; private due = 0; constructor(v: View) { this.v = v; }
  reset() { this.sparks = []; }
  event(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e; switch (e.k) {
      case 'led': v.light(x, z, 16, 210, PALE, 1.6, .5); v.burst(x, z, 14, 26, MOON, 120, 90, .7); v.kick(2); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; v.add('puff', e.gx + Math.sin(a) * 34, e.gz + Math.cos(a) * 18 + 4); } break;
      case 'stir': v.quake(x, z, 2.5, 150); break;
      case 'gutter': v.light(x, z, 16, 80, WARM, .8, .3); break;
      case 'dawn': v.light(x, z + 6, 40, 380, SUN, 1.9, 1.1); v.light(x, z + 10, 20, 200, [1.6, 1.5, 1.3], 1.4, .5); v.burst(x, z + 8, 26, 40, DAY, 190, 150, 1.1); v.kick(6, .06); break;
      case 'haunted': if (e.of !== 'soul' || e.st !== 'lost') break; { const h = S.haunts.list.find(q => q.k === 'soul'); if (h?.met) { v.due.push({ s: 'CHILD LOST', sub: '', T: 1.8, c: ['#a9bae4', '#343a68'] }); v.burst(x, z, 16, 18, MOON, 40, -60, 1.1); v.light(x, z, 14, 70, PALE, .7, .5); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; v.add('puff', h.gx + Math.sin(a) * 32, h.gz + Math.cos(a) * 16 + 4); } } else for (let i = 0; i < 5; i++) v.add('puff', x + Math.sin(i / 5 * TAU) * 9, z + Math.cos(i / 5 * TAU) * 6); } break;
      default: break;
    }
  }
  step(dt: number, S: Sim) {
    for (const s of this.sparks) s.t += dt; this.sparks = this.sparks.filter(s => s.t < .4); const h = S.haunts.child; if (!h || !h.held || (this.due -= dt) > 0) return; this.due = .09;
    const L = S.en.filter(e => e.dead < 0 && e.st === 'chase' && Math.hypot(e.x - h.x, e.z - h.z) < SOUL.grab + e.f.r); if (L.length) { const e = L[Math.floor(Math.random() * L.length)]; this.sparks.push({ x: h.x, z: h.z, tx: e.x, tz: e.z, t: 0 }); }
  }
  private pose(h: Haunt): Pose { return h.st === 'up' ? 'sit' : h.held || h.st === 'lost' ? 'bow' : h.st === 'open' || h.go ? 'walk' : 'stand'; }
  /** How far the gate is out of the ground, and how far its door stands open: it opens as she comes near. */
  private up(h: Haunt) { const rise = 1 - Math.pow(1 - Math.min(1, this.since(h) / 1.1), 3), out = h.out < 0 ? 0 : Math.max(0, h.out - stays(h) + 1.2); return Math.max(0, rise - Math.min(1, out / 1.1) ** 2); }
  private born = new WeakMap<Haunt, number>(); private since(h: Haunt) { let t = this.born.get(h); if (t === undefined) this.born.set(h, t = this.v.t); return this.v.t - t; }
  private ajar(h: Haunt) { if (h.st === 'open') return 1; if (h.st === 'lost') return 0; return Math.max(0, Math.min(1, (150 - Math.hypot(h.gx - h.x, h.gz - h.z)) / 100)); }
  draw(h: Haunt, S: Sim, q: Queue) {
    const v = this.v, A = v.a.chars; if (gated(h)) {
      const open = this.ajar(h), an = open > 0 ? A.gate.open : A.gate.shut, i = an.f[0][open > 0 ? Math.min(an.n - 1, Math.floor(open * (an.n - 1) + .2)) : 0], f = v.a.frames[i], x = v.sx(h.gx), y = v.sy(h.gz), k = Math.round((1 - this.up(h)) * f[3]); if (!k) { v.shad(i, x, y); v.mass(i, x, y); }
      q.push([h.gz - 1, () => { const p = v.heroAt, hide = v.R.hide === 2 && !k && p[1] < y - 4 && p[1] > y - f[5] + 6 && Math.abs(p[0] - x) < f[2] * .45; if (hide) v.spr(i, x, y, 0, y, .42); else v.sink(i, x + (k && k < f[3] ? Math.floor(v.t * 30) % 2 : 0), y, k, 0, 1, 1, 1, 4); if (k) return; const F = v.a.fx.wick; WICKS.gate.forEach(([cx, cy, cz, t], j) => v.spr(F.f[j % F.f.length][Math.floor(v.t * F.fps + j * 3) % F.n], x + Math.round(cx), v.sy(h.gz + cz, (cy + t) * .79) + 1, 0, y, 1, 3, ...v.mood.flame)); }]);
    }
    /* home: she walks on into the light and is gone in it */ const home = h.st === 'open', gone = h.st === 'lost' ? h.out / 1.1 : home ? h.out / .5 : 0; if (gone < 1) {
      const P = this.pose(h), an = A.child[P], d = looks(home ? Math.PI : h.a), n = P === 'walk' ? Math.floor((h.walk + (home ? h.out * 40 : 0)) / 5.2) % an.n : Math.floor(v.t * an.fps) % an.n, i = an.f[d][n], up = h.st === 'up' && h.t < HAUNT.rise ? h.t / HAUNT.rise : 1, z = h.z - (home ? h.out * 14 : 0), x = v.sx(h.x), y = v.sy(z); v.shad(i, x, y); if (!home && !gone) v.folk.push([i, x, y, 0, 0, .65]);
      const [wx, wy] = WICK[P][d], fx = x + wx, fy = y + wy, back = d > 2 && d < 6, flame = () => { if (gone) return; const F = v.a.fx.wick, L = h.light, t = Math.floor(v.t * F.fps); if (L > .5) v.spr(F.f[1][t % F.n], fx, fy, 0, y, 1, 3, ...v.mood.flame); else if (L > .2) { v.rect(fx - 1, fy - 2, 2, 3, '#ffc35c'); v.rect(fx - (t % 3 ? 1 : 0), fy - 3, 1, 2, '#fff3c4'); } else { v.rect(fx, fy - 1, 1, 2, t % 4 ? '#f0762a' : '#ffc35c'); } };
      /* whoever holds her stands behind her: she is the one you have to find */ q.push([z + (h.held ? 16 : 0), () => { if (back) flame(); const al = up * (1 - gone); v.spr(i, x, y - (h.st === 'lost' ? Math.round(gone * 9) : 0), 0, y, al, home ? 4 : 0, ...(home ? [1, .97, .84] as RGB : DIM)); if (!back) flame(); }]);
      /* what is left of her light. It lies over everything, so it also says where she is */ if (walks(h)) q.push([8e5, () => { const w = 19, X = x - 10, Y = y - 40, n = Math.max(1, Math.round(h.light * w)), low = h.light < .35, on = Math.floor(v.t * 5) % 2; v.rect(X - 1, Y - 1, w + 2, 5, '#07060c'); v.rect(X, Y, w, 3, '#2a3158'); v.rect(X, Y, n, 3, low ? (on ? '#ffffff' : '#ffc35c') : h.held ? '#ffe2a0' : '#a9bae4'); v.rect(X, Y, n, 1, low && !on ? '#fff3c4' : '#ffffff'); }]);
    }
    for (const s of this.sparks) { const k = s.t / .4, X = v.sx(s.x + (s.tx - s.x) * k), Y = v.sy(s.z + (s.tz - s.z) * k, 14 + Math.sin(k * Math.PI) * 9); q.push([9e5, () => { v.rect(X - 1, Y - 1, 2, 2, k < .5 ? '#ffffff' : '#a9bae4'); }]); }
  }
  /** The light of the gate runs out over the floor. While you are too far from her, the edge of her courage is drawn: come back over it and she walks on. */
  rings(h: Haunt, S: Sim, put: (x: number, z: number, r: number, w: number, c: string, a: number) => void) {
    if (h.wave && h.wave < SOUL.out) { const k = h.wave / SOUL.out; put(h.gx, h.gz, h.wave, 7 * (1 - k) + 2, '#fff6dc', 1 - k * .5); put(h.gx, h.gz, h.wave * .9, 3, '#ffd98a', .7 * (1 - k)); }
    if (walks(h)) put(h.x, h.z, 15, 1.4, '#dbe5fa', .75); if (h.st === 'up' && h.t > HAUNT.rise) put(h.x, h.z, SOUL.meet, 1, '#a9bae4', .55); if (walks(h)) { const d = Math.hypot(S.p.x - h.x, S.p.z - h.z), far = d > SOUL.near; if (d > SOUL.near * .72) put(h.x, h.z, SOUL.near, far ? 1.6 : 1, far ? '#ffffff' : '#a9bae4', far ? .95 : Math.min(.6, (d / SOUL.near - .72) * 3)); }
  }
  lamps(h: Haunt, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) {
    const n = this.v.t * 9; if (h.out < 0 || h.out < .5 && h.st === 'open') { put(h.x, h.z - 4, 52, 62 + h.light * 62, PALE, .3 + h.light * .4); /* her candle lights the stones she is about to step on */ const a = h.a, k = h.st === 'up' ? 10 : 17; put(h.x + Math.sin(a) * k, h.z + Math.cos(a) * k, 17, 74, WARM, (.95 + .1 * Math.sin(n)) * h.light); }
    if (gated(h)) { const u = this.up(h), o = this.ajar(h), home = h.st === 'open' ? 1 : 0; put(h.gx, h.gz + 22 + o * 10, 34, 120 + o * 70 + home * 60, o > .1 ? SUN : WARM, (.5 + o * .55 + home * .4 + .04 * Math.sin(n)) * u); }
  }
  words(h: Haunt): string[] { return h.st === 'up' ? ['Take her hand', 'Walk her to the gate'] : []; }
}
