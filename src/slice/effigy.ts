// The knight on the equipment screen, drawn front-on with his hands on
// the pommel. Coordinates are relative to the centre line of the blade.
import type { View } from './view';
import type { Wear } from '../sim/data.ts';

type Run = { x: number; y: number; w: number; h: number; ink: string; part?: Wear };
const width = 121, height = 192, centre = 60;
const black = '#090810', shade = '#14131f', mail = '#252535', steel = '#424459', edge = '#78758a';
const deep = '#290f1b', red = '#561829', fold = '#882332', fire = '#bd3b36', light = '#ed8151';
const tarnish = '#553525', bronze = '#98613a', gold = '#daa25b', sun = '#ffe69a';
const reflections = new Map([[mail, '#35364d'], [steel, '#6d7089'], [edge, '#b6b5c3'], [tarnish, bronze], [bronze, gold], [gold, sun], [red, fold], [fold, fire], [fire, light]]);

function carve() {
  // Raster once, keeping the equipment slot each highlight belongs to.
  const pixels = new Array<string>(width * height);
  const parts = new Array<Wear | undefined>(pixels.length);
  let part: Wear | undefined, side = 1;
  function dot(x: number, y: number, c: string) {
    const i = centre + side * x + width * y;
    pixels[i] = c;
    parts[i] = part;
  }
  function box(c: string, x: number, y: number, w: number, h: number) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c);
  }
  function line(c: string, ...p: number[]) {
    for (let i = 2; i < p.length; i += 2) {
      const x = p[i - 2], y = p[i - 1], dx = p[i] - x, dy = p[i + 1] - y, n = Math.max(1, Math.abs(dx), Math.abs(dy));
      for (let j = 0; j <= n; j++) dot(x + Math.round(dx * j / n), y + Math.round(dy * j / n), c);
    }
  }
  function face(c: string, ...p: number[]) {
    const ys = p.filter((_, i) => i % 2);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const cuts: number[] = [];
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const a = p[i + 1], b = p[j + 1];
        if ((a > y) !== (b > y)) cuts.push(Math.round(p[i] + (p[j] - p[i]) * (y - a) / (b - a)));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i < cuts.length; i += 2) for (let x = cuts[i]; x < cuts[i + 1]; x++) dot(x, y, c);
    }
    line(c, ...p, p[0], p[1]);
  }
  function pair(paint: () => void) {
    for (side of [-1, 1]) paint();
    side = 1;
  }

  // A gilt sun incised behind the cowl.
  for (const r of [25, 28, 29]) for (let i = 0; i < 240; i++) {
    const a = i * Math.PI / 120;
    dot(Math.round(r * Math.cos(a)), 37 + Math.round(r * Math.sin(a)), r === 28 ? '#86512e' : '#513226');
  }
  pair(() => {
    for (let i = 0; i < 14; i++) {
      const a = i * Math.PI / 18, d = i % 3 ? 34 : 37;
      line(i % 3 ? tarnish : bronze, Math.round(31 * Math.sin(a)), 37 - Math.round(31 * Math.cos(a)),
        Math.round(d * Math.sin(a)), 37 - Math.round(d * Math.cos(a)));
    }
    face(bronze, 30,37, 34,35, 44,37, 34,39);
    box(gold, 32,37, 6,1);
    // Cape. The tails end at different heights.
    const hem = side === 1 ? 156 : 166;
    face(black, 0,35, 24,42, 34,61, 39,109, 49,hem-6, 43,hem-10, 44,hem+1, 30,hem-5, 23,hem+4, 0,145);
    face(deep, 21,53, 32,62, 37,111, 46,hem-10, 40,hem-16, 41,hem-3, 32,hem-9);
    face(red, 31,81, 35,117, 41,hem-16, 35,hem-23);
    line(fold, 34,91, 37,123, 43,hem-15);
    // Cuisse, knee, greave and sabaton.
    part = 'boots';
    face(black, 3,99, 24,96, 27,124, 26,130, 30,136, 28,147, 30,168, 36,175, 37,181, 27,183, 15,182, 13,177, 14,168, 10,146, 8,141);
    face(shade, 9,112, 23,110, 24,129, 18,133, 11,130);
    face(mail, 20,113, 24,111, 25,127, 22,124);
    face(mail, 10,135, 20,129, 26,133, 27,140, 21,147, 13,144);
    face(steel, 19,131, 26,134, 26,139, 21,142);
    line(edge, 17,132, 21,130, 26,133);
    line(tarnish, 12,144, 21,147, 27,142);
    face(shade, 12,147, 21,150, 26,145, 28,165, 17,169);
    face(mail, 22,150, 26,146, 28,163, 24,164);
    line(steel, 26,148, 27,161);
    line(bronze, 17,169, 26,166, 29,167);
    face(mail, 17,173, 27,169, 34,176, 34,179, 16,179);
    face(steel, 24,174, 28,171, 34,177, 31,177);
    line(black, 19,174, 25,173, 30,177);
    line(edge, 29,173, 34,176);
    part = 'mail';
    // Dark tabard and overlapping breastplate.
    face(black, 0,39, 27,46, 22,78, 20,88, 30,112, 9,123, 0,119);
    face(shade, 0,50, 23,53, 16,88, 21,102, 0,110);
    face(mail, 3,53, 19,51, 15,68, 0,78);
    line(steel, 0,76, 17,67);
    for (const y of [81,87,93]) line(mail, 2,y, 17,y-5);
    face(deep, 1,94, 13,93, 18,133, 6,147);
    face(red, 10,106, 13,106, 16,131, 13,135);
    line(bronze, 10,119, 12,136, 7,142);
    for (let j = 0; j < 3; j++) {
      const x = 14 + 2*j, y = 93 + 7*j;
      face(black, x-2,y, x+6,y-2, x+10,y+6, x,y+10);
      face(mail, x,y, x+5,y, x+8,y+5, x+1,y+8);
      line(steel, x+1,y+8, x+8,y+5);
    }
    // Elbows draw in towards the hilt.
    face(black, 15,51, 34,48, 37,68, 32,80, 9,90, 2,75, 20,66);
    face(shade, 21,56, 32,55, 34,69, 26,77, 18,77);
    line(steel, 32,59, 34,67, 32,73);
    face(mail, 6,74, 26,64, 32,71, 29,78, 9,87);
    face(steel, 8,74, 25,65, 29,69, 11,77);
    line(edge, 15,70, 25,65, 27,66);
    for (const x of [13,20,25]) {
      const y = 71 - Math.round((x-13)*.45);
      line(black, x,y, x+4,y+11);
      line(x===13 ? gold : steel, x+1,y, x+3,y+4);
    }
    // Large layered pauldrons.
    for (const [x,y,w] of [[22,52,15],[19,45,19],[15,39,23]]) {
      face(black, x-2,y+2, x+9,y-3, x+w-4,y+1, x+w,y+12, x+5,y+9);
      face(mail, x,y+2, x+9,y-1, x+w-5,y+2, x+w-2,y+9, x+6,y+7);
      face(steel, x+9,y-1, x+w-5,y+2, x+w-2,y+8, x+w-7,y+6);
      line(edge, x+8,y-1, x+w-5,y+2, x+w-3,y+5);
      line(bronze, x+5,y+8, x+w-2,y+10);
      dot(x+w-4,y+8,gold);
    }
    part = undefined;
  });
  // Hood and scarf. The face is a single deep shadow.
  part = 'helm';
  face(black, -17,37,-12,20,-7,15,2,13,10,17,14,24,16,34,23,41,9,54,0,57,-19,47,-21,42);
  face(red, -16,38,-10,20,-5,17,2,15,10,19,14,34,20,41,7,50,-4,52,-18,44);
  face(fold, -14,33,-10,20,-4,16,3,16,10,20,3,19,-6,26);
  line(light,-13,28,-10,20,-5,17,1,15,6,17);
  line(fire,10,20,13,25,15,34,20,41);
  face(black,-11,35,-7,26,1,22,8,27,11,39,3,46,-7,43);
  line(fire,-13,36,-8,26,1,22,7,26);
  face(deep,-18,40,-7,43,9,39,17,34,14,44,2,53,-12,49);
  line(fire,-17,40,-9,42,3,41,13,37);
  line(fold,-11,45,0,49,11,43);
  face(deep, -12,34,-8,26,1,22,10,29,1,25,-6,29);
  line(red,-13,36,-9,30,1,24,7,27);
  line(bronze,-15,37,-12,28,-5,23,1,21,6,23);
  line(fold,-9,39,-6,37,2,39,9,36);
  line(deep,-8,36,-3,38,7,36);
  pair(()=>{
    line('#712727',2,33,6,31);
    line(fire,2,32,6,30);
    line(sun,3,32,5,31);
    dot(4,31,sun);
    line(tarnish,11,45,18,42,19,45,14,48);
    dot(17,44,gold);
  });
  part = 'relic';
  line(bronze,-11,51,-1,61,10,51);
  face(gold,0,56,4,61,0,66,-4,61);
  face(red,0,58,2,61,0,64,-2,61);
  dot(0,60,sun);
  part = 'mail';
  pair(()=>{
    line(steel,5,62,15,54);
    line(shade,4,66,14,61,15,56);
    line(tarnish,20,47,24,40,30,43);
    line(edge,23,45,26,42,29,43);
    line(steel,28,44,32,48);
    for(const i of [25,31,34]) dot(i,48+Math.floor((i-24)*.22),gold);
    line(bronze,12,56,16,52,18,55,14,59);
    dot(16,54,gold);
    line(steel,18,76,23,74);
    line(edge,14,72,18,70);
    line(steel,11,79,6,81);
    line(edge,10,76,5,78);
    line(tarnish,4,92,12,91,16,93);
    dot(9,93,gold);
  });
  part = 'boots';
  pair(()=>{
    line(steel,14,136,18,134,21,140,21,145);
    line(tarnish,14,139,17,144,21,145,26,141);
    dot(24,136,edge);
    line(mail,16,150,18,165);
    line(steel,23,150,24,158);
    line(edge,19,175,24,174);
  });
  // Book hanging from his belt.
  part = 'libram';
  face(black,19,93,31,96,28,116,14,112);
  face(bronze,20,95,30,97,27,114,16,111);
  face(deep,21,97,29,98,26,112,18,110);
  line(gold,24,100,22,108);
  line(gold,20,103,26,104);
  // Sword point on the step, the gauntlets closed over the grip.
  part = 'weapon';
  face(black,-7,98,7,98,5,170,0,185,-5,170);
  face(steel,-5,102,5,102,3,170,0,181,-3,170);
  face(mail,0,106,4,106,3,170,0,181);
  line(edge,-5,104,-3,170,0,181);
  line(steel,5,104,3,170,0,181);
  line(edge,0,113,0,158);
  box(black,-4,70,9,30);
  box(tarnish,-2,70,5,30);
  line(bronze,1,73,1,98);
  pair(()=>{
    face(black,0,94,13,98,21,95,25,98,19,104,8,103,0,111);
    face(bronze,0,96,13,100,21,97,22,99,18,102,8,101,0,108);
    line(gold,0,96,13,100,21,97);
    face(black,1,75,10,71,15,83,4,89,0,87);
    for(let i=0;i<4;i++) {
      const y=77+i*3;
      line(mail,1,y,10,y-4,12,y-2,4,y+1);
      line(steel,2,y,10,y-4);
    }
  });
  face(gold,0,68,5,72,0,78,-5,72);
  face(tarnish,0,70,3,72,0,75,-3,72);
  face(sun,0,97,3,101,0,105,-3,101);
  box(red,-1,100,3,3);
  dot(0,100,light);
  line(gold,0,108,0,113);
  line(bronze,-2,114,0,118,2,114);
  line(steel,-3,121,-2,153);
  line(edge,2,161,0,179);

  // Merge flat areas into rectangles for the game's sprite batch.
  const runs: Run[] = [], above = new Array<Run>(width);
  for (let y = 0; y < height; y++) for (let x = 0; x < width;) {
    const i = y * width + x, ink = pixels[i], part = parts[i], a = above[x];
    let w = 1;
    while (x+w < width && ink === pixels[i+w] && parts[i+w] === part) w++;
    if (ink) {
      if (a && a.y+a.h === y && a.w === w && a.ink === ink && a.part === part) a.h++;
      else runs.push(above[x] = { x: x-centre, y, w, h: 1, ink, part });
    }
    x += w;
  }
  return runs;
}

