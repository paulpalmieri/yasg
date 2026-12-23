import { parentPort } from 'node:worker_threads';
import { Sim, BOSS_AT, gateHp } from '../../src/sim/sim.ts';
import { Bot, SKILLS } from '../../src/sim/bot.ts';
export interface Job { bot: string; seed: number; oath?: string; patron?: string; tier?: number }
export function run(j: Job) {
  const S = new Sim(j.seed, j.oath ?? 'blade', j.tier ?? 0), B = new Bot({ ...SKILLS[j.bot], patron: j.patron as any }, j.seed); S.quiet = true; let wait = 0, peak = 0, sum = 0, n = 0; let guard = 0; const dps: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
  while (S.state !== 'dead' && S.state !== 'won' && S.t < 720 && guard++ < 60000) { if (S.state === 'level' || S.state === 'relic') { const c = B.choose(S); if (c < 0) S.reroll(); else S.choose(c); continue; } S.step(1 / 60, B.input(S)); const bo = S.boss; wait = bo && !bo.gate && bo.phase < 2 && bo.hp <= gateHp(bo) ? wait + 1 : 0; if (n % 30 === 0) { const l = S.en.filter(e => e.dead < 0).length; peak = Math.max(peak, l); sum += l; } n++; }
  const m = S.m; const tot = Object.values(m.by).reduce((a, b) => a + b, 0); dps[0] = tot / S.t; return { ...j, won: S.state === 'won', t: S.t, boss: S.t >= BOSS_AT, bossLeft: S.boss ? Math.max(0, S.boss.hp / S.boss.max) : 1, bossT: Math.max(0, S.t - BOSS_AT), lvl: S.p.lvl, kills: S.p.kills, hits: m.hits, perfect: m.perfect, dashes: m.dashes, by: m.by, taken: m.taken, peak, avg: sum / Math.max(1, n / 30), relics: S.relics.size, build: [...S.build.keys()], focus: Math.max(...(['ember', 'storm', 'pale', 'martyr', 'grave'] as const).map(q => S.count(q))), jam: wait > 180, stuck: guard >= 60000, near: m.near / S.t };
}
export type Res = ReturnType<typeof run>;
parentPort?.on('message', (j: Job[]) => parentPort!.postMessage(j.map(run)));
