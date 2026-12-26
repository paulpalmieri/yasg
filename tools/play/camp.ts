// One walkable clearing, with safe approaches and one exit.
import { away, RUN_SPEED, Sim, type Input } from '../../src/sim/sim.ts';
import { at, CAMP, confine, FIRE, gaze, gone, NAVE, spot, SPOTS, YARD } from '../../src/sim/camp.ts';
import { Grounds } from '../../src/sim/road.ts';
import { TYPES } from '../../src/slice/pads.ts';
import { Knight } from '../../src/slice/knight.ts';
import { drawPortal } from '../../src/slice/portal.ts';
import { drawBivouac } from '../../src/slice/bivouac.ts';
import { drawMonolith } from '../../src/slice/monolith.ts';
import { Armory, armoryPlan, sunk } from '../../src/slice/armory.ts';
import { ARM_SIZES, CHANNEL, CROWN, GUARD, monolith, plinth, STEP, swordArt } from '../bake/slice/monolith.ts';
import { ARMS, PAIRS } from '../../src/sim/arms.ts';
import { belfry, standard, register } from '../bake/slice/vestments.ts';
import { courtyard } from '../bake/slice/courtyard.ts';
import { churchyard } from '../bake/slice/churchyard.ts';
import { flames, FRAMES } from '../bake/slice/flames.ts';
import { firelight } from '../../src/slice/flames.ts';
import { Yard, type Told } from '../../src/slice/camp.ts';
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
assert.equal(colour[pixel(0, 0) + 3], 0, 'keep the church aisle clear');
assert.equal(colour[pixel(FIRE.x, Math.round(FIRE.z * .616)) + 3], 255, 'missing fire pit');
for (const id of ['bag', 'tier', 'tome', 'gate'] as const) {
  const { x, z } = spot(id);
  assert.equal(colour[pixel(x, Math.round(z * .616)) + 3], 255, id + ' is missing its foundation');
}
for (const edge of [0, h - 1]) assert(!colour.subarray(4 * w * edge, 4 * w * (edge + 1)).some(Boolean));
for (let y = 0; y < h; y++) assert(!(colour[y * w * 4 + 3] || colour[(y+1) * w * 4 - 1]));
// The sword in the stone has round paving under it, like the reliquary.
{
  const p = plinth();
  assert.deepEqual(p, plinth(), 'the paving must not change on re-entry');
  for (let i = 3; i < p.colour.length; i += 4) if (p.colour[i] !== p.normals[i]) assert.fail('misaligned lighting in the paving');
  for (let y = 0; y < p.h; y++) assert(!(p.colour[y * p.w * 4 + 3] || p.colour[(y + 1) * p.w * 4 - 1]), 'the paving is cut off');
}
{
  const m = monolith(), s = spot('arms'), a = (x: number, y: number) => m.col[(y * m.w + x) * 4 + 3], tall = m.oy - Array.from({ length: m.h }, (_, y) => y).find(y => Array.from({ length: m.w }, (_, x) => a(x, y)).some(Boolean))!;
  assert(tall >= CROWN && tall <= s.h, 'what you click must be as tall as the sword: ' + tall);
  // The user: "way too big, and it doesn't fit". It stays lower than the gate and the church, and about as tall as the class window.
  assert(s.h < spot('gate').h * .8 && s.h < spot('nave').h * .7 && s.h < spot('way').h * 1.25, 'the sword is too large for the yard');
  for (let y = 0; y < m.h; y++) assert(!a(0, y) && !a(m.w - 1, y), 'the sword is cut off');
  assert(CHANNEL.from > STEP && CHANNEL.to < GUARD);
  for (let v = CHANNEL.from + 1; v < CHANNEL.to; v++) { const i = ((m.oy - v) * m.w + m.ox) * 4; assert(m.col[i + 3] && m.col[i] < 90, 'the light has left its channel at ' + v); }
}
// Three swords, two sizes, three silhouettes. None is cut off.
for (const h of ARM_SIZES) {
  const outline = ARMS.map(({ id }) => {
    const { col, w, h: rows } = swordArt(id, h); let widest = 0, solid = 0;
    for (let y = 0; y < rows; y++) { let n = 0; for (let x = 0; x < w; x++) if (col.a(x, y)) { n++; assert(x > 0 && x < w - 1 && y > 0, id + ' is cut off'); } widest = Math.max(widest, n); solid += n; }
    return [widest, solid];
  });
  const [great, thin, huge] = outline;
  assert(thin[1] < great[1] * .62 && huge[1] > great[1] * 1.15 && huge[0] > great[0], 'the swords must differ at a glance: ' + outline);
}
for (const o of CAMP.parts) if (!o.id.startsWith('camp_')) assert(art[o.id]?.idle, o.id + ' missing');
for (const [c, a] of [['nave_floor', 'idle'], ['coffer', 'open'], ['altar', 'lit'], ['altar', 'bare'], ['taper', 'idle']]) assert(art[c]?.[a]);
// All permanent poses, including the ones that only appear after panning
// a narrow screen, must fit in the reserved strip and never be painted twice.
{
  const frames: number[][] = [], sizes = new Map<object, number[]>();
  const R = {
    W: 900, H: 600,
    blank(w: number, h: number) { const tex = {}; sizes.set(tex, [w,h]); return tex; },
    put(tex: object, x: number, y: number, w: number, h: number, d: Uint8Array) {
      const [width,height] = sizes.get(tex)!;
      assert(x >= 0 && y >= 0 && x+w <= width && y+h <= height);
      assert.equal(d.length, 4*w*h);
    },
  };
  const knight = new Knight(R as never, {frames} as never);
  const v = { knight, R: Object.assign(R, { rig: { flicker: 1 } }), t: 0, a: { frames }, sx: (x: number) => x, sy: (z: number) => z, shad() {}, mass() {} } as never;
  knight.install(register());
  knight.install(belfry());
  for (let i=0; i<12; ++i) knight.install(standard(1,i*Math.PI/6));
  const draw = () => { firelight(v,true,0,0); firelight(v,false,0,0); drawBivouac(v, [], 90,100,190,170); drawPortal(v, [], 680,100,0); drawMonolith(v, [], 400, 300, 0, 'g_sword', () => {}); };
  draw();
  const yard = new Yard(v), rose = yard.rose, way = spot('way');
  const [, , w, h, ox, oy] = frames[rose];
  assert(CAMP.parts.some(o => o.id === 'camp_rose' && o.x === way.x && o.z === way.z));
  assert(Math.max(ox, w - ox) <= way.w / 2 && oy <= way.h && h - oy <= way.front!);
  const n = frames.length;
  draw();
  assert.equal(yard.rose, rose);
  assert.equal(frames.length,n);
}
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
    const seconds = from === 'run' ? 7 : q.id === 'way' ? 1 : 4.1;
    for (let k = 0; k < 60 * seconds && at(p.x, p.z)?.id !== q.id; k++) {
      const a = Math.atan2(q.x - p.x, q.z - p.z);
      step(t, { mx: Math.sin(a), mz: Math.cos(a) });
      assert(!gone(p.x, p.z), 'station route unexpectedly started a run');
    }
    assert.equal(at(p.x, p.z)?.id, q.id, from + ' to ' + q.id);
  }
}
const s = yard('title');
assert.deepEqual(s.places(0, 0, 355).map(q => q.s.k).sort(), ['camp', 'nave']);
assert(s.props(0, NAVE, 150).some(p => p.id === 'nave_altar'));
assert(s.props(0, 0, 500).filter(p => p.id === 'nave_wall').length === 1);
for (let i = 0; i < 60 * 90; i++) step(s, {});
assert(s.t === 0 && !s.en.length && !s.shrines.length && !s.haunts.list.length && s.state === 'play' && s.p.hp === s.p.max);
for (let i = 0; i < 180; i++) {
  step(s, { mz: -1 });
  assert(!gone(s.p.x, s.p.z));
}
assert.equal(at(s.p.x, s.p.z)?.id, 'nave');
for (let i = 0; i < 80; i++) step(s, { mz: 1 });
assert(s.p.z > 45 && s.t === 0 && !s.en.length);

