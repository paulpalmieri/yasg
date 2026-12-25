// The east gate. The arch is a model in the same light as the church.
// Beyond it the horizon is in miniature, looking straight out of the picture.
import { frame, noise, rot, TAU, type V3 } from '../math.ts';
import { Model } from '../mesh.ts';
import { render, type Style } from '../raster.ts';
import { styleA } from '../styleA.ts';
import { Img } from '../img.ts';
import type { Painted } from './knight.ts';

const stone: Style = { ...styleA, mats: { ...styleA.mats,
  ashlar: { ramp: ['#12121a', '#24252f', '#3a3d49', '#565a65', '#7b7f86', '#a9aaa4'], edge: 1, bias: -.02 },
  gilt: { ramp: ['#1c1413', '#37251a', '#5a3f22', '#836131', '#a98849', '#eabd4f'], edge: 1, glow: .23 },
  foil: { ramp: ['#701821', '#b2391a', '#f0762a', '#ffc35c', '#fff3c4'], glow: .86, bias: .14 },
} };

function arch() {
  const m = new Model();
  const worn = (w: number, h: number, seed: number) => (u: number, v: number) => {
    const n = noise(u*w*.24 + seed, v*h*.26, seed);
    if (n > .77) return { mat: 'moss', tone: -.1 };
    return { tone: (n - .5) * .32 + (v > .94 ? .1 : 0) };
  };
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    m.box('ashlar', frame([x,y,z]), [w,h,d], { frag: worn(w*2,h*2,x+y) });
  const shaft = (mat: string, x: number, z: number, rings: number[][]) =>
    m.loft(mat, frame([x,0,z]), rings.map(([y,r]) => ({ y, rx: r, rz: r })), { seg: 10, flat: true });
  for (const [j,w,z,d] of [[0,52,5,14],[1,49,3,12],[2,46,1,10]]) slab(0,1.5+3*j,z,w,1.5,d);
  for (const s of [-1,1]) {
    const a = 34*s;
    // The jambs are bundles of rods with separate feet and a common capital.
    slab(a,11,0,11,2,10);
    slab(a,14,0,10,1,9);
    slab(a,37,-3,8,22,6);
    for (const [u,z,r] of [[27,4,3.2],[32,6,3.4],[37,4,3]]) {
      shaft('ashlar',s*u,z,[[15,r+1],[18,r+.7],[20,r],[48,r],[51,r+1],[54,r+1]]);
      shaft('gilt',s*u,z,[[19,r+.7],[20.6,r+.6]]);
    }
    slab(a,55,1,11,2,10);
    m.box('gilt', frame([a,58,1]), [11,1,9.5]);
    slab(a,60,1,12,1.5,11);
    // Outer pinnacles, one still tipped in gold. Narrow lancet cut in the face.
    const X = s*42;
    slab(X,39,-4,4,23,6);
    slab(X,67,-3,4,6,4);
    slab(X,75,-3,5,2,5);
    shaft('ashlar',X,-3,[[77,5.5],[81,4],[s<0?98:89,s<0 ? .8 : 2.4]]);
    if (s<0) shaft('gilt',X,-3,[[94,1.5],[98,1.2],[100,2],[105,.2]]);
    m.plate('void', frame([X,63,1.1]), [[-1.6,0],[-1.6,6],[0,9],[1.6,6],[1.6,0]], .4);
    m.mark([X,66,2], '#f0762a', 1, [[0,0],[0,-1],[0,-2]]);
    // Three courses of pointed ribs. The lit fillet turns into a vertical
    // stripe down the inner edge. The outer stones carry scars at each joint.
    for (const [dr,z,r,mat] of [[0,4,4,'ashlar'],[-5,7,2.1,'gilt'],[5,3,3,'ashlar'],[-7,6,1,'foil']] as const) {
      const arc: V3[] = [];
      const R = 63 + dr, angle = Math.acos(32/R);
      for (let j=0; j<=16; j++) {
        const t = angle*j/16;
        arc.push([s*(Math.cos(t)*R-32),62 + Math.sin(t)*R,z]);
      }
      m.tube(mat, arc, () => r, { seg: 10, frag: (u,v) => {
        const chisel = v*8%1;
        return { tone: chisel < .18 ? -.63 : chisel < .30 ? .18 : (noise(u*8,v*23,dr+8) - .5)*.24 };
      } });
      if (mat === 'foil') m.box(mat, frame([24*s,35,6]), [.8,27,1]);
    }
    // Finials on each raking edge. A broken one on the left.
    for (const [x,y,r] of [[23,105,4.6],[13,114,s<0?1.8:3.6]]) {
      shaft('gilt',s*x,3,[[y-3,1.3],[y+r,2],[y+r+3,.9],[y+r*2+4,.3]]);
    }
    // Brass studs and old red cloth under the capital.
    m.box('gilt', frame([a,51,11]), [5,.86,1]);
    m.plate('cape', frame([a,50,11]), [[-4,0],[4,0],[4,s<0?-23:-16],[2,-20],[0,s<0?-28:-23],[-4,s<0?-24:-20]], .5);
    m.box('gilt', frame([a,41,12]), [.8,6,.45]);
    m.box('gilt', frame([a,43,12]), [2.8,.85,.45]);
    for (const u of [-3,3]) m.mark([a+u,51,12], '#eabd4f', .38);
  }
  // The key carries the same ring and four rays as the eclipsed sun beyond.
  m.plate('ashlar', frame([0,117,6]), [[-6,9],[6,9],[4,-5],[0,-13],[-4,-5]], 3);
  const c = 126;
  m.tube('gilt', Array.from({length:25}, (_,j):V3 => [10*Math.cos(j*TAU/24),c+11*Math.sin(j*TAU/24),8]), () => 1.4);
  for (let i=0; i<4; i++) {
    m.plate('gold', rot(frame([0,c,10]),0,0,i*TAU/4), [[-2.2,0],[0,i%2?14:19],[2.2,0]], 1.4, {ridge:true});
  }
  m.ball('gilt', frame([0,c,11]), [5,6,2]);
  m.ball('foil', frame([0,c,13]), [2.8,4,1.5]);
  m.mark([0,c,15], '#fff0ae', 1, [[0,0],[0,1],[-1,0]]);
  return render(m,0,stone,160,.75);
}

