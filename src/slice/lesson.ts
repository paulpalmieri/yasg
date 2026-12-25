// The first lesson: one thing at a time, learned by doing it, and never shown again.
// It holds the night back (`Sim.hold`) and slows the dead (`Sim.slow`) while you find the keys.
import type { Input, Sim } from '../sim/sim'; import type { Hud } from './hud'; import { cap, printed, spoken, type Dev } from './pads.ts';
export type Learn = 'move' | 'strike' | 'dash' | 'cast' | 'wrath' | 'raise' | 'nail' | 'bodies' | 'mirror' | 'pillar' | 'swords' | 'mercy';
const ALL: Learn[] = ['move', 'strike', 'dash', 'cast', 'wrath', 'raise', 'nail', 'bodies', 'mirror', 'pillar', 'swords', 'mercy'];
const SAY: Record<Learn, string> = { move: 'Move', strike: 'Hold to attack', dash: 'Dodge enemy attacks', cast: 'Use Judgment', wrath: 'Use Wrath', /* only with The Long Silence in hand */ raise: 'Hold, then release to slam', /* only for an Inquisitor */ nail: 'Trap three in a triangle to call the hammer', /* only for a Gravecaller */ bodies: 'Judgment on bodies raises soldiers', /* only for an Exorcist */ mirror: 'Throw your bolts through the mirror', /* only with one of the three Librams */ pillar: 'Aim to move the light', swords: 'Aim the swords at enemies', mercy: 'Use it when surrounded' };
const CAPS: Record<Learn, Record<Dev, string[]>> = {
  move: { mouse: ['W', 'A', 'S', 'D'], keys: ['W', 'A', 'S', 'D'], pad: ['stick'] }, strike: { mouse: ['lmb'], keys: ['J'], pad: ['#2'] }, dash: { mouse: ['Space'], keys: ['Space'], pad: ['#0'] },
  cast: { mouse: ['rmb'], keys: ['K'], pad: ['#3'] }, wrath: { mouse: ['Q'], keys: ['L'], pad: ['#1'] }, raise: { mouse: ['lmb'], keys: ['J'], pad: ['#2'] }, nail: { mouse: ['rmb'], keys: ['K'], pad: ['#3'] }, bodies: { mouse: ['rmb'], keys: ['K'], pad: ['#3'] }, mirror: { mouse: ['lmb'], keys: ['J'], pad: ['#2'] },
  pillar: { mouse: ['rmb'], keys: ['K'], pad: ['#3'] }, swords: { mouse: ['rmb'], keys: ['K'], pad: ['#3'] }, mercy: { mouse: ['rmb'], keys: ['K'], pad: ['#3'] },
};
/** Where the clock of the night stands still: before the first dead man, with one, and with two. */
const HOLD = { still: 0, one: 4.9, two: 10.9 };
const IN = .2, OUT = .55, PATIENCE = 25;
export class Lesson {
  known = new Set<Learn>(); /** Only a run somebody plays teaches. */ on = false; cur: Learn | null = null;
  private t = 0; private did: { id: Learn; t: number } | null = null; private x = 0; private z = 0; private wait = 0; private dashes = 0; private woke = false;
  private save: (s: string) => void;
  constructor(save: (s: string) => void, s = '') { this.save = save; for (const q of s.split(',')) if (ALL.includes(q as Learn)) this.known.add(q as Learn); }
  begin(S: Sim) { this.on = true; this.cur = null; this.did = null; this.t = this.wait = 0; this.woke = false; this.dashes = 0; this.x = S.p.x; this.z = S.p.z; S.hold = HOLD.still; }
  private learn(id: Learn) { if (this.known.has(id)) return; this.known.add(id); this.save([...this.known].join()); if (this.cur === id) { this.did = { id, t: 0 }; this.cur = null; } }
  movedInCamp() { this.learn('move'); }
  private near(S: Sim, r: number) { return S.en.filter(e => e.dead < 0 && Math.hypot(e.x - S.p.x, e.z - S.p.z) < r).length; }
  /** A red mark that will land on you soon. */
  private danger(S: Sim) { const p = S.p; return S.zones.some(z => !z.done && z.dmg > 0 && !!z.src && z.t > z.dur * .3 && z.t < z.dur && S.inside(z, p.x, p.z, 4)); }
  update(dt: number, S: Sim, i: Input | null) {
    if (!this.on || S.state !== 'play') return; const p = S.p, k = this.known, red = this.danger(S), dashed = S.m.dashes > this.dashes; this.t += dt; if (this.did && (this.did.t += dt) > OUT) this.did = null; if (i && (Math.hypot(i.mx, i.mz) > .1 || i.atk || i.cast || i.dash || i.wrath)) this.woke = true;
    if (Math.hypot(p.x - this.x, p.z - this.z) > 34) this.learn('move'); if (p.kills > 0) this.learn('strike'); if (dashed && (this.cur === 'dash' || S.m.perfect > 0 || S.m.dashes >= 4)) this.learn('dash'); if (S.m.casts > 0) this.learn('cast'); if (S.m.wraths > 0) this.learn('wrath'); if (S.arm === 'g_hush' && p.act === 'atk3' && p.big > .8) this.learn('raise'); if (S.law.closed >= 2) { this.learn('cast'); this.learn('nail'); } if (S.grave.raised > 2) { this.learn('cast'); this.learn('bodies'); } if (S.silver.passed > 1) { this.learn('cast'); this.learn('mirror'); } if (S.book.held > 1.2) this.learn('pillar'); if (S.book.struck > 5) this.learn('swords'); if (S.book.given > 3) this.learn('mercy'); this.dashes = S.m.dashes;
    // the night goes no further than what you can do, but it does not wait for ever
    if (S.hold < 1e8) { if (k.has('strike') && !k.has('dash')) this.wait += dt; S.hold = !this.woke ? HOLD.still : !k.has('strike') ? HOLD.one : !k.has('dash') && this.wait < PATIENCE ? HOLD.two : 1e9; }
    if (!k.has('strike')) p.hp = Math.max(p.hp, p.max * .4); // nobody falls while still looking for the sword
    if (!k.has('dash') && red && k.has('strike')) S.slow = Math.max(S.slow, .06);
    const next: Learn | null = this.did ? null : !k.has('move') ? 'move' : !k.has('strike') ? 'strike' : !k.has('dash') && red ? 'dash' : !k.has('raise') && S.arm === 'g_hush' && S.t > 4 && S.en.some(e => e.dead < 0 && Math.hypot(e.x - p.x, e.z - p.z) < 150) ? 'raise' : S.law.on && !k.has('nail') && S.t > 4 && p.casts > 0 && S.en.filter(e => e.dead < 0 && Math.hypot(e.x - p.x, e.z - p.z) < 170).length >= 2 ? 'nail' : S.grave.on && !k.has('bodies') && S.t > 8 && p.casts > 0 && S.grave.bodies.filter(b => Math.hypot(b.x - p.x, b.z - p.z) < 170).length >= 2 ? 'bodies' : S.silver.on && !k.has('mirror') && S.silver.mirrors.some(m => m.t > .4 && m.T - m.t > 1 && Math.hypot(m.x - p.x, m.z - p.z) < 180) ? 'mirror' : S.book.pillar && !k.has('pillar') && S.t > 4 && (S.book.beam || p.casts > 0 && this.near(S, 150) > 2) ? 'pillar' : S.book.swords && !k.has('swords') && S.t > 4 && p.casts > 0 && this.near(S, 150) > 2 ? 'swords' : S.book.mercy && !k.has('mercy') && S.t > 4 && p.casts > 0 && this.near(S, 90) > 1 ? 'mercy' : !k.has('cast') && !S.book.on && S.t > 14 && p.casts > 0 && S.en.filter(e => e.dead < 0 && Math.hypot(e.x - p.x, e.z - p.z) < 130).length >= 3 ? 'cast' : !k.has('wrath') && p.grace >= 100 && k.has('dash') ? 'wrath' : null;
    // a prompt stays up a moment after its cause is gone, or it could not be read
    if (next !== this.cur && (next || this.t > 1.6)) { this.cur = next; this.t = 0; }
  }
  private line(id: Learn, dev: Dev) {
    return id === 'strike' && dev === 'mouse' ? 'Aim and hold to attack' : SAY[id];
  }
  tell(H: Hud) {
    const id = this.cur;
    if (!id) return '';
    const keys = CAPS[id][H.dev].map(c =>
      c === 'stick' ? 'Left stick' : c === 'lmb' ? 'Left mouse button' : c === 'rmb' ? 'Right mouse button'
      : c[0] === '#' ? spoken(printed(H.make, +c.slice(1))) : cap(c));
    return keys.join(' ') + '. ' + this.line(id, H.dev) + '.';
  }
  /** `held` says whether a key is down, so the caps move with your hands. */
  draw(H: Hud, held: (cap: string) => boolean) {
    const id = this.cur ?? this.did?.id; if (!this.on || !id) return;
    prompt(H, held, id, this.line(id, H.dev), this.t, H.H * .7, this.did?.t);
  }
}

