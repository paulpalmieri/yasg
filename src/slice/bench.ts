import { AIRS, LOOKS, MOODS, PASSES } from '../lighting.ts';
import { bank, display, PAGES, ROWS, STORAGE, TABS, Tuning, type Page, type Row, type Setting } from './tuning.ts';
import type { Hud } from './hud.ts';
import type { Sim } from '../sim/sim.ts';

const ink = '#090912', dim = '#a4a2ab', bone = '#efe7d4', gold = '#eabd67', bright = '#fff1be',
  brass = '#795235', teal = '#8ed6bd', line = '#40323a', blue = '#96bce2';
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
type Action = 'museum' | 'intro' | 'styles' | 'music';
type Drag = { r: Row; x: number; width: number };
type Control = { hint: string; press: (x: number, reset: boolean) => void; row?: Row };

export class Bench {
  readonly settings = new Tuning();
  private H: Hud;
  private say: (s: string) => void;
  private onAction: (action: Action) => void;
  private controls = new Map<string, Control>();
  private history: Tuning[] = [];
  private drag?: Drag;
  private mark = '';
  private markedAt = 0;
  private note = '';
  private until = 0;
  private right = false;
  private compact = false;
  peek = false;
  private tab: Page = 'Looks';
  private first = 0;
  private count = 0;
  private selected = -1;
  private wheelTravel = 0;
  private wheelAt = -500;
  private confirm?: Action;
  private confirmUntil = 0;
  private inRun = false;
  private next = false;
  private hud = true;
  private pass = 0;
  private canSave = true;
  open = false;
  frozen = false;
  get dragging() { return !!this.drag; }

