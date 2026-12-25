// Fixed scenery painted with the knight's rasteriser, at the same scale.
// y is height. Only the fire itself and its draught move.
import { aim, at, frame, moved, noise, rot, TAU, type V3 } from '../math.ts';
import { Model } from '../mesh.ts';
import { render, type Style } from '../raster.ts';
import { styleA } from '../styleA.ts';

const cloth: Style = { ...styleA, floor: true, mats: { ...styleA.mats,
  brass: { ramp: ['#52321c','#845027','#af7e41','#cc9d55','#e9c27a','#fff3bd'], glow: .14, weight: 1.7 },
  flax: { ramp: ['#201b24','#392e32','#554343','#746055','#978571','#bca98a','#dbc9a0'], edge: 1, bias: -.13 },
  faded: { ramp: ['#1c0c18','#381622','#591e28','#792c2d','#9c4034','#b6593b'], weight: 1.15 },
  binding: { ramp: ['#1e1317','#3b2420','#68432a','#935f36','#c39255','#e9c482'], weight: 1.25, edge: 1 },
  coal: { ramp: ['#481116','#902117','#e74617','#ff9430'], glow: .93, weight: 1.25 },
} };

function shelter() {
  const m = new Model();
  // Bent ashen poles with a ridgepiece that projects over the door.
  for (const z of [-22,22]) {
    m.limb('bark',[0,0,z],[0,56,z],1.6,1.3);
    m.ball('binding',frame([0,55,z]),1.85);
  }
  m.limb('leather',[0,51,-26],[0,51,33],1.4,1.2);
  m.plate('void',frame([0,0,10]),[[-27,0],[0,47],[27,0]],.5);
  m.box('dark',frame([0,1,16]),[21,1,8]);
  // One corner of an old striped blanket catches the lantern light.
  m.box('faded',frame([6,1,22]),[9,1,6],{frag(u,v) {
    return {mat: u<.1 || u>.9 ? 'binding' : 'faded',tone:.06*Math.sin(u*19)};
  }});
  m.limb('rag',[0,4,19],[12,4,19],2.7,2.4);

  for (const side of [-1,1]) {
    // The fly sags along the ridge and pulls into folds at the three pegs.
    const fly = (u: number, v: number): V3 => {
      const bell = Math.sin(v*Math.PI), pull = Math.sin(TAU*(u*2 + .11*bell));
      const x = 33*v - 3.8*bell + 1.25*pull*pull*v + .65*bell*Math.sin(24*u+v*3);
      const h = 52*(1-v) - 4.2*Math.sin(Math.PI*u)*(1-v) + v*(1.9+1.6*pull*pull);
      return [side*x,h,48*u-24];
    };
    m.grid('flax',36,15,fly,{ frag(u,v) {
      // Sewn-on pieces of replacement cloth, a red border worn to threads.
      const spot = noise(u*8,v*11,7);
      const d = Math.min(u,1-u,v,1-v);
      if (v > .98 && spot < .29) return {cut:true};
      const patch = Math.max(Math.abs(u+v*.12-.42)*8, Math.abs(v-u*.07-.55)*12);
      if (patch < 1) return {mat: patch > .77 && (u*14+v*21)%1 < .5?'binding':'rag', tone: -.08};
      if (d < .024 || d > .088 && d < .112 && spot > .24) return {mat:'binding', tone:-.1};
      if (d <= .088) return {mat:'faded', tone: -.12};
      const seam = Math.abs(.5-u);
      return {tone:(spot-.5)*.35 - (seam < .014 ? .22 : 0) - v*.1};
    }});
    for (const u of [0,.5,1]) {
      const p = fly(u,.86), peg: V3 = [side*(u === .5 ? 46 : 41),3,(u-.5)*54];
      m.limb('leather',[peg[0]+side,0,peg[2]],peg,1,1.1);
      m.tube('binding',[p,peg],() => .65);
    }
    // A tied-back door. The fabric gathers under a brass fastening.
    m.grid('flax',12,16,(u,v) => {
      const tuck = Math.exp(-((v-.7)**2)*72), wide = v*(17-12*tuck);
      const x = fly(1,v)[0] - side*wide*u;
      return [x,52-50*v,24 + Math.sin(u*11+v*3)*v*(1.8-1.6*tuck)+v];
    },{frag(u,v) {
      if (v>.67 && v<.73) return {mat:'brass'};
      if (u>.82 || v>.91) return {mat:'faded', tone: .22};
      return {tone:.31 + (u>.7 ? -.19 : 0)};
    }});
    m.ball('gold',frame([side*17,17,26]),1.3);
  }

  // A black iron lantern on the overhang.
  m.limb('iron',[0,50,31],[0,37,31],.68,.7);
  m.loft('iron',frame([0,34,31]),[{y:0,rx:4,rz:4},{y:3,rx:1,rz:1}],{seg:6});
  m.box('lamp',frame([0,31,31]),[2.5,3,2.5],{frag(){ return {tone:.2}; }});
  m.box('iron',frame([0,27,31]),[3.4,.9,3.4]);
  for (const x of [-2.4,2.4]) m.limb('iron',[x,27,33.5],[x,34,33.5],.53,.53);
  // A traveller's pack: two buckles, a blanket rolled up over it.
  const bag = rot(frame([-33,6,9]),0,-.8);
  m.box('leather',bag,[8,6,5]);
  m.box('binding',moved(bag,[0,3,5]),[8,2,.75]);
  const roll = rot(moved(bag,[0,9,0]),0,0,-Math.PI/2);
  m.loft('cowl',roll,[{y:-11,rx:4,rz:4},{y:11,rx:4,rz:4}]);
  for (const side of [-1,1]) {
    const x = side*5;
    m.loft('leather',moved(roll,[0,x,0]),[{y:-1,rx:4.5,rz:4.5},{y:1,rx:4.5,rz:4.5}]);
    m.box('leather',moved(bag,[x,1,6]),[1,5.5,.7]);
    m.box('gold',moved(bag,[x,2,6.8]),[1.2,.9,.4]);
  }
  // An old kite shield against a long spear, the same cross as the altar.
  const spear = aim([29,0,22],[-.2,1,-.04]);
  m.limb('brass',spear.o,at(spear,[0,51,0]),1,1);
  m.plate('blade',moved(spear,[0,50,0]),[[-2.5,2],[0,12],[2.5,2],[0,0]],1.2,{ridge:true});
  m.limb('cape',at(spear,[0,46,0]),at(spear,[0,50,0]),1.5,1.5);
  m.grid('cape',15,3,(u,v)=>[19.8+20*u,47-5*u+3*Math.sin(u*4)-v*4,20+Math.sin(7*u)*2],
    {frag(u,v) {return u>.8+Math.abs(v-.5)*.4 ? {cut:true} : {tone:.38};}});
  const shield = rot(frame([23,13,28]),-.28,-.35,.17);
  for (const k of [1,.84]) m.plate(k===1?'iron':'faded',shield,
    [[0,-14],[-8,-5],[-10,4],[-10,11],[0,13],[10,11],[10,4],[8,-5]].map(([x,y])=>[x*k,y*k]),
    k===1?1.5:2,{frag(u,v) {return {tone:noise(u*6,v*4,4)*.21};}});
  m.box('brass',moved(shield,[0,1,2.5]),[1.3,9,.55]);
  m.box('brass',moved(shield,[0,4,2.5]),[6.4,1.2,.55]);
  m.ball('gold',moved(shield,[0,4,3]),1.6);
  for (const x of [-7,7]) m.mark(at(shield,[x,8,2]),'#dfb779',.3);
  for (let h=-7; h<10; h++) m.mark(at(shield,[0,h,3]),h===4?'#fce4b5':'#cfa064',.2);
  return render(m,.59,cloth,152);
}

