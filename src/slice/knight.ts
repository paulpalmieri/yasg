// The knight while you play. He is not a row of finished pictures: each one is painted when it is needed, by the painter that bakes the sprites (`tools/bake/slice/knight.ts`), and kept for a while. So his legs can follow the ground he covers while his body follows the sword.
import { LOOK as LIGHT } from '../lighting.ts'; import { BITES, GAITS, LANDS, RUN_GAIT, runningCut, paint, PH, point, SLOT, tread, UPPER, type Ask, type GaitId, type Painted, type Shot } from '../../tools/bake/slice/knight.ts'; import { LIVE, type Renderer } from '../gl.ts'; import type { Atlas } from '../game'; import { RAISE, type Sim } from '../sim/sim.ts';
const TAU = Math.PI * 2, wrap = (a: number) => a - TAU * Math.round(a / TAU), W = 2048, [CW, CH, SW, SH] = SLOT, COLS = Math.floor(W / CW), SCOLS = Math.floor(W / SW), /** How many pictures are kept: three directions of the run, step by step, and what he does in between. */ N = 315, /** How flat the floor lies on the screen, as in `view.ts`. */ SP = LIGHT.sp;
// Keep permanent scenery between the pose cache and its shadows, on two shelves:
// a low one, and a tall one for the great sword in the camp.
const STILL = Math.ceil(N / COLS) * CH, SHELVES = [160, 288], LOW = STILL + SHELVES[0] + SHELVES[1];
/** How long he takes to die, in seconds. How long he stands about before he leans on his sword, and how far he looks round before his feet follow. */ const DYING = 1.05, HALT = .28, /* stepping out of a dash and staying */ SKID = .24, EASE = 2.6, LOOK = 1;
/** A boot on the floor: which one, how he is turned over it, and where. */ interface Print { n: number; d: number; rel: number; x: number; y: number }
/** What struck him, for the moment he reels. */ export interface Struck { pose: number; a: number; t: number; T: number }
/** The name a picture is kept under. */
const shotName = (s: Shot) => `${s.d} ${s.up} ${s.f} ${s.k ? `${s.g} ${s.ph} ${s.rel}` : s.ph} ${s.k} ${s.look ?? 0}${s.dark ? ` dark${s.dark}` : ''}`, name = (q: Ask): string => shotName(q) + (q.from && q.b ? ` < ${name(q.from)} ${q.b}` : '');
/** How he calls a Judgment. */ export const verdictOf = (S: Sim) => (S.law.on ? 'stab' : S.grave.on || S.book.mercy ? 'plant' : 'cast');
export class Knight {
  /** Paint at once and wait for it: for tests and films, where no time passes between two pictures. */ sync = false; /** Tests that do not look at him leave him as he is. */ lazy = false; /** 1 and 2 are the dark knights (`dusk.ts`). */ dark = 0; /** How many pictures were painted, and how long the last ones took, in milliseconds. */ made = 0; cost = 0;
  private R: Renderer; private a: Atlas; private base: number; private w: Worker | null = null; private at = new Map<string, number>(); private key: string[] = Array(N).fill(''); private used: number[] = Array(N).fill(-1); private tick = 0; private painting: string | null = null; private accept = false; private next: { key: string; ask: Ask } | null = null; private shown = -1; private sent = 0;
  constructor(R: Renderer, a: Atlas) {
    this.R = R; this.a = a; this.base = a.frames.length; for (let i = 0; i < N; i++) a.frames.push([0, LIVE, 1, 1, 0, 0, 0, LIVE, 0, 0, 0, 0, 0, 0]); R.live = [R.blank(W, LOW + Math.ceil(N / SCOLS) * SH), R.blank(W, LOW)];
    try {
      this.w = new Worker(new URL('./knight.worker.ts', import.meta.url), { type: 'module' });
      this.w.onmessage = (e: MessageEvent<{ key: string; p: Painted }>) => {
        this.painting = null;
        this.cost += (performance.now() - this.sent - this.cost) * .1;
        const slot = this.store(e.data.key, e.data.p);
        // A stride or swing can change every frame. Show the latest finished pose
        // while the next is painting, unless an exact cache hit already overtook it.
        if (this.accept) this.shown = slot;
        this.send();
      };
      this.w.onerror = () => { this.w = null; };
    } catch { /* he is painted here instead */ }
  }
  private pens = SHELVES.map(() => 0);
  /** Install a permanent picture and shadow once, outside the rotating pose slots. */
  install(p: Painted) {
    const { w, h, ox, oy, sw, sh, sx, sy, hx, hy } = p;
    const shelf = SHELVES.findIndex((tall, i) => Math.max(h, sh) <= tall && this.pens[i] + w + sw <= W);
    if (shelf < 0) throw Error('Scenery exceeds the live atlas');
    const x = this.pens[shelf], shadow = x + w, row = STILL + (shelf ? SHELVES[0] : 0), y = LIVE + row;
    const [colour, normals] = this.R.live!;
    this.R.put(colour, x, row, w, h, p.col);
    this.R.put(normals, x, row, w, h, p.nrm);
    if (sw && sh) this.R.put(colour, shadow, row, sw, sh, p.shade);
    this.pens[shelf] = shadow + sw;
    return this.a.frames.push([x, y, w, h, ox, oy, shadow, y, sw, sh, sx, sy, hx, hy]) - 1;
  }
  private send() {
    if (this.painting || !this.w || this.sync) return;
    let q = this.next; this.accept = !!q; this.next = null;
    if (!q) for (const ask of this.soon) { const key = name(ask); if (!this.at.has(key)) { q = { key, ask }; break; } }
    if (!q) return;
    this.painting = q.key; this.sent = performance.now(); this.w.postMessage(q);
  }
  /** What he will most likely do next. */ private soon: Ask[] = [];
  /** Puts a picture into the oldest place and says which one that is. */
  private store(key: string, p: Painted) {
    const had = this.at.get(key); if (had !== undefined) return had; let s = this.shown === 0 ? 1 : 0; for (let i = 1; i < N; i++) if (this.used[i] < this.used[s] && i !== this.shown) s = i; if (this.key[s]) this.at.delete(this.key[s]); this.key[s] = key; this.at.set(key, s); this.used[s] = this.tick; this.made++;
    const x = s % COLS * CW, y = Math.floor(s / COLS) * CH, X = s % SCOLS * SW, Y = LOW + Math.floor(s / SCOLS) * SH, w = Math.min(CW, p.w), h = Math.min(CH, p.h), sw = Math.min(SW, p.sw), sh = Math.min(SH, p.sh); const [L, M] = this.R.live!; this.R.put(L, x, y, w, h, p.col, p.w); this.R.put(M, x, y, w, h, p.nrm, p.w); this.R.put(L, X, Y, sw, sh, p.shade, p.sw);
    this.a.frames[this.base + s] = [x, y + LIVE, w, h, p.ox, p.oy, X, Y + LIVE, sw, sh, p.sx, p.sy, p.hx, p.hy]; return s;
  }
  /** The number of the picture for this moment. If it is not painted yet, the last one stays. */
  private get(ask: Ask): number {
    const key = name(ask); this.tick++; let s = this.at.get(key) ?? this.close(ask);
    if (s === undefined && this.w && !this.sync && this.shown >= 0) {
      this.next = key === this.painting ? null : { key, ask };
      if (!this.next) this.accept = true;
      this.send();
      s = this.shown;
    } else {
      this.next = null;
      this.accept = false;
      if (s === undefined) s = this.store(key, paint(ask)); else this.send();
    }
    this.used[s] = this.tick; this.shown = s; return this.base + s;
  }

