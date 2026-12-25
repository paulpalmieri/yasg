// Slice 1 cast. `src` lists the files a character depends on, so the baker only redraws what changed.
import type { Char } from '../registry.ts'; import { S as SA, priest, priestAnims, brute, bruteAnims, abbot, abbotAnims, flungBell, ringerAnims } from './foes.ts';
import { heroAnims } from './hero.ts'; import { heroBuild, heroStyle } from './penitent.ts'; import { skelAnims, archerAnims, archerBuild, wraithAnims, wraithBuild } from './bones.ts'; import { skeletonBuild, skeletonStyle } from './skeleton.ts';
const S = 'tools/bake/', st = S + 'styleA.ts';
import { mourners } from './mourners.ts'; import { items } from './items.ts'; import { bits } from './bits.ts'; import { scenery } from './scenery.ts'; import { places } from './places.ts'; import { miracles } from './miracles.ts'; import { engines } from './engines.ts'; import { haunts } from './haunts.ts'; import { souls } from './soul.ts'; import { tithes } from './tithe.ts'; import { tomes } from './tome.ts'; import { hearse } from './hearse.ts'; import { tolls } from './tolls.ts';
export const slice: Record<string, Char & { src: string[] }> = {
  S_blade: { style: heroStyle, build: heroBuild, anims: heroAnims, size: 144, src: [st, S + 'slice/hero.ts', S + 'slice/penitent.ts'] },
  S_skel: { style: skeletonStyle, build: skeletonBuild, anims: skelAnims, src: [st, S + 'slice/bones.ts', S + 'slice/skeleton.ts'] },
  S_archer: { style: SA, build: archerBuild, anims: archerAnims, src: [st, S + 'slice/bones.ts'] },
  S_priest: { style: SA, build: priest, anims: priestAnims, src: [st, S + 'slice/foes.ts', S + 'slice/bones.ts'] },
  S_brute: { style: SA, build: brute, anims: bruteAnims, size: 230, src: [st, S + 'slice/foes.ts', S + 'slice/bones.ts'] },
  S_boss: { style: SA, build: p => abbot(p, 0), anims: abbotAnims, size: 264, src: [st, S + 'slice/foes.ts'] },
  S_ringer: { style: SA, build: p => abbot(p, 0), anims: ringerAnims, size: 264, dirs: 24, src: [st, S + 'slice/foes.ts'] },
  S_unrung: { style: SA, build: p => abbot(p, 0), anims: { die: { ...abbotAnims.die, pose: t => { const p = abbotAnims.die.pose(t); p.x.far = 1; return p; } } }, size: 264, src: [st, S + 'slice/foes.ts'] },
  S_bigbell: { style: SA, build: p => flungBell(p.k), anims: { fly: { n: 1, fps: 1, pose: () => ({ k: 0 }) }, down: { n: 1, fps: 1, pose: () => ({ k: 1 }) } }, size: 110, dirs: 24, src: [st, S + 'slice/foes.ts'] },
  S_wraith: { style: SA, build: wraithBuild, anims: wraithAnims, src: [st, S + 'slice/bones.ts'] },
};
Object.assign(slice, items, bits, scenery, places, mourners, miracles, engines, haunts, souls, tithes, tomes, hearse, tolls);
