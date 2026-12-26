// One floor plan, in art pixels. Keep complete animation tracks, not a second list
// of frames: a newly baked direction or effect should appear on the next visit.
import type { DisplayLetters } from './typefaces.ts';
import type { Atlas } from '../game';
import { TOME, ENTRIES, type Entry } from '../sim/tome.ts';
import { TOLLS } from '../sim/data.ts';
import { PLACES } from '../sim/places.ts';

export const wings = ['Cast', 'Scenes', 'World', 'Effects', 'Parts', 'Icons', 'Frames', 'Vitals', 'Type'];
export const titles = ['The knight and the dead', 'Live demonstrations', 'The grounds', 'Spells and strikes',
  'Summons and remains', 'Icons and blessings', 'Interface', 'Blood and grace', 'Lettering'];
export const ink = ['#e1b976','#95d7cd','#b9ce89','#ed9c73','#c9a5d6','#edd187','#c7b49c','#df8381','#cdc1a8'];
type Anim = Atlas['fx'][string];
export interface Exhibit {
  key: string; label: string; group: string; wing: number; track: Anim; match: string;
  entry?: Entry; place?: string; tier?: number; ground?: boolean; sign?: string;
  // Bounding box of the entire motion relative to the pivot. No per-frame recentering.
  left: number; top: number; w: number; h: number;
  x: number; y: number; size: number; // centre and width of the plinth
}
export interface Hall { wing: number; x: number; y: number; w: number; h: number; pieces: Exhibit[] }
const names: Record<string,string> = {
  blade:'Knight', skel:'Skeleton', pall:'Pallbearer', thur:'Thurifer', thurspin:'Censer', brute:'Giant',
  boss:'Hollow Abbot', ringer:'The great swing', unrung:'Unrung', bigbell:'Abbot bell',
  team:'Hearse horses', teamdown:'Fallen horses', coach:'Hearse', coachover:'Wreck', gravegold:'Spoils',
  atk:'Attack', atk1:'Slash', atk2:'Backhand', atk3:'Slam', cast:'Judgment', die:'Death', gavel:'Hammer', daze:'Stagger',
  rent_0:'Broken floor, small', rent_1:'Broken floor', rent_2:'Broken floor, large', coals:'Burning ground', rend_0:'Split floor, small', rend_1:'Split floor', rend_2:'Split floor, large', cleft_0:'Flash of the split, small', cleft_1:'Flash of the split', cleft_2:'Flash of the split, large',
};
export const displayKey = (key: string) => key.replace(/(^|[._])nave(?=[._]|$)/, '$1church');
const pretty = (k: string) => names[k] ?? displayKey(k).replace(/^b_/,'').replace(/^x_/,'broken ').replaceAll('_',' ').replace(/^./, c => c.toUpperCase());
const cast = ['blade','skel','wraith','archer','priest','pall','thur','thurspin','brute','team','coach','teamdown','coachover','gravegold','boss','ringer','unrung','bigbell'];
const parts = /^(b_|axe|ghound|gstag|phoenix|wheel_|palm[RL]_|claw_)/;
const art = /^(logo$|limb_|roots$|moonglass$|slab_|ash$|wardrobe_|leaves_|rune$|find$|mark_|card_|shut_|corner_|niche_|mould_|slot_|rivet_|rule$|crest$|face$|skull$|charge_|bar_|cap_|space_|lmb_|rmb_|pad_|stick_|bead$|plate_|chart_|god_|sign_|you_)/;
const plain = (s: string) => s.replace(/[_./-]/g, ' ').toLowerCase();
export function matches(e: Exhibit, query: string) {
  return plain(query).trim().split(/\s+/).every(word => e.match.includes(word));
}

