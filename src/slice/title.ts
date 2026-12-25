import { gaze, NAVE } from '../sim/camp.ts';
import { Grounds } from '../sim/road.ts';
import type { Hud } from './hud';
import { Intro } from './intro.ts';
import type { Queue, View } from './view';
import { DEFAULT_ZOOM, Viewport } from './zoom.ts';

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
function ease(a: number, b: number, t: number) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

const INK = '#07060e';
const ROWS = [['begin', 'PLAY'], ['options', 'OPTIONS']] as const;
// Four bands across the small outlined capitals, from rim light to shadow.
const GOLD = [
  [1, .98, .83], [1, .89, .58], [.98, .73, .32], [.84, .52, .21],
];
const SILVER = [
  [.91, .90, .90], [.82, .81, .84], [.72, .71, .76], [.58, .57, .64],
];
const BLADE = [
  '     g',
  '      G',
  ' g   gGWWWWWWWWW',
  'gGrgrGHoOOOOOOOOOw',
  ' g   gGsssssssss',
  '      G',
  '     g',
];
const METAL: Record<string, string> = {
  g: '#945629', G: '#f1b34f', H: '#fff2b0', r: '#ae3222', W: '#fff8db',
  O: '#d8dcef', s: '#727894', o: '#9fa9c6', w: '#fffef3',
};

// The world under the title is already the one the player will control.
// Only the view clock runs here. Waiting never starts the first encounter.
export class Title {
  readonly intro: Intro | null;
  readonly world: Grounds;
  readonly calm: boolean;
  leaving = false;
  private readonly destination = new Viewport();
  private time = 0;
  private quick = false;
  private readonly window = { x: -7, z: NAVE - 56, h: 78, r: 113, c: [.43, .64, 1.6] as [number, number, number], i: 1, l: 0, L: 1 };
  private readonly moon = { x: 28, z: NAVE - 148, h: 140, r: 306, c: [.43, .56, 1.05] as [number, number, number], i: .58, l: 0, L: 1 };

  constructor(returning: boolean, calm: boolean) {
    this.calm = calm;
    this.intro = returning ? null : new Intro(false, calm);
    this.world = this.intro?.road ?? new Grounds();
    this.world.p.z = NAVE;
    this.world.p.a = -Math.PI / 8;
  }

  enter(v: View) {
    v.aim = [-25, NAVE + 60];
    v.knight.restSword(true);
    v.lights.push(this.window, this.moon);
    if (this.world.camp) v.yard.tick(0, this.world, '');
  }
  play(v: View) {
    this.leaving = true;
    v.aim = [0, NAVE + 60];
    v.knight.restSword(false);
  }
  skip() { this.quick = true; }
  private get duration() { return this.calm ? .32 : this.intro ? 1.1 : 1.35; }
  private get move() { return this.calm ? Number(this.time >= .5) : ease(.03, 1, this.time); }

  tick(dt: number, v: View) {
    if (this.leaving) this.time = Math.min(1, this.time + dt * (this.quick ? 7 : 1) / this.duration);
    const k = this.move;
    v.update(dt, this.world);
    this.moon.l = 0;
    this.moon.i = .58 * (1 - k);
    const light = this.window;
    light.l = 0;
    light.z = NAVE - 56 + 62 * k;
    light.h = 78 - 40 * k;
    light.i = (this.world.camp ? .56 : 1.45) * (1 - k) + 1.2 * Math.sin(Math.PI * k);
    if (this.time < 1) return false;
    light.l = light.L;
    this.moon.l = this.moon.L;
    v.look = null;
    v.R.travel = [0, 0];
    return true;
  }

  zoom(w: number, h: number) {
    // Start at the run's scale. Only the records view needs a closer lens.
    this.destination.fit(w, h, this.intro ? DEFAULT_ZOOM : DEFAULT_ZOOM + .4);
    return DEFAULT_ZOOM * (this.destination.zoom / DEFAULT_ZOOM) ** this.move;
  }

  camera(v: View) {
    const { R } = v, { W, H, view } = R, sp = v.mood.look.sp;
    // Interpolate the position of the knight on screen. Using the changing
    // world width for gaze() would pan too far, then double back at the end.
    const end = this.destination, k = this.move;
    const altar = gaze(0, NAVE, end.w, end.h, sp);
    const dx = this.intro ? 0 : Math.round(altar.x);
    const foot = Math.round(NAVE * sp);
    const dy = (this.intro ? NAVE * sp + 14 : Math.round(altar.z * sp) - 14) - foot;
    // A small offset balances the menu. Cap it in world pixels so the
    // knight and the altar stay near the centre even on ultrawide screens.
    const right = Math.round(Math.min(56, view.uiW * .09 / DEFAULT_ZOOM) * ease(.6, 1.12, view.uiW / view.uiH));
    const down = Math.round(Math.min(56, view.uiH * .09 / DEFAULT_ZOOM));
    const x = mix(-right * DEFAULT_ZOOM, dx * end.zoom, k) / view.zoom;
    const y = foot + mix(-down * DEFAULT_ZOOM, dy * end.zoom, k) / view.zoom;
    v.look = { x, z: y / sp, hx: W >> 1, hy: H >> 1 };
    R.travel = [x - Math.round(x), y - Math.round(y)];
  }

