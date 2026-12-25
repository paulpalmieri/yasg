// Coverage follows the bake and the rules, so a new actor, direction or effect
// cannot silently go missing from the museum.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { displayKey, exhibits, Lens, matches } from '../../src/slice/exhibits.ts';
import { Stage } from '../../src/sim/stage.ts';
import { ENTRIES } from '../../src/sim/tome.ts';
import { FOES, TOLLS } from '../../src/sim/data.ts';
import { PLACES } from '../../src/sim/places.ts';

const art=JSON.parse(readFileSync(new URL('../../public/art/S.json',import.meta.url),'utf8'));
const halls=exhibits(art), all=halls.flatMap(h=>h.pieces), byKey=new Map(all.map(p=>[p.key,p]));
assert.equal(byKey.size,all.length,'duplicate exhibit key');
const frames=new Set<number>();
for(const h of halls) for(const p of h.pieces) {
  assert(p.x>h.x && p.x<h.x+h.w && p.y>h.y && p.y<h.y+h.h,p.key);
  assert(p.w>0 && p.h>0 && p.track.fps>0 && p.track.n>0,p.key);
  if(p.entry || p.ground) continue;
  for(const d of p.track.f) {
    assert.equal(d.length,p.track.n,p.key);
    for(const i of d) {
      const [,,w,b,x,y]=art.frames[i];
      assert(-x>=p.left && w-x<=p.left+p.w && -y>=p.top && b-y<=p.top+p.h,p.key);
      frames.add(i);
    }
  }
}
assert.equal(frames.size,art.frames.length,'unreachable sprite frames');
for(const [id,moves] of Object.entries(art.chars)) for(const move of Object.keys(moves!))
  assert.equal(byKey.get(id+'.'+move)?.track,art.chars[id][move]);
for(const id of Object.keys(art.fx)) assert.equal(byKey.get(id)?.track,art.fx[id]);
for(const id of Object.keys(FOES)) assert.equal(byKey.get((id==='hearse'?'team':id)+'.run')?.wing,0,id);
assert(byKey.get('ground')?.ground);
for(const id of ENTRIES.keys()) assert.equal(byKey.get('scene.'+id)?.entry?.id,id);
for(const id of Object.keys(PLACES)) assert.equal(byKey.get('scene.site.'+id)?.place,id);
TOLLS.forEach((q,i)=>assert.equal(byKey.get('scene.toll.'+q.id)?.tier,i+1));
const church=byKey.get('scene.site.nave')!;
assert.equal(church.label,'Church');
assert(matches(church,'church') && all.every(p=>!(/nave/i.test(p.label+displayKey(p.key)))));
const hammer=byKey.get('scene.n_hammer')!;
assert(matches(hammer,'inquisitor hammer') && matches(byKey.get('gavel')!,'hammer triangle'));
const scene=new Stage(hammer.entry!);
let falling=false, impact=false;
for(let i=0;i<150;i++) {
  scene.step(1/60);
  const {mauls,panes}=scene.S.law;
  if(panes.length && mauls.some(m=>!m.down)) falling=true;
  if(mauls.some(m=>m.down) && scene.S.ev.some(e=>e.k==='gavel')) impact=true;
  scene.S.ev.length=0;
}
assert(falling && impact,'expected a triangle, falling hammer and impact in the first take');

const lens=new Lens();
lens.pan(-195,45);
const x=lens.x+87,y=lens.y-123;
for(const factor of [1.71,.12,.001,4,10000,1/20]) {
  lens.zoom(factor,87,-123);
  assert(Math.abs(lens.x+87/lens.k-x)<1e-8 && Math.abs(lens.y-123/lens.k-y)<1e-8,'cursor moved off the exhibit');
  assert(lens.k>=.0125 && lens.k<=20);
}
console.log(all.length+' exhibits, '+frames.size+' frames, '+all.filter(p=>p.entry).length+' scenes, hammer and zoom checked');
