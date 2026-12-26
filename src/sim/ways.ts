// Classes: which knight you are for a run. A class decides what Judgment is. Its heart is free, its talents cost a point each, and playing it earns the points. See SPECS.md.
import type { Patron } from './data.ts';
export interface Gift { id: string; name: string; /** `{}` stands for the number of the rank you have, or of the first one. */ text: string; /** A row opens once enough points lie in the rows before it (`GATE`). */ row: number;
  /** Where it stands in its row, 0 to 3 from the left. */ col: number; /** What each rank is worth: as many ranks as numbers. The card and the rules both read them here. */ v?: number[]; /** This one must have all its ranks first. */ needs?: string; /** Each rank is this much more damage of one element. */ el?: Patron }
export interface Way { id: string; name: string; /** Said of it in one line. */ says: string; /** The two elements it is good with. The first one also counts for everything the class itself strikes with, and its god is always among the first blessings. */ kin: [Patron, Patron]; heart: { id: string; name: string; text: string }; gifts: Gift[] }
/** What every class gives for nothing: so many percent more damage of its first element. */
export const KIN = 10;
/** The Executioner: Judgment is a great blade that falls, stays in the ground, and flies when you strike it. */
export const BLADE = {
  /** Seconds between two, how long the hand is up before it falls, and how long it is busy with one. It is the slowest Judgment there is, and the heaviest. */ cd: 5, hit: .3, T: .46, /** How much harder it falls than a plain Judgment. */ part: 1.5, stag: 5, push: 120,
  /** Whoever is left with less than this is executed: anybody, and the large ones. The Abbot never is. */ kill: .15, large: .08,
  /** Seconds it stands, and how many can stand at once. */ stay: 8, most: 1, /** How near it your third strike has to land, beyond the reach of the blow itself. */ reach: 16,
  /** Thrown: its hit, how wide it is, how fast and how far it goes. It hits everybody once on each way, and stands again where it stops. */ fly: { hit: 46, r: 26, v: 380, far: 190, stag: 3, push: 110 },
  /** It can be thrown so often before it breaks. */ throws: 3,
  /** Fear of it (Dread), and safety beside it (In Its Shadow): how far they reach. */ near: 95,
  skull: { hit: 24, see: 170, v: 330, most: 12 }, bleed: 3, rite: 6, hunger: .4, shock: { r: 1.7, stun: .8, hit: 22 }, trail: { r: 18, dps: 16, last: 2.2 }, day: { n: 5, r: 260, gap: .09 }, /** The Guillotine: twice as large, twice as hard, and slower to fall. */ great: { size: 1.6, part: 2, late: .28 }, /** Harvest: the smaller blade an execution calls. */ reap: { part: .5, size: .7, see: 210, late: .22, most: 8 }, /** Blade Storm: it circles you before it stands again. */ storm: { last: 4, r: 58, turn: 5.2, part: .5, again: .45 },
} as const;
/** The Inquisitor. */
export const NAIL = { holds: 3, /** Seconds until a Judgment comes back, without help. */ cd: 3.9, /** It falls at once, and for this share of a plain one. */ hit: .07, T: .2, /** And with Last Judgment, when nothing else holds you back. */ free: .34, /** Where the three go when nobody aims by hand, round the nearest foe. */ round: [[-42, -24], [42, -24], [0, 46]], pace: .8, part: .6, stag: 1.5, /** How far away you can call it down. */ far: 240, /** Seconds a nail waits for the others. */ stay: 6, /** Seconds each foe under your sword takes off, and the most one blow can. */ back: .25, most: .75,
  /** A window strikes for this, times `hard` when it is tight and `soft` when it is wide. Sizes are the side of a square with the same floor. */ glass: 26, /** And this share of the health of anybody, of the large ones, and of the Abbot. */ of: .075, large: .025, abbot: .003, tight: 40, wide: 170, hard: 2.4, soft: .9, near: 8, /** Seconds between the third nail and the blow, and how long the glass takes to go. */ shut: .14, fade: .75 } as const;
