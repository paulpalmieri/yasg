// Low-resolution deferred renderer. Everything is drawn at 1:1 internal pixels, lit in stepped
// bands, then enlarged at an integer scale by default. Only the world can zoom.
import { keyLight, ORIGINAL } from './lighting.ts';
import { Viewport } from './slice/zoom.ts';
import { paintDoor, LEAF_W, LEAF_H } from './slice/doors.ts';
import { fineFor, type Pane, zoomFor } from './slice/sizes.ts';
export interface Light { x: number; z: number; h: number; r: number; c: [number, number, number]; i: number }
export interface Look { ambient: [number, number, number]; edge: [number, number, number]; vignette: number; bands: number; fog: [number, number, number, number]; palette: string[]; sp: number }
export const hex = (s: string): [number, number, number] => { const n = parseInt(s.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
/** Sprites that take no light are on a sheet of their own, which needs no normals. Their row in the atlas starts here, so nobody who draws a sprite has to know. Letters, icons and metalwork are on a third one, further down. */
export const FLAT = 8192, PAGE = 16384; /** And from here on come the pictures of the knight, which are painted while you play. His shadows are on the same sheet. */ export const LIVE = 24576; /** The cards you choose a power from have a sheet of their own, one for each size of window. */ export const DECK = 32768;
const V_FULL = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
//DITHER
/* A body bent by a blow: its feet stay, and every row above them moves by whole pixels, the head the most. b.x is how far at the height of a man, b.y how much shorter he gets. p is a place on the card, foot the row he stands on. */
vec2 bent(vec2 p, float foot, vec2 b){ float h=foot-p.y; return h<=0.||b==vec2(0)?p:vec2(p.x-floor(b.x*pow(h/48.,1.5)+.5), foot-h*48./max(24.,48.-b.y)); }
float bayer(ivec2 p){ int x=p.x&3,y=p.y&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[y*4+x])+.5)/16.; }`;
const F_GROUND = HEAD + `
in vec2 vP; flat in vec2 vS;
uniform sampler2D uC,uN; uniform ivec2 uCam; uniform int uH; uniform int uZn; uniform float uSp; uniform vec4 uZ[192]; layout(location=0) out vec4 a; layout(location=1) out vec4 b; layout(location=2) out vec4 c;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); p.y=uH-1-p.y;
// A negative source means the repeating world. Every other rectangle is a
// piece of paving. Apply the same world-space warning to both surfaces.
 ivec2 w;
 if(vS.x<0.){ ivec2 s=textureSize(uC,0); w=((p+uCam)%s+s)%s; }
 else w=ivec2(vS)+ivec2(vP);
 a=texelFetch(uC,w,0); if(a.a<.5) discard; a.a=1.; b=vec4(texelFetch(uN,w,0).rg,0,1); c=vec4(0,0,0,1);
 // zones: (x,z,angle,kind) (r,half|len,w,progress) (rgb,strength). Drawn on the ground, under every sprite.
 ivec2 wp=p+uCam; vec2 P=vec2(float(wp.x),float(wp.y)/uSp); float d=bayer(wp);
 float fire=1e3; for(int i=0;i<uZn;i++){ vec4 A=uZ[i*3],B=uZ[i*3+1],C=uZ[i*3+2]; int k=int(A.w+.5); vec2 q=P-A.xy; float s=1e3,g=1.; vec2 f=vec2(sin(A.z),cos(A.z)); float al=dot(q,f), of=abs(q.x*f.y-q.y*f.x), l=length(q); if(k==7){ fire=min(fire,l-B.x); continue; }
  if(k==9){ // the Inquisitor's window, a triangle of coloured glass. Corners: A.xy, (A.z,B.x), (B.y,B.z). B.w closes it from its corners to its middle, C.r is how hard it is lit, C.g lets pane after pane fall out, C.b tells one window from another.
   vec2 v1=vec2(A.z,B.x), v2=vec2(B.y,B.z), e1=v1-A.xy, e2=v2-A.xy; float D=e1.x*e2.y-e1.y*e2.x; if(abs(D)<1.) continue; float b1=(q.x*e2.y-q.y*e2.x)/D, b2=(e1.x*q.y-e1.y*q.x)/D, b0=1.-b1-b2, mb=min(b0,min(b1,b2)); if(mb<0.) continue;
   int ei=mb==b0?0:mb==b1?1:2; float L=ei==0?length(v2-v1):ei==1?length(e2):length(e1), hgt=abs(D)/L, rim=mb*hgt, t=1.-3.*mb, fa=(ei==0?b2:ei==1?b0:b1)-mb, fb=(ei==0?b1:ei==1?b2:b0)-mb, u01=fa/max(1e-4,fa+fb), deep=hgt/3.;
   float r1=deep<16.?.5:.62, r2=deep<16.?-1.:.26; int row=t>r1?0:t>r2?1:2; float n=row==0?max(2.,floor(L/27.+.5)):max(1.,floor(L/50.+.5)), u=u01*n, cell=floor(u), ray=row==2?9.:(.5-abs(fract(u)-.5))/n*L*t, ring=min(abs(t-r1),abs(t-r2))*deep, h=fract(sin(dot(vec3(cell+1.,float(row)+C.b,float(ei)*3.+1.),vec3(12.9898,78.233,37.719)))*43758.5453);
   vec3 col; float fc=(cell+.5)/n, order=float(row)*.32+min(fc,1.-fc)*.7, w2; bool lit=B.w>order, lead=min(ray,ring)<1.05, gone=C.g>.02+h*.62, going=C.g>h*.62-.1&&C.g>0.;
   if(rim<1.6){ col=mix(vec3(.92,.66,.24),vec3(1.,.97,.84),C.r); w2=C.g>.5+h*.5?0.:min(1.,B.w*3.); }
   else if(rim<3.||lead){ col=vec3(.045,.03,.06); w2=C.g>.45+h*.4?0.:lit||rim<3.?.9:.35; }
   else if(gone) w2=0.;
   else { int c=int(mod(cell+float(row)*2.+float(ei),4.)); col=c==0?vec3(.12,.26,.78):c==1?vec3(.93,.58,.15):c==2?vec3(.1,.5,.62):vec3(.62,.13,.42); col*=.86+.3*h;
    if(row==2){ vec2 m=P-(A.xy+v1+v2)/3.; bool bar=abs(m.x)<1.8&&abs(m.y)<deep*.42||abs(m.y+deep*.1)<2.6&&abs(m.x)<deep*.26; col=bar?vec3(1.,.86,.46):vec3(.2,.1,.42); }
    if(fract((float(wp.x)+float(wp.y))/19.+h)<.3) col*=1.28; // light lies across the glass in bands
    w2=lit?.66:.12; if(going) col=mix(col,vec3(1.),.55); col=mix(col,mix(col*1.5,vec3(1.,.95,.8),.35+.4*float(row==2)),min(1.,C.r*1.4)); w2=max(w2,C.r*.96)*C.w; if(!lit) w2=.12; }
   if(w2>0.){ a=vec4(mix(a.rgb,col,w2),1); b=vec4(b.rg,mix(b.b,1.,w2),1); } continue; }
  if(k==10){ // a line on the floor, whole or in strokes, in the colour C: from nail to nail, a bolt's beam, and where the great blade would fly
   if(al<0.||al>B.y||of>B.z) continue; float w2=(B.w>=1.?1.:fract((al-B.x)/11.)<.5?1.:0.)*C.w; a=vec4(mix(a.rgb,C.rgb,w2),1); b=vec4(b.rg,mix(b.b,1.,w2),1); continue; }
  if(k==0){ s=l-B.x; g=l/B.x; } else if(k==1){ float an=abs(atan(q.x*f.y-q.y*f.x,al)); s=max(l-B.x,(an-B.y)*max(l,1.)); g=l/B.x; } else if(k==2){ s=max(max(-al,al-B.y),of-B.z); g=al/B.y; } else if(k==3){ s=abs(l-B.x)-B.z; g=0.; } else if(k==6){ s=max(max(-al,al-B.y),of-B.z); g=al/B.y; } else if(k==13){ float u=clamp(al/B.y,0.,1.); s=max(max(-al,al-B.y),of-B.z*(u<.68?.56+.44*u/.68:1.-.4*(u-.68)/.32)); g=al/B.y; } else if(k==14){ s=max(l-B.x,B.y-l); g=(l-B.y)/(B.x-B.y); } else { s=l-B.x; g=2.; }
  if(s>0.) continue; bool edge=s>-1.5;
#if DITHER
  float w2=edge?1.:g<B.w?.5:.17; if(k==3) w2=edge?1.:.6; if(k==4) w2=edge?.8:.12; if(w2*C.w<d) continue; a=vec4(mix(a.rgb,C.rgb,edge?1.:.82),1); b=vec4(.5,.5,1.,1);
#else
  // Drawn, not dotted: a solid rim, an ink line inside it, a flat fill, and a bright line showing how far the blow has charged.
  vec3 col=C.rgb, ink=vec3(.1,.02,.05); float w2=.2; bool threat=k<3||k==13||k==14;
  if(threat){ float sc=k==2||k==13?B.y:k==14?B.x-B.y:B.x; bool done=g<B.w, front=B.w<1.&&abs(g-B.w)*sc<1.; w2=done?.5:.24;
   if(k==2){ if(!done && fract((al+of*.9)/15.)<.3 && s<-4.) w2=.55; } // arrowheads point where a charge will go
   else if(k==13){ float u=al/B.y; if(u>.2&&u<.86&&of<1.1||abs(u-.66)<.8/B.y*2.&&of<B.z*.5) w2=max(w2,.6); } // the shape of a coffin lid, cross and all: what is about to lie here
   else if(k==14&&B.w>=1.){ // it burns: brightest at the censer, dying away behind it
    // three tails, one inside the other, each narrower the further it is behind; round where the censer is
    float back=fract((A.z-atan(q.x,q.y))/6.28319), rr=l-(B.x+B.y)*.5, ah=(1.-back)*6.28319*l; w2=.5; col=vec3(.5,.07,.1);
    #define TAIL(h,len) (ah<h? rr*rr+ah*ah<h*h : abs(rr)<h*sqrt(max(0.,1.-back/len)))
    if(TAIL(15.,.62)){ col=vec3(.82,.13,.13); w2=.66; } if(TAIL(10.,.42)){ col=vec3(1.,.38,.26); w2=.82; } if(TAIL(5.,.24)){ col=vec3(1.,.9,.8); w2=.94; } }
   else { float an=atan(q.x*f.y-q.y*f.x,al), n=k==0?16.:28., lat=abs(fract(an/6.28319*n+.5)-.5)/n*6.28319*l; if(s<-2.5 && (l>B.x*.84 || k==14&&l<B.y+6.) && lat<1.) w2=.85; } // notches count round the rim
   if(front && s<-2.){ w2=1.; col=min(col*1.25+.12,vec3(1)); }
   if(s>-2.6 && !edge){ col=ink; w2=.8; } if(edge) w2=1.; }
  else if(k==3) w2=edge?1.:.7;
  else if(k==6){ // where an arrow will fly: strokes that run toward you, one unbroken line once the aim is locked
   bool lock=B.w>=1.; w2=lock?1.:fract((al-B.x)/13.)<.62?.9:.14; w2*=g<.8?1.:g<.9?.6:.28; if(of>B.z-1.&&!lock) w2*=.5; }
  else if(k==5){ // Wrath's sigil: blades and rings that thin out from the middle as it ages (B.w)
   float n=20., u=(atan(q.x,q.y)+A.z)/6.28319*n, odd=mod(floor(u),2.), lat=(fract(u)-.5)/n*6.28319*l, r1=B.x*(odd>.5?.86:.985), r0=mix(B.x*(odd>.5?.56:.3),r1,B.w), y=(l-r0)/max(1.,r1-r0), hw=B.z*(odd>.5?.6:1.)*(1.-B.w*.6)*min(1.,y*6.)*(1.-y); bool on=y>0.&&y<1.&&abs(lat)<hw, ring=abs(l-B.x*.97)<2.2*(1.-B.w)+.5||abs(l-B.x*.9)<.8||B.w<.5&&abs(l-B.x*.28)<1.2;
   if(on){ w2=1.; col=lat<0.?mix(C.rgb,vec3(1),.6):C.rgb*.72; } else if(ring) w2=1.; else w2=.1*(1.-B.w); }
  else if(k==8){ // Breath of Winter: a line of frost with crystals growing inward from it, and a thin wave that runs out with every breath (B.w)
   float n=floor(B.x*.46), u=(atan(q.x,q.y)+A.z)/6.28319*n, h=fract(sin(mod(floor(u),n)*12.9898)*43758.5453), lat=abs(fract(u)-.5)/n*6.28319*l, deep=(3.5+8.*h*h)*(1.-lat/(2.2+1.6*h))+1.5; bool tooth=-s<deep, run=B.w<1.&&abs(l-B.x*(.2+.8*B.w))<1.;
   w2=edge?1.:tooth?.8:run?.5*(1.-B.w):.06; if(edge) col=mix(C.rgb,vec3(1),.35); else if(tooth) col=-s<deep-1.5?C.rgb*.62:C.rgb*.9;
   if(B.z>0.&&!edge&&!tooth){ // The Long Dark: the floor inside is a night sky that turns slowly, darker further in, with a few stars
    bool in2=l<B.x*.8; if(!run){ col=in2?vec3(.028,.04,.1):vec3(.045,.075,.15); w2=(in2?.8:.62)*B.z; }
    vec2 cs=vec2(cos(A.z*.35),sin(A.z*.35)), t=vec2(q.x*cs.x-q.y*cs.y,q.x*cs.y+q.y*cs.x)/19., c0=floor(t); float h1=fract(sin(dot(c0,vec2(41.3,289.1)))*43758.5453), h2=fract(h1*91.7); vec2 e=(t-c0-vec2(.3+.4*h1,.3+.4*h2))*19.; e.y*=uSp; e=abs(vec2(e.x*cs.x+e.y*cs.y,-e.x*cs.y+e.y*cs.x)); float tw=.5+.5*sin(A.z*9.+h2*40.), arm=h2>.6?1.+2.*tw:.6;
    vec2 m=vec2(sin(A.z*.6),cos(A.z*.6))*B.x*.56, mq=vec2(q.x-m.x,(q.y-m.y)); float R0=max(9.,B.x*.17), moon=max(length(mq)-R0,R0*.86-length(mq-vec2(R0*.42,-R0*.3))); // and a thin moon goes round with them
    if(moon<0.){ col=moon<-1.3?vec3(.93,1.,.98):C.rgb; w2=B.z; } else if(moon<2.2){ col=vec3(.07,.13,.24); w2=.8*B.z; } else if(h1>.62&&l<B.x*.9&&(e.x<.55&&e.y<arm||e.y<.55&&e.x<arm)){ col=max(e.x,e.y)<.6?vec3(.92,1.,1.):C.rgb; w2=B.z*(h2>.6?1.:.55+.45*tw); } } }
  else if(k==11){ // The North Star: six lines of frost and their side branches run out from the middle (B.w). It goes out from its tips
   float u=(atan(q.x,q.y)-A.z)/6.28319*6., th=(fract(u+.5)-.5)/6.*6.28319, x=cos(th)*l, y=abs(sin(th)*l), run=B.x*B.w, far=x/B.x; bool stem=y<mix(2.6,.7,far), arm=false; for(int j=1;j<5;j++){ float at=B.x*(.2*float(j)-.02), len=B.x*(.25-.035*float(j)), t=x-at; if(t>0.&&t<len*.62&&abs(y-t*1.45)<1.2) arm=true; } bool hex=abs(max(x,x*.5+y*.866)-B.x*.13)<1.1;
   if(x>run||!(stem||arm||hex)) w2=0.; else { w2=arm?.8:1.; col=stem&&y<.8?vec3(1.):arm?C.rgb*.8:C.rgb; if(x>run-7.) col=vec3(1.); } }
  else if(k==12){ // a grave torn open. B.y is how wide it is now, B.w how much light is left in it, A.z tells one from another
   float an=atan(q.x,q.y), dep=min(13.,B.x*.3); vec2 q2=q-vec2(0.,dep); float a2=atan(q2.x,q2.y), l2=length(q2);
   #define RAG(t) (1.+.06*sin(t*3.+A.z)+.045*sin(t*7.+A.z*2.3)+.03*sin(t*13.+A.z*3.7))
   float R=B.x*.93*B.y*RAG(an), e=l-R, e2=l2-B.x*.93*B.y*RAG(a2); float h=fract(sin(dot(floor(vec2(an*B.x*.16,A.z)),vec2(12.9898,78.233)))*43758.5453);
   if(e>4.5*h+1.) w2=0.; else if(e>0.){ w2=1.; col=e>4.5*h-.4?vec3(.05,.035,.05):q.y<0.?vec3(.2,.15,.13):vec3(.3,.225,.17); } // clods thrown up round it
   else if(e>-1.6){ w2=1.; col=q.y>0.?vec3(.42,.33,.23):vec3(.08,.055,.06); }
   else if(e2<0.&&l2<1e3&&q.y<R){ /* the bottom, black, with light that crawls */ float s1=sin(q.x*.13+A.z+sin(q.y*.1+B.z)*2.)+sin(q.y*.17-A.z*.7+B.z*1.3); w2=1.; col=vec3(.025,.03,.035); if(s1>1.05) col=mix(col,C.rgb,.42*B.w); if(s1>1.5) col=mix(col,C.rgb,.8*B.w); }
   else { /* the wall you look at: earth in layers, lit from below */ float d2=clamp(e2/dep,0.,1.); w2=1.; col=d2>.72?vec3(.16,.115,.1):d2>.4?mix(vec3(.11,.08,.08),C.rgb,.16*B.w):mix(vec3(.07,.055,.06),C.rgb,.36*B.w); } }
  else w2=edge?.8:.2;
  w2*=C.w; a=vec4(mix(a.rgb,col,w2),1); b=vec4(b.rg,mix(b.b,1.,w2),1);
#endif
 }
 // the steps of a burning elite: however many overlap, one red rim round all of them
 if(fire<0.){ vec3 col=fire>-1.5?vec3(.85,.25,.17):fire>-2.6?vec3(.1,.02,.05):vec3(.48,.09,.08); float w2=fire>-1.5?1.:fire>-2.6?.8:.42; a=vec4(mix(a.rgb,col,w2),1); b=vec4(b.rg,mix(b.b,1.,w2*.9),1); } }`;
const V_SPR = `#version 300 es
layout(location=0) in vec4 dst; layout(location=1) in vec2 src; layout(location=2) in vec4 tint; layout(location=3) in vec4 misc; layout(location=4) in vec2 bend; layout(location=5) in vec4 mark; uniform vec2 uRes; out vec2 vP; flat out vec2 vS; flat out vec4 vT; flat out vec4 vM; flat out vec4 vD; flat out vec2 vB; flat out vec4 vE; out float vY;
// A bent sprite needs room to lean into, so its card is wider and taller than its picture.
void main(){ vec2 q=vec2(gl_VertexID&1, gl_VertexID>>1); float up=max(0.,misc.z-dst.y), side=ceil(abs(bend.x)*pow(up/48.,1.5)), over=ceil(max(0.,-bend.y)*up/48.*1.2); vP=vec2(mix(-side,dst.z+side,q.x),mix(-over,dst.w,q.y)); vec2 p=dst.xy+vP; vS=src; vT=tint; vM=misc; vD=dst; vB=bend; vE=mark; vY=p.y;
 // Enlarged museum prints. Geometry is in screen pixels, sampling stays in
 // original texels. The mark channels carry the unscaled width and height.
 // Mode 12 projects the sprite silhouette from its foot. The source
 // remains in atlas coordinates so this works for the live knight too.
 if(misc.x==12.){
   float height=misc.z-p.y;
   p=vec2(p.x,misc.z)+mark.xy*height;
   vP*=mark.zw/dst.zw;
 }
 else if(misc.x>=6.&&misc.x<12.||misc.x==19.||misc.x==26.){ vP*=mark.xy/dst.zw; vM.x=misc.x-6.; vE=misc.x==19.?vec4(1.1,0.,1.,0.):misc.x==26.?vec4(1.1,1.,0.,0.):vec4(0.); }
 gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0,1); }`;
// misc: mode, flash, footY, who   mode 0 sprite, 1 shadow, 2 solid, 3 glow sprite, 4 one flat colour, 5 a figure of dust, 12 a shadow thrown along the floor, 13 a broken floor, 14 an effect that is stone or dust: it takes the light of the place, 20 burning ground, 21 a body burning away   who: 1 the hero, 2 a foe about to strike or just struck, 3 fire on a body, which hides the hero as the body does, 4 something built or grown. The green of the third target marks the visible knight. The blue says who is in front: 1 a body, .8 a structure, .7 one about to strike, 0 the hero, the ground or an effect
// A broken floor (13) is a plan, not a picture: see rent() in tools/bake/slice/arms.ts. mark x: how far the break has run, 0 to 1.1, y: how hot it still is down there. The tint is the colour of that heat.
// Burning ground (20) is a plan as well: see coals() in tools/bake/slice/fx.ts. mark x: how far out it has caught, 0 to 1.1, y: how hot it is, z: the hour, which makes the embers come and go. The alpha is how much soot lies on the floor, and the floor always shows through it.
// A body that burns away (21) keeps its own drawing: it chars, glows in its dark lines, and embers eat it from the head down. mark x: how much is gone, 0 to 1, y: a number of its own, so no two go alike. The red of the tint is how charred it is.
// mark: what a foe carries, painted on its own body so that it fits every pose. x: how many pixels of frost have climbed up from the feet, y: how many cuts it has, and 8 more if it is cursed, z: how tall it stands, w: the column its feet are on.
const F_SPR = HEAD + `
uniform sampler2D uC,uN,uS,uF,uI,uL,uM,uQ,uG; uniform ivec2 uCam; uniform int uH; in vec2 vP; flat in vec2 vS; flat in vec4 vT; flat in vec4 vM; flat in vec4 vD; flat in vec2 vB; flat in vec4 vE; in float vY; layout(location=0) out vec4 a; layout(location=1) out vec4 b; layout(location=2) out vec4 c;
float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
// Smooth patches, 0 to 1.
float soft(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); float o=i.x+i.y*57.; return mix(mix(h1(o),h1(o+1.),f.x),mix(h1(o+57.),h1(o+58.),f.x),f.y); }
float seep(float x){ float q=x+65., c=floor(q/4.), r=h1(c+9.); return floor(vE.z*(vE.z>45.?.92:.7))-floor((2.-abs(q-c*4.-1.5))*(.4+2.2*r)); }
float rime(float x){ float q=x+64., c=floor(q/5.), r=h1(c); return vE.x+floor((2.5-abs(q-c*5.-2.))*(.8+1.9*r)); }
// What a broken floor is made of, and how much of the floor it hides: the stone and soil of the ground itself. The order is that of M in tools/bake/slice/arms.ts.
const vec4 BROKE[14]=vec4[14](vec4(.06,.07,.09,0.),vec4(.06,.065,.09,.2),vec4(.06,.065,.09,.4),vec4(.105,.11,.145,.94),vec4(.066,.068,.094,.96),vec4(.235,.262,.32,1.),vec4(.15,.165,.21,1.),vec4(.5,.545,.57,.8),vec4(.38,.42,.46,.5),vec4(.45,.495,.52,1.),vec4(.235,.265,.315,1.),vec4(.05,.055,.08,.55),vec4(.44,.45,.47,.3),vec4(.42,.43,.46,.15));
vec4 marked(vec3 raw,vec3 k,float up,float lx){ float glow=0., n=mod(vE.y,8.), l=dot(raw,vec3(.3,.59,.11)), big=vE.z>45.?1.6:1.;
 if(vE.y>=8.){ float e=seep(lx); if(up>=e){ k=l<.09?vec3(.07,.13,.09):l<.24?vec3(.2,.34,.2):l<.46?vec3(.42,.6,.28):vec3(.77,.87,.52); if(up<e+1.) k=vec3(.16,.28,.17); glow=.45; } }
 for(int i=0;i<4;i++){ if(float(i)>=n) break; float cx=floor((i==0?-1.:i==1?2.:i==2?-2.:1.)*big), cy=floor(vE.z*(i==0?.62:i==1?.49:i==2?.36:.75)), w=floor(5.*big), dx=lx-cx, d=up-cy-floor(dx*.5+.5), a=abs(dx);
  if(a<=w&&d<=0.&&d>-(a<w-2.?big*1.6:1.)){ k=d>-1.&&a<w-1.?vec3(1.,.5,.42):vec3(.78,.1,.16); glow=.75; } else if(d<0.&&(dx==-floor(w*.5)&&d>-6.*big||dx==floor(w*.4)&&d>-4.*big)){ k=vec3(.55,.06,.12); glow=.5; } }
 if(vE.x>0.){ float e=rime(lx); if(up<e){ k=l<.09?vec3(.09,.2,.33):l<.24?vec3(.2,.44,.63):l<.46?vec3(.45,.73,.88):vec3(.84,.96,1.); if(up>=min(e,min(rime(lx-1.),rime(lx+1.)))-1.) k=vec3(.93,.99,1.); glow=.34; } }
 return vec4(k,glow); }
