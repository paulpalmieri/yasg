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

// A church bell rehung at ground level after the tower fell. The bronze
// shoulder, skirt and lip catch the cold sky along their left-hand edges.
export function belfry() {
  const { art, dot } = picture(78,82,39,75);
  const wood = ['#100f18','#211820','#39262a','#553533','#775041','#a77a57'];
  const bronze = ['#160f19','#362025','#583128','#784930','#a27040','#d49a55','#ffdc90'];
  const stone = ['#0e101c','#242432','#383642','#51505e','#717382'];
  const at = (x: number,y: number,c: string,nx=128,nz=203) => dot(39+x,75-y,c,nx,nz);
  for (const sign of [-1,1]) {
    const end = sign*24;
    for (let x=-13; x<=13; x++) for (let y=-4; y<=2; y++) {
      if (x*x + y*y*10 < 167) at(end+x,y,stone[0],128,128);
    }
    for (let y=0; y<61; y++) {
      const beam = end-sign*Math.floor(y/20);
      for (let u=-4; u<=4; u++) {
        const strap = y===11 || y===12 || y===46 || y===47;
        const split = hash2(u,y>>3,sign);
        const k = Math.abs(u)===4 ? 0 : u===-3 ? 5 : u>1 ? 1 : split<.16 ? 2 : 3;
        at(beam+u,y,strap ? iron[u===-2 ? 3 : y===12 || y===47 ? 2 : 0] : wood[k],128+u*19);
      }
      if (y>31 && y<55) for (let j=-2; j<3; j++) {
        at(beam-sign*(y-31)+j,y,wood[j===-2 ? 4 : j===2 ? 0 : 2]);
      }
    }
    for (let y=-1; y<=7; y++) for (let x=-8; x<=8; x++) {
      const r = Math.abs(x), d = y===4 || y===-1 || r===8 || r+y>13;
      at(end+x,y,stone[d ? 0 : y===7 || y===3 ? 4 : x>3 ? 1 : 2],128+6*x,y>=7?140:206);
    }
  }
  // The gable has missing shakes and a bent row of iron flashing.
  for (let x=-35; x<=35; x++) {
    const h = 70-Math.floor(Math.abs(x)*.37), chip = hash2(x>>2,13,51);
    if (Math.abs(x)<30) for (let y=49; y<h; y++)
      at(x,y,wood[y===49 ? 0 : y===50 ? 3 : y>54 ? 1 : 2]);
    for (let j=-3; j<6; j++) {
      if (j<0 && chip<.29) continue;
      at(x,h+j,stone[j===5 ? 4 : j===-3 || x%6===0 ? 0 : j===4 || j>0 && chip>.57 ? 3 : 1],128+Math.sign(x)*35,157);
    }
  }
  for (let y=13; y<52; y++) {
    at(0,y,iron[0]); at(-1,y,iron[2]);
    if (y<19 || y>44) for (let x=-3; x<=3; x++) at(x,y,bronze[Math.abs(x)===3 ? 0 : x===-1 ? 5 : 2]);
    const rope = 15+Math.round(Math.sin(y*.16));
    at(rope,y,wood[y%3===0 ? 3 : 5]); at(rope+1,y,wood[1]);
  }
  for (let i=0; i<=26; i++) {
    const r = i<4 ? 14 : i<8 ? 16-i : i<21 ? 9-Math.floor((i-8)/7) : 8-Math.floor((i-20)**2/7);
    for (let x=-r; x<=r; x++) {
      const t=x/r, y=18+i+Math.round(2*t*t), rim=i===3 || i===8 || i===20 || i===22;
      const k = Math.abs(x)===r || i===0 ? 0 : i===1 ? 1 : t<-.78 ? 3 : t<-.48 ? 5 : t<-.14 ? 4 : t<.24 ? 3 : t<.8 ? 1 : 3;
      const patina = hash2(x>>1,i>>2,31)<.18 && i>8 && i<20;
      const cross = x===-2 && i>10 && i<19 || Math.abs(x+2)<3 && i===16;
      at(x,y,patina && !cross ? '#48574e' : bronze[cross ? 1 : k && rim ? Math.min(k+2,6) : k],
        128+Math.round(t*91),rim ? 142 : 206);
    }
  }
  // Ivy has taken hold along the crooked end of the roof.
  for (const [x,h] of [[-33,8],[-29,19],[-26,14],[-22,7],[20,5],[21,8]]) {
    for (let j=0; j<h; j++) {
      const px=x+Math.round(1.6*Math.sin(j*.38)), py=73-Math.floor(Math.abs(x)*.37)-j;
      at(px,py,'#202628');
      if (j%3) continue;
      const d=j%2 ? 1 : -1;
      at(px+d,py,'#566444',112,156);
      at(px+2*d,py-1,'#344133'); at(px+d,py-1,'#293527');
    }
  }
  return art;
}
