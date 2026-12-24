// The reliquary: relics you found on earlier nights. One hangs in the sunburst and goes with you on the next.
import { called, marked, MARK, PATRONS, QUALITY, real, RELIC, worthAsh, type Item, type Patron } from '../sim/data'; import { BH, BW, NICHE, SUN } from './shelfmap'; import type { Hud } from './hud'; import { rgb } from './view';
const DIM = '#8c97a3', HOT = '#fff0ae'; export const QC = ['#b9bdc0', '#8fb0f4', '#ffd566'], QM = ['iron', 'steel', 'gold'];
/** The colour of a mark: the god it belongs to, or pale blue when it serves any. */
export const markC = (id: string) => PATRONS[id.slice(2) as Patron]?.ramp[3] ?? '#a9c4f5';
const SIZE = NICHE.length, TOP = SIZE;
export class Shelf {
  H: Hud; items: Item[] = []; /** Found last night and not looked at yet. */ fresh = new Set<Item>(); worn: Item | null = null; look = 0; private sure = -1; private fly = { it: null as Item | null, t: -9, up: true };
  constructor(H: Hud) { this.H = H; } get any() { return this.items.length > 0; } private get at(): Item | null { return this.look === TOP ? this.worn : this.items[this.look] ?? null; }
  load(s: string | null) { try { const q = JSON.parse(s ?? '{}'); this.items = (Array.isArray(q.items) ? q.items : []).map(real).filter(Boolean).slice(0, SIZE); this.worn = this.items[q.worn] ?? null; } catch { /* a broken save starts over */ } }
  get save() { return JSON.stringify({ items: this.items, worn: this.worn ? this.items.indexOf(this.worn) : -1 }); }
  /** Puts finds on the shelf. When it is full the plainest, oldest one makes room and burns. Returns the ash. */
  add(L: Item[]) { let ash = 0; this.fresh.clear(); for (const it of L) { if (this.items.length >= SIZE) { let k = -1; this.items.forEach((q, i) => { if (q !== this.worn && !this.fresh.has(q) && (k < 0 || q.q < this.items[k].q)) k = i; }); if (k < 0 || this.items[k].q > it.q) { ash += worthAsh(it); continue; } ash += worthAsh(this.items[k]); this.items.splice(k, 1); } this.items.push(it); this.fresh.add(it); } return ash; }
  enter() { this.sure = -1; const n = this.items.findIndex(q => this.fresh.has(q)); this.look = n >= 0 ? n : this.worn ? TOP : 0; }
  /** Hang the one you look at in the sunburst, or put it back. */
  carry() { const it = this.at; if (!it) return false; this.sure = -1; const up = this.worn !== it; this.fly = { it, t: this.H.v.t, up }; this.worn = up ? it : null; if (!up) this.look = this.items.indexOf(it); return true; }
  /** Burn the one you look at. The first call only asks. */
  burn() { const it = this.at; if (!it) return 0; const i = this.items.indexOf(it); if (this.sure !== i) { this.sure = i; return 0; } this.sure = -1; this.items.splice(i, 1); this.fresh.delete(it); if (this.worn === it) this.worn = null; this.look = Math.max(0, Math.min(i, this.items.length - 1)); return worthAsh(it); }
  move(dx: number, dy: number) { this.sure = -1; if (this.look === TOP) { if (dy > 0) this.look = 1; return; } const c = this.look % 4 + dx, r = Math.floor(this.look / 4) + dy; if (r < 0) { if (this.worn) this.look = TOP; return; } if (c >= 0 && c < 4 && r * 4 < SIZE) this.look = r * 4 + c; }
  tell() { const it = this.at; return it ? `${called(it)}, ${QUALITY[it.q]} relic. ${RELIC.get(it.id)!.text} ${it.m.map(q => marked(q) + '.').join(' ')}${it === this.worn ? ' You carry it into the next night.' : ''}` : 'An empty niche.'; }
  draw() {
    const { H } = this, { v, W } = H, low = H.H < 330, stack = W < 440, pw = stack ? Math.min(W - 20, 300) : 196, ph = 178, gap = low ? 14 : 34, X = Math.round(stack ? (W - BW) / 2 : (W - BW - gap - pw) / 2), y0 = low ? 7 : Math.max(8, Math.round((H.H - (stack ? 494 : 316)) / 2)), Y = y0 + (low ? 34 : 52), t = v.t;
    const k = 1 - Math.pow(1 - Math.min(1, H.in / .4), 3), rise = Math.round((1 - k) * 26); H.dim(.86 * Math.min(1, H.in / .25)); H.head('THE RELIQUARY', y0); if (!low) v.text('The relics you find come home. Carry one into the next night.', W >> 1, y0 + 34, DIM, 1); if (k < .12) return;
    const top = Y + rise, sx = X + SUN[0], sy = top + SUN[1], p = Math.min(1, (t - this.fly.t) / .26), e = p * p * (3 - 2 * p), flying = p < 1 ? this.fly.it : null, hung = !!this.worn && this.worn !== flying;
    if (H.hot.startsWith('niche')) { const n = +H.hot.slice(5); if (n !== this.look) { this.look = n; this.sure = -1; } } if (this.at) this.fresh.delete(this.at);
    H.put('cabinet', X, top); const c = hung ? 1 : .42; v.spr(H.fx('sun'), sx - 38, sy - 38, 0, sy, 1, 0, c, c, c * (hung ? 1 : 1.25)); /* a glint walks round the rays */ if (hung) { const g = Math.floor(t * 1.6), q = t * 1.6 % 1, a = (g * 7 % 12) / 12 * Math.PI * 2, gx = Math.round(sx + Math.cos(a) * 32), gy = Math.round(sy + Math.sin(a) * 32), z = q < .12 || q > .38 && q < .5 ? 1 : q < .38 ? 2 : 0; if (z) { v.rect(gx - z, gy, z * 2 + 1, 1, '#fff3b8'); v.rect(gx, gy - z, 1, z * 2 + 1, '#fff3b8'); v.rect(gx, gy, 1, 1, '#ffffff'); } } H.btn('niche' + TOP, sx - 22, sy - 22, 44, 44); if (this.look === TOP) this.ring(sx, sy);
    const icon = (it: Item, x: number, y: number) => { if (it.q) v.line(H.fx('j_' + it.id), x - 12, y - 12, y, rgb(QC[it.q])); H.put('j_' + it.id, x - 12, y - 12); };
    NICHE.forEach(([nx, ny], i) => { const x = X + nx, y = top + ny - 1, it = this.items[i]; H.btn('niche' + i, x - 24, y - 20, 48, 40); if (this.look === i) this.arch(x, y); if (!it) return; if (it !== this.worn && it !== flying) icon(it, x, y); if (this.fresh.has(it) && Math.floor(t * 3) % 2 === 0) H.put('mark_relic', x + 9, y - 16); });
    if (this.worn && hung) icon(this.worn, sx, sy); if (flying) { const i = this.items.indexOf(flying), a = this.fly.up ? e : 1 - e; if (i >= 0) { const nx = X + NICHE[i][0], ny = top + NICHE[i][1] - 1; icon(flying, Math.round(nx + (sx - nx) * a), Math.round(ny + (sy - ny) * a - Math.sin(a * Math.PI) * 14)); } }
    this.panel(stack ? (W - pw) >> 1 : X + BW + gap, stack ? Y + BH + 8 : Y + 22, pw, stack ? Math.min(ph, H.H - 38 - Y - BH - 8) : ph);
  }
  /** Bright lines round the niche you look at. */
  private arch(x: number, y: number) { const v = this.H.v; for (const [a, b, w, h] of [[-19, -4, 1, 22], [18, -4, 1, 22], [-18, 17, 36, 1]]) v.rect(x + a, y + b, w, h, '#ffffff'); for (let i = 0; i <= 36; i++) { const q = i - 18, h = Math.sqrt(Math.max(0, 18.5 * 18.5 - q * q)), n = Math.sqrt(Math.max(0, 18.5 * 18.5 - (Math.abs(q) + 1) ** 2)); v.rect(x + q, y - 1 - Math.round(h), 1, Math.max(1, Math.round(h) - Math.round(n)), '#ffffff'); } }
  private ring(x: number, y: number) { const v = this.H.v; for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2; v.rect(Math.round(x + Math.cos(a) * 24 - .5), Math.round(y + Math.sin(a) * 24 - .5), 1, 1, '#ffffff'); } }
  private panel(x: number, y: number, w: number, h: number) {
    const { H } = this, v = H.v, X = x + 13, iw = w - 26, it = this.at; H.frame(x, y, w, h); if (!it) { v.text(this.any ? 'An empty niche' : 'No relics yet', X, y + 14, '#ffffff'); H.para('The strongest of the dead carry caskets. Whatever you take from one comes home with you, even when you fall.', X, y + 32, iw, DIM); return; }
    H.slot(QM[it.q], it.id, X, y + 12); let Y = y + 14; for (const l of H.wrap(called(it), iw - 37)) { v.text(l, X + 37, Y, QC[it.q]); Y += 11; } v.text(`${QUALITY[it.q]} relic`, X + 37, Y + 1, DIM); Y = Math.max(Y + 19, y + 50); Y = H.para(RELIC.get(it.id)!.text, X, Y, iw); if (it.m.length) { Y += 3; for (const m of it.m) { H.put('mark_' + (PATRONS[m[0].slice(2) as Patron] ? 'relic' : 'virtue'), X - 1, Y); H.para(marked(m), X + 9, Y, iw - 9, markC(m[0]), '#ffffff'); Y += 12; } }
    const by = y + h - 47; H.button('carry', it === this.worn ? '{ok}Put it back' : '{ok}Carry it', X, by, iw, 21); const i = this.items.indexOf(it), s = this.sure === i ? `{b}Sure? Burn it for ${worthAsh(it)}` : `{b}Burn it for ${worthAsh(it)}`, tw = H.richW(s) + 17, o = H.btn('burn', x + (w - tw) / 2 - 5, by + 23, tw + 10, 15); H.rich(s, x + (w - tw) / 2, by + 28, o || this.sure === i ? HOT : DIM); H.put('ash', x + (w + tw) / 2 - 13, by + 25);
  }
}
