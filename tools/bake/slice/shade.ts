import { type V3, frame, TAU, lerp } from '../math.ts'; import { Model } from '../mesh.ts'; import { render, type Style } from '../raster.ts'; import { styleA } from '../styleA.ts'; import type { Fx } from '../fx.ts';
/** One of Old Sexton's dead, standing guard with a spade. A ghost like the Ferryman: greens of the grave, no light but its own, and only the steel and the eyes are pale. */
const STYLE: Style = { ...styleA, floor: true, rim: undefined, ink: '#08120e', inner: 1, amp: .7, base: .16, shadow: .3, ao: .5, mats: {
  robe: { ramp: ['#101d17', '#1b3324', '#2c5033', '#477a40', '#7fae52'], gain: 1.3, bias: .06 }, hood: { ramp: ['#1b3324', '#2c5033', '#477a40', '#7fae52', '#c4dc84'], gain: 1.3, bias: .08 }, void: { ramp: ['#0b1510'] }, bone: { ramp: ['#8fae72', '#d3dfb0', '#f4f8d0', '#ffffff'], gain: 1.25, bias: .16, weight: 1.5 },
  shaft: { ramp: ['#3f6b3a', '#7fae52', '#a9cb6a'], weight: 1.7 }, steel: { ramp: ['#7fae52', '#c4dc84', '#f4f8d0', '#ffffff'], gain: 1.3, bias: .18, weight: 1.7 }, hand: { ramp: ['#7fae52', '#c4dc84', '#f4f8d0'], weight: 1.8 } } };
