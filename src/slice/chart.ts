// The round map in the corner, in the finer pixels of the corners. Only what is worth a walk or a fight is on it: the places, shrines, chests, elites and the Hearse. No ground, no crowd: the user asked for that, and small dots are noise. North is up, and you are always in the middle.
import { REACH, trimFor } from './sizes.ts'; import type { View } from './view'; import type { Sim } from '../sim/sim'; import { waits } from '../sim/haunts.ts'; import { walks } from '../sim/soul.ts';
/** Colours of the arrow in the rim, by sign: it points at what lies off the slate. */
const HUE: Record<string, string> = { vault: '#eabd4f', font: '#ef6a4c', shrine: '#9fb4ee', casket: '#eabd4f', hearse: '#ef6a4c', soul: '#c9d6f2', gate: '#ffd98a', tithe: '#e07a4a' };
export interface Mark { n: string; x: number; z: number; /** The arrow in the rim. */ hue: string; /** Seconds since it came up: a new one rings once. */ t: number }
/** Everything the map shows with a sign, the least important first. */
export function marks(S: Sim, kind: (a: string) => string): Mark[] {
  const L: Mark[] = []; for (const e of S.en) if (e.elite && e.dead < 0) L.push({ n: 'elite', x: e.x, z: e.z, hue: kind(e.elite), t: e.st === 'rise' ? e.t : 9 });
  for (const c of S.chest) L.push({ n: 'casket', x: c.x, z: c.z, hue: HUE.casket, t: c.t }); for (const s of S.shrines) if (s.out < 0) L.push({ n: 'shrine', x: s.x, z: s.z, hue: HUE.shrine, t: s.t });
  for (const h of S.haunts.list) if (walks(h)) L.push({ n: 'soul', x: h.x, z: h.z, hue: HUE.soul, t: 9 }, { n: 'gate', x: h.gx, z: h.gz, hue: HUE.gate, t: h.walk / 60 }); else if (waits(h)) L.push({ n: h.k, x: h.x, z: h.z, hue: HUE[h.k], t: h.t });
  const h = S.hearse; if (h.gold) L.push({ n: 'casket', x: h.gold.x, z: h.gold.z, hue: HUE.casket, t: h.gold.t }); if (h.e && h.e.dead < 0) L.push({ n: 'hearse', x: h.e.x, z: h.e.z, hue: HUE.hearse, t: h.took });
  return L;
}
/** Where a sign `size` pixels large goes on a slate of radius `r`, from its middle, and whether what it stands for lies beyond the rim. */
export function placed(dx: number, dz: number, r: number, size: number): [x: number, y: number, off: boolean] { const k = r / REACH, x = dx * k, y = dz * k, d = Math.hypot(x, y), most = r - size * .56; return d > most ? [x / d * most, y / d * most, true] : [x, y, false]; }
export interface Sign extends Mark { a: number; b: number; off: boolean; /** Where the arrow points: at the thing itself, even if the sign had to make room. */ way: number }
/** All signs in their places. Those at the rim make room for one another, so that none hides the next. */
export function spread(L: Mark[], x: number, z: number, r: number, size: number): Sign[] {
  const out = L.map(m => { const [a, b, off] = placed(m.x - x, m.z - z, r, size); return { ...m, a, b, off, way: Math.atan2(m.z - z, m.x - x) }; }), rim = out.filter(m => m.off), most = r - size * .56, gap = Math.min(size * .92 / most, 6.283 / Math.max(1, rim.length)), at = rim.map(m => m.way);
  for (let k = 0; k < 12; k++) for (let i = 0; i < rim.length; i++) for (let j = i + 1; j < rim.length; j++) { let d = at[j] - at[i]; d -= Math.round(d / 6.28318) * 6.28318; const by = gap - Math.abs(d); if (by > 0) { const s = (d < 0 ? -1 : 1) * by / 2; at[j] += s; at[i] -= s; } }
  rim.forEach((m, i) => { m.a = Math.cos(at[i]) * most; m.b = Math.sin(at[i]) * most; });
  /* two places that all but share a spot step aside a little, so that both can be seen. Elites walk about and go underneath */ const still = out.filter(m => m.n !== 'elite'); for (let k = 0; k < 10; k++) for (let i = 0; i < still.length; i++) for (let j = i + 1; j < still.length; j++) { const p = still[i], q = still[j], dx = q.a - p.a, dy = q.b - p.b, d = Math.hypot(dx, dy), by = (size * .94 - d) / 2; if (by <= 0) continue; const c = d > .01 ? dx / d : 1, s = d > .01 ? dy / d : 0; p.a -= c * by; p.b -= s * by; q.a += c * by; q.b += s * by; for (const m of [p, q]) { const e = Math.hypot(m.a, m.b); if (e > most) { m.a *= most / e; m.b *= most / e; } } }
  return out;
}
export class Chart {
  /** 1 down in its corner, 0 up out of sight: he is always on the screen, so there is nothing to look for once he comes. */ k = 0; /** How tall it is, in pixels of the world. */ tall = 62;
  reset() { this.k = 0; }
  tick(dt: number, S: Sim) { const to = S.hush || S.boss || S.state === 'won' ? 0 : 1; this.k += Math.max(-dt * 2.2, Math.min(dt * 2.2, to - this.k)); }
  /** How far down what stands under it has to go. */
  get below() { const k = this.k * this.k * (3 - 2 * this.k); return Math.round(k * (this.tall + 1)); }
  /** Drawn while the renderer counts in finer pixels. */
  draw(v: View, S: Sim, kind: (a: string) => string) {
    const R = v.R, T = trimFor(R.per), { n, r, sign } = T.chart, q = R.per, p = S.p; this.tall = Math.ceil(n / q); if (this.k <= 0) return;
    const x = R.FW - n - Math.round(4 * q), y = Math.round((this.below - this.tall + 3) * q), cx = x + n / 2, cy = y + n / 2, put = (s: string, X: number, Y: number, tint?: [number, number, number]) => { const i = v.a.fx[s].f[0][0], f = v.a.frames[i]; v.spr(i, Math.round(X - f[2] / 2), Math.round(Y - f[3] / 2), 0, Y, 1, 0, ...(tint ?? [1, 1, 1])); };
    v.spr(v.a.fx['chart_' + T.id].f[0][0], x, y);
    for (const m of spread(marks(S, kind), p.x, p.z, r, sign)) { const { a, b, off, way: t } = m;
      if (off) { /* an arrowhead on the iron, pointing the way */ const c = Math.cos(t), s = Math.sin(t), len = n / 2 - r - 1.5, L = Math.ceil(len) + 2, X0 = Math.floor(cx + c * (r + len / 2)), Y0 = Math.floor(cy + s * (r + len / 2)); for (let j = -L; j <= L; j++) for (let i = -L; i <= L; i++) { const dx = X0 + i + .5 - cx, dy = Y0 + j + .5 - cy, u = dx * c + dy * s - r, d = Math.abs(dy * c - dx * s), w = (len - u) * .85; if (u >= 0 && d <= w) v.rect(X0 + i, Y0 + j, 1, 1, m.hue); else if (u >= -1.2 && d <= w + 1.5) v.rect(X0 + i, Y0 + j, 1, 1, '#07060c'); } }
      if (m.t < 1.6) { /* a new one rings, twice */ const g = sign * .6 + (m.t % .8) / .8 * r * .4, N = Math.round(g * 9); for (let i = 0; i < N; i++) { const X = a + Math.cos(i / N * 6.283) * g, Y = b + Math.sin(i / N * 6.283) * g; if (Math.hypot(X, Y) < r - .5) v.rect(Math.floor(cx + X), Math.floor(cy + Y), 1, 1, m.hue); } }
      put(`sign_${m.n}_${T.id}`, cx + a, cy + b, m.n === 'elite' ? tone(m.hue) : undefined); }
    const d = ((Math.round(p.a / (Math.PI / 4)) % 8) + 8) % 8; put(`you_${d}_${T.id}`, cx, cy);
  }
}
const tone = (c: string): [number, number, number] => [1, 3, 5].map(i => .25 + parseInt(c.slice(i, i + 2), 16) / 255 * .85) as [number, number, number];
