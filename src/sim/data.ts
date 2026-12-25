export type Patron = 'ember' | 'storm' | 'pale' | 'martyr' | 'grave';
export type Slot = 'strike' | 'dash' | 'cast' | 'wrath' | 'passive' | 'legend' | 'duo' | 'miracle';
export interface Boon { id: string; p: Patron; p2?: Patron; slot: Slot; name: string; text: string; v: [number, number, number]; need?: string[]; /** A miracle: what its second and its third rank add, in the words of the card. */ ranks?: [string, string]; /** What it becomes at rank three, once you hold the blessing `with`. */ rise?: { with: string; name: string; text: string } }
export const PATRONS: Record<Patron, { name: string; title: string; line: string; ramp: string[] }> = {
  ember: { name: 'Saint Cinder', title: 'Patron of Pyres', line: 'What burns cannot be buried.', ramp: ['#6e1f1c', '#b2391a', '#f0762a', '#ffc35c', '#fff3c4'] },
  storm: { name: 'The Judge', title: 'Patron of Verdicts', line: 'Sentence first. Thunder after.', ramp: ['#2b2f6e', '#4a5fc0', '#7f9cf0', '#b8d6ff', '#ffffff'] },
  pale: { name: 'Sister Rime', title: 'Patron of Stillness', line: 'Be still. Be still. Be still.', ramp: ['#1c4a5e', '#2f8a9e', '#6fd0d8', '#bdf2ee', '#ffffff'] },
  martyr: { name: 'The Red Martyr', title: 'Patron of Wounds', line: 'Pay in blood. Be paid in blood.', ramp: ['#3d0a14', '#7c1424', '#c0283a', '#ef6a62', '#ffd0c0'] },
  grave: { name: 'Old Sexton', title: 'Patron of the Dug Earth', line: 'They still owe me labour.', ramp: ['#1f3324', '#3f6b3a', '#7fae52', '#c4dc84', '#f4f8d0'] },
};
const b = (id: string, p: Patron, slot: Slot, name: string, v: [number, number, number], text: string, x: Partial<Boon> = {}): Boon => ({ id, p, slot, name, v, text, ...x });
/** {v} is the value for the current rarity and level. */
export const BOONS: Boon[] = [
  b('em_strike', 'ember', 'strike', 'Searing Edge', [2, 3, 4], 'Attacks inflict {v} Burn.'),
  b('em_dash', 'ember', 'dash', 'Trail of Coals', [22, 33, 44], 'Dashing leaves fire that deals {v} per second and Burns.'),
  b('em_cast', 'ember', 'cast', 'Pyre', [26, 39, 52], 'Judgement leaves a pyre for 4s that deals {v} per second and Burns.'),
  b('em_wrath', 'ember', 'wrath', 'Immolation', [50, 75, 100], 'Wrath sets you ablaze. While it lasts, foes close to you Burn and take {v} per second.'),
  b('em_kindle', 'ember', 'passive', 'Kindling', [1.7, 2.5, 3.4], 'Striking a Burning foe flares it for {v} per Burn, up to 10.'),
  b('em_wild', 'ember', 'passive', 'Wildfire', [40, 60, 80], 'Foes that die Burning leave fire. While you stand in any fire, your strikes deal {v}% more.'),
  b('em_back', 'ember', 'passive', 'Backdraft', [60, 90, 120], 'Your third strike detonates Burn for {v}% of what remains.'),
  b('em_fever', 'ember', 'passive', 'Fever', [7, 10, 14], '{v}% attack speed for each Burning foe nearby, up to 5.'),
  b('em_L', 'ember', 'legend', 'Crown of Cinders', [40, 40, 40], 'Third strikes on Burning foes light a crown of seven flames, and throw them: {v} each. A blow bursts it.', { need: ['em_strike', 'em_kindle'] }),
  b('st_strike', 'storm', 'strike', 'Verdict', [15, 22, 30], 'Every third hit calls lightning for {v}. It arcs to a second foe, or strikes a lone one again.'),
  b('st_dash', 'storm', 'dash', 'Thunderstep', [17, 25, 34], 'Dashing leaves a shock blast for {v} where you start and where you land.'),
  b('st_cast', 'storm', 'cast', 'Rolling Thunder', [1, 2, 3], 'Stand where Judgement falls: one blow is turned aside. Then it falls {v} more times where you aim.'),
  b('st_wrath', 'storm', 'wrath', 'Tempest', [28, 42, 56], 'During Wrath, bolts fall on random foes for {v}.'),
  b('st_prec', 'storm', 'passive', 'Precision', [10, 15, 20], '{v}% critical chance.'),
  b('st_exec', 'storm', 'passive', 'Execution', [30, 45, 60], 'Critical hits deal {v}% more. Foes under 20% health always take them.'),
  b('st_static', 'storm', 'passive', 'Static Charge', [40, 60, 80], 'After a dash, your next strike is the third. It always crits, for {v}% more.'),
  b('st_cond', 'storm', 'passive', 'Conductor', [8, 12, 16], 'Your lightning charges your sword, up to 12. Your third strike spends every charge for {v} each.'),
  b('st_L', 'storm', 'legend', 'Final Verdict', [80, 80, 80], 'Critical hits hang swords over foes. Judgement drops them all: {v} each, and it breaks their blows.', { need: ['st_strike', 'st_prec'] }),
  b('fr_strike', 'pale', 'strike', 'Frostbite', [1, 1.5, 2], 'Attacks inflict {v} Chill. 6 Freeze a foe. Your third strike breaks the ice for 40 and 0.5% of its health.'),
  b('fr_dash', 'pale', 'dash', 'Glacial Step', [26, 39, 52], 'Dashing leaves an ice burst: {v} damage and 3 Chill.'),
  b('fr_cast', 'pale', 'cast', 'Frozen Sentence', [1.2, 1.7, 2.2], 'Judgement lands wider and Freezes foes for {v}s.'),
  b('fr_wrath', 'pale', 'wrath', 'Long Winter', [2.6, 3.6, 4.6], 'Wrath Freezes every foe in sight for {v}s.'),
  b('fr_shat', 'pale', 'passive', 'Shatter', [70, 105, 140], 'Frozen foes take {v}% more damage from you.'),
  b('fr_brit', 'pale', 'passive', 'Brittle', [26, 39, 52], 'Foes that thaw, or die Chilled, burst into ice for {v}. By your own hand it is twice that.'),
  b('fr_still', 'pale', 'passive', 'Stillness', [45, 70, 95], 'A perfect dash Freezes the foes around you, and Vigil lasts {v}% longer.'),
  b('fr_armor', 'pale', 'passive', 'Hoarfrost', [9, 13, 17], 'You take {v}% less damage.'),
  b('fr_L', 'pale', 'legend', 'Absolute Zero', [1, 1, 1], 'Foes Freeze at 4 Chill and take double damage. Killing a Frozen foe Freezes those around it.', { need: ['fr_strike', 'fr_shat'] }),
  b('bl_strike', 'martyr', 'strike', 'Lacerate', [1, 1.4, 1.8], 'Attacks inflict {v} Bleed. At 5 Bleed, wounds burst for 45 and 0.4% of the foe\'s health.'),
  b('bl_dash', 'martyr', 'dash', 'Crimson Step', [26, 39, 52], 'Dashing through foes deals {v} and inflicts 2 Bleed.'),
  b('bl_cast', 'martyr', 'cast', 'Blood Price', [30, 50, 70], 'Judgement deals {v}% more. When it is not ready, you can call it anyway for 6 health.'),
  b('bl_wrath', 'martyr', 'wrath', 'Sanguine Rite', [2, 3, 4], 'During Wrath, each kill heals {v}.'),
  b('bl_leech', 'martyr', 'passive', 'Leech', [0.5, 0.75, 1], 'Heal for {v}% of strike damage dealt.'),
  b('bl_open', 'martyr', 'passive', 'Open Wounds', [25, 38, 50], 'Bleed bursts deal {v}% more and hit nearby foes.'),
  b('bl_pen', 'martyr', 'passive', 'Penance', [0.6, 0.85, 1.1], '{v}% more damage for each 1% of health you are missing.'),
  b('bl_vit', 'martyr', 'passive', 'Vitality', [16, 24, 32], '{v} maximum health, and heal that much now.'),
  b('bl_L', 'martyr', 'legend', 'Red Communion', [2, 2, 2], 'Bleed bursts leave blood. Dash through it to heal {v} and raise seven swords: 40 damage and 2 Bleed.', { need: ['bl_strike', 'bl_open'] }),
  b('gr_strike', 'grave', 'strike', 'Gravebite', [44, 66, 88], 'Attacks Curse. The Cursed explode for {v} as they die. Your third strike tears a spirit from the living.'),
  b('gr_dash', 'grave', 'dash', 'Bone Ward', [5, 7, 10], 'Dashing grants a ward that absorbs {v} damage.'),
  b('gr_cast', 'grave', 'cast', 'Ossuary', [1, 2, 3], 'Judgement raises {v} spirits that follow your blade.'),
  b('gr_wrath', 'grave', 'wrath', 'Exhume', [6, 9, 12], 'Wrath raises {v} spirits that follow your blade.'),
  b('gr_rest', 'grave', 'passive', 'Restless Dead', [16, 23, 30], 'Kills have a {v}% chance to raise a spirit. Spirits fight only while you strike.'),
  b('gr_choir', 'grave', 'passive', 'Bone Choir', [22, 34, 45], 'Spirits deal {v}% more damage.'),
  b('gr_reap', 'grave', 'passive', 'Reaper', [2.5, 3.8, 5], '{v}% more damage per kill in the last 4s, up to 10.'),
  b('gr_thorn', 'grave', 'passive', 'Barrow Guard', [45, 68, 90], 'Rest your blade and three spirits stand guard. They take the next blow, and strike back for {v}.'),
  b('gr_L', 'grave', 'legend', 'The Ferryman', [90, 90, 90], 'Six spirits hail a boat. Your third strike launches it for {v}, and spirits strike twice as fast for 5s.', { need: ['gr_rest', 'gr_choir'] }),
  b('d_plasma', 'ember', 'duo', 'White Fire', [3, 3, 3], 'Lightning inflicts {v} Burn. Burning foes take 30% more from lightning.', { p2: 'storm' }),
  b('d_steam', 'ember', 'duo', 'Thermal Shock', [80, 80, 80], 'Freezing a Burning foe causes a {v} damage blast.', { p2: 'pale' }),
  b('d_pact', 'martyr', 'duo', 'Pauper\'s Grave', [1, 1, 1], 'Bleed bursts release a hunting spirit.', { p2: 'grave' }),
  b('d_super', 'storm', 'duo', 'Black Ice', [100, 100, 100], 'Lightning always crits Chilled foes.', { p2: 'pale' }),
  b('d_boil', 'ember', 'duo', 'Boiling Blood', [35, 35, 35], 'Burn has a {v}% chance per tick to inflict Bleed.', { p2: 'martyr' }),
  b('d_wisp', 'ember', 'duo', 'Funeral Pyre', [55, 55, 55], 'Foes that die Burning release a spirit. Spent spirits burst into flame for {v} damage.', { p2: 'grave' }),
  b('d_rod', 'storm', 'duo', 'Blood Storm', [70, 70, 70], 'Every Bleed burst calls lightning on that foe for {v}. It arcs to 3 more.', { p2: 'martyr' }),
  b('d_crow', 'storm', 'duo', 'Storm Crows', [4, 4, 4], 'A perfect dash raises {v} spirits. Until its Vigil ends, your spirits strike with lightning.', { p2: 'grave' }),
  b('d_red', 'pale', 'duo', 'Red Ice', [120, 120, 120], 'Your third strike breaks Frozen foes open: {v} damage and 3 Bleed to all close to them.', { p2: 'martyr' }),
  b('d_reap', 'pale', 'duo', 'Cold Harvest', [60, 60, 60], 'Dash through a Chilled or Frozen foe to reap it: {v} damage, and a spirit rises.', { p2: 'grave' }),
  // Miracles fight by themselves. {v} is the damage of one blow. How each moves is in miracles.ts.
  b('mi_moths', 'ember', 'miracle', 'Cinder Moths', [7, 10, 14], 'Moths seek out foes that do not Burn yet, for {v} and Burn. A foe that dies Burning hatches one more.', { ranks: ['A third moth hatches each time.', 'A fourth moth hatches each time.'], rise: { with: 'em_wild', name: 'Phoenix', text: 'A bird of fire hunts through the crowd. Each foe that dies Burning brings the next one sooner.' } }),
  b('mi_halo', 'storm', 'miracle', 'Halo', [19, 27, 35], 'A disc of light flies out and back and cuts for {v}. Strike it as it returns and it flies again, harder.', { ranks: ['It is wider and flies farther.', 'A second halo.'], rise: { with: 'st_prec', name: 'Trinity', text: 'Three halos fly out, and the beams between them cut. Strike as they return to send all three back.' } }),
  b('mi_breath', 'pale', 'miracle', 'Breath of Winter', [5, 7, 10], 'A ring of cold deals {v} a second and Chills. It grows while your blade rests. A dash makes it burst.', { ranks: ['The ring is wider.', 'Wider again, and the burst runs much farther.'], rise: { with: 'fr_still', name: 'The Long Dark', text: 'Night falls in the ring. Arrows drop, the Frozen never thaw, and the burst Freezes.' } }),
  b('mi_axes', 'martyr', 'miracle', 'Whirling Axes', [8, 11, 14], "Headsman's axes circle you and cut for {v}. Your third strike flings them out to twice the distance.", { ranks: ['A third axe, and a wider circle.', 'A fourth axe, and a wider circle.'], rise: { with: 'bl_open', name: "Headsman's Round", text: 'A second ring turns against the first. Third strikes swap them. Cuts Bleed, and behead the weak.' } }),
  b('mi_hounds', 'grave', 'miracle', 'Grave Hounds', [11, 16, 21], 'Two bone hounds bite for {v}. They go for the foe you struck last, and a kill drives them wild.', { ranks: ['Their bite throws foes off balance.', 'A third hound.'], rise: { with: 'gr_rest', name: 'The Wild Hunt', text: 'A pack of the dead runs through the crowd, again and again, at the foe you struck last.' } }),
  b('mi_wheel', 'ember', 'miracle', 'Burning Wheel', [15, 22, 29], 'A spiked wheel rolls out for {v} and Burn, and comes back. Strike it home and it rolls harder, where you aim.', { ranks: ['It is larger and rolls faster.', 'A second wheel.'], rise: { with: 'em_kindle', name: 'Catherine Wheel', text: 'It throws sparks to all sides as it rolls.' } }),
  b('mi_fist', 'storm', 'miracle', 'The Heavy Hand', [62, 88, 116], 'A hand of light falls where most foes stand, for {v}. A perfect dash calls it down on whoever struck at you.', { ranks: ['It is wider, and a shock runs out from it.', 'The other hand falls as well.'], rise: { with: 'st_cast', name: 'Court in Session', text: 'Both hands strike the same spot, three times, each time wider.' } }),
  b('mi_shard', 'pale', 'miracle', 'The Splinter', [6, 9, 12], 'Ice leaps from foe to foe for {v} and Chills. Out of a Frozen foe fly three. A third strike throws one more.', { ranks: ['It leaps two more times.', 'A second splinter.'], rise: { with: 'fr_shat', name: 'The North Star', text: 'Where a splinter ends, a star of ice opens: six spears run out through the crowd.' } }),
  b('mi_mirror', 'martyr', 'miracle', 'Blood Mirror', [30, 42, 54], 'Whenever you strike, a red likeness strikes at your back, for {v}% of the blow.', { ranks: ['It reaches farther, and its blows Bleed.', 'A second likeness.'], rise: { with: 'bl_wrath', name: 'Hall of Mirrors', text: 'Your third strike calls six more in a ring round the crowd, and all of them cut inward.' } }),
  b('mi_hands', 'grave', 'miracle', 'Hands of the Dead', [20, 28, 36], 'Hands burst from the ground to hold and tear for {v}. A third strike hits whoever they hold twice.', { ranks: ['The grave is wider and holds longer.', 'A second grave.'], rise: { with: 'gr_strike', name: 'Mass Grave', text: 'The ground opens under the whole crowd. When it closes, it takes the weak with it.' } }),
];
export const BOON = new Map(BOONS.map(q => [q.id, q]));
/** The miracle a blessing helps to ascend, by the id of that blessing. */
export const MATE = new Map(BOONS.filter(q => q.rise).map(q => [q.rise!.with, q]));
export interface Relic { id: string; name: string; text: string }
export const RELICS: Relic[] = [
  { id: 'nail', name: "Executioner's Nail", text: '50% more damage to foes under 35% health.' },
  { id: 'chalice', name: 'Cracked Chalice', text: 'All healing is 60% stronger. 15 less maximum health.' },
  { id: 'clapper', name: 'Bell Clapper', text: 'Every 9th hit tolls: 34 damage around you and a stagger.' },
  { id: 'glass', name: 'Broken Hourglass', text: 'Vigil lasts 1.5s longer. 10% less damage outside it.' },
  { id: 'feather', name: 'Crow Feather', text: 'One more dash charge.' },
  { id: 'mask', name: "Martyr's Mask", text: 'Deal 35% more damage. Take 25% more damage.' },
  { id: 'ring', name: "Courier's Ring", text: '15% attack speed and 8% movement speed.' },
  { id: 'tome', name: 'Choir Book', text: 'Judgement recovers 35% faster.' },
  { id: 'relic', name: "Saint's Finger", text: 'Gain Grace 50% faster.' },
  { id: 'whet', name: 'Grave Whetstone', text: 'Your third strike deals 60% more in a wider area.' },
  { id: 'candle', name: 'The Last Candle', text: 'Once, when you would die, return with 40% health.' },
  { id: 'chain', name: 'Penitent Chain', text: 'Everything you do is 30% larger. 10% slower movement.' },
  { id: 'eye', name: 'Glass Eye', text: '18% critical chance. 15 less maximum health.' },
  { id: 'coin', name: 'Ferry Coin', text: 'Two more rerolls and luckier offerings.' },
];
export const RELIC = new Map(RELICS.map(q => [q.id, q]));
/** Every relic found is rolled: the rule above, a quality, and a mark or two that also name it ("Cruel Glass Eye of the Ox"). A mark before the name is about you and your blade, one after it about your body and your gods. */
export interface Mark { id: string; front: boolean; name: string; text: string; lo: number; hi: number }
export const MARKS: Mark[] = [
  { id: 'k_cruel', front: true, name: 'Cruel', text: '{v}% more damage', lo: 3, hi: 6 },
  { id: 'k_keen', front: true, name: 'Keen', text: '{v}% more critical chance', lo: 2, hi: 5 },
  { id: 'k_vast', front: true, name: 'Vast', text: 'Everything {v}% larger', lo: 3, hi: 7 },
  { id: 'k_quick', front: true, name: 'Restless', text: '{v}% faster swings', lo: 3, hi: 6 },
  { id: 'k_fleet', front: true, name: 'Fleet', text: '{v}% faster on foot', lo: 3, hi: 8 },
  { id: 'k_long', front: true, name: 'Lasting', text: 'Effects last {v}% longer', lo: 10, hi: 22 },
  { id: 'k_ox', front: false, name: 'of the Ox', text: '{v} more health', lo: 5, hi: 10 },
  { id: 'k_breath', front: false, name: 'of Breath', text: '{v}% faster recovery', lo: 6, hi: 12 },
  { id: 'k_mercy', front: false, name: 'of Mercy', text: '{v}% stronger healing', lo: 12, hi: 24 },
  { id: 'k_grace', front: false, name: 'of Grace', text: '{v}% more Grace', lo: 8, hi: 16 },
  { id: 'k_ember', front: false, name: 'of Embers', text: '{v}% more fire damage', lo: 20, hi: 40 },
  { id: 'k_storm', front: false, name: 'of Storms', text: '{v}% more lightning damage', lo: 20, hi: 40 },
  { id: 'k_pale', front: false, name: 'of Frost', text: '{v}% more frost damage', lo: 20, hi: 40 },
  { id: 'k_martyr', front: false, name: 'of Blood', text: '{v}% more bleeding damage', lo: 20, hi: 40 },
  { id: 'k_grave', front: false, name: 'of the Grave', text: '{v}% more spirit damage', lo: 20, hi: 40 },
];
export const MARK = new Map(MARKS.map(q => [q.id, q])); export const QUALITY = ['Worn', 'Blessed', 'Holy', 'Hallowed'] as const;
/** One thing as it was found: a relic, or a piece you wear. `q` is its quality. `v` is the main number of a piece, `c` the charm on it. */
export interface Item { id: string; q: 0 | 1 | 2 | 3; m: [string, number][]; v?: number; c?: string }
// What a hero wears. Chosen between runs, never during one (ITEMS.md).
export type Wear = 'weapon' | 'libram' | 'helm' | 'mail' | 'boots' | 'relic';
/** Each slot belongs to one thing you do. `text` is what it always gives, `of` the lowest and highest roll by quality: the worst is about two thirds of the best. */
export const SLOTS: { id: Wear; name: string; act: string; text: string; of: [number, number][] }[] = [
  { id: 'weapon', name: 'Weapon', act: 'Strike', text: '{v}% more strike damage', of: [[3, 5], [6, 8], [9, 12]] },
  { id: 'libram', name: 'Libram', act: 'Judgement', text: '{v}% more Judgement damage', of: [[5, 8], [9, 14], [15, 21]] },
  { id: 'helm', name: 'Helm', act: 'Wrath', text: '{v}% more Grace', of: [[4, 6], [7, 10], [11, 14]] },
  { id: 'mail', name: 'Mail', act: 'Health', text: '{v} more health', of: [[3, 5], [6, 9], [10, 13]] },
  { id: 'boots', name: 'Boots', act: 'Dash', text: '{v}% faster on foot', of: [[1, 2], [2, 3], [4, 5]] },
  { id: 'relic', name: 'Relic', act: 'A rule', text: '', of: [[0, 0], [0, 0], [0, 0]] },
];
export const SLOT = new Map(SLOTS.map(q => [q.id, q]));
/** Pieces to wear. `set` pieces help each other, the others give half as much again of their main number. */
export interface Piece { id: string; slot: Wear; name: string; set?: 'watch'; /** Hallowed: one of its kind. Only the Abbot guards it, and what it does stands in the place of a charm. */ own?: true; more?: number; /** What it changes about the thing you do. */ rule?: string }
export const PIECES: Piece[] = [
  { id: 'g_sword', slot: 'weapon', name: 'Greatsword' },
  { id: 'g_even', slot: 'weapon', name: 'Evensong', rule: 'Your cuts are 40% faster and narrower. Every third strike is a lunge through the crowd.' },
  { id: 'g_hush', slot: 'weapon', name: 'The Long Silence', rule: 'Hold to raise it, let go to slam: a third strike up to twice as wide. Let go as it flashes for 35% more damage.' },
  { id: 'g_book', slot: 'libram', name: 'Psalter' },
  { id: 'g_pillar', slot: 'libram', name: 'Libram of the Pillar', rule: 'Judgement stays for 2 seconds and follows your aim.' },
  { id: 'g_swords', slot: 'libram', name: 'Libram of Swords', rule: 'Judgement falls as five swords, in a row from you to where you aim.' },
  { id: 'g_mercy', slot: 'libram', name: 'Libram of Mercy', rule: 'Judgement falls on you. It throws foes back and heals 2 for each of them, up to 12.' },
  { id: 'g_choir', slot: 'helm', name: 'Crown of the Drowned Choir', own: true, rule: 'Wrath lasts as long as you feed it: kills by your own hand, and strikes on elites, giants and the Abbot. When it ends, all you fed it breaks over them as a wave.' },
  { id: 'g_helm', slot: 'helm', name: 'Watch Helm', set: 'watch' }, { id: 'g_hood', slot: 'helm', name: 'Choir Hood', more: 1.5 },
  { id: 'g_coat', slot: 'mail', name: 'Coat of Nails', own: true, rule: 'Every third strike that lands drives a nail into it. A blow tears them out, but with twelve in it that blow does nothing to you and they all fly: harder, the harder it was.' },
  { id: 'g_mail', slot: 'mail', name: 'Watch Mail', set: 'watch' }, { id: 'g_robe', slot: 'mail', name: 'Choir Robe', more: 1.5 },
  { id: 'g_steps', slot: 'boots', name: "The Pilgrim's Last Steps", own: true, rule: 'A dash leaves your likeness where you stood. It strikes when you strike, takes a step back to you each time, and hits whoever you both strike three times as hard.' },
  { id: 'g_boots', slot: 'boots', name: 'Watch Boots', set: 'watch' }, { id: 'g_shoes', slot: 'boots', name: 'Choir Sandals', more: 1.5 },
];
export const PIECE = new Map(PIECES.map(q => [q.id, q]));
/** What the pieces of the First Watch do together. */
export const FIRST = { name: 'The First Watch', two: 'With two: a perfect dash wards off the next {v} damage.', three: 'With three: while warded you deal {v}% more damage.', ward: 14, last: 4, edge: 15 } as const;
/** Charms change what the thing you do does. Every Holy piece has one, and some Blessed ones. */
export interface Charm { id: string; slot: Wear; text: string; v: number }
export const CHARMS: Charm[] = [
  { id: 'c_reap', slot: 'weapon', text: 'A third strike that kills three or more gives back a dash.', v: 3 },
  { id: 'c_duel', slot: 'weapon', text: 'Strikes deal {v}% more to elites, giants and the Abbot.', v: 40 },
  { id: 'c_spree', slot: 'weapon', text: 'Every kill makes you swing 1% faster, up to {v}%. A wound ends it.', v: 20 },
  { id: 'c_crowd', slot: 'libram', text: 'Judgement deals {v}% more for each foe it falls on.', v: 5 },
  { id: 'c_alms', slot: 'libram', text: 'Judgement heals 1 for each foe it falls on, up to {v}.', v: 5 },
  { id: 'c_verse', slot: 'libram', text: 'Each third strike that lands brings Judgement {v} seconds closer.', v: .6 },
  { id: 'c_vesper', slot: 'helm', text: 'Wrath lasts {v} seconds longer.', v: 2 },
  { id: 'c_vow', slot: 'helm', text: 'Each perfect dash gives {v} more Grace.', v: 10 },
  { id: 'c_embers', slot: 'helm', text: 'When Wrath ends, {v} Grace stays with you.', v: 30 },
  { id: 'c_spite', slot: 'mail', text: 'Whatever wounds you is thrown back, with all around it, for {v} damage.', v: 60 },
  { id: 'c_last', slot: 'mail', text: 'Below a third of your health you take {v}% less damage.', v: 30 },
  { id: 'c_feast', slot: 'mail', text: 'Flasks heal {v}% more and give back a dash.', v: 50 },
  { id: 'c_wind', slot: 'boots', text: 'For 2 seconds after a dash you are {v}% faster on foot.', v: 25 },
  { id: 'c_again', slot: 'boots', text: 'A perfect dash gives back every dash.', v: 2 },
  { id: 'c_trample', slot: 'boots', text: 'Foes you dash through stumble and take {v} damage.', v: 25 },
];
export const CHARM = new Map(CHARMS.map(q => [q.id, q]));
export const wearOf = (it: Item): Wear => PIECE.get(it.id)?.slot ?? 'relic';
/** What a thing is called without its marks. */
export const plain = (it: Item) => PIECE.get(it.id)?.name ?? RELIC.get(it.id)!.name;
/** What it always does: the main number of a piece, or the rule of a relic. */
export const mainOf = (it: Item) => (PIECE.has(it.id) ? SLOT.get(wearOf(it))!.text.replace('{v}', String(it.v)) : RELIC.get(it.id)!.text);
export const charmed = (id: string) => CHARM.get(id)!.text.replace('{v}', String(CHARM.get(id)!.v));
/** A thing's name in three parts: what stands before it, its own name, what stands after. */
export const titled = (it: Item): [string, string, string] => { const f = it.m.find(q => MARK.get(q[0])!.front), b = it.m.find(q => !MARK.get(q[0])!.front), n = plain(it); /* there is only one of each Hallowed thing, so it goes by its own name */ if (it.q === 3) return ['', n, '']; return [f ? MARK.get(f[0])!.name : '', f ? n.replace(/^The /, '') : n, b ? MARK.get(b[0])!.name : '']; };
export const called = (it: Item) => titled(it).filter(Boolean).join(' ');
export const marked = ([id, v]: [string, number]) => MARK.get(id)!.text.replace('{v}', String(v));
/** How far a mark can roll. You wear five pieces and one relic, so a mark on a piece is smaller, and smallest on a Worn one. */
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
export type Haul = 'elite' | 'gate' | 'abbot' | /** The chest from his gate, once you have beaten him with his own candle. */ 'tithe'; export const HAULS: Record<Haul, { name: string; holy: number; toll: number; blessed: number }> = { elite: { name: 'From your first elite', holy: .06, toll: .02, blessed: .4 }, gate: { name: 'From the Abbot\'s gate', holy: .16, toll: .03, blessed: .6 }, abbot: { name: 'From the Hollow Abbot', holy: 1, toll: 0, blessed: 0 }, tithe: { name: 'The Abbot\'s Tithe', holy: 1, toll: 0, blessed: 0 } };
/** What is in a chest. It leans towards slots where you have nothing good, and one run never brings two things for the same slot. */
export function unpack(rnd: () => number, from: Haul, tier: number, have: Item[], out: Item[] = []): Item {
  /* the two weapons that change how you fight are worth meeting early: your first chest holds one of them, and the other waits at the Abbot's gate */
  const miss = PIECES.filter(p => p.slot === 'weapon' && p.rule && !have.some(i => i.id === p.id)), arms = !out.some(o => wearOf(o) === 'weapon') && (miss.length > 1 || miss.length === 1 && from !== 'elite');
  const H = HAULS[from], r = rnd(), holy = H.holy + H.toll * tier, q = r < holy ? 2 : r < holy + H.blessed ? 1 : 0, L = SLOTS.filter(s => !out.some(o => wearOf(o) === s.id)).map(s => ({ s, w: Math.max(1, 3 - Math.max(-1, ...have.filter(i => wearOf(i) === s.id).map(i => i.q))) })); let k = rnd() * L.reduce((a, b) => a + b.w, 0); const slot = (L.find(l => (k -= l.w) < 0) ?? L[L.length - 1]).s.id;
  /* what the Abbot guards is Hallowed for as long as you lack one, whatever else the night brought. After that he guards something Holy, and one time in three one of them again with other numbers, however many there are */ if (from === 'abbot') { const O = PIECES.filter(p => p.own), none = O.filter(p => ![...have, ...out].some(i => i.id === p.id)), /* one for a slot the night has brought nothing for, if there is one */ fresh = none.filter(p => !out.some(o => wearOf(o) === p.slot)), again = O.filter(p => !out.some(o => wearOf(o) === p.slot)), lack = fresh.length ? fresh : none, p = lack.length ? lack[Math.floor(rnd() * lack.length)] : rnd() < 1 / 3 ? again[Math.floor(rnd() * again.length)] : undefined; if (p) return rollPiece(rnd, p.slot, 3, p.id); }
  if (arms) return rollPiece(rnd, 'weapon', q, miss[Math.floor(rnd() * miss.length)].id); /* and after them one of the three Librams that change what Judgement is */ const books = PIECES.filter(p => p.slot === 'libram' && p.rule); if (from !== 'elite' && !out.some(o => wearOf(o) === 'libram') && !have.some(i => books.some(b => b.id === i.id))) return rollPiece(rnd, 'libram', q, books[Math.floor(rnd() * books.length)].id); if (slot !== 'relic') return rollPiece(rnd, slot, q); const it = rollItem(rnd); return { id: it.id, q, m: (q === 2 ? [true, false] : q === 1 ? [rnd() < .5] : []).map(f => some(rnd, f, null)) };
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
  { id: 'v_reach', name: 'Reach', text: 'Blows, blasts and flames are {v}% larger.', short: '{v}% larger attacks', v: 15 },
  { id: 'v_might', name: 'Might', text: 'Everything you do deals {v}% more damage.', short: '{v}% more damage', v: 15 },
  { id: 'v_zeal', name: 'Zeal', text: 'You swing {v}% faster.', short: '{v}% faster swings', v: 12 },
  { id: 'v_swift', name: 'Swiftness', text: 'You move {v}% faster.', short: '{v}% faster on foot', v: 15 },
  { id: 'v_ready', name: 'Readiness', text: 'Dash and Judgement recover {v}% faster.', short: '{v}% faster recovery', v: 25 },
  { id: 'v_endure', name: 'Endurance', text: 'Flames, frost, spirits, Vigil and Wrath last {v}% longer.', short: 'Effects last {v}% longer', v: 50 },
  { id: 'v_vigour', name: 'Vigour', text: '{v} more maximum health.', short: '{v} more health', v: 20 },
  { id: 'v_call', name: 'Calling', text: 'Souls come from twice as far and teach {v}% more.', short: '{v}% more experience', v: 15 },
  { id: 'v_many', name: 'Multitude', text: 'Every miracle brings {v} more: axe, moth, halo, hound, or gust of cold.', short: '{v} more of every miracle', v: 1 },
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
  { id: 'hurry', name: 'The Dead Hurry', text: 'Foes move 18% faster. Your first relic is waiting for you.' },
  { id: 'twins', name: 'Twin Elites', text: 'Elites rise in pairs, tougher than before.' },
  { id: 'mile', name: 'The Burning Mile', text: 'The Hearse burns from the start and charges again and again.' },
  { id: 'volley', name: 'Volley', text: 'Archers loose three arrows.' },
  { id: 'standard', name: 'The Standard', text: 'A great foe leads each formation. Fell him and it scatters.' },
  { id: 'double', name: 'Double Toll', text: 'The Abbot rings twice, and one more bearer wards him.' },
  { id: 'restless', name: 'The Restless', text: 'What your miracles kill gets up again. Strike the bones first.' },
  { id: 'great', name: 'The Great Dead', text: 'Giants, Pallbearers and Thurifers are the elites now.' },
  { id: 'last', name: 'The Last Bell', text: 'The Abbot is faster. While he kneels, the Hearse rides for him.' },
];
export const AFFIX = ['swift', 'ember', 'warded', 'vampiric'] as const; export type Affix = typeof AFFIX[number];
/** The four kinds of elite. The name and the rule are shown when one rises, so the rule is the answer to it, in one line. */
export const ELITE: Record<Affix, { name: string; rule: string }> = {
  swift: { name: 'Swift', rule: 'It strikes three times, then tires' },
  ember: { name: 'Burning', rule: 'It leaves fire behind it, and bursts' },
  warded: { name: 'Warded', rule: 'Your third strike breaks its shields' },
  vampiric: { name: 'Thirsting', rule: 'It drinks from the dead around it' },
};
export const KIN: Record<string, string> = { skel: 'Skeleton', wraith: 'Wraith', archer: 'Archer', priest: 'Priest', brute: 'Giant', pall: 'Pallbearer', thur: 'Thurifer', hearse: 'Hearse' };
/** Foes that need a word the first times you meet them: the answer, in one line. */
export const MEETING: Record<string, string> = { pall: 'His lid turns your blade. Get behind him', thur: 'His ring burns. Step right up to him' };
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
export const MARCHES: Record<March, { name: string; /** Said the first times you meet it. */ tip: string; foe: string; n: [number, number]; hp: number; xp: number; /** How fast they march. */ v: number; from: number }> = {
  noose: { name: 'The Noose', tip: 'Cut a way out, or slam them as they close', foe: 'skel', n: [12, 2.6], hp: .55, xp: .4, v: 44, from: 0 },
  tide: { name: 'The Tide', tip: 'They are weak. Mow them down', foe: 'skel', n: [17, 3.4], hp: .4, xp: .32, v: 56, from: 0 },
  flight: { name: 'The Flight', tip: 'They charge as one. Dash through them', foe: 'wraith', n: [5, .6], hp: .75, xp: .6, v: 84, from: 60 },
  rank: { name: 'The Rank', tip: 'Your sword cuts arrows. Get close', foe: 'archer', n: [5, .5], hp: .75, xp: .6, v: 0, from: 65 },
  cortege: { name: 'The Cortege', tip: 'They guard a flask. Strike, or let them pass', foe: 'skel', n: [8, .8], hp: .7, xp: .7, v: 38, from: 125 },
};

