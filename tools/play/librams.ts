// Checks of the three Librams: what is written, what falls where, what the gods and the paths add to it, and the same on every screen. usage: node tools/play/librams.ts   (exits 1 on failure)
import fs from 'node:fs'; import { Sim, type Input, STAY } from '../../src/sim/sim.ts'; import { BOOK } from '../../src/sim/librams.ts'; import { NAIL } from '../../src/sim/ways.ts'; import { PIECE, PIECES, real, unpack, wearOf, type Item } from '../../src/sim/data.ts';
let n = 0; const bad: string[] = [], ok = (c: boolean, m: string) => { n++; if (!c) bad.push(m); }; const none: Input = { mx: 0, mz: 0, ax: 0, az: 9, atk: false, dash: false, cast: false, wrath: false };
const near = (a: number, b: number, m = .06) => Math.abs(a - b) <= Math.max(1, Math.abs(b) * m), NAMES = { pillar: 'g_pillar', swords: 'g_swords', mercy: 'g_mercy', book: 'g_book' } as const; type Book = keyof typeof NAMES;
/** An empty field with one of the books in your hand. Foes stand still and cannot die unless told to. */
const field = (book: Book, o: { give?: [string, number][]; way?: string; got?: string[]; charm?: string; hz?: number; /** They may be thrown and walk. */ free?: boolean } = {}) => {
  const kit: Item[] = [{ id: NAMES[book], q: 0, m: [], v: 0, ...(o.charm ? { c: o.charm } : {}) }], S = new Sim(3, 0, {}, kit, o.way ? { way: o.way, got: o.got ?? [] } : null) as any, hz = o.hz ?? 60, L: any[] = []; S.en = []; S.director = S.orders = () => {}; S.hearse.came = true; S.haunts.late = true; S.shrines = []; S.p.xp = -1e9; S.p.x = 40; S.p.z = 40; S.crit = () => 0; for (const [id, lv] of o.give ?? []) S.build.set(id, { r: 0, lv }); let t = 0; const x0 = S.p.x, z0 = S.p.z;
  const run = (T: number, i: Partial<Input> = {}) => { for (let k = 0; k < Math.round(T * hz); k++) { S.p.inv = 1; if (S.state !== 'play') S.state = 'play'; if (!o.free) for (const e of S.en) if (e.at0) { [e.x, e.z] = e.at0; e.kx = e.kz = 0; } S.step(1 / hz, { ...none, ax: S.p.x, az: S.p.z + 40, ...i }); t += 1 / hz; for (const e of S.ev) L.push({ ...e, t }); S.ev.length = 0; } };
  return { S, L, run, foe: (x: number, z = 0, hp = 1e6, id = 'skel') => { S.spawn(id, '', true); const e = S.en[S.en.length - 1]; e.x = x0 + x; e.z = z0 + z; e.hp = e.max = hp; e.st = 'rec'; e.t = 0; e.T = 1e9; e.f = { ...e.f, speed: 0 }; e.at0 = [e.x, e.z]; return e; }, of: (k: string) => L.filter(e => e.k === k), hits: (e: any, src?: string) => L.filter(q => q.k === 'hit' && q.id === e.id && (!src || q.src === src)),
    /** One Judgment there, seen from the hero, whose aim then stays on `to`. */ cast: (x: number, z = 0, after = .6, to: [number, number] = [x, z]) => { S.p.casts = Math.max(1, S.p.casts); run(1 / hz, { cast: true, ax: x0 + x, az: z0 + z }); run(after, { ax: x0 + to[0], az: z0 + to[1] }); }, x0, z0 };
};
const lost = (e: any) => e.max - e.hp;
{ // what is written
  const rule = (b: Book) => PIECE.get(NAMES[b])!.rule ?? ''; ok(rule('pillar').includes(`${BOOK.pillar.last} seconds`), 'the card of the Pillar is wrong'); ok(rule('swords').includes(['', 'one', 'two', 'three', 'four', 'five', 'six'][BOOK.swords.n]), 'the card of Swords is wrong'); ok(rule('mercy').includes(`heals ${BOOK.mercy.heal} `) && rule('mercy').includes(`up to ${BOOK.mercy.most}`), 'the card of Mercy is wrong'); ok(!rule('book'), 'the Psalter has a rule');
  for (const b of ['pillar', 'swords', 'mercy'] as const) { const it = { id: NAMES[b], q: 1 as const, m: [['k_cruel', 5]] as [string, number][], v: 10, c: 'c_alms' }; ok(!!real({ ...it, q: 0, m: [['k_ember', 5]], v: 6, c: undefined }) || PIECE.has(it.id), `${b} is lost in a save`); }
}
{ // the Psalter is Judgment as it always was
  const q = field('book'), e = q.foe(100); q.cast(100); ok(q.of('bolt').length === 1 && !q.of('pillar').length && !q.of('sword').length && !q.of('mercy').length && !q.S.book.on && near(lost(e), 42, .1), `the Psalter: ${q.of('bolt').length} bolts, ${lost(e)} damage`);
}
{ // the Pillar: stays two seconds, burns whoever it stands on, and goes where you look
  const q = field('pillar'), e = q.foe(100), f = q.foe(-60); q.cast(100, 0, 3); const T = q.of('pillarout')[0]?.t - q.of('pillar')[0]?.t, k = q.hits(e, 'beam').length; ok(q.of('pillar').length === 1 && q.of('pillarout').length === 1 && near(T * 100, BOOK.pillar.last * 100, .03), `the Pillar stands ${T?.toFixed(2)} s`); ok(k >= 9 && k <= 10 && near(lost(e), 42 * (BOOK.pillar.first + BOOK.pillar.part * k), .1) && !lost(f), `the Pillar: ${k} burns, ${lost(e)} damage, ${lost(f)} beside it`);
  const go = field('pillar'), a = go.foe(120), b = go.foe(-20, 60); go.cast(120, 0, 2.4, [-20, 60]); const last = go.hits(a).pop()!.t, first = go.hits(b, 'beam')[0]?.t; ok(last < first && lost(b) > 0, 'the Pillar does not follow your aim'); const d = Math.hypot(140, 60) - 28 - 8; ok(near((first - go.of('pillar')[0].t) * 100, d / BOOK.pillar.pace * 100, .25), `it takes ${(first - go.of('pillar')[0].t).toFixed(2)} s to get there, not ${(d / BOOK.pillar.pace).toFixed(2)}`);
  const far = field('pillar'); far.cast(100, 0, 1.6, [900, 0]); ok(far.S.book.beam && far.S.book.beam.x - far.S.p.x <= far.S.castFar + .1, 'the Pillar goes further than Judgment can');
  const two = field('pillar'); two.cast(100, 0, .5); two.cast(-100, 0, .3, [-100, 0]); ok(two.of('pillar').length === 2 && two.of('pillar')[1].x0 !== undefined && !!two.S.book.beam && two.S.book.beam.x < two.x0 && two.S.book.beam.left <= BOOK.pillar.last * BOOK.pillar.most, 'a second one does not take the place of the first'); two.run(4); ok(two.of('pillarout').length === 1, 'two Pillars at once');
  const w = field('pillar'), g = w.foe(100); g.ward = 3; w.cast(100, 0, 2.4); ok(g.ward === 2, `the Pillar broke ${3 - g.ward} shields`);
}
{ // Swords: five in a row, from you to where you aim, and never a heap
  const q = field('swords'), row = [38, 76, 114, 152, 190].map(x => q.foe(x)), side = q.foe(100, 55); q.cast(190); const s = q.of('sword'); ok(s.length === 5 && s.every((e, i) => near(e.x - q.x0, 38 * (i + 1), .02) && near(e.z, q.z0, .02)), `the row stands at ${s.map(e => Math.round(e.x - q.x0))}`); ok(row.every(e => q.hits(e, 'cast').length >= 1) && !lost(side), `struck in the row: ${row.map(e => q.hits(e, 'cast').length)}, beside it ${lost(side)}`); ok(s.every((e, i) => !i || e.t > s[i - 1].t) && s[4].t - s[0].t < .25, 'they do not fall one after another');
  ok(s.filter(e => e.mark).length === 1 && s[4].mark, 'the gifts do not fall with the last of a long row'); const c = field('swords'); c.cast(8); const r = c.of('sword'); ok(near(r[4].x - c.x0, BOOK.swords.short, .02) && r[0].mark, `a short row ends at ${Math.round(r[4].x - c.x0)}`);
  const a = field('swords'), e = a.foe(60); a.S.p.casts = 1; a.run(1 / 60, { cast: true, auto: true, ax: e.x, az: e.z }); a.run(.5); ok(near(a.of('sword')[4].x - a.x0, BOOK.swords.least, .02), 'aimed without a hand the row ends too soon');
}
{ // Mercy: on you, wherever you look. It throws them back, heals by the foe, and runs dry
  const go = (k: number, hp = 40, give: [string, number][] = []) => { const q = field('mercy', { give, free: true }); q.S.p.hp = hp; const L = Array.from({ length: k }, (_, i) => q.foe(Math.sin(i / k * 6.28) * 32, Math.cos(i / k * 6.28) * 32)); q.cast(180, 0, .42); return { q, L, got: q.S.p.hp - hp }; };
  const a = go(3), b = go(9), full = go(5, 100); ok(a.got === 3 * BOOK.mercy.heal && b.got === BOOK.mercy.most, `Mercy heals ${a.got} for three and ${b.got} for nine`); ok(a.q.of('mercy').length === 1 && near(a.q.of('mercy')[0].x, a.q.x0) && a.L.every(e => Math.hypot(e.x - a.q.x0, e.z - a.q.z0) > 54), `thrown back to ${a.L.map(e => Math.hypot(e.x - a.q.x0, e.z - a.q.z0).toFixed(0))}`); ok(full.q.S.book.well === BOOK.mercy.most, 'Mercy is spent on somebody who is whole');
  { const q = b.q, h = q.S.p.hp; for (const e of b.L) { e.x = q.x0 + 20; e.z = q.z0; } q.cast(0, 0, .3); const more = q.S.p.hp - h; ok(more <= BOOK.mercy.most * .25, `Mercy has ${more} more to give at once`); q.run(BOOK.mercy.fill); ok(q.S.book.well === BOOK.mercy.most, 'it does not fill again'); }
  { /* paid for in blood it can never pay for itself */ const q = field('mercy', { give: [['bl_cast', 1]] }); q.S.p.hp = 60; for (let i = 0; i < 9; i++) q.foe(Math.sin(i) * 26, Math.cos(i) * 26); q.S.p.casts = 0; q.S.p.castT = 0; const L = q.S.en.slice(); let casts = 0; for (let i = 0; i < 14; i++) { for (const e of L) { e.x = q.x0 + 20; e.z = q.z0; e.kx = e.kz = 0; } q.S.p.casts = 0; q.S.p.castT = 0; q.run(1 / 60, { cast: true }); q.run(.6); } casts = q.of('price').length; ok(casts >= 10 && q.S.p.hp < 60, `${casts} Judgments paid for in blood leave ${q.S.p.hp} of 60`); }
}
{ // the marks under your aim are where it falls, and as wide
  for (const b of ['book', 'pillar', 'swords', 'mercy'] as const) { const q = field(b), at = q.S.book.plan(q.x0 + 120, q.z0 + 50) as [number, number, number][]; q.cast(120, 50); const k = { book: 'bolt', pillar: 'pillar', swords: 'sword', mercy: 'mercy' }[b], L = q.of(k); ok(L.length === at.length && L.every((e, i) => near(e.x, at[i][0], .02) && near(e.z, at[i][1], .02) && near(e.r, at[i][2], .02)), `${b}: marked at ${at.map(m => m.map(Math.round))}, falls at ${L.map(e => [e.x, e.z, e.r].map(Math.round))}`); }
}
{ // what the gods add happens once, where you aimed
  for (const b of ['pillar', 'swords', 'mercy'] as const) {
    const q = field(b, { give: [['em_cast', 1], ['gr_cast', 2], ['fr_cast', 1]] }), at = b === 'mercy' ? 0 : 150, e = q.foe(b === 'mercy' ? 24 : 150); const sp = q.S.spirits.length; q.cast(150, 0, 2.4); const f = q.S.fields.filter((g: any) => !g.foe && g.k === 'pyre'); ok(f.length === 1 && near(f[0].x - q.x0, at, .03), `${b}: ${f.length} pyres, at ${f.map((g: any) => Math.round(g.x - q.x0))}`); ok(q.of('freeze').length === 1, `${b}: frozen ${q.of('freeze').length} times`); ok(q.S.spirits.length - sp === 2, `${b}: ${q.S.spirits.length - sp} spirits`); void e;
    const t = field(b, { give: [['st_cast', 2]] }), g = t.foe(b === 'mercy' ? 30 : 8); t.cast(6, 0, .3); ok(!!t.S.stayed(t.S.p.x, t.S.p.z), `${b}: Rolling Thunder called on your own feet does not shield you`); t.run(1.2, { ax: t.x0 + 90, az: t.z0 }); ok(t.of(b === 'mercy' ? 'mercy' : 'bolt').length === (b === 'mercy' ? 3 : 2), `${b}: it falls ${t.of('bolt').length} and ${t.of('mercy').length} more times`); void g;
    const c = field(b, { charm: 'c_alms' }); c.S.p.hp = 30; c.S.book.well = 0; for (let i = 0; i < 9; i++) c.foe(b === 'mercy' ? 20 : 100 + i, (i - 4) * 4); c.S.book.step = c.S.book.step; const h = c.S.p.hp; c.cast(100, 0, 2.4); const got = c.of('heal').reduce((s, e) => s + e.n, 0) - c.S.book.given; ok(near(got, 5, 0) && c.S.p.hp > h, `${b}: a charm for five heals ${got}`);
    const gr = field(b); gr.foe(b === 'mercy' ? 20 : 100); gr.S.p.grace = 0; gr.cast(100, 0, 2.4); ok(gr.S.p.grace > 0 && gr.S.p.grace < 5, `${b}: one Judgment gives ${gr.S.p.grace} Grace`);
  }
}
{ // and so does what a path adds
  for (const b of ['pillar', 'swords', 'mercy'] as const) {
    const at = b === 'mercy' ? 0 : 160, q = field(b, { way: 'inquisitor' }); q.cast(160, 0, .5); ok(q.S.law.nails.length === 1 && near(q.S.law.nails[0].x - q.x0, at, .03), `${b}: ${q.S.law.nails.length} nails, at ${q.S.law.nails.map((k: any) => Math.round(k.x - q.x0))}`); const c = field(b, { way: 'exorcist' }); c.cast(160, 0, .5); ok(c.S.silver.mirrors.length === 1 && near(c.S.silver.mirrors[0].x - c.x0, at, .03), `${b}: the mirror does not stand where it falls`);
    const a = field(b), e = a.foe(b === 'mercy' ? 20 : 100), l = field(b, { way: 'inquisitor' }), f = l.foe(b === 'mercy' ? 20 : 100); a.cast(100, 0, 2.4); l.cast(100, 0, 2.4); ok(near(lost(f) / lost(e) * 100, NAIL.part * 100, .12), `${b}: an Inquisitor's does ${(lost(f) / lost(e)).toFixed(2)} of a plain one`);
  }
  const S = new Sim(3) as any; ok(!S.book.beam && !S.book.falls.length && STAY.r > BOOK.swords.short / BOOK.swords.n, 'a new run remembers a Libram');
}
{ // the same on a slow and a fast screen
  for (const b of ['pillar', 'swords', 'mercy'] as const) { const go = (hz: number) => { const q = field(b, { hz }); q.S.p.hp = 40; const L = Array.from({ length: 6 }, (_, i) => q.foe(b === 'mercy' ? 14 + i * 5 : 60 + i * 24)); q.cast(180, 0, 2.6, [60, 0]); return [L.reduce((s, e) => s + lost(e), 0), q.S.p.hp]; }, a = go(30), z = go(144); ok(near(a[0], z[0], .12) && Math.abs(a[1] - z[1]) <= 1, `${b}: at 30 Hz ${a}, at 144 Hz ${z}`); }
}
{ // your first chest holds one of the three, whichever chest it is, and so does every later one until you own one. After that chance decides
  let s = 41; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, own = (id: string): Item => ({ id, q: 0, m: [], v: 6 }), kind = (i: Item) => PIECE.get(i.id)?.slot === 'libram' && !!PIECE.get(i.id)!.rule, by: Record<string, number> = {}, RUNS = 400;
  let first = 0, plain = 0, gate = 0, twice = 0, later = 0;
  for (let i = 0; i < RUNS; i++) {
    const a = unpack(rnd, 'elite', 0, [], []); first += +kind(a); by[a.id] = (by[a.id] ?? 0) + 1;
    /* the Psalter changes nothing, so it does not count */ plain += +kind(unpack(rnd, 'elite', 0, [own('g_book')], [])); gate += +kind(unpack(rnd, 'gate', 0, [], []));
    twice += +(wearOf(unpack(rnd, 'gate', 0, [a], [a])) === 'libram'); later += +kind(unpack(rnd, 'elite', 0, [own('g_mercy')], []));
  }
  ok(first === RUNS && plain === RUNS && gate === RUNS, `Librams in the first chest: ${first}, with a Psalter ${plain}, at the gate ${gate}, of ${RUNS}`); ok(!twice, `${twice} runs brought two`); ok(later < RUNS * .35, `${later} of ${RUNS} later chests still hold one`);
  ok(PIECES.filter(p => p.slot === 'libram' && p.rule).every(p => by[p.id] > RUNS * .22), `one is rarer than the others: ${JSON.stringify(by)}`);
}
{ // one name, one thing: two rules that emit the same event would each set off the other's sound and light, and so would two cases of one name
  const src = (d: string) => fs.readdirSync(d).filter(f => f.endsWith('.ts')).map(f => [f, fs.readFileSync(`${d}/${f}`, 'utf8')] as const), who = new Map<string, Set<string>>(); for (const [f, s] of src('src/sim')) for (const m of s.matchAll(/emit\('(\w+)'/g)) who.set(m[1], (who.get(m[1]) ?? new Set()).add(f));
  /* a wind-up is a wind-up, whoever it is */ for (const [k, f] of who) if (k !== 'wind') ok(f.size === 1, `${[...f].join(' and ')} both tell of '${k}'`); ok(who.size > 100, `only ${who.size} events found`);
  for (const [f, s] of src('src/slice')) for (const m of s.matchAll(/switch \(\w+\.k\) \{/g)) { let d = 0, j = m.index + m[0].length - 1; const at = j; for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && !--d) break; } const c = [...s.slice(at, j).matchAll(/case '(\w+)':/g)].map(q => q[1]); ok(new Set(c).size === c.length, `${f} hears twice of ${c.filter((k, i) => c.indexOf(k) !== i)}`); }
}
if (bad.length) { console.error(bad.join('\n')); console.error(`${bad.length} of ${n} failed`); process.exit(1); } console.log(`${n} checks of the Librams passed`);
