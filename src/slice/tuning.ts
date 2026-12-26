import { DEFAULT_FONT, FONTS } from './typefaces.ts';
import { DIGITS, TALLY } from './notes.ts';
import { AIRS, LOOKS, MOODS, ORIGINAL, type Rig } from '../lighting.ts';
import { GRAND, MIXES } from './audio.ts';
import { TUNES } from './sound.ts';
import { BASE_PLAY } from '../sim/sim.ts';

export const PLAY = { ...BASE_PLAY, time: 1, points: 0, ash: 0 };
const KNIGHTS = ['Penitent', 'Shade', 'Blood shade'];
export const FX = { shake: 1, flash: 1, sparks: 1, dust: 1, numbers: 1, digits: 1, hide: 0, fell: 0, parts: 1, fps: 0, pauses: 0, tune: 0, mix: 0, level: 0, dark: KNIGHTS.indexOf('Blood shade'), font: FONTS.indexOf(DEFAULT_FONT) };
const defaults = { ...ORIGINAL, ...FX, ...PLAY };
export type Setting = keyof typeof defaults;
export type Row = {
  id: Setting; label: string; tip: string; min: number; max: number; step: number;
  choices?: string[]; unit: string;
};
const range = (id: Setting, label: string, tip: string, min = 0, max = 2, step = .01, unit = '%'): Row =>
  ({ id, label, tip, min, max, step, unit });
const choice = (id: Setting, label: string, tip: string, choices = ['Off', 'On']): Row =>
  ({ ...range(id, label, tip, 0, choices.length - 1, 1, ''), choices });

