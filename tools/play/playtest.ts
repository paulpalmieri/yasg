// Headless playtests across several cores.
// usage: node tools/play/playtest.ts [runs] [section...] [@average for one kind of player, @g_even for one sword, @g_coat for one item] [=giant for one build] [+500 for other seeds than usual]
//   a section is skill, patron, toll, tree, relic, kit, arms (the swords without a class), pairs (each class with each sword, or `exorcist` and so on for one of them), books, hallow, or path, law, dead, silver (the four classes),
//   or lawbooks, gravebooks, silverbooks, crowned (a class with an item), or the name of one god
import { Worker } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { type ArmId, ARM, ARMS, bestArm } from '../../src/sim/arms.ts';
import { WAY } from '../../src/sim/ways.ts';
import { AXES, COURTS, GRAVES, SILVERS } from './builds.ts';
import type { Job, Res } from './worker.ts';

const N = Number(process.argv[2] ?? 60), rest = process.argv.slice(3), after = (c: string) => rest.filter(q => q[0] === c).map(q => q.slice(1));
const only = rest.filter(q => !'+@='.includes(q[0])), build = after('='), who = after('@').filter(q => !q.startsWith('g_')), things = after('@').filter(q => q.startsWith('g_')), from = 1000 + Number(after('+')[0] ?? 0);

/** Every row of the table is one name: the jobs behind it carry it with them. */
const jobs: (Job & { row: string })[] = [], rows: string[] = [];
const add = (sec: string, row: string, n: number, j: Omit<Job, 'seed'>) => {
  if (only.length && !only.includes(sec) || who.length && !who.includes(j.bot) || things.length && !things.some(q => q === j.arm || q === j.gear)) return;
  if (!rows.includes(row)) rows.push(row);
  for (let i = 0; i < n; i++) jobs.push({ ...j, row, seed: from + i * 7 });
};
const GODS = ['ember', 'storm', 'pale', 'martyr', 'grave'], ALL = ['novice', 'average', 'expert'], ABLE = ['average', 'expert'], TOLL = [1, 2, 3, 5, 9], s3 = (s: string) => s.slice(0, 3), /** The Executioner is `exe`. */ cls = (way: string) => s3(WAY.get(way)!.name.replace(/^The /, '').toLowerCase());

add('skill', 'idle', Math.min(12, N), { bot: 'idle' });
for (const b of [...ALL, 'blind', 'nodash']) add('skill', b, N, { bot: b });
for (const p of GODS) add(only.includes(p) ? p : 'patron', p, N, { bot: 'expert', patron: p });
for (const k of TOLL) add('toll', `toll ${k}`, N, { bot: 'expert', tier: k });

const GROWN: [string, string, number][] = [['novice', 'full', 0], ['average', 'half', 0], ['average', 'full', 0], ['average', 'full', 3], ['expert', 'full', 0], ['expert', 'full', 3], ['expert', 'full', 5], ['expert', 'full', 9]];
for (const [b, k, q] of GROWN) add('tree', `${s3(b)} ${k} ${q || ''}`.trim(), N, { bot: b, tree: k, tier: q });
const HOME: [string, string, number][] = [['novice', '', 0], ['average', '', 0], ['expert', '', 0], ['average', 'full', 0], ['expert', 'full', 5], ['expert', 'full', 9]];
for (const [b, k, q] of HOME) add('relic', `${s3(b)} +rel${k ? ' tree' : ''} ${q || ''}`.trim(), N, { bot: b, tree: k || undefined, tier: q, relic: 'holy' });
const KIT: [string, string, number, 0 | 1 | 2][] = [['novice', '', 0, 1], ['average', '', 0, 0], ['average', '', 0, 1], ['average', '', 0, 2], ['average', 'full', 3, 2], ['expert', 'full', 5, 2], ['expert', 'full', 9, 2]];
for (const [b, k, q, w] of KIT) add('kit', `${s3(b)} ${['worn', 'bless', 'holy'][w]}${k ? '+t' : ''} ${q || ''}`.trim(), N, { bot: b, tree: k || undefined, tier: q, kit: w });

/** The four classes: the section each is played in, its builds, and the one that stands for it beside swords and items. */
const CLASSES: { sec: string; way: string; tag: string; of: Record<string, string[]>; main: string[] }[] = [
  { sec: 'path', way: 'headsman', tag: 'x', of: AXES, main: AXES.fall }, { sec: 'law', way: 'inquisitor', tag: 'n', of: COURTS, main: COURTS.hammer },
  { sec: 'dead', way: 'gravecaller', tag: 'g', of: GRAVES, main: GRAVES.legion }, { sec: 'silver', way: 'exorcist', tag: 's', of: SILVERS, main: SILVERS.hand }];
for (const b of ALL) for (const c of CLASSES) for (const w in c.of) if (!build.length || build.includes(w)) add(c.sec, `${s3(b)} ${c.tag}.${w}`, N, { bot: b, way: c.way, walk: c.of[w], arm: bestArm(c.way) });

/** What a sword is called in a narrow column. */
const short = (a: ArmId) => ARM.get(a)!.name.toLowerCase();
for (const b of ALL) for (const a of ARMS) add('arms', `${s3(b)} ${short(a.id)}`, N, { bot: b, arm: a.id });
for (const b of ABLE) for (const c of CLASSES) for (const a of ARMS) add(only.includes(c.way) ? c.way : 'pairs', `${s3(b)} ${cls(c.way)} ${short(a.id)}${bestArm(c.way) === a.id ? ' *' : ''}`, N, { bot: b, way: c.way, walk: c.main, arm: a.id });

