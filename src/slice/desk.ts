import { BOSS_AT } from '../sim/sim.ts';
import { chosen, fresh, GROUPS, KINDS, LAYERS, nameOf, NEWEST, recipe, restore, SOUNDS, type Basics, type Sound } from './basics.ts';
import { button, el, label, pressed } from './dom.ts';

const decibels = (n: number) => (n > 0 ? '+' : '') + n + ' dB';
const minute = (n: number) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
type Knob = { get: () => number; input: HTMLInputElement; out: HTMLElement; show: (n: number) => string };

// The sound page of the console. One line for each sound: what plays, and how loud.
// The chosen line opens and shows everything there is to pick from. The line at the top says what to listen for.
export class SoundDesk {
  readonly root: HTMLElement;
  private b: Basics;
  private say: (s: string) => void;
  private sel = '';
  private looping = false;
  private cycle = 0;
  private dirty = true;
  private past: string[] = [];
  private mark = ''; private markedAt = 0;
  private knobs: Knob[] = [];
  private guide: Record<'step' | 'name' | 'hear' | 'next', HTMLElement>;
  private rows = new Map<string, HTMLElement>();
  private picks = new Map<string, HTMLElement[]>();
  private now = new Map<string, HTMLElement>();
  /** Everything on offer for the chosen sound. */ private shelf!: HTMLElement; private shown = ''; private every = false; private offers = new Map<string, HTMLElement>();
  private solos = new Map<string, HTMLElement>();
  private strips = new Map<string, HTMLElement>();
  private detail: HTMLElement; private often: HTMLElement;
  private mute: HTMLElement; private follow: HTMLElement; private loop: HTMLElement; private old: HTMLElement;
  private bars: HTMLElement[]; private heads: HTMLElement[] = [];
  /** The groups on the right. The long ones are folded until somebody wants them. */ private groups = new Map<string, { box: HTMLElement; toggle: HTMLElement; ids: string[] }>(); private open_ = new Set(['', 'world', 'place']);

