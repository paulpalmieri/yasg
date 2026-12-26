// The order is part of the sprite sheet layout. Keep it independent of the
// drawing files so changing a family of drawings does not renumber the rest.
import type { Img } from '../png.ts';
import { paint, type Drawing } from './iron/brush.ts';
import { signatures } from './iron/signatures.ts';
import { equipment } from './iron/equipment.ts';
import { relics } from './iron/relics.ts';
import { miracles } from './iron/miracles.ts';
import { patrons } from './iron/patrons.ts';
import { virtues } from './iron/virtues.ts';
import { upgrades } from './iron/upgrades.ts';
import { warriors } from './iron/warriors.ts';
import { casters } from './iron/casters.ts';

export const IW = 24;
export const ICONS = [
  'em_strike', 'em_dash', 'em_cast', 'em_wrath', 'em_kindle', 'em_wild', 'em_back', 'em_fever', 'em_L',
  'st_strike', 'st_dash', 'st_cast', 'st_wrath', 'st_prec', 'st_exec', 'st_static', 'st_cond', 'st_L',
  'fr_strike', 'fr_dash', 'fr_cast', 'fr_wrath', 'fr_shat', 'fr_brit', 'fr_still', 'fr_armor', 'fr_L',
  'bl_strike', 'bl_dash', 'bl_cast', 'bl_wrath', 'bl_leech', 'bl_open', 'bl_pen', 'bl_vit', 'bl_L',
  'gr_strike', 'gr_dash', 'gr_cast', 'gr_wrath', 'gr_rest', 'gr_choir', 'gr_reap', 'gr_thorn', 'gr_L',
  'd_plasma', 'd_steam', 'd_pact', 'd_super', 'd_boil', 'd_wisp', 'd_rod', 'd_crow', 'd_red',
  'd_reap', 'm_edge', 'm_keen', 'm_long', 'm_surge', 'm_hardy', 'm_lore', 'm_choice', 'm_fury',
  'm_stride', 'm_breath', 'm_flask', 'm_mercy', 'v_reach', 'v_might', 'v_zeal', 'v_swift', 'v_ready',
  'v_endure', 'v_vigour', 'v_call', 'b_strike', 'b_dash', 'b_cast', 'b_wrath', 'nail', 'chalice',
  'clapper', 'glass', 'feather', 'g_sword', 'g_even', 'g_hush', 'g_book', 'g_pillar', 'g_swords',
  'g_mercy', 'g_choir', 'g_helm', 'g_hood', 'g_coat', 'g_mail', 'g_robe', 'g_steps', 'g_boots',
  'g_shoes', 'mask', 'ring', 'tome', 'relic', 'whet', 'candle', 'chain', 'eye',
  'coin', 'mi_axes', 'mi_moths', 'mi_halo', 'mi_breath', 'mi_hounds', 'up_axes', 'up_moths', 'up_halo',
  'up_breath', 'up_hounds', 'mi_wheel', 'up_wheel', 'mi_fist', 'up_fist', 'mi_shard', 'up_shard', 'mi_mirror',
  'up_mirror', 'mi_hands', 'up_hands', 'v_many', 'u_rise', 'u_bone', 'u_edge', 'u_fresh', 'u_wall',
  'u_more', 'u_burst', 'u_wide', 'u_drill', 'u_leap', 'u_give', 'u_shard', 'u_stead', 'u_twice',
  'u_rot', 'u_banner', 'u_bless', 'u_big', 'u_marrow', 'u_day', 'u_pull', 'u_quick', 'u_giant',
  'u_legion', 'u_chain', 'a_bolt', 'a_heavy', 'a_quick', 'a_far', 'a_bounce', 'a_split', 'a_glass',
  'a_gain', 'a_stone', 'a_sharp', 'a_two', 'a_catch', 'a_wound', 'a_crit', 'a_step', 'a_deep',
  'a_skin', 'a_fine', 'a_shine', 'a_full', 'a_rain', 'a_eye', 'a_beam', 'a_comet', 'a_dust',
  'a_echo', 'h_blade', 'h_edge', 'h_blood', 'h_far', 'h_wide', 'h_doom', 'h_open', 'h_quick',
  'h_dread', 'h_roll', 'h_fire', 'h_back', 'h_shade', 'h_rite', 'h_hunger', 'h_step', 'h_shock',
  'h_follow', 'h_trail', 'h_gain', 'h_weight', 'h_day', 'h_two', 'h_great', 'h_reap', 'h_storm',
  'n_nail', 'n_firm', 'n_storm', 'n_long', 'n_rack', 'n_fed', 'n_heavy', 'n_wit', 'n_conf',
  'n_shut', 'n_fire', 'n_four', 'n_asyl', 'n_tithe', 'n_pyre', 'n_swift', 'n_tight', 'n_arc',
  'n_broad', 'n_step', 'n_last', 'n_after', 'n_reach', 'n_rose', 'n_hammer', 'n_chain', 'u_grave',
  'u_cold', 'a_frost', 'a_spark',
];

const drawings = new Map<string, Drawing>();
for (const family of [signatures, equipment, relics, miracles, patrons, virtues, upgrades, warriors, casters]) {
  for (const [id, draw] of Object.entries(family)) {
    if (drawings.has(id)) throw Error('Duplicate icon ' + id);
    drawings.set(id, draw);
  }
}
if (drawings.size !== ICONS.length || ICONS.some(id => !drawings.has(id))) {
  throw Error('Icon drawings and atlas entries disagree');
}

export function icon(id: string, bare = false, size = IW): Img {
  const draw = drawings.get(id);
  if (!draw) throw Error('Missing icon ' + id);
  return paint(id, draw, size, bare);
}
