// The round map in the corner, in the finer pixels of the corners. It shows the ground as it is (walls, trees, graves, fires), the dead as small red points, what they left behind, and with a sign everything that is worth a walk. North is up, and you are always in the middle.
import { REACH, trimFor } from './sizes.ts'; import type { View } from './view'; import type { Prop, Sim } from '../sim/sim'; import { waits } from '../sim/haunts.ts'; import { walks } from '../sim/soul.ts';
/** Colours of the arrow in the rim, by sign: it points at what lies off the slate. */
const HUE: Record<string, string> = { vault: '#eabd4f', font: '#ef6a4c', shrine: '#9fb4ee', casket: '#eabd4f', hearse: '#ef6a4c', soul: '#c9d6f2', gate: '#ffd98a', tithe: '#e07a4a' };
export interface Mark { n: string; x: number; z: number; /** The arrow in the rim. None for what is only shown while it is near. */ hue: string; /** Seconds since it came up: a new one rings once. */ t: number }
/** Everything the map shows with a sign, the least important first. */
export function marks(S: Sim, kind: (a: string) => string): Mark[] {
  const L: Mark[] = S.orbs.map(o => ({ n: 'flask', x: o.x, z: o.z, hue: '', t: 9 }));
  for (const c of S.chest) L.push({ n: 'casket', x: c.x, z: c.z, hue: HUE.casket, t: c.t }); for (const s of S.shrines) if (s.out < 0) L.push({ n: 'shrine', x: s.x, z: s.z, hue: HUE.shrine, t: s.t });
  for (const h of S.haunts.list) if (walks(h)) L.push({ n: 'soul', x: h.x, z: h.z, hue: HUE.soul, t: 9 }, { n: 'gate', x: h.gx, z: h.gz, hue: HUE.gate, t: h.walk / 60 }); else if (waits(h)) L.push({ n: h.k, x: h.x, z: h.z, hue: HUE[h.k], t: h.t }); for (const e of S.en) if (e.elite && e.dead < 0) L.push({ n: 'elite', x: e.x, z: e.z, hue: kind(e.elite), t: e.st === 'rise' ? e.t : 9 });
  const h = S.hearse; if (h.gold) L.push({ n: 'casket', x: h.gold.x, z: h.gold.z, hue: HUE.casket, t: h.gold.t }); if (h.e && h.e.dead < 0) L.push({ n: 'hearse', x: h.e.x, z: h.e.z, hue: HUE.hearse, t: h.took });
  return L;
}
/** Where a sign goes on a slate of radius `r`, from its middle, and whether what it stands for lies beyond the rim. */
export function placed(dx: number, dz: number, r: number): [x: number, y: number, off: boolean] { const k = r / REACH, x = dx * k, y = dz * k, d = Math.hypot(x, y), most = r - 7; return d > most ? [x / d * most, y / d * most, true] : [x, y, false]; }
/** The floors of the large places: half their width and depth in units, and how far south their middle lies. The oak has none. */
const FLOOR: Record<string, [number, number, number]> = { nave: [76, 84, -4], crypt: [84, 74, 4], saint: [74, 66, -8] };
export class Chart {
  /** 1 down in its corner, 0 up out of sight: he is always on the screen, so there is nothing to look for once he comes. */ k = 0; /** How tall it is, in pixels of the world. */ tall = 62; private near: Prop[] = []; private at: [number, number, number] = [1e9, 0, 0];
  reset() { this.k = 0; this.at = [1e9, 0, 0]; }
  tick(dt: number, S: Sim) { const to = S.hush || S.boss || S.state === 'won' ? 0 : 1; this.k += Math.max(-dt * 2.2, Math.min(dt * 2.2, to - this.k)); }
  /** How far down what stands under it has to go. */
  get below() { const k = this.k * this.k * (3 - 2 * this.k); return Math.round(k * (this.tall + 1)); }
  /** Drawn while the renderer counts in finer pixels. */
  draw(v: View, S: Sim, kind: (a: string) => string) {
    const R = v.R, T = trimFor(R.per), { n, r } = T.chart, q = R.per, p = S.p; this.tall = Math.ceil(n / q); if (this.k <= 0) return;
    const x = R.FW - n - Math.round(4 * q), y = Math.round((this.below - this.tall + 3) * q), cx = x + n / 2, cy = y + n / 2, k = r / REACH, big = T.id === 'a' ? 2 : 1, put = (s: string, X: number, Y: number, tint?: [number, number, number]) => { const i = v.a.fx[s].f[0][0], f = v.a.frames[i]; v.spr(i, Math.round(X - f[2] / 2), Math.round(Y - f[3] / 2), 0, Y, 1, 0, ...(tint ?? [1, 1, 1])); };
    v.spr(v.a.fx['chart_' + T.id].f[0][0], x, y);
    // one block on the slate, w by h pixels round a place in the world, cut off where the slate ends
    const block = (X: number, Z: number, w: number, h: number, c: string, a = 1) => { const mx = (X - p.x) * k, mz = (Z - p.z) * k; if (Math.hypot(mx, mz) + Math.max(w, h) / 2 < r - .5) { v.rect(Math.round(cx + mx - w / 2), Math.round(cy + mz - h / 2), w, h, c, a); return; } if (Math.hypot(mx, mz) - Math.max(w, h) > r) return; const x0 = Math.round(mx - w / 2), y0 = Math.round(mz - h / 2); for (let j = 0; j < h; j++) { const b = y0 + j + .5, e = Math.sqrt(Math.max(0, (r - .5) ** 2 - b * b)), l = Math.max(x0, Math.ceil(-e)), m = Math.min(x0 + w, Math.floor(e)); if (Math.abs(b) < r - .5 && m > l) v.rect(Math.round(cx) + l, Math.round(cy) + y0 + j, m - l, 1, c, a); } };
    const px = (u: number, least = 1) => Math.max(least, Math.round(u * k));
    // light lies round every fire, and the large places have a floor
    if (Math.hypot(p.x - this.at[0], p.z - this.at[1]) > 40 || Math.abs(S.t - this.at[2]) > 1) { this.near = S.props(p.x, p.z, REACH + 20); this.at = [p.x, p.z, S.t]; }
    const spot = (s: string, X: number, Z: number) => { const mx = (X - p.x) * k, mz = (Z - p.z) * k; if (Math.hypot(mx, mz) < r - 3.5) put('spot_' + s, cx + mx, cy + mz); }; for (const o of this.near) if (o.id === 'brazier' && o.at < 0) { const w = px(76), e = Math.max(1, Math.round(w * .28)); block(o.x, o.z, w, w - e * 2, '#241d22'); block(o.x, o.z, w - e * 2, w, '#241d22'); }
    for (const { s } of S.places(p.x, p.z, REACH + 90)) { const f = FLOOR[s.k]; if (!f) continue; block(s.x, s.z + f[2], px(f[0] * 2) + 2, px(f[1] * 2) + 2, '#3d455e'); block(s.x, s.z + f[2], px(f[0] * 2), px(f[1] * 2), '#262b3c'); }
    // what stands there
    for (const o of this.near) { if (o.at >= 0) continue; const i = o.id, kind = i === 'brazier' ? 'fire' : i.startsWith('tomb') ? 'tomb' : i.startsWith('urns') ? 'urns' : i === 'oak_graves' ? 'tomb' : i; if (['fire', 'tree', 'oak', 'urns', 'tomb', 'cross', 'pillar'].includes(kind)) spot(kind, o.x, o.z); else { const w = o.w ? px((o.w + o.r) * 2, 2) : px(o.r * 2, 2), h = o.w ? px(o.r * 1.7, 2) : px(o.r * 2, 2); block(o.x, o.z, w, h, '#7c86a0'); block(o.x, o.z - h / k * .5 + .5 / k, w, 1, '#b4bccb'); } }
    // what they left behind, and the dead themselves
    for (const s of S.souls) spot('wisp', s.x, s.z); for (const e of S.en) if (e.dead < 0 && !e.elite && e.st !== 'rise') spot(e.f.r > 13 ? 'ogre' : 'foe', e.x, e.z);
    for (const m of marks(S, kind)) { const [a, b, off] = placed(m.x - p.x, m.z - p.z, r); if (off && !m.hue) continue;
      if (off) { /* an arrowhead in the rim, pointing the way */ const t = Math.atan2(b, a), c = Math.cos(t), s = Math.sin(t), L = big + 4; for (let j = -L; j <= L; j++) for (let i = -L; i <= L; i++) { const X = Math.floor(cx + c * (r + 1)) + i, Y = Math.floor(cy + s * (r + 1)) + j, dx = X + .5 - cx, dy = Y + .5 - cy, u = dx * c + dy * s - r + 1.5, d = Math.abs(-dx * s + dy * c), wide = (big + 2.5 - u) * 1.05; if (u < -1 || u > big + 3.6) continue; if (u >= 0 && d <= wide - .4) v.rect(X, Y, 1, 1, m.hue); else if (d <= wide + 1) v.rect(X, Y, 1, 1, '#07060c'); } }
      if (m.t < 1.6 && m.hue) { /* a new one rings, twice */ const g = 8 + (m.t % .8) / .8 * r * .4, N = Math.round(g * 9); for (let i = 0; i < N; i++) { const X = a + Math.cos(i / N * 6.283) * g, Y = b + Math.sin(i / N * 6.283) * g; if (Math.hypot(X, Y) < r - .5) v.rect(Math.floor(cx + X), Math.floor(cy + Y), 1, 1, m.hue); } }
      put('sign_' + m.n, cx + a, cy + b, m.n === 'elite' ? tone(m.hue) : undefined); }
    const d = ((Math.round(p.a / (Math.PI / 4)) % 8) + 8) % 8; put('you_' + d, cx, cy);
  }
}
const tone = (c: string): [number, number, number] => [1, 3, 5].map(i => .25 + parseInt(c.slice(i, i + 2), 16) / 255 * .85) as [number, number, number];
