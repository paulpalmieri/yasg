// Four windows above the path cards. All the lead, stone and gilt is drawn at game resolution.
import { Img } from '../png.ts';
import type { Fx } from '../fx.ts';
import type { P } from '../cel.ts';
import { Work } from './frames.ts';
const BONE = ['#4a4030', '#978a66', '#d8cda2', '#f8f2d6'];
const GLASS = ['#1d1540', '#443a8c', '#7a6ed2', '#bab3f4', '#f2efff'];
const GRAVE = ['#12343a', '#246a5c', '#4fae8c', '#9be8c4', '#eafff2'];
const RUST = ['#35160f', '#7d381d', '#bb6936', '#e6a065'];
const SILVER = ['#363b52', '#7d85a2', '#c6ccde', '#ffffff'];
const panes = [
  ['#200e18','#3a101e','#64162b','#96223a','#c13946','#fb6e52','#ffb56a'],
  ['#11132c','#1a2050','#293377','#364dad','#477ed8','#80c1ff','#ebe4ff'],
  ['#0d191b','#103133','#15504c','#1a7261','#38a07a','#6ace91','#e5e595'],
  ['#14121f','#2a2646','#443d78','#6a5fb4','#a9a7e6','#dfe2ff','#ffffff'],
];
const ink='#0b0810', gilt=['#27171c','#513327','#8e5c30','#d7a455','#fff2ab'];
export function lancet(k:number):Fx {
  const col=new Img(133,114), pane=panes[k];
  function dot(x:number,y:number,c:string){ col.hex(66+x,y,c); }
  function line(x:number,y:number,u:number,v:number,c:string,w=1){
    const l=Math.max(1,Math.abs(x-u),Math.abs(y-v));
    for(let i=0;i<=l;i++) for(let b=0;b<w;b++) for(let j=0;j<w;j++)
      dot(Math.round(x+(u-x)*i/l)+j-(w>>1),Math.round(y+(v-y)*i/l)+b-(w>>1),c);
  }
  // Two circular arcs meet at the crown. A wheel of twelve petals sits inside the ribs.
  for(let y=0;y<112;y++)for(let x=-64;x<=64;x++){
    const a=Math.abs(x), seam=101-Math.hypot(a+40,Math.min(0,y-99));
    if(seam<0)continue;
    const r=Math.hypot(a,y-65), t=Math.atan2(a,65-y), petal=Math.cos(t*12);
    const spoke=Math.floor(t*12/Math.PI), d=seam|0;
    const vein = 31 + 8*petal, ring = Math.abs(r-vein);
    let step = (spoke%3===0?1:0) + (r<vein?3:r<44?2:1);
    if(y>98 || r>49) step--;
    if(r<17) step+=2;
    const lead = (r>9 && Math.abs(Math.sin(t*12))*r<5.4) || Math.abs(r-44)<.75 || Math.abs(r-18)<.8 || ring<1;
    let c=lead?ink:pane[Math.min(6,step)];
    if(!lead && ((ring<2 && r<vein) || (r>42 && r<44))) c=pane[Math.min(6,step+1)];
    if(r>47 && a>38 && Math.min(a%9,9-a%9)<1) c=ink;
    if(d<9) c=[ink,gilt[1],gilt[3],gilt[1],ink,gilt[1],gilt[2],ink,ink][d];
    dot(x,y,c);
  }
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const x=s*(56+i);
      line(x,77,x,111,[ink,gilt[2],ink,gilt[1],gilt[3],gilt[1],gilt[0],ink][i]);
    }
    for(const y of [81,85,104,108]) {
      line(54*s,y,65*s,y,ink,3); line(54*s,y,65*s,y,gilt[y===81||y===104?3:2]);
    }
    for(const [x,y] of [[60,74],[41,41],[26,29],[46,64],[48,93]]) {
      const w=x===60?3:1;
      for(let j=-w;j<=w;j++)line((x+j)*s,y-(w-Math.abs(j))*2,(x+j)*s,y+(w-Math.abs(j))*2,gilt[j===0?4:2]);
    }
  }
  line(-65,110,65,110,gilt[2],3);line(-66,111,66,111,ink);
  line(-55,109,55,109,gilt[3]);
  line(0,0,0,18,ink,3);line(-5,7,5,7,ink,3);
  line(0,1,0,16,gilt[3]);line(-5,7,5,7,gilt[3]);line(0,5,0,9,gilt[4],2);
  return {col,ox:66,oy:0};
}

