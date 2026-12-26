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
export const AXES: Record<string, string[]> = {
  bare: [],
  half: L('headsman', 14, 'h_edge*3 h_blood h_far*2 h_doom*2 h_open h_wide h_roll h_back h_quick*2'),
  fly: L('headsman', 30, 'h_edge h_blood*3 h_far*2 h_open h_quick*3 h_doom*2 h_back h_fire h_hunger h_step h_roll h_trail h_gain*3 h_follow h_two h_weight*3 h_storm h_rite*2 h_wide'),
  fall: L('headsman', 30, 'h_edge*3 h_blood*3 h_wide*2 h_doom*2 h_quick*3 h_dread*2 h_shade*2 h_open h_roll h_hunger h_rite*2 h_shock h_follow h_weight*3 h_great h_step h_gain'),
  heads: L('headsman', 30, 'h_edge*3 h_blood*3 h_far h_doom*2 h_open h_quick*3 h_roll h_fire*2 h_rite*2 h_hunger h_step h_follow h_trail h_gain h_day h_weight*2 h_reap h_wide*2 h_shock'),
};
/** The Inquisitor's: triangles that stay, the hammer, and nails without end. */
export const COURTS: Record<string, string[]> = {
  bare: [],
  half: L('inquisitor', 14, 'n_firm*3 n_storm*3 n_rack n_fed*3 n_wit n_conf*2 n_four'),
  rose: L('inquisitor', 30, 'n_firm*3 n_storm*3 n_long*2 n_rack n_fed*3 n_conf*2 n_shut n_four n_asyl n_tithe*2 n_swift*2 n_tight*3 n_arc*2 n_last n_reach*2 n_rose'),
  hammer: L('inquisitor', 30, 'n_firm*3 n_storm*3 n_rack n_fed*3 n_heavy*3 n_conf*2 n_shut n_fire*3 n_four n_tithe*2 n_pyre n_arc*2 n_broad*2 n_last n_after n_hammer'),
  chain: L('inquisitor', 30, 'n_firm*3 n_storm*3 n_long*2 n_rack n_fed*3 n_heavy n_wit n_conf*2 n_shut n_four n_asyl n_tithe*2 n_swift*2 n_arc*2 n_step n_last n_reach*2 n_chain'),
};
