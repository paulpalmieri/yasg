// The Shepherd's lead ram. x runs from tail to forehead, h is up, z across.
// The shoulders plunge as the front feet plant. The horns and muzzle move as one.
import { Img } from '../png.ts';
import { relief, type V } from './solid.ts';
import type { Fx } from '../fx.ts';
const ink='#100c12';
const wool=['#261b24','#533638','#835943','#bd9465','#e6ce93','#fff1c8'];
const face=['#100b12','#23171b','#3e2420','#684332','#a66d3a','#d7a260'];
const gold=['#43231b','#88481c','#bd7527','#eaaa3e','#ffda7c','#fff4ba'];
const horn=['#0f0b15','#2e1b21','#563326','#8e552b','#d79143','#ffe096'];
const iron=['#0f0b12','#191621','#2c2230','#4a3940','#83554a','#ca9069'];
const flame=['#a04c11','#ee9227','#ffcf59','#ffe69a','#fff2be','#fffde8'];
const tau=2*Math.PI;
export function ram(dir:number, f:number):Fx {
  const W=112,H=94,ox=56,oy=64,col=new Img(W,H);
  const a=dir*tau/8, sx=Math.sin(a),sz=Math.cos(a);
  const {ink:p,face:paint}=relief(W,H,([x,h,z])=>{
    const d=x*sz-z*sx;
    return [ox+x*sx+z*sz,oy-h*.84+d*.55,h*.55+d*.84];
  });
  // Rounded masses with hard planes. Distinct near and far values keep the gait legible.
  function ball(x:number,h:number,z:number,u:number,v:number,w:number,ramp:string[],light=0){
    const steps=u+v+w>18?10:7;
    const ring=(j:number)=>Array.from({length:steps},(_,i):V=>{
      const b=tau*i/steps, c=(j-2.5)*Math.PI/5;
      return [x+u*Math.cos(b)*Math.cos(c),h+v*Math.sin(c),z+w*Math.sin(b)*Math.cos(c)];
    });
    let r=ring(0);
    for(let j=1;j<=5;j++){
      const s=ring(j), k=(j-3)*Math.PI/5;
      for(let i=0;i<steps;i++){
        const b=tau*(i+.5)/steps, nx=Math.cos(b), nz=Math.sin(b);
        const value=1.9+2.18*Math.sin(k)-1.11*Math.cos(k)*(nx*sx+nz*sz)+.45*(nx*sz-nz*sx)+light;
        const t=(i+1)%steps;
        paint(ramp[Math.max(0,Math.min(5,Math.round(value)))],r[i],r[t],s[t],s[i]);
      }
      r=s;
    }
  }
  function link(A:V,B:V,r:number,u:number,pal:string[],shade=0){
    const n=Math.max(2,Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])/Math.min(r,u)));
    for(let i=0;i<=n;i++){
      const t=i/n,w=r+(u-r)*t;
      ball(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t,w,w,w,pal,shade);
    }
  }
  const beat=f*tau/12, lift=2.3*Math.cos(beat), dip=1.6*Math.sin(beat);
  const H0=23+lift, head=H0-1-dip;
  // Leading and trailing feet are staggered. The fore knee folds forward, the hock back.
  for(const s of [-1,1]) for(const fore of [true,false]){
    const b=beat+(s>0?.48:-.48)+(fore?0:Math.PI*.73), z=s*6, k=fore?1:-1;
    const t=Math.sin(b), reach=-Math.cos(b), hip=k*11, near=-(sx*s)<0?-1:0;
    const base:V=[hip,H0-1,z], knee:V=[hip+k*3+reach*5,11+lift+Math.max(0,t)*5,z];
    const hoof:V=[hip+reach*12-k*1.3,2+Math.max(0,t)*9+Math.max(0,lift),z];
    link(base,knee,4,2.4,wool,near-1);
    link(knee,hoof,2,1.3,face,near);
    ball(hoof[0]+.6,hoof[1],z,2.6,2.4,2,iron,near);
    ball(hoof[0],hoof[1]+2,z,1.95,1,1.8,gold,near);
  }
  ball(-19,H0+3,0,6,3,3,wool);
  ball(-3,H0,0,17,10,9,wool);
  ball(10,H0-dip,0,12,13,11,wool);
  // Locks of fleece overlap like scallops, with a bright ruff over the shoulders.
  for(let i=0;i<5;i++){
    const x=-14+i*6.6, y=H0+(i>2?2-dip:0);
    ball(x,y+7,0,6,4+i%2,7,wool,.4);
    for(const s of [-1,1]){
      ball(x,y+1,s*(i===0?5:7),5,6+i%2,3.8,wool,i%2?0:.45);
      ball(x-1,y-4,s*6,4,4.4,3.3,wool,-.45);
    }
  }
  ball(15,head-1,0,6,11,9,face);
  ball(16,head,0,5,11,9.3,gold);
  ball(21,head-1,0,9,9,7.5,face);
  ball(26,head-5,0,7,5.7,5.4,face);
  ball(30,head-7,0,3.8,3.1,4.6,iron);
  for(const s of [-1,1]){
    ball(29,head-4,s*3.4,2,1,1.4,iron);
    ball(27,head+1,s*5.7,4.4,3,2.3,iron);
    ball(28,head+1.6,s*7.6,2.4,1.55,1.5,flame,2);
    ball(27,head+3.6,s*5.6,4.7,1.65,2.7,wool);
    ball(14,head+4,s*9,6.2,2.1,3.8,face);
    // A thick ridged horn curves back, down past the ear and up to a bone-white point.
    for(let j=0;j<=32;j++){
      const u=j/32,b=1.04+u*5.93, r=12.3-7.5*u, w=4.2-3.42*u;
      ball(18+Math.cos(b)*r,head+4+Math.sin(b)*r,s*(7.6+7.5*u),w,w,w*1.06,j===7||j===8||j===17||j>29?gold:horn,j%5===1?-1.35:.28);
    }
    ball(18,head-8,s*4,2,2.4,2,gold);
  }
  // Brass shoulder plate over dark wool, bearing the shepherd's sun.
  for(const s of [-1,1]){
    ball(3,H0+2,s*10,5.6,7,2.6,iron,-.75);
    ball(3,H0+2,s*11,4.7,6,2.3,gold,-.3);
    ball(3,H0+2,s*12,3.8,4.9,1.8,face,-1.25);
    ball(3,H0+2,s*13,1.7,3.9,1.3,flame,1.3);
    ball(3,H0+2,s*13,3,1.3,1.3,flame,1.3);
  }
  // The white blaze stops at a gilt nose guard.
  link([21,head+8,0],[28,head,0],3.2,1.45,wool,.65);
  ball(28,head-.7,0,2.1,1.6,3.6,gold);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=x+y*W, c=p[i];
    if(!c){
      if(p[i-1]||p[i+1]||p[i-W]||p[i+W])col.hex(x,y,ink);
    }else col.hex(x,y,!p[i-W]&&y<oy-20?'#fff5cd':c);
  }
  return {col,ox,oy};
}
