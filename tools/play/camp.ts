// Both ways to the church stay open. Only the eastern gate leads into a run.
import { away, Sim, type Input } from '../../src/sim/sim.ts';
import { at, CAMP, confine, ENTRY, gaze, gone, NAVE, spot, SPOTS, YARD } from '../../src/sim/camp.ts';
import { CROSSINGS, Grounds, Road } from '../../src/sim/road.ts';
import { TYPES } from '../../src/slice/pads.ts';
import { courtyard } from '../bake/slice/courtyard.ts';
import { churchyard } from '../bake/slice/churchyard.ts';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const art = JSON.parse(readFileSync(new URL('../../public/art/S.json', import.meta.url), 'utf8')).chars;
// Rerendering a seed must leave the same stonework under the same props.
const field = churchyard(), claimed = new Uint8Array(field.w * field.h);
assert.deepEqual(field, churchyard(), 'the ground changed on return');
for (const [name, variants] of Object.entries(field.tiles)) {
  const patterns: Uint8Array[] = [];
  for (const {x, y, w, h} of variants) {
    assert(x >= 0 && y >= 0 && x + w <= field.w && y + h <= field.h, name);
    let opaque = 0;
    const shape = new Uint8Array(w*h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const pos = (j+y)*field.w + x+i, a = pos*4+3;
      if (claimed[pos]++) assert.fail(name + ' overlaps another tile');
      if (field.colour[a] !== field.normals[a]) assert.fail(name + ' has misaligned lighting');
      if (field.colour[a]) { opaque++; shape[j*w+i] = 1; }
    }
    assert(opaque && opaque < w*h, name + ' needs both stone and exposed ground');
    for (const other of patterns) assert.notDeepEqual(other, shape, name + ' repeats the same outline');
    patterns.push(shape);
  }
}
// Paving stays registered to the stations as the layout changes. It is
// transparent between them, with a matching normal for every lit pixel.
const patch = courtyard();
const { w, h, ox, oy, colour, normals } = patch;
const pixel = (x: number, y: number) => 4 * (x + ox + (y + oy) * w);
assert.deepEqual(patch, courtyard(), 'camp art must not change on re-entry');
for (let i = 3; i < colour.length; i += 4) {
  if (colour[i] !== normals[i]) assert.fail('misaligned lighting at ' + i);
}
assert.equal(colour[pixel(0, 0) + 3], 0, 'keep the central roundel clear');
for (const id of ['bag', 'tier', 'tome', 'nave', 'gate'] as const) {
  const { x, z } = spot(id);
  assert.equal(colour[pixel(x, Math.round(z * .616)) + 3], 255, id + ' is missing its foundation');
}
for (const edge of [0, h - 1]) assert(!colour.subarray(4 * w * edge, 4 * w * (edge + 1)).some(Boolean));
for (let y = 0; y < h; y++) assert(!(colour[y * w * 4 + 3] || colour[(y+1) * w * 4 - 1]));
for (const o of CAMP.parts) if (!o.id.startsWith('camp_')) assert(art[o.id]?.idle, o.id + ' missing');
for (const [c, a] of [['gate', 'open'], ['coffer', 'open'], ['altar', 'lit'], ['altar', 'bare'], ['taper', 'idle']]) assert(art[c]?.[a]);
const idle: Input = { mx: 0, mz: 0, ax: 0, az: 99, atk: false, dash: false, cast: false, wrath: false };
function yard(from: 'title' | 'run') {
  const s = new Grounds(), [x, z, a] = YARD[from];
  Object.assign(s.p, { x, z, a });
  return s;
}
function step(s: Grounds, i: Partial<Input>) {
  s.step(1 / 60, { ...idle, ...i });
  confine(s.p);
}
for (const from of ['title', 'run'] as const) {
  const s = yard(from);
  assert(!at(s.p.x, s.p.z) && !gone(s.p.x, s.p.z));
  assert(s.props(s.p.x, s.p.z, 60).every(o => away(o, s.p.x, s.p.z) > o.r + 4));
  for (const q of SPOTS) {
    const t = yard(from), p = t.p;
    for (let k = 0; k < 60 * 7 && at(p.x, p.z)?.id !== q.id; k++) {
      const a = Math.atan2(q.x - p.x, q.z - p.z);
      step(t, { mx: Math.sin(a), mz: Math.cos(a) });
      assert(!gone(p.x, p.z), 'station route unexpectedly started a run');
    }
    assert.equal(at(p.x, p.z)?.id, q.id, from + ' to ' + q.id);
  }
}
const s = yard('title');
const opening = new Road();
const route = (world: Grounds, z: number) => world.places(0, z, 40).filter(({s}) => s.k !== 'camp');
for (const z of [NAVE, ...CROSSINGS.map(c => c.rail)]) {
  const tiles = route(s, z);
  assert.equal(tiles[0]?.s.k, z === NAVE ? 'nave' : 'crypt');
  assert.deepEqual(route(opening, z), tiles);
}
assert(!s.places(0, 0, 355).some(({ s }) => s.k === 'crypt'), 'no square crypt paving inside camp');
for (let i = 0; i < 60 * 90; i++) step(s, {});
assert(s.t === 0 && !s.en.length && !s.shrines.length && !s.haunts.list.length && s.state === 'play' && s.p.hp === s.p.max);
for (let i = 0; i < 60 * 19; i++) {
  step(s, { mz: -1 });
  assert(!gone(s.p.x, s.p.z));
}
assert(Math.abs(s.p.z - NAVE) < 32);
assert(s.props(0, NAVE, 150).some(p => p.id === 'nave_altar'));
for (let i = 0; i < 60 * 19 && s.p.z < 0; i++) step(s, { mz: 1 });
assert(s.p.z >= 0 && s.t === 0 && !s.en.length);
const east = yard('run');
for (let i = 0; i < 90 && !gone(east.p.x, east.p.z); i++) step(east, { mz: -1 });
assert(gone(east.p.x, east.p.z));
assert(!gone(0, ENTRY) && gone(spot('gate').x, ENTRY));
for (const a of SPOTS) for (const b of SPOTS) if (a !== b) {
  assert(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r);
  assert(Math.abs(a.x - b.x) > (a.w + b.w) / 2 || Math.abs((a.z - b.z) * .616) > Math.min(a.h, b.h) * .5);
}
for (const [w, h] of [[756, 430], [640, 360], [960, 540], [480, 300]]) {
  const sp = .616, W = w / .75, H = h / .75, eye = gaze(0, -8, W, H, sp);
  for (const p of SPOTS) {
    const y = H / 2 + 14 + (p.z - eye.z) * sp;
    assert(Math.abs(p.x - eye.x) + p.w / 2 < W / 2 && y - p.h > 6 && y < H, p.id + ' clipped at ' + w);
  }
  assert(Math.abs(gaze(0, NAVE, W, H, sp).z - NAVE) < 80);
}
assert.equal(TYPES('camp')[0], 'e');
assert.equal(TYPES('camp')[1], ' ');
assert.equal(TYPES('camp')[5], 'Escape');
assert.equal(TYPES('title').filter(Boolean).join(), 'Enter,o');
assert(new Sim(4).places(0, 0, 900).every(q => q.s.k !== 'camp'));
console.log('Camp stations, camera, gate, safety and round trip to the church passed');
