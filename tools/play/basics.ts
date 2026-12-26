// The basic mix: every sound on offer is there and starts where it should, loops last as long as the player thinks, a saved desk comes back as it was, and nothing of the old mix is heard under it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import TAKES from '../../src/slice/basics.json' with { type: 'json' };
import { LIBRARY, BLENDS } from '../audio/library.ts';
import { Basics, fresh, grown, chosen, KINDS, LAYERS, nameOf, NEWEST, recipe, restore, SOUNDS, TURN } from '../../src/slice/basics.ts';
import { Audio2 } from '../../src/slice/audio.ts';
import { Sound } from '../../src/slice/sound.ts';
import type { Ev, Sim } from '../../src/sim/sim.ts';

/** Seconds in an mp3 file, counted frame by frame: 1152 samples each. */
const length = (f: string) => { const b = fs.readFileSync(f), BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]; let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0, n = 0; while (i + 4 < b.length && b[i] === 255 && (b[i + 1] & 0xe0) === 0xe0) { i += Math.floor(144000 * BR[b[i + 2] >> 4] / 44100) + (b[i + 2] >> 1 & 1); n++; } return (n - 1) * 1152 / 44100; };
const files = LAYERS.flatMap(l => l.picks.map(p => p[0]));
assert.deepEqual([...files].sort(), Object.keys(TURN).sort());
for (const f of files) { const s = length(`public/sfx/b_${f}.mp3`); assert(Math.abs(s - TURN[f] - 1.5) < .12, `${f} lasts ${s.toFixed(2)} s, its loop needs ${TURN[f] + 1.5}`); }
for (const f of fs.readdirSync('public/sfx')) if (f.startsWith('b_')) assert(files.includes(f.slice(2, -4)), `${f} is never played`);
/* the library: each sound has its file, and its takes lie inside it */
const T = TAKES as unknown as Record<string, [string, string, number[][]]>, ids = Object.keys(T);
assert.deepEqual([...LIBRARY, ...BLENDS].map(q => q.id).sort(), [...ids].sort(), 'run node tools/audio/basics.ts effects');
assert.deepEqual(fs.readdirSync('public/sfx/lib').sort(), [...ids, 'room'].map(id => id + '.flac').sort());
for (const id of ids) {
  const b = fs.readFileSync(`public/sfx/lib/${id}.flac`), total = ((b[21] & 15) * 2 ** 32 + b.readUInt32BE(22)) / (b.readUIntBE(18, 3) >> 4);
  assert(T[id][2].length, id + ' has no takes'); for (const [at, len, top, front] of T[id][2]) assert(at >= 0 && len > .03 && top <= len && front <= len && at + len <= total + .001, id + ' runs out of its file');
}
assert.equal(new Set(ids.map(nameOf)).size, ids.length, 'two sounds have the same name');
/* only the Abbot has a bell, and Judgment, for which the user chose one */
const bells = ids.filter(id => T[id][1] === 'Bells'); assert(bells.length > 2); assert.equal(KINDS.flatMap(k => k[1]).length, ids.length - bells.length);
for (const s of SOUNDS) if (s.id !== 'abbot' && s.id !== 'bolt') for (const [, all] of s.shelf) assert(!all.some(id => bells.includes(id)), s.id + ' offers a bell');
for (const id of NEWEST) assert(T[id] && !bells.includes(id), id + ' is new, and is not there or rings');
for (const s of SOUNDS) if (s.id !== 'abbot' && s.id !== 'bolt') assert(!bells.includes(s.pick), s.id + ' rings');
for (const q of LIBRARY) assert(q.kind === 'Bells' || !q.from.some(f => /bell/i.test(f) || /^first\/(soul|level|choose|wrath|vigil|quake|bossdie)$/.test(f)), q.id + ' has a bell or a chime in it');
for (const s of SOUNDS) { const all = s.shelf.flatMap(q => q[1]); assert(all.length >= 9, `${s.id} needs more to pick from`); assert.equal(new Set(all).size, all.length, `${s.id} offers a sound twice`); for (const id of [...all, ...s.pick ? [s.pick] : []]) assert(T[id], `${s.id} offers ${id}, which is not there`); }
/* a dash answers at once and a blow lands at once, whatever is picked for it */
for (const id of SOUNDS.find(s => s.id === 'dash')!.shelf.find(q => q[0] === 'New')![1]) for (const [, len, top] of T[id][2]) assert(top < .2 && len <= .55, `${id} is too slow for a dash`);

