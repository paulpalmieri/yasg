// Values at rest reproduce the original Candlelit frame. No UI or storage
// dependencies here. The other art demos also use this renderer.
import type { Look } from './gl.ts';
type RGB = [number, number, number];
export const LOOK: Look = { ambient: [.62, .66, .86], edge: [.17, .18, .32], vignette: 3.0, bands: 7, fog: [.42, .5, .62, .3], palette: [], sp: .616 };
/** Ambiance shortcuts from the original debug panel. */
export const AIRS: { id: string; name: string; air: [number, number, number] }[] = [{ id: 'off', name: 'Off', air: [0, 0, 0] }, { id: 'colour', name: 'Colour', air: [1, 0, 0] }, { id: 'mist', name: 'Mist', air: [0, 1, 0] }, { id: 'moon', name: 'Moonlight', air: [0, 0, 1] }, { id: 'all', name: 'All', air: [.75, .7, .75] }];
export interface Mood { id: string; name: string; note: string; look: Look; fire: RGB; flame: RGB; hero: RGB; motes: string[]; rise: number; moon?: { c: RGB; dx: number; dz: number; i: number } }
export const MOODS: Mood[] = [
  { id: 'candle', name: 'Candlelit', note: 'Cold stone, warm fire', look: LOOK, fire: [2.6, 1.2, .44], flame: [1, 1, 1], hero: [1, .72, .48], motes: ['#b2391a', '#f0762a', '#ffc35c'], rise: 11 },
  { id: 'blood', name: 'Blood Moon', note: 'Stark ink under a red moon', look: { ambient: [.44, .44, .68], edge: [.12, .1, .24], vignette: 2.6, bands: 4, fog: [.5, .1, .16, .22], palette: [], sp: .616 }, fire: [2.7, .8, .3], flame: [1, .74, .66], hero: [.95, .66, .58], motes: ['#5a1020', '#a01c2c', '#e23a2c'], rise: -9, moon: { c: [2.3, .26, .24], dx: 230, dz: -300, i: .78 } },
  { id: 'witch', name: 'Witchlight', note: 'Violet dusk, green flame', look: { ambient: [.68, .6, 1.08], edge: [.24, .17, .5], vignette: 2.4, bands: 6, fog: [.5, .32, .95, .26], palette: [], sp: .616 }, fire: [.62, 2.2, 1.35], flame: [.42, 1.15, 1.05], hero: [1, .72, .86], motes: ['#2f9c62', '#66c46a', '#d6f59a'], rise: 5, moon: { c: [.7, .5, 1.5], dx: -240, dz: -280, i: .4 } },
];

// Separate the palette, sources, surfaces and film controls. Presets replace
// only these settings. They never touch camera feedback or simulation rules.
export const ORIGINAL = {
  palette: 0, ambient: 1, vignette: 1, bands: 7, lamps: 1, reach: 1,
  hero: 1, bursts: 1, flicker: 1,
  key: 0, angle: -45, elevation: 40, warmth: -.6, relief: 1, contact: 0,
  shadow: 1, cast: 1, rim: 0, gloss: 0, blend: 1, soles: .19, shoulder: .61,
  fog: 1, mist: 0, rays: 0, wind: 1, bloom: 1, threshold: .55, radius: 1,
  grade: 0, exposure: 0, contrast: 1, saturation: 1, temperature: 0,
};
export type Rig = typeof ORIGINAL;
export const PASSES = ['Final', 'Albedo', 'Normals', 'Height', 'Light only', 'Contact', 'Bloom'];

function preset(name: string, note: string, colors: string[], settings: Partial<Rig>) {
  return { name, note, colors, rig: { ...ORIGINAL, ...settings } };
}
export const LOOKS = [
  preset('Candlelit', 'Original light and colour', ['#353556','#c2896c','#ffda86'], {}),
  preset('Vespers', 'Cool stone and amber pools of light', ['#263450','#7694b0','#ffaf59'], {
    ambient: .78, lamps: 1.12, reach: 1.06, hero: .78, key: .32, angle: -55,
    relief: 1.15, contact: .62, rim: .34, gloss: .26, shadow: .92, soles: .26,
    mist: .24, rays: .34, fog: .66, grade: .36, bloom: 1.2, threshold: .5,
    contrast: 1.06, saturation: .94, exposure: .1, bands: 9,
  }),
  preset('Hoarfrost', 'Silver edges in drifting blue mist', ['#233454','#7499bd','#d0edfa'], {
    ambient: .74, lamps: .65, hero: .68, key: .55, angle: 62, elevation: 26,
    warmth: -1, contact: .7, rim: .8, gloss: .52, shadow: 1.12, bands: 12,
    mist: .55, rays: .72, fog: .62, temperature: -.38, saturation: .68,
    exposure: .15, bloom: .82, radius: 1.3, wind: .55,
  }),
  preset('Emberfall', 'Low sun, dark corners and hot coals', ['#5b292e','#dc6742','#ffe1a0'], {
    ambient: .67, vignette: 1.2, lamps: 1.4, hero: .78, key: .54, angle: -72,
    elevation: 25, warmth: .95, bands: 5, contact: .72, rim: .65, gloss: .25,
    relief: 1.35, shadow: 1.2, bloom: 1.35, threshold: .44, radius: 1.45,
    grade: .43, temperature: .32, fog: .45, contrast: 1.12, flicker: 1.35,
  }),
  preset('Blood Moon', 'Scarlet haze and sharp light bands', ['#311334','#b33a3a','#f89870'], {
    palette: 1, bands: 4, contact: .45, relief: 1.2, key: .16, angle: 42, warmth: .8,
    rim: .46, grade: .18, mist: .22, shadow: 1.18, contrast: 1.08,
  }),
  preset('Witchlight', 'Violet clouds over green fire', ['#533c84','#48ad96','#d7f698'], {
    palette: 2, bands: 6, contact: .52, ambient: .84, key: .23, angle: -30,
    rim: .66, gloss: .35, mist: .36, rays: .5, wind: .65, bloom: 1.25, radius: 1.5,
    saturation: 1.14, fog: .75,
  }),
];

export function adjustedLook(b: Look, s: Rig): Look {
  return {
    ...b, bands: s.bands, vignette: b.vignette * s.vignette,
    ambient: b.ambient.map(v => v * s.ambient) as RGB,
    edge: b.edge.map(v => v * s.ambient) as RGB,
    fog: [b.fog[0], b.fog[1], b.fog[2], b.fog[3] * s.fog],
  };
}

/** The direction points towards the source. Zero is north, positive clockwise.
 * The key, glints and silhouette all follow the same light in world space. */
export function keyLight(s: Rig) {
  const az = s.angle * Math.PI / 180, el = s.elevation * Math.PI / 180;
  const t = s.warmth, warm = Math.max(0, t), cold = Math.max(0, -t);
  const direction = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
  // Project the vertical span of a sprite back onto the isometric ground.
  // Limit grazing shadows so one tall tree never blankets the arena.
  const length = Math.min(1.35, 1 / Math.tan(el)) / Math.sqrt(1 - LOOK.sp ** 2);
  return {
    direction, projection: [-Math.sin(az) * length, Math.cos(az) * length * LOOK.sp],
    color: [1 - .52 * cold, 1 - .32 * warm - .24 * cold, 1 - .62 * warm],
  };
}