// Broad, square-tipped executioner's sword, at rest on its point.
export function executioner():Fx {
  const col = new Img(67,100);
  const steel=[ink,'#252436','#4e526c','#8893aa','#cfd6dd','#fff8e6'];
  for(let y=0;y<98;y++)for(let x=-31;x<=31;x++){
    const a=Math.abs(x);
    let c='';
    if(y<8 && a<=Math.min(y+1,5,8-y)) c=gilt[Math.min(4,5-a,Math.max(1,4-Math.abs(x+1)))];
    if(y>=8&&y<=26&&a<4)c=(y===9||y===23)?gilt[3]:a===3?ink:a===2?gilt[1]:((y+x+4)%4<2?'#a33734':'#55192b');
    if(y>28 && y<96 && a<=(y<93?10:103-y)) {
      c=a===10?ink:x===-9||x===1?steel[5]:x<-6?steel[4]:x>7?steel[3]:a<2?steel[2]:x<0?steel[3]:steel[2];
      if(y>37 && y<92 && a<2)c=x===1?steel[3]:steel[1];
      if(y===94||y===95)c=steel[y===95?4:3];
      if(y>76+((a*23+4)%17)&&x<-4)c=x<-7?'#d73c3d':'#7e1326';
      if(y>43&&y<76&&(y+x===53||y+x===56)&&a>1&&a<10)c=steel[x<0?5:3];
    }
    const bend=26+Math.round(7*(a/30)**2);
    if(a<=29 && y>=bend-2 && y<=bend+4)c=[ink,gilt[3],gilt[4],gilt[2],gilt[1],gilt[0],ink][y-bend+2];
    const q=Math.min(a+Math.abs(y-27),Math.abs(a-28)+Math.abs(y-33)+3);
    if(q<9)c=[gilt[4],'#ff9572','#cc3232','#80182e','#3d111d',gilt[4],gilt[2],gilt[1],ink][q];
    if(c)col.hex(x+33,y,c);
  }
  for(let y=0;y<100;y++)for(let x=0;x<67;x++)if(!col.a(x,y)&&[[-1,0],[1,0],[0,-1],[0,1]].some(([u,v])=>col.a(x+u,y+v)===255))col.hex(x,y,ink,254);
  return {col,ox:33,oy:0};
}

type XY=[number,number];
const five=(dark:string,r:string[])=>[dark,...r].slice(0,5);
const corner=(L:XY[])=>L.map(([x,y])=>[x,y,1] as P);
/** How many poses the hand and the mirror have, and how fast they play. The first one is their rest. */
export const POSES=16, POSE_FPS=14;

