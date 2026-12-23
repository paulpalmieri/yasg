// What is one blessing worth? The same expert, with and without one extra Rare blessing at level 4, in a build that can use it.
// Played at toll 3, where the expert wins about half the time, so both good and bad blessings show. Legends and duos start
// from a stronger build, so they are played at toll 5: at toll 3 that build already wins too often for a better one to show.
// usage: node tools/play/worth.ts [runs] [seed] [id...]   Screen everything first, then retest the outliers with another seed and more runs.
import { Worker } from 'node:worker_threads'; import { availableParallelism } from 'node:os';
import { BOONS } from '../../src/sim/data.ts'; import type { Job, Res } from './worker.ts';
const N = Number(process.argv[2] ?? 40), S0 = Number(process.argv[3] ?? 5000), only = process.argv.slice(4);
/** What both sides are given first, so that legends and duos have something to work with. */
const BASE: Record<string, string[]> = { em_L: ['em_strike', 'em_kindle'], st_L: ['st_strike', 'st_prec'], fr_L: ['fr_strike', 'fr_shat'], bl_L: ['bl_strike', 'bl_open'], gr_L: ['gr_rest', 'gr_choir'], d_plasma: ['em_strike', 'st_dash', 'st_cast'], d_steam: ['em_strike', 'fr_cast', 'fr_dash'], d_pact: ['bl_strike', 'gr_rest', 'gr_choir'], d_super: ['st_strike', 'fr_dash', 'fr_brit'], d_boil: ['em_strike', 'bl_open', 'bl_dash'] };
const list = BOONS.filter(b => b.slot !== 'strike' && (!only.length || only.includes(b.id))), key = (p: string, base: string[]) => p + ':' + base.join('+'); const jobs: (Job & { tag: string })[] = [], ctl = new Set<string>();
for (const b of list) { const base = BASE[b.id] ?? [], k = key(b.p, base); for (let i = 0; i < N; i++) jobs.push({ tag: b.id, bot: 'expert', tier: base.length ? 5 : 3, patron: b.p, gift: [...base, b.id], seed: S0 + i * 7 }); if (!ctl.has(k)) { ctl.add(k); for (let i = 0; i < N * (base.length ? 1 : 2); i++) jobs.push({ tag: k, bot: 'expert', tier: base.length ? 5 : 3, patron: b.p, gift: base, seed: S0 + i * 7 }); } }
const t0 = performance.now(), out: (Res & { tag: string })[] = [], todo: Job[][] = []; for (let i = 0; i < jobs.length; i += 4) todo.push(jobs.slice(i, i + 4));
await Promise.all(Array.from({ length: Math.max(2, availableParallelism() - 2) }, () => new Promise<void>((ok, no) => { const w = new Worker(new URL('./worker.ts', import.meta.url)); const next = () => { const j = todo.shift(); if (j) w.postMessage(j); else { w.terminate(); ok(); } }; w.on('message', r => { out.push(...r); next(); }); w.on('error', no); next(); })));
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
/** How far a run got: 0 to 1 is the road to the Abbot, 1 to 2 is his health. */
const far = (r: Res) => Math.min(1, r.t / 330) + (r.boss ? 1 - r.bossLeft : 0), sum = (r: Res[]) => { const f = r.map(far), m = avg(f); return { win: avg(r.map(q => +q.won)) * 100, far: m, se: Math.sqrt(avg(f.map(x => (x - m) ** 2)) / r.length), fight: avg(r.filter(q => q.won).map(q => q.bossT)) }; };
const by = new Map<string, Res[]>(); for (const r of out) by.set(r.tag, [...(by.get(r.tag) ?? []), r]); const pct = (v: number) => (v > 0 ? '+' : '') + v.toFixed(0);
const rows = list.map(b => { const c = sum(by.get(key(b.p, BASE[b.id] ?? []))!), g = sum(by.get(b.id)!); return { b, dw: g.win - c.win, df: (g.far - c.far) * 100, z: (g.far - c.far) / Math.hypot(g.se, c.se), fight: g.fight, was: c.fight }; }).sort((a, b) => b.df - a.df);
console.log('blessing            patron  slot     progress  wins   sure  boss fight'); for (const r of rows) console.log(`${r.b.name.padEnd(19)} ${r.b.p.padEnd(7)} ${r.b.slot.padEnd(8)} ${pct(r.df).padStart(6)}   ${pct(r.dw).padStart(5)}  ${r.z.toFixed(1).padStart(5)}  ${r.was.toFixed(0)}s to ${r.fight.toFixed(0)}s   ${r.b.id}`);
console.log('without: ' + [...ctl].map(k => { const c = sum(by.get(k)!); return `${k} ${c.win.toFixed(0)}% ${c.fight.toFixed(0)}s`; }).join(' | ')); console.log(`${out.length} runs in ${((performance.now() - t0) / 1000).toFixed(0)}s`);