/* a desk that was saved, copied or spoiled */
const d = fresh(); assert.deepEqual(restore(null), d); assert.deepEqual(restore('nonsense'), d); assert.deepEqual(restore(recipe(d)), d);
/* the setup the user sent on 26 December and asked to be the default, word for word: it changes nothing any more */
const sent = '{"basics":2,"music":-11,"night":-18,"effects":-18,"dip":11,"voices":{"swing3":{"pick":"v2_swingH"},"slam":{"pick":"v2_slam"},"hit":{"pick":"first_bones","db":-12,"pitch":-1.5,"tone":-0.3,"room":0.02,"late":15},"dash":{"pick":"v1_dash"},"vigil":{"pick":"raw_pulse"},"step":{"db":-23},"kill":{"db":-12,"pitch":2.5,"tone":-0.75},"hurt":{"pick":"raw_grunt"},"bolt":{"pick":"old_bell","db":-7,"pitch":3,"tone":0.2,"room":0.04,"late":10},"wrath":{"pick":"old_wrath"},"level":{"pick":"old_armed","pitch":3.5,"tone":0.1,"room":0.44},"dead":{"pick":"raw_grand2"},"armed":{"pick":"raw_shutter","db":-2,"pitch":4,"tone":0.15,"room":0.44,"late":-80},"heal":{"pick":"first_ready"},"place":{"pick":"place_horn"},"child":{"pick":"far_moan"},"used":{"pick":"old_doors"},"smash":{"pick":"old_shatter"},"chosen":{"pick":"old_open"},"abbot":{"pick":"raw_bell"},"won":{"pick":"sfx_level1"}},"parts":{"tune":{"pick":1,"full":115},"slow":{"full":25},"strings":{"full":95},"air":{"pick":0},"deep":{"pick":1,"from":0,"full":0},"dead":{"db":12,"from":0,"full":0},"fire":{"pick":1}}}';
assert.deepEqual(restore(sent), d); for (const [id, v] of Object.entries(JSON.parse(sent).voices)) for (const [k, x] of Object.entries(v as object)) assert.equal((d.voices[id] as any)[k], x, `${id} ${k}`);
/* the first desk kept numbers, and what was off had no level worth keeping */
{ const q = restore('{"basics":1,"voices":{"swing":{"pick":2,"db":-9},"slam":{"pick":-1,"db":3}}}'); assert.equal(q.voices.swing.pick, 'swing_heavy'); assert.equal(q.voices.swing.db, -9); assert.equal(q.voices.slam.pick, ''); assert.equal(q.voices.slam.db, d.voices.slam.db); }
d.voices.hit.pick = 'v2_hit'; d.voices.hit.db = -4; d.voices.swing.pick = ''; d.parts.tune.pick = 1; d.parts.war.from = 220; d.dip = 5;
d.voices.far.pick = 'far_wolf far_raven'; d.voices.far.every = 40; d.parts.deep.pick = 0; d.night = 2;
assert.deepEqual(restore(recipe(d)), d); assert.deepEqual(restore(JSON.stringify(d)), d); assert.equal(restore('{"voices":{"far":{"pick":"far_wolf gone"}}}').voices.far.pick, 'far_wolf');
assert.equal(restore('{"voices":{"step":{"pick":"gone","db":"loud"}}}').voices.step.pick, 'step_sharp'); assert.equal(restore('{"voices":{"step":{"db":"loud"}}}').voices.step.db, -23);
/* the night only ever grows */
for (const l of LAYERS) { let was = 0; for (let t = 0; t <= 330; t += 5) { const v = grown({ pick: 0, db: 0, from: l.from, full: l.full }, t); assert(v >= was); was = v; } assert.equal(was, 1, `${l.id} never arrives`); }

