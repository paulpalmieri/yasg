// The knight while you play. He is not a row of finished pictures: each one is painted when it is needed, by the painter that bakes the sprites (`tools/bake/slice/knight.ts`), and kept for a while. So his legs can follow the ground he covers while his body follows the sword.
import { GAITS, PACE, paint, PH, SLOT, UPPER, type Ask, type GaitId, type Painted, type Shot } from '../../tools/bake/slice/knight.ts'; import { LIVE, type Renderer } from '../gl'; import type { Atlas } from '../game'; import type { Sim } from '../sim/sim';
const TAU = Math.PI * 2, wrap = (a: number) => a - TAU * Math.round(a / TAU), W = 2048, [CW, CH, SW, SH] = SLOT, COLS = Math.floor(W / CW), SCOLS = Math.floor(W / SW), N = 100, LOW = 480;
/** How many pictures his older poses have, and how fast they go. */ const OLD: Record<string, [number, number]> = { lunge: [8, 18], raise: [6, 20], loft: [8, 7], fell: [9, 16], dash: [4, 18], cast: [6, 18], hurt: [3, 14], lurch: [3, 14], die: [10, 11] };
/** What struck him, for the moment he reels. */ export interface Struck { pose: number; d: number; t: number; T: number }
export class Knight {
  /** Paint at once and wait for it: for tests and films, where no time passes between two pictures. */ sync = false; /** Tests that do not look at him leave him as he is. */ lazy = false; /** How many pictures were painted, and how long the last ones took, in milliseconds. */ made = 0; cost = 0;
  private R: Renderer; private a: Atlas; private base: number; private w: Worker | null = null; private at = new Map<string, number>(); private key: string[] = Array(N).fill(''); private used: number[] = Array(N).fill(-1); private tick = 0; private busy = 0; private next: { key: string; ask: Ask } | null = null; private shown = -1; private sent = 0;
  constructor(R: Renderer, a: Atlas) {
    this.R = R; this.a = a; this.base = a.frames.length; for (let i = 0; i < N; i++) a.frames.push([0, LIVE, 1, 1, 0, 0, 0, LIVE, 0, 0, 0, 0, 0, 0]); R.live = [R.blank(W, 1024), R.blank(W, 512)];
    try { this.w = new Worker(new URL('./knight.worker.ts', import.meta.url), { type: 'module' }); this.w.onmessage = (e: MessageEvent<{ key: string; p: Painted }>) => { this.busy = 0; this.cost += (performance.now() - this.sent - this.cost) * .1; this.store(e.data.key, e.data.p); this.send(); }; this.w.onerror = () => { this.w = null; }; } catch { /* he is painted here instead */ }
  }
  private send() { const q = this.next; if (!q || this.busy || !this.w) return; this.next = null; this.busy = 1; this.sent = performance.now(); this.w.postMessage(q); }
  /** Puts a picture into the oldest place and says which one that is. */
  private store(key: string, p: Painted) {
    const had = this.at.get(key); if (had !== undefined) return had; let s = 0; for (let i = 1; i < N; i++) if (this.used[i] < this.used[s] && i !== this.shown) s = i; if (this.key[s]) this.at.delete(this.key[s]); this.key[s] = key; this.at.set(key, s); this.used[s] = this.tick; this.made++;
    const x = s % COLS * CW, y = Math.floor(s / COLS) * CH, X = s % SCOLS * SW, Y = LOW + Math.floor(s / SCOLS) * SH, w = Math.min(CW, p.w), h = Math.min(CH, p.h), sw = Math.min(SW, p.sw), sh = Math.min(SH, p.sh); const [L, M] = this.R.live!; this.R.put(L, x, y, w, h, p.col, p.w); this.R.put(M, x, y, w, h, p.nrm, p.w); this.R.put(L, X, Y, sw, sh, p.shade, p.sw);
    this.a.frames[this.base + s] = [x, y + LIVE, w, h, p.ox, p.oy, X, Y + LIVE, sw, sh, p.sx, p.sy, p.hx, p.hy]; return s;
  }
  /** The number of the picture for this moment. If it is not painted yet, the last one stays. */
  private get(ask: Ask): number {
    const k = (s: Shot) => `${s.d} ${s.up} ${s.f} ${s.k ? `${s.g} ${s.ph} ${s.rel}` : s.ph === 0 ? 0 : 8} ${s.k}`, key = k(ask) + (ask.from && ask.b ? ` < ${k(ask.from)} ${ask.b}` : ''); this.tick++; let s = this.at.get(key);
    if (s === undefined) { if (this.sync || !this.w || this.shown < 0) s = this.store(key, paint(ask)); else { this.next = { key, ask }; this.send(); s = this.shown; } } else this.next = null; this.used[s] = this.tick; this.shown = s; return this.base + s;
  }

