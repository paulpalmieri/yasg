// What happens to a body. A killing blow breaks a foe into its own bones, cloth and iron and throws them the way the blow went.
import type { Ev } from '../sim/sim.ts';
type RGB = [number, number, number];
export interface Gib { c: string; x: number; z: number; h: number; vx: number; vz: number; vh: number; t: number; L: number; f: number; w: number; down: boolean; tint: RGB; trail: string[] | null; flame?: boolean; k: number; /** Seconds it has lain still. */ cold?: number }
/** How a foe went: `break` in pieces, `ash` burned from inside, `shock` lit up by lightning, `fall` too big to throw, `rend` the Abbot, split open by his own light, `under` dragged into the ground. */
export type Fate = 'break' | 'ash' | 'shock' | 'fall' | 'rend' | 'under' | 'rest';
const KIT: Record<string, string[]> = { skel: ['skull', 'ribs', 'hip', 'bone', 'shin', 'arm', 'sword'], archer: ['skull', 'cowlrag', 'ribs', 'bone', 'arm', 'bow'], wraith: ['hood', 'shred', 'shred', 'wisp', 'wisp'], priest: ['skull', 'robe', 'robe', 'halo', 'staff'], brute: ['maul', 'cuff', 'chip', 'chip', 'grit', 'grit', 'sack'], pall: ['skull', 'hat', 'lid1', 'lid2', 'splint', 'splint', 'coat', 'coat', 'spade'], thur: ['beak', 'censer', 'ashrag', 'ashrag', 'ashrag', 'bone', 'arm'] };
const ICE = ['ice1', 'ice1', 'ice2', 'ice2', 'ice2', 'ice3', 'ice3', 'ice3'], CLOTH = new Set(['shred', 'wisp', 'robe', 'cowlrag', 'sack', 'hood', 'coat', 'ashrag']);
const EMBER = ['#fff3c4', '#ffc35c', '#f0762a', '#b2391a', '#4a1420'], BLOOD = ['#c0283a', '#7c1424', '#3d0a1c'], FROST = ['#ffffff', '#bdf2ee', '#6fd0d8'], SPARK = ['#ffffff', '#b8d6ff', '#7f9cf0', '#4a5fc0'], GRAVE = ['#e6f2b0', '#c4dc84', '#7fae52', '#3f6b3a'], /** Burned bones are brown and grey, a step darker than the others, and never black: you still see what they were. */ CHAR: RGB = [.72, .6, .53];
const FIRE = new Set(['burn', 'field', 'coals', 'stoke', 'burst', 'tongue', 'wheel', 'spark']), BOLT = new Set(['zap', 'cast', 'beam', 'fist']);
export const fate = (e: Ev): Fate => (e.id === 'boss' ? 'rend' : e.src === 'dawn' ? 'rest' : e.id === 'brute' ? 'fall' : e.ice ? 'break' : e.elite === 'ember' || FIRE.has(e.src) ? 'ash' : BOLT.has(e.src) && !e.off ? 'shock' : 'break');
const R = Math.random, TAU2 = Math.PI * 2;
/** The pieces one death throws. `late` holds them back for bodies that burn or flash first. */
export function shatter(e: Ev, out: Gib[], room: number) {
  const how = fate(e), kit = e.ice ? (e.id === 'brute' ? [...ICE, ...ICE] : [...ICE, ...(KIT[e.id] ?? []).filter(k => k === 'skull')]) : KIT[e.id]; if (!kit) return;
  /* a body that lost its head drops where it stood. The head is thrown by itself */ const off = !!e.off && !e.ice; const slam = e.n === 3 || e.src === 'wrath' || e.src === 'toll', holy = e.src === 'cast', soft = !holy && (how === 'ash' || how === 'shock'), a0 = Math.atan2(e.x - e.fx, e.z - e.fz), sp = (soft ? 34 : holy ? 120 : slam ? 135 : 175) * (1 + (e.over ?? 0) * .55), up = soft ? 60 : holy ? 175 : slam ? 205 : 105;
  const trail = e.ice ? FROST : e.fire || how === 'ash' ? EMBER : how === 'shock' ? SPARK : e.src === 'bleed' ? BLOOD : e.src === 'spirit' || e.src === 'curse' ? GRAVE : null, tint: RGB = holy ? off ? [1.16, 1.06, .98] : [.62, .74, 1.1] : soft ? CHAR : e.fire && !e.ice ? [.8, .55, .45] : [1.15, 1.12, 1.08];
  kit.forEach((c, i) => {
    if (out.length >= room || off && (c === 'skull' || c === 'hood' || c === 'beak')) return; const cloth = CLOTH.has(c), heavy = c === 'lid1' || c === 'lid2' || c === 'slab' || c === 'cuff' || c === 'maul', a = a0 + (R() + R() - 1) * (soft ? 3.1 : holy ? .9 : slam ? 1.15 : .62), v = sp * (.45 + R() * .85) * (cloth ? .62 : heavy ? .6 : 1) * (off ? .22 : 1);
    out.push({ c: 'b_' + c, x: e.x + (R() - .5) * 8, z: e.z + (R() - .5) * 6, h: c === 'maul' ? 46 : c === 'skull' || c === 'hood' || c === 'hat' || c === 'beak' ? 34 : 10 + R() * 20, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vh: up * (.55 + R() * .8) * (heavy ? .7 : 1) * (off ? .25 : 1), t: how === 'ash' ? -.2 - R() * .1 : how === 'shock' ? -.13 : 0, L: 1.7 + R() * 1.6 + i * .05, f: R() * 8, w: (R() < .5 ? -1 : 1) * (soft ? 9 : 17) * (.6 + R() * .8) * (cloth ? .6 : c === 'maul' ? .5 : 1), down: false, tint, trail: trail && (trail === EMBER ? i % 3 === 0 : i < 5) ? trail : null, flame: trail === EMBER, k: cloth ? 1 : 0 });
  });
}
/** The Abbot was only a robe. His mitre and bell land near him and stay; the cloth goes everywhere. */
export function unmake(x: number, z: number, out: Gib[]) {
  const throwOut = (c: string, a: number, v: number, up: number, h: number, L: number, cloth: boolean) => out.push({ c: 'b_' + c, x: x + Math.sin(a) * 6, z: z + Math.cos(a) * 5, h, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vh: up, t: 0, L, f: R() * 8, w: (R() < .5 ? -1 : 1) * (cloth ? 9 : 12) * (.6 + R() * .8), down: false, tint: [1.15, 1.1, 1], trail: null, k: cloth ? 1 : 0 });
  for (let i = 0; i < 15; i++) throwOut(i % 3 ? 'pall' : 'cope', (i + R() * .7) / 15 * TAU2, 110 + R() * 190, 90 + R() * 150, 24 + R() * 50, 2 + R() * 2, true); throwOut('mitre', .9, 62, 250, 80, 30, false); throwOut('abell', -1.1, 74, 215, 50, 30, false); throwOut('staff', 2.6, 120, 190, 40, 4, false);
}
/** What flies when the map itself is struck: sherds from an urn, stone from a grave. `a` is where the blow went. */
const WRECK: Record<string, [string[], number, number]> = { urn: [['lip', 'sherd1', 'sherd1', 'sherd2', 'sherd2', 'sherd2', 'sherd3', 'sherd3', 'sherd3'], 120, 125], grave: [['slab', 'chip', 'chip', 'chip', 'grit', 'grit', 'grit', 'grit'], 190, 150] };
export function scatter(k: 'urn' | 'grave', x: number, z: number, a0: number, out: Gib[], room: number) {
  const [kit, sp, up] = WRECK[k]; kit.forEach((c, i) => { if (out.length >= room) return; const a = a0 + (R() + R() - 1) * (k === 'urn' ? 1.5 : .6), v = sp * (.35 + R() * .85) * (c === 'slab' ? .7 : 1); out.push({ c: 'b_' + c, x: x + (R() - .5) * 12, z: z + (R() - .5) * 8, h: 7 + R() * 12, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vh: up * (.5 + R() * .8), t: 0, L: 1.6 + R() * 1.4 + i * .04, f: R() * 8, w: (R() < .5 ? -1 : 1) * 16 * (.6 + R() * .8), down: false, tint: [1.12, 1.08, 1.02], trail: null, k: 0 }); });
}
/** The coat of ice knocked off someone who still stands: pieces from every height of the body, thrown the way the blow went. */
export function shed(x: number, z: number, a0: number, tall: number, wide: number, out: Gib[], room: number) {
  const n = Math.round(9 + tall / 5); for (let i = 0; i < n && out.length < room; i++) { const u = (i + .5) / n, side = (R() * 2 - 1), a = a0 + side * 1.05, v = 95 + R() * 150; /* already on their way in the picture the blow is held on */ const go = .05; out.push({ c: 'b_' + (i % 5 === 0 || tall > 60 && i % 2 === 0 ? 'ice1' : i % 2 ? 'ice2' : 'ice3'), x: x + side * wide + Math.sin(a) * v * go, z: z + 3 + R() * 3 + Math.cos(a) * v * go, h: 8 + u * tall * .9, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vh: 50 + R() * 130, t: 0, L: 1 + R() * .9, f: R() * 8, w: (R() < .5 ? -1 : 1) * (9 + R() * 12), down: false, tint: [1.2, 1.18, 1.12], trail: i % 4 === 0 ? FROST : null, k: 0 }); }
}
/** Seconds on the ground, before fading. Keep the recognizable remains of
 * a kill longer than stone chips, melting ice or a broken pot. */