  constructor(parent: HTMLElement, basics: Basics, say: (s: string) => void) {
    this.b = basics; this.say = say;
    const root = this.root = el('div', parent, 'desk'), d = () => this.b.desk;

    const top = el('div', root, 'desk-guide');
    const line = el('div', top, 'term-line');
    this.guide = { step: el('span', line), name: el('b', line), hear: el('p', top), next: button(line, '', () => this.next()) };
    this.guide.next.className = 'term-push desk-next';

    const cols = el('div', root, 'desk-cols'), left = el('div', cols, 'term-col'), right = el('div', cols, 'term-col');
    const head = (parent: HTMLElement, name: string) => { const h = el('div', parent, 'term-line term-head'); el('b', h, '', name); return h; };

    const music = head(left, 'MUSIC');
    music.onclick = e => { if (e.target === music) this.select(''); };
    this.mute = button(music, '[m] mute', () => this.silence());
    this.follow = button(music, 'follow the run', () => { this.b.minute = null; this.touch(); }, 'Hear the minute that is being played');
    this.follow.className = 'term-push';
    this.knob(left, 'hear minute', 0, BOSS_AT, 5, () => Math.round(this.b.clock), n => { this.b.minute = n; }, minute, () => { this.b.minute = null; });
    let night = false;
    for (const l of LAYERS) {
      if (l.night && !night) { night = true; head(left, 'THE NIGHT').classList.add('desk-gap'); }
      const p = () => d().parts[l.id];
      const row = el('div', left, 'desk-item'); this.rows.set(l.id, row); row.onpointerdown = () => this.select(l.id);
      const a = el('div', row, 'desk-line');
      button(a, l.name.toLowerCase(), () => this.select(l.id));
      this.choices(a, l.id, l.picks);
      this.solos.set(l.id, button(a, 'solo', () => { this.b.solo = this.b.solo === l.id ? '' : l.id; this.touch(); }, 'Hear only this layer'));
      this.knob(a, '', -24, 12, 1, () => p().db, n => { p().db = n; }, decibels, () => { p().db = l.db; }, l.name + ' level');
      const strip = el('div', row, 'desk-strip'); this.strips.set(l.id, el('i', strip)); this.heads.push(el('u', strip));
      const b = el('div', row, 'desk-pair');
      this.knob(b, 'starts', 0, BOSS_AT, 5, () => p().from, n => { p().from = n; p().full = Math.max(p().full, n); }, minute, () => { p().from = l.from; }, l.name + ' starts');
      this.knob(b, 'all there', 0, BOSS_AT, 5, () => p().full, n => { p().full = n; p().from = Math.min(p().from, n); }, minute, () => { p().full = l.full; }, l.name + ' all there');
    }

    const sounds = head(right, 'SOUNDS');
    button(sounds, '[space] hear it', () => this.once());
    this.loop = button(sounds, '[l] practice fight', () => this.fight(), 'The moves of a fight, over and over, with every sound added so far');
    for (const [g, name] of GROUPS) {
      if (g === 'night') continue; const key = g ?? '', ids = SOUNDS.filter(s => s.group === g).map(s => s.id);
      const h = g ? head(right, name) : sounds; if (g) h.classList.add('desk-gap');
      const toggle = button(h, '', () => this.fold(key), 'Show or hide these lines'); toggle.className = 'desk-fold'; h.onclick = e => { if (e.target === h || (e.target as HTMLElement).tagName === 'B') this.fold(key); };
      this.groups.set(key, { box: el('div', right), toggle, ids });
    }
    for (const s of SOUNDS) {
      const v = () => d().voices[s.id];
      const row = el('div', s.group === 'night' ? left : this.groups.get(s.group ?? '')!.box, 'desk-item'); this.rows.set(s.id, row); /* opening a line moves the others, so it must wait until the click is over */ row.onclick = () => this.select(s.id);
      const a = el('div', row, 'desk-line');
      button(a, s.name.toLowerCase(), () => { this.select(s.id); this.once(); });
      const box = el('span', a, 'desk-picks desk-now');
      if (!s.every) button(box, '<', () => this.walk(s, -1), 'The one before'); this.now.set(s.id, button(box, '', () => { this.select(s.id); this.once(); }, 'Hear it again')); if (!s.every) button(box, '>', () => this.walk(s, 1), 'Try the next one');
      this.knob(a, '', -36, 12, 1, () => v().db, n => { v().db = n; }, decibels, () => { v().db = s.db; }, s.name + ' level');
    }
    this.shelf = el('div', right, 'desk-shelf');
    this.detail = el('div', right, 'desk-detail');
    const v = () => d().voices[this.sound?.id ?? SOUNDS[0].id], made = () => fresh().voices[this.sound?.id ?? SOUNDS[0].id], percent = (n: number) => Math.round(n * 100) + '%';
    this.knob(this.detail, 'deeper, higher', -12, 12, .5, () => v().pitch, n => { v().pitch = n; }, n => n > 0 ? '+' + n : String(n), () => { v().pitch = made().pitch; }).title = 'Deeper sounds bigger and slower. Higher sounds smaller and quicker.';
    this.knob(this.detail, 'dull, bright', -1, 1, .05, () => v().tone, n => { v().tone = n; }, percent, () => { v().tone = made().tone; }).title = 'Dull is further away and softer. Bright cuts through the music.';
    this.knob(this.detail, 'echo', 0, 1, .02, () => v().room, n => { v().room = n; }, percent, () => { v().room = made().room; }).title = 'How much of the stone room you hear around it.';
    this.knob(this.detail, 'earlier, later', -80, 80, 5, () => v().late, n => { v().late = n; }, n => n + ' ms', () => { v().late = made().late; }).title = 'Move it until it lands exactly with the picture.';

    this.often = this.knob(this.detail, 'about every', 8, 90, 2, () => v().every ?? 8, n => { if (this.sound?.every) v().every = n; }, n => n + ' s', () => { if (this.sound?.every) v().every = this.sound.every; });

    const mix = head(left, 'ALL OF IT'); mix.classList.add('desk-gap');
    this.old = button(mix, '', () => { this.b.use(!this.b.on); this.touch(); }, 'Compare with all the sounds from before');
    button(mix, 'undo', () => this.undo()).className = 'term-push';
    button(mix, 'reset all', () => { this.remember(); this.b.desk = fresh(); this.sel = ''; this.touch(); });
    button(mix, 'copy setup', () => void this.copy());
    this.knob(left, 'all music', -24, 12, 1, () => d().music, n => { d().music = n; }, decibels, () => { d().music = fresh().music; });
    this.knob(left, 'all night', -24, 12, 1, () => d().night, n => { d().night = n; }, decibels, () => { d().night = fresh().night; });
    this.knob(left, 'all sounds', -30, 12, 1, () => d().effects, n => { d().effects = n; }, decibels, () => { d().effects = fresh().effects; });
    this.knob(left, 'make room', 0, 18, 1, () => d().dip, n => { d().dip = n; }, n => n ? '-' + n + ' dB' : 'off', () => { d().dip = fresh().dip; }).title = 'How far the music steps back for an instant when a hit or a heavy blow lands.';
    this.bars = ['music', 'sounds'].map(n => { const r = el('div', left, 'desk-meter'); el('span', r, '', n); return el('i', el('div', r)); });
  }

