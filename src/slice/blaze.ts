// Where the flames of a burning pool stand and how high each would like to burn. No drawing in here, so that check.ts can look at it.
import type { Field } from '../sim/sim.ts';
/** Anything a flame must not cover, on the screen: middle, feet, height. */
export type Body = readonly [x: number, y: number, tall: number];
/** 0 out, 1 to 3 the three sizes. */
export interface Flame { x: number; z: number; to: number; /** Which of the painted flames, and where in its flicker it starts. */ look: number; beat: number }
const TAU = Math.PI * 2, SMALL = 28;
/** With more pools than this burning at once, each burns low: the ground still says where it is hot, and the fight stays in sight. */
export const MANY = 5;
export const flameCount = (f: Field): [rim: number, inner: number] => [Math.max(8, Math.round(f.r * TAU / (f.r < SMALL ? 23 : 22))), Math.round(f.r * f.r / 420)];
/** Pools that are really burning: only these swallow the edge of another. */
export const alive = (fields: Field[]) => fields.filter(f => !f.foe && f.t >= 0 && f.dur - f.t > .3);
/** Flames stand along the edge, tall at the back and low in front, so whoever is inside is seen against dark ground. Pools that touch are one pool. `sx`, `sy` turn the ground into the screen. */
export function flames(f: Field, hot: Field[], bodies: Body[], sx: (x: number) => number, sy: (z: number) => number, /** Is somebody about to be hurt here? Then no flame of yours stands in front of the warning. */ warned: (x: number, z: number) => boolean = () => false): Flame[] {
  const [rim, inner] = flameCount(f), left = f.dur - f.t, s0 = Math.abs(Math.sin(f.x * 12.9898 + f.z * 78.233) * 43758.5453), out: Flame[] = [];
  const h = (i: number, k: number) => { const v = Math.sin(s0 + i * 37.7 + k * 11.3) * 9631.7; return v - Math.floor(v); };
  for (let i = 0; i < rim + inner; i++) { const edge = i < rim, /* small tongues inside come and go, each time somewhere else */ life = f.t / .8 + h(i, 6), turn = Math.floor(life), a = edge ? (i + (h(i, 5) - .5) * .5) / rim * TAU : h(i, 7 + turn) * TAU, d = f.r * (edge ? .87 + h(i, 6) * .08 : .7 * Math.sqrt(h(i, 8 + turn * 2))), c = Math.cos(a), x = f.x + Math.sin(a) * d, z = f.z + c * d;
    let to = !edge ? +(Math.sin(life % 1 * Math.PI) > .45) : f.t < .16 ? (f.r < SMALL ? 2 : 3) : /* it catches with a leap, then burns low: the glowing cracks say where it is hot, the flames only that it is fire. A few stand taller at the back */ f.r < SMALL ? 1 : c < -.45 ? 1 + i % 2 : c < .2 || i % 2 ? 1 : 0;
    if (hot.length > MANY) to = edge && f.t > .16 ? +(c < -.3 ? i % 3 > 0 : c < .2 && i % 2 === 0) : edge ? Math.min(to, 2) : 0; else if (f.t > f.dur * .55) /* it burns down before it goes out */ to = edge && (c < 0 || i % 2) ? Math.min(to, 1) : 0;
    if (left < .15 + h(i, 1) * .6) to = 0; else if (left < .8) to = Math.min(to, 1);
    if (to && edge && hot.some(g => g !== f && (x - g.x) ** 2 + (z - g.z) ** 2 < (g.r * .93) ** 2)) to = 0;
    if (to && warned(x, z)) to = 0;
    if (to) { const X = sx(x), Y = sy(z); for (const [bx, by, tall] of bodies) if (Y > by - 2 && Y < by + tall && Math.abs(X - bx) < 15) { to = edge ? 1 : 0; break; } }
    out.push({ x, z, to, look: Math.floor(h(i, 3) * 4), beat: h(i, 4) * 8 }); }
  return out;
}
