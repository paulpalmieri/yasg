// Checks of the Executioner: the falling blade, whom it executes, how a third strike throws it with each sword, every talent with it and without it, and the limits. usage: node tools/play/executioner.ts   (exits 1 on failure)
import { DUET, PAIRS, type ArmId } from '../../src/sim/arms.ts';
import { Sim, type Input } from '../../src/sim/sim.ts';
import { BLADE, GIFTS, WAY } from '../../src/sim/ways.ts';
import { AXES } from './builds.ts';

let n = 0; const bad: string[] = [];
const ok = (q: unknown, s: string) => { n++; if (!q && bad.length < 40) bad.push(s); };
const near = (a: number, b: number, part = .03) => Math.abs(a - b) <= Math.abs(b) * part + 1e-9;
const none: Input = { mx: 0, mz: 0, ax: 0, az: 9, atk: false, dash: false, cast: false, wrath: false };
/** What a talent is worth with all its ranks. */ const top = (id: string) => GIFTS.get(id)!.v!.at(-1)!;
/** All ranks of these. */ const all = (...L: string[]) => L.flatMap(id => Array(GIFTS.get(id)!.v?.length ?? 1).fill(id) as string[]);
const F = BLADE.fly, D = DUET.headsman, RIGHT = Math.PI / 2;

/** A quiet field: nobody comes, nobody strikes, nothing is critical, every enemy stays where it is put, and all that happens is written down. */
const field = (got: string[] | null, arm: ArmId = 'g_sword', hz = 60) => {
  const S = new Sim(21, 0, {}, null, got ? { way: 'headsman', got } : null, arm) as any, seen: any[] = [], emit = S.emit.bind(S);
  S.quiet = true; S.pc.clear(); S.propAt = () => null; S.touch = () => []; S.props = () => []; S.t = 60; S.en.length = 0; S.p.xp = -1e9; S.crit = () => 0; S.power = () => 1; S.rnd = () => .5;
  S.emit = (k: string, x: number, z: number, o: any = {}) => { seen.push({ k, x, z, ...o, t: S.t }); emit(k, x, z, o); };
  const foe = (x: number, z = 0, hp = 1e6, id = 'skel', max = hp) => { const e = S.spawn(id, '', true); e.x = S.p.x + x; e.z = S.p.z + z; e.hp = hp; e.max = max; e.poise = 1e6; e.at = [e.x, e.z]; e.st = 'chase'; return e; };
  const step = (I: Partial<Input> = {}) => {
    S.spawnT = S.throngT = S.waveN = S.shrineN = S.eliteN = 99; S.p.inv = 9;
    for (const e of S.en) if (e.dead < 0 && e.at) { [e.x, e.z] = e.at; e.kx = e.kz = 0; e.cd = 9; if (e.st !== 'stag') e.st = 'chase'; }
    S.step(1 / hz, { ...none, ax: S.p.x + 200, az: S.p.z, ...I });
  };
  const run = (t: number, I: Partial<Input> = {}) => { for (let k = 0; k < Math.round(t * hz); k++) step(I); };
  const X = S.axe, p = S.p;
  /** A Judgment that falls this far from him, now. */ const fall = (x: number, z = 0) => { S.judgment(p.x + x, p.z + z); return X.blades.at(-1); };
  /** A third strike that lands there and goes that way. */ const hit = (x = 40, a = RIGHT, big = 0, third = true) => X.closed(third, p.x + x, p.z, a, 44, big, false);
  const of = (k: string, src?: string) => seen.filter(q => q.k === k && (!src || q.src === src)), sum = (src: string, en?: number) => of('hit', src).filter(q => en === undefined || q.id === en).reduce((s, q) => s + q.d, 0);
  return { S, X, p, seen, foe, step, run, fall, hit, of, sum };
};
/** What one Judgment does to one enemy, and what one throw does. */
const fell = (got: string[], id = 'skel') => { const q = field(got), e = q.foe(60, 0, 1e6, id); q.fall(60); q.run(.6); return q.sum('cast', e.id); };
const flew = (got: string[], arm: ArmId = 'g_sword', big = 0, id = 'skel') => { const q = field(got, arm), b = q.fall(40); q.foe(140, 0, 1e6, id); q.seen.length = 0; q.hit(40, RIGHT, big); q.run(.3); void b; return q.sum('fly'); };

