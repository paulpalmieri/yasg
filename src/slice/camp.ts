// What the camp looks like: the gate that opens as you come near, the chest that lifts its lid, the altar whose candle burns when the next run is a hard one, the book that opens and turns its own leaves, and a name over each. Layout in src/sim/camp.ts.
import { clock, type Best } from './recap';
import { ALTAR_STEP, courtyard } from '../../tools/bake/slice/courtyard.ts';
import { at, gone, NAVE, ENTRY, type Spot, type SpotId, SPOTS } from '../sim/camp.ts'; import type { Sim } from '../sim/sim'; import type { Queue, View } from './view'; import type { Hud } from './hud'; import { GREAT_WICK, WICKS } from './wicks.ts';
type RGB = [number, number, number]; const SUN: RGB = [1.9, 1.45, .8], WARM: RGB = [1.6, .9, .4], RED: RGB = [1.7, .5, .3];
/** What is written over each: its name, one line about it for when you stand there, and whether something waits to be spent or put on. */
export type Told = Record<SpotId, { name: string; line: string; news?: boolean }>;
/** Small candles people left before the saint: where they stand, and how tall. */
const LEFT: [number, number][] = [[-34, 20], [-24, 27], [-12, 30], [30, 25], [40, 17]];
// Spill a little candlelight onto the cloth and the broken rim of the altar.
const VOTIVES: Partial<Record<SpotId, [number, number][]>> = {
  way: LEFT, bag: [[-33, 24], [-28, 27], [31, -8]],
  tier: [[-30, -12], [-34, -6], [-28, -3], [28, -15], [33, -9], [28, -6]],
  tome: [[36, 4], [39, 10]],
};
export class Yard {
  private v: View; /** How far each has answered to you, 0 to 1. */ private k = new Map<SpotId, number>(SPOTS.map(s => [s.id, 0])); /** Chosen with N, until you walk on. */ private pick = -1; near: Spot | null = null; hard = false; /** Nothing here has been used yet. */ green = true; constructor(v: View) { this.v = v; }
  onRoad = false;
  atAltar = false;
  showingBests = false;
  toggleBests() {
    this.showingBests = this.atAltar && !this.showingBests;
    return this.showingBests;
  }
  private records: [string, string][] = [];
  private stones?: (x: number, y: number) => void;
  pave() {
    const v = this.v;
    if (!this.stones) {
      const { w, h, ox, oy, colour, normals } = courtyard();
      const layer = v.R.groundLayer(w, h, colour, normals);
      this.stones = (x, y) => layer(x - ox, y - oy);
    }
    this.stones(v.sx(0), v.sy(0));
  }
  remember(b: Best) {
    this.records = [
      ['Survival', b.time ? clock(b.time) : ''], ['Enemies slain', b.slain ? String(b.slain) : ''],
      ['Best multi-kill', b.most ? String(b.most) : ''], ['Perfect dodges', b.perfect ? String(b.perfect) : ''],
      ['Highest level', b.level ? String(b.level) : ''], ['Fastest win', b.win ? clock(b.win) : ''],
    ];
  }
  /** You stand at it already: nothing has to open again. */ shown(id: SpotId) { this.k.set(id, 1); }
  reset() { this.showingBests = this.onRoad = this.atAltar = false; this.pick = -1; this.near = null; for (const s of SPOTS) this.k.set(s.id, 0); }
  /** What a press of the key would use: what you chose with N, or else what you stand at. */ get on(): Spot | null { return this.pick >= 0 ? SPOTS[this.pick] : this.near; }
  next() { this.pick = (this.pick + 1) % SPOTS.length; return SPOTS[this.pick]; }
  /** True once you have walked out through the gate. */
  tick(dt: number, S: Sim, hot: string): boolean { const p = S.p; this.onRoad = p.z < ENTRY - 56; this.atAltar = Math.hypot(p.x, p.z - NAVE) < 104; if (!this.atAltar) this.showingBests = false; if (p.moving || this.onRoad) this.pick = -1; this.near = at(p.x, p.z); for (const s of SPOTS) { const up = this.on === s || hot === s.id, k = this.k.get(s.id)!; this.k.set(s.id, Math.max(0, Math.min(1, k + (up ? dt : -dt) / .32))); } return gone(p.x, p.z); }
  draw(S: Sim, q: Queue) {
    const v = this.v, A = v.a.chars, F = v.a.fx.wick, flame = (n: number, x: number, y: number, foot: number) => v.spr(F.f[n % F.f.length][Math.floor(v.t * F.fps + n * 3) % F.n], x, y, 0, foot, 1, 3, ...v.mood.flame), edge = (s: Spot, i: number, x: number, y: number) => { const k = this.k.get(s.id)!; if (k > 0) v.line(i, x, y, y, [1, .94, .7], k); };
    if (S.p.z < NAVE + 500) {
      // One votive for each record, three on either side of the altar.
      const taper = A.taper.idle.f[0][0];
      this.records.forEach(([, value], j) => {
        const d = j % 3, z = NAVE - 14 + 13 * d;
        const x = v.sx((j < 3 ? -1 : 1) * (22 + 7 * d)), y = v.sy(z);
        v.shad(taper, x, y);
        q.push([z, () => { v.spr(taper, x, y); if (value) flame(j, x, y - 7, y); }]);
      });
      return;
    }
    for (const s of SPOTS) {
      const x = v.sx(s.x), y = v.sy(s.z), k = this.k.get(s.id)!, e = k * k * (3 - 2 * k); if (s.id === 'nave') {
        for (const m of [-1, 1]) {
          const X = v.sx(m * 49), Y = v.sy(s.z + 4);
          const f = A[m < 0 ? 'nave_pier1' : 'nave_pier3'].idle.f[0][0];
          q.push([s.z + 3, () => edge(s, f, X, Y)]);
        }
        continue;
      }
      VOTIVES[s.id]?.forEach(([a, b], n) => {
        const c = A.taper.idle.f[0][0], X = v.sx(s.x + a), Y = v.sy(s.z + b);
        v.shad(c, X, Y);
        q.push([s.z + b, () => { v.spr(c, X, Y); flame(n, X, Y - 7, Y); }]);
      });
      if (s.id === 'bag') { this.chest(x, y, s.z, e, q); continue; }
      if (s.id === 'tome') { this.tome(s, x, y, e, q, edge); continue; }
      if (s.id === 'tree' || s.id === 'way') {
        const i = A[s.id === 'tree' ? 'oak' : 'saint_head'].idle.f[0][0];
        q.push([s.z - .1, () => edge(s, i, x, y)]);
        continue;
      }
      const gate = s.id === 'gate', lift = gate ? 0 : ALTAR_STEP;
      const an = gate ? A.gate.open : this.hard ? A.altar.lit : A.altar.bare;
      const i = an.f[0][gate ? Math.round((.4 + .6 * e) * (an.n - 1)) : 0];
      const base = y - lift;
      v.shad(i, x, base); v.mass(i, x, base);
      q.push([s.z + (gate ? -1 : 3), () => {
        edge(s, i, x, base);
        v.spr(i, x, base, 0, base, 1, 0, 1, 1, 1, 4);
        const wicks = gate ? WICKS.gate : WICKS.tithe;
        wicks.forEach(([cx, cy, cz, t], j) => flame(j, x + Math.round(cx), v.sy(s.z + cz, (cy + t) * .79) + 1 - lift, base));
        if (!gate && this.hard) {
          const B = v.a.fx.fireS;
          v.spr(B.f[1][Math.floor(v.t * B.fps) % B.n], x, v.sy(s.z, GREAT_WICK.altar * .79) + 1 - lift, 0, base, 1, 3, ...v.mood.flame);
        }
      }]);
    }
  }
  // Use the print shader to scale the lid, shadow and outline together,
  // leaving the full-sized reward chest and its animation untouched.
  private chest(x: number, y: number, z: number, open: number, q: Queue) {
    const v = this.v, anim = v.a.chars.coffer.open;
    const i = anim.f[0][Math.round(open * (anim.n - 1))], f = v.a.frames[i];
    const small = (n: number) => Math.round(n * .82);
    const left = x - small(f[4]), top = y - small(f[5]), w = small(f[2]), h = small(f[3]);
    v.R.shadow(f, x, y, .6, .82);
    v.mass(i, x, y, .82);
    q.push([z + 3, () => {
      if (open) for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        v.R.push(left + dx, top + dy, w, h, f[0], f[1], 1, .94, .7, open, 10, 0, y + dy, 0, 0, 0, f[2], f[3]);
      }
      v.R.push(left, top, w, h, f[0], f[1], .79 + .17 * open, .91, 1.05, 1, 6, 0, y, 4, 0, 0, f[2], f[3]);
    }]);
  }
  /** The book opens as you come near. Then its leaves turn by themselves from time to time, and signs rise out of it. */
  private tome(s: Spot, x: number, y: number, e: number, q: Queue, edge: (s: Spot, i: number, x: number, y: number) => void) { const v = this.v, A = v.a.chars.tome, turn = v.t % 3.4 * A.leaf.fps, i = e >= 1 && turn < A.leaf.n ? A.leaf.f[0][Math.floor(turn)] : A.open.f[0][Math.round(e * (A.open.n - 1))]; v.shad(i, x, y); v.mass(i, x, y);
    q.push([s.z + 3, () => { edge(s, i, x, y); v.spr(i, x, y, 0, y, 1, 0, .92, .92, .78 + e * .22, 4); if (e < .6) return; const R = v.a.fx.rune; for (let n = 0; n < 5; n++) { const T = 3.2, t = (v.t + n * T / 5) % T / T, a = Math.min(1, t * 5, (1 - t) * 2.5) * (e - .6) / .4; if (a > .02) v.spr(R.f[0][(n * 2 + Math.floor(v.t / T + n / 5)) % R.n], x + Math.round([-19, 11, -6, 21, 2][n] + Math.sin(t * 5 + n) * 2), y - 38 - Math.round(t * 34), 0, y, a, 3, .95, .72, 1.25); } }]); }
  lamps(put: (x: number, z: number, h: number, r: number, c: RGB, i: number) => void) {
    const n = this.v.t * 9;
    if (!this.onRoad) put(0, 0, 68, 155, [.92, .92, 1.35], .6);
    if (this.onRoad) {
      put(0, NAVE - 38, 63, 135, [.6, .85, 1.65], .94);
      const lit = this.records.filter(([, value]) => value).length;
      if (lit) put(0, NAVE, 24, 97, SUN, .22 * lit + .05 * Math.sin(n));
    }
    for (const s of SPOTS) { const k = this.k.get(s.id)!; if (s.id === 'nave') put(0, ENTRY, 34, 128, [.65, .9, 1.55], .78 + k * .5); else if (s.id === 'gate') put(s.x, s.z + 30 + k * 10, 34, 150 + k * 60, SUN, .8 + k * .4 + .03 * Math.sin(n)); else if (s.id === 'way') put(s.x, s.z + 34, 30, 130, WARM, .75 + k * .3 + .04 * Math.sin(n + 2)); else if (s.id === 'bag') put(s.x, s.z + 20, 30, 90, WARM, .50 + k * .6 + .035 * Math.sin(n + 1)); else if (s.id === 'tome') put(s.x, s.z + 14, 46, 96 + k * 30, [1.05, .8, 1.5], .5 + k * .55); else if (s.id === 'tier') put(s.x, s.z + 16, this.hard ? 48 : 27, 122, this.hard ? RED : WARM, .79 + k * .35 + .05 * Math.sin(n + 4)); }
  }
  private vigil(H: Hud) {
    const v = this.v, w = 166, h = 156;
    const x = H.W - w - 12, y = Math.max(6, Math.round((H.H - h) / 2));
    H.frame(x, y, w, h);
    H.btn('recordsPanel', x, y, w, h);
    const close = H.btn('bests', x + w - 24, y + 4, 20, 20);
    v.text('x', x + w - 14, y + 9, close ? '#fff0ae' : '#baae93', 1);
    v.big('CHURCH', x + w / 2, y + 10);
    v.text('Personal bests', x + w / 2, y + 35, '#baae93', 1);
    v.rect(x + 13, y + 49, w - 26, 1, '#634121');
    this.records.forEach(([name, value], i) => {
      const Y = y + 58 + i * 15;
      v.text(name, x + 14, Y, value ? '#eee5ce' : '#9d9895');
      v.text(value || '-', x + w - 14, Y, value ? '#f6ca63' : '#9d9895', 2);
    });
  }
  /** The names. The one you stand at, or point at, says which key uses it and one line more. */
  words(H: Hud, T: Told, debug = false) {
    const v = this.v;
    if (this.onRoad) {
      if (this.atAltar) {
        const x = v.sx(0), top = v.sy(NAVE - 72, 120), floor = v.sy(NAVE, -12);
        const half = Math.round(68 * v.R.view.zoom);
        H.btn('bests', x - half, top, half * 2, floor - top);
        const label = this.showingBests ? '{r}Close records' : '{r}Personal bests';
        const w = H.richW(label) + 12, y = H.H - (H.W < 2 * w + 138 ? 54 : 24);
        const hot = H.btn('bests', 4, y, w, 20);
        H.rich(label, 10, y + 7, hot ? '#fff0ae' : '#c9c4b4');
        if (this.showingBests) this.vigil(H);
      }
      else H.rich('Church', H.W >> 1, 13, '#ffe4a0', 1, true);
      H.button('returnCamp', '{use}Return to camp', (H.W >> 1) - 61, H.H - 32, 122, 22);
    }
    const hot = SPOTS.find(s => s.id === H.hot); if (!this.onRoad) for (const s of SPOTS) {
      const t = T[s.id], x0 = v.sx(s.x), y = v.sy(s.z, s.h), me = s === hot || s === this.on;
      const left = v.sx(s.x - s.w / 2), right = v.sx(s.x + s.w / 2);
      if (right < 0 || left >= H.W || y > H.H || v.sy(s.z) < 0) continue;
      // The visible pad and the name are both part of the target. Keep the
      // name's resting spot clickable even as its description opens above it.
      const bottom = s.front ? v.sy(s.z, -s.front) : v.sy(s.z) + 6;
      H.btn(s.id, left, y - 4, right - left, bottom - y + 4);
      const L = me && t.line ? H.wrap(t.line, 128 * v.R.view.zoom) : [];
      const l = s === this.on ? `{use}${t.name}` : t.name, w = H.richW(l, true);
      const full = Math.max(w + (t.news ? 18 : 0), ...L.map(q => v.textW(q))) + 14;
      const x = Math.max(full / 2 + 3, Math.min(H.W - full / 2 - 3, x0));
      const top = s === this.near ? Math.min(y, Math.round(v.R.view.hudY(v.heroAt[1] - 56))) : y;
      const Y = Math.max(8, top - 10 - (L.length ? 4 + L.length * 11 : 0));
      const X = Math.round(x - full / 2);
      H.btn(s.id, X, Y - 6, full, Math.max(18, y - Y + 6));
      if (me) {
        const h = L.length ? 20 + L.length * 11 : 19;
        v.rect(X + 1, Y - 6, full - 2, h, '#07060c', .78);
        v.rect(X, Y - 5, full, h - 2, '#07060c', .78);
      }
      H.rich(l, x, Y, me ? '#fff0ae' : t.news ? '#f0bf48' : '#ece9d8', 1, true);
      if (t.news) { /* something waits here */ const X = Math.round(x - w / 2) - 9; [1, 3, 5, 3, 1].forEach((n, i) => { v.rect(X - (n >> 1) - 1, Y + i + 1, n + 2, 1, '#07060c'); }); [1, 3, 5, 3, 1].forEach((n, i) => v.rect(X - (n >> 1), Y + i + 1, n, 1, i < 2 ? '#fff0ae' : '#f0bf48')); } L.forEach((q, i) => v.text(q, x, Y + 14 + i * 11, '#c9c4b4', 1));
    }
    /* the way out to the options, and one hint until it has been followed once */ const o = `{menu}Options`, w = H.richW(o) + 12, hit = H.btn('options', H.W - w - 4, H.H - 24, w, 20); H.rich(o, H.W - w + 2, H.H - 17, hit ? '#fff0ae' : '#8f8a80'); if (this.green && !debug && !this.onRoad && !this.on && !hot && H.W >= 360) {
      v.text(H.dev === 'pad' ? 'Walk up to a station to use it' : 'Walk up to a station or click it', H.W >> 1, H.H - 18, '#c9c4b4', 1);
    }
  }
}
