import { AIRS, LOOKS, MOODS, PASSES } from '../lighting.ts';
import { bank, display, PAGES, ROWS, STORAGE, TABS, Tuning, type Page, type Row, type Setting } from './tuning.ts';
import { GRAND } from './audio.ts';
import type { Basics } from './basics.ts';
import type { Hud } from './hud.ts';
import type { Sim } from '../sim/sim.ts';
import { Terminal } from './terminal.ts';
import { assignment, findRow, limits, normalize, parseValue } from './commands.ts';

type Action = 'museum' | 'intro' | 'styles' | 'music' | 'points';
export class Bench {
  readonly settings = new Tuning();
  private H: Hud;
  private say: (s: string) => void;
  private onAction: (action: Action) => void;
  private ui?: Terminal;
  private history: Tuning[] = [];
  private drag?: Row;
  private mark = '';
  private markedAt = 0;
  note = '';
  until = 0;
  compact = false;
  peek = false;
  get capturesInput() { return !this.compact || this.peek; }
  private hidden = true;
  private confirm?: Action;
  private confirmUntil = 0;
  private inRun = false;
  private next = false;
  hud = true;
  /** The console shows the sound page. */ sound = false;
  get basics(): Basics | null { return this.H.v.sound?.basics ?? null; }
  flip() { this.sound = !this.sound; this.ui?.invalidate(); try { localStorage.setItem('ashen.page', this.sound ? 'sound' : 'looks'); } catch { /* storage may be blocked */ } }
  pass = 0;
  canSave = true;
  open = false;
  frozen = false;
  get dragging() { return !!this.drag; }

