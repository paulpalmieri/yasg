export type V3 = [number, number, number];
export const v = (x = 0, y = 0, z = 0): V3 => [x, y, z];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const mad = (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;
export const D = Math.PI / 180;

/** Affine frame: origin plus an orthonormal basis. */
export interface Frame { o: V3; x: V3; y: V3; z: V3 }
export const frame = (o: V3 = [0, 0, 0]): Frame => ({ o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
export const at = (f: Frame, p: V3): V3 => [
  f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
  f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
  f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2]];
export const dirOf = (f: Frame, p: V3): V3 => sub(at(f, p), f.o);
export const moved = (f: Frame, p: V3): Frame => ({ ...f, o: at(f, p) });
/** Rotate frame in its own space. rx = pitch forward (+), ry = yaw, rz = roll. */
export function rot(f: Frame, rx = 0, ry = 0, rz = 0): Frame {
  let { x, y, z } = f;
  if (ry) { const c = Math.cos(ry), s = Math.sin(ry); const nx = add(mul(x, c), mul(z, -s)), nz = add(mul(x, s), mul(z, c)); x = nx; z = nz; }
  if (rx) { const c = Math.cos(rx), s = Math.sin(rx); const ny = add(mul(y, c), mul(z, s)), nz = add(mul(y, -s), mul(z, c)); y = ny; z = nz; }
  if (rz) { const c = Math.cos(rz), s = Math.sin(rz); const nx = add(mul(x, c), mul(y, s)), ny = add(mul(x, -s), mul(y, c)); x = nx; y = ny; }
  return { o: f.o, x, y, z };
}
/** Frame whose y axis follows `dir`, with z as close as possible to `hint`. */
export function aim(o: V3, dir: V3, hint: V3 = [0, 0, 1]): Frame {
  const y = norm(dir);
  let x = cross(y, hint);
  if (len(x) < 1e-4) x = cross(y, [1, 0, 0.01]);
  x = norm(x);
  const z = norm(cross(x, y));
  return { o, x, y, z };
}
/** Two bone IK: returns the middle joint. */
export function ik(a: V3, b: V3, l1: number, l2: number, pole: V3): V3 {
  const d = sub(b, a); let L = len(d);
  const max = (l1 + l2) * 0.999; if (L > max) L = max;
  const n = norm(d);
  const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1);
  const h = l1 * Math.sqrt(1 - c * c);
  let p = sub(pole, mul(n, dot(pole, n))); p = norm(p);
  return add(add(a, mul(n, l1 * c)), mul(p, h));
}
export const reach = (a: V3, b: V3, l: number): V3 => { const d = sub(b, a); const L = len(d); return L > l ? add(a, mul(d, l / L)) : b; };

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const h2 = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const hash2 = h2;
/** Value noise, optionally tiling with integer period. */
export function noise(x: number, y: number, seed = 0, per = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
  const w = (a: number) => (per ? ((a % per) + per) % per : a);
  const a = h2(w(xi), w(yi), seed), b = h2(w(xi + 1), w(yi), seed), c = h2(w(xi), w(yi + 1), seed), d = h2(w(xi + 1), w(yi + 1), seed);
  return lerp(lerp(a, b, xf), lerp(c, d, xf), yf);
}
export function fbm(x: number, y: number, oct = 4, seed = 0, per = 0) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x, y, seed + i * 17, per); n += a; x *= 2; y *= 2; per *= 2; a *= 0.5; }
  return s / n;
}
