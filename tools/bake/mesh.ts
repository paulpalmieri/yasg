import { type V3, type Frame, add, sub, mul, mad, cross, len, norm, at, dirOf, aim, TAU } from './math.ts';

export interface Frag { mat?: string; tone?: number; cut?: boolean }
export interface Part { mat: string; group: number; pos: number[]; nor: number[]; uv: number[]; tri: number[]; frag?: (u: number, v: number) => Frag | void; noShadow?: boolean }
export interface Mark { p: V3; hex: string; glow?: number; px?: [number, number][]; bias?: number }
export interface Opt { group?: number; frag?: Part['frag']; noShadow?: boolean; flat?: boolean }

/** Collects geometry for one animation frame of one model. */
export class Model {
  parts: Part[] = []; marks: Mark[] = []; private g = 1000;
  private part(mat: string, o: Opt = {}): Part { const p: Part = { mat, group: o.group ?? this.g++, pos: [], nor: [], uv: [], tri: [], frag: o.frag, noShadow: o.noShadow }; this.parts.push(p); return p; }
  mark(p: V3, hex: string, glow = 0, px?: [number, number][], bias = 2.2) { this.marks.push({ p, hex, glow, px, bias }); }

  /** Break the model into tumbling pieces. q runs 0..1 over the collapse. */
  shatter(q: number, seed = 1, power = 1) {
    const groups = new Map<number, Part[]>(); for (const p of this.parts) { const g = groups.get(p.group) ?? []; g.push(p); groups.set(p.group, g); } let n = seed; const r = () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; for (let i = 0; i < 5; i++) r();
    for (const ps of groups.values()) {
      let c: V3 = [0, 0, 0], k = 0, lo = 1e9; for (const p of ps) for (let i = 0; i < p.pos.length; i += 3) { c = add(c, [p.pos[i], p.pos[i + 1], p.pos[i + 2]]); k++; lo = Math.min(lo, p.pos[i + 1]); } c = mul(c, 1 / k);
      const a = r() * TAU, sp = (5 + r() * 15) * power, vy = (8 + r() * 30) * power, g = 150; let y = c[1] + vy * q - g * q * q * .5 * 1.6; const land = 1.3 + r() * 1.2; if (y < land) y = land + Math.abs(Math.sin(q * 9)) * Math.max(0, 1 - q) * 2.5; const h = Math.min(q, .75);
      const d: V3 = [c[0] + Math.cos(a) * sp * h, y, c[2] + Math.sin(a) * sp * h - 7 * h]; const ax = norm([r() - .5, (r() - .5) * .4, r() - .5]), an = Math.min(q, .62) * (3 + r() * 7), cs = Math.cos(an), sn = Math.sin(an);
      const R = (v: V3): V3 => { const cr = cross(ax, v), dt = ax[0] * v[0] + ax[1] * v[1] + ax[2] * v[2]; return [v[0] * cs + cr[0] * sn + ax[0] * dt * (1 - cs), v[1] * cs + cr[1] * sn + ax[1] * dt * (1 - cs), v[2] * cs + cr[2] * sn + ax[2] * dt * (1 - cs)]; };
      for (const p of ps) for (let i = 0; i < p.pos.length; i += 3) { const w = add(R(sub([p.pos[i], p.pos[i + 1], p.pos[i + 2]], c)), d); w[1] = Math.max(.2, w[1]); p.pos[i] = w[0]; p.pos[i + 1] = w[1]; p.pos[i + 2] = w[2]; const nn = R([p.nor[i], p.nor[i + 1], p.nor[i + 2]]); p.nor[i] = nn[0]; p.nor[i + 1] = nn[1]; p.nor[i + 2] = nn[2]; }
    }
    this.marks = [];
  }
  /** Eat the surface away in clumps while it lifts and stretches upward. */
  dissolve(q: number, lift = 4, cells = 9) {
    for (const p of this.parts) { const f = p.frag, id = p.group * 13; p.frag = (u, v) => { const a = Math.sin(Math.floor(u * cells * 1.7) * 127.1 + Math.floor(v * cells) * 311.7 + id) * 43758.5453; if (a - Math.floor(a) < q * 1.15 - (1 - v) * .12) return { cut: true }; const r = f?.(u, v); return r && r.cut ? r : { ...(r ?? {}), tone: (r?.tone ?? 0) + q * .25 }; }; for (let i = 1; i < p.pos.length; i += 3) p.pos[i] += q * lift * (.4 + p.pos[i] / 40); }
    if (q > .45) this.marks = [];
  }
  transform(f: Frame) { for (const p of this.parts) for (let i = 0; i < p.pos.length; i += 3) { const a = at(f, [p.pos[i], p.pos[i + 1], p.pos[i + 2]]), n = dirOf(f, [p.nor[i], p.nor[i + 1], p.nor[i + 2]]); for (let k = 0; k < 3; k++) { p.pos[i + k] = a[k]; p.nor[i + k] = n[k]; } } for (const k of this.marks) k.p = at(f, k.p); }

