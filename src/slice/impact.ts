import type { Sim } from '../sim/sim.ts';

// A large apparition belongs behind a fighter about to strike, a live shot or
// the knight. Use the actual opaque frame bounds, including the moving pivot.
export function behindThreats(S: Sim, z: number, x: number, bottom: number, w: number, h: number, heroLayer=S.p.z) {
  function protect(px: number, pz: number, radius: number, height: number, layer=pz) {
    if(layer > z || Math.abs(px-x) > w/2+radius) return;
    const y = bottom - pz*.616;
    if(y>=-height && y<=h+3) z=Math.min(z,layer-.25);
  }
  protect(S.p.x,S.p.z,16,46,heroLayer);
  for(const e of S.en) if(e.dead<0 && (e.st==='wind'||e.st==='act'))
    protect(e.x,e.z,e.f.r+4,e.f.id==='boss'?86:48);
  for(const s of S.shots) if(s.hang===undefined) protect(s.x,s.z,9,21);
  return z;
}

// Each record in the ground shader uses three vec4s. Decorations must never
// evict a warning. Draw attacks last so the aim preview can't cover their edge.
export function groundMarks(decor: number[], danger: number[], attacks: number[]) {
  const size=12, cap=64*size;
  const n=Math.min(cap,attacks.length), m=Math.min(cap-n,danger.length);
  const k=Math.min(cap-n-m,decor.length), out=new Float32Array(k+m+n);
  for(let i=0;i<k;i++)out[i]=decor[i];
  for(let i=0;i<m;i++)out[k+i]=danger[i];
  for(let i=0;i<n;i++)out[k+m+i]=attacks[i];
  return out;
}

export const EDGE={ fps:36, strike:5, frames:21 };
