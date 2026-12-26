// Checks of the Exorcist: what a strike throws, every talent with it and without it, and the limits. usage: node tools/play/exorcist.ts   (exits 1 on failure)
import { Sim, type Input } from '../../src/sim/sim.ts';
import { THROWN } from '../../src/sim/exorcist.ts';
import { DUET, PAIRS, type ArmId } from '../../src/sim/arms.ts';
import { GIFTS, KIN, SILVER } from '../../src/sim/ways.ts';
import { SILVERS } from './builds.ts';

let n = 0; const bad: string[] = [];
const ok = (q: unknown, s: string) => { n++; if (!q && bad.length < 40) bad.push(s); };
const near = (a: number, b: number, part = .03) => Math.abs(a - b) <= Math.abs(b) * part;
const none: Input = { mx: 0, mz: 0, ax: 0, az: 9, atk: false, dash: false, cast: false, wrath: false };
/** What a talent is worth with all its ranks. */ const top = (id: string) => GIFTS.get(id)!.v!.at(-1)!;
const B = SILVER.bolt, M = SILVER.mirror, H = SILVER.hand;

/** A quiet field: nobody comes, nobody strikes, nothing is critical, every enemy stays where it is put, and all that happens is written down. */
const field = (got: string[] | null, hz = 60, arm: ArmId = 'g_sword') => {
  const S = new Sim(21, 0, {}, null as any, got ? { way: 'exorcist', got } : null, arm) as any, seen: any[] = [], emit = S.emit.bind(S);
  S.quiet = true; S.pc.clear(); S.propAt = () => null; S.touch = () => []; S.t = 60; S.en.length = 0; S.p.xp = -1e9; S.crit = () => 0; S.power = () => 1;
  S.emit = (k: string, x: number, z: number, o: any = {}) => { seen.push({ t: S.t, k, x, z, ...o }); emit(k, x, z, o); };
  const foe = (x: number, z = 0, hp = 1e6, id = 'skel') => { const e = S.spawn(id, '', true); e.x = S.p.x + x; e.z = S.p.z + z; e.hp = e.max = hp; e.poise = 1e6; e.at = [e.x, e.z]; e.st = 'chase'; return e; };
  const step = (I: Partial<Input> = {}) => {
    S.spawnT = S.throngT = S.waveN = S.shrineN = S.eliteN = 99; S.p.inv = 9;
    for (const e of S.en) if (e.dead < 0 && e.at) { [e.x, e.z] = e.at; e.kx = e.kz = 0; e.cd = 9; e.st = 'chase'; e.speed = 0; }
    S.step(1 / hz, { ...none, ax: S.p.x + 200, az: S.p.z, ...I });
  };
  const run = (t: number, I: Partial<Input> = {}) => { for (let k = 0; k < Math.round(t * hz); k++) step(I); };
  /** One bolt from here, that way, as if thrown. */
  const bolt = (x: number, z: number, a = Math.PI / 2, o: any = {}) => S.silver.add({ x: S.p.x + x, z: S.p.z + z, a, ...o });
  const mirror = (x: number, z = 0) => { S.silver.judged(S.p.x + x, S.p.z + z); return S.silver.mirrors.at(-1); };
  const of = (k: string, src?: string) => seen.filter(q => q.k === k && (!src || q.src === src));
  /** Damage of each hit, in order. */ const hits = (src: string) => of('hit', src).map(q => q.d as number);
  return { S, X: S.silver, p: S.p, seen, foe, step, run, bolt, mirror, of, hits };
};
/** The mean damage of the `k`th hit over many throws: a single one is a throw of dice. */
const mean = (got: string[], src: string, k: number, set: (q: ReturnType<typeof field>) => void) => { let s = 0, m = 0; const q = field(got); for (let i = 0; i < 60; i++) { q.seen.length = 0; q.S.en.length = 0; q.X.bolts.length = 0; q.X.mirrors.length = 0; set(q); q.run(1.2); const d = q.hits(src)[k]; if (d) { s += d; m++; } } return m ? s / m : 0; };

