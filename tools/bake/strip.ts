// One row per style of every prop and icon. usage: node tools/bake/strip.ts out zoom
import { Img } from './png.ts'; import { chars } from './registry.ts'; import { bakeAll } from './pool.ts';
const zoom = +process.argv[3]; const BG: Record<string, string> = { A: '#2f323a', B: '#4a4a66', C: '#2c6a5e' };
const names = ['tomb1', 'tomb2', 'cross', 'pillar', 'brazier', 'tree', 'i_weapon', 'i_strike', 'i_heart', 'i_boot']; const wid = [40, 40, 40, 72, 48, 120, 30, 30, 30, 30], H = 112, W = wid.reduce((a, b) => a + b); const im = new Img(W * zoom, H * 3 * zoom); void chars;
const b = await bakeAll(['A', 'B', 'C'].flatMap(k => names.map(n => ({ char: k + '_' + n, anim: 'idle', frame: 0, dir: 0 })))); let q = 0;
['A', 'B', 'C'].forEach((k, j) => { const bg = new Img(W * zoom, H * zoom).fill(BG[k]); im.blit(bg, 0, j * H * zoom); let x = 0; names.forEach((_, i) => { const s = b[q++], X = (x + wid[i] / 2 | 0) * zoom, Y = ((j + 1) * H - 14) * zoom; for (let c = 0; c < s.sh.d.length; c += 4) if (s.sh.d[c + 3]) s.sh.d.set([22, 22, 30, 255], c); if (i < 6) im.blit(s.sh, X - s.sx * zoom, Y - s.sy * zoom, zoom); im.blit(s.col, X - s.ox * zoom, Y - s.oy * zoom, zoom); x += wid[i]; }); });
im.save('.preview/' + process.argv[2]);
