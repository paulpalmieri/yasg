// The globe of blood at the foot of the screen, and the iron that holds it.
// It is lit like the world is: one warm light from the upper left, flat steps of a few tones, no dots. What glass does is painted too:
// it is dark where you look along its wall, and light that has passed through the blood gathers on the far side, low on the right.
import { Work, METAL, INK } from './frames.ts'; import { type Img } from '../png.ts'; import { GLASS, HOLD, NICHE, SEAL, SOUL } from '../../../src/slice/sizes.ts';
const TAU = Math.PI * 2, LX = -.52, LY = -.66, LZ = .54, LN = Math.hypot(LX, LY, LZ), lit = (x: number, y: number, z: number) => (x * LX + y * LY + z * LZ) / LN;
/** What the globe can hold. From the darkest edge to the light that gathers low on the right. */
export const BLOOD: Record<string, string[]> = {
  blood: ['#1f060e', '#430c19', '#6b1420', '#912027', '#b93a2c', '#e2683f'], /* while it beats */ beat: ['#3a0712', '#6f1120', '#a31e28', '#d23a33', '#ef6a4c', '#ffab7a'],
  /* just lost */ pale: ['#6e3330', '#a8584a', '#d98670', '#f2ab8e', '#ffd2b6', '#fff0e2'], ward: ['#12241a', '#234230', '#3f6b3a', '#5f8f45', '#8fbb58', '#c9e08a'],
};
const N = GLASS * 2;
/** Worn metals: the same as on the cards, but as they look by torchlight. */
export const IRON = ['#15131b', '#2c2a33', '#4c4b54', '#7b7d84', '#b9bdbb'];
const WORN: Record<string, string[]> = { bare: ['#100e16', '#201e27', '#35333d', '#4c4b54', '#6c6d74'], iron: IRON, steel: ['#141a30', '#273760', '#45629c', '#7c9cd4', '#cfdff6'], gold: ['#2a160d', '#55310f', '#93621f', '#c9973d', '#f3da92'] };
/** A full globe of one liquid. The game cuts it off at the height it stands. */
export function filled(m: string): Img {
  const k = new Work(N, N), R = BLOOD[m]; k.n++;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = (x + .5 - GLASS) / GLASS, b = (y + .5 - GLASS) / GLASS, q = Math.hypot(a, b); if (q > 1) continue;
    // the pool of light: a crescent that hugs the far wall
    const far = (a * .62 + b * .78) / (q || 1), glow = Math.max(0, far) * Math.exp(-(((q - .7) / .2) ** 2)), wall = q > .93 ? 1.5 : q > .84 ? .7 : 0, near = Math.max(0, -(a * .6 + b * .75)) * .9;
    const t = 2.72 + glow * 2.9 - wall * (1 - Math.max(0, far) * .45) - near; k.px(x, y, R[Math.max(0, Math.min(5, Math.round(t)))]);
  }
  return k.img();
}
/** The empty glass: night inside it, a little of the light on its far wall. */
export function hollow(): Img {
  const k = new Work(N, N), R = ['#07060c', '#0c0a13', '#12101b', '#1b1826', '#2a2638']; k.n++;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = (x + .5 - GLASS) / GLASS, b = (y + .5 - GLASS) / GLASS, q = Math.hypot(a, b); if (q > 1) continue; const far = (a * .62 + b * .78) / (q || 1); k.px(x, y, R[q > .9 && far > .75 ? 4 : q > .8 && far > .6 ? 3 : q > .72 && far > .2 ? 2 : q > .55 ? 1 : 0]); }
  return k.img();
}
/** What the glass itself catches: a curved window high on the left, and its echo low on the right. */
export function shine(): Img {
  const k = new Work(N, N); k.n++;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = (x + .5 - GLASS) / GLASS, b = (y + .5 - GLASS) / GLASS, q = Math.hypot(a, b), t = Math.atan2(b, a) / TAU * 360; if (q > .97) continue;
    if (q > .74 && q < .87 && t > -158 && t < -112) k.px(x, y, q > .83 || t < -152 || t > -118 ? '#d9b0a0' : '#fff1e2'); else if (q > .74 && q < .87 && t > -105 && t < -98) k.px(x, y, '#d9b0a0');
    else if (q > .9 && t > 28 && t < 62) k.px(x, y, '#b0655a');
  }
  return k.img();
}
/** Worn iron round the glass with a groove in it, a claw on each side and one on top, and below it the stud that carries your level. `HOLD` in `sizes.ts` says where things sit in it. */
const G0 = GLASS + .9, G1 = G0 + SOUL.w, OUT = G1 + 4.4;
export function hold(): Img {
  const { w, h, x: cx, y: cy, stud } = HOLD, k = new Work(w, h), I = IRON; k.n++;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x + .5 - cx, Y = y + .5 - cy, r = Math.hypot(X, Y); if (r > OUT + 1 || r < GLASS - .2) continue; const nx = X / r, ny = Y / r;
    if (r > OUT || r < G0) { k.px(x, y, INK); continue; } if (r < G1) { /* the groove: its near wall lies in shadow, its far wall catches light */ const e = (r - G0) / SOUL.w; k.px(x, y, e < .34 ? '#0a0910' : e > .7 && nx * LX + ny * LY < -.25 ? '#221f2b' : '#131119'); continue; }
    // a round moulding, with a thin line cut into it
    const u = (r - G1) / (OUT - G1) * 2 - 1, z = Math.sqrt(Math.max(0, 1 - u * u * .92)), l = lit(nx * u * .96, ny * u * .96, z); k.px(x, y, r < G1 + .7 ? INK : I[l > .93 ? 4 : l > .74 ? 3 : l > .42 ? 2 : l > .05 ? 1 : 0]);
  }
  // wear: a few nicks in the rim where the light finds them
  for (const [d, n] of [[-128, 1], [-70, 1], [18, 0], [152, 0], [-14, 1]] as const) { const a = d / 360 * TAU, x = cx + Math.cos(a) * (OUT - .9), y = cy + Math.sin(a) * (OUT - .9); k.px(Math.floor(x), Math.floor(y), n ? '#15131b' : '#0d0b12'); }
  // the stud
  k.ball(IRON, cx, stud, 9.4); k.n++; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + .5 - cx, Y = y + .5 - stud, r = Math.hypot(X, Y); if (r <= 7.1) k.px(x, y, r > 6.1 ? INK : X * LX + Y * LY > 2.6 ? '#0a0910' : '#15131b'); }
  return k.img();
}
/** The claws reach over the groove and hold the glass. The light of the souls runs under them. */
export function claws(): Img {
  const { w, h, x: cx, y: cy } = HOLD, k = new Work(w, h), B = METAL.bronze;
  for (const d of [-90, 180, 0]) { const a = d / 360 * TAU, c = Math.cos(a), s = Math.sin(a), wide = (r: number) => (r > OUT + 1.6 ? 0 : r > G1 ? 4.6 - Math.max(0, r - OUT + 1.4) * .9 : 1.1 + (r - GLASS + 3) / (G1 - GLASS + 3) * 2.6), hit: [number, number, string][] = [], rim: [number, number][] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + .5 - cx, Y = y + .5 - cy, r = X * c + Y * s, q = -X * s + Y * c, W = wide(r); if (r < GLASS - 4.2 || r > OUT + 2.6) continue; if (r >= GLASS - 3 && r <= OUT + 1.6 && Math.abs(q) <= W) { const u = q / (W + .3), z = Math.sqrt(1 - u * u), n = r > G1 ? Math.max(-1, Math.min(1, (r - (G1 + OUT) / 2) / 4)) * .5 : -.35, l = lit(-s * u * .9 + c * n, c * u * .9 + s * n, z * .8); hit.push([x, y, B[l > .9 ? 4 : l > .68 ? 3 : l > .36 ? 2 : l > 0 ? 1 : 0]]); } else if (Math.abs(q) <= W + 1.1 || r < GLASS - 3 && Math.abs(q) < 1.6) rim.push([x, y]); }
    k.n++; for (const [x, y] of rim) k.px(x, y, INK); for (const [x, y, q] of hit) k.px(x, y, q); }
  return k.img();
}
/** The souls you have gathered, as light in the groove. It leaves the stud on the left, runs over the top and comes home on the right. `f` of SOUL.n steps. */
export function souls(f: number, bright = false): Img {
  const { w, h, x: cx, y: cy } = HOLD, k = new Work(w, h), C = bright ? ['#6fe0c4', '#d6fff0', '#ffffff', '#ffffff'] : ['#123c4c', '#2a8a94', '#5fd4bd', '#d6fff0'], gap = SOUL.gap; k.n++;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x + .5 - cx, Y = y + .5 - cy, r = Math.hypot(X, Y); if (r < G0 || r >= G1) continue; let a = Math.atan2(-X, Y); if (a < 0) a += TAU; const u = (a - gap) / (TAU - gap * 2) * SOUL.n; if (u < 0 || u >= f) continue;
    const e = (r - G0) / SOUL.w, tip = u >= f - 1.3; k.px(x, y, tip ? C[3] : e < .3 ? C[1] : e < .68 ? C[2] : C[0]);
  }
  return k.img();
}
/** A niche for one skill: a square moulding, deep enough to throw a shadow on what lies in it. Its metal is the rarity of the blessing. */
export function niche(m: string): Img {
  const n = NICHE, k = new Work(n, n), R = WORN[m], c = n / 2; k.n++;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = Math.abs(x + .5 - c), Y = Math.abs(y + .5 - c), cut = (X + Y) - (n - 3.4), side = Math.max(X, Y), e = Math.min(n / 2 - side, -cut / Math.SQRT2 + .1); if (e < 0) continue;
    if (e < 1) { k.px(x, y, INK); continue; } if (e > 5) { /* the shadow of the rim, along the top and the left */ if (e < 6 && (y < c - 11 || x < c - 11)) k.px(x, y, INK); continue; } if (e > 4) { k.px(x, y, INK); continue; }
    const slope = (e - 2.5) / 1.7, corner = cut > -5.2 && Math.abs(X - Y) < 4, sx = corner ? .71 : X > Y ? 1 : 0, sy = corner ? .71 : X > Y ? 0 : 1, gx = Math.sign(x + .5 - c) * sx * -slope, gy = Math.sign(y + .5 - c) * sy * -slope, l = lit(gx * .92, gy * .92, Math.sqrt(Math.max(0, 1 - slope * slope * .85))); k.px(x, y, R[l > .92 ? 4 : l > .7 ? 3 : l > .4 ? 2 : l > .06 ? 1 : 0]);
  }
  // a rivet in each corner
  for (const [a, b] of [[4, 4], [n - 4, 4], [4, n - 4], [n - 4, n - 4]]) k.ball(R, a, b, 2.1);
  return k.img();
}
/** Wrath: the same iron and the same groove as the globe, filled with holy light by your blows. */
export function seal2(f: number): Img {
  const { n, w } = SEAL, k = new Work(n, n), c = n / 2, a0 = SEAL.in + .9, a1 = a0 + w, out = a1 + 4.2, C = ['#6d3f18', '#c98a2c', '#f3c955', '#fff6d8'], full = f >= SEAL.steps; k.n++;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x + .5 - c, Y = y + .5 - c, r = Math.hypot(X, Y); if (r > out + 1 || r < SEAL.in) continue; const nx = X / r, ny = Y / r; if (r > out || r < a0) { k.px(x, y, INK); continue; }
    if (r < a1) { const e = (r - a0) / w; let a = Math.atan2(-X, Y); if (a < 0) a += TAU; const u = a / TAU * SEAL.steps; k.px(x, y, u < f ? !full && u >= f - 1.5 ? C[3] : e < .3 ? C[full ? 2 : 1] : e < .7 ? C[full ? 3 : 2] : C[full ? 1 : 0] : e < .34 ? '#0a0910' : e > .7 && nx * LX + ny * LY < -.25 ? '#221f2b' : '#131119'); continue; }
    const u = (r - a1) / (out - a1) * 2 - 1, z = Math.sqrt(Math.max(0, 1 - u * u * .92)), l = lit(nx * u * .96, ny * u * .96, z); k.px(x, y, r < a1 + .7 ? INK : IRON[l > .93 ? 4 : l > .74 ? 3 : l > .42 ? 2 : l > .05 ? 1 : 0]);
  }
  for (const d of [45, 135, 225, 315]) { const a = d / 360 * TAU; k.ball(METAL.bronze, c + Math.cos(a) * (out - 1.7), c + Math.sin(a) * (out - 1.7), 2.5); }
  return k.img();
}
export const GLOBE: Record<string, () => Img> = { globe_hollow: hollow, globe_shine: shine, globe_hold: hold, globe_claws: claws, globe_risen: () => souls(SOUL.n, true), ...Object.fromEntries(Object.keys(BLOOD).map(m => ['globe_' + m, () => filled(m)])), ...Object.fromEntries([...Array(SOUL.n).keys()].map(f => [`globe_soul_${f + 1}`, () => souls(f + 1)])), ...Object.fromEntries(Object.keys(WORN).map(m => ['niche_' + m, () => niche(m)])), ...Object.fromEntries([...Array(SEAL.steps + 1).keys()].map(f => [`grace_${f}`, () => seal2(f)])) };
