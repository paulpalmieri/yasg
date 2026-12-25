// Checks of what you wear and bring home: rolls, saving, the bag, chests, and every charm at work. usage: node tools/play/items.ts   (exits 1 on failure)
import { miniatures } from '../../src/slice/miniatures.ts';
import type { View } from '../../src/slice/view.ts';
import { ATK, BOSS_AT, EVEN, LONG, LUNGE, RAISE, Sim, type En, type Input } from '../../src/sim/sim.ts'; import { called, charmed, CHARMS, FIRST, mainOf, marked, MARK, MARKS, PIECES, QUALITY, real, RELICS, rollItem, rollPiece, SLOT, SLOTS, unpack, wearOf, worthAsh, type Haul, type Item, type Wear } from '../../src/sim/data.ts'; import { Bag, Store } from '../../src/slice/bag.ts'; import { compare } from '../../src/slice/chest.ts'; import { FRAMES, METAL } from '../../src/slice/sizes.ts'; import { ROOM, WARDS } from '../../src/slice/bagmap.ts'; import { readFileSync } from 'node:fs';
let n = 0; const bad: string[] = [], ok = (q: unknown, s: string) => { n++; if (!q && bad.length < 30) bad.push(s); }, dice = (s: number) => () => (s = s * 48271 % 2147483647) / 2147483647, near = (a: number, b: number, e = .012) => Math.abs(a - b) <= Math.abs(b) * e; const none: Input = { mx: 0, mz: 0, ax: 0, az: 9, atk: false, dash: false, cast: false, wrath: false }, copy = <T>(q: T): T => JSON.parse(JSON.stringify(q)); const wear = SLOTS.filter(s => s.id !== 'relic').map(s => s.id);
{ // every roll is written well, lies in its range and survives saving
  const rnd = dice(7), seen = new Set<string>(); for (let i = 0; i < 9000; i++) { const s = wear[i % 5], q = (i % 3) as 0 | 1 | 2, it = rollPiece(rnd, s, q); seen.add(it.id); it.m.forEach(m => seen.add(m[0])); if (it.c) seen.add(it.c); ok(wearOf(it) === s && it.q === q, `${it.id} is no ${s}`); ok(JSON.stringify(real(copy(it))) === JSON.stringify(it), `${called(it)} does not survive saving: ${JSON.stringify(it)}`); ok(q !== 2 || !!it.c && it.m.length === 2, 'a Holy piece lacks something'); ok(it.v! > 0 && ![called(it), mainOf(it), ...it.m.map(marked), it.c ? charmed(it.c) : ''].some(t => /undefined|NaN|\{/.test(t)) && called(it).length < 46, `${called(it)} is not written well`); }
  for (const k of [...MARKS.map(q => q.id), ...CHARMS.map(q => q.id), ...PIECES.filter(q => !q.own).map(q => q.id)]) ok(seen.has(k), `${k} never appears`); for (const s of wear) { ok(CHARMS.filter(c => c.slot === s).length >= 3, `${s} has too few charms`); const of = SLOT.get(s)!.of; ok(of[0][1] <= of[1][0] && of[1][1] <= of[2][0], `${s}: a finer one can roll worse`); }
  const g = rollPiece(dice(3), 'helm', 2), w = rollPiece(dice(4), 'weapon', 1); for (const [o, why] of [[{ ...g, v: 99 }, 'too strong'], [{ ...g, v: undefined }, 'no number'], [{ ...g, c: 'c_reap' }, 'a charm of another slot'], [{ ...g, c: undefined }, 'Holy without a charm'], [{ ...g, m: [g.m[0], g.m[0]] }, 'one mark twice'], [{ ...w, m: [['k_cruel', 40]] }, 'a mark out of range'], [{ ...w, q: 0 }, 'too fine for Worn'], [{ id: 'nail', q: 0, m: [], c: 'c_reap' }, 'a relic with a charm'], [{ ...g, id: 'g_nope' }, 'no such piece'], [{ ...g, m: 'x' }, 'no marks'], [null, 'nothing'], [7, 'a number']] as [unknown, string][]) ok(!real(o), `a save can hold ${why}`);
}
ok(QUALITY.every((_, q) => !!METAL[FRAMES[q]]), 'a quality has no frame: every page that shows such an item breaks');
for (const { id } of [...PIECES, ...RELICS]) {
  const pic = miniatures[id];
  const pixels = new Map<number, string>();
  const v = { rect(x: number, y: number, w: number, h: number, color: string) {
    for (let j = y; j < y+h; j++) for (let i = x; i < x+w; i++) pixels.set(j*16+i, color);
  } } as View;
  pic?.draw(v, 8, 8);
  ok(pic && pic.w <= 16 && pic.h <= 16 && pixels.size && [...pixels.values()].every(c => /^#[0-9a-f]{6}$/.test(c)),
    id + ' is missing its miniature, has an unknown pigment or exceeds 16 pixels');
}
{ // chests: never two things for one slot, his is Holy at least, and they lean towards what you lack
  const rnd = dice(11), Q: Record<Haul, number[]> = { elite: [0, 0, 0, 0], gate: [0, 0, 0, 0], abbot: [0, 0, 0, 0] }, K: Haul[] = ['elite', 'gate', 'abbot']; const by: Record<string, number> = {}, have = [...wear.filter(s => s !== 'boots').map(s => rollPiece(rnd, s, 2)), ...['g_even', 'g_hush'].map(id => rollPiece(rnd, 'weapon', 2, id)), /* what he guards for who lacks it is in choir.ts */ ...PIECES.filter(p => p.own).map(p => rollPiece(rnd, p.slot, 3, p.id))]; for (let i = 0; i < 6000; i++) { { const first = unpack(rnd, 'elite', 0, have.filter(q => wearOf(q) !== 'boots')); by[wearOf(first)] = (by[wearOf(first)] ?? 0) + 1; } const got: Item[] = []; for (const k of K) got.push(unpack(rnd, k, 0, have, got)); got.forEach((it, j) => Q[K[j]][it.q]++); ok(new Set(got.map(wearOf)).size === 3, 'one run brings two things for one slot'); ok(got.every(it => !!real(copy(it))), 'a chest holds something that cannot be saved'); }
  ok(Q.abbot[2] + Q.abbot[3] === 6000 && Q.abbot[3] > 1200 && Q.abbot[3] < 2300 && !Q.elite[3] && !Q.gate[3], `his chest is not Holy, and Hallowed one time in three: ${JSON.stringify(Q.abbot)}`); ok(Q.elite[2] / 6000 < .09 && Q.gate[2] / 6000 > .12 && Q.gate[2] / 6000 < .2 && Q.elite[0] > Q.gate[0], `odds ${JSON.stringify(Q)}`); ok(by.boots > by.helm * 2.5 && by.relic > by.helm * 2.5 && by.helm > 100, `chests do not lean: ${JSON.stringify(by)}`);
}
{ // the bag: nothing is lost by moving in, saving, swapping or filling it
  const rnd = dice(23); for (let r = 0; r < 60; r++) { const L = Array.from({ length: r % 13 }, () => rollItem(rnd)), up = L.length ? r % 3 ? r % L.length : -1 : -1, S = new Store(); S.load(null, JSON.stringify({ items: L, worn: up })); const key = (q: Item[]) => q.map(i => JSON.stringify(i)).sort().join(); ok(key(S.all) === key(L), `moving in loses relics: ${L.length} became ${S.all.length}`); ok((S.worn.get('relic') ?? null) === null === (up < 0) && (up < 0 || JSON.stringify(S.worn.get('relic')) === JSON.stringify(L[up])), 'the relic you carried is no longer worn'); const T = new Store(); T.load(S.save, 'rubbish'); ok(key(T.all) === key(L) && T.worn.size === S.worn.size, 'saving loses things'); }
  { const S = new Store(); S.load('{"bag":[{"id":"nail","q":0,"m":[]},{"id":"zzz"},4],"worn":[{"id":"nail","q":0,"m":[]},{"id":"tome","q":0,"m":[]}]}'); ok(S.items.length === 2 && S.worn.size === 1, 'a broken entry spoils the save'); for (const s of ['{', '[]', 'null', '{"bag":4,"worn":{"a":1}}']) { const E = new Store(); E.load(s); ok(!E.any, `the save ${s} is not empty`); } }
  const S = new Store(); let had = 0, gone = 0;
  for (let i = 0; i < 3000; i++) {
    const k = rnd();
    if (k < .3) {
      const L = Array.from({ length: 1 + (i % 3) }, (_, j) => j === 2 ? rollItem(rnd) : rollPiece(rnd, wear[Math.floor(rnd() * 5)], Math.floor(rnd() * 3) as 0 | 1 | 2));
      S.add(L); had += L.length;
      ok(L.every(it => S.items.includes(it) && S.fresh.has(it)), 'a new find did not go straight into the chest');
    } else if (k < .85 && S.any) {
      const it = S.all[Math.floor(rnd() * S.all.length)], on = S.worn.get(wearOf(it)) === it;
      ok(S.wear(it) && (S.worn.get(wearOf(it)) === it) === !on, 'putting on or taking off fails');
    } else if (S.items.length) { S.drop(S.items[Math.floor(rnd() * S.items.length)]); gone++; }
    ok(S.all.length === had - gone && new Set(S.all).size === S.all.length, 'lost or doubled gear');
    for (const [s, it] of S.worn) ok(wearOf(it) === s, 'a thing hangs in the wrong place');
    if (i % 50 === 0) { const T = new Store(); T.load(S.save); ok(T.save === S.save, 'saving changes the chest'); }
  }
  ok(S.items.length > ROOM * 30, 'did not fill enough pages');
  const it = rollPiece(rnd, 'helm', 2), A = new Store(); A.add([it]); ok(A.facts(it).length >= 3 && !A.facts(it)[0].b, 'a card compares with nothing'); A.wear(it); const o = { ...rollPiece(rnd, 'helm', 0) }; A.add([o]); const charge = (x: Item) => x.v! + (x.m.find(m => m[0] === 'k_grace')?.[1] ?? 0);
  const delta = charge(o) - charge(it);
  ok(A.facts(o)[0].b?.[0] === (delta > 0 ? '+' + delta : delta < 0 ? String(delta) : 'same'), 'a card compares wrongly');
}
{ // Migration, paging and deliberate sales. Identical items must stay distinct.
  const rnd = dice(37), L = new Bag(null!), relics = Array.from({ length: 105 }, () => rollItem(rnd));
  L.load(null, JSON.stringify({ items: relics, worn: 77 }));
  ok(L.items.length === 104 && L.kit.length === 1, 'old reliquary truncated');
  const blade = rollPiece(rnd, 'weapon', 2);
  L.load(JSON.stringify({ bag: relics.slice(0, ROOM), wait: [...relics.slice(ROOM), blade, blade] }));
  L.enter();
  ok(L.pages === 5 && L.tray.length === ROOM && L.items.length === 107 && L.it?.id === blade.id, 'overflow migration');
  const first = L.it!, twin = L.items[1];
  ok(L.use() && L.it === first && L.worn.get('weapon') === first && L.items.includes(twin), 'wrong copy equipped');
  ok(L.use() && L.it === first && L.items.length === 107 && L.kit.length === 0, 'cannot unequip into a large chest');
  L.navigate(L.key('f')); L.hover('choice1');
  ok(L.describe() === 'Weapons, 2 stored.', 'filter counts include equipped gear or miss duplicates');
  L.key('arrowdown'); L.navigate(L.key(' '));
  ok(L.filterName === 'Librams' && !L.results.length && !L.it, 'empty filter selects a hidden item');
  L.navigate('clearFilter');
  ok(L.results.length === 107 && L.it === first, 'clearing a filter lost items');
  L.navigate('filter'); L.navigate('choice1');
  ok(L.pages === 1 && L.results.length === 2 && L.it === first, 'weapon filter');
  ok(!L.burn() && L.confirming, 'sold without confirmation');
  L.hover('place7');
  ok(L.it === first && L.pointer('place7', 0) === 'dismiss', 'hover changed the sale target');
  L.key('escape');
  ok(!L.confirming && L.items.length === 107, 'cancel sold the item');
  L.burn();
  ok(L.burn() === worthAsh(first) && L.it === twin && !L.items.includes(first), 'sold the wrong copy');
  L.browse('filter', -1); L.browse('sort');
  ok(L.results.every((q,i) => !i || q.q <= L.results[i-1].q), 'rarity sort');
  L.browse('sort');
  ok(wearOf(L.results[0]) === 'weapon' && L.results.slice(1).every(q => wearOf(q) === 'relic'), 'type sort');
  L.browse('sort');
  L.look = 5 + ROOM; L.move(1,0);
  ok(L.page === 1 && L.it === L.items[ROOM], 'next page from the keyboard');
  L.move(-1,0); ok(L.page === 0 && L.it === L.items[ROOM-1], 'previous page from the keyboard');
  L.wheel(100, 10); ok(L.page === 1 && L.it === L.items[ROOM], 'wheel page');
  L.key('end'); ok(L.page === 4 && L.tray.length === 10, 'last page');
  for (let i=0; i<10; i++) { L.burn(); L.burn(); }
  ok(L.page === 3 && L.it && L.pages === 4 && L.tray.length === ROOM, 'last sale left an empty page');
  const copy = new Store(); copy.load(L.save);
  ok(copy.save === L.save && copy.items.length === ROOM * 4, 'overflow items lost or restored twice');
  const rows = compare({ id: 'g_boots', q: 1, v: 3, m: [['k_fleet', 2], ['k_grave', 11]] },
    { id: 'g_shoes', q: 0, v: 3, m: [['k_ox', 3]] });
  ok(rows[0].value === 5 && rows[0].old === 3 && rows[1].old === 0 && rows[2].value === 0 && rows[2].unit === '', 'stat totals or lost bonuses');
}
const piece = (s: Wear, v: number, c?: string, id = PIECES.find(p => p.slot === s && !p.set)?.id ?? ''): Item => ({ id, q: 2, m: [], v, ...(c ? { c } : {}) });
{ // The sheet reflects the next run. Inspecting gear never changes it.
  const L = new Bag(null!), talents = { m_hardy: 1, m_edge: 1 }, walk = { way: 'inquisitor', got: [] };
  const boots = { ...piece('boots', 4), m: [['k_fleet', 2]] as Item['m'] };
  const armor = { ...piece('mail', 11), m: [['k_ox', 6]] as Item['m'] };
  L.add([boots, armor, piece('weapon', 10), piece('libram', 15), piece('helm', 8)]);
  L.enter(talents, walk);
  const number = (name: string) => L.hero.rows.find(r => r.label === name)?.value;
  const start = L.hero;
  const facts = L.facts(armor, true, false);
  ok(facts.filter(line => line.s.startsWith('+')).length === 1 && facts[0].s === '+17 Health', 'tooltip splits the health roll or counts the mark twice');
  ok(start.name === 'The Inquisitor' && number('Max health') === '108', 'missing talents or class');
  ok(number('Cast cooldown') === new Sim(1, 0, talents, [], walk).castCd + 's', 'class cooldown');
  L.hover('place7');
  ok(L.it === armor && L.hero === start && !L.facts(armor, true, false).some(q => q.b), 'hover equipped an item');
  L.use();
  ok(number('Max health') === '125' && L.look === 3, 'armor and its health mark');
  L.use();
  ok(number('Max health') === '108', 'taking armor off left stats behind');
  L.hover('place7'); L.use();
  ok(number('Move speed') === '106%' && L.it === boots, 'movement with boots and mark');
  L.burn(); L.burn();
  ok(number('Move speed') === '100%', 'selling worn boots left stats behind');
  for (const it of [...L.items]) L.wear(it);
  ok(number('Strike damage') === '114%' && number('Judgment dmg') === '120%' && number('Wrath charge') === '108%', 'weapon, libram and helm stats');
  const second = piece('weapon', 4);
  L.add([second]); L.enter({}, null);
  ok(L.hero.name === 'Knight' && number('Strike damage') === '110%', 'sheet carried over the previous class or talents');
  ok(!L.facts(second, true, false).some(q => q.b) && !L.tell().includes('Replaces'), 'chest tooltip compares items');
  L.key('arrowleft'); ok(L.look === 5, 'cannot move from chest to equipment');
  L.key('arrowdown'); ok(L.look === 0, 'wrong slot under relic');
  L.key('arrowleft'); ok(L.look === 3, 'wrong slot beside weapon');
  L.key('arrowup'); ok(L.look === 2, 'wrong slot above armor');
  L.move(0, 1, true); L.move(0, 1, true); L.move(0, 1, true);
  ok(L.it === second, 'cannot reach items from stacked equipment');
  const fast = piece('weapon', 7, undefined, 'g_even');
  L.add([fast]); L.enter(); L.use();
  ok(number('Attack speed') === Math.round(100 * ATK.atk1.T / EVEN.atk1.T) + '%', 'weapon swing speed');
  const tune = { ...new Sim().tuning, castTime: .5, attackRate: 1.5 };
  L.enter({}, null, 0, tune);
  ok(number('Cast cooldown') === '2.5s' && number('Attack speed') === Math.round(150 * ATK.atk1.T / EVEN.atk1.T) + '%', 'gameplay tuning missing from sheet');
}
/** A quiet field: nothing rises, nothing is random, and foes hold still. */
const field = (kit: Item[] = []) => { const S = new Sim(21, 0, {}, kit) as any; S.quiet = true; S.pc.clear(); S.propAt = () => null; S.t = 60; S.en.length = 0; S.p.xp = -1e9; S.crit = () => 0; /* the first rolls are all even, so that blows can be compared; later ones are real, because some searches only end by chance */ const roll = S.rnd.bind(S); let k = 0; S.rnd = () => (k++ < 300 ? .5 : roll()); S.spawnT = 1e9; return S; }, foe = (S: any, x: number, z: number, id = 'skel', hp = 1e6): En => { const e = S.spawn(id, '', true); e.x = S.p.x + x; e.z = S.p.z + z; e.st = 'chase'; e.hp = e.max = hp; return e; };
{ // every number does what its card says, once
  const hit = (kit: Item[], src: string, id = 'skel', o: (S: any, e: any) => void = () => {}) => { const S = field(kit), e = foe(S, 20, 0, id); o(S, e); const h = e.hp; S.hurtFoe(e, 1000, src, { crit: false }); return h - e.hp; }; const base = hit([], 'strike');
  ok(near(hit([piece('weapon', 14)], 'strike'), base * 1.14) && near(hit([piece('weapon', 14)], 'cast'), hit([], 'cast')), 'a weapon does not help strikes alone'); ok(near(hit([piece('libram', 24)], 'cast'), hit([], 'cast') * 1.24) && near(hit([piece('libram', 24)], 'strike'), base), 'a libram does not help Judgment alone');
  const A = field([piece('mail', 15)]), B = field(); ok(A.p.max === B.p.max + 15 && A.p.hp === A.p.max, 'mail gives the wrong health'); ok(near(field([piece('boots', 6)]).pace(), B.pace() * 1.06), 'boots give the wrong speed'); const g = (S: any) => { S.p.grace = 0; S.grace(10); return S.p.grace; }; ok(near(g(field([piece('helm', 16)])), g(field()) * 1.16), 'a helm gives the wrong Grace');
  for (const m of MARKS) { const it = { ...piece('helm', 9), m: [[m.id, 5]] as [string, number][] }; ok(field([it, { id: 'nail', q: 1, m: [[m.id, 4]] }]).mark(m.id) === 9, `${m.id} on a piece and a relic does not add up`); } { const S = field([{ id: 'nail', q: 0, m: [] }, piece('helm', 9)]); ok(S.relics.size === 1 && S.brought === 'nail' && S.kit.size === 1, 'a relic is not carried beside what you wear'); }
  // the First Watch
  const W = PIECES.filter(p => p.set).map(p => piece(p.slot, 5, undefined, p.id)), dodge = (S: any) => { S.p.act = 'dash'; S.p.inv2 = 0; S.strikeMe(10, 'skel', S.p.x + 9, S.p.z); return S; }; ok(W.length === 3, 'the First Watch is not three'); for (const k of [0, 1, 2, 3]) { const S = dodge(field(W.slice(0, k))); ok((S.p.ward === FIRST.ward) === (k >= 2) && (k >= 2 || S.p.ward === 0), `${k} of the Watch: ward ${S.p.ward}`); const h = (w: number) => { const F = field(W.slice(0, k)), e = foe(F, 20, 0); F.p.ward = w; F.p.wardT = 3; const q = e.hp; F.hurtFoe(e, 1000, 'strike', { crit: false }); return q - e.hp; }; ok(near(h(5), h(0) * (k === 3 ? 1 + FIRST.edge / 100 : 1)), `${k} of the Watch: wrong damage while warded`); }
}
{ // every charm, against the same moment without it
  const used = new Set<string>(), two = <T>(c: string, v: number, f: (S: any) => T): [T, T] => { used.add(c); const s = CHARMS.find(q => q.id === c)!.slot; return [f(field([piece(s, v, c)])), f(field([piece(s, v)]))]; }, dash = (S: any) => { S.p.act = 'dash'; S.p.inv2 = 0; S.strikeMe(10, 'skel', S.p.x + 9, S.p.z); };
  const third = (S: any, foes: number, hp: number) => { S.p.a = 0; for (let i = 0; i < foes; i++) foe(S, (i - (foes - 1) / 2) * 9, 24, 'skel', hp); S.p.dashes = 0; S.p.casts = 0; S.p.castT = 0; S.swing('atk3'); return S; };
  { const f = (k: number) => two('c_reap', 10, S => third(S, k, 1).p.dashes); ok(f(3).join() === '1,0' && f(2).join() === '0,0', `c_reap: ${f(3)} and ${f(2)}`); } { const f = (id: string) => two('c_duel', 10, S => { const e = foe(S, 20, 0, id), h = e.hp; S.hurtFoe(e, 1000, 'strike', { crit: false }); return h - e.hp; }), [a, b] = f('brute'), [c, d] = f('skel'); ok(near(a / b, 1.5 / 1.1) && c === d, `c_duel: ${a} against ${b}`); }
  { const [a, b] = two('c_spree', 10, S => { const v = S.atkSpeed(); for (let i = 0; i < 30; i++) S.hurtFoe(foe(S, 20, 0, 'skel', 1), 1000, 'burn'); const w = S.atkSpeed(); S.p.inv = 0; S.p.act = 'idle'; S.strikeMe(5, 'skel', S.p.x + 9, S.p.z); return [w - v, S.atkSpeed() - v].map(q => q.toFixed(2)).join(); }); ok(a === '0.20,0.00' && b === '0.00,0.00', `c_spree: ${a} against ${b}`); }
  const cast = (S: any, k: number) => { const L = Array.from({ length: k }, (_, i) => foe(S, 42 + (i - k / 2) * 4, 0)); S.p.a = Math.PI / 2; S.judgment(S.p.x + 42, S.p.z); return L.map(e => e.max - e.hp); }; { const [a, b] = two('c_crowd', 20, S => cast(S, 6)[0]); ok(near(a / b, 1.3, .025), `c_crowd: ${a} against ${b}`); } { const f = (k: number) => two('c_alms', 20, S => { S.p.hp = 50; cast(S, k); return S.p.hp; }); ok(f(3).join() === '53,50' && f(9).join() === '55,50', `c_alms: ${f(3)} and ${f(9)}`); } { const f = (k: number) => two('c_verse', 20, S => third(S, k, 1e6).p.castT.toFixed(1)); ok(f(2).join() === '0.6,0.0' && f(0).join() === '0.0,0.0', `c_verse: ${f(2)} and ${f(0)}`); }
  { const [a, b] = two('c_vesper', 12, S => S.wrathT); ok(near(a - b, 2), 'c_vesper'); } { const [a, b] = two('c_vow', 0, S => { S.p.grace = 0; dash(S); return S.p.grace; }); ok(a > b && near(a / b, 19 / 9), `c_vow: ${a} against ${b}`); } { const [a, b] = two('c_embers', 12, S => { S.p.grace = 0; S.p.wrath = .01; S.step(1 / 60, none); return Math.round(S.p.grace); }); ok(a === 30 && b === 0, `c_embers: ${a} against ${b}`); }
  { const f = (by: string) => two('c_spite', 14, S => { const e = foe(S, 24, 0); S.p.inv = 0; S.p.act = 'idle'; S.strikeMe(5, by, e.x, e.z); return e.max - e.hp; }); ok(f('skel')[0] > 40 && f('skel')[1] === 0 && f('wall')[0] === 0, `c_spite: ${f('skel')}, ${f('wall')}`); } { const f = (hp: number) => two('c_last', 14, S => { S.p.hp = hp; S.p.inv = 0; S.p.act = 'idle'; S.strikeMe(20, 'skel', S.p.x + 9, S.p.z); return hp - S.p.hp; }); ok(near(f(35)[0] / f(35)[1], .7, .06) && f(80)[0] === f(80)[1], `c_last: ${f(35)} and ${f(80)}`); }
  { const [a, b] = two('c_feast', 14, S => { S.p.hp = 40; S.p.dashes = 0; S.p.dashT = 0; S.orbs = [{ x: S.p.x, z: S.p.z, t: 1, k: 'flask' }]; S.step(1 / 60, none); return [Math.round(S.p.hp), S.p.dashes].join(); }); ok(a === '61,1' && b === '54,0', `c_feast: ${a} against ${b}`); } { const [a, b] = two('c_wind', 5, S => { const v = S.pace(); S.step(1 / 60, { ...none, dash: true, mx: 1 }); const w = S.pace() / v; for (let i = 0; i < 150; i++) S.step(1 / 60, none); return [w.toFixed(2), (S.pace() / v).toFixed(2)].join(); }); ok(a === '1.24,1.00' && b === '1.00,1.00', `c_wind: ${a} against ${b}`); }
  { const [a, b] = two('c_again', 5, S => { S.p.dashes = 0; dash(S); return S.p.dashes; }); ok(a === 2 && b === 1, `c_again: ${a} against ${b}`); } { const [a, b] = two('c_trample', 5, S => { const e = foe(S, 30, 0); S.step(1 / 60, { ...none, dash: true, mx: 1 }); for (let i = 0; i < 20; i++) S.step(1 / 60, none); return e.max - e.hp; }); ok(a >= 22 && a <= 30 && b === 0, `c_trample: ${a} against ${b}`); }
  for (const c of CHARMS) ok(used.has(c.id), `${c.id} is not checked`);
}
{ // three chests at three moments, each once, and none before the first elite
  for (let i = 0; i < 12; i++) { const S = new Sim(60 + i, i % 4) as any; S.quiet = true; S.p.xp = -1e9; const calm = (t: number) => { for (let k = 0; k < t * 60; k++) { while (S.state === 'level' || S.state === 'relic') S.choose(0); S.p.hp = S.p.max; S.p.inv = 1; S.step(1 / 60, none); } }; for (let k = 0; k < 9; k++) S.hurtFoe(foe(S, 20, 0, 'skel', 1), 1e6, 'strike'); ok(!S.hoard.length, 'a chest before the first elite'); for (let k = 0; k < 3; k++) { const e = S.spawn('skel', 'swift', true); e.st = 'chase'; e.ward = 0; S.hurtFoe(e, 1e8, 'strike', { crit: false }); } ok(S.hoard.join() === 'elite', `after three elites: ${S.hoard}`); S.t = BOSS_AT; calm(3); ok(S.hoard.join() === 'elite,gate', `at his gate: ${S.hoard}`); for (let k = 0; k < 60 && S.state !== 'won'; k++) { S.hurtFoe(S.boss, 1e8, 'strike', { crit: false }); for (const e of S.en) if (e.bear && e.dead < 0) S.hurtFoe(e, 1e7, 'strike'); if (S.state !== 'won') calm(.3); } ok(S.state === 'won' && S.hoard.join() === 'elite,gate,abbot', `after him: ${S.state} ${S.hoard}`); }
  for (const [form, god, id] of [['phoenix', 'ember', 'k_ember'], ['hunt', 'grave', 'k_grave']]) { const f = (v: number) => { const S = field([{ id: 'nail', q: 1, m: [[id, v]] }]), e = foe(S, 20, 0), h = e.hp; e.hp = e.max; S.hurtFoe(e, 1000, form, { crit: false }); return h - e.hp; }; ok(near(f(40) / f(0), 1.4), `${form} is not counted as ${god}`); }
}
{ // the three weapons. `play` holds the button as `held(t)` says and lists what happened
  const play = (id: string, T: number, held: (t: number, S: any) => boolean, o: { foes?: [number, number, string?][]; at?: (t: number, S: any) => Partial<Input>; kit?: Item[]; set?: (S: any) => void } = {}) => { const S = field([piece('weapon', 0, undefined, id), ...o.kit ?? []]); S.quiet = false; const L: any[] = [], E = (o.foes ?? []).map(([x, z, k]) => { const e = foe(S, x, z, k); e.f = { ...e.f, speed: 0 }; e.st = 'rec'; e.t = 0; e.T = 1e9; return e; }); o.set?.(S); for (let k = 0; k < T * 60; k++) { const t = k / 60; S.p.inv = 1; S.step(1 / 60, { ...none, ax: S.p.x, az: S.p.z + 40, atk: held(t, S), ...o.at?.(t, S) }); for (const e of S.ev) L.push({ ...e, at: t }); S.ev.length = 0; } return { S, E, L, of: (k: string) => L.filter(e => e.k === k), hurt: (e: En) => 1e6 - e.hp }; };
  const rule = (id: string) => PIECES.find(q => q.id === id)!.rule!, pct = (v: number) => `${Math.round(v * 100)}%`; ok(rule('g_even').includes(pct(ATK.atk1.T / EVEN.atk1.T - 1)) && EVEN.atk1.half < ATK.atk1.half, `Evensong's card is wrong: ${pct(ATK.atk1.T / EVEN.atk1.T - 1)}`); ok(rule('g_hush').includes(pct(RAISE.true - 1)) && RAISE.wide === 1, `the card of The Long Silence is wrong: ${pct(RAISE.true - 1)}, ${1 + RAISE.wide} times`);
  // Evensong: two cuts, then through the crowd. Everyone in the lane is cut once and nobody beside it
  { const q = play('g_even', 1, t => t < .6, { foes: [[0, 40], [4, 62], [-5, 84], [0, 104], [52, 70], [-52, 70]] }), l = q.of('lunge'), hits = (e: En) => q.of('hit').filter(h => h.id === e.id && h.at >= l[0]?.at && h.at < l[0].at + LUNGE.go + .05); ok(l.length === 1 && !q.of('slam').length, `Evensong lunges ${l.length} times`); ok(q.E.slice(0, 4).every(e => hits(e).length === 1), `a lunge cuts ${q.E.slice(0, 4).map(e => hits(e).map(h => `${h.src} ${(h.at - l[0].at).toFixed(2)}`).join('+'))}`); ok(q.E.slice(4).every(e => !q.hurt(e)), 'a lunge cuts who stands beside its way'); ok(q.of('land').filter(e => e.heavy).length === 1, 'a lunge lands more or less than once'); const z = q.S.p.z; ok(z > LUNGE.far * .9 && z < LUNGE.far + 40, `a lunge goes ${z.toFixed(0)}`); }
  { const q = play('g_even', 1, t => t < .75, { foes: [[0, 40], [0, 104]], at: (_, S) => (S.cut && S.p.z > 24 ? { dash: true, mx: 1 } : {}) }), n = q.of('land').filter(e => e.heavy); ok(n.length === 1 && q.hurt(q.E[0]) > 0 && !q.hurt(q.E[1]) && !q.S.cut, `dashing out of a lunge: lands ${n.length}, first ${q.hurt(q.E[0])}, far ${q.hurt(q.E[1])}`); }
  // The Long Silence: a tap cuts, a hold slams, and the slam lands where the ring said it would
  { const q = play('g_hush', 1.6, t => t < .05 || t > .8 && t < .85, { foes: [[0, 30]] }); ok(!q.of('slam').length && q.of('swing').map(e => e.n).join() === '1,2', `two taps: ${q.of('swing').map(e => e.n)}`); }
  { let ring: any = null; const q = play('g_hush', 1.6, (t, S) => { const on = t < 1; if (on) ring = S.heft?.(); return on; }, { foes: [[0, 30], [0, 125], [70, 50], [0, -70]] }), [l] = q.of('slam'); ok(q.of('full').length === 1 && q.of('raise').length === 1 && q.of('slam').length === 1, 'one raise is not one slam'); ok(!!l && l.big === 1 && near(l.r, LONG.atk3.r * 2) && l.just, `a full slam: ${JSON.stringify(l)}`); ok(!!l && Math.hypot(l.x - ring.x, l.z - ring.z) < 4 && near(l.r, ring.r), `the ring lies about where it will land, by ${l && Math.hypot(l.x - ring.x, l.z - ring.z).toFixed(1)}, ${l?.r} not ${ring?.r}`); ok(q.E.slice(0, 3).every(e => q.hurt(e) > 0) && !q.hurt(q.E[3]), `a full slam reaches ${q.E.map(e => q.hurt(e) > 0)}`); }
  { const dmg = (T: number) => { const q = play('g_hush', T + .6, t => t < T, { foes: [[0, 40]] }); return q.hurt(q.E[0]); }, now = dmg(RAISE.full + .1), late = dmg(RAISE.full + .5), half = dmg(.5); ok(near(now, late * RAISE.true) && late > half && half > 0, `on the beat ${now}, late ${late}, early ${half}`); }
  // what is raised stays raised through a dash and a Judgment, and falls once the hands are free
  { const q = play('g_hush', 2, t => t < 1.2, { foes: [[0, 40]], at: t => (Math.abs(t - .3) < .009 ? { dash: true, mx: 1 } : Math.abs(t - .8) < .009 ? { cast: true } : {}) }); ok(q.of('raise').length === 1 && q.of('slam').length === 1 && q.of('dash').length === 1 && q.S.m.casts === 1, `raise ${q.of('raise').length}, slam ${q.of('slam').length}, dash ${q.of('dash').length}, Judgment ${q.S.m.casts}`); }
  { const q = play('g_hush', 1, t => t < .6, { at: t => (t > .35 ? { dash: t < .37, mx: 1 } : {}) }); ok(q.of('slam').length === 1 && q.of('slam')[0].at >= .5, 'letting go during a dash loses the slam'); } { const a = play('g_hush', 1.4, t => t < 1.2, { at: () => ({ mx: 1 }) }).S.p.x, b = play('g_sword', 1.4, () => false, { at: () => ({ mx: 1 }) }).S.p.x; ok(a > b * .6 && a < b * .92, `with it raised you walk ${(a / b).toFixed(2)} as fast`); }
  // your first chest holds one of them, the Abbot's gate the other, and after that chance decides again
  const rnd = dice(41), kind = (it: Item) => !!PIECES.find(q => q.id === it.id)?.rule, own = (id: string): Item => ({ id, q: 0, m: [], v: 4 }); let early = 0, other = 0, both = 0, dull = 0; for (let i = 0; i < 400; i++) { const have = [own('g_sword')], a = unpack(rnd, 'elite', 0, have, []); early += +kind(a); const b = unpack(rnd, 'gate', 0, [...have, a], [a]); both += +(wearOf(b) === 'weapon'); other += +(unpack(rnd, 'gate', 0, [...have, own('g_even')], []).id === 'g_hush'); dull += +(wearOf(unpack(rnd, 'gate', 0, [...have, own('g_even'), own('g_hush')], [])) === 'weapon'); } ok(early === 400 && other === 400 && !both && dull < 120, `first chests: ${early}, the other one ${other}, twice in a run ${both}, by chance ${dull}`);
  const J = JSON.parse(readFileSync('public/art/S.json', 'utf8')), A = J.chars.blade; for (const k of ['lunge', 'raise', 'loft', 'bear', 'fell']) ok(A[k]?.f.length === 8, `he has no picture for ${k}`); for (const k of ['fall', 'glint', 'nick', 'nickX', ...[0, 1, 2].flatMap(i => ['slashE_', 'backE_', 'slashL_', 'backL_', 'crater_', 'boom_bone_'].map(q => q + i)), 'lance_0', 'lance_1']) ok(J.fx[k], `no picture ${k}`);
}
{ // the wardrobe is as large as its map says, and everything has its pictures
  const J = JSON.parse(readFileSync('public/art/S.json', 'utf8')), F = J.fx; for (const q of [...PIECES, ...RELICS]) for (const k of ['i_', 'j_', 'J_']) ok(F[k + q.id], `no picture ${k}${q.id}`); ok(F.find?.f[0].length === 6 && F.mark_haul && J.chars.coffer.open.n === 9, 'the chest is not painted'); for (const M of WARDS) { const f = J.frames[F[M.n].f[0][0]], r = M.pic === 'J_' ? 16 : 12, P = [...M.worn, ...M.bag]; ok(f[2] === M.w && f[3] <= M.h && f[3] >= M.h - 4, `${M.n} is ${f[2]}x${f[3]}, not ${M.w}x${M.h}`); ok(P.every(([x, y], i) => x > r && x < M.w - r && y > r && y < M.h - r && P.every(([a, b], j) => i === j || Math.abs(a - x) > r * 2 || Math.abs(b - y) > r * 2)), `two places of ${M.n} overlap`); ok(M.bag.length === ROOM && M.worn.length === SLOTS.length, 'places are missing'); } ok(worthAsh({ id: 'nail', q: 2, m: [] }) > worthAsh({ id: 'nail', q: 0, m: [] }), 'ash'); ok(!!MARK.size, 'marks');
}
console.log(bad.length ? bad.join('\n') : `${n} checks of items passed`); process.exit(bad.length ? 1 : 0);
