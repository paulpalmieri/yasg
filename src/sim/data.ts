export type Patron = 'ember' | 'storm' | 'pale' | 'martyr' | 'grave';
export type Slot = 'strike' | 'dash' | 'cast' | 'wrath' | 'passive' | 'legend' | 'duo' | 'miracle';
export interface Boon { id: string; p: Patron; p2?: Patron; slot: Slot; name: string; text: string; v: [number, number, number]; need?: string[]; /** A miracle: what its second and its third rank add, in the words of the card. */ ranks?: [string, string]; /** What it becomes at rank three, once you hold the blessing `with`. */ rise?: { with: string; name: string; text: string } }
export const PATRONS: Record<Patron, { name: string; title: string; line: string; ramp: string[] }> = {
  ember: { name: 'Saint Cinder', title: 'God of Fire', line: 'What burns cannot be buried.', ramp: ['#6e1f1c', '#b2391a', '#f0762a', '#ffc35c', '#fff3c4'] },
  storm: { name: 'The Judge', title: 'God of Lightning', line: 'Sentence first. Thunder after.', ramp: ['#2b2f6e', '#4a5fc0', '#7f9cf0', '#b8d6ff', '#ffffff'] },
  pale: { name: 'Sister Rime', title: 'Goddess of Ice', line: 'Be still. Be still. Be still.', ramp: ['#1c4a5e', '#2f8a9e', '#6fd0d8', '#bdf2ee', '#ffffff'] },
  martyr: { name: 'The Red Martyr', title: 'God of Blood', line: 'Pay in blood. Be paid in blood.', ramp: ['#3d0a14', '#7c1424', '#c0283a', '#ef6a62', '#ffd0c0'] },
  grave: { name: 'Old Sexton', title: 'God of the Dead', line: 'They still owe me labour.', ramp: ['#1f3324', '#3f6b3a', '#7fae52', '#c4dc84', '#f4f8d0'] },
};
/** Writes a number into a text where `{v}` stands. `(s)` is an s, unless there is just one. */
export const fill = (text: string, v: string | number, mark = '{v}') => text.replaceAll(mark, String(v)).replaceAll('(s)', String(v) === '1' ? '' : 's');
const b = (id: string, p: Patron, slot: Slot, name: string, v: [number, number, number], text: string, x: Partial<Boon> = {}): Boon => ({ id, p, slot, name, v, text, ...x });
/** {v} is the value for the current rarity and level. */
export const BOONS: Boon[] = [
  b('em_strike', 'ember', 'strike', 'Burning Strikes', [2, 3, 4], '+{v} Burn on hit'),
  b('em_dash', 'ember', 'dash', 'Fire Trail', [22, 33, 44], 'Dash: leave fire for 2.6s\n{v} damage per second\nInflicts Burn'),
  b('em_cast', 'ember', 'cast', 'Burning Ground', [26, 39, 52], 'Judgment: leave fire for 4s\n{v} damage per second\nInflicts Burn'),
  b('em_wrath', 'ember', 'wrath', 'Fire Aura', [50, 75, 100], 'During Wrath: burn nearby enemies\n{v} damage per second\nInflicts Burn'),
  b('em_kindle', 'ember', 'passive', 'Damage vs Burn', [1.7, 2.5, 3.4], '+{v} damage per Burn\nMax 10 Burn'),
  b('em_wild', 'ember', 'passive', 'Wildfire', [40, 60, 80], 'Burning enemies leave fire on death\nStanding in fire:\n+{v}% strike damage'),
  b('em_back', 'ember', 'passive', 'Burn Explosion', [60, 90, 120], '3rd strike: Burn explodes\n{v}% of remaining Burn damage'),
  b('em_fever', 'ember', 'passive', 'Fever', [7, 10, 14], '+{v}% attack speed\nper Burning enemy nearby\nMax 5 enemies'),
  b('em_L', 'ember', 'legend', 'Crown of Fire', [40, 40, 40], '3rd strike: throw flames\n+1 per Burning enemy hit\n{v} damage each, max 7\nWhen hit: flames burst', { need: ['em_strike', 'em_kindle'] }),
  b('st_strike', 'storm', 'strike', 'Lightning Strikes', [15, 22, 30], 'Every 3 hits: lightning\n{v} damage\nJumps once'),
  b('st_dash', 'storm', 'dash', 'Lightning Dash', [17, 25, 34], 'Dash: shock at start and end\n{v} area damage each'),
  b('st_cast', 'storm', 'cast', 'Judgment Echo', [1, 2, 3], 'Judgment: +{v} repeat(s)\nStand on the mark:\nBlock 1 hit'),
  b('st_wrath', 'storm', 'wrath', 'Lightning Storm', [28, 42, 56], 'During Wrath: lightning hits random enemies\n{v} damage each'),
  b('st_prec', 'storm', 'passive', 'Critical Chance', [10, 15, 20], '+{v}% critical chance'),
  b('st_exec', 'storm', 'passive', 'Critical Damage', [30, 45, 60], '+{v}% critical damage\nEnemies under 20% health: always crit'),
  b('st_static', 'storm', 'passive', 'Dash Strike', [40, 60, 80], 'After a dash: next strike is a 3rd strike\nAlways crits\n+{v}% damage'),
  b('st_cond', 'storm', 'passive', 'Charged Sword', [8, 12, 16], 'Lightning hit: +1 charge\nMax 12 charges\n3rd strike: use them all\n{v} damage each'),
  b('st_L', 'storm', 'legend', 'Hanging Swords', [80, 80, 80], 'Crit: hang a sword, max 12\nJudgment: drop them all\n{v} damage each\nInterrupts attacks', { need: ['st_strike', 'st_prec'] }),
  b('fr_strike', 'pale', 'strike', 'Freezing Strikes', [1, 1.5, 2], '+{v} Chill on hit\n6 Chill: Freeze\n3rd strike on Frozen:\n40 + 0.5% health damage'),
  b('fr_dash', 'pale', 'dash', 'Frost Dash', [26, 39, 52], 'Dash: ice burst\n{v} area damage\n+3 Chill'),
  b('fr_cast', 'pale', 'cast', 'Freezing Judgment', [1.2, 1.7, 2.2], 'Judgment: Freeze for {v}s\n+40% Judgment size'),
  b('fr_wrath', 'pale', 'wrath', 'Freezing Wrath', [2.6, 3.6, 4.6], 'Wrath: Freeze every enemy on screen\nLasts {v}s'),
  b('fr_shat', 'pale', 'passive', 'Damage vs Frozen', [70, 105, 140], '+{v}% damage vs Frozen'),
  b('fr_brit', 'pale', 'passive', 'Ice Explosion', [26, 39, 52], 'On thaw or Chilled death:\n{v} area damage\nKilled by your own attack:\n+100% damage'),
  b('fr_still', 'pale', 'passive', 'Freezing Dodge', [45, 70, 95], 'Perfect dash: Freeze nearby enemies\n+{v}% slow motion duration'),
  b('fr_armor', 'pale', 'passive', 'Damage Reduction', [9, 13, 17], '-{v}% damage taken'),
  b('fr_L', 'pale', 'legend', 'Absolute Zero', [1, 1, 1], '4 Chill: Freeze\n+100% damage vs Frozen\nKill a Frozen enemy:\nFreeze nearby enemies', { need: ['fr_strike', 'fr_shat'] }),
  b('bl_strike', 'martyr', 'strike', 'Bleeding Strikes', [1, 1.4, 1.8], '+{v} Bleed on hit\n5 Bleed: burst\n45 + 0.4% health damage'),
  b('bl_dash', 'martyr', 'dash', 'Bleeding Dash', [26, 39, 52], 'Dash through enemies:\n{v} damage\n+2 Bleed'),
  b('bl_cast', 'martyr', 'cast', 'Blood Price', [30, 50, 70], '+{v}% Judgment damage\nNot ready: cast for 6 health'),
  b('bl_wrath', 'martyr', 'wrath', 'Healing Wrath', [2, 3, 4], 'During Wrath: heal {v} per kill'),
  b('bl_leech', 'martyr', 'passive', 'Life Steal', [0.5, 0.75, 1], 'Heal {v}% of strike damage'),
  b('bl_open', 'martyr', 'passive', 'Burst Damage', [25, 38, 50], '+{v}% Bleed burst damage\nBursts hit nearby enemies'),
  b('bl_pen', 'martyr', 'passive', 'Berserk', [0.6, 0.85, 1.1], '+{v}% damage\nper 1% missing health'),
  b('bl_vit', 'martyr', 'passive', 'Max Health', [16, 24, 32], '+{v} max health\nHeal {v} now'),
  b('bl_L', 'martyr', 'legend', 'Blood Swords', [2, 2, 2], 'Bleed bursts leave blood\nDash through it: heal {v}\n7 swords, 40 damage\n+2 Bleed', { need: ['bl_strike', 'bl_open'] }),
  b('gr_strike', 'grave', 'strike', 'Cursed Strikes', [44, 66, 88], 'Hits Curse enemies\nCursed enemy dies:\n{v} area damage\n3rd strike: +1 spirit'),
  b('gr_dash', 'grave', 'dash', 'Dash Shield', [5, 7, 10], 'Dash: shield for 3s\nBlocks {v} damage'),
  b('gr_cast', 'grave', 'cast', 'Spirit Judgment', [1, 2, 3], 'Judgment: +{v} spirit(s)\nSpirits attack with you'),
  b('gr_wrath', 'grave', 'wrath', 'Spirit Wrath', [6, 9, 12], 'Wrath: +{v} spirits\nSpirits attack with you'),
  b('gr_rest', 'grave', 'passive', 'Spirit on Kill', [16, 23, 30], 'On kill: {v}% chance for +1 spirit\nSpirits attack with you'),
  b('gr_choir', 'grave', 'passive', 'Spirit Damage', [22, 34, 45], '+{v}% spirit damage'),
  b('gr_reap', 'grave', 'passive', 'Kill Streak', [2.5, 3.8, 5], 'On kill: +{v}% damage for 4s\nMax 10 kills'),
  b('gr_thorn', 'grave', 'passive', 'Spirit Guard', [45, 68, 90], 'Idle with 3 spirits:\nBlock 1 hit\n{v} damage around you'),
  b('gr_L', 'grave', 'legend', 'Ghost Ship', [90, 90, 90], 'Every 6 spirits: +1 ship\n3rd strike: launch it\n{v} damage\n2x spirit attacks for 5s', { need: ['gr_rest', 'gr_choir'] }),
  b('d_plasma', 'ember', 'duo', 'Burning Lightning', [3, 3, 3], 'Lightning: +{v} Burn\n+30% lightning damage vs Burning', { p2: 'storm' }),
  b('d_steam', 'ember', 'duo', 'Steam Explosion', [80, 80, 80], 'Freeze a Burning enemy:\n{v} area damage', { p2: 'pale' }),
  b('d_pact', 'martyr', 'duo', 'Blood Spirits', [1, 1, 1], 'Bleed burst: +1 spirit', { p2: 'grave' }),
  b('d_super', 'storm', 'duo', 'Black Ice', [100, 100, 100], 'Lightning always crits Chilled enemies', { p2: 'pale' }),
  b('d_boil', 'ember', 'duo', 'Boiling Blood', [35, 35, 35], 'Burn damage: {v}% chance for +1 Bleed', { p2: 'martyr' }),
  b('d_wisp', 'ember', 'duo', 'Fire Spirits', [55, 55, 55], 'Burning enemy dies:\n+1 spirit\nWhen a spirit ends:\n{v} area damage', { p2: 'grave' }),
  b('d_rod', 'storm', 'duo', 'Blood Lightning', [70, 70, 70], 'Bleed burst: lightning\n{v} damage\nJumps 3 times', { p2: 'martyr' }),
  b('d_crow', 'storm', 'duo', 'Storm Spirits', [4, 4, 4], 'Perfect dash: +{v} spirits\nDuring slow motion:\nSpirits strike lightning', { p2: 'grave' }),
  b('d_red', 'pale', 'duo', 'Red Ice', [120, 120, 120], '3rd strike on Frozen:\n{v} area damage\n+3 Bleed', { p2: 'martyr' }),
  b('d_reap', 'pale', 'duo', 'Cold Harvest', [60, 60, 60], 'Dash through Chilled or Frozen:\n{v} damage\n+1 spirit', { p2: 'grave' }),
  // Miracles fight by themselves. {v} is the damage of one blow. How each moves is in miracles.ts.
  b('mi_moths', 'ember', 'miracle', 'Fire Moths', [7, 10, 14], 'Every 2.3s: 2 moths\n{v} damage, +2 Burn\nBurning enemy dies:\n+1 moth', { ranks: ['+1 moth', '+1 moth'], rise: { with: 'em_wild', name: 'Phoenix', text: 'Every 7.5s: a firebird\n+7 Burn\nBurning enemy dies:\nNext bird 0.35s sooner' } }),
  b('mi_halo', 'storm', 'miracle', 'Halo', [19, 27, 35], 'Disc flies out and back\n{v} damage\nHit it on its way back:\n+25% damage, flies again', { ranks: ['+33% size\n+19% range', '+1 halo'], rise: { with: 'st_prec', name: 'Three Halos', text: '3 halos joined by beams\nHit them on the way back:\nAll 3 fly again' } }),
  b('mi_breath', 'pale', 'miracle', 'Frost Aura', [5, 7, 10], '{v} damage per second\nInflicts Chill\nNot attacking: +45% size\nDash: aura bursts', { ranks: ['+24% size', '+19% size\n+50% burst size'], rise: { with: 'fr_still', name: 'Dark Winter', text: 'Aura stops arrows\n+100% Chill\nFrozen enemies never thaw\nBurst: Freeze for 1.5s' } }),
  b('mi_axes', 'martyr', 'miracle', 'Whirling Axes', [8, 11, 14], '2 axes circle you\n{v} damage\n3rd strike: +95% range', { ranks: ['+1 axe\n+17% range', '+1 axe\n+14% range'], rise: { with: 'bl_open', name: 'Double Ring', text: '+1 outer ring of axes\n3rd strike: rings swap\nInflicts Bleed\nExecutes under 12% health' } }),
  b('mi_hounds', 'grave', 'miracle', 'Bone Hounds', [11, 16, 21], '2 hounds bite\n{v} damage\nAttack your last target\nOn kill: +50% speed for 2s', { ranks: ['Bites can stun', '+1 hound'], rise: { with: 'gr_rest', name: 'Wild Hunt', text: 'Every 7.5s: 9 ghost hounds\nCharge your last target' } }),
  b('mi_wheel', 'ember', 'miracle', 'Burning Wheel', [15, 22, 29], 'Wheel rolls out and back\n{v} damage, +1.5 Burn\nHit it on its way back:\n+25% damage, rolls again', { ranks: ['+33% size\n+14% speed', '+1 wheel'], rise: { with: 'em_kindle', name: 'Spark Wheel', text: 'Every 0.24s: 3 sparks\n+1 Burn each' } }),
  b('mi_fist', 'storm', 'miracle', 'Hand of Light', [62, 88, 116], 'Hits the biggest group\n{v} area damage\nPerfect dash:\nHits your attacker', { ranks: ['+15% size\nShockwave: 40% damage', '+1 hand'], rise: { with: 'st_cast', name: 'Triple Slam', text: 'Hits 3 times\n75% damage per hit\nEach hit is wider' } }),
  b('mi_shard', 'pale', 'miracle', 'Ice Splinter', [6, 9, 12], 'Jumps 4 times\n{v} damage, +1 Chill\nOn Frozen: splits into 3\n3rd strike: +1 splinter', { ranks: ['+2 jumps', '+1 splinter'], rise: { with: 'fr_shat', name: 'Ice Star', text: 'Last jump: 6 ice spears\n+3 Chill' } }),
  b('mi_mirror', 'martyr', 'miracle', 'Blood Copy', [30, 42, 54], 'A copy strikes with you\n{v}% of your damage', { ranks: ['+17% range\n+1 Bleed on hit', '+1 copy'], rise: { with: 'bl_wrath', name: 'Blood Circle', text: '3rd strike: +6 copies\nThey surround enemies and strike inward' } }),
  b('mi_hands', 'grave', 'miracle', 'Dead Hands', [20, 28, 36], 'Every 3s: grab enemies\n{v} damage per 0.4s\n3rd strike on grabbed:\nHits twice', { ranks: ['+26% size\n+0.4s duration', '+1 grave'], rise: { with: 'gr_strike', name: 'Mass Grave', text: 'Grabs the whole crowd\nLasts 2s\nAt the end: executes under 25% health' } }),
];
export const BOON = new Map(BOONS.map(q => [q.id, q]));
/** The miracle a blessing helps to ascend, by the id of that blessing. */
export const MATE = new Map(BOONS.filter(q => q.rise).map(q => [q.rise!.with, q]));
export interface Relic { id: string; name: string; text: string }
export const RELICS: Relic[] = [
  { id: 'nail', name: "Executioner's Nail", text: '+50% damage vs enemies under 35% health' },
  { id: 'chalice', name: 'Cracked Chalice', text: '+60% healing\n-15 max health' },
  { id: 'clapper', name: 'Bell Clapper', text: 'Every 9 hits: 34 area damage and stun' },
  { id: 'glass', name: 'Broken Hourglass', text: '+1.5s slow motion\nOutside slow motion: -10% damage' },
  { id: 'feather', name: 'Crow Feather', text: '+1 max dashes' },
  { id: 'mask', name: "Martyr's Mask", text: '+35% damage\n+25% damage taken' },
  { id: 'ring', name: "Courier's Ring", text: '+15% attack speed\n+8% movement speed' },
  { id: 'tome', name: 'Choir Book', text: '-35% Judgment recharge time' },
  { id: 'relic', name: "Saint's Finger", text: '+50% Wrath charge speed' },
  { id: 'whet', name: 'Grave Whetstone', text: '3rd strike: +60% damage\n3rd strike: +20% size' },
  { id: 'candle', name: 'Last Candle', text: 'On death: revive with 40% health\nOnce per run' },
  { id: 'chain', name: 'Heavy Chain', text: '+30% attack size\n-10% movement speed' },
  { id: 'eye', name: 'Glass Eye', text: '+18% critical chance\n-15 max health' },
  { id: 'coin', name: 'Ferry Coin', text: '+2 rerolls\n+12% chance for Epic blessings' },
];
export const RELIC = new Map(RELICS.map(q => [q.id, q]));
/** Every relic found is rolled: the rule above, a quality, and a mark or two that also name it ("Cruel Glass Eye of the Ox"). A mark before the name is about you and your blade, one after it about your body and your gods. */
export interface Mark { id: string; front: boolean; name: string; text: string; lo: number; hi: number }
export const MARKS: Mark[] = [
  { id: 'k_cruel', front: true, name: 'Cruel', text: '+{v}% damage', lo: 3, hi: 6 },
  { id: 'k_keen', front: true, name: 'Keen', text: '+{v}% critical chance', lo: 2, hi: 5 },
  { id: 'k_vast', front: true, name: 'Vast', text: '+{v}% attack size', lo: 3, hi: 7 },
  { id: 'k_quick', front: true, name: 'Quick', text: '+{v}% attack speed', lo: 3, hi: 6 },
  { id: 'k_fleet', front: true, name: 'Swift', text: '+{v}% movement speed', lo: 3, hi: 8 },
  { id: 'k_long', front: true, name: 'Lasting', text: '+{v}% effect duration', lo: 10, hi: 22 },
  { id: 'k_ox', front: false, name: 'of Health', text: '+{v} max health', lo: 5, hi: 10 },
  { id: 'k_breath', front: false, name: 'of Speed', text: '+{v}% recharge speed', lo: 6, hi: 12 },
  { id: 'k_mercy', front: false, name: 'of Healing', text: '+{v}% healing', lo: 12, hi: 24 },
  { id: 'k_grace', front: false, name: 'of Wrath', text: '+{v}% Wrath charge speed', lo: 8, hi: 16 },
  { id: 'k_ember', front: false, name: 'of Fire', text: '+{v}% fire damage', lo: 20, hi: 40 },
  { id: 'k_storm', front: false, name: 'of Lightning', text: '+{v}% lightning damage', lo: 20, hi: 40 },
  { id: 'k_pale', front: false, name: 'of Frost', text: '+{v}% frost damage', lo: 20, hi: 40 },
  { id: 'k_martyr', front: false, name: 'of Blood', text: '+{v}% blood damage', lo: 20, hi: 40 },
  { id: 'k_grave', front: false, name: 'of Spirits', text: '+{v}% spirit damage', lo: 20, hi: 40 },
];
export const MARK = new Map(MARKS.map(q => [q.id, q])); export const QUALITY = ['Common', 'Rare', 'Epic', 'Legendary'] as const;
/** One thing as it was found: a relic, or a piece you wear. `q` is its quality. `v` is the main number of a piece, `c` the charm on it. */
export interface Item { id: string; q: 0 | 1 | 2 | 3; m: [string, number][]; v?: number; c?: string }
// What a hero wears. Chosen between runs, never during one (ITEMS.md). The sword is not among it: see arms.ts.
export type Wear = 'libram' | 'helm' | 'mail' | 'boots' | 'relic';
/** Each slot belongs to one thing you do. `text` is what it always gives, `of` the lowest and highest roll by quality: the worst is about two thirds of the best. */
export const SLOTS: { id: Wear; name: string; act: string; text: string; of: [number, number][] }[] = [
  { id: 'libram', name: 'Libram', act: 'Judgment', text: '+{v}% Judgment damage', of: [[5, 8], [9, 14], [15, 21]] },
  { id: 'helm', name: 'Helm', act: 'Wrath', text: '+{v}% Wrath charge speed', of: [[4, 6], [7, 10], [11, 14]] },
  { id: 'mail', name: 'Armor', act: 'Health', text: '+{v} max health', of: [[3, 5], [6, 9], [10, 13]] },
  { id: 'boots', name: 'Boots', act: 'Dash', text: '+{v}% movement speed', of: [[1, 2], [2, 3], [4, 5]] },
  { id: 'relic', name: 'Relic', act: 'A rule', text: '', of: [[0, 0], [0, 0], [0, 0]] },
];
export const SLOT = new Map(SLOTS.map(q => [q.id, q]));
/** Pieces to wear. `set` pieces help each other, the others give half as much again of their main number. */
export interface Piece { id: string; slot: Wear; name: string; set?: 'watch'; /** Hallowed: one of its kind. Only the Abbot guards it, and what it does stands in the place of a charm. */ own?: true; more?: number; /** What it changes about the thing you do. */ rule?: string }
export const PIECES: Piece[] = [
  { id: 'g_book', slot: 'libram', name: 'Prayer Book' },
  { id: 'g_pillar', slot: 'libram', name: 'Libram of the Pillar', rule: 'Judgment lasts 2s\nJudgment follows your aim' },
  { id: 'g_swords', slot: 'libram', name: 'Libram of Swords', rule: 'Judgment: 5 swords in a line towards your aim' },
  { id: 'g_mercy', slot: 'libram', name: 'Libram of Mercy', rule: 'Judgment lands on you\nPushes enemies back\nHeals 2 per enemy hit, max 12' },
  { id: 'g_choir', slot: 'helm', name: 'Drowned Crown', own: true, rule: 'During Wrath: your kills extend it\nHits on elites, giants and the Abbot extend it too\nWrath ends: wave around you\n60 damage, +20 per kill or hit' },
  { id: 'g_helm', slot: 'helm', name: 'Watch Helm', set: 'watch' }, { id: 'g_hood', slot: 'helm', name: 'Choir Hood', more: 1.5 },
  { id: 'g_coat', slot: 'mail', name: 'Coat of Nails', own: true, rule: '3rd strike hit: +1 nail\nWhen hit: lose all nails\nAt 12 nails: block the next hit and shoot all nails' },
  { id: 'g_mail', slot: 'mail', name: 'Watch Mail', set: 'watch' }, { id: 'g_robe', slot: 'mail', name: 'Choir Robe', more: 1.5 },
  { id: 'g_steps', slot: 'boots', name: "Pilgrim's Boots", own: true, rule: 'Dash: leave a copy of you\nIt strikes when you strike\n70% of your damage\nEnemies you both hit: 3x copy damage' },
  { id: 'g_boots', slot: 'boots', name: 'Watch Boots', set: 'watch' }, { id: 'g_shoes', slot: 'boots', name: 'Choir Sandals', more: 1.5 },
];
export const PIECE = new Map(PIECES.map(q => [q.id, q]));
/** What the pieces of the First Watch do together. */
export const FIRST = { name: 'The First Watch', two: '2 pieces: perfect dash gives a {v} shield', three: '3 pieces: +{v}% damage while shielded', ward: 14, last: 4, edge: 15 } as const;
/** Charms change what the thing you do does. Every Holy piece has one, and some Blessed ones. */
export interface Charm { id: string; slot: Wear; text: string; v: number }
export const CHARMS: Charm[] = [
  { id: 'c_crowd', slot: 'libram', text: '+{v}% Judgment damage per enemy hit', v: 5 },
  { id: 'c_alms', slot: 'libram', text: 'Judgment: heal 1 per enemy hit, max {v}', v: 5 },
  { id: 'c_verse', slot: 'libram', text: '3rd strike hit: -{v}s Judgment recharge', v: .6 },
  { id: 'c_vesper', slot: 'helm', text: '+{v}s Wrath duration', v: 2 },
  { id: 'c_vow', slot: 'helm', text: 'Perfect dash: +{v}% Wrath charge', v: 10 },
  { id: 'c_embers', slot: 'helm', text: 'Wrath ends: keep {v}% charge', v: 30 },
  { id: 'c_duel', slot: 'helm', text: '+{v}% strike damage vs elites, giants and the Abbot', v: 40 },
  { id: 'c_spite', slot: 'mail', text: 'When hit: push enemies back, {v} area damage', v: 60 },
  { id: 'c_last', slot: 'mail', text: 'Under 33% health: -{v}% damage taken', v: 30 },
  { id: 'c_feast', slot: 'mail', text: '+{v}% flask healing\nFlask: +1 dash', v: 50 },
  { id: 'c_spree', slot: 'mail', text: 'On kill: +1% attack speed, max {v}%\nWhen hit: resets', v: 20 },
  { id: 'c_wind', slot: 'boots', text: 'After a dash: +{v}% movement speed for 2s', v: 25 },
  { id: 'c_again', slot: 'boots', text: 'Perfect dash: refill all dashes', v: 2 },
  { id: 'c_trample', slot: 'boots', text: 'Dash through enemies: stun and {v} damage', v: 25 },
  { id: 'c_reap', slot: 'boots', text: '3rd strike kills 3 enemies: +1 dash', v: 3 },
];
export const CHARM = new Map(CHARMS.map(q => [q.id, q]));
export const wearOf = (it: Item): Wear => PIECE.get(it.id)?.slot ?? 'relic';
/** What a thing is called without its marks. */
export const plain = (it: Item) => PIECE.get(it.id)?.name ?? RELIC.get(it.id)!.name;
/** What it always does: the main number of a piece, or the rule of a relic. */
export const mainOf = (it: Item) => (PIECE.has(it.id) ? fill(SLOT.get(wearOf(it))!.text, it.v!) : RELIC.get(it.id)!.text);
export const charmed = (id: string) => fill(CHARM.get(id)!.text, CHARM.get(id)!.v);
/** A thing's name in three parts: what stands before it, its own name, what stands after. */
export const titled = (it: Item): [string, string, string] => { const f = it.m.find(q => MARK.get(q[0])!.front), b = it.m.find(q => !MARK.get(q[0])!.front), n = plain(it); /* there is only one of each Hallowed thing, so it goes by its own name */ if (it.q === 3) return ['', n, '']; return [f ? MARK.get(f[0])!.name : '', f ? n.replace(/^The /, '') : n, b ? MARK.get(b[0])!.name : '']; };
export const called = (it: Item) => titled(it).filter(Boolean).join(' ');
export const marked = ([id, v]: [string, number]) => fill(MARK.get(id)!.text, v);
/** How far a mark can roll. You wear four pieces and one relic, so a mark on a piece is smaller, and smallest on a Worn one. */
const span = (k: Mark, piece: Item['q'] | null): [number, number] => { const f = piece === null ? 1 : [.4, .5, .55, .55][piece]; return [Math.max(1, Math.round(k.lo * f)), Math.max(1, Math.round(k.hi * f))]; };
const some = (rnd: () => number, front: boolean, piece: Item['q'] | null): [string, number] => { const L = MARKS.filter(k => k.front === front), k = L[Math.floor(rnd() * L.length)], [lo, hi] = span(k, piece); return [k.id, lo + Math.floor(rnd() * (hi - lo + 1))]; };
/** `luck` moves the odds: 0 is one Holy relic in eight, 1 is always Holy. */
export function rollItem(rnd: () => number, luck = 0, not: (id: string) => boolean = () => false): Item {
  const pool = RELICS.filter(q => !not(q.id)), id = pool[Math.floor(rnd() * pool.length)].id, r = rnd() * (1 - luck), q = r < .13 ? 2 : r < .5 ? 1 : 0, front = rnd() < .5;
  return { id, q, m: (q === 2 ? [true, false] : q === 1 ? [front] : []).map(f => some(rnd, f, null)) };
}
/** The highest and lowest a main number can be. A Hallowed piece has the numbers of a Holy one: it is what it does that is worth having. */
export const spread = (slot: Wear, q: Item['q']) => SLOT.get(slot)!.of[Math.min(2, q)];
/** A piece for one slot. Worn has one mark, Blessed two or one and a charm, Holy two and a charm, Hallowed two and what it alone does. */
export function rollPiece(rnd: () => number, slot: Wear, q: Item['q'], id?: string): Item {
  const P = PIECES.filter(p => (id ? p.id === id : p.slot === slot && !!p.own === (q === 3))), p = P[Math.floor(rnd() * P.length)], [lo, hi] = spread(slot, q), front = rnd() < .5, with_ = q === 2 || q === 1 && rnd() < .35, C = CHARMS.filter(c => c.slot === slot);
  const it: Item = { id: p.id, q, m: (q >= 2 || q === 1 && !with_ ? [true, false] : [front]).map(f => some(rnd, f, q)), v: Math.round((lo + rnd() * (hi - lo)) * (p.more ?? 1)) }; if (with_) it.c = C[Math.floor(rnd() * C.length)].id; return it;
}
/** The three chests of a run: your first elite carries one, one stands where the Abbot rises, and he guards the last. */
export type Haul = 'elite' | 'gate' | 'abbot' | /** The chest from his gate, once you have beaten him with his own candle. */ 'tithe'; export const HAULS: Record<Haul, { name: string; holy: number; toll: number; blessed: number }> = { elite: { name: 'First elite killed', holy: .06, toll: .02, blessed: .4 }, gate: { name: 'Reached the Abbot', holy: .16, toll: .03, blessed: .6 }, abbot: { name: 'Beat the Abbot', holy: 1, toll: 0, blessed: 0 }, tithe: { name: 'Beat the Abbot with his candle', holy: 1, toll: 0, blessed: 0 } };
/** What is in a chest. It leans towards slots where you have nothing good, and one run never brings two things for the same slot. */
export function unpack(rnd: () => number, from: Haul, tier: number, have: Item[], out: Item[] = []): Item {
  const H = HAULS[from], r = rnd(), holy = H.holy + H.toll * tier, q = r < holy ? 2 : r < holy + H.blessed ? 1 : 0, L = SLOTS.filter(s => !out.some(o => wearOf(o) === s.id)).map(s => ({ s, w: Math.max(1, 3 - Math.max(-1, ...have.filter(i => wearOf(i) === s.id).map(i => i.q))) })); let k = rnd() * L.reduce((a, b) => a + b.w, 0); const slot = (L.find(l => (k -= l.w) < 0) ?? L[L.length - 1]).s.id;
  /* what the Abbot guards is Hallowed for as long as you lack one, whatever else the night brought. After that he guards something Holy, and one time in three one of them again with other numbers, however many there are */ if (from === 'abbot') { const O = PIECES.filter(p => p.own), none = O.filter(p => ![...have, ...out].some(i => i.id === p.id)), /* one for a slot the night has brought nothing for, if there is one */ fresh = none.filter(p => !out.some(o => wearOf(o) === p.slot)), again = O.filter(p => !out.some(o => wearOf(o) === p.slot)), lack = fresh.length ? fresh : none, p = lack.length ? lack[Math.floor(rnd() * lack.length)] : rnd() < 1 / 3 ? again[Math.floor(rnd() * again.length)] : undefined; if (p) return rollPiece(rnd, p.slot, 3, p.id); }
  /* the three Librams that change what Judgment is are worth meeting early: your first chest holds one of them, and so does every later one until you own one */
  const books = PIECES.filter(p => p.slot === 'libram' && p.rule);
  if (!out.some(o => wearOf(o) === 'libram') && !have.some(i => books.some(b => b.id === i.id))) return rollPiece(rnd, 'libram', q, books[Math.floor(rnd() * books.length)].id);
  if (slot !== 'relic') return rollPiece(rnd, slot, q); const it = rollItem(rnd); return { id: it.id, q, m: (q === 2 ? [true, false] : q === 1 ? [rnd() < .5] : []).map(f => some(rnd, f, null)) };
}
/** An item from a save, or null when it could never have been rolled. */
export const real = (o: unknown): Item | null => {
  const t = o as Item, p = PIECE.get(t?.id), n = Array.isArray(t?.m) ? t.m.length : -1; if (!t || !p && !RELIC.has(t.id) || ![0, 1, 2, 3].includes(t.q) || !!p?.own !== (t.q === 3)) return null; const c = t.c === undefined ? undefined : CHARM.get(t.c); if (p ? n !== [1, t.c ? 1 : 2, 2, 2][t.q] || (t.q === 2) !== !!t.c && t.q !== 1 || !!t.c && c?.slot !== p.slot : n !== t.q || t.c !== undefined) return null;
  const m: [string, number][] = [], of = p ? t.q : null; for (const e of t.m) { if (!Array.isArray(e)) return null; const [id, v] = e, k = MARK.get(id); if (!k || !Number.isInteger(v) || v < span(k, of)[0] || v > span(k, of)[1] || m.some(q => MARK.get(q[0])!.front === k.front)) return null; m.push([id, v]); }
  if (!p) return { id: t.id, q: t.q, m }; const [lo, hi] = spread(p.slot, t.q), x = p.more ?? 1; if (!Number.isInteger(t.v) || t.v! < Math.round(lo * x) || t.v! > Math.round(hi * x)) return null; return { id: t.id, q: t.q, m, v: t.v, ...(t.c ? { c: t.c } : {}) };
};
/** Ash for burning one. */
export const worthAsh = (it: Item) => [5, 12, 30, 60][it.q];
/** Virtues belong to no god. They are plain numbers that touch everything you do, won by holding the ground at a shrine. `v` is what one rank gives. */
export interface Virtue { id: string; name: string; text: string; short: string; v: number }
export const VIRTUES: Virtue[] = [
  { id: 'v_reach', name: 'Size', text: '+{v}% attack and effect size', short: '+{v}% size', v: 15 },
  { id: 'v_might', name: 'Damage', text: '+{v}% damage', short: '+{v}% damage', v: 15 },
  { id: 'v_zeal', name: 'Attack Speed', text: '+{v}% attack speed', short: '+{v}% attack speed', v: 12 },
  { id: 'v_swift', name: 'Movement Speed', text: '+{v}% movement speed', short: '+{v}% movement speed', v: 15 },
  { id: 'v_ready', name: 'Recharge Speed', text: '+{v}% dash and Judgment recharge speed', short: '+{v}% recharge speed', v: 25 },
  { id: 'v_endure', name: 'Duration', text: '+{v}% effect duration\n+{v}% Wrath duration', short: '+{v}% duration', v: 50 },
  { id: 'v_vigour', name: 'Max Health', text: '+{v} max health', short: '+{v} max health', v: 20 },
  { id: 'v_call', name: 'Experience', text: '+{v}% experience\n+100% pickup range', short: '+{v}% experience', v: 15 },
  { id: 'v_many', name: 'Auto Powers', text: '+{v} axe, moth, halo, hound...\nfor every auto power', short: '+{v} to auto powers', v: 1 },
];
export const VIRTUE = new Map(VIRTUES.map(q => [q.id, q]));
export type Shape = { k: 'circle'; r: number; fwd: number } | { k: 'arc'; r: number; a: number } | { k: 'line'; len: number; w: number } | { /** A coffin lid coming down: as long and as wide as this. */ k: 'lid'; len: number; w: number } | { /** A ring that burns, and the safe middle. */ k: 'band'; r: number; hole: number };
export interface Foe { id: string; hp: number; speed: number; r: number; dmg: number; range: number; wind: number; rec: number; cd: number; poise: number; xp: number; cost: number; shape?: Shape; lunge?: number; keep?: number; from: number }
/** Foes that are more than one of a crowd. Only your own blows break their balance: what fights by itself wears them down, but never stops them. */
export const GREAT: ReadonlySet<string> = new Set(['brute', 'pall', 'thur', 'hearse']);
export const FOES: Record<string, Foe> = {
  skel: { id: 'skel', hp: 30, speed: 52, r: 7, dmg: 13, range: 34, wind: .5, rec: .5, cd: .7, poise: 2, xp: 1, cost: 1, from: 0, shape: { k: 'arc', r: 40, a: 1.0 } },
  wraith: { id: 'wraith', hp: 24, speed: 58, r: 7, dmg: 12, range: 105, wind: .72, rec: .85, cd: 2.6, poise: 1, xp: 1.4, cost: 1.4, from: 35, shape: { k: 'line', len: 130, w: 9 }, lunge: 130 },
  archer: { id: 'archer', hp: 24, speed: 42, r: 7, dmg: 11, range: 210, wind: .75, rec: .5, cd: 2.1, poise: 1, xp: 1.6, cost: 1.6, from: 65, keep: 140 },
  pall: { id: 'pall', hp: 180, speed: 35, r: 9, dmg: 19, range: 60, wind: .95, rec: 1.5, cd: 1.6, poise: 9, xp: 3, cost: 3, from: 100, shape: { k: 'lid', len: 66, w: 17 } },
  thur: { id: 'thur', hp: 165, speed: 41, r: 8, dmg: 12, range: 125, wind: 1, rec: 1.1, cd: 2, poise: 8, xp: 3, cost: 3, from: 238, shape: { k: 'band', r: 68, hole: 31 } },
  priest: { id: 'priest', hp: 58, speed: 32, r: 8, dmg: 15, range: 240, wind: .7, rec: .8, cd: 2.9, poise: 2, xp: 4, cost: 4, from: 125, keep: 165 },
  brute: { id: 'brute', hp: 300, speed: 38, r: 13, dmg: 25, range: 52, wind: .85, rec: .8, cd: 1.5, poise: 12, xp: 9, cost: 8, from: 170, shape: { k: 'circle', r: 40, fwd: 34 } },
  hearse: { id: 'hearse', hp: 4000, speed: 126, r: 24, dmg: 22, range: 0, wind: 1.3, rec: 1, cd: 2, poise: 1e9, xp: 24, cost: 0, from: 9e9 },
  boss: { id: 'boss', hp: 164000, speed: 36, r: 20, dmg: 22, range: 80, wind: .7, rec: .7, cd: .7, poise: 40, xp: 0, cost: 0, from: 9e9 },
};
/** Harder runs. Each toll adds its rule to all the earlier ones, and each rule asks something of you: none only takes something away. From the first toll on, the first of the four relics is there at the start. */
export type Toll = 'hurry' | 'twins' | 'mile' | 'volley' | 'standard' | 'double' | 'restless' | 'great' | 'last';
export const TOLLS: { id: Toll; name: string; text: string }[] = [
  { id: 'hurry', name: 'Faster Enemies', text: 'Enemies: +18% movement speed\nStart with a relic' },
  { id: 'twins', name: 'Twin Elites', text: 'Elites come in pairs\n+27% elite health\n+22% elite damage' },
  { id: 'mile', name: 'Burning Hearse', text: 'The Hearse burns from the start\nIt charges again and again' },
  { id: 'volley', name: 'Triple Arrows', text: 'Archers shoot 3 arrows' },
  { id: 'standard', name: 'Group Leaders', text: 'A big enemy leads each group\nKill it: the rest flee' },
  { id: 'double', name: 'Extra Guard', text: 'The Abbot: +1 guard\nHis bell: +1 ring' },
  { id: 'restless', name: 'They Rise Again', text: 'Enemies killed by auto powers rise again\nHit their bones first' },
  { id: 'great', name: 'Giant Elites', text: 'Giants, Pallbearers and Thurifers are elites' },
  { id: 'last', name: 'Faster Abbot', text: 'The Abbot is faster\nWhile he is shielded: the Hearse helps him' },
];
export const AFFIX = ['swift', 'ember', 'warded', 'vampiric'] as const; export type Affix = typeof AFFIX[number];
/** What the four rules weigh. `body`: an elite has at least the health of a foe with this much. */
export const RITE = {
  body: 80,
  /** Blows in a row, how much shorter the later warnings are (never under `least` seconds), and how long it is spent. */
  swift: { blows: 3, quick: .8, least: .4, spent: 1.8 },
  /** A flame every `gap` steps, its reach, how long it burns, and what it does. */
  ember: { gap: 20, r: 13, dur: 2.8, dmg: 5 },
  /** Shields, and the share of a blow that passes them. */
  warded: { n: 3, through: .35, open: 1.6 },
  /** How far it reaches, from how many at once, the share of their health it takes each second, and the share of its own it gains from each. */
  vampiric: { reach: 105, n: 3, take: .12, gain: .025 },
};
// ---------------------------------------------------------------- formations
export type March = 'noose' | 'tide' | 'flight' | 'rank' | 'cortege';
/** Groups of foes that arrive in a shape. Each one asks for its own answer. `foe` is who marches, `n` how many at the start of the night and how many more per minute, `hp` and `xp` what each is worth next to a loner. */
export const MARCHES: Record<March, { foe: string; n: [number, number]; hp: number; xp: number; /** How fast they march. */ v: number; from: number }> = {
  noose: { foe: 'skel', n: [12, 2.6], hp: .55, xp: .4, v: 44, from: 0 },
  tide: { foe: 'skel', n: [17, 3.4], hp: .4, xp: .32, v: 56, from: 0 },
  flight: { foe: 'wraith', n: [5, .6], hp: .75, xp: .6, v: 84, from: 60 },
  rank: { foe: 'archer', n: [5, .5], hp: .75, xp: .6, v: 0, from: 65 },
  cortege: { foe: 'skel', n: [8, .8], hp: .7, xp: .7, v: 38, from: 125 },
};

