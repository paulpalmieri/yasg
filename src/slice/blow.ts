// Which picture of an attack is shown at which moment. The weapon must land on the very step the blow counts, so this lives apart and `check.ts` holds it to the rules.

/** How long before the blow counts the weapon is already on its way down. Slow, heavy things need the frame in between or they seem to jump. */
const LEAD: Record<string, number> = { skel: .035, sweep: .035, slam: .04, brute: .05, pall: .05 };
/** Overhead blows pass through one more frame before they are down. The giant's hammer also jumps once, so his recovery starts later. */
const DEEP: Record<string, [number, number]> = { slam: [1, 3], brute: [1, 4], pall: [1, 3] };
/** `id` is the foe, or for the Abbot the pose he is in. `n` is how many frames the attack has. */
export function blowFrame(id: string, n: number, st: 'wind' | 'act' | 'rec', t: number, T: number): number {
  const up = Math.floor(.56 * n), k = Math.max(0, Math.min(.999, t / Math.max(.01, T))), lead = LEAD[id] ?? 0, [deep, rest] = DEEP[id] ?? [0, 2];
  if (st === 'wind') return lead && T - t <= lead + 1e-6 ? up + 1 : Math.min(up, Math.floor(k * .72 * n));
  if (st === 'act') return Math.min(n - 1, up + 1 + deep + (k > (lead && !deep ? .2 : .4) ? 1 : 0));
  const from = Math.min(n - 1, up + rest); return Math.min(n - 1, from + Math.floor(k * (n - from)));
}
/** A dazed foe: knocked silly for two frames, then round and round until it comes to. `from` starts it elsewhere in its circle, so that a crowd does not sway like a choir. `own` is one that ran out of breath: nobody struck it, so it only sinks. */
export function dazeFrame(t: number, T: number, fps: number, from = 0, own = false): number { return t < .15 && own ? 9 : t < .07 ? 0 : t < .15 ? 1 : T - t < .1 ? 9 : 2 + (Math.floor((t - .15) * fps) + from) % 7; }
/** What to show for a foe in the middle of an attack. The blow counts a step before the foe's own clock moves on, and the picture may freeze right there, so its mark on the ground has the last word. */
export function attackFrame(e: { st: string; t: number; T: number; z0?: { t: number; dur: number } | null }, id: string, n: number): number {
  const hit = e.st === 'wind' && !!e.z0 && e.z0.t >= e.z0.dur; return blowFrame(id, n, hit ? 'act' : e.st as 'wind' | 'act' | 'rec', hit ? 0 : e.t, e.T);
}
