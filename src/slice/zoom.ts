// The run camera looks at the knight. The museum has its own pointer-centred lens.
const STOPS = [1 / 3, .4, .5, .75, 1, 1.25, 1.5, 2];
const HOME = 3; // Three steps in from the widest view.
export const DEFAULT_ZOOM = STOPS[HOME];
export class RunZoom {
  private at = HOME;
  private wheelTravel = 0;
  private lastWheel = -Infinity;
  value = DEFAULT_ZOOM;

  change(direction: number) {
    this.wheelTravel = 0;
    this.at = direction === 0 ? HOME : Math.max(0, Math.min(STOPS.length - 1, this.at + direction));
  }

  wheel(pixels: number, time: number) {
    // One notch per click. Accumulate small trackpad events, but never bank
    // motion against a limit or make the player undo it to reverse direction.
    if (time - this.lastWheel > 180 || pixels * this.wheelTravel < 0) this.wheelTravel = 0;
    this.lastWheel = time;
    this.wheelTravel += pixels;
    if (Math.abs(this.wheelTravel) >= 40) this.change(-Math.sign(this.wheelTravel));
  }

  tick(dt: number, reducedMotion: boolean) {
    const target = STOPS[this.at];
    this.value += (target - this.value) * (1 - Math.exp(-22 * dt));
    if (reducedMotion || Math.abs(target - this.value) < .001) this.value = target;
  }
}

/** World and interface grids share a centre. Keep the same parity so the
 * camera doesn't wobble half a pixel as the visible area grows. */
export class Viewport {
  uiW = 0; uiH = 0;
  w = 0; h = 0;
  zoom = 1;
  /** How much smaller the interface is drawn than in a fight. The world keeps its size on the screen, so its zoom is this much higher. */
  mag = 1;
  fit(width: number, height: number, zoom: number, mag = 1) {
    this.uiW = width; this.uiH = height; this.mag = mag; zoom *= mag;
    // Bound the deferred lighting pass even on very wide windows.
    this.zoom = Math.max(zoom, Math.min(1, Math.max(width / 2560, height / 1600, Math.sqrt(width * height / 2400000))));
    const span = (n: number) => n + 2 * Math.ceil((n / this.zoom - n) / 2);
    this.w = span(width); this.h = span(height);
  }
  worldX(x: number) { return this.w / 2 + (x - this.uiW / 2) / this.zoom; }
  worldY(y: number) { return this.h / 2 + (y - this.uiH / 2) / this.zoom; }
  hudX(x: number) { return this.uiW / 2 + (x - this.w / 2) * this.zoom; }
  hudY(y: number) { return this.uiH / 2 + (y - this.h / 2) * this.zoom; }
}
