// The camp knight, at rest. The folds of the hood fall into the cape on
// the far shoulder. Only the leading edges of the steel catch the fire.
import { carve } from './miniatures.ts';
import type { View } from './view';

const cloth = {
  k: '#090711', a: '#171423', b: '#29283c', c: '#444760', d: '#707693',
  e: '#a5b1ca', f: '#e1e3e3',
  s: '#42202a', t: '#744132', u: '#b57841', v: '#f0be6e', w: '#fff2bc',
  j: '#280f1d', r: '#581526', R: '#8a2330', o: '#bd392e', O: '#ef6743', h: '#ffac64',
};

const knight = carve([
  '.........................kkkkkk',
  '......................kkkOooRrrkk',
  '....................kkOhOOooRRRrrk',
  '...................kOOhOOOOooRRRrrk',
  '..................khOoooOoRoooRRRrrk',
  '.................khOoooRorRRoOoRRrrk',
  '.................kOOoRrrjrrRooOorrjkk',
  '................kOORrjkkkkjRRoORrrjjk',
  '...............khOrjkkkkkkkjrooRrrRrk',
  '...............kOrkkkkkkkkkkroRRrjRrk',
  '...............kRkkkkkkaakkkjRorrjrrk',
  '...............kjkkkwvkabkkkjRorjrrRk',
  '................kkkktkkbakkkrRoRrrRRrk',
  '.................kkkkkabkkkjROorrrRork',
  '..................kkkkkkkkjROorjrrRrrk',
  '................kkrjkkkkkrOOorjrrRrrrjk',
  '..............kkOoRrrjjrOOoRrjrrRoRrrrjk',
  '.............kvwuhOOoOOOooRrrrROoRrjjjrrk',
  '............kuuttrRRooRRrrjrrOoRrjkkkksrrk',
  '..........kkdeecbsrrrjjjjrrooRrjkcvwwvutjk',
  '.........kefddcbbaktRRRrrooRrjktwfeeeeddukk',
  '........kfedcbabbbakstuurrrjkkvfeddddddccutk',
  '.......kfdccbkabcccbbkutsskkeeeedddccbbbcbuk',
  '.......kevutttkceddddckkkkcdedcccccbbabbbbutk',
  '.......kttbbakbefeeeddccdceedcccbbbbaaaabbcsk',
  '........kccbakdeddddddcbbcdcbbkttubbaabccduk',
  '........kdcakbdecccccccccccbbbkksuttuuuutsk',
  '........kcbkkbdcbccbbbbbcccbakkbccbbbbbbask',
  '.......kecbakaccbbbbaabbcbbaakkdeeddcccbbkrk',
  '.......kdccakkbbbaaaaaabbbaakkkcddccccbbakrrk',
  '.......kcbbakkaccbbbccccbbbkajkccdcbbaabkjrrk',
  '.......kbbak.kdbccccccbbbakkrjkbccbbabbakjrrk',
  '......kvucsk..kbcbbbbbaaaakkrrjkacbbaacckjjrrrk',
  '.....kfecck...kbabcbbbbbabbkrrkkcdccceebkrrjrrk',
  '.....kfddck...kccbbbbbcccbkrrkcdeddddcbbkrrjrRk',
  '.....kedcbk...kbcccccbbbadutkdcddccbbbakrrjjrRrk',
  '.....kedcbk..kkttuttssttvuvkdcddccbaakkrrjjjrRrk',
  '.....kdcbbk..ksuvwwuuttuusskccdcbaakkrrRrjjjkrRrk',
  '.....kccbak..kctvttuttttsskdecbakkkjrrRrjjjakrRrk',
  '.....kuttk..kcbkskkkaaaakkudcbkkjjjjrrRrjjjkrRrrk',
  '....kdecak..kcbkatbbbbbckbttakrrjjjjrrRrjjkjrrRrk',
  '....kdccbk.kcbbkavcdddcakcdcbkarrjjjrrrRrjjkjjrRrk',
  '....kccbbkkedcbkavcbcbakdbcbakbarjjjrrRrjjjkjjrRrrk',
  '....kdcbakkddcbkauaaakacbccakdcbbajjrrRrjjakjjrrRrk',
  '....kcbakkcccbbkauakakccbbkkccbbajjrrRrjjjakjjrrRrk',
  '.....kukkkbbbaakaktbbkbbcbbkbbcbaajjrrRrjjjkkjjrrRrk',
  '.....kvk.kcdecbakaktbbkbbbakbbcbaajjrrRrjjjkkjjjrRrrk',
  '.....ktkkeddcbakkktabbkaakkdcccbajjrrRrjjjakjjjjrRrrk',
  '.....kukeedcbakjkktabbkaakcccccbajjrrRrjjjakjjjjrrRrk',
  '....kuvkkccbbakjkkutbakuakbbbbbaajrRRrjjjjkkjjjjrrRrk',
  '..kuvwwvttkbakjjkktabbukakaaaaakjrRRrjjjjjkkjjjjrrRrrk',
  '.kvtkuukkkdccbkjjkaktuutkakcdccckjrRRrjjjjakkjjjjrrRrrk',
  '.kk.kebk.kdccbkjjkaksssakkeddddcbkrRrjjjjjakkjjjjjrrRrk',
  '....kfdkkccbbakjjkakkakk.kdecccbakrRrjjjjjakkjjjjjrrRrk',
  '....kfdk.kcbakjjjkaakkk..kccbbaakjrrjjjjjjakkjjjjjrrRrrk',
  '....kfdk.kbbbkajjkakk....kbbbbbkkjrjjjjjjaakkjjjjjrrRrrk',
  '....kfdk.kccbakajkk......kecccbakjrjjjjjjaakkjjjjjrrRrrk',
  '....kfdk.kdedbkkk........kedccbakkjjjjjjjaakkjjjjjjrrRrk',
  '....kfdk.kdccbk..........kddcbbakkjjjjjjaaakjjjjjjjrrRrrk',
  '...kfdck.kccbak...........kccbaakkjjjjjjaakkjjjjjjjrrRrrk',
  '...kfdck.kbbbak...........kccbbakkjjjjjaaakkjjjjjjjrrRrrk',
  '...kfdck.kuttbk...........kdecbbakkjjjjaaakkjjjjjjjjrRrrk',
  '...kfdckkdeedcbk.........kedddcbakkjjjjaaakkjjjjjjjjrRrrk',
  '...kfdckkedcccbk.........kddcccbakkjjjjaakkjjjjjjjjjrrRrrk',
  '...kfdckkdccbbak.........kcbccbaakkjjjjaakkjjjjjjjjjrrRrrk',
  '...kfdckkbbbbak..........ktuccctkkkjjjaakkjjjjjjjjjjjrRrrk',
  '...kedckktuttsk..........kcduutsbakkjjaakkjjjjjjjjjjjrrRrk',
  '...kedckkddcbbk..........keccbbbaakkjakkjjjjjjjjjjjjjrrRrrk',
  '...kedckkdcbbbk..........kdcbbbbakkkkkkjjjjjjjjjkkkkjjjrrrk',
  '...kedckkdcbbbk..........kdcbbbbak....kjjjjjkkkk....kkkjrrk',
  '...kedckkccbbak..........kdcbabbak....kjjjkk...........kkjk',
  '..kedck.kccbbak..........kccbaabbk....kjkk...............kk',
  '..kedck.kcbbaak..........kccbabbak....kk',
  '..kedck.kbbbak...........kcbbabcbk',
  '..kddck.kutttk...........ktucbbbtuk',
  '..kddck.kccbak............kctuuutsk',
  '..kddbk.kcbbak............kdcbbbak',
  '..kccbk.kcbcbk............kdcbbbak',
  '..kccbk.kddcbk...........keddcccbak',
  '..kcbk.kddccbk...........kddbbcccbk',
  '..kcbk.kccbbak..........kdcbaabbcdck',
  '..kbbkkedccbak..........kbaakkbcdedck',
  '..kbkkfddcbbak...........kkk..kbddeedk',
  '..kkkfedccbbak................kcbcccdk',
  '..k.kccbbbbbak.................kkkkkk',
  '.....kkkkkkkk',
], cloth);