  constructor(H: Hud, say: (s: string) => void, leave: (action: Action) => void) {
    this.H = H; this.say = say; this.onAction = leave;
    try { this.settings.load(k => localStorage.getItem(k)); }
    catch { this.feedback('Settings unavailable. Using defaults.'); }
    try { this.sound = !!this.basics && localStorage.getItem('ashen.page') !== 'looks'; } catch { /* storage may be blocked */ }
    this.apply(false);
  }
  // Which points are lent for trying builds: class points, ash or both.
  private lent = 0;
  private apply(save = true) {
    this.ui?.invalidate();
    const { v } = this.H, { rig } = this.settings.current, fx = this.settings.fx;
    v.R.rig = rig;
    v.mood = MOODS[rig.palette];
    v.air = { id: 'mix', name: 'Mix', air: [rig.grade, rig.mist, rig.rays] };
    v.R.blendKnight = !!rig.blend;
    v.R.hide = fx.hide;
    v.shakeOn = fx.shake; v.flashAmount = fx.flash; v.sparks = fx.sparks; v.dust = fx.dust;
    v.numbersOn = !!fx.numbers; v.tally = fx.numbers; v.digits = fx.digits;
    v.finish = fx.fell;
    v.dark = fx.dark;
    v.font = fx.font;
    v.pauses = fx.pauses;
    if (v.snd.mix !== fx.mix) { v.snd.mix = fx.mix; v.snd.apply(); }
    if (v.sound.grand !== fx.level) {
      v.sound.grand = fx.level;
      if (save) v.snd.sting(GRAND[fx.level][1], true);
    }
    if (v.sound.tune !== fx.tune) {
      v.sound.tune = fx.tune;
      if (save) this.onAction('music');
    }
    const lent = this.settings.play.points + this.settings.play.ash * 2;
    if (this.lent !== lent) {
      this.lent = lent;
      this.onAction('points');
    }
    if (!fx.parts && v.parts) v.gibs = [];
    v.parts = !!fx.parts;
    this.H.fps.on = !!fx.fps;
    if (save && !this.drag) {
      try { localStorage.setItem(STORAGE, this.settings.save()); this.canSave = true; }
      catch { this.canSave = false; }
    }
  }
  // One undo entry per gesture, including a long slider drag.
  private remember(mark = '') {
    const now = performance.now();
    if (!mark || mark !== this.mark || now - this.markedAt > 400) {
      this.history.push(structuredClone(this.settings));
      if (this.history.length > 40) this.history.shift();
    }
    this.markedAt = now; this.mark = mark;
  }
  undo() {
    const prior = this.history.pop();
    if (!prior) return this.feedback('Nothing to undo.');
    this.mark = '';
    Object.assign(this.settings, prior);
    this.apply();
    this.feedback('Last change undone.');
  }
  set(id: Setting, n: number, group = false) {
    if (!this.drag) this.remember(group ? id : '');
    this.settings.set(id, n);
    this.apply();
    if (!this.drag) {
      const row = ROWS.get(id)!;
      this.say(row.label + ' ' + display(row, this.settings.values[id]));
    }
  }
  change(r: Row, direction: number, large = false) {
    const n = this.settings.values[r.id];
    const value = r.choices ? (n + direction + r.choices.length) % r.choices.length : n + r.step * direction * (large ? 5 : 1);
    this.set(r.id, value, true);
  }
  reset(tab: Page) {
    this.remember();
    if (tab === 'Looks') this.settings.slots[this.settings.at] = bank(0);
    else {
      const base = this.settings.base;
      for (const r of PAGES[tab]) this.settings.set(r.id, base[r.id]);
    }
    this.apply();
    this.feedback(tab === 'Looks' ? 'Restored Candlelit.' : tab + ' reset.');
  }
  grant() {
    this.remember();
    this.settings.set('points', 1); this.settings.set('ash', 1);
    this.apply();
    this.feedback('All points granted. Spend them in camp, at Talents and Upgrades.');
  }
  feedback(s: string) { this.note = s; this.until = performance.now() + 2100; this.say(s); }
  choose(i: number) {
    this.remember();
    this.settings.slots[this.settings.at] = bank(i);
    this.pass = 0;
    this.apply();
    this.until = 0;
    this.say(LOOKS[i].name + '. ' + LOOKS[i].note);
  }
  compare(i: number) {
    this.settings.at = i;
    this.apply();
    this.feedback('AB'[i] + '  ' + LOOKS[this.settings.current.preset].name);
  }
  clone() {
    this.remember();
    const i = this.settings.at;
    this.settings.slots[1 - i] = structuredClone(this.settings.current);
    this.compare(1 - i);
    this.feedback('Copied ' + 'AB'[i] + '. Editing ' + 'AB'[1 - i] + '.');
  }
  get air() {
    const { grade, mist, rays } = this.settings.current.rig;
    return AIRS.findIndex(a => a.air[0] === grade && a.air[1] === mist && a.air[2] === rays);
  }
  cycleAir() {
    this.remember();
    this.settings.ambiance((this.air + 1) % AIRS.length);
    this.apply();
    this.feedback('Ambiance  ' + AIRS[this.air].name);
  }
  async copy() {
    const text = this.settings.recipe();
    try { await navigator.clipboard.writeText(text); this.feedback('Setup copied. Paste it into chat.'); }
    catch { window.prompt('Copy your Judgment settings', text); }
  }
  paste(text: string) {
    if (text.includes('"basics"') && this.ui?.desk) { this.ui.desk.load(text); return; }
    try {
      const saved = structuredClone(this.settings);
      this.settings.importRecipe(text);
      this.mark = '';
      this.history.push(saved);
      if (this.history.length > 40) this.history.shift();
      this.apply(); this.pass = 0;
      this.feedback('Loaded setup into ' + 'AB'[this.settings.at] + '.');
    } catch { this.feedback('Invalid setup. Nothing changed.'); }
  }
  toggle() {
    this.release();
    this.open = !this.open;
    this.frozen = this.open;
    this.next = false;
    this.ui?.close();
    this.hidden = true;
    this.pass = 0; this.hud = true; this.peek = this.compact = false; this.confirm = undefined;
    this.until = 0;
    this.say(this.open ? 'Console open. Frozen. Press slash to type.' : 'Console closed.');
  }
  action(id: Action) {
    if ((id === 'styles' || (id === 'intro' && this.inRun)) &&
        (this.confirm !== id || performance.now() > this.confirmUntil)) {
      this.confirm = id; this.confirmUntil = performance.now() + 3000;
      this.feedback(this.inRun ? 'Again to leave this run.' : 'Again to leave camp.');
      return;
    }
    this.toggle(); this.onAction(id);
  }
  pause() { this.frozen = !this.frozen; this.next = false; this.say(this.frozen ? 'Frozen.' : 'Live.'); }
  inspect(direction: number) {
    this.pass = (this.pass + direction + PASSES.length) % PASSES.length;
    this.feedback(PASSES[this.pass] + (this.pass === 5 && !this.settings.current.rig.contact
      ? ' is off. Raise Contact shade in Shade.' : ' view. I cycles, Shift I goes back.'));
  }
  frame() { this.frozen = this.next = true; }
  // The clock never pauses a card, transition or the tutorial's own menus.
  clock(dt: number, visible: boolean, sim: Sim, play: boolean) {
    if (play) sim.tuning = this.settings.play;
    if (visible && this.frozen) {
      if (!this.next) return 0;
      this.next = false;
      return 1 / 60;
    }
    return play ? dt * this.settings.play.time : dt;
  }
  prepare(visible: boolean, run: boolean, sim?: Sim) {
    const v = this.H.v, R = v.R;
    this.inRun = run;
    if (!visible) {
      this.release(); this.peek = false;
      if (!this.hidden) this.ui?.close();
    } else if (typeof document !== 'undefined' && document.body) {
      this.ui ??= new Terminal(this);
      this.ui.draw(this.H, sim, this.hidden);
    }
    this.hidden = !visible;
    v.frozen = visible && this.frozen;
    R.pass = visible ? this.pass : 0;
    R.clean = visible && (this.peek || !this.hud || !!this.pass);
  }
  begin(r: Row) {
    if (this.drag) return;
    this.remember();
    this.drag = r;
  }
  release() {
    if (!this.drag) return;
    const r = this.drag;
    this.drag = undefined;
    this.apply();
    this.say(r.label + ' ' + display(r, this.settings.values[r.id]));
  }
  resetRow(r: Row) { this.set(r.id, this.settings.base[r.id]); }
  async importSetup() {
    try { this.paste(await navigator.clipboard.readText()); }
    catch {
      const text = window.prompt('Paste a Judgment setup');
      if (text) this.paste(text);
    }
  }
  execute(input: string): boolean {
    const line = input.trim();
    const [cmd, ...rest] = line.toLowerCase().split(/\s+/);
    const arg = rest.join(' ');
    const fail = (reason: string) => { this.feedback(reason); return false; };
    const s = this.settings;
    if (line.startsWith('{')) { this.paste(line); return true; }
    switch (cmd) {
      case 'slot':
        if (!/^[ab]$/.test(arg)) return fail('slot a | slot b');
        this.compare(arg === 'b' ? 1 : 0); break;
      case 'preset': {
        const i = LOOKS.findIndex(l => normalize(l.name) === normalize(arg));
        if (i < 0) return fail(LOOKS.map(l => l.name).join(' / '));
        this.choose(i); this.feedback(LOOKS[i].name + ' loaded in ' + 'AB'[s.at]); break;
      }
      case 'pass': {
        const i = PASSES.findIndex(p => normalize(p) === normalize(arg));
        if (i < 0) return fail(PASSES.join(' / '));
        this.pass = i; this.feedback(PASSES[i]); break;
      }
      case 'reset': {
        const r = findRow(arg);
        const tab = TABS.find(t => t.toLowerCase() === arg && t !== 'Tools');
        if (r) this.resetRow(r);
        else if (tab) this.reset(tab);
        else return fail('reset <setting or group>   e.g. reset bloom');
        this.feedback('Reset ' + arg); break;
      }
      case 'opacity': {
        const n = Number(arg.replace(/%$/, ''));
        if (!Number.isInteger(n) || n < 10 || n > 100) return fail('opacity 10% .. 100%');
        this.ui?.setOpacity(n);
        break;
      }
      case 'copy': void this.copy(); break;
      case 'paste': void this.importSetup(); break;
      case 'compare': this.compare(1 - s.at); break;
      case 'clone': this.clone(); break;
      case 'undo': this.undo(); break;
      case 'grant': this.grant(); break;
      case 'freeze': this.frozen = true; break;
      case 'live': this.frozen = this.next = false; break;
      case 'step': this.frame(); break;
      case 'hud': this.hud = !this.hud; break;
      case 'help': case '?': this.ui?.help(); break;
      case 'diff': this.ui?.diff(); break;
      case 'close': this.toggle(); break;
      default: {
        const parsed = assignment(line);
        if (!parsed) return fail('Unknown command. Type help for examples.');
        const { r, value } = parsed;
        if (value) {
          const n = parseValue(r, value);
          if (n === undefined) return fail(r.id + ' accepts ' + limits(r));
          this.set(r.id, n);
        }
        this.ui?.select(r, true);
        this.feedback(r.id + ' = ' + display(r, s.values[r.id]) + '   default ' + display(r, s.base[r.id]) + '   ' + limits(r));
      }
    }
    return true;
  }
  key(e: KeyboardEvent) {
    const k = e.code || e.key, mod = e.metaKey || e.ctrlKey;
    if (e.altKey) return false;
    if (this.drag) return true;
    const desk = this.sound ? this.ui?.desk : undefined;
    if (mod) {
      if (k === 'KeyZ') { if (!e.repeat) (desk ?? this).undo(); return true; }
      if (k === 'KeyC') { if (!e.repeat) void (desk ?? this).copy(); return true; }
      return false;
    }
    if (k === 'KeyV') { this.peek = true; return true; }
    if (this.sound && !this.ui) return true; // not drawn yet
    if (desk?.key(e, this.compact)) return true;
    if (k === 'KeyS' && !this.compact && this.basics) { if (!e.repeat) this.flip(); return true; }
    if (k.startsWith('Arrow') || k === 'BracketLeft' || k === 'BracketRight') {
      if (this.compact) return false;
      this.ui?.navigate(k, e.shiftKey);
      return true;
    }
    if (e.repeat) return this.capturesInput;
    // Keep the original shortcuts for physical keys on AZERTY too.
    const code = e.key?.toLowerCase() === 'm' ? 'KeyM' : k.replace(/^(Digit|Numpad)/, '');
    const old: Record<string, Setting> = { '1': 'fps', '2': 'palette', '4': 'hide', '5': 'fell', '6': 'parts', '7': 'pauses', '8': 'tune', KeyM: 'mix', KeyB: 'blend', KeyK: 'dark', KeyT: 'font' };
    if (Object.hasOwn(old, code)) {
      const row = ROWS.get(old[code])!;
      this.change(row, 1);
      this.feedback(row.label + '  ' + display(row, this.settings.values[row.id]));
    } else if (code === '3') this.cycleAir();
    else if (code === '9') this.action('museum');
    else if (code === '0') this.action('intro');
    else if (k === 'KeyC') this.compare(1 - this.settings.at);
    else if (k === 'KeyF') this.pause();
    else if (k === 'KeyI') this.inspect(e.shiftKey ? -1 : 1);
    else if (k === 'KeyH') this.hud = !this.hud;
    else if (k === 'Period') this.frame();
    else if (k === 'KeyR' && !this.compact) this.ui?.resetSelected();
    else if (k === 'Backquote') this.compact = !this.compact;
    else if (k === 'Enter' || e.key === '/' || k === 'Slash') {
      this.compact = false; this.ui?.focus();
    } else return false;
    return true;
  }
}
