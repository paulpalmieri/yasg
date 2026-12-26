// The museum owns a camera, a clock and a separate theatre. The player's
// simulation, its random sequence and its transient effects all wait outside.
import { View, LOOK } from './view';
import { Hud } from './hud';
import { Stage } from '../sim/stage.ts';
import { PLACES } from '../sim/places.ts';
import { SPOTS } from '../sim/camp.ts';
import { TRIMS } from './sizes.ts';
import { displayKey, exhibits, ink, Lens, matches, titles, wings, type Exhibit } from './exhibits.ts';
import { cap, typed } from './pads';

const gold='#ecc578', ivory='#f3e7c7', dim='#aba2a0', shade='#0b0910', rule='#584035';
const mod=(n:number,d:number)=>((n%d)+d)%d;
const clamp=(x:number,l:number,r:number)=>Math.max(l,Math.min(x,r));
const speeds=[1,.5,.25,2];
const layers=['Lit','Paint','Normals','Shadow'];
const step=1/60;
const studio:typeof LOOK={...LOOK,ambient:[.94,.96,1.08],vignette:.25};

export class Museum {
  private v: View;
  private h: Hud;
  private halls: ReturnType<typeof exhibits>;
  private all: Exhibit[];
  private floor=new Lens();
  private closeup=new Lens();
  private endX: number;
  private endY: number;
  private wing=0;
  private focus: Exhibit|null=null;
  private scene: Stage|null=null;
  private ticks=0;
  private elapsed=0;
  private time=0;
  private debt=0;
  private paused=false;
  private speed=0;
  private direction=1;
  private layer=0;
  private drag: {x:number;y:number;atX:number;atY:number;id:string;moved:boolean}|null=null;
  private looking=false;
  private query='';
  private results: Exhibit[]=[];
  private choice=0;
  private announce: (s:string)=>void;
  private exit: ()=>void;