export const LAW = { shut: 3, rack: { v: 11, t: .32 }, pyre: { last: 3, dps: 16, tick: .5 }, conf: 5, asyl: { part: .5, last: 2 }, tithe: 5, rose: { last: 6, part: .5, gap: .09, most: 5 }, hammer: { late: .46, r: 40, hit: 60, small: 16, foes: 3 }, /** Swift Justice. */ swift: 4, /** Chain Lightning: how far each corner sees. */ arc: 150, /** Aftershock: how much later, how much wider, and how much of the hammer. */ after: { late: .5, r: 1.6, part: .5 } } as const;
/** The Gravecaller: who you kill gets up again and fights for you. */
export const GRAVE = {
  /** A Judgment raises so many, and so many can serve you at once. With no body in reach one climbs out anyway. */ rise: 3, most: 5, least: 1,
  /** Seconds a body can be raised, how many are remembered, and how much wider than Judgment itself its call reaches. */ body: 8, bodies: 26, call: 2.4,
  /** One soldier: seconds he stays, blows he can take, his blow, seconds between two, his reach and his pace, how far he sees, how far from you he goes, and the share of your strike's blessing he carries. */
  man: { /** So far from each other, so that each can be seen. */ apart: 27, last: 16, blows: 5, hit: 22, every: .9, at: .32, reach: 20, v: 150, see: 210, leash: 270, share: .15, stag: 1, push: 40, /** So far from you they stay when they can. */ room: 27 },
  /** The lesser dead turn on a soldier this near to them, unless you are as near as `you`. So many at a time on one, and each costs him a blow every so many seconds. */ taunt: { r: 85, you: 46, on: 2, every: 1.1 },
  /** Your third strike sends them all at whoever it hit, for so long. */ order: 2.2, leap: { v: 420, far: 170, more: 1.5, r: 30 },
  burst: { hit: 34, r: 46, stag: 2, push: 90, /** Dashed through (Offering). */ offer: 2, near: 15, /** Seconds it drags at everybody before it goes off (Grave Pull), and in a chain. */ drag: .2, quick: .12 },
  rot: 4, stead: 12, /** What is left of the blow for you. */ left: .67, /** He holds the blow this long before he falls (In Your Place). */ guard: .24, wall: { men: 3, near: 95 }, banner: { last: 5, r: 84, faster: .3, tougher: 2 }, marrow: 12,
  giant: { last: 10, hit: 50, r: 58, every: 1.5, at: .55, v: 78, see: 320, draw: 125, stag: 2.5, push: 160, /** What breaks him sooner: blows he can take. */ blows: 28, /** So far from you it stands. */ room: 46 },
  legion: { third: 3, more: 2 }, /** A burst that jumps from body to body waits this long at each, and does this part of the damage. */ chain: { late: .09, part: .8, most: 24 }, /** No more than this on the field, whatever says otherwise. */ cap: 16,
} as const;
/** The Exorcist: silver that is thrown, bounces and breaks. */
export const SILVER = {
  /** A bolt: its hit, how fast and how far it flies, how wide it is, how often it bounces, how far it looks for the next one, and the share of your strike's blessing it carries (a half of it after one bounce, a third after two). With nobody else near it turns round and hits the same one again for `alone` of it. */
  bolt: { hit: 14, /** What is left of it after each bounce. */ fade: .86, v: 430, far: 250, r: 7, bounce: 1, see: 165, share: .15, alone: .6, /** So long it flies past him before it comes round. */ hook: .06, /** A first or second strike throws one, a third strike three, so far apart. */ fan: 3, spread: .2, stag: .12, push: 7 },
  /** What a bolt breaks into. */ shard: { part: .28, v: 380, far: 130, r: 5, share: .05, spread: 2.4 },
  /** Your Judgment leaves one. A bolt that comes this near flies through it and leaves as `split`, so far apart, each towards somebody. */ mirror: { last: 6, r: 24, split: 3, spread: .42, most: 1 },
  /** Off graves, trees and walls. */ stone: 1.5, /** Bolts you can hold, and how near you catch them. */ hand: { most: 3, near: 20, v: 520, /** What is left in a bolt that was caught and is thrown again. */ part: .4 }, /** So many bolts into one enemy, within so many seconds, open the wound. */ wound: { n: 7, last: 5, r: 40 },
  ring: { n: 8 }, skin: 3, beam: { w: 7, hit: 9, every: .3 }, comet: { bounces: 3, more: 2, v: 520, r: 18, /** So far it goes before it turns for home. */ far: 260 }, /** Never more than this in the air. */ cap: 110,
} as const;
export const WAYS: Way[] = [
  { id: 'headsman', name: 'The Executioner', kin: ['martyr', 'ember'], says: 'Judgment is a giant blade', heart: { id: 'h_blade', name: 'The Great Blade', text: 'Judgment drops a giant blade. It kills enemies under 15% health and stays in the ground for 8 seconds. Your third strike sends it flying through everyone in its way, up to 3 times.' }, gifts: [
    { id: 'h_edge', row: 1, col: 0, v: [8, 16, 24], name: 'Heavy Blade', text: 'The falling blade deals {}% more damage.' },
    { id: 'h_blood', row: 1, col: 1, v: [5, 10, 15], el: 'martyr', name: 'Bloodlust', text: '{}% more blood damage. Your blade deals blood damage.' },
    { id: 'h_far', row: 1, col: 3, v: [15, 30], name: 'Long Throw', text: 'The blade flies {}% further.' },
    { id: 'h_wide', row: 2, col: 0, v: [12, 24], name: 'Broad Blade', text: 'The falling blade hits {}% wider.' },
    { id: 'h_doom', row: 2, col: 1, v: [3, 6], name: 'Death Sentence', text: 'The blade kills enemies with {}% more health left.' },
    { id: 'h_open', row: 2, col: 2, name: 'Open Wounds', text: 'Everyone the blade hits takes 3 Bleed.' },
    { id: 'h_quick', row: 2, col: 3, v: [6, 12, 18], name: 'Quick Sentence', text: 'Judgment recharges {}% faster.' },
    { id: 'h_dread', row: 3, col: 0, v: [15, 30], name: 'Dread', text: 'Enemies near the standing blade move {}% slower.' },
    { id: 'h_roll', row: 3, col: 1, needs: 'h_doom', name: 'Rolling Heads', text: 'The head of an executed enemy flies at another enemy for 24 damage.' },
    { id: 'h_fire', row: 3, col: 2, v: [6, 12, 18], el: 'ember', name: 'Hot Iron', text: '{}% more fire damage.' },
    { id: 'h_back', row: 3, col: 3, needs: 'h_far', name: 'Come Back', text: 'A thrown blade flies back to where you struck it, and hits everyone again.' },
    { id: 'h_shade', row: 4, col: 0, needs: 'h_dread', v: [8, 16], name: 'In Its Shadow', text: 'You take {}% less damage near the standing blade.' },
    { id: 'h_rite', row: 4, col: 1, v: [2, 4], name: 'Last Rites', text: 'Every 6 enemies you execute heal you for {}.' },
    { id: 'h_hunger', row: 4, col: 2, needs: 'h_open', name: 'Hunger', text: 'Each Bleeding enemy the blade hits makes Judgment ready 0.4 seconds sooner.' },
    { id: 'h_step', row: 4, col: 3, name: 'Pull It Free', text: 'Dash through the standing blade: your next strike is a third strike. You get the dash back.' },
    { id: 'h_shock', row: 5, col: 0, needs: 'h_wide', name: 'Shockwave', text: 'The falling blade breaks the ground. Enemies around it are stunned for 0.8 seconds and take 22 damage.' },
    { id: 'h_follow', row: 5, col: 1, needs: 'h_roll', name: 'Follow Through', text: 'Execute an enemy, and your next strike is a third strike.' },
    { id: 'h_trail', row: 5, col: 2, name: 'Burning Trail', text: 'A flying blade leaves fire behind it for 2.2 seconds.' },
    { id: 'h_gain', row: 5, col: 3, v: [3, 6, 9], name: 'Momentum', text: 'A thrown blade hits {}% harder for each enemy it has already hit.' },
    { id: 'h_weight', row: 6, col: 0, v: [10, 20, 30], name: 'Dead Weight', text: 'The blade deals {}% more damage to elites, giants and the Abbot.' },
    { id: 'h_day', row: 6, col: 1, needs: 'h_follow', name: 'Day of Reckoning', text: 'Wrath drops a blade on the five strongest enemies around you.' },
    { id: 'h_two', row: 6, col: 3, needs: 'h_back', name: 'Second Blade', text: 'Two blades can stand at once, and you can hold two Judgments.' },
    { id: 'h_great', row: 7, col: 0, needs: 'h_shock', name: 'The Guillotine', text: 'The blade is 60% larger and deals double damage. It falls a moment later.' },
    { id: 'h_reap', row: 7, col: 1, needs: 'h_day', name: 'Harvest', text: 'Each execution drops a smaller blade on the nearest enemy. That one can execute too.' },
    { id: 'h_storm', row: 7, col: 3, needs: 'h_two', name: 'Blade Storm', text: 'A thrown blade comes back to you and circles you for 4 seconds before it stands again.' },
  ] },
  { id: 'inquisitor', name: 'The Inquisitor', kin: ['storm', 'ember'], says: 'Judgment is three nails', heart: { id: 'n_nail', name: 'Three Nails', text: 'Your strikes refill three Judgments. Cast all three to hit a triangle. Tight triangles hit harder. Catch three enemies to drop a hammer.' }, gifts: [
    { id: 'n_firm', row: 1, col: 0, v: [6, 12, 18], name: 'Firm Hand', text: 'Triangles deal {}% more damage.' },
    { id: 'n_storm', row: 1, col: 1, v: [5, 10, 15], el: 'storm', name: 'Static', text: '{}% more lightning damage. Your triangles and hammers deal lightning damage.' },
    { id: 'n_long', row: 1, col: 3, v: [2, 4], name: 'Long Nails', text: 'Nails wait {} seconds longer for the others.' },
    { id: 'n_rack', row: 2, col: 0, name: 'The Rack', text: 'A triangle pulls everyone inside to its middle.' },
    { id: 'n_fed', row: 2, col: 1, v: [10, 20, 30], name: 'Zeal', text: 'Your strikes refill Judgment {}% faster.' },
    { id: 'n_heavy', row: 2, col: 2, v: [15, 30, 45], name: 'Heavy Hammer', text: 'The hammer deals {}% more damage.' },
    { id: 'n_wit', row: 2, col: 3, name: 'Witness', text: 'Your dash leaves a nail where you stood.' },
    { id: 'n_conf', row: 3, col: 0, v: [10, 20], name: 'Confession', text: 'Enemies hit by a triangle take {}% more damage from everything for 5 seconds.' },
    { id: 'n_shut', row: 3, col: 1, name: 'Open and Shut', text: 'A Judgment that kills three enemies recharges at once.' },
    { id: 'n_fire', row: 3, col: 2, v: [6, 12, 18], el: 'ember', name: 'Holy Fire', text: '{}% more fire damage.' },
    { id: 'n_four', row: 3, col: 3, name: 'Fourth Nail', text: 'You can hold four Judgments.' },
    { id: 'n_asyl', row: 4, col: 0, needs: 'n_rack', name: 'Asylum', text: 'Make a triangle around yourself to take half damage for 2 seconds.' },
    { id: 'n_tithe', row: 4, col: 1, v: [1, 2], name: 'Tithe', text: 'A triangle that hits five enemies or more heals {}.' },
    { id: 'n_pyre', row: 4, col: 2, needs: 'n_fire', name: 'The Pyre', text: 'A triangle burns everyone inside for 3 seconds.' },
    { id: 'n_swift', row: 4, col: 3, v: [8, 16], name: 'Swift Justice', text: 'Make a triangle to attack {}% faster for 4 seconds.' },
    { id: 'n_tight', row: 5, col: 0, v: [10, 20, 30], name: 'Tight Court', text: 'The tightest triangles hit {}% harder.' },
    { id: 'n_arc', row: 5, col: 1, v: [18, 36], name: 'Chain Lightning', text: 'Each corner of a triangle strikes the nearest enemy outside it with lightning for {}.' },
    { id: 'n_broad', row: 5, col: 2, needs: 'n_heavy', v: [15, 30], name: 'Broad Hammer', text: 'The hammer hits {}% wider.' },
    { id: 'n_step', row: 5, col: 3, needs: 'n_wit', name: 'Footwork', text: 'Make a triangle to get a dash back.' },
    { id: 'n_last', row: 6, col: 1, name: 'Last Judgment', text: 'During Wrath, Judgment never runs out.' },
    { id: 'n_after', row: 6, col: 2, needs: 'n_broad', name: 'Aftershock', text: 'Half a second after the hammer, the ground breaks in a wider circle for half its damage.' },
    { id: 'n_reach', row: 6, col: 3, v: [15, 30], name: 'Long Arm', text: 'You can cast Judgment {}% further away.' },
    { id: 'n_rose', row: 7, col: 0, needs: 'n_tight', name: 'The Rose Window', text: 'Triangles stay for 6 seconds. Each new one makes the others hit again for half damage.' },
    { id: 'n_hammer', row: 7, col: 2, needs: 'n_after', name: 'The Great Hammer', text: 'Every triangle calls the hammer, even on one enemy. Its blow deals 60 damage instead of 16.' },
    { id: 'n_chain', row: 7, col: 3, needs: 'n_step', name: 'No Escape', text: 'The last nail of a triangle is also the first nail of the next one.' },
  ] },
  { id: 'gravecaller', name: 'The Gravecaller', kin: ['grave', 'pale'], says: 'Judgment raises the dead', heart: { id: 'u_rise', name: 'Raise the Dead', text: 'Enemies you kill leave bodies. Judgment raises up to three of them as soldiers for 16 seconds. Small enemies attack your soldiers first. Your third strike sends them all at whoever you hit.' }, gifts: [
    { id: 'u_bone', row: 1, col: 0, v: [15, 30, 45], name: 'Strong Bones', text: 'Soldiers last {}% longer and take {}% more hits.' },
    { id: 'u_edge', row: 1, col: 1, v: [10, 20, 30], name: 'Sharp Bones', text: 'Soldiers deal {}% more damage.' },
    { id: 'u_fresh', row: 1, col: 2, v: [4, 8], name: 'Fresh Graves', text: 'Bodies can be raised for {} more seconds.' },
    { id: 'u_grave', row: 1, col: 3, v: [5, 10, 15], el: 'grave', name: 'Old Debts', text: '{}% more spirit damage. Your soldiers deal spirit damage.' },
    { id: 'u_wall', row: 2, col: 0, v: [7, 14], name: 'Shield Wall', text: 'While three or more soldiers are near you, you take {}% less damage.' },
    { id: 'u_more', row: 2, col: 1, v: [1, 2], name: 'Bigger Army', text: 'You can have {} more soldiers at once.' },
    { id: 'u_burst', row: 2, col: 2, name: 'Bone Burst', text: 'A soldier that falls explodes and hits every enemy near it for 34 damage.' },
    { id: 'u_wide', row: 2, col: 3, v: [20, 40], name: 'Loud Call', text: 'Judgment raises bodies {}% further away.' },
    { id: 'u_drill', row: 3, col: 0, v: [8, 16, 24], name: 'Drill', text: 'Soldiers attack {}% faster.' },
    { id: 'u_leap', row: 3, col: 1, name: 'Charge', text: 'Your third strike makes every soldier leap at the enemy. The leap hits everyone where they land for 50% more damage.' },
    { id: 'u_give', row: 3, col: 2, needs: 'u_burst', name: 'Offering', text: 'Dash through a soldier to blow him up for double damage. You get the dash back.' },
    { id: 'u_shard', row: 3, col: 3, needs: 'u_burst', v: [15, 30, 45], name: 'Bone Splinters', text: 'Exploding soldiers deal {}% more damage.' },
    { id: 'u_stead', row: 4, col: 0, needs: 'u_wall', name: 'In Your Place', text: 'Every 12 seconds, a soldier takes a third of a hit on you and breaks.' },
    { id: 'u_twice', row: 4, col: 1, v: [12, 24, 36], name: 'Twice Dead', text: 'A soldier that falls has a {}% chance to leave a body you can raise again.' },
    { id: 'u_rot', row: 4, col: 2, needs: 'u_give', v: [10, 20], name: 'Grave Rot', text: 'Enemies hit by an explosion take {}% more damage from everything for 4 seconds.' },
    { id: 'u_cold', row: 4, col: 3, v: [6, 12, 18], el: 'pale', name: 'Cold Hands', text: '{}% more frost damage.' },
    { id: 'u_banner', row: 5, col: 0, needs: 'u_drill', name: 'The Banner', text: 'Judgment plants a banner for 5 seconds. Soldiers near it attack 30% faster and can take twice as many hits.' },
    { id: 'u_bless', row: 5, col: 1, v: [20, 40], name: 'Blessed Bones', text: 'Soldiers pass on {}% more of your strike blessing.' },
    { id: 'u_big', row: 5, col: 2, needs: 'u_burst', v: [15, 30], name: 'Big Bang', text: 'Explosions are {}% bigger.' },
    { id: 'u_marrow', row: 5, col: 3, v: [1, 2], name: 'Marrow', text: 'Every 12 enemies your army kills heal you for {}.' },
    { id: 'u_day', row: 6, col: 1, name: 'Day of the Dead', text: 'Wrath raises every body around you. You can have up to 16 soldiers until it ends.' },
    { id: 'u_pull', row: 6, col: 2, needs: 'u_big', name: 'Grave Pull', text: 'Before a soldier explodes, he drags every enemy near him in.' },
    { id: 'u_quick', row: 6, col: 3, v: [6, 12, 18], name: 'Quick Burial', text: 'Judgment recharges {}% faster.' },
    { id: 'u_giant', row: 7, col: 0, needs: 'u_banner', name: 'The Bone Giant', text: 'With a full army, Judgment joins your soldiers into one giant for 10 seconds. Small enemies attack it first, and it hits everyone around it. When it falls, your soldiers get up again.' },
    { id: 'u_legion', row: 7, col: 1, needs: 'u_day', name: 'The Legion', text: 'Every third enemy your army kills gets up as a soldier by itself. You can have two more soldiers at once.' },
    { id: 'u_chain', row: 7, col: 2, needs: 'u_pull', name: 'Mass Burial', text: 'An explosion also sets off every body it touches, and those set off the next.' },
  ] },
  { id: 'exorcist', name: 'The Exorcist', kin: ['pale', 'storm'], says: 'Judgment is a mirror for your bolts', heart: { id: 'a_bolt', name: 'Silver Bolts', text: 'Every strike throws a silver bolt that bounces to a second enemy. Your third strike throws three. Judgment leaves a mirror for 6 seconds: a bolt that flies through it splits into three.' }, gifts: [
    { id: 'a_heavy', row: 1, col: 0, v: [3, 6, 9], name: 'Heavy Silver', text: 'Bolts deal {}% more damage.' },
    { id: 'a_quick', row: 1, col: 1, v: [2, 4, 6], name: 'Quick Wrist', text: 'You attack {}% faster.' },
    { id: 'a_frost', row: 1, col: 2, v: [5, 10, 15], el: 'pale', name: 'Cold Silver', text: '{}% more frost damage. Your bolts deal frost damage.' },
    { id: 'a_far', row: 1, col: 3, v: [20, 40], name: 'Long Throw', text: 'Bolts fly {}% further.' },
    { id: 'a_bounce', row: 2, col: 0, v: [1, 2], name: 'Ricochet', text: 'Bolts bounce {} more times.' },
    { id: 'a_spark', row: 2, col: 1, v: [6, 12, 18], el: 'storm', name: 'Live Wire', text: '{}% more lightning damage.' },
    { id: 'a_split', row: 2, col: 2, v: [2, 3], name: 'Splinters', text: 'A bolt that kills breaks into {} splinters.' },
    { id: 'a_glass', row: 2, col: 3, v: [2, 4], name: 'Lasting Mirror', text: 'Mirrors stand {} seconds longer.' },
    { id: 'a_gain', row: 3, col: 0, needs: 'a_bounce', v: [4, 8, 12], name: 'Momentum', text: 'Each bounce makes a bolt {}% stronger.' },
    { id: 'a_stone', row: 3, col: 1, name: 'Off the Stone', text: 'Bolts bounce off graves, trees and walls to the nearest enemy, and hit 50% harder after it.' },
    { id: 'a_sharp', row: 3, col: 2, v: [10, 20, 30], name: 'Sharp Splinters', text: 'Splinters deal {}% more damage.' },
    { id: 'a_two', row: 3, col: 3, name: 'Second Mirror', text: 'Two mirrors can stand at once, and you can hold two Judgments.' },
    { id: 'a_catch', row: 4, col: 0, needs: 'a_bounce', name: 'Catch', text: 'Bolts with no bounce left fly back to you. Each one you catch flies once more with your next third strike, up to 3.' },
    { id: 'a_wound', row: 4, col: 1, v: [12, 24], name: 'Silver Wound', text: 'The seventh bolt to hit the same enemy explodes for {} damage.' },
    { id: 'a_crit', row: 4, col: 2, needs: 'a_split', name: 'Fault Lines', text: 'Bolts also break into splinters when they hit critically.' },
    { id: 'a_step', row: 4, col: 3, name: 'Through the Glass', text: 'Dash through a mirror to break it: eight bolts fly to all sides. You get the dash back.' },
    { id: 'a_deep', row: 5, col: 0, needs: 'a_catch', v: [1, 2, 3], name: 'Deep Pockets', text: 'You can hold {} more bolts you caught.' },
    { id: 'a_skin', row: 5, col: 1, v: [5, 10], name: 'Silver Skin', text: 'While three or more of your bolts are in the air, you take {}% less damage.' },
    { id: 'a_fine', row: 5, col: 2, v: [1, 2], name: 'Bouncing Splinters', text: 'Splinters bounce {} times.' },
    { id: 'a_shine', row: 5, col: 3, v: [10, 20], name: 'Polished', text: 'Bolts that went through a mirror deal {}% more damage.' },
    { id: 'a_full', row: 6, col: 0, needs: 'a_deep', name: 'Full Hand', text: 'Catch as many bolts as you can hold, and your next strike is a third strike.' },
    { id: 'a_rain', row: 6, col: 1, name: 'Silver Rain', text: 'During Wrath, bolts never run out of bounces.' },
    { id: 'a_eye', row: 6, col: 2, v: [3, 6, 9], name: 'Keen Eye', text: 'Bolts and splinters have {}% more critical chance.' },
    { id: 'a_beam', row: 6, col: 3, needs: 'a_two', name: 'Line of Light', text: 'A beam runs between your mirrors. It burns enemies it touches, and bolts that cross it split in two.' },
    { id: 'a_comet', row: 7, col: 0, needs: 'a_full', name: 'Comet', text: 'A bolt that has bounced three times turns into a comet. It flies through everyone for double damage and comes back to you.' },
    { id: 'a_dust', row: 7, col: 2, needs: 'a_crit', name: 'A Thousand Splinters', text: 'Splinters that kill break into splinters too.' },
    { id: 'a_echo', row: 7, col: 3, needs: 'a_beam', name: 'Echo', text: 'A third mirror can stand. A bolt that flies through one mirror comes out of all of them.' },
  ] },
];
export const WAY = new Map(WAYS.map(w => [w.id, w])), GIFTS = new Map(WAYS.flatMap(w => w.gifts.map(g => [g.id, g] as [string, Gift])));
/** Whether this is the heart or a gift of a path, and not a blessing, a virtue or a thing you wear. */
export const ofWay = (id: string) => GIFTS.has(id) || WAYS.some(w => w.heart.id === id);
/** Merit at which each of the thirty points is earned: two after a short first run, five after a first win. Each costs a little more than the one before. A run brings a point of merit for each second it lasted, more for reaching the Abbot and more again for beating him. */
export const DEEP = 30, DEPTHS = Array.from({ length: DEEP }, (_, i) => 120 * (i + 1) + 6 * (i + 1) * (i + 2));
/** Points in the rows before it that open each further row. */ export const GATE = 4; /** Rows and columns of every tree. */ export const ROWS = 7, COLUMNS = 4;
export const points = (merit: number) => DEPTHS.filter(m => merit >= m).length;
export const merit = (t: number, reached: boolean, won: boolean) => Math.floor(t) + (reached ? 150 : 0) + (won ? 250 : 0);
/** How many ranks a gift has, and how many of them are among these. A rank is one more of the same name in the list. */
export const ranks = (g: Gift) => g.v?.length ?? 1; export const rankOf = (got: readonly string[], id: string) => { let n = 0; for (const q of got) if (q === id) n++; return n; };
/** Points lying in the rows before this one. */
export const above = (got: readonly string[], row: number, w: Way) => w.gifts.reduce((n, g) => n + (g.row < row ? rankOf(got, g.id) : 0), 0);
/** Whether a gift may be lit beside these. */
export const opened = (got: readonly string[], g: Gift, w: Way) => above(got, g.row, w) >= GATE * (g.row - 1) && (!g.needs || rankOf(got, g.needs) >= ranks(w.gifts.find(q => q.id === g.needs)!));
/** What the card says at a rank: the number of the first one until you have it. */
export const says = (g: { text: string; v?: number[] }, rank = 1) => (g.v ? g.text.replaceAll('{}', String(g.v[Math.max(1, Math.min(g.v.length, rank)) - 1])) : g.text);
/** What of this can be true: gifts of this path, in reach, no more ranks than there are and no more points than earned. */
export const settle = (w: Way, got: unknown, n: number): string[] => {
  const o: string[] = []; if (!Array.isArray(got)) return o; const L = [...w.gifts].sort((a, b) => a.row - b.row);
  for (const g of L) { if (!opened(o, g, w)) continue; for (let k = Math.min(ranks(g), rankOf(got, g.id)); k > 0 && o.length < n; k--) o.push(g.id); }
  return o;
};
/** What you take into a run. */
export interface Walk { way: string; got: string[] }
/** Names a path had before, so that what was earned on it is kept. */
export const ONCE: Record<string, string> = { shepherd: 'gravecaller' };
/** What is lit on a path during a run, with its ranks. */
export class Lore {
  on = false; private got = new Map<string, number>(); private id: string; constructor(id: string) { this.id = id; }
  begin(w: Walk) { this.on = w.way === this.id; this.got.clear(); if (this.on) for (const g of w.got) this.got.set(g, (this.got.get(g) ?? 0) + 1); }
  has(id: string) { return this.got.has(id); }
  /** What the rank you hold is worth, 0 without it. */
  v(id: string) { const n = this.got.get(id) ?? 0, v = GIFTS.get(id)?.v; return n && v ? v[Math.min(v.length, n) - 1] : 0; }
}