/* a stand-in for the browser's audio that writes down what starts */
const param = () => ({ value: 0, setTargetAtTime(v: number) { this.value = v; }, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }), started: { file: string; when: number; at: number }[] = [];
const node = (): any => { const n: any = { gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect: (q: any) => q, disconnect() {}, stop() {}, getFloatTimeDomainData() {} }; n.start = (when: number, at: number) => started.push({ file: n.buffer.file, when, at }); return n; };
class Ctx { sampleRate = 8000; currentTime = 0; state = 'running'; destination = node(); createBuffer(c: number, n: number) { const q = Array.from({ length: c }, () => new Float32Array(n)); return { sampleRate: 8000, getChannelData: (i: number) => q[i] }; } decodeAudioData(b: any) { return Promise.resolve({ file: b.file, sampleRate: 8000, getChannelData: () => new Float32Array(8000 * 40) }); } resume() {} }
for (const k of ['createGain', 'createBiquadFilter', 'createBufferSource', 'createStereoPanner', 'createConvolver', 'createDynamicsCompressor', 'createAnalyser']) (Ctx.prototype as any)[k] = node;
const g = globalThis as any, asked: string[] = []; g.AudioContext = Ctx; g.localStorage = { getItem: () => null, setItem() {} }; g.fetch = async (f: string) => { asked.push(f); return { ok: true, arrayBuffer: async () => ({ file: f }) }; };
const a = new Audio2(), b = new Basics(a), snd = new Sound(a); snd.basics = b; const wait = () => new Promise(r => setTimeout(r, 20));
a.prefetch('fx'); a.music('camp'); a.start(); snd.rest(.016, true); await wait(); snd.rest(.016, true); await wait(); snd.rest(.016, true);
assert(asked.every(f => /lib\/|b_/.test(f)), 'the old mix was loaded: ' + asked); assert.deepEqual(asked.filter(f => f.includes('lib/')).sort(), ['room', ...new Set(SOUNDS.flatMap(q => chosen(q.pick)))].map(id => `sfx/lib/${id}.flac`).sort(), 'only what is picked is loaded, and nothing is loaded twice');
assert.equal(started.length, LAYERS.filter(l => l.pick >= 0).length, 'every layer runs from the start, so that all stay in time');
assert.deepEqual(LAYERS.filter(l => b.level(l.id) > 0).map(l => l.id), ['pad', 'air', 'fire'], 'no drums and no strings in the camp');
/* from here on with an empty desk, so that each line is tried by itself */
for (const q of SOUNDS) b.desk.voices[q.id] = { pick: q.id === 'swing' ? 'swing_sharp' : '', db: 0, pitch: 0, tone: 0, room: 0, late: 0, ...q.every ? { every: q.every } : {} };
for (const [id, from, full] of [['slow', 0, 130], ['strings', 0, 0], ['deep', 60, 240], ['dead', 120, 300]] as const) Object.assign(b.desk.parts[id], { from, full });
for (const id of ['tune', 'air', 'deep', 'dead', 'fire']) b.desk.parts[id].pick = -1;
assert.equal(a.play('hit'), false); assert.equal(a.sting('level1'), false);
const fires: { id: string; at: number; x: number; z: number }[] = [];
const S = { t: 60, boss: null, state: 'play', camp: false, p: { x: 0, z: 0, hp: 100, max: 100, casts: 1 }, props: () => fires, atkSpeed: () => 1, atk: () => ({ hit: .19 }) } as unknown as Sim, ev = (k: string, o = {}) => snd.event({ k, x: 0, z: 0, ...o } as unknown as Ev, S), live = { live: true, card: false };
const heard = (f: () => void) => { const n = started.length; f(); snd.update(.016, S, live); return started.length - n; };
const pick = async (id: string, sound: string) => { b.desk.voices[id].pick = sound; await b.need(sound); }, last = () => started.at(-1)!;
(a.c as any).currentTime = 5;
assert.equal(heard(() => { ev('hit', { src: 'strike' }); ev('dash'); ev('slam'); ev('die'); ev('hurt'); ev('bolt', { r: 60 }); ev('soul'); ev('lvlup'); }), 0, 'nothing is heard before it was picked');
assert(b.level('war') === 1 && b.level('strings') === 1 && b.level('slow') < 1, 'the run starts with drums and strings');
assert.equal(heard(() => ev('swing', { n: 1 })), 1); assert(last().when >= 5 && last().when < 5.19, 'a swing is heard before the blade lands');
assert.equal(heard(() => ev('swing', { n: 3 })), 1); assert(last().file.includes('swing_sharp')); await pick('swing3', 'v2_swingH'); assert.equal(heard(() => ev('swing', { n: 3 })), 1); assert(last().file.includes('v2_swingH'), 'the third swing can have its own sound');
await pick('hit', 'v2_hit'); await pick('slam', 'heavy_shield'); await pick('dash', 'v3_dash'); await pick('kill', 'raw_bone'); await pick('bolt', 'old_bolt'); await pick('soul', 'old_bead');
assert.equal(heard(() => { for (let i = 0; i < 9; i++) ev('hit', { src: 'strike' }); }), 1, 'one blow is one sound');
assert.equal(heard(() => { ev('slam'); ev('hit', { src: 'strike' }); }), 1, 'the heavy blow takes the place of the hit'); assert.equal(last().when, 5); assert(T.heavy_shield[2].some(q => Math.abs(q[0] + q[3] - .002 - last().at) < .001), 'a blow starts where it lands');
assert.equal(heard(() => ev('dash')), 1); assert(T.v3_dash[2].some(q => Math.abs(q[0] + Math.max(0, q[2] - .12) - last().at) < .001), 'a dash answers at once');
assert.equal(heard(() => { for (let i = 0; i < 9; i++) ev('die'); }), 1, 'many who fall at once are one sound');
assert.equal(heard(() => { ev('bolt', { r: 60 }); ev('bolt', { r: 20 }); ev('soul'); ev('soul'); }), 2);
assert.equal(heard(() => { ev('hit', { src: 'bleed' }); ev('zap'); ev('spawn'); ev('wind'); }), 0, 'foes are silent');
/* what happens round you */
for (const [id, sound, e] of [['armed', 'ready_flame', 'grace'], ['ready', 'old_ready', 'ready'], ['heal', 'old_heal', 'heal'], ['smash', 'old_urn', 'smash'], ['chosen', 'raw_taiko', 'chosen'], ['abbot', 'old_bell', 'boss'], ['won', 'far_raven', 'won']]) { assert.equal(heard(() => ev(e, { n: 20 })), 0, id + ' is silent until it is picked'); await pick(id, sound); assert.equal(heard(() => ev(e, { n: 20 })), 1, id); assert(last().file.includes(sound)); }
S.p.casts = 2; (a.c as any).currentTime += 2; assert.equal(heard(() => { ev('ready'); ev('heal', { n: 2 }); }), 0, 'small things are not announced'); S.p.casts = 1;
await pick('place', 'place_open'); assert.equal(heard(() => ev('haunt', { of: 'soul' })), 1); assert(last().file.includes('place_open')); await pick('child', 'long_whisper'); heard(() => ev('haunt', { of: 'soul' })); assert(last().file.includes('long_whisper')); heard(() => ev('haunt', { of: 'vault' })); assert(last().file.includes('place_open'));
await pick('used', 'old_lid'); assert.equal(heard(() => { ev('haunted', { of: 'font', st: 'lost' }); ev('haunted', { of: 'font', st: 'paid' }); }), 1, 'a place that sinks unused is no reward');
/* seconds pass: a heart when you are nearly dead, and one thing far away now and then */
const pass = (sec: number) => heard(() => { for (let i = 0; i < sec * 20; i++) { (a.c as any).currentTime += .05; snd.update(.05, S, live); } });
assert.equal(pass(60), 0); await pick('low', 'old_heart'); assert.equal(pass(5), 0); S.p.hp = 30; const slow = pass(10); S.p.hp = 12; const fast = pass(10); assert(slow >= 8 && fast > slow && fast < 18, `${slow} and ${fast} beats in 10 s`); S.p.hp = 100;
await pick('far', ''); b.desk.voices.far.pick = 'far_raven far_wolf far_gate'; for (const id of chosen(b.desk.voices.far.pick)) await b.need(id); { const n = started.length, k = pass(600), names = started.slice(n).map(q => q.file); assert(k >= 15 && k <= 30, `${k} far-away sounds in ten minutes`); assert(names.every((f, i) => !i || f !== names[i - 1]), 'never the same twice running'); assert.equal(new Set(names).size, 3); }
S.t = 327; assert.equal(pass(60), 0, 'nothing breaks the silence before the Abbot'); S.t = 60;
/* the night has its own layers */
for (const l of LAYERS) if (l.night) b.desk.parts[l.id].pick = 0; pass(1); assert.equal(b.level('fire'), 0, 'no fire near'); fires.push({ id: 'brazier', at: -1, x: 20, z: 0 }); pass(1); assert(b.level('fire') > .7); S.t = 300; pass(1); assert(b.level('deep') === 1 && b.level('dead') === 1); S.t = 326; pass(1); assert.deepEqual(LAYERS.filter(l => b.level(l.id) > 0).map(l => l.id), ['air'], 'only the wind is left in the silence'); S.t = 60; pass(1);
b.desk.voices.hit.pick = ''; assert.equal(heard(() => ev('hit', { src: 'strike' })), 0, 'off is off');
/* back to the old mix and here again */
b.use(false); await wait(); assert(asked.some(f => f.includes('fx.flac')) && a.cue === 'camp', 'the old mix comes back when it is asked for'); b.use(true); assert.equal(a.cue, '');
console.log(`${SOUNDS.length} sounds with ${Math.min(...SOUNDS.map(q => q.shelf.flatMap(x => x[1]).length))} to ${Math.max(...SOUNDS.map(q => q.shelf.flatMap(x => x[1]).length))} choices each, ${ids.length} in the library, and ${LAYERS.length} layers passed`);
