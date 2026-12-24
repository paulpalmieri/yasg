// Paths: which knight you are for a run. A path changes what your own hands do. Its heart is free, its gifts cost a point each, and playing it earns the points. See SPECS.md.
export interface Gift { id: string; name: string; text: string; /** One of these must be lit before any in the next row opens. */ row: number; /** You can hold this one or that one, never both. */ or?: string }
export interface Way { id: string; name: string; /** Said of it in one line. */ says: string; heart: { id: string; name: string; text: string }; gifts: Gift[] }
/** What a line pays when it is cut, and what each gift does. The cards say these numbers, so both read them here. */
export const LINE = { most: 3, hit: 5, /** And this share of the foe's health: anybody's, that of the large ones, and the Abbot's. */ of: .04, large: .015, abbot: .002, /** How far in front of you a cut draws lines, and how far around you a third strike finds them. */ draw: 190, reach: 230, /** Whoever is left with less than this loses the head anyway. */ head: .1, /** Seconds between one cut and the next, from the nearest outward, and the longest the last one waits. */ gap: .024, late: .3 } as const;
export const GIFT = { roll: { hit: 16, see: 150, v: 330, most: 12 }, shadow: { hit: 15, far: 190, w: 20, v: 560 }, slab: { part: .5, last: 2.4, still: .3, /** Seconds the blade needs to come down. */ drop: .11 }, calm: .5, rite: { heads: 3, heal: 3 }, block: { lines: 20, still: 1 }, twin: { late: .26, part: .4, /** How far beside you he stands. */ side: 24 }, far: 460 } as const;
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
];
export const WAY = new Map(WAYS.map(w => [w.id, w])), GIFTS = new Map(WAYS.flatMap(w => w.gifts.map(g => [g.id, g] as [string, Gift])));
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
