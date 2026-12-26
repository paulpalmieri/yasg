// The dead are solid. You walk round them or cut them down, never through them. Only a dash goes through, and the Rapier's lunge, so a crowd can close round you but never lock you in.
//   Whoever walks into the other gives way: you stop at a foe, and a foe stops at you. So a crowd never pushes you about, and nobody trembles.
//   A small foe can be shoved aside, slowly. A great one, a frozen one and one that is about to strike stand like stone.
//   The Abbot has a rule of his own (`ABBOT.body`), because his arms count too while he whirls.
import { GREAT } from './data.ts'; import { HEARSE } from './hearse.ts'; import type { En, Sim } from './sim.ts';

export const BODY = {
  /** How close to a foe you can stand, beyond its own width. */ hero: 6,
  /** The share of your step that a small foe gives way. */ shove: .08,
  /** How fast two part that a dash has left inside each other. */ part: 280,
} as const;

export class Bodies {
  private S: Sim; constructor(S: Sim) { this.S = S; }
  /** Not in the way: still climbing out of the ground, or rushing through you with a blow you could see coming. */
  private open(e: En) { return e.dead >= 0 || e.f.id === 'boss' || e.st === 'rise' || e === this.S.hearse.ghost || e.st === 'act' && (!!e.f.lunge || e.f.id === 'hearse'); }
  /** From the heart of a foe to x,z. The Hearse is long: from the nearest point between the horses' heads and the end of the coach. */
  from(e: En, x: number, z: number): [number, number] {
    const X = x - e.x, Z = z - e.z; if (e.f.id !== 'hearse') return [X, Z]; const r = e.f.r * .5, H = this.S.hearse; let b: [number, number] = [X, Z];
    for (const [a, l] of [[e.a, HEARSE.nose - r], [H.cab, r - HEARSE.tail]]) { const s = Math.sin(a), c = Math.cos(a), k = Math.max(Math.min(0, l), Math.min(Math.max(0, l), X * s + Z * c)), q: [number, number] = [X - s * k, Z - c * k]; if (Math.hypot(...q) < Math.hypot(...b)) b = q; } return b;
  }
  /** How near its heart you can come. */
  reach(e: En) { return (e.f.id === 'hearse' ? e.f.r * .5 : e.f.r) + BODY.hero; }
  /** How deep x,z is inside a foe, and the way out. */
  private deep(e: En, x: number, z: number): [number, number, number] | null { const m = this.reach(e); if (e.f.id !== 'hearse' && (Math.abs(x - e.x) > m || Math.abs(z - e.z) > m)) return null; const [X, Z] = this.from(e, x, z), d = Math.hypot(X, Z); if (d >= m) return null; const a = this.S.p.a; return d > .5 ? [m - d, X / d, Z / d] : [m, -Math.sin(a), -Math.cos(a)]; }
  /** You have taken a step: out of whoever stands there. Twice, for a gap between two. */
  hero(dt: number) {
    const S = this.S, p = S.p, most = BODY.part * dt, x = p.x, z = p.z;
    for (let n = 0; n < 2; n++) for (const e of S.en) {
      if (this.open(e)) continue; const q = this.deep(e, p.x, p.z); if (!q) continue; const k = Math.min(q[0], most), firm = GREAT.has(e.f.id) || e.f.id === 'hearse' || e.frozen > 0 || e.st === 'wind' || e.st === 'act', g = firm ? 0 : BODY.shove;
      p.x += q[1] * k * (1 - g); p.z += q[2] * k * (1 - g); e.x -= q[1] * k * g; e.z -= q[2] * k * g;
    }
    const X = p.x - x, Z = p.z - z, d = Math.hypot(X, Z); if (d > most) { p.x = x + X / d * most; p.z = z + Z / d * most; }
  }
  /** They have taken theirs: out of you. One that is walking slips on round you, so a rank does not hang on your shoulders. */
  foes(live: En[], dt: number) {
    const p = this.S.p, most = BODY.part * dt; for (const e of live) { if (e.f.id === 'hearse' || this.open(e)) continue; const q = this.deep(e, p.x, p.z); if (!q) continue; const k = Math.min(q[0], most); e.x -= q[1] * k; e.z -= q[2] * k; if (e.w && e.mv) { const o = e.id % 2 ? 1 : -1, v = e.mv * dt * .5; e.x -= q[2] * v * o; e.z += q[1] * v * o; } }
  }
}
