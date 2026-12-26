// Checks of the knight: his planted foot stays where it is, every picture has room, running and recovering a dash.
// usage: node tools/play/knight.ts   (exits 1 on failure)
import { Knight } from '../../src/slice/knight.ts';
import { BAKED, blendedPose, foot, GAITS, LANDS, RUN_GAIT, paint, PH, pose, SLOT, tread, UPPER, type GaitId, type Ask, type Painted } from '../bake/slice/knight.ts';
import { solve } from '../bake/rig.ts'; import { at } from '../bake/math.ts';
import { HD } from '../bake/styleA.ts';
import { ATK, RUN_SPEED, Sim, type Input } from '../../src/sim/sim.ts';
let n = 0; const bad: string[] = [], ok = (q: unknown, s: string) => { n++; if (!q && bad.length < 20) bad.push(s); }, none: Input = { mx: 0, mz: 0, ax: 0, az: 9, atk: false, dash: false, cast: false, wrath: false };
for (const [id, g] of Object.entries(GAITS)) for (let i = 0; i < PH; i++) if ((i + 1) / PH <= g.duty + 1e-9) ok(Math.abs(foot((i + 1) / PH, g)[0] - foot(i / PH, g)[0] + g.C / PH) < .05, `${id}: the planted foot slides at ${i}`);
ok(RUN_GAIT === 'sprint' && GAITS[RUN_GAIT].C === 96, 'the knight must use his long running stride');
// Test the solved joints. The target alone can be correct even if the arm or leg cannot reach it.
{
  const rest: Ask = { d: 0, up: 'rest', f: 0, g: 'step', ph: 0, k: 0, rel: 0 };
  const tip = (q: Ask) => {
    const p = blendedPose(q);
    return solve(HD, p).ha[1].map((x, i) => x + 35 * p.wdir[i]);
  };
  const planted = tip(rest), breath: number[] = [];
  ok(Math.abs(planted[1]) < .01, 'the resting blade must reach the ground');
  for (let f = 0; f < UPPER.rest.n; f++) {
    const q = { ...rest, f };
    breath.push(solve(HD, pose(q)).head.o[1]);
    ok(tip(q).every((x, i) => Math.abs(x - planted[i]) < .01), 'the point moves as he breathes at ' + f);
  }
  ok(Math.max(...breath) - Math.min(...breath) > 1, 'no visible breathing at rest');
  for (const d of [0, 15, 8]) {
    const { nrm } = paint({ ...rest, d });
    let eyes = 0;
    for (let i = 2; i < nrm.length; i += 4) if (nrm[i] > 200) eyes++;
    ok(d === 8 ? !eyes : eyes >= 2, 'the hood shows the wrong number of eyes facing ' + d);
  }
  for (const up of ['cast', 'lurch']) for (let f = 0; f < UPPER[up].n; f++)
    ok(tip({ ...rest, up, f })[1] >= 0, up + ' drives the sword into the ground at ' + f);
  const g = GAITS[RUN_GAIT];
  for (let ph = 0; ph < PH; ph++) {
    const run: Ask = { ...rest, up: RUN_GAIT, g: RUN_GAIT, k: 3, ph };
    for (let i = 1; i < 16; i++) ok(tip({ ...run, from: rest, b: i / 16 })[1] >= 0, 'the drawn sword went below the ground at ' + ph);
  }
}
for (const up of Object.keys(UPPER)) { const N = UPPER[up].n; for (let q = 0; q < 14; q++) { const d = (q * 5) % 16, f = Math.floor(q / 14 * N), g: GaitId = up === 'run' || up === 'sprint' || up === 'walk' ? up : 'step', p = paint({ d, up, f, g, ph: (q * 3) % PH, rel: g === 'step' ? q % 8 : 0, k: q % 2 ? 3 : 0 }); ok(p.w <= SLOT[0] && p.h <= SLOT[1] && p.sw <= SLOT[2] && p.sh <= SLOT[3], `${up} ${f} from ${d} has no room: ${p.w}x${p.h}, shadow ${p.sw}x${p.sh}`); ok(p.w > 14 && p.h > 24, `${up} ${f} from ${d} is empty`); } }
// The run meets the floor. What touches it is the sole, not the ankle: the heel, then the whole boot, then the ball of the foot. Whatever is down stays where it is, nothing goes through the floor, and he bears his weight for two thirds of the time.
for (const dark of [0, 1]) for (const [id, share, bounce] of [[RUN_GAIT, .64, 3], ['step', .99, 3]] as const) {
  const who = `${dark ? 'the dark knight' : 'the knight'}, ${id}: `, L = dark ? 1.09 : 1, g = GAITS[id], hips: number[] = []; let down = 0;
  const from: { heel?: number; ball?: number }[] = [{}, {}];
  for (let ph = 0; ph < PH; ph++) {
    const J = solve(HD, pose({ d: 0, up: id === 'step' ? 'atk1' : id, f: 0, g: id, ph, rel: 0, k: 3, dark })), on = [0, 1].map(i => {
      const heel = at(J.toe[i], [0, -HD.ankle, -1.9 * L]), ball = at(J.toe[i], [0, -HD.ankle, 4.2 * L]), q = (ph + (i ? PH / 2 : 0)) % PH, stands = q / PH < g.duty, go = q / PH * g.C;
      ok(Math.min(heel[1], ball[1]) > -.12, who + `a boot goes ${(-Math.min(heel[1], ball[1])).toFixed(2)} into the floor at ${ph}`);
      if (stands) { ok(Math.min(heel[1], ball[1]) < .25, who + `the boot that bears him hovers at ${ph}`); for (const [k, v] of [['heel', heel], ['ball', ball]] as const) if (v[1] < .02) { const z = v[2] + go; from[i][k] ??= z; ok(Math.abs(z - from[i][k]!) < .12, who + `the ${k} slides ${(z - from[i][k]!).toFixed(2)} at ${ph}`); } }
      return stands; });
    if (on[0] || on[1]) down++; hips.push(J.pelvis.o[1]);
  }
  ok(down / PH > share, who + `a foot is on the floor only ${(down / PH * 100).toFixed(0)}% of the time`); ok(Math.max(...hips) - Math.min(...hips) < bounce, who + `he bounces ${(Math.max(...hips) - Math.min(...hips)).toFixed(1)}`);
}
// The two dark knights: they have room, keep their feet still, and strike at the same moment as the knight.
for (const up of Object.keys(UPPER)) for (let q = 0; q < 8; q++) { const N = UPPER[up].n, g: GaitId = up === 'run' || up === 'sprint' || up === 'walk' ? up : 'step', d = (q * 2 + 1) % 16, f = Math.floor(q / 8 * N), p = paint({ d, up, f, g, ph: q * 4, rel: 0, k: q % 2 ? 3 : 0, dark: 1 + q % 2 }); ok(p.w <= SLOT[0] && p.h <= SLOT[1] && p.sw <= SLOT[2] && p.sh <= SLOT[3], `the dark ${up} ${f} from ${d} has no room: ${p.w}x${p.h}, shadow ${p.sw}x${p.sh}`); }
{ const at = (up: string, q: number) => pose({ d: 0, up, f: Math.floor(q * UPPER[up].n + 1e-6), g: 'step', ph: 0, rel: 0, k: 0, dark: 1 }), low = (up: string, q: number) => { const p = at(up, q); return p.hR[1] + p.wdir[1] * 35; }, g = GAITS[RUN_GAIT];
  for (const up of ['atk3', 'fell']) { ok(low(up, LANDS[up]) < 24, `the dark ${up}: the blade is ${low(up, LANDS[up]).toFixed(0)} high when it hits`); ok(low(up, LANDS[up] - .12) > 60, `the dark ${up}: the blade is down before it hits`); }
  for (const up of ['atk1', 'atk2']) ok(at(up, LANDS[up]).wdir[0] * at(up, LANDS[up] + .1).wdir[0] < 0, `the dark ${up}: the blade does not cross in front of him as it hits`);
  for (let ph = 0; ph < PH; ph++) { const p = pose({ d: 0, up: RUN_GAIT, f: 0, g: RUN_GAIT, ph, rel: 0, k: 3, dark: 1 }); ok(solve(HD, p).ha[1][1] + 35 * p.wdir[1] >= 0, 'the dark knight drags his sword through the ground at ' + ph); } }
