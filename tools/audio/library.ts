// Every sound the sound desk offers: what it is called, what kind it is and where it comes from. tools/audio/basics.ts cuts them all.
// A source is a recording (first/…, basics/…, shelf/… or a name in tools/audio/raw), or a finished sound of an earlier version: "commit:key", or "now:key" for the full mix.
// Bells are a kind of their own, offered for nothing but the Abbot. Left out on purpose: other sounds with a bell or a chime in them, music, and everything from before pass 94 that was synthesized.
export type Entry = { id: string; name: string; kind: string; from: string[]; /** Longest take, in seconds. */ max: number; /** Cut out of a slow swell: a quick rush that goes past you, or one long one. */ shape?: 'rush' | 'long' | /** One event, from where it is first heard to its end. */ 'one' | /** From just before its loudest moment. */ 'peak' | /** All of it, without the rumble. */ 'whole' };
const A = 'aa0a97b', B = 'b04094c', C = 'fc5394f', D = '523e143';
/** The usual length of a kind. */
const KINDS: Record<string, number> = { 'Blades': .6, 'Hits': .6, 'Heavy': 1.4, 'Air and shadow': 1, 'Steps': .4, 'Fire, ice and storm': 1.8, 'Bones and pain': 1.2, 'Iron, stone and wood': 1.4, 'Small things': .5, 'Foes': 1.6, 'Great moments': 4.6, 'Far away': 6, 'Bells': 8, 'Water and mud': 2, 'Beasts and voices': 3 };
const L: Record<string, string> = {
  'Blades': `swing_sharp|Sharp|basics/swing_sharp|.4; swing_heavy|Heavy|basics/swing_heavy|.5; first_swing|Swing 1 (first)|first/swing1,first/swing2|.5; v1_swing|Swing 2|${A}:swing; v2_swing|Swing 3|${B}:swing; v3_swing|Swing 4|now:swing;
    v1_swingH|Big swing 1|${A}:swingH; v2_swingH|Big swing 2|${B}:swingH; v3_swingH|Big swing 3|now:swingH; v1_cut|Cut 1|${A}:cut; v2_cut|Cut 2|${B}:cut; v3_cut|Cut 3|now:cut;
    raw_blade|Long sword|blade; raw_whoosh|Wooden pole|whoosh; raw_cane|Thin cane|cane; old_s_skel|Bone blade|now:s_skel; old_loose|Arrow leaves|now:loose; first_bow|Bow|first/bow; old_whip|Whip|now:whip; raw_whip|Whip crack|whip; old_whirl|Chain whirl|now:whirl|2.4;
    sword_draw|Sword drawn|basics/sword_draw|1.5|one; axe_throw|Axe thrown|basics/axe_throw|1.4|one; raw_bow|Bow drawn|bow|3|one`,
  'Hits': `hit_sharp|Sharp hit|basics/hit_sharp|.4; hit_heavy|Heavy hit|basics/hit_heavy|.4; first_hit|Hit 1 (first)|first/hit1,first/hit2|.4; v1_hit|Hit 2|${A}:hit; v2_hit|Hit 3|${B}:hit; v3_hit|Hit 4|now:hit; v1_hitw|Soft hit 1|${A}:hitw; v2_hitw|Soft hit 2|${B}:hitw; v3_hitw|Soft hit 3|now:hitw;
    v2_hitb|Hard hit 1|${B}:hitb; v3_hitb|Hard hit 2|now:hitb; first_crit|Critical 1 (first)|first/crit|.8; v1_crit|Critical 2|${A}:crit; v2_crit|Critical 3|${B}:crit; v3_crit|Critical 4|now:crit; first_blood|Wet slash|first/blood; old_blood|Blood|now:blood;
    raw_cleave|Cleaver|cleave; raw_clash|Sword on armour|clash; raw_gore|Axe in flesh|gore; raw_smash|Skeleton smashed|smash; raw_wet|Wet stab|wet; raw_plate|Breastplate|plate; first_parry|Blade turned away|first/parry; first_stagger|Guard broken|first/stagger|.8; old_ward|Shield|now:ward; old_knock|Wood knock|now:knock;
    punch|Punch|basics/punch|.6|one; skull|Skull crushed|basics/skull|.9|one; arrow_wood|Arrow in wood|basics/arrow_wood|.7|one`,
  'Heavy': `heavy_earth|Packed earth|basics/heavy_earth; heavy_door|Church door|basics/heavy_door; heavy_shield|Split shield|basics/heavy_shield; heavy_drum|War drum|basics/heavy_drum; heavy_block|Stone block|basics/heavy_block; heavy_armour|Crushed armour|basics/heavy_armour;
    slam_sharp|Sharp blow|basics/slam_sharp|.8; slam_heavy|Heavy blow|basics/slam_heavy|.8; shelf_slam|Long rumble|shelf/slam_sharp_a; first_slam|Slam 1 (first)|first/slam|1; v1_slam|Slam 2|${A}:slam; v2_slam|Slam 3|${B}:slam; v3_slam|Slam 4|now:slam;
    old_pound|Giant's fist|now:pound; old_quake|Quake|now:quake; old_split|Floor splits|now:split; old_flat|Falls flat|now:flat; old_tomb|Tomb|now:tomb|1.8; old_topple|Brazier falls|now:topple; old_stag|Giant kneels|now:stag; old_wreck|Wreck|now:wreck|2;
    v1_d_brute|Giant falls 1|${A}:d_brute; v2_d_brute|Giant falls 2|${B}:d_brute; v3_d_brute|Giant falls 3|now:d_brute; old_blast|Blast|now:blast; first_blast|Blast 1 (first)|first/blast; old_s_boss|Abbot's blow|now:s_boss;
    raw_maul|Sledgehammer|maul; raw_slab|Stone slab|slab|2; raw_taiko|Huge drum|n_taiko; raw_bassdrum|Soft drum|n_bassdrum; raw_tom|Low toms|n_tom; shelf_boom|Boom|shelf/boom|2; old_lid|Coffin lid|now:lid;
    impact|Huge impact|basics/impact|2.4|one; rocks|Rocks fall|basics/rocks|2|one; armour_fall|Armour falls|basics/armour_fall|1.5|one; gate_slam|Gate slams|basics/gate_slam|1.8|one`,
  'Air and shadow': `shadow_breath|Ghost breath|basics/shadow_breath|.45|rush; shadow_smoke|Smoke|basics/shadow_smoke|.45|rush; shadow_velvet|Velvet|basics/shadow_velvet|.45|rush; shadow_pull|Pulled into the dark|basics/shadow_pull|.45|rush; shadow_deep|Raven wing|basics/shadow_deep|.45|rush; shadow_whisper|Whispers|basics/shadow_whisper|.45|rush; shadow_sand|Black sand|basics/shadow_sand|.45|rush;
    long_breath|Long ghost breath|basics/shadow_breath|1.6|long; long_smoke|Long smoke|basics/shadow_smoke|1.6|long; long_pull|Long pull into the dark|basics/shadow_pull|1.6|long; long_whisper|Long whispers|basics/shadow_whisper|1.6|long;
    dash_sharp|Cloak snap|basics/dash_sharp|.4; dash_heavy|Leather coat|basics/dash_heavy|.5; shelf_dash|Long swell|shelf/dash_heavy_a; first_dash|Dash 1 (first)|first/dash|.5; v1_dash|Dash 2|${A}:dash; v2_dash|Dash 3|${B}:dash; v3_dash|Dash 4|now:dash;
    raw_gust|Heavy blanket|gust; raw_cloth|Wool cloak|cloth; raw_cloth2|Canvas|cloth2; raw_breath|Quick breath|breath; raw_breath2|Gasp|breath2; raw_exhale|Breath out|exhale|1.2; raw_hollow|Hollow breath|hollow|1.6; shelf_hollow|Hollow breath 2|shelf/hollow_a|1.6;
    old_t_wraith|Wraith gathers|now:t_wraith; old_s_wraith|Wraith strikes|now:s_wraith; v1_d_ghost|Ghost fades 1|${A}:d_ghost; v3_d_ghost|Ghost fades 2|now:d_ghost; first_ghost|Ghost shriek|first/ghost; old_grace|Close call|now:grace|1.2; old_vigil|Time slows|now:vigil|2; old_fill|Drawn in|now:fill; old_dark|It gets dark|now:dark|1.2; shelf_censer|Censer swings|shelf/censer; first_wind|Blade scrape|first/wind;
    whoosh_dark|Dark whoosh|basics/whoosh_dark|.9|one; rush_dark|Dark whoosh, quick|basics/whoosh_dark|.45|rush; whoosh_slow|Slow whoosh|basics/whoosh_slow|1.4|one; candle_out|Candle blown out|basics/candle_out|1|one; rush_bats|Bat wings, quick|basics/bats|.45|rush`,
  'Steps': `raw_boot|Boot|boot|.3; step_sharp|Mail|basics/step_sharp|.4; step_heavy|Plate|basics/step_heavy|.35; old_step|Soft boot|now:step; old_scuff|Heel on grit|now:scuff|.5; old_back|Footing|now:back; old_tramp|Giant's step|now:tramp|.5; raw_earth|Gravel|earth; raw_hoof|Hooves|hoof|.5`,
  'Fire, ice and storm': `ready_flame|Flame catches|basics/ready_flame|1.6|peak; first_bolt|Lightning 1 (first)|first/bolt; old_bolt|Lightning 2|now:bolt; raw_crack|Lightning crack|crack; raw_thunder|Thunder|thunder|3; first_zap|Spark 1 (first)|first/zap; old_zap|Spark 2|now:zap; raw_spark|Electric arc|spark; first_fire|Fire 1 (first)|first/fire; v1_fire|Fire 2|${A}:fire; old_fire|Fire 3|now:fire; raw_torch|Torch|torch;
    first_freeze|Frost 1 (first)|first/freeze; old_freeze|Frost 2|now:freeze; first_shatter|Ice breaks 1 (first)|first/shatter; old_shatter|Ice breaks 2|now:shatter; raw_ice|Thin ice|ice; raw_glass|Church window|glass; old_wrath|Wrath|now:wrath|5; old_armed|Wrath is ready|now:armed|2; first_priest|Dark magic|first/priest; v1_grave|Grave 1|${A}:grave; old_grave|Grave 2|now:grave;
    fire_burst|Fire burst|basics/fire_burst|1.9|one; match|Match lit|basics/match|1.5|one; ice_lake|Frozen lake cracks|basics/ice_lake|1.8|one; magic|Dark burst|basics/magic|1.3|one; raw_coals|Coals|coals|4|one`,
  'Bones and pain': `first_bones|Bones 1 (first)|first/bones; v1_d_bone|Bones 2|${A}:d_bone; v2_d_bone|Bones 3|${B}:d_bone; v3_d_bone|Bones 4|now:d_bone; raw_bone|Bone snap|bone; raw_bone2|Crunch|bone2; raw_bonefall|Bones dropped|bonefall;
    first_hurt|Hurt 1 (first)|first/hurt; old_hurt|Hurt 2|now:hurt; raw_grunt|Grunt|grunt; old_heart|Heartbeat|now:heart; raw_pulse|Heart, close|pulse; first_dead|Knight falls 1 (first)|first/dead|2.6; old_dead|Knight falls 2|now:dead|3; raw_mutter|Dark word|mutter`,
  'Iron, stone and wood': `place_open|Ground opens|basics/place_open|3|whole; old_chains|Chains|now:chains; raw_chain|Chain dragged|chain; raw_iron|Iron door|iron; raw_drag|Club dragged|drag; old_urn|Urn 1|now:urn; raw_clay|Urn 2|clay; raw_shutter|Shutters|shutter; old_doors|Shrine opens|now:doors; raw_risen|Stone rises|risen; old_rise|Card rises|now:rise; old_open|Card opens|now:open; raw_rope|Rope|rope; raw_book|Book shut|book; old_book|Old book|now:book`,
  'Far away': `far_raven|Raven|now:raven; far_wolf|Wolf|now:wolf|8; far_gate|Old gate|now:gate; far_beam|Roof beam|now:beam|6.5; far_stone|Crypt stone|now:stone; far_moan|Moan|now:moan; far_spade|Somebody digs|basics/far_spade|6|whole; far_monks|Procession|basics/far_monks|7|whole; place_horn|War horn|basics/place_horn|4.5|whole`,
  'Bells': `old_bell|The Abbot's bell|now:bell|9; first_bell|Bell 1 (first)|first/bell|3.4; raw_bell|Bell, close by|bell|9|whole; old_bellFar|Bell far away|now:bellFar|8; old_bellEnd|The bell cracks|now:bellEnd|8`,
  'Small things': `ready_blade|Sword lifted|basics/ready_blade|1.3; v1_soul|Soul 1|${A}:soul; old_soul|Soul 2|now:soul; old_bead|Bead 1|now:bead; raw_bead|Bead 2|bead; first_heal|Healing 1 (first)|first/heal|.9; old_heal|Healing 2|now:heal|.9; first_ready|Ready 1 (first)|first/ready|.7; old_ready|Ready 2|now:ready; old_press|Press|now:press; old_seal|Seal|now:seal|.8; old_leaf|Page 1|now:leaf; raw_page|Page 2|page; coins|Bag of coins|basics/coins|1|one; lock|Old lock|basics/lock|1.5|one`,
  'Water and mud': `quench|Hot iron in water|basics/quench|2|one; splash|Deep splash|basics/splash|1.5|one; drop|Drop in a cave|basics/drop|1.5|one; mud|Step in mud|basics/mud|.9|one`,
  'Beasts and voices': `growl|Growl|basics/growl|2|one; roar|Roar|basics/roar|2|one; crows|Crows fly up|basics/crows|2.5|one; bats|Bats|basics/bats|1.5|one; owl|Owl|basics/owl|2.5|one; snake|Snake|basics/snake|1|one; wail|Ghost woman|basics/wail|3|one; warcry|War cry|basics/warcry|2|one; raw_hum|Low hum|hum|3.5|one`,
  'Foes': `old_t_skel|Skeleton|now:t_skel; old_t_archer|Archer|now:t_archer; old_t_priest|Priest|now:t_priest; old_t_brute|Giant|now:t_brute; old_t_pall|Pallbearer|now:t_pall; old_t_thur|Thurifer|now:t_thur; old_t_boss|Abbot|now:t_boss; old_t_hearse|Hearse|now:t_hearse; old_hooves|Dead horses|now:hooves; old_tyres|Wheels|now:tyres; raw_horse|Snort|horse; old_spawn|Out of the ground|now:spawn; old_bearer|Great foe comes|now:bearer; old_elite|Elite rises|now:elite|2.6`,
  'Great moments': `sfx_level1|Orchestra|sfx/s_level1; sfx_level2|One strike|sfx/s_level2; raw_grand1|Great hit 1|grand1; raw_grand2|Great hit 2|grand2; raw_grand3|Great hit 3|grand3; v1_level|New level 1|${A}:level; v2_level|New level 2|${D}:level; old_reveal|Rare find 1|now:reveal; old_reveal3|Rare find 2|now:reveal3;
    old_take_ember|Taken: fire|now:take_ember; old_take_storm|Taken: storm|now:take_storm; old_take_pale|Taken: ice|now:take_pale; old_take_martyr|Taken: blood|now:take_martyr; old_take_grave|Taken: grave|now:take_grave; old_take_relic|Taken: relic|now:take_relic; old_relic|Relic 1|now:relic; first_relic|Relic 2 (first)|first/relic; raw_choir|Choir|choir|4; raw_monks|Monks|monks|4; raw_organ|Organ|organ|4`,
};
export const LIBRARY: Entry[] = Object.entries(L).flatMap(([kind, list]) => list.split(';').map(s => { const [id, name, from, max, shape] = s.trim().split('|'); return { id, name, kind, from: from.split(','), max: +(max ?? KINDS[kind]), shape: shape as Entry['shape'] }; }));
/** Two or three recordings played as one. A layer: which sound of the library, when, how loud next to the others, how fast. */
export const BLENDS: { id: string; name: string; kind: string; len: number; layers: [of: string, at: number, gain: number, speed: number][] }[] = [
  { id: 'mix_earth', name: 'Earth and stone', kind: 'Heavy', len: .7, layers: [['heavy_earth', 0, 1, .92], ['heavy_block', .003, .7, .9]] },
  { id: 'mix_drum', name: 'Drum and stone', kind: 'Heavy', len: .9, layers: [['raw_taiko', 0, .9, .8], ['raw_maul', 0, .8, .85]] },
  { id: 'mix_axe', name: 'Axe and drum', kind: 'Heavy', len: .7, layers: [['raw_gore', 0, 1, .82], ['heavy_earth', 0, .7, .85]] },
  { id: 'mix_armour', name: 'Armour caved in', kind: 'Heavy', len: .7, layers: [['heavy_earth', 0, 1, 1], ['heavy_armour', 0, .7, .9]] },
  { id: 'mix_shield', name: 'Shield and earth', kind: 'Heavy', len: .7, layers: [['heavy_earth', 0, .9, .95], ['heavy_shield', 0, .8, 1]] },
  { id: 'mix_deep', name: 'Slam 4, deeper', kind: 'Heavy', len: 1, layers: [['v3_slam', 0, 1, .74]] },
  { id: 'mix_deep2', name: 'Slam 2, deeper', kind: 'Heavy', len: 1.1, layers: [['v1_slam', 0, 1, .78]] },
  { id: 'mix_wing', name: 'Breath and wing', kind: 'Air and shadow', len: .5, layers: [['shadow_breath', 0, 1, 1], ['shadow_deep', .02, .8, .9]] },
  { id: 'mix_velvet', name: 'Velvet and whispers', kind: 'Air and shadow', len: .5, layers: [['shadow_velvet', 0, 1, .9], ['shadow_whisper', .04, .6, 1.1]] },
  { id: 'mix_smoke', name: 'Smoke and dark', kind: 'Air and shadow', len: .5, layers: [['shadow_smoke', 0, .7, .85], ['shadow_pull', 0, 1, .85]] },
  { id: 'mix_step', name: 'Shadow and cloak', kind: 'Air and shadow', len: .5, layers: [['shadow_pull', 0, 1, 1], ['raw_cloth', .01, .35, .75]] },
  /* the thirty simple recordings, played lower or together with what the user already liked */
  { id: 'mix_impact', name: 'Impact and stone', kind: 'Heavy', len: 1.2, layers: [['impact', 0, 1, 1], ['heavy_block', 0, .7, .9]] },
  { id: 'mix_slam', name: 'Slam 3 and impact', kind: 'Heavy', len: 1.2, layers: [['v2_slam', 0, 1, 1], ['impact', 0, .7, .9]] },
  { id: 'mix_gate', name: 'Gate and earth', kind: 'Heavy', len: 1, layers: [['heavy_earth', 0, 1, .9], ['gate_slam', 0, .6, .8]] },
  { id: 'mix_rocks', name: 'Earth and rocks', kind: 'Heavy', len: 1.3, layers: [['heavy_earth', 0, 1, .9], ['rocks', .03, .5, .85]] },
  { id: 'mix_fire', name: 'Fire and drum', kind: 'Heavy', len: 1.4, layers: [['raw_taiko', 0, 1, .85], ['fire_burst', 0, .7, .9]] },
  { id: 'mix_thunder', name: 'Impact and lightning', kind: 'Heavy', len: 1.4, layers: [['impact', 0, 1, .9], ['raw_crack', 0, .7, .85]] },
  { id: 'mix_punch', name: 'Punch and bones', kind: 'Hits', len: .5, layers: [['punch', 0, 1, 1], ['first_bones', .005, .5, .9]] },
  { id: 'mix_wetpunch', name: 'Punch and wet stab', kind: 'Hits', len: .5, layers: [['punch', 0, 1, .9], ['raw_wet', 0, .6, .9]] },
  { id: 'mix_platepunch', name: 'Punch on armour', kind: 'Hits', len: .5, layers: [['punch', 0, 1, .9], ['raw_plate', 0, .5, .8]] },
  { id: 'mix_skull', name: 'Skull and earth', kind: 'Hits', len: .7, layers: [['skull', 0, .8, .9], ['heavy_earth', 0, .8, 1]] },
  { id: 'mix_dark', name: 'Dash 2 and dark whoosh', kind: 'Air and shadow', len: .5, layers: [['v1_dash', 0, 1, 1], ['rush_dark', 0, .7, .85]] },
  { id: 'mix_magic', name: 'Whoosh and dark burst', kind: 'Air and shadow', len: .7, layers: [['rush_dark', 0, 1, .9], ['magic', .04, .5, .8]] },
  { id: 'mix_bat', name: 'Bats and smoke', kind: 'Air and shadow', len: .5, layers: [['rush_bats', 0, .8, 1], ['shadow_smoke', 0, .8, .9]] },
  { id: 'mix_draw', name: 'Sword out of the dark', kind: 'Blades', len: 1.3, layers: [['whoosh_dark', 0, .7, .85], ['sword_draw', .05, .8, .85]] },
  { id: 'mix_bolt', name: 'Dark burst and lightning', kind: 'Fire, ice and storm', len: 1.4, layers: [['magic', 0, 1, .8], ['raw_crack', 0, .6, 1]] },
  { id: 'mix_ice', name: 'Lake and glass', kind: 'Fire, ice and storm', len: 1.2, layers: [['ice_lake', 0, 1, .85], ['raw_glass', .02, .5, .8]] },
  { id: 'mix_quench', name: 'Fire put out', kind: 'Fire, ice and storm', len: 2, layers: [['fire_burst', 0, .8, 1], ['quench', .15, .7, .8]] },
  { id: 'drop_deep', name: 'Drop, deeper', kind: 'Water and mud', len: 2, layers: [['drop', 0, 1, .55]] },
  { id: 'splash_deep', name: 'Splash, deeper', kind: 'Water and mud', len: 2, layers: [['splash', 0, 1, .65]] },
  { id: 'growl_deep', name: 'Growl, much deeper', kind: 'Beasts and voices', len: 3, layers: [['growl', 0, 1, .6]] },
  { id: 'roar_deep', name: 'Roar, much deeper', kind: 'Beasts and voices', len: 3, layers: [['roar', 0, 1, .62]] },
  { id: 'warcry_deep', name: 'War cry, deeper', kind: 'Beasts and voices', len: 2.6, layers: [['warcry', 0, 1, .74]] },
  { id: 'wail_deep', name: 'Ghost woman, deeper', kind: 'Beasts and voices', len: 4, layers: [['wail', 0, 1, .7]] },
  { id: 'mix_wail', name: 'Ghost woman and whispers', kind: 'Beasts and voices', len: 3, layers: [['wail', 0, 1, .9], ['long_whisper', .1, .5, .8]] },
  { id: 'mix_beast', name: 'Roar and thunder', kind: 'Great moments', len: 3, layers: [['raw_thunder', 0, 1, .9], ['roar', .05, .7, .75]] },
  { id: 'mix_cry', name: 'War cry and drum', kind: 'Great moments', len: 2.4, layers: [['raw_taiko', 0, 1, .8], ['warcry', 0, .8, .9]] },
  { id: 'mix_choir', name: 'Impact and choir', kind: 'Great moments', len: 4, layers: [['impact', 0, 1, .9], ['raw_choir', 0, .6, .9]] },
  { id: 'mix_horn', name: 'Impact and horn', kind: 'Great moments', len: 4, layers: [['impact', 0, 1, .8], ['place_horn', 0, .7, .9]] },
];
/** The commits whose finished sounds are used. */
export const OLD = [A, B, C, D];
