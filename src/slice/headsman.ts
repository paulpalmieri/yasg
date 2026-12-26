// The Executioner on the screen: one enormous blade, and everything it does is slow, dark and heavy. The rules are in src/sim/headsman.ts, the pictures in tools/bake/slice/greatblade.ts.
// It is shown before it is there: its shadow comes first and grows. Then the floor breaks (`View.weigh`, which every class shares), and it stands. A strike sends it off like an anvil that was hit with a bat.
// Iron, bone and a blood red thread. Nothing of his is red on the floor: that is where it hurts you.
import { type Ev, type Sim, RAISE, TAU } from '../sim/sim';
import { DUET } from '../sim/arms';
import type { Great } from '../sim/headsman';
import { BLADE } from '../sim/ways';
import { behindThreats } from './impact';
import type { View } from './view';
import type { Put } from './miracles';
import { GREATS } from './greats';
type Queue = import('./view').Queue; type RGB = [number, number, number];

const SP = .616, BONE = ['#fffaf0', '#efe4c8', '#cfc2a6', '#8d8274'], RED = ['#ec4540', '#bb1e2e', '#841322', '#4f0b17'], IRON = ['#fffaf0', '#a79e9f', '#534d5c', '#262230'];
const PALE: RGB = [1.4, 1.26, 1], BLOOD: RGB = [1.6, .34, .3], DUST: RGB = [.86, .8, .7], NIGHT: RGB = [.02, .015, .03], SMEAR: RGB = [.72, .64, .58], /** What it glows with: iron that has just been struck. */ EMBERS: RGB = [1.25, .62, .46];
/** How fast it comes down, in pixels a second, and from how high it is seen. */ const DROP = 1750, SKY = 300;
/** How high it flies, how far its ring is from where it turns, and how high it is, for one of size 1. */ const HIGH = 17, HAFT = 68, TOP = 111;
/** What comes off, and how high the neck is over the feet. A giant has only its sack. */
const HEAD: Record<string, string> = { skel: 'skull', archer: 'skull', wraith: 'hood', priest: 'skull', brute: 'skull', pall: 'skull', thur: 'beak' };
const NECK: Record<string, number> = { skel: 27, archer: 27, wraith: 26, priest: 30, brute: 40, pall: 34, thur: 36, hearse: 36, ringer: 62 };

/** What one blade looks like, from its call until it is gone. */
interface Shown {
  /** Which way round it hangs in the air. */ a: number; /** The last few places it was in, newest first: across, down, turn, time. */ was: number[][];
  /** Which way it leans in the ground: 0 right, 1 left. */ side: number; /** Since it stood up, and whether it came out of the air to do so. */ t: number; flew: boolean;
  /** Since it was struck, and since it was pulled free. */ hit: number; pull: number;
  /** The red cloth on its grip: across and down, from the ring to the end. */ cloth: number[]; seen: number;
  /** How much of it is there: less while you or somebody about to strike is behind it. */ thin: number;
}
/** A blade that is no longer in the rules: it sinks, or it cracks and bursts. */
interface Leaving { x: number; z: number; i: number; side: number; t: number; burst: boolean; a: number }
interface Piece { n: number; x: number; z: number; h: number; vx: number; vz: number; vh: number; f: number; w: number; t: number; L: number; down: boolean }
interface Ring { x: number; z: number; r: number; t: number; T: number; k: number }
/** Ground that a blade has split. It stays while the blade does. */ interface Split { x: number; z: number; i: number; id: number; t: number; left: number }
interface Slash { x: number; z: number; a: number; k: number; t: number }

export class Axeman {
  private v: View;
  private shown = new Map<number, Shown>(); private leaving: Leaving[] = []; private pieces: Piece[] = []; private rings: Ring[] = []; private splits: Split[] = [];
  /** The pale stroke in the air over a blade that has just come down. */ private strokes: { x: number; z: number; t: number; k: number }[] = [];
  /** Where steel has just met a blade. */ private slashes: Slash[] = [];
  /** Seconds between two pictures. */ private lapse = 0; private drawn = 0; private count = { n: 0, t: 0 }; private cuts = 0; private tick = 0; /** The last Judgment `land` was told of. */ private last = { x: 0, z: 0, t: -9 };
  constructor(v: View) { this.v = v; }
  reset() { this.shown.clear(); this.leaving = []; this.pieces = []; this.rings = []; this.splits = []; this.strokes = []; this.slashes = []; this.count = { n: 0, t: 0 }; this.last.t = -9; }
  /** The pictures may be older than the code while both are worked on. */ private get ready() { return !!this.v.a.fx.gb_spin_1; }