// ---------------------------------------------------------------- the ash tree
/** What you keep between runs. Every run leaves ash, and ash lights candles on the tree: plain boosts near the ground, a talent that changes how you fight at the end of each limb. */
export interface Candle { id: string; limb: 'blade' | 'crown' | 'vigil'; /** Must have at least one rank first. */ need: string; name: string; /** `{v}` is the total at the rank shown. */ text: string; v: number; /** Ash for each rank. */ cost: number[] }
const LOW = [30, 60, 100], MID = [50, 90, 140], HIGH = [80, 140], TIP = [250];
export const TREE: Candle[] = [
  { id: 'm_edge', limb: 'blade', need: '', name: 'Whetted Edge', text: '{v}% more damage.', v: 4, cost: LOW },
  { id: 'm_keen', limb: 'blade', need: 'm_edge', name: 'Keen Eye', text: '{v}% more critical chance.', v: 2, cost: MID },
  { id: 'm_long', limb: 'blade', need: 'm_keen', name: 'Long Arm', text: 'Everything you do is {v}% larger.', v: 4, cost: HIGH },
  { id: 'm_surge', limb: 'blade', need: 'm_long', name: 'Surge', text: 'A slam that kills gives a dash back.', v: 1, cost: TIP },
  { id: 'm_hardy', limb: 'crown', need: '', name: 'Hardwood', text: '{v} more health.', v: 8, cost: LOW },
  { id: 'm_lore', limb: 'crown', need: 'm_hardy', name: 'Old Prayers', text: '{v}% more experience.', v: 3, cost: MID },
  { id: 'm_choice', limb: 'crown', need: 'm_lore', name: 'Second Thought', text: '{v} more rerolls in every run.', v: 1, cost: HIGH },
  { id: 'm_fury', limb: 'crown', need: 'm_choice', name: 'Holy Fury', text: 'Every foe slain during Wrath makes it last longer, up to 4 seconds more.', v: 4, cost: TIP },
  { id: 'm_stride', limb: 'vigil', need: '', name: 'Light Step', text: '{v}% faster movement.', v: 3, cost: LOW },
  { id: 'm_breath', limb: 'vigil', need: 'm_stride', name: 'Deep Breath', text: 'Dashes return {v}% faster.', v: 4, cost: MID },
  { id: 'm_flask', limb: 'vigil', need: 'm_breath', name: 'Strong Wine', text: 'Flasks heal {v}% more.', v: 35, cost: HIGH },
  { id: 'm_mercy', limb: 'vigil', need: 'm_flask', name: 'Mercy', text: 'A perfect dash heals {v} health.', v: 3, cost: TIP },
];
export const CANDLE = new Map(TREE.map(q => [q.id, q])); /** Ranks by candle. */ export type Lit = Record<string, number>;
export const spent = (t: Lit) => TREE.reduce((a, q) => a + q.cost.slice(0, t[q.id] ?? 0).reduce((x, y) => x + y, 0), 0);
/** Ash for the next rank of a candle, or 0 when it is full. */
export const price = (t: Lit, id: string) => CANDLE.get(id)!.cost[t[id] ?? 0] ?? 0;
export const reached = (t: Lit, id: string) => { const n = CANDLE.get(id)!.need; return !n || (t[n] ?? 0) > 0; };
/** A saved tree, with anything that cannot be true taken out. */
export const prune = (t: unknown): Lit => { const o: Lit = {}; if (t && typeof t === 'object') for (const q of TREE) { const n = Math.floor(Number((t as Lit)[q.id]) || 0); if (n > 0 && reached(o, q.id)) o[q.id] = Math.min(n, q.cost.length); } return o; };
