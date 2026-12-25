import { flames, FRAMES, FPS } from '../../tools/bake/slice/flames.ts';
import type { View } from './view';

// One sheet per silhouette. All the braziers share the same 48 poses, but
// have independent clocks. Keep both sheets resident between camp and runs.
const fires = new WeakMap<View, ReturnType<typeof load>[]>();
function load(v: View, hearth: boolean) {
  const { w, h, cols, art, light } = flames(hearth);
  const [u,y] = v.a.frames[v.knight.install(art)];
  return { w, h, cols, u, y, light };
}
function sheet(v: View, hearth: boolean) {
  let atlas = fires.get(v);
  if (!atlas) { atlas = []; fires.set(v,atlas); }
  return atlas[+hearth] ??= load(v,hearth);
}
function pose(time: number, x: number, z: number) {
  return Math.floor(time*FPS*(1+.07*Math.sin(x+z)) + Math.abs(7*x + 13*z))%FRAMES;
}
export function firelight(v: View, hearth: boolean, x: number, z: number) {
  return sheet(v,hearth).light[pose(v.t,x,z)]*v.R.rig.flicker;
}

export function drawFire(v: View, hearth: boolean, X: number, Z: number) {
  const x = v.sx(X), foot = v.sy(Z), y = foot-(hearth ? 1 : 13);
  const { w,h,cols,u,y:top } = sheet(v,hearth);
  const t = v.t, i = pose(t,X,Z), seed = X*.57+Z*.13;
  const drift = (age: number) => age*(6 + 4*Math.sin(t*1.6-age*3));
  const puff = v.a.fx.puff;
  for (let j=0; j<(hearth ? 7 : 3); j++) {
    const age = (t*(.58+.08*Math.cos(6.7*j)) + j*.38+Math.abs(seed))%1;
    const dx = drift(age)+Math.sin(seed+j*28+age*7)*3;
    const a = (hearth ? .102 : .056)*Math.sin(Math.PI*age)*v.dust;
    const f = puff.f[0][Math.floor(age*puff.n)];
    v.spr(f,x+Math.round(dx),y-13-Math.round(age*h*1.26),0,foot,a,4,.65,.56,.52);
  }
  v.R.push(x-w/2,y-h+1,w,h,u+(i%cols)*w,top+Math.floor(i/cols)*h,...v.mood.flame,1,3,0,foot);
  // Exposed coal seams sit low across the foot, interrupted by black bark.
  if (hearth) for (const [j,dx] of [-10,-8,-4,1,5,8,11].entries()) {
    const glow = Math.sin(t*4.5+j*11);
    v.rect(x+dx,y-1-(j*5%3),j%3 ? 2 : 1,1,glow>.5 ? '#ffbd47' : '#db4419',.83);
  }
  const count = hearth ? 11 : 5;
  for (let j=0; j<count; j++) {
    const age = (t*(.63+.21*Math.cos(j*15)) + j*.618+Math.abs(seed))%1;
    const dx = Math.sin(seed+j*12)*w*.31 + drift(age) + age*4*Math.sin(j+age*9);
    const dy = 6+age*(h*1.16+12*Math.cos(j*7));
    const c = age<.31 ? '#fff1ac' : age<.6 ? '#ffb333' : '#ec5421';
    v.rect(x+dx,y-dy,1,age<.26 ? 2 : 1,c,v.sparks*(1-age*age));
  }
}
