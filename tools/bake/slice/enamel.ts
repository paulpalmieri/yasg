// Dark glass and engraved relief, evaluated only when baking. Leave a full
// pixel of ink between pieces and glass even on the smaller skill bar.
import { rgb } from '../png.ts';
import type { Relief } from './relief.ts';

const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
const ink = [9, 7, 15],
  ivory = [255, 242, 201];
type Field = 'embers' | 'lightning' | 'ice' | 'blood' | 'spirit' | 'sun' | 'stone' | 'velvet';

// The light behind a silhouette tells you who it belongs to. Follow the
// action on attack and dash tiles. Keep the centre under the subject.
function setting(id: string): Field {
  if (id.endsWith('_wrath') || id.endsWith('_L') || id.startsWith('up_')) return 'sun';
  switch (id.split('_')[0]) {
    case 'em':
      return 'embers';
    case 'st':
      return 'lightning';
    case 'a':
    case 'fr':
      return 'ice';
    case 'bl':
    case 'h':
      return 'blood';
    case 'gr':
    case 'u':
      return 'spirit';
    case 'g':
    case 'm':
      return 'velvet';
    case 'v':
      return 'sun';
    default:
      return 'stone';
  }
}
function light(field: Field, u: number, v: number, phase: number) {
  const x = u + phase * 0.9,
    y = v + 1,
    r = Math.hypot(x, y),
    a = Math.atan2(y, x);
  const slash = Math.sin(0.88 * x + 1.52 * y + phase);
  const ray = Math.cos(13 * a + phase) + 0.6 * Math.sin(7 * a);
  let k = r < 6 ? 0.48 : r < 8 ? 0.38 : r < 10 ? 0.26 : r < 12 ? 0.13 : 0.055;
  switch (field) {
    case 'embers': {
      const wind = x + y * 0.38 + Math.sin(0.45 * y + phase);
      k += Math.sin(wind * 1.65) > 0.67 && y > -6 ? 0.16 : y < -3 ? -0.05 : 0;
      break;
    }
    case 'lightning':
      if (Math.abs(x + y + Math.sin(0.6 * y + phase) * 2) < 1.5 || ray > 1.25) k += 0.16;
      break;
    case 'ice':
      k += Math.cos(6 * a) > 0.86 || (Math.cos(12 * a) < -0.83 && r < 10) ? 0.17 : -0.025;
      break;
    case 'blood':
      k += slash > 0.78 && Math.abs(y - x) < 16 ? 0.18 : -0.02;
      break;
    case 'spirit':
      if (Math.cos(x + Math.sin(y * 0.46) * 1.6) > 0.4 && r < 12) k += 0.13;
      break;
    case 'sun':
      k += ray > 0.4 && r < 13 ? 0.16 : r > 9.5 && r < 10.4 ? 0.12 : -0.03;
      break;
    case 'stone':
      if (r > 9 && r < 10 && ray > -0.5) k += 0.13;
      break;
    case 'velvet':
      k *= slash > 0.72 && r < 11 ? 0.83 : 0.58;
      break;
  }
  return Math.max(0.02, k);
}

export function enamel(c: Relief, id: string, glass: string, bare: boolean, second?: string) {
  const { W, tag, hot, parts, K } = c;
  const out = c.img(null),
    d = out.d;
  const left = rgb(glass),
    right = second ? rgb(second) : left;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= W ? 0 : tag[y * W + x]);
  // Offset the light so it falls across the weapon or its trail.
  const field = setting(id),
    phase = id.endsWith('_strike') ? -2 : id.endsWith('_dash') ? 2 : 0;
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        o = i * 4,
        t = tag[i];
      const u = (x + 0.5) / K - 12,
        v = (y + 0.5) / K - 12;
      const tint = u < v * 0.44 ? left : right;
      if (!t) {
        if (bare) continue;
        const shadow = at(x - 1, y - 2) || at(x - 2, y - 2);
        const k = d[o + 3] ? 0 : light(field, u, v, phase) * (shadow ? 0.27 : 1);
        // Emissive pixels may cast light through the keyline. Only sample
        // the original flat fire colours, never the light already on the tile.
        let heat = 0,
          source = 0;
        for (let j = Math.max(0, y - 4); j <= Math.min(W - 1, y + 4); j++) {
          for (let col = Math.max(0, x - 4); col <= Math.min(W - 1, x + 4); col++) {
            const b = j * W + col;
            if (!hot[b]) continue;
            const s = (8 * K - 1.7 * Math.hypot(col - x, j - y)) * (d[4 * b + 1] + 80);
            if (s > heat) {
              heat = s;
              source = b;
            }
          }
        }
        const glow = Math.min(0.25, Math.floor(heat / (385 * K)) * 0.05);
        for (let n = 0; n < 3; n++) d[o + n] = clamp(ink[n] + tint[n] * k + d[source * 4 + n] * glow);
        d[o + 3] = 255;
        continue;
      }
      if (hot[i] || c.pit[i] || t < 0) continue;
      const lum = d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11;
      if (lum < 18) continue;
      const hi = at(x, y - 1),
        lo = at(x, y + 1),
        l = at(x - 1, y),
        r = at(x + 1, y);
      const lit = !hi || !l,
        exposed = !lo || !r;
      const cut = parts[t].how === 'cut',
        round = parts[t].how === 'round';
      const bevel = cut && (hi !== t || l !== t);
      const seam = (hi > t || l > t) && lum < 154;
      // Break the broad highlights with two opposed cuts. Run the short
      // scratches across the steel, away from incised lines, eyes and holes.
      const facet = u + 0.56 * v + phase;
      const flank = Math.abs(facet + 4.6) < 1.1 || Math.abs(facet - 5) < 0.6;
      let shine = lit && lum > 116 && ((!hi && !l) || flank) ? 0.65 : bevel && lum > 120 ? 0.36 : flank && cut && lum > 100 ? 0.21 : 0;
      let shade = seam ? 0.61 : 1;
      if (!c.own[i] && !lit && !seam && (cut || round) && hi === t && l === t && r === t) {
        const nick = (x + y + t * 7) % 13;
        if ((v > 0 || u > 2) && (nick === 0 || nick === 3)) shade = round ? 0.81 : 0.64;
        if (nick === 1 && cut && lum > 110) shine = 0.35;
      }
      const rim = exposed && !lit && lum < 130 ? (!lo && !r ? 0.52 : 0.27) : 0;
      for (let n = 0; n < 3; n++) {
        const col = (d[o + n] * 1.13 - 15) * shade;
        d[o + n] = clamp(col + (ivory[n] - col) * shine + tint[n] * rim + (n === 2 ? 6 : 0));
      }
    }
  return out;
}
