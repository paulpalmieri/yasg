// The page of the great sword: the three swords stand side by side in broken
// stone, the one you carry in a shaft of light. Below them, what the one you
// look at does with each class, and three settings that wait for runes.
import { armOf, ARMS, PAIRS, type ArmId } from '../sim/arms.ts';
import { WAYS } from '../sim/ways.ts';
import type { Hud } from './hud';
import { ARM_HUE } from './monolith.ts';
import { aloud } from './inks.ts';

const INK = '#07060c', TXT = '#ece9d8', DIM = '#8c97a3', LT = '#eabd4f', HOT = '#fff0ae', LINE = '#3a2c22', FAINT = '#6c6d74';
/** The colour of each class, as on its tree. */
const OF_WAY: Record<string, string> = { headsman: '#d8404a', inquisitor: '#f0c050', gravecaller: '#4fae8c', exorcist: '#a9a7e6' };
const COLD = [.5, .52, .62], WARM = [.8, .81, .88], FULL = [1, 1, 1];
/** How deep a sword stands in its stone, and how far it comes out while you look at it. */
const SUNK = 8, RISE = 6;
interface Box { x: number; y: number; w: number; h: number }
/** The block's slot, over the lower edge of a card. */
const FOOT = { wide: 20, small: 17 };
/** How deep a painting of so many rows stands in a card of height `h`: a long one goes deeper, so that its pommel stays inside when it rises. */
export const sunk = (rows: number, h: number, foot: number) => Math.max(SUNK, rows - (h - foot) + RISE + 7);
interface Plan { wide: boolean; /** How far apart the rows of the table are. */ step: number; head: number; cards: Box[]; info: Box; runes: number }

/** Where everything stands. In a small window the swords are the small ones, and their words move below them. */
export function armoryPlan(W: number, H: number): Plan {
  const wide = W >= 560 && H >= 350, low = H < 325, tight = H < 300, w = Math.min(wide ? 214 : 190, Math.floor((W - 20 - 16) / 3));
  const h = wide ? 184 : tight ? 112 : 116, info = wide ? 74 : tight ? 72 : 94, bare = tight ? 20 : low ? 24 : 34, sum = bare + h + 4 + info + 4 + 25;
  const spare = Math.max(0, H - 32 - sum - 4), gap = Math.min(9, Math.floor(spare / 5));
  const top = Math.max(low ? 3 : 5, Math.floor((spare - gap * 3) / 2)), x = (W - w * 3 - 16) >> 1, y = top + bare + gap;
  return {
    wide, step: wide || tight ? 12 : 14, head: top, cards: [0, 1, 2].map(i => ({ x: x + i * (w + 8), y, w, h })),
    info: { x, y: y + h + 4 + gap, w: w * 3 + 16, h: info }, runes: y + h + info + 8 + gap * 2,
  };
}

export class Armory {
  H: Hud;
  /** The sword you carry. */
  arm: ArmId = 'g_sword';
  /** Which one the page describes: 0 to 2. */
  look = 0;
  /** How far each has come out of its stone, 0 to 1, and when that began. */
  private up = [0, 0, 0]; private since = [-9, -9, -9];
  /** When one was last taken, and the clock of the last picture. */
  private hit = -9; private t = 0;
  constructor(H: Hud) { this.H = H; }
  load(s: string | null) { this.arm = armOf(s); this.look = this.index; }
  /** What is kept between visits. */
  get save(): string { return this.arm; }
  private get index() { return ARMS.findIndex(a => a.id === this.arm); }
  enter() { this.look = this.index; this.up = [0, 0, 0]; this.since = [-9, -9, -9]; this.hit = -9; }
  move(dx: number, dy: number) { void dy; if (dx) this.look = (this.look + Math.sign(dx) + ARMS.length) % ARMS.length; }
  /** Takes the sword you look at. True if it is another one than before. */
  use(): boolean {
    const id = ARMS[this.look].id; if (id === this.arm) return false;
    this.arm = id; this.hit = this.H.v.t; return true;
  }
  /** For screen readers: the sword, and what it does with each class. */
  tell(): string {
    const a = ARMS[this.look], on = a.id === this.arm, best = WAYS.find(w => PAIRS[w.id]?.[a.id].best);
    return `${a.name}. ${aloud(a.text)}. Speed ${a.speed}, reach ${a.reach}, weight ${a.weight} of 5. ` +
      `${best ? `Best with ${best.name}. ` : ''}${on ? 'This is your sword.' : `Press ${this.H.say('ok')} to equip.`}`;
  }

