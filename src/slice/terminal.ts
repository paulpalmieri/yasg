import type { Bench } from './bench.ts';
import type { Hud } from './hud.ts';
import type { Sim } from '../sim/sim.ts';
import { AIRS, LOOKS, PASSES } from '../lighting.ts';
import { display, PAGES, type Page, type Row } from './tuning.ts';
import { assignment, limits, normalize, parseValue } from './commands.ts';
import { SoundDesk } from './desk.ts';
import { button, el, label, pressed } from './dom.ts';

const columns: Page[][] = [['Talents', 'Light', 'Play'], ['Shade', 'Air'], ['FX', 'Color']];
const helpText = [
  'Enter or /   focus command line     ↑ ↓   history     Esc   cancel',
  'bloom 120%   set a percentage        angle -45        set a number',
  'blend off    set a switch           reset shade      reset a group',
  'preset vespers   slot b   compare   clone   pass normals   pass final',
  'freeze   live   step   hud   diff   undo   copy   paste   close',
  'opacity 65%     dim the console     [ ]    jump between groups',
  'grant        all class points and all ash, for trying builds',
  'Click a value to edit. Right-click a row to reset. Shift takes larger steps.',
].join('\n');

type Entry = { row: Row; line: HTMLElement; group: Page; value: HTMLElement; slider?: HTMLInputElement };

// This is a separate, native-resolution layer. Only telemetry changes on
// the frame clock. Settings, filters and sliders update on edits.
export class Terminal {
  private b: Bench;
  private root = el('section', document.body, 'devterm');
  private top = el('div', this.root, 'term-line term-top');
  private controls = el('div', this.root, 'term-controls');
  private grid = el('div', this.root, 'term-grid');
  readonly desk?: SoundDesk;
  private page: HTMLElement;
  private bottom = el('div', this.root, 'term-bottom');
  private manual = el('pre', this.bottom, '', helpText);
  private status = el('div', this.bottom, 'term-status');
  private prompt = el('div', this.bottom, 'term-line term-prompt');
  private command: HTMLInputElement;
  private meter: HTMLElement;
  private freeze: HTMLElement;
  private hud: HTMLElement;
  private fold: HTMLElement;
  private slots: HTMLElement[];
  private clone: HTMLElement;
  private looks: HTMLElement[];
  private passes: HTMLElement[];
  private delta: HTMLElement;
  private grant?: HTMLElement;
  private ambient: HTMLElement;
  private entries: Entry[] = [];
  private groups = new Map<Page, HTMLElement>();
  private selected?: Entry;
  private hover?: Entry;
  private dirty = true;
  private changedOnly = false;
  private lastMeter = -Infinity;
  private folded = false;
  private history: string[] = [];
  private index = 0;
  private travel = 0;
  private lastWheel = 0;
  private dragging?: Entry;
  private stats: HTMLElement;
  private opacity: HTMLInputElement;
  private alphaLabel: HTMLElement;
  private peekButton: HTMLElement;

