export type Patron = 'ember' | 'storm' | 'pale' | 'martyr' | 'grave';
export type Slot = 'strike' | 'dash' | 'cast' | 'wrath' | 'passive' | 'legend' | 'duo';
export interface Boon { id: string; p: Patron; p2?: Patron; slot: Slot; name: string; text: string; v: [number, number, number]; icon: string; need?: string[] }
export const PATRONS: Record<Patron, { name: string; title: string; line: string; ramp: string[] }> = {
  ember: { name: 'Saint Cinder', title: 'Patron of Pyres', line: 'What burns cannot be buried.', ramp: ['#6e1f1c', '#b2391a', '#f0762a', '#ffc35c', '#fff3c4'] },
  storm: { name: 'The Judge', title: 'Patron of Verdicts', line: 'Sentence first. Thunder after.', ramp: ['#2b2f6e', '#4a5fc0', '#7f9cf0', '#b8d6ff', '#ffffff'] },
  pale: { name: 'Sister Rime', title: 'Patron of Stillness', line: 'Be still. Be still. Be still.', ramp: ['#1c4a5e', '#2f8a9e', '#6fd0d8', '#bdf2ee', '#ffffff'] },
  martyr: { name: 'The Red Martyr', title: 'Patron of Wounds', line: 'Pay in blood. Be paid in blood.', ramp: ['#3d0a14', '#7c1424', '#c0283a', '#ef6a62', '#ffd0c0'] },
  grave: { name: 'Old Sexton', title: 'Patron of the Dug Earth', line: 'They still owe me labour.', ramp: ['#1f3324', '#3f6b3a', '#7fae52', '#c4dc84', '#f4f8d0'] },
};
const b = (id: string, p: Patron, slot: Slot, name: string, icon: string, v: [number, number, number], text: string, x: Partial<Boon> = {}): Boon => ({ id, p, slot, name, icon, v, text, ...x });
/** {v} is the value for the current rarity and level. */
export const BOONS: Boon[] = [
  b('em_strike', 'ember', 'strike', 'Searing Edge', 'sword', [2, 3, 4], 'Attacks inflict {v} Burn.'),
  b('em_dash', 'ember', 'dash', 'Trail of Coals', 'boot', [22, 33, 44], 'Dashing leaves fire that deals {v} per second and Burns.'),
  b('em_cast', 'ember', 'cast', 'Pyre', 'bolt', [26, 39, 52], 'Judgement leaves a pyre for 4s that deals {v} per second and Burns.'),
  b('em_wrath', 'ember', 'wrath', 'Immolation', 'halo', [7, 10, 13], 'Wrath inflicts {v} Burn on every foe in sight.'),
  b('em_kindle', 'ember', 'passive', 'Kindling', 'flame', [1.4, 2.1, 2.8], 'Striking a Burning foe flares it for {v} per Burn, up to 10.'),
  b('em_wild', 'ember', 'passive', 'Wildfire', 'star', [2, 3, 4], 'Burning foes spread {v} Burn when they die.'),
  b('em_back', 'ember', 'passive', 'Backdraft', 'orb', [60, 90, 120], 'Your third strike detonates Burn for {v}% of what remains.'),
  b('em_fever', 'ember', 'passive', 'Fever', 'heart', [5, 8, 11], '{v}% attack speed for each Burning foe nearby, up to 5.'),
  b('em_L', 'ember', 'legend', 'Crown of Cinders', 'crown', [1, 1, 1], 'Burn stacks without limit and ticks twice as fast.', { need: ['em_strike', 'em_kindle'] }),
  b('st_strike', 'storm', 'strike', 'Verdict', 'sword', [24, 36, 48], 'Every third hit arcs lightning to 2 foes for {v}.'),
  b('st_dash', 'storm', 'dash', 'Thunderstep', 'boot', [30, 45, 60], 'Dashing ends in a shock blast for {v}.'),
  b('st_cast', 'storm', 'cast', 'Twin Judgement', 'bolt', [2, 3, 4], 'Judgement strikes {v} more foes near the target.'),
  b('st_wrath', 'storm', 'wrath', 'Tempest', 'halo', [28, 42, 56], 'During Wrath, bolts fall on random foes for {v}.'),
  b('st_prec', 'storm', 'passive', 'Precision', 'eye', [8, 12, 16], '{v}% critical chance.'),
  b('st_exec', 'storm', 'passive', 'Execution', 'nail', [35, 52, 70], 'Critical hits deal {v}% more damage.'),
  b('st_static', 'storm', 'passive', 'Static Charge', 'orb', [40, 60, 80], 'Your first hit after a dash always crits for {v}% more.'),
  b('st_cond', 'storm', 'passive', 'Conductor', 'chain', [1, 2, 3], 'Lightning arcs to {v} more foes and deals 20% more.'),
  b('st_L', 'storm', 'legend', 'Final Verdict', 'crown', [40, 40, 40], 'Critical hits call down a bolt for {v}.', { need: ['st_strike', 'st_prec'] }),
  b('fr_strike', 'pale', 'strike', 'Frostbite', 'sword', [1, 1.5, 2], 'Attacks inflict {v} Chill. At 6 Chill, foes Freeze.'),
  b('fr_dash', 'pale', 'dash', 'Glacial Step', 'boot', [26, 39, 52], 'Dashing leaves an ice burst: {v} damage and 3 Chill.'),
  b('fr_cast', 'pale', 'cast', 'Frozen Sentence', 'bolt', [1.2, 1.7, 2.2], 'Judgement Freezes foes for {v}s.'),
  b('fr_wrath', 'pale', 'wrath', 'Long Winter', 'halo', [2, 2.8, 3.6], 'Wrath Freezes every foe in sight for {v}s.'),
  b('fr_shat', 'pale', 'passive', 'Shatter', 'star', [70, 105, 140], 'Frozen foes take {v}% more damage from you.'),
  b('fr_brit', 'pale', 'passive', 'Brittle', 'snow', [42, 63, 84], 'Foes that thaw, or die Chilled, burst into ice for {v}.'),
  b('fr_still', 'pale', 'passive', 'Stillness', 'glass', [45, 70, 95], 'Vigil lasts {v}% longer and Chills everything near you.'),
  b('fr_armor', 'pale', 'passive', 'Hoarfrost', 'shield', [9, 13, 17], 'You take {v}% less damage.'),
  b('fr_L', 'pale', 'legend', 'Absolute Zero', 'crown', [1, 1, 1], 'Foes Freeze at 4 Chill and take double damage while Frozen.', { need: ['fr_strike', 'fr_shat'] }),
  b('bl_strike', 'martyr', 'strike', 'Lacerate', 'sword', [1, 1.5, 2], 'Attacks inflict {v} Bleed. At 5 Bleed, wounds burst for 50.'),
  b('bl_dash', 'martyr', 'dash', 'Crimson Step', 'boot', [26, 39, 52], 'Dashing through foes deals {v} and inflicts 2 Bleed.'),
  b('bl_cast', 'martyr', 'cast', 'Blood Price', 'bolt', [90, 135, 180], 'Judgement costs 4 health and deals {v}% more damage.'),
  b('bl_wrath', 'martyr', 'wrath', 'Sanguine Rite', 'halo', [2, 3, 4], 'During Wrath, each kill heals {v}.'),
  b('bl_leech', 'martyr', 'passive', 'Leech', 'drop', [2, 3, 4], 'Heal for {v}% of strike damage dealt.'),
  b('bl_open', 'martyr', 'passive', 'Open Wounds', 'flame', [40, 60, 80], 'Bleed bursts deal {v}% more and hit nearby foes.'),
  b('bl_pen', 'martyr', 'passive', 'Penance', 'skull', [0.7, 1, 1.3], '{v}% more damage for each 1% of health you are missing.'),
  b('bl_vit', 'martyr', 'passive', 'Vitality', 'heart', [18, 27, 36], '{v} maximum health, and heal that much now.'),
  b('bl_L', 'martyr', 'legend', 'Red Communion', 'crown', [2, 2, 2], 'Bleed bursts heal {v} and inflict 2 Bleed around them.', { need: ['bl_strike', 'bl_open'] }),
  b('gr_strike', 'grave', 'strike', 'Gravebite', 'sword', [44, 66, 88], 'Attacks Curse. Cursed foes explode for {v} when they die.'),
  b('gr_dash', 'grave', 'dash', 'Bone Ward', 'boot', [5, 7, 10], 'Dashing grants a ward that absorbs {v} damage.'),
  b('gr_cast', 'grave', 'cast', 'Ossuary', 'bolt', [2, 3, 4], 'Judgement raises {v} spirits that follow your blade.'),
  b('gr_wrath', 'grave', 'wrath', 'Exhume', 'halo', [6, 9, 12], 'Wrath raises {v} spirits that follow your blade.'),
  b('gr_rest', 'grave', 'passive', 'Restless Dead', 'skull', [14, 20, 26], 'Kills have a {v}% chance to raise a spirit. Spirits fight only while you strike.'),
  b('gr_choir', 'grave', 'passive', 'Bone Choir', 'bone', [30, 45, 60], 'Spirits deal {v}% more damage.'),
  b('gr_reap', 'grave', 'passive', 'Reaper', 'scythe', [2.5, 3.8, 5], '{v}% more damage per kill in the last 4s, up to 10.'),
  b('gr_thorn', 'grave', 'passive', 'Barrow Thorns', 'shield', [45, 68, 90], 'When struck, deal {v} around you and stagger.'),
  b('gr_L', 'grave', 'legend', 'The Ferryman', 'crown', [1, 1, 1], 'Spirits strike twice as often and pierce.', { need: ['gr_rest', 'gr_choir'] }),
  b('d_plasma', 'ember', 'duo', 'White Fire', 'star', [3, 3, 3], 'Lightning inflicts {v} Burn. Burning foes take 30% more from lightning.', { p2: 'storm' }),
  b('d_steam', 'ember', 'duo', 'Thermal Shock', 'orb', [80, 80, 80], 'Freezing a Burning foe causes a {v} damage blast.', { p2: 'pale' }),
  b('d_pact', 'martyr', 'duo', 'Pauper\'s Grave', 'drop', [1, 1, 1], 'Bleed bursts release a hunting spirit.', { p2: 'grave' }),
  b('d_super', 'storm', 'duo', 'Black Ice', 'snow', [100, 100, 100], 'Lightning always crits Chilled foes.', { p2: 'pale' }),
  b('d_boil', 'ember', 'duo', 'Boiling Blood', 'flame', [35, 35, 35], 'Burn has a {v}% chance per tick to inflict Bleed.', { p2: 'martyr' }),
];
export const BOON = new Map(BOONS.map(q => [q.id, q]));
export interface Relic { id: string; name: string; text: string; icon: string }
export const RELICS: Relic[] = [
  { id: 'nail', name: "Executioner's Nail", icon: 'nail', text: '50% more damage to foes under 35% health.' },
  { id: 'chalice', name: 'Cracked Chalice', icon: 'chalice', text: 'All healing is 60% stronger. 15 less maximum health.' },
  { id: 'clapper', name: 'Bell Clapper', icon: 'bell', text: 'Every 9th hit tolls: 34 damage around you and a stagger.' },
  { id: 'glass', name: 'Broken Hourglass', icon: 'glass', text: 'Vigil lasts 1.5s longer. 10% less damage outside it.' },
  { id: 'feather', name: 'Crow Feather', icon: 'wing', text: 'One more dash charge.' },
  { id: 'mask', name: "Martyr's Mask", icon: 'skull', text: 'Deal 35% more damage. Take 25% more damage.' },
  { id: 'ring', name: 'Ring of Haste', icon: 'ring', text: '15% attack speed and 8% movement speed.' },
  { id: 'tome', name: 'Choir Book', icon: 'book', text: 'Judgement recovers 35% faster.' },
  { id: 'relic', name: "Saint's Finger", icon: 'bone', text: 'Gain Grace 50% faster.' },
  { id: 'whet', name: 'Grave Whetstone', icon: 'sword', text: 'Your third strike deals 60% more in a wider area.' },
  { id: 'candle', name: 'The Last Candle', icon: 'candle', text: 'Once, when you would die, return with 40% health.' },
  { id: 'chain', name: 'Penitent Chain', icon: 'chain', text: '30% larger attacks. 10% slower movement.' },
  { id: 'eye', name: 'Glass Eye', icon: 'eye', text: '18% critical chance. 15 less maximum health.' },
  { id: 'coin', name: 'Ferry Coin', icon: 'coin', text: 'Two more rerolls and luckier offerings.' },
];
export const RELIC = new Map(RELICS.map(q => [q.id, q]));
export const OATHS = [
  { id: 'blade', name: 'Oath of the Blade', icon: 'sword', text: 'Your third strike deals 40% more damage and staggers harder.' },
  { id: 'vigil', name: 'Oath of the Vigil', icon: 'eye', text: 'Perfect dodges are easier and Vigil adds 80% damage. Outside it, 12% less.' },
  { id: 'ash', name: 'Oath of Ash', icon: 'flame', text: 'Start with 80 health. Judgement has 2 charges and Grace fills 30% faster.' },
];
export type Shape = { k: 'circle'; r: number; fwd: number } | { k: 'arc'; r: number; a: number } | { k: 'line'; len: number; w: number };
export interface Foe { id: string; hp: number; speed: number; r: number; dmg: number; range: number; wind: number; rec: number; cd: number; poise: number; xp: number; cost: number; shape?: Shape; lunge?: number; keep?: number; from: number }
export const FOES: Record<string, Foe> = {
  skel: { id: 'skel', hp: 30, speed: 52, r: 7, dmg: 13, range: 34, wind: .5, rec: .5, cd: .7, poise: 2, xp: 1, cost: 1, from: 0, shape: { k: 'arc', r: 40, a: 1.0 } },
  wraith: { id: 'wraith', hp: 24, speed: 58, r: 7, dmg: 12, range: 105, wind: .72, rec: .85, cd: 2.6, poise: 1, xp: 1.4, cost: 1.4, from: 35, shape: { k: 'line', len: 130, w: 9 }, lunge: 130 },
  archer: { id: 'archer', hp: 24, speed: 42, r: 7, dmg: 11, range: 210, wind: .75, rec: .5, cd: 2.1, poise: 1, xp: 1.6, cost: 1.6, from: 65, keep: 140 },
  priest: { id: 'priest', hp: 58, speed: 32, r: 8, dmg: 15, range: 240, wind: .7, rec: .8, cd: 2.9, poise: 2, xp: 4, cost: 4, from: 125, keep: 165 },
  brute: { id: 'brute', hp: 210, speed: 38, r: 13, dmg: 25, range: 52, wind: .85, rec: .8, cd: 1.5, poise: 6, xp: 9, cost: 8, from: 170, shape: { k: 'circle', r: 40, fwd: 34 } },
  boss: { id: 'boss', hp: 24000, speed: 36, r: 20, dmg: 22, range: 80, wind: .7, rec: .7, cd: .7, poise: 40, xp: 0, cost: 0, from: 9e9 },
};
/** Harder runs. Each toll adds its rule to all the earlier ones. From the first toll on, the first of the four relics is there at the start. */
export const TOLLS: { name: string; text: string }[] = [
  { name: 'The Dead Hurry', text: 'Foes move 18% faster. Your first relic is waiting for you.' },
  { name: 'Twin Elites', text: 'Elites rise in pairs, tougher than before.' },
  { name: 'The Long Procession', text: 'One more bell-bearer wards the Abbot.' },
  { name: 'Dry Flasks', text: 'Flasks heal half as much.' },
  { name: 'Volley', text: 'Archers loose three arrows.' },
  { name: 'Double Toll', text: 'The Abbot rings his bell twice.' },
  { name: 'Silent Saints', text: 'No rerolls.' },
  { name: 'Heavy Boots', text: 'Dashes recover 25% slower.' },
  { name: 'The Last Bell', text: 'The Abbot fights as if one toll further.' },
];
export const AFFIX = ['swift', 'ember', 'warded', 'vampiric'] as const;
