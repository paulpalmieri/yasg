// Floor details have no collision or game state. Both directions of the
// pilgrim road use the same positions, even before the camp becomes active.
import { churchyard, type Mark, type Patch } from '../../tools/bake/slice/churchyard.ts';
import { hash2 } from '../../tools/bake/math.ts';
import { ENTRY, NAVE } from '../sim/camp.ts';
import { CROSSINGS, Grounds } from '../sim/road.ts';
import type { Sim, Site, Prop } from '../sim/sim.ts';
import type { Light } from '../gl';
import type { View, Queue } from './view';

const surrounds: Record<string, Mark> = {
  tree: 'tree', pillar: 'pillar', brazier: 'embers', tomb1: 'tomb', tomb2: 'tomb', cross: 'tomb',
  urns1: 'shards', urns2: 'shards', oak_graves: 'tomb', crypt_coffin: 'pillar',
  nave_pier1: 'pillar', nave_pier2: 'pillar', nave_pier3: 'pillar', nave_pier4: 'pillar',
};
type SiteParts = { s: Site; parts: Prop[] };
type Stamp = (mark: Mark, x: number, z: number) => void;

function aisle(stamp: Stamp) {
  // Gaps in the trail leave a clear fighting area on both sides of each gate.
  for (let z = NAVE + 148, j = 0; z < ENTRY-106; z += 68, j++) {
    if (CROSSINGS.some(c => Math.abs(z-c.rail) < 92)) continue;
    const x = Math.round(25*Math.sin(j*.72) + 10*Math.cos(j*2.7));
    stamp('track', x, z);
    if (j%3 === 1) stamp('track', x - Math.sign(x)*33, z+16);
  }
}

export class Churchyard {
  private sheet?: { tiles: Record<Mark,Patch[]>; col: WebGLTexture; nrm: WebGLTexture };
  private candles: { x: number; z: number; side: number }[] = [];

  // Use only lights left over after the combat effects. The candles themselves
  // are small sprites in the normal depth queue, like the ones at the saint.
  lamps(v: View, S: Sim, props: Prop[], lights: Light[]) {
    this.candles.length = 0;
    for (const o of props) {
      if (o.at >= 0 || o.id !== 'tomb1' && o.id !== 'tomb2' && o.id !== 'cross') continue;
      if (S.camp && o.z >= ENTRY - 56) continue;
      const t = hash2(Math.floor(o.x),Math.floor(o.z),27);
      if (t > .34) continue;
      const side = t < .17 ? 1 : -1;
      const x = o.x + side*10, z = o.z + 7;
      const X = v.sx(x), Y = v.sy(z);
      if (X < -50 || X > v.R.W+50 || Y < -50 || Y > v.R.H+50) continue;
      this.candles.push({x,z,side});
      if (lights.length < 32) lights.push({x,z,h:11,r:50,c:v.mood.fire,i:.29+.04*Math.sin(v.t*8+x)});
    }
  }

  draw(v: View, S: Sim, sites: SiteParts[], props: Prop[], q: Queue) {
    const { R } = v;
    if (!this.sheet) {
      const { w, h, tiles, colour, normals } = churchyard();
      const col = R.blank(w,h), nrm = R.blank(w,h);
      R.put(col,0,0,w,h,colour); R.put(nrm,0,0,w,h,normals);
      this.sheet = {tiles, col, nrm};
    }
    const {tiles,col,nrm} = this.sheet;
    const stamp: Stamp = (mark,x,z) => {
      const variants = tiles[mark];
      const i = variants.length === 1 ? 0 : Math.floor(hash2(Math.floor(x),Math.floor(z),13)*variants.length);
      const f = variants[i];
      R.push(v.sx(x)-f.w/2,v.sy(z)-f.h/2,f.w,f.h,f.x,f.y);
    };
    const road = S instanceof Grounds;
    if (road) aisle(stamp);
    else stamp('rose',0,0);
    for (const {s} of sites) {
      if (s.k === 'camp') continue;
      if (s.k === 'crypt') stamp(road ? 'crossing' : 'crypt',s.x,s.z);
      if (s.k === 'nave') stamp('aisle',s.x,s.z);
      if (s.k === 'saint' || s.k === 'oak') stamp(s.k,s.x,s.z);
      if (!road) {
        // A broken approach to each ruin. The furthest flags sometimes vanish.
        const side = s.m;
        stamp('track',s.x+side*12,s.z+137);
        if (hash2(s.x,s.z,23) < .66) stamp('track',s.x+side*41,s.z+175);
      }
    }
    for (const o of props) {
      if (S.camp && o.z >= ENTRY - 56) continue;
      const mark = surrounds[o.id];
      if (mark) stamp(mark,o.x,o.z);
      // The road uses individual relics of the four landmarks.
      if (road && o.id === 'oak') stamp('oak',o.x,o.z);
      if (road && o.id === 'crypt') stamp('crypt',o.x,o.z+40);
      if (road && (o.id === 'saint_hand' || o.id === 'saint_head')) stamp('shards',o.x,o.z+13);
    }
    for (const altar of S.shrines) stamp('altar',altar.x,altar.z);
    R.paving(col,nrm);

    const wax = v.a.chars.taper.idle.f[0][0], wick = v.a.fx.wick;
    for (const c of this.candles) for (let j = 0; j < 2; j++) {
      const x = v.sx(c.x + j*c.side*5), depth = c.z - 4*j, y = v.sy(depth);
      v.shad(wax,x,y);
      q.push([depth, () => {
        v.spr(wax,x,y);
        const phase = Math.floor(v.t*wick.fps + Math.abs(c.x) + 3*j);
        v.spr(wick.f[j%wick.f.length][phase%wick.n],x,y-7,0,y,1,3,...v.mood.flame);
      }]);
    }
  }
}
