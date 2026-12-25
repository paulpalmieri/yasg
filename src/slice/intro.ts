import { Road, CROSSINGS, type Basic } from '../sim/road.ts';
import { gaze, ENTRY, NAVE } from '../sim/camp.ts';
import type { Input } from '../sim/sim.ts';
import type { View, Queue } from './view';
import type { Hud } from './hud';
import { DEFAULT_ZOOM } from './zoom.ts';
import { prompt } from './lesson.ts';
import { cap } from './pads.ts';

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (a: number, b: number, t: number) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const INK = '#07060c', GOLD = '#eabd4f', IVORY = '#fff0ae';
const STILL: Input = { mx: 0, mz: 0, ax: 0, az: 0, atk: false, cast: false, dash: false, wrath: false };
const OPEN = 6.6;

// The opening, the walk and the arrival share one clock and one live world.
// Only the first and last few steps of the camera are scripted.
export class Intro {
  readonly road = new Road();
  readonly replay: boolean;
  private readonly calm: boolean;
  private time = 0;
  private fast = false;
  private arrival = 0;
  private focus = { x: 0, z: NAVE };
  private shaft?: View['lights'][number];
  private lesson: Basic = 'move';
  private since = 0;
  private done = 0;
  paused = false;
  get opening() { return this.time < (this.calm ? 2 : OPEN); }
  get arriving() { return this.arrival > 0; }
  get playing() { return !this.paused && !this.opening && !this.arriving; }
  get finished() { return this.arrival >= (this.calm ? 2.85 : 3.2); }
  constructor(replay: boolean, calm: boolean) { this.replay = replay; this.calm = calm; }
  skipShot() { this.fast = true; }
  /** Play has already framed the altar and pulled back to the aisle. */
  fromTitle() { this.time = OPEN; }

  // Establish the wide view, move in on the altar, then look down the aisle.
  private get reveal() { return this.calm ? 1 : ease(0, 3.95, this.time); }
  private get release() { return this.calm ? 1 : ease(4.05, OPEN, this.time); }
  private get settle() { return this.calm ? ease(0, 2.35, this.arrival) : ease(0, 2.45, this.arrival); }
  zoom(w: number, h: number) {
    if (!this.opening || this.calm) return DEFAULT_ZOOM;
    // Let the fade clear before moving. Finish the pullback before control passes to the player.
    const church = Math.max(DEFAULT_ZOOM, Math.min(1.4, h / 278, w / 240));
    return mix(DEFAULT_ZOOM, church, ease(.95, 3.8, this.time) * (1 - this.release));
  }

  camera(v: View) {
    const { R, mood } = v, { W, H } = R, sp = mood.look.sp;
    const end = gaze(this.road.p.x, this.road.p.z, W, H, sp);
    const pan = this.release, close = this.reveal;
    const x = mix(mix(-8 * (1 - close), this.focus.x, pan), end.x, this.settle);
    const y = mix(mix(NAVE * sp + mix(-100, -54, close), this.focus.z * sp + 14, pan), end.z * sp - 14, this.settle);
    v.look = { x, z: y / sp, hx: W >> 1, hy: H >> 1 };
    R.travel = [x - Math.round(x), y - Math.round(y)];
  }

