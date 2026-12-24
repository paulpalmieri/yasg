// Paths: which knight you are for a run. A path changes what your own hands do. Its heart is free, its gifts cost a point each, and playing it earns the points. See SPECS.md.
export interface Gift { id: string; name: string; text: string; /** One of these must be lit before any in the next row opens. */ row: number; /** You can hold this one or that one, never both. */ or?: string }
export interface Way { id: string; name: string; /** Said of it in one line. */ says: string; heart: { id: string; name: string; text: string }; gifts: Gift[] }
/** What a line pays when it is cut, and what each gift does. The cards say these numbers, so both read them here. */
export const LINE = { most: 3, hit: 5, /** And this share of the foe's health: anybody's, that of the large ones, and the Abbot's. */ of: .04, large: .015, abbot: .002, /** How far in front of you a cut draws lines, and how far around you a third strike finds them. */ draw: 190, reach: 230, /** Whoever is left with less than this loses the head anyway. */ head: .1, /** Seconds between one cut and the next, from the nearest outward, and the longest the last one waits. */ gap: .024, late: .3 } as const;
export const GIFT = { roll: { hit: 16, see: 150, v: 330, most: 12 }, shadow: { hit: 15, far: 190, w: 20, v: 560 }, slab: { part: .5, last: 2.4, still: .3, /** Seconds the blade needs to come down. */ drop: .11 }, calm: .5, rite: { heads: 3, heal: 3 }, block: { lines: 20, still: 1 }, twin: { late: .26, part: .4, /** How far beside you he stands. */ side: 24 }, far: 460 } as const;
/** The Inquisitor. */
export const NAIL = { holds: 3, /** Seconds until a Judgement comes back, without help. */ cd: 3.9, /** It falls at once, and for this share of a plain one. */ hit: .07, T: .2, /** And with Last Judgement, when nothing else holds you back. */ free: .34, /** Where the three go when nobody aims by hand, round the nearest foe. */ round: [[-42, -24], [42, -24], [0, 46]], pace: .8, part: .6, stag: 1.5, /** How far away you can call it down. */ far: 240, /** Seconds a nail waits for the others. */ stay: 6, /** Seconds each foe under your sword takes off, and the most one blow can. */ back: .25, most: .75,
  /** A window strikes for this, times `hard` when it is tight and `soft` when it is wide. Sizes are the side of a square with the same floor. */ glass: 26, /** And this share of the health of anybody, of the large ones, and of the Abbot. */ of: .075, large: .025, abbot: .003, tight: 40, wide: 170, hard: 2.4, soft: .9, near: 8, /** Seconds between the third nail and the blow, and how long the glass takes to go. */ shut: .14, fade: .75 } as const;