  // ---------------------------------------------------------------- what happens
  /** Which of the three pictures fits a blade of this size. */
  private size(k: number) { return k < .85 ? 0 : k < 1.3 ? 1 : 2; }
  private look(id: number, a = 0): Shown { let q = this.shown.get(id); if (!q) this.shown.set(id, q = { a, was: [], side: id % 2, t: 0, flew: false, hit: 9, pull: 9, cloth: [], seen: this.tick, thin: 1 }); return q; }
  /** Stone thrown out of a place, `a`-ward if it goes one way. */
  private chips(x: number, z: number, n: number, v: number, a = 0, wide = Math.PI) {
    for (let i = 0; i < n && this.v.gibs.length < 260; i++) { const q = a + (Math.random() * 2 - 1) * wide, s = v * (.5 + Math.random() * .7); this.v.gibs.push({ c: i % 3 ? 'b_grit' : 'b_chip', x: x + Math.sin(q) * 14, z: z + Math.cos(q) * 10, h: 3, vx: Math.sin(q) * s, vz: Math.cos(q) * s, vh: 130 + Math.random() * 130, t: 0, L: .7 + Math.random() * .6, f: i, w: 13, down: false, tint: [1.08, 1.03, .98], trail: null, k: 0 }); }
  }
  /** The six pieces it breaks into. */
  private shards(x: number, z: number, h: number, v: number, a: number, wide: number) {
    for (let n = 0; n < 6 && this.pieces.length < 48; n++) { const q = a + (Math.random() * 2 - 1) * wide, s = v * (.45 + Math.random() * .8); this.pieces.push({ n, x: x + (n % 2 ? 9 : -9), z: z + 1, h: h + [6, 14, 28, 34, 52, 70][n], vx: Math.sin(q) * s, vz: Math.cos(q) * s, vh: 70 + Math.random() * 130, f: Math.random() * 6, w: (Math.random() < .5 ? -1 : 1) * (7 + Math.random() * 8), t: 0, L: 1.1 + Math.random() * .5, down: false }); }
  }
  /** A Judgment has met the floor. Those of Rolling Thunder have no blade of their own, so this is all there is of them. */
  land(x: number, z: number, r: number, paid: boolean) { const v = this.v, first = v.t - this.last.t > .02; if (paid) v.blast(x, z, r, 'martyr', 'g'); this.last = { x, z, t: v.t }; v.weigh(x, z, r, { hue: 'iron', heavy: first ? 1.4 : .6, far: first ? 0 : .5 }); this.strokes.push({ x, z, t: 0, k: .7 }); }
  private lands(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e, i = this.size(e.size), small = e.of === 'reap', q = this.look(e.id); q.t = 0; q.flew = false; q.side = e.bx < S.p.x ? 1 : 0;
    /* a plain one has been through `land` in this very step. A Libram, Wrath and an execution bring only this */
    if (this.last.t !== v.t || this.last.x !== x || this.last.z !== z) v.weigh(x, z, e.r, { hue: 'iron', heavy: small ? .5 : e.of === 'day' ? 1 : 1.4, far: small ? .75 : e.of === 'day' ? .35 : 0 });
    this.splits.push({ x: e.bx, z: e.bz, i, id: e.id, t: 0, left: 1.2 }); this.strokes.push({ x: e.bx, z: e.bz, t: 0, k: e.size }); this.rings.push({ x, z, r: e.r * 1.12, t: 0, T: small ? .2 : .3, k: small ? .5 : 1 }); if (small) return;
    /* a red breath under the white one, and iron ringing off the stone */
    v.light(e.bx, e.bz + 6, 14, 120 + e.r * 1.2, BLOOD, 1.1, .75); v.spray(e.bx, e.bz + 4, 5, 0, 3.1, 16, 250, IRON); v.spray(e.bx, e.bz + 4, 8, 0, 3.1, 7, 190, RED);
  }
  /** A strike has found the blade: everything stops, the blow leaves along its way, and the ground it stood in goes with it. */
  private batted(e: Ev) {
    const v = this.v, { x, z } = e, q = this.look(e.id, e.a), s = Math.sin(e.a), c = Math.cos(e.a), full = e.full ? 1.5 : e.light ? .55 : 1; q.hit = 0; q.a = e.a + Math.PI; q.was = [];
    v.bite((e.light ? .03 : .065) + (e.full ? .03 : 0)); v.shove(e.a, 7 * full); v.kick(3.5 * full); v.light(x, z, 24, 150 * Math.sqrt(full), PALE, 1.7, .16); v.light(x + s * 40, z + c * 40, 16, 120, EMBERS, .7 * full, .3);
    v.spray(x - s * 6, z - c * 6, 30, e.a, .42, Math.round(20 * full), 380, BONE); v.spray(x, z, 26, e.a, .9, Math.round(9 * full), 230, RED); this.chips(x, z, Math.round(7 * full), 150, e.a, .8);
    this.slashes.push({ x, z, a: e.a, k: full, t: 0 }); this.rings.push({ x, z, r: 40 * full, t: 0, T: .2, k: 1 }); for (let i = 0; i < 4; i++) v.add('puff', x + s * i * 11 + (Math.random() - .5) * 12, z + c * i * 9 + 1, 3);
  }
  private stood(e: Ev) {
    const v = this.v, { x, z } = e, q = this.look(e.id); q.t = 0; q.flew = true; q.side = Math.sin(q.a) >= 0 ? 0 : 1; this.splits.push({ x, z, i: this.size(e.size), id: e.id, t: 0, left: 1.2 });
    v.kick(3); v.quake(x, z, 2.5, 90); v.light(x, z, 14, 95, PALE, .8, .18); this.chips(x, z, 5, 90, e.a, 1.2); v.spray(x, z, 5, e.a, .9, 8, 170, IRON); for (const g of [-1, 1]) v.add('puff', x + g * 13, z + 2); this.rings.push({ x, z, r: 34, t: 0, T: .22, k: .7 });
  }
  private gone(e: Ev) {
    const v = this.v, { x, z } = e, q = this.shown.get(e.id); this.shown.delete(e.id); if (!e.broke && (e.st === 'fly' || e.st === 'ring')) { this.shards(x, z, 6, 110, e.a, 1.4); return; }
    this.leaving.push({ x, z, i: this.size(e.size), side: q?.side ?? 0, t: 0, burst: e.broke, a: e.a }); if (!e.broke) for (const g of [-1, 1]) v.add('puff', x + g * 12, z + 3);
  }
  private beheaded(e: Ev, S: Sim) {
    const v = this.v, { x, z } = e, h = NECK[e.id] ?? 27, c = HEAD[e.id], a = Math.random() * TAU; this.count = { n: e.n, t: v.t }; if (this.cuts++ < 7) { v.spray(x, z, h, a, 1.2, 9, 190, RED); v.spray(x, z, h, 0, 3.1, 3, 90, BONE); }
    /* a head that flies at somebody is drawn with the rules */ if (!c || !v.parts || S.axe.heads.some(q => q.x0 === x && q.z0 === z)) return;
    v.gibs.push({ c: 'b_' + c, x, z, h: h + 6, vx: Math.sin(a) * 30, vz: Math.cos(a) * 30, vh: 230 + Math.random() * 80, t: 0, L: 2.6, f: Math.random() * 8, w: (Math.random() < .5 ? -1 : 1) * (11 + Math.random() * 7), down: false, tint: [1.2, 1.12, 1.04], trail: RED.slice(0, 3), k: 0 });
  }
  event(e: Ev, S: Sim) {
    if (!S.axe.on) return; const v = this.v, { x, z } = e;
    switch (e.k) {
      case 'blade': this.lands(e, S); break;
      case 'bladequake': v.add('dustring', x, z, 0, 0, 'g'); this.rings.push({ x, z, r: e.r, t: -.04, T: .34, k: 1 }); for (let i = 0, n = Math.min(14, Math.round(e.r / 11)); i < n; i++) { const a = (i + Math.random() * .5) / n * TAU; v.add('heave', x + Math.sin(a) * e.r * .82, z + Math.cos(a) * e.r * .82, 0, i % 4 + (Math.sin(a) < 0 ? 4 : 0)); v.fx[v.fx.length - 1].t = -.07 - Math.random() * .03; } break;
      case 'bladefly': this.batted(e); break;
      case 'bladeturn': v.light(x, z, 18, 80, PALE, .6, .16); v.spray(x, z, HIGH, Math.random() * TAU, 3.1, 5, 120, BONE); break;
      case 'bladering': v.light(x, z, 18, 130, BLOOD, 1, .3); v.kick(2.5); break;
      case 'bladestand': this.stood(e); break;
      case 'bladegone': this.gone(e); break;
      case 'headoff': this.beheaded(e, S); break;
      case 'thud': v.add('spark', x, z + 2, 26, 0, 't'); v.spray(x, z, 26, Math.random() * TAU, 3, 6, 140, BONE); break;
      case 'follow': v.burst(x, z, 26, 10, BONE, 60, -30, .45); v.light(x, z, 26, 80, PALE, .8, .25); break;
      case 'pull': this.look(e.id).pull = 0; v.light(x, z, 34, 120, BLOOD, 1.2, .3); v.spray(x, z, 40, e.a, .5, 12, 230, RED); v.spray(x, z, 40, e.a, .3, 6, 260, BONE); v.bite(.03); v.shove(e.a, 2.5); break;
      case 'hunger': v.burst(x, z, 24, Math.min(12, 3 + e.n), RED, 50, -60, .5); break;
      case 'reckoning': v.light(x, z, 40, 260, BLOOD, 1.3, .7); break;
    }
  }