  step(dt: number, input: Input | null, v: View) {
    if (this.paused) return;
    const S = this.road, p = S.p, opening = this.opening, n = S.cleared;
    this.time += dt * (opening && this.fast ? 12 : 1);
    v.aiming = this.playing && S.fighting && S.cleared === 2;
    // The light sweeps from the lancet window to the knight's shoulders.
    if (opening) {
      const t = this.reveal;
      if (!this.shaft) {
        this.shaft = { x: 7, z: NAVE, h: 76, r: 105, c: [.57, .81, 1.55], i: 0, L: 1, l: 0 };
        v.lights.push(this.shaft);
      }
      this.shaft.l = 0;
      this.shaft.z = NAVE - 65 + t * 70;
      this.shaft.h = 76 - t * 38;
      this.shaft.i = 1.9 * (1 - this.release);
    }
    const speed = v.pace(dt);
    if (!opening && !this.arriving && S.atGate) { this.arrival = .001; p.vx = p.vz = 0; }
    let i = opening ? STILL : input ?? STILL;
    if (this.arriving) {
      this.arrival += dt;
      // Walk the last few strides through the open gate and come to rest.
      i = { ...STILL, mx: -p.x / 24, mz: clamp((-17 - p.z) / 22) };
    }
    const count = Math.ceil(dt * 60);
    for (let k = 0; k < count; k++) {
      S.step(dt * speed / count, i);
      if (i.dash || i.cast) i = { ...i, dash: false, cast: false };
    }
    if (opening || this.arriving || p.z === NAVE && !p.moving) v.aim = [p.x, p.z + 60];
    if (!this.arriving) {
      const f = this.calm ? 1 : 1 - Math.exp(-dt * 13);
      this.focus.x = mix(this.focus.x, p.x * .72, f);
      this.focus.z = mix(this.focus.z, p.z, f);
    }
    if (S.cleared !== n) {
      const z = CROSSINGS[n].rail;
      v.light(0, z, 22, 126, [2.4, 1.5, .5], 1, .95);
      for (const x of [-28, 0, 28]) {
        v.add('puff', x, z);
        v.burst(x, z, 14, 7, ['#bd842a', GOLD, IVORY], 40, 100, .55);
      }
      this.done = .52;
    }
    this.done = Math.max(0, this.done - dt);
    if (this.done <= 0 && (this.lesson !== S.lesson || opening)) { this.lesson = S.lesson; this.since = 0; }
    else this.since += dt;
    if (S.camp) v.yard.tick(dt, S, this.arriving && p.z < -100 ? 'nave' : '');
    v.update(dt * speed, S);
    v.sound.update(dt, S, { live: false, card: false });
  }

  // Wrought iron slides below the paving. A small gilded point bobs over
  // the next stretch of road, always in world space so the hero can pass it.
  scenery(v: View, q: Queue) {
    const S = this.road, rail = v.a.chars.crypt_rail.idle.f[0][0];
    for (const { bar, open } of S.rails) {
      if (open >= 1) continue;
      const x = v.sx(0), y = v.sy(bar.z), depth = Math.round(v.a.frames[rail][3] * ease(0, 1, open));
      v.shad(rail, x, y, 1 - open);
      if (!depth) v.mass(rail, x, y);
      q.push([bar.z, () => v.sink(rail, x, y, depth, 0, 1, 1, 1, 4)]);
    }
    if (this.opening || this.arriving || S.fighting || this.done > 0) return;
    const ahead = S.p.z + Math.min(142, v.R.H * .41);
    const z = Math.min(ENTRY - 30, ahead, S.crossing?.start ?? Infinity);
    const x = v.sx(0), y = v.sy(z, 12 + (this.calm ? 0 : Math.sin(this.time * 4) * 2));
    q.push([z, () => {
      for (const s of [-1, 1]) for (let j = 0; j < 7; ++j) {
        v.rect(x + s * j - 1, y - j - 1, 3, 5, INK);
      }
      for (const s of [-1, 1]) for (let j = 0; j < 7; ++j) {
        v.rect(x + s * j, y - j, 1, 2, j < 4 ? IVORY : GOLD);
        v.rect(x + s * j, y - j + 2, 1, 1, '#986429');
      }
      v.rect(x, y - 10, 1, 8, GOLD); v.rect(x - 2, y - 8, 5, 1, IVORY);
    }]);
  }

