// The Lost Soul: a child who carries the last of her light and is afraid of the dark. Rules only: the looks are in src/slice/soul.ts (plan in WORLD.md).
// She knows the way and you do not have to lead her. She walks while you are beside her, stops where the dead get hold of her, and nothing but the dark can take her: no blow ever does.
import { away, type En, type Sim } from './sim.ts'; import { GREAT } from './data.ts'; import { type Haunt, HAUNT, stones } from './haunts.ts';
/** She gets up when you come within `meet` and walks at `v` while you are within `near` of her, slower while a foe is within `shy`. Her gate stands `far` away.
 *  One pair of dead hands within `grab` puts her light out in `dark` seconds, each further pair takes `more` as much again, `hands` at most count. Left alone it lasts `alone` seconds; beside you, with nobody at her, it is back in `mend`. The dead who are nearer to her than to you, by `turn`, and within `call`, go for her. */
export const SOUL = { meet: 40, near: 118, v: 62, far: 540, more: 90, shy: 58, slow: .62, grab: 15, dark: 5.8, extra: .4, hands: 3, alone: 9, mend: 5, call: 200, turn: 12, /** Her light flares once when she takes your hand, and the dead within this are thrown back. */ flare: 120, /** How far along the way the ground opens before her, and how wide the ring is in which they climb out. */ stir: [.1, .4, .7], ring: 92, /** Home: the gate opens after `open` seconds, and its light runs out to `out` at `wave` a second. Lesser dead lie down in it, the great ones lose `bite` of their health. */ open: .75, wave: 560, out: 330, bite: .12, stay: 5, /** Half the width of the arch, and how thick its posts are. */ arch: 17, post: 6 };
/** The dead that go for a child. Everyone else is here for you. */
export const PREY: ReadonlySet<string> = new Set(['skel', 'wraith']);
/** She is on her way: awake and not home yet. */
export const walks = (h: Haunt) => h.k === 'soul' && h.st === 'awake';
/** The gate stands from the moment she takes your hand. */
export const gated = (h: Haunt) => h.k === 'soul' && h.met;

/** Where her gate stands: up the map from her, so that she walks towards its open side, with nothing large in between. */
export function gateFor(S: Sim, h: Haunt): [number, number] {
  let best: [number, number] = [h.x, h.z - SOUL.far], least = 1e9;
  for (let i = 0; i < 40 && least > 0; i++) {
    const a = (S.rnd() - .5) * 2.3, d = SOUL.far + S.rnd() * SOUL.more, x = h.x + Math.sin(a) * d, z = h.z - Math.cos(a) * d; let bad = 0;
    for (let k = 0; k <= d; k += 22) { const X = h.x + (x - h.x) * k / d, Z = h.z + (z - h.z) * k / d; for (const o of S.props(X, Z, 40)) if (away(o, X, Z) < o.r + 13) bad++; for (const s of S.shrines) if (s.out < 0 && Math.hypot(s.x - X, s.z - Z) < 34) bad++; }
    for (const o of S.props(x, z, 80)) if (away(o, x, z) < o.r + 40) bad += 2; for (const q of S.haunts.list) if (q !== h && Math.hypot(q.x - x, q.z - z) < 120) bad += 3; for (const s of S.shrines) if (Math.hypot(s.x - x, s.z - z) < 60) bad += 2;
    if (bad < least) { least = bad; best = [x, z]; }
  }
  return best;
}
/** Is this one of the dead that has turned on her? Only while it is on its feet and nearer to her than to you. */
export const lured = (h: Haunt | null, e: En, d: number): number => { if (!h || e.st !== 'chase' || e.elite || e.w || e.band || !PREY.has(e.f.id)) return 0; const q = Math.hypot(h.x - e.x, h.z - e.z); return q < SOUL.call && q + SOUL.turn < d ? q || .01 : 0; };

