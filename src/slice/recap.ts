// The end of a run. The light goes out (or the morning comes), the verdict is carved, and one page tells the story:
// what ended it, five numbers against your best, the night as a line, what you held, and what did the work.
import { BOSS_AT, PACE, type Sim } from '../sim/sim'; import { BOON, called, PATRONS, RELIC, TOLLS } from '../sim/data'; import { WAY } from '../sim/ways'; import type { Hud } from './hud'; import { rgb } from './view';
const INK = '#07060c', TXT = '#ece9d8', DIM = '#8c97a3', LT = '#eabd4f', HOT = '#fff0ae', LINE = '#3a2c22';
/** Your best, kept between visits. `win` is the fastest victory in seconds. */
export interface Best { time: number; slain: number; most: number; perfect: number; level: number; win: number }
export const NONE: Best = { time: 0, slain: 0, most: 0, perfect: 0, level: 0, win: 0 };
/** How a run ended. `old` is the best before it. `opened` is the toll this victory unlocked, 0 if none. */
export interface End { how: 'fell' | 'won' | 'left'; old: Best; opened: number; /** Ash it left behind. */ ash: number; /** Things that came home. */ finds: number; /** What the run earned for the path it walked, and how many points that made. */ merit: number; points: number }
export const better = (S: Sim, won: boolean, b: Best): Best => ({ time: Math.max(b.time, S.t), slain: Math.max(b.slain, S.p.kills), most: Math.max(b.most, S.m.most), perfect: Math.max(b.perfect, S.m.perfect), level: Math.max(b.level, S.p.lvl), win: won ? Math.min(b.win || 1e9, S.t) : b.win });
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const WHO: Record<string, string> = { skel: 'a skeleton', wraith: 'a wraith', archer: 'an archer', priest: 'a priest', brute: 'a giant', pall: 'a pallbearer', thur: 'a thurifer', hearse: 'the Hearse', boss: 'the Hollow Abbot', blast: 'a dying curse', cinder: 'burning ground', wall: 'the closing fire' };
const steel = ['#38363f', '#92979c', '#d3d8d6'], of = (p: keyof typeof PATRONS) => [PATRONS[p].ramp[1], PATRONS[p].ramp[2], PATRONS[p].ramp[3]];
/** Every source of damage, under the name the player knows it by. */
const WORK: [string, string[], string[]][] = [['Sword', ['strike'], steel], ['Chalk lines', ['head'], ['#8d877a', '#cdc5b0', '#ffffff']], ['Rolling Heads', ['skull'], ['#8d877a', '#cdc5b0', '#f2ecd9']], ['Long Shadow', ['shade'], ['#22212c', '#8d877a', '#f2ecd9']], ['Hanging Blade', ['slab'], ['#22212c', '#646873', '#f2ecd9']], ['Second Headsman', ['twin'], ['#0a0810', '#4a4640', '#cdc5b0']], ['Dash', ['dash'], ['#26356e', '#7f9cf0', '#b8d6ff']], ['Judgment', ['cast', 'beam'], ['#80501b', '#bd842a', '#eabd4f']], ['Windows', ['glass'], ['#26356e', '#a05ac0', '#7fd6e0']], ['The Pyre', ['stake'], ['#8c2416', '#e0641c', '#ffe08a']], ['The Hammer', ['gavel'], ['#353746', '#8d93a4', '#ffe08a']], ['Your army', ['bones', 'giant'], ['#12343a', '#4fae8c', '#eafff2']], ['Bone Bursts', ['boneburst'], ['#6f6450', '#b9ac8c', '#efe6cf']], ['Silver bolts', ['silver'], ['#6a5fb4', '#a9a7e6', '#ffffff']], ['Splinters', ['chip'], ['#2c2454', '#6a5fb4', '#dfe2ff']], ['Comets', ['meteor'], ['#6a5fb4', '#dfe2ff', '#ffffff']], ['Silver Wounds', ['wound'], ['#5f2a54', '#c06aa0', '#ffffff']], ['Line of Light', ['ray'], ['#6a5fb4', '#dfe2ff', '#fffbe6']], ['Wrath', ['wrath'], ['#80501b', '#eabd4f', '#fff0ae']], ['Lightning', ['zap'], of('storm')], ['Fire', ['burn', 'stoke', 'burst', 'field', 'tongue'], of('ember')], ['Spilled coals', ['coals'], ['#6e1f1c', '#f0762a', '#ffc35c']], ['Overturned Hearse', ['fall', 'tread'], ['#4d2a14', '#bd842a', '#fff0ae']], ['The Lost Soul', ['dawn'], ['#a9782a', '#ffd98a', '#ffffff']], ['Gravestones', ['stone'], ['#343a48', '#6f7880', '#989e9c']], ['Frost', ['ice'], of('pale')], ['Steam', ['steam'], ['#4e5663', '#8c97a3', '#edf6ff']], ['Bleeding', ['bleed'], of('martyr')], ['Spirits', ['spirit', 'curse', 'thorn', 'ferry'], of('grave')], ['Whirling Axes', ['axe'], of('martyr')], ['Cinder Moths', ['moth'], of('ember')], ['Phoenix', ['phoenix'], of('ember')], ['Halo', ['halo'], of('storm')], ['Breath of Winter', ['breath'], of('pale')], ['Grave Hounds', ['hound'], of('grave')], ['The Wild Hunt', ['hunt'], of('grave')], ['Burning Wheel', ['wheel', 'spark'], of('ember')], ['The Heavy Hand', ['fist'], of('storm')], ['The Splinter', ['splinter', 'star'], of('pale')], ['Blood Mirror', ['likeness'], of('martyr')], ['Hands of the Dead', ['hands'], of('grave')], ['Thrown back', ['spite'], steel], ['The Drowned Choir', ['tide'], ['#3a4680', '#8495c4', '#ffffff']], ['Last Steps', ['pilgrim'], ['#5a5148', '#b3a48f', '#fff0d0']], ['Coat of Nails', ['nails'], ['#34323b', '#898c92', '#ffe6c0']], ['Clapper', ['toll'], ['#80501b', '#bd842a', '#eabd4f']]];
const FOE: Record<string, string> = { skel: 'Skeletons', wraith: 'Wraiths', archer: 'Archers', priest: 'Priests', brute: 'Giants', pall: 'Pallbearers', thur: 'Thurifers', hearse: 'The Hearse', boss: 'The Abbot', blast: 'Curses', cinder: 'Burning ground', wall: 'The closing fire' }, BLOOD = ['#55121f', '#a83427', '#cf5b34'];
const big = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)));
/** What a finished run says out loud, for screen readers and for the line under the verdict. */
export function verdict(S: Sim, E: End): [string, string] {
  if (E.how === 'won') return ['VICTORY', `You beat the Hollow Abbot in ${clock(S.t)}`]; if (E.how === 'left') return ['RUN ENDED', S.boss ? `The Abbot had ${Math.ceil(S.boss.hp / S.boss.max * 100)}% of his health left` : `${clock(BOSS_AT - S.t)} left before the Abbot`];
  const by = `Killed by ${WHO[S.killer] ?? 'an enemy'}`; return ['YOU DIED', S.boss ? `${by}. The Abbot had ${Math.ceil(S.boss.hp / S.boss.max * 100)}% of his health left` : `${by}, ${clock(BOSS_AT - S.t)} before the Abbot`];
}
/** The talent points a run brought to the class you played, or nothing. */
export const earned = (S: Sim, E: End) => (S.walk && E.points > 0 ? `${WAY.get(S.walk.way)!.name} earned ${E.points} talent ${E.points > 1 ? 'points' : 'point'}` : '');
export class Recap {
  H: Hud; /** Icons per row, for the arrow keys. */ per = 1; /** Room kept for the buttons. */ foot = 40; n = 0; constructor(H: Hud) { this.H = H; }
  /** Seconds until everything has arrived. A key or click before then shows it all at once. */
  static FULL = 2; /** When the verdict starts to be carved, in seconds after the end. */ static CARVE = { fell: .8, won: 3, left: 0 }; get done() { return this.H.in >= Recap.FULL; }
  private out(a: number, b: number) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, (this.H.in - a) / (b - a))), 3); }
  private top() { return this.H.H < 330 ? 15 : Math.round(this.H.H * .055); }
  /** Letters appear one after another, each struck bright, then the rule opens under them. */
  private carve(s: string, t: number, how: End['how']) {
    const { H } = this, v = H.v, y = this.top(), w = v.bigW(s), n = Math.floor(t / .045), C = how === 'won' ? [1, 1, 1] : how === 'left' ? [.8, .82, .9] : [1, .52, .42]; let x = Math.round(H.W / 2 - w / 2);
    for (let i = 0; i < s.length && i <= n; i++) { const k = i === n && t < s.length * .045 ? 2.4 : 1; v.big(s[i], x, y, 0, C[0] * k, C[1] * k, C[2] * k); x += v.bigW(s[i]); }
    if (H.W > 210) { const F = v.a.frames[H.fx('rule')], k = 1 - Math.pow(1 - Math.max(0, Math.min(1, (t - .1) / .5)), 3), q = Math.round(95 * k); if (q > 0) v.R.push((H.W >> 1) - q, y + 18, q * 2, F[3], F[0] + F[2] / 2 - q, F[1], 1, 1, 1, 1, 3, 0, y); }
  }
  /** Still in the world: the hero lies in the last of the light and the verdict is carved above. */
  fall(S: Sim, E: End, t: number) { const at = Recap.CARVE[E.how]; if (t > at) this.carve(verdict(S, E)[0], t - at, E.how); }
  draw(S: Sim, E: End) {
    const { H } = this, { v, W } = H, low = H.H < 330, stack = W < 440, cw = Math.min(W - 24, 470), X = (W - cw) >> 1, y0 = this.top(), won = E.how === 'won', [head, sub] = verdict(S, E);
    H.dim(.84 * this.out(0, .4)); this.carve(head, 9, E.how); let y = y0 + 35; if (this.H.in > .12) v.text(sub, W >> 1, y, TXT, 1);
    if (won) { const T = E.opened ? TOLLS[E.opened - 1] : null, s = T ? `Difficulty ${E.opened} unlocked: ${T.name}` : S.tier >= 9 ? 'You beat the highest difficulty' : ''; if (s) { y += 12; if (this.H.in > .3) v.text(s, W >> 1, y, LT, 1); } }
    const more = earned(S, E); if (more) { y += 12; if (this.H.in > .3) v.text(more, W >> 1, y, LT, 1); }
    y += low ? 15 : 20; this.numbers(S, E, X, y, cw, stack); y += low ? 45 : 51; const h = low ? 16 : 26; this.night(S, E, X, y, cw, h); y += h + (low ? 30 : 36);
    // what you held on the left, what did the work on the right. Point at something you held and the right side explains it.
    const ids = H.held(S).flatMap(q => q.ids), rw = stack ? cw : 176, lw = stack ? cw : cw - rw - 16, end = H.H - this.foot, rows = (p: number) => Math.ceil(ids.length / p); this.n = ids.length; const chip = H.size(), wide = Math.max(1, Math.floor((lw + 5) / (chip + 5))), step = chip + (rows(wide) * (chip + 3) > end - y - 12 ? 2 : 5); this.per = Math.max(1, Math.floor((lw + step - chip) / step)); const pitch = Math.max(chip + 2, Math.min(chip + 6, Math.floor((end - y - 12) / Math.max(1, rows(this.per)))));
    if (H.sel >= ids.length) H.sel = ids.length - 1; const look = H.hot.startsWith('see') ? +H.hot.slice(3) : H.sel; if (H.in > .6) v.name('Your powers', X, y, LT); if (!ids.length && H.in > .6) v.text('None. You get your first one at level 2.', X, y + 14, DIM);
    const each = Math.min(.07, .8 / Math.max(1, ids.length)); ids.forEach((id, i) => { const at = .7 + i * each; if (H.in < at) return; const x = X + (i % this.per) * step, Y = y + 12 + Math.floor(i / this.per) * pitch; H.btn('see' + i, x - 2, Y - 2, step, pitch); H.chip(S, id, x, Y, look === i, H.in < at + .07 ? 1 : 0); });
    const px = stack ? X : X + cw - rw, py = stack ? y + 12 + Math.max(1, rows(this.per)) * pitch + 6 : y, id = ids[look]; if (stack && end - py < 44) return;
    if (id) { const at = S.log.find(q => q[1] === id); v.text(at ? `Chosen at ${clock(at[0])}` : 'Yours', px, py, LT); H.tell(S, id, px, py + 14, rw); return; } this.work(S, px, py, rw, end - py);
  }
  /** Five numbers, each against your best. */
  private numbers(S: Sim, E: End, X: number, y: number, w: number, short: boolean) {
    const v = this.H.v, o = E.old, m = S.m, won = E.how === 'won', L: [number, string, string, string, boolean][] = [
      [S.t, 'Time', '', won ? o.win ? `Fastest ${clock(o.win)}` : '' : o.win ? `Fastest win ${clock(o.win)}` : o.time ? `Best ${clock(o.time)}` : '', won ? !!o.win && S.t < o.win : !o.win && o.time > 0 && S.t > o.time],
      ...([[S.p.kills, 'Kills', '', o.slain], [m.most, short ? 'Best hit' : 'Best multi-kill', '', o.most], [m.perfect, short ? 'Dashes' : 'Perfect dashes', '', o.perfect], [S.p.lvl, 'Level', '', o.level]] as [number, string, string, number][]).map(([n, a, b, q]) => [n, a, b, q ? `Best ${q}` : '', q > 0 && n > q] as [number, string, string, string, boolean])];
    L.forEach(([n, a, , best, fresh], i) => { const k = this.out(.2 + i * .09, .85 + i * .09), cx = Math.round(X + w * (i + .5) / 5); if (this.H.in < .2 + i * .09) return; v.big(i ? String(Math.round(n * k)) : clock(n * k), cx, y); v.text(a, cx, y + 19, DIM, 1); if (k > .98 && (best || fresh)) v.text(fresh ? 'New best' : best, cx, y + 30, fresh ? HOT : '#5f6068', 1); });
  }
  /** The night from the first minute to his bell: a column for every few seconds, as tall as the number slain. Dark past the point you reached. */
  private night(S: Sim, E: End, X: number, y: number, w: number, h: number) {
    const { H } = this, v = H.v, far = Math.max(BOSS_AT + 12, S.t), at = (t: number) => X + Math.round(t / far * w), P = S.m.pace, top = Math.max(5, ...P), base = y + 12 + h, k = this.out(.4, 1.5), seen = S.t * k;
    if (H.in < .35) return; v.name('Kills over time', X, y, LT); let lx = X + w; for (const [n, s] of [['virtue', 'Bonus'], ['relic', 'Relic']]) { lx -= v.textW(s); v.text(s, lx, y, DIM); lx -= 10; H.put('mark_' + n, lx, y); lx -= 10; }
    for (let i = 0; i * PACE < far; i++) { const a = at(i * PACE), b = Math.max(a + 1, at((i + 1) * PACE) - 1), t = i * PACE, late = t >= BOSS_AT - 1, n = P[i] ?? 0; if (t > S.t) { v.rect(a, base - 1, b - a, 1, '#1d1b22'); continue; } if (t > seen) continue; const q = n ? Math.max(2, Math.round(h * n / top * Math.min(1, (seen - t) / 18 + (k >= 1 ? 1 : 0)))) : 1, C = late ? ['#80501b', '#bd842a', '#fff0ae'] : ['#5f6068', '#92979c', '#ece9d8']; v.rect(a, base - q, b - a, q, C[0]); v.rect(a, base - q, 1, q, C[1]); v.rect(a, base - q, b - a, 1, C[2]); }
    v.rect(X, base, w, 1, LINE); v.rect(X, base, at(seen) - X, 1, '#b58550'); v.rect(X, base + 1, at(seen) - X, 1, '#432a1e');
    const look = H.hot.startsWith('see') ? +H.hot.slice(3) : H.sel, id = H.held(S).flatMap(q => q.ids)[look]; const met = seen >= BOSS_AT || S.t >= BOSS_AT, bx = at(BOSS_AT);
    for (const [t, q] of S.log) if (t <= seen && !BOON.has(q)) H.put(RELIC.has(q) ? 'mark_relic' : 'mark_virtue', at(t) - 3, base + 3);
    H.put('mark_bell', bx - 5, base + 3); if (!met) v.rect(bx - 5, base + 3, 11, 11, INK, .55); if (E.how === 'fell' && k >= 1) { H.put('mark_fell', Math.min(X + w - 9, at(S.t) + 1), base - 10); }
    if (id) { const g = S.log.find(q => q[1] === id); if (g) { const x = at(g[0]); v.rect(x - 1, y + 10, 3, h + 2, INK); v.rect(x, y + 10, 1, h + 2, '#ffffff'); } }
  }
  /** Damage dealt by name, then who hurt you. */
  private work(S: Sim, x: number, y: number, w: number, room: number) {
    const v = this.H.v, sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0), fit = Math.floor((room - 28) / 11), /* one column for all names, as wide as the longest that can stand there */ lab = Math.max(60, ...WORK.map(q => v.textW(q[0]) + 5)), rows = (L: [string, string[], number][], Y: number, a: number) => { const top = Math.max(1, ...L.map(q => q[2])); L.forEach(([n, c, d], i) => { const k = this.out(a + i * .08, a + .5 + i * .08), yy = Y + i * 11; if (this.H.in < a + i * .08) return; v.text(n, x, yy, TXT); const bx = x + lab, bw = w - lab - 34; v.rect(bx, yy + 1, bw, 6, INK, .7); this.H.bar(bx, yy + 1, Math.max(1, Math.round(bw * d / top * k)), 6, 1, c); v.text(big(d), x + w, yy, DIM, 2); }); };
    const hurt = Object.entries(S.m.taken).map(([k, d]) => [FOE[k] ?? k, BLOOD, d] as [string, string[], number]).sort((a, b) => b[2] - a[2]).slice(0, Math.max(1, Math.min(3, Math.floor(fit * .42)))); const dealt = WORK.map(([n, ks, c]) => [n, c, ks.reduce((a, k) => a + (S.m.by[k] ?? 0), 0)] as [string, string[], number]).filter(q => q[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, Math.max(2, Math.min(5, fit - hurt.length)));
    if (this.H.in < .75) return; v.name('Damage dealt', x, y, LT); v.text(big(sum(S.m.by)), x + w, y, TXT, 2); rows(dealt, y + 14, .8); if (!hurt.length || room < 60 || this.H.in < 1.05) return; const Y = y + 14 + dealt.length * 11 + 6; v.name('Damage taken', x, Y, LT); v.text(big(sum(S.m.taken)), x + w, Y, TXT, 2); rows(hurt, Y + 14, 1.1);
  }
  /** Arrow keys walk the things you held. */
  move(dx: number, dy: number) { if (!this.n) return; const H = this.H, q = H.sel < 0 ? 0 : H.sel + dx + dy * this.per; if (q >= 0 && q < this.n) H.sel = q; }
}
