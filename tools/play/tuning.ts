import { readFileSync } from 'node:fs';
import { FONTS } from '../../src/slice/typefaces.ts';
import assert from 'node:assert/strict';
import { LOOKS, ORIGINAL, adjustedLook, keyLight, LOOK } from '../../src/lighting.ts';
import { bank, FX, PLAY, ROWS, STORAGE, Tuning } from '../../src/slice/tuning.ts';
import { Sim } from '../../src/sim/sim.ts';
import { Bench } from '../../src/slice/bench.ts';
import type { Hud } from '../../src/slice/hud.ts';

const t = new Tuning();
assert.deepEqual(adjustedLook(LOOK, ORIGINAL), LOOK);
assert.deepEqual(t.current.rig, ORIGINAL);
assert.deepEqual([...ROWS.keys()].sort(), Object.keys(t.values).sort());
for (const [i, preset] of LOOKS.entries()) {
  const x = new Tuning();
  x.slots[0] = bank(i);
  x.slots[1] = bank(i);
  x.set('runSpeed', 123); x.set('dust', 1.5);
  x.set('ambient', preset.rig.ambient + .01);
  assert(x.custom);
  assert.equal(x.slots[1].rig.ambient, preset.rig.ambient);
  const local = new Tuning(), text = x.save();
  local.load(k => k === STORAGE ? text : null);
  assert.deepEqual(local.slots, x.slots);
  assert.deepEqual(local.play, PLAY, 'gameplay tests expire on reload');
  assert.deepEqual(local.fx, x.fx);
  const other = new Tuning();
  other.at = 1;
  other.importRecipe(x.recipe());
  assert.deepEqual(other.values, x.values);
  assert.deepEqual(other.slots[0], bank(0));
  const { direction, projection } = keyLight(preset.rig);
  assert(Math.abs(Math.hypot(...direction) - 1) < 1e-8);
  assert(direction[0] * projection[0] + direction[2] * projection[1] < 0);
}
for (const r of ROWS.values()) {
  t.set(r.id, r.max + 10);
  assert.equal(t.values[r.id], r.max);
  t.set(r.id, r.min - 10);
  assert.equal(t.values[r.id], r.min);
}
const before = t.recipe();
for (const text of ['oops', '{}', 'null', before.replace('"judgment":1', '"judgment":2'),
  before.replace('"runSpeed":50', '"runSpeed":-50'), before.replace('"ambient":0', '"ambient":"0"'),
  before.replace('"light":{', '"light":{"__proto__":0,')]) {
  assert.throws(() => t.importRecipe(text));
  assert.equal(t.recipe(), before, 'failed imports must be atomic');
}

