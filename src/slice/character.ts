import { ATK, BASE_PLAY, Sim } from '../sim/sim.ts';
import { WAY, type Walk } from '../sim/ways.ts';
import type { Item, Lit } from '../sim/data.ts';
import type { Hud } from './hud';
import { DOWN, TXT, UP } from './chest.ts';

interface Stat { label: string; value: string; sign: number }
const stat = (label: string, value: string, sign: number): Stat => ({ label, value, sign });

/** A fresh knight before the first blessing. Only take this snapshot when
 * opening the chest or changing gear. Never touch the live camp simulation. */
export function character(kit: Item[], talents: Lit, walk: Walk | null, tier: number, tuning = BASE_PLAY) {
  const s = new Sim(1, tier, talents, kit, walk);
  s.tuning = tuning;
  const swing = s.atk('atk1');
  const pct = (label: string, rate: number, base = 1) => stat(label, Math.round(rate * 100) + '%', Math.round((rate - base) * 100));
  const power = tuning.deal * s.power() * (1 + (s.lit('m_edge') + s.mark('k_cruel')) / 100);
  // Ask the rules how much a single point of Wrath is worth wearing this kit.
  s.grace(1);
  const strike = swing.dmg * power * (1 + s.main('weapon') / 100);
  const rows = [
    stat('Max health', String(s.p.max), s.p.max - 100),
    pct('Move speed', s.pace() * tuning.runSpeed / BASE_PLAY.runSpeed),
    pct('Strike damage', power * (1 + s.main('weapon') / 100)),
    pct('Judgment dmg', power * (1 + s.main('libram') / 100)),
    pct('Critical chance', s.crit(), .05),
    pct('Attack speed', s.atkSpeed() * ATK.atk1.T / swing.T),
    pct('Wrath charge', s.p.grace),
    stat('Cast cooldown', Number(s.castCd.toFixed(2)) + 's', s.castSlow - s.castCd),
  ];
  const details = [
    'Health at the start of your next run.',
    'Your running speed with your current equipment and talents.',
    `Your first strike deals ${Math.round(strike*.92)} to ${Math.round(strike*1.08)} damage before critical hits.`,
    'Damage applied to the base power of your Judgment.',
    'Chance for a hit to deal critical damage.',
    `Your first swing takes ${Number((swing.T / s.atkSpeed()).toFixed(2))} seconds with this weapon.`,
    'How quickly hits and kills fill your Wrath meter.',
    `Time to recover one use of Judgment. ${s.maxCast === 1 ? 'One charge.' : s.maxCast + ' charges.'}`,
  ];
  return { name: walk && WAY.get(walk.way)?.name || 'Knight', rows, details };
}

// Small enamel badges. Use the same pigments in the two sizes of tray.
const emblems = [
  ['#ce4850','01100110','12211221','12111111','11111111','01111110','00111100','00011000'],
  ['#a4b9db','00111111','00012210','01111100','00111000','11110000','01100000','01000000'],
  ['#b6bedd','00000012','00000121','00001210','01012100','00121000','00010000','00101000','01000000'],
  ['#e7b45d','01100110','12211221','12211221','11111111','11111111','12211221','01111110','00011000'],
  ['#e97547','00010000','00020010','00122100','12222221','00122100','01020000','00010000'],
  ['#93b7d4','01100011','00110011','00011011','00001101','00011011','00110011','01100011'],
  ['#f1a439','00001000','00101100','00112100','01112110','01122210','11222211','01122110','00111100'],
  ['#b99ed6','11111111','01222210','00122100','00011000','00100100','01222210','11111111'],
] as const;

export function sheet(H: Hud, rows: Stat[], x: number, y: number, w: number, h: number, columns: number) {
  const v = H.v, per = rows.length / columns, cw = Math.floor(w / columns);
  const dy = Math.floor(h / per);
  const [mx, my] = v.R.over;
  let hover: { i: number; x: number } | null = null;
  for (let i = 0; i < rows.length; i++) {
    const col = Math.floor(i / per), X = x + cw * col, Y = y + (i % per) * dy + Math.floor((dy-7)/2);
    if (col && i % per === 0) v.rect(X, y, 1, h-1, '#483339');
    if (H.dev === 'mouse' && mx >= X && mx < X+cw && my >= y+(i%per)*dy && my < y+(i%per+1)*dy) {
      hover = { i, x: X + (cw >> 1) };
      v.rect(X+1, Y-3, cw-2, 14, '#6d4937', .33);
    }
    const { label, value, sign } = rows[i];
    const indent = cw >= 112 ? 9 : 5;
    const mark = emblems[i];
    for (let j = 1; j < mark.length; j++) for (let k = 0; k < mark[j].length; k++) {
      const n = mark[j][k];
      if (n !== '0') v.rect(X+indent+k, Y+j-1, 1, 1, n === '2' ? '#fff1c8' : mark[0]);
    }
    const tx = X+indent+13, end = X+cw-indent;
    const compact = end - tx < v.textW(label) + v.textW(value) + 4;
    v.text(compact ? ['Health','Speed','Strike','Judgment','Critical','Attack spd','Wrath','Cast CD'][i] : label, tx, Y, '#c5b9ab');
    v.text(value, end, Y, sign > 0 ? UP : sign < 0 ? DOWN : TXT, 2);
  }
  return hover;
}
