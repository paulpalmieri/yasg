import { drawFire } from './flames.ts';
import { bivouac } from '../../tools/bake/slice/bivouac.ts';
import type { View, Queue } from './view';

const pictures = new WeakMap<View,number[]>();

// The same sheet and depth queue as the knight. Paint only once, including
// the footprints that fall under the cloth and in between the stones.
function paint(v: View) {
  return [bivouac.shelter, bivouac.hearth, bivouac.seat, bivouac.kindling].map(build => {
    const { col, nrm, ox, oy, sh, sx, sy } = build();
    return v.knight.install({ w: col.w, h: col.h, col: col.d, nrm: nrm.d, ox, oy,
      sw: sh.w, sh: sh.h, shade: sh.d, sx, sy, hx: 0, hy: 0 });
  });
}

export function drawBivouac(v: View, q: Queue, tentX: number, tentZ: number, fireX: number, fireZ: number) {
  let ids = pictures.get(v);
  if (!ids) { ids = paint(v); pictures.set(v, ids); }
  const [tent, ring, seat, wood] = ids;
  const place = (i: number, X: number, z: number) => {
    const x = v.sx(X), y = v.sy(z);
    if (x < -88 || x > v.R.W+88 || y < -36 || y > v.R.H+76) return;
    v.shad(i,x,y);
    v.mass(i,x,y);
    q.push([z, () => {
      const hidden = i===tent && v.covers(x, y, 56, 46);
      v.spr(i,x,y,0,y,hidden ? .42 : 1,0,1,1,1,hidden ? 0 : 4);
      if (i===ring) drawFire(v,true,X,z);
    }]);
  };
  place(tent,tentX,tentZ);
  place(ring,fireX,fireZ);
  place(seat,fireX-33,fireZ+20);
  place(wood,fireX-28,fireZ-19);
}
