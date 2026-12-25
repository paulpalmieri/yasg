// A foreshortened, octagonal war hammer. Paint actual faces at each pose,
// including the recessed panels, the gilt ribs and the leather on the haft.
import { Img } from '../png.ts';
import { HAMMER, hammerPose } from '../../../src/slice/hammer.ts';
import type { Fx } from '../fx.ts';
import { GILT } from './court.ts';
type V = [number,number,number];
const iron=['#0a0810','#191725','#323142','#53586e','#8d93a4','#dfe4ea'];
const wood=['#120a0c','#291418','#512324','#77372b','#b96939','#ffd989'];
const brass=['#120a0c','#3d2214','#78411c','#b57529','#f2bf57','#fff1a4'];
const gold=GILT;
export function gavel(frame:number):Fx {
  const {tilt,yaw,fade}=hammerPose(frame), d=frame-HAMMER.impact;
  const W=200,H=176,ox=86,oy=138,col=new Img(W,H);
  const depth=new Float32Array(W*H).fill(-Infinity), ink:string[]=[];
  const cg=Math.cos(tilt),sg=Math.sin(tilt),cy=Math.cos(yaw),sy=Math.sin(yaw);
  const project=([x,h,z]:V):V=>{
    const a=x*cg-h*sg,b=x*sg+h*cg,c=z*cy-a*sy;
    return [ox+a*cy+z*sy,oy-.81*b+.58*c,.58*b+.81*c];
  };
  function face(color:string,...points:V[]) {
    const p=points.map(project),[ax,ay,az]=p[0];
    for(let i=2;i<p.length;i++){
      const [bx,by,bz]=p[i-1],[cx,cy,cz]=p[i], det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
      if(Math.abs(det)<.01)continue;
      const r=Math.ceil(Math.max(ax,bx,cx)), bottom=Math.ceil(Math.max(ay,by,cy));
      for(let y=Math.floor(Math.min(ay,by,cy));y<bottom;y++)
        for(let x=Math.floor(Math.min(ax,bx,cx));x<r;x++){
          const u=((x+.5-ax)*(cy-ay)-(y+.5-ay)*(cx-ax))/det;
          const v=((y+.5-ay)*(bx-ax)-(x+.5-ax)*(by-ay))/det;
          if(u<-.00001||v<-.00001||u+v>1.00001)continue;
          const j=x+y*W,z=az+(bz-az)*u+(cz-az)*v;
          if(z>=depth[j]-.0001){depth[j]=z;ink[j]=color;}
        }
    }
  }
  // Loft between two bevelled squares. Along the haft the rings are octagonal.
  function band(h:number,t:number,r:number,s:number,pal:string[],haft=false) {
    const section=(b:number,a:number):V[]=>{
      const k=a*(haft?.42:.72);
      return [[-k,a],[k,a],[a,k],[a,-k],[k,-a],[-k,-a],[-a,-k],[-a,k]]
        .map(([x,z])=>haft?[b,28+x,z]:[x,b,z]);
    };
    const a=section(h,r),b=section(t,s),bevel=Math.sign(r-s);
    face(pal[1],...a);face(pal[4],...b);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      const l=(haft?[3,4,5,4,3,1,1,2]:[2,2,1,1,1,2,3,4])[i];
      face(pal[Math.max(1,Math.min(5,l+bevel))],a[i],a[j],b[j],b[i]);
    }
  }
  // The dark of each joint is cut into the silhouette.
  band(12,44,16,16,iron);
  for(const [a,b,r,s,p] of [
    [0,3,19,21,iron],[3,7,21,21,iron],[7,9,21,22,gold],[9,12,22,22,gold],[12,14,22,18,gold],
    [14,16,18,16,iron],[40,42,16,18,iron],[42,44,18,21,brass],[44,47,21,21,gold],
    [47,49,21,19,gold],[49,53,19,19,iron],[53,56,19,15,iron],[56,57,12,11,brass],
    [57,59,8,7,iron],[59,60,5,4,gold]
  ] as const) band(a,b,r,s,p);
  for(const [a,b,r,s,p] of [
    [14,22,10,9,iron],[21,25,10,9,gold],[25,32,8,6,brass],[32,86,5,5,wood],
    [33,36,7,7,gold],[48,51,6,6,brass],[78,82,6,7,gold],[82,86,6,8,iron],
    [86,89,8,8,gold],[89,95,8,2,brass]
  ] as const) band(a,b,r,s,p,true);
  for(let i=0;i<6;i++)band(52+i*4,54+i*4,5.6,5.6,iron,true);
  // A pair of chapel doors. One carries the cross, the other a pointed arch.
  for(const front of [true,false]){
    const panel=(z:number,c:string,...p:[number,number][])=>face(c,...p.map(([x,h]):V=>front?[x,h,z]:[-z,h,x]));
    const bar=(z:number,c:string,l:number,b:number,r:number,t:number)=>panel(z,c,[l,b],[r,b],[r,t],[l,t]);
    const arch=(z:number,r:number,b:number,t:number,c:string)=>panel(z,c,[-r,b],[r,b],[r,t-6],[0,t],[-r,t-6]);
    for(const s of [-1,1]){
      const x=s*11;
      bar(16.2,iron[0],x-2,14,x+2,43);
      bar(16.3,brass[front?3:4],x-1,15,x+1,42);
      for(const h of [17,39])bar(16.5,gold[4],x-1,h,x+1,h+2);
    }
    arch(16.4,9,16,42,iron[0]);arch(16.5,8,17,41,brass[3]);arch(16.6,7,18,39,iron[1]);
    if(front){
      bar(17,gold[3],-1.6,19,1.6,36);bar(17.1,gold[3],-6,28,6,31);
      bar(17.2,gold[5],-1,21,.2,35);bar(17.3,gold[5],-5,30,5,31);
      panel(17.5,gold[4],[0,26],[3,29],[0,33],[-3,29]);
    } else for(const i of [-4,0,4]) {
      bar(17,iron[3],i-1,19,i+1,i?31:35);bar(17.1,iron[4],i-1,20,i,i?30:34);
    }
    for(const h of [10,45])for(const x of [-10,0,10]){
      bar(22.1,brass[1],x-1.5,h-1.5,x+1.5,h+1.5);bar(22.2,gold[4],x-1,h,x+1,h+1.5);
    }
  }
  const spark=(d===0||d===1);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=x+y*W,c=ink[i],rim=!ink[i-1]||!ink[i+1]||!ink[i-W]||!ink[i+W];
    // Unmake the hammer from its finial to its foot in angular chips of light.
    const edge=(y-oy+103)+Math.sin(Math.floor(x/4)*4.7)*5-fade*139;
    if(fade>0&&edge<0)continue;
    if(!c){
      if(![i-1,i+1,i-W,i+W].some(j=>ink[j]))continue;
      col.hex(x,y,spark?gold[4]:iron[0]); continue;
    }
    const hot=fade>0&&edge<8 || spark&&y>oy-8 || d===0&&rim;
    const glint=(d>=3&&d<10&&Math.abs(x-ox+(y-oy)*.32+58-(d-3)*13)<2);
    col.hex(x,y,hot?gold[5]:glint&&c!==iron[0]?(iron.includes(c)?iron[4]:gold[4]):c);
  }
  return {col,ox,oy};
}
