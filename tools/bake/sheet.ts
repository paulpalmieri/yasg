// Preview contact sheets. usage: node tools/bake/sheet.ts out.png zoom cell "char:anim:dirs:frames" ...
import fs from 'node:fs';
import { Img } from './png.ts';
import { chars } from './registry.ts';
import { bakeAll, type Job } from './pool.ts';
const [out, z, c, ...rows] = process.argv.slice(2); const zoom = +z, cell = +c; const t0 = performance.now();
const R = rows.map(r => { const [ch, an, ds, fs] = r.split(':'); const n = chars[ch].anims[an].n; const dirs = (ds || '01234567').split('').map(Number), frames = fs ? fs.split(',').map(Number) : [...Array(n).keys()]; return dirs.flatMap(dir => frames.map((frame): Job => ({ char: ch, anim: an, frame, dir }))); });
const baked = await bakeAll(R.flat()); const cols = Math.max(...R.map(r => r.length)); const im = new Img(cols * cell * zoom, R.length * cell * zoom).fill(process.env.BG ?? '#2f323a'); let q = 0;
R.forEach((r, j) => r.forEach((_, k) => { const b = baked[q++]; const X = (k * cell + (cell >> 1)) * zoom, Y = (j * cell + Math.round(cell * .8)) * zoom; for (let i = 0; i < b.sh.d.length; i += 4) if (b.sh.d[i + 3]) b.sh.d.set([22, 22, 30, 255], i); im.blit(b.sh, X - b.sx * zoom, Y - b.sy * zoom, zoom); im.blit(b.col, X - b.ox * zoom, Y - b.oy * zoom, zoom); }));
fs.mkdirSync('.preview', { recursive: true }); im.save('.preview/' + out); console.log(out, im.w + 'x' + im.h, baked.length + ' frames', Math.round(performance.now() - t0) + 'ms');
