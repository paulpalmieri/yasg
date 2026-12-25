// The round map in the corner. It shows only what is worth a walk and what hunts you: never the crowd. North is up, and you are always in the middle.
import { CHART } from './sizes.ts'; import type { View } from './view'; import type { Sim } from '../sim/sim'; import { waits } from '../sim/haunts.ts'; import { walks } from '../sim/soul.ts'; import { APART } from '../sim/places.ts';
/** Colours of the light in the rim, by sign: it points at what lies off the slate. */
const HUE: Record<string, string> = { vault: '#eabd4f', font: '#ef6a4c', shrine: '#9fb4ee', casket: '#eabd4f', hearse: '#ef6a4c', soul: '#c9d6f2', gate: '#ffd98a', tithe: '#e07a4a' };
export interface Mark { n: string; x: number; z: number; /** The light in the rim. None for what only helps you find your way. */ hue: string; /** Seconds since it came up: a new one rings once. */ t: number }
/** Everything the map shows, the least important first. */
export function marks(S: Sim, kind: (a: string) => string): Mark[] {
  const L: Mark[] = []; for (const q of S.places(S.p.x, S.p.z, CHART.r * CHART.step + APART / 2)) L.push({ n: q.s.k, x: q.s.x, z: q.s.z, hue: '', t: 9 });
  for (const c of S.chest) L.push({ n: 'casket', x: c.x, z: c.z, hue: HUE.casket, t: c.t }); for (const s of S.shrines) if (s.out < 0) L.push({ n: 'shrine', x: s.x, z: s.z, hue: HUE.shrine, t: s.t });
  for (const h of S.haunts.list) if (walks(h)) L.push({ n: 'soul', x: h.x, z: h.z, hue: HUE.soul, t: 9 }, { n: 'gate', x: h.gx, z: h.gz, hue: HUE.gate, t: h.walk / 60 }); else if (waits(h)) L.push({ n: h.k, x: h.x, z: h.z, hue: HUE[h.k], t: h.t }); for (const e of S.en) if (e.elite && e.dead < 0) L.push({ n: 'elite', x: e.x, z: e.z, hue: kind(e.elite), t: e.st === 'rise' ? e.t : 9 });
  const h = S.hearse; if (h.gold) L.push({ n: 'casket', x: h.gold.x, z: h.gold.z, hue: HUE.casket, t: h.gold.t }); if (h.e && h.e.dead < 0) L.push({ n: 'hearse', x: h.e.x, z: h.e.z, hue: HUE.hearse, t: h.took });
  return L;
}
/** Where a mark goes, from the middle of the slate, and whether it lies beyond the rim. */
export function placed(dx: number, dz: number): [x: number, y: number, off: boolean] { const x = dx / CHART.step, y = dz / CHART.step, d = Math.hypot(x, y), most = CHART.r - 4; return d > most ? [x / d * most, y / d * most, true] : [x, y, false]; }
export class Chart {
  /** 1 down in its corner, 0 up out of sight: he is always on the screen, so there is nothing to look for once he comes. */ k = 0;
  reset() { this.k = 0; }
  tick(dt: number, S: Sim) { const to = S.hush || S.boss || S.state === 'won' ? 0 : 1; this.k += Math.max(-dt * 2.2, Math.min(dt * 2.2, to - this.k)); }
  /** How far down what stands under it has to go. */
  get below() { const k = this.k * this.k * (3 - 2 * this.k); return Math.round(k * (CHART.n + 1)); }
  draw(v: View, S: Sim, W: number, kind: (a: string) => string) {
    if (this.k <= 0) return; const x = W - CHART.n - 5, y = this.below - CHART.n + 3, cx = x + CHART.n / 2, cy = y + CHART.n / 2, put = (n: string, X: number, Y: number, tint?: [number, number, number]) => { const i = v.a.fx[n].f[0][0], f = v.a.frames[i]; v.spr(i, Math.round(X - f[2] / 2), Math.round(Y - f[3] / 2), 0, Y, 1, 0, ...(tint ?? [1, 1, 1])); };
    v.spr(v.a.fx.chart.f[0][0], x, y);
    for (const m of marks(S, kind)) { const [a, b, off] = placed(m.x - S.p.x, m.z - S.p.z); if (off && !m.hue) continue; if (off) { /* three pixels of light in the groove, nearest to it */ const q = Math.atan2(b, a); for (const s of [-.09, -.045, 0, .045, .09]) v.rect(Math.floor(cx + Math.cos(q + s) * (CHART.r + 1.8)), Math.floor(cy + Math.sin(q + s) * (CHART.r + 1.8)), 1, 1, m.hue); }
      if (m.t < 1.6 && m.hue) { /* a new one rings, twice */ const r = 5 + (m.t % .8) / .8 * 9, n = Math.round(r * 5); for (let i = 0; i < n; i++) { const X = a + Math.cos(i / n * 6.283) * r, Y = b + Math.sin(i / n * 6.283) * r; if (Math.hypot(X, Y) < CHART.r - .5) v.rect(Math.floor(cx + X), Math.floor(cy + Y), 1, 1, m.hue); } }
      put('sign_' + m.n, cx + a, cy + b, m.n === 'elite' ? tone(m.hue) : undefined); }
    const d = ((Math.round(S.p.a / (Math.PI / 4)) % 8) + 8) % 8; put('you_' + d, cx, cy);
  }
}
const tone = (c: string): [number, number, number] => [1, 3, 5].map(i => .25 + parseInt(c.slice(i, i + 2), 16) / 255 * .85) as [number, number, number];
