// The road runs south from the ruined church to the actual camp gate.
// Everything uses camp coordinates. The camera can follow the knight through
// the gate without cutting to another map or changing the ground underfoot.
import { Sim, type Input, type Prop, type Site } from './sim.ts';
import { PLACES, type Part } from './places.ts';
import { CAMP, ENTRY, NAVE } from './camp.ts';
export const CROSSINGS = [
  { start: -1500, rail: -1230, lesson: 'strike' },
  { start: -1120, rail: -840, lesson: 'dash' },
  { start: -730, rail: -455, lesson: 'cast' },
] as const;
export type Basic = 'move' | typeof CROSSINGS[number]['lesson'];
const stone = (p: Part): Prop => ({ ...p, a: 0, at: -1, m: 1 });
const limit = (x: number, r: number) => Math.max(-r, Math.min(x, r));
const site = (k: string, x: number, z: number, parts: Part[] = []) => ({
  s: { k, x, z, m: 1 } as Site, parts: parts.map(p => stone({ ...p, x: p.x + x, z: p.z + z })),
});

export class Grounds extends Sim {
  private readonly paving = [site('nave', 0, NAVE, PLACES.nave.parts)];
  private readonly stones: Prop[] = [];
  constructor() {
    super(11);
    this.camp = true;
    this.hold = 0;
    const put = (id: string, x: number, z: number, r: number, h = 0, w = 0) =>
      this.stones.push(stone({ id, x, z, r, h, w }));
    // The old enclosure beyond the altar. Everything is behind the north
    // limit of the walk, so the two approaches to the church stay clear.
    for (const sign of [-1, 1]) {
      put('crypt_rail', sign * 114, NAVE - 114, 5, 26, 33);
      put(sign < 0 ? 'nave_pier3' : 'nave_pier1', sign * 79, NAVE - 112, 10, sign < 0 ? 44 : 62);
      put(sign < 0 ? 'nave_pier1' : 'nave_pier2', sign * 150, NAVE - 109, 10, sign < 0 ? 62 : 30);
    }
    put('pillar', -193, NAVE - 159, 11, 40);
    put('tree', -100, NAVE - 214, 8, 70);
    put('cross', -76, NAVE - 166, 7, 14);
    put('tomb1', -43, NAVE - 192, 7, 14);
    put('oak', 186, NAVE - 176, 18, 130);
    put('oak_graves', 221, NAVE - 116, 7, 16, 15);
    put('tomb2', 106, NAVE - 166, 7, 14);
    // A broken aisle, three small enclosures, then the lanterns outside camp.
    // Keep a clear centre line even after a dash through a crowd.
    for (const sign of [-1, 1]) {
      put('tree', sign * 168, NAVE - 64, 8, 70);
      put('oak_graves', sign * 132, NAVE + 52, 7, 16, 15);
      put('brazier', sign * 74, NAVE + 121, 8);
      for (const [i, { start, rail }] of CROSSINGS.entries()) {
        put('crypt_rail', sign * 76, rail, 5, 26, 33);
        put('crypt_rail', sign * 151, rail, 5, 26, 33);
        put('brazier', sign * 43, rail + 8, 8);
        put('pillar', sign * 119, rail + 4, 11, 40);
        if (i < 2) put('nave_pier' + (sign < 0 ? 2 : 4), sign * 81, rail + 68, 10, 28);
        put('tomb1', sign * 114, start + 65, 7, 14);
        put('tomb2', sign * 121, start + 112, 7, 14);
        put('cross', sign * 129, start + 166, 8, 14);
        put('urns' + (sign < 0 ? 1 : 2), sign * 88, start + 205, 7, 0, 7);
        put(i === 1 ? 'saint_hand' : 'tree', sign * (i === 1 ? 155 : 181), start + 113, 12, 70);
      }
    }
    put('crypt', -186, -1450, 12, 110, 28);
    put('saint_head', 174, -928, 19, 44, 8);
    put('oak', 184, -548, 18, 130);
    for (const { rail } of CROSSINGS) {
      // Empty crypt sites mark the three stone thresholds.
      this.paving.push(site('crypt', 0, rail));
    }
  }

  // Keep the ordinary graveyard in the distance.
  override propAt(i: number, j: number) {
    const p = super.propAt(i, j);
    // The view can cache a distant cell before the yard comes into view.
    if (p && (Math.hypot(p.x, p.z) < CAMP.R || p.z < -400 && Math.abs(p.x) < 245)) return null;
    return p;
  }
  override places(x: number, z: number, w: number, h = w) {
    const sites = this.paving.filter(q => Math.abs(q.s.x - x) <= w && Math.abs(q.s.z - z) <= h);
    if (this.camp) sites.push(...super.places(x, z, w, h));
    return sites;
  }
  override props(x: number, z: number, w: number, h = w) {
    const props = super.props(x, z, w, h);
    for (const p of this.stones) if (Math.abs(p.x - x) <= w + 40 + (p.w ?? 0) && Math.abs(p.z - z) <= h + 40) props.push(p);
    return props;
  }
}

