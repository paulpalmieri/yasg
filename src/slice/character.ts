import { ATK, BASE_PLAY, Sim } from '../sim/sim.ts';
import { WAY, type Walk } from '../sim/ways.ts';
import type { Item, Lit } from '../sim/data.ts';
import type { Hud } from './hud';
import { DOWN } from './chest.ts';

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
  return { name: walk && WAY.get(walk.way)?.name || 'Knight', rows };
}

// Two columns below the equipment. Keep the numbers still when they change.
const labels = ['Max health', 'Movement', 'Strike', 'Judgment', 'Crit chance', 'Attack spd', 'Wrath gain', 'Cast CD'];
export function sheet(H: Hud, rows: Stat[], center: number, y: number) {
  const v = H.v;
  v.rect(center, y, 1, 43, '#463137');
  for (const [j, i] of [2, 3, 4, 5, 0, 1, 6, 7].entries()) {
    const x = center + (j < 4 ? -81 : 7), top = y + (j % 4) * 12;
    const { value, sign } = rows[i];
    v.text(labels[i], x, top, '#c3b4a1');
    v.text(value, x + 74, top, sign > 0 ? '#b5d68c' : sign < 0 ? DOWN : '#efe2c7', 2);
  }
}
