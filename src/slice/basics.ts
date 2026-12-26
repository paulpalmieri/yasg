// The basic mix: what the hero does, and one piece of music that grows with the night. Nothing else.
// One action, one sound, and no crowd rules. What plays is what the user picked on the desk (Tab, Sound); everything else is silent until they pick something.
// tools/audio/library.ts says what there is to pick from, tools/audio/basics.ts cuts it. What a person might want to change lives in SOUNDS and LAYERS.
import TAKES from './basics.json' with { type: 'json' };
import { BOSS_AT, HUSH, type Ev, type Sim } from '../sim/sim.ts';
import type { Audio2 } from './audio.ts';
import { MORE } from './lines.ts';

type Pick = [key: string, name: string];
/** What is on offer for a sound, most likely first. Anything else in the library can be picked too. */
export type Shelf = [heading: string, ids: string[]][];
export interface Sound { id: string; name: string; hear: string; shelf: Shelf; /** How loud it starts out. */ db: number; /** What plays until something is picked. */ pick: string; /** Pitch, tone, room and lateness, where the user moved them. */ set?: Partial<Voice>; /** What it does when nothing is picked. */ none?: string; /** Under which heading it stands: what you do, what happens round you, or the night itself. */ group?: 'world' | 'place' | 'foe' | 'abbot' | 'power' | 'menu' | 'night'; /** Several may be picked, and take turns. Heard about every so many seconds. */ every?: number; /** blow: heard from the instant it lands. rush: heard from just before its loudest moment. */ as?: 'blow' | 'rush' }
const shelf = (fresh: string, earlier: string, other: string, bells = ''): Shelf => ([['Bells', bells], ['New', fresh], ['From earlier versions', earlier], ['Others', other]] as const).filter(q => q[1]).map(([h, l]) => [h, l.split(' ')]);
/** The groups of the desk, in their order. The night stands with the music. */
export const GROUPS: [Sound['group'], string][] = [[undefined, 'SOUNDS'], ['world', 'WHAT HAPPENS'], ['place', 'PLACES'], ['foe', 'ENEMIES'], ['abbot', 'THE ABBOT'], ['power', 'POWERS AND CLASSES'], ['menu', 'CAMP AND MENUS'], ['night', 'THE NIGHT']];
/** The lines the user built the mix with. lines.ts has the many that came later. */
const FIRST: Sound[] = [
  { id: 'swing', name: 'Swing', db: -10, pick: 'swing_sharp', hear: 'Is there a weight at the end of your arm? It must be over before the next swing starts, and it is never the loudest thing.',
    shelf: shelf('swing_sharp swing_heavy', 'first_swing v1_swing v2_swing v3_swing v1_cut v2_cut v3_cut', 'raw_blade raw_whoosh raw_cane raw_cloth raw_gust old_s_skel old_loose first_bow shadow_velvet shadow_deep shadow_sand') },
  { id: 'swing3', name: 'Third swing', db: -8, pick: 'v2_swingH', none: 'as the swing', hear: 'The breath before the heavy blow. Off, it is your normal swing, a little deeper.',
    shelf: shelf('swing_heavy shadow_deep shadow_velvet mix_wing', 'v1_swingH v2_swingH v3_swingH first_swing v3_swing', 'raw_whoosh raw_blade raw_gust raw_cloth2 old_whirl raw_drag raw_exhale') },
  { id: 'slam', name: 'Heavy blow', db: -2, pick: 'v2_slam', as: 'blow', hear: 'One, two, THREE. The third strike is what the first two were for. Your old ones are under "From earlier versions".',
    shelf: shelf('mix_earth heavy_earth mix_axe mix_drum mix_armour mix_shield heavy_block heavy_drum heavy_door heavy_shield heavy_armour slam_heavy slam_sharp', 'first_slam v1_slam v2_slam v3_slam mix_deep mix_deep2 old_pound old_quake old_split old_flat old_s_boss old_blast first_blast v1_d_brute v2_d_brute v3_d_brute', 'raw_maul raw_slab raw_taiko raw_bassdrum raw_tom shelf_boom raw_gore raw_cleave raw_smash raw_thunder raw_crack old_tomb old_topple old_stag') },
  { id: 'hit', name: 'Hit', db: -12, pick: 'first_bones', set: { pitch: -1.5, tone: -.3, room: .02, late: 15 }, as: 'blow', hear: 'Bones, low and soft, far under the swing. Swing at nothing, then at a foe: you should feel the difference more than hear it.',
    shelf: shelf('hit_sharp hit_heavy', 'first_hit v1_hit v2_hit v3_hit v1_hitw v2_hitw v3_hitw v2_hitb v3_hitb first_crit v1_crit v2_crit v3_crit', 'raw_gore raw_cleave raw_wet raw_clash raw_plate raw_smash raw_bone raw_bone2 first_blood old_blood old_knock old_press heavy_earth') },
  { id: 'dash', name: 'Dash', db: -10, pick: 'v1_dash', as: 'rush', hear: 'You turn into a shadow and are somewhere else. Soft, dark, close to the ground, nothing lands. You will hear it hundreds of times.',
    shelf: shelf('shadow_breath shadow_smoke shadow_velvet shadow_pull shadow_deep shadow_whisper shadow_sand mix_wing mix_velvet mix_smoke mix_step', 'first_dash v1_dash v2_dash v3_dash old_grace old_fill old_dark', 'dash_sharp dash_heavy shelf_dash old_s_wraith old_t_wraith v1_d_ghost v3_d_ghost first_ghost raw_gust raw_cloth raw_breath raw_breath2 raw_exhale raw_hollow raw_torch') },
  { id: 'vigil', name: 'Perfect dash', db: -8, pick: 'raw_pulse', as: 'rush', hear: 'You dashed at the last moment and time slows down. Rare, so it may be bigger than the dash.',
    shelf: shelf('long_breath long_smoke long_pull long_whisper mix_smoke', 'old_vigil old_grace old_fill old_dark', 'raw_hollow shelf_hollow raw_breath2 raw_pulse old_heart old_t_wraith shelf_censer') },
  { id: 'step', name: 'Steps', db: -23, pick: 'step_sharp', hear: 'Walk, stop, walk. You should miss them when they are gone, and never hear them in a fight.',
    shelf: shelf('step_sharp step_heavy', 'raw_boot old_step old_back', 'raw_earth old_scuff old_tramp old_press raw_bead') },
  { id: 'kill', name: 'Kill', db: -12, pick: '', set: { pitch: 2.5, tone: -.75 }, as: 'blow', hear: 'One for each blow, however many fall. Is it a reward, or is it noise?',
    shelf: shelf('', 'first_bones v1_d_bone v2_d_bone v3_d_bone v1_d_ghost v3_d_ghost v1_d_brute v3_d_brute first_crit v3_crit', 'raw_bone raw_bone2 raw_bonefall raw_smash raw_gore old_urn raw_clay old_blood raw_exhale heavy_earth raw_bassdrum') },
  { id: 'hurt', name: 'Getting hurt', db: -4, pick: 'raw_grunt', as: 'blow', hear: 'You must know it at once, without looking at your health.',
    shelf: shelf('heavy_armour heavy_earth mix_armour', 'first_hurt old_hurt v3_hitb old_heart', 'raw_grunt raw_plate raw_clash raw_gore raw_breath2 raw_pulse old_ward first_stagger raw_bassdrum') },
  { id: 'bolt', name: 'Judgment', db: -7, pick: 'old_bell', set: { pitch: 3, tone: .2, room: .04, late: 10 }, as: 'blow', hear: 'It comes down from the sky where you point. It should feel like a sentence.',
    shelf: shelf('mix_earth mix_drum', 'first_bolt old_bolt old_quake old_split old_pound old_blast first_blast', 'raw_crack raw_thunder raw_maul raw_slab raw_taiko old_zap raw_spark raw_glass raw_whip', 'old_bell first_bell raw_bell old_bellFar old_bellEnd') },
  { id: 'body', name: 'Judgment weight', db: -9, pick: '', none: 'only the sound above', set: { pitch: -4, tone: -.6, room: .06, late: 10 }, as: 'blow', hear: 'Under the sound of Judgment, at the same instant: the floor taking the blow. You should feel it in your chest and still hear the other one.',
    shelf: shelf('heavy_earth mix_earth heavy_drum mix_deep', 'old_quake old_pound v2_slam old_s_boss v2_d_brute', 'raw_earth raw_maul raw_slab raw_bassdrum raw_taiko') },
  { id: 'wrath', name: 'Wrath', db: -2, pick: 'old_wrath', hear: 'The biggest thing you can do. Everything else may wait for it.',
    shelf: shelf('long_pull', 'old_wrath old_reveal3 old_quake old_wreck', 'raw_thunder raw_choir raw_monks raw_organ raw_grand2 shelf_boom raw_taiko') },
  { id: 'soul', name: 'Soul', db: -22, pick: '', hear: 'You pick up hundreds. It should be felt like a grain of sand, or not at all.',
    shelf: shelf('', 'v1_soul old_soul old_bead old_heal', 'raw_bead old_press raw_page old_leaf shadow_breath') },
  { id: 'level', name: 'New level', db: -6, pick: 'old_armed', set: { pitch: 3.5, tone: .1, room: .44 }, hear: 'You have just become stronger, and the game waits for you to choose.',
    shelf: shelf('', 'sfx_level1 sfx_level2 v1_level v2_level old_reveal old_reveal3 old_armed', 'raw_grand1 raw_grand2 raw_grand3 raw_choir raw_monks raw_organ raw_taiko old_take_ember old_take_storm old_take_pale old_take_martyr old_take_grave') },
  { id: 'dead', name: 'Death', db: -4, pick: 'raw_grand2', hear: 'He falls. It should make you want to stand up again.',
    shelf: shelf('', 'first_dead old_dead', 'old_stag v3_d_brute raw_exhale raw_pulse raw_bassdrum raw_slab long_breath raw_monks') },
  { id: 'armed', name: 'Wrath is ready', group: 'world', db: -2, pick: 'raw_shutter', set: { pitch: 4, tone: .15, room: .44, late: -80 }, hear: 'Said once, when it is full. You should know it without looking, even in a crowd, and want to use it.',
    shelf: shelf('ready_flame ready_blade', 'old_armed first_ready old_fill old_dark', 'old_fire first_fire raw_torch long_breath long_pull raw_breath2 raw_drag raw_shutter raw_monks raw_taiko raw_grand2') },
  { id: 'ready', name: 'Judgment is ready', group: 'world', db: -14, pick: '', hear: 'Quiet and dry, like something that settles in your hand. You will hear it often.',
    shelf: shelf('ready_blade shadow_deep', 'old_ready first_ready old_back old_press old_seal', 'old_knock raw_plate raw_boot raw_book raw_shutter raw_taiko raw_bassdrum heavy_earth') },
  { id: 'low', name: 'Close to death', group: 'world', db: -10, pick: '', hear: 'It repeats while you have little health left, faster and louder the less there is. It should make you careful, not annoyed.',
    shelf: shelf('', 'old_heart', 'raw_pulse raw_bassdrum raw_tom heavy_earth raw_breath raw_breath2 raw_exhale raw_grunt old_press') },
  { id: 'heal', name: 'Healing', group: 'world', db: -14, pick: 'first_ready', hear: 'Relief. Only for more than a few points of health at once.',
    shelf: shelf('long_breath shadow_breath', 'old_heal first_heal old_grace old_fill v1_soul', 'raw_exhale raw_breath raw_wet raw_bead') },
  { id: 'place', name: 'A place appears', group: 'place', db: -8, pick: 'place_horn', hear: 'The vault, the font or the altar comes out of the ground, far from you. It should make you look at the map. It comes from the side where the place is.',
    shelf: shelf('place_open place_horn long_pull', 'old_quake old_tomb old_doors old_rise old_split old_bearer old_elite', 'raw_risen raw_slab raw_iron raw_shutter raw_thunder raw_taiko shelf_boom raw_monks far_stone') },
  { id: 'child', name: 'Lost Soul appears', group: 'place', db: -10, pick: 'far_moan', none: 'as a place', hear: 'A child is somewhere out there in the dark. Softer than the other places. Off, it sounds like them.',
    shelf: shelf('long_whisper long_breath', 'first_ghost v1_d_ghost v3_d_ghost v1_soul old_heal first_heal old_dark', 'far_moan raw_exhale raw_breath raw_hollow shelf_hollow') },
  { id: 'used', name: 'A place opens', group: 'place', db: -7, pick: 'old_doors', hear: 'You won the vault, paid the font or the altar, or brought the child home. This is a reward.',
    shelf: shelf('place_open', 'old_lid old_doors old_open old_seal old_reveal old_reveal3 old_relic first_relic', 'raw_shutter raw_iron raw_slab raw_grand3 old_take_relic') },
  { id: 'smash', name: 'Things break', group: 'world', db: -14, pick: 'old_shatter', as: 'blow', hear: 'Urns and braziers. It makes the ground under you real, as long as it stays small.',
    shelf: shelf('', 'old_urn old_topple old_shatter old_chains old_fire', 'raw_clay raw_smash raw_bonefall raw_bone2 raw_glass raw_slab') },
  { id: 'chosen', name: 'Power chosen', group: 'world', db: -10, pick: 'old_open', hear: 'Your choice is made, and the fight goes on at once. Short.',
    shelf: shelf('ready_flame', 'old_take_ember old_take_storm old_take_pale old_take_martyr old_take_grave old_take_relic old_open old_seal', 'raw_taiko raw_bassdrum heavy_earth raw_book raw_page') },
  { id: 'abbot', name: 'The Abbot comes', group: 'world', db: -2, pick: 'raw_bell', hear: 'After six seconds of silence. His bell must be the largest thing you have heard all night, larger than the one of Judgment.',
    shelf: shelf('place_horn', 'old_elite old_quake old_reveal3', 'raw_thunder shelf_boom raw_organ raw_monks raw_taiko', 'old_bell first_bell raw_bell old_bellFar old_bellEnd') },
  { id: 'won', name: 'You win', group: 'world', db: -4, pick: 'sfx_level1', hear: 'The night is over and you are still there.',
    shelf: shelf('long_breath', 'sfx_level1 sfx_level2 v2_level old_reveal3 old_relic', 'raw_exhale raw_organ raw_choir raw_monks raw_grand3 far_raven') },
  { id: 'far', name: 'Far away', group: 'night', db: -16, pick: '', every: 28, hear: 'Somewhere out there, never two at once. Pick as many as you like: they take turns. If you turn your head, it is good. If you hear it coming, make it rarer.',
    shelf: shelf('far_spade far_monks place_horn', 'far_raven far_wolf far_gate far_beam far_stone far_moan', 'raw_rope raw_iron old_spawn first_ghost') },
];
/** One line for everything that can be heard, group by group. */
export const SOUNDS: Sound[] = GROUPS.flatMap(([g]) => [...FIRST, ...MORE].filter(s => s.group === g));
/** The latest recordings, offered first on every line they might suit. Add the next batch here. */
const LATEST: Record<string, string> = {
  swing: 'whoosh_dark rush_dark axe_throw sword_draw', swing3: 'whoosh_slow whoosh_dark mix_draw axe_throw', slam: 'mix_slam mix_impact impact mix_rocks mix_gate mix_fire mix_skull gate_slam armour_fall rocks', hit: 'mix_punch punch skull mix_wetpunch mix_platepunch mix_skull arrow_wood mud',
  dash: 'mix_dark rush_dark rush_bats mix_bat mix_magic whoosh_dark candle_out', vigil: 'mix_magic whoosh_slow magic bats snake raw_hum candle_out', step: 'mud', kill: 'mix_punch skull mix_skull punch arrow_wood candle_out mix_ice', hurt: 'punch mix_platepunch mix_wetpunch skull armour_fall growl',
  bolt: 'mix_thunder impact mix_impact mix_bolt mix_fire magic fire_burst ice_lake gate_slam', body: 'impact punch mix_impact mix_rocks', wrath: 'roar warcry mix_beast mix_cry roar_deep warcry_deep mix_choir mix_horn impact fire_burst', soul: 'coins drop match candle_out',
  level: 'mix_choir mix_cry mix_horn warcry impact fire_burst', dead: 'impact mix_choir armour_fall wail_deep growl_deep candle_out', armed: 'growl roar warcry sword_draw mix_draw fire_burst match growl_deep', ready: 'lock sword_draw match arrow_wood raw_bow drop', low: 'punch drop drop_deep mud',
  heal: 'drop drop_deep quench mix_quench splash candle_out', place: 'rocks mix_rocks mix_horn mix_gate growl_deep crows', child: 'wail mix_wail wail_deep owl drop', used: 'lock coins gate_slam rocks mix_choir', smash: 'rocks armour_fall skull splash splash_deep ice_lake coins',
  chosen: 'match lock coins sword_draw quench fire_burst', abbot: 'mix_choir mix_horn mix_beast growl_deep roar_deep warcry_deep', won: 'warcry mix_cry mix_choir crows owl', far: 'owl crows wail wail_deep warcry_deep growl_deep roar_deep bats drop rocks raw_coals raw_hum',
};
for (const s of FIRST) if (LATEST[s.id]) { const had = new Set(s.shelf.flatMap(q => q[1])); s.shelf.unshift(['Newest', LATEST[s.id].split(' ').filter(id => !had.has(id))]); }
/** All of them together, for the top of the long list. */
export const NEWEST = [...new Set(Object.values(LATEST).flatMap(q => q.split(' ')))];
/** What every sound of the library is called, by kind, for whoever wants to look further than the shelf. */
const BOOK = TAKES as unknown as Record<string, [name: string, kind: string, takes: [at: number, len: number, top: number, front: number][]]>;
export const nameOf = (id: string) => BOOK[id]?.[0] ?? '';
/** Bells are offered for the Abbot and what his own bell does, and for Judgment because the user chose one for it. Nothing else rings, so they are not in the long list. */
export const KINDS: Shelf = [...new Set(Object.values(BOOK).map(q => q[1]))].filter(k => k !== 'Bells').map(k => [k, Object.keys(BOOK).filter(id => BOOK[id][1] === k)]);
/** The sounds that are picked for a line: one, or several where they take turns. */
export const chosen = (pick: string) => pick ? pick.split(' ') : [];
export interface Layer { id: string; name: string; hear: string; picks: Pick[]; db: number; /** The choice until another is made, -1 for none. */ pick: number; /** Seconds into the run: first heard, and all there. 0 and 0 is always. */ from: number; full: number; /** Only in a run: the camp and the title are quiet. */ run?: boolean; /** Part of the night, not of the music: it never steps back for a blow. */ night?: boolean; /** As loud as the nearest fire is close. */ near?: boolean }
export const LAYERS: Layer[] = [
  { id: 'pad', name: 'Ground', pick: 0, db: 0, from: 0, full: 0, picks: [['pad_deep', 'Deep'], ['pad_open', 'Open']], hear: 'The floor everything stands on. Which one could you leave on for ten minutes?' },
  { id: 'tune', name: 'Melody', pick: 1, db: 0, from: 0, full: 115, picks: [['tune_lute', 'Lute'], ['tune_flute', 'Flute']], hear: 'Can you hum it? Do you still like it the fifth time round?' },
  { id: 'slow', name: 'Slow drum', run: true, pick: 0, db: 0, from: 0, full: 25, picks: [['slow', 'Drum']], hear: 'Felt more than heard. If you start counting along, it is too loud. Only in a run.' },
  { id: 'strings', name: 'Strings', run: true, pick: 0, db: 1, from: 0, full: 95, picks: [['strings', 'Strings']], hear: 'They should make you lean forward. If they buzz, turn them down or bring them in later. Only in a run.' },
  { id: 'war', name: 'War drums', run: true, pick: 0, db: 0, from: 0, full: 0, picks: [['war', 'Drums']], hear: 'They push you, and you still hear your sword. Only in a run.' },
  { id: 'air', name: 'Night air', night: true, pick: 0, db: 0, from: 0, full: 0, picks: [['air', 'Wind'], ['air_low', 'Low wind'], ['leaves', 'Leaves']], hear: 'You should only notice it when you switch it off. It is also what is left in the silence before the Abbot.' },
  { id: 'deep', name: 'Crypt', night: true, run: true, pick: 1, db: 0, from: 0, full: 0, picks: [['crypt', 'Crypt'], ['crypt_low', 'Deeper']], hear: 'The hollow under the graveyard. If it opens later in the night, drag "hear minute" to hear it come. Only in a run.' },
  { id: 'dead', name: 'The dead', night: true, run: true, pick: -1, db: 12, from: 0, full: 0, picks: [['dead', 'Murmur'], ['dead_low', 'Deeper']], hear: 'Many of them, far below, without words. If you can tell for sure that it is there, it is too loud. Only in a run.' },
  { id: 'fire', name: 'Fires', night: true, near: true, pick: 1, db: 0, from: 0, full: 0, picks: [['fire', 'Fire'], ['fire_low', 'Low fire']], hear: 'Walk up to a brazier and away again. Warmth in all that dark. In the camp it is always there.' },
];
/** Seconds one turn of a file lasts. Must be what tools/audio/basics.ts cuts: tools/play/basics.ts compares them. */
export const TURN: Record<string, number> = { air: 26, pad_deep: 36, pad_open: 17.5, tune_lute: 30, tune_flute: 30, air_low: 36, leaves: 15, crypt: 26, crypt_low: 37, dead: 14, dead_low: 19, fire: 20, fire_low: 26, slow: 30, strings: 30, war: 30 };
/** Every file opens with half a second of its own end. */
const PRE = .5;

