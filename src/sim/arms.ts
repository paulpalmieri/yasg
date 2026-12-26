// The three swords. Every run is fought with one of them, chosen at the gate or at the great sword in the camp. They are not items: everyone has all three from the start. How each one swings stands in sim.ts (`ATK`, `EVEN`, `LONG`).
export type ArmId = 'g_sword' | 'g_even' | 'g_hush';
export interface Arm { id: ArmId; name: string; /** Said of it in a few words. */ says: string; text: string; /** Speed, reach and weight, 1 to 5. */ speed: number; reach: number; weight: number }
export const ARMS: Arm[] = [
  { id: 'g_sword', name: 'Greatsword', says: 'Two cuts and a slam', text: 'Two wide cuts, then a slam that hits everyone in front of you.', speed: 3, reach: 3, weight: 3 },
  { id: 'g_even', name: 'Rapier', says: 'Fast cuts and a lunge', text: '40% faster, narrower cuts. Every third strike is a lunge through the crowd.', speed: 5, reach: 4, weight: 1 },
  { id: 'g_hush', name: 'Claymore', says: 'Hold, then a huge slam', text: 'Hold to charge, release to slam: up to twice as wide. Release when it flashes for 35% more damage.', speed: 1, reach: 5, weight: 5 },
];
export const ARM = new Map(ARMS.map(a => [a.id as string, a]));
export const armOf = (id: unknown): ArmId => (typeof id === 'string' && ARM.has(id) ? id as ArmId : 'g_sword');
/** What a class and a sword do together. One sword suits each class best. */
export interface Pair { name: string; text: string; best?: true }
/** The numbers the texts below say. */
export const DUET = {
  headsman: { g_sword: { hit: .25 }, g_even: { part: .5 }, g_hush: { far: 2, hit: .5 } },
  inquisitor: { g_sword: { every: 6 }, g_even: { fed: .5 }, g_hush: { reach: 14 } },
  gravecaller: { g_sword: { every: 3 }, g_even: { faster: .25 }, g_hush: { more: .5, last: 3 } },
  exorcist: { g_sword: { hit: .3 }, g_even: { more: 2 }, g_hush: { n: 8 } },
} as const;
export const PAIRS: Record<string, Record<ArmId, Pair>> = {
  headsman: {
    g_sword: { name: 'Clean Swing', text: 'A thrown blade deals 25% more damage.' },
    g_even: { name: 'Keep It Moving', text: 'Your first two strikes throw the blade too, half as far and half as hard.' },
    g_hush: { name: 'Home Run', text: 'A fully charged slam throws the blade twice as far for 50% more damage.', best: true },
  },
  inquisitor: {
    g_sword: { name: 'Fourth Hand', text: 'Every 6 seconds, your slam leaves a nail where it lands.' },
    g_even: { name: 'Speedy Trial', text: 'Your strikes refill Judgment 50% faster.', best: true },
    g_hush: { name: 'Hammer and Nail', text: 'A fully charged slam on a standing nail calls the hammer there.' },
  },
  gravecaller: {
    g_sword: { name: 'Wake Up', text: 'Every 3 seconds, your slam raises the nearest body as a soldier.', best: true },
    g_even: { name: 'Quick March', text: 'Your soldiers move and attack 25% faster.' },
    g_hush: { name: 'War Drum', text: 'After a fully charged slam, your soldiers deal 50% more damage for 3 seconds.' },
  },
  exorcist: {
    g_sword: { name: 'Heavy Throw', text: 'Bolts from your third strike deal 30% more damage.', best: true },
    g_even: { name: 'Handful of Silver', text: 'Your lunge throws two more bolts.' },
    g_hush: { name: 'Shatter Ring', text: 'A fully charged slam also throws eight bolts to all sides.' },
  },
};
export const bestArm = (way: string): ArmId => (Object.entries(PAIRS[way] ?? {}).find(([, p]) => p.best)?.[0] ?? 'g_sword') as ArmId;