/** Who climbs out for her light at this time of the night. */
export const stirs = (t: number, n: number): string[] => [...Array<string>(Math.floor(3 + n + t / 55)).fill('skel'), ...(t >= 90 ? Array<string>(1 + Math.floor(t / 130)).fill('wraith') : [])];
function stir(S: Sim, h: Haunt) {
  const L = stirs(S.t, h.n++), to = Math.atan2(h.gx - h.x, h.gz - h.z); L.forEach((id, i) => { const e = S.spawn(id, '', true); /* before her and at her sides, never behind: she walks into them */ for (let k = 0; k < 6; k++) { const a = to + ((i + .5) / L.length - .5) * 3.6 + k * .2, d = SOUL.ring + (i % 3) * 14 + k * 8; e.x = h.x + Math.sin(a) * d; e.z = h.z + Math.cos(a) * d; if (!S.props(e.x, e.z, 20).some(o => away(o, e.x, e.z) < o.r + e.f.r) && Math.hypot(e.x - S.p.x, e.z - S.p.z) > 30) break; } e.a = to + Math.PI; e.T = .8 + i * .05; }); S.emit('stir', h.x, h.z, { n: h.n });
}
export function lead(S: Sim, h: Haunt, dt: number) {
  const p = S.p, d = Math.hypot(p.x - h.x, p.z - h.z);
  if (h.st === 'up') { h.a = Math.atan2(p.x - h.x, p.z - h.z); if (h.t > HAUNT.rise && d < SOUL.meet && p.act !== 'dead' && /* one great fight at a time */ !S.hearse.e) { [h.gx, h.gz] = gateFor(S, h); h.met = true; h.st = 'awake'; h.owed = Math.hypot(h.gx - h.x, h.gz - h.z); h.a = Math.atan2(h.gx - h.x, h.gz - h.z); for (const e of S.around(h.x, h.z, SOUL.flare)) if (PREY.has(e.f.id) && !e.elite && e.st !== 'rise') { const x = e.x - h.x, z = e.z - h.z, l = Math.hypot(x, z) || 1; S.stagger(e, 1.1); e.kx = x / l * 330; e.kz = z / l * 330; } S.emit('led', h.x, h.z, { gx: h.gx, gz: h.gz }); } return; }
  if (h.st === 'awake') {
    let held = 0, near = 0; for (const e of S.en) { if (e.dead >= 0 || e.gate || e.st === 'rise' || !PREY.has(e.f.id)) continue; const q = Math.hypot(e.x - h.x, e.z - h.z) - e.f.r; if (q < SOUL.shy) near++; if (q < SOUL.grab && e.st === 'chase' && !(e.stun > 0) && !(e.frozen > 0)) held++; }
    if (held > h.held) S.emit('clutch', h.x, h.z, { n: held }); h.held = held; const alone = d > SOUL.near, was = h.light;
    if (held) h.light -= dt / SOUL.dark * (1 + (Math.min(SOUL.hands, held) - 1) * SOUL.extra); else if (alone) h.light -= dt / SOUL.alone; else h.light = Math.min(1, h.light + dt / SOUL.mend);
    if (was >= .35 && h.light < .35) S.emit('gutter', h.x, h.z);
    if (h.light <= 0) { h.light = 0; S.haunts.end(h, 'lost'); return; }
    if (h.n < SOUL.stir.length && 1 - Math.hypot(h.gx - h.x, h.gz - h.z) / h.owed >= SOUL.stir[h.n]) stir(S, h);
    h.go = !held && !alone && p.act !== 'dead'; if (!h.go) return;
    /* the last steps lead straight in under the arch */ const tz = h.gz + 6, dx = h.gx - h.x, dz = tz - h.z, l = Math.hypot(dx, dz), v = SOUL.v * (near ? SOUL.slow : 1) * dt; h.walk += v;
    if (l <= v + .5) { h.x = h.gx; h.z = tz; h.go = false; S.m.homes++; S.haunts.end(h, 'open'); return; }
    h.a = Math.atan2(dx, dz); const ox = h.x, oz = h.z; h.x += dx / l * v; h.z += dz / l * v; /* wedged between two things for a second she slips past them: she may be slow, never stuck */ const slip = h.time > 1; if (!slip) for (const o of S.touch(h.x, h.z)) { const q = away(o, h.x, h.z), m = o.r + 8; if (q >= m || q < .01) continue; /* round it, never against it */ const X = Math.max(-(o.w ?? 0), Math.min(o.w ?? 0, h.x - o.x)) + o.x, nx = (h.x - X) / q, nz = (h.z - o.z) / q, way = nz * dx - nx * dz >= 0 ? 1 : -1; h.x += nx * (m - q) + nz * way * v; h.z += nz * (m - q) - nx * way * v; }
    /* and round the shrines and places that have risen since */ const round: [number, number, number][] = []; for (const s of S.shrines) if (s.out < 0) round.push([s.x, s.z, 12]); for (const o of S.haunts.list) if (o !== h) round.push(...stones(o)); if (!slip) for (const [x, z, r] of round) { const X = h.x - x, Z = h.z - z, q = Math.hypot(X, Z), m = r + 9; if (q >= m || q < .01) continue; const way = Z * dx - X * dz >= 0 ? 1 : -1; h.x += X / q * (m - q) + Z / q * way * v; h.z += Z / q * (m - q) - X / q * way * v; }
    { const on = ((h.x - ox) * dx + (h.z - oz) * dz) / l; h.time = slip ? (h.time -= dt * 2) > 1 ? h.time : 0 : on < v * .25 ? h.time + dt : Math.max(0, h.time - dt); if (!slip && h.time > 1) h.time = 2.2; } return;
  }
  if (h.st !== 'open') return;
  /* the light of the gate: it runs out over the field, and the dead it passes lie down one after the other */
  if (h.out >= SOUL.open && h.wave < SOUL.out) {
    if (!h.wave) { S.emit('dawn', h.gx, h.gz, { r: SOUL.out }); /* what she brings you is never less than one level */ const lack = S.p.need - S.p.xp - S.souls.reduce((a, o) => a + o.xp, 0); for (let i = 0; i < 9; i++) S.souls.push({ x: h.gx + Math.sin(i * 2.4) * (8 + i * 3), z: h.gz + 14 + Math.cos(i * 2.4) * (5 + i * 2), v: 0, xp: Math.max(1, lack / 9 + .01), t: 0 }); }
    h.wave = Math.min(SOUL.out, h.wave + SOUL.wave * dt);
    for (const e of [...S.en]) { if (e.dead >= 0 || e.gate || e.f.id === 'boss' || e.f.id === 'hearse') continue; const q = Math.hypot(e.x - h.gx, e.z - h.gz); /* whoever walks towards it would slip through between two steps of it, so it remembers whom it has touched */ if (q >= h.wave || h.lain.has(e.id)) continue; h.lain.add(e.id); if (e.elite || GREAT.has(e.f.id)) S.hurtFoe(e, e.max * SOUL.bite / S.power(), 'dawn', { crit: false, stag: 9 }); else { e.ward = 0; S.hurtFoe(e, e.max * 9, 'dawn', { crit: false }); } }
  }
  if (h.wave && h.out < SOUL.open + 2) for (const s of S.souls) s.v = Math.max(s.v, 50);
}