export const FADE = 1.5, BODY = 16, HEAPS = 64;
/** Let a little of the ground show through old remains, then fade in place. */
export function opacity(t: number, L: number, cold: number) {
  const k = Math.min(1, Math.max(0, (t - L) / FADE));
  return (1 - .24 * Math.min(1, cold / 3)) * (1 - k * k * (3 - 2 * k));
}
const relic = (g: Gib) => g.c === 'b_mitre' || g.c === 'b_abell';
const rubble = new Set(['b_chip', 'b_slab', 'b_splint', 'b_link', 'b_lip', 'b_sherd1', 'b_sherd2', 'b_sherd3']);
const small = (c: string) => c === 'b_grit' || c.startsWith('b_ice') || c === 'b_wisp';
function lifetime(c: string, u: number) {
  if (small(c)) return 3 + u * 2;
  if (rubble.has(c)) return 6 + u * 3;
  return BODY - 4 + u * 4;
}
/** Leave room for fresh blows and pieces already fading. Clear older
 * rubble first, then the oldest bones. The Abbot's regalia stay put. */
export const LITTER = 320, ROOM = 680;
export function tidy(L: Gib[]) {
  let n = 0;
  for (const g of L) if (g.down && g.t < g.L && !relic(g)) n++;
  if (n <= LITTER) return;
  for (const debrisOnly of [true, false]) for (const g of L) {
    if (!g.down || g.t >= g.L || relic(g)) continue;
    if (debrisOnly && (g.t < 1 || !small(g.c) && !rubble.has(g.c))) continue;
    g.L = g.t;
    if (--n <= LITTER) return;
  }
}
/** How bright a piece is drawn. It lands as bright as the blow that threw it, then the light goes out of it in three steps: whatever is bright on the floor is alive. What was burned loses less, for it lands darker, and the Abbot's mitre and bell are not litter. */
export const COLD = [[.3, .8], [.5, .66], [.75, .54], [Infinity, .43]] as const;
/** The same for sherds of clay left where an urn stood, `t` seconds after it broke. */
export const dull = (t: number) => COLD.find(q => t - .4 < q[0])![1] + .12;
export function glow(g: Gib): number { if (relic(g)) return .8; const c = g.cold ?? 0; if (!g.down && !c) return 1; const k = COLD.find(q => c < q[0])![1]; return Math.max(k, Math.min(.8, .42 / Math.max(...g.tint))); }
/** Flight, bounce, rest. Returns true on the frame a piece first touches the ground. */
export function fly(g: Gib, dt: number): boolean {
  g.t += dt; if (g.t >= 0 && g.down) { g.cold = Math.min(9, (g.cold ?? 0) + dt); /* a burned piece keeps its flame through the air and loses it, for good, almost as soon as it lies still */ if (g.flame && g.cold > .06 + (Math.abs(g.f * 7) % 1) * .16) g.flame = false; } if (g.t < 0 || g.down) return false; const drag = Math.exp(-dt * (g.k ? 2.6 : .5)); g.vx *= drag; g.vz *= drag; g.x += g.vx * dt; g.z += g.vz * dt; g.vh -= (g.k ? 260 : 460) * dt; if (g.k) g.vh = Math.max(g.vh, -70); g.h += g.vh * dt; g.f += g.w * dt;
  if (g.h > 3) return false; g.h = 3; const hard = g.vh < -60; g.vh *= -.36; g.vx *= .52; g.vz *= .52; g.w *= .5; if (!hard || g.k) {
    g.down = true; g.vx = g.vz = g.vh = 0;
    // A quake can toss settled bones again. Only the first landing starts the clock.
    if (g.cold === undefined) {
      g.cold = 0;
      if (!relic(g)) g.L = g.t + lifetime(g.c, g.L % 1);
    }
  }
  return hard && !g.k;
}
