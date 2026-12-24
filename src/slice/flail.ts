// The Abbot's bell while it is out on its whole chain: where it is and how the chain hangs. The rules only know a line that turns. This is what you see of it, and `check.ts` holds one to the other.
import { ABBOT, type En, TAU } from '../sim/sim.ts';

/** `out` he throws it to the wall, `fly` it goes round, `lie` it is on the ground, `home` it comes back to his crozier. */
export interface Flail { mode: 'out' | 'fly' | 'lie' | 'home'; /** World place of the bell and its height. */ x: number; z: number; h: number; /** Which way it points from him. */ a: number; /** Seconds in this mode. */ t: number; /** How slack the chain is, 1 on the floor and 0 like a rod, and how far its middle trails behind, in pixels. */ slack: number; bow: number }
/** It lands when this much of the lift is gone, lies, and leaves the ground again at `up`. `high` is how high it flies. */
export const LIFT = { land: .42, up: .84, high: 8 } as const;
const HOME = .3, ease = (k: number) => k * k * (3 - 2 * k), cl = (v: number) => Math.max(0, Math.min(1, v));

/** Runs the picture on. Returns what just happened to it, for dust and sound. */
export function swing(f: Flail | null, b: En | null, dt: number): [Flail | null, 'thud' | 'gone' | ''] {
  if (!b) return [null, '']; const z = b.z0?.k === 'hand' && !b.z0.done ? b.z0 : null;
  if (z && b.dead < 0) {
    const R = z.r - ABBOT.whirl.inset, sn = Math.sin(z.a), cs = Math.cos(z.a), put = (mode: Flail['mode'], r: number, h: number, slack: number, bow: number): Flail => ({ mode, x: b.x + sn * r, z: b.z + cs * r, h, a: z.a, t: f?.mode === mode ? f.t + dt : 0, slack, bow });
    if (b.st === 'wind') { const k = cl(b.t / b.T); if (k < LIFT.land) { const u = k / LIFT.land; return [put('out', 26 + (R - 26) * (1 - (1 - u) ** 1.6), 30 * (1 - u) + 46 * Math.sin(u * Math.PI), .25 * u, 0), '']; }
      if (k < LIFT.up) return [put('lie', R, 0, 1 - ease((k - LIFT.land) / (LIFT.up - LIFT.land)) * .9, 0), f?.mode === 'out' ? 'thud' : '']; return [put('fly', R, LIFT.high * ease((k - LIFT.up) / (1 - LIFT.up)), 0, 0), '']; }
    const held = z.hold ?? 0; if (held > .1) return [put('lie', R, 0, .1 + .35 * cl(held / .4), 0), f?.mode === 'fly' ? 'thud' : ''];
    if (held > 0) return [put('fly', R, LIFT.high * (1 - held / .1), 0, 0), '']; const g = put('fly', R, LIFT.high, 0, 0); g.bow = -Math.sign(z.v) * 7 * cl(g.t / .2); return [g, ''];
  }
  if (!f) return [null, '']; const t = f.t + dt;
  if (b.dead >= 0) return [{ ...f, mode: 'lie', h: 0, slack: 1, bow: 0, t: f.mode === 'lie' ? t : 0 }, f.mode === 'lie' ? '' : 'thud'];
  if (f.mode === 'home') return t >= HOME ? [null, 'gone'] : [{ ...f, t }, ''];
  if (f.mode !== 'lie') return [{ ...f, mode: 'lie', h: 0, slack: .3, bow: 0, t: 0 }, 'thud'];
  if (b.st === 'stag' && b.T - b.t > HOME) return [{ ...f, slack: Math.min(1, f.slack + dt * 1.6), t }, '']; return [{ ...f, mode: 'home', t: 0 }, ''];
}
/** Where it is on its way back to his hand, from 0 to 1. */
export const homeward = (f: Flail) => (f.mode === 'home' ? ease(cl(f.t / HOME)) : 0);
/** Which of the 24 pictures shows something pointing along `a`. */
export const dir24 = (a: number) => ((Math.round(a / (TAU / 24)) % 24) + 24) % 24;
export interface Link { x: number; z: number; h: number; /** Slope on the screen, in sixteenths of a half turn. */ d: number }
/** The links of a chain from one point to another, evenly spaced as you see them. `sp` is how flat the ground looks. It sags by `sag`, its middle stands `bow` to the side, and what would hang below the floor lies on it. */
export function links(A: [number, number, number], B: [number, number, number], sag: number, bow: number, sp: number, step = 6.5): Link[] {
  const n = 64, dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1, P = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, s = Math.sin(u * Math.PI); return [A[0] + dx * u + dz / l * bow * s, A[1] + dz * u - dx / l * bow * s, Math.max(1, A[2] + (B[2] - A[2]) * u - sag * s)]; }), out: Link[] = []; let left = step / 2;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], X = b[0] - a[0], Y = (b[1] - a[1]) * sp - (b[2] - a[2]), q = Math.hypot(X, Y); let at = left; for (; at < q; at += step) { const k = at / q; out.push({ x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, h: a[2] + (b[2] - a[2]) * k, d: ((Math.round(Math.atan2(Y, X) / Math.PI * 16) % 16) + 16) % 16 }); } left = at - q; }
  return out;
}