  draw() {
    const { H } = this, { v } = H, P = armoryPlan(H.W, H.H), dt = Math.max(0, Math.min(.05, v.t - this.t)); this.t = v.t;
    const k = 1 - Math.pow(1 - Math.min(1, H.in / .4), 3);
    // A mouse that points at nothing asks about nothing: then the page is about your own sword.
    if (H.dev === 'mouse') this.look = /^arm\d$/.test(H.hot) ? +H.hot.slice(3) : this.index;
    H.dim(.84 * Math.min(1, H.in / .25));
    if (H.H < 325) v.big('CHOOSE YOUR SWORD', H.W >> 1, P.head); else H.head('CHOOSE YOUR SWORD', P.head);
    const drop = Math.round((1 - k) * 18);
    P.cards.forEach((b, i) => this.card({ ...b, y: b.y + drop * (1 + (i + 1) % 2) }, i, P.wide, dt));
    this.info({ ...P.info, y: P.info.y + drop }, P.wide, P.step);
    this.runes(P.runes + drop);
  }

  private card({ x, y, w, h }: Box, i: number, wide: boolean, dt: number) {
    const { H } = this, { v } = H, a = ARMS[i], mine = a.id === this.arm, me = i === this.look, C = ARM_HUE[a.id].ramp, t = v.t;
    H.btn('arm' + i, x, y, w, h); H.frame(x, y, w, h, LINE, LT, undefined, mine ? 'gold' : 'bronze');
    // It comes out of the stone while you look at it, and drops back in.
    const to = me ? 1 : 0; if (to && !this.up[i] && this.since[i] < t - .5) this.since[i] = t;
    this.up[i] = Math.max(0, Math.min(1, this.up[i] + (to ? dt / .16 : -dt / .09)));
    const e = this.up[i], lift = Math.round((e * (2 - e)) * RISE), since = t - this.hit, struck = mine && since < .5;
    const art = v.a.frames[H.fx((wide ? 'arm_' : 'armS_') + a.id)], cx = x + (wide ? 44 : 31), foot = y + h - (wide ? FOOT.wide : FOOT.small);
    if (mine) this.shaft(cx, y + 4, foot, wide, C, struck ? Math.max(0, 1 - since / .5) : 0);
    const base = v.a.frames[H.fx('arm_base')], tone = mine ? FULL : me ? WARM : COLD;
    const put = (f: number[], X: number, Y: number, c: number[], flash = 0) => v.R.push(X - f[4], Y - f[5], f[2], f[3], f[0], f[1], c[0], c[1], c[2], 1, 0, flash, Y);
    v.R.clip = [x + 4, y + 4, x + w - 4, y + h - 4]; put(base, cx, foot, mine ? [.95, .92, .86] : [.5, .52, .6]);
    const Y = foot + sunk(art[3], h, y + h - foot) - lift + (struck && since < .08 ? 2 : 0); v.R.clip = [x + 4, y + 3, x + w - 4, foot + 1];
    for (const [p, q] of [[1, 0], [-1, 0], [0, -1]]) if (me || mine) {
      const c = me ? [1, .94, .68] : [.55, .42, .22]; v.R.push(cx - art[4] + p, Y - art[5] + q, art[2], art[3], art[0], art[1], c[0], c[1], c[2], me ? e : .8, 4, 0, Y);
    }
    put(art, cx, Y, tone, struck ? Math.max(0, .8 - since * 4) : 0);
    this.glint(art, cx - art[4], Y - art[5], t - this.since[i], me);
    v.R.clip = null;
    this.words({ x: x + (wide ? 82 : 61), y, w: w - (wide ? 93 : 70), h }, i, wide, mine, me);
  }
  /** A slanting band of light runs once from the pommel to the point. */
  private glint(f: number[], X: number, Y: number, t: number, on: boolean) {
    if (!on || t < .08 || t > .62) return;
    const head = (t - .08) / .54 * (f[3] + 40) - 20, { R } = this.H.v;
    for (let j = 0; j < f[3]; j++) {
      const mid = Math.round(f[4] + (head - j) * 1.6), a = Math.max(0, mid - 5), b = Math.min(f[2], mid + 5);
      if (b > a) R.push(X + a, Y + j, b - a, 1, f[0] + a, f[1] + j, 1, 1, 1, 1, 0, .62, Y);
    }
  }
  /** The light your sword stands in: two flat cones, one in the other, and sparks that rise through them. */
  private shaft(cx: number, top: number, foot: number, wide: boolean, C: readonly string[], flash: number) {
    const { v } = this.H, n = foot - top, R = wide ? [17, 34] : [12, 24];
    for (const [out, a] of [[1, .3], [.62, .34]]) for (let j = 0; j < n + 5; j += 3) {
      const h = Math.round((R[0] + (R[1] - R[0]) * j / n) * out), m = j > n ? 1 - (j - n) / 9 : 1;
      v.rect(cx - h * m, top + j, h * 2 * m, Math.min(3, n + 5 - j), C[0], a + flash * .3);
    }
    for (let j = 0; j < 9; j++) {
      const u = (v.t / (2.6 + j % 4 * .4) + j * .618) % 1, a = Math.min(1, u * 6, (1 - u) * 3) * v.sparks;
      v.rect(cx + Math.sin(j * 2.4) * R[1] * .8 * (1 - u * .4), foot + 2 - u * n * .72, 1, u < .5 ? 2 : 1, C[u < .4 ? 3 : 2], a * .8);
    }
  }
  private words({ x, y, w, h }: Box, i: number, wide: boolean, mine: boolean, me: boolean) {
    const { H } = this, { v } = H, a = ARMS[i], on = mine || me; let Y = y + 13;
    v.name(a.name, x, Y, on ? '#ffffff' : '#b9b4a8'); Y += 13;
    if (wide) {
      for (const l of H.wrap(a.says, w)) { v.text(l, x, Y, on ? LT : '#a08a58'); Y += 10; }
      Y += 3; H.para(a.text, x, Y, w, on ? TXT : '#9a98a0', on ? LT : '#9a98a0', 10);
    } else if (h > 100) for (const l of H.wrap(a.says, w)) { v.text(l, x, Y, on ? LT : '#a08a58'); Y += 10; }
    const rows: [string, number][] = [['Speed', a.speed], ['Reach', a.reach], ['Weight', a.weight]], step = wide ? 12 : 11, bw = Math.min(9, Math.floor((w - 34) / 5) - 1);
    rows.forEach(([s, n], r) => {
      const by = y + h - (wide ? 25 : 21) - (3 - r) * step; v.text(s, x, by, on ? '#b7b2a6' : FAINT);
      for (let j = 0; j < 5; j++) {
        const X = x + 33 + j * (bw + 1); v.rect(X - 1, by, bw + 2, 6, INK);
        v.rect(X, by + 1, bw, 4, j < n ? on ? '#c48a36' : '#6b5232' : '#24232e'); if (j < n) v.rect(X, by + 1, bw, 1, on ? HOT : '#8f7348');
      }
    });
    const by = y + h - (wide ? 19 : 17);
    if (mine) v.text('Equipped', x, by, LT); else if (me) H.rich('{ok}Equip', x, by, HOT);
  }

