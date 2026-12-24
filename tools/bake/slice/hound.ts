// The bone hound that hunts for the hero (Grave Hounds) and the stag it becomes are built on this.
import { type V3, add, sub, mix, norm, lerp, frame, rot, at, aim, moved, dirOf, ik, reach, TAU } from '../math.ts';
import { Model } from '../mesh.ts'; import { grow } from './foes.ts';
export interface HP { /** One of the Grave Hounds that fight for the hero: a green fire in its ribs, a rope for a collar, no iron. */ ally?: boolean; y: number; pitch: number; feet: V3[]; hp: number; hy: number; jaw: number; tail: number; ph: number; die?: number; z?: number }
export function hound(p: HP): Model {
  const m = new Model(), B = rot(frame([0, p.y, p.z ?? 0]), p.pitch), fwd = dirOf(B, [0, 0, 1]), up = dirOf(B, [0, 1, 0]);
  // ribs along the spine, hollow inside
  const R = aim(at(B, [0, -.6, -2]), fwd, up); m.ball(p.ally ? 'wake' : 'void', moved(R, [0, 6, 0]), p.ally ? [3.5, 6.6, 4.4] : [3.2, 7, 4], { group: 20 });
  m.loft('bone', R, [{ y: -1, rx: 2.6, rz: 3 }, { y: 3, rx: 3.9, rz: 4.6, z: -.4 }, { y: 8, rx: 4.6, rz: 5.7, z: -.9 }, { y: 12.5, rx: 3.8, rz: 4.8, z: -.4 }, { y: 14.5, rx: 2.2, rz: 2.8 }], { group: 21, cap: false, frag: (u, w) => { const top = Math.abs(u - .25) < .07, k = w * (p.ally ? 4.1 : 5.2); return !top && k % 1 > (p.ally ? .42 : .52) ? { cut: true } : undefined; } });
  m.ball('bone', at2(B, [0, .8, -9.5]), [3.3, 3.1, 3.6], { group: 22 }); const sp = [[0, 2.2, -11], [0, 3.4, -5], [0, 4.2, 1], [0, 4.6, 7], [0, 5.4, 12]].map(q => at(B, q as V3)); m.tube('bone', sp, () => 1.25, { group: 23 }); for (let i = 0; i < 8; i++) { const z = -9 + i * 2.8, y = lerp(3, 5.2, i / 7); m.limb('bone', at(B, [0, y, z]), at(B, [0, y + 2.6, z - 1]), .7, .35, { group: 23 }); }
  // legs: front pair, then hind pair with a proper hock
  for (let i = 0; i < 4; i++) { const s = i % 2 ? -1 : 1, hind = i > 1, h = at(B, hind ? [s * 2.9, .2, -9.5] : [s * 3.4, -.6, 9]), f = reach(h, add(p.feet[i], [0, 1.1, 0]), hind ? 17 : 15.6);
    if (hind) { const hock = add(f, [0, 5, -2.6]), kn = ik(h, reach(h, hock, 12.4), 6.6, 6, [s * .3, 0, 1]); m.limb('bone', h, kn, 1.9, 1.2, { group: 10 + i }); m.limb('bone', kn, hock, 1.2, .9, { group: 10 + i }); m.limb('bone', hock, f, .9, .8, { group: 10 + i }); }
    else { const el = ik(h, f, 7.8, 7.9, [s * .3, 0, -1]); m.limb('bone', h, el, 1.8, 1.15, { group: 10 + i }); m.limb('bone', el, f, 1.1, .8, { group: 10 + i }); }
    m.limb('bone', add(f, [0, -.2, -.4]), add(f, [0, -.4, 2.4]), 1.1, .8, { group: 10 + i }); }
  // neck, iron collar with a broken chain, long skull, torn ears
  const n0 = at(B, [0, 3.6, 12]), H = rot(frame(at(B, [0, 8.4, 18.4])), p.pitch + p.hp, p.hy), n1 = at(H, [0, .4, -2.4]); m.limb('bone', n0, n1, 2.1, 1.7, { group: 24 }); const cf = aim(mix(n0, n1, .35), sub(n1, n0)); m.loft(p.ally ? 'leather' : 'iron', cf, [{ y: -1.3, rx: 3.1, rz: 3.1 }, { y: 1.3, rx: 3, rz: 3 }], { group: 25 }); if (!p.ally) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.limb('iron', at(cf, [Math.cos(a) * 2.8, 0, Math.sin(a) * 2.8]), at(cf, [Math.cos(a) * 5, 0, Math.sin(a) * 5]), .8, .25, { group: 25 }); }
  const sw = Math.sin(TAU * p.ph) * 1.6; m.tube(p.ally ? 'leather' : 'iron', [at(cf, [2, -.5, -2.6]), add(at(cf, [3, -.5, -3]), [sw * .4, -4, -1]), add(at(cf, [3, -.5, -3]), [sw, -8, -3])], () => .75, { group: 26, frag: (_, w) => (Math.floor(w * 7) % 2 ? { tone: -.4 } : undefined) });
  m.ball('bone', moved(H, [0, .8, .2]), [3.1, 2.8, 3.7], { group: 30 }); const sn = aim(at(H, [0, -.1, 2.2]), dirOf(H, [0, -.12, 1]), dirOf(H, [0, 1, 0])); m.loft('bone', sn, [{ y: -.5, rx: 2.6, rz: 2 }, { y: 3, rx: 1.8, rz: 1.5 }, { y: 6.4, rx: 1.4, rz: 1.1 }, { y: 7.6, rx: .8, rz: .7 }], { group: 30 });
  const jf = rot(moved(H, [0, -1.7, 1]), .1 + p.jaw), jn = aim(jf.o, dirOf(jf, [0, -.1, 1]), dirOf(jf, [0, 1, 0])); m.loft('bone', jn, [{ y: 0, rx: 2.1, rz: .9 }, { y: 4, rx: 1.4, rz: .75 }, { y: 7.4, rx: .8, rz: .5 }], { group: 31, frag: () => ({ tone: -.12 }) });
  for (const s of [-1, 1]) { m.mark(at(H, [s * 1.9, 1.4, 3]), '#120a10', 0, [[0, 0], [s, 0], [0, 1], [0, -1]], 3); m.mark(at(H, [s * 1.9, 1.4, 3]), p.ally ? '#d8ec8e' : '#ff8a35', 1, p.ally ? [[0, 0], [s, 0]] : [[0, 0]], 3.2); const e = rot(moved(H, [s * 2, 2.6, -1.6]), -.5, 0, -s * .5); m.plate('rag', e, [[-1.5, 0], [1.5, 0], [1, 3.4], [-.2, 5.4], [-1, 3]], .8, { group: 32 }); for (const z of [3.6, 5.4, 7.4]) m.mark(at(sn, [s * 1.2, z - 1.6, -1.5]), '#fff6d8', 0, undefined, 3); }
  // what is left of the shroud it was buried in, and a whip of a tail
  m.grid(p.ally ? 'moss' : 'rag', 12, 8, (u, w) => { const a = (u - .5) * 2.5, z = lerp(-9, 5, w), r = 5.6 + Math.sin(w * 9) * .3; return at(B, [Math.sin(a) * r * .95, .6 + Math.cos(a) * r - Math.abs(a) * .6 + Math.sin(TAU * (p.ph + w)) * .4 * Math.abs(a), z]); }, { group: 33, frag: (u, w) => { const e = Math.abs(u - .5) * 2, j = Math.abs((w * 6.3 + .2) % 1 - .5) * 2; return e > (p.ally ? .1 + j * .16 : .62 + j * .36) || w < .1 * Math.abs((u * 5) % 1 - .5) * 2 ? { cut: true } : undefined; } });
  const T: V3[] = [0, 1, 2, 3, 4].map(i => at(B, [Math.sin(TAU * (p.ph - i * .12)) * i * .8, 1.6 + p.tail * i * 1.7 - i * i * .12, -12 - i * 3])); m.tube('bone', T, w => lerp(1.2, .45, w), { group: 34, seg: 6, frag: (_, w) => (Math.floor(w * 12) % 2 ? { tone: -.28 } : undefined) });
  if (p.die) m.shatter(p.die, 5); grow(m, 1.12); return m;
}
const at2 = (f: ReturnType<typeof frame>, q: V3) => moved(f, q);
export const stand = (): HP => ({ y: 15.5, pitch: 0, feet: [[3.6, 0, 10], [-3.6, 0, 8], [3.2, 0, -12], [-3.2, 0, -9]], hp: .1, hy: 0, jaw: .15, tail: .5, ph: 0 });
