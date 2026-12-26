// The Exorcist: every strike throws silver that bounces from one to the next, breaks when it kills, and multiplies in the mirrors his Judgment leaves. What each number is stands in ways.ts.
import { DUET } from './arms.ts'; import { gap, type En, type Sim } from './sim.ts'; import { Lore, SILVER, type Walk } from './ways.ts';
/** Something of his in the air. */
export interface Bolt { id: number; k: 'bolt' | 'shard' | 'comet' | 'home'; x: number; z: number; /** Which way it flies. */ a: number; v: number; /** How far it still flies. */ left: number; /** Bounces it still has, and has done. */ b: number; n: number; /** How much of a bolt's hit it does. */ d: number; /** It was caught before and does not come back again. */ old?: boolean; /** Thrown by the Greatsword's slam (Heavy Throw). */ heavy?: boolean; r: number; /** Whom it has just hit, whom before that, and whom it makes for. */ last: number; was: number[]; to: number; /** Seconds until it turns round for the one it just hit, when there is nobody else. */ turn: number; /** Mirrors and beams it has been through. */ glass: number[]; /** It came out of one. */ lit: boolean; t: number; met: Set<number> | null; stones: number }
export interface Mirror { id: number; x: number; z: number; t: number; T: number; /** Seconds since something flew through it. */ rang: number }
/** The sources his damage goes by. */
export const THROWN: ReadonlySet<string> = new Set(['silver', 'chip', 'meteor', 'wound', 'ray']);
/** Side of a square of floor. */ const SQ = 40, square = (x: number, z: number) => (Math.floor(x / SQ) & 31) << 5 | Math.floor(z / SQ) & 31;
const TAU = Math.PI * 2, turnTo = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export class Exorcist {
  private S: Sim; private lore = new Lore('exorcist'); bolts: Bolt[] = []; mirrors: Mirror[] = []; /** Bolts you caught and hold for the next third strike. */ hand = 0; private ids = 1; private rayT = 0; private through = -1; /** Who is alive and the beams that stand, looked up once a step and not once for every bolt. */ private live: En[] = []; /** The floor in squares, going round and round: the first of the living in each, and who comes after whom. */ private first = new Int32Array(1024); private after: number[] = []; private wide = 0; /** How far a bounce looks for the next one. */ private see = 0; private who = new Map<number, En>(); private lines: [Mirror, Mirror][] = [];
  /** For the end of a run and the checks. */ thrown = 0; bounced = 0; caught = 0; split = 0; /** Bolts that went through a mirror. */ passed = 0;
  constructor(S: Sim) { this.S = S; }
  get on() { return this.lore.on; } has(id: string) { return this.lore.has(id); } v(id: string) { return this.lore.v(id); }
  begin(w: Walk) { this.lore.begin(w); }
  /** How many you can hold, and whether you do. */ get holds() { return SILVER.hand.most + this.v('a_deep'); } get full() { return this.has('a_full') && this.hand >= this.holds; }
  /** Mirrors that can stand, and Judgments you can hold. */ get most() { return SILVER.mirror.most + (this.has('a_two') ? 1 : 0) + (this.has('a_echo') ? 1 : 0); } get casts() { return this.has('a_two') ? 2 : 1; }
  /** How much sooner you strike (Quick Wrist). */ get quick() { return this.v('a_quick') / 100; }
  /** Blows on you while your silver is in the air (Silver Skin). */ get shelter() { const s = this.v('a_skin'); return s && this.bolts.length >= SILVER.skin ? 1 - s / 100 : 1; }
  /** The two ends of each beam (Line of Light). */ get beams(): [Mirror, Mirror][] { if (!this.has('a_beam')) return []; const o: [Mirror, Mirror][] = []; for (let i = 0; i + 1 < this.mirrors.length; i++) o.push([this.mirrors[i], this.mirrors[i + 1]]); if (this.mirrors.length > 2) o.push([this.mirrors[2], this.mirrors[0]]); return o; }
  private get rain() { return this.has('a_rain') && this.S.p.wrath > 0; }
  private add(o: Partial<Bolt> & { x: number; z: number; a: number }): Bolt | null {
    if (this.bolts.length >= SILVER.cap) return null; const B = SILVER.bolt, b: Bolt = { id: this.ids++, k: 'bolt', v: B.v, left: this.far, b: B.bounce + this.v('a_bounce'), n: 0, d: 1, r: B.r, last: 0, was: [], to: 0, turn: -1, glass: [], lit: false, t: 0, met: null, stones: 0, ...o }; this.bolts.push(b); return b;
  }
  private get far() { return SILVER.bolt.far * (1 + this.v('a_far') / 100) * Math.sqrt(this.S.area()); }
  /** The nearest one it could make for: not whom it has just hit. With a direction it keeps to what lies within `cone` of it, and rather takes who stands straight ahead than who stands a little nearer. */
  private next(x: number, z: number, r: number, not: number, a?: number, cone = Math.PI, taken?: number[]): En | null {
    let b: En | null = null, bd = 1e9; for (const e of this.S.en) { if (e.dead >= 0 || e.gate || e.st === 'rise' || e.id === not) continue; const dx = e.x - x, dz = e.z - z, far = Math.min(r, bd) + e.f.r; if (dx > far || dx < -far || dz > far || dz < -far || taken?.includes(e.id)) continue;
      let d = Math.max(0, Math.hypot(dx, dz) - e.f.r); if (d >= r) continue; if (a !== undefined) { const w = Math.abs(turnTo(a, Math.atan2(dx, dz))); if (w > cone) continue; d *= 1 + 1.6 * w; } if (d < bd) { bd = d; b = e; } } return b;
  }
  /** The nearest one for a bounce, looked for square by square from where the bolt is, outwards: somebody new if there is anybody new, else one of the last few. */
  private onward(b: Bolt, r: number): En | null {
    let fresh: En | null = null, known: En | null = null, fd = r, kd = r; const cx = Math.floor(b.x / SQ), cz = Math.floor(b.z / SQ), rings = Math.ceil((r + this.wide) / SQ) + 1;
    for (let q = 0; q <= rings && (q - 1) * SQ - this.wide < fd; q++) for (let i = -q; i <= q; i++) for (let j = -q; j <= q; j += i === -q || i === q || !q ? 1 : 2 * q) for (let k = this.first[(cx + i & 31) << 5 | cz + j & 31]; k >= 0; k = this.after[k]) {
      const e = this.live[k]; if (e.dead >= 0 || e.gate || e.id === b.last) continue; const dx = e.x - b.x, dz = e.z - b.z, far = fd + e.f.r; if (dx > far || dx < -far || dz > far || dz < -far) continue; const d = Math.sqrt(dx * dx + dz * dz) - e.f.r;
      if (b.was.includes(e.id)) { if (d < kd) { kd = d; known = e; } } else if (d < fd) { fd = d; fresh = e; }
    }
    return fresh ?? known;
  }
  /** The blade has swung. */
  swung(third: boolean, a: number, big = 0) {
    if (!this.on) return; const S = this.S, p = S.p, B = SILVER.bolt, D = DUET.exorcist, full = third && big >= 1 && S.arm === 'g_hush', heavy = third && S.arm === 'g_sword';
    const held = third ? this.hand : 0, n = third ? B.fan + (S.arm === 'g_even' ? D.g_even.more : 0) + held : 1; if (held) { this.hand = 0; S.emit('handout', p.x, p.z, { n: held }); }
    const gapA = Math.min(B.spread, 2.4 / n), mid = (n - 1) / 2, taken: number[] = []; S.emit('silverthrow', p.x, p.z, { a, n, third, heavy, ring: full });
    /* those you caught fly on the outside, and only once more */ const again = new Set(Array.from({ length: n }, (_, i) => i).sort((i, j) => Math.abs(j - mid) - Math.abs(i - mid)).slice(0, held));
    for (let i = 0; i < n; i++) {
      const q = a + (i - mid) * gapA, e = this.next(p.x, p.z, this.far, 0, q, .32, taken), d = (again.has(i) ? SILVER.hand.part : 1) * (heavy ? 1 + D.g_sword.hit : 1); if (e) taken.push(e.id); this.thrown++;
      this.add({ x: p.x + Math.sin(q) * 14, z: p.z + Math.cos(q) * 14, a: e ? Math.atan2(e.x - p.x, e.z - p.z) : q, to: e?.id ?? 0, d, ...(again.has(i) ? { old: true } : null), ...(heavy ? { heavy } : null) });
    }
    /* all round, starting between two of the fan (Shatter Ring) */ if (full) for (let k = 0; k < D.g_hush.n; k++) { const q = a + (k + .5) / D.g_hush.n * TAU; this.thrown++; this.add({ x: p.x + Math.sin(q) * 18, z: p.z + Math.cos(q) * 18, a: q }); }
  }
  /** A Judgment has fallen here: a mirror stands up. */
  judged(x: number, z: number) {
    if (!this.on) return; const S = this.S, A = S.arena; if (A) { const d = Math.hypot(x - A.x, z - A.z), m = S.rim - 26; if (d > m) { x = A.x + (x - A.x) / d * m; z = A.z + (z - A.z) / d * m; } }
    while (this.mirrors.length >= this.most) { const o = this.mirrors.shift()!; S.emit('mirrorgone', o.x, o.z, { broke: false }); } this.mirrors.push({ id: this.ids++, x, z, t: 0, T: (SILVER.mirror.last + this.v('a_glass')) * S.last(), rang: 9 }); S.emit('mirror', x, z, { r: SILVER.mirror.r });
  }
  /** Every step of a dash: through a mirror, and it breaks into eight bolts (Through the Glass). */
  pass() { if (!this.has('a_step')) return; const S = this.S, p = S.p, i = this.mirrors.findIndex(m => m.t > .25 && Math.hypot(m.x - p.x, m.z - p.z) < SILVER.mirror.r); if (i < 0 || this.through === S.m.dashes) return; this.through = S.m.dashes; const m = this.mirrors.splice(i, 1)[0]; p.dashes = Math.min(S.maxDash, p.dashes + 1); S.emit('mirrorgone', m.x, m.z, { broke: true }); for (let k = 0; k < SILVER.ring.n; k++) { const a = p.a + k / SILVER.ring.n * TAU; this.add({ x: m.x + Math.sin(a) * 10, z: m.z + Math.cos(a) * 10, a, lit: true, glass: [m.id], d: 1 + this.v('a_shine') / 100 }); } }
  private splinters(e: En, a: number, n: number) { const S = this.S, H = SILVER.shard; if (!n) return; this.split += n; S.emit('splinters', e.x, e.z, { a, n }); for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * (H.spread / n) + (S.rnd() - .5) * .3; this.add({ k: 'shard', x: e.x, z: e.z, a: q, v: H.v, left: H.far * (1 + this.v('a_far') / 100), b: this.v('a_fine'), d: H.part * (1 + this.v('a_sharp') / 100), r: H.r, last: e.id }); } }
  private strike(b: Bolt, e: En) {
    const S = this.S, B = SILVER.bolt, shard = b.k === 'shard', src = b.k === 'comet' ? 'meteor' : shard ? 'chip' : 'silver', crit = S.rnd() < S.crit() + this.v('a_eye') / 100, more = 1 + this.v('a_heavy') / 100, fresh = 1 / (1 + b.n); /* the first enemy gets the whole weight and blessing of it, each later one less */ b.last = e.id;
    S.emit('silverhit', e.x, e.z, { a: b.a, of: b.k, n: b.n, en: e.id, crit }); S.hurtFoe(e, B.hit * b.d * more * S.edge(), src, { crit, stag: B.stag * (b.k === 'comet' ? 2 : shard ? .5 * fresh : fresh), push: B.push * (shard ? .4 : 1), fx: e.x - Math.sin(b.a) * 10, fz: e.z - Math.cos(b.a) * 10 }); if (e.dead < 0) S.carry(e, (shard ? SILVER.shard.share : B.share * Math.min(1, b.d)) * fresh);
    const died = e.dead >= 0; if (died && (!shard || this.has('a_dust')) || crit && !shard && this.has('a_crit')) this.splinters(e, b.a, this.v('a_split'));
    const w = this.v('a_wound'); if (w && !died && !shard) { const q = e.silver; if (q && q.t > S.t) { q.n++; q.t = S.t + SILVER.wound.last; if (q.n >= SILVER.wound.n) { e.silver = undefined; const r = SILVER.wound.r * S.area(); S.emit('woundopen', e.x, e.z, { r, en: e.id }); for (const o of S.around(e.x, e.z, r)) S.hurtFoe(o, w * S.edge(), 'wound', { stag: 1.5, push: 40, fx: e.x, fz: e.z }); } } else e.silver = { n: 1, t: S.t + SILVER.wound.last }; }
  }
  /** It has hit somebody. Where to now? */
  private bounce(b: Bolt, e: En) {
    if (this.has('a_comet') && b.k === 'bolt' && b.n >= SILVER.comet.bounces) { this.kindle(b); return; } const rain = this.rain && b.n < 16; if (b.b <= 0 && !rain) { this.spent(b); return; } if (!rain) b.b--; b.n++; b.turn = -1; this.bounced++; { /* so much more for each bounce, not more and more */ const g = this.v('a_gain') / 100; b.d *= SILVER.bolt.fade * (1 + g * b.n) / (1 + g * (b.n - 1)); } b.left = Math.max(b.left, SILVER.bolt.see + 30);
    b.was = b.was.length < 3 ? [e.id, ...b.was] : [e.id, b.was[0], b.was[1]]; /* on through the crowd, and back to somebody it knows only when there is nobody new */ const o = this.onward(b, this.see); if (o) { b.a = Math.atan2(o.x - b.x, o.z - b.z); b.to = o.id; } else if (e.dead < 0) { /* nobody else: on past, and back */ b.to = 0; b.turn = SILVER.bolt.hook; b.d *= SILVER.bolt.alone; } else b.to = 0; this.S.emit('bounce', b.x, b.z, { a: b.a, n: b.n, of: b.k, id: b.id, lit: b.lit });
  }
  /** Which way a comet goes: towards the one behind and before whom the most others stand. */
  private lane(b: Bolt, r: number, far: number) {
    let best: number | null = null, most = 0; const L: En[] = []; for (const e of this.live) if (e.dead < 0 && !e.gate && Math.abs(e.x - b.x) < far && Math.abs(e.z - b.z) < far) L.push(e);
    for (let i = 0; i < 16; i++) { /* sixteen ways are as good as all of them */ const a = i / 16 * TAU, s = Math.sin(a), c = Math.cos(a); let n = 0; for (const e of L) { const x = e.x - b.x, z = e.z - b.z, on = x * s + z * c; if (on > 0 && on < far && Math.abs(x * c - z * s) < r + e.f.r) n += e.id === b.last ? .4 : 1; } if (n > most) { most = n; best = a; } } return best;
  }
  private kindle(b: Bolt) { const S = this.S, C = SILVER.comet, o = this.next(b.x, b.z, C.far, b.last); b.k = 'comet'; b.v = C.v; b.r = C.r * S.area(); b.d *= C.more; /* alone with one enemy, it goes through him at once */ b.met = new Set(o ? [b.last] : []); b.left = C.far; b.to = 0; b.turn = -1; if (o) b.a = this.lane(b, b.r, C.far) ?? Math.atan2(o.x - b.x, o.z - b.z); S.emit('cometup', b.x, b.z, { a: b.a, id: b.id }); }
  /** It has nothing left. With Catch it comes back. */
  private spent(b: Bolt) { if (b.k !== 'shard' && !b.old && this.has('a_catch')) { if (b.k === 'comet') { b.met = new Set(); b.left = -1; } else { b.k = 'home'; b.v = SILVER.hand.v; } b.to = 0; b.t = 0; b.turn = -1; } else { b.t = 1e9; if (b.k !== 'shard') this.S.emit('boltgone', b.x, b.z, { a: b.a, id: b.id }); } }
  private back(b: Bolt) { b.t = 1e9; const was = this.full; if (this.hand < this.holds) this.hand++; this.caught++; this.S.emit('silvercaught', this.S.p.x, this.S.p.z, { n: this.hand, full: !was && this.hand >= this.holds }); }
  /** `dt` is the hero's time. */
  step(dt: number) {
    if (!this.on) return; const S = this.S; for (const m of this.mirrors) { m.t += dt; m.rang += dt; if (m.t >= m.T) S.emit('mirrorgone', m.x, m.z, { broke: false }); } this.mirrors = this.mirrors.filter(m => m.t < m.T); this.shine(dt); if (!this.bolts.length) return; this.live.length = 0; this.wide = 0; this.who.clear(); this.first.fill(-1); for (const e of S.en) if (e.dead < 0 && e.st !== 'rise') { const c = square(e.x, e.z); this.after[this.live.length] = this.first[c]; this.first[c] = this.live.length; this.live.push(e); this.who.set(e.id, e); this.wide = Math.max(this.wide, e.f.r); } this.lines = this.beams; this.see = SILVER.bolt.see * Math.sqrt(S.area());
    for (let k = 0, m = this.bolts.length; k < m; k++) { const b = this.bolts[k]; b.t += dt; const far = b.v * dt, n = Math.max(1, Math.ceil(far / 7)); for (let i = 0; i < n && b.t < 1e8; i++) this.fly(b, far / n, dt / n); } this.bolts = this.bolts.filter(b => b.t < 9);
  }
  /** The run is over: what is in the air flies on and falls, and the mirrors go out. */
  rest(dt: number) { if (!this.on) return; for (const b of this.bolts) { b.t += dt; b.x += Math.sin(b.a) * b.v * dt; b.z += Math.cos(b.a) * b.v * dt; b.left -= b.v * dt; } this.bolts = this.bolts.filter(b => b.left > 0 && b.t < 9); for (const m of this.mirrors) { m.t += dt * 2; m.rang += dt; if (m.t >= m.T) this.S.emit('mirrorgone', m.x, m.z, { broke: false }); } this.mirrors = this.mirrors.filter(m => m.t < m.T); }
  private fly(b: Bolt, l: number, dt: number) {
    const S = this.S, p = S.p; if (b.k === 'home' || b.k === 'comet' && b.left < 0) { /* it swings round to you, wide at first and then tighter and tighter */ if (Math.hypot(p.x - b.x, p.z - b.z) < SILVER.hand.near) { this.back(b); return; } this.steer(b, p.x, p.z, 11 + b.t * 46, dt); }
    if (b.turn > 0 && (b.turn -= dt) <= 0) { /* past the only one there is: round in a tight loop and back into him */ const e = this.who.get(b.last); if (e && e.dead < 0) { b.to = e.id; b.last = 0; b.turn = 0; } else b.turn = -1; }
    if (b.to && b.turn <= 0) { const e = this.who.get(b.to); if (e && e.dead < 0) { if (b.turn === -1) this.steer(b, e.x, e.z, 9, dt); else { b.turn -= dt; this.steer(b, e.x, e.z, 20 - b.turn * 90, dt); } } else { b.to = 0; b.turn = -1; } }
    const x0 = b.x, z0 = b.z; b.x += Math.sin(b.a) * l; b.z += Math.cos(b.a) * l; if (b.k === 'home') return; if (b.left >= 0 && (b.left -= l) <= 0) { b.left = 0; this.spent(b); return; }
    for (const m of this.mirrors) if (m.t > .15 && !b.glass.includes(m.id) && Math.hypot(m.x - b.x, m.z - b.z) < SILVER.mirror.r && b.k !== 'comet') { this.pane(b, m); return; }
    for (const [q, w] of this.lines) { const id = -(q.id * 1000 + w.id); if (b.k === 'comet' || b.glass.includes(id)) continue; const s = (x: number, z: number) => (w.x - q.x) * (z - q.z) - (w.z - q.z) * (x - q.x), dx = w.x - q.x, dz = w.z - q.z, u = ((b.x - q.x) * dx + (b.z - q.z) * dz) / (dx * dx + dz * dz || 1); if (u < 0 || u > 1 || s(x0, z0) > 0 === s(b.x, b.z) > 0) continue; b.glass.push(id); const c = this.add({ ...b, id: this.ids++, a: b.a + .3, glass: [...b.glass], to: 0 }); b.a -= .3; b.to = 0; if (c) S.emit('halved', b.x, b.z, { a: b.a, id: b.id }); }
    if (this.has('a_stone') && b.stones < 4 && b.k === 'bolt') { let nx = 0, nz = 0; for (const o of S.touch(b.x, b.z)) { const [x, z] = gap(o, b.x, b.z), d = Math.hypot(x, z); if (d < o.r + 3 && d > .01 && x * Math.sin(b.a) + z * Math.cos(b.a) < 0) { nx = x / d; nz = z / d; } } const A = S.arena; if (A) { const x = b.x - A.x, z = b.z - A.z, d = Math.hypot(x, z); if (d > S.rim - 6) { nx = -x / d; nz = -z / d; } } if (nx || nz) { b.stones++; b.n++; b.turn = -1; b.d *= SILVER.stone; b.last = 0; b.left = Math.max(b.left, SILVER.bolt.see); const e = this.next(b.x, b.z, SILVER.bolt.see * 1.3, 0, Math.atan2(nx, nz), 1.7); if (e) { b.a = Math.atan2(e.x - b.x, e.z - b.z); b.to = e.id; } else { const q = 2 * (Math.sin(b.a) * nx + Math.cos(b.a) * nz); b.a = Math.atan2(Math.sin(b.a) - q * nx, Math.cos(b.a) - q * nz); b.to = 0; } b.x += nx * 4; b.z += nz * 4; S.emit('offstone', b.x, b.z, { a: b.a, id: b.id }); } }
    /* only those who stand in the squares it touches */ const far = b.r + this.wide + 9, i1 = Math.floor((b.x + far) / SQ), j1 = Math.floor((b.z + far) / SQ), j0 = Math.floor((b.z - far) / SQ);
    for (let i = Math.floor((b.x - far) / SQ); i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = this.first[(i & 31) << 5 | j & 31]; k >= 0; k = this.after[k]) {
      const e = this.live[k], dx = e.x - b.x, dz = e.z - b.z, near = b.r + e.f.r; if (dx * dx + dz * dz > near * near || e.dead >= 0 || e.id === b.last && !b.met || b.met?.has(e.id)) continue; if (b.met) { b.met.add(e.id); this.strike(b, e); continue; }
      this.strike(b, e); if (b.k === 'shard' && b.b <= 0) { b.t = 1e9; return; } this.bounce(b, e); return;
    }
  }
  /** Turns towards a place, at most so fast. */
  private steer(b: Bolt, x: number, z: number, rate: number, dt: number) { const q = turnTo(b.a, Math.atan2(x - b.x, z - b.z)), m = rate * dt; b.a += Math.max(-m, Math.min(m, q)); }
  /** Through a mirror: one goes in, three come out, each towards somebody. With Echo they come out of every mirror. */
  private pane(b: Bolt, m: Mirror) {
    const S = this.S, M = SILVER.mirror; if (this.bolts.length + M.split > SILVER.cap) { /* no room for three: it goes on alone */ b.glass.push(m.id); m.rang = 0; return; } const out = this.has('a_echo') ? this.mirrors.filter(q => q.t > .15) : [m], ids = [...b.glass, ...out.map(q => q.id)], d = b.d * (b.lit ? 1 : 1 + this.v('a_shine') / 100); b.t = 1e9; m.rang = 0; this.passed++;
    for (const q of out) { q.rang = 0; const taken: number[] = []; S.emit('through', q.x, q.z, { a: b.a, n: M.split, id: b.id, first: q === m }); for (let i = 0; i < M.split; i++) { const a = b.a + (i - (M.split - 1) / 2) * M.spread, e = this.next(q.x, q.z, this.far, 0, a, .8, taken) ?? null; if (e) taken.push(e.id); this.add({ ...b, id: this.ids++, x: q.x, z: q.z, a: e ? Math.atan2(e.x - q.x, e.z - q.z) : a, to: e?.id ?? 0, d, t: 0, last: 0, was: [], turn: -1, lit: true, glass: [...ids], left: Math.max(b.left, SILVER.bolt.see) }); } }
  }
  /** What the beams burn. */
  private shine(dt: number) { const S = this.S, B = SILVER.beam; if ((this.rayT -= dt) > 0) return; const L = this.beams; if (!L.length) return; this.rayT = B.every; for (const e of S.en) { if (e.dead >= 0 || e.gate || e.st === 'rise') continue; for (const [q, w] of L) { const dx = w.x - q.x, dz = w.z - q.z, l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((e.x - q.x) * dx + (e.z - q.z) * dz) / l2)); if (Math.hypot(e.x - q.x - dx * u, e.z - q.z - dz * u) > e.f.r + B.w) continue; S.hurtFoe(e, B.hit * S.edge(), 'ray', { soft: true }); break; } } }
}