  private get sound() { return SOUNDS.find(s => s.id === this.sel); }
  private get layer() { return LAYERS.find(s => s.id === this.sel); }

  private choices(parent: HTMLElement, id: string, picks: [string, string][]) {
    const box = el('span', parent, 'desk-picks');
    this.picks.set(id, [...picks.map((p, i) => button(box, p[1], () => this.pick(id, i))), button(box, 'off', () => this.pick(id, -1))]);
  }
  private knob(parent: HTMLElement, name: string, min: number, max: number, step: number, get: () => number, set: (n: number) => void, show: (n: number) => string, reset: () => void, tell = name): HTMLElement {
    const row = el('div', parent, 'desk-knob' + (name ? '' : ' bare'));
    if (name) el('span', row, '', name);
    const input = el('input', row), out = el('span', row, 'term-value');
    input.type = 'range'; input.min = String(min); input.max = String(max); input.step = String(step); input.tabIndex = -1;
    input.setAttribute('aria-label', tell);
    input.oninput = () => { this.remember(tell); set(input.valueAsNumber); this.touch(); };
    /* letting go plays what was changed, so that you hear it without another click */
    input.onchange = () => { const s = SOUNDS.find(q => this.rows.get(q.id)?.contains(row)); if (s) { this.select(s.id); if (!this.looping) this.once(); } input.blur(); };
    row.oncontextmenu = e => { e.preventDefault(); this.remember(); reset(); this.touch(); };
    this.knobs.push({ get, input, out, show });
    return row;
  }

  /** One undo for one gesture, a long drag included. */
  private remember(mark = '') {
    const now = performance.now();
    if (!mark || mark !== this.mark || now - this.markedAt > 600) { this.past.push(JSON.stringify(this.b.desk)); if (this.past.length > 40) this.past.shift(); }
    this.mark = mark; this.markedAt = now;
  }
  undo() { const p = this.past.pop(); if (!p) return this.say('Nothing to undo.'); this.b.desk = restore(p); this.mark = ''; this.touch(); this.say('Last change undone.'); }
  private touch() { this.dirty = true; this.b.save(); }
  select(id: string) { if (this.sel !== id) { this.sel = id; this.every = false; this.dirty = true; } const g = SOUNDS.find(s => s.id === id)?.group ?? ''; if (this.rows.has(id) && this.groups.has(g)) this.open_.add(g); }
  /** Shows or hides a group of lines. */
  private fold(g: string) { if (!this.open_.delete(g)) this.open_.add(g); else if (this.groups.get(g)!.ids.includes(this.sel)) this.sel = ''; this.dirty = true; }
  silence() { this.b.mute = !this.b.mute; this.dirty = true; }

