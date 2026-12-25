import { behindThreats } from './impact';
// The Inquisitor on the screen. The rules are in src/sim/inquisitor.ts, his nail and hammer in tools/bake/slice/{court,hammer}.ts, and the glass is drawn on the floor by the ground shader in src/gl.ts.
// His colours are gold for what he drives into the ground and jewels for what closes over it. Nothing of his is red: red is a warning.
import { type En, type Ev, type Sim, TAU } from '../sim/sim'; import { LAW, NAIL } from '../sim/ways'; import { within, type Pane, type Spot } from '../sim/inquisitor'; import type { View } from './view'; import type { Put } from './miracles'; import { late } from './librams';
import { HAMMER, hammerPose, SPIKE, nailFrame } from './hammer';
type Queue = import('./view').Queue; type RGB = [number, number, number];
export const GOLD = ['#fffbe6', '#ffe08a', '#eab040', '#a8641c', '#5a3410'], GLASS = ['#ffffff', '#8fb0ff', '#ffd77a', '#e58ac0', '#7fd6e0'], SUN: RGB = [1.75, 1.3, .6], THREAD: RGB = [1, .8, .38];
/** What the light of the window makes of whoever stands under it: sapphire, gold, rose, teal. */ const STAIN: RGB[] = [[.36, .56, 1.45], [1.35, .9, .32], [1.1, .38, .74], [.28, 1.05, 1]], SOAK = .36;
const LINKS = ['#3a2410', '#eab040', '#fffbe6']; /** Seconds a nail takes to come down, and from how high. */ const DROP = NAIL.hit, HIGH = 88;
/** How bright the glass is: it fills, blazes when it strikes, then glows for as long as the window stays. */
const heat = (w: Pane) => w.t < NAIL.shut ? .25 * w.t / NAIL.shut : Math.max(0, 1 - w.since / (w.struck > 1 ? .22 : .34));
export class Glazier {
  private v: View; constructor(v: View) { this.v = v; }
  /** A nail on its way down while the hand is raised, and nails that have gone out. */ private falling: { x: number; z: number; t: number }[] = []; private out: { x: number; z: number; t: number }[] = []; private stood: { x: number; z: number }[] = [];
  /** Curtains of light over the edges of a window that has just struck. */ private walls: { p: Spot[]; t: number; k: number }[] = []; private told = { n: 0, t: -9 }; private stained = new Map<number, { c: RGB; t: number; k: number }>();
  reset() { this.falling = []; this.out = []; this.stood = []; this.walls = []; this.told = { n: 0, t: -9 }; this.stained.clear(); }
  /** Glass does not strike white like steel: everyone under the window takes the colour of the pane above them, and it drains out again. */
  stain(e: En): [RGB, number] | null { const q = this.stained.get(e.id); return q ? [q.c, q.k * (1 - q.t / SOAK) ** .8] : null; }
  /** A Judgment comes down: the nail goes into the floor. */
  land(x: number, z: number, r: number, paid: boolean) {
    const v = this.v; v.blast(x, z, r, paid ? 'martyr' : 'gold', 'g'); v.add('crack', x, z, 0, 0, 'g'); v.fx[v.fx.length - 1].c = [1.5, 1.05, .45]; v.light(x, z, 26, 170, SUN, 1.3, .3); v.spray(x, z, 4, 0, 3.1, 9, 190, GOLD); v.kick(2.4, .012); this.falling = [];
  }
  event(e: Ev, S: Sim) {
    if (!S.law.on) return; const v = this.v, { x, z } = e; switch (e.k) {
      case 'cast': this.falling.push({ x: S.p.cx, z: S.p.cz, t: -late(S) }); break;
      case 'nail': this.falling = this.falling.filter(f => f.x !== x || f.z !== z); if (e.foot) { v.light(x, z, 18, 90, SUN, .8, .25); v.spray(x, z, 3, 0, 3.1, 5, 110, GOLD); } break;
      case 'close': v.light(x, z, 30, 120 + e.size, SUN, .8, .2); break;
      case 'glass': {
        const w = S.law.panes.find(q => q.id === e.id); if (!w) break; const k = e.hammer ? .36 : e.first ? .55 + e.tight * .45 : .35; this.walls.push({ p: w.p, t: 0, k }); for (const f of S.en) if (f.dead < 0 && f.st !== 'rise' && within(w.p, f.x, f.z, f.f.r + NAIL.near)) this.stained.set(f.id, { c: STAIN[Math.floor((Math.atan2(f.x - w.x, f.z - w.z) / TAU + 1) * 6 + w.id) % 4], t: 0, k: e.first ? 1 : .6 }); v.light(x, z, 34, 130 + e.size * 1.5, SUN, .55 + k * .5, e.first ? .4 : .22); if (!e.first || e.hammer) break;
        v.kick(1.5 + e.tight * 4); v.bite(.02 + Math.min(.05, e.n * .005) + e.tight * .02); for (let i = 0; i < 3; i++) { const a = w.p[i], b = w.p[(i + 1) % 3], n = 3 + Math.round(e.tight * 4); for (let j = 0; j < n; j++) { const u = (j + Math.random()) / n; v.spray(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 4, Math.random() * TAU, 1, 1, 120, [GLASS[(i + j) % 5], GLASS[(i + j) % 5], GOLD[3]]); } }
        if (e.n >= 6) { v.pop(x, z, `${e.n} JUDGED`, '#ffe08a'); } break;
      }
      case 'shut': v.burst(S.p.x, S.p.z, 30, 9, GOLD, 60, -20, .45); v.light(S.p.x, S.p.z, 30, 90, SUN, .8, .25); break;
      case 'asylum': v.burst(x, z, 8, 14, GOLD, 60, -60, .6); v.light(x, z, 24, 130, SUN, 1, .4); break;
      case 'gavel': { // Save the short hit stop and full flash for the instant iron meets earth.
        v.quake(x, z, e.landed ? 5 : 2, e.r * 3); v.kick(e.landed ? 7 : 2);
        if (e.landed) v.bite(.067);
        for (let i=0; i<10; i++) {
          const a = i * TAU / 10 + .14;
          v.spray(x + 24*Math.cos(a), z + 20*Math.sin(a), 5, a, .36, 3, 188, [GLASS[i%4+1], GOLD[1], GOLD[3]]);
        }
         v.blast(x, z, e.r, 'gold', 'g'); v.light(x, z, 20, e.r * 5, SUN, 1.7, .4); v.add('crack', x, z, 0, 0, 'g'); v.fx[v.fx.length - 1].c = [1.5, 1.05, .45]; for (const s of [-1, 1]) { v.add('puff', x + s * 26, z + 3); v.add('puff', x + s * 38, z - 2); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + Math.random() * .3, q = 70 + Math.random() * 110; v.gibs.push({ c: i % 3 ? 'b_grit' : 'b_chip', x: x + Math.sin(a) * 26, z: z + Math.cos(a) * 20, h: 3, vx: Math.sin(a) * q, vz: Math.cos(a) * q, vh: 100 + Math.random() * 140, t: 0, L: .7 + Math.random() * .5, f: i, w: 13, down: false, tint: [1, 1, 1], trail: null, k: 0 }); } break; }
    }
  }
  step(dt: number, S: Sim) {
    if (!S.law.on) return; for (const f of this.falling) f.t += dt; this.falling = this.falling.filter(f => f.t < .2); for (const o of this.out) o.t += dt; this.out = this.out.filter(o => o.t < .24); for (const w of this.walls) w.t += dt; this.walls = this.walls.filter(w => w.t < .36); for (const [id, q] of this.stained) if ((q.t += dt) >= SOAK) this.stained.delete(id);
    /* one that waited too long goes out by itself */ const now = S.law.nails, shut = S.law.panes.some(w => w.t < .05); if (!shut) for (const n of this.stood) if (!now.some(q => q.x === n.x && q.z === n.z)) this.out.push({ x: n.x, z: n.z, t: 0 }); this.stood = now.map(n => ({ x: n.x, z: n.z }));
    for (const w of S.law.panes) if (w.fire > 0 && Math.random() < dt * 14) { const i = Math.floor(Math.random() * 3), a = w.p[i], b = w.p[(i + 1) % 3], u = Math.random(); this.v.burst(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 8, 1, ['#ffe08a', '#f0762a', '#8c2416'], 20, -50, .7); }
  }
  private thread(a: { x: number; z: number }, x: number, z: number, whole: boolean, s: number, put: Put) { const dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz); if (l > 6) put(a.x, a.z, Math.atan2(dx, dz), 10, whole ? 0 : this.v.t * 24 % 11, l, whole ? 1 : .8, whole ? 1 : 0, THREAD, s); }
  ground(S: Sim, put: Put) {
    if (!S.law.on) return; for (const w of S.law.panes) { const left = w.dur - w.t, end = Math.min(.5, w.dur * .55), fall = w.struck ? Math.max(0, 1 - left / end) : 0, k = Math.min(1, w.t / NAIL.shut); put(w.p[0][0], w.p[0][1], w.p[1][0], 9, w.p[1][1], w.p[2][0], w.p[2][1], k, [heat(w), fall, w.id % 7], w.dur > 2 && w.since > .3 ? .72 : 1); }
    const N = S.law.nails; if (N.length === 2) this.thread(N[0], N[1].x, N[1].z, true, .85, put); for (const m of S.law.mauls) if (!m.down) { const k = m.t / LAW.hammer.late; put(m.x, m.z, 0, 3, m.r * (1.5 - .5 * k), 0, 1 + k, 0, THREAD, .3 + .7 * k); }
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
    if (ready) put((N[0].x+N[1].x+x)/3,(N[0].z+N[1].z+z)/3,0,3,LAW.hammer.r*S.area(),0,1.3,0,THREAD,.85);
  }
  /** The sign on whoever has confessed: a small seal of gold over the heart. */
  brand(e: En, S: Sim, x: number, y: number, foot: number) { if (!(e.guilt && e.guilt > S.t) || e.dead >= 0) return; const v = this.v, big = e.f.id === 'brute' || e.f.id === 'boss' ? 1 : 0, r = 2 + big, l = e.guilt - S.t, c = l < .6 && Math.floor(l * 14) % 2 ? GOLD[3] : GOLD[1]; void foot; v.rect(x - 1, y - r - 1, 3 + big, r * 2 + 5, '#120a0c'); v.rect(x - r - 1, y - 1, r * 2 + 3, 3 + big, '#120a0c'); v.rect(x, y - r, 1 + big, r * 2 + 3, c); v.rect(x - r, y, r * 2 + 1, 1 + big, c); }
  private nail(x: number, z: number, f: number, up: number, q: Queue) { const v = this.v, i = v.a.fx.nail.f[0][f], X = v.sx(x), Y = v.sy(z); q.push([z, () => v.spr(i, X, Y - Math.round(up), 0, Y, 1, 3)]); }
  draw(S: Sim, q: Queue) {
    const v = this.v, F = v.a.fx, L = S.law; if (!L.on) return;
    for (const f of this.falling) if (f.t>=0 && f.t<DROP) {
      this.nail(f.x, f.z, SPIKE.air, HIGH*(1-(f.t/DROP)**2), q);
    }
    for (const n of L.nails) this.nail(n.x, n.z, nailFrame(n.t,n.x), 0, q);
    for (const o of this.out) this.nail(o.x,o.z,SPIKE.sink+Math.min(5,Math.floor(o.t*25)),0,q);
    for (const w of L.panes) {
      // Only the last nail is still moving. The first pair stay seated until the glass breaks.
      const hammer=L.mauls.find(m => m.corners === w.p);
      const sink=hammer ? hammer.t-LAW.hammer.late : w.t-NAIL.shut-.16;
      if(sink<.21) w.p.forEach(([x,z],i)=>{
        const f=sink>=0 ? SPIKE.sink+Math.min(5,Math.floor(sink*29)) : i===2 ? nailFrame(w.t,x) : SPIKE.seated;
        this.nail(x,z,f,0,q);
      });
      if(w.fire>0)this.pyre(w,q);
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
        v.spr(id, X+x, Y-up, 0, Y, 1, 3);
      }]);
    }
  }
  /** Fire along the edges, low in front so that whoever burns is seen. */
  private pyre(w: Pane, q: Queue) {
    const v = this.v, F = [v.a.fx.fireS, v.a.fx.fireM, v.a.fx.fireL], young = LAW.pyre.last - w.fire, left = w.fire; for (let i = 0; i < 3; i++) { const [ax, az] = w.p[i], [bx, bz] = w.p[(i + 1) % 3], n = Math.max(2, Math.round(Math.hypot(bx - ax, bz - az) / 17)), back = (az + bz) / 2 < w.z; for (let j = 0; j < n; j++) { const h = Math.abs(Math.sin(j * 12.9898 + i * 78.2 + w.id) * 43758.5) % 1, u = (j + .3 + h * .4) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u; let s = young < .16 ? (back ? 3 : 2) : back ? h < .25 ? 3 : 2 : h < .16 ? 2 : 1; if (left < .2 + h * .4) s = 0; else if (left < .8) s = 1; if (!s) continue; const A = F[s - 1], k = A.f[Math.floor(h * 4)][Math.floor(v.t * A.fps + h * 8) % 8], X = v.sx(x), Y = v.sy(z); q.push([z, () => v.spr(k, X, Y, 0, Y, 1, 3, 1.05, .95, .8)]); } }
  }
}