// the blade is where the blow is: in front of him, and on the ground when it comes from above. Just before, it is not there yet
{ const at = (up: string, q: number) => pose({ d: 0, up, f: Math.floor(q * UPPER[up].n + 1e-6), g: 'step', ph: 0, rel: 0, k: 0 }), low = (up: string, q: number) => { const p = at(up, q); return p.hR[1] + p.wdir[1] * 35; };
  for (const up of ['atk3', 'fell']) { ok(low(up, LANDS[up]) < 24, `${up}: the blade is ${low(up, LANDS[up]).toFixed(0)} high when it hits`); ok(low(up, LANDS[up] + .06) < 14, `${up}: the blade does not reach the ground`); ok(low(up, LANDS[up] - .12) > 60, `${up}: the blade is down before it hits`); }
  /* Judgment: the point is on the floor in the picture in which it lands, and was lifted before. Overhead that is a long way, for a sword held point downwards a short one */
  for (const [up, lift] of [['cast', 80], ['plant', 20], ['stab', 10]] as const) { const N = UPPER[up].n, L = Math.floor(LANDS[up] * N + 1e-6), way = Array.from({ length: L }, (_, f) => low(up, (f + .01) / N)); ok(low(up, LANDS[up]) < 3, `${up}: the point is ${low(up, LANDS[up]).toFixed(0)} high when Judgment lands`); ok(way[L - 1] > 3, `${up}: the point is down before Judgment lands`); ok(Math.max(...way) > lift, `${up}: the point is lifted only ${Math.max(...way).toFixed(0)}`); }
  for (const up of ['atk1', 'atk2']) { const side = (q: number) => at(up, q).wdir[0]; ok(side(LANDS[up]) * side(LANDS[up] + .1) < 0, `${up}: the blade does not cross in front of him as it hits`); }
  const l = (q: number) => { const p = at('lunge', q); return p.hR[2] + p.wdir[2] * 35; }; ok(l(.25) - l(.12) > 20, 'the lunge does not reach out'); ok(l(.6) > l(.99) + 10, 'he does not take the sword back after a lunge'); }
