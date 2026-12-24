// What the Headsman leaves on the screen: chalk on a neck, the cut along it, the shadow of his blade on the floor and the blade that hangs.
import { Img } from '../png.ts'; import { Cel, type P } from '../cel.ts'; import { lerp, TAU } from '../math.ts'; import type { Fx } from '../fx.ts';
const done = (col: Img, ox: number, oy: number): Fx => ({ col, ox, oy }), SP = .616;
export const CHALK = ['#07060c', '#4a4640', '#8d877a', '#cdc5b0', '#f2ecd9', '#ffffff'];
/** Strokes on a neck, placed by hand. `1` is the thin end of a stroke, `2` its body. */
const S1 = ['.......22', '..222222.', '222......'], S2 = ['......222', '.222222..', '22.......'], S3 = ['.......2221', '..222222...', '1222.......'];
const B1 = ['..........2222', '....22222222..', '222222........'], B2 = ['.........22222', '...2222222....', '22222.........'], B3 = ['...........22221', '....222222222...', '122222..........'];
/** `size` 0 for people, 1 for giants. Frames 0 to 2: one, two, three strokes. 3 to 5: the same in the moment the newest is drawn. 6 and 7: all three, ready to be cut. */
export function line(size: number, f: number): Fx {
  const W = size ? 30 : 19, H = size ? 20 : 15, c = new Cel(W, H), n = f > 5 ? 3 : f % 3 + 1, L = size ? [B1, B2, B3] : [S1, S2, S3], at = size ? [[8, 4], [8, 8], [7, 12]] : [[5, 3], [5, 6], [4, 9]];
  const put = (m: string[], x: number, y: number, thin: string, full: string) => m.forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') c.dot(q === '1' ? thin : full, [x + i, y + j]); }));
  for (let k = 0; k < n; k++) { const young = f > 5 || f > 2 && k === n - 1; put(L[k], at[k][0], at[k][1], CHALK[young ? 4 : 3], CHALK[young ? 5 : 4]); }
  if (f > 2 && f < 6) { /* dust off the newest stroke */ const [x, y] = at[n - 1], w = L[n - 1][0].length; for (const [dx, dy] of [[-2, 1], [w + 1, 3], [w - 3, -2]]) c.dot(CHALK[3], [x + dx, y + dy], [x + dx + 1, y + dy]); }
  if (f === 6) for (let k = 0; k < 3; k++) { const [x, y] = at[k], w = L[k][0].length; c.dot(CHALK[5], [x - 2, y + 2], [x - 1, y + 2], [x + w, y], [x + w + 1, y]); }
  const im = c.img(), o = new Img(W, H); /* dark all round, or it is lost on bone */ for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!c.c[y * W + x]) { let near = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && c.c[Y * W + X]) near = true; } if (near) o.hex(x, y, CHALK[0]); }
  o.blit(im, 0, 0, 1); return done(o, W >> 1, H >> 1);
}
/** The cut itself: one stroke of light from side to side through the neck. It opens like a seam, and the upper lip lifts away with the head. */
export function sever(v: number, f: number, big: boolean): Fx {
  const L = big ? 44 : 20, W = L * 2 + 12, H = big ? 48 : 34, c = new Cel(W, H), ox = W / 2, oy = H / 2 + 3, tilt = [-.2, .14, -.03][v], way = v % 2 ? -1 : 1, at = (u: number, w: number): P => [ox + way * u * Math.cos(tilt), oy + u * Math.sin(tilt) * way + w, 1];
  const from = [-1, -1, -1, -.82, -.4, .1][f] * L, to = [.15, 1, 1, 1, 1, .96][f] * L, fat = [1.3, 2.3, 1.8, 1.4, 1, .7][f] * (big ? 1.6 : 1), gap = [0, 0, 1.4, 3, 4.4, 5.6][f] * (big ? 1.4 : 1);
  const sliver = (col: string, k: number, y: number, a = from, b = to) => { const m = lerp(a, b, .58); c.part(1, col, [at(a, y * .3), at(m, y - fat * k), at(b, y * .3), at(m, y + fat * k)], 1); };
  if (f < 2) { sliver(CHALK[2], 1.9, 0); sliver(CHALK[4], 1.25, 0); sliver(CHALK[5], .7, 0); }
  else for (const g of [-1, 1]) { const y = g < 0 ? -gap * 1.5 : gap * .5; sliver(CHALK[f > 4 ? 1 : f > 3 ? 2 : 3], g < 0 ? 1.15 : .8, y); if (f < 5) sliver(CHALK[f > 3 ? 3 : 5], g < 0 ? .62 : .4, y, lerp(from, to, .16), lerp(from, to, .94)); }
  c.clean(); return done(c.img(), ox, oy);
}
/** Long Shadow: the edge of a great axe sliding along the floor, seen from above, black with a bright lip. `d` one of 16 headings. */
export function shade(d: number, f: number, R: number): Fx {
  const S = Math.ceil(R * 2.1 + 6) * 2, H = Math.ceil((R * 2.1 + 6) * SP) * 2, c = new Cel(S, H), ox = S / 2, oy = H / 2, a = d / 16 * TAU, s = Math.sin(a), z = Math.cos(a), at = (u: number, w: number): P => [ox + (u * s + w * z) * R, oy + (u * z - w * s) * SP * R, 1];
  const bow = (r: number, k: number, back: number): P[] => { const o: P[] = []; for (let i = 0; i <= 10; i++) { const w = lerp(-1, 1, i / 10) * r; o.push(at(k * (1 - (w / r) ** 2) * .62 - .1, w)); } for (let i = 10; i >= 0; i--) { const w = lerp(-1, 1, i / 10) * r; o.push(at(k * (1 - (w / r) ** 2) * .62 - .1 - back * (1 - (w / r) ** 2), w)); } return o; };
  /* what it drags behind: torn strips, never the same twice */ [[-.72, .62], [-.34, 1.15], [.06, .86], [.44, 1.25], [.78, .55]].forEach(([w, l], i) => { const q = l * (.75 + .35 * Math.sin(TAU * (f / 4 + i * .37))), e = w * .92; c.part(1, '#14121e', [at(.1, w - .13), at(-.35, w - .1), at(-.35 - q, e), at(-.35, w + .1), at(.1, w + .13)], 1); });
  c.part(1, '#0a0810', bow(1.05, 1.12, .78), 1); c.part(1, '#2a2836', bow(.98, 1.1, .4), 1); c.part(1, CHALK[2], bow(1.02, 1.14, .27), 1); c.part(1, CHALK[4], bow(.94, 1.14, .17), 1); if (f % 2 === 0) c.part(1, CHALK[5], bow(.6, 1.14, .1), 1); return done(c.img(), ox, oy);
}
/** The hanging blade: a slanted slab of iron under its weight, as wide as a man is tall. Frames: hanging, gleam 1, gleam 2, falling, standing in the floor, going out 1, going out 2. */
export function hang(f: number): Fx {
  const W = 58, H = 74, c = new Cel(W, H), x = W / 2, y = 60, D = ['#0a0810', '#22212c', '#3c3e4c', '#646873', '#a9a99f', '#f2ecd9'], dead = f > 4, y1 = f === 4 || dead ? y - 5 : y;
  const l = x - 19, r = x + 19, top = y - 31; if (f === 3) for (const [dx, h] of [[-19, 26], [-11, 38], [-2, 30], [8, 40], [17, 24]]) c.part(9, CHALK[2], [[x + dx - 1, top - h + 8, 1], [x + dx + 1, top + 4, 1], [x + dx - 3, top + 4, 1]], 1);
  if (dead) { /* only its outline is left, and that breaks up */ const seg: [number, number][][] = [[[l, top], [r, top]], [[r, top], [r, y1 - 11]], [[r, y1 - 11], [l, y1]], [[l, y1], [l, top]]]; seg.forEach((q, i) => { const [a, b] = q, cut = f === 5 ? [0, 1] : [[.1, .42], [.3, .7], [.5, .95], [.2, .5]][i]; c.line(CHALK[f === 5 ? 4 : 2], [[Math.round(lerp(a[0], b[0], cut[0])), Math.round(lerp(a[1], b[1], cut[0]))], [Math.round(lerp(a[0], b[0], cut[1])), Math.round(lerp(a[1], b[1], cut[1]))]]); }); return done(c.img(), x, y); }
  c.part(1, D[0], [[l - 1, top - 1, 1], [r + 1, top - 1, 1], [r + 1, y1 - 10, 1], [l - 1, y1 + 2, 1]], 1); c.part(2, D[2], [[l, top, 1], [r, top, 1], [r, y1 - 12, 1], [l, y1, 1]], 1); c.on(2, D[3], [[l, top, 1], [l + 15, top, 1], [l + 5, y1, 1], [l, y1, 1]], 1); c.on(2, D[1], [[r - 7, top, 1], [r, top, 1], [r, y1, 1], [r - 12, y1, 1]], 1);
  /* the ground edge, a finger wide, and light on it */ c.on(2, D[4], [[l, y1 - 6, 1], [r, y1 - 18, 1], [r, y1, 1], [l, y1 + 2, 1]], 1); c.on(2, D[5], [[l, y1 - 2.4, 1], [r, y1 - 14.4, 1], [r, y1, 1], [l, y1 + 2, 1]], 1);
  /* the weight it is bolted to */ c.part(3, D[0], [[l - 4, top - 10, 1], [r + 4, top - 10, 1], [r + 4, top + 1, 1], [l - 4, top + 1, 1]], 1); c.part(4, D[2], [[l - 3, top - 9, 1], [r + 3, top - 9, 1], [r + 3, top, 1], [l - 3, top, 1]], 1); c.on(4, D[3], [[l - 3, top - 9, 1], [r + 3, top - 9, 1], [r + 3, top - 7, 1], [l - 3, top - 7, 1]], 1); c.on(4, D[1], [[l - 3, top - 2, 1], [r + 3, top - 2, 1], [r + 3, top, 1], [l - 3, top, 1]], 1);
  for (const dx of [-14, 0, 14]) { c.part(5, D[0], [[x + dx - 2, top - 6, 1], [x + dx + 2, top - 6, 1], [x + dx + 2, top - 2, 1], [x + dx - 2, top - 2, 1]], 1); c.dot(D[4], [x + dx - 1, top - 5]); }
  if (f === 1 || f === 2) { const u = f === 1 ? .32 : .68, gx = lerp(l, r, u), gy = lerp(y1, y1 - 12, u) - 2; c.on([2], CHALK[5], [[gx - 3, gy + 5, 1], [gx + 8, gy - 26, 1], [gx + 12, gy - 26, 1], [gx + 2, gy + 5, 1]], 1); }
  if (f === 3) c.on([2, 4], D[4], [[l - 3, top - 9, 1], [l + 3, top - 9, 1], [l + 3, y1, 1], [l - 3, y1, 1]], 1);
  return done(c.img(), x, y);
}