  // ---------------------------------------------------------------- time
  step(dt: number, S: Sim) {
    const v = this.v, H = S.axe; this.cuts = 0; if (!H.on) return; this.tick++;
    const old = <T extends { t: number }>(L: T[], T: (q: T) => number) => { for (const q of L) q.t += dt; return L.filter(q => q.t < T(q)); };
    this.rings = old(this.rings, q => q.T); this.strokes = old(this.strokes, () => .16); this.slashes = old(this.slashes, () => .15);
    for (const s of this.splits) { s.t += dt; s.left = H.blades.some(b => b.id === s.id && b.st !== 'fly' && b.st !== 'ring' && Math.hypot(b.x - s.x, b.z - s.z) < 2) ? 1.2 : s.left - dt; } this.splits = this.splits.filter(s => s.left > 0).slice(-14);
    for (const l of this.leaving) { const was = l.t; l.t += dt; if (!l.burst || was >= .1 || l.t < .1) continue; this.shards(l.x, l.z, 0, 150, l.a, 1.5); this.chips(l.x, l.z, 5, 120, l.a, 1.4); v.spray(l.x, l.z, 40, l.a, 1.6, 16, 260, IRON); v.spray(l.x, l.z, 36, l.a, 1.4, 10, 210, RED); v.light(l.x, l.z, 34, 170, BLOOD, 1.5, .3); v.kick(4); v.bite(.03); } this.leaving = this.leaving.filter(l => l.t < (l.burst ? .1 : .55));
    for (const g of this.pieces) { g.t += dt; if (g.down) continue; g.x += g.vx * dt; g.z += g.vz * dt; g.h += g.vh * dt; g.vh -= 520 * dt; g.f += g.w * dt; if (g.h > 0) continue; g.h = 0; if (g.vh < -90) { g.vh *= -.28; g.vx *= .45; g.vz *= .45; g.w *= .4; if (g.n % 2) v.add('puff', g.x, g.z + 1); } else g.down = true; } this.pieces = this.pieces.filter(g => g.t < g.L);
    for (const b of H.blades) this.move(b, this.look(b.id, b.a), dt); for (const [id, q] of this.shown) if (q.seen < this.tick) this.shown.delete(id);
    const c = this.count; if (c.n && v.t - c.t > .22) { if (c.n >= 4) v.pop(S.p.x, S.p.z, `${c.n} HEADS`, '#efe4c8'); c.n = 0; }
  }
  /** Its turning and its cloth. It turns fast when it leaves and is slow where it stops, like anything that weighs so much. */
  private move(b: Great, q: Shown, dt: number) {
    q.seen = this.tick; q.t += dt; q.hit += dt; q.pull += dt; const k = GREATS[this.size(b.k)].size, up = b.st === 'fly' || b.st === 'ring';
    if (up) {
      const l = q.was[0], v = l && dt > 0 ? Math.hypot(b.x - l[0], b.z - l[1]) / dt : 380, to = b.turn + Math.PI;
      /* round you its ring points at you, as if you held it on a chain */ if (b.st === 'ring') q.a += Math.atan2(Math.sin(to - q.a), Math.cos(to - q.a)) * (1 - Math.exp(-dt * 16)); else q.a += Math.min(19, 5 + v * .034) * dt;
      q.was.unshift([b.x, b.z, q.a, this.v.t]); if (q.was.length > 24) q.was.pop();
    } else q.was.length = 0;
    /* the cloth hangs from the ring, and is dragged when it flies */ const [ax, ay] = this.grip(b, q, k), C = q.cloth, N = 7, gap = b.k > 1.3 ? 5 : 3.6; if (C.length !== N * 2 || Math.hypot(C[0] - ax, C[1] - ay) > 160) { C.length = 0; for (let i = 0; i < N; i++) C.push(ax, ay + i * gap); } C[0] = ax; C[1] = ay;
    const drop = (up ? 26 : 90) * dt, wind = (Math.sin(this.v.t * 2.1 + b.id) * 9 + 7) * dt; for (let i = 1; i < N; i++) { const dx = C[i * 2] + wind * i * .5 - C[i * 2 - 2], dy = C[i * 2 + 1] + drop - C[i * 2 - 1], d = Math.hypot(dx, dy) || 1; C[i * 2] = C[i * 2 - 2] + dx / d * gap; C[i * 2 + 1] = C[i * 2 - 1] + dy / d * gap; }
  }
  /** Where its ring is, in the picture: across, and down from the horizon of the floor. */
  private grip(b: Great, q: Shown, k: number): [number, number] {
    if (b.st === 'fly' || b.st === 'ring') return [b.x + Math.sin(q.a) * HAFT * k, b.z * SP + Math.cos(q.a) * HAFT * k * .58 - HIGH]; const lean = q.side ? -.15 : .15, up = (TOP - 13) * 1.12 * k; return [b.x + Math.sin(lean) * up, b.z * SP - Math.cos(lean) * up * .81];
  }