function hearth() {
  const m = new Model();
  m.ball('void',frame([0,0,0]),[17,1.7,17]);
  for (let i=0; i<14; ++i) {
    const a=TAU*i/14, r=16+Math.sin(i*17);
    const f=rot(frame([Math.sin(a)*r,1.4,Math.cos(a)*r]),.16,a,.24*Math.sin(i*5));
    m.box('stone',f,[3.2+(i%3)*.3,2+(i%4)*.47,2.6],{frag(u,v){return {tone:noise(u*3,v*2,i)*.23};}});
  }
  for (let i=0; i<34; ++i) {
    const a = i*2.4, r = Math.sqrt(i)*2;
    m.box(i%4?'coal':'bark',rot(frame([Math.sin(a)*r,1.4,Math.cos(a)*r]),.35,a,.1),[1.9,1.4,1.5]);
  }
  for (let i=0; i<5; ++i) {
    const a=i/5*TAU;
    m.limb('bark',[12*Math.cos(a),3,12*Math.sin(a)],[0,8+i,0],2.65,2.1,{flat:true,frag(u,v) {
      return (v>.5 && noise(u*21,v*3,i)>.64) ? {mat:'coal'} : {tone:-.12};
    }});
  }
  return render(m,0,cloth,72);
}

function kindling() {
  const m = new Model();
  for (const [x,y,z,angle] of [[-4,2,0,-.35],[0,2,1,-.28],[4,2,-1,-.41],[-2,5,-1,-.26],[2,5,0,-.33]]) {
    const f = rot(frame([x,y,z]),Math.PI/2,angle);
    const length = 7+Math.sin(z*12+x*5);
    m.loft('bark',f,[{y:-length,rx:2.1,rz:2.3},{y:length,rx:2.4,rz:2.1}],{seg:6,flat:true});
    m.loft('binding',f,[{y:length,rx:1.75,rz:1.5},{y:length+.4,rx:1.75,rz:1.5}],{seg:6,flat:true});
  }
  return render(m,0,cloth,72);
}