  /** A layer of the music. */
  private pick(id: string, i: number) {
    const l = LAYERS.find(q => q.id === id)!; if (i >= l.picks.length) return;
    this.remember(); this.b.desk.parts[id].pick = i; this.sel = id; this.touch(); this.say(l.name + ': ' + (l.picks[i]?.[1] ?? 'off'));
  }
  /** Any sound of the library, or none. */
  private choose(s: Sound, id: string) {
    if (s.every && id) return this.tick(s, id);
    this.remember(); this.b.desk.voices[s.id].pick = id; this.select(s.id); this.touch(); this.say(s.name + ': ' + this.told(s));
    if (id && !this.looping) this.once();
  }
  /** Where several take turns: in or out. */
  private tick(s: Sound, id: string) {
    const v = this.b.desk.voices[s.id], all = chosen(v.pick), out = all.includes(id); this.remember();
    v.pick = (out ? all.filter(q => q !== id) : [...all, id]).join(' '); this.select(s.id); this.touch(); this.say(`${s.name}: ${nameOf(id)} ${out ? 'taken out' : 'added'}`);
    if (!out) void this.b.need(id).then(() => this.b.play(s.id, { only: id }));
  }
  /** What a line says it plays. */
  private told(s: Sound) { const all = chosen(this.b.desk.voices[s.id].pick); return all.length > 1 ? all.length + ' taking turns' : nameOf(all[0]) || s.none || 'off'; }
  /** Everything that can be stepped through, in the order in which it is shown. */
  private list(s: Sound) { return (this.every && this.sel === s.id ? [...s.shelf, ['Newest', NEWEST] as const, ...KINDS] : s.shelf).flatMap(q => q[1]).filter((id, i, all) => all.indexOf(id) === i); }
  private walk(s: Sound, by: number) {
    if (s.every) return;
    this.select(s.id); const all = this.list(s), at = all.indexOf(this.b.desk.voices[s.id].pick);
    this.choose(s, all[at < 0 ? by > 0 ? 0 : all.length - 1 : (at + by + all.length) % all.length]);
  }
  /** On to the next sound. */
  next() { this.select(SOUNDS[(SOUNDS.findIndex(s => s.id === this.sel) + 1) % SOUNDS.length].id); if (!this.looping) this.once(); }
  once() {
    const s = this.sound ?? SOUNDS[0], id = this.b.desk.voices[s.id].pick; if (!id) return; if (s.every) { void Promise.all(chosen(id).map(q => this.b.need(q))).then(() => this.b.play(s.id)); return; }
    /* the first time it has to be fetched. Whoever has moved on by then does not want to hear it any more */
    void this.b.need(id).then(() => { if (this.b.desk.voices[s.id].pick !== id) return; for (let i = 0; i < (s.id === 'step' || s.id === 'low' ? 4 : 1); i++) this.b.play(s.id, { in: i * (s.id === 'low' ? .9 : .29) }); });
  }
  fight() { this.looping = !this.looping; this.cycle = 0; this.dirty = true; }
  /** One, two, three, a dash and four steps, at the pace of the game, and Judgment if it has a sound. */
  private practise() {
    const b = this.b, now = performance.now() / 1000; if (now < this.cycle) return; this.cycle = now + (b.has('bolt') ? 5 : 3.4);
    for (const t of [0, .36]) { b.play('swing', { in: t, lands: .19 }); b.play('hit', { in: t + .19 }); }
    b.third({ in: .72, lands: .34 }); b.play('slam', { in: 1.06 }); b.play('kill', { in: 1.06 });
    b.play('dash', { in: 1.75 }); for (let i = 0; i < 4; i++) b.play('step', { in: 2.05 + i * .29 });
    b.play('bolt', { in: 3.4 });
  }

  load(text: string) { this.remember(); this.b.desk = restore(text); this.touch(); this.say('Sound setup loaded.'); }
  async copy() {
    const text = recipe(this.b.desk);
    try { await navigator.clipboard.writeText(text); this.say('Sound setup copied. Paste it into chat.'); }
    catch { window.prompt('Copy your sound setup', text); }
  }

