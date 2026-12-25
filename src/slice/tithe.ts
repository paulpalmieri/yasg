// What the Abbot's Tithe looks like: his altar on the map, and the candles he plants in the ring to get his own back. Rules in src/sim/tithe.ts, art in tools/bake/slice/tithe.ts.
import { type Haunt, HAUNT, stays } from '../sim/haunts.ts'; import { TITHE, WAX } from '../sim/tithe.ts'; import type { Ev, Sim } from '../sim/sim.ts'; import type { View } from './view'; import { GREAT_WICK, WICKS } from './wicks.ts';
type Queue = import('./view').Queue; type RGB = [number, number, number]; const TAU = Math.PI * 2, EMBER = ['#fff3c4', '#ffc35c', '#f0762a', '#b2391a', '#4a1420'], WAXY = ['#e07a4a', '#b93a2c', '#8a1c28', '#561020'], SMOKE = ['#6f7880', '#4e5663', '#343a48'], RED: RGB = [1.9, .8, .34], WARM: RGB = [1.7, .92, .4];
export class Tribute {
  private v: View; /** The flame on its way from the altar to you. */ private leap = -1; private from: [number, number] = [0, 0]; /** Candles of his you have been told about. */ private told = 0; constructor(v: View) { this.v = v; }
  reset() { this.leap = -1; this.told = 0; this.said = false; }
  event(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e; switch (e.k) {
      case 'tithe': { const h = S.haunts.list.find(q => q.k === 'tithe'); this.leap = 0; this.from = h ? [h.x, h.z] : [x, z]; v.light(this.from[0], this.from[1], 34, 220, RED, 1.6, .7); v.burst(this.from[0], this.from[1], 34, 22, EMBER, 90, 120, .8); v.kick(3, .04); v.due.push({ s: 'CANDLE TAKEN', sub: 'The Abbot is harder, his chest is better', T: 3, c: ['#e07a4a', '#561020'] }); break; }
      case 'wax': v.light(e.fx, e.fz, 40, 110, RED, .9, .2); this.told++; break;
      case 'waxburst': v.blast(x, z, e.r, 'ember', 'g'); v.fx[v.fx.length - 1].foe = true; v.burst(x, z, 8, 40, EMBER, 210, 210, .9); v.burst(x, z, 6, 14, WAXY, 150, 200, .8); v.light(x, z, 24, 300, RED, 2, .55); v.kick(7, .05); break;
      case 'waxout': if (e.how === 'cut') { const a = Math.atan2(x - S.p.x, z - S.p.z); v.spray(x, z, 18, a, 1.2, 16, 170, WAXY); v.burst(x, z, 26, 10, EMBER, 70, 90, .4); v.light(x, z, 22, 110, WARM, .9, .16); v.kick(2, .02); } for (let i = 0; i < 4; i++) v.add('puff', x + Math.sin(i / 4 * TAU) * 6, z + Math.cos(i / 4 * TAU) * 4); break;
      case 'haunted': if (e.of === 'tithe' && e.st === 'lost') v.burst(x, z, 34, 8, SMOKE, 20, -40, .9); break;
      default: break;
    }
  }
  step(dt: number, S: Sim) { if (this.leap < 0) return; this.leap += dt / .5; if (this.leap >= 1) { this.leap = -1; const v = this.v; v.light(S.p.x, S.p.z, 24, 170, RED, 1.5, .5); v.burst(S.p.x, S.p.z, 22, 20, EMBER, 110, 130, .6); } }
  private up(h: Haunt) { const out = h.out < 0 ? 0 : Math.max(0, h.out - stays(h) + 1.1); return h.out < 0 ? 1 - Math.pow(1 - Math.min(1, h.t / HAUNT.rise), 3) : 1 - Math.min(1, out) ** 2; }
  private fire(x: number, y: number, foot: number, big: 0 | 1, seed: number) { const v = this.v, F = big ? v.a.fx.fireM : v.a.fx.fireS; v.spr(F.f[(seed & 1) + 1][Math.floor(v.t * F.fps + seed * 3) % F.n], x, y, 0, foot, 1, 3, ...v.mood.flame); }
  altar(h: Haunt, q: Queue) {
    const v = this.v, A = v.a.chars.altar, taken = h.st === 'paid', i = (taken ? A.bare : A.lit).f[0][0], f = v.a.frames[i], x = v.sx(h.x), y = v.sy(h.z), up = this.up(h), k = Math.round((1 - up) * f[3]); if (!k) v.shad(i, x, y);
    q.push([h.z + 3, () => { const hide = !k && v.covers(x, y, f[5] - 4, f[2] * .5); if (hide) v.spr(i, x, y, 0, y, .42); else v.sink(i, x + (k && k < f[3] ? Math.floor(v.t * 30) % 2 : 0), y, k, 0); if (k) return; const F = v.a.fx.wick; WICKS.tithe.forEach(([cx, cy, cz, t], j) => v.spr(F.f[j % F.f.length][Math.floor(v.t * F.fps + j * 3) % F.n], x + Math.round(cx), v.sy(h.z + cz, (cy + t) * .79) + 1, 0, y, 1, 3, ...v.mood.flame)); if (!taken && h.st === 'up') this.fire(x, v.sy(h.z, GREAT_WICK.altar * .79) + 1, y, h.fill > .5 ? 1 : 0, 1); }]);
  }
  draw(S: Sim, q: Queue) {
    const v = this.v; if (this.leap >= 0) q.push([9e6, () => { for (let j = 0; j < 5; j++) { const k = Math.max(0, this.leap - j * .06), g = k * k * (3 - 2 * k), X = v.sx(this.from[0] + (S.p.x - this.from[0]) * g), Y = v.sy(this.from[1] + (S.p.z - this.from[1]) * g, 32 - 8 * g + Math.sin(g * Math.PI) * 26), s = [5, 4, 3, 2, 1][j]; v.rect(X - (s >> 1), Y - (s >> 1), s, s, EMBER[j]); } }]);
    for (const w of S.tithe.wax) {
      if (w.t < WAX.fly) { /* it is thrown from his hand and turns over once */ const k = w.t / WAX.fly, X = v.sx(w.fx + (w.x - w.fx) * k), Y = v.sy(w.fz + (w.z - w.fz) * k, 34 * (1 - k) + 12 + Math.sin(k * Math.PI) * 46), i = v.a.chars.wax.burn.f[0][0], x = v.sx(w.x), y = v.sy(w.z); void i; q.push([9e5, () => { v.rect(x - 5, y - 1, 10, 3, '#05050c', .35); for (let j = 3; j >= 0; j--) { const b = Math.max(0, k - j * .05), s = [6, 5, 3, 2][j]; v.rect(v.sx(w.fx + (w.x - w.fx) * b) - (s >> 1), v.sy(w.fz + (w.z - w.fz) * b, 34 * (1 - b) + 12 + Math.sin(b * Math.PI) * 46) - (s >> 1), s, s, ['#fff3c4', '#ffc35c', '#f0762a', '#b2391a'][j]); } v.rect(X - 1, Y - 1, 2, 2, '#ffffff'); }]); continue; }
      if (w.st === 'burst') continue; const A = v.a.chars.wax, left = Math.max(0, 1 - (w.t - WAX.fly) / WAX.burn), burning = w.st === 'burn', i = burning ? A.burn.f[0][Math.min(A.burn.n - 1, Math.floor((1 - left) * A.burn.n))] : A.cut.f[0][0], x = v.sx(w.x), y = v.sy(w.z), late = burning && left * WAX.burn < WAX.warn; v.shad(i, x, y);
      q.push([w.z + .5, () => { const a = burning ? 1 : Math.max(0, 1 - Math.max(0, w.off - .4) / .4); v.line(i, x, y, y, late ? [1, .95, .77] : [.94, .46, .16], burning ? 1 : 0); v.spr(i, x, y, w.t - WAX.fly < .07 || w.off >= 0 && w.off < .05 ? .8 : 0, y, a); if (burning) this.fire(x, v.sy(w.z, (GREAT_WICK.floor - (1 - left) * GREAT_WICK.burns) * .79 + 2), y, late ? 1 : 0, 2); }]);
    }
  }
  /** Pale round the altar, closing on it as the candle comes loose. Red round a planted one: this is how far it will reach. */
  rings(S: Sim, put: (x: number, z: number, r: number, w: number, c: string, a: number) => void) {
    for (const h of S.haunts.list) if (h.k === 'tithe' && h.st === 'up' && h.t > .5) { put(h.x, h.z, TITHE.reach, h.on ? 1.6 : 1, h.on ? '#fff0d0' : '#b8a888', h.on ? .95 : .6); if (h.fill > .02) put(h.x, h.z, TITHE.r + 3 + (TITHE.reach - TITHE.r - 3) * (1 - h.fill), 1.4, '#ffc35c', .95); }
    for (const w of S.tithe.wax) if (w.st === 'burn' && w.t > WAX.fly && !w.zone) { const k = Math.min(1, (w.t - WAX.fly) / .25); put(w.x, w.z, WAX.r * (1 - (1 - k) ** 3), 1.2, '#d23a33', .8); }
  }
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) {
    const n = this.v.t * 9; for (const h of S.haunts.list) if (h.k === 'tithe') { const u = this.up(h), lit = h.st === 'up'; put(h.x, h.z + 16, lit ? 44 : 14, lit ? 130 : 70, lit ? RED : WARM, (lit ? .62 + h.fill * .5 : .35) * u + .05 * Math.sin(n)); }
    for (const w of S.tithe.wax) if (w.st === 'burn' && w.t > WAX.fly) put(w.x, w.z + 10, 30, 100, RED, .7 + .06 * Math.sin(n + w.x));
  }
  words(h: Haunt): string[] { return h.st === 'up' && h.fill < .35 ? ['Take his candle', 'Harder boss, better chest'] : []; }
  /** The first of his candles say what to do with them, the first three nights. */
  tell(S: Sim) { const v = this.v, w = S.tithe.wax.find(q => q.st === 'burn' && q.t > WAX.fly + .15 && /* after that it is time to run */ q.t < WAX.fly + WAX.burn - .7); if (!w || this.told > 2 || (v.known.wax ?? 0) > 3) return; if (this.told && !this.said) { this.said = true; v.known.wax = (v.known.wax ?? 0) + 1; v.onKnown(); } const s = 'Break the candle', m = v.textW(s) / 2 + 6; v.text(s, Math.max(m, Math.min(v.R.W - m, v.sx(w.x))), Math.max(66, v.sy(w.z) - 48), '#fff0ae', 1); }
  private said = false;
}