  // Stray shafts through the broken panes, behind the altar and the knight.
  scenery(v: View, q: Queue) {
    this.intro?.scenery(v, q);
    const strength = 1 - this.move;
    if (!strength) return;
    const x = v.sx(0), y = v.sy(NAVE, 106);
    const t = this.calm ? 0 : v.t;
    q.push([NAVE - 35, () => {
      for (let j = 0; j < 108; ++j) {
        const a = strength * ease(0, 18, j) * (1 - ease(30, 108, j));
        const l = x + Math.floor(j * .255);
        v.rect(l - 20, y + j, 16, 1, '#8a90ff', a * .10);
        v.rect(l - 14, y + j, 5, 1, '#ffd881', a * .12);
        v.rect(l + 4, y + j, 12, 1, '#9abaff', a * .14);
        v.rect(l + 8, y + j, 3, 1, '#dce4ff', a * .13);
      }
      for (let i = 0; i < 21; i++) {
        const f = (i * .618 + t * (.065 + .01 * (i % 5))) % 1;
        const j = 95 - 77 * f, dx = (i % 2 ? 10 : -12) + Math.sin(i * 77 + t * .6) * 7;
        v.rect(x + dx + j * .255, y + j, 1, 1, i % 2 ? '#c1d9ff' : '#ffe4a8', strength * .68 * Math.sin(Math.PI * f));
      }
    }]);
  }

  static selection(H: Hud) {
    return H.sel >= 0 ? H.sel : H.hot === 'options' ? 1 : 0;
  }

  // The reticle covers a whole letter here. Keep the point at the hit pixel.
  pointer(v: View, x: number, y: number, hot: boolean) {
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < 10; j++) {
        const w = j < 7 ? j + 1 : 10 - j;
        if (!pass) v.rect(x - 1, y + j - 1, w + 2, 3, INK);
        else {
          v.rect(x, y + j, w, 1, hot ? '#d9a648' : '#94929b');
          v.rect(x, y + j, Math.ceil(w / 2), 1, hot ? '#fff0ae' : '#eee5ce');
        }
      }
    }
  }

  draw(H: Hud) {
    const { v, W, H: h } = H, t = this.time;
    const shade = 1 - ease(.02, .61, t);
    const fade = 1 - ease(.015, .24, t);
    if (shade > 0) {
      for (let x = 0; x < W * .54; x += 3) {
        v.rect(x, 0, 3, h, INK, .82 * shade * (1 - ease(.14, .54, x / W)));
        v.rect(W - x - 3, 0, 3, h, INK, .56 * shade * (1 - ease(0, .30, x / W)));
      }
      for (let y = 0; y < h * .25; y += 3) {
        const edge = shade * (1 - ease(0, .25, y / h));
        v.rect(0, y, W, 3, INK, .48 * edge);
        v.rect(0, h - y - 3, W, 3, INK, .36 * edge);
      }
    }
    if (this.calm && this.leaving) v.rect(0, 0, W, h, INK, ease(0, .48, t) * (1 - ease(.52, 1, t)));
    if (!fade) return;

    const frame = v.a.frames[H.fx('logo')];
    const w = Math.round(Math.min(W * mix(.52, .275, ease(.58, .98, W / h)), h * .59, frame[2]));
    const height = Math.round(w * frame[3] / frame[2]);
    const gap = Math.max(24, Math.min(29, Math.round(h * .08)));
    const top = Math.round(h * .12);
    const left = Math.round(W * .05 - (this.calm ? 0 : 8 * (1 - fade)));
    // Ivory on the upper edge, shaded bronze on the underside. Sample
    // each row directly from the original gilt lettering at this size.
    for (let j = 0; j < height; j++) {
      const f = (j + .5) / height, src = Math.floor(f * frame[3]);
      const light = 1 - ease(.02, .55, f), low = ease(.58, .92, f);
      v.R.push(left, top + j, w, 1, frame[0], frame[1] + src,
        1.06 + .16 * light - .12 * low, 1.02 + .26 * light - .16 * low, 1 + .99 * light,
        fade, 6, 0, 0, 0, 0, 0, frame[2], 1);
    }

    const selected = this.leaving ? 0 : Title.selection(H);
    const text = left + 25, first = top + height + gap;
    ROWS.forEach(([id, label], i) => {
      const y = first + i * gap, active = selected === i;
      const a = fade * (active ? 1 : .92);
      if (!this.leaving) H.btn(id, left - 5, y - (gap >> 1), 116, gap);
      if (active) {
        const x = left + (this.calm ? 0 : Math.round(5 * (1 - fade) + 1.4 * Math.sin(v.t * 2.7)));
        BLADE.forEach((row, j) => {
          for (let n = 0; n < row.length; ++n) if (row[n] !== ' ')
            v.rect(x + n, y + j - 3, 1, 1, METAL[row[n]], fade);
        });
      }
      let at = text;
      const shine = H.hot === id ? 1.16 : 1;
      for (const ch of label) {
        const [, index, advance] = (v.a as any).name[ch];
        const [sx, sy, width, height, ox] = v.a.frames[index];
        (active ? GOLD : SILVER).forEach(([r, g, b], band) => {
          const start = Math.round(band * height / 4), end = Math.round((band + 1) * height / 4);
          v.R.push(at - ox, y - (height >> 1) + start, width, end - start, sx, sy + start,
            r * shine, g * shine, b * shine, a, 3);
        });
        at += advance + 2;
      }
      if (!this.leaving && H.dev === 'pad' && active) H.rich('{ok}', at + 7, y - 3, '#fff0ae');
    });
  }
}
