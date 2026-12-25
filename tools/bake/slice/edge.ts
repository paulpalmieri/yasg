// The short, square-tipped execution sword from the red window. Rotate the steel
// itself across the chalk. The fuller disappears edge-on, then comes back in shade.
import { Img } from '../png.ts';
import { relief, type V } from './solid.ts';
import type { Fx } from '../fx.ts';
import { EDGE } from '../../../src/slice/impact.ts';
const ink='#0b0810';
const steel=[ink,'#242333','#474356','#706e7b','#9c9b9d','#c9c4b8','#eee9d9','#fffdf0'];
const brass=[ink,'#31202a','#573629','#966337','#d59f58','#fff0ad'];
const wrap=[ink,'#20141e','#38212b','#502736','#824135','#c58f66'];
// Elevation, travel through the depth of the scene and roll at the wrist.
const arc=[1.11,1.14,1.09,.94,.60,.075,-.065,-.19,-.29,-.36,-.4,-.418,-.42,-.41,-.39,-.37];
const yaw=[-.71,-.68,-.63,-.50,-.34,-.14,.08,.28,.52,.73,.89,1.01,1.11,1.17,1.21,1.23];
export function executionEdge(frame:number, side:number):Fx {
  const W=224,H=191,ox=118,oy=119,col=new Img(W,H);
  const a=arc[Math.min(frame,15)], b=yaw[Math.min(frame,15)], u=frame-EDGE.strike;
  const roll=(Math.min(1,frame/11)-.5)*2.1, c=Math.cos(roll),s=Math.sin(roll);
  const hand=-41+Math.min(1,Math.max(-1,u*.24))*13, sign=side?-1:1;
  function project([x,h,z]:V):V{
    const v=c*h-s*z, d=h*s+z*c, f=x*Math.cos(a)-v*Math.sin(a), up=x*Math.sin(a)+v*Math.cos(a);
    const depth=f*Math.sin(b)+d*Math.cos(b);
    return [ox+sign*(hand+f*Math.cos(b)-d*Math.sin(b)),oy-up*.86+depth*.52,depth*.86+up*.52];
  }
  const {face,ink:p}=relief(W,H,project);
  function bar(x:number,X:number,h:number,H:number,z:number,color:string){
    face(color,[x,h,z],[X,h,z],[X,H,z],[x,H,z]);
  }
  function grip(x:number,X:number,w:number,ramp:string[]){
    for(let i=0;i<8;i++){
      const m=(n:number,k:number):V=>[n,Math.cos(k*Math.PI/4)*w,Math.sin(k*Math.PI/4)*w];
      face(ramp[[4,5,3,2,1,1,2,3][i]],m(x,i),m(X,i),m(X,i+1),m(x,i+1));
    }
  }
  grip(-34,-3,3.8,wrap);
  for(let j=0;j<6;j++)grip(-30+4*j,-28+4*j,4.2,wrap);
  grip(-38,-34,5,brass);grip(-34,-32,7,brass);grip(-32,-29,5,brass);
  grip(-10,-5,5,brass);
  // Loft the two bevels. Leave a flat shoulder behind the three cut-outs.
  for(const k of [-1,1]) {
    const sections=[[1,9],[10,11],[15,9],[18,10],[69,10],[76,9],[80,6]];
    for(let j=1;j<sections.length;j++){
      const [x,w]=sections[j-1], [X,W]=sections[j];
      for(const [h,H,d,D,t] of [[0,.5,2.4,2,3],[.5,.74,2,1.6,k===1?6:4],[.74,1,1.6,0,k===1?5:7]]){
        const shade=j===6?6:t;
        face(steel[shade],[x,h*w*k,d],[x,H*w*k,D],[X,H*W*k,D],[X,h*W*k,d]);
        face(steel[2],[x,h*w*k,-d],[x,H*w*k,-D],[X,H*W*k,-D],[X,h*W*k,-d]);
      }
    }
    const rim=(x:number,y:number,d=3):V=>[x,y*k,d];
    // Downturned quillons in ivory with a brass lip and dark inlay.
    for(const z of [-3,3]){
      face(brass[3],rim(-6,0,z),rim(1,0,z),rim(3,19,z),rim(-3,19,z));
      face(brass[4],rim(-3,19,z),rim(3,19,z),rim(8,28,z),rim(1,25,z));
    }
    face(brass[1],rim(1,0),rim(3,19),rim(3,19,-3),rim(1,0,-3));
    face(brass[5],rim(-5,0,3.1),rim(-3,0,3.1),rim(2,24,3.1),rim(-1,19,3.1));
    face(ink,rim(-2,0,3.2),rim(0,0,3.2),rim(2,17,3.2),rim(1,17,3.2));
    face(brass[1],rim(2,20,3.2),rim(6,23,3.2),rim(3,27,3.2),rim(-1,23,3.2));
    face(steel[7],rim(2,21,3.3),rim(5,23,3.3),rim(3,25,3.3),rim(1,23,3.3));
  }
  bar(5,58,-2,2,2.5,steel[1]);bar(9,53,0,1.1,2.6,steel[5]);
  for(const i of [60,66,72]){
    bar(i,i+3,-1.7,1.7,2.6,ink);bar(i,i+3,-2.5,-1.7,2.6,steel[6]);
  }
  for(const [r,t] of [[10,0],[9,4],[7,1],[5,3],[3,5]]){
    const z=5+(10-r)*.22;
    face(brass[t],[-2-r,0,z],[-2,r,z],[-2+r,0,z],[-2,-r,z]);
  }
  // The tip leaves two hairline shavings of light, turning with it in depth.
  // Interpolate the angles between exposures to keep the curve unbroken.
  if(u>=-1 && u<=2) for(const radius of [81,74]){
    const count = 52;
    for(let i=0;i<count;i++){
      const age = i/count, n = frame-age*1.65, k = Math.floor(n), t = n-k;
      const pitch = arc[k]*(1-t)+arc[k+1]*t, turn = yaw[k]*(1-t)+yaw[k+1]*t;
      const reach = radius*Math.cos(pitch);
      const h = -41+Math.min(1,Math.max(-1,(n-EDGE.strike)*.24))*13;
      const x = Math.round(ox+sign*(h+reach*Math.cos(turn)));
      const y = Math.round(oy-.86*radius*Math.sin(pitch)+.52*reach*Math.sin(turn));
      if(age>.6 && i%4===0)continue;
      col.hex(x,y,steel[age>.7?4:6]);
      if(radius===81&&age<.5)col.hex(x+sign,y,steel[7]);
    }
  }
  const edgeOn=u===0||u===1;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=x+y*W, color=p[i], dx=(x-ox)*sign;
    const edge=(frame-12)*19-77-dx+Math.sin(Math.floor(y/3)*12.42)*6;
    if(frame>12&&edge>0)continue;
    if(!color){
      if(p[i-1]||p[i+1]||p[i-W]||p[i+W])col.hex(x,y,edgeOn?'#fffced':ink);
      continue;
    }
    const glint=u>=0&&u<7&&Math.abs(dx-(u*16-47)+(y-oy)*.43)<3;
    col.hex(x,y,(edgeOn&&!p[i+W]||glint||frame>12&&edge>-9)?steel[7]:color);
  }
  return {col,ox,oy};
}
