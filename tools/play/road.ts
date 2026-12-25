// Play through the road using the same inputs as the knight in a run.
import assert from 'node:assert/strict';
import { CROSSINGS, Road } from '../../src/sim/road.ts';
import { at, gone, ENTRY, NAVE } from '../../src/sim/camp.ts';
import { Sim, type Input } from '../../src/sim/sim.ts';
import { Intro } from '../../src/slice/intro.ts';
import { Lesson } from '../../src/slice/lesson.ts';
import { DEFAULT_ZOOM, Viewport } from '../../src/slice/zoom.ts';
import { Title } from '../../src/slice/title.ts';
import { Doors } from '../../src/slice/doors.ts';
import type { View } from '../../src/slice/view.ts';

const idle: Input = { mx: 0, mz: 0, ax: 0, az: 0, atk: false, cast: false, dash: false, wrath: false };
const dt = 1 / 60;
function walk(r: Road, seconds: number, input: Partial<Input> = {}) {
  for (let i = 0; i < seconds * 60; ++i) { r.step(dt, { ...idle, ...input }); r.ev.length = 0; }
}
const road = new Road();
walk(road, 90);
assert.equal(road.p.z, NAVE);
assert.equal(road.en.length + road.shrines.length + road.waves.length, 0);
for (const x of [-100, -39, 0, 39, 100]) {
  const r = new Road();
  r.p.x = x;
  walk(r, 8, { mz: 1, dash: true, cast: true });
  assert(r.p.z < CROSSINGS[0].rail && r.fighting, 'cannot dash around a closed gate');
  assert.equal(r.m.casts, 0);
  walk(r, 50);
  assert(r.state === 'play' && r.p.hp > 0, 'safe to wait for the controls');
}
// Wait for the bow, then meet the real projectile using the ordinary dash.
for (const run of [false, true]) {
  const r = new Road();
  r.cleared = 1;
  r.p.z = r.crossing.start - 50;
  let wind = false, shot = false, slow = false;
  for (let k = 0; k < 150 && !r.m.perfect; k++) {
    const arrow = r.shots[0];
    const dash = !!arrow && arrow.z - r.p.z < 65 && !r.practiced;
    r.step(dt, { ...idle, run, mz: 1, dash });
    wind ||= r.en.some(e => e.f.id === 'archer' && e.st === 'wind');
    shot ||= !!arrow;
    slow ||= r.slow > 0;
    assert(!r.en.some(e => e.f.id === 'brute'));
  }
  assert(wind && shot && slow && r.m.perfect === 1 && r.m.hits === 0);
}
for (const cleared of [1, 2]) {
  const r = new Road();
  r.quiet = true;
  r.cleared = cleared;
  r.p.z = r.crossing.start;
  walk(r, 1);
  if (cleared === 2) {
    walk(r, .4, { cast: true, az: NAVE });
    assert(r.m.casts > 0 && !r.practiced, 'a missed Judgment can be retried');
  }
  walk(r, 16, { atk: true, az: r.p.z + 160 });
  assert(r.fighting && !r.practiced && !r.en.some(e => e.dead < 0), 'the sword alone cannot open the next gate');
  walk(r, 2, { dash: true, cast: true });
  assert.equal(r.cleared, cleared + 1, 'can still finish the action after killing the last foe');
}
for (const x of [-55, 55]) {
  const r = new Road();
  r.cleared = 2;
  r.p.x = x;
  r.p.z = CROSSINGS[1].rail - 10;
  walk(r, 1, { mz: 1 });
  assert(r.p.z > CROSSINGS[1].rail, 'can slide past an open rail after a sideways dash');
}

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