  // ---------------------------------------------------------------- pictures
  lamps(S: Sim, put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) { let n = 0; for (const b of S.axe.blades) if (n < 4 && b.of !== 'reap' && b.st !== 'fall') { n++; put(b.x, b.z + 8, 26, b.st === 'stand' ? 66 : 100, EMBERS, b.st === 'stand' ? .34 : .6); } }
  /** Seconds a blade has been announced when it lands. */ private notice(S: Sim, own: boolean) { return own ? BLADE.hit + (S.axe.has('h_great') ? BLADE.great.late : 0) : .3; }
  /** Where it will fall, how far fear of it reaches, and rings that run out over the floor: bone, never red. */
  ground(S: Sim, put: Put) {
    const H = S.axe; if (!H.on) return;
    for (const c of H.coming) { const near = 1 - Math.min(1, c.left / this.notice(S, c.own)), r = S.castR * (this.size(c.k) || c.own ? 1 : BLADE.reap.size); put(c.x, c.z, 0, 3, r * (1.3 - .3 * near), 0, 1 + near, 0, DUST, .25 + .55 * near); }
    /* the way your next blow would send it */
    const p = S.p, third = p.act === 'move' && (p.stat || H.next || p.combo % 3 === 2 || S.arm !== 'g_sword'), a = Math.atan2(this.v.aim[0] - p.x, this.v.aim[1] - p.z); if (third) for (const b of H.blades) if (H.finds(b, a)) put(b.x + Math.sin(a) * 22, b.z + Math.cos(a) * 22, a, 10, 0, H.far * (S.arm === 'g_hush' && p.load >= RAISE.full ? DUET.headsman.g_hush.far : 1) - 22, 1.2, 0, DUST, .4);
    if (H.v('h_dread') || H.v('h_shade')) for (const b of H.blades) if (b.st === 'stand') put(b.x, b.z, 0, 3, H.near * Math.min(1, .4 + b.t * 3), 0, .8, 0, DUST, .2);
    for (const r of this.rings) if (r.t > 0) { const k = r.t / r.T, e = 1 - (1 - k) ** 3; put(r.x, r.z, 0, 3, r.r * (.35 + .65 * e), 0, 2.6 * (1 - k) + .5, 0, DUST, r.k * (1 - k * k)); }
  }
  draw(S: Sim, q: Queue, heroLayer = S.p.z) {
    const v = this.v, F = v.a.fx, H = S.axe; if (!H.on || !this.ready) return; this.lapse = Math.max(0, Math.min(.1, v.t - this.drawn)); this.drawn = v.t; const own = v.hushed(q, 0, .45);
    /** Behind you and behind whoever is about to strike, and never in front of a shot. */
    const layer = (id: number, x: number, z: number, h = 0) => { const f = v.a.frames[id]; return behindThreats(S, z, x - f[4] + f[2] / 2, z * SP - h - f[5] + f[3], f[2], f[3], heroLayer); };
    /* the split ground: the far stones behind the blade, the near ones before it */
    for (const s of this.splits) { const [far, front] = F['gb_split_' + s.i].f[0], X = v.sx(s.x), Y = v.sy(s.z), a = Math.min(1, s.left / .4); q.push([s.z - 26, () => v.spr(far, X, Y, 0, Y, a, 3)]); q.push([layer(front, s.x, s.z + 5), () => v.spr(front, X, Y, 0, Y, a, 3)]); }
    /* on its way down: the shadow first, and at the end the blade, faster than you can look */
    for (const c of H.coming) {
      const i = this.size(c.k), k = GREATS[i].size, near = 1 - Math.min(1, c.left / this.notice(S, c.own)); this.shadow(q, c.x, c.z, 8 + 36 * k * near, .2 + .5 * near * near); const up = c.left * DROP; if (up > SKY) continue;
      const id = F['gb_fall_' + i].f[0][0], X = v.sx(c.x), Y = v.sy(c.z), y = Y - Math.round(up); q.push([c.z + 60, () => { this.trail(X, y - Math.round(60 * k), Math.round(170 * k), k, 1); v.spr(id, X, y, 0, Y, 1, 3); }]);
    }
    for (const s of this.strokes) { const X = v.sx(s.x), Y = v.sy(s.z), k = GREATS[this.size(s.k)].size, u = s.t / .16; own.push([s.z - 1, () => this.trail(X, Y - Math.round(70 * k), Math.round(150 * k * (1 - u)), k, (1 - u) * .8)]); }
    for (const b of H.blades) { const s = this.shown.get(b.id); if (!s || b.st === 'fall') continue; if (b.st === 'fly' || b.st === 'ring') this.flies(b, s, q, own, layer); else this.stands(b, s, S, own); }
    for (const l of this.leaving) this.leaves(l, own, layer);
    for (const g of this.pieces) { const L = F.gb_shard.f[g.n], id = L[((Math.floor(g.f) % 6) + 6) % 6], X = v.sx(g.x), Y = v.sy(g.z), left = g.L - g.t; own.push([g.z, () => { v.spr(id, X, Y, 0, Y, .4, 4, ...NIGHT); v.spr(id, X, Y - Math.round(g.h) - 5, 0, Y, Math.min(1, left / .25), 3); }]); }
    for (const s of this.slashes) this.flash(s, q); this.skulls(S, q);
  }
  /** Heads on their way to somebody else, on a string of blood. */
  private skulls(S: Sim, q: Queue) {
    const v = this.v; for (const h of S.axe.heads) { const k = Math.min(1, h.t / h.dur), c = v.a.chars['b_' + (HEAD[h.id] ?? 'skull')].idle, i = c.f[0][Math.floor(h.t * 26) % c.n], at = (u: number) => 27 + Math.sin(u * Math.PI) * 22, X = v.sx(h.x), Y = v.sy(h.z);
      q.push([h.z + 6, () => { for (let j = 1; j <= 5; j++) { const u = Math.max(0, k - j * .05), n = j < 3 ? 3 : 2; v.rect(v.sx(h.x0 + (h.e.x - h.x0) * u) - 1, v.sy(h.z0 + (h.e.z - h.z0) * u, at(u)) - 1, n, n, RED[Math.min(3, j >> 1)], 1 - j * .14); } v.spr(i, X, Y - Math.round(at(k)), 0, Y, 1, 0, 1.2, 1.12, 1.04); }]); }
  }
  /** Dark on the floor under something that is not there yet: whole rows, wider and darker the nearer it is. */
  private shadow(q: Queue, x: number, z: number, rx: number, a: number) {
    const v = this.v, X = v.sx(x), Y = v.sy(z); q.push([z - 60, () => { for (const [w, n] of [[1, .55], [.68, 1]]) { const ry = Math.max(2, Math.round(rx * .42 * w)); for (let j = -ry; j <= ry; j++) { const l = Math.round(rx * w * Math.sqrt(Math.max(0, 1 - (j / (ry + .5)) ** 2))); if (l > 0) v.rect(X - l, Y + j, l * 2, 1, '#050308', a * n); } } }]);
  }
  /** You, or somebody about to strike, stand behind what is drawn here. */
  private hides(S: Sim, id: number, x: number, z: number) {
    const f = this.v.a.frames[id], x0 = x - f[4], y1 = z * SP, y0 = y1 - f[5], over = (X: number, Z: number, r: number, h: number) => Z < z - 2 && X + r > x0 + 6 && X - r < x0 + f[2] - 6 && Z * SP > y0 + 8 && Z * SP - h < y1;
    return over(S.p.x, S.p.z, 8, 36) || S.en.some(e => e.dead < 0 && (e.st === 'wind' || e.st === 'act') && over(e.x, e.z, e.f.r, 30));
  }
  /** It sinks into the floor, or it stands white with cracks for a moment before it bursts. */
  private leaves(l: Leaving, q: Queue, layer: (id: number, x: number, z: number) => number) {
    const v = this.v, F = v.a.fx, plain = F['gb_stand_' + l.i].f[0][l.side], X = v.sx(l.x), Y = v.sy(l.z);
    if (l.burst) { const id = l.i === 1 ? F.gb_crack.f[0][l.side] : plain, j = Math.floor(l.t * 40) % 2 ? 1 : -1; q.push([layer(id, l.x, l.z), () => { v.spr(id, X + j, Y, 0, Y, 1, 3); if (l.t < .035) v.spr(id, X + j, Y, 0, Y, .85, 4, 1.2, 1.1, .95); }]); return; }
    const f = v.a.frames[plain], d = Math.round((l.t / .55) ** 2 * f[3]), h = f[3] - d; if (h > 0) q.push([layer(plain, l.x, l.z), () => v.R.push(X - f[4], Y - f[5] + d, f[2], h, f[0], f[1], 1, 1, 1, 1, 3, 0, Y, 0)]);
  }
  /** The way it came down, still pale in the air: broad strokes that end at the same height. */
  private trail(X: number, y: number, h: number, k: number, a: number) { const v = this.v; if (h < 4) return; for (const [x, w, l, c] of [[-20, 9, .6, 2], [-19, 4, .9, 0], [-9, 16, .5, 3], [8, 10, .75, 3], [17, 3, 1, 1], [-27, 2, .7, 1], [25, 2, .45, 2]]) { const t = Math.round(h * l); v.rect(X + Math.round(x * k), y - t, Math.max(1, Math.round(w * k)), t, BONE[c], a * (c === 3 ? .55 : .9)); } }
  /** Steel on iron: a long cut the way it goes, and short ones to the sides. */
  private flash(s: Slash, q: Queue) {
    const v = this.v, u = s.t / .15, X = v.sx(s.x), Y = v.sy(s.z, 30), R = 58 * s.k, go = R * (.4 + u);
    const ray = (a: number, l0: number, l1: number, w: number, c: string) => { const ex = Math.sin(a), ey = Math.cos(a) * SP, n = Math.ceil(l1 - l0); for (let i = 0; i < n; i += 2) { const W = Math.max(1, Math.round(w * (1 - i / n) * (1 - u))); v.rect(X + ex * (l0 + i) - (W >> 1), Y + ey * (l0 + i) - (W >> 1), W + 1, W, c); } };
    q.push([s.z + 30, () => {
      ray(s.a, u * R * .8, go + 8, 8, BONE[1]); ray(s.a, u * R * .8, go, 5, BONE[0]); if (u < .4) v.rect(X - 6, Y - 6, 12, 12, BONE[0]);
      for (const o of [-1, 1]) { ray(s.a + o * .55, u * R * .5, go * .72, 4, BONE[1]); ray(s.a + o * 1.25, u * R * .4, go * .5, 3, RED[0]); ray(s.a + Math.PI + o * .5, u * R * .3, go * .4, 3, BONE[2]); }
    }]);
  }
  private cloth(q: Shown, big: boolean) {
    const v = this.v, C = q.cloth, w = big ? 4 : 3; for (let i = C.length / 2 - 1; i > 0; i--) { const x0 = C[i * 2 - 2], y0 = C[i * 2 - 1], x1 = C[i * 2], y1 = C[i * 2 + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2)), W = i > 4 ? w - 1 : w; for (let j = 0; j < n; j++) { const X = v.sx(x0 + (x1 - x0) * j / n), Y = v.sy((y0 + (y1 - y0) * j / n) / SP); v.rect(X - 1, Y, W, 2, RED[i > 4 ? 2 : 1]); if (i < 5) v.rect(X - 1, Y, 1, 2, RED[0]); } }
  }
  private stands(b: Great, s: Shown, S: Sim, q: Queue) {
    const v = this.v, i = this.size(b.k), L = v.a.fx['gb_stand_' + i].f[0], t = s.t, p = S.p, X0 = v.sx(b.x), Y = v.sy(b.z);
    /* out of the air it rights itself, out of the sky it bites, leans too far and settles */
    const at = s.flew ? (t < .045 ? 4 : t < .1 ? 3 : t < .17 ? 1 : t < .26 ? 2 : 0) : t < .06 ? 1 : t < .15 ? 2 : t < .21 ? 1 : 0, f = Math.min(at, L.length / 2 - 1), id = L[f * 2 + s.side], X = X0 + (t < .3 ? Math.round(Math.cos(t * 85) * 2.2 * (1 - t / .3)) : 0);
    /* its groove burns when your third strike would reach it */
    const reach = Math.hypot(b.x - p.x, b.z - p.z) < S.axe.grasp, left = BLADE.stay * S.last() - b.t, dies = b.st === 'stand' && left < 1.2 && Math.floor(left * 8) % 2 === 1, glow = v.a.fx['gb_glow_' + i].f[0][s.side], lit = s.pull < .3 ? 1 : reach ? .75 + .25 * Math.sin(v.t * 9) : .3 + .15 * Math.sin(v.t * 2.4 + b.id);
    const a = s.thin += ((this.hides(S, id, b.x, b.z) ? .42 : 1) - s.thin) * Math.min(1, this.lapse * 12);
    q.push([b.z, () => { if (f === 0) this.cloth(s, i === 2); if (t < .05 || s.pull < .06) v.line(id, X, Y, Y, PALE, a); v.spr(id, X, Y, 0, Y, a, 3); if (f === 0 && !dies) v.spr(glow, X, Y, 0, Y, lit * a, 4, 1.25, .2, .2); }]); v.mass(id, X, Y);
  }
  private flies(b: Great, s: Shown, q: Queue, own: Queue, layer: (id: number, x: number, z: number, h?: number) => number) {
    const v = this.v, i = Math.max(1, this.size(b.k)), L = v.a.fx['gb_spin_' + i].f[0], n = L.length, pic = (a: number) => L[((Math.round(a / TAU * n) % n) + n) % n], id = pic(s.a), X = v.sx(b.x), Y = v.sy(b.z), /* it goes over the heads of a crowd, but not over yours, and not over a blow that is coming */ z = layer(id, b.x, b.z + 34, HIGH);
    /* its own shape, dark on the floor */ q.push([b.z - 70, () => v.spr(id, X, Y + 3, 0, Y, .42, 4, ...NIGHT)]);
    /* and where it was a moment ago, in the colour of its thread */
    const ghost = (ago: number, a: number) => { const w = s.was.find(r => v.t - r[3] >= ago); if (!w) return; const g = pic(w[2]), gx = v.sx(w[0]), gy = v.sy(w[1]) - HIGH; own.push([z - .2 - ago, () => v.spr(g, gx, gy, 0, Y, a, 4, ...SMEAR)]); }; ghost(.1, .1); ghost(.066, .18); ghost(.033, .3);
    q.push([z, () => { this.cloth(s, i === 2); if (s.hit < .09) v.line(id, X, Y - HIGH, Y, PALE, s.hit < .05 ? 1 : .5); v.spr(id, X, Y - HIGH, 0, Y, 1, 3); }]);
  }
}
