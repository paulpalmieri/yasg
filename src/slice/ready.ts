// The last screen before a run: which class, and which sword. It opens as you walk through the gate, over the camp, with what you chose last time already chosen.
import { ARMS, PAIRS, armOf, bestArm, type ArmId } from '../sim/arms.ts';
import { PATRONS, type Patron } from '../sim/data';
import { WAYS } from '../sim/ways';
import { HAMMER, hammerPose } from './hammer';
import type { Hud } from './hud';
import { aloud } from './inks';

const GOLD = '#eabd4f', IVORY = '#fff3cf', TEXT = '#e7e0d1', DIM = '#a79f90';
/** What the class does with Judgment, short enough for a card, and its colour. */
const CARD: Record<string, [string, string]> = {
  headsman: ['#ff8871', 'Judgment: giant blade\n3rd strike: throw it'],
  inquisitor: ['#94c6ff', 'Judgment: 3 nails\nHits all between them'],
  gravecaller: ['#82e1b5', 'Judgment: raise dead\nSoldiers fight for you'],
  exorcist: ['#cfc8ff', 'Strikes throw bolts\nJudgment: mirror'],
};
const ELEMENT: Record<Patron, string> = { ember: 'Fire', storm: 'Lightning', pale: 'Frost', martyr: 'Blood', grave: 'Spirit' };
const GLINT = ['#ffb09a', '#cfe2ff', '#9be8c4', '#e4deff'];
/** What the screen needs to know about the points of each class. */
export interface Ledger { /** Points that can be spent now. */ free(way: string): number }

export class Ready {
  /** The class and the sword that are chosen. */
  at = 0; arm: ArmId = 'g_sword';
  /** Which of the two rows the keys move in. */
  line = 0;
  /** How far the hand and the mirror are in their motion. They finish it when you look away. */
  private pose = WAYS.map(() => 0); private then = 0;
  private readonly H: Hud; private readonly L: Ledger;
  constructor(H: Hud, L: Ledger) { this.H = H; this.L = L; }

  get way() { return WAYS[this.at].id; }
  get pair() { return PAIRS[this.way][this.arm]; }
  /** Opens on what you played last. A class that was never played comes with the sword that suits it. */
  enter(way: string | null, arm: unknown) {
    const i = WAYS.findIndex(w => w.id === way);
    this.at = Math.max(0, i); this.arm = arm ? armOf(arm) : bestArm(this.way); this.line = 0; this.then = 0;
  }
  move(x: number, y: number) {
    if (y) { this.line = y > 0 ? 1 : 0; return; }
    if (this.line) this.arm = ARMS[(ARMS.findIndex(a => a.id === this.arm) + x + ARMS.length) % ARMS.length].id;
    else this.at = (this.at + x + WAYS.length) % WAYS.length;
  }
  /** A press on a card. True when it was one. */
  choose(id: string) {
    if (/^class\d$/.test(id)) { this.at = +id.slice(5); this.line = 0; return true; }
    if (/^sword\d$/.test(id)) { this.arm = ARMS[+id.slice(5)].id; this.line = 1; return true; }
    return false;
  }
  tell() {
    const w = WAYS[this.at], a = ARMS.find(q => q.id === this.arm)!, p = this.pair;
    return this.line ? `${a.name}. ${aloud(a.text)}. With ${w.name}: ${p.name}. ${aloud(p.text)}.${p.best ? ' Best match.' : ''}`
      : `${w.name}. ${aloud(CARD[w.id][1])}. ${w.kin.map(k => ELEMENT[k]).join(' and ')}. ${this.L.free(w.id) ? this.L.free(w.id) + ' points to spend.' : ''}`;
  }

