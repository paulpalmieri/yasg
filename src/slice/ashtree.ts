// The ash tree: what you keep between runs. Every run leaves ash, ash lights candles, and a lit candle warms the limb it stands on.
import { CANDLE, fill, price, prune, reached, spent, TREE, type Lit } from '../sim/data'; import { AT, LIMBS, TH, TW } from './treemap'; import type { Hud } from './hud'; import { rgb } from './view'; import { aloud } from './inks';
const INK = '#07060c', TXT = '#ece9d8', DIM = '#8c97a3', LT = '#eabd4f', LINE = '#3a2c22', HOT = '#fff0ae', EMBER = ['#fff3c4', '#ffc35c', '#f0762a', '#b2391a'], COLD = [.62, .72, 1.02]; const has = (t: Lit, id: string) => t[id] ?? 0;
/** The effect of a candle at a rank. Dark candles show their first rank. */
const says = (i: number, n: number) => fill(TREE[i].text, TREE[i].v * Math.max(1, n));
/** What the whole tree costs. */ export const FULL = TREE.reduce((a, q) => a + q.cost.reduce((x, y) => x + y, 0), 0);
export class AshTree {
  H: Hud; ash = 0; got: Lit = {}; /** The candle the panel describes. */ look = 0; /** Taking everything back asks once more. */ sure = 0; private hit = { i: -1, t: -9 };
  constructor(H: Hud) { this.H = H; }
  /** Nothing to show before the first ash. */ get any() { return this.ash > 0 || spent(this.got) > 0; }
  load(s: string | null) { try { const q = JSON.parse(s ?? '{}'); this.ash = Math.max(0, Math.min(1e6, Math.floor(Number(q.ash)) || 0)); this.got = prune(q.got); } catch { /* a broken save starts over */ } }
  get save(): string { const q = this.saved ?? { ash: this.ash, got: this.got }; return JSON.stringify(q); }
  /** For trying builds: ash for the whole tree. What the player had waits here and comes back untouched. */ private saved: { ash: number; got: Lit } | null = null; private tried: Lit | null = null;
  get all() { return !!this.saved; }
  set all(on: boolean) { if (on === this.all) return; if (on) { this.saved = { ash: this.ash, got: this.got }; this.got = this.tried ?? { ...this.got }; this.ash = FULL - spent(this.got); } else { this.tried = this.got; this.ash = this.saved!.ash; this.got = this.saved!.got; this.saved = null; } this.sure = 0; this.hit.t = -9; }
  /** Ash from a run or a sold item. It is yours, also while other ash is lent. */
  gain(n: number) { if (this.saved) this.saved.ash += n; else this.ash += n; }
  can(i: number) { const id = TREE[i].id, p = price(this.got, id); return p > 0 && p <= this.ash && reached(this.got, id); }
  /** Is there a candle you could light right now? */ get ready() { return TREE.some((_, i) => this.can(i)); }
  light(i: number) { if (!this.can(i)) return false; const id = TREE[i].id; this.ash -= price(this.got, id); this.got[id] = has(this.got, id) + 1; this.hit = { i, t: this.H.v.t }; this.sure = 0; return true; }
  /** All the ash back, every candle out. The first call only asks. */
  undo() { if (!spent(this.got)) return false; if (!this.sure) { this.sure = 1; return false; } this.ash += spent(this.got); this.got = {}; this.sure = 0; return true; }
  /** Opens on a candle you can light, if there is one. */
  enter() { this.sure = 0; if (!this.can(this.look)) this.look = Math.max(0, TREE.findIndex((_, i) => this.can(i))); }
  /** The nearest candle in that direction. */
  move(dx: number, dy: number) { const [x, y] = AT[TREE[this.look].id]; let b = 1e9, n = this.look; TREE.forEach((q, i) => { const a = AT[q.id][0] - x, c = AT[q.id][1] - y, f = a * dx + c * dy, s = Math.abs(a * dy) + Math.abs(c * dx); if (f > 6 && f + s * 2 < b) { b = f + s * 2; n = i; } }); this.look = n; this.sure = 0; }
  /** What the panel says, for screen readers. */
  tell() { const q = TREE[this.look], n = has(this.got, q.id), p = price(this.got, q.id); return `${q.name}, ${n} of ${q.cost.length}. ${aloud(says(this.look, n))}. ${!p ? 'Maxed.' : !reached(this.got, q.id) ? `Unlock ${CANDLE.get(q.need)!.name} first.` : `Next level: ${p} ash. You have ${this.ash}.`}`; }
  /** Part of a limb between two heights of the painting, tinted. */
  private wood(n: string, X: number, Y: number, from: number, to: number, c: number[]) { const v = this.H.v, i = this.H.fx(n), f = v.a.frames[i], a = Math.max(0, Math.round(from) + f[5]), b = Math.min(f[3], Math.round(to) + f[5]); if (b > a) v.R.push(X - f[4], Y - f[5] + a, f[2], b - a, f[0], f[1] + a, c[0], c[1], c[2], 1, 3, 0, Y); }
  draw() {
    const { H } = this, { v, W } = H, low = H.H < 330, stack = W < 440, pw = stack ? Math.min(W - 20, 300) : low ? 158 : 184, gap = low ? 6 : 22, X = Math.round(stack ? (W - TW) / 2 : (W - TW - gap - pw) / 2), y0 = low ? 7 : Math.max(8, Math.round((H.H - (stack ? 466 : 316)) / 2)), Y = y0 + (low ? 38 : 54), t = v.t;
    const k = 1 - Math.pow(1 - Math.min(1, H.in / .55), 3), top = TH * (1 - k); H.dim(.86 * Math.min(1, H.in / .25)); H.head('UPGRADES', y0); if (!low) v.text('Earn ash in every run. Spend it on permanent bonuses.', W >> 1, y0 + 34, DIM, 1);
    if (H.hot.startsWith('lit')) { const n = +H.hot.slice(3); if (n !== this.look) { this.look = n; this.sure = 0; } }
    /* a new limb: fire climbs it first, then the candle catches */ const since = t - this.hit.t, wait = this.hit.i >= 0 && has(this.got, TREE[this.hit.i].id) === 1 ? .3 : 0, age = since - wait, fresh = this.hit.i >= 0 && since >= 0 && age < .8 ? TREE[this.hit.i].id : ''; for (const l of LIMBS) { const on = has(this.got, l.id), climb = l.id === fresh && on === 1 ? Math.min(1, since / .34) : 1, lo = Math.min(...l.path.map(q => q[1])) - 26, edge = on ? TH - (TH - lo) * climb : TH, f = 1 + .05 * Math.sin(t * 5 + lo); this.wood('limb_' + l.id, X, Y, top, edge, COLD); if (on) { this.wood('limb_' + l.id, X, Y, Math.max(top, edge), TH + 9, [f, f, f]); if (climb < 1) this.wood('limb_' + l.id, X, Y, Math.max(top, edge), edge + 5, [1.9, 1.5, 1.1]); } }
    const warm = Object.keys(this.got).length > 0; this.wood('roots', X, Y, top, TH + 9, warm ? [1, 1, 1] : COLD);
    TREE.forEach((q, i) => { const [ax, ay] = AT[q.id]; if (ay < top) return; const x = X + ax - 15, y = Y + ay - 15, young = q.id === fresh && age >= 0, n = has(this.got, q.id) - (q.id === fresh && age < 0 ? 1 : 0), N = q.cost.length, open = reached(this.got, q.id), can = this.can(i), tip = N === 1, r = H.size() / 2;
      H.btn('lit' + i, x - 2, y - 8, 34, 40); H.pip(n ? tip ? 'blood' : 'gold' : open ? 'iron' : 'bare', q.id, X + ax, Y + ay, { k: n ? 1 : open ? .62 : .26, hot: this.look === i ? '#ffffff' : '', white: young && age < .09 ? 1 : 0 }); const w = N * 8 - 2;
      for (let j = 0; j < N; j++) { const cx = X + ax - (w >> 1) + j * 8, cy = Y + ay - Math.round(r) - 6, lit = j < n, next = j === n && can, wax = lit || next; H.wax(cx, cy, wax); if (lit) { const F = v.a.fx.wick; v.spr(F.f[(i + j) % F.f.length][Math.floor(t * F.fps + i * 3 + j * 5) % F.n], cx + 3, cy, 0, cy, 1, 3); const p = (t * .34 + i * .37 + j * .61) % 1; if (p < .75) v.rect(cx + 2 + Math.round(Math.sin(p * 9 + i) * 3), cy - 8 - Math.round(p * 26), 1, 1, EMBER[Math.floor(p * 5.2)]); } else if (next && Math.floor(t * 3) % 2 === 0) { v.rect(cx + 1, cy - 5, 4, 5, INK); v.rect(cx + 2, cy - 4, 2, 4, '#f0762a'); v.rect(cx + 2, cy - 2, 2, 2, '#fff3c4'); } else v.rect(cx + 2, cy - 2, 1, 1, wax ? '#c9b585' : '#5f6068'); }
      if (young) for (let j = 0; j < 16; j++) { const a = j * 2.4, s = 26 + j % 5 * 11, p = age / .8, e = Math.floor(p * 4); v.rect(x + 15 + Math.sin(a) * s * p, y + 6 + Math.cos(a) * s * p * .7 - 34 * p + 26 * p * p, e < 2 ? 2 : 1, e < 2 ? 2 : 1, EMBER[Math.min(3, e)]); } });
    if (k > .6) this.panel(stack ? (W - pw) >> 1 : X + TW + gap, stack ? Y + TH + 8 : Y + (low ? 24 : 32), pw, stack ? Math.min(146, H.H - 38 - Y - TH - 8) : 146);
  }
  private panel(x: number, y: number, w: number, h: number) {
    const { H } = this, v = H.v, q = TREE[this.look], n = has(this.got, q.id), N = q.cost.length, p = price(this.got, q.id), X = x + 13, iw = w - 26; H.frame(x, y, w, h);
    H.put('ash', X, y + 12); v.big(String(this.ash), X + 19, y + 10, 0); v.text(this.saved ? 'debug ash' : 'ash', X + 23 + v.bigW(String(this.ash)), y + 15, DIM); const back = spent(this.got); if (back) { const s = this.sure ? '{t}Sure?' : '{t}Reset', tw = H.richW(s), o = H.btn('undo', x + w - 17 - tw, y + 10, tw + 8, 15); H.rich(s, x + w - 13, y + 15, o || this.sure ? HOT : DIM, 2); }
    let Y = y + 31; v.rect(X, Y, iw, 1, LINE); Y += 6; const tx = H.slot(n ? N === 1 ? 'blood' : 'gold' : 'iron', q.id, X, Y), th = Math.max(24, H.size()), ty = Y + (th - 22 >> 1); v.name(q.name, tx, ty + 2, '#ffffff'); v.text(n === N ? 'Maxed' : `Level ${n}/${N}`, tx, ty + 14, n ? LT : DIM); Y = H.para(says(this.look, n), X, Y + th + 8, iw);
    if (n && n < N) { const [, sign, unit] = q.text.match(/([+-]?)\{v\}(%?)/) ?? ['', '', '']; H.para(`Next level: ${sign}${q.v * (n + 1)}${unit}`, X, Y + 3, iw, DIM, '#ffffff'); }
    const by = y + h - 33; if (!p) { v.text('Maxed out', x + w / 2, by + 7, LT, 1); return; } if (!reached(this.got, q.id)) { v.text(`Unlock ${CANDLE.get(q.need)!.name} first`, x + w / 2, by + 7, DIM, 1); return; }
    if (p > this.ash) { v.text(`Costs ${p} ash, you have ${this.ash}`, x + w / 2, by + 3, DIM, 1); v.rect(X, by + 15, iw, 5, INK); H.bar(X + 1, by + 16, iw - 2, 3, this.ash / p, ['#38363f', '#92979c', '#d3d8d6']); return; } const s = `{ok}Unlock   ${p}`; H.button('light', s, X, by, iw, 21); H.put('ash', X + iw / 2 + H.richW(s, true) / 2 + 4, by + 4);
  }
}