  constructor(bench: Bench) {
    this.b = bench;
    const b = bench, root = this.root, top = this.top;
    root.onpointercancel = () => b.release();
    root.setAttribute('aria-label', 'Debug console');
    root.oncontextmenu = e => e.preventDefault();
    this.manual.hidden = true;
    el('b', top, 'term-title', 'judgment');
    this.page = button(top, '', () => b.flip(), 'Sound, or everything else');
    this.page.hidden = !b.basics;
    if (b.basics) this.desk = new SoundDesk(root, b.basics, s => b.feedback(s));
    this.freeze = button(top, '', () => b.pause());
    button(top, '[.] step', () => b.frame());
    this.hud = button(top, '', () => b.hud = !b.hud);
    this.peekButton = button(top, '[v] peek', () => {}, 'Hold to hide the console and HUD');
    this.peekButton.onpointerdown = e => {
      if (e.button) return;
      this.peekButton.setPointerCapture(e.pointerId); b.peek = true;
    };
    this.peekButton.onlostpointercapture = () => b.peek = false;
    this.meter = el('span', top, 'term-meter');
    this.stats = el('span', top, 'term-stats');
    this.fold = button(top, '', () => b.compact = !b.compact);
    button(top, '[tab] close', () => b.toggle());

    const looks = el('div', this.controls, 'term-line');
    el('span', looks, '', 'slot');
    this.slots = [0, 1].map(i => button(looks, '', () => b.compare(i), 'C swaps slots'));
    this.clone = button(looks, '', () => b.clone(), 'Copy this slot over the other one and edit the copy');
    el('span', looks, 'term-divider', 'preset');
    this.looks = LOOKS.map((look, i) => button(looks, look.name, () => b.choose(i), look.note));

    const passes = el('div', this.controls, 'term-line');
    el('span', passes, '', 'pass');
    this.passes = PASSES.map((p, i) => button(passes, p.toLowerCase(), () => b.pass = i));
    this.ambient = button(passes, '', () => b.cycleAir(), 'Cycle split tone, mist and shafts');
    this.ambient.className = 'term-divider';
    this.delta = button(passes, 'diff', () => this.diff(), 'Show only settings changed from their defaults');
    this.delta.className = 'term-push';
    button(passes, 'undo', () => b.undo());
    button(passes, 'copy setup', () => void b.copy());
    button(passes, 'paste', () => void b.importSetup());

    for (const column of columns) {
      const col = el('div', this.grid, 'term-col');
      for (const name of column) {
        const group = el('div', col, 'term-group');
        this.groups.set(name, group);
        const header = el('div', group, 'term-line term-head');
        el('b', header, '', name.toUpperCase());
        el('span', header, '', name === 'Play' || name === 'Talents' ? 'session' : name === 'FX' ? 'shared' : '');
        if (name === 'Talents') { this.grant = button(header, 'grant all', () => b.grant(), 'All class points and all the ash, until you reset or reload'); this.grant.className = 'term-push term-grant'; }
        const undo = button(header, 'reset', () => b.reset(name));
        if (name !== 'Talents') undo.className = 'term-push';
        for (const r of PAGES[name]) this.addRow(group, name, r);
      }
    }
    const tools = el('div', this.grid.lastElementChild as HTMLElement, 'term-line term-tools');
    button(tools, 'museum', () => b.action('museum'));
    button(tools, 'replay camp hints', () => b.action('intro'));
    button(tools, 'early art', () => b.action('styles'));

    el('b', this.prompt, '', '>');
    const cmd = this.command = el('input', this.prompt);
    cmd.type = 'text'; cmd.autocomplete = 'off'; cmd.spellcheck = false;
    cmd.setAttribute('aria-label', 'Filter settings or enter a command');
    cmd.placeholder = 'Enter or / to filter or run a command';
    cmd.oninput = () => { this.index = this.history.length; this.dirty = true; b.until = 0; };
    cmd.onkeydown = e => this.promptKey(e);
    button(this.prompt, 'run', () => this.submit());
    this.alphaLabel = el('span', this.prompt, 'term-alpha');
    this.opacity = el('input', this.prompt);
    this.opacity.type = 'range'; this.opacity.min = '10'; this.opacity.max = '100';
    this.opacity.setAttribute('aria-label', 'Console opacity');
    this.opacity.oninput = () => this.setOpacity(this.opacity.valueAsNumber);
    this.opacity.oncontextmenu = e => { e.preventDefault(); this.setOpacity(91); };
    this.opacity.onkeydown = e => { if (e.key.startsWith('Arrow')) e.stopPropagation(); };
    this.setOpacity(91);
    button(this.prompt, 'help', () => this.help());
    this.prompt.onpointerdown = e => { if (e.target === this.prompt) cmd.focus(); };
    this.grid.onwheel = e => this.wheel(e);
    this.select(PAGES.Light[0]); // not the first row: an arrow key must not grant anything
  }

