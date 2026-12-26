// Stonework and textiles laid over the graveyard, painted once like the live knight.
// Coordinates below are pixels on the ground, after foreshortening. Clear gaps leave
// the actual cobbles and grass visible. The second sheet holds the tilt of each face.
import { rng, hash2, noise, TAU } from '../math.ts';
import { spot, BELL, FIRE, TENT, type SpotId } from '../../../src/sim/camp.ts';

export const STONE = [0x11121b, 0x1b1e29, 0x292d3a, 0x393e4b, 0x505562, 0x686b72, 0x85848a];
const MOSS = [0x141a18, 0x1f2922, 0x2e3b2a, 0x435032, 0x5f683f];
export const BRASS = [0x362322, 0x67452b, 0x976633, 0xbe9051, 0xe7be77];
export const WOOL = [0x180f1a, 0x2e1726, 0x471c2a, 0x62242e, 0x802f35, 0x9b4240];
export const FORESHORTEN = .616;
export const ALTAR_STEP = 6;
export const TENT_YAW = .59;

export function groundPaint(w: number, h: number, ox: number, oy: number, seed: number) {
  const random = rng(seed);
  const colour = new Uint8Array(w * h * 4), normals = new Uint8Array(colour.length);
  const dot = (x: number, y: number, c: number, nx = 128, nz = 128) => {
    if (x + ox < 0 || x + ox >= w || y + oy < 0 || y + oy >= h) return;
    const i = ((y + oy) * w + x + ox) * 4;
    colour[i] = c >> 16; colour[i+1] = c >> 8; colour[i+2] = c; colour[i+3] = 255;
    normals[i] = nx; normals[i+1] = nz; normals[i+3] = 255;
  };
  const n = (a: number) => Math.floor(random() * a);
  const tuft = (x: number, y: number, width: number) => {
    for (let i = 0; i < width; ++i) {
      const px = x + i, len = n(5) + 1, lean = n(3) - 1;
      dot(px, y + 1, MOSS[0]);
      for (let j = 0; j < len; ++j) dot(px + Math.round(lean * j * .4), y-j, MOSS[1 + n(2) + (j > 1 ? 1 : 0)], 116, 179);
      if (len >= 4) dot(px + Math.round(lean * len * .4), y-len, MOSS[4]);
    }
  };
  // Each flag has its own broken corners, a dark joint and a chipped lit edge.
  const flag = (x: number, y: number, a: number, b: number, tone = 3, lift = 1) => {
    const cut = [n(5)+1, n(5)+1, n(4)+1, n(4)+1], seed = n(2000);
    for (let u = -a; u <= a; u++) {
      const dx = a - Math.abs(u), i = u < 0 ? 0 : 1;
      const back = -b + Math.max(0, cut[i] - dx) + (hash2(u, 1, seed) < .14 ? 1 : 0);
      const front = b - Math.max(0, cut[i+2] - dx) - (hash2(u, 2, seed) < .1 ? 1 : 0);
      for (let v = back; v <= front + lift; v++) {
        const d = Math.min(v-back, front-v, dx);
        const flake = hash2(Math.floor(u/4), Math.floor(v/3), seed);
        const nick = flake < .11 || dx < 3 && flake < .25;
        const bevel = d === 1 && (u === 1-a || v === back+1 || v === front-1 && flake > .52);
        const k = d === -lift || d === 0 && (u > 0 || v < 0) ? 0 : d < 0 ? 1 : d === 0 ? 1 :
          tone + (bevel && !nick ? 2 : nick ? -1 : flake > .88 ? 1 : 0);
        dot(x+u, y+v, STONE[k], dx < 2 ? u < 0 ? 70 : 181 : 128, d < 0 ? 232 : d < 2 ? v < 0 ? 66 : 179 : 128);
      }
    }
  };
  const scatter = (x: number, y: number, a: number, b: number, count: number) => {
    for (let i = 0; i < count; ++i) {
      const angle = random() * TAU, r = .82 + random() * .28;
      const X = x + Math.round(Math.cos(angle)*a*r), Y = y + Math.round(Math.sin(angle)*b*r);
      if (i % 5 === 0) tuft(X, Y, 3+n(5));
      else {
        const len = n(4) + 1;
        for (let j = 0; j < len; j++) {
          dot(X+j, Y+1, STONE[0]); dot(X+j, Y, STONE[j ? 2 : 4], 87, 130);
          if (len === 4 && j === 1) dot(X+j, Y-1, STONE[4]);
        }
      }
    }
  };
  const roundel = (x: number, y: number) => {
    const waste = [0,1,1,2,7,0,1,4,0,14,2,1,0,2,0,4];
    for (let v = -31; v <= 31; v++) for (let u = -50; u <= 50; u++) {
      const r = Math.hypot(u, v/FORESHORTEN), t = (Math.atan2(v/FORESHORTEN,u)/TAU+1)*16;
      const j = Math.floor(t)%16, edge = Math.min(t%1, 1-t%1)*14;
      const flake = hash2(u>>2,v>>1,52);
      const rim = 44 - waste[j] - (flake < .12 ? 2 : 0) - (edge < 1 ? 2 : 0);
      if (r > rim) continue;
      const seam = r > 32 && edge < .6;
      const bright = r > rim-2 && (u < 0 || v > 0);
      let c = STONE[seam || r > rim-1 || Math.abs(r-32)<1 ? 0 : bright ? 5 : r > 32 ? 3 + (j%3 === 1 ? 1 : 0) : 2];
      if (!seam && Math.abs(r-35) < .78 && flake > .15) c = BRASS[2];
      dot(x+u,y+v,c,bright ? 128+u : 128,bright ? 128+v*2 : 128);
    }
    for (const [a,b] of [[0,22],[0,-22],[35,0],[-35,0]]) {
      for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) {
        const d = Math.abs(i)+Math.abs(j)*1.5;
        if (d <= 4) dot(x+a+i,y+b+j,d > 3 ? BRASS[0] : d < 1 ? BRASS[4] : BRASS[j<0 ? 3 : 2]);
      }
    }
  };
  return { w, h, ox, oy, colour, normals, dot, flag, tuft, scatter, roundel, n };
}