  // ---- what he does
  /** Which way he is turned, how far his legs are through a cycle, how much of it is step (0 to 1), and the way he goes from where he faces. */ face = 0; ph = 0; k = 0; /** Counts his footfalls, and says where the last one was. */ steps = 0; foot = { x: 0, z: 0 }; private rel = 0; private g: GaitId = 'run'; private x = 0; private z = 0; private t = -1; private up = 'idle'; private act = ''; private from: Shot | null = null; private b = 1; private bT = .1; private last: Shot | null = null; private rate = 0; private left = 0; private pace = 0;
  /** He is somewhere else, or somebody else: nothing carries over. */
  reset() { this.t = -1; this.from = null; this.last = null; this.k = 0; this.ph = 0; }
  /** `t` is the clock of the view, `aim` where he looks, `hurt` the blow he reels from. */
  frame(S: Sim, t: number, aim: [number, number], hurt: Struck | null): number {
    const p = S.p, as = S.atkSpeed(), dx = p.x - this.x, dz = p.z - this.z, dist = Math.hypot(dx, dz), fresh = this.t < 0 || dist > 70 || t < this.t || t - this.t > .5, dt = fresh ? 0 : t - this.t; this.x = p.x; this.z = p.z; this.t = t; if (fresh) { this.face = p.a; this.last = null; this.from = null; }
    const want = fresh || dt <= 0 ? this.pace : dist / dt; this.pace += (want - this.pace) * Math.min(1, dt * 14); const going = this.pace > 12;
    // his body
    let up = 'idle', f = 0, way = p.a, turn = 16; const pick = (id: string, q: number) => { up = id; const n = UPPER[id]?.n ?? OLD[id][0]; f = Math.max(0, Math.min(n - 1, Math.floor(q * n + 1e-6))); }, blow = p.act === 'atk1' || p.act === 'atk2' || p.act === 'atk3';
    if (hurt) { pick(hurt.pose ? 'lurch' : 'hurt', hurt.t / (hurt.T * .62)); way = hurt.d * TAU / 8; turn = 99; }
    else if (p.act === 'dead') pick('die', Math.min(.999, p.at * OLD.die[1] / OLD.die[0])); else if (p.act === 'dash') { pick('dash', p.at / .22); turn = 99; } else if (p.act === 'cast') { pick('cast', p.at / S.castLen); turn = 34; }
    else if (p.act === 'raise') { if (p.load * as < .24 && p.at * as < .24) pick('raise', Math.min(.999, p.at * as / .24)); else { up = 'loft'; f = Math.floor(t * OLD.loft[1]) % OLD.loft[0]; } }
    else if (blow) { pick(p.act === 'atk3' && S.arm === 'g_even' ? 'lunge' : p.act === 'atk3' && S.arm === 'g_hush' ? 'fell' : p.act, p.at * as / S.atk(p.act as 'atk1').T); turn = 40; }
    else if (going) { const v = this.pace, s = this.up === 'sprint' ? PACE.sprint - PACE.slack : PACE.sprint, r = this.up === 'run' || this.up === 'sprint' ? PACE.run - PACE.slack : PACE.run; up = v > s ? 'sprint' : v > r ? 'run' : 'walk'; }
    else { way = Math.atan2(aim[0] - p.x, aim[1] - p.z); f = Math.floor(t * 8) % UPPER.idle.n; turn = 9; }
    const a = wrap(way - this.face); this.face = wrap(this.face + (fresh ? a : Math.max(-turn * dt, Math.min(turn * dt, a)))); const d = ((Math.round(this.face / (TAU / 16)) % 16) + 16) % 16;
    // his legs. The ground he covers moves them; a blow also brings the right foot forward in time
    const body = p.act === 'dash' || p.act === 'dead' || !!hurt || up === 'lunge' || up === 'fell', legs = going && !body; this.g = up === 'run' || up === 'sprint' ? up : up === 'walk' || up === 'loft' || up === 'raise' ? 'walk' : 'step'; const C = GAITS[this.g].C;
    if (p.act !== this.act) { if ((p.act === 'atk1' || p.act === 'atk2' || p.act === 'atk3') && !body) { const foot = p.act === 'atk2' ? .5 : 0, need = ((foot - this.ph) % 1 + 1) % 1, A = S.atk(p.act), q = need < .2 || need > .72 ? ((need + .5) % 1) : need; this.left = A.hit / as; this.rate = q / this.left; } else this.left = 0; this.act = p.act; }
    const was = this.ph; if (this.left > 0 && blow) { const s = Math.min(dt, this.left); this.ph += this.rate * s; this.left -= s; } else if (legs) this.ph += dist / C; else { /* he sets his feet */ const to = Math.round(this.ph * 2) / 2, e = to - this.ph; this.ph += Math.max(-dt * 1.6, Math.min(dt * 1.6, e)); }
    if (Math.floor(this.ph * 2) !== Math.floor(was * 2) && dist > .2) { const q = Math.atan2(dx, dz), side = Math.floor(this.ph * 2) % 2 ? 3 : -3; this.steps++; this.foot.x = p.x + Math.sin(q) * 7 + Math.cos(q) * side; this.foot.z = p.z + Math.cos(q) * 7 - Math.sin(q) * side; }
    this.ph = ((this.ph % 1) + 1) % 1; this.k = body ? 0 : Math.max(0, Math.min(1, this.k + ((legs ? dt / .07 : -dt / .15)))); if (legs && dist > .05) { const r = this.g === 'step' || this.g === 'walk' && up !== 'walk' ? wrap(Math.atan2(dx, dz) - d * TAU / 16) / (TAU / 8) : 0; if (Math.abs(((r - this.rel + 12) % 8) - 4) > .62) this.rel = ((Math.round(r) % 8) + 8) % 8; }
    const shot: Shot = { d, up, f, g: this.g, ph: Math.floor(this.ph * PH + 1e-6) % PH, rel: this.rel, k: Math.round(this.k * 3) }; if (!shot.k) shot.ph = this.ph > .25 && this.ph < .75 ? PH / 2 : 0;
    // from one thing to the next: not a jump, unless it must be one
    if (up !== this.up) { const quick = up === 'dash' || hurt || up === 'fell' || up === 'lunge'; this.from = this.last && !quick ? { ...this.last } : null; this.b = 0; this.bT = blow ? .055 : p.act === 'cast' || p.act === 'raise' ? .07 : this.up === 'dash' ? .09 : .13; this.up = up; } if (this.from) { this.b += dt / this.bT; if (this.b >= 1) this.from = null; }
    this.last = shot; const b = this.from ? Math.min(3, Math.floor(this.b * 4)) : 0; return this.get(this.from ? { ...shot, from: { ...this.from, d }, b: Math.max(1, b) } : shot);
  }
}