export const PAGES = {
  Looks: [],
  Talents: [
    choice('points', 'Class points', 'All points for every class. Spend them at Talents in camp. Your own talents wait untouched.', ['Earned', 'All']),
    choice('ash', 'Ash', 'Enough ash for every upgrade. Spend it at Upgrades in camp. Your own ash waits untouched.', ['Earned', 'All']),
  ],
  Light: [
    choice('palette', 'Palette', 'Base colours for stone, fire and fog.', MOODS.map(m => m.name)),
    range('ambient', 'Ambient', 'Sky fill across the map, including the edges.'),
    range('vignette', 'Vignette', 'Darken the edges around the knight.'),
    range('lamps', 'Lamps', 'Light from fires, architecture and camp stations.', 0, 3),
    range('reach', 'Lamp radius', 'How far those pools of light reach.', .4, 2),
    range('flicker', 'Fire flicker', 'Brazier and torch light variation.', 0, 3),
    range('hero', 'Hero light', 'The pool of light that travels with you.'),
    range('bursts', 'Impact lights', 'Brief flashes of light from hits and spells.'),
    range('cast', 'Key shadows', 'Project silhouettes away from the key light.'),
    range('bands', 'Light bands', 'Fewer steps make light fall in harder bands.', 2, 24, 1, ''),
  ],
  Shade: [
    range('key', 'Key light', 'A distant light across the whole scene.', 0, 1.5, .01),
    range('angle', 'Direction', 'North is zero. Positive angles turn clockwise.', -180, 180, 1, ' deg'),
    range('elevation', 'Elevation', 'Low angles rake across the stone.', 5, 85, 1, ' deg'),
    range('warmth', 'Key warmth', 'Colour of the key, rim and glints. Blue to amber.', -1, 1),
    range('relief', 'Relief', 'Shape from normals. Zero flattens every surface.'),
    range('contact', 'Contact shade', 'Darken nearby ground at the base of objects.', 0, 1, .01),
    range('shadow', 'Shadows', 'Density of painted and projected shadows.', 0, 1.7),
    range('rim', 'Rim light', 'Catch the lit side of raised silhouettes.'),
    range('gloss', 'Glints', 'Pick out pale facets facing the light.'),
    choice('blend', 'Knight lighting', 'B switches the armour treatment on and off.'),
    range('soles', 'Foot shade', 'Shade the lower armour. Needs knight lighting.', 0, .6, .01),
    range('shoulder', 'Glint rolloff', 'Soften bright armour. Needs knight lighting.', 0, 1.5, .01),
  ],
  Air: [
    range('fog', 'Ground fog', 'Low haze following the floor.'),
    range('mist', 'Mist', 'Drifting banks lit by fires, thinner near you.', 0, 1, .01),
    range('rays', 'Moon shafts', 'Slanted light between moving clouds.', 0, 1.5, .01),
    range('wind', 'Drift speed', 'Motion of the fog, mist and clouds.', 0, 3),
    range('bloom', 'Bloom', 'Glow around bright pixels. Eases in a crowd.', 0, 2.5),
    range('threshold', 'Threshold', 'Keep only the hottest lights glowing.', .1, .95, .01),
    range('radius', 'Bloom radius', 'Width of the soft light around bright spots.', .25, 2.5),
  ],
  Color: [
    range('grade', 'Split tone', 'Cool shadows, amber highlights, protected reds.', 0, 1, .01),
    range('exposure', 'Exposure', 'Stops of light before the contrast curve.', -1.5, 1.5, .05, ' EV'),
    range('contrast', 'Contrast', 'Separate light and shadow around mid grey.', .6, 1.6, .01),
    range('saturation', 'Saturation', 'Colour intensity. Danger reds stay distinct.', 0, 1.8, .01),
    range('temperature', 'Temperature', 'Cool or warm the whole image.', -1, 1),
  ],
  FX: [
    range('shake', 'Screen shake', 'Camera shake and recoil.', 0, 1.5),
    range('flash', 'Hit flash', 'Full-screen flash strength.', 0, 1),
    range('sparks', 'Particles', 'Share of combat sparks and trails shown.', 0, 1),
    range('dust', 'Airborne dust', 'How many drifting embers the scene spawns.', 0, 3),
    choice('font', 'Title font', 'Main title, headings and large numbers. T cycles all four. Close the console to see the result.', [...FONTS]),
    choice('numbers', 'Damage numbers', 'Every hit, one total for a crowd, big hits only, or none.', [...TALLY]),
    choice('digits', 'Number size', 'How large damage is written.', [...DIGITS]),
    choice('dark', 'Knight', 'Three knights to choose from. Shortcut K.', KNIGHTS),
    choice('hide', 'Behind objects', 'How the knight shows through obstacles.', ['Outline', 'Shadow', 'See-through']),
    choice('fell', 'Elite kills', 'Time effect when an elite falls.', ['Slow motion', 'Freeze', 'Simple']),
    choice('parts', 'Body parts', 'Allow fallen enemies to break apart.'),
    choice('pauses', 'Hit pauses', 'What freezes when you land a hit. Shortcut 7.', ['Sword only', 'Whole game', 'Off']),
    choice('tune', 'Run music', 'Old sound only. Switch the track during a run. Shortcut 8.', TUNES.map(t => t[0])),
    choice('mix', 'Sound mix', 'Old sound only. Balance music and combat. Shortcut M.', MIXES.map(m => m[0])),
    choice('level', 'Level-up sound', 'Old sound only. Changing it plays it.', GRAND.map(g => g[0])),
    choice('fps', 'Show FPS', 'Keep the frame counter after closing the panel.'),
  ],
  Play: [
    range('time', 'Game speed', 'Slow motion for reviewing attacks and effects.', .1, 1, .05),
    range('runSpeed', 'Run speed', 'Base movement in world units per second.', 50, 180, 1, '/s'),
    range('acceleration', 'Acceleration', 'Higher values mean faster starts and stops.', 5, 40, 1, ''),
    range('attackRate', 'Attack speed', 'Scales attacks and their animation together.', .5, 2),
    range('dashTime', 'Dash recharge', 'Base seconds to recover a charge.', .25, 4, .05, 's'),
    range('castTime', 'Cast cooldown', 'Judgment cooldown relative to your class.', .1, 2),
    range('deal', 'Damage dealt', 'Multiplies damage before rounding.', .25, 3),
    range('take', 'Damage taken', 'Set to zero to study incoming attacks.', 0, 2),
    range('pickup', 'Pickup radius', 'Base distance for collecting souls.', 10, 250, 1, ''),
    range('enemyTime', 'Enemy speed', 'Enemy motion, attacks and projectiles.', .2, 1.5),
  ],
  Tools: [],
};
export type Page = keyof typeof PAGES;
export const TABS = Object.keys(PAGES) as Page[];
export const ROWS = new Map(Object.values(PAGES).flat().map(r => [r.id, r]));
export function snapped(r: Row, value: number) {
  const ticks = Math.round((value - r.min) / r.step);
  return +Math.max(r.min, Math.min(r.max, r.min + ticks * r.step)).toFixed(3);
}
export function display(r: Row, n: number) {
  if (r.choices) return r.choices[n];
  return r.unit === '%' ? Math.round(n * 100) + '%' : n + r.unit;
}

