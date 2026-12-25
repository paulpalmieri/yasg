// The Pilgrim's Last Steps, the third Hallowed item: a dash that leaves somebody behind.
//   It asks: where do you dash from? Your likeness stays where the dash began and strikes whenever you strike, towards you. With each blow he takes a step back to you. Whoever stands between the two of you is struck from both sides, and he strikes those three times as hard.
//   The Blood Mirror and the Second Headsman stand beside you and add a blow to yours. He is a place: he does not follow, so it is you who has to bring them between.
import { GREAT } from './data.ts'; import type { En, Sim } from './sim.ts';

export const STEPS = {
  /** Seconds he stays, unless another dash calls him. */ dur: 6, /** He strikes this long after you. */ late: .07, /** His blow, of yours, and how much harder on whoever you struck as well. */ part: .7, both: 3, /** Off balance: any blow of his, and one that finds them between you. */ stag: 1, shock: 3, /** Of your sword's blessing. */ carry: .5, push: 70, /** The step he takes towards you with each blow, how fast, and how near he comes. */ walk: 18, v: 150, near: 54,
} as const;
/** A blow of his that is on its way. */
interface Due { t: number; act: 'atk1' | 'atk2' | 'atk3'; f: number; r: number; half: number; hit: number; far: number; big: number; met: Set<number> }
export interface Left { x: number; z: number; /** Where he looks: always at you. */ a: number; t: number; T: number; /** How far he still has to go on the step he is taking. */ go: number }

export class Pilgrim {
  at: Left | null = null; private due: Due[] = [];
  /** Blows of his tonight, foes he struck, and those of them you struck as well. */ blows = 0; struck = 0; caught = 0;
  private S: Sim; constructor(S: Sim) { this.S = S; }
  get on() { return this.S.kit.get('boots')?.id === 'g_steps'; }
  /** A dash has begun here. */
  dashed(x: number, z: number) { if (!this.on) return; const S = this.S; this.due = []; this.at = { x, z, a: S.p.a, t: 0, T: STEPS.dur * S.last(), go: 0 }; S.emit('left', x, z, { a: S.p.a }); }
  /** Your blade falls `f` in front of you, or runs `far`. Who it finds is told by `met`. */
  strike(act: Due['act'], cx: number, cz: number, r: number, half: number, hit: number, far: number, big: number) { if (!this.at) return; const p = this.S.p; this.due.push({ t: STEPS.late, act, f: Math.hypot(cx - p.x, cz - p.z), r, half, hit: hit * STEPS.part, far, big, met: new Set() }); }
  met(e: En) { this.due[this.due.length - 1]?.met.add(e.id); }
  step(dt: number) {
    const L = this.at; if (!L) return; const p = this.S.p; L.t += dt; if (Math.hypot(p.x - L.x, p.z - L.z) > 6) L.a = Math.atan2(p.x - L.x, p.z - L.z);
    if (L.go > 0) { const n = Math.min(L.go, STEPS.v * dt, Math.max(0, Math.hypot(p.x - L.x, p.z - L.z) - STEPS.near)); L.x += Math.sin(L.a) * n; L.z += Math.cos(L.a) * n; L.go = n > 0 ? L.go - n : 0; }
    for (const d of this.due) d.t -= dt; for (const d of this.due) if (d.t <= 0) this.fall(L, d); this.due = this.due.filter(d => d.t > 0); if (L.t >= L.T) { this.at = null; this.due = []; this.S.emit('gone', L.x, L.z); }
  }
  private fall(L: Left, d: Due) {
    const S = this.S, a = L.a, ux = Math.sin(a), uz = Math.cos(a), cx = L.x + ux * d.f, cz = L.z + uz * d.f, third = d.act === 'atk3'; this.blows++; L.go = STEPS.walk; S.emit('mimed', L.x, L.z, { a, act: d.act, r: d.r, f: d.f, far: d.far, big: d.big });
    for (const e of [...S.en]) {
      if (e.dead >= 0 || e.st === 'rise') continue; const dx = e.x - (d.far ? L.x : cx), dz = e.z - (d.far ? L.z : cz);
      if (d.far) { const along = Math.max(0, Math.min(d.far, dx * ux + dz * uz)); if (Math.hypot(dx - ux * along, dz - uz * along) > d.r + e.f.r) continue; }
      else { const q = Math.hypot(dx, dz); if (q > d.r + e.f.r) continue; if (d.half < 9 && q > 16 && Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - a), Math.cos(Math.atan2(dx, dz) - a))) > d.half) continue; }
      const both = d.met.has(e.id); this.struck++; if (both) { this.caught++; S.emit('between', e.x, e.z, { en: e.id, a, big: GREAT.has(e.f.id) || e.f.id === 'boss' }); } S.hurtFoe(e, d.hit * (both ? STEPS.both : 1), 'pilgrim', { stag: both ? STEPS.shock : third ? 2 : STEPS.stag, push: STEPS.push, fx: L.x, fz: L.z }); if (e.dead < 0) S.carry(e, both ? 1 : STEPS.carry);
    }
    S.wreck(cx, cz, d.r, L.x, L.z, 'blade', d.half, a);
  }
}