export function paintPortal(): Painted {
  const b = arch();
  // Light from the stairway reaches the sill. The bottom faces of the steps stay cool.
  for (let h=14; h>-9; h--) for (let x=-22; x<22; x++) {
    const i = ((b.oy-h)*b.col.w+b.ox+x)*4;
    if (!b.col.d[i+3] || b.nrm.d[i+1]>178) continue;
    const a = Math.round((1-Math.abs(x+.5)/22)*(.28+.62*(h+9)/23)*5)/5;
    b.col.d[i] += (205-b.col.d[i])*a;
    b.col.d[i+1] += (76-b.col.d[i+1])*a;
    b.col.d[i+2] += (33-b.col.d[i+2])*a;
  }
  return { w:b.col.w, h:b.col.h, ox:b.ox, oy:b.oy, col:b.col.d, nrm:b.nrm.d,
    sw:b.sh.w, sh:b.sh.h, sx:b.sx, sy:b.sy, shade:b.sh.d, hx:0, hy:0 };
}

// The sky and the teeth of the portcullis are separate from the masonry.
// Both fit behind the ribs. Their edges disappear into the stone.
function insert(w: number, h: number, ox: number, oy: number, paint: (pixel: (x:number,y:number,c:number,lit?:number)=>void) => void): Painted {
  const col = new Img(w,h), nrm = new Img(w,h);
  paint((x,y,c,lit=1) => {
    col.set(ox+x, oy-y, c>>16, c>>8, c);
    nrm.set(ox+x, oy-y, 128,250, Math.round(255*lit));
  });
  return { w,h,ox,oy,col:col.d,nrm:nrm.d, sw:0,sh:0,sx:0,sy:0,shade:new Uint8Array(0),hx:0,hy:0 };
}

