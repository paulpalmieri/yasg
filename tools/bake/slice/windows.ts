// Three windows above the path cards. All the lead, stone and gilt is drawn at game resolution.
import { Img } from '../png.ts';
import type { Fx } from '../fx.ts';
const panes = [
  ['#200e18','#3a101e','#64162b','#96223a','#c13946','#fb6e52','#ffb56a'],
  ['#11132c','#1a2050','#293377','#364dad','#477ed8','#80c1ff','#ebe4ff'],
  ['#0d191b','#103133','#15504c','#1a7261','#38a07a','#6ace91','#e5e595'],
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