// A figure of dust: its own light and shade in five tones of ash, with a little of its colour left. x of vE, if it is not 0: how many pixels of it still stand; the rest has blown away from the top.
vec3 dust(vec3 k,float up,float lx){ float l=dot(k,vec3(.3,.59,.11)); vec3 g=l<.06?vec3(.11,.095,.095):l<.15?vec3(.27,.24,.225):l<.28?vec3(.45,.405,.365):l<.5?vec3(.68,.62,.55):vec3(.84,.79,.7); g=mix(g,k,.2); if(vE.x!=0.){ float q=lx+64., c=floor(q/2.), r=h1(c+5.), e=vE.x+floor(lx*.22)+floor(9.*r*r)-floor(abs(lx)*.12); if(up>=e) discard; /* and a few crumbs just under the break */ float cr=h1(floor(q/2.)*7.3+floor(up/2.)*3.1); if(up>=e-7.&&cr<.34*(up-e+8.)/7.) discard; } return g; }
// What steps back (x of vE, for anything that is not a foe): colours sink the way embers cool. Cream turns amber, amber red, white goes down to slate, and green stays green. A flat colour stays flat.
vec3 sunk(vec3 k){ if(vE.z>0.||vE.x<=0.) return k; k=max(k,vec3(0)); float q=vE.x, w=smoothstep(.0,.14,k.r-k.b)*smoothstep(-.06,.0,k.r-k.g); return pow(k,vec3(1.+q*.5))*(1.-.32*q)*mix(vec3(1),vec3(1.,1.-.28*q,1.-.6*q),w); }
// Is there a gap between two stones of the paving here? The ground is painted in few tones, and only its joints and its soil are this dark.
float joint(ivec2 w){ ivec2 s=textureSize(uG,0); return dot(texelFetch(uG,((w%s)+s)%s,0).rgb,vec3(.3,.59,.11))<.1?1.:0.; }
void main(){ int m=int(vM.x+.5); vec2 at=vP; if(vB!=vec2(0)){ at=bent(vP,vM.z-vD.y,vB); if(at.x<0.||at.y<0.||at.x>=vD.z||at.y>=vD.w) discard; } ivec2 s=ivec2(vS)+(m==2?ivec2(1):ivec2(at)); bool card=s.y>=${DECK}; if(card) s.y-=${DECK}; bool live=!card&&s.y>=${LIVE}; if(live) s.y-=${LIVE}; bool flat_=card||!live&&m!=1&&s.y>=${FLAT},page=!card&&!live&&m!=1&&s.y>=${PAGE}; if(flat_&&!card) s.y-=page?${PAGE}:${FLAT}; vec4 t=card?texelFetch(uQ,s,0):live?texelFetch(uL,s,0):m==1?texelFetch(uS,s,0):page?texelFetch(uI,s,0):flat_?texelFetch(uF,s,0):texelFetch(uC,s,0); if(t.a<.5) discard;
#if DITHER
 float A=1.; if(m!=1 && vT.a<.99 && bayer(ivec2(gl_FragCoord.xy))>vT.a) discard;
#else
 float A=vT.a;
#endif

 if(m==20){ if(t.r>vE.x) discard; ivec2 w=ivec2(gl_FragCoord.x,float(uH)-gl_FragCoord.y)+uCam; float in_=1.-smoothstep(.62,1.,t.r), j=0., near=0., wide=1.;
  if(uCam.x>-9999999){ j=joint(w); near=max(max(joint(w+ivec2(1,0)),joint(w-ivec2(1,0))),max(joint(w+ivec2(0,1)),joint(w-ivec2(0,1)))); wide=joint(w+ivec2(4,0))*joint(w-ivec2(4,0))*joint(w+ivec2(0,3))*joint(w-ivec2(0,3)); }
  float beat=sin(6.2832*(1.6*t.b+vE.z)), front=vE.x<1.05?max(0.,1.-(vE.x-t.r)*7.)*.5:0., h=vE.y*(max(j*(.2+.56*t.b)*(1.-.55*wide),near*(.02+.3*t.b))*(.4+.6*in_)+.62*t.g*step(.2,t.b)*in_+.12*beat*max(j,step(.1,t.g)))+front*vE.y*max(j,near*.7)-.06;
  if(h>.16){ vec3 k=h>.9?vec3(1.,.84,.48):h>.72?vec3(1.,.58,.19):h>.54?vec3(.86,.38,.1):h>.36?vec3(.58,.25,.09):vec3(.31,.15,.085); a=vec4(k*vT.rgb,h>.36?.95:.7); b=vec4(.5,.82,h>.54?.9:h>.36?.7:.4,1.); c=vec4(0); return; }
  float s=A*floor((1.-smoothstep(.45,1.,t.r))*4.+.6)/4.; a=vec4(.1,.065,.06,.5*s); b=vec4(0); c=vec4(0); return; }
 if(m==13){ bool warm=vT.r>=max(vT.g,vT.b); vec3 cool=warm?vec3(.72,.55,.42):vT.rgb*.78, cold=warm?vec3(.42,.27,.22):vT.rgb*vT.rgb*.5; int q=int(t.r*255.+.5), k=q>>4; float late=float(q&15)/15., e=vE.y-late*.72-(k==4?0.:k==3?.2:k==6?.34:k==5?.5:9.); if(late>vE.x) discard;
  if(e>0.){ a=vec4(e>.66?vec3(1):e>.44?mix(vT.rgb,vec3(1),.6):e>.24?vT.rgb:e>.1?vT.rgb*cool:vT.rgb*cold,A); b=vec4(.5,.82,1.,A); c=vec4(0); return; }
  vec4 s2=BROKE[k]; a=vec4(s2.rgb,s2.a*A); b=vec4(t.gb,0.,A*(k==0?.75:k>11?0.:k==11?.4:.95)); c=vec4(0); return; }
 float front=vM.w>3.5?.8:vM.w>2.5?1.:flat_||m==2||m==3||(vM.w>.5&&vM.w<1.5)?0.:vM.w>1.5?.7:1.;
 if(m==12){
   float height=vM.z-vD.y-vP.y*vD.w/vE.w;
   if(height<0.) discard;
   a=vec4(vT.rgb,A*(1.-.72*smoothstep(0.,max(1.,vM.z-vD.y),height)));
   b=vec4(0); c=vec4(0); return;
 }
 if(m==1){ a=vec4(vT.rgb,vT.a); b=vec4(0); c=vec4(0); return; } if(m==4){ a=vec4(sunk(vT.rgb),A); b=vec4(.5,.5,1,A); c=vec4(clamp((vM.z-vY)/255.,0.,1.),0,front,A); return; } vec4 n=m==14?vec4(118,150,0,255)/255.:flat_?vec4(128,208,255,255)/255.:live?texelFetch(uM,s,0):texelFetch(uN,s,0); if(m==5){ a=vec4(mix(dust(t.rgb,vM.z-vD.y-floor(at.y)-1.,floor(at.x)-vE.w)*vT.rgb,vec3(1),vM.y),1); b=vec4(n.rg,.34,1); c=vec4(clamp((vM.z-vY)/255.,0.,1.),0,front,1); return; } if(m==21){ float up=vM.z-vD.y-floor(at.y)-1., go=.58*soft(vec2(floor(at.x)-vE.w+vE.y*17.,up+vE.y*5.)/4.5)+.42*(1.-clamp(up/vE.z,0.,1.)), l=dot(t.rgb,vec3(.3,.59,.11)), e=go-vE.x; if(e<0.) discard;
  vec3 k=t.rgb*mix(vec3(1),vec3(.7,.55,.48),vT.r)+vec3(.05,.03,.025)*vT.r; float hot=e<.05&&vE.x>.02?1.:e<.11&&vE.x>.02?.8:l<.13?.5*vT.r*smoothstep(.34,.12,e):0.; if(hot>.9) k=vec3(1.,.72,.28); else if(hot>.7) k=vec3(.88,.32,.1); else if(hot>.12) k=mix(k,vec3(.62,.2,.08),min(1.,hot*1.6));
  a=vec4(mix(k,vec3(1.,.8,.45),vM.y),1.); b=vec4(n.rg,max(max(n.b*(1.-vE.x),hot),vM.y),1.); c=vec4(clamp((vM.z-vY)/255.,0.,1.),0,front,1.); return; }
 vec3 k=sunk(t.rgb*vT.rgb); if(vE.z>0.){ vec4 g=marked(t.rgb,k,vM.z-vD.y-floor(at.y)-1.,floor(at.x)-vE.w); k=g.rgb; n.b=max(n.b,g.a); } k=mix(k,vec3(1),vM.y); a=vec4(k,A); b=vec4(n.rg, max(m==2||m==3?1.:n.b, vM.y),A);
 // Only the knight, never his outline, afterimages or anything covering him.
 float knight=live&&m==0&&vM.w==1.&&vM.y==0.?1.:0.;
 c=vec4(clamp((vM.z-vY)/255.,0.,1.),knight,front,A); }`;
/** One pixel that remembers: red is how strongly the hero shows through the crowd, green whether he is hidden. Each frame counts how much of him is behind other bodies. He must be well covered before it starts and well clear before it ends, or it would flicker with every step of the crowd. uOwn: his frame in the sheet of bodies, uAt: where it stands on the screen. */
const F_MEM = HEAD + `
uniform sampler2D uC,uO,uM; uniform ivec4 uOwn; uniform ivec2 uAt; uniform int uH; uniform float uDt; uniform vec2 uOn; out vec4 o;
void main(){ int n=0,k=0; ivec2 sz=textureSize(uC,0); vec4 m=texelFetch(uM,ivec2(0),0);
 for(int y=0;y<uOwn.w;y+=2) for(int x=0;x<uOwn.z;x+=2){ if(texelFetch(uO,uOwn.xy+ivec2(x,y),0).a<.5) continue; n++; ivec2 q=ivec2(uAt.x+x,uH-1-uAt.y-y); if(q.x>=0&&q.y>=0&&q.x<sz.x&&q.y<sz.y&&texelFetch(uC,q,0).b>.5) k++; }
 if(n==0){ o=vec4(0); return; } float hid=float(k)/float(n); bool on=hid>(m.g>.5?uOn.y:uOn.x); o=vec4(clamp(m.r+(on?uDt/.13:-uDt/.18),0.,1.),on?1:0,0,1); }`;
const F_LIT = HEAD + `
uniform sampler2D uO; uniform sampler2D uG; uniform int uHide,uKin; uniform ivec4 uOwn; uniform ivec2 uAt; uniform sampler2D uM; uniform vec3 uRim; uniform vec3 uLean; ivec2 self(ivec2 q){ return ivec2(floor(bent(vec2(q)+.5,uLean.z,uLean.xy))); } bool own(ivec2 q){ q=self(q); return q.x>=0&&q.y>=0&&q.x<uOwn.z&&q.y<uOwn.w&&texelFetch(uO,uOwn.xy+q,0).a>.5; }
uniform sampler2D uA,uB,uC; uniform ivec2 uCam; uniform int uH; uniform vec2 uRes; uniform float uSp,uTime,uVig,uBands; uniform vec3 uAir; uniform vec3 uAmb,uEdge; uniform vec4 uFog; uniform int uCount; uniform vec4 uL[32]; uniform vec3 uK[32]; uniform int uPal; uniform vec3 uP[24]; uniform vec2 uHero; uniform float uClear; uniform bool uBlend; out vec4 o;
uniform vec3 uKey, uKeyColor;   // direction and tint
uniform vec4 uSurface;          // relief, contact shade, rim, gloss
uniform vec3 uModel;            // sole shade, shoulder of highlight curve, key strength
uniform int uPass;
float heightAt(ivec2 f) {
 return texelFetch(uC,clamp(f,ivec2(0),ivec2(uRes)-1),0).r*255.;
}
// Short-range occlusion at the base of a sprite. In this height field two
// pixels up a painted wall are two units higher even on a flat face. Ignore
// that slope, and reject high silhouettes overhanging a distant floor.
float crease(ivec2 f, float h, ivec2 delta){
 float rise=heightAt(f+delta)-h;
 return smoothstep(.5,4.,rise)*(1.-smoothstep(8.,18.,rise));
}
float cavity(ivec2 f,float h){
 if(h>=8. || uSurface.y==0.) return 0.;
 float a=crease(f,h,ivec2(0,3)) + crease(f,h,ivec2(0,-3))
         +crease(f,h,ivec2(3,1)) + crease(f,h,ivec2(-3,1));
 float b=crease(f,h,ivec2(1,2)) + crease(f,h,ivec2(-1,2));
 return min(1.,a*.28+b*.45)*(1.-smoothstep(0.,8.,h));
}
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ ivec2 f=ivec2(gl_FragCoord.xy); ivec2 p=ivec2(f.x,uH-1-f.y); vec4 al=texelFetch(uA,f,0), nn=texelFetch(uB,f,0); vec3 surface=texelFetch(uC,f,0).rgb; float hp=surface.r*255.; vec3 n; n.x=nn.r*2.-1.; n.z=nn.g*2.-1.; n.y=sqrt(max(0.,1.-n.x*n.x-n.z*n.z)); ivec2 wp=p+uCam;
#if DITHER
 float d=bayer(wp);