const mix = (a: V3, b: V3, q: number): V3 => [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)];
/** `up` how far it has risen, `sway` once round, `br` how far the spade is raised across it, `torn` how far the blow has carried it off. */
function ghost(up: number, sway: number, br: number, torn: number): [Model, V3] {
  const m = new Model(), w = Math.sin(sway * TAU), H = lerp(.45, 1, up) * (1 - torn * .25), W = lerp(.55, 1, up) * (1 - torn * .3), back = -torn * 11, lean = br * 2.6 - torn * 5, y = (q: number) => q * H;
  m.loft('robe', frame([0, 0, 0]), [{ y: y(5) + torn * 6, rx: 5.3 * W, rz: 4.6 * W, z: back * 1.3 }, { y: y(10) + torn * 3, rx: 4.8 * W, rz: 4.1 * W, z: back }, { y: y(15.5), rx: 4.3 * W, rz: 3.5 * W, z: back * .6 + lean * .5 }, { y: y(19.6), rx: 5.7 * W, rz: 3.6 * W, z: back * .3 + lean * .8 }, { y: y(22.4), rx: 2.6 * W, rz: 2.4 * W, z: back * .2 + lean }], { shape: (th: number) => 1 + Math.sin(th * 5 + w * .7) * .1 });
  // the hem is torn into rags that never touch the ground: there are no feet under it
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, sx = Math.sin(a), cz = Math.cos(a), l = [5.5, 3, 6.4, 2.4, 5, 3.6, 6, 2.6, 4.4][i] + Math.sin(sway * TAU + i * 1.9) * .7; m.limb('robe', [sx * 4 * W, y(7) + torn * 5, cz * 3.4 * W + back * 1.2], [sx * 5.2 * W, y(6.6 - l) + torn * 7, cz * 4.3 * W + back * (1.6 + (i % 3) * .3)], 2.1 * W, .5); }
  // a skull in a hood that has slipped back and hangs behind
  const h: V3 = [w * .3, y(26), back * .1 + lean * 1.2 + .7]; m.ball('hood', frame([h[0], h[1] + .5, h[2] - 1.2]), [4.5 * W, 4.7 * H, 4.2 * W]); m.limb('hood', [h[0], h[1] + 1.8 * H, h[2] - 4], [h[0] + w * .7, h[1] - 3.4 * H, h[2] - 7 - torn * 5], 2.2 * W, .7); m.ball('void', frame([h[0], h[1] - .4, h[2] + 1]), [3.5 * W, 3.9 * H, 2.9]); m.ball('bone', frame([h[0], h[1], h[2] + 2]), [3.3 * W, 3.2 * H, 2.6]); m.box('bone', frame([h[0], h[1] - 2.9 * H, h[2] + 2.9]), [1.5 * W, .9, 1.2]);
  if (up < .4) return [m, h];
  // the spade: planted before it, or raised across it with the blade outward
  const top = mix([0, y(20.5), 7.4], [-7.5, 15, 9 + lean], br), foot = mix([0, 6.5 - (1 - up) * 7, 8.4], [6.5, 23.5, 10 + lean], br), tip = mix([0, -.5 - (1 - up) * 7, 8.6], [11.5, 28, 10.4 + lean], br), off = (v: V3): V3 => [v[0], v[1] + torn * 5, v[2] - torn * 6], T = off(top), F = off(foot), B = off(tip);
  m.tube('shaft', [T, mix(T, F, .5), F], () => .75); const ax: V3 = [B[0] - F[0], B[1] - F[1], B[2] - F[2]], l = Math.hypot(...ax), n: V3 = [ax[0] / l, ax[1] / l, ax[2] / l], side: V3 = [n[1], -n[0], 0]; m.tube('shaft', [[T[0] - side[0] * 2.4, T[1] - side[1] * 2.4, T[2]], [T[0] + side[0] * 2.4, T[1] + side[1] * 2.4, T[2]]], () => .8);
  for (const s of [-1.7, -.6, .6, 1.7]) m.tube('steel', [[F[0] + side[0] * s, F[1] + side[1] * s, F[2]], mix([F[0] + side[0] * s, F[1] + side[1] * s, F[2]], [B[0] + side[0] * s * .8, B[1] + side[1] * s * .8, B[2]], Math.abs(s) > 1 ? .82 : 1)], () => .85);
  const h1 = mix(T, F, .12), h2 = mix(T, F, br ? .55 : .2); for (const [s, g] of [[1, h2], [-1, h1]] as [number, V3][]) { m.limb('robe', [s * 4.1 * W, y(19), lean * .8 + back * .3], [g[0] + s * .6, g[1], g[2] - .6], 2 * W, 1.6); m.ball('hand', frame(g), 1.35); }
  return [m, h];
}
/** A skull this small has to be placed pixel by pixel: `W` bone, `s` bone in shade, `o` the sockets and the gap under the nose. From in front, half turned and from the side, looking to the right. */
const FACE = [['.WWWs.', 'WWWWWs', 'WoWWos', 'WoWWos', 'WWooWs', '.WWWs.', '.WoWo.'], ['.WWWs.', 'WWWWWs', 'WWoWoW', 'WWoWoW', 'sWWWos', '.sWWW.', '..WoW.'], ['.WWWs.', 'WWWWWW', 'WWWooW', 'sWWooW', '.sWWWo', '..sWWW', '...WoW']];
/** `d` is the way it faces in eighths, clockwise from down the screen. Frames 0 to 2 it rises, 3 to 6 it stands, 7 and 8 it raises the spade, 9 to 11 the blow carries it off. */
export function shade(d: number, f: number): Fx {
  const [m, h] = f < 3 ? ghost([.2, .6, .9][f], 0, 0, 0) : f < 7 ? ghost(1, (f - 3) / 4, 0, 0) : f < 9 ? ghost(1, .1, f === 7 ? .6 : 1, 0) : ghost(1, .3, 1, [.3, .65, 1][f - 9]); const big = 1.06; m.transform({ o: [0, 0, 0], x: [big, 0, 0], y: [0, big, 0], z: [0, 0, big] });
  const b = render(m, d / 8 * TAU, STYLE, 72, .5), a = d / 8 * TAU, side = Math.min(d, 8 - d);
  if (side < 3 && f > 0 && f < 11) { const X = h[0] * Math.cos(a) + (h[2] + 1.4) * Math.sin(a), Z = -h[0] * Math.sin(a) + (h[2] + 1.4) * Math.cos(a), x0 = Math.round(b.ox + X * big) - 3 + (side ? (d < 4 ? 1 : 0) : 0), y0 = Math.round(b.oy - (h[1] * .788 - Z * .616) * big) - 4; FACE[side].forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.' && b.col.a(x0 + (d > 4 ? 5 - x : x), y0 + y)) b.col.hex(x0 + (d > 4 ? 5 - x : x), y0 + y, c === 'W' ? '#f4f8d0' : c === 's' ? '#b9cf86' : '#0c1711'); })); }
  return { col: b.col, ox: b.ox, oy: b.oy } as Fx;
}
