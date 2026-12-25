// The same knight waits at the church, learns to move in camp and starts a run.
import assert from 'node:assert/strict';
import { Grounds } from '../../src/sim/road.ts';
import { at, gaze, gone, spot, YARD } from '../../src/sim/camp.ts';
import { Sim, type Input } from '../../src/sim/sim.ts';
import { Intro } from '../../src/slice/intro.ts';
import { Lesson } from '../../src/slice/lesson.ts';
import { DEFAULT_ZOOM, Viewport } from '../../src/slice/zoom.ts';
import { board } from '../../src/slice/pads.ts';
import { Title } from '../../src/slice/title.ts';
import { Doors } from '../../src/slice/doors.ts';
import type { View } from '../../src/slice/view.ts';

const idle: Input = { mx: 0, mz: 0, ax: 0, az: 0, atk: false, cast: false, dash: false, wrath: false };
const dt = 1 / 60;
// The cut must be surrounded by opaque frames, even at the frame time cap.
for (const calm of [false, true]) for (const steps of [[dt], [1 / 30], [.05], [.012, .043, .021, .049]]) {
  let cuts = 0, impacts = 0, previous = 0, frames = 0;
  const doors = new Doors(calm, () => {
    assert.equal(previous, 1, 'fully shut before the cut');
    assert.equal(doors.closed, 1, 'fully shut on the cut');
    cuts++;
  });
  while (!doors.finished) {
    assert(frames < 90);
    if (doors.step(steps[frames++ % steps.length])) impacts++;
    const [closed] = doors.frame;
    assert(closed >= 0 && closed <= 1);
    assert(cuts ? closed <= previous : closed >= previous, 'no bounce exposing either world');
    previous = closed;
  }
  assert.equal(impacts, calm ? 0 : 1);
  assert.equal(cuts, 1);
  assert.deepEqual(doors.frame, [0, 0, 0, 0]);
}

// Both the ordinary and reduced-motion transitions end on the exact view
// that the camp will use, with the original simulation and no selected station.
for (const calm of [false, true]) {
  for (const [w, h] of [[480, 300], [641, 361], [870, 360], [480, 800], [1240, 360]]) {
    const title = new Title(calm), world = title.world;
    const view = new Viewport(), R = { view, W: 0, H: 0, travel: [0, 0] };
    const poses: boolean[] = [];
    const v = {
      R, mood: { look: { sp: .616 } }, lights: [], yard: { tick() {} }, update() {},
      knight: { restSword(resting: boolean) { poses.push(resting); } },
    } as unknown as View;
    title.enter(v);
    assert(!title.tick(30, v));
    assert(world instanceof Grounds && world.camp);
    assert.equal(world.t, 0);
    const { x, z } = world.p;
    assert.deepEqual([x,z], YARD.title.slice(0, 2));
    assert(!at(x,z) && !gone(x,z), 'nothing selected at the church');
    assert(spot('way').x < x && spot('gate').x > x, 'directions match the signs');
    title.play(v);
    assert.deepEqual(poses, [true, false]);
    assert.deepEqual(v.aim, [x, z + 60]);
    assert.equal(world.p.a, YARD.title[2]);
    let frames = 0, distance = Infinity;
    while (!title.tick(dt, v)) {
      assert(++frames < 90, 'control returns within 1.5 seconds');
      view.fit(w, h, title.zoom());
      R.W = view.w; R.H = view.h;
      title.camera(v);
      assert.equal(view.zoom, DEFAULT_ZOOM);
      if (frames === 1) {
        const heroX = view.hudX((R.W >> 1) + x - v.look!.x);
        assert(heroX >= w * .5 && heroX <= w * .6, 'the knight stays close to centre');
      }
      const eye = gaze(x, z, R.W, R.H, .616);
      const next = Math.hypot(v.look!.x - Math.round(eye.x), v.look!.z * .616 - Math.round(eye.z * .616) + 14);
      assert(next <= distance + .00001, 'pan never backs up');
      distance = next;
    }
    assert(distance < .2, 'no camera cut at handoff');
    assert.equal(v.look, null);
    assert.deepEqual(R.travel, [0, 0]);
    assert.equal(title.world, world);
    assert.deepEqual([world.p.x, world.p.z], [x, z]);
  }
}

// Only actual movement earns a lesson. Clicking through to a run immediately
// leaves all first-run prompts intact. Replaying the hints changes no save.
for (const action of ['walk', 'click', 'replay'] as const) {
  const camp = new Title(false).world;
  const intro = new Intro(action === 'replay');
  let known = '';
  const hints = new Lesson(s => known = s);
  board.pick = 'azerty';
  assert.match(intro.tell('keys'), /Z Q S D/);
  board.pick = 'qwerty';
  assert.match(intro.tell('mouse'), /W A S D/);
  assert.match(intro.tell('pad'), /left stick/);
  assert(!intro.step(60, camp.p));
  assert(!intro.finished && !intro.moved);
  if (action !== 'click') {
    let moves = 0;
    for (let i = 0; i < 60; i++) {
      camp.step(dt, { ...idle, mx: i < 24 ? 1 : 0 });
      if (intro.step(dt, camp.p)) {
        moves++;
        if (!intro.replay) hints.movedInCamp();
      }
    }
    assert.equal(moves, 1);
    assert.match(intro.tell('keys'), /class.*portal/);
    assert(!intro.finished);
    intro.step(6, camp.p);
    assert(intro.finished && !camp.en.length && camp.t === 0);
  }
  assert.equal(known, action === 'walk' ? 'move' : '');
  const run = new Sim(7);
  hints.begin(run);
  for (let i = 0; i < 60; i++) {
    hints.update(dt, run, idle);
    run.step(dt, idle);
  }
  assert.equal(run.t, 0);
  assert.equal(hints.cur, action === 'walk' ? 'strike' : 'move');
  const spoken = (dev: 'keys' | 'mouse' | 'pad') => hints.tell({ dev, make: 'xbox' } as any);
  if (action === 'walk') {
    assert.match(spoken('mouse'), /Left mouse button.*Aim/);
    assert.match(spoken('keys'), /^J[.]/);
    assert.match(spoken('pad'), /^X[.]/);
  } else assert.match(spoken('pad'), /Left stick/);
  hints.update(dt, run, { ...idle, mz: 1 });
  assert(run.hold > 0 && run.hold < 5 && run.p.need < Infinity, 'first fight waits for attack');
}

const returning = new Lesson(() => assert.fail('known controls saved twice'), 'move,strike,dash,cast');
const run = new Sim(7);
returning.begin(run);
returning.update(dt, run, { ...idle, mz: 1 });
assert.equal(returning.cur, null);
assert(run.hold > 1e8, 'older saves still skip learned controls');
console.log('Church handoff, first visit, replay, combat lessons and doors passed');