  constructor(source: View, say: (s:string)=>void, exit: ()=>void) {
    this.announce=say; this.exit=exit;
    this.v=new View(source.R,source.a,source.snd);
    this.h=new Hud(this.v);
    this.v.quiet=true; this.v.shakeOn=0;
    this.v.mood=source.mood; this.v.air=source.air; this.v.parts=source.parts; this.v.finish=source.finish;
    this.halls=exhibits(source.a); this.all=this.halls.flatMap(h=>h.pieces);
    this.endX=Math.max(...this.halls.map(h=>h.x+h.w));
    this.endY=Math.max(...this.halls.map(h=>h.y+h.h));
    this.jump(0);
    say('Museum. Wheel to zoom, drag to move, click an exhibit to inspect it. Press slash to search or Tab to return.');
  }
  private get lens(){return this.focus?this.closeup:this.floor;}
  private get hammer(){return this.focus?.entry?.id==='n_hammer';}
  private get cx(){return this.h.W/2;}
  private get cy(){return this.h.H/2;}
  private get rows(){return Math.max(1,Math.min(11,Math.floor((this.h.H-100)/17)));}
  private get first(){return Math.max(0,Math.min(this.results.length-this.rows,this.choice-(this.rows>>1)));}
  private jump(n:number) {
    this.back(); this.wing=n;
    const c=this.floor;
    if(n<0) {
      c.x=this.endX/2; c.y=this.endY/2;
      c.k=Math.min((this.h.W-30)/this.endX,(this.h.H-98)/this.endY);
    } else {
      const h=this.halls[n];
      // Start with the knight and the whole roster in the same row.
      if(n===0) {
        c.k=clamp(Math.min((this.h.W-18)/h.w,(this.h.H-84)/428),.49,1.35);
        c.x=h.x+Math.min(h.w/2,(this.cx-10)/c.k);
      } else {
        c.k=clamp(Math.min((this.h.W-18)/640,(this.h.H-96)/275),.46,1.35);
        c.x=h.x+(this.cx-10)/c.k;
      }
      c.y=h.y+(this.cy-43)/c.k;
    }
  }
  private back() {
    this.focus=null; this.scene=null; this.looking=false; this.layer=0;
    this.v.look=null; this.drag=null;
  }
  private inspect(p: Exhibit) {
    this.back(); this.focus=p; this.wing=p.wing;
    this.closeup=new Lens();
    this.closeup.k=p.entry?1:Math.min(12,Math.max(.05,Math.floor(10*Math.min((this.h.W-48)/p.w,(this.h.H-112)/p.h))/10));
    this.direction=p.track.f.length>1 && p.wing!==8 ? 1:0;
    this.replay(); this.announce(p.label+'. '+p.group+'. Escape returns to the floor.');
  }
  private replay() {
    this.elapsed=this.debt=0;
    if(this.focus?.entry) this.resetScene();
  }
  private resetScene() {
    const v=this.v,p=this.focus!,s=this.scene=new Stage(p.entry!,p.tier);
    this.ticks=0;
    v.reset(); v.quiet=true; v.aiming=false;
    v.numbersOn=!this.hammer;
    if(p.key==='scene.camp') {
      s.S.camp=true; s.S.wild=false;
    }
    if(p.key==='scene.globe') this.h.globe.reset();
    const k=p.place;
    if(k) {
      const parts=PLACES[k].parts.map(p=>({...p,at:-1,a:0,m:1}));
      s.S.places=()=>[{s:{k,x:0,z:0,m:1},parts}];
    }
  }
  private tickScene() {
    const v=this.v,s=this.scene!;
    this.ticks++;
    if(v.stop>0){v.stop-=step;return;}
    const take=s.take;
    s.step(step);
    // Restart from the same seed. A backwards step counts hit stop too.
    if(take!==s.take || (this.hammer && s.t>=2.6)) {this.resetScene();return;}
    if(s.S.camp) v.yard.tick(step,s.S,SPOTS[Math.floor(s.t/2)%SPOTS.length].id);
    if(this.focus?.key==='scene.globe') {
      const p=s.S.p, t=s.t%6;
      p.hp=p.max*(t<1?1:t<2?.55:t<4?.18:.68);
      p.ward=t>4.5?p.max*.3:0;
      p.xp=p.need*t/6;
      this.h.globe.tick(step,s.S);
    }
    v.update(step,s.S);
    if(this.hammer) v.nums.length=0;
  }
  private impact() {
    if(!this.hammer) return;
    this.replay(); this.paused=true;
    for(let i=0;i<180;i++) {
      this.tickScene();
      if(this.scene!.S.law.mauls.some(m=>m.down)) break;
    }
  }
  private turn(d:number) {
    if(this.focus) this.direction=mod(this.direction+d,this.focus.track.f.length);
    else this.direction=mod(this.direction+d,24);
  }
  private frame(d:number) {
    this.paused=true; this.debt=0;
    if(this.scene) {
      if(d>0) this.tickScene();
      else {
        const to=this.ticks-1;
        this.replay();
        for(let i=0;i<to;i++) this.tickScene();
      }
    } else if(this.focus) {
      const {fps,n}=this.focus.track;
      this.elapsed=mod(Math.floor(this.elapsed*fps+.00001)+d,n)/fps;
    } else this.time=Math.max(0,this.time+d/12);
  }
  tick(dt:number, keys:Set<string>) {
    if(this.looking) return;
    const held=(k:string,a:string)=>Number(keys.has('Key'+k)||keys.has('Arrow'+a));
    const dx=held('A','Left')-held('D','Right'),dy=held('W','Up')-held('S','Down');
    if(dx||dy) this.lens.pan(dx*dt*240,dy*dt*240);
    const c=this.floor;
    c.x=clamp(c.x,0,this.endX); c.y=clamp(c.y,0,this.endY);
    if(this.paused) return;
    const d=dt*speeds[this.speed]; this.time+=d; this.elapsed+=d;
    if(this.scene) {
      this.debt+=d;
      while(this.debt>=step) { this.tickScene(); this.debt-=step; }
    }
  }
  wheel(x:number,y:number,delta:number) {
    if(this.looking){this.choose(Math.sign(delta));return;}
    const factor=Math.exp(-clamp(delta,-240,240)*.0028);
    this.lens.zoom(factor,x-this.cx,y-this.cy);
  }
  down(x:number,y:number) {
    this.drag={x,y,atX:x,atY:y,id:this.h.hit(x,y),moved:false};
  }
  move(x:number,y:number) {
    const d=this.drag;
    if(!d || this.looking) return;
    if(!d.moved && Math.hypot(x-d.atX,y-d.atY)<2) return;
    d.moved=true;
    if(d.id.startsWith('frame.')) {
      const id=this.h.hit(x,y); if(id.startsWith('frame.')) this.action(id);
    } else this.lens.pan(x-d.x,y-d.y);
    d.x=x;d.y=y;
  }
  up(x:number,y:number) {
    const d=this.drag;this.drag=null;
    if(d && !d.moved && d.id===this.h.hit(x,y)) this.action(d.id);
  }
  cancel(){this.drag=null;}
  private search() {
    const q=this.query.trim().toLowerCase();
    this.results=this.all.filter(p=>matches(p,q));
    // Exact names first, then playable scenes, then the pieces they use.
    const rank=(p:Exhibit)=>displayKey(p.key).toLowerCase()===q?0:p.label.toLowerCase().replace(/^the /,'')===q?(p.entry?1:2):p.entry?3:4;
    if(q) this.results.sort((a,b)=>rank(a)-rank(b));
    this.choice=0;
  }
  private choose(d:number) { this.choice=clamp(this.choice+d,0,Math.max(0,this.results.length-1)); }
  private neighbour(d:number) {
    if(!this.focus) return;
    const a=this.halls[this.focus.wing].pieces;
    this.inspect(a[mod(a.indexOf(this.focus)+d,a.length)]);
  }
  private action(id:string) {
    const [cmd,arg]=id.split('.');
    switch(cmd) {
      case 'exit': this.exit(); break;
      case 'map': this.jump(-1); break;
      case 'wing': this.jump(+arg); break;
      case 'back': this.back(); break;
      case 'pause': this.paused=!this.paused; break;
      case 'speed': this.speed=(this.speed+1)%speeds.length; break;
      case 'hammer': this.inspect(this.all.find(p=>p.entry?.id==='n_hammer')!); break;
      case 'impact':this.impact();break;
      case 'find': this.looking=true;this.query='';this.search();break;
      case 'close': this.looking=false; break;
      case 'open': this.inspect(this.all[+arg]); break;
      case 'result': {
        const p=this.results[+arg]; if(!p) break;
        this.floor.x=p.x;this.floor.y=p.y;this.floor.k=1; this.inspect(p);break;
      }
      case 'face':this.turn(+arg);break;
      case 'next':this.neighbour(+arg);break;
      case 'layer':this.changeLayer();break;
      case 'step':this.frame(1);break;
      case 'frame':this.paused=true; this.elapsed=+arg/this.focus!.track.fps;break;
      case 'play':this.paused=false; this.replay();break;
    }
  }
  private changeLayer() {
    const p=this.focus;
    if(!p || p.entry) return;
    const f=this.v.a.frames[p.track.f[0][0]];
    const count=p.ground?3:f[1]>=8192?2:f[8]?4:3;
    this.layer=(this.layer+1)%count;
  }
  key(e: KeyboardEvent) {
    const k=e.code.startsWith('Digit')?e.code.slice(-1):typed(e);
    if(k==='tab'){this.exit();return;}
    if(this.looking) {
      if(k==='escape') this.looking=false;
      else if(k==='enter') this.action('result.'+this.choice);
      else if(k==='arrowup'||k==='arrowdown') this.choose(k==='arrowup'?-1:1);
      else if(k==='backspace'){this.query=this.query.slice(0,-1);this.search();}
      else if(e.key.length===1 && this.query.length<38){this.query+=e.key;this.search();}
      return;
    }
    if(k==='escape') {if(this.focus)this.back();else this.exit();}
    else if(k==='/'||e.code==='Slash'||k==='f')this.action('find');
    else if(k==='home'||k==='0')this.jump(-1);
    else if(/^[1-9]$/.test(k))this.jump(+k-1);
    else if(k===' ')this.action('pause');
    else if(k==='q'||k==='e')this.turn(k==='q'?-1:1);
    else if(k==='.'||k===','||e.code==='Period'||e.code==='Comma')this.frame(e.code==='Comma'||k===','?-1:1);
    else if(k==='r')this.action('play');
    else if(k==='l')this.changeLayer();
    else if(k==='['||k===']')this.neighbour(k==='['?-1:1);
    else if(k==='h')this.action('hammer');
    else if(k==='+'||k==='='||k==='-')this.wheel(this.cx,this.cy,k==='-'?100:-100);
  }