// A long wait at the menu never advances the lesson. Follow the actual
// projection from the menu into the aisle or the church.
for (const returning of [false, true]) for (const calm of [false, true]) {
  for (const [w, h] of [[480, 300], [641, 361], [870, 360], [480, 800], [1240, 360]]) {
    const title = new Title(returning, calm), world = title.world;
    const view = new Viewport(), R = { view, W: 0, H: 0, travel: [0, 0] };
    const poses: boolean[] = [];
    const v = {
      R, mood: { look: { sp: .616 } }, lights: [], yard: { tick() {} }, update() {},
      knight: { restSword(resting: boolean) { poses.push(resting); } },
    } as unknown as View;
    title.enter(v);
    assert(!title.tick(30, v));
    assert.equal(world.t, 0);
    assert.equal(world.p.z, NAVE);
    assert.equal(world.camp, returning);
    title.play(v);
    assert.deepEqual(poses, [true, false]);
    let x = w, zoom = DEFAULT_ZOOM, frames = 0;
    while (!title.tick(dt, v)) {
      assert(++frames < 120, 'control returns within two seconds');
      view.fit(w, h, title.zoom());
      R.W = view.w; R.H = view.h;
      title.camera(v);
      const next = view.hudX((R.W >> 1) - v.look!.x);
      assert(next <= x + 1e-6 && view.zoom >= zoom, 'never reverse the pan or zoom');
      if (frames === 1) {
        assert.equal(view.zoom, DEFAULT_ZOOM, 'title uses the same scale as a run');
        assert(next >= w * .5 && next <= w * .6, 'the knight stays close to centre');
      }
      assert.equal(view.zoom, DEFAULT_ZOOM, 'pan to either destination at gameplay scale');
      x = next; zoom = view.zoom;
    }
    assert.equal(v.look, null);
    assert.deepEqual(R.travel, [0, 0]);
    assert.equal(zoom, DEFAULT_ZOOM);
    if (!returning) {
      assert.equal(title.intro!.road, world);
      title.intro!.fromTitle();
      assert(title.intro!.playing, 'only one opening shot');
    }
  }
}

for (const calm of [false, true]) {
  const intro = new Intro(false, calm), r = intro.road, p = r.p;
  const v = { lights: [], pace: () => 1, light() {}, burst() {}, add() {}, update() { r.ev.length = 0; },
    yard: { tick() {} }, sound: { update() {} } } as unknown as View;
  const zoom = () => intro.zoom();
  assert.equal(zoom(), DEFAULT_ZOOM, 'open at the run and camp zoom');
  intro.paused = true;
  intro.step(8, idle, v);
  assert.equal(zoom(), DEFAULT_ZOOM);
  intro.paused = false;
  let peak = DEFAULT_ZOOM;
  const seen = new Set<string>();
  for (let i = 0; i < 60 * 55 && !intro.finished; ++i) {
    if (intro.opening) assert.equal(p.z, NAVE);
    if (calm || !intro.opening) assert.equal(zoom(), DEFAULT_ZOOM, 'keep the default throughout play');
    peak = Math.max(peak, zoom());
    const dist = (e: { x: number; z: number }) => Math.hypot(e.x - p.x, e.z - p.z);
    const e = r.en.filter(a => a.dead < 0).sort((a, b) => dist(a) - dist(b))[0];
    const d = e ? dist(e) : Infinity;
    seen.add(r.lesson);
    intro.step(dt, { ...idle, mz: d > 45 ? 1 : 0, ax: e?.x ?? 0, az: e?.z ?? 0,
      atk: d < 60 && r.lesson === 'strike', dash: r.lesson === 'dash' && r.shots.some(s => Math.hypot(s.x - p.x, s.z - p.z) < 60),
      cast: r.lesson === 'cast' && d < 140 && e.st !== 'rise' }, v);
  }
  assert.equal(peak, DEFAULT_ZOOM, 'the church never changes zoom');
  assert.deepEqual([...seen], ['move', 'strike', 'dash', 'cast']);
  assert(intro.finished && r.rails.every(g => g.open === 1), 'reached camp through all three gates');
  assert(p.z > ENTRY && !gone(p.x, p.z) && !at(p.x, p.z), 'arrived inside camp with no station selected');
  assert.equal(zoom(), DEFAULT_ZOOM);
  assert.equal(p.kills, 9);
  assert.equal(r.state, 'play');
  assert.equal(r.hoard.length, 0);
}
let known = '';
const hints = new Lesson(s => known = s);
hints.finishRoad();
const run = new Sim(7);
hints.begin(run);
hints.update(dt, run, { ...idle, mz: 1 });
assert.equal(known, 'move,strike,dash,cast');
assert.equal(hints.cur, null);
assert(run.hold > 1e8 && run.p.need < Infinity, 'the first run has normal progression');
console.log('Church, gates, retries, camp arrival and first run passed');
