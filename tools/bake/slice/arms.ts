// What the Rapier and The Claymore leave in the air and on the floor.
import { Img } from '../png.ts'; import { Cel, type P } from '../cel.ts'; import { clamp, lerp, noise, rng, TAU } from '../math.ts'; import { type Fx, FXR } from '../fx.ts';
const done = (col: Img, ox: number, oy: number): Fx => ({ col, ox, oy }), SP = .616, SLAB = ['#0d0b14', '#262a37', '#3b4252', '#596273', '#868f97', '#b3b8b6'];
/** Bone, for the overhead arc of The Claymore, and light from cold to white hot. */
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
/** What a pixel of a broken floor is made of. The renderer knows the colour of each and how much of the floor still shows through it (`BROKE` in `src/gl.ts`): the same order there. */
const M = { face: 0, low: 1, sunk: 2, gap: 3, deep: 4, wall: 5, foot: 6, lip: 7, edge: 8, lit: 9, chip: 10, shade: 11, dust: 12, haze: 13 } as const;
/** The floor under a slam of the Claymore or a Judgment, as far as the blow reaches. This is no picture but a plan of the damage: red says what lies there (`M`, sixteen apart) and, in between, how late the break gets there (0 to 15), green and blue which way the stone faces, as in a sheet of normals. So the floor that is really there breaks, whatever it is, and torches light it. */
export function rent(v: number, R: number): Fx {
  const S = Math.ceil(R + 9) * 2, H = Math.ceil((R + 9) * SP + 5) * 2, ox = S / 2, oy = H / 2, r = rng(211 + v * 37), m = Math.sqrt(R / 88), N = S * H;
  // the middles of the plates, in rings that widen outwards, so the pieces are small where the blow was hardest. Each leans towards the hole or is levered up by it
  interface Plate { x: number; z: number; k: number; gx: number; gz: number; low: number } const C: Plate[] = [{ x: 0, z: 0, k: 0, gx: 0, gz: 0, low: 2 }];
  for (const [k, n] of [[.2, 5], [.46, 8], [.78, 11], [1.14, 13]]) { const o = r() * TAU; for (let i = 0; i < n; i++) { const a = o + (i + (r() - .5) * .75) / n * TAU, q = k * (.84 + r() * .32), up = q < .5 ? .5 : q < .95 ? -.34 : 0, g = up * (.55 + r() * .9), w = (r() - .5) * .5 * (1.15 - Math.min(1, q)); C.push({ x: Math.cos(a) * q * R, z: Math.sin(a) * q * R, k: q, gx: Math.cos(a) * g - Math.sin(a) * w, gz: Math.sin(a) * g + Math.cos(a) * w, low: q < .32 ? 2 : q < .58 && r() < .7 ? 1 : 0 }); } }
  const fate = new Map<number, number>(), seam = (a: number, b: number) => { const k = Math.min(a, b) * 64 + Math.max(a, b); if (!fate.has(k)) fate.set(k, rng(k * 7 + v * 31 + 3)()); return fate.get(k)!; };
  // where the floor has come apart. The breaks are ragged, wide by the hole, a hair at the rim, and only here and there one runs all the way
  const own = new Int16Array(N).fill(-1), gap = new Uint8Array(N), far = (x: number, y: number) => Math.hypot(x + .5 - ox, (y + .5 - oy) / SP) / R;
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const X0 = x + .5 - ox, Z0 = (y + .5 - oy) / SP, k = Math.hypot(X0, Z0) / R; if (k > 1.02) continue; const X = X0 + (noise(X0 * .16, Z0 * .16, 5 + v) - .5) * 7 * m, Z = Z0 + (noise(X0 * .16, Z0 * .16, 25 + v) - .5) * 7 * m;
    let a = 0, b = 0, da = 1e9, db = 1e9; for (let i = 0; i < C.length; i++) { const dx = X - C[i].x, dz = Z - C[i].z, c = Math.hypot(C[i].x, C[i].z) || 1, out = i ? (dx * C[i].x + dz * C[i].z) / c : 0, q = Math.sqrt(Math.max(0, dx * dx + dz * dz - out * out * .6)); if (q < da) { b = a; db = da; a = i; da = q; } else if (q < db) { b = i; db = q; } }
    const L = Math.hypot(C[a].x - C[b].x, C[a].z - C[b].z) || 1, off = (db * db - da * da) / (2 * L), s = seam(a, b), wide = lerp(3.3, .5, Math.pow(Math.min(1, k), .6)) * m * (.7 + s * .6) + (noise(X0 * .5, Z0 * .5, 45 + v) - .5) * .9;
    own[y * S + x] = a; if (!(k > .45 && s < (k - .45) * 1.5) && off < Math.max(k < .8 ? .7 : .56, wide)) gap[y * S + x] = 1;
  }
  const todo: number[] = []; for (let y = -3; y <= 3; y++) for (let x = -4; x <= 4; x++) todo.push((oy + y) * S + ox + x);
  return ruin({ S, H, ox, oy, m, r, own, gap, C, from: todo, far, tall: k => lerp(4.4, 1, Math.min(1, k * 1.25)), n: Math.round(9 + R * .34),
    sand: (X, Z, k) => { const a = Math.atan2(Z, X); return noise(Math.cos(a) * 5.5 + 9, Math.sin(a) * 5.5 + 9, 65 + v) * .75 + noise(X * .11, Z * .11, 85 + v) * .4 - Math.abs(k - .5) * .62; },
    stone: () => { const a = r() * TAU, k = Math.pow(r(), .8) * .92; return [Math.cos(a) * k * R, Math.sin(a) * k * R, k]; },
    late: (x, y) => far(x, y) * .92 + (noise(x * .13, y * .2, 105 + v) - .5) * .2 });
}
/** The floor under the third strike of the Greatsword: torn open from under the blade and away from you, `d` one of 16 headings. A plan of the damage like `rent`. The paving stands up along both sides of the tear, and side breaks leave it the way the blade went. */
export function rend(d: number, g = 1): Fx {
  const L = 88 * g, u0 = 17, S = Math.ceil(L + 14) * 2, H = Math.ceil((L + 14) * SP + 4) * 2, ox = S / 2, oy = H / 2, m = Math.sqrt(g), N = S * H, yaw = d / 16 * TAU, sx = Math.sin(yaw), cz = Math.cos(yaw), r = rng(631 + d * 17), flat = (x: number, y: number): [number, number] => { const X = x + .5 - ox, Z = (y + .5 - oy) / SP; return [X * sx + Z * cz, X * cz - Z * sx]; };
  // the spine: a few long straight breaks, never a wobble. `mid` is where it runs, `half` how far it gapes to each side, `wide` how far the paving beside it is loose
  const knot: [number, number][] = [[u0 - 4, 0]]; for (let i = 1, q = r() < .5 ? 1 : -1; i <= 6; i++, q = -q) knot.push([u0 + (L - u0) * i / 6 + (i < 6 ? (r() - .5) * 6 : 0), i < 6 ? q * (3 + r() * 3) * m : 0]);
  const part = (u: number) => (u - u0) / (L - u0), mid = (u: number) => { for (let i = 1; i < 7; i++) if (u <= knot[i][0]) return lerp(knot[i - 1][1], knot[i][1], clamp((u - knot[i - 1][0]) / (knot[i][0] - knot[i - 1][0]))); return 0; };
  const half = (t: number) => t < -.05 || t > 1 ? 0 : (t < .16 ? .3 + (t + .05) / .21 * .7 : Math.pow(1 - (t - .16) / .84, .62)) * 6.2 * m, wide = (t: number) => (t < .2 ? lerp(15, 37, clamp((t + .1) / .3)) : lerp(37, 15, clamp((t - .2) / .8))) * m;
  // two rows of plates on each side. They are laid out as if the side breaks ran straight across, and `SLANT` leans those forward
  const SLANT = .62, C: (Slab & { u: number; w: number })[] = []; for (const side of [-1, 1]) for (const row of [0, 1]) { const n = Math.round((row ? 3.4 : 4.4) * m); for (let i = 0; i < n; i++) { const t = (i + .5 + (r() - .5) * .62) / n * 1.12 - .06, down = !row && r() < .3, lean = row ? 0 : (down ? .62 : -.5) * (.6 + r() * .8) * side, turn = row ? 0 : (r() - .5) * .5; C.push({ u: u0 + t * (L - u0), w: side * wide(t) * (row ? .78 : .26), gx: cz * lean + sx * turn, gz: -sx * lean + cz * turn, low: down ? t < .5 ? 2 : 1 : 0 }); } }
  // at every bend one long break runs straight on, the way the blade went. They get shorter towards the end
  const arms: [number, number, number, number, number, number][] = []; for (let i = 1; i < 6; i++) { const q = Math.sign(knot[i][1]), l = [0, 30, 27, 21, 15, 10][i] * m * (.7 + r() * .55), a = q * (.72 + r() * .4), b = a - q * (.25 + r() * .3), [u, w] = knot[i], U = u + Math.cos(a) * l * .55, W = w + Math.sin(a) * l * .55; arms.push([u, w, U, W, 1.75, 1.05], [U, W, U + Math.cos(b) * l * .55, W + Math.sin(b) * l * .55, 1.05, .3]); }
  const near = (u: number, w: number) => { let best = -9; for (const [a, b, c, e, h0, h1] of arms) { const x = c - a, y = e - b, t = clamp(((u - a) * x + (w - b) * y) / (x * x + y * y)); best = Math.max(best, lerp(h0, h1, t) * Math.sqrt(m) - Math.hypot(u - a - x * t, w - b - y * t)); } return best; };
  const fate = new Map<number, number>(), seam = (a: number, b: number) => { const k = Math.min(a, b) * 64 + Math.max(a, b); if (!fate.has(k)) fate.set(k, rng(k * 7 + d * 31 + 5)()); return fate.get(k)!; };
  const far = (x: number, y: number) => { const [u, w] = flat(x, y), t = part(u); return Math.hypot(Math.max(0, t - .08) * 1.03, Math.max(0, -t) * 5, Math.abs(w) / wide(t)); }, own = new Int16Array(N).fill(-1), gap = new Uint8Array(N), from: number[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const [U, W] = flat(x, y), k = far(x, y); if (k > 1.05) continue; const i = y * S + x, u = U + (noise(U * .15, W * .15, 5 + d) - .5) * 7 * m, w = W + (noise(U * .15, W * .15, 25 + d) - .5) * 5 * m, off = w - mid(u), side = off < 0 ? -1 : 1, v = u - Math.abs(off) * SLANT;
    let a = -1, b = -1, da = 1e9, db = 1e9; for (let j = 0; j < C.length; j++) { if (C[j].w * side < 0) continue; const q = Math.hypot(v - C[j].u, (off - C[j].w) * .8); if (q < da) { b = a; db = da; a = j; da = q; } else if (q < db) { b = j; db = q; } }
    own[i] = a; const ragged = (noise(U * .5, W * .5, 45 + d) - .5), h = half(part(u)); if (h > 0 && Math.abs(off) < Math.max(.75, h + ragged * 2)) { gap[i] = 1; from.push(i); continue; } if (near(u, w) > ragged * .7 - .15) { gap[i] = 1; continue; }
    const s = seam(a, b), D = (db * db - da * da) / (2 * (Math.hypot(C[a].u - C[b].u, (C[a].w - C[b].w) * .8) || 1)); if (s > .35 && k < .8 && D < Math.max(k < .75 ? .7 : .56, lerp(1.3, .45, Math.pow(Math.min(1, k), .8)) * m * (.6 + s * .6) + ragged * .8)) gap[i] = 1;
  }
  const at = (u: number, w: number): [number, number] => [u * sx + w * cz, u * cz - w * sx];
  return ruin({ S, H, ox, oy, m, r, own, gap, C, from, far, tall: (_, x, y) => lerp(4.6, 1.2, clamp(part(flat(x, y)[0]))), n: Math.round(8 * g),
    sand: (X, Z, k) => { const u = X * sx + Z * cz, w = X * cz - Z * sx, v = u - Math.abs(w) * SLANT; return noise(v * .17 / m + 40, w < 0 ? 3.5 : 9.5, 65 + d) * .75 + noise(X * .11, Z * .11, 85 + d) * .4 - Math.abs(k - .62) * .75 - .08; },
    stone: () => { const t = Math.pow(r(), 1.1) * .95, side = r() < .5 ? -1 : 1, q = Math.pow(r(), 1.3); return [...at(u0 + t * (L - u0), side * (half(t) * .5 + q * wide(t) * .9)), Math.max(t * .8, q)]; },
    late: (x, y) => { const [u, w] = flat(x, y), t = part(u); return clamp(t) * .84 + Math.abs(w) / wide(t) * .16 + (noise(x * .13, y * .2, 105 + d) - .5) * .12; } });
}
/** A piece of paving that came loose: how it leans, and how far it has sunk (0 to 2). */
interface Slab { gx: number; gz: number; low: number }
/** Where a floor has come apart. `own` is the plate each pixel belongs to and `gap` where nothing holds. `far` runs from 0 in the hole to 1 at the rim, `tall` is how much wall you see there, `late` when the break arrives (0 to 1). `sand` is how much dust lies at a place on the floor and `stone` where the next of `n` pieces of rubble fell. */
interface Ruin { S: number; H: number; ox: number; oy: number; m: number; r: () => number; own: Int16Array; gap: Uint8Array; C: Slab[]; from: number[]; far: (x: number, y: number) => number; tall: (k: number, x: number, y: number) => number; late: (x: number, y: number) => number; sand: (X: number, Z: number, k: number) => number; n: number; stone: () => [number, number, number] }
/** The same stone for every break: walls down into the gaps, chipped edges, turned plates, dust and rubble. */
function ruin({ S, H, ox, oy, m, r, own, gap, C, from, far, tall: high, late: when, sand, n, stone }: Ruin): Fx {
  const im = new Img(S, H), N = S * H;
  // a break that touches nothing is not a break
  const join = new Uint8Array(N), todo: number[] = []; for (const i of from) if (gap[i]) { join[i] = 1; todo.push(i); } while (todo.length) { const i = todo.pop()!; for (const j of [i - 1, i + 1, i - S, i + S, i - S - 1, i - S + 1, i + S - 1, i + S + 1]) if (j >= 0 && j < N && !join[j] && gap[j]) { join[j] = 1; todo.push(j); } }
  const kind = new Int8Array(N).fill(-1), GX = new Float32Array(N), GZ = new Float32Array(N), open = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < H && join[y * S + x] === 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, k = far(x, y), P = own[i] >= 0 ? C[own[i]] : null; if (!P) continue;
    if (join[i]) { /* you look at the wall on the far side, and only past its foot into the dark */ let u = 1; while (open(x, y - u)) u++; let run = u; while (open(x, y + run - u + 1)) run++; const tall = Math.min(run - 1, Math.round(high(k, x, y) * m)); kind[i] = u <= tall ? (u > 1 && u === tall ? M.foot : M.wall) : u > tall + 1 && k < .62 ? M.deep : M.gap; GZ[i] = u <= tall ? -1.1 : 0; continue; }
    /* a loose plate has the floor's own face, turned. Out where they still hold it is only the edges that chipped */ const n = open(x, y - 1), w = open(x - 1, y), e = open(x + 1, y), s = open(x, y + 1), w2 = open(x - 2, y), n2 = open(x, y - 2);
    GX[i] = P.gx + (w ? .8 : w2 ? .35 : 0) - (e ? .8 : 0); GZ[i] = P.gz + (n ? .8 : n2 ? .35 : 0) - (s ? .6 : 0);
    if (n && k < .96) kind[i] = k < .66 ? M.lip : M.edge; else if (w && k < .7) kind[i] = M.edge; else if (k < 1 && (P.low || k < .9 && Math.hypot(P.gx, P.gz) > .1)) kind[i] = P.low === 2 ? M.sunk : P.low ? M.low : M.face;
  }
  // stone dust, thrown outwards in streaks that thin out, so that nothing ends in a line
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) { const i = y * S + x, X = x + .5 - ox, Z = (y + .5 - oy) / SP, k = far(x, y); if (k > 1.06 || kind[i] > M.sunk) continue; const q = sand(X, Z, k); if (kind[i] <= M.face && q > .33) { if (q > .45) kind[i] = M.dust; else kind[i] = M.haze; } }
  // rubble: most of it in the hole, some along the way out. Each stone has a lit top, a side and a shadow on the floor
  for (let q = 0; q < n; q++) { const [u, w, k] = stone(), big = lerp(3.1, 1.3, k) * Math.sqrt(m) * (.7 + r() * .6), X = Math.round(ox + u), Y = Math.round(oy + w * SP), turn = r() * TAU, side = 4 + Math.floor(r() * 3), at = (x: number, y: number) => { const g = Math.atan2(y, x) - turn, u = TAU / side; return Math.hypot(x, y) * Math.cos(((g % u) + u) % u - u / 2) / (big * .92); };
    const B = Math.ceil(big) + 2; for (let y = -B; y <= B; y++) for (let x = -B; x <= B; x++) { const px = X + x, py = Y + y; if (px < 1 || py < 1 || px >= S - 1 || py >= H - 1) continue; const i = py * S + px, on = at(x, y * 1.25); if (on < 1) { const t = (-x * .6 - y * .8) / big; kind[i] = t > .12 ? M.lit : M.chip; GX[i] = -x / big * .8; GZ[i] = -y / big * .8; } else if (at(x - 1, (y - 1.4) * 1.25) < 1 && kind[i] !== M.lit && kind[i] !== M.chip) { kind[i] = M.shade; GX[i] = GZ[i] = 0; } } }
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) { const i = y * S + x, k = kind[i]; if (k < 0) continue; const gx = GX[i], gz = GZ[i], l = Math.hypot(gx, 1, gz), late = clamp(Math.round(when(x, y) * 15), 0, 15); im.set(x, y, k * 16 + late, Math.round(-gx / l * 127 + 128), Math.round(-gz / l * 127 + 128)); }
  return done(im, ox, oy);
}
/** The moment the blade is as heavy as it gets: one hard cross of light on its point. */
export function glint(f: number): Fx { const c = new Cel(47, 47), o = 23.5, L = [9, 21, 15, 7][f], w = [3, 3.4, 2, 1.2][f]; const star = (col: string, k: number) => { for (let i = 0; i < 4; i++) c.spike(1, col, o, o, i * Math.PI / 2, 0, L * k * (i % 2 ? .72 : 1), w * k); }; if (f < 3) star(COOL[3], 1.12); star(COOL[4], 1); star('#ffffff', .72); return done(c.img(), 23, 23); }
