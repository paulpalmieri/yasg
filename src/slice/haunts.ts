// What the places you walk to look like in play: the Sealed Vault and the Blood Font here, the child in soul.ts, the Abbot's altar in tithe.ts. Rules in src/sim/haunts.ts, art in tools/bake/slice/haunts.ts.
import { FONT, type Haunt, HAUNT, VAULT, waits } from '../sim/haunts.ts'; import type { Ev, Sim } from '../sim/sim.ts'; import type { View } from './view'; import { CROWN } from './sizes.ts'; import { WICKS } from './wicks.ts'; import { Child } from './soul.ts'; import { Tribute } from './tithe.ts'; import { walks } from '../sim/soul.ts';
type Queue = import('./view').Queue; type RGB = [number, number, number];
const TAU = Math.PI * 2, DUST = ['#6f7880', '#4e5663', '#343a48'], CHIPS = ['#a9aaa4', '#7b7f86', '#565a65'], GOLD = ['#ffffff', '#fff0ae', '#eabd4f', '#bd842a'], COLD = ['#e6fff2', '#8fe0cc', '#3c9a94', '#1f5f66'], GORE = ['#ffb49a', '#ef6a4c', '#d23a33', '#8a1c24'], RUST = ['#d9b98f', '#b27d54', '#5a3425'];
const WARM: RGB = [1.7, .92, .4], TEAL: RGB = [.35, 1.3, 1.15], SUN: RGB = [1.9, 1.35, .55], ROSE: RGB = [1.5, .55, .42];
/** How high the lid of the vault and the blood in the bowl lie. */
const LID = 24, BOWL = 32;
/** Something that flies from one place to another along a low arc: the light of a bound soul, or a drop of blood. `to` is the hero when there is no place. */
interface Fly { x: number; z: number; h: number; tx: number; tz: number; th: number; hero: boolean; t: number; T: number; c: string[]; up: number }
export class Haunted {
  private v: View; private fly: Fly[] = []; private bleed = 0; private kid: Child; private due: Tribute; constructor(v: View) { this.v = v; this.kid = new Child(v); this.due = new Tribute(v); }
  reset() { this.fly = []; this.bleed = 0; this.kid.reset(); this.due.reset(); }
  private links(x: number, z: number, a: number, n: number) { this.v.throwOut('link', x, z, LID, a, 95, n); this.v.spray(x, z, LID, a, 1.6, n * 3, 150, RUST); }
  event(e: Ev, S: Sim) {
    this.kid.event(e, S); this.due.event(e, S); const v = this.v, { x, z } = e; switch (e.k) {
      case 'haunt': if (e.of === 'soul') { v.light(x, z, 16, 130, [.95, 1.12, 1.6], 1, .6); break; } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; v.add('puff', x + Math.sin(a) * 26, z + Math.cos(a) * 18 + 2); } v.burst(x, z, 4, 18, DUST, 90, 240, .8); break;
      case 'dent': { const a = Math.atan2(x - e.fx, z - e.fz), n = e.n >= HAUNT.blows ? 2 : 1, h = e.of === 'vault' ? LID : BOWL - 6; v.spray(x, z, h, a, 1.5, 12 * n, 170, CHIPS); v.throwOut('grit', x, z, h, a, 80, 3 * n); if (n > 1) v.throwOut('chip', x, z, h, a, 95, 3); if (e.of === 'vault') this.links(x, z, a, n > 1 ? 7 : 3); v.light(x, z, h + 6, 110, e.of === 'vault' ? SUN : ROSE, 1, .22); v.kick(3 + n * 2, .03 + n * .02); break; }
      case 'wake': v.light(x, z, 20, 230, TEAL, 1.5, .9); v.burst(x, z, LID, 34, COLD, 130, 120, .9); v.quake(x, z, 5, 230); v.kick(7, .06); break;
      case 'climb': if (!e.first) { v.light(x, z, 20, 190, TEAL, 1.1, .5); v.burst(x, z, LID, 16, COLD, 110, 120, .7); v.quake(x, z, 3, 170); v.kick(3); } break;
      case 'unbound': this.fly.push({ x, z, h: 14, tx: e.tx, tz: e.tz, th: LID, hero: false, t: 0, T: .55, c: COLD, up: 34 }); break;
      case 'pour': v.light(x, z, BOWL, 80, ROSE, .9, .25); break;
      case 'haunted': if (e.of === 'soul' || e.of === 'tithe') break; if (e.st === 'open') { v.light(x, z + 8, 30, 250, SUN, 1.3, .9); v.burst(x, z, LID, 40, GOLD, 140, 170, 1.1); v.quake(x, z, 5, 220); v.kick(7, .07); }
        else if (e.st === 'paid') { v.light(x, z, BOWL + 4, 190, ROSE, 1.5, .9); v.burst(x, z, BOWL, 26, GORE, 90, 150, .8); v.kick(3, .04); }
        else if (e.st === 'broken') { for (let i = 0; i < 14; i++) this.fly.push({ x: x + Math.sin(i * 2.4) * 9, z: z + Math.cos(i * 2.4) * 7, h: BOWL - 4, tx: 0, tz: 0, th: 22, hero: true, t: -i * .035, T: .42, c: GORE, up: 16 + (i % 4) * 7 }); v.throwOut('chip', x, z, 24, Math.atan2(x - S.p.x, z - S.p.z), 110, 5); v.light(x, z, BOWL, 170, ROSE, 1.3, .5); v.kick(6, .05); }
        else for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; v.add('puff', x + Math.sin(a) * 24, z + Math.cos(a) * 16 + 2); } break;
      default: break;
    }
  }
  step(dt: number, S: Sim) {
    this.kid.step(dt, S); this.due.step(dt, S); const v = this.v, p = S.p; for (const f of this.fly) { f.t += dt; if (f.t >= f.T) { const X = f.hero ? p.x : f.tx, Z = f.hero ? p.z : f.tz; v.burst(X, Z, f.th, 4, f.c, 50, 120, .3); if (!f.hero) v.light(X, Z, f.th, 80, TEAL, .8, .16); } } this.fly = this.fly.filter(f => f.t < f.T);
    /* it is drawn out of you in beads, one after the other */ const h = S.haunts.list.find(q => q.k === 'font' && q.on); if (!h) return; if ((this.bleed -= dt) <= 0) { this.bleed = .06; this.fly.push({ x: p.x, z: p.z, h: 24, tx: h.x, tz: h.z, th: BOWL, hero: false, t: 0, T: .34, c: GORE, up: 15 }); }
  }
  /** How far something is out of the ground, 0 to 1. */
  private up(h: Haunt) { const out = h.st === 'lost' ? h.out / 1.2 : Math.max(0, h.out - (h.k === 'vault' ? VAULT.stay : FONT.stay) + 1.1); return h.out < 0 ? 1 - Math.pow(1 - Math.min(1, h.t / HAUNT.rise), 3) : 1 - Math.min(1, out) ** 2; }
  /** Which candles of the vault burn: all of them until it is woken, then they burn down with its time. */
  private burns(h: Haunt, i: number) { return h.st === 'up' || h.st === 'open' || h.st === 'awake' && h.time / VAULT.T > i / WICKS.vault.length; }
  draw(S: Sim, q: Queue) {
    const v = this.v, A = v.a.chars; this.due.draw(S, q); for (const h of S.haunts.list) {
      if (h.k === 'soul') { this.kid.draw(h, S, q); continue; } if (h.k === 'tithe') { this.due.altar(h, q); continue; }
      const vault = h.k === 'vault', C = vault ? A.vault : A.font, an = vault ? (h.st === 'awake' ? C.awake : h.st === 'open' ? C.open : h.n ? C.spent : h.dents ? C.crack : C.shut) : h.st === 'broken' ? C.broken : h.dents ? C.crack : C.fill, n = h.st === 'open' ? Math.min(an.n - 1, Math.floor(h.out * an.fps)) : vault || h.st === 'broken' ? 0 : Math.round(h.fill * (an.n - 1)), i = an.f[0][n], f = v.a.frames[i], up = this.up(h), k = Math.round((1 - up) * f[3]);
      const hit = S.t - h.hit, away = Math.sign(h.x - S.p.x) || 1, x = v.sx(h.x) + (hit < .12 ? away * (hit < .06 ? 2 : 1) : 0) + (k && k < f[3] ? Math.floor(v.t * 30) % 2 : 0), y = v.sy(h.z); if (!k) { v.shad(i, x, y); v.mass(i, x, y); }
      q.push([h.z + (vault ? 6 : 2), () => { const hide = !k && v.covers(x, y, f[5] - 6, f[2] * .5); if (hide) v.spr(i, x, y, 0, y, .42); else v.sink(i, x, y, k, hit < .07 ? (vault ? .3 : .6) : 0, 1, 1, 1, 4);
        if (vault && !k) WICKS.vault.forEach(([cx, cy, cz, t], j) => { if (!this.burns(h, j)) return; const F = v.a.fx.wick; v.spr(F.f[j % F.f.length][Math.floor(v.t * F.fps + j * 3) % F.n], x + Math.round(cx), v.sy(h.z + cz, (cy + t) * .79) + 1, 0, y, 1, 3, ...v.mood.flame); });
        /* gold light stands over what is open */ if (h.st === 'open' && h.out > .35 && !k && !hide) for (let j = 0; j < 9; j++) { const g = (v.t * .55 + j * .23) % 1, X = x + Math.round(Math.sin(j * 2.7) * 15 + Math.sin(v.t * 2 + j) * 2); if (g < .86) v.rect(X, y - 22 - g * 34, 1, g < .5 ? 2 : 1, GOLD[g < .3 ? 1 : g < .6 ? 2 : 3]); } }]);
    }
    /* whoever is bound to it carries a small cold flame over the head: the light that flies back to the vault when they fall */ for (const e of S.en) if (e.band && e.dead < 0 && e.st !== 'rise') { const x = v.sx(e.x), y = v.sy(e.z) - (CROWN[e.f.id]?.[0] ?? 40) - 10; q.push([e.z + .1, () => { const f = Math.floor(v.t * 9 + e.id * 1.7) % 3, l = f === 1 ? 1 : f === 2 ? -1 : 0; for (const [a, b, w, h] of [[-2, 1, 5, 6], [-1, 0, 3, 8], [l - 1, -3, 3, 5]]) v.rect(x + a, y + b, w, h, '#07060c'); v.rect(x + l, y - 2, 1, 2, '#3c9a94'); v.rect(x - 1, y + 1, 3, 5, '#3c9a94'); v.rect(x, y, 1, 3, '#8fe0cc'); v.rect(x - 1, y + 3, 3, 2, '#8fe0cc'); v.rect(x, y + 3, 1, 3, '#f4fff8'); }]); }
    for (const f of this.fly) if (f.t >= 0) q.push([9e6, () => { const X = f.hero ? S.p.x : f.tx, Z = f.hero ? S.p.z : f.tz; for (let j = 0; j < 4; j++) { const k = Math.max(0, f.t / f.T - j * .07), g = k * k * (3 - 2 * k), s = j ? (j < 2 ? 2 : 1) : 3, a = f.x + (X - f.x) * g, b = f.z + (Z - f.z) * g, c = f.h + (f.th - f.h) * g + Math.sin(g * Math.PI) * f.up; v.rect(v.sx(a) - (s >> 1), v.sy(b, c) - (s >> 1), s, s, f.c[j]); } }]);
  }
  /** The circle in which the font drinks. Pale, because red on the floor means danger. */
  rings(S: Sim, put: (x: number, z: number, r: number, w: number, c: string, a: number) => void) { this.due.rings(S, put); for (const h of S.haunts.list) if (h.k === 'soul') this.kid.rings(h, S, put); else if (h.k === 'font' && h.st === 'up' && h.t > .5) put(h.x, h.z, FONT.reach, h.on ? 1.6 : 1, h.on ? '#fff0d0' : '#b8a888', h.on ? .95 : .6); }
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) {
    this.due.lamps(S, put); const n = this.v.t * 9; for (const h of S.haunts.list) { if (h.k === 'soul') { this.kid.lamps(h, put); continue; } if (h.k === 'tithe') continue; const u = this.up(h); if (u < .2) continue;
      if (h.k === 'vault') { if (h.st === 'awake') put(h.x, h.z + 20, 26, 170, TEAL, (.8 + .1 * Math.sin(this.v.t * 4)) * u); else if (h.st === 'open') put(h.x, h.z + 18, 30, 170, SUN, (.62 + .06 * Math.sin(n)) * u); else if (h.st === 'up') put(h.x, h.z + 30, 26, 130, WARM, (.5 + .06 * Math.sin(n)) * u); }
      else if (h.st !== 'broken') put(h.x, h.z + 12, 44, 90 + h.fill * 40, h.fill > .1 ? ROSE : [1.2, .8, .6], (.55 + h.fill * .6) * u); }
  }
  /** One line over a place you stand near, for as long as it waits: what to do with it. */
  words(S: Sim) {
    this.due.tell(S); const v = this.v, p = S.p; for (const h of S.haunts.list) { if (h.st !== 'up' || h.t < HAUNT.rise || Math.hypot(h.x - p.x, h.z - p.z) > 118) continue; const x = v.sx(h.x), y = v.sy(h.z) - { vault: 52, font: 58, soul: 40, tithe: 62 }[h.k], L = h.k === 'soul' ? this.kid.words(h) : h.k === 'tithe' ? this.due.words(h) : h.k === 'vault' ? h.dents ? ['One more hit'] : ['Break the seal', 'Heavy hits only'] : h.on || h.fill ? [] : h.dents ? ['One more hit'] : ['Stand: health for a blessing', 'Break: heal'], w = Math.max(...L.map(s => v.textW(s)), 0) / 2 + 6, X = Math.max(w, Math.min(v.R.W - w, x)); L.forEach((s, i) => v.text(s, X, Math.max(60, y) - (L.length - 1 - i) * 11, i ? '#c9c4b4' : '#fff0ae', 1)); }
  }
  /** Places that have something to say at the edge of the screen: while they are new, and when you are close. */
  *near(S: Sim): Iterable<[string, number, number]> { const v = this.v; for (const h of S.haunts.list) { if (walks(h)) { /* on her way it is the gate you look for */ const x = v.sx(h.gx), y = v.sy(h.gz, 16); if (x < -14 || x > v.R.W + 14 || y < -10 || y > v.R.H + 18) yield ['gate', x, y]; continue; } if (!waits(h) || h.t < HAUNT.rise || h.t > 7 && h.st !== 'awake' && Math.hypot(h.x - S.p.x, h.z - S.p.z) > 430) continue; const x = v.sx(h.x), y = v.sy(h.z, 16); if (x < -14 || x > v.R.W + 14 || y < -10 || y > v.R.H + 18) yield [h.k, x, y]; } }
}
