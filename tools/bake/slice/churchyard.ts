// The same ashlar, brass, moss and cloth as the courtyard. Keep the colour
// and the surface tilt together so lantern light follows individual chips.
import { BRASS, FORESHORTEN, groundPaint, STONE, WOOL } from './courtyard.ts';
import { hash2, TAU } from '../math.ts';

export interface Patch { x: number; y: number; w: number; h: number }
type Brush = ReturnType<typeof groundPaint>;
const leaves = (p: Brush, x: number, y: number, w: number, h: number, count: number) => {
  for (let i = 0; i < count; ++i) {
    const X = x + p.n(w) - p.n(w), Y = y + p.n(h) - p.n(h), k = p.n(2);
    p.dot(X, Y+1, STONE[0]); p.dot(X, Y, BRASS[1], 106, 153);
    p.dot(X+1, Y-k, BRASS[1+p.n(2)], 90, 150);
    p.dot(X+2, Y-k, BRASS[1], 130, 168);
  }
};
const verge = (p: Brush, x: number, y: number, w: number, count: number) => {
  for (let i = 0; i < count; i++) p.tuft(x + p.n(w) - p.n(w), y + p.n(9) - 4, 2+p.n(6));
};

// Stone stripped from the centre of an old rose window pattern. Several
// voussoirs and part of the bronze star survive. Leave room for the knight.
function rose(p: Brush) {
  for (let y = -40; y <= 40; ++y) for (let x = -64; x <= 64; ++x) {
    const z = y / FORESHORTEN, r = Math.hypot(x, z), phase = Math.atan2(z,x) / TAU + 1;
    const ring = r > 46 ? 2 : r > 29 ? 1 : 0;
    const a = (phase + ring * .047) * [8,16,24][ring], j = Math.floor(a);
    const seam = Math.min(a%1, 1-a%1)*14, broken = hash2(j, ring, 95), flake = hash2(x>>2,y>>2,16);
    const radius = 61 - Math.max(0,.52-broken)*30 - (flake < .22 ? 2 : 0);
    if (r > radius || ring === 2 && broken < .18 || r < 8) continue;
    const edge = Math.min(seam, Math.abs(r-46), Math.abs(r-29), radius-r);
    const bevel = edge < 1.65 && flake > .16 && (x < 0 || y > 0);
    let col = STONE[edge < .8 ? 0 : bevel ? 4 : broken < .46 || flake < .11 ? 2 : 3];
    // Tapered bronze inlays. Missing lengths are dark sockets, never a glowing combat ring.
    const tip = Math.abs((phase*8+.5)%1-.5) * 2;
    if (edge > 1 && (Math.abs(r - (39 - 20*tip)) < 1.15 || Math.abs(r-42) < .75))
      col = broken > .2 && flake > .18 ? BRASS[r < 35 ? 1 : 2] : STONE[1];
    p.dot(x,y,col,bevel ? 128+x : 128,bevel ? 128+y*2 : 128);
  }
  p.scatter(0,0,66,42,49);
  verge(p,-44,23,11,7); verge(p,45,-19,8,4);
  p.flag(-13,45,10,5,2); p.flag(7,46,8,5); p.flag(23,-42,10,4,2);
}

// The cloth in the nave was once laid all the way down the aisle. The
// stone shows through worn folds and the fringe gives out near the steps.
function aisle(p: Brush) {
  for (const sign of [-1,1]) {
    for (let j = 0; j < 5; j++) {
      const x = sign*(69+p.n(6)), y = -26+j*16;
      if (j !== 2) p.flag(x,y,10+p.n(4),5+p.n(3),2+p.n(2));
      verge(p,x+sign*7,y+6,10,5);
    }
    p.scatter(sign*59,12,39,49,60);
    leaves(p,sign*42,41,38,19,25);
  }
  p.flag(-16,55,14,6,3); p.flag(12,56,12,5,2); p.flag(4,67,11,5);
  for (let x = -20; x <= 20; x++) {
    const hem = 49 - Math.round(8*hash2(x>>2,1,7)) - Math.max(0,8-Math.abs(x-6))*2;
    const end = hem + (x%3 ? p.n(5)+1 : 0);
    for (let y = -24; y <= end+1; y++) {
      const u = Math.abs(x), Y = y + Math.round(.045*x), grain = hash2(x>>2,y>>2,19);
      const fold = u + (grain < .12 ? 2 : 0), mark = Math.abs((y+64)%14-7);
      if (fold > 20 || y > 20 && u > 11 && grain < .055) continue;
      const thread = u === 17 || u === 14 || y === 34 || y === 36 || Math.abs(u+mark-6)<.5 && y<32;
      const c = y === end+1 || u === 20 ? WOOL[0] : y > hem ? BRASS[1] :
        thread ? BRASS[grain < .35 ? 1 : 2] : WOOL[u === 18 || grain < .2 ? 1 : grain > .83 ? 3 : 2];
      p.dot(x,Y,c,121+(x%4)*4,133);
    }
  }
}