/** A hand of bone in a rusted gauntlet, breaking out of a grave. It opens wide, closes on nothing, and opens again. */
export function gravehand(f:number):Fx {
  const k=new Work(92,102), c=k.c, bone=five('#2a2318',BONE), rust=five('#1d0b08',RUST), X=46, u=f/POSES*Math.PI*2;
  const grip=(1-Math.cos(u))/2, up=Math.round(grip*3);
  // The light of the grave: flat rays that stand still at rest and climb with the fist.
  const ray=(a:number,l:number,w:number,col:string)=>{ const s=Math.sin(a), q=-Math.cos(a);
    c.part(1,col,corner([[X-4+s*8-w*.4,88],[X+s*l-q*w,88+q*l+s*w],[X+s*(l+7),88+q*(l+7)],[X+s*l+q*w,88+q*l-s*w],[X+4+s*8+w*.4,88]]),1); };
  for(const [a,l] of [[-1.02,40],[-.66,58],[-.3,69],[.06,75],[.4,66],[.76,55],[1.08,37]]) ray(a,l+grip*8,5.4,GRAVE[0]);
  for(const [a,l] of [[-.84,36],[-.47,50],[-.12,60],[.24,57],[.58,46],[.92,32]]) ray(a,l+grip*10,3.2,GRAVE[1]);
  const seg=(L:XY[],w:number)=>{ for(let i=0;i+1<L.length;i++) k.tube(bone,[L[i],L[i+1]],w-i*.55); for(let i=1;i+1<L.length;i++) k.ball(bone,L[i][0],L[i][1],w*.62-i*.2); };
  const finger=(x:number,y:number,a:number,l:number,w:number)=>{ const L:XY[]=[[x,y]]; let b=a*(1.25-grip*.5);
    for(let i=0;i<3;i++) { const n=[l,l*.74,l*.6][i]*(1-grip*[.12,.3,.42][i]); L.push([L[i][0]+Math.sin(b)*n,L[i][1]-Math.cos(b)*n]); b-=a*(.5+grip*1.9)+(a<0?-1:1)*grip*.34; } return L; };
  const y0=72-up, knuckles:[number,number,number,number][]=[[-11,-22,-.52,12.5],[-3.6,-25.6,-.16,15],[4.2,-25.4,.18,14.4],[11.4,-21.6,.54,12]];
  const thumb:XY[]=[[X-7,y0-6],[X-17+grip*3,y0-13],[X-24+grip*9,y0-22],[X-25+grip*15,y0-31+grip*4]];
  seg(thumb,5.4);
  for(const [x,y,a,l] of knuckles) seg(finger(X+x,y0+y,a,l,4.8),4.9);
  for(const [x,y] of knuckles) { k.tube(bone,[[X+x*.55,y0-3],[X+x,y0+y]],4.9); }
  for(const [x,y] of knuckles) k.ball(bone,X+x,y0+y,3.5);
  // The gauntlet: a flared cuff with two bands and a torn strap.
  k.tube(rust,[[X,y0-3],[X,y0+18]],15); k.tube(rust,[[X-9,y0-2],[X+9,y0-2]],5.4); k.tube(rust,[[X-8.6,y0+9],[X+8.6,y0+9]],3.8);
  for(const x of [-7,0,7]) k.ball(bone,X+x,y0-2,1.7);
  // The earth it broke: slabs of turf thrown up on both sides, and a lit crack between them.
  const clod=(L:XY[])=>{ c.part(5,'#0c0908',corner(L),1); c.part(5,'#2b201a',corner(L.map(([x,y])=>[x+(x<X?1:-1),y+1.4])),1); };
  c.part(4,GRAVE[1],corner([[X-21,93],[X-14,85],[X+13,85],[X+22,93]]),1); c.part(4,GRAVE[3],corner([[X-15,92],[X-11,87],[X+10,87],[X+15,92]]),1);
  clod([[X-40,101],[X-38,94],[X-29,86-up],[X-21,83-up],[X-14,90],[X-7,95],[X-10,101]]); clod([[X+40,101],[X+38,93],[X+30,87-up],[X+20,84-up],[X+15,90],[X+8,95],[X+10,101]]);
  clod([[X-14,101],[X-9,93],[X,95.6],[X+9,92.6],[X+15,101]]);
  for(const [x,y,w] of [[-34,93,7],[-27,88-up,7],[23,87-up,8],[31,92,6],[-5,96,6],[3,97,5]]) { k.rect('#4a382a',X+x,y,w,1); k.rect('#6b523c',X+x+1,y-1,w-3,1); }
  for(const [x,y] of [[-31,97],[-20,94],[21,95],[33,98],[-3,99],[27,91]]) k.rect('#130e0d',X+x,y,3,1);
  // Crumbs in the air while it moves.
  if(f) for(const [i,x] of [-30,-19,24,34].entries()) { const h=Math.sin((f+i*3)/POSES*Math.PI)*16; if(h>3)k.rect(i%2?'#4a382a':'#6b523c',X+x,Math.round(88-h),2,2); }
  return {col:edged(k.img()),ox:46,oy:0};
}
/** One dark line round the whole of it, so that it stands clear of the glass. */
function edged(im:Img) {
  for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++)if(!im.a(x,y)&&[[-1,0],[1,0],[0,-1],[0,1]].some(([u,v])=>im.a(x+u,y+v)===255))im.hex(x,y,ink,254);
  return im;
}