for (const k of ['idle', 'run', 'atk1', 'atk2', 'atk3', 'lunge', 'raise', 'loft', 'bear', 'fell', 'dash', 'cast', 'hurt', 'lurch', 'die']) ok(BAKED[k], `his doubles have no ${k}`);
{ const field = () => { const S = new Sim(5) as any; S.quiet = true; S.hold = 0; S.propAt = () => null; S.pc.clear(); return S; }, go = (S: any, s: number, o: Partial<Input>) => { for (let i = 0; i < s * 60; i++) { S.ev.length = 0; S.step(1 / 60, { ...none, ...o }); } }, S = field(), p = S.p, run: Partial<Input> = { mx: 1, ax: 1e3 };
  go(S, .6, run);
  ok(RUN_SPEED === 130 && Math.abs(p.speed - RUN_SPEED) < .1, 'running must reach 130 units per second');
  go(S, .6, { mx: 1, mz: 1 }); ok(Math.abs(p.speed - RUN_SPEED) < .1, 'diagonal motion changes the pace');
  go(S, .05, { ...run, dash: true }); ok(p.act === 'dash' && p.dashes === S.maxDash - 1, 'missing dash');
  go(S, S.dashCd + .3, run); ok(p.dashes === S.maxDash && Math.abs(p.speed - RUN_SPEED) < .1, 'dash must recharge at full speed');
  go(S, .05, { ...run, atk: true }); ok(p.act === 'atk1', 'a moving strike fails'); go(S, ATK.atk1.hit, run); ok(p.speed < RUN_SPEED * .8, 'an attack must still slow him');
  go(S, .6, {}); ok(p.speed < 1, 'he does not come to rest'); }