  private line(H: Hud) {
    const S = this.road;
    if (this.lesson === 'move') return !S.crossing ? 'Enter the camp' : S.cleared ? 'Keep moving south' : 'Move down to camp';
    if (this.lesson === 'strike') return H.dev === 'mouse' ? 'Aim and hold to attack' : 'Hold to attack';
    const alive = S.en.some(e => e.dead < 0);
    if (this.lesson === 'dash') return alive ? 'Dash through the arrow' : 'Dash to open the way';
    if (!alive) return 'Cast Judgment to open the way';
    return H.dev === 'mouse' ? 'Right click to cast Judgment' : 'Cast Judgment on the group';
  }
  tell(H: Hud) {
    if (this.paused) return 'Paused. Resume or skip to camp.';
    if (this.opening) return 'The church. Press ' + H.say('ok') + ' to skip the opening shot.';
    if (this.arriving) return 'Camp.';
    const id = this.lesson;
    if (id === 'dash' && this.road.drawingBow) return 'Watch the archer.';
    if (id === 'cast' && H.dev === 'mouse') return 'Right click to cast Judgment.';
    const key = id === 'move' ? H.dev === 'pad' ? 'Left stick' : ['W', 'A', 'S', 'D'].map(cap).join(' ')
      : H.dev === 'keys' && id !== 'dash' ? id === 'strike' ? 'J' : 'K' : H.say(id);
    return key + '. ' + this.line(H) + '.';
  }

  // Place lettering cut in the same gilt face as the game's other headings.
  private caption(H: Hud, title: string, y: number, alpha: number) {
    if (alpha <= 0) return;
    const v = H.v, x = H.W >> 1, w = v.bigW(title);
    let at = x - Math.round(w / 2);
    const letters = (v.a as any).big;
    for (const ch of title) {
      const g = letters[ch];
      if (g) v.spr(g[0], at, y, 0, y, alpha, 3);
      at += g?.[1] ?? 6;
    }
    const len = Math.round(alpha * 35);
    for (const s of [-1, 1]) {
      const a = x + s * Math.round(w / 2 + 11);
      v.rect(s > 0 ? a : a - len, y + 9, len, 1, '#986429', alpha);
      v.rect(a - 1, y + 8, 3, 3, GOLD, alpha); v.rect(a, y + 7, 1, 5, IVORY, alpha);
    }
  }

  draw(H: Hud, down: (key: string) => boolean) {
    const { v, W, H: h } = H, cx = W >> 1;
    const bars = this.opening ? this.calm ? 0 : 1 - this.release : ease(0, .8, this.arrival) * (1 - ease(1.9, 3.2, this.arrival));
    const height = Math.round(h * .09 * bars);
    if (height && !this.calm) {
      v.rect(0, 0, W, height, INK); v.rect(0, h - height, W, height, INK);
    }
    if (this.paused) {
      H.dim(.74);
      const y = (h >> 1) - 48;
      H.head('PAUSED', y);
      H.button('continue', '{menu}Resume', cx - 74, y + 40, 148, 23);
      H.button('skipRoad', '{g}Skip to camp', cx - 74, y + 69, 148, 23);
    } else if (this.opening) {
      const a = this.calm ? 1 : ease(2.4, 3.2, this.time) * (1 - ease(4.2, 4.85, this.time));
      this.caption(H, 'CHURCH', h - Math.round(h * .045) - 9, a);
      const skip = '{ok}Skip', w = H.richW(skip) + 10;
      const hot = H.btn('skipShot', W - w - 5, 3, w, 22);
      H.rich(skip, W - 10, 11, hot ? IVORY : '#b0aa9c', 2);
    } else if (this.arriving) {
      const a = this.calm ? 1 : ease(.5, 1.1, this.arrival) * (1 - ease(2.1, 3, this.arrival));
      this.caption(H, 'CAMP', Math.round(h * .045) - 9, a);
    } else {
      const cy = h - 33;
      for (let n = 0; n < 16; n++) v.rect(0, h - 4 * (n + 1), W, 4, INK, .89 * (1 - ease(3, 16, n)));
      if (this.lesson === 'dash' && this.road.drawingBow) v.text('Watch the archer', cx, cy - 5, IVORY, 1);
      else prompt(H, down, this.lesson, this.line(H), this.since, cy, this.done > 0 ? .52 - this.done : undefined);
      const w = H.richW('{menu}Pause') + 10;
      const hot = H.btn('rest', W - w - 4, 4, w, 20);
      H.rich('{menu}Pause', W - 9, 11, hot ? IVORY : '#b0aa9c', 2);
    }
  }
}