function seat() {
  const m = new Model(), log = rot(frame([0,5,0]),0,-.83,-Math.PI/2);
  m.loft('bark',log,[{y:-15,rx:5.7,rz:5.7},{y:-2,rx:5.5,rz:5.5},{y:16,rx:5.3,rz:5.3}],
    {seg:11,flat:true,frag(u,v){return {tone:(noise(u*34,v*5,7)-.5)*.6+.1};}});
  for (const [r,y] of [[4.5,16],[3,16.3],[2,16.6]]) {
    m.loft(r===3?'binding':'brass',moved(log,[0,y,0]),[{y:0,rx:r,rz:r},{y:.3,rx:r,rz:r}],{seg:10});
  }
  // Long shallow splits in the bark.
  for (const [a,b,z] of [[-12,9,3],[-4,12,1],[-12,-1,-1]]) {
    const x = Math.sqrt(30-z*z);
    m.tube('bark',[at(log,[-x,a,z]),at(log,[-x-.1,(a+b)*.5,z+.4]),at(log,[-x,b,z])],()=>.54,{frag(){return {tone:-.27};}});
  }
  m.limb('bark',[1,6,0],[4,9,-2],2.2,1.6);
  m.ball('binding',frame([4,9,-2]),1.65);
  // A discarded iron cup and its handle.
  m.loft('steel',frame([-7,10,-6]),[{y:0,rx:2,rz:2},{y:4.5,rx:2.6,rz:2.6}],{seg:8,cap:false});
  m.loft('blade',frame([-7,14,-6]),[{y:0,rx:2.65,rz:2.65},{y:1,rx:2.65,rz:2.65}],{seg:8,cap:false});
  m.tube('iron',[[-9,14,-6],[-11,14,-6],[-11,12,-6],[-9,11,-6]],()=>.7);
  return render(m,0,cloth,72);
}

export const bivouac = { shelter, hearth, seat, kindling };