  private addRow(group: HTMLElement, name: Page, r: Row) {
    const b = this.b;
    const line = el('div', group, 'term-row');
    line.dataset.setting = r.id;
    const title = button(line, r.label.toLowerCase(), () => {
      this.select(r);
      if (r.choices) b.change(r, 1);
      else { this.focus(); this.command.value = r.id + ' '; this.dirty = true; }
    });
    let slider: HTMLInputElement | undefined;
    if (!r.choices) {
      slider = el('input', line);
      slider.type = 'range'; slider.min = String(r.min); slider.max = String(r.max);
      slider.step = String(r.step); slider.tabIndex = -1;
      slider.setAttribute('aria-label', r.label);
    }
    const value = r.choices ? button(line, '', () => { this.select(r); b.change(r, 1); }) : el('input', line);
    value.className = 'term-value';
    value.setAttribute('aria-label', r.label + ' value');
    const entry = { row: r, group: name, line, slider, value };
    this.entries.push(entry);
    line.onpointerenter = () => { this.hover = entry; };
    line.onpointerleave = () => { if (this.hover === entry) this.hover = undefined; };
    line.oncontextmenu = e => {
      e.preventDefault();
      if (this.dragging) return;
      if (document.activeElement === value) value.blur();
      this.select(r); b.resetRow(r);
    };
    if (slider) {
      const control = slider, box = value as HTMLInputElement;
      control.onpointerdown = e => {
        if (e.button) return;
        this.select(r);
        b.begin(r); this.dragging = entry;
        this.root.classList.add('scrub'); line.classList.add('scrubbing');
      };
      control.oninput = () => { b.set(r.id, control.valueAsNumber, true); this.invalidate(); };
      box.type = 'text'; box.inputMode = 'decimal'; box.autocomplete = 'off'; box.spellcheck = false;
      box.onfocus = () => { this.select(r); box.select(); };
      box.onkeydown = e => {
        if (e.key === 'Tab') return;
        e.stopPropagation();
        if (e.key === 'Escape') { box.value = display(r, b.settings.values[r.id]); box.blur(); }
        if (e.key === 'Enter') box.blur();
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault(); b.change(r, e.key === 'ArrowUp' ? 1 : -1, e.shiftKey);
          box.value = display(r, b.settings.values[r.id]); box.select();
        }
      };
      box.onblur = () => {
        const n = parseValue(r, box.value, true);
        if (n === undefined) b.feedback(r.id + ' accepts ' + limits(r));
        else if (n !== b.settings.values[r.id]) b.set(r.id, n);
        box.value = display(r, b.settings.values[r.id]);
      };
    } else {
      title.setAttribute('aria-label', 'Cycle ' + r.label);
    }
  }

  private wheel(e: WheelEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || this.dragging) return;
    if (this.grid.scrollHeight > this.grid.clientHeight + 1 && !e.shiftKey) return;
    const line = (e.target as Element).closest('.term-row');
    const hit = this.entries.find(a => a.line === line);
    if (!hit || hit.value === document.activeElement) return;
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    if (hit !== this.selected || e.timeStamp - this.lastWheel > 180 || dy * this.travel < 0) this.travel = 0;
    this.select(hit.row); this.lastWheel = e.timeStamp; this.travel += dy;
    if (Math.abs(this.travel) >= 38) { this.b.change(hit.row, -Math.sign(dy), e.shiftKey); this.travel = 0; }
  }


  private promptKey(e: KeyboardEvent) {
    if (e.key === 'Tab') return;
    e.stopPropagation();
    if (e.isComposing) return;
    const c = this.command;
    if (e.key === 'Enter') { e.preventDefault(); this.submit(); }
    else if (e.key === 'Escape') {
      c.value = ''; c.blur(); this.manual.hidden = true; this.dirty = true;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      this.index = Math.min(this.history.length, Math.max(0, this.index + (e.key === 'ArrowUp' ? -1 : 1)));
      c.value = this.history[this.index] ?? ''; this.dirty = true;
    }
  }
  private submit() {
    const cmd = this.command, input = cmd.value.trim();
    if (!input) { cmd.blur(); this.dirty = true; return; }
    if (!this.b.execute(input)) { cmd.focus(); cmd.select(); return; }
    if (input.length < 200 && input !== this.history.at(-1)) this.history.push(input);
    if (this.history.length > 50) this.history.shift();
    this.index = this.history.length;
    cmd.value = ''; this.dirty = true;
    if (this.b.open) cmd.focus();
  }
  private filter() {
    const s = this.b.settings, values = s.values, base = s.base;
    const q = this.command.value.trim(), search = normalize(q);
    const match = assignment(q);
    const hits = this.entries.filter(({ row: r, group }) =>
      normalize(group + ' ' + r.label).includes(search) || normalize(r.id).includes(search) || r === match?.r);
    const groups = new Set<Page>();
    let changes = 0;
    for (const entry of this.entries) {
      const { row: r, line, value, slider, group } = entry;
      const n = values[r.id], edited = n !== base[r.id];
      if (edited) changes++;
      line.hidden = this.dragging !== entry && ((this.changedOnly && !edited) || (hits.length > 0 && !hits.includes(entry)));
      if (!line.hidden) groups.add(group);
      line.classList.toggle('edited', edited);
      if (slider) {
        slider.value = String(n);
        slider.style.setProperty('--pos', ((n - r.min) / (r.max - r.min) * 100) + '%');
        if (document.activeElement !== value) (value as HTMLInputElement).value = display(r, n);
      } else label(value, display(r, n).toLowerCase());
    }
    for (const [name, group] of this.groups) group.hidden = !groups.has(name);
    label(this.delta, this.changedOnly ? 'show all' : 'diff ' + changes);
    pressed(this.delta, this.changedOnly);
    if (this.grant) pressed(this.grant, !!values.points && !!values.ash);
    this.dirty = false;
  }
  select(row: Row, scroll = false) {
    const entry = this.entries.find(a => a.row === row);
    if (!entry) return;
    this.b.until = 0;
    this.selected?.line.classList.remove('selected');
    this.selected = entry;
    entry.line.classList.add('selected');
    if (scroll) entry.line.scrollIntoView({ block: 'nearest' });
  }
  navigate(k: string, large: boolean) {
    const rows = this.entries.filter(a => !a.line.hidden);
    if (!rows.length) return;
    const i = this.selected ? rows.indexOf(this.selected) : -1;
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      const row = rows[Math.max(i, 0)].row;
      this.select(row); this.b.change(row, k === 'ArrowRight' ? 1 : -1, large);
    } else {
      const list = k.startsWith('Bracket') ? rows.filter((a, n) => a.group !== rows[n-1]?.group) : rows;
      const at = list === rows ? i : list.findIndex(a => a.group === this.selected?.group);
      const d = k === 'ArrowUp' || k === 'BracketLeft' ? -1 : 1;
      this.select(list[(at + d + list.length) % list.length].row, true);
    }
  }
  resetSelected() {
    if (this.selected && !this.selected.line.hidden) this.b.resetRow(this.selected.row);
  }
  setOpacity(n: number) {
    this.opacity.value = String(n);
    this.root.style.setProperty('--alpha', n + '%');
    label(this.alphaLabel, 'opacity ' + n + '%');
  }
  diff() { this.changedOnly = !this.changedOnly; this.dirty = true; }
  help() { this.manual.hidden = !this.manual.hidden; }
  invalidate() { this.dirty = true; }
  focus() { this.command.focus(); this.command.select(); }
  private endDrag() {
    if (this.dragging) this.dirty = true;
    this.dragging?.line.classList.remove('scrubbing');
    this.root.classList.remove('scrub');
    this.dragging = undefined;
  }
  close() {
    if (this.root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    this.endDrag(); this.root.hidden = true; this.desk?.close();
    this.manual.hidden = true; this.command.value = ''; this.hover = undefined;
    this.changedOnly = false; this.dirty = true;
  }
  draw(H: Hud, sim: Sim | undefined, first: boolean) {
    const b = this.b, s = b.settings, now = performance.now(), R = H.v.R;
    if (first) { this.root.hidden = false; this.dirty = true; }
    if (this.dragging && !b.dragging) this.endDrag();
    this.root.classList.toggle('peek', b.peek);
    this.root.classList.toggle('compact', b.compact);
    if (b.peek) return;
    if (first || this.folded !== b.compact || now - this.lastMeter > 250) {
      this.folded = b.compact;
      this.lastMeter = now;
      if (!b.compact) label(this.meter, H.fps.n + ' fps   ' + R.lightCount + '/32 lights   ' + R.view.w + '×' + R.view.h);
      label(this.stats, sim ? 'hp ' + Math.ceil(sim.p.hp) + '/' + sim.p.max + '   enemies ' + sim.en.length +
        '   t ' + sim.t.toFixed(1) + 's' : '');
    }
    this.root.classList.toggle('sound', b.sound);
    label(this.page, b.sound ? '[s] settings' : '[s] sound');
    if (b.sound) this.desk?.draw();
    label(this.freeze, b.frozen ? '[f] resume' : '[f] freeze');
    label(this.hud, b.hud ? '[h] hud on' : '[h] hud off');
    label(this.fold, b.compact ? '[~] expand' : '[~] collapse');
    if (b.compact) {
      if (b.sound && this.desk) { label(this.meter, this.desk.line); return; }
      label(this.meter, 'AB'[s.at] + ' ' + LOOKS[s.current.preset].name + '   ' + PASSES[b.pass] + '   ' + H.fps.n + ' fps');
      return;
    }
    if (this.dirty) {
      this.filter();
      this.slots.forEach((node, i) => {
        pressed(node, i === s.at);
        label(node, 'AB'[i] + ' ' + LOOKS[s.slots[i].preset].name + (i === s.at && s.custom ? '*' : ''));
      });
      label(this.clone, s.at ? 'B → A' : 'A → B');
      this.looks.forEach((node, i) => pressed(node, s.current.preset === i && !s.custom));
      label(this.ambient, 'air ' + (AIRS[b.air]?.name ?? 'custom').toLowerCase());
    }
    if (this.passes[b.pass].getAttribute('aria-pressed') !== 'true') {
      this.passes.forEach((node, i) => pressed(node, i === b.pass));
    }
    const hit = this.dragging ?? this.hover ?? this.selected;
    let message = '';
    if (now < b.until) message = b.note;
    else if (b.sound) message = 'Tab to play and hear it, Tab again to come back. Up and down choose a line, left and right its level, [ and ] another sound. Right-click a slider to reset it.';
    else if (this.changedOnly && !this.entries.some(a => !a.line.hidden)) message = 'No changes. Click show all to return.';
    else if (hit && !hit.line.hidden) {
      const r = hit.row;
      const { key, rim, gloss } = s.current.rig;
      const needsKey = !key && (r.id === 'cast' || (!rim && !gloss && ['angle', 'elevation', 'warmth'].includes(r.id)));
      const tip = needsKey ? 'Raise Key light in Shade to see this change.' : r.tip;
      message = r.id + '   ' + limits(r) + '   default ' + display(r, s.base[r.id]) + '   ' + tip;
    }
    label(this.status, (b.canSave ? '' : 'Session only. ') + message);

  }
}