{ // the heart: Judgment leaves a blade, for eight seconds, and nobody else's does
  const o = field(null); o.S.judgment(60, 0); ok(!o.X.blades.length && !o.X.on, 'a blade without the class');
  const q = field([]); q.step({ cast: true, ax: q.p.x + 90, az: q.p.z }); let t = 0; while (!q.X.blades.length && t < 60) { q.step(); t++; } const b = q.X.blades[0]; ok(near(t / 60, BLADE.hit, .08), `it falls after ${(t / 60).toFixed(2)} s`); ok(b?.st === 'stand' && Math.abs(b.x - q.p.x - 90) < 12, 'it does not stand where it fell');
  q.run(BLADE.stay - .2); ok(q.X.blades.length === 1, 'it goes too soon'); q.run(.4); ok(!q.X.blades.length && q.of('bladegone').length === 1, 'it stands for ever');
  const w = field([]); w.fall(60); w.fall(-60); ok(w.X.blades.length === 1 && w.X.blades[0].x < w.p.x, 'two stand without Second Blade'); ok(near(fell([]), 42 * BLADE.part * (1 + (10) / 100), .05), `the fall does ${fell([])}`);
}
{ // it is called: a dash does not take it back
  const q = field([]); q.step({ cast: true, ax: q.p.x + 90, az: q.p.z }); q.run(.1); q.step({ dash: true, mx: -1 }); q.run(.4); const b = q.X.blades; ok(b.length === 1 && q.of('blade').length === 1 && Math.abs(b[0].x - 90) < 14, `a dash takes the blade back: ${b.length}`); ok(q.p.casts === 0, 'and the Judgment is still there');
}
{ // whom it executes
  const at = (id: string, k: number, got: string[] = [], ward = 0) => { const q = field(got), e = q.foe(60, 0, 1e5 * k + 60, id, 1e5); e.ward = ward; q.fall(60); return { dead: e.dead >= 0, q }; };
  const K = BLADE.kill, L = BLADE.large; ok(at('skel', K - .01).dead && !at('skel', K + .01).dead, 'the line for everybody is not where it says'); ok(at('brute', L - .01).dead && !at('brute', L + .01).dead, 'the line for giants is not where it says'); ok(at('skel', K + .05, all('h_doom')).dead && at('brute', L + .05, all('h_doom')).dead, 'Death Sentence does not kill sooner');
  ok(!at('boss', .01).dead, 'it executes the Abbot'); ok(!at('skel', K - .05, [], 2).dead, 'it executes through a shield'); const { q } = at('skel', .1); ok(q.X.taken === 1 && q.X.most === 1 && q.of('headoff').length === 1 && q.S.m.by.head > 0, 'an execution is not counted');
  /* killed outright counts as well */ const w = field([]); for (let i = 0; i < 4; i++) w.foe(50 + i * 6, 0, 20); w.fall(60); ok(w.X.taken === 4 && w.X.most === 4 && w.of('headoff').at(-1).n === 4, `four killed at once are ${w.X.taken}`);
}
{ // a third strike throws it the way it goes, and it stands again where it stops
  const q = field([]), b = q.fall(40), a = q.foe(120, 0), c = q.foe(200, 10), off = q.foe(120, 90); q.seen.length = 0; q.hit(); ok(b.st === 'fly', 'a third strike does not throw it'); q.run(1); ok(b.st === 'stand' && near(b.x - q.p.x - 40, F.far, .02), `it flies ${(b.x - q.p.x - 40).toFixed(0)}`); const h = q.of('hit', 'fly').map(e => e.id); ok(h.join() === [a.id, c.id].join() && !h.includes(off.id), `on its way it hits ${h.length}`);
  ok(near(q.sum('fly', a.id), F.hit * 1.1 * (1 + D.g_sword.hit), .04), `a throw does ${q.sum('fly', a.id)}`); /* up to three times */ for (const i of [2, 3]) { ok(q.X.blades.includes(b), `it breaks before throw ${i}`); q.X.closed(true, b.x, b.z, RIGHT, 44, 0, false); q.run(1); } ok(!q.X.blades.length && q.of('bladegone').at(-1).broke, 'it does not break after three');
  /* only what it reaches, and only the third */ const w = field([]), far = w.fall(40 + 44 + BLADE.reach + 6); w.hit(); ok(far.st === 'stand', 'it throws a blade it does not reach'); w.hit(60, RIGHT, 0, false); ok(far.st === 'stand', 'a first strike throws it');
  ok(!field([]).X.finds({ ...far, x: 500 } as any, 0), 'it promises to find a blade far away'); { const y = field([]), g = y.fall(52); ok(y.X.finds(g, RIGHT) && !y.X.finds(g, -RIGHT), 'the line on the floor shows the wrong way'); }
  /* by hand: three strikes at it */ const r = field([]); r.fall(52); r.run(1.6, { atk: true }); ok(r.of('bladefly').length === 1 && near(r.of('bladefly')[0].a, RIGHT, .1), `three strikes throw it ${r.of('bladefly').length} times`);
}
{ // the three swords
  ok(near(flew([], 'g_sword') / flew([], 'g_hush'), 1 + D.g_sword.hit, .04), 'Greatsword'); ok(near(flew([], 'g_hush', 1) / flew([], 'g_hush'), 1 + D.g_hush.hit, .04), 'Claymore: the damage of a full slam');
  const far = (arm: ArmId, big: number, third = true) => { const q = field([], arm), b = q.fall(40); q.hit(20, RIGHT, big, third); q.run(1.5); return b.x - q.p.x - 40; }; ok(near(far('g_hush', 1), F.far * D.g_hush.far, .02) && near(far('g_hush', .5), F.far, .02), 'Claymore: how far a full slam throws it');
  ok(near(far('g_even', 0, false), F.far * D.g_even.part, .02) && far('g_sword', 0, false) === 0 && far('g_hush', 0, false) === 0, 'Rapier: the first strikes'); const l = field([], 'g_even'), b = l.fall(40); l.foe(100, 0); l.seen.length = 0; l.hit(20, RIGHT, 0, false); l.run(.4); ok(near(l.sum('fly'), F.hit * 1.1 * D.g_even.part, .05) && b.throws === 0, 'Rapier: half as hard, and it does not count');
  /* the lunge has no round end: it counts all along the lane */ const q = field([], 'g_even'); q.p.stat = true; q.fall(70, 14); q.step({ atk: true }); q.run(.6); ok(q.of('lunge').length === 1 && q.of('bladefly').length === 1, 'a lunge past the blade does not throw it'); const w = field([], 'g_even'); w.p.stat = true; w.fall(70, 60); w.step({ atk: true }); w.run(.6); ok(!w.of('bladefly').length, 'a lunge throws a blade beside its lane');
  for (const [arm, k] of [['g_sword', `${D.g_sword.hit * 100}%`], ['g_hush', `${D.g_hush.hit * 100}%`], ['g_hush', '+100% throw range']] as const) ok(PAIRS.headsman[arm].text.includes(k), `the words of ${arm} do not say ${k}`); ok(D.g_hush.far === 2 && D.g_even.part === .5, 'the words of a pair say +100%, or 50%');
}
{ // the numbers on the cards are the numbers of the rules
  const says = (id: string, ...w: (string | number)[]) => { const t = (id === 'h_blade' ? WAY.get('headsman')!.heart : GIFTS.get(id)!).text; for (const q of w) ok(t.includes(String(q)), `${id} does not say ${q}`); };
  says('h_blade', `under ${BLADE.kill * 100}% health`, `under ${BLADE.large * 100}%`, `for ${BLADE.stay}s`, `Max ${BLADE.throws} throws`); says('h_open', `${BLADE.bleed} Bleed`); says('h_roll', BLADE.skull.hit); says('h_rite', `${BLADE.rite} executions`); says('h_hunger', BLADE.hunger); says('h_shock', BLADE.shock.stun, BLADE.shock.hit); says('h_trail', BLADE.trail.last); says('h_great', `+${Math.round((BLADE.great.size - 1) * 100)}% blade size`, '+100%'); says('h_storm', `for ${BLADE.storm.last}s`); says('h_day', '5 strongest'); ok(BLADE.day.n === 5 && BLADE.great.part === 2 && BLADE.most === 1, 'five, double or one');
}
{ // how hard and how wide it falls
  ok(near(fell(all('h_edge')) / fell([]), 1 + top('h_edge') / 100, .03), 'Heavy Blade'); ok(near(fell(all('h_blood')) / fell([]), (1.1 + top('h_blood') / 100) / 1.1, .03) && near(flew(all('h_blood')) / flew([]), (1.1 + top('h_blood') / 100) / 1.1, .03), 'Bloodlust'); ok(near(field(all('h_wide')).S.castR / field([]).S.castR, 1 + top('h_wide') / 100), 'Broad Blade'); ok(near(field([]).S.castCd / field(all('h_quick')).S.castCd, 1 + top('h_quick') / 100), 'Quick Sentence');
  ok(near(fell(all('h_weight'), 'brute') / fell([], 'brute'), 1 + top('h_weight') / 100, .03) && near(fell(all('h_weight')) / fell([]), 1, .03) && near(flew(all('h_weight'), 'g_sword', 0, 'brute') / flew([], 'g_sword', 0, 'brute'), 1 + top('h_weight') / 100, .03), 'Dead Weight');
}
{ // The Guillotine
  const g = ['h_great']; ok(near(fell(g) / fell([]), BLADE.great.part, .03) && near(flew(g) / flew([]), BLADE.great.part, .03), 'The Guillotine does not do double'); ok(near(field(g).S.castR / field([]).S.castR, BLADE.great.size) && near(field(g).fall(60).k, BLADE.great.size), 'nor is it larger');
  const q = field(g); q.step({ cast: true, ax: q.p.x + 90, az: q.p.z }); let t = 0; while (!q.X.blades.length && t < 90) { q.step(); t++; if (t === 20) ok(q.X.coming.length === 1 && q.X.coming[0].left > .2, 'it is not seen coming'); } ok(near(t / 60, BLADE.hit + BLADE.great.late, .06) && q.of('blade').length === 1, `it falls after ${(t / 60).toFixed(2)} s`); ok(q.p.act === 'move', 'and he still holds his hand up');
  const w = field(g); w.step({ cast: true, ax: w.p.x + 90, az: w.p.z }); w.run(.1); w.step({ dash: true, mx: -1 }); w.run(.9); ok(w.of('blade').length === 1, 'a dash takes the great blade back');
}
{ // blood
  const q = field(['h_open']), e = q.foe(60); q.fall(60); ok(e.bleed === BLADE.bleed, `it leaves ${e.bleed} Bleed`); const f = q.foe(140); q.hit(); q.run(.4); ok(f.bleed === BLADE.bleed, `a throw leaves ${f.bleed} Bleed`);
  const h = field(['h_hunger']), L = [h.foe(60), h.foe(70), h.foe(50)]; L[0].bleed = L[1].bleed = 2; h.p.casts = 0; h.p.castT = 0; h.fall(60); ok(near(h.p.castT, 2 * BLADE.hunger), `two that bleed give ${h.p.castT} s`); h.p.castT = 0; h.run(.02); const w = field([]); w.foe(60).bleed = 2; w.p.casts = 0; w.fall(60); ok(w.p.castT === 0, 'Hunger without the talent');
}
{ // near it: Dread and In Its Shadow
  const q = field([...all('h_dread'), ...all('h_shade')]), e = q.foe(80), f = q.foe(260); ok(q.X.pace(e) === 1 && q.X.shelter === 1, 'fear without a blade'); q.fall(60); ok(near(q.X.pace(e), 1 - top('h_dread') / 100) && q.X.pace(f) === 1, 'Dread'); ok(near(q.X.shelter, 1 - top('h_shade') / 100), 'In Its Shadow'); q.fall(60 + BLADE.near + 20); ok(q.X.shelter === 1, 'its shadow reaches too far');
  const walk = (got: string[]) => { const w = field(got), g = w.foe(150); w.fall(150, -30); delete g.at; g.poise = 1e6; g.st = 'chase'; const x = g.x; w.run(.4); return x - g.x; }, a = walk([]), b = walk(all('h_dread')); ok(b < a * .85 && b > 0, `they walk ${a.toFixed(0)} and in dread ${b.toFixed(0)}`);
}
{ // heads
  const q = field(['h_roll']); q.foe(60, 0, 9); const e = q.foe(160); q.fall(60); ok(q.X.heads.length === 1, 'no head flies'); q.run(1); ok(q.of('thud').length === 1 && near(q.sum('skull', e.id), BLADE.skull.hit * 1.1, .06), `a head does ${q.sum('skull', e.id)}`); const m = field(['h_roll']); for (let i = 0; i < 30; i++) m.foe(60 + i % 6, i % 5, 9); for (let i = 0; i < 30; i++) m.foe(150 + i, 0); m.fall(60); ok(m.X.heads.length === BLADE.skull.most, `${m.X.heads.length} heads at once`);
  const r = field(all('h_rite')); r.p.hp = 40; for (let i = 0; i < BLADE.rite * 2 - 1; i++) r.foe(60, 0, 9); r.fall(60); ok(r.p.hp === 40 + top('h_rite'), `eleven executions heal ${r.p.hp - 40}`); r.foe(-60, 0, 9); r.fall(-60); ok(r.p.hp === 40 + 2 * top('h_rite'), 'and the twelfth');
}
{ // Follow Through and Pull It Free: a third strike, once
  const q = field(['h_follow']); q.foe(60, 0, 9); q.fall(60); ok(q.X.next, 'an execution gives nothing'); q.run(.05, { atk: true }); ok(q.p.act === 'atk3' && !q.X.next, 'the next strike is not a third one, or gives itself again'); q.run(1.2, { atk: true }); ok(q.p.act !== 'atk3', 'it never ends');
  const w = field(['h_step']); w.fall(30); w.run(.1); w.p.dashes = 2; w.step({ dash: true, mx: 1 }); w.run(.3); ok(w.X.next && w.p.dashes === 2 && w.of('pull').length === 1, `through the blade: ${w.p.dashes} dashes`); const b = w.X.blades[0]; ok(b.st === 'stand', 'it takes the blade with it'); w.X.next = false; w.step({ dash: true, mx: -1 }); w.run(.3); ok(!w.X.next && w.p.dashes === 1, 'the same blade gives again and again'); w.X.closed(true, b.x, b.z, RIGHT, 44, 0, false); w.run(1); w.p.x = b.x - 30; w.p.z = b.z; w.p.dashes = 1; w.step({ dash: true, mx: 1 }); w.run(.3); ok(w.X.next, 'once it stood up again it gives nothing');
  const h = field(['h_follow'], 'g_hush'); h.foe(60, 0, 9); h.fall(60); h.step({ atk: true }); h.step(); ok(h.p.act === 'atk3' && !h.X.next, 'with the Claymore a tap is no slam');
}
{ // the ground breaks
  const q = field(['h_shock']), r = q.S.castR, a = q.foe(60 + r * 1.5), b = q.foe(60 + r * 2.1), c = q.foe(60, 0, 1e6, 'boss'); q.fall(60); ok(near(q.sum('quake', a.id), BLADE.shock.hit * 1.1, .06) && a.st === 'stag' && near(a.T, BLADE.shock.stun), 'Shockwave'); ok(!q.sum('quake', b.id) && c.st !== 'stag', 'it reaches too far, or stuns the Abbot');
}
{ // how a throw goes on
  const far = (got: string[]) => { const q = field(got), b = q.fall(40); q.hit(); q.run(1.2); return b.x - q.p.x - 40; }; ok(near(far(all('h_far')) / far([]), 1 + top('h_far') / 100), 'Long Throw');
  const q = field(['h_back']), b = q.fall(40), e = q.foe(140); q.seen.length = 0; q.hit(); q.run(2); ok(q.of('hit', 'fly').filter(h => h.id === e.id).length === 2 && b.st === 'stand' && Math.abs(b.x - q.p.x - 40) < 1 && b.throws === 1, `Come Back: ${q.of('hit', 'fly').length} hits, and it stands at ${(b.x - q.p.x).toFixed(0)}`);
  const g = field(all('h_gain')); g.fall(40); const L = [90, 130, 170, 200].map(x => g.foe(x)); g.seen.length = 0; g.hit(); g.run(.8); const d = L.map(f => g.sum('fly', f.id)); ok(near(d[3] / d[0], 1 + 3 * top('h_gain') / 100, .04) && near(d[1] / d[0], 1 + top('h_gain') / 100, .04), `Momentum: ${d}`);
  const t = field(['h_trail']); t.fall(40); t.hit(); t.run(.8); const f = t.S.fields; ok(f.length >= 5 && f.length < 14 && f.every((o: any) => o.dps === BLADE.trail.dps && near(o.dur, BLADE.trail.last, .1)), `Burning Trail: ${f.length} fires, ${f[0]?.dps} a second, ${f.map((o: any) => o.dur.toFixed(2))}`); t.run(3); ok(!t.S.fields.length, 'it burns for ever'); const u = field([]); u.fall(40); u.hit(); u.run(.8); ok(!u.S.fields.length, 'fire without the talent');
}
{ // Second Blade and Blade Storm
  const q = field(['h_two']); q.fall(60); q.fall(-60); ok(q.X.blades.length === 2 && q.S.maxCast === 2, 'Second Blade'); q.fall(0, 90); ok(q.X.blades.length === 2 && !q.X.blades.some((b: any) => Math.abs(b.x - q.p.x - 60) < 2), 'a third blade stands, or the wrong one breaks');
  const w = field(['h_storm']), b = w.fall(40), e = w.foe(-BLADE.storm.r, 0); w.hit(); w.run(1.2); ok(b.st === 'ring' && near(Math.hypot(b.x - w.p.x, b.z - w.p.z), BLADE.storm.r, .06), `Blade Storm: it ${b.st}s`); w.seen.length = 0; const a0 = b.t; w.run(BLADE.storm.last - a0 - .1); const round = Math.PI * 2 / BLADE.storm.turn, k = w.of('hit', 'fly').filter(h => h.id === e.id).length; ok(b.st === 'ring' && k >= Math.floor((BLADE.storm.last - a0) / round) - 1 && k <= 9, `it hits ${k} times`); w.run(.3); ok(b.st === 'stand' && b.throws === 1, 'it does not stand again'); ok(near(w.of('hit', 'fly')[0].d, F.hit * 1.1 * 1.25 * BLADE.storm.part, .06), `and does ${w.of('hit', 'fly')[0].d}`);
}
{ // Harvest
  const q = field(['h_reap']); q.foe(60, 0, 9); const e = q.foe(160); q.fall(60); ok(q.X.blades.filter((b: any) => b.st === 'fall').length === 1 && q.X.coming.length === 1, 'an execution calls no blade'); q.seen.length = 0; q.run(.4); ok(q.of('blade', undefined).length === 1 && near(q.sum('cast', e.id) / fell([]), BLADE.reap.part, .05), `a small blade does ${q.sum('cast', e.id)}`); q.run(.6); ok(q.X.blades.length === 1, 'a small blade stays');
  /* it goes on, but not for ever */ const m = field(['h_reap']); for (let i = 0; i < 40; i++) m.foe(60 + i * 30, 0, 9); m.fall(60); m.run(6); ok(m.of('reaping').length === BLADE.reap.most, `one Judgment calls ${m.of('reaping').length} small blades`);
}
{ // Day of Reckoning
  const q = field(['h_day']); for (let i = 0; i < 9; i++) q.foe(60 + i * 12, i % 2 ? 40 : -40, 1000 + i * 100); const g = q.foe(-90, 0, 50000, 'brute'); q.foe(500, 0, 9e6); q.p.grace = 100; q.step({ wrath: true }); const L = q.X.blades.filter((b: any) => b.st === 'fall'); ok(L.length === BLADE.day.n && L.some((b: any) => b.on === g) && !L.some((b: any) => b.on.max < 1500), `${L.length} blades for the strongest`); q.run(1); ok(q.of('blade').length === BLADE.day.n && q.X.blades.filter((b: any) => b.st === 'stand').length === 1, `${q.of('blade').length} fall and ${q.X.blades.length} stay`);
}
{ // inside the ring of candles, and everything grows and lasts with you
  const q = field([]); q.S.arena = { x: 0, z: 0 }; const R = q.S.rim, b = q.fall(R - 30); q.X.closed(true, b.x, b.z, RIGHT, 44, 0, false); q.run(1); ok(Math.hypot(b.x, b.z) <= R - 23, 'it leaves the ring');
  const w = field([]); w.S.area = () => 1.5; w.S.last = () => 2; const c = w.fall(40); ok(near(w.X.wide(c), F.r * 1.5), 'a throw does not grow with Size'); w.run(BLADE.stay * 1.5); ok(w.X.blades.length === 1, 'it does not last with Duration');
}
{ // the same at any frame rate
  for (const id of ['bare', 'fly', 'fall', 'heads']) { const go = (hz: number) => { let s = 0; for (let k = 0; k < 4; k++) { const q = field(AXES[id], 'g_sword', hz); for (let i = 0; i < 24; i++) q.foe(50 + i % 6 * 34 + Math.sin(i * 7 + k) * 10, (Math.floor(i / 6) - 1.5) * 34 + Math.cos(i * 5 + k * 3) * 10, i % 3 ? 1e6 : 1.2e4); for (let m = 0; m < 3; m++) { q.fall(56, 6); q.run(1.9, { atk: true }); } for (const w of ['cast', 'fly', 'skull', 'quake', 'head']) s += q.S.m.by[w] ?? 0; } return s; }; const [a, b, c] = [30, 60, 144].map(go); ok(Math.max(a, b, c) / Math.min(a, b, c) < 1.2, `${id}: 30, 60 and 144 steps a second do ${[a, b, c].map(Math.round)}`); }
}
{ // every Libram leaves one blade, an end in the middle of it all, and a new run
  for (const id of ['g_pillar', 'g_swords', 'g_mercy']) { const q = field(['h_open']); q.S.don({ id, q: 0, m: [], v: 0 }); const e = q.foe(30); q.p.casts = 1; q.step({ cast: true, ax: q.p.x + 60, az: q.p.z }); q.run(.9); ok(q.X.blades.length === 1 && q.of('blade').length === 1, `${id} leaves ${q.of('blade').length} blades`); void e; }
  const q = field(AXES.fly); for (let i = 0; i < 20; i++) q.foe(60 + i % 5 * 30, (i / 5 | 0) * 30 - 50); q.fall(40); q.hit(); q.run(.2); q.p.inv = q.p.inv2 = 0; q.p.act = 'move'; q.p.hp = 1; q.S.stays = []; q.S.strikeMe(1e6, 'skel', q.p.x + 9, q.p.z); ok(q.S.state === 'dead', 'he does not die'); const was = q.S.m.by.fly; q.run(4); ok(q.S.m.by.fly === was && !q.X.blades.some((b: any) => b.st === 'fly' || b.st === 'ring'), 'it goes on fighting without him');
  const S = new Sim(4, 0, {}, null, { way: 'headsman', got: AXES.fly }) as any; ok(S.axe.on && !S.axe.blades.length && !S.axe.next && !S.axe.taken && !new Sim(4).axe.on, 'a new run remembers the last one');
}
if (bad.length) { console.error(bad.join('\n')); console.error(`${bad.length} of ${n} failed`); process.exit(1); } console.log(`${n} checks of the Executioner passed`);
