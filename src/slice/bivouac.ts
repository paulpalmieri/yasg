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

function fire(v: View, x: number, y: number) {
  const { fireS, fireM, puff } = v.a.fx, t = v.t;
  // Smoke curls east. Each wisp has its own rise time, and fades before
  // the next is born. Leave the space immediately over the coals clear.
  for (let i=0; i<10; i++) {
    const age = (t*(.47+.06*Math.cos(6.7*i)) + i*.1)%1;
    const dx = Math.sin(i*28+age*7)*4 + age*(10+4*Math.sin(t-age*3));
    const a = .17*Math.sin(Math.PI*age)*v.dust;
    const f = puff.f[0][Math.floor(age*puff.n)];
    v.spr(f,x+Math.round(dx),y-16-Math.round(age*45),0,y,a,4,.63,.54,.49);
  }
  for (const [j, dx] of [-7,6,0].entries()) {
    const F = dx ? fireS : fireM;
    const index = Math.floor(t*F.fps + 3*j)%F.n;
    v.spr(F.f[j][index],x+dx,y-(dx ? 4 : 7),0,y,1,3,...v.mood.flame);
  }
  for (let i=0; i<9; i++) {
    const age = (t*(.55+.24*Math.cos(i*15)) + i*.38)%1;
    const dx = Math.sin(i*12)*9 + age*(8+5*Math.sin(i+age*8));
    const dy = 6+age*(36+14*Math.cos(i*7));
    const colour = age<.3 ? '#ffdd94' : age<.65 ? '#fc993c' : '#db5323';
    v.rect(x+dx,y-dy,1,age<.28 ? 2 : 1,colour,v.sparks*(1-age*age));
  }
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
      if (i===ring) fire(v,x,y);
    }]);
  };
  place(tent,tentX,tentZ);
  place(ring,fireX,fireZ);
  place(seat,fireX-33,fireZ+20);
  place(wood,fireX-28,fireZ-19);
}
