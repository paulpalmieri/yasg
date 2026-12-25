// Whole trees to play the deep paths with: what somebody would light who goes for one of the three ends, and the same half grown. Written as `id` or `id*ranks`.
import { settle, WAY } from '../../src/sim/ways.ts';
const L = (way: string, n: number, s: string) => { const got = s.trim().split(/\s+/).flatMap(q => { const [id, k] = q.split('*'); return Array.from({ length: Number(k ?? 1) }, () => id); }); const o = settle(WAY.get(way)!, got, n); if (o.length !== got.length) throw new Error(`${way}: ${got.length} points asked, ${o.length} can be true: ${got.filter(g => !o.includes(g))}`); return o; };
export const GRAVES: Record<string, string[]> = {
  bare: [],
  half: L('gravecaller', 14, 'u_edge*3 u_bone*3 u_more*2 u_burst u_drill*2 u_leap u_twice*2'),
  giant: L('gravecaller', 30, 'u_bone*3 u_edge*3 u_wall*2 u_more*2 u_drill*3 u_leap u_stead u_twice*3 u_banner u_bless*2 u_marrow*2 u_quick*3 u_giant u_wide*2 u_fresh'),
  legion: L('gravecaller', 30, 'u_edge*3 u_bone*3 u_fresh*2 u_more*2 u_wide*2 u_drill*3 u_leap u_twice*3 u_bless*2 u_marrow*2 u_day u_quick*3 u_legion u_wall*2'),
  burial: L('gravecaller', 30, 'u_fresh*2 u_edge*3 u_burst u_more*2 u_wide*2 u_give u_shard*3 u_rot*2 u_twice*3 u_big*2 u_marrow*2 u_pull u_quick*3 u_chain u_bone*2'),
};
export const SILVERS: Record<string, string[]> = {
  bare: [],
  half: L('exorcist', 14, 'a_heavy*3 a_far a_bounce*2 a_split*2 a_gain*3 a_sharp*3'),
  hand: L('exorcist', 30, 'a_heavy*3 a_quick*3 a_far a_bounce*2 a_gain*3 a_stone a_catch a_wound*2 a_deep*3 a_skin*2 a_full a_rain a_comet a_split*2 a_glass*2 a_two a_shine'),
  dust: L('exorcist', 30, 'a_heavy*3 a_quick*3 a_far*2 a_bounce*2 a_split*2 a_sharp*3 a_gain*3 a_crit a_wound*2 a_fine*2 a_skin*2 a_eye*3 a_dust a_rain'),
  glass: L('exorcist', 30, 'a_heavy*3 a_far*2 a_quick*3 a_bounce*2 a_glass*2 a_split*2 a_two a_gain*2 a_sharp*3 a_step a_shine*2 a_wound*2 a_beam a_echo a_skin a_eye*2'),
};
