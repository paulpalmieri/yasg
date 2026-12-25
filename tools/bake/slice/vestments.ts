// The church's processional colours and its register. Paint at the native
// pixel scale, with a normal for each fold and very little self illumination.
import { Img } from '../img.ts';
import { hash2 } from '../math.ts';
import type { Painted } from './knight.ts';

function picture(w: number, h: number, ox: number, oy: number) {
  const c = new Img(w,h), n = new Img(w,h);
  const dot = (x: number, y: number, colour: string, nx = 128, nz = 206, glow = 0) => {
    c.hex(x,y,colour);
    n.set(x,y,nx,nz,glow);
  };
  const art: Painted = {
    col: c.d, nrm: n.d, w, h, ox, oy, sx: 0, sy: 0, sw: 0, sh: 0,
    shade: new Uint8Array(0), hx: 0, hy: 0,
  };
  return { art, dot };
}

const iron = ['#100f19','#272332','#494457','#8c8893'];
const gold = ['#392222','#794330','#ad7139','#d9a64c','#ffda7e'];
const wool = ['#170f19','#2d1420','#4b1724','#6c1d28','#872833','#a33936'];

export function standard(side: number, phase: number) {
  const { art, dot } = picture(38,63,side < 0 ? 37 : 0,58);
  const px = (x: number) => side < 0 ? 37-x : x;
  // A wrought bracket fastened into the surviving stone pier.
  for (let x=0; x<32; x++) {
    dot(px(x),5,iron[0]); dot(px(x),4,iron[1]); dot(px(x),3,x%7 ? iron[3] : iron[2]);
    if (x<11) dot(px(x),14-x,iron[1]);
  }
  for (let y=-3; y<=3; ++y) for (let x=-3; x<=3; ++x) {
    const d = Math.abs(x)+Math.abs(y);
    if (d<=3) dot(px(32+x),4+y,gold[d===3 ? 0 : d===0 ? 4 : y<0 ? 3 : 1]);
  }
  for (let x=9; x<=27; x++) {
    const a = x-18, u = Math.abs(a);
    const hem = 41+u-Math.floor(hash2(x>>1,side,47)*5) - (x === (side<0 ? 13 : 24) ? 6 : 0);
    for (let j=0; j<hem; j++) {
      if (j<3 && !(u===0 || u===1 || u===7 || u===8)) continue;
      const t = j/49, wave = t*t*(Math.sin(phase-j*.13)+.6*Math.sin(phase*2-j*.08));
      const X = px(x) + Math.round(2.4*wave+1.5*t);
      const Y = 4+j+Math.round(.8*Math.cos(x*.41)*t);
      const fold = x*1.07 + wave*1.1 + .26*Math.sin(j*.14);
      const light = Math.cos(fold), age = hash2(x>>1,j>>2,side);
      const edge = u===9 || j===hem-1;
      const braid = u===7 || j===5 || j>29 && j===36+u;
      const blade = (u===0 && j>=12 && j<=30) || (j===18 && u<5) || (j===13 && u===1);
      const halo = Math.abs(Math.hypot(a,j-18)-5)<.55;
      const gilt = blade || (halo || braid) && age>.16;
      let colour = wool[Math.round(3+light+age*.9-.6*t)];
      if (gilt) colour = gold[light<-.3 ? 1 : blade ? 3 : 2];
      if (edge) colour = wool[j===hem-1 && u%4===0 ? 3 : 0];
      dot(X,Y,colour,128+Math.round(side*53*Math.sin(fold)),207,gilt ? 38 : 0);
    }
  }
  return art;
}

export function register() {
  const { art, dot } = picture(23,19,11,24);
  // A red leather binding, a dark gutter and two facing lists of names.
  for (let x=-11; x<=11; x++) {
    const a = Math.abs(x), curve = a>8 || a<2 ? 1 : 0;
    for (let y=0; y<15; ++y) {
      const ink = (x<0 ? [4,7,9,11] : [5,7,9])[a%4];
      const rule = y>=4 && y%2===0 && a>=2 && a<=8 && (y<10 || ink>5);
      const edge = a===11 || y===14;
      const c = edge ? wool[0] : y>12 || a>9 || !y ? wool[3] :
        a===0 ? '#3d2620' : a===1 || y>11 ? '#674639' :
        y===2 && a<8 ? '#742823' : rule ? '#654337' : a<4 ? '#876442' : '#aa885a';
      dot(x+11,y+curve,c,128-Math.round(Math.sin(x*.5)*29),y>12 ? 208 : 135);
    }
  }
  for (let y=10; y<19; ++y) dot(13+(y>14 ? 1 : 0),y,wool[4]);
  return art;
}
