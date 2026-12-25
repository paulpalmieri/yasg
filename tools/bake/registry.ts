import type { Style } from './raster.ts';
import type { Model } from './mesh.ts';
import { styleA, heroA, heroAAnims, skeletonA, skeletonAAnims, wraithA, wraithAAnims } from './styleA.ts';
import { styleB, heroB, heroBAnims, houndB, houndBAnims, lampB, lampBAnims } from './styleB.ts';
import { styleC, heroC, heroCAnims, jackC, jackCAnims, shroomC, shroomCAnims } from './styleC.ts';
import * as PR from './props.ts';
export interface Anim { n: number; fps: number; pose: (t: number) => any }
export interface Char { style: Style; /** `yaw` is the way it will be seen from. */ build: (p: any, yaw?: number) => Model; src?: string[]; anims: Record<string, Anim>; size?: number; dirs?: number }
export const chars: Record<string, Char> = {
  A_hero: { style: styleA, build: heroA, anims: heroAAnims },
  A_skel: { style: styleA, build: skeletonA, anims: skeletonAAnims },
  A_wraith: { style: styleA, build: wraithA, anims: wraithAAnims },
  B_hero: { style: styleB, build: heroB, anims: heroBAnims },
  B_hound: { style: styleB, build: houndB, anims: houndBAnims },
  B_lamp: { style: styleB, build: lampB, anims: lampBAnims },
  C_hero: { style: styleC, build: heroC, anims: heroCAnims },
  C_jack: { style: styleC, build: jackC, anims: jackCAnims },
  C_shroom: { style: styleC, build: shroomC, anims: shroomCAnims },
};

const still = (style: Style, build: () => Model, size = 128): Char => ({ style, build, size, dirs: 1, anims: { idle: { n: 1, fps: 1, pose: t => ({ t }) } } });
Object.assign(chars, {
  A_tomb1: still(styleA, PR.tomb({ w: 7, h: 17, pt: 1, tilt: .1, yaw: .25, moss: 'moss', seed: 3, cross: true })),
  A_tomb2: still(styleA, PR.tomb({ w: 6, h: 12, pt: .6, tilt: -.16, yaw: -.3, moss: 'moss', seed: 8 })),
  A_cross: still(styleA, PR.graveCross({ h: 27, tilt: -.09, yaw: .3, mat: 'stone', ring: true })),
  A_tree: still(styleA, PR.tree({ seed: 21, h: 34, r: 6, mat: 'bark', depth: 3, spread: .95 }), 200),
  A_pillar: still(styleA, PR.pillar({ h: 44, r: 8, moss: 'moss', seed: 2 }), 160),
  A_brazier: still(styleA, PR.brazier),
  B_tomb1: still(styleB, PR.graveCross({ h: 25, tilt: .14, yaw: .2, mat: 'stone' })),
  B_tomb2: still(styleB, PR.graveCross({ h: 18, tilt: -.2, yaw: -.35, mat: 'stone' })),
  B_cross: still(styleB, PR.tomb({ w: 6, h: 13, pt: 1, tilt: -.12, yaw: .2, seed: 5, cross: true })),
  B_tree: still(styleB, PR.tree({ seed: 5, h: 38, r: 5.5, mat: 'bark', depth: 3, spread: 1.1, droop: .6 }), 200),
  B_pillar: still(styleB, PR.fence({ mat: 'coat2', n: 7 })),
  B_brazier: still(styleB, PR.lampPost({ h: 42, lean: .07, mat: 'iron', arm: 9 }), 150),
  B_thorns: { style: styleB, build: PR.thorns, dirs: 1, anims: { idle: { n: 9, fps: 16, pose: t => ({ t: t + .04 }) } } },
  C_tomb1: still(styleC, PR.bush({ seed: 3, r: 10, leaf: 'leaf', dot: 'cap' })),
  C_tomb2: still(styleC, PR.bush({ seed: 7, r: 7, leaf: 'leaf', dot: 'gold' })),
  C_cross: still(styleC, PR.tomb({ w: 6.5, h: 11, pt: 1, tilt: .1, yaw: .2, moss: 'leaf', seed: 4 })),
  C_tree: still(styleC, PR.cloudTree({ seed: 12, h: 24, R: 27, bark: 'bark', leaf: 'foliage', dot: 'cap' }), 200),
  C_pillar: still(styleC, PR.bigShroom({ h: 34, r: 19, seed: 4 }), 160),
  C_brazier: still(styleC, PR.lampPost({ h: 34, lean: -.05, mat: 'wood', arm: -8 }), 150),
} satisfies Record<string, Char>);
for (const [k, st] of [['A', styleA], ['B', styleB], ['C', styleC]] as const) for (const i of ['weapon', 'strike', 'heart', 'boot']) chars[`${k}_i_${i}`] = still({ ...st, pitch: 12 }, PR.icon(i, k), 64);
for (const [k, st] of [['A', styleA], ['B', styleB], ['C', styleC]] as const) chars[`${k}_gem`] = { style: st, build: PR.gem, size: 48, dirs: 1, anims: { idle: { n: 8, fps: 10, pose: t => ({ t }) } } };

import { slice } from './slice/index.ts';
Object.assign(chars, slice);