  /** The pictures of the run that fit this moment, the best first. */ private fits: number[] = [];
  /** In a run, the one of them that is painted already. */
  private close(ask: Ask): number | undefined {
    if (this.sync || ask.up !== RUN_GAIT || ask.from || ask.k < 3) return undefined;
    for (const ph of this.fits) { const s = this.at.get(name({ ...ask, ph })); if (s !== undefined) return s; }
    return undefined;
  }
  /** Where the boot that bears him came down, in pixels of the floor. */ private print: Print | null = null;
  /** Which pictures of the run show that boot where it came down, the best first, for a knight at `x`, `z` whose legs are at `q`. He and the floor both move by whole pixels, not always in the same frame, and a boot that follows him instead of the floor seems to skate. */
  private planted(q: number, d: number, x: number, z: number, P: Print | null): [number[], Print | null] {
    const X = Math.round(x), Y = Math.round(z * SP), at = (i: number) => tread({ d, g: RUN_GAIT, ph: (i + PH) % PH, rel: this.rel, dark: this.dark }), first = Math.round(q), here = at(first), all = [0, 1, -1, 2, -2].map(i => first + i);
    if (!here) P = null; else if (!P || P.n !== here[0] || P.d !== d || P.rel !== this.rel) P = { n: here[0], d, rel: this.rel, x: X + here[1], y: Y + here[2] };
    const off = (i: number) => { const t = at(i); return Math.abs(i - q) * .3 + (!P ? 0 : !t || t[0] !== P.n ? 2 : Math.abs(X + t[1] - P.x) + Math.abs(Y + t[2] - P.y)); }, far = all.map(off);
    const best = all.map((_, i) => i).sort((a, b) => far[a] - far[b]); return [best.map(i => (all[i] + 2 * PH) % PH), P && far[best[0]] > 5 ? null : P];
  }

