import type { Sim } from '../sim/sim.ts';

// One complete left/right cycle in world pixels. These match the planted
// sections of WALK, STRIDE and CARRY in tools/bake/slice/hero.ts.
const travel = { walk: 32, run: 48, bear: 36 };
type Gait = keyof typeof travel;

export class Stride {
  pose: Gait | 'idle' | 'shift' = 'idle';
  phase = 0;
  private x = NaN;
  private z = NaN;
  private guard = 0;

  reset() {
    this.x = this.z = NaN;
    this.phase = this.guard = 0;
    this.pose = 'idle';
  }

  /** Return the side of a new contact, or zero. Follow actual displacement
   * so easing, speed bonuses, stick travel and blocked movement stay in sync. */
  advance(p: Sim['p'], dt: number) {
    if (dt <= 0) return 0;
    const distance = Math.hypot(p.x - this.x, p.z - this.z);
    this.x = p.x;
    this.z = p.z;
    const carry = p.act === 'raise';
    if (!carry && p.act !== 'move') {
      this.pose = 'idle';
      this.phase = this.guard = 0;
      return 0;
    }
    // A dash or recoil can still be carrying him as control returns.
    const delta = Math.min(Number.isFinite(distance) ? distance : p.speed*dt, dt*Math.min(p.speed, 180));
    const speed = delta/dt;
    const moving = speed >= 7 && (p.moving || (this.pose !== 'idle' && speed > 52));
    if (!moving) {
      this.guard = carry ? 0 : Math.max(0, this.guard - dt/.105);
      this.pose = this.guard > 0 ? 'shift' : 'idle';
      this.phase = this.guard;
      return 0;
    }
    // Sweep the blade down on the first few pixels. Reverse on a short tap.
    if (!carry && this.guard < 1) {
      this.guard = Math.min(1, this.guard + Math.max(delta/3.6, dt/.1));
      if (this.guard < 1) {
        this.pose = 'shift';
        this.phase = this.guard;
        return 0;
      }
    }
    this.guard = 1;
    const gait: Gait = carry ? 'bear' : speed >= (this.pose === 'run' ? 63 : 76) ? 'run' : 'walk';
    const old = this.pose === 'idle' || this.pose === 'shift' ? 0 : this.phase;
    const next = old + delta/travel[gait];
    this.pose = gait;
    this.phase = next % 1;
    // The heel lands on drawing zero. Load the sole just after that.
    const contact = Math.floor(next*2 - .25);
    return contact === Math.floor(old*2 - .25) ? 0 : contact % 2 ? -1 : 1;
  }
}
