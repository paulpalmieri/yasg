// What Evensong and The Long Silence leave in the air and on the floor.
import { Img } from '../png.ts'; import { Cel, type P } from '../cel.ts'; import { clamp, lerp, rng, TAU } from '../math.ts'; import { type Fx, FXR } from '../fx.ts';
const done = (col: Img, ox: number, oy: number): Fx => ({ col, ox, oy }), SP = .616, SLAB = ['#0d0b14', '#262a37', '#3b4252', '#596273', '#868f97', '#b3b8b6'];
/** Bone, for the overhead arc of The Long Silence, and the same for its crater: from cold stone to white hot. */
export const BONE = FXR.L.slash; const COOL = ['#08060d', '#2a2934', '#5b5a64', '#a19e95', '#dcd7c6', '#fffdf2', '#ffffff'];
/** The lunge: a needle of dusk along the way you went, `d` one of 16 headings. The point runs ahead, then the light splits from the back and closes up behind you. */
export function lance(d: number, f: number, m = 1): Fx {
  const D = FXR.E.slash, L = 142 * m, S = Math.ceil(L + 10) * 2, H = Math.ceil((L + 10) * SP + 8) * 2, c = new Cel(S, H), ox = S / 2, oy = H / 2, yaw = d / 16 * TAU, sx = Math.sin(yaw), cz = Math.cos(yaw), at = (u: number, w: number): P => [ox + u * sx + w * cz, oy + (u * cz - w * sx) * SP, 1];
  const tip = [.46, .84, 1, 1, 1, 1][f] * L, tail = [.02, .05, .1, .3, .56, .78][f] * L, fat = [1, 1.05, 1, .74, .46, .24][f] * 9.5 * Math.sqrt(m), l = tip - tail;
  const blade = (col: string, k: number, a = 0, b = 1) => c.part(1, col, [at(tail + l * a, 0), at(tail + l * lerp(a, b, .45), -fat * k * .55), at(tail + l * lerp(a, b, .74), -fat * k), at(tail + l * lerp(a, b, .9), -fat * k * .52), at(tail + l * b, 0), at(tail + l * lerp(a, b, .9), fat * k * .52), at(tail + l * lerp(a, b, .74), fat * k), at(tail + l * lerp(a, b, .45), fat * k * .55)], 1);
  // three pairs of strokes beside it. The outer pair runs where the cut really ends
  const side = [[15.5, .1, .5], [19, .34, .72], [12.5, .52, .88]]; side.forEach(([w, a, b], i) => { const go = clamp((f - i * .5 + .6) / 2), from = lerp(a, b, clamp((f - 1.6 - i * .3) / 3)) * L, to = lerp(a, b, go) * L; if (to - from < 7) return; for (const g of [-1, 1]) { c.part(1, D[f > 3 ? 0 : 1], [at(from, g * w * m), at(lerp(from, to, .7), g * (w - 1.5) * m), at(to, g * w * m), at(lerp(from, to, .7), g * (w + 1.5) * m)], 1); if (f < 4) c.part(1, D[2], [at(lerp(from, to, .3), g * w * m), at(lerp(from, to, .75), g * (w - .8) * m), at(to, g * w * m), at(lerp(from, to, .75), g * (w + .8) * m)], 1); } });
  if (f < 3) { blade(D[1], 1); blade(D[2], .76, .04, .99); blade(D[3], .5, .16, .97); blade(D[4], .3, .3, .95); }
  else { blade(D[f > 3 ? 0 : 1], 1); blade(D[f > 4 ? 1 : 2], .66, .08, .98); if (f < 5) blade(D[3], .34, .3, .97); /* it opens from the back like a seam */ const cut = [.56, .7, .8][f - 3], w = fat * [.42, .5, .55][f - 3], q: P[] = [at(tail - 4, 0), at(tail + l * cut * .5, -w), at(tail + l * cut, 0), at(tail + l * cut * .5, w)], hole = new Cel(S, H).part(1, '#000000', q, 1); for (let i = 0; i < c.c.length; i++) if (hole.c[i]) c.c[i] = null; }
  return done(c.img(), ox, oy);
}
const SEEDS = [118, 124, 113];
/** The floor under a slam of The Long Silence, as far as the blow reaches. The paving breaks into plates: wide gaps and sunken pieces where the blade struck, hairlines at the rim. White for an instant, then cold. */
export function crater(v: number, f: number, R: number): Fx {
  const S = Math.ceil(R + 8) * 2, H = Math.ceil((R + 8) * SP + 4) * 2, im = new Img(S, H), ox = S / 2, oy = H / 2, r = rng(v = SEEDS[v] ?? v), m = Math.sqrt(R / 88), reach = [.55, 1, 1, 1, 1, 1, .78, .5][f];
  // the middles of the plates, in rings that widen outwards, so the pieces are small where the blow was hardest
  const C: { x: number; z: number; sunk: boolean }[] = [{ x: 0, z: 0, sunk: true }]; [[.24, 6], [.56, 9], [.98, 12]].forEach(([k, n], ring) => { const o = r() * TAU; for (let i = 0; i < n; i++) { const a = o + (i + (r() - .5) * .8) / n * TAU, q = R * k * (.78 + r() * .44); C.push({ x: Math.cos(a) * q, z: Math.sin(a) * q, sunk: ring < 1 }); } });
  const keep = new Map<number, number>(), seam = (a: number, b: number) => { const k = Math.min(a, b) * 64 + Math.max(a, b); if (!keep.has(k)) keep.set(k, rng(k * 7 + v * 31 + 3)()); return keep.get(k)!; };
  // how wide a gap is open there, or less than nothing where the stone held. A break only reaches the rim here and there
  const Z = new Int8Array(S * H).fill(-1), T = new Int8Array(S * H).fill(-1), fat = [1.3, 1.15, 1, 1, .95, .9, .75, .55][f];
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const X = x + .5 - ox, Y = (y + .5 - oy) / SP, d = Math.hypot(X, Y); if (d > R * reach) continue; let a = -1, b = -1, da = 1e9, db = 1e9; for (let i = 0; i < C.length; i++) { const vx = X - C[i].x, vz = Y - C[i].z, c = Math.hypot(C[i].x, C[i].z) || 1, out = i ? (vx * C[i].x + vz * C[i].z) / c : 0, q = Math.sqrt(Math.max(0, vx * vx + vz * vz - out * out * .66)); /* plates are longer outwards than they are wide */ if (q < da) { b = a; db = da; a = i; da = q; } else if (q < db) { b = i; db = q; } }
    const k = d / R, w = lerp(3.4, .75, Math.pow(k, .55)) * m * fat, gone = k > .5 && seam(a, b) < (k - .5) * 1.35, L = Math.hypot(C[a].x - C[b].x, C[a].z - C[b].z) || 1, off = (db * db - da * da) / (2 * L);
    if (!gone && off < Math.max(.62, w)) Z[y * S + x] = off < w * .4 ? 2 : 1; else if (C[a].sunk) T[y * S + x] = 1;
  }
  // a break that touches nothing is not a break
  const join = new Uint8Array(S * H), todo = [Math.floor(oy) * S + Math.floor(ox)]; join[todo[0]] = 1; while (todo.length) { const i = todo.pop()!; for (const j of [i - 1, i + 1, i - S, i + S, i - S - 1, i - S + 1, i + S - 1, i + S + 1]) if (j >= 0 && j < S * H && !join[j] && (Z[j] >= 0 || T[j] >= 0)) { join[j] = 1; todo.push(j); } } for (let i = 0; i < S * H; i++) if (!join[i]) Z[i] = -1;
  // gap, deep gap and sunken plate, frame by frame: it goes white from the middle, and what is left is a hole in the floor
  const gap = [5, 6, 5, 4, 3, 1, 0, 0][f], deep = [6, 6, 6, 5, 4, 2, 0, 0][f], plate = [5, 4, 3, 2, 1, 1, 1, -1][f];
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) { const i = y * S + x, k = Z[i], d = Math.hypot(x + .5 - ox, (y + .5 - oy) / SP) / R, cool = d > .78 ? 2 : d > .5 ? 1 : 0; if (k >= 0) im.hex(x, y, COOL[clamp((k > 1 ? deep : gap) - cool, 0, 6)]); else if (T[i] >= 0 && plate >= 0) im.hex(x, y, COOL[plate]); else if (f > 1 && y > 0 && Z[i - S] >= 0 && d < .92) im.hex(x, y, f < 6 ? SLAB[3] : SLAB[2]); }
  return done(im, ox, oy);
}
/** The moment the blade is as heavy as it gets: one hard cross of light on its point. */
export function glint(f: number): Fx { const c = new Cel(47, 47), o = 23.5, L = [9, 21, 15, 7][f], w = [3, 3.4, 2, 1.2][f]; const star = (col: string, k: number) => { for (let i = 0; i < 4; i++) c.spike(1, col, o, o, i * Math.PI / 2, 0, L * k * (i % 2 ? .72 : 1), w * k); }; if (f < 3) star(COOL[3], 1.12); star(COOL[4], 1); star('#ffffff', .72); return done(c.img(), 23, 23); }
