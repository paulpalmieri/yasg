// Rule checks that must always hold. usage: node tools/play/check.ts   (exits 1 on failure)
import { Sim, BOSS_AT, type Input } from '../../src/sim/sim.ts';
const none: Input = { mx: 0, mz: 0, ax: 0, az: 9, atk: false, cast: false, dash: false, wrath: false }; const bad: string[] = []; let n = 0; const ok = (c: boolean, s: string) => { n++; if (!c) bad.push(s); };
const settle = (S: Sim, t: number) => { for (let i = 0; i < t * 60; i++) { while (S.state === 'level' || S.state === 'relic') S.choose(0); S.p.hp = S.p.max; S.p.inv = 1; S.step(1 / 60, none); } };
for (let tier = 0; tier <= 9; tier++) { // the Abbot must reach every phase, and his ward must break, at every toll
  const S = new Sim(11 + tier, tier); S.quiet = true; settle(S, .1); S.t = BOSS_AT; settle(S, 3); const b = S.boss; ok(!!b, `toll ${tier}: no boss`); if (!b) continue;
  for (const phase of [1, 2]) { S.hurtFoe(b, 1e7, 'strike', { crit: false }); settle(S, .1); ok(b.phase === phase && b.gate, `toll ${tier}: stuck before phase ${phase} at ${(b.hp / b.max * 100).toFixed(2)}% health`); if (!b.gate) break; const h = b.hp; S.hurtFoe(b, 500, 'strike'); ok(b.hp === h, `toll ${tier}: hurt through the ward`); for (const e of S.en) if (e.bear && e.dead < 0) S.hurtFoe(e, 1e7, 'strike'); settle(S, .1); ok(!b.gate, `toll ${tier}: ward did not break in phase ${phase}`); }
  if (b.phase === 2) { S.hurtFoe(b, 1e7, 'strike'); ok(S.state === 'won', `toll ${tier}: killing the Abbot does not win`); }
}
// browsers never tick evenly, so the Abbot's health is never quite the same number twice
for (let i = 0; i < 400; i++) { const S = new Sim(i + 1, i % 10); S.quiet = true; settle(S, .05); S.t = BOSS_AT + i * .000137; settle(S, 2.4); const b = S.boss!; S.hurtFoe(b, 1e7, 'strike'); settle(S, .1); ok(b.gate, `uneven clock ${i}: the Abbot stuck at ${(b.hp / b.max * 100).toFixed(2)}%`); }
// a run opens in play with a moment of calm; the first level is a choice between three patrons' strikes
for (let i = 0; i < 40; i++) { const S = new Sim(900 + i); S.quiet = true; ok(S.state === 'play' && !S.offers.length && !S.build.size, `run ${i}: starts with a choice`); for (let k = 0; k < 80; k++) { S.step(1 / 60, none); } ok(!S.en.length, `run ${i}: a foe in the first 1.3 s`); S.pend = 1; for (let k = 0; k < 90 && S.state === 'play'; k++) { S.p.hp = S.p.max; S.step(1 / 60, none); } ok(S.state === 'level' && S.offers.length === 3 && S.offers.every(o => o.boon?.slot === 'strike') && new Set(S.offers.map(o => o.boon!.p)).size === 3, `run ${i}: first choice is ${S.offers.map(o => `${o.boon?.id}/${o.boon?.slot}`)}`); }
console.log(bad.length ? bad.join('\n') : `${n} checks passed`); process.exit(bad.length ? 1 : 0);
