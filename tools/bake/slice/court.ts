// The cross on the cap lies on the upper facet. The point and the ferrule are
// parts of one rigid nail. Rock masks the shank as it is driven through the floor.
import { Img } from '../png.ts';
import { SPIKE, nailDepth } from '../../../src/slice/hammer.ts';
import type { Fx } from '../fx.ts';
export const GILT = ['#120a0c', '#5a3410', '#a8641c', '#eab040', '#ffe08a', '#fffbe6'];
const rock=['#0a0811','#201829','#403642','#655860','#a48971'];
export function nail(f: number): Fx {
  const ox=23,oy=96,col=new Img(47,108), depth=nailDepth[f], G=GILT;
  const dot=(x:number,y:number,c:string)=>col.hex(ox+x,oy+y,c);
  const contact=f!==SPIKE.air, bright=f>=1&&f<=3, exit=f>=SPIKE.sink;
  if(contact) {
    for(let i=0;i<7;i++){
      const a=i*2.4, n=5+(i*9)%10;
      for(let j=3;j<n;j++){
        const x=Math.round(j*Math.cos(a)),y=Math.round(j*.52*Math.sin(a))+(j>8?i%2:0);
        dot(x,y,rock[0]);dot(x,y+1,bright?G[4]:rock[2]);
      }
    }
    for(let i=-9;i<=9;i++){
      const d=Math.floor(3.9*Math.sqrt(1-i*i/81));
      for(let j=-d;j<=d;j++)dot(i,j,rock[0]);
      dot(i,-d-1,bright?G[4]:rock[3]);
    }
  } else {
    for(const x of [-9,-7,7,9])for(let y=-76;y<-52+(x%5);y++)dot(x,y,G[Math.abs(x)===7?4:2]);
  }
  function metal(x:number,h:number,t:number) {
    const y=depth-h;
    if(y>0)return;
    const glint=f>=SPIKE.gleam&&f<SPIKE.sink&&Math.abs(h-68+10*(f-SPIKE.gleam)-x*.45)<2;
    dot(x,y,G[t&&((bright&&y>=-11)||glint)?5:t]);
  }
  for(let h=0;h<69;h++){
    const w=Math.min(5,Math.floor(h*.22)+1);
    for(let x=-w;x<=w;x++){
      const edge=Math.abs(x)===w;
      let c=edge?0:x===-w+1?5:x<0?3:x===0?4:x===1?2:1;
      if(h>=35 && h<=39 || h>=56 && h<=61)c=edge?0:h===35||h===56?1:h===39||h===61?5:x<1?4:2;
      if(h>41&&h<54&&Math.abs(x)<2)c=x===0&&h>44&&h<52?5:1;
      metal(x,h,c);
    }
  }
  // Faceted square head with a tiny inset cross, set a quarter turn to the shaft.
  for(let x=-12;x<=12;x++){
    const h=6-Math.round(Math.abs(x)/2);
    for(let j=-h-5;j<=h;j++){
      const edge=Math.abs(x)===12||j===h||j===-h-5;
      const t=edge?0:j< -h? (j===-h-1?5:x<0?2:1) : j>=h-1?5:j<=1-h?3:4;
      metal(x,71+j,t);
    }
  }
  for(let x=-5;x<=5;x++)metal(x,71,2);
  for(let h=68;h<=74;h++)metal(0,h,1);
  metal(-1,72,5);
  if(contact){
    for(const [x,y,w] of [[-8,1,2],[-5,3,2],[4,2,2],[8,0,1],[1,4,1]]){
      for(let i=-w;i<=w;i++)for(let j=Math.abs(i)-w;j<2;j++)
        dot(x+i,y+j,j===1?rock[0]:j===Math.abs(i)-w?(bright?G[4]:rock[4]):rock[i>0?1:2]);
    }
    if(f<6||exit)for(let i=0;i<8;i++){
      const u=exit?f-SPIKE.sink:f-1, x=(i%2?1:-1)*(6+u*2+i%4), y=-Math.round((u+.3)*(5+i%3-u)*.9);
      dot(x,y,G[i%3+3]); dot(x,y+1,rock[2]);
    }
  }
  return {col,ox,oy};
}
