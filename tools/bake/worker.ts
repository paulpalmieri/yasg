import { parentPort } from 'node:worker_threads';
import { chars } from './registry.ts';
import { render } from './raster.ts';
parentPort!.on('message', (j: { id: number; char: string; anim: string; frame: number; dir: number }) => {
  const c = chars[j.char], a = c.anims[j.anim]; const b = render(c.build(a.pose(j.frame / a.n), j.dir * Math.PI * 2 / Math.max(c.dirs ?? 8, 1)), j.dir * Math.PI * 2 / Math.max(c.dirs ?? 8, 1), c.style, c.size ?? 128);
  parentPort!.postMessage({ id: j.id, b });
});