  /** folded: the game is being played, so only the choices may be keys. */
  key(e: KeyboardEvent, folded: boolean) {
    const k = e.code || e.key, digit = /^(?:Digit|Numpad)([0-9])$/.exec(k)?.[1], s = this.sound ?? SOUNDS[0];
    if (digit) { if (!e.repeat) { if (this.layer) this.pick(this.sel, +digit - 1); else { const id = digit === '0' ? '' : this.list(s)[+digit - 1]; if (id !== undefined) this.choose(s, id); } } return true; }
    /* the two keys right of P work while you play, too */
    if (!this.layer && (k === 'BracketLeft' || k === 'BracketRight' || !folded && e.shiftKey && (k === 'ArrowLeft' || k === 'ArrowRight'))) { this.walk(s, k.endsWith('Left') ? -1 : 1); return true; }
    if (e.key?.toLowerCase() === 'm') { if (!e.repeat) this.silence(); return true; }
    if (folded) return false;
    if (k === 'Space') { if (!e.repeat) this.once(); return true; }
    if (k === 'KeyL') { if (!e.repeat) this.fight(); return true; }
    if (k === 'KeyN') { if (!e.repeat) this.next(); return true; }
    const all = ['', ...LAYERS.map(l => l.id), ...SOUNDS.filter(s => s.group === 'night' || this.open_.has(s.group ?? '')).map(s => s.id)];
    if (k === 'ArrowUp' || k === 'ArrowDown') { this.select(all[(all.indexOf(this.sel) + (k === 'ArrowUp' ? -1 : 1) + all.length) % all.length]); return true; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      const v = this.sound ? this.b.desk.voices[this.sel] : this.layer ? this.b.desk.parts[this.sel] : null;
      if (v) { this.remember(this.sel); v.db = Math.max(this.sound ? -36 : -24, Math.min(12, v.db + (k === 'ArrowRight' ? 1 : -1))); this.touch(); }
      return true;
    }
    return false;
  }
  /** What the folded console says about the sound being tried. */
  get line() {
    const l = this.layer; if (l) return l.name + ': ' + (l.picks[this.b.desk.parts[l.id].pick]?.[1] ?? 'off');
    const s = this.sound; if (!s) return 'sound';
    const id = this.b.desk.voices[s.id].pick, all = this.list(s), at = all.indexOf(id);
    return s.name + ': ' + this.told(s) + (at < 0 ? '' : `  ${at + 1} of ${all.length}`) + (s.every ? '' : '    [ and ] try others') + '   0 off';
  }

  /** Opens the chosen line: every sound it could have, and its few settings. */
  private open() {
    const s = this.sound, key = s ? s.id + (this.every ? '+' : '') : '';
    this.shelf.hidden = this.detail.hidden = !s; if (!s || key === this.shown) { this.shown = key; return; }
    this.shown = key; this.shelf.textContent = ''; this.offers.clear();
    const row = this.rows.get(s.id)!, was = row.getBoundingClientRect().top; row.append(this.shelf, this.detail);
    const line = (name: string, ids: string[]) => { const l = el('div', this.shelf, 'desk-shelf-line'); el('span', l, '', name); const box = el('div', l); for (const id of ids) { const n = button(box, nameOf(id), () => this.choose(s, id)); if (!this.offers.has(id)) this.offers.set(id, n); } return box; };
    this.offers.set('', button(line('Nothing', []), s.none ?? 'off', () => this.choose(s, '')));
    for (const [name, ids] of s.shelf) { line(name, ids); for (const id of ids) void this.b.need(id); }
    const had = new Set(s.shelf.flatMap(q => q[1]));
    if (this.every) for (const [name, ids] of [['Newest, for other things', NEWEST] as const, ...KINDS]) { const rest = ids.filter(id => !had.has(id)); if (rest.length) line(name, rest); for (const id of rest) had.add(id); }
    const more = button(line('', []), this.every ? 'show less' : `show all ${KINDS.reduce((n, q) => n + q[1].length, 0)} sounds`, () => { this.every = !this.every; this.dirty = true; }); more.className = 'desk-more';
    /* the line stays where it was clicked, or goes to the top when its list would not fit below it */
    const side = row.closest<HTMLElement>('.term-col')!, pane = side.getBoundingClientRect(); side.scrollTop += row.getBoundingClientRect().top - was;
    const now = row.getBoundingClientRect(); if (now.bottom > pane.bottom || now.top < pane.top) side.scrollTop += now.top - pane.top - 8;
  }

