import assert from 'node:assert/strict';
import { RunZoom, Viewport } from '../../src/slice/zoom.ts';
import { zoomFor } from '../../src/slice/sizes.ts';

const camera = new RunZoom();
const settle = () => { for (let i = 0; i < 30; i++) camera.tick(1 / 60, false); return camera.value; };
assert.equal(camera.value, .75);
camera.change(-1);
camera.tick(1 / 60, false);
assert(camera.value < .75 && camera.value > .5);
assert.equal(settle(), .5);
for (const stop of [.4, 1 / 3, 1 / 3]) {
  camera.change(-1);
  assert.equal(settle(), stop);
}
camera.wheel(-100, 0);
assert.equal(settle(), .4, 'reverse at the limit');
camera.change(1);
camera.change(1);
assert.equal(settle(), .75, 'three steps in from the widest view');
camera.change(1);
assert.equal(settle(), 1);
camera.change(0);
camera.tick(0, true);
assert.equal(camera.value, .75, 'reduced motion resets immediately');
camera.wheel(15, 20);
camera.wheel(25, 300);
assert.equal(settle(), .75, 'ignore stale trackpad travel');
camera.wheel(15, 310);
assert.equal(settle(), .5);
camera.wheel(-100, 320);
assert.equal(settle(), .75);
for (let i = 0; i < 10; i++) camera.change(1);
assert.equal(settle(), 2);

const view = new Viewport();
for (const [w, h] of [[480, 270], [960, 600], [1280, 720], [1441, 909], [3024, 1964], [5120, 1440]]) {
  const scale = zoomFor(w, h, 360), W = Math.ceil(w / scale), H = Math.ceil(h / scale);
  for (const zoom of [1, .993, .75, .5, .4, 1 / 3, 1.25, 1.5, 2]) {
    view.fit(W, H, zoom);
    assert.deepEqual([view.uiW, view.uiH], [W, H]);
    assert(view.w * view.zoom >= W - 1e-8 && view.h * view.zoom >= H - 1e-8);
    assert(view.w * view.h < 2410000);
    assert.equal(Math.abs(view.w - W) % 2, 0);
    assert.equal(Math.abs(view.h - H) % 2, 0);
    for (const t of [0, .13, .5, .92, 1]) {
      assert(Math.abs(view.hudX(view.worldX(W * t)) - W * t) < 1e-8);
      assert(Math.abs(view.hudY(view.worldY(H * t)) - H * t) < 1e-8);
    }
    if (zoom === 1 / 3 && w === 1280) assert.deepEqual([view.w, view.h], [1920, 1080]);
  }
}
console.log('Run zoom, wheel, reset, camera bounds and aiming passed');