export const STORAGE = 'ashen.tuning.v1';
export type Bank = { preset: number; rig: Rig };
export const bank = (preset: number): Bank => ({ preset, rig: { ...LOOKS[preset].rig } });

function assign<T extends object>(target: T, data: unknown) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Expected settings');
  for (const [k, n] of Object.entries(data)) {
    const row = ROWS.get(k as Setting);
    if (!Object.hasOwn(target, k) || !row || !Number.isFinite(n) || snapped(row, n) !== n) throw Error('Invalid setting ' + k);
    Object.assign(target, { [k]: n });
  }
}
function changed<T extends object>(obj: T, base: T) {
  return Object.fromEntries(Object.entries(obj).filter(([k, v]) => v !== base[k as keyof T]));
}

// Local banks are full snapshots. Shared recipes are human-readable deltas
// from a named versioned preset and include the session's gameplay settings.
export class Tuning {
  slots = [bank(0), bank(1)];
  at = 0;
  fx = { ...FX };
  play = { ...PLAY };
  get current() { return this.slots[this.at]; }
  get values() { return { ...this.current.rig, ...this.play, ...this.fx }; }
  get base() { return { ...defaults, ...LOOKS[this.current.preset].rig }; }
  get custom() { return Object.keys(changed(this.current.rig, LOOKS[this.current.preset].rig)).length > 0; }
  get testing() { return Object.keys(changed(this.play, PLAY)).length > 0; }

  set(id: Setting, n: number) {
    const r = ROWS.get(id)!;
    const dest = id in PLAY ? this.play : id in FX ? this.fx : this.current.rig;
    Object.assign(dest, { [id]: snapped(r, n) });
  }
  ambiance(n: number) {
    const [grade, mist, rays] = AIRS[n].air;
    Object.assign(this.current.rig, { grade, mist, rays });
  }
  load(read: (key: string) => string | null) {
    const raw = read(STORAGE);
    if (raw) {
      const { at, slots, fx } = JSON.parse(raw);
      if ((at !== 0 && at !== 1) || !Array.isArray(slots) || slots.length !== 2) throw Error('Invalid banks');
      const next = slots.map(({ preset, rig }) => {
        if (!Number.isInteger(preset) || !LOOKS[preset]) throw Error('Unknown look');
        const b = bank(preset);
        assign(b.rig, rig);
        return b;
      });
      const effects = { ...FX };
      assign(effects, fx);
      // Older snapshots stored Penitent even when only an unrelated setting
      // changed. Adopt the new default, preserving other knight selections.
      if (fx.font === undefined && fx.dark === 0) effects.dark = FX.dark;
      this.at = at; this.slots = next; this.fx = effects;
      return;
    }
    const palette = MOODS.findIndex(m => m.id === read('ashen.mood'));
    if (palette > 0) Object.assign(this.current.rig, { palette, bands: MOODS[palette].look.bands });
    this.ambiance(Math.max(0, AIRS.findIndex(a => a.id === read('ashen.air'))));
    if (read('ashen.blendKnight') === '0') this.set('blend', 0);
    for (const id of ['hide', 'fell', 'shake', 'parts', 'fps', 'pauses', 'tune', 'mix'] as const) {
      const value = read('ashen.' + id);
      if (value !== null && Number.isFinite(+value)) this.set(id, +value);
    }
  }
  save() { return JSON.stringify({ at: this.at, slots: this.slots, fx: this.fx }); }
  recipe() {
    const { preset, rig } = this.current, look = LOOKS[preset];
    return JSON.stringify({ judgment: 1, look: look.name, light: changed(rig, look.rig), fx: changed(this.fx, FX), play: changed(this.play, PLAY) });
  }
  importRecipe(text: string) {
    const { judgment, look, light, fx, play } = JSON.parse(text);
    const i = LOOKS.findIndex(l => l.name === look);
    if (judgment !== 1 || i < 0) throw Error('Unknown version or look');
    const next = bank(i), effects = { ...FX }, rules = { ...PLAY };
    assign(next.rig, light); assign(effects, fx); assign(rules, play);
    this.slots[this.at] = next; this.fx = effects; this.play = rules;
  }
}