  close() { this.looping = false; this.b.minute = null; this.b.solo = ''; this.dirty = true; }
  draw() {
    const b = this.b, desk = b.desk;
    b.turn();
    if (this.looping) this.practise();
    const m = b.meter(); this.bars.forEach((n, i) => { n.style.width = Math.max(0, Math.min(100, (m[i] + 48) / 48 * 100)) + '%'; n.classList.toggle('hot', m[i] > -2); });
    const head = b.clock / BOSS_AT * 100 + '%'; for (const h of this.heads) h.style.left = head;
    if (!this.dirty && b.minute !== null) return;
    for (const k of this.knobs) {
      const n = k.get(); if (!this.dirty && k !== this.knobs[0]) break;
      if (document.activeElement !== k.input || k.input.valueAsNumber !== n) k.input.value = String(n);
      k.input.style.setProperty('--pos', (n - +k.input.min) / (+k.input.max - +k.input.min) * 100 + '%');
      label(k.out, k.show(n));
    }
    if (!this.dirty) return;
    this.dirty = false;
    const s = this.sound ?? this.layer, at = SOUNDS.findIndex(q => q.id === this.sel), on = b.on;
    label(this.guide.step, at < 0 ? 'music' : `sound ${at + 1} of ${SOUNDS.length}`);
    label(this.guide.name, s?.name ?? 'Music');
    label(this.guide.hear, 'Listen for: ' + (s?.hear ?? 'Is it pleasant while nothing happens? In the camp there are no drums and no strings. Drag "hear minute" from 0:00 to 5:30 to hear a whole night.'));
    label(this.guide.next, '[n] next: ' + SOUNDS[(at + 1) % SOUNDS.length].name.toLowerCase());
    for (const [g, { box, toggle, ids }] of this.groups) { const on = this.open_.has(g), n = ids.filter(id => desk.voices[id].pick).length; box.hidden = !on; label(toggle, `${on ? 'hide' : 'show'} ${ids.length} lines, ${n || 'none'} on`); toggle.classList.toggle('folded', !on); }
    this.open();
    for (const [id, row] of this.rows) { row.classList.toggle('selected', id === this.sel); row.classList.toggle('waiting', !!desk.voices[id] && !desk.voices[id].pick); }
    for (const q of SOUNDS) label(this.now.get(q.id)!, this.told(q));
    if (this.sound) { const all = chosen(desk.voices[this.sel].pick); for (const [id, n] of this.offers) pressed(n, id ? all.includes(id) : !all.length); this.often.hidden = !this.sound.every; }
    for (const [id, list] of this.picks) { const p = desk.parts[id].pick; list.forEach((n, i) => pressed(n, p === (i === list.length - 1 ? -1 : i))); }
    for (const [id, n] of this.solos) pressed(n, b.solo === id);
    for (const [id, n] of this.strips) { const p = desk.parts[id], a = p.from / BOSS_AT * 100, z = p.full / BOSS_AT * 100; n.style.background = p.pick < 0 ? 'none' : `linear-gradient(to right, transparent ${a}%, #73a993 ${z}%)`; }
    pressed(this.mute, b.mute); pressed(this.follow, b.minute === null); pressed(this.loop, this.looping);
    label(this.old, on ? 'compare with the old sound' : 'back to the new sound'); pressed(this.old, !on);
  }
}
