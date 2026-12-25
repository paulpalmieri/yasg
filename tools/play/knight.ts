// Checks of the knight: his planted foot stays where it is, every picture has room, running and recovering a dash.
// usage: node tools/play/knight.ts   (exits 1 on failure)
import { BAKED, foot, GAITS, LANDS, RUN_GAIT, paint, PH, pose, SLOT, UPPER, type GaitId } from '../bake/slice/knight.ts'; import { ATK, RUN_SPEED, Sim, type Input } from '../../src/sim/sim.ts';
let n = 0; const bad: string[] = [], ok = (q: unknown, s: string) => { n++; if (!q && bad.length < 20) bad.push(s); }, none: Input = { mx: 0, mz: 0, ax: 0, az: 9, atk: false, dash: false, cast: false, wrath: false };
for (const [id, g] of Object.entries(GAITS)) for (let i = 0; i < PH; i++) if ((i + 1) / PH <= g.duty + 1e-9) ok(Math.abs(foot((i + 1) / PH, g)[0] - foot(i / PH, g)[0] + g.C / PH) < .05, `${id}: the planted foot slides at ${i}`);
ok(RUN_GAIT === 'sprint' && GAITS[RUN_GAIT].C === 96, 'the knight must use his long running stride');
for (const up of Object.keys(UPPER)) { const N = UPPER[up].n; for (let q = 0; q < 14; q++) { const d = (q * 5) % 16, f = Math.floor(q / 14 * N), g: GaitId = up === 'run' || up === 'sprint' || up === 'walk' ? up : 'step', p = paint({ d, up, f, g, ph: (q * 3) % PH, rel: g === 'step' ? q % 8 : 0, k: q % 2 ? 3 : 0 }); ok(p.w <= SLOT[0] && p.h <= SLOT[1] && p.sw <= SLOT[2] && p.sh <= SLOT[3], `${up} ${f} from ${d} has no room: ${p.w}x${p.h}, shadow ${p.sw}x${p.sh}`); ok(p.w > 14 && p.h > 24, `${up} ${f} from ${d} is empty`); } }
// the blade is where the blow is: in front of him, and on the ground when it comes from above. Just before, it is not there yet
{ const at = (up: string, q: number) => pose({ d: 0, up, f: Math.floor(q * UPPER[up].n + 1e-6), g: 'step', ph: 0, rel: 0, k: 0 }), low = (up: string, q: number) => { const p = at(up, q); return p.hR[1] + p.wdir[1] * 35; };
  for (const up of ['atk3', 'fell']) { ok(low(up, LANDS[up]) < 24, `${up}: the blade is ${low(up, LANDS[up]).toFixed(0)} high when it hits`); ok(low(up, LANDS[up] + .06) < 14, `${up}: the blade does not reach the ground`); ok(low(up, LANDS[up] - .12) > 60, `${up}: the blade is down before it hits`); }
  for (const up of ['atk1', 'atk2']) { const side = (q: number) => at(up, q).wdir[0]; ok(side(LANDS[up]) * side(LANDS[up] + .1) < 0, `${up}: the blade does not cross in front of him as it hits`); }
  const l = (q: number) => { const p = at('lunge', q); return p.hR[2] + p.wdir[2] * 35; }; ok(l(.25) - l(.12) > 20, 'the lunge does not reach out'); ok(l(.6) > l(.99) + 10, 'he does not take the sword back after a lunge'); }
for (const k of ['idle', 'run', 'atk1', 'atk2', 'atk3', 'lunge', 'raise', 'loft', 'bear', 'fell', 'dash', 'cast', 'hurt', 'lurch', 'die']) ok(BAKED[k], `his doubles have no ${k}`);
{ const field = () => { const S = new Sim(5) as any; S.quiet = true; S.hold = 0; S.propAt = () => null; S.pc.clear(); return S; }, go = (S: any, s: number, o: Partial<Input>) => { for (let i = 0; i < s * 60; i++) { S.ev.length = 0; S.step(1 / 60, { ...none, ...o }); } }, S = field(), p = S.p, run: Partial<Input> = { mx: 1, ax: 1e3 };
  go(S, .6, run);
  ok(Math.abs(p.speed - 94 * 1.42) < .1, 'movement alone must reach the old Shift speed');
  go(S, .6, { mx: 1, mz: 1 }); ok(Math.abs(p.speed - RUN_SPEED) < .1, 'diagonal motion changes the pace');
  go(S, .05, { ...run, dash: true }); ok(p.act === 'dash' && p.dashes === S.maxDash - 1, 'missing dash');
  go(S, S.dashCd + .3, run); ok(p.dashes === S.maxDash && Math.abs(p.speed - RUN_SPEED) < .1, 'dash must recharge at full speed');
  go(S, .05, { ...run, atk: true }); ok(p.act === 'atk1', 'a moving strike fails'); go(S, ATK.atk1.hit, run); ok(p.speed < RUN_SPEED * .8, 'an attack must still slow him');
  go(S, .6, {}); ok(p.speed < 1, 'he does not come to rest'); }
if (bad.length) { console.log(bad.join('\n')); process.exit(1); } console.log(`${n} checks of the knight passed`);
