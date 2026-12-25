// The first blessing, before you have chosen a path in camp.
import type { Sim } from '../sim/sim';
import { WAY } from '../sim/ways';
import type { Hud } from './hud';
import { HAMMER, hammerPose } from './hammer';

const gold='#eabd4f', ivory='#fff3cf';
const lesson: Record<string, [string,string,string]> = {
  headsman: ['#ff8871', 'Your third strike cuts every marked enemy. Cut three for extra damage.', 'Cut marked enemies every third strike.'],
  inquisitor: ['#94c6ff', 'Cast Judgment three times. Trap three enemies in the triangle to call the hammer.', 'Trap three enemies in a Judgment triangle.'],
  gravecaller: ['#82e1b5', 'Enemies you kill leave bodies. Judgment raises them as soldiers who fight for you.', 'Raise the enemies you killed as soldiers.'],
  exorcist: ['#cfc8ff', 'Strikes throw silver bolts that bounce. Judgment leaves a mirror that splits them.', 'Throw bolts that bounce and split.'],
};
/** How far the hand and the mirror are in their motion. They finish it when you look away. */
const pose=[0,0,0,0]; let then=0;

function windowArt(H: Hud, i: number, x: number, y: number, hot: boolean) {
  const v=H.v, F=v.a.fx, t=H.in, k=hot?1:.85, glint=['#ffb09a','#cfe2ff','#9be8c4','#e4deff'][i];
  v.spr(F.card_paths.f[0][i],x,y,0,0,1,3,k,k,k);
  const print=(id:number, X:number,Y:number,s:number)=>{
    const f=v.a.frames[id];
    v.R.print(f,Math.round(X-f[4]*s),Math.round(Y-f[5]*s),Math.round(f[2]*s),Math.round(f[3]*s));
  };
  if(i===0) {
    v.spr(F.card_sword.f[0][0],x,y+11,0,0,1,3);
    const f=Math.floor(t*22)%44;
    if(hot && f<6)v.spr(F.severX.f[0][f],x,y+71,0,0,1,3);
  } else if(i===1) {
    const beat=hot ? Math.floor(t*HAMMER.fps)%62 : 59;
    const frame=beat<=19 ? Math.max(4,beat) : 18;
    const {up,x:shift}=hammerPose(frame);
    print(F.gavel.f[0][frame],x-16+shift*.65, y+98-up*.65, .65);
    if(frame===HAMMER.impact || frame===HAMMER.impact+1)v.rect(x-37,y+98,48,2,ivory);
  } else {
    const A=F[i===2?'card_hand':'card_mirror'], n=A.f[0].length;
    v.spr(A.f[0][Math.floor(pose[i])%n],x,y+(i===2?9:7),0,0,1,3);
  }
  // Motions stay inside the stone mullions.
  for(let n=0;n<8;n++){
    const u=(t*.36+n*.127)%1, a=1-Math.abs(2*u-1);
    v.rect(x+(n%2?1:-1)*(29+(n*11)%18),y+98-47*u,1,n%3?1:2,glint,a);
  }
}

export function callings(H: Hud,S: Sim) {
  const {v,W}=H, h=H.H, cx=W>>1, pad=H.dev==='pad';
  // Four windows beside each other, two rows of two, or a list.
  const wide=W>=600 && h>=314, two=!wide && W>=440, gap=wide?10:6;
  const w=wide?Math.min(150,Math.floor((W-24-gap*3)/4)):two?Math.min(270,Math.floor((W-16-gap)/2)):Math.min(350,W-12);
  const rows=wide?1:two?2:4, ch=wide?230:Math.min(two?120:96,Math.floor((h-72-gap*(rows-1))/rows));
  const cy=wide?Math.round((h-ch)/2)+7:Math.max(32,Math.round((h-36-rows*(ch+gap))/2)+10);
  const n=H.v.a.fx.card_hand.f[0].length, dt=Math.max(0,Math.min(.05,H.in-then))*H.v.a.fx.card_hand.fps; then=H.in;
  H.dim(.84*Math.min(1,H.in*5));
  v.big('CHOOSE A CLASS',cx,wide?cy-49:cy-25);
  if(wide) v.text('Each class comes with a blessing. You can change your class in camp.',cx,cy-24,'#e5d7bc',1);
  S.offers.forEach(({calling,boon},i)=>{
    const id=calling!, name=WAY.get(id)!.name, [color,how,brief]=lesson[id];
    const x=wide?cx+Math.round((i-1.5)*(w+gap)-w/2):two?cx+(i%2?gap>>1:-(gap>>1)-w):cx-(w>>1), X=x+(w>>1);
    const pos=cy+(wide?0:(two?i>>1:i)*(ch+gap)), hot=(H.btn('card'+i,x,pos,w,ch)||H.sel===i)&&H.ready;
    const y=pos+Math.round(34*(1-Math.min(1,Math.max(0,(H.in-.05*i)/.32)))**3)-(wide&&hot?3:0);
    pose[i]=hot?(pose[i]+dt)%n:pose[i]>0?pose[i]+dt<n?pose[i]+dt:0:0;
    H.frame(x,y,w,ch,'#392b22',hot?ivory:gold,hot?'#2a1921':'#0b0810',hot?'gold':'bronze');
    const icon=v.a.fx['i_'+boon!.id].f[0][0];
    if(wide) {
      windowArt(H,i,X,y+5,hot);
      H.v.name(name,X,y+124,hot?ivory:color,1);
      const lines=H.wrap(how,w-20);
      lines.forEach((s,j)=>v.text(s,X,y+143+(3-lines.length)*5+j*11,'#e7e0d1',1));
      v.rect(x+11,y+185,w-22,1,'#674429');
      const left=X-(v.textW(boon!.name)+30)/2;
      v.spr(icon,Math.floor(left),y+192,0,0,1,3);
      v.text(boon!.name,left+30,y+200,gold);
    } else {
      const small=ch<60, L=x+50;
      v.spr(v.a.fx['I_'+WAY.get(id)!.heart.id].f[0][0],x+9,y+(ch>>1)-16,0,0,1,3);
      v.name(name,L,y+8,hot?ivory:color);
      const lines=H.wrap(how,w-63);
      const copy=lines.length*10+38<=ch?lines:H.wrap(brief,w-63);
      copy.forEach((s,j)=>v.text(s,L,y+22+j*10,'#e7e0d1'));
      if(copy.length*10+66<=ch) { v.spr(icon,L,y+ch-34,0,0,1,3); v.text(boon!.name,L+30,y+ch-26,gold); }
      else if(!small || copy.length*10+35<=ch)v.text(boon!.name,L,y+ch-15,gold);
    }
    if(!pad && wide) v.name(String(i+1),x+12,y+11,hot?ivory:gold);
  });
  const foot=wide?cy+ch+10:Math.min(h-24,cy+rows*(ch+gap)+2);
  if(H.ready){
    H.button('reroll','{r}Stay a knight',cx+(pad?4:-63),foot,126);
    if(pad) H.button(H.sel<0?'choose':'card'+H.sel,H.sel<0?'{Left stick}Choose':'{ok}Choose',cx-120,foot,116,20,H.sel>=0);
  }
}