/** Animated controls shared by camp and the first runs. */
export function prompt(H: Hud, held: (key: string) => boolean, id: Learn, label: string, time: number, cy: number, doneTime?: number) {
    const v = H.v, dev = H.dev, done = doneTime !== undefined, a = done ? 1 : Math.min(1, time / IN), out = done ? Math.max(0, (doneTime - OUT + .16) / .16) : 0, caps = CAPS[id][dev], keyb = caps.length === 4, wide = caps[0] === 'Space', w = keyb ? 47 : wide ? 44 : 15, h = keyb ? 33 : 17, tw = v.textW(label), X = Math.round((H.W - w - 8 - tw) / 2), Y = Math.round(cy - h / 2 + (1 - a) * 5 + out * 5);
    if (out > .75) return; caps.forEach((c, i) => { const x = X + (keyb ? (i ? (i - 1) * 16 : 16) : 0), y = Y + (keyb && i ? 16 : 0), /* until you touch them, the caps show how they are pressed, one after the other */ beat = (time - .7) / .42, on = done || held(c) || !caps.some(held) && beat > 0 && (id === 'raise' ? Math.floor(beat) % 4 < 3 : Math.floor(beat) % (caps.length * 2) === i * 2), s = wide ? 'space' : c === 'lmb' || c === 'rmb' || c === 'stick' ? c : dev === 'pad' ? 'pad' : 'cap'; H.put(`${s}_${on ? 1 : 0}`, x, y); if (s === 'cap' || s === 'space' || s === 'pad') v.text(s === 'pad' ? printed(H.make, +c.slice(1)) : cap(c), x + (s === 'space' ? 22 : 7.5), y + (on ? 5 : 3), on ? '#fff3b8' : '#ddd6c4', 1, false); });
    v.text(label, X + w + 8, Y + Math.round(h / 2) - 5, done ? '#ffd76a' : '#fff6df');
  }
