import { Worker } from 'node:worker_threads';
import os from 'node:os';
import { Img } from './png.ts';
import type { Baked } from './raster.ts';
export interface Job { char: string; anim: string; frame: number; dir: number }
/** Renders jobs across cores, leaving two free so the machine stays responsive. */
export function bakeAll(jobs: Job[]): Promise<Baked[]> {
  const out: Baked[] = new Array(jobs.length); let next = 0, done = 0; if (!jobs.length) return Promise.resolve(out);
  const n = Math.min(jobs.length, Math.max(1, os.cpus().length - 2)); const ws: Worker[] = []; const im = (s: any) => { const i = new Img(0, 0); i.w = s.w; i.h = s.h; i.d = s.d; return i; };
  return new Promise((res, rej) => {
    const feed = (w: Worker) => { if (next < jobs.length) w.postMessage({ id: next, ...jobs[next++] }); };
    for (let k = 0; k < n; k++) { const w = new Worker(new URL('./worker.ts', import.meta.url)); ws.push(w); w.on('error', e => { ws.forEach(x => x.terminate()); rej(e); }); w.on('message', ({ id, b }) => { out[id] = { ...b, col: im(b.col), nrm: im(b.nrm), sh: im(b.sh) }; if (++done === jobs.length) { ws.forEach(x => x.terminate()); res(out); } else feed(w); }); feed(w); }
  });
}