{ // the heart: every strike throws, the third throws three
  const q = field(null); q.foe(120); q.run(2, { atk: true }); ok(!q.of('silverthrow').length && !q.X.bolts.length, 'silver flies without the class'); q.mirror(50); ok(!q.X.mirrors.length, 'a mirror without the class');
  const a = field([]); a.run(3, { atk: true }); const t = a.of('silverthrow').map(e => e.n).slice(0, 6).join(); ok(t === '1,1,3,1,1,3', `strikes throw ${t}`);
}
{ // a bolt goes for whom you aim at, then for a second enemy, and no third
  const q = field([]), a = q.foe(120, 10), b = q.foe(180, 70), c = q.foe(200, -60); q.X.swung(false, Math.PI / 2); q.run(2);
  const s = q.of('silverhit').map(e => e.en); ok(s.length === 2 && s[0] === a.id && s[1] !== a.id && [b.id, c.id].includes(s[1]), `one bolt hits ${s.length} times`); ok(q.of('bounce').length === 1 && q.of('boltgone').length === 1 && !q.X.bolts.length, 'a bolt does not end after its bounce');
  /* three at once go for three enemies */ const w = field([]); w.foe(120, -30); w.foe(130, 0); w.foe(120, 30); w.X.swung(true, Math.PI / 2); w.run(.35); ok(new Set(w.of('silverhit').filter(e => !e.n).map(e => e.en)).size === 3, 'three bolts do not share three enemies between them');
  /* nobody there: it flies as far as it says */ const e = field([]), b0 = e.bolt(0, 0), x0 = b0.x; e.run(2); ok(near(b0.x - x0, B.far, .04), `a bolt flies ${b0.x - x0}`);
}
{ // alone with one enemy it flies past, comes round and hits again for less
  const q = field([]), e = q.foe(110); q.X.swung(false, Math.PI / 2); let past = 0; for (let i = 0; i < 90; i++) { q.step(); for (const b of q.X.bolts) if (b.n) past = Math.max(past, b.x - e.x); }
  const t = q.of('silverhit'); ok(t.length === 2 && t.every(h => h.en === e.id), `a lone enemy is hit ${t.length} times`); ok(past > 14 && past < 90, `it flies ${past.toFixed(0)} past him`); ok(t[1]?.t - t[0]?.t < .6, `it takes ${(t[1]?.t - t[0]?.t).toFixed(2)} s to come back`);
  const f = (q: any) => { q.foe(110); q.X.swung(false, Math.PI / 2); }, r = mean([], 'silver', 1, f) / mean([], 'silver', 0, f); ok(near(r, B.alone * B.fade, .08), `the second hit on a lone enemy does ${r.toFixed(2)}`);
  /* the same for a big one */ const g = field(['a_bounce', 'a_bounce']); g.foe(130, 0, 1e6, 'brute'); g.X.swung(false, Math.PI / 2); g.run(3); ok(g.of('silverhit').length === 4, `a giant is hit ${g.of('silverhit').length} times of 4`);
}
{ // Judgment leaves a mirror, and only one
  const q = field([]); q.p.casts = 1; q.step({ cast: true, ax: q.p.x + 90, az: q.p.z }); q.run(.8); const m = q.X.mirrors[0]; ok(q.X.mirrors.length === 1 && Math.abs(m.x - q.p.x - 90) < 8, 'a Judgment leaves no mirror where it fell'); q.mirror(-80); ok(q.X.mirrors.length === 1 && q.of('mirrorgone').length === 1, 'two mirrors stand without Second Mirror');
  q.run(M.last - .2); ok(q.X.mirrors.length === 1, 'a mirror goes too soon'); q.run(.4); ok(!q.X.mirrors.length && q.of('mirrorgone').at(-1).broke === false, 'a mirror stands for ever');
}
{ // one goes in, three come out, each towards somebody
  const q = field([]); q.foe(200, -50); q.foe(210, 0); q.foe(200, 50); q.mirror(80); q.run(.3); q.bolt(20, 0); q.run(.16); const t = q.of('through'); ok(t.length === 1 && t[0].n === 3 && q.X.bolts.length === 3 && q.X.bolts.every((b: any) => b.lit), `out of a mirror come ${q.X.bolts.length}`); q.run(.4); ok(new Set(q.of('silverhit').filter(e => !e.n).map(e => e.en)).size === 3, 'the three do not go for three enemies'); q.run(2); ok(q.of('through').length === 1, 'a bolt goes through the same mirror twice');
  /* the air is full: it goes on as it was and is not lost */ const f = field([]); f.mirror(80); f.run(.3); for (let i = 0; i < SILVER.cap - 1; i++) f.bolt(-300, i * 9, -Math.PI / 2); const b = f.bolt(40, 0); f.run(.12); ok(f.X.bolts.length <= SILVER.cap && f.X.bolts.includes(b), 'a bolt is lost in a mirror when the air is full');
}
const shot = (q: any) => { q.foe(110); q.foe(150, 60); q.foe(110, 120); q.foe(50, 90); q.bolt(20, 0); };
{ const r = mean(['a_heavy', 'a_heavy', 'a_heavy'], 'silver', 0, shot) / mean([], 'silver', 0, shot); ok(near(r, 1 + top('a_heavy') / 100, .06), `Heavy Silver: ${r.toFixed(2)}`); }
{ const a = field(['a_quick', 'a_quick', 'a_quick']).S.atkSpeed() - field([]).S.atkSpeed(); ok(near(a, top('a_quick') / 100), `Quick Wrist: ${a}`); }
{ const go = (got: string[]) => { const q = field(got), b = q.bolt(0, 0), x = b.x; q.run(3); return b.x - x; }, r = go(['a_far', 'a_far']) / go([]); ok(near(r, 1 + top('a_far') / 100, .05), `Long Throw: ${r.toFixed(2)}`); }
{ // Ricochet: on through the crowd, not back and forth between two
  const go = (got: string[]) => { const q = field(got); q.foe(100); q.foe(160, 40); q.foe(110, 100); q.foe(50, 60); q.foe(30, 130); q.bolt(30, 0); q.run(3); return q.of('silverhit').map(e => e.en); }, a = go([]), b = go(['a_bounce']), c = go(['a_bounce', 'a_bounce']); ok(a.length === 2 && b.length === 3 && c.length === 4, `Ricochet: ${a.length}, ${b.length}, ${c.length} hits`); ok(new Set(c).size === 4, `four hits on ${new Set(c).size} enemies`);
}
{ const go = (got: string[]) => { const q = field(got); q.foe(100, 0, 1); q.bolt(30, 0); q.run(1); return q.of('splinters').reduce((s, e) => s + e.n, 0); }; ok(go([]) === 0 && go(['a_split']) === 2 && go(['a_split', 'a_split']) === 3, 'Splinters break into the wrong number'); const q = field(['a_split', 'a_split']); q.foe(100); q.bolt(30, 0); q.run(1); ok(!q.of('splinters').length, 'a bolt breaks without a kill'); }
{ const q = field(['a_glass', 'a_glass']); q.mirror(80); q.run(M.last + top('a_glass') - .2); ok(q.X.mirrors.length === 1, 'Lasting Mirror does not last'); q.run(.4); ok(!q.X.mirrors.length, 'Lasting Mirror never ends'); }
{ const G = ['a_bounce', 'a_bounce'], r = mean([...G, 'a_gain', 'a_gain', 'a_gain'], 'silver', 3, shot) / mean(G, 'silver', 3, shot); ok(near(r, 1 + top('a_gain') / 100 * 3, .08), `Momentum after three bounces: ${r.toFixed(2)}`); }
{ // Off the Stone: a grave in the way turns it to the nearest enemy
  const go = (got: string[]) => { const q = field(got), st = { id: 'grave1', x: q.p.x + 120, z: q.p.z, r: 9, at: -1, a: 0 }; q.S.touch = (x: number, z: number) => Math.hypot(x - st.x, z - st.z) < 40 ? [st] : []; const e = q.foe(70, 90); q.bolt(40, 0); q.run(1); return { q, e }; }, a = go(['a_stone']), b = go([]);
  ok(a.q.of('offstone').length >= 1 && a.q.of('silverhit').some(h => h.en === a.e.id), 'Off the Stone: it does not turn to the enemy'); ok(!b.q.of('offstone').length && !b.q.of('silverhit').length, 'bolts bounce off graves without Off the Stone');
  const st = (q: any) => { const s = { id: 'grave1', x: q.p.x + 120, z: q.p.z, r: 9, at: -1, a: 0 }; q.S.touch = (x: number, z: number) => Math.hypot(x - s.x, z - s.z) < 40 ? [s] : []; q.foe(70, 90); q.bolt(40, 0); }, r = mean(['a_stone'], 'silver', 0, st) / mean([], 'silver', 0, shot); ok(near(r, SILVER.stone, .08), `Off the Stone hits ${r.toFixed(2)} as hard`);
  /* the ring of the Abbot turns them too, and between two graves nothing bounces for ever */ const w = field(['a_stone']); w.S.arena = { x: w.p.x, z: w.p.z }; w.S.rim = 200; w.bolt(100, 0); w.run(.6); ok(w.of('offstone').length >= 1 && w.X.bolts.every((b: any) => Math.hypot(b.x - w.p.x, b.z - w.p.z) < 206), 'the ring lets bolts out');
  const t = field(['a_stone']); t.S.touch = (x: number) => [{ id: 'grave1', x: t.p.x + (x > t.p.x + 60 ? 120 : 0), z: t.p.z, r: 20, at: -1, a: 0 }]; t.bolt(60, 0); t.run(8); ok(t.of('offstone').length <= 4 && !t.X.bolts.length, `a bolt bounces ${t.of('offstone').length} times between two graves`);
}
{ const S = ['a_split', 'a_split'], chips = (q: any) => { q.foe(100, 0, 1); for (let i = -4; i < 5; i++) q.foe(150, i * 18); q.bolt(30, 0); }, r = mean([...S, 'a_sharp', 'a_sharp', 'a_sharp'], 'chip', 0, chips) / mean(S, 'chip', 0, chips); ok(near(r, 1 + top('a_sharp') / 100, .12), `Sharp Splinters: ${r.toFixed(2)}`); }
{ const q = field(['a_two']); q.mirror(80); q.mirror(-80); ok(q.X.mirrors.length === 2 && q.S.maxCast === 2 && field([]).S.maxCast === 1, 'Second Mirror: not two mirrors or not two Judgments'); q.mirror(0, 80); ok(q.X.mirrors.length === 2, 'Second Mirror: three stand'); }
{ // Catch: it comes home from wherever it ends, and the next third strike throws what you hold
  const q = field(['a_catch']); q.foe(110); q.foe(160, 50); q.bolt(20, 0); q.run(2.5); ok(q.X.hand === 1 && q.X.caught === 1 && q.of('silvercaught').length === 1 && !q.X.bolts.length, `Catch: ${q.X.hand} in the hand`); q.bolt(0, 0); q.run(2.5); ok(q.X.hand === 2, 'a bolt that hits nobody does not come home'); q.X.swung(false, 0); ok(q.X.hand === 2, 'a first strike throws the hand'); q.X.swung(true, 0); ok(q.X.hand === 0 && q.of('silverthrow').at(-1).n === 5 && q.of('handout').length === 1, 'the third strike does not throw what you hold');
  const m = field(['a_catch']); for (let i = 0; i < 12; i++) m.bolt(0, 0, i); m.run(3); ok(m.X.hand === H.most, `a hand holds ${m.X.hand}`); const o = field([]); o.bolt(0, 0); o.run(2.5); ok(!o.X.hand, 'bolts come home without Catch');
  /* you run away from it, and it still finds you */ const r = field(['a_catch']); r.bolt(0, 0); r.run(4, { mx: -1 }); ok(r.X.hand === 1, 'a bolt does not catch up with a running hero');
}
{ const go = (got: string[], k: number) => { const q = field(got), e = q.foe(100); q.foe(100, 20); for (let i = 0; i < k; i++) { q.bolt(60, 0, Math.PI / 2, { b: 0 }); q.run(.3); } return [q.of('woundopen').length, q.hits('wound').length, q.hits('wound')[0] ?? 0, e.silver?.n ?? 0]; }, n = SILVER.wound.n, a = go(['a_wound', 'a_wound'], n), b = go(['a_wound', 'a_wound'], n - 1), c = go([], n); ok(a[0] === 1 && a[1] === 2 && near(a[2], top('a_wound') * (1 + KIN / 100), .1), `Silver Wound: ${a}`); ok(b[0] === 0 && b[3] === n - 1 && c[0] === 0, `Silver Wound opens too early: ${b}, ${c}`); }
{ const go = (got: string[], crit: number) => { const q = field(got); q.S.crit = () => crit; q.foe(100); q.bolt(30, 0); q.run(1); return q.of('splinters').length; }; ok(go(['a_split', 'a_crit'], 1) > 0 && go(['a_split'], 1) === 0 && go(['a_split', 'a_crit'], 0) === 0, 'Fault Lines does not break on critical hits'); }
{ const go = (got: string[]) => { const q = field(got); q.mirror(40); q.run(.5); q.p.dashes = 1; q.step({ dash: true, mx: 1 }); q.run(.2); return { q, n: q.X.bolts.length, d: q.p.dashes }; }, a = go(['a_step']), b = go([]); ok(a.n === SILVER.ring.n && !a.q.X.mirrors.length && a.q.of('mirrorgone').at(-1)?.broke === true, `Through the Glass: ${a.n} bolts`); ok(a.d >= 1 && b.d < 1 + a.d, `Through the Glass: ${a.d} dashes left, ${b.d} without`); ok(!b.n && b.q.X.mirrors.length === 1, 'a dash breaks a mirror without the talent'); }
{ const q = field(['a_catch', 'a_deep', 'a_deep', 'a_deep']); for (let i = 0; i < 20; i++) q.bolt(0, 0, i); q.run(3); ok(q.X.hand === H.most + top('a_deep'), `Deep Pockets hold ${q.X.hand}`); }
{ // Silver Skin counts what is in the air
  const go = (got: string[], k: number) => { const q = field(got); for (let i = 0; i < k; i++) q.bolt(0, 0, i); q.p.inv = q.p.inv2 = 0; q.p.act = 'move'; q.p.hp = q.p.max = 1000; q.S.strikeMe(100, 'skel', q.p.x + 10, q.p.z); return 1000 - q.p.hp; }, G = ['a_skin', 'a_skin'], r = go(G, 3) / go([], 3); ok(near(r, 1 - top('a_skin') / 100, .02) && go(G, 2) === go([], 2), `Silver Skin: ${r.toFixed(2)}`);
}
{ const go = (got: string[]) => { const q = field(['a_split', 'a_split', ...got]); q.foe(100, 0, 1); for (let i = -4; i < 5; i++) q.foe(150, i * 22); q.bolt(30, 0, Math.PI / 2, { b: 0 }); q.run(2); return q.of('silverhit').filter(e => e.of === 'shard').length; }, a = go([]), b = go(['a_fine']), c = go(['a_fine', 'a_fine']); ok(a > 0 && b > a && c > b && c <= a * 3, `Bouncing Splinters: ${a}, ${b}, ${c} hits`); }
{ const glass = (q: any) => { q.foe(200); q.mirror(80); for (let i = 0; i < 14; i++) q.step(); q.bolt(30, 0); }, r = mean(['a_shine', 'a_shine'], 'silver', 0, glass) / mean([], 'silver', 0, glass); ok(near(r, 1 + top('a_shine') / 100, .06), `Polished: ${r.toFixed(2)}`); const two = field(['a_shine', 'a_shine', 'a_two']); two.mirror(60); two.mirror(130); two.run(.3); two.bolt(20, 0); two.run(.36); ok(two.of('through').length > 1 && two.X.bolts.every((b: any) => near(b.d, 1 + top('a_shine') / 100)), 'Polished counts twice behind two mirrors'); }
{ // the elements: Cold Silver for all his silver, Live Wire for lightning
  const deal = (got: string[], src: string) => { const q = field(got), e = q.foe(60); q.S.rnd = () => .5; q.S.hurtFoe(e, 1000, src); return q.hits(src)[0]; };
  for (const k of [0, 1, 2, 3]) { const cold = Array(k).fill('a_frost'), live = Array(k).fill('a_spark'), c = k ? GIFTS.get('a_frost')!.v![k - 1] : 0, s = k ? GIFTS.get('a_spark')!.v![k - 1] : 0; for (const src of THROWN) ok(deal(cold, src) === 1000 + (KIN + c) * 10 && deal(live, src) === 1000 + KIN * 10, `Cold Silver ${k}: ${src} deals ${deal(cold, src)}`); ok(deal(cold, 'ice') === 1000 + (KIN + c) * 10 && deal(live, 'zap') === 1000 + s * 10 && deal(cold, 'zap') === 1000 && deal([...cold, ...live], 'strike') === 1000, `Live Wire ${k}: lightning deals ${deal(live, 'zap')}, ice ${deal(cold, 'ice')}`); }
}
{ // the swords
  const D = DUET.exorcist, P = PAIRS.exorcist, says = (t: string, s: string, q: boolean) => ok(q && t.includes(s), `a card of a sword is wrong about "${s}"`); says(P.g_sword.text, '30% more damage', D.g_sword.hit === .3); says(P.g_even.text, 'two more bolts', D.g_even.more === 2); says(P.g_hush.text, 'eight bolts', D.g_hush.n === 8);
  /** A real strike of the sword, held for so long if it is the Claymore, and what is in the air right after it. */ const go = (arm: ArmId, held = 1, third = true, hand = 0, got: string[] = []) => { const q = field(got, 60, arm); q.X.hand = hand; if (third) { q.p.combo = 2; q.p.comboT = 2; } for (let k = 0; k < 300 && !q.of('silverthrow').length; k++) q.step({ atk: arm === 'g_hush' ? q.p.load < held : !k }); return { q, B: q.X.bolts as any[], t: q.of('silverthrow')[0] }; };
  const a = go('g_sword'), b = go('g_sword', 1, false); ok(a.B.length === 3 && a.B.every(x => x.d === 1.3 && x.heavy) && b.B.length === 1 && b.B[0].d === 1, `Heavy Throw: ${a.B.map(x => x.d)}, a first strike ${b.B.map(x => x.d)}`);
  const c = go('g_even'), d = go('g_even', 1, false); ok(c.B.length === 5 && c.B.every(x => x.d === 1) && c.t.n === 5 && d.B.length === 1, `Handful of Silver: a lunge throws ${c.B.length}, a cut ${d.B.length}`);
  const e = go('g_hush', 1), f = go('g_hush', .3); ok(e.B.length === 11 && e.t.ring && f.B.length === 3 && !f.t.ring, `Shatter Ring: ${e.B.length} bolts, not held to the end ${f.B.length}`); const ways = e.B.slice(3).map(x => Math.round((x.a - e.q.p.a) / Math.PI * 180) % 360); ok(new Set(ways).size === 8 && Math.max(...ways) - Math.min(...ways) >= 314, `Shatter Ring flies ${ways}`);
  /* what was caught goes once more, exactly as many as there were */ for (const h of [1, 2, 3]) for (const [arm, base, more] of [['g_sword', 3, 1.3], ['g_even', 5, 1], ['g_hush', 3, 1]] as const) { const g = go(arm, .3, true, h, ['a_catch']), old = g.B.filter(x => x.old); ok(g.B.length === base + h && old.length === h && old.every(x => near(x.d, H.part * more)) && g.B.filter(x => !x.old).every(x => x.d === more), `Catch: ${h} caught with ${arm}: ${g.B.map(x => x.d)}`); }
}
{ // Full Hand: the next strike is a third strike, whatever the count
  const go = (got: string[]) => { const q = field(['a_catch', 'a_deep', ...got]); q.X.hand = q.X.holds; q.run(.6, { atk: true }); return [q.of('silverthrow')[0]?.third, q.of('silverthrow')[0]?.n, q.X.holds]; }, a = go(['a_full']), b = go([]); ok(a[0] === true && a[1] === B.fan + (a[2] as number), `Full Hand: ${a}`); ok(b[0] === false && b[1] === 1, `without Full Hand: ${b}`);
  /* and it chains: with enough to bounce off, strike after strike is a third one */ const chain = (got: string[]) => { const q = field(got); for (let i = 0; i < 24; i++) q.foe(50 + i % 6 * 28, (Math.floor(i / 6) - 1.5) * 34); q.run(16, { atk: true }); const t = q.of('silverthrow').filter(e => e.t > 69); return [t.filter(e => e.third).length / t.length, t.reduce((s, e) => s + e.n, 0) / t.length]; }, h = chain(SILVERS.hand), k = chain([]); ok(h[0] > k[0] + .03 && h[1] > 3.3 && k[1] < 2, `with the whole hand ${(h[0] * 100).toFixed(0)}% are third strikes and one throws ${h[1].toFixed(1)}, bare ${(k[0] * 100).toFixed(0)}% and ${k[1].toFixed(1)}`);
}
{ // Silver Rain: on and on, but not for ever, and only while Wrath lasts
  const go = (got: string[], w: number) => { const q = field(got); for (let i = 0; i < 12; i++) q.foe(60 + i % 4 * 40, (Math.floor(i / 4) - 1) * 40); q.p.wrath = w; q.bolt(20, 0); q.run(Math.max(.1, Math.min(w, 5))); const a = q.of('bounce').length; q.p.wrath = 0; q.run(9); return [a, q.X.bolts.length, q.of('bounce').length]; }, a = go(['a_rain'], 6), b = go([], 6), c = go(['a_rain'], .3); ok(a[0] > 8 && a[2] <= 17 && b[0] === 1, `Silver Rain: ${a[0]} bounces, ${b[0]} without`); ok(!a[1] && !c[1] && c[2] < a[2], 'bolts bounce on when Wrath is over');
}
{ const go = (got: string[]) => { const q = field(got); let k = 0; for (let i = 0; i < 1200; i++) { q.S.en.length = 0; const e = q.foe(30); q.X.strike({ ...q.bolt(0, 0) }, e); q.X.bolts.length = 0; } for (const h of q.of('silverhit')) if (h.crit) k++; return k / 1200; }, a = go(['a_eye', 'a_eye', 'a_eye']), b = go([]); ok(b === 0 && near(a, top('a_eye') / 100, .3), `Keen Eye: ${(a * 100).toFixed(1)}% critical`); }
{ // Line of Light: it burns who stands in it, and splits who crosses it
  const go = (got: string[]) => { const q = field(['a_two', ...got]), e = q.foe(100, 0), f = q.foe(100, 90); q.mirror(40); q.mirror(170); q.run(2); return { q, on: q.S.m.by.ray ?? 0, off: f.hp === f.max, e }; }, a = go(['a_beam']), b = go([]); ok(a.on > 0 && a.off && !b.on, `Line of Light burns for ${a.on}`); const c = (got: string[]) => { const q = field(['a_two', ...got]); q.mirror(40); q.mirror(200); q.run(.3); q.bolt(120, -60, 0); q.run(.3); return [q.X.bolts.length, q.of('halved').length]; }; ok(c(['a_beam']).join() === '2,1' && c([]).join() === '1,0', `a bolt across the beam becomes ${c(['a_beam'])}`);
}
{ // Comet: three bounces, then through everybody once and home
  const all = ['a_bounce', 'a_bounce', 'a_catch', 'a_deep', 'a_full'], go = (got: string[]) => { const q = field([...all, ...got]); for (let i = 0; i < 5; i++) q.foe(60 + i * 30, i % 2 * 24); q.bolt(20, 0); q.run(4); return q; }, a = go(['a_comet']), b = go([]); ok(a.of('cometup').length === 1 && !b.of('cometup').length, `Comet: ${a.of('cometup').length}`); const at = a.of('cometup')[0]?.t, m = a.of('silverhit').filter(e => e.of === 'comet'); ok(m.length > 2 && a.of('silverhit').filter(e => e.of !== 'comet').length === 4, `a comet hits ${m.length} after ${a.of('silverhit').length - m.length}`); ok(a.X.hand === 1 && !a.X.bolts.length && a.of('silvercaught')[0]?.t - at < 3, 'a comet does not come home');
  const per = new Map<number, number>(); for (const e of m) per.set(e.en, (per.get(e.en) ?? 0) + 1); ok(Math.max(...per.values()) <= 2, 'a comet hits the same enemy more than out and back'); /* alone with a great one, it does not fly off without him */ const l = field([...all, 'a_comet']); l.foe(120, 0, 1e6, 'brute'); l.bolt(40, 0); l.run(4); ok(l.of('silverhit').some(e => e.of === 'comet'), 'a comet misses the only enemy there is');
}
{ // A Thousand Splinters: they break again, and it ends
  const go = (got: string[]) => { const q = field(['a_split', 'a_split', 'a_crit', ...got]); for (let i = 0; i < 60; i++) q.foe(60 + i % 10 * 16, (Math.floor(i / 10) - 2.5) * 16, 1); q.bolt(20, 0); let most = 0; for (let i = 0; i < 360; i++) { q.step(); most = Math.max(most, q.X.bolts.length); } return { dead: q.of('hit', 'chip').filter(h => h.last).length, most, left: q.X.bolts.length }; }, a = go(['a_dust']), b = go([]); ok(a.dead > b.dead * 2 && a.dead > 12, `A Thousand Splinters: ${a.dead} dead, ${b.dead} without`); ok(a.most <= SILVER.cap && !a.left, `splinters: ${a.most} at once, ${a.left} left over`);
}
{ // Echo: in at one, out of all three
  const go = (got: string[]) => { const q = field(['a_two', 'a_beam', ...got]); q.mirror(80, 0); q.mirror(-60, 100); q.mirror(-60, -100); q.run(.3); const m = q.X.mirrors[0]; q.X.add({ x: m.x - 50, z: m.z + (m.z > q.p.z + 9 ? 50 : 0), a: m.z > q.p.z + 9 ? Math.PI * .75 : Math.PI / 2, glass: q.X.beams.map(([a, b]: any) => -(a.id * 1000 + b.id)) }); q.run(.15); return [q.X.mirrors.length, q.of('through').length, q.X.bolts.length]; }, a = go(['a_echo']), b = go([]); ok(a.join() === '3,3,9', `Echo: ${a}`); ok(b[0] === 2 && b[1] === 1 && b[2] === 3, `without Echo: ${b}`);
}
{ // the ring of the Abbot: a mirror never stands outside it
  const q = field([]); q.S.arena = { x: q.p.x, z: q.p.z }; q.S.rim = 220; for (let i = 0; i < 12; i++) { const m = q.mirror(Math.sin(i) * 400, Math.cos(i) * 400); ok(Math.hypot(m.x - q.p.x, m.z - q.p.z) < 220 - M.r + .1, 'a mirror stands in the wall of the ring'); }
}
for (const id of ['hand', 'dust', 'glass']) { // whole builds in a thick crowd that is replaced as fast as it dies, with Wrath on and off
  const q = field(SILVERS[id]), X = q.X, born = new Map<number, number>(); let most = 0, old = 0; q.S.crit = () => .5; for (let i = 0; i < 60 * 24; i++) { while (q.S.en.filter((e: any) => e.dead < 0).length < 70) q.foe((q.S.rnd() - .5) * 360, (q.S.rnd() - .5) * 360, q.S.rnd() < .7 ? 5 : 400); if (i % 400 === 0) q.p.wrath = 3; if (i % 90 === 0) q.mirror((q.S.rnd() - .5) * 260, (q.S.rnd() - .5) * 260); q.step({ atk: true, dash: i % 150 === 0, mx: Math.sin(i / 40), mz: Math.cos(i / 40) }); most = Math.max(most, X.bolts.length); for (const b of X.bolts) { if (!born.has(b.id)) born.set(b.id, q.S.t); old = Math.max(old, q.S.t - born.get(b.id)!); } }
  ok(most <= SILVER.cap && most > 20, `${id}: ${most} in the air`); ok(old < 14, `${id}: a bolt lives ${old.toFixed(1)} s`); ok(X.bolts.every((b: any) => Number.isFinite(b.x + b.z + b.a + b.d)), `${id}: a bolt is nowhere`); q.p.wrath = 0; q.S.en.length = 0; q.run(10); ok(!X.bolts.length, `${id}: ${X.bolts.length} still fly after ten seconds`);
}
{ // the same at any frame rate
  /* one fight is a throw of dice, for a bolt that misses by a hair changes everything after it: eight different crowds */ const go = (hz: number, got: string[]) => { let s = 0; for (let k = 0; k < 8; k++) { const q = field(got, hz); for (let i = 0; i < 16; i++) q.foe(60 + i % 4 * 36 + Math.sin(i * 7 + k) * 12, (Math.floor(i / 4) - 1.5) * 40 + Math.cos(i * 5 + k * 3) * 12); for (let m = 0; m < 3; m++) { q.mirror(100, 20); q.run(1.6, { atk: true }); } for (const w of ['silver', 'chip', 'meteor', 'wound', 'ray']) s += q.S.m.by[w] ?? 0; } return s / 8; };
  for (const id of ['bare', 'hand', 'dust', 'glass']) { const [a, b, c] = [30, 60, 144].map(hz => go(hz, SILVERS[id])); ok(Math.max(a, b, c) / Math.min(a, b, c) < 1.45, `${id}: 30, 60 and 144 steps a second do ${[a, b, c].map(Math.round)}`); }
}
{ // an end in the middle of it all, and a new run
  for (const id of ['hand', 'glass']) { const q = field(SILVERS[id]); for (let i = 0; i < 20; i++) q.foe(60 + i % 5 * 30, (i / 5 | 0) * 30 - 50); q.mirror(80); q.p.wrath = 1; q.run(1.2, { atk: true }); for (let i = 0; i < 90 && q.X.bolts.length < 4; i++) q.step({ atk: true }); ok(q.X.bolts.length > 3, `${id}: nothing flies`); q.p.inv = q.p.inv2 = 0; q.p.act = 'move'; q.p.hp = 1; q.S.stays = []; q.S.strikeMe(1e6, 'skel', q.p.x + 9, q.p.z); ok(q.S.state === 'dead', `${id}: he does not die`); const was = q.S.m.by.silver; q.run(12); ok(!q.X.bolts.length && !q.X.mirrors.length && q.S.m.by.silver === was, `${id}: his silver goes on after his death`); }
  const S = new Sim(4, 0, {}, null as any, { way: 'exorcist', got: SILVERS.hand }) as any; ok(S.silver.on && !S.silver.hand && !S.silver.bolts.length && !S.silver.mirrors.length && !S.silver.full && !new Sim(4).silver.on, 'a new run remembers the last one');
}
if (bad.length) { console.error(bad.join('\n')); console.error(`${bad.length} of ${n} failed`); process.exit(1); } console.log(`${n} checks of the Exorcist passed`);