// A single cardinal direction from Play reaches either main interaction.
// Crossing the face of the gate or walking along the back never starts a run.
for (const mx of [-1,1]) {
  const t = yard('title');
  for (let i = 0; i < (mx < 0 ? 100 : 300) / RUN_SPEED * 60; i++) {
    step(t,{mx});
    assert(!gone(t.p.x,t.p.z));
  }
  assert.equal(at(t.p.x,t.p.z)?.id, mx < 0 ? 'way' : 'gate');
  if (mx > 0) {
    for (let i=0; i<90 && !gone(t.p.x,t.p.z); ++i) step(t, { mz: -1 });
    assert(gone(t.p.x,t.p.z));
  }
}
// The sword in the stone is on the way into a run and never in it. You can walk
// all round it, and from any side of it straight on to the gate.
{
  const o = spot('arms');
  assert(Math.abs(o.x) + o.r < YARD.x && o.z - o.r > YARD.z[0] && o.z + o.r < YARD.z[1], 'outside the yard');
  assert(o.x > 0 && o.x < spot('gate').x && Math.hypot(o.x - spot('gate').x, o.z - spot('gate').z) < 240, 'not on the way to the gate');
  const solid = CAMP.parts.filter(q => Math.hypot(q.x - o.x, q.z - o.z) < o.r + 20);
  assert.equal(solid.length, 1, 'nothing stands near it');
  const t = yard('title'), p = t.p; Object.assign(p, { x: o.x, z: o.z + 44 }); let turned = 0, last = 0;
  for (let i = 0; i < 60 * 6 && turned < Math.PI * 2; i++) {
    const a = Math.atan2(p.x - o.x, p.z - o.z), d = Math.hypot(p.x - o.x, p.z - o.z), way = a + Math.PI / 2 + (d - 44) * .06;
    step(t, { mx: Math.sin(way), mz: Math.cos(way) }); assert.equal(at(p.x, p.z)?.id, 'arms');
    const now = Math.atan2(p.x - o.x, p.z - o.z), moved = Math.atan2(Math.sin(now - a), Math.cos(now - a)); turned += moved; last = moved;
  }
  assert(turned >= Math.PI * 2, `stuck on the way round it: ${turned.toFixed(2)}, ${last.toFixed(3)}`);
  for (let j = 0; j < 8; j++) {
    const q = yard('title'); Object.assign(q.p, { x: o.x + Math.sin(j * Math.PI / 4) * 46, z: o.z + Math.cos(j * Math.PI / 4) * 46 });
    for (let i = 0; i < 60 * 4 && !gone(q.p.x, q.p.z); i++) {
      const g = spot('gate'), low = q.p.z > g.z + 58 || Math.abs(q.p.x - g.x) < 12, a = Math.atan2(g.x - q.p.x, (low ? g.z : g.z + 40) - q.p.z);
      step(q, { mx: Math.sin(a), mz: Math.cos(a) });
    }
    assert(gone(q.p.x, q.p.z), 'no clear way from the sword to the gate, side ' + j);
  }
}
const gate = spot('gate');
assert(!gone(gate.x, gate.z-45) && !gone(gate.x+29, gate.z) && gone(gate.x, gate.z));
const east = yard('run');
for (let i = 0; i < 90 && !gone(east.p.x, east.p.z); i++) step(east, { mz: -1 });
assert(gone(east.p.x, east.p.z));
for (const a of SPOTS) for (const b of SPOTS) if (a !== b) {
  assert(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r);
  assert(Math.abs(a.x - b.x) > (a.w + b.w) / 2 || Math.abs((a.z - b.z) * .616) > Math.min(a.h, b.h) * .5);
}
for (const [w, h] of [[756, 430], [640, 360], [960, 540], [480, 300]]) {
  const sp = .616, W = w / .75, H = h / .75, eye = gaze(0, YARD.title[1], W, H, sp);
  for (const p of SPOTS) {
    const y = H / 2 + 14 + (p.z - eye.z) * sp;
    if (p.id === 'way' || p.id === 'nave' || p.id === 'gate') {
      assert(Math.abs(p.x-eye.x) < W/2 && y-p.h > 0 && y < H, p.id + ' hidden on arrival at ' + w);
    }
    const near = gaze(p.x, p.z, W, H, sp);
    assert(Math.abs(p.x-near.x)+p.w/2 < W/2 && H/2+14+(p.z-near.z)*sp-p.h > 6 && H/2+14+(p.z-near.z)*sp+(p.front ?? 0)<H, p.id + ' clipped on approach');
  }
  assert(Math.abs(gaze(0, NAVE, W, H, sp).z - NAVE) < 80);
}
// Hover reveals a single name. Quiet objects are still clickable but have
// no invisible label extending the area above the sprite.
{
  const labels: string[] = [], targets: string[] = [];
  const v = {
    sx: (x: number) => 500+x, sy: (z: number,h=0) => 300+z*.616-h,
    R: { view: { zoom: 1, hudY: (y: number) => y } }, heroAt: [500,300], rect() {},
  };
  const yard = new Yard(v as never), world = new Grounds();
  const hud = {
    hot: '', dev: 'mouse', W: 1000, H: 600, wrap: () => [], richW: () => 55,
    btn(id: string) { targets.push(id); }, rich(l: string) { if (!l.includes('Options')) labels.push(l); },
  };
  const told = Object.fromEntries(SPOTS.map(s => [s.id,{name:s.id,line:''}])) as Told;
  const draw = (hover: string) => {
    targets.length = labels.length = 0;
    hud.hot = hover;
    yard.tick(.2,world,hover);
    yard.words(hud as never,told);
    return labels;
  };
  Object.assign(world.p,{x:0,z:YARD.title[1]});
  assert.deepEqual(draw(''),[]);
  for (const s of SPOTS) assert.equal(targets.filter(id=>id===s.id).length,1);
  for (const s of SPOTS) assert.deepEqual(draw(s.id),[s.id==='nave' ? '{r}nave' : s.id]);
  assert.deepEqual(draw(''),[]);
  Object.assign(world.p,{x:spot('way').x, z:spot('way').z+42});
  assert.deepEqual(draw(''),['way']);
  assert.deepEqual(draw('gate'),['gate']);
  hud.dev = 'keys';
  assert.deepEqual(draw(''),['{ok}way']);
  assert.deepEqual(draw(yard.next().id),['{ok}gate']);
  hud.dev = 'pad';
  assert.deepEqual(draw(''),['{ok}gate']);
}
// The page of the swords fits every window, and says what the rules say.
for (const [W, H] of [[640, 360], [576, 360], [534, 334], [512, 384], [480, 300], [480, 270], [440, 330], [854, 480], [1280, 720]]) {
  const { cards, info, runes: row, wide } = armoryPlan(W, H), last = cards[2];
  assert(cards[0].x >= 6 && last.x + last.w <= W - 6 && cards[0].y >= 4, 'cards leave the page at ' + W);
  for (let i = 1; i < 3; i++) assert(cards[i].x >= cards[i - 1].x + cards[i - 1].w + 6);
  assert(info.y >= last.y + last.h && row >= info.y + info.h && row + 24 <= H - 30, 'rows run into each other at ' + W + 'x' + H);
  assert(last.w >= (wide ? 172 : 128), 'no room for the swords at ' + W);
  // The longest stands deeper, but the wide part of its blade always shows.
  const rows = ARM_SIZES[wide ? 0 : 1] + 3, foot = wide ? 20 : 17, deep = sunk(rows, last.h, foot);
  assert(rows - deep + 6 <= last.h - foot - 6 && deep < rows * .27, 'a pommel leaves its card at ' + W + 'x' + H);
}
{
  const A = new Armory({ say: () => 'Enter', v: { t: 0 } } as never);
  A.load(null); assert.equal(A.save, 'g_sword'); A.load('g_hush'); assert(A.save === 'g_hush' && A.look === 2);
  A.load('nonsense'); assert.equal(A.arm, 'g_sword');
  A.move(-1, 0); assert.equal(A.look, 2); A.move(1, 0); A.move(1, 0); assert.equal(A.look, 1);
  assert(A.tell().includes('Rapier') && A.tell().includes('equip'));
  assert(A.use() && A.arm === 'g_even' && !A.use(), 'taking the sword you have changes nothing');
  for (const w of Object.keys(PAIRS)) assert.equal(Object.values(PAIRS[w]).filter(p => p.best).length, 1, w + ' needs one best sword');
}
for (const hearth of [false,true]) {
  const { w,h,cols,art,light } = flames(hearth);
  const poses = new Set<string>();
  for (let i=0; i<FRAMES; i++) {
    const pixels: number[] = [];
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const offset = (i%cols*w+x+(Math.floor(i/cols)*h+y)*art.w)*4;
      if (!art.col[offset+3]) continue;
      assert(x>0 && x<w-1 && y>0 && y<h-1,'flame clipped');
      pixels.push(x+y*w,art.col[offset+1]);
    }
    assert(pixels.length>130 && Math.abs(light[i])<.14);
    poses.add(pixels.join());
  }
  assert.equal(poses.size,FRAMES);
}
assert.equal(TYPES('camp')[0], 'Enter');
for (const mode of ['camp', 'arms', 'bag', 'tree', 'way', 'tome', 'ready']) {
  assert(!TYPES(mode).includes('e'), mode + ' still uses E');
  if (mode !== 'camp') assert(!TYPES(mode).includes('r'), mode + ' still has a run shortcut');
}
assert.equal(TYPES('camp')[3], 'r');
assert.equal(TYPES('camp')[1], ' ');
assert.equal(TYPES('camp')[5], 'Escape');
assert.equal(TYPES('title').filter(Boolean).join(), 'Enter,o');
assert(new Sim(4).places(0, 0, 900).every(q => q.s.k !== 'camp'));
console.log('Camp art, station routes, church, camera, portal and safety passed');