export function paintHorizon() {
  const dusk = [0x2a1325,0x46152b,0x6a1725,0x982324,0xb73320,0xd54d21,0xf0762a,0xffa53e,0xffcd6b,0xffefb6,0xfffde2];
  return insert(46,66,23,78, dot => {
    // At this distance the cloud banks are long strokes, torn open by the sun.
    for (let x=-23; x<23; x++) for (let y=13; y<=78; y++) {
      const dx=x+.5, dy=y-49, r=Math.hypot(dx,dy);
      let k = Math.floor(8.7-(y-30)*.16-Math.abs(dx)*.062);
      const n = noise(dx*.1, y*.51, 15);
      if (n<.2) k-=2;
      if (n>.81) k++;
      const rim = r<9.5 ? 2 : r<13 ? 1 : 0;
      const ray = Math.min(Math.abs(dx),Math.abs(dy)) < .88 && r<16;
      const colour = r<6.4 ? (r>5.3 ? dusk[2] : 0x210f23) :
        r<7.7 ? dusk[10] : r<8.7 ? dusk[8] : dusk[Math.max(0, Math.min(9, k+rim+(ray?2:0)))];
      dot(x,y,colour);
    }
    const ink=0x1b1120;
    for (const [x,y,w,c] of [[-21,54,10,5],[-15,53,11,6],[-10,52,5,7],[6,44,10,6],
      [10,45,11,5],[-12,39,12,8],[5,60,8,4],[-14,61,6,3],[2,57,4,8]]) {
      for(let j=0;j<w;j++) dot(x+j,y,dusk[c]);
    }
    // Successive bell towers disappear into the ash. The road climbs between them.
    for (const [x,h,w,c] of [[-7,37,2,4],[7,38,1,4],[2,34,1,5],[-12,44,2,2],[13,40,2,2],
      [-18,49,3,1],[9,36,2,2],[18,46,3,1],[-22,39,3,0],[22,42,3,0]]) {
      const e = h-3*w;
      for (let y=18;y<h;y++) {
        const a = y<e ? w : y===e ? w+1 : Math.floor((h-y)/3);
        for(let i=-a;i<=a;i++) dot(x+i,y, y===e || a===w&&i===-w*Math.sign(x) ? dusk[c+1] : dusk[c]);
      }
      if(w>1) { dot(x,e-2,dusk[7]); dot(x,e-3,dusk[6]); }
    }
    for (let x=-23; x<23; x++) for (let y=13;y<=34;y++) {
      const k = Math.abs(x+.5), depth = 32-y;
      if (depth < 1 && k<7) { dot(x,y,dusk[10-Math.round(k*.21)]); continue; }
      if (k>depth+2) {
        const bank = 24 + Math.round(.4*k + 5*noise(x*.22,0,3));
        if (y<bank) dot(x,y,y===bank-1 ? dusk[2] : k<depth+4 ? dusk[0] : ink);
      } else {
        const face = [14,18,19,23,26,28,30].includes(y), edge = k>depth+.5;
        const t = Math.floor(8.5-depth*.28-k*.095);
        dot(x,y,dusk[edge ? 5 : face ? Math.max(0,t-3) : t]);
      }
    }
  });
}

export function paintIron() {
  return insert(46,26,23,25, dot => {
    const ink=0x100c16;
    for (const x of [-18,-11,-4,3,10,17]) {
      const tip = Math.abs(x+.5)<5 ? 8 : Math.abs(x+.5)<14 ? 4 : 0;
      for (let j=tip;j<26;j++) {
        const d = j-tip;
        if (d>=2 && d<=5) { dot(x-1,j,ink); dot(x+2,j,ink); }
        dot(x,j,ink);
        dot(x+1,j,d===6 ? 0xb37c3a : 0x422330,.5);
      }
    }
    for (let x=-23; x<23; x++) {
      dot(x,17,ink); dot(x,18,0x30222b,.42); dot(x,19,ink);
    }
  });
}