  private tread(d: number, x: number, z: number): number { [this.fits, this.print] = this.planted(this.ph * PH, d, x, z, this.print); return this.fits[0]; }

  // ---- what he does
  /** Which way he is turned, how far his legs are through a cycle, how much of it is step (0 to 1), and the way he goes from where he faces. */ face = 0; ph = 0; k = 0; /** Counts his footfalls, and says where the last one was. */ steps = 0; foot = { x: 0, z: 0 }; private rel = 0; private g: GaitId = 'run'; private x = 0; private z = 0; private t = -1; private up = 'idle'; private act = ''; private from: Ask | null = null; private b = 1; private bT = .1; private last: Ask | null = null; private rate = 0; private left = 0; private pace = 0; private calm = 0; private turning = false; private look = 0; /** Seconds since he stopped out of a run. */ halt = 9; /** He stopped out of a dash. */ low = false; private went = false;
  /** Whether anybody is close enough to keep his sword up for. */ private near(S: Sim) { const p = S.p; for (const e of S.en) if (e.dead < 0 && Math.abs(e.x - p.x) < 230 && Math.abs(e.z - p.z) < 170) return true; return false; }
  /** He is somewhere else, or somebody else: nothing carries over. */
  reset() { this.next = null; this.soon = []; this.accept = false; this.shown = -1; this.t = -1; this.from = null; this.last = null; this.k = 0; this.ph = 0; this.calm = 0; this.look = 0; this.turning = false; this.halt = 9; this.low = false; this.went = false; this.act = ''; this.up = 'idle'; this.left = this.stuck = this.lag = this.rel = 0; this.print = null; }
  /** His blade bites: the swing holds for `s` seconds, then makes up for it. */ stick(s: number) { this.stuck = Math.max(this.stuck, s); } private stuck = 0; /** How far his swing is behind the rules. */ private lag = 0;
  /** Cue either idle pose through the usual blend, without starting an attack. */
  restSword(resting: boolean) { this.calm = resting ? EASE + 1 : 0; }
  /** Where the point of his sword is now, from where he stands: to the right, and up. */ tip(): [number, number] { return this.last ? point(this.last) : [0, 0]; }
  /** `t` is the clock of the view, `aim` where he looks, `hurt` the blow he reels from. */
  frame(S: Sim, t: number, aim: [number, number], hurt: Struck | null): number {
    const p = S.p, as = S.atkSpeed(), dx = p.x - this.x, dz = p.z - this.z, dist = Math.hypot(dx, dz), fresh = this.t < 0 || dist > 70 || t < this.t || t - this.t > .5, dt = fresh ? 0 : t - this.t; this.x = p.x; this.z = p.z; this.t = t; if (fresh) { this.face = p.a; this.last = null; this.from = null; this.pace = p.speed; }
    const want = fresh || dt <= 0 ? this.pace : dist / dt; this.pace += (want - this.pace) * Math.min(1, dt * 14); if (this.act === 'dash') this.pace = p.act === 'dash' ? this.pace : p.speed; const going = this.pace > 12 || p.speed > 12;
    // letting go in a run, or after a dash, is a movement of its own
    this.halt += dt; if (p.act !== 'move' || p.moving || hurt) this.halt = 9; else if (this.act === 'dash' || this.went && this.pace > 52) { this.halt = 0; this.low = this.act === 'dash'; this.steps++; this.foot.x = p.x + Math.sin(this.face) * 11; this.foot.z = p.z + Math.cos(this.face) * 11; } this.went = p.moving && p.act === 'move';
    if (this.act !== p.act || p.act !== 'atk1' && p.act !== 'atk2' && p.act !== 'atk3') this.lag = this.stuck = 0; else if (!(this.stuck > 0)) this.lag = Math.max(0, this.lag - dt);
    // his body
    let up = 'idle', f = 0, way = p.a, turn = 16, still = false, brace = .1; const pick = (id: string, q: number) => { up = id; const n = UPPER[id].n; f = Math.max(0, Math.min(n - 1, Math.floor(q * n + 1e-6))); }, blow = p.act === 'atk1' || p.act === 'atk2' || p.act === 'atk3';
    if (hurt) { pick(hurt.pose ? 'lurch' : 'hurt', hurt.t / (hurt.T * .62)); way = hurt.a; turn = 99; }
    else if (p.act === 'dead') { pick('die', Math.min(.999, p.at / DYING)); way = this.face; } else if (p.act === 'dash') { pick('dash', p.at / .22); turn = 99; } else if (p.act === 'cast') { /* each class judges with the same sword: straight up and down, driven in behind a call, or stabbed like a nail */
      const id = verdictOf(S), L = LANDS[id], hit = S.castHit, T = S.castLen; pick(id, p.at < hit ? p.at / hit * L : L + (p.at - hit) / Math.max(.01, T - hit) * (1 - L)); turn = 34; }
    else if (p.act === 'raise') { if (p.load < RAISE.full) pick('raise', p.load / RAISE.full); else { up = 'loft'; f = Math.floor(t * 7) % UPPER.loft.n; } }
    else if (blow) { const id = p.act === 'atk3' && S.arm === 'g_even' ? 'lunge' : p.act === 'atk3' && S.arm === 'g_hush' ? 'fell' : p.act, A = S.atk(p.act as 'atk1'), L = LANDS[id], at = () => { const u = Math.max(0, p.at - this.lag) * as; return L === undefined ? u / A.T : u < A.hit ? u / A.hit * L : L + (u - A.hit) / (A.T - A.hit) * (1 - L); }; /* it holds in what it struck, not on the way there */ if (this.stuck > 0 && at() >= BITES[id]) { const s = Math.min(dt, this.stuck); this.stuck -= s; this.lag += s; } pick(id, at());
      // Come up out of the run and turn before the final third of the wind-up.
      brace = Math.min(.125, A.hit * .66 / as);
      const running = this.up === RUN_GAIT || this.up === id && this.from?.up === RUN_GAIT;
      turn = running ? Math.PI / brace : 40;
    }
    else if (this.halt < (this.low ? SKID : HALT)) { if (this.low) pick('skid', this.halt / SKID); else pick('halt', this.halt / HALT); way = this.face; }
    else if (going && p.moving) up = RUN_GAIT;
    else {
      // his eyes go first. His feet follow when he would have to look over his shoulder
      const to = Math.atan2(aim[0] - p.x, aim[1] - p.z), off = wrap(to - this.face); if (Math.abs(off) > LOOK) this.turning = true; else if (Math.abs(off) < .16) this.turning = false; way = this.turning || fresh ? to : this.face; turn = 9;
      this.calm = this.turning || this.near(S) ? 0 : this.calm + dt; up = this.calm > EASE ? 'rest' : 'idle'; f = Math.floor(t * (up === 'rest' ? 10 : 11)) % UPPER[up].n; still = true; const l = this.turning ? 0 : Math.max(-2, Math.min(2, off / .42)); if (Math.abs(l - this.look) > .62) this.look = Math.round(l);
    } if (!still) { this.calm = 0; this.look = 0; this.turning = false; }
    const a = wrap(way - this.face); const swung = fresh ? a : Math.max(-turn * dt, Math.min(turn * dt, a)); this.face = wrap(this.face + swung); const d = ((Math.round(this.face / (TAU / 16)) % 16) + 16) % 16;
    // his legs. The ground he covers moves them; a blow also brings the right foot forward in time
    const body = p.act === 'dash' || p.act === 'dead' || up === 'lunge' && f < 15 || up === 'cast' || up === 'plant', legs = going && !body && (p.moving || p.act !== 'move'); this.g = up === RUN_GAIT ? RUN_GAIT : 'step'; const C = GAITS[this.g].C;
    if (p.act !== this.act) { /* he comes out of a dash on the foot that was in front, and runs on from there */ if (this.act === 'dash' && legs) { this.ph = Math.round(this.ph * 2) / 2 + GAITS[this.g].duty / 2; this.k = 1; } if ((p.act === 'atk1' || p.act === 'atk2' || p.act === 'atk3') && !body) { const foot = p.act === 'atk2' ? .5 : 0, need = ((foot - this.ph) % 1 + 1) % 1, A = S.atk(p.act), q = need < .2 || need > .72 ? ((need + .5) % 1) : need; this.left = A.hit / as; this.rate = q / this.left; } else this.left = 0; /* the foot under his sword hand leads a lunge */ if (up === 'lunge') this.ph = .5; this.act = p.act; }
    const was = this.ph; if (this.left > 0 && blow) { const s = Math.min(dt, this.left); this.ph += this.rate * s; this.left -= s; } else if (legs) this.ph += dist / C; else if (this.turning && still) this.ph += Math.abs(swung) * .42; else { /* he sets his feet */ const to = Math.round(this.ph * 2) / 2, e = to - this.ph; this.ph += Math.max(-dt * 1.6, Math.min(dt * 1.6, e)); }
    if (Math.floor(this.ph * 2) !== Math.floor(was * 2) && dist > .2) { /* under the boot that comes down: his left is on the right of the way he goes when he comes towards you */ const q = Math.atan2(dx, dz), G = GAITS[this.g], side = Math.floor(this.ph * 2) % 2 ? -G.width : G.width, on = G.front + 1; this.steps++; this.foot.x = p.x + Math.sin(q) * on + Math.cos(q) * side; this.foot.z = p.z + Math.cos(q) * on - Math.sin(q) * side; }
    this.ph = ((this.ph % 1) + 1) % 1; this.k = body ? 0 : Math.max(0, Math.min(1, this.k + (legs ? dt / .07 : this.turning && still && this.k < .5 ? Math.min(dt / .07, .5 - this.k) : -dt / .15))); if (legs && dist > .05) { const r = wrap(Math.atan2(dx, dz) - d * TAU / 16) / (TAU / 8); if (this.g !== 'step') { /* he is drawn from sixteen sides. A stick can send him between two of them: then his feet go that way in thirds */ const v = r * 6; if (Math.abs(v) > 2.2) this.rel = 0; else if (Math.abs(v - this.rel * 6) > .62) this.rel = Math.max(-1, Math.min(1, Math.round(v))) / 6; } else if (Math.abs(((r - this.rel + 12) % 8) - 4) > .62) this.rel = ((Math.round(r) % 8) + 8) % 8; }
    const shot: Ask = { d, up, f, g: this.g, ph: this.g === RUN_GAIT ? up === RUN_GAIT && !body ? this.tread(d, p.x, p.z) : Math.round(this.ph * PH) % PH : /* under a blow every third one will do */ Math.round(this.ph * PH / 3) * 3 % PH, rel: this.rel, k: Math.round(this.k * 3), look: this.look, dark: this.dark }; if (!shot.k) shot.ph = this.ph > .25 && this.ph < .75 ? PH / 2 : 0;
    if (up !== this.up) {
      // If the player interrupts a recovery, start from the in-between
      // picture. Bound the history even if input changes on every tick.
      this.from = up === 'dash' || hurt ? null : this.last;
      if (this.from?.from?.from) {
        this.from = { ...this.from, from: { ...this.from.from, from: undefined } };
      }
      this.b = 0;
      if (runningCut(this.up, up)) this.bT = up === RUN_GAIT ? .165 : brace;
      else this.bT = up === 'fell' ? .035 : up === 'stab' ? .03 : blow ? .055 : p.act === 'cast' || p.act === 'raise' ? .07 : up === 'skid' ? .03 : this.up === 'dash' ? .09 : up === 'halt' ? .11 : up === 'rest' ? .36 : this.up === 'cast' || this.up === 'plant' ? .17 : this.up === 'rest' && up === 'idle' ? .24 : .13;
      this.up = up;
    }
    if (this.from) {
      this.b += dt / this.bT;
      if (this.b >= 1 || (blow || p.act === 'cast') && p.hit) this.from = null;
    }
    if (this.from) {
      const parts = up === 'rest' || this.from.up === 'rest' ? 16 : 8;
      shot.b = Math.max(1, Math.min(parts - 1, Math.round(this.b * parts))) / parts;
      shot.from = { ...this.from, d };
    }
    this.last = shot;
    this.soon = []; let ahead: Ask[] = [];
    // The painter uses spare time between requests to prepare one step
    // ahead. Hits and player input always take priority over predictions.
    if (!this.sync && this.w) {
      if (up === 'dash') {
        for (let i = f + 1; i < Math.min(f + 3, UPPER.dash.n); i++) this.soon.push({ ...shot, f: i });
      } else if (up === RUN_GAIT) {
        if (!shot.from && shot.k === 3) {
          // The pictures of the coming frames, chosen as they will be then.
          const go = dist / GAITS[RUN_GAIT].C * PH, late = Math.max(1, Math.ceil(this.cost / 1000 / Math.max(.004, dt))); let P = this.print;
          for (let i = 1; i < late + 9; i++) { const [fits, Q] = this.planted((this.ph * PH + go * i) % PH, d, p.x + dx * i, p.z + dz * i, P); P = Q; if (i >= late) ahead.push({ ...shot, ph: fits[0] }); }
          this.soon.push(...ahead.slice(0, 3));
        }
        if (p.dashes > 0) for (const i of [0, 1]) this.soon.push({
          d, up: 'dash', f: i, g: 'step', ph: this.ph > .25 && this.ph < .75 ? PH / 2 : 0, rel: 0, k: 0, dark: this.dark,
        });
        this.soon.push(...ahead);
      } else if (still && !shot.from && !shot.k) {
        this.soon.push({ ...shot, f: (f + 1) % UPPER[up].n });
      }
    }
    return this.get(shot);
  }
}