export class Road extends Grounds {
  readonly rails = CROSSINGS.map(({ rail }) => ({
    bar: stone({ id: 'camp_bar', x: 0, z: rail, r: 5, w: 36, h: 26 }), open: 0,
  }));
  cleared = 0;
  fighting = false;
  practiced = false;
  private before = 0;
  private warned = false;
  get crossing() { return CROSSINGS[this.cleared]; }
  get drawingBow() {
    return this.fighting && this.crossing.lesson === 'dash' && !this.warned && !this.shots.length
      && this.en.some(e => e.dead < 0 && e.f.id === 'archer');
  }
  get lesson(): Basic {
    if (!this.fighting) return 'move';
    return this.practiced ? 'strike' : this.crossing.lesson;
  }
  get atGate() { return this.cleared === CROSSINGS.length && this.p.z >= ENTRY - 64 && Math.abs(this.p.x) <= 22; }
  constructor() {
    super();
    this.p.z = NAVE;
    this.p.a = 0;
    this.p.need = Infinity; // No cards or loot on the walk in.
    this.hold = 15.5; // Keep the opening difficulty even if someone stops to read.
    this.camp = false;
  }

  override props(x: number, z: number, w: number, h = w) {
    const props = super.props(x, z, w, h);
    for (const { bar } of this.rails) if (Math.abs(bar.z - z) < h + 40) props.push(bar);
    return props;
  }
  protected override night() { /* Only the enemies placed below. */ }

  private encounter() {
    const { start, lesson } = this.crossing;
    this.fighting = true;
    this.practiced = this.warned = false;
    this.before = lesson === 'strike' ? this.m.strikes : this.m.dashes;
    const raise = (id: string, x: number, dz: number, health: number, delay = 0) => {
      const e = this.spawn(id, '', true, [x, start + dz]);
      e.hp = e.max = health;
      e.T = .58 + delay;
      e.a = Math.atan2(this.p.x - e.x, this.p.z - e.z);
      return e;
    };
    if (lesson === 'strike') {
      raise('skel', -13, 114, 20);
      raise('skel', 22, 151, 20, .28);
    } else if (lesson === 'dash') {
      this.p.dashes = this.maxDash;
      const archer = raise('archer', 0, 222, 22);
      // A sentry stands its ground. Use the normal bow, aim line and arrow.
      archer.spd = archer.cd = 0;
      archer.T = .23;
      archer.f = { ...archer.f, range: 300, wind: .66 };
    } else {
      this.p.casts = 1;
      for (const [i, x] of [-26, -9, 9, 26].entries()) raise('skel', x, i % 2 ? 146 : 128, 24, .06 * i);
      raise('skel', -57, 193, 18, .72);
      raise('skel', 55, 190, 18, .94);
    }
  }

  override step(dt: number, input: Input) {
    const { p, crossing: next } = this;
    if (next && !this.fighting && p.z >= next.start) this.encounter();
    // Stretch the first arrow's flight, leaving the knight at full speed.
    if (this.lesson === 'dash' && !this.warned && this.shots.some(s => Math.hypot(s.x - p.x, s.z - p.z) < 136)) {
      this.slow = 1.15;
      this.warned = true;
    }
    const action = { ...input, cast: input.cast && this.cleared >= 2, wrath: false };
    // A dodge can leave the knight directly against the side of a rail.
    // Slide along it when holding straight down. Steering always takes priority.
    if (!this.fighting && input.mz > .1 && !input.mx && !input.dash && Math.abs(p.x) > 18) {
      const gap = (CROSSINGS[this.cleared - 1]?.rail ?? -Infinity) - p.z;
      const distance = gap >= 0 ? gap : ENTRY - p.z;
      if (distance > 0 && distance < 110) {
        action.mx = -input.mz * limit(p.x / Math.max(20, distance - 25), 1);
      }
    }
    super.step(dt, action);
    if (p.hp <= 32) this.heal(p.max); // Let a new player practise indefinitely.
    if (this.fighting) {
      const clear = !this.en.some(e => e.dead < 0);
      if (next.lesson === 'strike') this.practiced = this.m.strikes > this.before;
      if (next.lesson === 'dash') this.practiced = this.m.dashes > this.before;
      if (next.lesson === 'cast' && !this.practiced) {
        // A miss gets a quick retry. Even if the sword killed everyone
        // first, casting into the empty yard can still open the rail.
        this.practiced = this.m.by.cast > 0 || (clear && p.act === 'cast' && p.hit);
        if (!this.practiced && !p.casts) p.castT += dt * 2;
      }
      if (this.practiced && clear) { this.cleared++; this.fighting = false; }
    }
    for (let i = 0; i < this.cleared; i++) {
      const rail = this.rails[i];
      rail.open = Math.min(1, rail.open + dt * 2);
      if (rail.open > .65) rail.bar.r = -100;
    }
    p.x = limit(p.x, 101);
    p.z = Math.max(NAVE - 44, p.z);
    this.camp = p.z > -615;
  }
}
