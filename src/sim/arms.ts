// The three swords. Every run is fought with one of them, chosen at the gate or at the great sword in the camp. They are not items: everyone has all three from the start. How each one swings stands in sim.ts (`ATK`, `EVEN`, `LONG`).
export type ArmId = 'g_sword' | 'g_even' | 'g_hush';
export interface Arm { id: ArmId; name: string; /** Said of it in a few words. */ says: string; text: string; /** Speed, reach and weight, 1 to 5. */ speed: number; reach: number; weight: number }
export const ARMS: Arm[] = [
  { id: 'g_sword', name: 'Greatsword', says: 'Two cuts and a slam', text: 'Two wide cuts\n3rd strike: slam in front of you', speed: 3, reach: 3, weight: 3 },
  { id: 'g_even', name: 'Rapier', says: 'Fast cuts and a lunge', text: '+40% attack speed\nNarrower cuts\n3rd strike: lunge through enemies', speed: 5, reach: 4, weight: 1 },
  { id: 'g_hush', name: 'Claymore', says: 'Hold, then a huge slam', text: 'Hold: charge\nRelease: slam, up to +100% size\nRelease on the flash: +35% damage', speed: 1, reach: 5, weight: 5 },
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
    g_sword: { name: 'Throw Damage', text: '+25% thrown blade damage' },
    g_even: { name: 'Quick Throws', text: '1st and 2nd strike: throw the blade, 50% range and damage' },
    g_hush: { name: 'Home Run', text: 'Charged slam: +100% throw range, +50% throw damage', best: true },
  },
  inquisitor: {
    g_sword: { name: 'Slam Nail', text: 'Every 6s: slam leaves a nail' },
    g_even: { name: 'Strike Recharge', text: '+50% Judgment recharge from strikes', best: true },
    g_hush: { name: 'Hammer and Nail', text: 'Charged slam on a nail: drop the hammer' },
  },
  gravecaller: {
    g_sword: { name: 'Rising Slam', text: 'Every 3s: slam raises the nearest body' },
    g_even: { name: 'Soldier Speed', text: '+25% soldier attack and movement speed' },
    g_hush: { name: 'War Drum', text: 'Charged slam: +50% soldier damage for 3s', best: true },
  },
  exorcist: {
    g_sword: { name: 'Heavy Throw', text: '3rd strike: +30% bolt damage', best: true },
    g_even: { name: 'Extra Bolts', text: 'Lunge: +2 bolts' },
    g_hush: { name: 'Bolt Ring', text: 'Charged slam: throw 8 bolts in a circle' },
  },
};
export const bestArm = (way: string): ArmId => (Object.entries(PAIRS[way] ?? {}).find(([, p]) => p.best)?.[0] ?? 'g_sword') as ArmId;