/** A tall mirror with two silver spikes crossed behind it. A light goes over the glass, and the spikes slide out. */
export function looking(f:number):Fx {
  const k=new Work(92,102), c=k.c, silver=five('#191a28',SILVER), X=46, u=f/POSES, out=Math.sin(u*Math.PI)*4;
  const spike=(s:number)=>{ const at=(d:number,w:number):XY=>{ const a=.66*s, S=Math.sin(a), C=-Math.cos(a); return [X+S*d-C*w,55+C*d+S*w]; }, D=out;
    const all=[at(57+D,0),at(43+D,3.6),at(40+D,2.2),at(-33+D,2.2),at(-36+D,4.4),at(-46+D,0),at(-36+D,-4.4),at(-33+D,-2.2),at(40+D,-2.2),at(43+D,-3.6)];
    c.part(2,ink,corner(all.map(([x,y])=>[x+(x<X?-1:1)*.9,y+.9])),1); c.part(2,SILVER[1],corner(all),1); const h=s>0?1:-1;
    c.part(2,SILVER[3],corner([at(57+D,0),at(43+D,-3.4*h),at(40+D,-1.9*h),at(-33+D,-1.9*h),at(-36+D,-4*h),at(-46+D,0)]),1); c.part(2,SILVER[2],corner([at(50+D,0),at(42+D,-1.6*h),at(-34+D,-1.4*h),at(-42+D,0)]),1); };
  spike(1); spike(-1);
  const frame=(d:number):XY[]=>[[X,10+d*1.5],[X+15-d,27+d*.4],[X+17-d,48],[X+15-d,74-d*.5],[X+8-d*.5,87-d],[X-8+d*.5,87-d],[X-15+d,74-d*.5],[X-17+d,48],[X-15+d,27+d*.4]];
  c.part(3,GLASS[0],corner(frame(0)),1); const pane=(col:string,L:XY[])=>c.on(3,col,corner(L),1);
  pane(GLASS[1],[[X-20,60],[X+20,16],[X+20,58],[X-20,96]]); pane(GLASS[2],[[X-20,50],[X+8,8],[X+20,14],[X-20,66]]); pane(GLASS[3],[[X-20,38],[X-2,8],[X+3,8],[X-20,46]]); pane('#2f2766',[[X-20,84],[X+20,46],[X+20,66],[X-20,100]]);
  // Someone far away looks back.
  pane(GLASS[0],[[X-3,56],[X,51],[X+3,56],[X+5,70],[X+6,88],[X-6,88],[X-5,70]]); pane('#0a0716',[[X-1.5,57],[X,54],[X+1.5,57],[X+1,60],[X-1,60]]);
  if(f) { const y=-26+u*130; pane(GLASS[4],[[X-20,y+26],[X+20,y-14],[X+20,y-4],[X-20,y+36]]); pane(GLASS[3],[[X-20,y+40],[X+20,y],[X+20,y+3],[X-20,y+43]]); }
  k.tube(silver,[...frame(1),frame(1)[0]],5.2); k.tube(silver,[[X-9,91],[X+9,91]],5); k.tube(silver,[[X-15,97],[X+15,97]],6); k.ball(silver,X-15,97,3.6); k.ball(silver,X+15,97,3.6);
  for(const [x,y] of [[-16,48],[16,48],[-7,87],[7,87]]) k.ball(silver,X+x,y,3);
  // A stone at the crown.
  c.part(6,ink,corner([[X,0],[X+6.5,8],[X,17],[X-6.5,8]]),1); c.part(6,GLASS[2],corner([[X,1.6],[X+5,8],[X,15],[X-5,8]]),1); c.part(6,GLASS[f>3&&f<12?4:3],corner([[X,1.6],[X,15],[X-5,8]]),1); k.rect('#ffffff',X-3,6,2,2);
  return {col:edged(k.img()),ox:46,oy:0};
}
