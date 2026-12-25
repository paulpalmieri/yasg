// Incremental bake: rebuilds only outputs older than their sources. Grounds run beside the sprite pool,
// worlds go through the pool one at a time so cores are never oversubscribed.
import fs from 'node:fs';
import { spawn } from 'node:child_process'; import { pack } from './pack.ts';
const D = 'tools/bake/', force = process.argv.includes('--force'); const mt = (f: string) => (fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0);
const shared = ['math', 'png', 'mesh', 'raster', 'rig', 'fx', 'main', 'props', 'registry'].map(f => D + f + '.ts'); const stale = (out: string[], src: string[]) => force || Math.min(...out.map(mt)) < Math.max(...src.map(mt));
const run = (a: string[]) => new Promise<void>((ok, no) => spawn('node', a, { stdio: 'inherit' }).on('exit', c => (c ? no(new Error(a.join(' '))) : ok())));
const worlds = ['A', 'B', 'C', 'S']; const g = worlds.filter(k => stale([`public/art/${k}_ground.png`, `public/art/${k}_ground_n.png`], [D + 'ground.ts', D + 'math.ts', D + 'png.ts'])), s = worlds.filter(k => stale([`public/art/${k}.png`, `public/art/${k}.json`], [...shared, `${D}style${k === 'S' ? 'A' : k}.ts`, ...(k === 'S' ? fs.readdirSync(D + 'slice').map(f => D + 'slice/' + f) : [])]));
await Promise.all([(async () => { for (const k of g) await run([D + 'ground.ts', k]); })(), s.length ? run([D + 'main.ts', ...s]) : null]); await pack(); const C = D + 'cards/', cards = stale(['a', 'b', 'c', 'd', 'e'].map(q => `public/art/deck_${q}.webp`), [...fs.readdirSync(C).filter(f => f.endsWith('.ts') && f !== 'look.ts').map(f => C + f), D + 'cel.ts', D + 'img.ts', 'src/slice/deckmap.ts']); if (cards) await run([C + 'main.ts']); console.log('baked cards:', cards ? 'yes' : 'no', '| grounds:', g.join('') || 'none', '| worlds:', s.join('') || 'none');