function threshold(p: Brush, gate: boolean) {
  for (let j = -3; j <= 4; j++) {
    for (let i = -1; i <= 1; i++) {
      if (Math.abs(j) >= 3 && i && p.n(4) !== 0 || gate && j === -3 && i === 0) continue;
      const x = i*24 + (j%2 ? -4 : 3);
      p.flag(x,12*j,12-p.n(Math.abs(j)>2 ? 5 : 2),6,2+p.n(2),j < 0 && !gate ? 3 : 1);
    }
  }
  p.scatter(0,0,53,43,38);
  for (const side of [-1,1]) {
    verge(p,side*39,20,10,7);
    verge(p,side*40,-18,14,6);
    if (!gate) leaves(p,side*34,26,24,16,23);
  }
  if (!gate) {
    p.flag(4,60,10,5,2); p.flag(-18,65,8,4);
    // Two rusted strips from the doors, flush with the top step.
    for (const x of [-21,18]) for (let y=-17; y<=8; y++) {
      if (y === -7 || y === 6) continue;
      p.dot(x,y,BRASS[0]); p.dot(x+1,y,BRASS[y%9 ? 1 : 2]);
    }
  }
}

const studies = {
  rose, aisle,
  crypt: (p: Brush) => threshold(p,false),
  crossing: (p: Brush) => threshold(p,true),
  altar: (p: Brush) => {
    p.roundel(0,0); p.scatter(0,0,48,31,34); verge(p,-34,-10,8,5);
    p.flag(7,33,12,5,2); p.flag(-16,31,10,5,3);
  },
  oak: (p: Brush) => {
    p.scatter(0,4,84,38,50);
    for (const m of [-1,1]) {
      leaves(p,46*m,12,56,31,96);
      verge(p,32*m,15,20,11);
      verge(p,66*m,-8,17,7);
    }
  },
  saint: (p: Brush) => {
    for (const m of [-1,1]) {
      p.scatter(m*63,17,45,36,51); verge(p,m*69,32,14,10);
      p.flag(82*m,3,11,6,2); p.flag(67*m,40,9,5);
    }
    p.flag(-12,48,13,6); p.flag(15,51,10,5,2);
    p.scatter(0,0,103,54,49);
  },
  tree: (p: Brush) => {
    const side = p.n(2) ? 1 : -1;
    leaves(p,side*14,4,35,19,56);
    leaves(p,-side*20,13,18,11,18);
    verge(p,side*12,6,15,8); verge(p,-15,-6,9,4);
    p.scatter(0,0,33,15,10);
  },
  tomb: (p: Brush) => {
    const side = p.n(2) ? -1 : 1;
    p.flag(p.n(5)-2,1,11+p.n(4),5,2);
    p.scatter(0,1,20,11,14);
    verge(p,side*11,2,7,5); verge(p,-side*14,-2,7,4);
    if (p.n(2)) leaves(p,2,10,14,8,14);
  },
  pillar: (p: Brush) => {
    p.flag(-8,1,10,9,2,2); p.flag(10,-2,8,8,3,2);
    if (p.n(3)) p.flag(15-p.n(20),12,8,4,2);
    p.scatter(0,2,28,16,23);
    verge(p,12-p.n(26),-6,13,5);
  },
  embers: (p: Brush) => {
    for (let y = -9; y <= 9; y++) for (let x = -16; x <= 16; x++) {
      const r = Math.hypot(x,y/FORESHORTEN), a = (Math.atan2(y,x)/TAU+1)*9;
      if (r >= 12 + hash2(a|0,0,p.ox)*4 - p.n(3)) continue;
      p.dot(x,y,STONE[r < 9 || a%1 < .14 ? 0 : r < 11 ? 2 : 1+p.n(2)],128+x*3,128+6*y);
    }
    p.scatter(0,0,16,9,13);
    for (let j=0; j<14; ++j) p.dot(p.n(22)-11,p.n(10)-5,BRASS[p.n(2)]);
  },
  shards: (p: Brush) => { p.scatter(0,0,19,11,14); verge(p,6-p.n(18),0,8,3); },
  track: (p: Brush) => {
    p.flag(p.n(10)-5,0,9+p.n(6),5,2+p.n(2));
    p.flag(p.n(12)-6,13,8+p.n(6),4,2);
    p.scatter(0,5,22,17,11);
    verge(p,p.n(2) ? 16 : -16,6,7,3);
  },
};
export type Mark = keyof typeof studies;
// Width, height and number of variations. The page is built once, never per map cell.
const sizes: Record<Mark, [number,number,number]> = {
  rose:[156,116,1], aisle:[224,154,1], crypt:[152,156,1], crossing:[144,124,3],
  altar:[128,90,1], oak:[228,132,1], saint:[246,152,1],
  tree:[114,64,5], tomb:[66,46,6], pillar:[76,52,4], embers:[48,32,4], shards:[60,40,4], track:[64,50,5],
};
export function churchyard() {
  const tiles = {} as Record<Mark,Patch[]>;
  const w = 1024, h = 512, colour = new Uint8Array(w*h*4), normals = new Uint8Array(colour.length);
  let x=0, y=0, row=0;
  for (const name of Object.keys(sizes) as Mark[]) {
    const [width,height,count] = sizes[name];
    const poses: Patch[] = tiles[name] = [];
    for (let i = 0; i < count; ++i) {
      if (x + width > w) { x = 0; y += row; row = 0; }
      if (y + height > h) throw Error('Churchyard sheet overflow at ' + name);
      const p = groundPaint(width,height,width/2,height/2,1207+width*19+i);
      studies[name](p);
      for (let j=0; j<height; j++) {
        const a = j*width*4, b = a+width*4, at = ((j+y)*w+x)*4;
        colour.set(p.colour.subarray(a,b),at); normals.set(p.normals.subarray(a,b),at);
      }
      poses.push({x,y,w:width,h:height}); x+=width; row=Math.max(row,height);
    }
  }
  return { w, h, tiles, colour, normals };
}
