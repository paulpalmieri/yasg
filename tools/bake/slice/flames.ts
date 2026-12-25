// Fixed-palette fire at world pixel scale. A column of rising gas pinches
// and rolls over as it climbs. Each level sees an earlier moment at the
// root, so a hot knot travels up the tongue instead of stretching in place.
import { Img } from '../img.ts';
import { TAU } from '../math.ts';
import type { Painted } from './knight.ts';

export const FRAMES = 48, FPS = 16, ROWS = 4;
const palette = ['#b52e19','#ec4913','#ff7518','#ffab26','#ffdb5b','#fff5a2','#fffde0'];
const { sin, cos, abs, max, min, floor } = Math;

// Position on the logs, root width, height, lean, pulse count and offset.
// The two short flames in front burn in the narrow gaps between logs.
const logs = [
  [-8, 3.2, 15, -2, 7, .4], [6.8, 3.9, 20, 2, 5, 3.1],
  [-2.7, 5.2, 27, 4, 6, 2], [2, 3.8, 24, -4, 9, 4.7],
  [-5, 2, 10, 3, 8, .2], [5, 2, 9, -1, 7, 2.7],
];
const bowl = [
  [-4.3, 2.4, 13, -2, 8, 4.6], [3.3, 2.7, 15, 2, 5, .3],
  [-1, 3.7, 22, 1, 7, 1.8], [1.4, 2.1, 11, -1, 9, 3.8],
];

export function flames(hearth: boolean) {
  const w = hearth ? 32 : 22, h = hearth ? 40 : 34, cols = FRAMES / ROWS;
  const col = new Img(w*cols, h*ROWS), nrm = new Img(col.w,col.h);
  const energy = new Float32Array(FRAMES);
  const heat = new Float32Array(w*h);
  for (let frame=0; frame<FRAMES; frame++) {
    heat.fill(-1);
    const t = frame*TAU/FRAMES, x0 = (frame%cols)*w, bottom = (1+floor(frame/cols))*h-1;
    const wind = 1.6*sin(2*t)+.85*cos(3*t) + .4;
    for (const [root, width, tall, lean, pulses, phase] of hearth ? logs : bowl) {
      const foot = hearth ? 2 + floor(abs(root)*.38) : 1;
      for (let j=0; j<h-foot; j++) {
        const rise = j/tall;
        const a = pulses*t+phase-j*.35, b = 4*t-phase-j*.22;
        const u = rise / (1 + .11*sin(a) + .09*cos(b) + .043*sin(a+b));
        if (u>1) continue;
        // The narrow edge curls back against the draft as its tip breaks off.
        const drift = rise*(wind + lean + 2.4*sin(b) + 1.25*sin(a+.6));
        const cx = w/2 + root*(1-.38*rise) + drift + .42*cos(a+phase);
        const neck = .23*sin(a-.8) + .09*cos(a+b) + .08*sin(2*b);
        const taper = 1-u*u;
        const r = width*taper*(.73 + min(.31,j*.08) - u*.76 + neck*(.55+u));
        if (r<=0) continue;
        for (let x=max(0,Math.ceil(cx-r)); x<=min(w-1,cx+r); x++) {
          const d = abs(x-cx)/r;
          const i = x+(foot+j)*w;
          const core = (1-d*d*.87) * (1.14-u*.9+.10*sin(b+d)) - .14*u;
          const hot = max(0,core);
          heat[i] = max(heat[i],hot) + .12*max(0,min(heat[i],hot));
        }
      }
    }
    // A few detached tips. They thin as they are carried beyond the flame.
    for (let j=0; j<3; j++) {
      const f = (frame*3/FRAMES + j*.342)%1;
      const x = floor(w/2 + (j-1)*w*.22 + wind*f + 1.3*sin(6*t+j));
      const y = floor((.37+.57*f)*h);
      if (f<.83) for (let k=0; k<3-3*f; k++)
        heat[x+(y+k)*w] = max(heat[x+(y+k)*w], .55*(1-f));
    }
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const value = heat[y*w+x];
      if (value<0) continue;
      const k = min(6,floor(5.1*value));
      col.hex(x0+x,bottom-y,palette[k]);
      nrm.set(x0+x,bottom-y,128,172,255);
      energy[frame] += .2+value;
    }
  }
  // Diffuse spill on nearby stones tracks the size and heat of the flame,
  // with less contrast than the silhouette itself.
  const mean = energy.reduce((a,b) => a+b,0)/FRAMES;
  const light = energy.map((e,i) => {
    const soft = (2*e + energy[(i+FRAMES-1)%FRAMES] + energy[(i+1)%FRAMES])/4;
    return max(-.13,min(.13,.91*(soft/mean-1)));
  });
  const art: Painted = {
    col: col.d, nrm: nrm.d, w: col.w, h: col.h, ox: 0, oy: 0,
    sx: 0, sy: 0, sw: 0, sh: 0, shade: new Uint8Array(0), hx: 0, hy: 0,
  };
  return { w, h, cols, art, light };
}
