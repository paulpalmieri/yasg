import { behindThreats } from './impact';
// The Inquisitor on the screen. The rules are in src/sim/inquisitor.ts, his nail and hammer in tools/bake/slice/{court,hammer}.ts, and the glass is drawn on the floor by the ground shader in src/gl.ts.
// His colours are gold for what he drives into the ground and jewels for what closes over it. Nothing of his is red: red is a warning.
import { type En, type Ev, type Sim, TAU } from '../sim/sim'; import { LAW, NAIL } from '../sim/ways'; import { within, type Pane, type Spot } from '../sim/inquisitor'; import type { View } from './view'; import type { Put } from './miracles'; import { late } from './librams';
import { HAMMER, hammerPose, SPIKE, nailFrame } from './hammer';
type Queue = import('./view').Queue; type RGB = [number, number, number];
export const GOLD = ['#fffbe6', '#ffe08a', '#eab040', '#a8641c', '#5a3410'], GLASS = ['#ffffff', '#8fb0ff', '#ffd77a', '#e58ac0', '#7fd6e0'], SUN: RGB = [1.75, 1.3, .6], /** What Swift Justice makes of the light on the blade. */ QUICK: RGB = [1.55, 1.02, .42], THREAD: RGB = [1, .8, .38], ARC = ['#ffffff', '#c9dcff', '#7f9cf0', '#3f4fb0'], BOLT: RGB = [.75, .95, 1.8];
/** What the light of the window makes of whoever stands under it: sapphire, gold, rose, teal. */ const STAIN: RGB[] = [[.36, .56, 1.45], [1.35, .9, .32], [1.1, .38, .74], [.28, 1.05, 1]], SOAK = .36;
const LINKS = ['#10121a', '#5b6473', '#b9c2cf']; /** Seconds a nail takes to come down, and from how high. */ const DROP = NAIL.hit, HIGH = 88;
/** How bright the glass is: it fills, blazes when it strikes, then glows for as long as the window stays. */
const heat = (w: Pane) => w.t < NAIL.shut ? .25 * w.t / NAIL.shut : Math.max(0, 1 - w.since / (w.struck > 1 ? .22 : .34));
export class Glazier {
  private v: View; constructor(v: View) { this.v = v; }
  /** A nail on its way down while the hand is raised, and nails that have gone out. */ private falling: { x: number; z: number; t: number }[] = []; private out: { x: number; z: number; t: number }[] = []; private stood: { x: number; z: number }[] = [];
  /** Curtains of light over the edges of a window that has just struck. */ private walls: { p: Spot[]; t: number; k: number }[] = []; private told = { n: 0, t: -9 }; /** Pillars over the tightest triangles (Tight Court): how wide, how strong. */ private pillars: { x: number; z: number; w: number; t: number; k: number }[] = []; /** Seconds since Swift Justice set in. */ private gilt = 9; private stained = new Map<number, { c: RGB; t: number; k: number }>();
  reset() { this.falling = []; this.out = []; this.stood = []; this.walls = []; this.told = { n: 0, t: -9 }; this.pillars = []; this.stained.clear(); }
  /** Glass does not strike white like steel: everyone under the window takes the colour of the pane above them, and it drains out again. */
  stain(e: En): [RGB, number] | null { const q = this.stained.get(e.id); return q ? [q.c, q.k * (1 - q.t / SOAK) ** .8] : null; }
  /** A Judgment comes down: the nail goes into the floor like a spike into a sleeper, and the stone round it gives. */
  land(x: number, z: number, r: number, paid: boolean) { this.falling = []; if (paid) this.v.blast(x, z, r, 'martyr', 'g'); this.spike(x, z, 1, paid); }
  /** Three of these fall for one triangle, so it is a short, hard knock and not the whole of a Judgment (`View.weigh`): a stop, a dip of the camera, paving forced up round the shank, and chips. */
  private spike(x: number, z: number, k: number, paid = false) {
    const v = this.v, c: RGB = paid ? [1.5, .5, .6] : [1.5, 1.02, .42], n = Math.round(4 * k), turn = Math.random() * TAU;
    v.kick(1.6 + 1.8 * k, .02 * k); if (k > .5) { v.bite(.034); v.jolt(4); } v.quake(x, z, 1.5 + 2 * k, 60 + 30 * k);
    v.add('crack', x, z, 0, 0, 'g'); v.fx[v.fx.length - 1].c = c; v.light(x, z, 22, 110 + 50 * k, paid ? [1.7, .3, .34] : SUN, 1.5 * k + .3, .2); v.light(x, z, 6, 70, SUN, .5, .7);
    for (let i = 0; i < n; i++) { const a = turn + (i + Math.random() * .5) / n * TAU, q = 15 + Math.random() * 7; v.add('heave', x + Math.sin(a) * q, z + Math.cos(a) * q, 0, Math.floor(Math.random() * 4) + (Math.sin(a) < 0 ? 4 : 0)); const f = v.fx[v.fx.length - 1]; f.t = -Math.random() * .025; f.rate = .62; if (i % 2) v.add('puff', x + Math.sin(a) * 26, z + Math.cos(a) * 22, 2); }
    this.chips(x, z, Math.round(6 * k), 90, 10); v.burst(x, z, 3, Math.round(9 * k), ['#fffdf2', '#eab040', '#6f7880', '#3b4252'], 110, 280, .5); this.struck(x, z);
  }
  /** Pieces of paving, thrown up in a ring. */
  private chips(x: number, z: number, n: number, speed: number, off: number) {
    for (let i = 0; i < n && this.v.gibs.length < 260; i++) { const a = (i + Math.random()) / n * TAU, q = speed * (.6 + Math.random() * .8); this.v.gibs.push({ c: i % 3 ? 'b_grit' : 'b_chip', x: x + Math.sin(a) * off, z: z + Math.cos(a) * off * .8, h: 3, vx: Math.sin(a) * q, vz: Math.cos(a) * q, vh: 120 + Math.random() * 130, t: 0, L: .7 + Math.random() * .6, f: i, w: 14, down: false, tint: [1.08, 1.06, 1.02], trail: null, k: 0 }); }
  }
  /** Sparks off the head of a nail that has just been hit. */
  private struck(x: number, z: number) { const v = this.v; v.spray(x, z, 40, 0, 3.1, 7, 210, GOLD); v.spray(x, z, 4, 0, 3.1, 5, 170, GOLD); }
  event(e: Ev, S: Sim) {
    if (!S.law.on) return; const v = this.v, { x, z } = e; switch (e.k) {
      case 'cast': this.falling.push({ x: S.p.cx, z: S.p.cz, t: -late(S) }); break;
      case 'nail':
        this.falling = this.falling.filter(f => f.x !== x || f.z !== z);
        /* these come without a Judgment */ if (e.foot || e.slam) this.spike(x, z, e.slam ? .8 : .5); break;
      case 'close': v.light(x, z, 30, 120 + e.size, SUN, .8, .2); break;
      case 'glass': {
        const w = S.law.panes.find(q => q.id === e.id); if (!w) break; const k = e.hammer ? .36 : e.first ? .55 + e.tight * .45 : .35, court = e.first ? e.tight * S.law.v('n_tight') / 30 : 0; if (court > .12) this.pillars.push({ x: w.x, z: w.z + 4, w: 10 + Math.min(34, e.size * .5), t: 0, k: court }); this.walls.push({ p: w.p, t: 0, k }); for (const f of S.en) if (f.dead < 0 && f.st !== 'rise' && within(w.p, f.x, f.z, f.f.r + NAIL.near)) this.stained.set(f.id, { c: STAIN[Math.floor((Math.atan2(f.x - w.x, f.z - w.z) / TAU + 1) * 6 + w.id) % 4], t: 0, k: e.first ? 1 : .6 }); v.light(x, z, 34, 130 + e.size * 1.5, SUN, .55 + k * .5, e.first ? .4 : .22); if (!e.first || e.hammer) break;
        v.kick(2 + e.tight * 4 + court * 2, .03 + e.tight * .02 + Math.min(.02, e.n * .004), e.n ? 1 : 0); v.jolt(3 + e.tight * 4 + court * 2); v.quake(x, z, 3 + e.tight * 2, e.size * 1.6 + 40);
        /* the floor breaks along the three edges: a stone is levered up here and there, and coloured glass flies */
        for (let i = 0; i < 3; i++) {
          const a = w.p[i], b = w.p[(i + 1) % 3], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = 3 + Math.round(e.tight * 4), out = (a[0] + dx / 2 - w.x) * dz - (a[1] + dz / 2 - w.z) * dx > 0 ? 1 : -1;
          for (let j = 0; j < n; j++) { const u = (j + Math.random()) / n; v.spray(a[0] + dx * u, a[1] + dz * u, 4, Math.random() * TAU, 1, 1, 120, [GLASS[(i + j) % 5], GLASS[(i + j) % 5], GOLD[3]]); }
          for (let j = 0, m = Math.min(4, Math.round(l / 34)); j < m; j++) { const u = (j + .5 + (Math.random() - .5) * .4) / m, X = a[0] + dx * u + dz / l * out * 5, Z = a[1] + dz * u - dx / l * out * 5; v.add('heave', X, Z, 0, Math.floor(Math.random() * 4) + (dz * out < 0 ? 4 : 0)); const f = v.fx[v.fx.length - 1]; f.t = -Math.random() * .05; f.rate = .6; v.add('puff', X + dz / l * out * 8, Z - dx / l * out * 8, 2); }
        }
        if (e.n >= 6) { v.pop(x, z, `${e.n} JUDGED`, '#ffe08a'); } break;
      }
      case 'arc': { /* out of the head of the nail, and into whoever got away */
        for (let i = 0; i < 2; i++) v.zaps.push({ x0: e.x0, z0: e.z0, h0: 38, x1: x, z1: z, h1: 15, t: -.02 * i, s: Math.random() * 99 });
        v.light(e.x0, e.z0, 38, 70, BOLT, .8, .14); v.light(x, z, 18, 100, BOLT, 1.1, .18); v.burst(x, z, 16, 6, ARC, 90, 160, .3); v.spray(e.x0, e.z0, 38, Math.atan2(x - e.x0, z - e.z0), .5, 3, 150, ARC); break;
      }
      case 'swift': { this.gilt = 0; const p = S.p; v.light(p.x, p.z, 26, 90, SUN, .9, .25); for (let i = 0; i < 6; i++) v.bits.push({ x: p.x + (i - 2.5) * 4, z: p.z, h: 4 + i % 3 * 5, vx: 0, vz: 0, vh: 90 + i % 2 * 40, l: 0, L: .26, c: GOLD, s: 1, g: 0, b: false, t: .05 }); break; }
      case 'footwork': v.burst(x, z, 3, 8, GOLD, 90, 60, .3); v.light(x, z, 10, 80, SUN, .9, .2); break;
      case 'called': v.light(x, z, 40, 120, SUN, 1.1, .4); this.struck(x, z); break;
      case 'shut': v.burst(S.p.x, S.p.z, 30, 9, GOLD, 60, -20, .45); v.light(S.p.x, S.p.z, 30, 90, SUN, .8, .25); break;
      case 'asylum': v.burst(x, z, 8, 14, GOLD, 60, -60, .6); v.light(x, z, 24, 130, SUN, 1, .4); break;
      case 'gavel': { // The verdict. Everything stands still for the instant iron meets earth, and the floor breaks as wide as the blow is.
        const great = S.law.has('n_hammer') ? .2 : 0; if (!e.landed) { v.weigh(x, z, e.r * .8, { hue: 'gold', heavy: .6, n: 0 }); break; }
        v.weigh(x, z, e.r, { hue: 'gold', heavy: 1.15 + great + S.law.v('n_heavy') / 300 }); v.bite(.067);
        for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + .14; v.spray(x + 24 * Math.cos(a), z + 20 * Math.sin(a), 5, a, .36, 3, 188, [GLASS[i % 4 + 1], GOLD[1], GOLD[3]]); }
        v.light(x, z, 20, e.r * 5, SUN, 1.5, .3); break;
      }
      case 'aftershock': { // It comes up from below: slabs in two rings, the inner one first.
        v.weigh(x, z, e.r, { hue: 'gold', heavy: .72, far: .2 });
        for (let i = 0, n = v.busy > .5 ? 3 : 5; i < n; i++) { const a = (i + Math.random() * .6) / n * TAU; v.add('heave', x + Math.sin(a) * e.r * .5, z + Math.cos(a) * e.r * .5, 0, Math.floor(Math.random() * 4) + (Math.sin(a) < 0 ? 4 : 0)); const f = v.fx[v.fx.length - 1]; f.rate = .7; v.spray(x + Math.sin(a) * e.r * .75, z + Math.cos(a) * e.r * .75, 3, a, .3, 3, 150, GOLD); } break;
      }
    }
  }
  step(dt: number, S: Sim) {
    if (!S.law.on) return; for (const f of this.falling) f.t += dt; this.falling = this.falling.filter(f => f.t < .2); for (const o of this.out) o.t += dt; this.out = this.out.filter(o => o.t < .24); for (const w of this.walls) w.t += dt; this.walls = this.walls.filter(w => w.t < .36); for (const q of this.pillars) q.t += dt; this.pillars = this.pillars.filter(q => q.t < .3); this.gilt += dt; for (const [id, q] of this.stained) if ((q.t += dt) >= SOAK) this.stained.delete(id);
    /* one that waited too long goes out by itself */ const now = S.law.nails, shut = S.law.panes.some(w => w.t < .05); if (!shut) for (const n of this.stood) if (!now.some(q => q.x === n.x && q.z === n.z)) this.out.push({ x: n.x, z: n.z, t: 0 }); this.stood = now.map(n => ({ x: n.x, z: n.z }));
    /* Swift Justice: the blade leaves gold, and gold runs off you while you move */
    if (S.law.swift > 0) { for (const f of this.v.fx) if (f.follow && !f.c) f.c = QUICK; const p = S.p, l = Math.hypot(p.vx, p.vz); if (Math.random() < dt * (l > 20 ? 34 : 12)) this.v.bits.push({ x: p.x + (Math.random() - .5) * 13, z: p.z, h: 4 + Math.random() * 30, vx: -p.vx * .5, vz: -p.vz * .5, vh: 14, l: 0, L: .26, c: GOLD, s: 1, g: 0, b: false, t: .05 }); }
    for (const w of S.law.panes) if (w.fire > 0 && Math.random() < dt * 14) { const i = Math.floor(Math.random() * 3), a = w.p[i], b = w.p[(i + 1) % 3], u = Math.random(); this.v.burst(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 8, 1, ['#ffe08a', '#f0762a', '#8c2416'], 20, -50, .7); }
  }
  private thread(a: { x: number; z: number }, x: number, z: number, whole: boolean, s: number, put: Put) { const dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz); if (l > 6) put(a.x, a.z, Math.atan2(dx, dz), 10, whole ? 0 : this.v.t * 24 % 11, l, whole ? 1 : .8, whole ? 1 : 0, THREAD, s); }
  ground(S: Sim, put: Put) {
    if (!S.law.on) return; for (const w of S.law.panes) { const left = w.dur - w.t, end = Math.min(.5, w.dur * .55), fall = w.struck ? Math.max(0, 1 - left / end) : 0, k = Math.min(1, w.t / NAIL.shut); put(w.p[0][0], w.p[0][1], w.p[1][0], 9, w.p[1][1], w.p[2][0], w.p[2][1], k, [heat(w), fall, w.id % 7], w.dur > 2 && w.since > .3 ? .72 : 1); }
    const N = S.law.nails;
    /* the nail that is already the first of the next triangle (No Escape) */ for (const n of N) if (n.kept) { const k = (this.v.t * .8) % 1; put(n.x, n.z, 0, 3, 15, 0, 1.6, 0, THREAD, .8); put(n.x, n.z, 0, 3, 15 + 16 * k, 0, 1, 0, THREAD, .6 * (1 - k)); }
    /* where the ground is about to break (Aftershock) */ for (const q of S.law.shocks) { const k = q.t / LAW.after.late; put(q.x, q.z, 0, 3, q.r * (.62 + .38 * Math.min(1, k * 1.6)), 0, 1 + 1.4 * k, 0, THREAD, .25 + .6 * k * k); }
    if (N.length === 2) this.thread(N[0], N[1].x, N[1].z, true, .85, put); for (const m of S.law.mauls) if (!m.down) { const k = m.t / LAW.hammer.late; put(m.x, m.z, 0, 3, m.r * (1.5 - .5 * k), 0, 1 + k, 0, THREAD, .3 + .7 * k); }
    if (S.law.safe > 0 && S.p.act !== 'dead') put(S.p.x, S.p.z, 0, 3, 15, 0, 1, 0, THREAD, Math.min(1, S.law.safe * 1.5));
  }
  /** Where the next nail would stand, and what it would close. */
  plan(S: Sim, x: number, z: number, put: Put) { const N = S.law.nails; for (const n of N) this.thread(n, x, z, false, N.length === 2 ? .75 : .4, put);
    if (N.length !== 2) return;
    const points: Spot[] = [[N[0].x,N[0].z],[N[1].x,N[1].z],[x,z]];
    let ready = S.law.has('n_hammer'), caught = 0;
    if (!ready) for (const e of S.en) {
      if (e.dead < 0 && e.st !== 'rise' && within(points,e.x,e.z,e.f.r+NAIL.near) && ++caught >= LAW.hammer.foes) {
        ready=true; break;
      }
    }
    if (ready) put((N[0].x+N[1].x+x)/3,(N[0].z+N[1].z+z)/3,0,3,S.law.maulR,0,1.3,0,THREAD,.85);
  }
  /** The sign on whoever has confessed: a small seal of gold over the heart. */
  brand(e: En, S: Sim, x: number, y: number, foot: number) { if (!(e.guilt && e.guilt > S.t) || e.dead >= 0) return; const v = this.v, big = e.f.id === 'brute' || e.f.id === 'boss' ? 1 : 0, r = 2 + big, l = e.guilt - S.t, c = l < .6 && Math.floor(l * 14) % 2 ? GOLD[3] : GOLD[1]; void foot; v.rect(x - 1, y - r - 1, 3 + big, r * 2 + 5, '#120a0c'); v.rect(x - r - 1, y - 1, r * 2 + 3, 3 + big, '#120a0c'); v.rect(x, y - r, 1 + big, r * 2 + 3, c); v.rect(x - r, y, r * 2 + 1, 1 + big, c); }
  private nail(x: number, z: number, f: number, up: number, q: Queue, l = 1) { const v = this.v, i = v.a.fx.nail.f[0][f], X = v.sx(x), Y = v.sy(z); q.push([z, () => v.spr(i, X, Y - Math.round(up), 0, Y, 1, 3, l, l, l)]); }
  /** Shackled to the floor for the next triangle (No Escape): an iron collar round the shank, and a chain to a peg on either side. */
  private bound(x: number, z: number, q: Queue) {
    const v = this.v, X = v.sx(x), Y = v.sy(z), [dark, mid, lit] = LINKS;
    q.push([z + .1, () => {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) { const px = X + s * (8 + i * 3), py = Y - 15 + i * 4; v.rect(px - 2, py - 1, 4, 5, dark); v.rect(px - 1, py, 2, 3, i % 2 ? mid : lit); }
        v.rect(X + s * 20 - 2, Y - 1, 5, 5, dark); v.rect(X + s * 20 - 1, Y, 3, 2, lit);
      }
      v.rect(X - 7, Y - 20, 15, 7, dark); v.rect(X - 6, Y - 19, 13, 5, mid); v.rect(X - 6, Y - 19, 13, 1, lit); v.rect(X, Y - 17, 1, 2, dark);
    }]);
  }
  draw(S: Sim, q: Queue) {
    const v = this.v, F = v.a.fx, L = S.law; if (!L.on) return;
    for (const f of this.falling) if (f.t>=0 && f.t<DROP) {
      this.nail(f.x, f.z, SPIKE.air, HIGH*(1-(f.t/DROP)**2), q);
    }
    for (const n of L.nails) {
      /* it flickers before it goes */ const left = L.waits - n.t, dim = left < 1.2 && Math.floor(left * 9) % 2 ? .62 : 1;
      this.nail(n.x, n.z, n.kept ? nailFrame(n.t + .4, n.x) : nailFrame(n.t, n.x), 0, q, dim); if (n.kept) this.bound(n.x, n.z, q);
    }
    for (const o of this.out) this.nail(o.x,o.z,SPIKE.sink+Math.min(5,Math.floor(o.t*25)),0,q);
    for (const w of L.panes) {
      // Only the last nail is still moving. The first pair stay seated until the glass breaks.
      const hammer=L.mauls.find(m => m.corners === w.p);
      const sink=hammer ? hammer.t-LAW.hammer.late : w.t-NAIL.shut-.16;
      if(sink<.21) w.p.forEach(([x,z],i)=>{
        /* the one that is kept stands on */ if (L.nails.some(n => n.kept && n.x === x && n.z === z)) return;
        const f=sink>=0 ? SPIKE.sink+Math.min(5,Math.floor(sink*29)) : i===2 ? nailFrame(w.t,x) : SPIKE.seated;
        this.nail(x,z,f,0,q);
      });
      if(w.fire>0)this.pyre(w,q);
    }
    /* the tightest go up in one pillar */ for (const p of this.pillars) {
      const k = p.t / .3, X = v.sx(p.x), Y = v.sy(p.z), H = Math.round((84 + 60 * p.k) * Math.min(1, .5 + k * 5)), W = p.w * (1 - k) ** 1.4;
      q.push([behindThreats(S, p.z, p.x, p.z * .616, W * 2, H), () => { for (const [part, tall, c, a] of [[1, .7, GOLD[2], .3], [.62, .88, GOLD[1], .45], [.26, 1, GOLD[0], .85]] as const) { const w = Math.round(W * part), h = Math.round(H * tall); if (w > 0) v.rect(X - w, Y - h, w * 2 + 1, h, c, a * (1 - k * .5)); } }]);
    }
    /* light stands up over the edges, in the colours of the glass */ for (const w of this.walls) { const k = w.t / .36, tall = (30 + 46 * w.k) * (1 - (1 - Math.min(1, k * 5)) ** 2), a = (1 - k) * .62; for (let i = 0; i < 3; i++) { const [ax, az] = w.p[i], [bx, bz] = w.p[(i + 1) % 3], n = Math.max(3, Math.round(Math.hypot(v.sx(bx) - v.sx(ax), v.sy(bz) - v.sy(az)) / 9)); for (let j = 0; j < n; j++) { const u = (j + .5) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, h = Math.abs(Math.sin(j * 12.9 + i * 4.1)), H = Math.round(tall * (.45 + .55 * h) * (1 - k * h)), X = v.sx(x), Y = v.sy(z), c = GLASS[1 + (j + i) % 4]; if (H > 2) q.push([z + 1, () => { v.rect(X - 2, Y - H, 5, H, c, a * .55); v.rect(X - 1, Y - H, 3, H, c, a * .7); v.rect(X, Y - Math.round(H * .8), 1, Math.round(H * .8), '#fffbe6', a); }]); } } }
    /* the chains of the Rack, from the middle to whoever is being dragged there */ for (const d of L.racked) { if (d.e.dead >= 0) continue; const x0 = v.sx(d.x), y0 = v.sy(d.z, 6), x1 = v.sx(d.e.x), y1 = v.sy(d.e.z, 18), l = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(l / 5); q.push([Math.max(d.z, d.e.z) + 1, () => { for (let i = 0; i <= n; i++) { const u = i / Math.max(1, n), X = Math.round(x0 + (x1 - x0) * u), Y = Math.round(y0 + (y1 - y0) * u), flat = i % 2; v.rect(X - 2, Y - 2, flat ? 5 : 4, flat ? 3 : 5, LINKS[0]); v.rect(X - 1, Y - 1, flat ? 3 : 2, flat ? 1 : 3, LINKS[flat ? 2 : 1]); } }]); }
    for (const m of L.mauls) {
      const frame = Math.floor((m.t - LAW.hammer.late) * HAMMER.fps + HAMMER.impact);
      if (frame < 0 || frame >= HAMMER.frames) continue;
      const pose=hammerPose(frame), dir=m.gripLeft?-1:1, x=dir*pose.x;
      const {up,fade}=pose, X=v.sx(m.x), Y=v.sy(m.z);
      const lift = Math.max(0,up / HAMMER.height), r = Math.round(30 - lift*11);
      // The soft penumbra contracts into the contact shadow. It belongs under the feet.
      q.push([m.z - 32, () => {
        for (let j=-13; j<=13; j++) {
          const w = Math.round(r*Math.sqrt(1-(j/14)**2));
          v.rect(X-w+Math.round(x*.16),Y+j,2*w,1,'#0d0710',(.78-.5*lift)*(1-fade)*(1-.55*Math.abs(j)/13));
        }
      }]);
      // A broken seam runs from the blow to each nail, with short, forked splinters.
      const age = m.t-LAW.hammer.late;
      if (age>=0 && age<.35) q.push([m.z-40, () => {
        for (const [i,corner] of m.corners.entries()) {
          const dx=v.sx(corner[0])-X, dy=v.sy(corner[1])-Y, l=Math.hypot(dx,dy);
          if (l<24) continue;
          const n=Math.min(60,Math.ceil(l/2)), k=Math.min(1,.48+age*6);
          for (let j=0; j<n*k; j++) {
            const t=j/n, wave=Math.sin(t*Math.PI)*(5*Math.sin(13*t+i)+2*Math.sin(44*t));
            const x=X+t*dx-wave*dy/l, y=Y+t*dy+wave*dx/l;
            const a=(1-age/.35)*(1-.5*t);
            v.rect(x-1,y,4,3,'#180f23',a);
            v.rect(x,y-1,2,2,age<.07?GOLD[0]:GLASS[1+i],a);
            if (j%10===6) v.rect(x+1,y-4,2,3,GOLD[1],a);
          }
        }
      }]);
      const id=F.gavel.f[m.gripLeft?1:0][frame], f=v.a.frames[id];
      const layer=behindThreats(S,m.z+18,m.x+x-f[4]+f[2]/2,m.z*.616-up-f[5]+f[3],f[2],f[3]);
      q.push([layer, () => {
        if (frame >= 8 && frame < HAMMER.impact) {
          const prev = hammerPose(frame-1);
          // Follow the head around the grip, rather than drawing a vertical drop.
          for(const i of [-17,16]){
            for(let j=0;j<10;j++){
              const u=j/10;
              const a=X+x+dir*(i+(prev.x-pose.x)*u), b=Y-up-9+(up-prev.up)*u;
              v.rect(a,b,2,3,GOLD[j<4?1:2],.72*(1-u));
            }
          }
        }
        const great = L.has('n_hammer'); v.spr(id, X+x, Y-up, 0, Y, 1, 3, great ? 1.22 : 1, great ? 1.08 : 1, great ? .86 : 1);
      }]);
    }
  }
  /** Fire along the edges, low in front so that whoever burns is seen. */
  private pyre(w: Pane, q: Queue) {
    const v = this.v, F = [v.a.fx.fireS, v.a.fx.fireM, v.a.fx.fireL], young = LAW.pyre.last - w.fire, left = w.fire; for (let i = 0; i < 3; i++) { const [ax, az] = w.p[i], [bx, bz] = w.p[(i + 1) % 3], n = Math.max(2, Math.round(Math.hypot(bx - ax, bz - az) / 17)), back = (az + bz) / 2 < w.z; for (let j = 0; j < n; j++) { const h = Math.abs(Math.sin(j * 12.9898 + i * 78.2 + w.id) * 43758.5) % 1, u = (j + .3 + h * .4) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u; let s = young < .16 ? (back ? 3 : 2) : back ? h < .25 ? 3 : 2 : h < .16 ? 2 : 1; if (left < .2 + h * .4) s = 0; else if (left < .8) s = 1; if (!s) continue; const A = F[s - 1], k = A.f[Math.floor(h * 4)][Math.floor(v.t * A.fps + h * A.n) % A.n], X = v.sx(x), Y = v.sy(z); q.push([z, () => v.spr(k, X, Y, 0, Y, 1, 3, 1.05, .95, .8)]); } }
  }
}
