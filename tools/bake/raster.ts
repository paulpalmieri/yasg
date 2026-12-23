import { type V3, dot, norm, cross, clamp, D } from './math.ts';
import { Img, rgb } from './png.ts';
import type { Model } from './mesh.ts';

export interface Mat { ramp: string[]; spec?: number; gloss?: number; glow?: number; weight?: number; bias?: number; gain?: number; edge?: number; line?: string }
export interface Style {
  key: string; pitch: number; mats: Record<string, Mat>;
  light: V3; ground: V3; shadow: number; ao: number; contrast: number; base: number; amp: number;
  outline: 'sel' | 'ink' | 'none'; ink: string; inner: number; lineDepth: number;
  grad?: number; rim?: { dir: V3; steps: number; mix: string; amt: number; cut: number; gap?: number }; hatch?: number; floor?: boolean;
}
export interface Baked { col: Img; nrm: Img; ox: number; oy: number; sh: Img; sx: number; sy: number }

const SS = 4;
interface Buf { w: number; h: number; z: Float32Array; mat: Int16Array; grp: Int32Array; n: Float32Array; tone: Float32Array }
const bufs = new Map<string, Buf>();
function buf(w: number, h: number): Buf {
  const k = w + 'x' + h; let b = bufs.get(k);
  if (!b) { b = { w, h, z: new Float32Array(w * h), mat: new Int16Array(w * h), grp: new Int32Array(w * h), n: new Float32Array(w * h * 3), tone: new Float32Array(w * h) }; bufs.set(k, b); }
  b.z.fill(-1e9); b.mat.fill(-1); return b;
}

