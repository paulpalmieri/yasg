// Home again: the chests you won stand in a row, and you open them one after another. What is inside went into the bag the moment the run ended, so closing the window loses nothing.
import { called, HAULS, wearOf, type Haul, type Item } from '../sim/data.ts'; import { type Bag, QC } from './bag.ts'; import type { Hud } from './hud'; import { aloud } from './inks.ts'; type RGB = [number, number, number];
const DIM = '#8c97a3', TXT = '#ece9d8', LT = '#eabd4f', ink = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
/** When the lid is up, when the thing hangs in the air, and when its words come, in seconds. */
export const OPEN = { lid: .3, up: .75, tell: .62 };
export class Spoils {
  H: Hud; B: Bag; L: { from: Haul; it: Item; /** Seconds since it was opened, -1 while it is shut. */ t: number }[] = []; sel = 0; private was = 0; constructor(H: Hud, B: Bag) { this.H = H; this.B = B; }
  begin(from: Haul[], got: Item[]) { this.L = from.map((q, i) => ({ from: q, it: got[i], t: -1 })); this.sel = 0; this.was = this.H.v.t; }
  get any() { return this.L.length > 0; } get next() { return this.L.findIndex(q => q.t < 0); } get done() { return this.next < 0; } get it(): Item | null { const q = this.L[this.sel]; return q && q.t >= OPEN.tell ? q.it : null; }
  /** Lifts a lid. False when there is nothing to open there. */
  open(i = this.next) { const q = this.L[i]; if (!q || q.t >= 0) return false; q.t = 0; this.sel = i; return true; }
  move(d: number) { this.sel = Math.max(0, Math.min(this.L.length - 1, this.sel + d)); }
  tell(i = this.sel) { const q = this.L[i]; return !q ? '' : q.t < 0 ? `${HAULS[q.from].name}: a closed chest.` : `${called(q.it)}, ${this.B.kind(q.it)}. ${this.B.facts(q.it).map(l => aloud(l.s) + (l.b ? ` (${l.b[0]})` : '')).join('. ')}`; }
  /** What escapes when the lid flies back: a shaft that narrows and goes out in steps, and embers that climb. Flat colour, clean edges. */
  private burst(x: number, y: number, t: number, c: string, holy: boolean) { const v = this.H.v; if (t < 0) return; const life = holy ? .7 : .42; if (t < life) { const u = Math.floor(t / life * 6) / 6, h = (holy ? 150 : 96) * (1 - (1 - Math.min(1, t / .09)) ** 2), w0 = 19 * (1 - u * .85), w1 = (holy ? 44 : 30) * (1 - u * .9); for (const [k, a] of [[1, .22], [.55, .34], [.22, .6]]) for (let i = 0; i < h; i++) { const w = (w0 + (w1 - w0) * i / h) * k; v.rect(x - w, y - i, w * 2, 1, k < .3 ? '#ffffff' : c, a * (1 - u)); } } const n = holy ? 16 : 7; for (let i = 0; i < n; i++) { const a = i * 2.39996, d = .5 + (i * 7 % 10) / 14, q = (t - i % 4 * .05) / d; if (q <= 0 || q >= 1) continue; const s = q < .55 ? 2 : 1; v.rect(x + Math.sin(a) * (8 + 26 * q) - s / 2, y - 6 - (58 + i * 5 % 30) * (1 - (1 - q) ** 2), s, s, q < .3 ? '#ffffff' : c); } }
  draw() {
    const { H, B, L } = this, { v, W } = H, n = L.length, dt = Math.min(.05, v.t - this.was); this.was = v.t; for (const q of L) if (q.t >= 0) q.t += dt; const low = H.H < 358, one = W < 440 || W < n * 196 + (n - 1) * 10 + 12 || low, side = one && H.H < 380, show = one ? [this.sel] : L.map((_, i) => i), cw = Math.min(one || n === 1 ? 236 : 196, W - 16), gap = 10, m = show.length, X = Math.round((W - m * cw - (m - 1) * gap) / 2), k = 1 - Math.pow(1 - Math.min(1, H.in / .4), 3);
    H.dim(.88 * Math.min(1, H.in / .3)); const y0 = low ? 7 : Math.max(8, Math.round(H.H * .035)); if (k < .1) { H.head('REWARDS', y0); return; } const base = y0 + (side ? 150 : one ? 138 : 120) + Math.round((1 - k) * 22);
    show.forEach((i, j) => {
      /* in a low window the words stand beside the chest */ const q = L[i], x = X + j * (cw + gap) - (side ? 90 : 0), cx = x + (cw >> 1), C = v.a.chars.coffer.open, open = q.t >= 0, f = C.f[0][open ? Math.min(C.n - 1, Math.floor(q.t * C.fps)) : 0], K = ink(QC[q.it.q]), a = Math.max(0, Math.min(1, (q.t - OPEN.lid) / .3)), hot = H.btn((open ? 'see' : 'lid') + i, x, base - 74, cw, 84) && !open;
      // light first, then the chest, then what rises out of it. A Worn thing brings no light of its own
      if (a > 0 && q.it.q) { const R = v.a.fx.find.f[0], g = R[Math.floor(v.t * 9) % R.length]; v.spr(g, cx, base - 62, 0, base - 90, (q.it.q >= 2 ? .3 : .15) * a, 4, K[0], K[1], K[2]); }
      if (open && q.it.q) { /* the light stays inside the panel */ v.R.clip = [3, 3, W - 3, H.H - 3]; this.burst(cx, base - 34, q.t - OPEN.lid, QC[q.it.q], q.it.q >= 2); v.R.clip = null; }
      if (hot || !open && i === this.next && !one) v.line(f, cx, base, base, hot ? [1, 1, 1] : ink(LT), hot ? 1 : .55); v.spr(f, cx, base, 0, base, 1, 3);
      if (open && q.t > OPEN.lid) { const u = Math.min(1, (q.t - OPEN.lid) / (OPEN.up - OPEN.lid)), e = 1 - (1 - u) ** 3, y = base - 26 - Math.round(e * 38); const young = q.t < OPEN.lid + .1, { per } = v.R; H.sharp.push(() => { const X = Math.round(cx * per), Y = Math.round(y * per); if (young) v.spr(H.fx('J_' + q.it.id), X - 16, Y - 16, 0, Y, 1, 4, 1, 1, 1); else B.icon(q.it, X, Y, true); }); }
      const tx = side ? cx + 72 : 0; if (!open) { v.text(HAULS[q.from].name, cx, base + 17, hot || i === this.next ? TXT : DIM, 1); return; } if (q.t < OPEN.tell) return;
      const iw = side ? Math.min(210, W - 8 - tx) : cw - 16;
      const left = side ? tx : cx - (iw >> 1);
      const on = B.worn.get(wearOf(q.it)) === q.it;
      let y = side ? y0 + 42 : base + 19;
      for (const l of H.wrap(called(q.it), iw, true)) {
        v.name(l, side ? left : cx, y, QC[q.it.q], side ? 0 : 1);
        y += 12;
      }
      v.text(B.kind(q.it), side ? left : cx, y, DIM, side ? 0 : 1);
      y += side ? 18 : 14;
      const by = H.H - (one ? 32 : 58);
      let lines = B.facts(q.it);
      if (B.lines(lines, left, y, iw, false) > by - 3) lines = B.facts(q.it, true);
      B.lines(lines, left, y, iw, true, B.lines(lines, left, y, iw, false) > by - 3);
      if (!one) H.button('don' + i, on ? 'Equipped' : i === this.sel || n === 1 ? '{e}Equip' : 'Equip', cx - 48, by, 96, 20);
    });
    H.head('REWARDS', y0); if (one && n > 1) L.forEach((q, i) => { const x = (W >> 1) - (side ? 90 : 0) - n * 8 + i * 16, y = side ? base + 26 : y0 + 37; H.btn('see' + i, x, y - 2, 15, 14); v.spr(H.fx('mark_haul'), x + 2, y, 0, 0, i === this.sel ? 1 : .4, 3); });
    const now = this.it, on = now && B.worn.get(wearOf(now)) === now; H.row([...(one && now ? [['don', on ? 'Equipped' : '{e}Equip']] as [string, string][] : []), ['next', this.done ? '{ok}Continue' : one && L[this.sel].t >= 0 ? '{ok}Next chest' : '{ok}Open', !this.done]]);
  }
}