/** pick: a sound of the library, or nothing. Pitch in half tones. Tone from -1 dark to 1 bright. Room 0 to 1. Late in thousandths of a second. */
export type Voice = { /** Several are written with a space between them. */ pick: string; db: number; pitch: number; tone: number; room: number; late: number; every?: number };
export type Part = { pick: number; db: number; from: number; full: number };
export type Desk = { on: boolean; music: number; /** All of the night: the quiet layers under the music. */ night: number; effects: number; /** How far the music steps back for a hit or a heavy blow. */ dip: number; voices: Record<string, Voice>; parts: Record<string, Part> };
export const fresh = (): Desk => ({
  on: true, music: -11, night: -18, effects: -18, dip: 11,
  voices: Object.fromEntries(SOUNDS.map(s => [s.id, { pick: s.pick, db: s.db, pitch: 0, tone: 0, room: .12, late: 0, ...s.set, ...s.every ? { every: s.every } : {} }])),
  parts: Object.fromEntries(LAYERS.map(l => [l.id, { pick: l.pick, db: l.db, from: l.from, full: l.full }])),
});
const STORE = 'ashen.desk';
/** The first desk had three numbered choices for each of five sounds. */
const ONCE: Record<string, string[]> = { swing: ['first_swing', 'swing_sharp', 'swing_heavy'], hit: ['first_hit', 'hit_sharp', 'hit_heavy'], slam: ['first_slam', 'slam_sharp', 'slam_heavy'], dash: ['first_dash', 'dash_sharp', 'dash_heavy'], step: ['raw_boot', 'step_sharp', 'step_heavy'] };
/** Takes what is known and sound from a saved desk, and leaves the rest as it is made. */
export function restore(text: string | null): Desk {
  const d = fresh();
  try {
    const s = JSON.parse(text ?? 'null'); if (!s) return d;
    const take = (to: Record<string, unknown>, from: Record<string, unknown> | undefined) => { for (const k of Object.keys(to)) if (typeof to[k] !== 'object' && typeof from?.[k] === typeof to[k] && (typeof to[k] !== 'number' || Number.isFinite(from![k]))) to[k] = from![k]; };
    take(d, s);
    for (const { id, pick } of SOUNDS) {
      const v = d.voices[id], was = s.voices?.[id]; if (typeof was?.pick === 'number') { /* what was off had no level worth keeping */ if (was.pick < 0) { v.pick = ''; continue; } was.pick = ONCE[id]?.[was.pick] ?? pick; }
      take(v, was); if (v.pick) v.pick = chosen(v.pick).filter(q => BOOK[q]).join(' ') || pick;
    }
    for (const { id, picks } of LAYERS) { take(d.parts[id], s.parts?.[id]); d.parts[id].pick = Math.max(-1, Math.min(picks.length - 1, Math.round(d.parts[id].pick))); }
  } catch { /* not ours: start fresh */ }
  return d;
}

