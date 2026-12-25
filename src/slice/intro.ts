import { YARD, spot, type Spot } from '../sim/camp.ts';
import { prompt } from './lesson.ts';
import { cap, type Dev } from './pads.ts';
import type { Hud } from './hud';

type Position = { x: number; z: number };
const LIFE = 5.5;
const left = spot('way'), right = spot('gate');
const gap = (p: Position, s: Spot) => Math.hypot(p.x - s.x, p.z - s.z) - s.r;

// A hint inside the playable camp. It never owns the knight, the camera or
// input. A click can open a station or start a run even before the first step.
export class Intro {
  readonly replay: boolean;
  private since = 0;
  moved = false;
  constructor(replay = false) { this.replay = replay; }

  step(dt: number, p: Position) {
    this.since += dt;
    if (this.moved || Math.hypot(p.x - YARD.title[0], p.z - YARD.title[1]) < 22) return false;
    this.moved = true;
    this.since = 0;
    return true;
  }
  get finished() { return this.moved && this.since >= LIFE; }

  tell(dev: Dev) {
    if (this.moved) return 'Choose a class to the left, or enter the portal to the right to start a run.';
    return dev === 'pad' ? 'Move with the left stick.' : 'Move with ' + ['W', 'A', 'S', 'D'].map(cap).join(' ') + '.';
  }

  draw(H: Hud, held: (key: string) => boolean, p: Position) {
    const { v } = H, cy = H.H - 30;
    if (!this.moved || this.since < .52) {
      prompt(H, held, 'move', 'Move', this.since, cy, this.moved ? this.since : undefined);
      return;
    }
    // Fade as the station's own prompt takes over, or after a short read.
    const fade = Math.min(1, (this.since - .52) / .2, (LIFE - this.since) / .3,
      gap(p, left) / 26, gap(p, right) / 26, (p.x - left.x) / 24, (right.x - p.x) / 24);
    if (fade <= 0) return;
    const alpha = fade * fade * (3 - 2 * fade);
    const choose = 'Choose a class', enter = 'Enter the portal';
    const w = v.textW(choose), a = v.textW(enter);
    const cx = Math.round((H.W + w - a) / 2);
    const y = cy - 4;
    v.text(choose, cx - 14, y, '#fff0ae', 2, true, alpha);
    v.text('or', cx, y, '#baae93', 1, true, alpha);
    v.text(enter, cx + 14, y, '#fff0ae', 0, true, alpha);
    // Small gilt arrowheads, cut at the same scale as the key lettering.
    for (const sign of [-1, 1]) {
      const tip = cx + sign * (26 + (sign < 0 ? w : a));
      for (let j = -3; j <= 3; j++) {
        const X = tip - sign * Math.abs(j);
        v.rect(X - 1, y + 2 + j, 3, 3, '#07060c', alpha);
      }
      for (let j = -3; j <= 3; j++)
        v.rect(tip - sign * Math.abs(j), y + 3 + j, 1, 1, j > 0 ? '#eabd4f' : '#fff0ae', alpha);
    }
  }
}
