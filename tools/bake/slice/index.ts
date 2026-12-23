// Slice 1 cast. `src` lists the files a character depends on, so the baker only redraws what changed.
import type { Char } from '../registry.ts'; import { S as SA, priest, priestAnims, brute, bruteAnims, abbot, abbotAnims } from './foes.ts';
import { heroAnims, heroBuild, vigilStyle, ashStyle } from './hero.ts'; import { skelAnims, archerAnims, archerBuild, wraithAnims, wraithBuild } from './bones.ts'; import { skeletonA } from '../styleA.ts';
const S = 'tools/bake/', st = S + 'styleA.ts';
import { items } from './items.ts';
export const slice: Record<string, Char & { src: string[] }> = {
  S_blade: { style: SA, build: heroBuild(0), anims: heroAnims, size: 144, src: [st, S + 'slice/hero.ts'] },
  S_vigil: { style: vigilStyle, build: heroBuild(1), anims: heroAnims, size: 144, src: [st, S + 'slice/hero.ts'] },
  S_ash: { style: ashStyle, build: heroBuild(2), anims: heroAnims, size: 144, src: [st, S + 'slice/hero.ts'] },
  S_skel: { style: SA, build: p => skeletonA(p), anims: skelAnims, src: [st, S + 'slice/bones.ts'] },
  S_archer: { style: SA, build: archerBuild, anims: archerAnims, src: [st, S + 'slice/bones.ts'] },
  S_priest: { style: SA, build: priest, anims: priestAnims, src: [st, S + 'slice/foes.ts'] },
  S_brute: { style: SA, build: brute, anims: bruteAnims, size: 230, src: [st, S + 'slice/foes.ts'] },
  S_boss: { style: SA, build: p => abbot(p, 0), anims: abbotAnims, size: 264, src: [st, S + 'slice/foes.ts'] },
  S_boss1: { style: SA, build: p => abbot(p, 1), anims: abbotAnims, size: 264, src: [st, S + 'slice/foes.ts'] },
  S_boss2: { style: SA, build: p => abbot(p, 2), anims: abbotAnims, size: 264, src: [st, S + 'slice/foes.ts'] },
  S_wraith: { style: SA, build: wraithBuild, anims: wraithAnims, src: [st, S + 'slice/bones.ts'] },
};
Object.assign(slice, items);