/** Only what differs from how it is made, to be pasted into a chat. restore() reads it back. */
export function recipe(d: Desk) {
  const less = (a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> => Object.fromEntries(Object.entries(a).flatMap(([k, v]) => { if (typeof v !== 'object') return v === b[k] ? [] : [[k, v]]; const q = less(v as Record<string, unknown>, b[k] as Record<string, unknown>); return Object.keys(q).length ? [[k, q]] : []; }));
  return JSON.stringify({ basics: 2, ...less(d, fresh()) });
}

const dB = (d: number) => 10 ** (d / 20), clamp = (v: number, a = 0, z = 1) => Math.max(a, Math.min(z, v));
/** How much of a layer is there at a moment of the run. */
export const grown = (p: Part, t: number) => { if (p.full <= 0) return 1; const u = clamp((t - p.from) / Math.max(.01, p.full - p.from)); return u * u * (3 - 2 * u); };
/** The Claymore sounds lower and the Rapier higher: the same steel. */
const ARM: Record<string, number> = { g_even: 1.16, g_hush: .86 };
/** A swing is loudest this long before the blade lands. */
const LEAD = .045;

type Live = { file: string; src: AudioBufferSourceNode; g: GainNode; v: number };
/** What the camp and the menus ask for, and which line answers. A few say it themselves (`as` in main.ts). */
const MENU: Record<string, string> = { press: 'press', open: 'page', book: 'page', leaf: 'page', seal: 'learn', fire: 'burn', lid: 'chest', grace: 'find' };
export class Basics {
  desk: Desk;
  /** The desk may ask to hear another minute of the night than the one that is played. */ minute: number | null = null;
  /** Heard alone, for as long as the desk wants it. */ solo = '';
  mute = false;
  private a: Audio2;
  private n: { sfx: GainNode; mus: GainNode; night: GainNode; dip: GainNode; wet: GainNode; eyes: [AnalyserNode, AnalyserNode] } | null = null;
  /** Sounds of the library that have been asked for. */ private sounds = new Map<string, Promise<AudioBuffer | null>>(); private ready = new Map<string, AudioBuffer>();
  private files = new Map<string, AudioBuffer | null>();
  private live = new Map<string, Live>();
  private t0 = 0;
  private last = new Map<string, number>(); private turnOf = new Map<string, string>();
  /** 0 to 1: how close the nearest fire is, and how close you are to death. */ private flame = 0; private fear = 0; private beat = 0; private far = 12; private looked = -9; private seen = 0;
  private t = 0; private camp = true; private down = 0; private stepAt = -9;
  /** What one swing met, gathered until the picture is drawn. */
  private met = 0; private fell = 0; private at = new Map<string, number>(); private slam: Ev | null = null; private arm = 1; private crit = false; private great = false; private wrath = false;

  constructor(a: Audio2) {
    this.a = a;
    let saved: string | null = null; try { saved = localStorage.getItem(STORE); } catch { /* storage may be blocked */ }
    this.desk = restore(saved);
    a.still(this.desk.on); a.heard = (n, as, at) => this.menu(as ?? MENU[n] ?? '', at);
  }
  get on() { return this.desk.on; }
  save() { try { localStorage.setItem(STORE, JSON.stringify(this.desk)); } catch { /* storage may be blocked */ } }
  /** Between this mix and the full one from before. */
  use(on: boolean) { this.desk.on = on; this.a.still(on); this.save(); this.turn(); }

  /** The browser only gives us sound after the first click, so this is asked for again and again until it does. */
  private wake() {
    const c = this.a.c; if (this.n || !c || !this.on) return !!this.n && this.on;
    const gain = (to: AudioNode, v = 1) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    /* it only catches what would clip. It is never heard working */
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08; lim.connect(c.destination);
    const eye = (from: AudioNode) => { const e = c.createAnalyser(); e.fftSize = 1024; from.connect(e); return e; };
    const sfx = gain(lim), mus = gain(lim), night = gain(lim), dip = gain(mus), room = c.createConvolver(), wet = gain(room); room.normalize = false; room.connect(sfx);
    this.n = { sfx, mus, night, dip, wet, eyes: [eye(mus), eye(sfx)] };
    this.t0 = c.currentTime + .1;
    this.fetch('lib/room.flac').then(b => { room.buffer = b; });
    for (const s of SOUNDS) for (const id of chosen(this.desk.voices[s.id].pick)) void this.need(id);
    return true;
  }
  private fetch(f: string) { return fetch('sfx/' + f).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(f))).then(b => this.a.c!.decodeAudioData(b)).catch(() => null); }

  /** Fetches a sound of the library, once. Only what is picked is ever loaded, and what the desk is about to offer. */
  need(id: string) {
    if (!BOOK[id] || !this.a.c) return Promise.resolve(null);
    let p = this.sounds.get(id); if (!p) this.sounds.set(id, p = this.fetch(`lib/${id}.flac`).then(b => { if (b) this.ready.set(id, b); else this.sounds.delete(id); return b; }));
    return p;
  }

  // ---- effects
  /** A line nobody has made yet, like the warning of a new enemy, is a silent one. */
  has(id: string) { return !!this.desk.voices[id]?.pick; }
  /** lands: seconds until the blade arrives, for sounds that swell towards something. */
  play(id: string, o: { in?: number; lands?: number; db?: number; rate?: number; pan?: number; /** This one, whatever is picked. */ only?: string } = {}) {
    if (!this.on || !this.wake()) return;
    const c = this.a.c!, n = this.n!, s = SOUNDS.find(q => q.id === id)!, v = this.desk.voices[id]; let of = o.only ?? v.pick; if (!of) return;
    /* where several are picked they take turns, never the same twice running */
    if (of.includes(' ')) { const all = chosen(of).filter(q => q !== this.turnOf.get(id)); of = all[Math.random() * all.length | 0]; this.turnOf.set(id, of); }
    const buffer = this.ready.get(of); if (!buffer) { void this.need(of); return; }
    const takes = BOOK[of][2], was = this.last.get(id) ?? -1;
    let k = Math.random() * takes.length | 0; if (takes.length > 1 && k === was) k = (k + 1) % takes.length; this.last.set(id, k);
    const [at, len, top, front] = takes[k], rate = (o.rate ?? 1) * 2 ** (v.pitch / 12) * (.97 + Math.random() * .06), now = c.currentTime;
    /* whatever was recorded before the moment that counts is left out */
    const skip = s.as === 'blow' ? Math.max(0, front - .002) : s.as === 'rush' ? Math.max(0, top - .12) : 0;
    const when = now + (o.in ?? 0) + v.late / 1000 + (o.lands === undefined ? 0 : o.lands - LEAD - top / rate), start = Math.max(now, when);
    const src = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); src.buffer = buffer; src.playbackRate.value = rate;
    const loud = dB(v.db + (o.db ?? 0)); g.gain.value = loud; if (skip > 0) { g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(loud, start + (s.as === 'rush' ? .02 : .0015)); } p.pan.value = clamp(o.pan ?? 0, -.6, .6);
    let head: AudioNode = src;
    if (Math.abs(v.tone) > .01) for (const [type, f, d] of [['lowshelf', 260, -9], ['highshelf', 2400, 9]] as const) { const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; q.gain.value = d * v.tone; head = head.connect(q); }
    head.connect(g).connect(p).connect(n.sfx);
    if (v.room > .005) { const w = c.createGain(); w.gain.value = v.room; p.connect(w).connect(n.wet); }
    /* too late for the start of it: begin inside, so that what matters still lands on time */
    const from = skip + Math.min(Math.max(0, now - when) * rate, top * .8); src.start(start, at + from, len - from);
    if (this.desk.dip > 0 && (id === 'hit' || id === 'crit' || id === 'slam')) { const d = n.dip.gain, k2 = start; d.cancelScheduledValues(k2); d.setTargetAtTime(dB(-this.desk.dip * (id === 'slam' ? 1 : .6)), k2, .01); d.setTargetAtTime(1, k2 + .09, .16); }
  }
  /** Not more often than every `gap` seconds. */
  private now(id: string, gap: number, o: Parameters<Basics['play']>[1] = {}) { const t = this.a.now; if (!this.has(id) || t - (this.at.get(id) ?? -9) < gap) return; this.at.set(id, t); this.play(id, o); }
  /** Its own sound, or the one it borrows for as long as it has none. */
  private or(id: string, other: string, gap: number, borrowed: Parameters<Basics['play']>[1] = {}, own: Parameters<Basics['play']>[1] = {}) { if (this.has(id)) this.now(id, gap, own); else this.now(other, gap, borrowed); }
  /** The camp and the menus. `hear` in lines.ts says which is which. */
  private menu(id: string, at = 0) { if (id && this.on) this.now(id, .04, { in: at }); }
  /** The third swing has its own sound, or is the normal one, deeper. */
  third(o: { in?: number; lands: number; rate?: number }) { if (this.has('swing3')) this.play('swing3', o); else this.play('swing', { ...o, rate: (o.rate ?? 1) * .82, db: 2 }); }
  /** Judgment, and the floor under it. */ private verdict() { this.now('bolt', .1); this.now('body', .1); }
  event(e: Ev, S: Sim) {
    if (!this.on) return;
    /* from its side, and quieter the further away it is */
    const at = (soft = 12) => ({ pan: (e.x - S.p.x) / 300, db: -soft * clamp((Math.hypot(e.x - S.p.x, e.z - S.p.z) - 140) / 320) });
    switch (e.k) {
      /* ---- enemies: a warning, a blow, and what breaks */
      case 'wind': this.or(e.id === 'wax' ? 'w_boss' : 'w_' + e.id, 'wind', .1, at(8), at(8)); break;
      case 'loose': this.now('loose', .08, at()); break;
      case 'strike': { const z = e.zone, id = z.src?.f.id; if (z.wax || z.k === 'ring') break; const line = id === 'boss' ? 's_boss' : id === 'brute' || id === 'pall' || id === 'thur' ? 's_big' : 'strike'; this.or(line, 'strike', .08, at(), at()); break; }
      case 'stagger': if (e.big) this.now('foil', .1, at()); break;
      case 'ward': case 'plate': case 'lid': this.now('ward', .07); break; case 'wardbreak': this.now('wardbreak', .1); break;
      case 'spawn': if (e.id !== 'boss') this.now('spawn', 1.1, at()); break; case 'elite': this.now('elite', .4, at(6)); break;
      case 'wave': this.now('wave', .5, at(6)); break; case 'broken': case 'scatter': this.now('beaten', .5); break;
      case 'hearse': this.now('hearse', 1, at(4)); break; case 'gallop': this.now('gallop', .6, at()); break; case 'overturn': this.now('wreck', .5, at(6)); break;
      /* ---- the Abbot */
      case 'rush': this.now('charge', .3); break; case 'toll': this.now('toll', .3); break; case 'crash': this.now('crash', .3); break; case 'phase': this.play('phase'); break; case 'finale': this.play('finale'); break;
      /* ---- places */
      case 'dent': this.now('dent', .07); break; case 'pour': this.now('pour', .1); break; case 'wake': case 'climb': case 'stir': this.now('climb', .6, at(6)); break; case 'clutch': case 'gutter': this.now('clutch', .6, at(6)); break;
      case 'shrine': if (!e.n) this.now('shrine', 1, at(6)); break; case 'taper': this.now('taper', .1); break; case 'virtue': this.now('virtue', .5); break;
      /* ---- powers, by god, and what fights by itself. All of it often, so never more than a few in a second */
      case 'boom': this.now(({ ember: 'p_ember', storm: 'p_storm', pale: 'p_pale', grave: 'p_grave' } as Record<string, string>)[e.c] ?? 'p_auto', .15, at()); break;
      case 'moth': case 'throw': case 'rolls': case 'embers': case 'phoenix': this.now('p_ember', .15, at()); break; case 'zap': case 'arc': case 'beam': case 'charged': this.now('p_storm', .15, at()); break;
      case 'freeze': case 'splint': case 'prism': case 'star': case 'gust': case 'crack': this.now('p_pale', .15, at()); break; case 'burst': case 'swords': case 'hall': case 'price': case 'behead': this.now('p_martyr', .15, at()); break;
      case 'graves': case 'reap': case 'exhume': case 'hunt': case 'ferry': case 'whelp': this.now('p_grave', .15, at()); break; case 'axes': case 'halo': case 'volley': case 'trine': case 'fist': case 'rally': case 'mirrored': case 'mimed': this.now('p_auto', .15, at()); break;
      case 'ascend': this.now('p_last', .5); break;
      /* ---- classes */
      case 'headoff': this.now('head', .09); break; case 'raised': if (!e.again) this.now('soldier', .15); break; case 'manfell': this.now('manfell', .15); break; case 'giantup': case 'giantslam': this.now('giant', .15); break;
      case 'mirror': this.now('mirror', .1); break; case 'mirrorgone': if (e.broke) this.now('mirror', .1); break;
      /* ---- more of what you do */
      case 'cast': this.now('call', .1); break; case 'full': this.now('heft', .2); break; case 'lunge': this.now('lunge', .1); break; case 'wardhit': case 'stayed': case 'guarded': this.now('guard', .1); break;
      case 'haul': this.now('found', .3); break; case 'relic': this.play('relic'); break;
      case 'swing': { const third = e.n === 3, speed = S.atkSpeed(), o = { lands: S.atk(third ? 'atk3' : 'atk1').hit / speed, rate: (this.arm = ARM[e.w ?? ''] ?? 1) * Math.min(1.25, speed) }; if (third) this.third(o); else this.play('swing', o); break; }
      case 'slam': this.slam = e; break;
      case 'hit': if (e.src === 'strike' && !e.dull) { this.met++; if (e.crit) this.crit = true; } break;
      case 'die': this.fell++; if (e.elite || e.id === 'brute' || e.id === 'pall' || e.id === 'thur' || e.id === 'hearse') this.great = true; break;
      case 'dash': this.play('dash'); break;
      /* a perfect dash is a dash and more */
      case 'vigil': this.now('vigil', .3); break;
      case 'hurt': this.now('hurt', .12); break;
      /* what falls from the sky is Judgment, whatever Libram you wear. The small ones after it are not */
      case 'bolt': if (!(e.r <= 30)) this.verdict(); break;
      case 'pillar': case 'mercy': this.verdict(); break; case 'sword': if (!e.n) this.verdict(); break;
      /* the great blade: every one that Judgment did not bring lands like a heavy blow, a strike sends it off like an anvil, and stone breaks where it stands again */
      case 'blade': { const small = e.of === 'reap'; if (e.of !== 'judge') this.or('blade', 'slam', .06, small ? { rate: 1.2, db: -8 } : { rate: .86, db: -3 }, small ? { rate: 1.2, db: -6 } : {}); else if (this.has('blade')) this.now('blade', .06); break; }
      case 'bladefly': if (this.has('bladefly')) this.play('bladefly', { db: e.light ? -7 : 0 }); else this.play('slam', { rate: e.full ? .62 : .72, db: e.light ? -7 : 0 }); break;
      case 'bladestand': this.now('smash', .1, { rate: .62, db: 5 }); break; case 'bladegone': if (e.broke) this.now('smash', .1, { rate: .8, db: 8 }); break;
      /* the Inquisitor: glass breaks when the triangle closes, and the hammer and what comes after it are heavier blows than yours */
      case 'glass': if (e.first) this.or('glass', 'smash', .1, { rate: .74, db: 6 + e.tight * 3 }, { db: e.tight * 3 }); break;
      case 'gavel': this.or('gavel', 'slam', .1, e.landed ? { rate: .62, db: 2 } : { rate: .9, db: -7 }, e.landed ? {} : { db: -7 }); break; case 'aftershock': this.or('gavel', 'slam', .1, { rate: .72, db: -3 }, { rate: .85, db: -5 }); break;
      case 'nail': /* each a little higher than the last, so that you hear the third */ if (this.has('nail')) this.now('nail', .05, { rate: .9 + .1 * Math.min(3, e.n) }); else if (e.foot) this.now('smash', .1, { rate: 1.1, db: 2 }); break;
      /* the Gravecaller's sword pairs: the floor splits for the one who is got up, and the drum answers your blow once */
      case 'slamraise': this.now('smash', .1, { rate: .6, db: 5 }); break; case 'wardrum': this.play('slam', { in: .17, rate: .6, db: -4 }); break;
      /* a ring of silver breaks out all round you */ case 'silverthrow': if (this.has('silver')) this.now('silver', .1, { db: e.ring ? 4 : 0 }); else if (e.ring) this.now('smash', .1, { rate: 1.25, db: 3 }); break;
      case 'wrath': this.play('wrath'); break;
      case 'soul': this.now('soul', .1); break;
      case 'lvlup': this.now('level', .5); break;
      case 'dead': this.play('dead'); break;
      case 'grace': this.play('armed'); break;
      /* one of several Judgments is no news */
      case 'ready': if (S.p.casts === 1) this.now('ready', 1); break;
      case 'heal': if (e.n > 6) this.now('heal', 1.5); break;
      case 'haunt': { const o = { pan: (e.x - S.p.x) / 500 }; this.play(e.of === 'soul' && this.has('child') ? 'child' : 'place', o); break; }
      case 'haunted': this.play(e.st === 'lost' ? 'lost' : 'used', { pan: (e.x - S.p.x) / 300 }); break;
      case 'smash': case 'topple': this.now('smash', .07, { pan: (e.x - S.p.x) / 300 }); break;
      case 'chosen': this.play('chosen'); break;
      case 'boss': this.play('abbot'); break;
      case 'won': this.play('won'); break;
    }
  }
  /** One blow is one sound, however many it met: more of them make it heavier, never more numerous. */
  private land() {
    if (this.slam) this.play('slam', { rate: this.arm, db: this.met ? 0 : -4 });
    else if (this.met) this.play(this.crit && this.has('crit') ? 'crit' : 'hit', { rate: this.arm * (1 - Math.min(4, this.met - 1) * .02), db: Math.min(3, (this.met - 1) * .75) });
    if (this.fell && this.great && this.has('fallbig')) this.now('fallbig', .09); else if (this.fell) this.now('kill', .09, { db: Math.min(3, (this.fell - 1) * .75) });
    this.slam = null; this.met = this.fell = 0; this.crit = this.great = false;
  }
  step() { const t = this.a.now; if (t - this.stepAt < .17) return; this.stepAt = t; this.play('step'); }

  /** What nobody does: a heart when you are nearly dead, and something far away now and then. */
  private around(S: Sim | null) {
    const t = this.a.now, dt = Math.min(.25, Math.max(0, t - this.seen)); this.seen = t;
    if (t - this.looked > .2) {
      this.looked = t; let near = S ? 170 : 60;
      if (S) for (const b of S.props(S.p.x, S.p.z, 170)) if (b.id === 'brazier' && b.at < 0) near = Math.min(near, Math.hypot(b.x - S.p.x, b.z - S.p.z));
      this.flame = (1 - near / 170) ** 1.5;
    }
    this.fear = S?.state === 'play' ? clamp((.42 - S.p.hp / S.p.max) / .26) : 0;
    if (this.fear > .05) { if ((this.beat -= dt) <= 0) { this.beat = 1.05 - .4 * this.fear; this.play('low', { db: -7 + 7 * this.fear }); } } else this.beat = 0;
    /* the silence before the Abbot stays one, and his fight needs no wolves */
    if (this.down || S?.boss || !this.has('far')) return;
    if ((this.far -= dt) <= 0) { const every = this.desk.voices.far.every!; this.far = every * (.65 + Math.random() * .7); this.play('far', { pan: (Math.random() < .5 ? -1 : 1) * (.25 + Math.random() * .35) }); }
  }

  // ---- music
  /** Called for every picture of a run. */
  update(S: Sim) { this.land(); const wrath = S.p.wrath > 0; if (this.wrath && !wrath && S.state === 'play') this.now('calm', 1); this.wrath = wrath; this.camp = false; this.t = S.boss ? BOSS_AT : S.t; this.down = !S.boss && S.t > BOSS_AT - HUSH && S.t < BOSS_AT + 1 ? 1 : 0; if (S.state === 'dead' || S.state === 'won') this.camp = true; this.around(S); this.turn(); }
  /** Where nobody fights: the title, the camp, the end of a run. */
  rest() { this.land(); this.camp = true; this.down = 0; this.around(null); this.turn(); }
  /** What minute of the night is heard now. */
  get clock() { return this.minute ?? (this.camp ? 0 : this.t); }
  /** How loud a layer is now, 0 to 1. */
  level(id: string) {
    if (!this.on || this.mute || this.solo && this.solo !== id) return 0;
    const p = this.desk.parts[id]; if (p.pick < 0) return 0;
    if (this.solo) return 1;
    /* in the camp only the quiet ones play, unless the desk asks for a minute of the night */
    const l = LAYERS.find(q => q.id === id)!; if (this.minute === null && (this.camp ? l.run : this.down && id !== 'air')) return 0;
    return grown(p, this.clock) * (l.near && this.minute === null ? this.flame : 1);
  }
  /** Brings everything to where it should be. */
  turn() {
    if (!this.wake()) { if (!this.on) for (const id of [...this.live.keys()]) this.stop(id); return; }
    const c = this.a.c!, n = this.n!, q = (v: number) => v * v * 1.25, now = c.currentTime;
    const set = (g: AudioParam, v: number) => { if (Math.abs(g.value - v) > .001) g.setTargetAtTime(v, now, .03); };
    set(n.sfx.gain, q(this.a.vol.sfx) * dB(this.desk.effects)); set(n.mus.gain, q(this.a.vol.music) * dB(this.desk.music)); set(n.night.gain, q(this.a.vol.music) * dB(this.desk.night));
    for (const l of LAYERS) {
      const p = this.desk.parts[l.id], file = p.pick < 0 ? '' : l.picks[p.pick][0], v = this.level(l.id) * dB(p.db);
      let on = this.live.get(l.id);
      if (on && on.file !== file) { this.stop(l.id); on = undefined; }
      if (!file) continue;
      if (!this.files.has(file)) { this.files.set(file, null); this.fetch(`b_${file}.mp3`).then(b => { this.files.set(file, b); }); }
      const b = this.files.get(file); if (!b) continue;
      if (!on) {
        /* everybody counts from the same moment, so whoever joins later is still in time */
        const src = c.createBufferSource(), g = c.createGain(), len = TURN[file], at = Math.max(now + .05, this.t0); g.gain.value = 0;
        src.buffer = b; src.loop = true; src.loopStart = PRE; src.loopEnd = PRE + len; src.connect(g).connect(l.night ? n.night : n.dip); src.start(at, PRE + (at - this.t0) % len);
        this.live.set(l.id, on = { file, src, g, v: 0 });
      }
      if (Math.abs(on.v - v) > .003 || !v && on.v) { on.v = v; on.g.gain.setTargetAtTime(v, now, this.minute !== null || this.solo ? .12 : .6); }
    }
  }
  private stop(id: string) { const l = this.live.get(id)!, t = this.a.now; l.g.gain.setTargetAtTime(0, t, .12); l.src.stop(t + .8); this.live.delete(id); }
  /** Loudest moment of the last instant, music and effects, in dB. */
  meter(): [number, number] {
    if (!this.n) return [-99, -99];
    return this.n.eyes.map(e => { const b = new Float32Array(e.fftSize); e.getFloatTimeDomainData(b); let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); return 20 * Math.log10(m + 1e-5); }) as [number, number];
  }
}
