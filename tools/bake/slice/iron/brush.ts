// Cold Iron. Draw in a 24-unit square. Snap vertices first so a highlight
// stays one pixel wide on the slab, in the HUD and on the large cards.
import { Img } from '../../png.ts';
import { BOON } from '../../../../src/sim/data.ts';

type Ink = string | number;
type Stroke = (colour: Ink, ...points: number[]) => void;
export type Drawing = (brush: {
  p: Stroke; L: Stroke; D: Stroke;
  e: (c: Ink, x: number, y: number, rx: number, ry?: number) => void;
  star: (x: number, y: number, h: number, c?: Ink) => void;
  both: (paint: (polygon: Stroke, line: Stroke, dots: Stroke) => void) => void;
  big: boolean; small: boolean;
}) => void;

const pigments = {
  F: '341321 6d1d1b a7301a e75217 ff8922 ffd054 fff6b5',
  I: '11212d 17435c 28728a 41acbd 79e5df cafbee fffff9',
  S: '151837 262c67 4658ab 628de9 9dc5ff dfebff ffffff',
  R: '340d1b 651126 982039 d32b40 f76557 fca17f ffe5c2',
  G: '19221d 344129 56663c 87a94a b0da6c e5f794 fffff0',
  M: '201c38 3f3057 694d86 9870c5 c596e3 f5cdf2 fff9e7',
  Y: '301621 52231e 8c461f c9772e ffac3d ffdb71 fff2b0',
};
type Pigment = keyof typeof pigments;
const patrons: Record<string, Pigment> = { ember: 'F', pale: 'I', storm: 'S', martyr: 'R', grave: 'G' };
const colours: Record<string, Pigment> = {
  h: 'R', n: 'M', u: 'G', a: 'I', g: 'M', m: 'Y', v: 'S', b: 'S',
  g_choir: 'I', candle: 'F',
  u_cold: 'I', a_spark: 'S',
  sign_vault: 'R', sign_font: 'R', sign_gate: 'F', sign_tithe: 'F', sign_hearse: 'F',
  sign_soul: 'S', sign_shrine: 'S', sign_casket: 'Y', sign_elite: 'M',
  b_strike: 'R', b_cast: 'M', b_wrath: 'F', g_sword: 'R', g_even: 'I', g_hush: 'G',
  g_book: 'R', g_pillar: 'F', g_swords: 'S', g_mercy: 'I', g_mail: 'S', g_coat: 'R', g_steps: 'F', g_shoes: 'I',
  mask: 'R', glass: 'I', ring: 'I', tome: 'M', nail: 'R', feather: 'S', eye: 'G', chain: 'R',
  m_keen: 'G', m_surge: 'I', m_hardy: 'G', m_lore: 'M', m_choice: 'S', m_fury: 'F', m_stride: 'S', m_breath: 'I', m_flask: 'R', m_mercy: 'R',
  v_might: 'R', v_zeal: 'F', v_swift: 'I', v_endure: 'G', v_vigour: 'R', v_call: 'G', v_many: 'M',
};
const secondary: Record<string, Pigment> = { u: 'M', a: 'Y' };

// 0 ink, a-e steel, u-z bronze through bone, # and ! fresh blood.
// 1-7 carry the patron's colour. A-G carry the other patron on a duo.
function palette(id: string) {
  const b = BOON.get(id.replace(/^up_/, 'mi_')), family = id.split('_')[0];
  const primary = b ? patrons[b.p] : colours[id] ?? colours[family] ?? 'Y';
  const other = b?.p2 ? patrons[b.p2] : secondary[family] ?? 'F';
  const metal = '090811 272334 50495d 867d89 c3bfc1 fff5dd 4c2724 88502f c28648 efbc71 ffe39d fff7d3 b31830 ff8161';
  const ramp = [metal, pigments[primary], pigments[other]].join(' ').split(' ');
  return Object.fromEntries([...('0abcdeuvwxyz#!1234567ABCDEFG')].map((key,i) => [key, '#' + ramp[i]]));
}

export function paint(id: string, draw: Drawing, size: number, bare = false): Img {
  const image = new Img(size,size), colours = palette(id);
  if (!bare) image.fill('#080911');
  const scale = (size - 1) / 23;
  const snap = (x: number) => Math.round(x * (size - 1) / 23);
  function dot(c: Ink, x: number, y: number) {
    if (x >= 0 && y >= 0 && x < size && y < size) {
      if (!colours[c]) throw Error('Unknown ink ' + c + ' in ' + id);
      image.hex(x,y,colours[c]);
    }
  }
  const D: Stroke = (c,...xy) => {
    for (let i=0; i<xy.length; i+=2) dot(c,snap(xy[i]),snap(xy[i+1]));
  };
  const L: Stroke = (c,...xy) => {
    if (xy.length % 2 || !xy.every(Number.isFinite)) throw Error('Incomplete stroke in ' + id);
    let x = snap(xy[0]), y = snap(xy[1]);
    for (let i=2; i<xy.length; i+=2) {
      const u=snap(xy[i]), v=snap(xy[i+1]), dx=Math.abs(u-x), dy=-Math.abs(v-y);
      const sx=x<u?1:-1, sy=y<v?1:-1;
      let error = dx+dy;
      for (;;) {
        dot(c,x,y);
        if (x===u && y===v) break;
        const twice=2*error;
        if (twice>=dy) { error+=dy; x+=sx; }
        if (twice<=dx) { error+=dx; y+=sy; }
      }
    }
  };
  // Fill between pairs of intersections, then close the stepped outline.
  const p: Stroke = (c,...points) => {
    const xy=points.map(snap);
    for (let y=0;y<size;y++) {
      const cuts: number[]=[];
      for (let j=0,k=xy.length-2;j<xy.length;k=j,j+=2) {
        const x0=xy[k], x1=xy[j], y0=xy[k+1], y1=xy[j+1];
        if ((y0>y)!==(y1>y)) cuts.push(x0+(y-y0)*(x1-x0)/(y1-y0));
      }
      cuts.sort((a,b)=>a-b);
      for (let j=0;j+1<cuts.length;j+=2) for (let x=Math.ceil(cuts[j]);x<=cuts[j+1];x++) dot(c,x,y);
    }
    L(c,...points,points[0],points[1]);
  };
  function e(c: Ink,x: number,y: number,a: number,b=a) {
    for (let j=0;j<size;j++) for (let i=0;i<size;i++)
      if (((i/scale-x)/(a+.32))**2 + ((j/scale-y)/(b+.32))**2 <= 1) dot(c,i,j);
  }
  function star(x: number,y: number,h: number,c: Ink=7) {
    L(c,x,y-h,x,y+h); L(c,x-h+1,y,x+h-1,y);
    if (h>=3) e(c,x,y,1);
  }
  const mirror = (pen: Stroke): Stroke => (c,...q) => pen(c,...q.map((v,k)=>k%2?v:23-v));
  draw({p,L,D,e,star,big:size>=32,small:size<24,both(fn) {
    fn(p,L,D); fn(mirror(p),mirror(L),mirror(D));
  }});
  return image;
}