#else
 // A light band ends where the painting changes, so its edge follows stones, cracks and folds instead of dots.
 float d=clamp(.5+(dot(al.rgb,vec3(.3,.59,.11))-.2)*2.6-(nn.r-.5)*.5,-.4,1.4);
#endif
 // Scale slope instead of the normal itself. A flat setting removes the
 // relief of the paint but leaves light falloff and object height intact.
 if(uSurface.x!=1.) n=uSurface.x==0.?vec3(0,1,0):normalize(vec3(n.x*uSurface.x,max(.001,n.y),n.z*uSurface.x));
 float occlusion=cavity(f,hp)*uSurface.y;
 if(uPass==1){ o=vec4(al.rgb,1); return; }
 if(uPass==2){ o=vec4(n*.5+.5,1); return; }
 if(uPass==3){ o=vec4(vec3(min(1.,hp/70.)),1); return; }
 if(uPass==5){ o=vec4(vec3(1.-occlusion),1); return; }
 float cp=sqrt(1.-uSp*uSp); vec3 P=vec3(float(wp.x),hp/cp,(float(wp.y)+hp)/uSp); vec3 sum=vec3(0);
 for(int i=0;i<uCount;i++){ vec3 q=vec3(uL[i].x,uL[i].z,uL[i].y)-P; float l=length(q); float a=max(0.,1.-l/uL[i].w); if(a<=0.) continue; float nl=clamp((dot(n,q/max(l,1.))+.35)/1.35,0.,1.); sum+=uK[i]*a*a*(.25+.75*nl); }
 // The sky source has no falloff. It consumes none of the 32 local slots
 // and is quantized with the lamps, not laid over the finished picture.
 float facing=max(0.,dot(n,uKey));
 sum+=uKeyColor*uModel.z*(.08+.92*facing);
 float m=max(sum.r,max(sum.g,sum.b)); /* no crowd of lights may bleach a body: the hero stays red, bones stay bones */ if(m>.001){ float k=min(m,uOwn.z>0&&own(p-uAt)?1.05:hp>0.||texelFetch(uC,f,0).b>.5?1.5:2.2); float qz=floor(k*uBands+.5+(d-.5)*.42)/uBands; sum*=qz/m; }
 vec2 vd=(vec2(p)-uHero)/uRes; float vg=clamp(dot(vd,vd)*uVig,0.,1.); vg=floor(vg*9.+.5+(d-.5)*.5)/9.; vec3 amb=mix(uAmb,uEdge,vg); vec3 irradiance=(amb+sum)*(1.-.72*occlusion);
 if(uPass==4){ o=vec4(irradiance*.55,1); return; }
 vec3 c=al.rgb*mix(irradiance,vec3(1.),nn.b);
 // Glints on pale, low-chroma facets. On silhouettes only brighten the
 // inside pixel facing open sky. Neither effect outlines ground decals.
 if((uSurface.z>0.||uSurface.w>0.) && nn.b<1.){
   vec3 eye=vec3(0,uSp,cp);
   float lum=dot(al.rgb,vec3(.30,.59,.11));
   float neutral=1.-smoothstep(.06,.32,max(al.r,max(al.g,al.b))-min(al.r,min(al.g,al.b)));
   float spec=max(0.,dot(n,normalize(uKey+eye)));
   spec*=spec; spec*=spec; spec*=spec; spec*=spec;
   float gloss=floor(4.*spec+.5)*.25*neutral*smoothstep(.15,.55,lum)*facing;
   float edge=0.;
   if(hp>3. && uSurface.z>0.){
     vec2 ray=vec2(uKey.x,uKey.y*cp-uKey.z*uSp);
     ivec2 dir=ivec2(round(ray/max(.001,max(abs(ray.x),abs(ray.y)))));
     edge=step(3.,hp-heightAt(f+dir))*smoothstep(3.,16.,hp)*(.35+.65*facing);
   }
   vec3 specular=uKeyColor*(.36*gloss*uSurface.w+.22*edge*uSurface.z);
   c+=specular*(1.-nn.b)*smoothstep(.025,.18,lum)*(1.-clamp(c,0.,1.));
 }
 // Ease white glints into the local light before bloom. Shadow rises from
 // the soles, with a little reflected light in the darkest folds.
 if(uBlend&&surface.g>0.){
   float low=1.-smoothstep(0.,23.,hp);
   vec3 shaded=c*(.96-uModel.x*low);
   float peak=max(shaded.r,max(shaded.g,shaded.b));
   shaded/=1.+uModel.y*max(0.,peak-.76);
   shaded+=(amb+.5*sum)*(.009+.012*low)*(1.-smoothstep(.0,.32,peak));
   float red=smoothstep(.12,.42,al.r-max(al.g,al.b));
   c=mix(c,shaded,surface.g*(1.-nn.b)*(1.-.65*red));
 }
 if(uFog.a>0.){ vec2 w=vec2(wp)*vec2(1.,1.7); float g=vn(w*.011+vec2(uTime*.05,0))*.6+vn(w*.027-vec2(uTime*.08,uTime*.02))*.4; g=clamp((g-.46)*2.6,0.,1.)*(1.-nn.b)*(1.-min(1.,hp/40.)); g=floor(g*5.+.5+(d-.5)*.5)/5.; c=mix(c,uFog.rgb*(amb+sum*.6),g*uFog.a); }
 // Ambiance. y: banks of mist that drift over the ground, lit by the fires, thin around the hero and over bodies. z: moonlight between clouds, in broad slanting shafts. Both in steps that follow the stones.
 if(uAir.y>0.){ vec2 w=vec2(wp)*vec2(.62,1.5); float t=uTime*6.; float g=vn(w*.0085+vec2(t*.011,t*.002))*.58+vn(w*.021+vec2(-t*.016,t*.004))*.28+vn(w*.052+vec2(t*.03,0))*.14; g=clamp((g-.4)*3.4,0.,1.); vec2 e=(vec2(p)-uHero)*vec2(1.,1.3); g*=.25+.75*smoothstep(38.,150.,length(e)); g*=(1.-nn.b)*(1.-min(1.,hp/46.))*(texelFetch(uC,f,0).b>.5?.3:1.); g=floor(g*6.+.5+(d-.5)*.6)/6.; c=mix(c,uFog.rgb*vec3(.86,.94,1.06)*(amb*.72+sum*.85),clamp(g*.74*uAir.y,0.,.8)); }
 if(uAir.z>0.){ vec2 w=vec2(wp); float a=w.x+w.y*.72, b=w.y-w.x*.3; float cloud=vn(vec2(a*.0042+uTime*.016,b*.0016+3.)), ray=vn(vec2(a*.021-uTime*.012,1.5))*.6+vn(vec2(a*.057+uTime*.02,9.))*.4; float g=smoothstep(.5,.74,cloud)*smoothstep(.36,.64,ray)*(texelFetch(uC,f,0).b>.5?.55:1.); g=floor(g*5.+.5+(d-.5)*.55)/5.*(1.-nn.b); float k=1.-clamp(m*.8,0.,1.); vec3 y=(al.rgb*mix(vec3(.56,.72,.94),uFog.rgb*1.5,.5)*.8+vec3(.024,.036,.056))*g*uAir.z*(.3+.7*k); c+=y*(1.-clamp(c*1.2,0.,1.)); c*=1.-.16*uAir.z*(1.-g)*(1.-nn.b)*k; }
 // When it is crowded the ground and the bones around the hero go dark, in three steps that follow the stones, so that he stands out. Foes, warnings and anything with its own light do not.
 if(uClear>0.&&!(uOwn.z>0&&own(p-uAt))){ vec2 e=(vec2(p)-uHero)*vec2(1.,1.25); float g=clamp((58.-length(e))/34.,0.,1.); g=floor(g*3.+.5+(d-.5)*.5)/3.; c*=1.-.5*g*uClear*(1.-nn.b)*(1.-step(.5,texelFetch(uC,f,0).b)); }
 if(uPal>0){ vec3 t=c+(d-.5)*.03; float b=1e9; vec3 r=c; for(int i=0;i<uPal;i++){ vec3 e=(t-uP[i])*vec3(.9,1.2,.75); float q=dot(e,e); if(q<b){ b=q; r=uP[i]; } } c=r; }
 // Whoever is behind a structure is hidden by it, and only an outline says where: the hero's is white, a foe's is grey, and red while it strikes.
 float w0=texelFetch(uC,f,0).b; if(uKin>0&&!(uOwn.z>0&&own(p-uAt))&&w0>.75&&w0<.85&&texelFetch(uG,f,0).r<.1){ float g=0.; for(int i=0;i<4;i++){ ivec2 e=f+ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0); float w=texelFetch(uC,e,0).b; if(w>.75&&w<.85) g=max(g,texelFetch(uG,e,0).r); } if(g>.1) c=g>.9?mix(c,vec3(1.,.27,.2),.95):g>.5?mix(c,vec3(1.,.82,.5),.9):mix(c,vec3(.56,.6,.68),.62); }
 float k=uOwn.z>0?texelFetch(uM,ivec2(0),0).r:0.; if(k>0.&&uHide<2){ k=k*k*(3.-2.*k); ivec2 q=p-uAt; if(w0>.5){ if(own(q)){ if(uHide==1) c=mix(c,vec3(.13,.17,.29)+.12*c,.86*k); } else { bool rim=false,by=false;
   for(int i=0;i<4;i++){ ivec2 e=ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0); if(own(q+e)&&texelFetch(uC,f+ivec2(e.x,-e.y),0).b>.5) rim=true; else if(own(q+e*2)&&texelFetch(uC,f+ivec2(e.x,-e.y)*2,0).b>.5) by=true; ivec2 a=ivec2(i<2?1:-1,i%2==0?1:-1); if(own(q+a)&&texelFetch(uC,f+ivec2(a.x,-a.y),0).b>.5) by=true; }
   if(rim) c=mix(c,uRim,k); else if(by) c*=1.-.62*k; /* a dark hem, or white would be lost among bones */ } } }
 else if(k>0.){ // the older look: his own colours where he is covered, and a thin edge round that part only
  k=k*k*(3.-2.*k); float w=texelFetch(uC,f,0).b; ivec2 q=p-uAt;
  if(own(q)){ if(w>.5){ vec3 h=texelFetch(uO,uOwn.xy+self(q),0).rgb; bool hood=h.r>.25&&h.r>1.9*max(h.g,h.b); if(w>.85) c=mix(c,mix(c*vec3(.3,.3,.4),h*1.25,hood?.95:.82),k); else if(hood) c=mix(c,h*1.2,k*.9); } } // over a foe about to strike only his red is shown, so the blow stays readable
  else { bool rim=false; for(int i=0;i<4;i++){ ivec2 e=ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0); if(own(q+e)&&texelFetch(uC,f+ivec2(e.x,-e.y),0).b>.5) rim=true; } if(rim&&w>.5) c=mix(c,uRim,k); } }
 o=vec4(c,1); }`;
// After the light: a glow around what is truly bright, before the interface is drawn. Two more were tried and thrown out: colours that come apart when the hero is hurt smeared every foe at the one moment they must be seen, and a ripple from heavy blows was either too weak to notice or bent the hero out of shape.
const F_HOT = HEAD + `
uniform sampler2D uT; uniform float uThreshold; uniform vec2 uStep; uniform ivec2 uSize; out vec4 o;
void main(){ ivec2 q=ivec2(gl_FragCoord.xy); if(uStep==vec2(0)){ vec3 s=vec3(0); ivec2 m=uSize-1; for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec3 c=texelFetch(uT,min(q*4+ivec2(x,y),m),0).rgb; float t=max(c.r,max(c.g,c.b)), l=dot(c,vec3(.3,.59,.11)); s+=c*smoothstep(uThreshold,min(1.,uThreshold+.4),l*.6+t*.4); } o=vec4(s/16.,1); return; }
 vec2 z=vec2(textureSize(uT,0)); vec3 s=vec3(0); float w[5]=float[5](.227,.1946,.1216,.0541,.0162); for(int i=-4;i<=4;i++) s+=texture(uT,clamp(gl_FragCoord.xy+uStep*float(i),vec2(.5),ceil(vec2(uSize)/4.)-.5)/z).rgb*w[abs(i)]; o=vec4(s,1); }`;
const F_POST = HEAD + `
uniform sampler2D uT,uG; uniform int uPass; uniform vec4 uGrade; uniform float uGlow; uniform vec2 uRes; uniform vec3 uAir; out vec4 o;
// uAir.x: deeper colour. Shadows turn cold, light to amber, and what is red stays red, because red is danger.
void main(){ vec2 size=ceil(uRes/4.), at=clamp(gl_FragCoord.xy/uRes*size,vec2(.5),size-.5);
 vec3 c=texelFetch(uT,ivec2(gl_FragCoord.xy),0).rgb;
 if(uPass>0 && uPass!=6){ o=vec4(c,1); return; }
 vec3 g=texture(uG,at/vec2(textureSize(uG,0))).rgb*uGlow*(1.+.5*uAir.x);
 if(uPass==6){ o=vec4(g,1); return; }
 vec3 base=c;
 c+=g*(1.-c);
 if(uAir.x>0.){ float l=dot(c,vec3(.3,.59,.11)), warm=clamp((c.r-max(c.g,c.b))*4.,0.,1.); vec3 cold=vec3(.86,1.,.93), q=c*mix(cold,vec3(1.),smoothstep(.04,.42,l)); q=mix(q,q*vec3(1.2,1.03,.8),smoothstep(.16,.6,l)*(1.-clamp((c.b-c.r)*4.,0.,1.))); q=mix(q,q*q*(3.-2.*q),.5)*1.1; q=mix(vec3(dot(q,vec3(.3,.59,.11))),q,.8+.34*smoothstep(.12,.5,l)); c=mix(c,clamp(q,0.,1.),uAir.x*(1.-.7*warm)); }
 // Pivot the contrast curve in the stone midtones. Keep black ink black
 // and roll off highlights. Red warnings retain their original hue.
 if(uGrade!=vec4(1.,1.,1.,0.)){
   vec3 before=c;
   c*=uGrade.x*vec3(1.+.25*uGrade.w,1.+.035*uGrade.w,1.-.32*uGrade.w);
   float l=max(.0001,dot(c,vec3(.30,.59,.11)));
   c=mix(vec3(l),c,uGrade.z)*pow(l/.22,uGrade.y-1.);
   c/=1.+max(0.,max(c.r,max(c.g,c.b))-1.)*.74;
   c=mix(c,before,.85*smoothstep(.15,.58,base.r-max(base.g,base.b)));
 }
 o=vec4(c,1); }`;
const F_OUT = HEAD + `
uniform sampler2D uT,uX,uHud; uniform float uHudOpacity; uniform vec4 uWorld,uBit; uniform vec2 uTo, uTravel; uniform int uFine; uniform bool uUnder; uniform ivec2 uOver; uniform vec4 uDoor; uniform vec2 uRes,uScreen; uniform sampler2D uLeaf,uKept; uniform vec4 uPane; uniform vec3 uKeptAt; out vec4 o;
// The latch shakes loose small flakes. Their paths stay in screen space
// as the doors pull away. One fragment per row, with no particle loop.
vec3 grit(vec2 p,float t){
 if(t<=0.||t>=.43||abs(p.x)>110.) return vec3(0);
 p.y-=245.*t*t;
 float row=floor(p.y/12.);
 vec3 seed=fract(sin((row+sign(p.x)*31.)*vec3(4.31,7.23,1.58))*951.21);
 float dx=abs(p.x)-(6.+seed.x*48.+(48.+112.*seed.z)*t);
 float dy=mod(p.y,12.)-(2.+seed.y*7.-t*16.*seed.z);
 float shine=1.-smoothstep(.055,.18+.25*seed.x,t);
 return vec3(1.,.69,.36)*shine*(.5+.45*seed.z)*step(abs(dx),.55+seed.y*.29)*step(abs(dy),.68);
}
// Centre the doors on their own pixel grid. Dense menu pages can use a
// different scale from the world revealed beneath them.
vec3 closeDoors(vec3 scene){
 float f=uDoor.x, t=uDoor.y, glow=uDoor.z;
 if(uDoor.w>1.5) return mix(scene,vec3(.018,.014,.032),f);
 float s=max(1.,floor(uScreen.y/340.+.30));
 vec2 p=floor((gl_FragCoord.xy-uScreen*.5)*vec2(1.,-1.)/s)+.5;
 float gap=floor((uScreen.x*.5/s+2.)*(1.-f)+.5);
 float edge=abs(p.x)-gap;
 vec3 dust=grit(p,t);
 if(edge<0.){
   float shade=smoothstep(-54.,0.,edge)*smoothstep(0.,.16,f);
   return scene*(1.-.52*shade-.27*f)+dust;
 }
 float knock=t<0.?0.:exp(-t*29.)*sin(t*92.);
 float x=floor(edge), y=floor(p.y+knock*2.7);
 // Tile the outer lancets only. Never duplicate the lock or the centre stile.
 float u=x<${LEAF_W}.?x:${LEAF_W-96}.+mod(x-${LEAF_W-96}.,96.);
 vec4 leaf=texelFetch(uLeaf,ivec2(u,clamp(${LEAF_H/2}.+y,0.,${LEAF_H-1}.)),0);
 float r=length(vec2(x,y));
 float pool=1.-smoothstep(0.,230.,r);
 float height=1.-smoothstep(110.,226.,abs(y));
 float rim=1.-smoothstep(0.,12.,x);
 vec3 colour=leaf.rgb*(vec3(.56,.59,.72)+pool*.52)*(.48+.52*height);
 // Moonlight crosses the raised bands as the two leaves meet. Candlelight
 // catches the worn edges below them, strongest just after impact.
 float gleam=1.-smoothstep(0.,48.,abs(x+.36*y-128.+175.*f));
 colour+=vec3(.28,.39,.69)*leaf.a*gleam*height;
 colour+=vec3(.95,.43,.12)*leaf.a*smoothstep(56.,210.,y)*.38;
 colour+=vec3(1.,.53,.14)*glow*(.19*exp(-r*.027)+leaf.a*pool*.69);
 colour+=vec3(.92,.57,.17)*rim*height*(glow*.23+.065);
 // A slender line of light between the iron-bound edges, then a short
 // glint racing down the blade as the latch releases.
 if(x<1. && r>55.) colour+=vec3(1.,.68,.3)*smoothstep(.72,1.,f)*(.18+.58*glow)*height;
 if(r<42. && leaf.a>.75) colour+=vec3(1.,.86,.52)*glow*(1.-smoothstep(0.,13.,abs(y+24.-t*350.)));
 return colour+dust;
}
void main(){
 // The CPU supplies the reciprocal scale to avoid per-pixel integer division.
 vec2 ui=gl_FragCoord.xy*uTo.x+vec2(0.,uTo.y);
 ivec2 q=ivec2(ui); vec3 c; vec4 hud=vec4(0);
 if(uWorld.z==1.) { c=texelFetch(uT,q,0).rgb; if(uUnder||uPane.z>0.) hud=texelFetch(uHud,q,0); if(!uUnder) c=c*(1.-hud.a)+hud.rgb; }
 else {
  // At integer magnifications keep exact texels. Between stops only mix
  // neighbours where a screen pixel straddles the edge of a world pixel.
  vec2 p=(ui-uRes*.5)/uWorld.z+uWorld.xy*.5+uTravel;
  float scale=uWorld.w;
  vec2 edge=floor(p+.5), size=vec2(textureSize(uT,0));
  vec2 at=edge+clamp((p-edge)*max(1.,scale),-.5,.5);
  if(scale>=1.) c=texture(uT,clamp(at,vec2(.5),uWorld.xy-.5)/size).rgb;
  else {
   // The widest views can fit more than one texel into one display pixel.
   vec2 r=vec2(.5/scale-.5);
   c=vec3(0);
   for(int i=0;i<4;i++){
    vec2 sampleAt=p+r*vec2(i<2?-1.:1.,i%2==0?-1.:1.);
    c+=.25*texture(uT,clamp(sampleAt,vec2(.5),uWorld.xy-.5)/size).rgb;
   }
  }
  hud=texelFetch(uHud,q,0)*uHudOpacity; if(!uUnder) c=c*(1.-hud.a)+hud.rgb;
 }
 // round a menu with a scene of its own stands the world as it was, darker
 if(uPane.z>0.&&(ui.x<uPane.x||ui.y<uPane.y||ui.x>=uPane.z||ui.y>=uPane.w)){ vec2 p=(ui-uRes*.5)/uKeptAt.z+uKeptAt.xy*.5, e=floor(p+.5); c=texture(uKept,clamp(e+clamp((p-e)*max(1.,uKeptAt.z/uTo.x),-.5,.5),vec2(.5),uKeptAt.xy-.5)/uKeptAt.xy).rgb*.5; c=c*(1.-hud.a)+hud.rgb; }
 // the cards you choose from are painted in finer pixels, and the page writes on them
 if(uUnder) { if(uFine>0){ vec4 t=textureLod(uX,gl_FragCoord.xy*uBit.xy+uBit.zw,0.); c=c*(1.-t.a)+t.rgb; } c=c*(1.-hud.a)+hud.rgb; }
 // what is drawn in finer pixels lies over the picture, but never over the cross you aim with
 if(uFine>0&&!uUnder){ ivec2 e=abs(ivec2(q.x,int(uRes.y)-1-q.y)-uOver); if(!(min(e.x,e.y)<=1&&max(e.x,e.y)>=2&&max(e.x,e.y)<=7||e.x+e.y==0)){ vec4 t=textureLod(uX,gl_FragCoord.xy*uBit.xy+uBit.zw,0.); c=c*(1.-t.a)+t.rgb; } }
 if(uDoor.w>.5) c=closeDoors(c);
 o=vec4(c,1); }`;

const STRIDE = 20, MAX = 16000;
export class Renderer {
  readonly view = new Viewport();
  onHud = false;
  /** Where the open menu stands, in pixels of the interface. Everything a menu draws counts from its corner. */
  pane: Pane | null = null;
  /** That corner in the pixels that are being drawn now. */
  private from: [number, number] = [0, 0];
  /** The camp as it looked when the book was opened: the scene in the book takes its place in the renderer. */
  private kept: { t: WebGLTexture; w: number; h: number; scale: number } | null = null;
  /** Fade the interface during the title pan and travel. */
  hudOpacity = 1;
  private capacityW = 0;
  private capacityH = 0;
  rig = { ...ORIGINAL };
  pass = 0;
  sky = 1;
  lightCount = 0;
  private projection = [0, 0];
  private cast = 0;
  clean = false;
  /** Apply the local light and contact shade to the knight. */ blendKnight = true;
  /** Ambiance: colour, mist and moonlight. All zero leaves the picture as it is painted. */ air: [number, number, number] = [0, 0, 0];
  gl: WebGL2RenderingContext; W = 0; H = 0; scale = 3; /** The size of a finer pixel on the screen, how many of them go into one pixel of the world, and how large the picture is in them. */ fine = 2; per = 1.5; FW = 0; FH = 0; /** Draws what stands in the corners in these finer pixels, if there is anything. */ trim: (() => void) | null = null; /** A page that writes over what is drawn in finer pixels, instead of being covered by it, says so while it draws. */ under = false; /** The sheet of the cards, if it is loaded. */ deck: WebGLTexture | null = null; /** Where the cross is. */ over: [number, number] = [-99, -99]; private thin: any; private pg: any = {}; private fb: any; private lit: any; private scene: any; private glowA: any; private glowB: any; /** How strong the glow round bright things is. The game sets it, the early styles do without. */ glow = 0; private mem: { f: WebGLFramebuffer; t: WebGLTexture }[] = []; private then = 0; private buf = new Float32Array(MAX * STRIDE); n = 0; private vb!: WebGLBuffer; private vao!: WebGLVertexArrayObject; cv: HTMLCanvasElement;
  /** How far what is drawn now steps back, 0 to 1. Around `hub` (the hero on the screen) it steps back by up to `clear` more. `spent` adds up how much of the screen such things take. */ calm = 0; hub: [number, number] = [-999, -999]; clear = 0; spent = 0; door: [number, number, number, number] = [0, 0, 0, 0]; /** The hero, so that he can be shown through a crowd: his frame (x, y, w, h in the sheet of bodies), where it stands on the screen, and the colour of the edge. */ own: { f: number[]; x: number; y: number; c: [number, number, number]; /** How he is bent, and the row his feet are on. */ lean?: [number, number, number] } | null = null;
  /** Fractional part of a cinematic pan, applied after the pixel grid is lit. */
  travel: [number, number] = [0, 0];
  private readonly leaf: WebGLTexture;
  /** `dither` is only for the first art-direction demos, which stay as they were. */
  constructor(cv: HTMLCanvasElement, dither = false) {
    this.cv = cv; const gl = cv.getContext('webgl2', { antialias: false, alpha: false, /* the tools read the picture back. In the game that would be one more copy of the whole screen for every frame */ preserveDrawingBuffer: !!import.meta.env?.DEV }); if (!gl) throw new Error('This game needs WebGL2.'); this.gl = gl;
    const mk = (v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s.replace('//DITHER', `#define DITHER ${dither ? 1 : 0}`)); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) + s); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)!); const u: any = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!; u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.pg = { ground: mk(V_SPR, F_GROUND), spr: mk(V_SPR, F_SPR), mem: mk(V_FULL, F_MEM), lit: mk(V_FULL, F_LIT), hot: mk(V_FULL, F_HOT), post: mk(V_FULL, F_POST), out: mk(V_FULL, F_OUT) };
    this.leaf = this.blank(LEAF_W, LEAF_H);
    this.put(this.leaf, 0, 0, LEAF_W, LEAF_H, paintDoor());
    for (let i = 0; i < 2; i++) { const f = gl.createFramebuffer()!, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1); this.near(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.mem.push({ f, t }); }
    this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao); this.vb = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, this.buf.byteLength, gl.DYNAMIC_DRAW); let o = 0; [4, 2, 4, 4, 2, 4].forEach((c, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, STRIDE * 4, o * 4); gl.vertexAttribDivisor(i, 1); o += c; }); gl.bindVertexArray(null);
  }
  async texture(src: string | Blob) { let b = src as Blob; if (typeof src === 'string') { const r = await fetch(src); if (!r.ok) throw new Error(`Could not load ${src} (${r.status})`); b = await r.blob(); } const im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close(); this.near(); return t; }
  /** An empty sheet, and a picture put into it. `row` is how wide the picture is in memory, if only a part of it is wanted. */
  blank(w: number, h: number) { const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); this.near(); return t; }
  put(t: WebGLTexture, x: number, y: number, w: number, h: number, d: Uint8Array, row = w) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, row); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); }
  /** The knight's own two sheets, colours and normals, if the game has them. */ live: [WebGLTexture, WebGLTexture] | null = null;
  private near() { const gl = this.gl; for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }
  /** `page` is for menus that are full of things: a window that is both narrow and low shows them smaller, so they fit. */
  resize(targetH: number, zoom = 0, page: boolean | 'panel' = false, camera = 1, hold = false, big = false) {
    const d = window.devicePixelRatio || 1, w = Math.max(1, Math.round(this.cv.clientWidth * d)), h = Math.max(1, Math.round(this.cv.clientHeight * d));
    const s = zoomFor(w, h, targetH, zoom, page), fine = fineFor(s, big);
    this.view.fit(Math.ceil(w / s), Math.ceil(h / s), camera, hold ? zoomFor(w, h, targetH, zoom) / s : 1);
    this.W = this.view.w; this.H = this.view.h;
    const resized = this.cv.width !== w || this.cv.height !== h || this.scale !== s || this.fine !== fine;
    if (!resized && this.W <= this.capacityW && this.H <= this.capacityH) return;
    if (resized) {
      if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } this.scale = s;
      this.fine = fine; this.per = s / this.fine;
      this.FW = Math.ceil(w / this.fine); this.FH = Math.ceil(h / this.fine);
    }
    // Grow in half-screen steps. While easing the camera, only the viewport
    // changes. The scene buffer also holds the unscaled HUD after lighting.
    const { uiW, uiH } = this.view;
    const room = Math.max(1, Math.ceil(2 / this.view.zoom) / 2);
    const W = this.capacityW = uiW + 2 * Math.ceil(uiW * (room - 1) / 2);
    const H = this.capacityH = uiH + 2 * Math.ceil(uiH * (room - 1) / 2);
    const gl = this.gl; const tgt = (n: number, W = this.capacityW, H = this.capacityH, soft = false) => { const f = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, f); const t: WebGLTexture[] = []; for (let i = 0; i < n; i++) { const x = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H); this.near(); if (soft) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); } gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0); t.push(x); } gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { f, t }; };
    for (const q of [this.fb, this.lit, this.scene, this.kin, this.glowA, this.glowB, this.thin]) if (q) { gl.deleteFramebuffer(q.f); q.t.forEach((x: WebGLTexture) => gl.deleteTexture(x)); } this.fb = tgt(3); this.lit = tgt(1, W, H, true); this.scene = tgt(1); this.kin = tgt(1); this.thin = tgt(1, this.FW, this.FH); this.glowA = tgt(1, Math.ceil(W / 4), Math.ceil(H / 4), true); this.glowB = tgt(1, Math.ceil(W / 4), Math.ceil(H / 4), true);
  }
  /** Keeps the picture of the world that is on the screen, to stand round a menu that has a scene of its own. `false` lets it go. */
  keep(on: boolean) {
    const gl = this.gl; if (this.kept) { gl.deleteTexture(this.kept.t); this.kept = null; } if (!on) return;
    const w = this.view.w, h = this.view.h, t = this.blank(w, h); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.lit.f); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.kept = { t, w, h, scale: this.scale * this.view.zoom };
  }
  /** What the hero looks like behind things: 0 a white outline, 1 a dark shape with that outline, 2 his own colours. */ hide = 0; /** Draws whoever is hidden, in red by what they are: .35 a foe, .65 the child, 1 a foe that strikes. */ hidden: (() => void) | null = null; private kin!: { f: WebGLFramebuffer; t: WebGLTexture[] };
  /** While this is set, nothing is drawn outside of it: left, top, right, bottom. */ clip: [number, number, number, number] | null = null;
  push(x: number, y: number, w: number, h: number, sx: number, sy: number, r = 1, g = 1, b = 1, a = 1, mode = 0, flash = 0, foot = 0, who = 0, bx = 0, by = 0, frost = 0, cuts = 0, tall = 0, mid = 0) { if (this.clip && mode < 6) { const [l, t, r, d] = this.clip, X = Math.max(x, l), Y = Math.max(y, t); w = Math.min(x + w, r) - X; h = Math.min(y + h, d) - Y; if (w <= 0 || h <= 0) return; if (mode !== 2) { sx += X - x; sy += Y - y; } x = X; y = Y; } if (this.onHud) { x += this.from[0]; y += this.from[1]; } if (mode !== 12 && (x + w < 0 || y + h < 0 || x > this.W || y > this.H)) return;
    if (this.calm > 0 && !tall) { this.spent += (Math.min(x + w, this.W) - Math.max(x, 0)) * (Math.min(y + h, this.H) - Math.max(y, 0)) * Math.min(1, a); const [X, Y] = this.hub, d = Math.hypot(Math.max(x - X, 0, X - x - w), Math.max(y - Y, 0, Y - y - h) * 1.3); frost = Math.min(1, this.calm + this.clear * Math.max(0, Math.min(1, (84 - d) / 50))); }
    if (this.n >= MAX) return; this.buf.set([x, y, w, h, sx, sy, r, g, b, a, mode, flash, foot, who, bx, by, frost, cuts, tall, mid], this.n++ * STRIDE); }
  // Keep the artist's footprint under the object. As daylight rises,
  // transfer some of that density into the moving directional shadow.
  shadow(f: number[], x: number, y: number, strength: number, scale = 1) {
    if (!f[8] || !this.rig.shadow || !strength) return;
    const px = (n: number) => Math.round(f[n] * scale);
    const alpha = Math.min(1, this.rig.shadow * strength);
    const mix = px(5) > 10 ? this.cast : 0;
    this.push(x - px(10), y - px(11), px(8), px(9), f[6], f[7], .02, .02, .05,
      alpha * (1 - .45 * mix), scale === 1 ? 1 : 7, 0, 0, 0, 0, 0, f[8], f[9]);
    if (mix > 0) {
      this.push(x - px(4), y - px(5), px(2), px(3), f[0], f[1],
        .02, .02, .05, alpha * mix, 12, 0, y, 0, 0, 0, this.projection[0], this.projection[1], f[2], f[3]);
    }
  }
  /** A museum print uses the ordinary sheet, with nearest sampling at any zoom. */
  print(f: number[], x: number, y: number, w: number, h: number, shadow = false, /** A broken floor or burning ground is no picture: it is shown as what it stands for. */ plan: '' | 'stone' | 'coals' = '') {
    const n = shadow ? 6 : 0;
    if (w < 1 || h < 1 || !f[n+2]) return;
    this.push(x, y, w, h, f[n], f[n+1], shadow ? .02 : 1, shadow ? .02 : 1, shadow ? .05 : 1,
      shadow ? .6 : 1, shadow ? 7 : plan === 'stone' ? 19 : plan ? 26 : 6, 0, 0, 0, 0, 0, f[n+2], f[n+3]);
  }
  /** One full ground repeat, drawn as a picture on the World floor. */
  tile(tex: { col: WebGLTexture; nrm: WebGLTexture; sh: WebGLTexture; fx: WebGLTexture; ui: WebGLTexture; g: WebGLTexture; gn: WebGLTexture }, x: number, y: number, scale: number) {
    this.flush(tex.col, tex.nrm, tex.sh, tex.fx, tex.ui);
    const size = Math.round(1024 * scale);
    this.print([0,0,1024,1024], x - (size >> 1), y - (size >> 1), size, size);
    this.flush(tex.g, tex.gn, tex.sh, tex.fx, tex.ui);
  }
  /** Finish a live exhibit before its inscription. Reuse the pre-bloom target
   * as a scratch copy, so even extreme zoom never grows a framebuffer. */
  inspect(tex: { col: WebGLTexture; nrm: WebGLTexture; sh: WebGLTexture; fx: WebGLTexture; ui: WebGLTexture },
    x: number, y: number, k: number) {
    this.flush(tex.col, tex.nrm, tex.sh, tex.fx, tex.ui);
    if (k === 1 && x === 0 && y === 0) return;
    const { gl, W, H } = this;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.lit.f);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.scene.f);
    gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.scene.f);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.lit.f);
    gl.clearColor(.03,.025,.05,1); gl.clear(gl.COLOR_BUFFER_BIT);
    const l = Math.round(W*(1-k)/2 - x*k), b = Math.round(H*(1-k)/2 + y*k);
    gl.blitFramebuffer(0,0,W,H,l,b,l+Math.round(W*k),b+Math.round(H*k),gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.lit.f);
  }
  /** One world-space layer over the repeating terrain. Draw first, before any sprite shadows.
   * Its normals take the same moving light as the ground, with no emission or occlusion. */
  groundLayer(w: number, h: number, colour: Uint8Array, normals: Uint8Array) {
    const col = this.blank(w, h), nrm = this.blank(w, h);
    this.put(col, 0, 0, w, h, colour);
    this.put(nrm, 0, 0, w, h, normals);
    return (x: number, y: number) => {
      this.push(x, y, w, h, 0, 0, 1, 1, 1, 1, 0, 0, y, 1);
      this.paving(col, nrm);
    };
  }
  private bind(u: any, name: string, t: WebGLTexture, i: number) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], i); }
  /** Flush a batch of transparent terrain cutouts before shadows and actors. */
  paving(col: WebGLTexture, nrm: WebGLTexture) {
    if (!this.n) return;
    const gl = this.gl, { p, u } = this.pg.ground;
    gl.useProgram(p);
    this.bind(u, 'uC', col, 0); this.bind(u, 'uN', nrm, 1);
    gl.uniform2f(u.uRes, this.W, this.H);
    this.instances();
  }
  private instances() {
    const gl = this.gl;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.buf.subarray(0, this.n * STRIDE));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    gl.bindVertexArray(null); this.n = 0;
  }
  /** The paving under everything that is drawn now, for what burns or breaks in it. */ private floor: { g: WebGLTexture; cam: [number, number] } | null = null;
  private flush(col: WebGLTexture, nrm: WebGLTexture, sh: WebGLTexture, fx: WebGLTexture, ui: WebGLTexture, over = false) { const gl = this.gl, { p, u } = this.pg.spr; if (!this.n) return; gl.useProgram(p); this.bind(u, 'uC', col, 0); this.bind(u, 'uN', nrm, 1); this.bind(u, 'uS', sh, 2); this.bind(u, 'uF', fx, 3); this.bind(u, 'uI', ui, 4); this.bind(u, 'uL', this.live?.[0] ?? col, 5); this.bind(u, 'uM', this.live?.[1] ?? nrm, 6); this.bind(u, 'uQ', this.deck ?? col, 7); this.bind(u, 'uG', this.floor?.g ?? col, 8); gl.uniform2i(u.uCam, ...(this.floor?.cam ?? [-99999999, 0] as [number, number])); gl.uniform1i(u.uH, this.H); gl.uniform2f(u.uRes, this.W, this.H); gl.enable(gl.BLEND); if (over) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); this.instances(); gl.disable(gl.BLEND); }
  /** The sheet his picture is on. */ private himself(col: WebGLTexture) { return this.live && (this.own?.f[1] ?? 0) >= LIVE ? this.live[0] : col; }
  private mine(u: any) { const gl = this.gl, w = this.own; gl.uniform4i(u.uOwn, w?.f[0] ?? 0, (w?.f[1] ?? 0) % LIVE, w?.f[2] ?? 0, w?.f[3] ?? 0); gl.uniform2i(u.uAt, w?.x ?? 0, w?.y ?? 0); if (u.uLean) gl.uniform3f(u.uLean, ...(w?.lean ?? [0, 0, 0] as const)); }
  /** `sh` is the sheet of cast shadows, `fx` the one of effects, `ui` the one of letters and interface. The early demos keep all of it in the colour sheet. */
  frame(tex: { col: WebGLTexture; nrm: WebGLTexture; sh?: WebGLTexture; fx?: WebGLTexture; ui?: WebGLTexture; g: WebGLTexture; gn: WebGLTexture }, cam: [number, number], look: Look, lights: Light[], time: number, hero: [number, number], sprites: () => void, hud: () => void, zones?: Float32Array, effects?: () => void) {
    const gl = this.gl, { W, H } = this; gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb.f); { const { p, u } = this.pg.ground; gl.useProgram(p); gl.uniform2i(u.uCam, cam[0], cam[1]); gl.uniform1i(u.uH, H); gl.uniform1f(u.uSp, look.sp); gl.uniform1i(u.uZn, zones ? zones.length / 12 : 0); if (zones?.length) gl.uniform4fv(u.uZ, zones);
      this.n = 0; this.push(0, 0, W, H, -1, 0); this.paving(tex.g, tex.gn);
    }
    const rig = this.rig, key = keyLight(rig);
    this.projection = key.projection;
    // At exactly side-on directions the silhouette is edge-on. Fade into
    // the footprint instead of letting it flicker between single pixels.
    this.cast = Math.min(1, rig.cast * rig.key * 1.8) * this.sky * Math.min(1, Math.abs(this.projection[1]) * 5);
    const sh = tex.sh ?? tex.col, fx = tex.fx ?? tex.col, ui = tex.ui ?? tex.col; this.n = 0; sprites(); this.floor = { g: tex.g, cam }; this.flush(tex.col, tex.nrm, sh, fx, ui); this.floor = null;
    /* foes behind a structure, as flat shapes on a sheet of their own: the light pass draws an edge round what is hidden of them */ let some = false; if (this.hidden) { const was = this.calm; this.calm = 0; this.hidden(); this.calm = was; if (this.n) { some = true; gl.bindFramebuffer(gl.FRAMEBUFFER, this.kin.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.flush(tex.col, tex.nrm, sh, fx, ui); } }
    { const { p, u } = this.pg.mem, [old, now] = this.mem; this.mem = [now, old]; gl.bindFramebuffer(gl.FRAMEBUFFER, now.f); gl.viewport(0, 0, 1, 1); gl.useProgram(p); this.bind(u, 'uC', this.fb.t[2], 0); this.bind(u, 'uO', this.himself(tex.col), 1); this.bind(u, 'uM', old.t, 2); this.mine(u); gl.uniform2f(u.uOn, this.hide === 2 ? .4 : .1, this.hide === 2 ? .22 : .05); gl.uniform1i(u.uH, H); gl.uniform1f(u.uDt, Math.max(0, Math.min(.1, time - this.then))); this.then = time; gl.drawArrays(gl.TRIANGLES, 0, 3); gl.viewport(0, 0, W, H); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.f); { const { p, u } = this.pg.lit; gl.useProgram(p);
      gl.uniform3fv(u.uKey, key.direction);
      gl.uniform3fv(u.uKeyColor, key.color.map(c => c * this.sky));
      gl.uniform4f(u.uSurface, rig.relief, rig.contact, rig.rim, rig.gloss);
      gl.uniform3f(u.uModel, rig.soles, rig.shoulder, rig.key);
      gl.uniform1i(u.uPass, this.pass);
      this.bind(u, 'uA', this.fb.t[0], 0); this.bind(u, 'uB', this.fb.t[1], 1); this.bind(u, 'uC', this.fb.t[2], 2); this.bind(u, 'uO', this.himself(tex.col), 3); this.bind(u, 'uM', this.mem[0].t, 4); this.bind(u, 'uG', this.kin.t[0], 5); gl.uniform1i(u.uKin, some ? 1 : 0); gl.uniform1i(u.uHide, this.hide); this.mine(u); gl.uniform3fv(u.uRim, this.own?.c ?? [0, 0, 0]); gl.uniform2i(u.uCam, cam[0], cam[1]); gl.uniform1i(u.uH, H); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uSp, look.sp); gl.uniform1f(u.uTime, time * rig.wind); gl.uniform1f(u.uVig, look.vignette); gl.uniform1f(u.uBands, look.bands); gl.uniform3fv(u.uAmb, look.ambient); gl.uniform3fv(u.uEdge, look.edge); gl.uniform4fv(u.uFog, look.fog); gl.uniform2f(u.uHero, hero[0], hero[1]); gl.uniform1f(u.uClear, this.clear / .3); gl.uniform1i(u.uBlend, this.blendKnight ? 1 : 0); gl.uniform3fv(u.uAir, this.air); const L = lights.slice(0, 32); this.lightCount = L.length; gl.uniform1i(u.uCount, L.length); if (L.length) { gl.uniform4fv(u.uL, L.flatMap(l => [l.x, l.z, l.h, l.r])); gl.uniform3fv(u.uK, L.flatMap(l => l.c.map(c => c * l.i))); } gl.uniform1i(u.uPal, look.palette.length); if (look.palette.length) gl.uniform3fv(u.uP, look.palette.flatMap(hex)); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    { const { p, u } = this.pg.hot; gl.useProgram(p); gl.uniform1f(u.uThreshold, rig.threshold); gl.uniform2i(u.uSize, W, H); gl.viewport(0, 0, Math.ceil(W / 4), Math.ceil(H / 4)); for (const [to, from, x, y] of [[this.glowA, this.scene, 0, 0], [this.glowB, this.glowA, 1, 0], [this.glowA, this.glowB, 0, 1]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); this.bind(u, 'uT', from.t[0], 0); gl.uniform2f(u.uStep, x * rig.radius, y * rig.radius); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.viewport(0, 0, W, H); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.lit.f); { const { p, u } = this.pg.post; gl.useProgram(p); this.bind(u, 'uT', this.scene.t[0], 0); this.bind(u, 'uG', this.glowA.t[0], 1); gl.uniform1f(u.uGlow, this.glow * rig.bloom);
      gl.uniform1i(u.uPass, this.pass);
      gl.uniform4f(u.uGrade, 2 ** rig.exposure, rig.contrast, rig.saturation, rig.temperature);
      gl.uniform3fv(u.uAir, this.air); gl.uniform2f(u.uRes, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    effects?.();
    const { uiW, uiH, zoom } = this.view;
    this.flush(tex.col, tex.nrm, sh, fx, ui);
    this.W = uiW; this.H = uiH;
    this.onHud = true; this.under = false; const P = this.pane; this.from = P ? [P.x, P.y] : [0, 0];
    hud();
    const apart = zoom !== 1 || this.under || !!P && !!this.kept;
    if (apart) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.f);
      gl.viewport(0, 0, uiW, uiH);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    }
    this.flush(tex.col, tex.nrm, sh, fx, ui, apart);
    if (this.trim) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.thin.f); gl.viewport(0, 0, this.FW, this.FH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.W = this.FW; this.H = this.FH; if (P) this.from = [Math.round(P.x * this.per), Math.round(P.y * this.per)]; this.trim(); this.flush(tex.col, tex.nrm, sh, fx, ui, true); }
    this.onHud = false; this.from = [0, 0];
    this.W = W; this.H = H;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); { const { p, u } = this.pg.out; gl.useProgram(p); this.bind(u, 'uT', this.lit.t[0], 0); this.bind(u, 'uX', this.thin.t[0], 1); this.bind(u, 'uHud', this.scene.t[0], 2); gl.uniform1f(u.uHudOpacity, this.hudOpacity); gl.uniform1i(u.uFine, this.trim ? this.fine : 0); gl.uniform1i(u.uUnder, this.under ? 1 : 0); { const s = this.scale, f = this.fine, FW = this.FW, FH = this.FH, h = this.cv.height; gl.uniform2f(u.uTo, 1 / s, (uiH * s - h) / s); gl.uniform4f(u.uWorld, W, H, zoom, s * zoom); gl.uniform2f(u.uTravel, this.travel[0], -this.travel[1]); gl.uniform4f(u.uBit, 1 / (FW * f), 1 / (FH * f), 0, (FH * f - h) / (FH * f)); } gl.uniform2i(u.uOver, ...this.over); { const K = P && this.kept; gl.uniform4f(u.uPane, ...(K ? [P.x, uiH - P.y - P.h, P.x + P.w, uiH - P.y] as const : [0, 0, 0, 0] as const)); if (K) { this.bind(u, 'uKept', K.t, 4); gl.uniform3f(u.uKeptAt, K.w, K.h, K.scale / this.scale); } } if (this.door[3]) {
      this.bind(u, 'uLeaf', this.leaf, 3);
      gl.uniform2f(u.uScreen, this.cv.width, this.cv.height);
    }
    gl.uniform4fv(u.uDoor, this.door); gl.uniform2f(u.uRes, uiW, uiH); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  }
}