const disk = new Map([['ashen.mood', 'blood'], ['ashen.air', 'all'], ['ashen.parts', '0'], ['ashen.shake', '0.5']]);
const old = new Tuning();
old.load(k => disk.get(k) ?? null);
assert.equal(old.current.rig.bands, 4);
assert.equal(old.current.rig.mist, .7);
assert.deepEqual(old.fx, { ...FX, parts: 0, shake: .5 });

Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null, setItem: () => {} } });
const v = { R: {}, font: 0, dark: 0, gibs: [], snd: { mix: 0, apply() {} }, sound: { tune: 0, grand: 0 }, pauses: 0 };
const bench = new Bench({ v, fps: {} } as unknown as Hud, () => {}, () => {});
const key = (code: string) => bench.key({ code } as KeyboardEvent);
const a = new Sim(47), b = new Sim(47);
bench.toggle();
const atlas = JSON.parse(readFileSync(new URL('../../public/art/S.json', import.meta.url), 'utf8'));
assert.deepEqual(ROWS.get('font')!.choices, FONTS);
assert.equal(atlas.fx.logo.f.length, FONTS.length);
for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'-:!") {
  const glyph = atlas.big[ch];
  assert.equal(glyph.length, FONTS.length + 1, ch);
  for (const i of glyph.slice(0, -1)) assert.equal(atlas.frames[i][2], glyph.at(-1) + 2, ch);
}
assert.equal(FONTS[v.font], 'Chapel');
assert.equal(ROWS.get('dark')!.choices![v.dark], 'Blood shade');
for (const step of FONTS.keys()) {
  const i = (FX.font + step) % FONTS.length;
  assert.equal(v.font, i, FONTS[i]);
  const loaded = new Tuning();
  loaded.load(k => k === STORAGE ? bench.settings.save() : null);
  assert.equal(loaded.fx.font, i);
  key('KeyT');
}
assert.equal(v.font, FX.font);
key('KeyK');
assert.equal(v.dark, 0);
const saved = new Tuning();
saved.load(k => k === STORAGE ? bench.settings.save() : null);
assert.equal(saved.fx.dark, 0, 'an explicit Penitent selection survives a reload');
const legacy = JSON.parse(bench.settings.save());
delete legacy.fx.font;
legacy.fx.dust = .5;
saved.load(k => k === STORAGE ? JSON.stringify(legacy) : null);
assert.deepEqual(saved.fx, { ...FX, dust: .5 });
legacy.fx.dark = 1;
saved.load(k => k === STORAGE ? JSON.stringify(legacy) : null);
assert.equal(saved.fx.dark, 1, 'preserve an earlier Shade choice');
key('KeyT');
bench.reset('FX');
assert.equal(v.font, FX.font);
assert.equal(v.dark, FX.dark);
key('Digit7'); key('Digit8'); key('KeyM');
assert.deepEqual([v.pauses, v.sound.tune, v.snd.mix], [1, 1, 1]);
bench.set('runSpeed', 144); bench.set('attackRate', 1.5); bench.set('take', 0);
bench.set('dashTime', .75); bench.set('castTime', .5); bench.set('time', .25);
assert.equal(bench.clock(.04, true, a, true), 0, 'full-screen terminal opens frozen');
key('KeyF');
assert.equal(bench.clock(.04, true, a, true), .01);
assert.equal(bench.clock(.04, false, b, false), .04);
assert.equal(a.atkSpeed(), b.atkSpeed() * 1.5);
assert.equal(a.dashCd, .75);
assert.equal(a.castCd, b.castCd * .5);
a.strikeMe(10, 'skel', 0, 5);
assert.equal(a.p.hp, a.p.max);
assert.equal(b.tuning.runSpeed, 130);
key('KeyI');
bench.prepare(true, true);
assert.equal((v.R as {pass: number}).pass, 1);
bench.key({code: 'KeyI', shiftKey: true} as KeyboardEvent);
bench.prepare(true, true);
assert.equal((v.R as {pass: number}).pass, 0);
key('KeyF');
assert.equal(bench.clock(.02, true, a, true), 0);
key('Period');
assert.equal(bench.clock(.02, true, a, true), 1 / 60);
assert.equal(bench.clock(.02, true, a, true), 0);
key('KeyC');
assert.equal(bench.settings.at, 1);
assert.equal(bench.settings.play.runSpeed, 144);
bench.toggle();
assert.equal(bench.clock(.04, false, a, true), .01);
assert.equal(bench.frozen, false);
bench.toggle();
assert(bench.execute('slot b'));
assert(bench.execute('preset blood moon'));
assert.equal(LOOKS[bench.settings.current.preset].name, 'Blood Moon');
assert(bench.execute('key warmth -32%'));
assert.equal(bench.settings.current.rig.warmth, -.32);
assert(bench.execute('bloom 120%'));
assert.equal(bench.settings.current.rig.bloom, 1.2);
assert(bench.execute('set runSpeed=127'));
assert.equal(bench.settings.play.runSpeed, 127);
assert(bench.execute('blend off'));
assert.equal(bench.settings.current.rig.blend, 0);
assert(bench.execute('pass normals'));
assert.equal(bench.pass, 2);
const edited = bench.settings.recipe();
for (const cmd of ['runSpeed -1', 'gloss 800%', 'angle 2s', 'key NaN', 'blah', 'preset nope', 'reset wrong', 'time 1; take 0']) {
  assert.equal(bench.execute(cmd), false, cmd);
  assert.equal(bench.settings.recipe(), edited);
}
assert(bench.execute('reset shade'));
assert.equal(bench.settings.current.rig.blend, 1);
assert(bench.execute('undo'));
assert.equal(bench.settings.recipe(), edited);
assert(bench.execute('reset run speed'));
assert.equal(bench.settings.play.runSpeed, PLAY.runSpeed);
{ // one press lends all points, reset takes them back, undo and an arrow key on the first screen do nothing unasked
  assert(bench.execute('undo')); const before = bench.settings.recipe();
  assert(bench.execute('grant')); assert.deepEqual([bench.settings.play.points, bench.settings.play.ash], [1, 1]);
  assert(!bench.settings.save().includes('points'), 'lent points must not be saved');
  assert(bench.execute('undo')); assert.equal(bench.settings.recipe(), before, 'one undo takes the whole grant back');
  assert(bench.execute('ash all')); assert.deepEqual([bench.settings.play.points, bench.settings.play.ash], [0, 1]);
  assert(bench.execute('reset talents')); assert.equal(bench.settings.play.ash, 0);
}
bench.toggle();
console.log(ROWS.size, 'controls,', LOOKS.length, 'looks, save and import, simulation isolation and stepping passed');