export const LAW = { shut: 3, rack: { v: 11, t: .32 }, pyre: { last: 3, dps: 16, tick: .5 }, conf: { more: .25, last: 5 }, asyl: { part: .5, last: 2 }, tithe: { foes: 5, heal: 2 }, rose: { last: 6, part: .5, gap: .09, most: 5 }, hammer: { late: .46, r: 40, hit: 60 } } as const;
export const WAYS: Way[] = [
  { id: 'headsman', name: 'The Headsman', says: 'All about the sword', heart: { id: 'h_line', name: 'The Chalk Line', text: 'Your strikes draw a line on every foe in front of you, up to three each. Your third strike cuts along every line near you. Whoever is left under a tenth of their health loses the head.' }, gifts: [
    { id: 'h_roll', row: 1, name: 'Rolling Heads', text: 'A head you take flies at another foe, hits it and draws a line.' },
    { id: 'h_rest', row: 1, name: 'No Rest', text: 'A dash no longer breaks your row of three, and draws a line on everyone you pass through.' },
    { id: 'h_shadow', row: 2, or: 'h_slab', name: 'Long Shadow', text: 'Your third strike runs on along the ground, cuts everyone in its way and draws a line on them.' },
    { id: 'h_slab', row: 2, or: 'h_shadow', name: 'The Hanging Blade', text: 'A blade hangs where your third strike fell. Step away and it drops, for half the blow.' },
    { id: 'h_follow', row: 3, name: 'Follow Through', text: 'Take a head, and your next strike is a third strike.' },
    { id: 'h_calm', row: 3, or: 'h_rite', name: 'Steady Hands', text: 'Blows that land on you during your third strike hurt half as much.' },
    { id: 'h_rite', row: 3, or: 'h_calm', name: 'Last Rites', text: 'Take three heads with one strike and be healed by 3.' },
    { id: 'h_day', row: 3, name: 'Day of Reckoning', text: 'Wrath draws three lines on everyone it reaches. While it lasts, your third strike finds every line you can see.' },
    { id: 'h_block', row: 4, or: 'h_twin', name: 'The Block', text: 'Cut along twenty lines with one strike and every foe stands still for a second.' },
    { id: 'h_twin', row: 4, or: 'h_block', name: 'The Second Headsman', text: 'Your shadow strikes when you do, a beat later, for 40% of the blow. It draws lines too.' },
  ] },
  { id: 'inquisitor', name: 'The Inquisitor', says: 'All about Judgement', heart: { id: 'n_nail', name: 'Three Nails', text: 'You hold three Judgements. Each leaves a nail, and the third nail closes a window of glass: it strikes everyone inside, harder the smaller it is. Your sword brings Judgements back.' }, gifts: [
    { id: 'n_wit', row: 1, name: 'Witness', text: 'Your dash leaves a nail where you stood.' },
    { id: 'n_shut', row: 1, name: 'Open and Shut', text: 'A Judgement that kills three foes comes straight back.' },
    { id: 'n_rack', row: 2, or: 'n_pyre', name: 'The Rack', text: 'A closing window drags everyone in it to its middle.' },
    { id: 'n_pyre', row: 2, or: 'n_rack', name: 'The Pyre', text: 'A closed window burns for three seconds, and everyone who stands in it.' },
    { id: 'n_conf', row: 3, name: 'Confession', text: 'Whoever lives through a window takes a quarter more harm from everything for five seconds.' },
    { id: 'n_asyl', row: 3, or: 'n_tithe', name: 'Asylum', text: 'Close a window round yourself, and for two seconds blows hurt half as much.' },
    { id: 'n_tithe', row: 3, or: 'n_asyl', name: 'Tithe', text: 'A window that closes on five foes or more heals you by 2.' },
    { id: 'n_last', row: 3, name: 'Last Judgement', text: 'While Wrath lasts, Judgement has no end.' },
    { id: 'n_rose', row: 4, or: 'n_hammer', name: 'The Rose Window', text: 'Windows stay for six seconds. Close another, and all of them strike again, half as hard.' },
    { id: 'n_hammer', row: 4, or: 'n_rose', name: 'The Hammer', text: 'A hammer falls on the middle of every window you close.' },
  ] },
];
export const WAY = new Map(WAYS.map(w => [w.id, w])), GIFTS = new Map(WAYS.flatMap(w => w.gifts.map(g => [g.id, g] as [string, Gift])));
/** Whether this is the heart or a gift of a path, and not a blessing, a virtue or a thing you wear. */
export const ofWay = (id: string) => GIFTS.has(id) || WAYS.some(w => w.heart.id === id);
/** Merit at which each point is earned. A run brings a point for each second it lasted, more for reaching the Abbot and more again for beating him. */
export const MERIT = [150, 450, 950, 1600, 2400, 3400], POINTS = MERIT.length;
export const points = (merit: number) => MERIT.filter(m => merit >= m).length;
export const merit = (t: number, reached: boolean, won: boolean) => Math.floor(t) + (reached ? 150 : 0) + (won ? 250 : 0);
/** Whether a gift may be lit beside these: something in the row above is. */
export const opened = (got: string[], g: Gift, w: Way) => g.row === 1 || w.gifts.some(q => q.row === g.row - 1 && got.includes(q.id));
/** What of this can be true: gifts of this path, in reach, never both of a pair, and no more than there are points for. */
export const settle = (w: Way, got: unknown, n: number): string[] => { const o: string[] = []; if (Array.isArray(got)) for (const g of [...w.gifts].sort((a, b) => a.row - b.row)) if (got.includes(g.id) && o.length < n && opened(o, g, w) && !(g.or && o.includes(g.or))) o.push(g.id); return o; };
/** What you take into a run. */
export interface Walk { way: string; got: string[] }