// ---------------------------------------------------------------- the ash tree
/** What you keep between runs. Every run leaves ash, and ash lights candles on the tree: plain boosts near the ground, a talent that changes how you fight at the end of each limb. */
export interface Candle { id: string; limb: 'blade' | 'crown' | 'vigil'; /** Must have at least one rank first. */ need: string; name: string; /** `{v}` is the total at the rank shown. */ text: string; v: number; /** Ash for each rank. */ cost: number[] }
const LOW = [30, 60, 100], MID = [50, 90, 140], HIGH = [80, 140], TIP = [250];
export const TREE: Candle[] = [
  { id: 'm_edge', limb: 'blade', need: '', name: 'Damage', text: '+{v}% damage', v: 4, cost: LOW },
  { id: 'm_keen', limb: 'blade', need: 'm_edge', name: 'Critical Chance', text: '+{v}% critical chance', v: 2, cost: MID },
  { id: 'm_long', limb: 'blade', need: 'm_keen', name: 'Attack Size', text: '+{v}% attack size', v: 4, cost: HIGH },
  { id: 'm_surge', limb: 'blade', need: 'm_long', name: 'Dash on Kill', text: '3rd strike kill: +1 dash', v: 1, cost: TIP },
  { id: 'm_hardy', limb: 'crown', need: '', name: 'Max Health', text: '+{v} max health', v: 8, cost: LOW },
  { id: 'm_lore', limb: 'crown', need: 'm_hardy', name: 'Experience', text: '+{v}% experience', v: 3, cost: MID },
  { id: 'm_choice', limb: 'crown', need: 'm_lore', name: 'Rerolls', text: '+{v} reroll(s) per run', v: 1, cost: HIGH },
  { id: 'm_fury', limb: 'crown', need: 'm_choice', name: 'Longer Wrath', text: 'During Wrath: kills extend it\nMax +4s', v: 4, cost: TIP },
  { id: 'm_stride', limb: 'vigil', need: '', name: 'Movement Speed', text: '+{v}% movement speed', v: 3, cost: LOW },
  { id: 'm_breath', limb: 'vigil', need: 'm_stride', name: 'Dash Recharge', text: '+{v}% dash recharge speed', v: 4, cost: MID },
  { id: 'm_flask', limb: 'vigil', need: 'm_breath', name: 'Flask Healing', text: '+{v}% flask healing', v: 35, cost: HIGH },
  { id: 'm_mercy', limb: 'vigil', need: 'm_flask', name: 'Healing Dodge', text: 'Perfect dash: heal {v}', v: 3, cost: TIP },
];
export const CANDLE = new Map(TREE.map(q => [q.id, q])); /** Ranks by candle. */ export type Lit = Record<string, number>;
export const spent = (t: Lit) => TREE.reduce((a, q) => a + q.cost.slice(0, t[q.id] ?? 0).reduce((x, y) => x + y, 0), 0);
/** Ash for the next rank of a candle, or 0 when it is full. */
export const price = (t: Lit, id: string) => CANDLE.get(id)!.cost[t[id] ?? 0] ?? 0;
export const reached = (t: Lit, id: string) => { const n = CANDLE.get(id)!.need; return !n || (t[n] ?? 0) > 0; };
/** A saved tree, with anything that cannot be true taken out. */
export const prune = (t: unknown): Lit => { const o: Lit = {}; if (t && typeof t === 'object') for (const q of TREE) { const n = Math.floor(Number((t as Lit)[q.id]) || 0); if (n > 0 && reached(o, q.id)) o[q.id] = Math.min(n, q.cost.length); } return o; };