export function courtyard() {
  const { w, h, ox, oy, colour, normals, dot, flag, tuft, scatter, roundel, n } = groundPaint(1016, 534, 508, 197, 119);
  const here = (id: SpotId) => { const p = spot(id); return [p.x, Math.round(p.z * FORESHORTEN)] as const; };
  // The paths divide at the foot of the aisle. Most of the slabs have
  // sunk into the soil. The survivors bend around tree roots and rubble.
  const path = (points: number[][]) => {
    for (const [x, y, a, b] of points) {
      flag(x,y,a,b,2+n(2));
      if (n(3)) tuft(x+a-n(4),y+b+1,n(4)+2);
    }
  };
  path([
    [-92,8,11,6], [-109,16,7,5], [-87,22,10,5], [-105,36,9,5], [-111,48,8,4],
    [-163,67,13,5], [-184,74,7,4], [-188,82,12,4], [-200,94,6,3], [-224,104,11,6],
    [-253,114,10,5], [-261,125,6,4], [-274,142,12,6], [-293,157,8,3], [-284,168,10,6],
    [-248,-3,8,4], [-269,-8,9,5], [-277,-20,12,5], [-301,-21,5,4], [-320,-31,11,6],
    [-9,61,11,5], [14,60,9,6], [3,72,12,5], [-13,81,6,3],
    [20,85,11,6], [33,96,10,6], [52,112,12,6], [66,101,5,4], [75,117,6,4],
    [52,135,8,5],[49,161,10,6],[63,173,9,4],[46,189,12,5],[61,207,7,5],
    [-34,94,7,4], [-63,97,9,5], [-82,113,6,3], [-100,122,10,5],
    [87,20,11,6], [102,10,6,4], [124,20,15,7], [148,20,8,6], [164,10,12,5],
    [189,15,10,6], [215,21,11,6], [237,8,8,4], [251,17,6,4], [272,23,11,5],
    [293,57,9,5], [311,69,11,5], [306,83,7,4], [326,83,10,6], [341,107,9,4], [334,118,7,5],
    [131,157,12,5], [151,166,9,6], [226,177,6,4],[248,172,8,4],[276,171,13,5],
  ]);
  // Encroaching moss and fallen copper leaves gather at the verges.
  const bank = (x: number, y: number, rx: number, ry: number, count: number) => {
    for (let j = 0; j < count; ++j) {
      const X = x+n(rx)-n(rx), Y = y+n(ry)-n(ry);
      if (j%3 === 0) tuft(X,Y,2+n(8));
      else {
        const d = n(3)-1;
        dot(X,Y+1,STONE[0]); dot(X,Y,BRASS[1],112,155);
        dot(X+1,Y+d,BRASS[n(3)+1],96,152); dot(X+2,Y+d,BRASS[1]);
      }
    }
  };
  for (const [x,y,a,b,n] of [
    [-246,23,61,20,67],[-238,49,48,23,39],[-160,-28,49,30,51],[-94,69,38,10,32],
    [-65,162,28,15,20],[76,82,27,19,30],[142,67,72,30,60],[201,80,54,22,36],
    [149,-9,24,16,24],[313,28,39,11,29],[326,111,25,25,19],[-253,172,46,16,18],
    [-394,-119,53,21,42],[-320,69,54,24,44],[-291,153,22,30,39],
    [-92,181,54,19,59],[29,199,24,39,27],[139,138,63,22,44],[236,77,43,33,42],
    [268,201,57,17,51],[327,112,21,31,37],[-138,-72,40,18,35],[-41,-107,46,19,29],[193,-79,38,29,30],
  ]) bank(x,y,a,b,n);

  // The last two flags of the west aisle carry the feet of the bell frame.
  const base = Math.round(BELL.z*FORESHORTEN);
  for (const side of [-1,1]) {
    const x = BELL.x + side*24;
    flag(x,base,14,7,2);
    tuft(x-9,base+6,10);
    scatter(x,base,18,9,16);
  }

  // The broad crown of the old causeway reaches right under the gate.
  {
    const [x,y] = here('gate');
    for (let j=-1; j<=3; ++j) for (let i=-2; i<=2; ++i) {
      if (j === 3 && Math.abs(i)>1 || j === 2 && i === 2) continue;
      flag(x + i*23 + (j%2 ? -4 : 0),y+j*12,11-(j===3 ? n(4) : 0),6,2+n(2),2);
    }
    scatter(x,y+12,62,36,45);
    for (const m of [-1,1]) {
      for (let i=0; i<25; ++i) {
        const X = x+m*(22+Math.floor(i*.25));
        if (n(10) === 0) continue;
        dot(X,y+16+i,BRASS[1]); dot(X+m,y+16+i,BRASS[2+n(2)],106,172);
      }
    }
  }

  // Burn marks under the fire and two short trails of kicked-out coals.
  {
    const x = FIRE.x, y = Math.round(FIRE.z*FORESHORTEN);
    for (let v=-16; v<=16; ++v) for (let u=-28; u<=28; ++u) {
      const r = Math.hypot(u,v/FORESHORTEN), k = hash2(u>>2,v>>1,7);
      if (r < 16 + k*9) dot(x+u,y+v,r<13 ? 0x120f16 : k<.6 ? 0x211c23 : 0x29232a);
    }
    scatter(x,y,31,16,38);
    for (let i=0; i<45; i++) {
      const X = x+n(49)-24, Y = y+n(14)+8;
      dot(X,Y,0x141016); dot(X+1,Y,i%6 ? 0x291e24 : 0x7d3624);
    }
    const tx = TENT.x, ty = Math.round(TENT.z*FORESHORTEN);
    bank(tx-24,ty-6,43,23,42); bank(tx+25,ty+28,28,11,19);
    scatter(tx,ty,56,28,26);
  }

  // The reliquary stands on a broken circular step. A thin band of brass
  // disappears under worn stone, with four surviving diamond settings.
  {
    const [x,y] = here('tier');
    roundel(x,y);
    // Front lip and two courses of stone. The iron cramps straddle the join.
    flag(x,y+3,24,11,3,3);
    flag(x,y-ALTAR_STEP,22,12,4,ALTAR_STEP);
    for (let u = -20; u <= 20; u++) {
      const t = Math.abs(u);
      const strap = t === 12 || t === 17;
      dot(x+u,y+7,STONE[t < 19 ? 4 : 2], 128, 172);
      dot(x+u,y+8,strap ? BRASS[2] : STONE[2], 128, 210);
      dot(x+u,y+9,strap ? BRASS[3] : STONE[1], 128, 212);
      dot(x+u,y+10,strap ? BRASS[1] : STONE[2], 128, 202);
      if (t <= 8) {
        const hem = 15 + Math.floor((8-t)*.65);
        for (let v = 5; v <= hem; v++) {
          const k = v === hem ? BRASS[0] : v === hem-1 || t === 7 ? BRASS[3] :
            Math.abs(t*1.3 + Math.abs(v-12) - 4) < .7 ? BRASS[2] : WOOL[t === 8 ? 0 : t % 4 === 1 ? 2 : 3];
          dot(x+u,y+v,k,113+t*3,v < 15 ? 207 : 142);
        }
      }
    }
    flag(x-9,y+34,12,5,2); flag(x+14,y+35,9,5);
    scatter(x,y,50,32,40);
  }

  // A wine-red runner at the same angle as the chest. The fringe is threadbare
  // at the front. Foot traffic has rubbed a dark hollow into the pile.
  {
    const [x,y] = here('bag');
    flag(x-20,y-5,16,10); flag(x+13,y-8,17,11,2); flag(x+7,y+11,16,8);
    for (let u = -35; u <= 35; ++u) {
      const a = Math.abs(u), split = u > 11 && u < 17 ? 5 - Math.abs(u-14) : 0;
      const hem = 25 - split - n(2), fringe = u%3 !== 0 && !split ? 1+n(4) : 0;
      for (let v = -19+n(2); v <= hem+fringe+1; v++) {
        const X = x + u + Math.round(.23*v), Y = y + v - Math.round(.115*(X-x));
        const d = Math.min(35-a, v+20, hem-v), f = hash2(u>>2,v>>1,4);
        const braid = a === 31 || a === 33 || v === 20 || v === 22;
        const diamond = Math.abs((u+84)%8 - 4) + Math.abs(v-17)*1.5;
        const shadow = Math.hypot((u-1)/27,(v-2)/14);
        let c = WOOL[shadow < 1 ? 0 : shadow < 1.15 ? 1 : f < .2 ? 2 : f > .85 ? 4 : 3];
        if (d === 0 || v > hem+fringe) c = WOOL[0];
        else if (d < 0) c = BRASS[u%2 ? 1 : 2];
        else if (braid && f > .09 || diamond >= 2 && diamond <= 3 && a < 30) c = BRASS[f < .56 ? 1 : 2];
        dot(X,Y,c,123,136);
      }
    }
    scatter(x,y,49,32,36);
  }
  {
    const [x,y] = here('tome');
    flag(x-30,y-4,15,12,3,2); flag(x+29,y+2,14,10,2,2);
    flag(x-17,y+14,16,6,3,2); flag(x+10,y+17,11,7,3,2); flag(x+32,y+16,10,5,2);
    flag(x,y,34,13,2,3);
    scatter(x,y,50,26,34);
  }
  for (const id of ['tree','way'] as const) {
    const [x,y] = here(id);
    scatter(x,y,48,22,44);
    if (id === 'tree') {
      for (let i = 0; i < 38; ++i) {
        const X = x + n(142)-71, Y = y + n(47)-12;
        dot(X,Y,BRASS[1]); dot(X+1,Y-1,BRASS[n(3)+1]); dot(X+2,Y-1,BRASS[1]);
      }
    }
  }
  // The earth under the fly is dark and sheltered. The trampled strip
  // outside its door runs into the broken paving towards the chest.
  {
    const x = TENT.x, y = Math.round(TENT.z * FORESHORTEN);
    const c = Math.cos(TENT_YAW), s = Math.sin(TENT_YAW);
    const soil = [0x100e16, 0x19161c, 0x221d21, 0x2d2526, 0x392e2b];
    for (let j = -42; j <= 50; j++) for (let i = -72; i <= 65; i++) {
      // Sample in the tent's own axes so the rush mat slips under both flaps.
      const u = Math.round(c*i - s*j/FORESHORTEN), v = Math.round(s*i + c*j/FORESHORTEN);
      const patch = noise(i*.09, j*.16, 37), chip = hash2(i>>2, j>>1, 26);
      const bed = Math.max(Math.abs(u+5)/45, Math.abs(v)/32);
      const wear = Math.hypot(u/22, (v-36)/27);
      const edge = Math.min(bed, wear) + (patch-.5)*.49 + (chip-.5)*.17;
      if (edge < 1) {
        const k = bed < .79 ? 0 : wear < .85 ? 2 : 1;
        dot(x+i,y+j,soil[k + Math.floor(chip*2.7)]);
      }
      if (Math.abs(u) > 16 || v < 19 || v > 49) continue;
      const end = 45 - Math.floor(hash2(u>>1, 0, 9)*3);
      const fringe = v > end, band = Math.abs(u) === 14 || v === 37 || v === 40;
      if (fringe && v > end + Math.floor(hash2(u, 1, 7)*5)) continue;
      const reed = (u+16)%4 === 1 || chip < .23;
      const col = v < 26 || Math.abs(u) === 16 ? WOOL[0] :
        band && chip > .1 ? WOOL[3] : fringe ? BRASS[1] : reed ? 0x563a2b : 0x805638;
      dot(x+i,y+j,col,reed ? 118 : 133,142);
    }
    flag(x+33,y+32,9,4,2); flag(x+48,y+39,7,5,3);
    flag(x+41,y+48,8,4,2); flag(x+58,y+57,10,5,2);
    bank(x-46,y+11,31,16,58); bank(x-17,y+28,28,12,40);
    bank(x+44,y+7,19,12,26); bank(x+30,y+48,17,13,16);
    tuft(x+50,y+44,7); tuft(x+5,y+26,6);
  }
  return { w, h, ox, oy, colour, normals };
}
