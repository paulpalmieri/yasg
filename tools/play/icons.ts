// Run after a bake. Compare source pixels with the packed UI, including
// transparent margins trimmed by the packer and all three minimap cuts.
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { BOONS, PIECES, RELICS, TREE, VIRTUES } from '../../src/sim/data.ts';
import { ARMS } from '../../src/sim/arms.ts';
import { WAYS } from '../../src/sim/ways.ts';
import { PAGE } from '../../src/gl.ts';
import { BIG } from '../../src/slice/sizes.ts';
import { SMALL } from '../../src/slice/pathmap.ts';
import { ICONS, icon, IW } from '../bake/slice/icons.ts';
import { CHARTS } from '../bake/slice/chart.ts';
import type { Img } from '../bake/img.ts';

const kit = [...ARMS,...PIECES,...RELICS].map(q => q.id);
const talents = WAYS.flatMap(w => [w.heart,...w.gifts].map(g => g.id));
const names = [
  ...kit, ...talents, 'b_strike', 'b_dash', 'b_cast', 'b_wrath',
  ...[...BOONS,...TREE,...VIRTUES].map(q => q.id),
  ...BOONS.filter(b => b.rise).map(b => b.id.replace(/^mi_/, 'up_')),
];
assert.deepEqual([...ICONS].sort(), names.sort(), 'Missing or obsolete icon IDs');
const atlas = JSON.parse(readFileSync('public/art/S.json','utf8'));
const path = 'public/art/S_ui.webp';
const width = Number(execFileSync('ffprobe',['-v','error','-show_entries','stream=width','-of','csv=p=0',path]).toString().trim());
const pixels = execFileSync('ffmpeg',['-v','error','-i',path,'-f','rawvideo','-pix_fmt','rgba','-'], {maxBuffer: 64*1024*1024});
const seen = new Map<string,string>();
let total = 0;
function check(name: string, img: Img) {
  const sprite = atlas.fx[name];
  assert(sprite, 'Missing ' + name);
  const [x,y,w,h,dx,dy] = atlas.frames[sprite.f[0][0]];
  assert(x >= 0 && x+w <= width && y >= PAGE && (y-PAGE+h)*width*4 <= pixels.length, 'Bounds of ' + name);
  assert(dx <= 0 && dy <= 0 && w-dx <= img.w && h-dy <= img.h, 'Crop of ' + name);
  const key = img.w + ':' + Buffer.from(img.d).toString('base64');
  // A fully filled tile can have identical framed and transparent variants.
  const prev = seen.get(key);
  if (prev) assert.equal(prev.replace(/^j/i,'i'),name.replace(/^j/i,'i'),name + ' duplicates ' + prev);
  seen.set(key, name);
  const actual = Buffer.alloc(img.d.length);
  for (let j=0;j<h;j++) {
    const start = ((y-PAGE+j)*width+x)*4;
    pixels.copy(actual, ((j-dy)*img.w-dx)*4, start, start+w*4);
  }
  assert(actual.equals(img.d),'Stale or misaligned art for ' + name);
  total++;
}
for (const id of ICONS) {
  const cut = icon(id,true);
  assert(cut.d.some((a,i)=>i%4===3 && a===255), 'Empty ' + id);
  check('i_'+id, icon(id,false,IW));
  check('j_'+id, cut);
  check('I_'+id, icon(id,false,BIG));
}
for (const id of kit) check('J_'+id,icon(id,true,BIG));
for (const id of talents) for (const [s,n] of Object.entries(SMALL)) check('slab_'+s+'_'+id,icon(id,false,n));
for (const [name,make] of Object.entries(CHARTS)) if (name.startsWith('sign_')) check(name,make());
console.log(ICONS.length+' icons, '+talents.length+' talents, '+total+' atlas variants verified pixel for pixel');
