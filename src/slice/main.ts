import { Bench } from './bench.ts';
import './terminal.css';
import { TUNES } from './sound';
import { Intro } from './intro';
import { Title } from './title';
import { Doors } from './doors.ts';
import { Museum } from './museum';
import { DEFAULT_ZOOM, RunZoom } from './zoom.ts';
import { TOLLS } from '../sim/data';
import { Grounds } from '../sim/road.ts';
import { YARD, NAVE, confine } from '../sim/camp.ts'; import type { Told } from './camp'; import { Tome } from './tome'; import { TOME } from '../sim/tome.ts'; import { Renderer } from '../gl'; import type { Atlas } from '../game'; import { Sim, type Input } from '../sim/sim'; import { Bot, SKILLS } from '../sim/bot'; import { View } from './view'; import { Hud } from './hud'; import { called, marked, unpack, wearOf, type Item } from '../sim/data'; import { better, earned, NONE, Recap, verdict, type Best, type End } from './recap'; import { AshTree } from './ashtree'; import { PathPage } from './path'; import { merit, WAY, WAYS } from '../sim/ways'; import { Lesson } from './lesson'; import { Bag } from './bag'; import { Spoils } from './spoils'; import { Audio2 } from './audio'; import { grain } from './grain'; import { board, boardName, cap, findBoard, learn, makeOf, TYPES, typed, type Board, type Dev } from './pads'; import './slice.css';
const cv = document.querySelector<HTMLCanvasElement>('#game')!, live = document.querySelector<HTMLElement>('#live')!, stat = document.querySelector<HTMLElement>('#status')!; const say = (s: string) => { if (live.textContent !== s) live.textContent = s; };
type Mode = 'intro' | 'title' | 'options' | 'tree' | 'bag' | 'way' | 'camp' | 'tome' | 'run' | 'pause' | 'loot' | 'over';
/** Fetch with progress, so the first visit shows how far along it is. */
const FILES = ['art/S.json', 'art/S.webp', 'art/S_n.webp', 'art/S_ground.webp', 'art/S_ground_n.webp', 'art/S_sh.webp', 'art/S_fx.webp', 'art/S_ui.webp', 'sfx/fx.flac'];
async function load(): Promise<Blob[]> { const bar = document.querySelector<HTMLElement>('#bar i'), got = FILES.map(() => 0), all = FILES.map(() => 0), show = () => { if (bar && all.every(Boolean)) bar.style.width = `${Math.min(100, Math.round(got.reduce((a, b) => a + b, 0) / all.reduce((a, b) => a + b, 0) * 100))}%`; };
  return Promise.all(FILES.map(async (f, i) => { const q = await fetch(f); if (!q.ok || !q.body) throw new Error(`${f} (${q.status})`); all[i] = Number(q.headers.get('content-length')) || 1; const rd = q.body.getReader(), parts: BlobPart[] = []; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value as BlobPart); got[i] = Math.min(all[i], got[i] + value.length); show(); } got[i] = all[i]; show(); return new Blob(parts); })); }