  /** General parametric surface. Normals come from finite differences. */
  grid(mat: string, nu: number, nv: number, fn: (u: number, v: number) => V3, o: Opt & { wrap?: boolean } = {}) {
    const p = this.part(mat, o); const P: V3[][] = [];
    for (let j = 0; j <= nv; j++) { const row: V3[] = []; for (let i = 0; i <= nu; i++) row.push(fn(i / nu, j / nv)); P.push(row); }
    if (o.flat) {
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]];
        let n = cross(sub(q[2], q[0]), sub(q[3], q[1])); n = norm(n);
        const b = p.pos.length / 3; const uv = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        for (let k = 0; k < 4; k++) { p.pos.push(...q[k]); p.nor.push(...n); p.uv.push(uv[k][0] / nu, uv[k][1] / nv); }
        p.tri.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
      return p;
    }
    const N: V3[][] = P.map((row, j) => row.map((_, i) => {
      const i0 = i > 0 ? i - 1 : o.wrap ? nu - 1 : 0, i1 = i < nu ? i + 1 : o.wrap ? 1 : nu, j0 = Math.max(0, j - 1), j1 = Math.min(nv, j + 1);
      return cross(sub(P[j][i1], P[j][i0]), sub(P[j1][i], P[j0][i]));
    }));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      let n = N[j][i];
      if (len(n) < 1e-5) { const jj = j < nv / 2 ? j + 1 : j - 1; n = [0, 0, 0]; for (let k = 0; k < nu; k++) n = add(n, norm(N[Math.max(0, Math.min(nv, jj))][k])); }
      p.pos.push(...P[j][i]); p.nor.push(...norm(n)); p.uv.push(i / nu, j / nv);
    }
    const W = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; p.tri.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
    return p;
  }
  ball(mat: string, f: Frame, r: V3 | number, o: Opt = {}) {
    const R: V3 = typeof r === 'number' ? [r, r, r] : r; const p = this.part(mat, o); const nu = 14, nv = 9;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const t = (i / nu) * TAU, q = (j / nv) * Math.PI, s = Math.sin(q);
      const l: V3 = [Math.cos(t) * s, Math.cos(q), Math.sin(t) * s];
      p.pos.push(...at(f, [l[0] * R[0], l[1] * R[1], l[2] * R[2]])); p.nor.push(...norm(dirOf(f, [l[0] / R[0], l[1] / R[1], l[2] / R[2]]))); p.uv.push(i / nu, j / nv);
    }
    const W = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; p.tri.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
    return p;
  }
  /** Tapered capsule between two points. `squash` flattens along the frame's z axis. */
  limb(mat: string, a: V3, b: V3, ra: number, rb: number, o: Opt & { squash?: number; hint?: V3; mid?: number } = {}) {
    const f = aim(a, sub(b, a), o.hint ?? [0, 0, 1]); const L = len(sub(b, a)); const sq = o.squash ?? 1; const mid = o.mid ?? 1;
    const prof: [number, number][] = [];
    for (let k = 0; k <= 3; k++) { const q = (k / 3) * Math.PI / 2; prof.push([-Math.cos(q) * ra, Math.sin(q) * ra]); }
    for (let k = 1; k < 5; k++) { const t = k / 5; prof.push([L * t, (ra + (rb - ra) * t) * (1 + (mid - 1) * Math.sin(t * Math.PI))]); }
    for (let k = 0; k <= 3; k++) { const q = (k / 3) * Math.PI / 2; prof.push([L + Math.sin(q) * rb, Math.cos(q) * rb]); }
    const n = prof.length - 1;
    return this.grid(mat, 10, n, (u, w) => { const [y, r] = prof[Math.round(w * n)]; const t = u * TAU; return at(f, [Math.cos(t) * r, y, Math.sin(t) * r * sq]); }, { ...o, wrap: true });
  }
  /** Stack of ellipse rings in a frame. shape() modulates the radius for folds. */
  loft(mat: string, f: Frame, rings: { y: number; rx: number; rz: number; x?: number; z?: number }[], o: Opt & { shape?: (th: number, t: number) => number; seg?: number; cap?: boolean; arc?: [number, number] } = {}) {
    const R = rings.slice(); if (o.cap !== false) { R.unshift({ ...R[0], rx: 0.001, rz: 0.001 }); R.push({ ...R[R.length - 1], rx: 0.001, rz: 0.001 }); }
    const n = R.length - 1, sub2 = 1; const [a0, a1] = o.arc ?? [0, TAU];
    return this.grid(mat, o.seg ?? 24, n * sub2, (u, w) => {
      const k = Math.min(n, Math.round(w * n)), r = R[k]; const th = a0 + (a1 - a0) * u; const s = o.shape ? o.shape(th, k / n) : 1;
      return at(f, [(r.x ?? 0) + Math.cos(th) * r.rx * s, r.y, (r.z ?? 0) + Math.sin(th) * r.rz * s]);
    }, { ...o, wrap: !o.arc });
  }
  box(mat: string, f: Frame, h: V3, o: Opt = {}) {
    const p = this.part(mat, o);
    const F: [V3, V3, V3][] = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]]];
    for (const [n, a, b] of F) {
      const base = p.pos.length / 3;
      for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const l = add(add(n, mul(a, s)), mul(b, t)); p.pos.push(...at(f, [l[0] * h[0], l[1] * h[1], l[2] * h[2]])); p.nor.push(...dirOf(f, n)); p.uv.push(s * .5 + .5, t * .5 + .5);
      }
      p.tri.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return p;
  }
  /** Extruded silhouette in the frame's x/y plane, bevelled to a ridge: blades, plates, wings. */
  plate(mat: string, f: Frame, pts: [number, number][], thick: number, o: Opt & { ridge?: boolean; c?: [number, number] } = {}) {
    const p = this.part(mat, o); let cx = 0, cy = 0; for (const q of pts) { cx += q[0]; cy += q[1]; } cx /= pts.length; cy /= pts.length; if (o.c) [cx, cy] = o.c;
    const n = pts.length; const ys = pts.map(q => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), xs = pts.map(q => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const tri2: V3[] = o.ridge ? [[a[0], a[1], 0], [b[0], b[1], 0], [cx, b[1], s * thick], [cx, a[1], s * thick]] : [[a[0], a[1], s * thick], [b[0], b[1], s * thick], [cx, cy, s * thick], [cx, cy, s * thick]];
      const w = tri2.map(q => at(f, q)); let nn = cross(sub(w[1], w[0]), sub(w[2], w[0])); if (len(nn) < 1e-5) nn = cross(sub(w[2], w[0]), sub(w[3], w[0])); nn = norm(nn);
      const base = p.pos.length / 3; tri2.forEach((q, k) => { p.pos.push(...w[k]); p.nor.push(...nn); p.uv.push((q[0] - x0) / (x1 - x0 || 1), (q[1] - y0) / (y1 - y0 || 1)); });
      p.tri.push(base, base + 1, base + 2, base, base + 2, base + 3);
      if (!o.ridge && s === 1) { const e: V3[] = [[a[0], a[1], thick], [b[0], b[1], thick], [b[0], b[1], -thick], [a[0], a[1], -thick]]; const we = e.map(q => at(f, q)); const ne = norm(cross(sub(we[1], we[0]), sub(we[2], we[0]))); const bb = p.pos.length / 3; we.forEach((q, k) => { p.pos.push(...q); p.nor.push(...ne); p.uv.push((e[k][0] - x0) / (x1 - x0 || 1), (e[k][1] - y0) / (y1 - y0 || 1)); }); p.tri.push(bb, bb + 1, bb + 2, bb, bb + 2, bb + 3); }
    }
    return p;
  }
  tube(mat: string, pts: V3[], r: (t: number) => number, o: Opt & { seg?: number } = {}) {
    const n = pts.length - 1; let hint: V3 = [0.3, 0.1, 1];
    const fr = pts.map((q, i) => { const d = sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]); const f = aim(q, d, hint); hint = f.z; return f; });
    return this.grid(mat, o.seg ?? 8, n, (u, w) => { const k = Math.round(w * n), t = u * TAU, R = r(k / n); return at(fr[k], [Math.cos(t) * R, 0, Math.sin(t) * R]); }, { ...o, wrap: true });
  }
}
export { mad };