  draw() {
    const { H } = this, { v, W } = H, h = H.H, cx = W >> 1;
    const n = v.a.fx.card_hand.f[0].length, dt = Math.max(0, Math.min(.05, H.in - this.then)) * v.a.fx.card_hand.fps; this.then = H.in;
    this.pose = this.pose.map((p, i) => i === this.at ? (p + dt) % n : p > 0 && p + dt < n ? p + dt : 0);
    H.dim(.86 * Math.min(1, H.in * 6));
    // In a small window you see a strip of each stained glass, and the swords say less.
    const small = W < 600 || h < 330, gap = small ? 6 : 8, all = Math.min(616, W - 12), glass = small ? Math.max(24, Math.min(112, h - 220)) : Math.min(112, h - 250);
    const cw = Math.floor((all - gap * 3) / 4), ch = glass + (small ? 72 : 70), sw = Math.floor((all - gap * 2) / 3), sh = small ? 42 : 66;
    const top = Math.max(0, (h - (small ? 26 : 32) - ch - sh - gap - 66) >> 1), cy = top + (small ? 26 : 32), sy = cy + ch + gap, left = cx - (all >> 1);
    v.big('CLASS AND SWORD', cx, top + (small ? 5 : 8));
    WAYS.forEach((_, i) => this.card(i, left + i * (cw + gap), cy, cw, ch, glass));
    ARMS.forEach((_, i) => this.sword(i, left + i * (sw + gap), sy, sw, sh, small));
    // What the two do together, the one line that changes with either choice.
    const { name, text, best } = this.pair, y = sy + sh + 8, tag = best ? 'Best match: ' : 'Together: ';
    const tw = v.nameW(tag + name); v.name(tag, cx - (tw >> 1), y, best ? GOLD : DIM); v.name(name, cx - (tw >> 1) + v.nameW(tag), y, IVORY);
    H.centre(text, cx, y + 13, W - 16, TEXT, GOLD);
    H.row([['back', '{back}Back'], ['way', '{e}Talents'], ['go', '{ok}Start run', true]]);
  }

  private card(i: number, x: number, y0: number, w: number, h: number, glass: number) {
    const { H } = this, { v } = H, W = WAYS[i], [color, does] = CARD[W.id], on = i === this.at;
    const hot = H.btn('class' + i, x, y0, w, h), y = y0 + this.rise(i), X = x + (w >> 1), focus = on && !this.line && H.dev !== 'mouse';
    H.frame(x, y, w, h, on ? GOLD : '#392b22', on || hot ? IVORY : GOLD, on ? '#33191f' : hot ? '#221620' : '#0b0810', on ? 'gold' : 'bronze');
    if (focus) this.ring(x, y, w, h);
    v.R.clip = [x + 4, y + 4, x + w - 4, y + 6 + glass]; this.glass(i, X, y + 6 - ((112 - glass) * .62 | 0), on, on ? 1 : hot ? .9 : .5); v.R.clip = null;
    const Y = y + glass + 10; v.name(W.name.replace('The ', ''), X, Y, on ? IVORY : hot ? color : '#c9bda6', 1);
    H.centre(does, X, Y + 12, w - 12, on || hot ? TEXT : DIM, on || hot ? GOLD : DIM, undefined, 10);
    // The two elements it is good with, each a small stone of its colour.
    const names = W.kin.map(k => ELEMENT[k]), tw = names.reduce((s, q) => s + v.textW(q) + 9, 8); let X0 = X - (tw >> 1);
    W.kin.forEach((k, j) => { const r = PATRONS[k].ramp; v.rect(X0, y + h - 14, 5, 5, '#07060b'); v.rect(X0 + 1, y + h - 13, 3, 3, r[2]); v.rect(X0 + 1, y + h - 13, 2, 1, r[3]); v.text(names[j], X0 + 9, y + h - 15, on || hot ? r[3] : DIM); X0 += v.textW(names[j]) + 17; });
    // Points that wait to be spent.
    const free = this.L.free(W.id); if (free) { const s = `+${free}`, bw = v.nameW(s) + 8, bx = x + w - bw - 9; v.rect(bx - 1, y + 9, bw + 2, 15, GOLD); v.rect(bx, y + 10, bw, 13, '#1b120f'); v.name(s, bx + (bw >> 1), y + 13, GOLD, 1); }
  }

