// Attacks grow, and pixels must not stretch, so sweeps and blasts are painted at several sizes. The baker paints these and the view picks the nearest.
export const SWEEP = [1, 1.2, 1.4, 1.62];
/** Radii of the ground blasts, by colour: only the sizes the rules can ask for. */
export const BLAST: Record<string, number[]> = { ember: [36, 50, 64, 80], storm: [38, 54, 66, 80], pale: [48, 62, 78], martyr: [30, 48, 62], grave: [50, 64, 80], gold: [42, 70, 86], bone: [54, 80, 116] };
/** Sizes of the split your third strike leaves in the floor. */
export const CLEFT = [1, 1.28, 1.6];
/** How far a thorn reaches in from the edge of the screen when you are hurt. */
export const THORN = [5, 9, 14, 20, 27, 35];
export const nearest = (L: number[], v: number) => { let b = 0; for (let i = 1; i < L.length; i++) if (Math.abs(L[i] - v) < Math.abs(L[b] - v)) b = i; return b; };
/** How tall each foe stands (up to the crown of its head), how wide and flat the ring round its head is, and how far the head hangs when it is dazed. */
export const CROWN: Record<string, [number, number, number, number]> = { boss: [64, 25, 7, 0], ringer: [64, 25, 7, 0], unrung: [64, 25, 7, 0], brute: [48, 22, 6, 13], skel: [37, 15, 4, 5], archer: [37, 15, 4, 5], wraith: [35, 15, 4, 10], priest: [42, 16, 4, 10], pall: [43, 20, 5, 8], thur: [45, 15, 4, 9], thurspin: [45, 15, 4, 0], hearse: [52, 24, 7, 0] };
/** The sizes burning ground is painted in, and which of them a fire of radius r lies on. */
export const BEDS = [20, 26, 33, 42, 53, 66, 82]; export const bedOf = (r: number) => BEDS.reduce((b, R, i) => (Math.abs(R - r) < Math.abs(BEDS[b] - r) ? i : b), 0);
/** Halo is painted at these radii. The nearest to its true reach is shown. */
export const HALOS = [15, 20, 26];
/** Radius of the glass that holds your health, in pixels. */
export const GLASS = 24;
/** The groove of souls round it: how wide, how many steps, and how much of the circle (radians, each side) the stud with your level covers. */
export const SOUL = { w: 4, n: 48, gap: .28 } as const;
/** The iron round the glass: its size, where the middle of the glass is, and where the stud with your level sits. */
export const HOLD = { w: 72, h: 81, x: 36, y: 36, stud: 69.5 };
/** What stands in the corners while you play is drawn in finer pixels than the world, so that small things can be small and still carry detail. `u` is how large the globe is painted, `icon` the picture of a skill, `niche` the metal round it, `chart` the map and the slate in it. Which size is used depends on how many finer pixels go into one of the world's: two (a), one and a half (b), or one (c, in a very small window). */
export interface Trim { id: 'a' | 'b' | 'c'; u: number; glass: number; hold: { w: number; h: number; x: number; y: number; stud: number }; icon: number; niche: number; seal: { u: number; n: number }; chart: { n: number; r: number; /** How large the signs are. */ sign: number } }
const trim = (id: Trim['id'], glass: number, icon: number, niche: number, n: number, r: number, sign: number): Trim => { const u = glass / GLASS, w = Math.round(HOLD.w * u / 2) * 2; return { id, u, glass, hold: { w, h: Math.round(HOLD.h * u), x: w / 2, y: w / 2, stud: HOLD.stud * u }, icon, niche, seal: { u: icon / 24, n: Math.round(46 * icon / 48) * 2 }, chart: { n, r, sign } }; };
export const TRIMS: Record<Trim['id'], Trim> = { a: trim('a', 44, 24, 34, 124, 52, 21), b: trim('b', 34, 24, 34, 96, 40, 17), c: trim('c', 24, 24, 34, 62, 25, 13) }; export const trimFor = (per: number) => TRIMS[per > 1.8 ? 'a' : per > 1.2 ? 'b' : 'c'];
/** How far the map reaches, in units: a little further than where a place comes up, so that you see it come closer. */
export const REACH = 620;
/** The surface of what the globe holds: far edge, middle, near edge. */
export const TOP: Record<string, string[]> = { blood: ['#8a1c24', '#b23029', '#ef8a5e'], beat: ['#c22f30', '#ea5a45', '#ffc39a'], pale: ['#e39a80', '#ffd8c0', '#ffffff'], ward: ['#4f7f3f', '#7fae52', '#dcf0a0'] };
/** A niche for one skill, and the ring round Wrath: their sizes, and how many steps the ring fills in. */
export const NICHE = 34; /** The larger pictures. */ export const BIG = 32; /** How far down a card the middle of its picture sits: on the sill. */ export const SEATY = 104; export const SEAL = { in: 12.6, w: 3.4, steps: 40 } as const;
/** Worn metals, as they look by torchlight. Bare is iron that nobody has touched for a long time. */
/** The metal round a thing of each quality: Worn, Blessed, Holy and Hallowed. Blessings use the first three, and gold belongs to none of them: it is for buttons and what is lit. */ export const FRAMES = ['iron', 'steel', 'violet', 'blood'];
export const METAL: Record<string, string[]> = {
  bare: ['#100e16', '#201e27', '#35333d', '#4c4b54', '#6c6d74'], iron: ['#1b1921', '#34323b', '#57575f', '#898c92', '#c9cdca'], steel: ['#141a30', '#2a3b68', '#4d6cac', '#86a6dd', '#d8e6f9'],
  gold: ['#2a160d', '#5c3512', '#9d6a22', '#d6a444', '#f8e2a0'], blood: ['#33100f', '#7f2a18', '#d25f28', '#ffab48', '#fff2c4'], bronze: ['#1f1412', '#432a1e', '#7a5030', '#b58550', '#ecd09a'], violet: ['#1c0e2c', '#45207a', '#7d3fc4', '#b87cf2', '#efdcff'],
};
/** How many screen pixels one drawn pixel takes. `page` is for menus full of things: a window that is both narrow and low shows them smaller, so they fit. */
export const zoomFor = (w: number, h: number, target: number, zoom = 0, page: boolean | 'panel' = false) => { let s = Math.max(1, Math.round(Math.min(h / target, w / (target * .92))) + zoom); /* a panel is two thirds of that, but its letters never go below two pixels */ if (page === 'panel') s = Math.min(s, Math.max(2, Math.round(s * 2 / 3))); while (page && s > 1 && w / s < 440 && h / s < 500) s--; return s; };
/** The room each menu asks for, in its own pixels. It stands in the middle of the window with the world round it, and takes the whole window only where that is smaller. Tuned for 1920 by 1080, where one of these pixels is two of the screen's. */
export const PANELS: Record<string, [number, number]> = { ready: [632, 338], arms: [560, 322], bag: [446, 270], tree: [500, 300], way: [624, 346], tome: [612, 344], loot: [630, 360], pause: [560, 340], over: [500, 340], options: [344, 316], relic: [500, 346] };
/** How many of the screen's pixels a finer pixel takes. The talents are small pictures with numbers on them: there it is a step larger. */ export const fineFor = (s: number, big = false) => Math.max(1, Math.round(s * (big ? .75 : .5)));
export interface Pane { x: number; y: number; w: number; h: number }
export const paneFor = (id: string, W: number, H: number, wide = PANELS[id]?.[0]): Pane | null => { const q = PANELS[id]; if (!q) return null; const w = Math.min(wide, W), h = Math.min(q[1], H); /* even, so that finer pixels line up as well */ return { x: (W - w >> 2) * 2, y: (H - h >> 2) * 2, w, h }; };
/** The same for the arcs of the Rapier and The Claymore. */
export const ARC = [1, 1.28, 1.62];
/** How long the light of a lunge is drawn, as a part of 142 units. */
export const LANCE = [1, 1.35];
/** How far the floor breaks under The Claymore, in units. */
export const CRATER = [52, 78, 116];
/** Burning Wheel and The Heavy Hand: the sizes they are drawn in, as how far they reach in the rules. */
export const WHEELS = [15, 20, 26], PALMS = [40, 54, 74, 100];