  constructor(H: Hud, say: (s: string) => void, leave: (action: Action) => void) {
    this.H = H; this.say = say; this.onAction = leave;
    try { this.settings.load(k => localStorage.getItem(k)); }
    catch { this.feedback('Settings unavailable. Using defaults.'); }
    this.apply(false);
  }
  private apply(save = true) {
    const { v } = this.H, { rig } = this.settings.current, fx = this.settings.fx;
    v.R.rig = rig;
    v.mood = MOODS[rig.palette];
    v.air = { id: 'mix', name: 'Mix', air: [rig.grade, rig.mist, rig.rays] };
    v.R.blendKnight = !!rig.blend;
    v.R.hide = fx.hide;
    v.shakeOn = fx.shake; v.flashAmount = fx.flash; v.sparks = fx.sparks; v.dust = fx.dust;
    v.numbersOn = !!fx.numbers;
    v.finish = fx.fell;
    v.pauses = fx.pauses;
    if (v.snd.mix !== fx.mix) { v.snd.mix = fx.mix; v.snd.apply(); }
    if (v.sound.tune !== fx.tune) {
      v.sound.tune = fx.tune;
      if (save) this.onAction('music');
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
  private undo() {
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
  private change(r: Row, direction: number, large = false) {
    const n = this.settings.values[r.id];
    const value = r.choices ? (n + direction + r.choices.length) % r.choices.length : n + r.step * direction * (large ? 5 : 1);
    this.set(r.id, value, true);
  }
  private reset() {
    this.remember();
    if (this.tab === 'Looks') this.settings.slots[this.settings.at] = bank(0);
    else {
      const base = this.settings.base;
      for (const r of PAGES[this.tab]) this.settings.set(r.id, base[r.id]);
    }
    this.apply();
    this.feedback(this.tab === 'Looks' ? 'Restored Candlelit.' : this.tab + ' reset.');
  }
  private feedback(s: string) { this.note = s; this.until = performance.now() + 2100; this.say(s); }
  private choose(i: number) {
    this.remember();
    this.settings.slots[this.settings.at] = bank(i);
    this.pass = 0;
    this.apply();
    this.say(LOOKS[i].name + '. ' + LOOKS[i].note);
  }
  private compare(i: number) {
    this.settings.at = i;
    this.apply();
    this.feedback('AB'[i] + '  ' + LOOKS[this.settings.current.preset].name);
  }
  private clone() {
    this.remember();
    const i = this.settings.at;
    this.settings.slots[1 - i] = structuredClone(this.settings.current);
    this.compare(1 - i);
    this.feedback('Copied ' + 'AB'[i] + '. Editing ' + 'AB'[1 - i] + '.');
  }
  private get air() {
    const { grade, mist, rays } = this.settings.current.rig;
    return AIRS.findIndex(a => a.air[0] === grade && a.air[1] === mist && a.air[2] === rays);
  }
  private cycleAir() {
    this.remember();
    this.settings.ambiance((this.air + 1) % AIRS.length);
    this.apply();
    this.feedback('Ambiance  ' + AIRS[this.air].name);
  }
  private async copy() {
    const text = this.settings.recipe();
    try { await navigator.clipboard.writeText(text); this.feedback('Setup copied. Paste it into chat.'); }
    catch { window.prompt('Copy your Judgment settings', text); }
  }
  paste(text: string) {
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
    this.frozen = this.next = false;
    this.pass = 0; this.hud = true; this.peek = this.compact = false; this.confirm = undefined;
    this.say(this.open ? 'Debug. F freezes, C compares, Tab closes.' : 'Debug panel closed.');
  }
  private action(id: Action) {
    if ((id === 'styles' || (id === 'intro' && this.inRun)) &&
        (this.confirm !== id || performance.now() > this.confirmUntil)) {
      this.confirm = id; this.confirmUntil = performance.now() + 3000;
      this.feedback(this.inRun ? 'Again to leave this run.' : 'Again to leave camp.');
      return;
    }
    this.toggle(); this.onAction(id);
  }
  private pause() { this.frozen = !this.frozen; this.next = false; this.say(this.frozen ? 'Frozen.' : 'Live.'); }
  private inspect(direction: number) {
    this.pass = (this.pass + direction + PASSES.length) % PASSES.length;
    this.feedback(PASSES[this.pass] + (this.pass === 5 && !this.settings.current.rig.contact
      ? ' is off. Raise Contact shade in Shade.' : ' view. I cycles, Shift I goes back.'));
  }
  private frame() { this.frozen = this.next = true; }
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
  prepare(visible: boolean, run: boolean) {
    const v = this.H.v, R = v.R;
    this.inRun = run;
    if (!visible) { this.release(); this.peek = false; }
    v.frozen = visible && this.frozen;
    R.pass = visible ? this.pass : 0;
    R.clean = visible && (this.peek || !this.hud || !!this.pass);
    R.panel = [0, 0, 0, 0];
  }
  private page(tab: Page) {
    this.tab = tab; this.first = 0; this.selected = -1; this.until = 0;
    this.say(tab);
  }
  key(e: KeyboardEvent) {
    const k = e.code || e.key, mod = e.metaKey || e.ctrlKey;
    if (e.altKey) return false;
    if (this.drag) return true;
    if (mod) {
      if (k === 'KeyZ') { if (!e.repeat) this.undo(); return true; }
      if (k === 'KeyC') { if (!e.repeat) void this.copy(); return true; }
      return false;
    }
    if (k === 'KeyV') { this.peek = true; return true; }
    const rows = PAGES[this.tab];
    if (k === 'BracketLeft' || k === 'BracketRight') {
      this.page(TABS[(TABS.indexOf(this.tab) + TABS.length + (k === 'BracketLeft' ? -1 : 1)) % TABS.length]);
      return true;
    }
    if (k.startsWith('Arrow') && rows.length) {
      if (k === 'ArrowUp' || k === 'ArrowDown') {
        this.selected = this.selected < 0 ? (k === 'ArrowUp' ? rows.length - 1 : 0)
          : (this.selected + rows.length + (k === 'ArrowUp' ? -1 : 1)) % rows.length;
        this.first = clamp(this.first, this.selected - this.count + 1, this.selected);
        this.say(rows[this.selected].label);
      } else this.change(rows[Math.max(0, this.selected)], k === 'ArrowLeft' ? -1 : 1, e.shiftKey);
      return true;
    }
    if (e.repeat) return false;
    // Physical keys work on AZERTY too. Keep the shortcuts from the old bench.
    const code = e.key?.toLowerCase() === 'm' ? 'KeyM' : k.replace(/^(Digit|Numpad)/, '');
    const old: Record<string, Setting> = { '1': 'fps', '2': 'palette', '4': 'hide', '5': 'fell', '6': 'parts', '7': 'pauses', '8': 'tune', KeyM: 'mix', KeyB: 'blend' };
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
    else if (k === 'KeyR' && rows[this.selected]) {
      const id = rows[this.selected].id;
      this.set(id, this.settings.base[id]);
    } else return false;
    return true;
  }
  press(id: string, x: number, button: number) {
    if (this.peek || this.drag) return true;
    if (!id.startsWith('dbg/')) return false;
    const c = this.controls.get(id);
    if (c && (button === 0 || (button === 2 && c.row))) c.press(x, button === 2);
    return true;
  }
  move(x: number) {
    if (!this.drag) return;
    const { r, x: start, width } = this.drag;
    this.set(r.id, r.min + (x - start) / width * (r.max - r.min));
  }
  release() {
    if (!this.drag) return;
    const { r } = this.drag;
    this.drag = undefined; this.apply();
    this.say(r.label + ' ' + display(r, this.settings.values[r.id]));
  }
  wheel(id: string, delta: number, time: number, large: boolean) {
    if (!id.startsWith('dbg/') && !this.drag) return false;
    if (this.drag) return true;
    if (time - this.wheelAt > 180 || this.wheelTravel * delta < 0) this.wheelTravel = 0;
    this.wheelAt = time; this.wheelTravel += delta;
    if (Math.abs(this.wheelTravel) < 38) return true;
    this.wheelTravel = 0;
    const row = this.controls.get(id)?.row;
    if (row) this.change(row, -Math.sign(delta), large);
    else if (this.count < PAGES[this.tab].length) this.scroll(Math.sign(delta));
    return true;
  }
  private scroll(d: number) {
    this.first = clamp(this.first + d, 0, Math.max(0, PAGES[this.tab].length - this.count));
    this.selected = this.first;
  }

  draw() {
    const H = this.H, v = H.v, s = this.settings, rig = s.current, now = performance.now();
    if (this.peek) return;
    const w = Math.min(232, Math.max(212, Math.floor(H.W * .4)));
    const h = this.compact ? 28 : Math.min(360, H.H - 10);
    const x = this.right ? H.W - w - 5 : 5, y = 5, left = x + 9, right = x + w - 9, width = right - left;
    const text = (t: string, a: number, b: number, c = bone, align = 0) => v.text(t, a, b, c, align);
    const rect = (a: number, b: number, u: number, d: number, c: string) => v.rect(a, b, u, d, c);
    this.controls.clear();
    const target = (id: string, a: number, b: number, u: number, d: number, hint: string, press: Control['press'], row?: Row) => {
      const key = 'dbg/' + id;
      this.controls.set(key, { hint, press, row });
      return H.btn(key, a, b, u, d);
    };
    const button = (id: string, label: string, a: number, b: number, u: number, hint: string, press: () => void, active = false) => {
      const hot = target(id, a, b, u, 16, hint, press);
      rect(a, b, u, 16, active ? '#70482b' : hot ? brass : line);
      rect(a + 1, b + 1, u - 2, 14, hot ? '#483022' : active ? '#392719' : '#17151f');
      if (active) rect(a + 2, b + 14, u - 4, 1, gold);
      text(label, a + u / 2, b + 5, hot ? bright : active ? gold : bone, 1);
    };
    v.R.panel = [x - 1, y - 1, x + w + 1, y + h + 1];
    H.btn('dbg/panel', x - 1, y - 1, w + 2, h + 2);
    H.frame(x, y, w, h);
    const name = this.pass ? PASSES[this.pass] : LOOKS[rig.preset].name + (s.custom ? ' *' : '');
    if (this.compact) {
      button('expand', '+', left, y + 6, 19, 'Expand panel.', () => this.compact = false);
      button('compare', s.at ? 'B' : 'A', left + 22, y + 6, 20, 'Compare.', () => this.compare(1 - s.at), true);
      text(name, left + 48, y + 11);
      button('freeze', this.frozen ? 'Resume' : 'Freeze', right - 73, y + 6, 50, '', () => this.pause(), this.frozen);
      button('close', '✕', right - 20, y + 6, 20, '', () => this.toggle());
      return;
    }
    v.name('Debug', left + 8, y + 11, gold);
    text(name, left + 49, y + 11, this.pass ? teal : bone);
    const fps = H.fps.n;
    if (fps && v.textW(name) + v.textW(fps + ' fps') < width - 122) text(fps + ' fps', right - 69, y + 11, dim, 2);
    button('minimize', '-', right - 63, y + 6, 17, 'Minimize. Hold V to hide all controls.', () => this.compact = true);
    button('dock', this.right ? '<' : '>', right - 44, y + 6, 17, 'Move the panel to the other side.', () => this.right = !this.right);
    button('close', '✕', right - 25, y + 6, 17, 'Tab closes the panel and resumes play.', () => this.toggle());

    const tools = y + 26;
    for (const i of [0, 1]) button('slot' + i, 'AB'[i], left + i * 19, tools, 18, 'C compares A and B. Both looks autosave.', () => this.compare(i), s.at === i);
    button('clone', s.at ? 'B>A' : 'A>B', left + 39, tools, 29, 'Replace the other look with this one and edit the copy.', () => this.clone());
    button('freeze', this.frozen ? 'Resume' : 'Freeze', left + 73, tools, width - 144, 'F stops time so you can compare one frame.', () => this.pause(), this.frozen);
    button('step', 'Step', right - 68, tools, 33, 'Advance one frame at 60 fps. Shortcut is period.', () => this.frame());
    button('hud', 'HUD', right - 33, tools, 33, 'H hides or restores the game interface.', () => this.hud = !this.hud, this.hud);

    const tabs = tools + 21, pad = (width - TABS.reduce((total, a) => total + v.textW(a), 0)) / TABS.length;
    let offset = 0;
    rect(left, tabs, width, 18, ink);
    for (const t of TABS) {
      const start = left + Math.round(offset);
      offset += v.textW(t) + pad;
      const len = left + Math.round(offset) - start;
      const hot = target('tab' + t, start, tabs, len, 18, 'Open ' + t + '. Bracket keys switch tabs.', () => this.page(t));
      if (t === this.tab || hot) rect(start, tabs, len, 18, t === this.tab ? '#392719' : '#25212b');
      if (t === this.tab) rect(start + 2, tabs + 17, len - 4, 1, gold);
      text(t, start + len / 2, tabs + 6, t === this.tab ? gold : hot ? bright : dim, 1);
    }

    const top = tabs + 22, footer = y + h - 51, space = footer - top - 2;
    const rows = PAGES[this.tab], values = s.values, base = s.base;
    const title = (t: string, detail: string) => {
      text(t, left + 1, top + 3, gold);
      text(detail, right - 1, top + 3, dim, 2);
    };
    let help = 'Drag or scroll to adjust. Right click resets. Shift for larger steps.';
    if (this.tab === 'Looks') {
      title('Lighting presets', this.canSave ? 'Saved on device' : 'Session only');
      const step = Math.floor((space - 15) / LOOKS.length);
      LOOKS.forEach((look, i) => {
        const yy = top + 15 + i * step, on = rig.preset === i;
        const hot = target('look' + i, left, yy, width, step, look.note + '. Applies to ' + 'AB'[s.at] + ' only.', () => this.choose(i));
        rect(left, yy, width, step - 1, hot ? '#362824' : on ? '#30231b' : '#10101a');
        if (on) rect(left, yy + 1, 2, step - 3, gold);
        const mid = yy + Math.floor(step / 2);
        // A small palette of three cut stones, from shadow to flame.
        look.colors.forEach((c, j) => {
          const X = left + 7 + j * 6, hh = Math.min(12, step - 6);
          rect(X, mid - (hh >> 1), 6, hh, c);
          rect(X, mid - (hh >> 1), 6, 1, look.colors[Math.min(j + 1, 2)]);
        });
        const detail = step >= 25 && v.textW(look.note) < width - 34;
        const a = left + 31, b = mid - (detail ? 9 : 4);
        v.name(look.name, a, b, hot ? bright : on ? gold : bone);
        if (detail) text(look.note, a, b + 12, dim);
        if (on) text(s.custom ? 'Edited' : 'Active', right - 5, b, teal, 2);
      });
      help = 'C compares looks. F freezes time. Hold V to see the full scene.';
    } else if (this.tab === 'Tools') {
      title('Inspect', v.R.lightCount + '/32 lights');
      const gap = Math.min(23, Math.floor((space - 18) / 7));
      const actions: [string, string, string, () => void][] = [
        ['pass', 'Render pass', PASSES[this.pass], () => this.inspect(1)],
        ['air', 'Ambiance', AIRS[this.air]?.name ?? 'Custom', () => this.cycleAir()],
        ['paste', 'Import setup', 'Paste', () => { const code = window.prompt('Paste a Judgment setup'); if (code) this.paste(code); }],
        ['museum', 'Museum', 'Enter', () => this.action('museum')],
        ['intro', 'Replay intro', 'Play', () => this.action('intro')],
        ['styles', 'Early art directions', 'Open', () => this.action('styles')],
      ];
      actions.forEach(([id, label, value, fn], i) => {
        const yy = top + 17 + i * gap;
        const hot = target(id, left, yy, width, gap, id === 'pass' ? 'I cycles views on any tab. Shift I goes back.' : label, fn);
        rect(left, yy, width, gap - 1, hot ? '#30231b' : '#11111a');
        text(label, left + 5, yy + Math.floor(gap / 2) - 4, hot ? bright : bone);
        const confirm = this.confirm === id && now < this.confirmUntil;
        text(confirm ? 'Leave?' : value + ' >', right - 6, yy + Math.floor(gap / 2) - 4, confirm ? '#ff8b67' : gold, 2);
      });
      const bottom = top + 17 + 6 * gap;
      text(v.R.view.w + ' x ' + v.R.view.h + '    ' + Math.round(v.R.view.zoom * 100) + '% zoom', left + 4, bottom + 6, dim);
      help = 'C compares looks. B toggles armour lighting. Paste a copied setup with Ctrl or Cmd and V.';
    } else {
      this.count = Math.min(rows.length, Math.max(1, Math.floor(space / 14)));
      const overflow = this.count < rows.length;
      if (overflow) this.count = Math.max(1, Math.floor((space - 18) / 14));
      this.first = clamp(this.first, 0, rows.length - this.count);
      const step = Math.min(23, Math.floor((space - (overflow ? 18 : 0)) / this.count));
      if (overflow) {
        text((this.first + 1) + '-' + (this.first + this.count) + ' of ' + rows.length, left, top + 4, dim);
        button('prev', '<', right - 47, top, 22, 'Previous rows.', () => this.scroll(-this.count));
        button('more', '>', right - 23, top, 22, 'Next rows.', () => this.scroll(this.count));
      }
      for (let i = 0; i < this.count; i++) {
        const index = this.first + i, r = rows[index], n = values[r.id], edited = n !== base[r.id];
        const yy = top + (overflow ? 18 : 0) + step * i, mid = yy + (step >> 1);
        const start = left + 82, end = right - 51, span = end - start;
        const hot = target(r.id, left, yy, width, step, r.tip, (px, reset) => {
          this.selected = index;
          if (reset) this.set(r.id, base[r.id]);
          else if (r.choices || px >= end + 4 || px < start - 4) this.change(r, px < start - 4 ? -1 : 1);
          else {
            this.remember();
            this.drag = { r, x: start, width: span };
            this.move(px);
          }
        }, r);
        const focus = hot || this.drag?.r === r, lit = focus || this.selected === index;
        rect(left, yy, width, step - 1, focus ? '#32251f' : lit ? '#201e29' : '#11111a');
        if (edited) rect(left, mid - 3, 2, 6, gold);
        text(r.label, left + 5, mid - 4, lit ? bright : bone);
        if (!r.choices) {
          const at = (u: number) => start + Math.round(span * (u - r.min) / (r.max - r.min));
          const pos = at(n), ref = at(base[r.id]);
          rect(start, mid - 2, span, 4, '#433941');
          if (pos > start) rect(start, mid - 1, pos - start, 2, edited || lit ? gold : '#9a7954');
          rect(ref, mid - 4, 1, 8, dim);
          rect(pos - 2, mid - 4, 5, 8, ink);
          rect(pos - 1, mid - 3, 3, 6, lit ? bright : gold);
        }
        text(display(r, n), right - 5, mid - 4, edited ? gold : r.choices ? teal : lit ? bright : blue, 2);
      }
      if (this.tab === 'Play') help = 'Session only. Applies to camp and runs. Copy setup includes gameplay.';
      if (this.tab === 'FX') help = 'FX and Play are shared between both looks. Right click resets one value.';
      const end = top + (overflow ? 18 : 0) + this.count * step;
      if (footer - end > 20) {
        rect(left, end + 4, width, 1, line);
        text(this.tab === 'Play' ? 'Session only' : this.tab === 'FX' ? 'Shared by A and B' : 'Editing ' + 'AB'[s.at] + '   ' + LOOKS[rig.preset].name, left + 3, end + 11, dim);
      }
    }

    const hover = this.controls.get(H.hot);
    rect(left, footer, width, 1, line);
    const row = this.drag?.r ?? hover?.row ?? (!hover ? rows[this.selected] : undefined);
    const { key, rim, gloss } = rig.rig;
    const needsKey = row && !key && (row.id === 'cast' ||
      (!rim && !gloss && ['angle', 'elevation', 'warmth'].includes(row.id)));
    const tip = needsKey ? 'Raise Key light in Shade to see this change.' : row?.tip;
    const msg = now < this.until && !this.drag ? this.note : row ? tip + ' Base ' + display(row, base[row.id]) + '.' : hover?.hint ?? help;
    H.wrap(msg, width - 4).slice(0, 2).forEach((t, i) => text(t, left + 2, footer + 5 + i * 10, now < this.until && !this.drag ? teal : dim));
    const b = footer + 25;
    button('undo', 'Undo', left + 6, b, 33, 'Undo an edit, reset, clone or import.', () => this.undo());
    if (this.tab === 'Tools') button('final', 'Final view', left + 42, b, width - 124, 'Return to the final image.', () => this.pass = 0);
    else button('reset', this.tab === 'Looks' ? 'Original' : 'Reset tab', left + 42, b, width - 124, 'Restore this tab. The other look stays as it is.', () => this.reset());
    button('copy', 'Copy setup', right - 79, b, 73, 'Copy this look, FX and gameplay for chat or import.', () => void this.copy(), true);
  }
}