/** Render one posed model at one facing into colour, normal and ground-shadow sprites. */
export function render(m: Model, yaw: number, st: Style, size = 128, anchorY = 0.72): Baked {
  const p = st.pitch * D, cp = Math.cos(p), sp = Math.sin(p), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const W = size * SS, H = size * SS, B = buf(W, H); const ax = size / 2 | 0, ay = Math.round(size * anchorY);
  const names = Object.keys(st.mats); const idxOf = new Map(names.map((n, i) => [n, i]));
  const L = norm(st.light); const view: V3 = [0, sp, cp];
  // shadow map basis
  const Lx = norm(cross([0, 1, 0], L)), Ly = cross(L, Lx); const SM = size * 2, S = buf(SM, SM); const sc = SM / (size * 1.25);
  const world = m.parts.map(pt => {
    const n = pt.pos.length / 3, w = new Float32Array(n * 3), nn = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = pt.pos[i * 3], y = pt.pos[i * 3 + 1], z = pt.pos[i * 3 + 2]; w[i * 3] = x * cy + z * sy; w[i * 3 + 1] = y; w[i * 3 + 2] = -x * sy + z * cy;
      const a = pt.nor[i * 3], b = pt.nor[i * 3 + 1], c = pt.nor[i * 3 + 2]; nn[i * 3] = a * cy + c * sy; nn[i * 3 + 1] = b; nn[i * 3 + 2] = -a * sy + c * cy;
    } return { w, nn };
  });
  const tri = (bw: number, bh: number, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, cb: (i: number, a: number, b: number, c: number) => void) => {
    const ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(ar) < 1e-7) return;
    const mx = Math.max(0, Math.floor(Math.min(x0, x1, x2))), Mx = Math.min(bw - 1, Math.ceil(Math.max(x0, x1, x2))), my = Math.max(0, Math.floor(Math.min(y0, y1, y2))), My = Math.min(bh - 1, Math.ceil(Math.max(y0, y1, y2)));
    for (let y = my; y <= My; y++) for (let x = mx; x <= Mx; x++) {
      const X = x + .5, Y = y + .5; const a = ((x1 - X) * (y2 - Y) - (x2 - X) * (y1 - Y)) / ar, b = ((x2 - X) * (y0 - Y) - (x0 - X) * (y2 - Y)) / ar, c = 1 - a - b;
      if (a < -1e-6 || b < -1e-6 || c < -1e-6) continue; cb(y * bw + x, a, b, c);
    }
  };
  const gsW = size * 2, gsH = size * 2, G = new Uint8Array(gsW * gsH), gl = st.ground; const gx = size | 0, gy = size | 0;
  m.parts.forEach((pt, pi) => {
    const { w, nn } = world[pi]; const T = pt.tri, uv = pt.uv, mi0 = idxOf.get(pt.mat); if (mi0 === undefined) throw new Error('material ' + pt.mat);
    for (let t = 0; t < T.length; t += 3) {
      const A = T[t], Bq = T[t + 1], C = T[t + 2]; const P = [A, Bq, C].map(i => [w[i * 3], w[i * 3 + 1], w[i * 3 + 2]]);
      const s = P.map(q => [(q[0] + ax) * SS, (ay - (q[1] * cp - q[2] * sp)) * SS, q[1] * sp + q[2] * cp]);
      tri(W, H, s[0][0], s[0][1], s[1][0], s[1][1], s[2][0], s[2][1], (i, a, b, c) => {
        const z = s[0][2] * a + s[1][2] * b + s[2][2] * c; if (z <= B.z[i] || (st.floor && P[0][1] * a + P[1][1] * b + P[2][1] * c < -.4)) return; let mi = mi0, tone = 0;
        if (pt.frag) { const f = pt.frag(uv[A * 2] * a + uv[Bq * 2] * b + uv[C * 2] * c, uv[A * 2 + 1] * a + uv[Bq * 2 + 1] * b + uv[C * 2 + 1] * c); if (f) { if (f.cut) return; if (f.mat) mi = idxOf.get(f.mat)!; tone = f.tone ?? 0; } }
        B.z[i] = z; B.mat[i] = mi; B.grp[i] = pt.group; B.tone[i] = tone;
        for (let k = 0; k < 3; k++) B.n[i * 3 + k] = nn[A * 3 + k] * a + nn[Bq * 3 + k] * b + nn[C * 3 + k] * c;
      });
      if (pt.noShadow) continue;
      const cutTest = (a: number, b: number, c: number) => { if (!pt.frag) return false; const f = pt.frag(uv[A * 2] * a + uv[Bq * 2] * b + uv[C * 2] * c, uv[A * 2 + 1] * a + uv[Bq * 2 + 1] * b + uv[C * 2 + 1] * c); return !!(f && f.cut); };
      const l = P.map(q => [(q[0] * Lx[0] + q[1] * Lx[1] + q[2] * Lx[2]) * sc + SM / 2, (q[0] * Ly[0] + q[1] * Ly[1] + q[2] * Ly[2] - size * .25) * sc + SM / 2, q[0] * L[0] + q[1] * L[1] + q[2] * L[2]]);
      tri(SM, SM, l[0][0], l[0][1], l[1][0], l[1][1], l[2][0], l[2][1], (i, a, b, c) => { const z = l[0][2] * a + l[1][2] * b + l[2][2] * c; if (z > S.z[i] && !cutTest(a, b, c)) S.z[i] = z; });
      const g = P.map(q => [q[0] - gl[0] / gl[1] * q[1] + gx, (q[2] - gl[2] / gl[1] * q[1]) * sp + gy]);
      tri(gsW, gsH, g[0][0], g[0][1], g[1][0], g[1][1], g[2][0], g[2][1], (i, a, b, c) => { if (!cutTest(a, b, c)) G[i] = 1; });
    }
  });
  // --- resolve to true pixels ---
  const n = size * size, mat = new Int16Array(n).fill(-1), dep = new Float32Array(n).fill(-1e9), grp = new Int32Array(n), N = new Float32Array(n * 3), val = new Float32Array(n), idx = new Int8Array(n);
  const cnt = new Float32Array(names.length), weights = names.map(k => st.mats[k].weight ?? 1);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    cnt.fill(0); let tot = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const q = B.mat[(y * SS + j) * W + x * SS + i]; if (q >= 0) { cnt[q] += weights[q]; tot += weights[q]; } }
    if (tot < SS * SS * .5) continue; let best = 0; for (let k = 1; k < cnt.length; k++) if (cnt[k] > cnt[best]) best = k;
    let c = 0, nx = 0, ny = 0, nz = 0, z = 0, tone = 0, lit = 0, g = 0, gz = -1e9, hy = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const o = (y * SS + j) * W + x * SS + i; if (B.mat[o] !== best) continue; let a = B.n[o * 3], b = B.n[o * 3 + 1], d = B.n[o * 3 + 2]; const l = Math.hypot(a, b, d) || 1; const s = (a * view[0] + b * view[1] + d * view[2]) < 0 ? -1 / l : 1 / l; a *= s; b *= s; d *= s;
      nx += a; ny += b; nz += d; z += B.z[o]; tone += B.tone[o]; c++; if (B.z[o] > gz) { gz = B.z[o]; g = B.grp[o]; }
      const X = (x * SS + i + .5) / SS - ax, Yv = ay - (y * SS + j + .5) / SS, Z = B.z[o]; const wy = Yv * cp + Z * sp, wz = -Yv * sp + Z * cp; hy += wy;
      const lx = (X * Lx[0] + wy * Lx[1] + wz * Lx[2]) * sc + SM / 2, ly = (X * Ly[0] + wy * Ly[1] + wz * Ly[2] - size * .25) * sc + SM / 2, lz = X * L[0] + wy * L[1] + wz * L[2];
      const li = (ly | 0) * SM + (lx | 0); if (lx < 0 || ly < 0 || lx >= SM || ly >= SM || S.z[li] < lz + 1.6) lit++;
    }
    const i = y * size + x; const l = Math.hypot(nx, ny, nz) || 1; mat[i] = best; dep[i] = z / c; grp[i] = g; N[i * 3] = nx / l; N[i * 3 + 1] = ny / l; N[i * 3 + 2] = nz / l;
    const M = st.mats[names[best]]; const nl: V3 = [nx / l, ny / l, nz / l]; const lf = lit / c;
    let vv = st.base + st.amp * dot(nl, L); vv *= 1 - st.shadow * (1 - lf);
    vv += (st.grad ?? 0) * (clamp(hy / c / 48) - .55); if (M.spec) { const hx = norm([L[0] + view[0], L[1] + view[1], L[2] + view[2]]); vv += M.spec * Math.pow(Math.max(0, dot(nl, hx)), M.gloss ?? 24) * (0.3 + .7 * lf); }
    val[i] = (vv - .5) * st.contrast * (M.gain ?? 1) + .5 + (M.bias ?? 0) + tone / c;
  }
  const D8 = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x; if (mat[i] < 0) continue; let oc = 0;
    for (const [a, b] of D8) for (const r of [1, 2]) { const X = x + a * r, Y = y + b * r; if (X < 0 || Y < 0 || X >= size || Y >= size) continue; const d = dep[Y * size + X] - dep[i]; if (d > 1.6 && d < 40) oc++; }
    const M = st.mats[names[mat[i]]]; let q = val[i] - st.ao * oc / 16; const l = M.ramp.length;
    if (st.hatch && ((x + y) & 1)) q += st.hatch / l;
    idx[i] = clamp(Math.floor(q * l), 0, l - 1);
  }
  // remove lonely pixels so every cluster reads as deliberate
  for (let pass = 0; pass < 2; pass++) { const src = idx.slice(); for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) {
    const i = y * size + x; if (mat[i] < 0) continue; let same = 0, tot = 0; const hist: Record<number, number> = {};
    for (const [a, b] of D8) { const j = (y + b) * size + x + a; if (mat[j] !== mat[i] || grp[j] !== grp[i]) continue; tot++; hist[src[j]] = (hist[src[j]] || 0) + 1; if (src[j] === src[i]) same++; }
    if (tot >= 3 && same <= (pass ? 0 : 1)) { let b = src[i], c = 0; for (const k in hist) if (hist[k] > c) { c = hist[k]; b = +k; } if (c >= 3) idx[i] = b; }
  } }
  const col = new Img(size, size), nrm = new Img(size, size); const ink = rgb(st.ink);
  const get = (x: number, y: number) => (x < 0 || y < 0 || x >= size || y >= size ? -1 : y * size + x);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x; if (mat[i] < 0) continue; const M = st.mats[names[mat[i]]]; let k = idx[i], line = false;
    if (!M.glow) for (const [a, b] of D8.slice(0, 4)) { const j = get(x + a, y + b); if (j < 0 || mat[j] < 0) continue; const d = dep[j] - dep[i]; if (d > (grp[j] === grp[i] ? st.lineDepth * 1.8 : st.lineDepth)) line = true; }
    const up = get(x, y - 1), lf = get(x - 1, y); const open = (j: number) => j < 0 || mat[j] < 0 || dep[i] - dep[j] > st.lineDepth;
    if (!line && M.edge && idx[i] >= 1 && (open(up) || (open(lf) && !open(get(x + 1, y))))) k = Math.min(M.ramp.length - 1, k + M.edge);
    if (line) k = Math.max(0, k - st.inner);
    let c = rgb(line && st.outline === 'ink' ? st.ink : M.ramp[k]);
    if (st.rim && !line) { const nn: V3 = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; const r = dot(nn, norm(st.rim.dir)); const rt = get(x + 1, y); if (r > st.rim.cut && open(rt) && (rt < 0 || mat[rt] < 0 || dep[i] - dep[rt] > (st.rim.gap ?? 0))) { const e = rgb(M.ramp[Math.min(M.ramp.length - 1, k + st.rim.steps)]), t = rgb(st.rim.mix), a = st.rim.amt; c = [e[0] * (1 - a) + t[0] * a, e[1] * (1 - a) + t[1] * a, e[2] * (1 - a) + t[2] * a]; } }
    col.set(x, y, c[0], c[1], c[2]);
    nrm.set(x, y, Math.round(N[i * 3] * 127 + 128), Math.round(N[i * 3 + 2] * 127 + 128), Math.round((M.glow ?? 0) * 255));
  }
  // precise hand-placed pixels (eyes, gems, rivets)
  for (const k of m.marks) {
    const X = k.p[0] * cy + k.p[2] * sy, Z = -k.p[0] * sy + k.p[2] * cy, Y = k.p[1]; const px = Math.floor(X + ax), py = Math.floor(ay - (Y * cp - Z * sp)), z = Y * sp + Z * cp;
    const j = get(px, py); if (j < 0 || (mat[j] >= 0 && dep[j] > z + (k.bias ?? 2.2))) continue; if (mat[j] < 0) continue;
    const c = rgb(k.hex); for (const [a, b] of k.px ?? [[0, 0]]) { if (get(px + a, py + b) < 0 || mat[get(px + a, py + b)] < 0) continue; col.set(px + a, py + b, c[0], c[1], c[2]); nrm.set(px + a, py + b, 128, 200, Math.round((k.glow ?? 0) * 255)); }
  }
  if (st.outline !== 'none') for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x; if (mat[i] >= 0) continue; let q = -1, bz = -1e9, lit = false;
    for (const [a, b] of D8.slice(0, 4)) { const j = get(x + a, y + b); if (j >= 0 && mat[j] >= 0 && dep[j] > bz) { bz = dep[j]; q = j; lit = a > 0 || b > 0; } }
    if (q < 0) continue; const M = st.mats[names[mat[q]]]; if (M.glow && M.glow > .5) continue;
    let c = ink; if (st.outline === 'sel') { const e = rgb(M.line ?? M.ramp[0]); const t = lit && idx[q] >= M.ramp.length * .55 ? .25 : .62; c = [e[0] * (1 - t) + ink[0] * t, e[1] * (1 - t) + ink[1] * t, e[2] * (1 - t) + ink[2] * t]; }
    col.set(x, y, c[0], c[1], c[2]); nrm.set(x, y, Math.round(N[q * 3] * 127 + 128), Math.round(N[q * 3 + 2] * 127 + 128), 0);
  }
  const sh = new Img(gsW, gsH); for (let i = 0; i < G.length; i++) if (G[i]) sh.d.set([255, 255, 255, 255], i * 4);
  const c1 = crop(col), c2 = crop(sh);
  return { col: c1.img, nrm: sub(nrm, c1.x, c1.y, c1.img.w, c1.img.h), ox: ax - c1.x, oy: ay - c1.y, sh: c2.img, sx: gx - c2.x, sy: gy - c2.y };
}
export function sub(s: Img, x: number, y: number, w: number, h: number) { const o = new Img(w, h); for (let j = 0; j < h; j++) o.d.set(s.d.subarray(((y + j) * s.w + x) * 4, ((y + j) * s.w + x + w) * 4), j * w * 4); return o; }
export function crop(s: Img) { let x0 = s.w, y0 = s.h, x1 = -1, y1 = -1; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.d[(y * s.w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) return { img: new Img(1, 1), x: 0, y: 0 }; return { img: sub(s, x0, y0, x1 - x0 + 1, y1 - y0 + 1), x: x0, y: y0 }; }
