// What the game sounds like and why. Rules are in SOUND.md: the bell belongs to the Abbot, threat is louder than reward, and quiet is part of the mix.
import type { Ev, Sim } from '../sim/sim.ts'; import { BOSS_AT, HUSH } from '../sim/sim.ts'; import type { Audio2, Play, Snd } from './audio';
const cl = (v: number) => Math.max(0, Math.min(1, v)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** When he can be heard during the run. The gaps shrink until he arrives. */
export const TOLLS_AT = [48, 108, 160, 204, 240, 268, 290, 306, 318];
const FLESH: Record<string, Snd> = { skel: 'hit', archer: 'hit', wraith: 'hitw', priest: 'hitw', brute: 'hitb', boss: 'hitb' }, TELL: Record<string, [Snd, number]> = { skel: ['t_skel', 0], wraith: ['t_wraith', 0], archer: ['t_archer', 0], priest: ['t_priest', 0], brute: ['t_brute', 0], boss: ['t_boss', 0] };
/** How loud the tune plays when nothing is happening. */
const BASE = .7;
export class Sound {
  a: Audio2; heat = 0; fear = 0; levels: number[] = []; onToll: (n: number) => void = () => { /* set by the view */ }; startBoss: (delay: number) => void; private toll = 0; private beat = 0; private far = 8; private px = 0; private pz = 0; private hitAt = -9; private hitN = 0; private clock = 0; private base = 6; private stepAt = 0;
  constructor(a: Audio2) { this.a = a; this.startBoss = d => { a.music('boss', d, .25); }; } reset() { this.heat = this.fear = 0; this.toll = 0; this.beat = 0; this.far = 8; this.hitN = 0; this.base = 6; }
  private put(n: Snd, e: { x: number; z: number }, o: Play = {}) { const dx = e.x - this.px, d = Math.hypot(dx, e.z - this.pz); return this.a.play(n, { pan: dx / 230, far: cl((d - 70) / 260), ...o }); }
  /** Warnings skip the room's fog: always clear, always a little ahead of everything. */
  private tell(id: string, e: Ev) { const [n, db] = TELL[id] ?? TELL.skel, d = Math.hypot(e.x - this.px, e.z - this.pz); this.put(n, e, { bus: 'tell', db, far: cl((d - 120) / 320), gap: id === 'skel' ? .1 : .07, max: id === 'boss' ? 2 : 3 }); if (id === 'brute' || id === 'boss') this.a.duck(.6, .5, .5); }
  event(e: Ev, S: Sim) {
    const a = this.a; switch (e.k) {
      case 'swing': this.put(e.n === 3 ? 'swingH' : 'swing', e, { db: e.n === 3 ? -1 : -3, rate: Math.min(1.25, S.atkSpeed()) }); break;
      case 'slam': this.put('slam', e, { max: 2, db: 1 }); a.duck(.62, .06, .22); break;
      case 'hit': { if (e.src === 'strike') { if (this.clock - this.hitAt > .07) this.hitN = 0; this.hitAt = this.clock; if (this.hitN++ < 2) this.put(FLESH[e.id] ?? 'hit', e, { gap: .012, db: -2.5 * (this.hitN - 1), at: (this.hitN - 1) * .016 }); } else if (e.src === 'spirit') this.put('hitw', e, { db: -6, gap: .09, max: 2 }); else if (e.src === 'bleed') this.put('blood', e, { gap: .08, max: 2 }); if (e.crit && (e.src === 'strike' || e.src === 'bleed')) { if (this.put('crit', e, { gap: .14, max: 2, key: true })) a.duck(.6, .07, .25); } break; }
      case 'zap': this.put('zap', e, { gap: .07, max: 3 }); break; case 'bolt': if (this.put('bolt', e, { gap: .07, max: 3, db: e.r > 30 ? 0 : -7, key: e.r > 30 }) && e.r > 30) a.duck(.55, .1, .35); break;
      case 'boom': { const [n, db]: [Snd, number] = e.c === 'pale' ? ['shatter', -3] : e.c === 'ember' ? ['fire', 1] : e.c === 'storm' ? ['zap', 3] : e.c === 'gold' ? ['stag', 0] : e.c === 'grave' ? ['grave', -1] : ['blast', 0]; this.put(n, e, { db, gap: .2, max: 2 }); break; }
      case 'die': { const n: Snd = e.id === 'wraith' || e.id === 'priest' ? 'd_ghost' : e.id === 'brute' ? 'd_brute' : 'd_bone'; this.put(n, e, { gap: .055, max: 4, db: e.elite ? 3 : 0 }); if (e.ice) this.put('shatter', e, { db: -7, gap: .12, max: 2 }); else if (e.src === 'burn' || e.src === 'field') this.put('fire', e, { db: -10, gap: .3, max: 1 }); if (e.elite || e.id === 'brute') { this.put('d_brute', e, { max: 1, key: true }); a.duck(.35, .5, .9); } break; }
      case 'dash': this.put('dash', e); break; case 'vigil': this.put('vigil', e, { vary: 0, key: true }); a.duck(.2, .7, .9); break;
      case 'hurt': this.put('hurt', e, { bus: 'tell', vary: .03, db: 1 }); a.duck(.25, .3, .7); break;
      case 'wardhit': case 'ward': this.put('ward', e, { gap: .06, max: 2 }); break; case 'wardbreak': this.put('shatter', e, { db: 2 }); break; case 'cut': this.put('cut', e, { gap: .05, max: 3 }); break;
      case 'wrath': case 'candle': a.play('wrath', { vary: 0, db: 1, bus: 'tell' }); for (const pan of [-.75, .75]) a.play('wrathSide', { vary: 0, pan, gap: 0, max: 2, bus: 'tell' }); a.duck(.02, 2.3, .9); a.clear(.22, .75, .45); break; case 'grace': this.put('grace', e, { vary: 0, key: true }); break;
      case 'freeze': this.put('freeze', e, { gap: .1, max: 3 }); break; case 'stagger': if (e.big) { this.put('stag', e, { max: 1, key: true }); a.duck(.3, .4, .7); } break;
      case 'wind': this.tell(e.id, e); break; case 'loose': this.put('loose', e, { gap: .05 }); break;
      case 'strike': { const k = e.zone, id = k.src?.f.id; if (k.k === 'ring') { if (id === 'boss') { this.put('bell', e, { vary: 0, rate: 1, gap: .3, max: 3, bus: 'tell', db: -2 }); a.duck(.4, .5, .8); } } else if (k.k === 'circle') { if (id === 'brute' || id === 'boss' && k.r > 40) { this.put('quake', e, { gap: .08, max: 3, key: true }); a.duck(.4, .15, .5); } else this.put('blast', e, { gap: .06 }); } else if (id === 'boss') this.put('s_boss', e, { gap: .1 }); else if (id === 'wraith') this.put('s_wraith', e, { gap: .06 }); else this.put('s_skel', e, { gap: .06, max: 3 }); break; }
      case 'spawn': if (e.id !== 'boss' && this.heat < .45) this.put('spawn', e, { gap: 1.1, max: 1 }); break; case 'elite': this.put('elite', e, { gap: .4, far: .2, bus: 'tell' }); a.duck(.1, 1.5, 1); break;
      case 'boss': a.play('bell', { vary: 0, db: 1, bus: 'tell' }); a.play('elite', { vary: 0, at: .04 }); this.startBoss(2.6); break;
      case 'phase': a.play('bell', { vary: 0, db: 1, rate: e.n === 2 ? .94 : .87, bus: 'tell' }); a.play('bearer', { at: .7 }); a.duck(.08, 1.3, .7); break;
      case 'hush': for (let i = 0; i < Math.min(4, e.n); i++) a.play('d_bone', { at: i * .07, gap: 0, pan: [.5, -.6, .2, -.3][i], far: .25, key: true, bus: 'tell', db: -3 }); a.play('heart', { at: 2.2, db: -8, bus: 'tell' }); a.play('heart', { at: 3.7, db: -6, bus: 'tell' }); break;
      case 'won': a.play('bellEnd', { vary: 0, db: 2, bus: 'tell' }); a.music('', 0, .12); break; case 'dead': a.play('dead', { vary: 0, bus: 'tell', db: 2 }); a.music('', 0, .35); break;
      case 'soul': this.put('soul', e, { gap: .32, max: 1 }); break; case 'level': a.play('level', { vary: 0, bus: 'ui' }); break; case 'relic': a.play('relic', { vary: 0, bus: 'ui' }); break; case 'chosen': a.play('seal', { bus: 'ui' }); break; case 'shrine': if (e.n === 0) this.put('quake', e, { db: -5, key: true }); break; case 'taper': this.put('fire', e, { db: -9, gap: .1, max: 2 }); break; case 'virtue': this.put('grace', e, { vary: 0, key: true }); a.play('seal', { bus: 'ui' }); break; case 'crumble': this.put('quake', e, { db: -11, gap: .3, max: 1 }); break; case 'heal': if (e.n > 6) this.put('heal', e, { gap: 1.5 }); break;
    }
  }
  /** Several foes felled by one blow: a low knock under the bones. */
  fell(n: number, x: number, z: number) { if (n > 2) this.put('quake', { x, z }, { db: -16 + Math.min(6, n), rate: 1.35, max: 1, gap: .3 }); }
  ignite(x: number, z: number) { this.put('fire', { x, z }, { db: -5, gap: .4, max: 1 }); }
  /** A giant's body reaching the ground. */
  fall(x: number, z: number) { this.put('quake', { x, z }, { db: -7, max: 1, gap: .2 }); }
  step(x: number, z: number) { if (this.clock - this.stepAt > .2) { this.stepAt = this.clock; this.a.play('step', { vary: .08 }); this.px = x; this.pz = z; } }
  /** How much danger there is right now, 0 to 1, against what this minute usually brings. */
  threat(S: Sim) { const p = S.p; let q = 0; for (const e of S.en) { if (e.dead >= 0) continue; const d = Math.hypot(e.x - p.x, e.z - p.z), near = cl(1 - (d - 45) / 210); q += (.55 + e.f.cost * .45) * near * (e.elite ? 1.8 : 1) + (e.st === 'wind' ? 1.1 * near : 0); } for (const z of S.zones) if (!z.done && z.src && Math.hypot(z.x - p.x, z.z - p.z) < 60) q += .8; return q; }
  update(dt: number, S: Sim, o: { live: boolean; card: boolean }) {
    const a = this.a, p = S.p; this.clock += dt; this.px = p.x; this.pz = p.z; const hp = p.hp / p.max, q = S.state === 'play' ? this.threat(S) : 0; this.base += (4.5 + S.t * .035 - this.base) * Math.min(1, dt * .3); const raw = q / (q + this.base), T = cl((raw - .25) / .36 + .16 * cl(S.t / BOSS_AT) - .04); this.heat += (T - this.heat) * Math.min(1, dt * (T > this.heat ? 1.1 : .42)); const f = ss(.42, .16, hp); this.fear += (f - this.fear) * Math.min(1, dt * (f > this.fear ? 4 : .5)); if (!o.live) return;
    a.muffle(o.card ? 2 : S.slow > 0 || p.vigil > 0 && S.slow > 0 ? 1 : 0); if (S.state !== 'play') { if (o.card && !S.boss) a.layer(0, BASE, .8); return; } const t = S.t, boss = S.boss, end = boss ? 0 : ss(BOSS_AT - HUSH - .1, BOSS_AT - HUSH, t);
    if (!boss) { while (this.toll < TOLLS_AT.length && t >= TOLLS_AT[this.toll]) { const k = this.toll / (TOLLS_AT.length - 1); if (k < .55) a.play('bellFar', { vary: 0, db: -7 + k * 11, pan: .4 - k * .6, bus: 'tell' }); else a.play('bell', { vary: 0, db: -15 + k * 12, far: .55 * (1 - k) + .12, cut: 500 + 2600 * k * k, pan: -.2, bus: 'tell' }); a.duck(.75 - k * .5, .6 + k, 1); this.onToll(this.toll++); } if (t > 200) a.warm('boss');
      const h = this.heat, go = 1 - end, dread = ss(222, 316, t); // The tune always plays, with a trace of pulse under it. Everything else has to be earned.
      this.levels = [BASE * go, (.28 + .82 * ss(.08, .26, h)) * go, ss(.24, .42, h) * (.8 + .4 * h) * go, ss(.52, .7, h) * 1.15 * go, Math.max(this.fear, ss(.82, .93, h) * .8) * go, dread * .95 * go]; this.levels.forEach((v, i) => a.layer(i, v, end > 0 ? .45 : i === 5 ? 1.5 : .8, i === 5 ? .35 + dread * .6 : 1));
    } else { const g = boss.gate, n = boss.phase, stun = boss.stun > 0; this.levels = g ? [0, 0, 0, 1] : [stun ? .55 : 1, n >= 1 ? 1 : 0, n >= 2 ? 1 : 0, this.fear * .7]; this.levels.forEach((v, i) => a.layer(i, v, g ? .35 : .12, stun ? .55 : 1)); }
    a.loop('wind', end ? 3 : -2 - this.heat * 7); let bd = 1e9, bx = 0; for (const b of S.props(p.x, p.z, 170)) if (b.id === 'brazier') { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; bx = b.x; } } a.loop('coals', bd < 170 ? 3 - bd / 9 : -60, (bx - p.x) / 200, .5);
    if (this.fear > .05) { if ((this.beat -= dt) <= 0) { this.beat = 1.02 - .42 * this.fear; a.play('heart', { db: -9 + 10 * this.fear, vary: .01, bus: 'tell' }); } } else this.beat = 0; if ((this.far -= dt) <= 0) { this.far = 9 + a.rnd() * 13; if (this.heat < .5) a.play('far', { db: -2, pan: a.rnd() < .5 ? -.7 : .7, vary: .1 }); }
  }
}
