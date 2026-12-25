// The title and camp share this peaceful version of the game's simulation.
import { Sim, type Site } from './sim.ts';
import { PLACES } from './places.ts';
import { NAVE } from './camp.ts';

export class Grounds extends Sim {
  // Open the side aisles between the piers so the knight can head straight
  // west to the saint or east to the portal. The church in a run is untouched.
  private readonly church = {
    s: { k: 'nave', x: 0, z: NAVE, m: 1 } as Site,
    parts: PLACES.nave.parts.filter(p => !p.id.startsWith('urns')).map(p => ({
      ...p, ...(p.id === 'nave_pier1' ? { id: 'nave_pier3', h: 44 } : {}),
      z: NAVE + (p.id.startsWith('nave_pier') ? p.z < 30 ? -34 : 121 : p.z),
      a: 0, at: -1, m: 1,
    })),
  };
  constructor() {
    super(11);
    this.camp = true;
    this.hold = 0;
  }
  override places(x: number, z: number, w: number, h = w) {
    const sites = super.places(x, z, w, h);
    if (Math.abs(x) <= w && Math.abs(z - NAVE) <= h) sites.push(this.church);
    return sites;
  }
}