// On the screen: he and the floor move by whole pixels. The boot that bears him stays on the pixel it came down on, or next to it, also between two of his sixteen sides, and the dust comes up under it.
{
  const Original = globalThis.Worker, dot = { w: 1, h: 1, ox: 0, oy: 0, col: new Uint8Array(4), nrm: new Uint8Array(4), sw: 1, sh: 1, sx: 0, sy: 0, shade: new Uint8Array(4), hx: 0, hy: 0 };
  let due: (() => void) | null = null;
  globalThis.Worker = class { onmessage!: (e: unknown) => void; postMessage(q: { key: string }) { due = () => { due = null; this.onmessage({ data: { key: q.key, p: dot } }); }; } } as unknown as typeof Worker;
  try {
    for (const deg of [0, 45, 90, 98, 180, 225]) {
      const S = new Sim(5) as any, k = new Knight({ blank() {}, put() {} } as any, { frames: [] } as any) as any, a = deg * Math.PI / 180, p = S.p; S.quiet = true; S.en.length = 0;
      let foot: number[] | null = null, near = 0, all = 0, worst = 0, dust = 0, steps = 0;
      for (let f = 0; f < 240; f++) {
        /* the painter has time for one picture and a half a frame */ (due as (() => void) | null)?.(); if (f % 2) (due as (() => void) | null)?.();
        p.x += Math.sin(a) * RUN_SPEED / 60; p.z += Math.cos(a) * RUN_SPEED / 60; p.a = a; p.speed = RUN_SPEED; p.moving = true; p.act = 'move';
        const was = k.steps, i = k.frame(S, f / 60, [p.x, p.z], null) - k.base, m = k.key[i].match(/^(\d+) sprint 0 sprint (\d+) (\S+) 3 /); if (f < 60 || !m) { foot = null; continue; }
        const t = tread({ d: +m[1], g: RUN_GAIT, ph: +m[2], rel: +m[3] }); if (!t) { foot = null; } else { const X = Math.round(p.x) + t[1], Y = Math.round(p.z * .616) + t[2]; if (foot && foot[0] === t[0]) { const e = Math.max(Math.abs(X - foot[1]), Math.abs(Y - foot[2])); all++; if (e <= 1) near++; worst = Math.max(worst, e); } else foot = [t[0], X, Y]; }
        if (k.steps !== was) { steps++; const side = (k.foot.x - p.x) * Math.cos(a) - (k.foot.z - p.z) * Math.sin(a), left = k.ph < .5; if (Math.sign(side) === (left ? 1 : -1) && Math.abs(Math.hypot(k.foot.x - p.x, k.foot.z - p.z) - GAITS[RUN_GAIT].front) < 3) dust++; }
      }
      ok(all > 90 && near / all > .85 && worst <= 2, `running at ${deg} degrees the planted boot is beside its place in ${((1 - near / all) * 100).toFixed(0)}% of the frames, by up to ${worst}`); ok(steps > 6 && dust === steps, `running at ${deg} degrees the dust is under the boot in ${dust} of ${steps} steps`);
    }
  } finally { globalThis.Worker = Original; }
}
// One frame of latency is enough to miss every pose if the display waits for
// two consecutive requests for the same picture. Exercise the real frame cache.
{
  const Original = globalThis.Worker;
  let finish: (() => void) | null = null;
  const asks: Ask[] = [];
  class DelayedPainter {
    onmessage!: (e: { data: { key: string; p: Painted } }) => void;
    postMessage({ key, ask }: { key: string; ask: Ask }) {
      asks.push(ask);
      finish = () => { finish = null; this.onmessage({ data: { key, p: paint(ask) } }); };
    }
  }
  globalThis.Worker = DelayedPainter as unknown as typeof Worker;
  try {
    for (const [sword, fps, direction] of [['g_sword', 60, 1], ['g_sword', 60, -1], ['g_even', 30, -1]] as const) {
      const S = new Sim(5) as any;
      S.quiet = true; S.hold = 0; S.propAt = () => null; S.pc.clear(); S.en.length = 0;
      S.arm = sword;
      const k = new Knight({ blank() {}, put() {} } as any, { frames: [] } as any);
      const frame = (i: number) => {
        finish?.();
        const ax = S.p.x + direction * 500;
        S.step(1 / fps, { ...none, mx: 1, ax, az: 0, atk: i === 0 });
        return k.frame(S, 2 + i / fps, [ax, 0], null);
      };
      for (let i = -fps; i < 0; i++) frame(i);
      const seen = new Set<number>();
      asks.length = 0;
      const hit = Math.ceil(S.atk('atk1').hit * fps / S.atkSpeed());
      for (let i = 0; i < hit; i++) seen.add(frame(i));
      ok(seen.size >= (fps === 60 ? 6 : 3), sword + ': missing wind-up with one frame of paint latency');
      ok(asks.some(q => q.from?.up === RUN_GAIT && q.up === 'atk1'), 'a running strike must blend from the stride');
      frame(hit);
      const contact = asks.at(-1)!;
      ok(S.p.hit && !contact.from && contact.d === (direction === 1 ? 4 : 12), sword + ': turn must finish by contact');
      for (let i = hit + 1; i < fps; i++) frame(i);
      ok(asks.some(q => q.from?.up === 'atk1' && q.up === RUN_GAIT), 'the sword must settle on the way back into a run');
      finish = null;
    }
  } finally { if (Original) globalThis.Worker = Original; else Reflect.deleteProperty(globalThis, 'Worker'); }
}
if (bad.length) { console.log(bad.join('\n')); process.exit(1); } console.log(`${n} checks of the knight passed`);