export function effigy(v: View, cx: number, y: number) {
  knight.draw(v, cx, y + (knight.h >> 1));
}

// A narrow lancet of dark, worn stone behind the figure. Offsets from the
// centre line are the inside edge of each course of the arch.
const arch = [1,3,5,7,9,11,13,15,17,18,19,21,22,23,24,25,26,27,28,28,29,30,30,31,31,32,32,32,33,33,33,33,34];
export function alcove(v: View, cx: number, y: number) {
  for (let j = 0; j < arch.length; j++) {
    const n = arch[j];
    v.rect(cx-n-4,y+j,2*n+9,1,'#0c0912');
    v.rect(cx-n-3,y+j,2*n+7,1,'#534044');
    v.rect(cx-n-2,y+j,2*n+5,1,'#312531');
    v.rect(cx-n,y+j,2*n+1,1,'#211622');
  }
  v.rect(cx-34,y+33,69,32,'#211622');
  v.rect(cx-34,y+65,69,24,'#1a121d');
  v.rect(cx-34,y+89,69,9,'#100d16');
  for (const dir of [-1,1]) {
    const x = cx + dir*36;
    v.rect(x-2,y+33,5,65,'#0c0912');
    v.rect(x-1,y+33,3,62,'#312531');
    v.rect(x-1,y+33,1,62,'#534044');
    for (const Y of [y+35,y+91]) {
      v.rect(x-4,Y,9,5,'#0c0912');
      v.rect(x-3,Y+1,7,1,'#7c5540');
      v.rect(x-2,Y+2,5,1,'#4e3431');
    }
  }
  v.rect(cx-39,y+97,79,4,'#0a0811');
  v.rect(cx-39,y+97,79,1,'#51404a');
  v.rect(cx-28,y+96,49,2,'#090710');
  effigy(v,cx+6,y+12);
}
