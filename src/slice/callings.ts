// The first blessing, before you have chosen a path in camp.
import type { Sim } from '../sim/sim';
import { WAY } from '../sim/ways';
import type { Hud } from './hud';
import { HAMMER, hammerPose } from './hammer';

const gold='#eabd4f', ivory='#fff3cf';
const lesson: Record<string, [string,string,string]> = {
  headsman: ['#ff8871', 'Your third strike cuts every marked foe. Cut three for extra damage.', 'Cut marked foes every third strike.'],
  inquisitor: ['#94c6ff', 'Cast Judgment three times. Trap three foes in the triangle to call the hammer.', 'Trap three foes in a Judgment triangle.'],
  shepherd: ['#82e1b5', 'Judgment sends your hounds to a crook. Dash through it to trample foes.', 'Dash through your crook to trample foes.'],
};

function windowArt(H: Hud, i: number, x: number, y: number, hot: boolean) {
  const v=H.v, F=v.a.fx, t=H.in, k=hot?1:.85;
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
    const {up}=hammerPose(frame);
    print(F.gavel.f[0][frame],x-14, y+98-Math.round(Math.max(0,up)*.13), .76);
    if(frame===HAMMER.impact || frame===HAMMER.impact+1)v.rect(x-37,y+98,48,2,ivory);
  } else {
    v.spr(F.crook.f[0][2+Math.floor(t*7)%4],x-6,y+100,0,0,1,3);
    const f=hot?Math.floor(t*13)%8:0, run=v.a.chars.ghound.run.f;
    print(run[6][f],x-24,y+105,.85);
    print(run[2][(f+4)%8],x+22,y+105,.85);
  }
  // Motions stay inside the stone mullions.
  for(let n=0;n<8;n++){
    const u=(t*.36+n*.127)%1, a=1-Math.abs(2*u-1);
    v.rect(x+(n%2?1:-1)*(29+(n*11)%18),y+98-47*u,1,n%3?1:2,ivory,a);
  }
}

export function callings(H: Hud,S: Sim) {
  const {v,W}=H, h=H.H, cx=W>>1, pad=H.dev==='pad';
  const wide=W>=478 && h>=314, gap=wide?10:5, w=wide?150:Math.min(350,W-12);
  const ch=wide?230:Math.min(87,Math.floor((h-77)/3)), cy=wide?Math.round((h-ch)/2)+7:38;
  H.dim(.84*Math.min(1,H.in*5));
  v.big('CHOOSE A PATH',cx,wide?cy-49:7);
  if(wide) v.text('Each path comes with a blessing. Change paths in camp.',cx,cy-24,'#e5d7bc',1);
  S.offers.forEach(({calling,boon},i)=>{
    const id=calling!, name=WAY.get(id)!.name, [color,how,brief]=lesson[id];
    const x=wide?cx+(i-1)*(w+gap)-(w>>1):cx-(w>>1), X=x+(w>>1);
    const pos=cy+(wide?0:i*(ch+gap)), hot=(H.btn('card'+i,x,pos,w,ch)||H.sel===i)&&H.ready;
    const y=pos+Math.round(34*(1-Math.min(1,Math.max(0,(H.in-.05*i)/.32)))**3)-(wide&&hot?3:0);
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
      if(!small || copy.length*10+35<=ch)v.text(boon!.name,L,y+ch-15,gold);
    }
    if(!pad && wide) v.name(String(i+1),x+12,y+11,hot?ivory:gold);
  });
  const foot=wide?cy+ch+10:cy+3*ch+15;
  if(H.ready){
    H.button('reroll','{r}Stay a knight',cx+(pad?4:-63),foot,126);
    if(pad) H.button(H.sel<0?'choose':'card'+H.sel,H.sel<0?'{Left stick}Choose':'{ok}Choose',cx-120,foot,116,20,H.sel>=0);
  }
}