export function exhibits(a: Atlas): Hall[] {
  const halls: Hall[] = wings.map((_,wing) => ({wing,x:0,y:0,w:1152,h:0,pieces:[]}));
  function put(wing: number, group: string, key: string, label: string, track: Anim, extra = '') {
    let l=Infinity, t=Infinity, r=-Infinity, b=-Infinity;
    for (const dir of track.f) for (const i of dir) {
      const [, , w,h,x,y]=a.frames[i];
      l=Math.min(l,-x); t=Math.min(t,-y); r=Math.max(r,w-x); b=Math.max(b,h-y);
    }
    const e: Exhibit={wing,group,key,label,track,match:plain([wings[wing],group,key,label,extra].join(' ')),
      left:l,top:t,w:r-l,h:b-t,x:0,y:0,size:0};
    halls[wing].pieces.push(e); return e;
  }
  for(const id of [...cast,...Object.keys(a.chars).filter(id=>!cast.includes(id))]) {
    const tracks=a.chars[id]; if(!tracks) continue;
    const c=cast.includes(id), wing=c?0:parts.test(id)?4:2;
    for(const [move,track] of Object.entries(tracks)) {
      const title=pretty(id);
      const label=move==='idle' && !c ? title : title+' '+pretty(move).toLowerCase();
      put(wing,title,id+'.'+move,label,track, id==='blade'?'hero actor greatsword rapier claymore':c?'monster actor':'');
    }
  }
  // The first aisle compares the whole cast in motion, with the remaining
  // clips still grouped by actor. Keep the original action in the search index.
  const entrance=['blade.idle','skel.run','wraith.run','archer.run','pall.run','priest.run','brute.run','thur.run','team.run','boss.run'];
  const front=entrance.map(key=>halls[0].pieces.find(p=>p.key===key)!);
  for(const p of front) p.sign=p.key==='team.run'?'Hearse':p.key==='boss.run'?'Abbot':p.group;
  halls[0].pieces=[...front,...halls[0].pieces.filter(p=>!p.sign)];
  for(const [id,track] of Object.entries(a.fx)) {
    const icon=/^[ijIJ]_/.test(id), wing=icon?5:/^(globe|grace)_/.test(id)?7:art.test(id)?6:3;
    const title=icon?ENTRIES.get(id.slice(2))?.name:undefined;
    put(wing,wings[wing],id,title??pretty(id),track,id==='gavel'?'inquisitor hammer triangle three nails':id.startsWith('rent_')?'claymore slam judgment broken floor crack':id.startsWith('rend_')?'greatsword third strike slam split floor crack':'');
  }
  // The font entries store a fill, an outlined letter and an advance. The large face has one frame per finish.
  const font=a as Atlas & {name: Atlas['glyph'];big: DisplayLetters};
  for(const [face,letters] of [['Text',a.glyph],['Names',font.name],['Large',font.big]] as const) {
    for(const [ch,g] of Object.entries(letters)) {
      const f=g.slice(0,-1).map((i: number)=>[i]);
      put(8,face,face+'.'+ch,face+' '+ch,{n:1,fps:1,f},'font glyph');
    }
  }
  put(8,'Ink','pixel','Solid fill',{n:1,fps:1,f:[[a.px]]});
  // Ground is a seamless pair of textures rather than a frame in the atlas.
  const ground=put(2,'Floor','ground','Ground tile',a.chars.tomb1.idle,'terrain');
  ground.ground=true; ground.w=ground.h=1024; ground.left=ground.top=0;

  // These are live simulations when opened. Their small signs use the actual icons,
  // animated actors and equipment from the game.
  function scene(e: Entry, group: string, key=e.id, label=e.name) {
    const {icon,site,foe}=e.pic;
    const actor=a.chars[foe==='hearse'?'team':foe??site??''];
    const track= e.id==='n_hammer'?a.fx.gavel : e.id==='n_nail'?a.fx.nail :
      a.fx['I_'+icon] ?? a.fx['J_'+icon] ?? (actor && Object.values(actor)[0]) ?? a.chars.blade.idle;
    const p=put(1,group,'scene.'+key,label,track,[e.kind,e.show.walk?.way,e.show.foe,...e.text].join(' '));
    p.entry=e; return p;
  }
  for(const c of TOME) for(const g of c.groups) for(const e of g.of) {
    // Keep the triangle and the hammer clear of the crowd. Leave the book's
    // setup alone, including the number of targets in its demonstrations.
    const visit=e.id==='n_hammer'?{...e,show:{...e.show,n:1}}:e;
    scene(visit,c.name+' / '+g.name);
  }
  const base=ENTRIES.get('b_strike')!;
  const still:Entry={...base,show:{do:'stand',n:0},kind:'Study',text:[]};
  scene({...still,pic:{site:'tome'}},'Landmarks','camp','Camp').match+=' gate altar chest book ash tree';
  const globe=scene({...still,pic:{site:'flask'}},'Interface','globe','Health and souls');
  globe.match+=' blood globe ward xp hud';
  for(const [id,place] of Object.entries(PLACES)) {
    const p=scene({...still,pic:{site:place.parts[0].id}}, 'Landmarks', 'site.'+id, pretty(id));
    p.place=id;
  }
  const examples:Record<string,string>={hurry:'f_skel',twins:'f_swift',mile:'f_hearse',volley:'f_archer',
    standard:'f_rank',double:'f_boss',restless:'mi_wheel',great:'f_ember',last:'f_boss'};
  TOLLS.forEach((q,i)=>{
    const e=ENTRIES.get(examples[q.id])??base;
    const show=q.id==='twins'?{...e.show,n:2}:q.id==='restless'?{...e.show,hp:1}:e.show;
    const p=scene({...e,show,text:[q.text]}, 'Difficulty', 'toll.'+q.id, q.name);
    p.tier=i+1;
  });

  // Short aisles for tiny pieces. Leave room above every wing for its inscription.
  const cols=[front.length,12,9,12,12,24,12,24,24];
  const bottoms=[0,0,0];
  for(const h of halls) {
    const i=h.wing, col=i%3, count=cols[i], size=h.w/count;
    h.x=col*(h.w+60); h.y=bottoms[col]; h.h=44+Math.ceil(h.pieces.length/count)*size;
    bottoms[col]=h.y+h.h+52;
    h.pieces.forEach((p,k)=>{p.x=h.x+(k%count+.5)*size; p.y=h.y+44+(Math.floor(k/count)+.5)*size; p.size=size;});
  }
  return halls;
}

/** Coordinates are in the game's own pixels, independent of screen density.
 * The view never allocates a render target the size of the whole museum. */
export class Lens {
  x=0; y=0; k=1;
  zoom(factor: number, dx: number, dy: number, min=.0125) {
    const old=this.k;
    this.k=Math.max(min, Math.min(20,old*factor));
    this.x+=dx*(1/old-1/this.k); this.y+=dy*(1/old-1/this.k);
  }
  pan(dx: number,dy: number) { this.x-=dx/this.k; this.y-=dy/this.k; }
}