async function boot() {
  if (!matchMedia('(any-pointer: fine)').matches && !navigator.getGamepads?.().some(Boolean)) { stat.textContent = 'Judgment needs a keyboard and mouse. Please open this link on a computer.'; return; }
  const R = new Renderer(cv), snd = new Audio2(), files = await load(), m = JSON.parse(await files[0].text()), [col, nrm, g, gn, sh, fx, ui] = await Promise.all(files.slice(1, 8).map(b => R.texture(b))); snd.early.set('fx.flac', files[8].arrayBuffer()); const a = { ...m, tex: { col, nrm, g, gn, sh, fx, ui }, T: 0 } as Atlas;
  const v = new View(R, a, snd), H = new Hud(v), Z = new Recap(H), T = new AshTree(H), P = new PathPage(H), L = new Bag(H), O = new Spoils(H, L), K = new Tome(H); const save = (k: string, s: string) => { try { localStorage.setItem(k, s); } catch { /* storage may be blocked */ } }; let S = new Sim(7), mode: Mode = 'title', from: Mode = 'title', bot: Bot | null = null, best = 0, tier = 0, over = 0, end: End | null = null, bests: Best = { ...NONE }, rec = false, dev: Dev = 'mouse'; try { best = Math.min(9, Number(localStorage.getItem('ashen.toll') ?? 0) || 0); /* Candlelit is the light of this game. Whoever once tried another one is put back to it a single time; what they pick after that is kept */ if (!localStorage.getItem('ashen.candle')) { localStorage.removeItem('ashen.mood'); localStorage.setItem('ashen.candle', '1'); } bests = { ...NONE, ...JSON.parse(localStorage.getItem('ashen.best') ?? '{}') }; T.load(localStorage.getItem('ashen.tree')); P.load(localStorage.getItem('ashen.path')); L.load(localStorage.getItem('ashen.bag'), localStorage.getItem('ashen.relics')); } catch { /* storage may be blocked */ }
  /** For whoever listens instead of looking: the keys as they are printed here. */ const named = () => cv.setAttribute('aria-label', `Judgment. Move with ${['W', 'A', 'S', 'D'].map(cap).join(' ')}, attack with J, dash with Space, Judgment with K, Wrath with L. Zoom with the wheel or plus and minus. Press 0 to reset the view.`); try { const kb = localStorage.getItem('ashen.keys'); if (kb === 'qwerty' || kb === 'azerty') board.pick = kb; } catch { /* storage may be blocked */ } void findBoard().then(named);
  const keys = new Set<string>(); let mx = innerWidth / 2, my = innerHeight / 3, mb = 0, dashQ = false, castQ = false, wrathQ = false, atkQ = false, inside = true, /** A blade that was raised when a card came up stays raised this long afterwards, until your hand is back on the button. */ aloft = 0;
  let reveal = 1;
  let intro: Intro | null = null, title: Title | null = null, arrived = false, pointerMoved = false;
  try { arrived = !!(localStorage.getItem('ashen.intro') || localStorage.getItem('ashen.camp')); } catch { /* in-memory progress */ }
  const leaveRoad = () => { title = null; intro = null; v.look = null; R.travel = [0, 0]; };
  const announceTitle = () => say('Judgment. Press Enter to play, O for options.');
  const scene = () => {
    leaveRoad(); v.reset(); bot = null; end = null;
    title = new Title(been(), calm); S = title.world;
    v.bare = v.aiming = false; v.quiet = true;
    v.yard.remember(bests); title.enter(v); announceTitle();
  };
  /** Arrive at the courtyard after the first walk, or back through the gate after a run. */
  const camp = (from: 'title' | 'run') => { leaveRoad(); const [x, z, a] = YARD[from]; S = new Grounds(); Object.assign(S.p, { x, z, a }); bot = null; end = null; v.reset(); v.bare = v.quiet = false; v.aiming = false; dashQ = castQ = wrathQ = atkQ = false; mb = 0; v.yard.remember(bests); open('camp'); snd.muffle(0); snd.music('camp'); try { v.yard.green = !localStorage.getItem('ashen.camp'); } catch { /* keep the hint */ } say(`Camp. Walk up to something and press ${H.say('use')}, or press N to cycle through camp stations. Tab opens the debug panel.`); };
  /** Older saves already know the way to camp. */ const been = () => arrived || T.any || L.any || bests.time > 0 || best > 0 || !!P.on;
  /** What is written in the camp. */
  const told = (): Told => { const n = L.fresh.size, q = tier ? TOLLS[tier - 1] : null, way = P.on ? WAY.get(P.on)!.name : ''; return {
    nave: { name: 'Church', line: 'Travel to the altar' }, gate: { name: 'Start run', line: '' }, tome: { name: 'Book', line: 'Powers, items and enemies' }, tree: { name: 'Talents', line: `${T.ash} ash to spend`, news: T.ready }, bag: { name: 'Inventory', line: n ? `${n} new ${n > 1 ? 'items' : 'item'}` : 'Change your gear', news: n > 0 },
    way: { name: way ? `Class: ${way}` : 'Class', line: P.waiting ? `${P.waiting} talent ${P.waiting > 1 ? 'points' : 'point'} to spend` : P.ready ? 'New classes to try' : way ? 'Change class or talents' : 'Choose a class', news: P.ready },
    tier: { name: tier ? `Difficulty ${tier}` : 'Difficulty', line: !best ? 'Beat the Abbot to unlock' : q ? q.text : `Normal. You can go up to ${best}` } }; };
  /** The book lies open over the camp, which waits behind it exactly as you left it. */ let yard: Sim | null = null;
  const read = () => { yard = S; open('tome'); K.enter(); S = K.S; v.reset(); v.quiet = true; v.aiming = false; dashQ = castQ = wrathQ = atkQ = false; snd.play('book', { bus: 'ui' }); say(`Book. ${K.tell()}`); };
  const shut = () => { if (yard) S = yard; yard = null; v.reset(); v.look = null; v.quiet = false; v.yard.shown('tome'); open('camp'); snd.play('book', { bus: 'ui', rate: .86 }); };
  const leaf = (f: () => void) => { const c = K.ch, p = K.pg; f(); if (c === K.ch && p === K.pg) snd.play('press', { bus: 'ui', db: -5 }); else snd.play('leaf', { bus: 'ui' }); say(K.tell()); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tr: Doors | null = null;
  const busy = () => !!title?.leaving || !!tr;
  const go = (change: () => void) => {
    if (busy()) return;
    clearInput();
    tr = new Doors(calm, () => { clearInput(); change(); });
    snd.play('open', { bus: 'ui', rate: .82, vary: 0, db: -5 });
  };
  const transition = (dt: number) => {
    if (!tr) return;
    if (tr.step(dt)) snd.play('seal', { bus: 'ui', rate: .83, vary: 0, db: -2 });
    R.door = tr.frame;
    if (tr.finished) {
      tr = null;
      if (mode === 'run') { H.in = 0; H.sel = -1; }
    }
  };
  const open = (q: Mode) => { mode = q; H.in = 0; H.sel = -1; }, home = () => { open('title'); scene(); snd.muffle(0); snd.music('camp'); }; /** What the first runs have taught you so far. */
  /* what you were told in play, and how often */ try { Object.assign(v.known, JSON.parse(localStorage.getItem('ashen.met') ?? '{}')); } catch { /* start again */ } v.onKnown = () => save('ashen.met', JSON.stringify(v.known));
  const Q = H.taught = new Lesson(s => save('ashen.known', s), (() => { try { return localStorage.getItem('ashen.known') ?? ''; } catch { return ''; } })());
  /** The gamepad in use: the first one plugged in, whichever slot the browser gave it. */
  const gamepad = () => navigator.getGamepads?.().find(q => q?.connected) ?? null;
  const down = (c: string): boolean => { const g = dev === 'pad' ? gamepad() : null; return g ? c === 'stick' ? Math.hypot(g.axes[0], g.axes[1]) > .25 : !!g.buttons[+c.slice(1)]?.pressed : c === 'lmb' ? !!(mb & 1) : c === 'rmb' ? !!(mb & 4) : keys.has(c === 'Space' ? c : 'Key' + c) || keys.has('Arrow' + ({ W: 'Up', A: 'Left', S: 'Down', D: 'Right' }[c] ?? '')); };
  const start = () => { leaveRoad(); S = new Sim((Math.random() * 2 ** 31) | 0, tier, { ...T.got }, L.kit, P.walk); S.openPaths(P.got); Q.begin(S); bot = null; mode = 'run'; H.in = 0; H.sel = -1; over = 0; end = null; v.reset(); v.bare = v.quiet = false; snd.muffle(0); v.sound.begin(); say('Run started. Kill enemies to earn your first blessing.'); };
  /** The run is over, one way or another: remember the best of it, and work out what this one opened. Bots leave no records. */
  const close = (how: End['how']) => { end = { how, old: { ...bests }, opened: 0, ash: 0, finds: 0, merit: 0, points: 0 }; if (bot) return; const got: Item[] = []; for (const k of S.hoard) got.push(unpack(Math.random, k, S.tier, [...L.all, ...got], got)); L.add(got); end.finds = got.length; end.ash = S.ash(); T.gain(end.ash); if (S.walk) { end.merit = merit(S.t, !!S.boss, how === 'won'); end.points = P.earn(end.merit); save('ashen.path', P.save); } O.begin(S.hoard, got); save('ashen.bag', L.save); save('ashen.tree', T.save); bests = better(S, how === 'won', bests); save('ashen.best', JSON.stringify(bests)); if (how === 'won' && tier >= best && best < 9) { best = tier + 1; end.opened = best; save('ashen.toll', String(best)); } };
  const recap = () => { mode = 'over'; H.in = calm ? 9 : 0; H.sel = -1; mb = 0; snd.muffle(0); snd.music('camp', 1.2); if (end) say([...verdict(S, end), earned(S, end)].filter(Boolean).join('. ')); };
  /** First what you won, if anything, then how it went. */
  const homeward = () => { if (bot || !O.any) { recap(); return; } mode = 'loot'; H.in = calm ? 9 : 0; H.sel = -1; mb = 0; snd.muffle(0); snd.music('camp', 1.2); say(`Rewards. ${O.L.length} ${O.L.length > 1 ? 'chests' : 'chest'}. Press ${H.say('ok')} to open.`); };
  const lift = (i?: number) => { if (H.in < .35 || !O.open(i)) return false; snd.play('lid', { bus: 'ui' }); if (O.L[O.sel].it.q >= 2) snd.play('grace', { bus: 'ui', vary: 0, db: -2, at: .3 }); say(O.tell()); return true; };
  /** The three pages between runs, one behind the other. */ const NEXT: Record<string, [string, string]> = { tree: ['bag', 'Inventory'], bag: ['way', 'Class'], way: ['tree', 'Talents'] }; /** What a player would change. */ const OPT = ['snd', 'mus', 'shake', 'full', 'keys'], rows = (): [string, string, string | number][] => [['snd', 'Sound effects', snd.vol.sfx], ['mus', 'Music', snd.vol.music], ['shake', 'Screen shake', v.shakeOn > .7 ? 'Full' : v.shakeOn ? 'Half' : 'Off'], ['full', 'Full screen', document.fullscreenElement ? 'On' : 'Off'], ['keys', 'Keyboard', board.pick === 'auto' ? `Auto: ${boardName()}` : boardName()]];
  const canDebug = () => !museum && !tr && (mode === 'camp' || (mode === 'run' && S.state === 'play') || !!intro && !intro.paused);
  const showing = () => bench.open && canDebug();
  let museum: Museum | null = null;
  const clearInput = () => {
    keys.clear(); mb = 0; dashQ = castQ = wrathQ = atkQ = false; H.btns.length = 0; H.hot = '';
  };
  // No scene reset here. The same knight, candle flames and motes keep moving.
  const enterChurch = (shot: Title) => {
    title = null; intro = shot.intro; v.quiet = false;
    pointerMoved = false; reveal = 0;
    clearInput(); aloft = 0; snd.muffle(0);
    if (intro) {
      intro.fromTitle(); open('intro'); say(intro.tell(H));
    } else {
      open('camp');
      try { v.yard.green = !localStorage.getItem('ashen.camp'); } catch { /* keep the hint */ }
      say(churchHint());
    }
  };
  const churchHint = () => 'The church. Press ' + H.say('r') + ' for personal bests, ' + H.say('use') + ' to return to camp.';
  const travel = (north: boolean) => {
    go(() => {
      const p = S.p;
      Object.assign(p, { x: 0, z: north ? NAVE : YARD.title[1], a: 0, at: 0, act: 'move', vx: 0, vz: 0, speed: 0, moving: false, dbuf: 0 });
      v.reset(); v.aim = [0, p.z + 60]; pointerMoved = false;
      v.yard.tick(0, S, '');
      say(north ? churchHint() : 'Back in camp.');
    });
  };
  const beginRoad = (replay: boolean) => {
    leaveRoad(); clearInput(); if (bench.open) bench.toggle(); bot = null; end = null; aloft = 0;
    intro = new Intro(replay, calm); S = intro.road;
    open('intro'); v.reset(); v.bare = v.quiet = v.aiming = false;
    v.aim = [S.p.x, S.p.z + 60];
    v.yard.hard = tier > 0;
    snd.muffle(0); snd.music('camp'); say(intro.tell(H));
  };
  const finishRoad = () => {
    if (!intro) return;
    if (!intro.replay) {
      if (intro.finished) Q.finishRoad();
      arrived = true; save('ashen.intro', '1');
    }
    const p = S.p, walked = intro.finished;
    clearInput(); camp('title');
    if (walked) Object.assign(S.p, { x: p.x, z: p.z, a: p.a, at: p.at });
  };
  const roadAction = (id: string) => {
    if (!intro || busy()) return;
    if (id === 'skipShot' && intro.opening) intro.skipShot();
    if (id === 'skipRoad' && intro.paused) { go(finishRoad); return; }
    if (id === 'rest' || id === 'continue') {
      intro.paused = id === 'rest'; clearInput(); snd.muffle(intro.paused ? 2 : 0);
    }
    say(intro.tell(H));
  };
  const visit = () => {
    clearInput();
    R.resize(360, 0, true);
    museum = new Museum(v, say, () => {
      clearInput(); museum = null;
      say(mode === 'camp' ? 'Back in camp.' : 'Run resumed.');
    });
  };
  const bench = new Bench(H, say, action => {
    if (action === 'museum') visit();
    if (action === 'styles') location.href = 'styles.html';
    if (action === 'intro') beginRoad(true);
    if (action === 'music' && mode === 'run' && !S.boss) v.sound.begin();
    if (action === 'points') { P.all = !!bench.settings.play.points; T.all = !!bench.settings.play.ash; }
  });
  addEventListener('paste', e => {
    if (!showing() || !e.clipboardData) return;
    if (e.target instanceof HTMLInputElement && !e.clipboardData.getData('text/plain').trimStart().startsWith('{')) return;
    e.preventDefault();
    bench.paste(e.clipboardData.getData('text/plain'));
  });
  /** One option changes: to a step 1 to 10, one step up or down, or on to its next value. */
  const set = (id: string, k: string) => { if (id === 'snd' || id === 'mus') { const q = id === 'snd' ? 'sfx' : 'music', o = snd.vol[q]; snd.vol[q] = k === 'm' ? (o ? 0 : .7) : k === '+' || k === '-' ? Math.max(0, Math.min(1, Math.round(o * 10 + (k === '+' ? 1 : -1)) / 10)) : +k / 10; snd.apply(); if (id === 'snd') snd.play('press', { bus: 'ui' }); say(`${id === 'snd' ? 'Sound effects' : 'Music'} ${Math.round(snd.vol[q] * 100)} percent`); return; } snd.play('press', { bus: 'ui' }); if (id === 'shake') { bench.set('shake', v.shakeOn > .7 ? .5 : v.shakeOn ? 0 : 1); } else if (id === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } else if (id === 'keys') { const L: Board[] = ['auto', 'qwerty', 'azerty']; board.pick = L[(L.indexOf(board.pick) + 1) % 3]; save('ashen.keys', board.pick); named(); } };
  const act = (id: string) => { if (!id || busy()) return; if (intro) { roadAction(id); return; } if (mode === 'camp' && id !== 'options' && v.yard.green) { v.yard.green = false; save('ashen.camp', '1'); } if (id !== 'quit') H.sure = false; if (id === 'bests' && mode === 'camp') {
      say(v.yard.toggleBests() ? 'Personal bests. Press Escape to close.' : churchHint());
      return;
    } if (id === 'nave' || id === 'returnCamp') { travel(id === 'nave'); return; } if (id === 'begin' && title) {
      clearInput(); title.play(v); snd.play('seal', { bus: 'ui' });
    } else if (id === 'gate') { go(start); } else if (id === 'options') { from = mode; open('options'); snd.play('press', { bus: 'ui' }); say('Options. Up and down to choose, left and right to change, ' + H.say('back') + ' to go back.'); } else if (id === 'tome') read(); else if (mode === 'tome') { if (id === 'back') shut(); else if (id.startsWith('tab')) leaf(() => K.open(+id.slice(3))); else if (id.startsWith('leaf')) leaf(() => K.over(id === 'leaf+' ? 1 : -1)); else if (id.startsWith('e_')) leaf(() => K.show(id.slice(2))); } else if (id === 'bag') { if (mode !== 'tree' && mode !== 'way') from = mode; open('bag'); L.enter(); snd.play('press', { bus: 'ui' }); say(`Inventory. ${L.tell()}`); } else if (id === 'way') { if (mode !== 'tree' && mode !== 'bag') from = mode; open('way'); P.enter(); save('ashen.path', P.save); snd.play('press', { bus: 'ui' }); say(P.tell()); } else if (mode === 'way' && (id === 'use' || id.startsWith('way'))) { if (id !== 'use') P.look = +id.slice(3); /* only the button chooses a path: a click on its stone is a question */ const done = id !== 'use' && !P.here ? '' : P.use(); if (done) { save('ashen.path', P.save); snd.play('seal', { bus: 'ui', db: done === 'walk' ? 0 : -4, rate: done === 'walk' ? .8 : 1 }); } say(P.tell()); } else if (mode === 'way' && id.startsWith('turn')) { P.turn(+id.slice(4)); snd.play('press', { bus: 'ui' }); say(P.tell()); } else if (mode === 'way' && (id === 'undo' || id === 'reset')) { if (id === 'undo' ? P.undo() : P.reset()) save('ashen.path', P.save); snd.play('press', { bus: 'ui' }); say(P.tell()); } else if (mode === 'bag' && L.navigate(id)) {
      say(L.describe());
    } else if (id.startsWith('place') || id === 'use') { if (id !== 'use') L.look = +id.slice(5); if (L.use()) { save('ashen.bag', L.save); snd.play('seal', { bus: 'ui', db: -3 }); say(L.tell()); } else say(L.tell()); } else if (id === 'next') { if (!lift() && O.done && H.in > .5) { snd.play('press', { bus: 'ui' }); recap(); } } else if (id.startsWith('lid')) lift(+id.slice(3)); else if (mode === 'loot' && id.startsWith('see')) { O.sel = +id.slice(3); say(O.tell()); } else if (id.startsWith('don')) { if (id !== 'don') O.sel = +id.slice(3); const it = O.it; if (it && L.worn.get(wearOf(it)) !== it && L.wear(it)) { save('ashen.bag', L.save); snd.play('seal', { bus: 'ui', db: -3 }); say(`${called(it)} equipped.`); } } else if (id === 'burn') { const n = L.burn(); if (n) { T.gain(n); save('ashen.tree', T.save); save('ashen.bag', L.save); snd.play('fire', { bus: 'ui', rate: 1.1, vary: 0, db: -3 }); say(`Sold for ${n} ash. ${L.tell()}`); } else { snd.play('press', { bus: 'ui' }); if (L.it) say(`Sell ${called(L.it)}? Press ${H.say('b')} to sell or ${H.say('back')} to cancel.`); } } else if (id === 'tree') { if (mode !== 'bag' && mode !== 'way') from = mode; open('tree'); T.enter(); snd.play('press', { bus: 'ui' }); say(`Talents. ${T.ash} ash. ${T.tell()}`); } else if (id.startsWith('lit') || id === 'light') { if (id !== 'light') T.look = +id.slice(3); if (T.light(T.look)) { save('ashen.tree', T.save); snd.play('seal', { bus: 'ui', db: -5 }); snd.play('fire', { bus: 'ui', rate: 1.25, vary: 0, db: -3 }); } say(T.tell()); } else if (id === 'undo') { snd.play('press', { bus: 'ui' }); if (T.undo()) { save('ashen.tree', T.save); say(`Talents reset. ${T.ash} ash.`); } else if (T.sure) say(`Press ${H.say('t')} again to reset all talents and get the ash back.`); } else if (id === 'back') { open(from); if (from === 'title') announceTitle(); if (from === 'over') H.in = 9; snd.play('press', { bus: 'ui' }); } else if (id.includes(':')) set(...(id.split(':') as [string, string])); else if (id === 'tier') { snd.play('press', { bus: 'ui' }); if (best) { tier = (tier + 1) % (best + 1); snd.play('fire', { bus: 'ui', rate: tier ? 1.25 : .8, vary: 0, db: -4 }); } const q = told().tier; say(`${q.name}. ${q.line}`); } else if (id.startsWith('card')) pick(+id[4]); else if (id === 'reroll') { if (H.ready && S.reroll()) { H.in = .3; H.again = true; snd.play('press', { bus: 'ui' }); snd.play('open', { bus: 'ui', db: -5, rate: 1.12, at: .03 }); say(offers()); } } else if (id === 'resume') { mode = 'run'; } else if (id === 'again') { if (H.in > .5) go(start); } else if (id === 'quit') { if (mode === 'pause' && S.t > 20) { if (!H.sure) { H.sure = true; snd.play('press', { bus: 'ui' }); say(`Press ${H.say('g')} again to give up this run.`); return; } H.sure = false; close('left'); v.left = true; homeward(); snd.play('press', { bus: 'ui' }); } else if (mode !== 'over' || H.in > .5) go(() => (been() ? camp('run') : home())); } };
  const offers = () => S.offers.map((o, i) => `${i + 1}: ${o.gild ? 'Make Epic: ' : ''}${(o.calling ? WAY.get(o.calling)!.name + ' with ' + o.boon!.name : o.boon?.name) ?? (o.item ? `${called(o.item)}: ${o.relic!.text} ${o.item.m.map(marked).join(', ')}` : '')}`).join('. '); const pick = (i: number) => { if ((S.state === 'level' || S.state === 'relic') && S.offers[i] && H.ready) {
    const path = S.offers[i].calling;
    S.choose(i);
    if (path) { P.on = path; P.at = WAYS.findIndex(w => w.id === path); save('ashen.path', P.save); }
    H.in = 0; H.sel = -1; mb = 0; atkQ = false; aloft = S.p.load >= 0 ? S.t + .7 : 0; } };
  const toggle = () => { if (mode === 'run' && S.state === 'play') { mode = 'pause'; H.sure = false; H.sel = -1; H.look = 0; say('Paused'); } else if (mode === 'pause') mode = 'run'; };
  const zoom = new RunZoom();
  const canZoom = () => mode === 'run' && S.state === 'play' && !busy();
  addEventListener('keydown', e => {
    if (museum) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (!e.repeat || e.key === 'Backspace') { keys.add(e.code); museum.key(e); }
      return;
    }
    if (canDebug()) {
      if ((e.key === 'Tab' || e.code === 'Tab' || bench.open && e.key === 'Escape') && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (!e.repeat) { clearInput(); bench.toggle(); }
        return;
      }
      if (bench.open) {
        if (bench.key(e)) { if (bench.capturesInput) clearInput(); e.preventDefault(); return; }
        if (e.metaKey || e.ctrlKey) return;
        if (bench.capturesInput || bench.frozen) { e.preventDefault(); return; }
      }
    }
    snd.start(); { const was = cap('Q'); learn(e); if (cap('Q') !== was) named(); } const k = typed(e); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault(); if (e.repeat) return; keys.add(e.code); if (e.isTrusted && dev === 'pad') dev = 'mouse'; if (k !== 'g') H.sure = false;
    if (title?.leaving && (k === 'enter' || k === ' ')) title.skip();
    if (busy()) return;
    if ('jkl'.includes(k)) dev = 'keys';
    if (intro) {
      if (intro.paused) {
        if (k === 'g') roadAction('skipRoad');
        if (k === 'escape' || k === 'enter' || k === 'p') roadAction('continue');
      } else if (k === 'escape' || k === 'p') roadAction('rest');
      else if (intro.opening && (k === 'enter' || k === ' ')) roadAction('skipShot');
      else if (intro.playing) {
        if (k === ' ') dashQ = true;
        if (k === 'e' || k === 'k') castQ = true;
        if (k === 'j') atkQ = true;
      }
      return;
    }
    if (mode === 'options') { const n = OPT.length; if (k === 'escape') act('back'); else if (k === 'arrowdown' || k === 's') H.sel = (H.sel + 1) % n; else if (k === 'arrowup' || k === 'w') H.sel = (Math.max(0, H.sel) + n - 1) % n; else if (H.sel >= 0 && (k === 'arrowleft' || k === 'a')) set(OPT[H.sel], '-'); else if (H.sel >= 0 && (k === 'arrowright' || k === 'd')) set(OPT[H.sel], '+'); else if (H.sel >= 0 && (k === 'enter' || k === ' ')) set(OPT[H.sel], 'm'); if (H.sel >= 0 && mode === 'options') { const q = rows()[H.sel]; say(`${q[1]}: ${typeof q[2] === 'number' ? Math.round(q[2] * 100) + ' percent' : q[2]}`); } return; } const card = mode === 'run' && (S.state === 'level' || S.state === 'relic'); if (card) { const n = S.offers.length; if (k === 'arrowright' || k === 'arrowdown' || k === 'd') H.sel = (H.sel + 1) % n; else if (k === 'arrowleft' || k === 'arrowup' || k === 'a') H.sel = (H.sel + n * 2 - 1) % n; else if ((k === 'enter' || k === ' ') && H.sel >= 0) act('card' + H.sel); else if ('1234'.slice(0, n).includes(k)) act('card' + (+k - 1)); else if (k === 'r') act('reroll'); return; }
    if (mode === 'pause' && (k === 'o' || k === 'g')) { act(k === 'o' ? 'options' : 'quit'); return; } if (mode === 'pause' || mode === 'over') { const x = k === 'arrowright' || k === 'd' ? 1 : k === 'arrowleft' || k === 'a' ? -1 : 0, y = k === 'arrowdown' || k === 's' ? 1 : k === 'arrowup' || k === 'w' ? -1 : 0; if (x || y) { if (mode === 'over') Z.move(x, y); else H.move(S, x, y); return; } } if ((k === 'escape' || k === 'p') && (mode === 'run' || mode === 'pause')) { toggle(); return; } if (mode === 'loot') { if (k === 'enter' || k === ' ') act('next'); else if (k === 'e') act('don'); else if (k === 'arrowright' || k === 'd') { O.move(1); say(O.tell()); } else if (k === 'arrowleft' || k === 'a') { O.move(-1); say(O.tell()); } else if (k === 'escape') recap(); return; } if (mode === 'bag') {
      if (dev !== 'pad') dev = 'keys';
      if (['home', 'end', 'pageup', 'pagedown'].includes(k)) e.preventDefault();
      const action = L.key(k);
      if (action) act(action);
      else say(L.describe());
      return;
    }
    if (mode === 'tree' || mode === 'way') { const x = k === 'arrowright' || k === 'd' ? 1 : k === 'arrowleft' || k === 'a' ? -1 : 0, y = k === 'arrowdown' || k === 's' ? 1 : k === 'arrowup' || k === 'w' ? -1 : 0; const pg = mode === 'way' ? P : T; if (mode === 'way' && dev !== 'pad') { dev = 'keys'; H.hot = ''; } if (x || y) { pg.move(x, y); say(pg.tell()); } else if (k === 'enter') act(mode === 'tree' ? 'light' : 'use'); else if (k === 't') act('undo'); else if (k === 'x' && mode === 'way') act('reset'); else if (k === 'q' && mode === 'way') act('turn' + (P.at + 1) % WAYS.length); else if (k === 'e') act(NEXT[mode][0]); else if (k === 'r') act('again'); else if (k === 'escape') act('back'); return; } if (mode === 'tome') { const x = k === 'arrowright' || k === 'd' ? 1 : k === 'arrowleft' || k === 'a' ? -1 : 0, y = k === 'arrowdown' || k === 's' ? 1 : k === 'arrowup' || k === 'w' ? -1 : 0; if (x || y) leaf(() => K.move(x, y)); else if (k === 'e' || k === 'tab') leaf(() => K.open(K.ch + 1)); else if (k === 'q') leaf(() => K.open(K.ch - 1)); else if (k === 'escape') act('back'); return; }
    if (mode === 'title') {
      if (k === 'arrowup' || k === 'arrowdown' || k === 'w' || k === 's') {
        H.sel = 1 - Title.selection(H);
        say(H.sel ? 'Options' : 'Play');
      } else if (k === 'enter' || k === ' ') act(Title.selection(H) ? 'options' : 'begin');
      else if (k === 'o') act('options');
      return;
    }
    if (mode === 'camp') {
      if ((k === 'r' && v.yard.atAltar) || (k === 'escape' && v.yard.showingBests)) { act('bests'); return; }
      const on = v.yard.on; if (k === 'escape' || k === 'o') act('options'); else if (v.yard.onRoad && (k === 'e' || k === 'enter')) act('returnCamp'); else if (!v.yard.onRoad && k === 'n') { const q = told()[v.yard.next().id]; say(`${q.name}. ${q.line}`); } else if (on && (k === 'e' || k === 'enter')) act(on.id); else if (k === ' ') dashQ = true; return; } if (mode === 'over') { if (k === 'enter') act('again'); else if (k === 'escape') act('quit'); else if (!Z.done && H.in > .5) H.in = 9; return; } if (mode !== 'run') return;
    if (canZoom() && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (k === '-' || e.code === 'NumpadSubtract') zoom.change(-1);
      else if (k === '=' || k === '+' || e.code === 'NumpadAdd') zoom.change(1);
      else if (k === '0') zoom.change(0);
    }
    if (k === ' ') dashQ = true; if (k === 'e' || k === 'k') castQ = true; if (k === 'q' || k === 'l') wrathQ = true; if (k === 'j') atkQ = true; });
  addEventListener('keyup', e => { if (e.code === 'KeyV') bench.peek = false; keys.delete(e.code); }); addEventListener('blur', () => { keys.clear(); mb = 0; bench.release(); bench.peek = false; if (showing() && bench.frozen) return; if (museum) { museum.cancel(); return; } if (intro) { roadAction('rest'); return; } if (mode === 'run' && S.state === 'play') toggle(); });
  cv.addEventListener('wheel', e => {
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    if (showing() && (bench.capturesInput || bench.frozen)) { e.preventDefault(); return; }
    if (mode === 'bag' && !museum && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (L.wheel(e.deltaY * unit, e.timeStamp)) say(L.describe());
      return;
    }
    if (mode === 'way' && !museum && !e.ctrlKey && !e.metaKey && !e.altKey) { if (P.wheel(e.deltaY * unit / R.scale)) e.preventDefault(); return; }
    if (!museum && (!canZoom() || e.ctrlKey || e.metaKey || e.altKey || !e.deltaY)) return;
    e.preventDefault(); mx = e.clientX; my = e.clientY;
    if (museum) museum.wheel(...px(), e.deltaY * unit);
    else zoom.wheel(e.deltaY * unit, e.timeStamp);
  }, { passive: false });
  cv.addEventListener('pointercancel', () => { museum?.cancel(); bench.release(); P.drop(); });
  cv.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; inside = true; pointerMoved = true; if (museum) { museum.move(...px()); return; } if (P.held) P.pull(px()[1]); if (e.movementX || e.movementY) { dev = 'mouse'; H.sel = -1;
      if (mode === 'bag') L.hover(H.hit(...px()));
    } }); cv.addEventListener('pointerdown', e => { snd.start(); mx = e.clientX; my = e.clientY; dev = 'mouse';
    if (museum) {
      if (e.button === 0) {
        if (e.isTrusted) cv.setPointerCapture(e.pointerId);
        museum.down(...px());
      }
      return;
    }
    if (busy() || title && e.button !== 0) return;
    pointerMoved = true;
    const p = px(), id = H.hit(p[0], p[1]);
    if (mode === 'bag') { act(L.pointer(id, e.button)); return; }
    /* the right button takes a rank back, and what may become a pull is only a press once it is let go */
    if (mode === 'way') { H.hot = id; if (e.button === 2 && +id.slice(3) > 0 && id.startsWith('way')) { P.look = +id.slice(3); act('undo'); } if (e.button) return; if (P.grab(id, p[0], p[1], e.pointerType === 'touch')) { if (e.isTrusted) cv.setPointerCapture(e.pointerId); return; } }
    if (mode === 'camp' && (id === 'recordsPanel' || id === 'bests' && e.button !== 0)) return;
    if (mode === 'camp' && !id && v.yard.showingBests) { act('bests'); return; }
    if (showing() && (bench.capturesInput || bench.frozen)) return;
    if (intro && !intro.playing && !id) return; if (id && !(mode === 'run' && S.state === 'play')) { act(id); return; } if (mode === 'over') { if (H.in > .5) H.in = 9; return; } mb |= 1 << e.button; if (e.button === 0) atkQ = true; if (e.button === 2) castQ = true; }); addEventListener('pointerup', e => { bench.release(); if (P.held) { const q = P.drop(); if (q) act(q); else if (mode === 'way') say(P.tell()); return; } if (museum && e.button === 0) { mx = e.clientX; my = e.clientY; museum.up(...px()); return; } mb &= ~(1 << e.button); }); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointerleave', () => { inside = false; });
  const px = (): [number, number] => { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; return [Math.floor((mx - r.left) * d / R.scale), Math.floor((my - r.top) * d / R.scale)]; }; const pads: Record<string, boolean> = {};
  const input = (): Input => { const p = S.p; let x = 0, z = 0; const K = (c: string) => keys.has(c); if (K('KeyA') || K('ArrowLeft')) x--; if (K('KeyD') || K('ArrowRight')) x++; if (K('KeyW') || K('ArrowUp')) z--; if (K('KeyS') || K('ArrowDown')) z++;
    // Leave the knight facing down the aisle until the player takes over.
    const still = !pointerMoved && mode === 'camp' && v.yard.onRoad && !x && !z;
    let atk = !!(mb & 1) || atkQ || K('KeyJ'), aim: [number, number] = still || showing() && bench.capturesInput ? v.aim : v.screenToWorld(...px());
    const gp = gamepad(); if (gp) { const b = (i: number) => gp.buttons[i]?.pressed, ed = (i: number) => { const o = b(i) && !pads[i]; pads[i] = b(i); return o; }; const tilt = Math.hypot(gp.axes[0], gp.axes[1]); if (tilt > .25) { x = gp.axes[0] / tilt; z = gp.axes[1] / tilt; dev = 'pad'; } if (gp.buttons.some(q => q.pressed)) dev = 'pad'; if (ed(0) || ed(5)) dashQ = true; if (ed(3) || ed(6)) castQ = true; if (ed(1)) wrathQ = true; if (dev === 'pad') atk = !!(b(2) || b(7)); if (Math.hypot(gp.axes[2] ?? 0, gp.axes[3] ?? 0) > .3) aim = [p.x + gp.axes[2] * 90, p.z + gp.axes[3] * 90]; }
    if (atk) aloft = 0; else if (S.t < aloft && S.p.load >= 0) atk = true;
    let auto = false; if (dev !== 'mouse') { const gx = gp && Math.hypot(gp.axes[2] ?? 0, gp.axes[3] ?? 0) > .3; if (!gx) { let b = 1e9, e0 = null; for (const e of S.en) { if (e.dead >= 0 || e.st === 'rise') continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < b) { b = d; e0 = e; } } auto = !!e0 && b < 230; aim = e0 && b < 230 ? [e0.x, e0.z] : [p.x + Math.sin(p.a) * 60, p.z + Math.cos(p.a) * 60]; } } v.aim = S.law.on && auto ? S.law.spread(aim[0], aim[1]) : aim; const o: Input = { auto, mx: x, mz: z, ax: aim[0], az: aim[1], atk, dash: dashQ, cast: castQ, wrath: wrathQ }; dashQ = castQ = wrathQ = atkQ = false; return o; };
  /** In menus a gamepad types the keys a keyboard would (`TYPES`). The buttons are watched all the time, so one that is held does nothing on the next screen, and none does anything in the fight until it is let go. */
  const was: boolean[] = []; const padMenu = () => { const gp = gamepad(); if (!gp) return; H.make = makeOf(gp.id); const play = intro ? intro.playing : mode === 'run' && S.state === 'play', b = (i: number) => !!gp.buttons[i]?.pressed, [ax, ay] = gp.axes, K = [...TYPES(intro?.paused ? 'pause' : mode), 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageDown', 'PageUp', 'q', 'x']; [b(0), b(1), b(2), b(3), b(4) || b(8), b(9), b(12) || ay < -.6, b(13) || ay > .6, b(14) || ax < -.6, b(15) || ax > .6, mode === 'bag' && b(5), mode === 'bag' && b(6), mode === 'way' && b(5), mode === 'way' && b(6)].forEach((on, i) => { const old = was[i]; was[i] = on; if (!on || old) return; dev = 'pad'; if (K[i] && (!play || i === 5)) dispatchEvent(new KeyboardEvent('keydown', { key: K[i] })); }); if (!play || tr) for (let i = 0; i < 8; i++) pads[i] = b(i); };
  addEventListener('gamepaddisconnected', () => { if (museum || dev !== 'pad' || gamepad()) return; dev = 'mouse'; if (intro) roadAction('rest'); else if (mode === 'run' && S.state === 'play') toggle(); });
  const step = (dt: number) => {
    if (museum) { museum.tick(dt,keys); return; }
    dt = bench.clock(dt, showing(), S, !intro && (mode === 'camp' || mode === 'run' && S.state === 'play') && !tr);
    if (!dt) return;
    if (canZoom()) zoom.tick(dt, calm);
    if (reveal < 1) reveal = Math.min(1, reveal + dt / .26);
    padMenu(); transition(dt); H.tick(dt, S);
    // Let the new scene breathe without spending any of the player's run time.
    if (tr && mode === 'run') { v.aiming = false; v.update(dt, S); return; }
    if (title) {
      if (title.tick(dt, v)) enterChurch(title);
      v.sound.rest(dt, false);
      return;
    }
    if (intro) {
      if (!intro.paused) {
        if (v.stop > 0) { v.stop -= dt; v.shake = Math.max(0, v.shake - dt * 10); return; }
        intro.step(dt, intro.playing ? input() : null, v);
        say(intro.tell(H));
        if (intro.finished) finishRoad();
      }
      return;
    }
    const card = S.state === 'level' || S.state === 'relic'; if (v.bare) { v.aiming = false; v.update(dt, S); v.sound.rest(dt, false); return; } if (mode === 'tome') { /* the scene in the window plays by the rules of a run, without its sounds */ if (v.stop > 0) v.stop -= dt; else K.step(dt); S = K.S; if (K.fresh()) v.reset(); v.quiet = true; v.update(dt, S); v.sound.rest(dt, true); return; } if (S.camp) { const none = { mx: 0, mz: 0, ax: S.p.x + Math.sin(S.p.a) * 60, az: S.p.z + Math.cos(S.p.a) * 60, atk: false, cast: false, dash: false, wrath: false }, o = mode === 'camp' && !busy() ? input() : null; v.aiming = false; v.yard.hard = tier > 0; S.step(dt, o ? { ...none, mx: o.mx, mz: o.mz, dash: o.dash } : none); confine(S.p); const out = v.yard.tick(dt, S, mode === 'camp' && !showing() ? H.hot : ''); v.update(dt, S); v.sound.update(dt, S, { live: false, card: false }); v.sound.rest(dt, true); if (out && mode === 'camp') act('gate'); return; } if (mode === 'pause' || mode === 'options') { snd.muffle(2); v.aiming = false; return; } v.aiming = mode === 'run' && S.state === 'play';
    if (v.stop > 0) { v.stop -= dt; held += dt; v.shake = Math.max(0, v.shake - dt * 10); return; } const was = S.state; const n = dt > 1 / 50 ? 2 : 1; const slow = v.pace(dt), sdt = dt * slow * (S.state === 'dead' || S.state === 'won' ? .6 : 1); let i: Input | null = null; if (bot) { if (card) S.choose(Math.max(0, bot.choose(S))); i = bot.input(S); v.aim = [i.ax, i.az]; } else if (S.state === 'play') i = input(); if (!bot && mode === 'run') Q.update(dt, S, i); const none: Input = { mx: 0, mz: 0, ax: S.p.x, az: S.p.z + 9, atk: false, cast: false, dash: false, wrath: false }; if (!v.left) for (let q = 0; q < n; q++) { S.step(sdt / n, i ?? none); if (i) i = { ...i, dash: false, cast: false, wrath: false }; } if (S.state !== was) { H.in = 0; H.again = false; H.sel = -1; if (S.state === 'level' || S.state === 'relic') say(offers()); } v.update(dt * slow, S); v.sound.update(dt, S, { live: mode === 'run' && !bot || rec, card });
    if (mode === 'run' && (S.state === 'dead' || S.state === 'won')) { if (!end) close(S.state === 'won' ? 'won' : 'fell'); const at = Recap.CARVE[end!.how]; if (over < at && over + dt >= at) { snd.play('seal', { bus: 'ui', rate: .72, vary: 0, db: -3 }); if (S.state === 'won') snd.music('camp', 1.2); } over += dt; if (over > (S.state === 'won' ? 4.2 : 1.9)) homeward(); } };
  const draw = () => {
    const panel = showing();
    bench.prepare(panel, mode === 'run', S);
    const pointer = () => !(panel && bench.capturesInput) && inside && dev === 'mouse';
    R.hudOpacity = !panel && !museum && (mode === 'intro' && intro?.playing || mode === 'camp') ? reveal : 1;
    if (tr && (mode === 'camp' || mode === 'run')) R.hudOpacity *= tr.hudOpacity;
    size(); if (museum) { museum.draw(...px()); return; } const p = px(); H.btns = H.btns.slice(0, 0); H.sharp = []; H.dev = dev; R.trim = () => { if (!R.clean && mode === 'run' && S.state === 'play') H.trim(S); for (const f of H.sharp) f(); }; R.over = inside && dev === 'mouse' ? p : [-99, -99]; if (mode === 'tome') { K.aim(); v.look = K.look; }
    if (title) {
      const shot = title;
      shot.camera(v);
      v.draw(S, () => {
        if (R.clean) return;
        if (mode === 'options') H.options(rows(), '{back}Back');
        else shot.draw(H);
        H.hot = pointer() && pointerMoved && H.sel < 0 ? H.hit(...p) : '';
        if (pointer() && pointerMoved && !shot.leaving) shot.pointer(v, ...p, !!H.hot);
        H.rate();
      }, q => shot.scenery(v, q));
      return;
    }
    if (intro) {
      const shot = intro;
      shot.camera(v);
      v.draw(S, () => {
        if (!R.clean) shot.draw(H, down);
        H.hot = dev === 'mouse' ? H.hit(...p) : '';
        if (pointer() && (shot.playing || shot.paused || H.hot)) H.cursor(...p, !!H.hot || !!mb);
      }, q => shot.scenery(v, q));
      return;
    }
    v.draw(S, () => { if (!R.clean) { if (mode === 'camp') v.yard.words(H, told(), panel); else if (mode === 'tome') { K.draw(); H.row([['tab' + (K.ch + TOME.length - 1) % TOME.length, '{prev}Previous'], ['back', '{back}Back'], ['tab' + (K.ch + 1) % TOME.length, '{next}Next']]); } else if (mode === 'loot') O.draw(); else if (mode === 'tree' || mode === 'bag' || mode === 'way') { if (mode === 'bag') L.draw(); else (mode === 'way' ? P : T).draw(); const [to, name] = NEXT[mode]; H.row([['back', '{back}Back'], [to, `{e}${name}`], ['again', '{r}Start run']]); } else if (mode === 'options') H.options(rows(), '{back}Back'); else { if (mode === 'run' && S.state === 'play') { H.play(S); Q.draw(H, down); } else if (mode === 'run' && end) Z.fall(S, end, over); if (mode === 'pause') H.build(S, 'PAUSED', `${S.tier ? `Difficulty ${S.tier}   ` : ''}Level ${S.p.lvl}   ${S.p.kills} kills   ${S.m.perfect} perfect dashes`, [['resume', '{menu}Resume'], ['options', '{o}Options'], ['quit', H.sure ? '{g}Sure? Give up' : '{g}Give up', H.sure]]); else if (mode === 'over' && end) { Z.foot = H.W < 440 ? 64 : 40; Z.draw(S, end); if (H.in > .3) { const n = Math.round(end.ash * Math.max(0, Math.min(1, (H.in - .9) / .8))), glow = T.ready || P.ready || L.fresh.size > 0, s = end.ash ? `{back}Camp\t+${n}` : '{back}Camp', B = H.row([['again', '{ok}Play again'], ['quit', '', glow]])[1], tw = H.richW(s, B.bold) + (end.ash ? 17 : 0), x = B.x + ((B.w - tw) >> 1); H.rich(s, x, B.y + 7, H.hot === 'quit' || glow ? '#fff0ae' : '#ece9d8', 0, B.bold); if (end.ash) H.put('ash', x + tw - 13, B.y + 4); } } else if ((S.state === 'level' || S.state === 'relic') && !tr) H.cards(S); } }
      const h = dev === 'mouse' ? H.hit(p[0], p[1]) : ''; H.hot = h; if (!panel) H.rate(); if (pointer()) H.cursor(p[0], p[1], !!h || !!(mb & 1)); }); };
  const size = () => {
    const page = !!museum || mode === 'pause' || mode === 'tree' || mode === 'bag' || mode === 'way' || mode === 'loot' || mode === 'tome';
    const inRun = mode === 'run' || mode === 'pause' || (mode === 'options' && from === 'pause');
    const camera = title ? title.zoom() : intro ? intro.zoom() : S.camp ? DEFAULT_ZOOM : inRun ? zoom.value : 1;
    R.resize(360, 0, page, museum ? 1 : camera);
  };
  let last = 0, held = 0; const loop = (n: number) => { requestAnimationFrame(loop); const gone = n - last, dt = Math.min(.05, gone / 1000) || .016; last = n; H.fps.tick(gone); step(dt); draw(); }; scene(); snd.music('camp'); snd.prefetch('camp'); snd.prefetch(TUNES[v.sound.tune][1]); stat.hidden = true; requestAnimationFrame(loop);
  if (import.meta.env.DEV) Object.assign(window, { dbg: { bench, intro: () => beginRoad(true), get prologue() { return intro; }, get museum() { return museum; }, get held() { return held; }, Z, T, L, O, P, K, camp, set best(q: number) { best = q; }, set tier(q: number) { tier = q; }, homeward, get end() { return end; }, set end(q: End | null) { end = q; }, set over(q: number) { over = q; }, get S() { return S; }, set S(q: Sim) { S = q; }, v, H, R, Q, snd, act, /** Straight into the night. `teach()` starts one as a new player gets it. */ start: () => { start(); Q.on = false; S.hold = 1e9; }, teach: () => { Q.known.clear(); start(); }, press: (c: string, on = true) => { if (c === 'lmb' || c === 'rmb') mb = on ? mb | (c === 'lmb' ? 1 : 4) : 0; else if (on) keys.add(c); else keys.delete(c); }, get mode() { return mode; }, set mode(q: Mode) { mode = q; }, bot: (n: string, patron?: import('../sim/data').Patron) => { bot = n ? new Bot({ ...SKILLS[n], patron }, 5) : null; }, sim: (s: number) => { for (let i = 0; i < s * 60; i++) step(1 / 60); v.knight.sync = !v.knight.lazy; draw(); v.knight.sync = false; }, tick: step, draw, grain: () => grain(R), hear: () => { rec = true; v.quiet = false; }, strip: async (o: any) => (await import('./strip')).strip(R, cv, (window as any).dbg.sim, o), ship: async (o: any, n: string, port?: number) => (await import('./record')).ship(o, n, port) } });
}
boot().catch(e => { stat.hidden = false; stat.textContent = `The game did not load: ${e.message}. Reload the page to try again.`; console.error(e); });