  private caption(s:string, w:number) {
    if(this.v.textW(s)<=w)return s;
    let n=s.length;
    while(n && this.v.textW(s.slice(0,n)+'..')>w)n--;
    return n?s.slice(0,n)+'..':'';
  }
  private frameOf(p:Exhibit) {
    const {n,f,fps}=p.track;
    const t=this.focus===p?this.elapsed:this.time;
    const index=Math.floor(t*fps+.00001)%n, face=mod(this.direction,f.length);
    return {index,face,f:this.v.a.frames[f[face][index]]};
  }
  private paint(p:Exhibit,x:number,y:number,k:number) {
    const {R}=this.v;
    const f=p.ground?[0,0,1024,1024,0,0]:this.frameOf(p).f;
    const shadow=this.layer===3, n=shadow?6:0;
    // The focus and every thumbnail share the original registration point.
    const u=x-(p.left+p.w/2+f[n+4])*k, v=y-(p.top+p.h/2+f[n+5])*k;
    const draw=(j:number,X:number,Y:number) => {
      const l=Math.round(X), t=Math.round(Y);
      R.print(f,l,t,Math.max(1,Math.round(X+f[j+2]*k)-l),Math.max(1,Math.round(Y+f[j+3]*k)-t),j===6,/^ren[td]_/.test(p.key)?'stone':p.key==='coals'?'coals':'');
    };
    if(!this.layer && f[8] && p.wing!==8 && p.wing!==5) draw(6,u+(f[4]-f[10])*k,v+(f[5]-f[11])*k);
    if(!shadow || f[8])draw(n,u,v);
  }
  private room(labels:boolean) {
    const v=this.v,H=this.h,c=this.floor,k=c.k;
    const sx=(x:number)=>Math.round(this.cx+(x-c.x)*k),sy=(y:number)=>Math.round(this.cy+(y-c.y)*k);
    let at=0;
    for(const hall of this.halls) {
      const {x,y,w,h,wing,pieces}=hall,base=at; at+=pieces.length;
      const X=sx(x),Y=sy(y),r=sx(x+w),b=sy(y+h),color=ink[wing];
      if(r<0||b<0||X>H.W||Y>H.H)continue;
      const far=k<.19;
      if(!far&&c.x>=x&&c.x<=x+w&&c.y>=y&&c.y<=y+h) this.wing=wing;
      if(labels) {
        v.rect(X,Y,r-X,1,color,.7);
        if(far) {
          const label=r-X>v.textW(wings[wing])+12?wings[wing]:String(wing+1);
          const cy=(Y+b)>>1;
          v.rect(X,cy-8,r-X,16,shade,.92);
          v.text(label,(X+r)>>1,cy-4,color,1);
          H.btn('wing.'+wing,X,Y,r-X,b-Y);
        } else {
          const t=Y+Math.round(20*k)-4;
          v.name(titles[wing],X+5,t,color);
          if(r-X>240)v.text(pieces.length+' exhibits',r-5,t,dim,2);
        }
      } else {
        v.rect(X,Y,r-X,b-Y,'#14121c',far?.95:.73);
        if(!far) v.rect(X,Y,r-X,Math.round(38*k),shade,.9);
      }
      for(let j=0;j<pieces.length;j++){
        const p=pieces[j],s=p.size*k,X=sx(p.x),Y=sy(p.y),l=Math.round(X-s/2),top=Math.round(Y-s/2);
        if(l>H.W||l+s<0||top>H.H||top+s<0)continue;
        const id='open.'+(base+j), hot=this.h.hot===id, signed=!far && s>=(wing===0?43:53);
        if(!labels){
          if(!far) {
            v.rect(l+2,top+2,Math.round(s)-4,Math.round(s)-4,hot?'#644427':'#100f19',.77);
            if(signed)v.rect(l+6,top+Math.floor(s)-19,Math.round(s)-12,1,hot?color:rule,.6);
          }
          if(s<3.5) { v.rect(X,Y,1,1,color,.8);continue; }
          const sc=Math.min(k*(wing===0?1.32:wing===8?2.4:2),s*.86/p.w,(s-(signed?24:s*.15))/p.h);
          if(!p.ground)this.paint(p,X,Y-(signed?8:0),sc);
          else v.R.tile(v.a.tex,X,Y,sc);
        }else if(!far){
          H.btn(id,l,top,Math.round(s),Math.round(s));
          if(hot) {
            const n=Math.round(s);
            for(const a of [0,1]) for(const b of [0,1]) {
              v.rect(l+1+a*(n-9),top+1+b*(n-3),7,1,gold);
              v.rect(l+1+a*(n-3),top+1+b*(n-9),1,7,gold);
            }
          }
          if(signed) {
            let label=p.sign??p.label;
            if(wing===0&&!p.sign&&v.textW(label)>s-8) {
              const action=label.slice(p.group.length+1);
              label=action.charAt(0).toUpperCase()+action.slice(1);
            }
            v.text(this.caption(label,s-8),X,top+Math.floor(s)-14,hot?ivory:color,1);
          }
        }
      }
    }
  }
  private button(id:string,label:string,x:number,y:number,w:number,on=false) {
    const v=this.v,hot=this.h.btn(id,x,y,w,17);
    if(on||hot) {
      v.rect(x,y,w,17,hot?'#483323':'#2e241d');
      v.rect(x+1,y+16,w-2,1,gold);
    }
    v.text(label,x+(w>>1),y+5,on||hot?ivory:dim,1);
  }
  private buttons(items:[string,string][],y:number) {
    const gap=this.h.W>520?16:9;
    const widths=items.map(([,label])=>this.v.textW(label)+gap);
    let x=Math.floor((this.h.W-widths.reduce((n,w)=>n+w,0))/2);
    items.forEach(([id,label],i)=>{this.button(id,label,x,y,widths[i]); x+=widths[i];});
  }
  private controls() {
    const v=this.v,H=this.h,{W,H:height}=H, p=this.focus, slim=W<500;
    const top=39, bottom=height-39;
    v.rect(0,0,W,top,shade,.97);v.rect(0,top-1,W,1,rule);
    v.rect(0,bottom,W,39,shade,.97);v.rect(0,bottom,W,1,rule);
    // Hit guards keep the captions and gaps in the two rails above the world.
    H.btn('bar',0,0,W,top); H.btn('bar',0,bottom,W,39);
    v.name('MUSEUM',9,7,gold);
    let left=75;
    const tool=(id:string,label:string)=>{
      const w=v.textW(label)+14;this.button(id,label,left,2,w);left+=w;
    };
    tool(p?'back':'map',p?'Back':'Map');
    tool('find','Find /'); tool('hammer',slim?'Hammer':'Inquisitor hammer');
    this.button('exit','Exit  Tab',W-62,2,57);
    const pct=Math.round(this.lens.k*100)+'%';
    if(left<W-108)v.text(pct,W-68,7,gold,2);
    const width=Math.floor((W-10)/wings.length);
    wings.forEach((s,i)=>this.button('wing.'+i,s,5+i*width,20,width,i===this.wing && (!!p||this.floor.k>=.19)));
    const common:[string,string][]=[['pause',this.paused?'Resume':'Pause'],['speed',speeds[this.speed]+'x']];
    if(p) {
      let detail=displayKey(p.key);
      if(this.scene) detail=p.group+'   '+this.scene.t.toFixed(2)+'s';
      else {
        const {index,face}=this.frameOf(p);
        if(p.track.f.length>1)detail+='   View '+(face+1)+'/'+p.track.f.length;
        if(p.track.n>1)detail+='   '+(index+1)+'/'+p.track.n+'   '+p.track.fps+' fps';
        if(p.track.n>1) {
          const n=p.track.n,w=Math.max(2,Math.min(18,Math.floor((W-20)/n))),x=Math.round((W-w*n)/2);
          v.rect(x-3,bottom-12,w*n+6,12,shade,.9);
          for(let i=0;i<n;i++){
            const l=x+i*w,hot=H.btn('frame.'+i,l,bottom-12,w,12);
            v.rect(l,bottom-8,Math.max(1,w-2),4,i===index?gold:hot?ivory:rule);
          }
        }
      }
      v.text(this.caption(p.label,W*.4),8,bottom+6,ink[p.wing]);
      v.text(this.caption(detail,W*.56),W-8,bottom+6,dim,2);
      const tools:[string,string][]=[['next.-1','Prev'],['next.1','Next'],...common,['play','Replay'],['step','Step']];
      if(this.hammer) tools.push(['impact','Impact']);
      if(!p.entry) {
        if(p.track.f.length>1)tools.push(['face.-1',cap('Q')+' <'],['face.1','> E']);
        tools.push(['layer',layers[this.layer]]);
      }
      this.buttons(tools,bottom+19);
    } else {
      const hot=H.hot.startsWith('open.')?this.all[+H.hot.slice(5)]:null;
      const note=hot?hot.label+'   /   '+displayKey(hot.key):'Wheel to zoom     Drag to pan     Click to inspect';
      v.text(this.caption(note,W-18),W>>1,bottom+6,hot?gold:ivory,1);
      this.buttons([...common,['face.-1','Turn left'],['face.1','Turn right'],['map','Fit all']],bottom+19);
    }
  }
  private finder() {
    const H=this.h,v=this.v,w=Math.min(410,H.W-14),x=(H.W-w)>>1,y=45;
    v.rect(0,0,H.W,H.H,shade,.75);
    H.btn('close',0,0,H.W,H.H);
    const height=44+this.rows*17;
    v.rect(x,y,w,height,rule);v.rect(x+1,y+1,w-2,height-2,shade);
    H.btn('bar',x,y,w,height);
    v.name('Find',x+8,y+9,gold); v.text(this.query+'_',x+44,y+9,ivory);
    v.text(String(this.results.length),x+w-10,y+9,gold,2);
    v.rect(x+7,y+22,w-14,1,rule);
    for(let i=0;i<this.rows;i++) {
      const n=this.first+i,p=this.results[n],t=y+25+17*i;
      if(!p)break;
      const hot=H.btn('result.'+n,x+4,t,w-8,17);
      if(hot||n===this.choice)v.rect(x+4,t,w-8,17,hot?'#4b3221':'#34251c');
      v.text(wings[p.wing],x+9,t+5,ink[p.wing]);
      v.text(this.caption(p.label,w*.43),x+58,t+5,ivory);
      v.text(this.caption(displayKey(p.key),w*.35),x+w-10,t+5,dim,2);
    }
    v.text('Enter to inspect     Esc to close',H.W>>1,y+height-13,dim,1);
  }
  draw(mx:number,my:number) {
    const v=this.v,H=this.h,R=v.R,a=v.a,p=this.focus,c=this.lens;
    R.trim=null;R.over=[-99,-99]; H.btns.length=0; H.sharp=[];
    const ui=()=>{
      this.controls(); if(this.looking)this.finder();
      H.hot=H.hit(mx,my); H.cursor(mx,my,!!H.hot && H.hot!=='bar');
    };
    if(this.scene) {
      const s=this.scene;
      v.look={...s.eye,hx:Math.round(this.cx)-(this.hammer?38:0),hy:Math.round(this.cy)+(this.hammer?30:13)};
      v.draw(s.S,()=>{
        if(p?.key==='scene.globe') {
          v.rect(0,0,H.W,H.H,shade,.96);
          for(const [i,d] of Object.values(TRIMS).entries()) {
            this.h.globe.draw(v,s.S,d,Math.round(this.cx+(i-1)*Math.min(145,H.W/3)-d.hold.w/2),Math.round(this.cy-d.hold.h/2));
          }
        }
        R.inspect(a.tex,c.x,c.y,c.k);ui();
      });
      return;
    }
    R.hidden=null; R.own=null; R.calm=0; R.air=[0,0,0];
    const tex=p?.ground?{...a.tex,col:this.layer===2?a.tex.gn:a.tex.g,nrm:a.tex.gn}
      :this.layer===2?{...a.tex,col:a.tex.nrm}:a.tex;
    const print=()=>this.paint(p!,this.cx-c.x*c.k,this.cy-c.y*c.k,c.k);
    const look=p?v.mood.look:studio;
    const lights=[{x:0,z:0,h:120,r:Math.max(R.W,R.H)*.86,c:v.mood.hero,i:.64}];
    R.frame(tex,[-Math.round(this.cx),-Math.round(this.cy)],look,lights,this.time,[this.cx,this.cy],()=>{
      if(!p)this.room(false);
      else if(this.layer===0)print();
    },()=>{
      if(!p)this.room(true);
      else if(this.layer!==0) { v.rect(0,0,R.W,R.H,this.layer===3?'#b4a893':'#211f28');print(); }
      ui();
    });
  }
}