let carving: Run[] | undefined;
export function effigy(v: View, cx: number, y: number, size: number, equipped: ReadonlyMap<Wear, unknown>, lit?: Wear) {
  carving ??= carve();
  const scale = size / height;
  const px = (n: number) => Math.round(n * scale);
  const base = y + px(182);
  for (const [w,h,c] of [[51,3,'#302332'], [46,2,'#483340'], [42,1,'#755041']] as const)
    v.rect(cx - px(w), base + h, 2*px(w), h, c);
  v.rect(cx - px(39), base - 1, px(78), 3, black);
  for (const a of carving) {
    const x0 = px(a.x), y0 = px(a.y), w = px(a.x+a.w)-x0, h = px(a.y+a.h)-y0;
    if (!w || !h) continue;
    const c = a.part && equipped.has(a.part) ? reflections.get(a.ink) ?? a.ink : a.ink;
    v.rect(cx + x0, y + y0, w, h, a.part === lit && lit && c !== fire ? reflections.get(c) ?? c : c);
  }
  // Two votives at the feet. Only their light and the rising sparks move.
  for (const d of [-1,1]) {
    const x = cx + d*px(47), flicker = Math.sin(v.t*8+d)*Math.sin(v.t*5);
    v.rect(x-2,base-9,5,10,tarnish);
    v.rect(x-1,base-9,3,8,bronze);
    v.rect(x-1,base-9,2,5,gold);
    for (const r of [4,7,10]) v.rect(x-r,base-13-r,2*r+1,2*r+1,light,.06+.02*flicker);
    v.rect(x-1,base-14,3,4,fire);
    v.rect(x,base-16+Math.round(2*flicker),1,6-Math.round(2*flicker),sun);
    for (let i=0; i<5; i++) {
      const age = (v.t*.21 + i*.233 + d*.12 + 1) % 1;
      v.rect(x+Math.sin(i*27+age*7)*6, base-19-age*size*.61, 1, 1, gold, (1-age)*.86);
    }
  }
}