const BOOKS = ['g_book', 'g_pillar', 'g_swords', 'g_mercy'], /* what each Hallowed thing is worth, plain, beside a plain helm (a plain mail plays the same night) */ HALLOWED = ['g_helm', 'g_choir', 'g_coat', 'g_steps'];
for (const b of ALL) for (const a of BOOKS) add('books', `${s3(b)} ${a.slice(2)}`, N, { bot: b, gear: a });
for (const b of ABLE) for (const a of HALLOWED) add('hallow', `${s3(b)} ${a.slice(2)}`, N, { bot: b, gear: a });
for (const c of CLASSES) for (const b of ABLE) {
  const j = { bot: b, way: c.way, walk: c.main, arm: bestArm(c.way) }, books = { path: '', law: 'lawbooks', dead: 'gravebooks', silver: 'silverbooks' }[c.sec];
  for (const a of HALLOWED) add('crowned', `${s3(b)} ${a.slice(2)} ${cls(c.way)}`, N, { ...j, gear: a });
  if (books) for (const a of BOOKS) add(books, `${s3(b)} ${a.slice(2)} ${cls(c.way)}`, N, { ...j, gear: a });
}

const t0 = performance.now(), out: (Res & { row: string })[] = [], todo: Job[][] = []; for (let i = 0; i < jobs.length; i += 4) todo.push(jobs.slice(i, i + 4));
await Promise.all(Array.from({ length: Math.max(2, availableParallelism() - 2) }, () => new Promise<void>((ok, no) => {
  const w = new Worker(new URL('./worker.ts', import.meta.url)), next = () => { const j = todo.shift(); if (j) w.postMessage(j); else { w.terminate(); ok(); } };
  w.on('message', (r: (Res & { row: string })[]) => { out.push(...r); next(); }); w.on('error', no); next();
})));

const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] ?? 0; }, avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), pc = (v: number) => (v * 100).toFixed(0).padStart(3) + '%';
// Spirits count as active: they only attack for 1.5 s after the player lands a strike. A wound bursts on the blow or the dash that fills it, as lightning falls on the hit that calls it, and your likeness only strikes when you do.
const ACTIVE = ['likeness', 'head', 'fly', 'quake', 'skull', 'glass', 'gavel', 'corner', 'stake', 'silver', 'meteor', 'wound', 'boneburst', 'bleed', 'strike', 'cast', 'beam', 'tide', 'nails', 'pilgrim', 'dash', 'wrath', 'zap', 'toll', 'burst', 'spirit', 'stoke', 'tongue'];
const OWN: Record<string, string[]> = { ember: ['burn', 'field', 'burst', 'stoke', 'tongue'], storm: ['zap'], pale: ['ice', 'steam'], martyr: ['bleed'], grave: ['spirit', 'curse', 'thorn'] };
const tally = (L: Record<string, number>[]) => { const o: Record<string, number> = {}; for (const q of L) for (const k in q) o[k] = (o[k] ?? 0) + q[k]; return o; }, total = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0) || 1, largest = (o: Record<string, number>, n = 99) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${(v / total(o) * 100).toFixed(0)}`).join(', ');
const wide = Math.max(9, ...rows.map(q => q.length));
for (const name of rows) {
  const r = out.filter(q => q.row === name); if (!r.length) continue;
  const by = tally(r.map(q => q.by)), T = total(by), part = (ks: string[]) => pc(ks.reduce((a, k) => a + (by[k] ?? 0), 0) / T), of = (f: (q: Res) => number, d = 0) => avg(r.map(f)).toFixed(d), way = r[0].way, lost = r.filter(q => !q.won);
  const said = [
    `win ${pc(avg(r.map(q => +q.won)))}`, `boss reached ${pc(avg(r.map(q => +q.boss)))}`, `life med ${med(r.map(q => q.t)).toFixed(0).padStart(3)}s`, `first power ${med(r.map(q => q.first)).toFixed(0)}s, dead in 1 min ${pc(avg(r.map(q => +(!q.won && q.t < 60))))}`,
    `lvl ${of(q => q.lvl, 1)}`, `kills ${of(q => q.kills)}`, `hits/min ${of(q => q.hits / q.t * 60, 1)}`, `perfect/min ${of(q => q.perfect / q.t * 60, 1)}`, `foes ${of(q => q.avg)}/${Math.max(...r.map(q => q.peak))}`,
    `active ${part(ACTIVE)} build ${part(Object.values(OWN).flat())}${OWN[name] ? ` own ${part(OWN[name])}` : ''} focus ${of(q => q.focus, 1)}`,
    way === 'headsman' && `heads ${of(q => q.heads)}, ${of(q => q.most3)} at once, blade thrown ${of(q => q.flown)}`,
    way === 'gravecaller' && `raised ${of(q => q.raised)}, lost ${of(q => q.lost)}, army killed ${of(q => q.slain)}`,
    way === 'exorcist' && `thrown ${of(q => q.thrown)}, bounced ${of(q => q.bounced)}, caught ${of(q => q.caught)}, splinters ${of(q => q.halved)}`,
    `boss left ${pc(avg(lost.filter(q => q.boss).map(q => q.bossLeft)))} fight ${avg(r.filter(q => q.won).map(q => q.bossT)).toFixed(0)}s${r.some(q => q.stuck) ? ' STUCK' : ''}${r.some(q => q.jam) ? ` BOSS JAMMED x${r.filter(q => q.jam).length}` : ''}`];
  console.log(`${name.padEnd(wide)} ${said.filter(Boolean).join(' | ')}`); console.log(`${''.padEnd(wide)} dmg ${largest(by, 8)}  |  hurt by ${largest(tally(r.map(q => q.taken)))}`);
}
if (!only.length || only.includes('skill')) console.log('ash a run:', ALL.map(b => `${b} ${Math.round(avg(out.filter(r => r.row === b).map(r => r.ash)))}`).join(', '));
console.log(`${out.length} runs in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