  /** What the sword you look at does with each class. The best match has a light behind it and says so. */
  private info({ x, y, w, h }: Box, wide: boolean, step: number) {
    const { H } = this, { v } = H, a = ARMS[this.look], X = x + 13; let Y = y + (wide ? 9 : 8); H.frame(x, y, w, h);
    if (wide) { v.name(`${a.name} with each class`, X, Y, '#ffffff'); Y += 14; }
    else if (step < 14) { H.para(v.textW(aloud(a.text)) <= w - 26 ? aloud(a.text) : a.says, X, Y, w - 26, TXT, LT); Y = y + 21; }
    else { const s = aloud(a.text), L = H.wrap(s, w - 26); Y = H.para(s, X, Y + (L.length < 2 ? 5 : 0), w - 26, TXT, LT, 10); Y = y + 31; }
    const full = WAYS.map(q => q.name), long = w > 430, names = long ? full : full.map(s => s.replace(/^The /, '')), nw = Math.max(...names.map(s => v.textW(s))) + 20;
    const pw = wide ? Math.max(...WAYS.map(q => v.textW(PAIRS[q.id][a.id].name))) + 12 : 0, end = x + w - 13;
    WAYS.forEach((q, r) => {
      const p = PAIRS[q.id][a.id], ry = Y + r * step, c = OF_WAY[q.id];
      if (p.best) { v.rect(x + 5, ry - 3, w - 10, Math.min(13, step), '#3a2712'); v.rect(x + 5, ry - 3, 2, Math.min(13, step), LT); }
      for (let j = -2; j <= 2; j++) v.rect(X + 1 + Math.abs(j), ry + 3 + j, 5 - Math.abs(j) * 2, 1, j < 0 ? '#ffffff' : c, j < 0 ? .75 : 1);
      v.text(names[r], X + 11, ry, p.best ? '#ffffff' : c); let tx = X + nw;
      if (pw) { v.text(p.name, tx, ry, p.best ? HOT : '#c9c4b4'); tx += pw; }
      const need = v.textW(p.text), free = end - tx;
      // Where the words do not fit beside it, the star alone marks the best match.
      const tag = p.best && need <= free - v.textW('Best match') - 22 ? 'Best match' : '', fits = need <= free - (p.best ? 16 : 0);
      // In a narrow window the name stands for it: no line is ever cut off.
      H.para(fits ? p.text : p.name, tx, ry, w, p.best ? TXT : DIM, p.best ? LT : '#c9c4b4'); if (p.best) { this.star(end - (tag ? v.textW(tag) + 9 : 4), ry + 3); v.text(tag, end, ry, LT, 2); }
    });
  }
  private star(x: number, y: number) { const { v } = this.H; v.rect(x, y - 3, 1, 7, LT); v.rect(x - 3, y, 7, 1, LT); v.rect(x - 1, y - 1, 3, 3, HOT); }
  /** Three empty settings. Nothing here can be pressed yet. */
  private runes(y: number) {
    const { H } = this, { v } = H, s = 'Runes. Coming soon.', wide = 3 * 27 + 6 + v.textW(s); let x = (H.W - wide) >> 1;
    for (let i = 0; i < 3; i++, x += 27) v.spr(H.fx('arm_rune'), x + 11, y + 12, 0, y, 1, 0, .85, .85, .9);
    v.text(s, x + 6, y + 9, DIM);
  }
}
