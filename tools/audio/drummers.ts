// The drummers who come in for a few bars and leave again: real single hits on a huge taiko, a bass drum and floor toms, played from a written part.
// Every hit is a recording. Nobody hits twice alike: the take, the loudness, the pitch and the moment differ a little each time.
import { type B, SR, buf, cut, decay, fade, hp, load, lp, norm, rate, takes } from './dsp.ts';
const raw = (n: string) => load(`tools/audio/raw/${n}.mp3`), hits = (n: string, max: number) => takes(raw(n), { thr: .12, gap: .06, max }).map(b => { let i = 0; const top = b.reduce((m, v) => Math.max(m, Math.abs(v)), 0) * .25; while (Math.abs(b[i]) < top) i++; return norm(fade(b.slice(Math.max(0, i - 90)), .001, .1)); });
const TAIKO = hits('n_taiko', 1.7), TOM = hits('n_tom', 1.1), BASS = hits('n_bassdrum', 1.9), STICK = hits('maul', .2).map(b => norm(hp(decay(cut(b, 0, .07), .06), 700)));
let s = 9; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, some = (a: B[]) => a[rnd() * a.length | 0];
/** O everyone on one, o the taiko, x the toms, - a tom played softly. Sixteenths, one bar a line. */
const PART: Record<string, string[]> = {
  /* three slow beats a bar, under the lute: one deep hit and a soft answer */ pulse: ['o.......-...', 'o.....-.-...', 'o.......-...', 'o...-...-.-.', 'o.......-...', 'o.....--....'],
  /* the basic mix, at 64 beats a minute: one deep hit and air after it, then the drums that push you through the last minutes */ slow: ['o...............', 'o.........-.....', 'o...............', 'o.......-...-...', 'o...............', 'o.........-.....', 'o.......o.......', 'o.....-...-.-...'],
  war: ['O..-..x.o..-x...', 'O..-..x.o.-.x.-.', 'O..-..x.o..-x...', 'O..x..x.o.x.x.xx', 'O..-..x.o..-x...', 'O..-..x.o.-.x.-.', 'O..x..x.O..x..x.', 'O.-.x.-.x-x-xxxx'],
  toms: ['O..-..x.O.-.x.x.', 'O..-..x.o..x.xx.', 'O..-..x.O.-.x.x.', 'O..x..x.O.xxxxOO', 'O..-..x.O.-.x.x.', 'O..-..x.o..x.xx.', 'O..x..O.-..O..x.', 'O.-x-x-xO-xxxxxx'],
  fills: ['........x.x.xxxx', '....x..x..x.xxxx', '--------xxxxxxxx', 'O...O...O.O.OOOO', '..x...x.x.x.OxOx', 'x.x.x.x.xxxxxxxx', '......x...x.xxxx', 'O..O..O..O..O.O.'] };
/** One turn of a part with a second of it before and two after, so that it can be cut like any recording. First beat at 1 s. */
export function drummers(name: string, bpm: number): [B, B] {
  const step = 60 / bpm / 4, bars = PART[name], per = bars[0].length, n = bars.length * per, L = buf(n * step + 3), R = buf(n * step + 3); let hand = 0;
  const put = (b: B, at: number, g: number, pan: number) => { const l = Math.cos((pan + 1) * Math.PI / 4) * g, r = Math.sin((pan + 1) * Math.PI / 4) * g; for (const turn of [-n * step, 0, n * step]) { const a = Math.round((1 + at + turn) * SR); for (let i = Math.max(0, -a); i < b.length && a + i < L.length; i++) { L[a + i] += b[i] * l; R[a + i] += b[i] * r; } } };
  bars.forEach((bar, k) => [...bar].forEach((c, i) => { if (c === '.') return; const at = Math.max(0, (k * per + i) * step + (i ? (rnd() - .5) * .009 : 0)), /* a fill grows towards the bar it leads into */ up = name === 'fills' ? .62 + .38 * i / 15 : name === 'toms' && k === 7 && i > 7 ? .7 + .3 * (i - 8) / 7 : 1, v = up * (i % 4 ? .9 : 1) * (.92 + rnd() * .16), tone = (b: B, f: number) => lp(rate(b, .97 + rnd() * .06), f * (.5 + .5 * v)); hand ^= 1;
    if (c === 'O') { put(tone(some(TAIKO), 5200), at, .9 * v, -.12); put(tone(some(BASS), 1600), at, .55 * v, .1); put(tone(some(TOM), 5200), at, .4 * v, .3); put(some(STICK), at, .2 * v, 0); }
    else if (c === 'o') { put(tone(some(TAIKO), 4200), at, .72 * v, -.2); put(some(STICK), at, .12 * v, -.2); }
    else { const soft = c === '-' ? .34 : .74; put(rate(tone(some(TOM), 6000), hand ? 1.12 : 1.34), at, soft * v, hand ? -.45 : .45); put(rate(some(STICK), 1.3), at, .13 * soft * v, hand ? -.45 : .45); } }));
  return [L, R];
}
