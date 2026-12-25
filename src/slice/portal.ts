import { paintHorizon, paintIron, paintPortal } from '../../tools/bake/slice/portal.ts';
import type { View, Queue } from './view';

const gates = new WeakMap<View, number[]>();

/** One gate, two depths. The portcullis lifts behind the stonework and
 * the reflected sun creeps down the steps as its light reaches the yard. */
export function drawPortal(v: View, q: Queue, x: number, z: number, open: number) {
  const X = v.sx(x), Y = v.sy(z);
  if (X < -145 || X > v.R.W+145 || Y < -40 || Y > v.R.H+115) return;
  let frames = gates.get(v);
  if (!frames) {
    frames = [paintPortal, paintHorizon, paintIron].map(paint => v.knight.install(paint()));
    gates.set(v,frames);
  }
  const [stone, sky, bars] = frames;
  v.shad(stone,X,Y);
  v.mass(stone,X,Y);
  q.push([z-1, () => {
    const t = v.t, flicker = v.R.rig.flicker;
    const light = .81 + .22*open + .035*Math.sin(t*2.7)*flicker;
    v.spr(sky,X,Y,0,Y,1,0, light,light,light,4);
    // Cut off the teeth once they pass the keystone.
    const f = v.a.frames[bars], rise = Math.round(f[3]*open);
    if (rise < f[3]) v.R.push(X-f[4],Y-75,f[2],f[3]-rise, f[0],f[1]+rise,1,1,1,1,0,0,Y,4);
    v.spr(stone,X,Y,0,Y,1,0,1,1,1,4);

    // Interrupted reflections on the four lips. Keep them on the carved
    // stone, leaving the actual pool of light to the lantern pass.
    for (const [j,h] of [13,7,2,-4].entries()) {
      const level = Math.min(1, Math.max(0, .66+open*1.6-j*.45));
      if (!level) continue;
      const half = Math.round(14-j*2 + Math.sin(t*3+j)*2*flicker);
      v.rect(X-half,Y-h,2*half,1,'#ffb34e',.38*level);
      v.rect(X-3,Y-h,5,1,'#fff0ae',.52*level);
    }
    // Cinders peel off the inner jambs, spiral inwards and die in the arch.
    for (let j=0; j<18; j++) {
      const u = (t*(.36+.09*Math.sin(j*73)) + j*.618)%1;
      const dx = (j%2 ? -1 : 1)*(20 - 11*u + 3*Math.sin(j*40+u*8));
      const dy = 6 + u*(38 + 18*Math.cos(j*2.7));
      const a = Math.sin(Math.PI*u) * (.58+.42*open) * v.sparks;
      v.rect(X+dx,Y-dy,1,u<.28 ? 2 : 1,u<.3 ? '#fff0ae' : '#ffc35c',a);
    }
  }]);
}