  private sword(i: number, x: number, y0: number, w: number, h: number, small: boolean) {
    const { H } = this, { v } = H, A = ARMS[i], on = A.id === this.arm, best = bestArm(this.way) === A.id;
    const hot = H.btn('sword' + i, x, y0, w, h), y = y0 + this.rise(4 + i), focus = on && !!this.line && H.dev !== 'mouse';
    H.frame(x, y, w, h, on ? GOLD : '#392b22', on || hot ? IVORY : GOLD, on ? '#33191f' : hot ? '#221620' : '#0b0810', on ? 'gold' : 'bronze');
    if (focus) this.ring(x, y, w, h);
    // Hilt and shoulder of the sword: that is where the three differ. The rest goes on below the frame.
    const f = v.a.frames[H.fx('armS_' + A.id)], ax = x + (small ? 24 : 32), ay = y + 7 + f[3] - (small ? 13 : 0), k = on ? [1, 1, 1] : hot ? [.85, .86, .92] : [.5, .52, .6]; v.R.clip = [x + 4, y + 4, x + w - 4, y + h - 3];
    if (on) for (const [a, b] of [[1, 0], [-1, 0], [0, -1]]) v.R.push(ax - f[4] + a, ay - f[5] + b, f[2], f[3], f[0], f[1], .92, .74, .31, .9, 4, 0, y);
    v.R.push(ax - f[4], ay - f[5], f[2], f[3], f[0], f[1], k[0], k[1], k[2], 1, 0, 0, y); v.R.clip = null;
    const X = x + (small ? 46 : 60); v.name(A.name, X, y + (small ? 8 : 10), on ? IVORY : hot ? GOLD : '#c9bda6');
    if (best) { const r = x + w - 12, e = v.textW('Best match'), bold = X + v.nameW(A.name) + 6 < r - e; if (bold) v.text('Best match', r, y + (small ? 8 : 10), GOLD, 2); else this.star(r - 2, y + 11); }
    H.wrap(A.says, w - (small ? 52 : 68)).slice(0, small ? 2 : 1).forEach((s, j) => v.text(s, X, y + (small ? 19 : 23) + j * 9, on || hot ? TEXT : DIM));
    if (!small) (['speed', 'reach', 'weight'] as const).forEach((q, j) => {
      const X1 = X + j * 45; v.text(q[0].toUpperCase() + q.slice(1), X1, y + 37, DIM);
      for (let n = 0; n < 5; n++) v.rect(X1 + n * 7, y + 48, 5, 4, n < A[q] ? on ? GOLD : '#a5803a' : '#2b2430');
    });
  }
  private star(x: number, y: number) { const { v } = this.H; v.rect(x, y - 3, 1, 7, GOLD); v.rect(x - 3, y, 7, 1, GOLD); v.rect(x - 1, y - 1, 3, 3, IVORY); }

  /** The keys are here. */
  private ring(x: number, y: number, w: number, h: number) { const { v } = this.H, a = .55 + .45 * Math.sin(this.H.in * 6); for (const [X, Y, A, B] of [[x - 2, y - 2, w + 4, 1], [x - 2, y + h + 1, w + 4, 1], [x - 2, y - 2, 1, h + 4], [x + w + 1, y - 2, 1, h + 4]]) v.rect(X, Y, A, B, IVORY, a); }
  /** Each card comes up from below, one after the other. */
  private rise(i: number) { return Math.round(26 * (1 - Math.min(1, Math.max(0, (this.H.in - .03 * i) / .24))) ** 3); }

  /** The stained glass of a class, with its Judgment in front of it. The one you chose moves. */
  private glass(i: number, x: number, y: number, on: boolean, k: number) {
    const { H } = this, { v } = H, F = v.a.fx, t = H.in;
    v.spr(F.card_paths.f[0][i], x, y, 0, 0, 1, 3, k, k, k);
    if (i === 0) {
      v.spr(F.card_sword.f[0][0], x, y + 11, 0, 0, 1, 3, k, k, k);
      // A gleam runs down the blade now and then, inside whatever the card shows of it.
      const g = (t % 2.2) / .5, C = v.R.clip; if (on && g < 1 && C) { const Y = y + 34 + g * 74; v.R.clip = [C[0], Math.max(C[1], Y), C[2], Math.min(C[3], Y + 7)]; v.spr(F.card_sword.f[0][0], x, y + 11, .8, 0, 1, 3); v.R.clip = C; }
    } else if (i === 1) {
      const beat = on ? Math.floor(t * HAMMER.fps) % 62 : 59, frame = beat <= 19 ? Math.max(4, beat) : 18, { up, x: shift } = hammerPose(frame), s = .65;
      const f = v.a.frames[F.gavel.f[0][frame]], X = x - 16 + shift * s, floor = Math.min(y + 98, v.R.clip ? v.R.clip[3] - 9 : 999), Y = floor - up * s;
      v.R.print(f, Math.round(X - f[4] * s), Math.round(Y - f[5] * s), Math.round(f[2] * s), Math.round(f[3] * s));
      if (!on) v.rect(x - 56, y, 112, 112, '#0b0810', .35);
      if (frame === HAMMER.impact || frame === HAMMER.impact + 1) v.rect(x - 37, floor, 48, 2, IVORY);
    } else {
      const A = F[i === 2 ? 'card_hand' : 'card_mirror'], n = A.f[0].length;
      v.spr(A.f[0][Math.floor(this.pose[i]) % n], x, y + (i === 2 ? 9 : 7), 0, 0, 1, 3, k, k, k);
    }
    // Sparks stay inside the stone mullions.
    if (on) for (let n = 0; n < 8; n++) { const u = (t * .36 + n * .127) % 1, a = 1 - Math.abs(2 * u - 1); v.rect(x + (n % 2 ? 1 : -1) * (29 + (n * 11) % 18), y + 98 - 47 * u, 1, n % 3 ? 1 : 2, GLINT[i], a); }
  }
}
