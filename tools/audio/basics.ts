// Cuts the recordings of the basic mix. It only trims, levels and loops: what you hear is what was recorded.
// Effects: every sound in library.ts to public/sfx/lib/ and src/slice/basics.json. Music: public/sfx/b_*.mp3.   usage: node tools/audio/basics.ts [effects|music] [loop names]
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { promisify } from 'node:util';
import { type B, SR, cut, envl, fade, gain, hp, load, loud, lp, mix, norm, peak, rate, sat, takes } from './dsp.ts';
import { drummers } from './drummers.ts';
import { BLENDS, LIBRARY } from './library.ts';

const run = promisify(execFile);
const raw = (n: string) => load(`tools/audio/raw/${n}.mp3`);
const tmp = `.preview/basics${process.pid}/`;
const only = process.argv[2];

// ---- effects
/** About what an ear hears, on small speakers too: the loudest 60 ms above 170 Hz. What lives below that counts half. */
const heard = (b: B) => Math.max(loud(hp(hp(b, 170), 170)), loud(b) * .5);
const LEVEL = 10 ** (-13 / 20);
const top = (b: B) => { const e = envl(b, 6); let m = 0; for (let i = 0; i < e.length; i++) if (e[i] > e[m]) m = i; return m; };
/** Where a blow really lands: the last steep part before it is first near its loudest. A sound used as a blow starts there. */
const front = (b: B) => { const e = envl(b, 4); let m = 0; for (const v of e) m = Math.max(m, v); let i = 0; while (e[i] < m * .8) i++; while (i > 0 && e[i] > m * .5) i--; return i; };
/** From 2 ms before the first hard instant. */
const snap = (b: B) => { const on = peak(b) * .3; let i = 0; while (Math.abs(b[i]) < on) i++; return b.slice(Math.max(0, i - Math.round(.002 * SR))); };
/** The strongest moments of a slow swell, at least a third of a second apart. */
function crests(b: B, most: number) {
  const e = envl(lp(b, 6000), 40), out: number[] = []; let m = 0; for (const v of e) m = Math.max(m, v);
  const all = Array.from({ length: Math.floor(e.length / 441) }, (_, i) => i * 441).filter(i => e[i] > m * .4).sort((x, y) => e[y] - e[x]);
  for (const i of all) if (out.length < most && out.every(o => Math.abs(o - i) > .33 * SR)) out.push(i);
  return out;
}
/** Goes past you: starts at once, sinks in pitch as it leaves, and is gone. */
const rush = (b: B, at: number, len: number): B => { const o = new Float32Array(Math.round(len * SR)); let x = at - .06 * SR; for (let i = 0; i < o.length; i++) { const u = i / o.length, j = Math.floor(x); if (j >= 0 && j + 1 < b.length) o[i] = (b[j] + (b[j + 1] - b[j]) * (x - j)) * Math.min(1, u * len / .03) * (1 - u) ** 1.7; x += 1.35 - .65 * u; } return o; };
/** From half a second before its loudest moment. */
const long = (b: B, max: number): B => { const m = Math.max(0, crests(b, 1)[0] - .5 * SR); return fade(b.slice(m, m + Math.round(max * SR)), .15, .7, 1.3); };
/** From where it can first be heard on its way up to its loudest moment. */
const rise = (b: B) => { const e = envl(b, 6), m = top(b); let i = m; while (i > 0 && e[i] > e[m] * .06) i--; return b.slice(i); };
/** One event, from where it is first heard to its end. A short one also a little lower and a little higher, so that it is never quite the same twice. */
const one = (b: B, max: number): B[] => { const e = envl(b, 6), m = e[top(b)]; let i = 0; while (e[i] < m * .06) i++; let z = e.length - 1; while (z > i && e[z] < m * .012) z--; const o = b.slice(Math.max(0, i - Math.round(.003 * SR)), Math.min(z, i + Math.round(max * SR))), s = o.length / SR, f = (q: B) => fade(q, .002, Math.min(.5, s * .3), 1.2); return s > 1 ? [f(o)] : [f(o), f(rate(o, .92)), f(rate(o, 1.08))]; };
/** Sets the loudness. A needle of a peak is bent over a little instead of holding the whole sound down. */
const level = (b: B, most = 4): [B, number] => { let o = norm(b), bent = 1; for (let d = 1; d < most && LEVEL / heard(o) * peak(o) > .97; d *= 1.25) o = sat(norm(b), bent = d); return [gain(o, Math.min(LEVEL / heard(o), .97 / peak(o))), bent]; };
/** More takes than this nobody tells apart. */
const MOST = 6;

/** Finished sounds of the game, as they were in some commit, or as they are now. */
const sheets = new Map<string, { sheet: B; table: Record<string, number[][]> }>();
function finished(from: string): B[] {
  const [at, key] = from.split(':');
  if (!sheets.has(at)) {
    let file = 'public/sfx/fx.flac', table = 'src/slice/takes.json';
    if (at !== 'now') { const show = (f: string, to: string) => { fs.writeFileSync(to, execFileSync('git', ['show', `${at}:${f}`], { maxBuffer: 1 << 28 })); return to; }; file = show(file, tmp + at + '.flac'); table = show(table, tmp + at + '.json'); }
    sheets.set(at, { sheet: load(file), table: JSON.parse(fs.readFileSync(table, 'utf8')) });
  }
  const { sheet, table } = sheets.get(at)!; if (!table[key]) throw new Error(`${at} has no ${key}`);
  return table[key].map(([a, len]) => cut(sheet, a, a + len));
}
const same = (a: B, b: B) => { if (Math.abs(a.length - b.length) > 40) return false; let ab = 0, aa = 0, bb = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; } return ab / Math.sqrt(aa * bb + 1e-9) > .985; };

async function effects() {
  const dir = 'public/sfx/lib/'; fs.mkdirSync(dir, { recursive: true });
  const table: Record<string, [name: string, kind: string, takes: [start: number, seconds: number, peak: number, front: number][]]> = {}, first = new Map<string, B>();
  let bytes = 0; const jobs: (() => Promise<void>)[] = [], twice: string[] = [], soft: string[] = [], bent: string[] = [];
  const cutters: Record<string, (b: B, max: number) => B[]> = { one, rush: (b, max) => crests(b, 4).map(at => rush(b, at, max)), long: (b, max) => [long(b, max)], peak: (b, max) => { const at = Math.max(0, crests(b, 1)[0] - .22 * SR); return [fade(b.slice(at, at + Math.round(max * SR)), .06, .5, 1.3)]; }, whole: (b, max) => [fade(cut(hp(b, 150), 0, max), .004, Math.min(1.2, max * .3))] };
  const made = LIBRARY.map(({ id, name, kind, from, max, shape }) => {
    const step = kind === 'Steps', got = from.flatMap(f => {
      if (/^\w+:/.test(f)) return finished(f); if (f.startsWith('sfx/')) return [load(`public/${f}.flac`)];
      const b = hp(f.startsWith('shelf/') ? load(`tools/audio/${f}.mp3`) : raw(f), 30); if (shape) return cutters[shape](b, max);
      return takes(b, { thr: .12, gap: .1, tail: .1, max: Math.max(1.2, max), weak: .25 }).map(step ? snap : rise);
    }).filter(b => b.length > .03 * SR).slice(0, MOST);
    return { id, name, kind, got: got.map(b => shape ? b : fade(cut(b, 0, max), .001, kind === 'Blades' || step ? .06 : Math.min(max > 2.5 ? 1.2 : .35, max * .15))) };
  });
  /* two or three of them as one, each take from other takes */
  const even = (b: B) => gain(b, LEVEL / heard(b)), plain = new Map(made.map(q => [q.id, q.got]));
  for (const { id, name, kind, len, layers } of BLENDS) made.push({ id, name, kind, got: Array.from({ length: Math.min(4, Math.max(...layers.map(l => plain.get(l[0])!.length))) }, (_, i) => fade(mix(len, ...layers.map(([of, at, g, speed]): [B, number, number] => { const all = plain.get(of)!, b = all[i % all.length], from = kind === 'Heavy' || kind === 'Hits' ? Math.max(0, front(b) - 60) : 0; return [even(rate(b.slice(from), speed)), at, g]; })), .001, len * .3)) });
  for (const { id, name, kind, got: cuts } of made) {
    const got = cuts.map(b => level(b, /* a step is all needle */ kind === 'Steps' ? 6 : 4));
    if (!got.length) throw new Error(id + ' has no takes');
    const copy = [...first].find(([, b]) => same(b, got[0][0])); if (copy) { twice.push(`${id} = ${copy[0]}`); continue; } first.set(id, got[0][0]);
    const parts: B[] = []; let n = Math.round(.01 * SR);
    const rows = got.map(([b]) => { const at = n; parts.push(b); n += b.length + Math.round(.03 * SR); return [+(at / SR).toFixed(5), +(b.length / SR).toFixed(4), +(top(b) / SR).toFixed(4), +(front(b) / SR).toFixed(4)] as [number, number, number, number]; });
    const all = new Float32Array(n); let i = Math.round(.01 * SR); for (const b of parts) { all.set(b, i); i += b.length + Math.round(.03 * SR); }
    jobs.push(async () => { const f = tmp + id + '.f32'; fs.writeFileSync(f, Buffer.from(all.buffer)); await run('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', f, '-sample_fmt', 's16', '-compression_level', '10', `${dir}${id}.flac`]); bytes += fs.statSync(`${dir}${id}.flac`).size; });
    table[id] = [name, kind, rows];
    const db = got.map(([b]) => 20 * Math.log10(heard(b))), low = Math.min(...db); if (low < -14.5) soft.push(`${id} ${low.toFixed(0)}`); const d = Math.max(...got.map(g => g[1])); if (d > 2.4) bent.push(`${id} ${d.toFixed(1)}`);
  }
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift()); ) await j(); }));
  for (const f of fs.readdirSync(dir)) if (f !== 'room.flac' && !table[f.slice(0, -5)]) fs.rmSync(dir + f);
  /* the crypt every sound can be played into: the two recorded claps the game already uses, left and right */
  const [l, r] = finished('now:room');
  fs.writeFileSync(tmp + 'fx.f32', weave([l, r])); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', tmp + 'fx.f32', '-sample_fmt', 's16', dir + 'room.flac']);
  fs.writeFileSync('src/slice/basics.json', '{\n' + Object.entries(table).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
  console.log(`${Object.keys(table).length} sounds, ${(bytes / 1e6).toFixed(1)} MB\nleft out, the same as another: ${twice.join(', ') || 'none'}\nquieter than the rest: ${soft.join(', ') || 'none'}\npeaks bent most: ${bent.join(', ') || 'none'}`);
}

// ---- music
type St = [B, B];
type Loop = { from: string; /** Where the first beat falls, in seconds. */ at: number; /** Length of one turn. Everything with a beat lasts 30 s. */ len: number; /** Seconds over which its end melts into its start. */ melt: number; /** Seconds a last note may ring over the start of the next turn. */ ring?: number; /** Played slower or faster, which moves the pitch with it. */ speed?: number; db: number };
/** The ground was recorded on A. Slowed or sped up it stands on D, where the melodies are at home. */
const UP = 2 ** (5 / 12), DOWN = 2 ** (-7 / 12);
export const LOOPS: Record<string, Loop> = {
  air: { from: 'a_night', at: 1.6, len: 26, melt: 2, db: -30 },
  pad_deep: { from: 'basics/pad', at: 3.75, len: 36, melt: 3, speed: DOWN, db: -25 },
  pad_open: { from: 'basics/pad', at: 3.75, len: 17.5, melt: 2, speed: UP, db: -25 },
  /* the night, in layers that have no beat and no note, so they fit under anything */
  air_low: { from: 'a_night', at: .5, len: 36, melt: 3, speed: .72, db: -29 },
  leaves: { from: 'basics/amb_leaves', at: .4, len: 15, melt: 2, db: -30 },
  crypt: { from: 'a_crypt', at: .5, len: 26, melt: 3, db: -27 },
  crypt_low: { from: 'a_crypt', at: .5, len: 37, melt: 3, speed: .7, db: -26 },
  dead: { from: 'basics/amb_dead', at: 1.8, len: 14, melt: 1.6, db: -28 },
  dead_low: { from: 'basics/amb_dead', at: 1.8, len: 19, melt: 2, speed: .72, db: -27 },
  fire: { from: 'a_fire', at: 1.6, len: 20, melt: 1.5, db: -27 },
  fire_low: { from: 'a_fire', at: 1.6, len: 26, melt: 2, speed: .75, db: -27 },
  tune_lute: { from: 'basics/tune_lute', at: .025, len: 30, melt: .02, ring: 1, db: -23 },
  tune_flute: { from: 'basics/tune_flute', at: .09, len: 30, melt: .02, ring: 1, db: -23 },
  slow: { from: 'played:slow', at: 1, len: 30, melt: .02, db: -26 },
  strings: { from: 'basics/strings', at: .035, len: 30, melt: .02, db: -25 },
  war: { from: 'played:war', at: 1, len: 30, melt: .02, db: -21 },
};
const stereo = (f: string): St => { const r = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'], { maxBuffer: 1 << 29 }), a = new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)), n = a.length >> 1, o: St = [new Float32Array(n), new Float32Array(n)]; for (let i = 0; i < n; i++) { o[0][i] = a[i * 2]; o[1][i] = a[i * 2 + 1]; } return o; };
const weave = ([l, r]: St) => { const o = new Float32Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[i * 2] = l[i]; o[i * 2 + 1] = r[i]; } return Buffer.from(o.buffer); };
/** How loud it is to an ear, by the broadcast measure. */
const lufs = (s: St, f: string) => { fs.writeFileSync(f, weave(s)); const e = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -f f32le -ar ${SR} -ac 2 -i ${f} -af ebur128 -f null - 2>&1`]).toString(); return +e.slice(e.lastIndexOf('Integrated')).match(/I:\s+(-?[\d.]+)/)![1]; };
/** Half a second of the end, the loop, one second of the start: an mp3 has silence at its edges, and the seam must never land on it. */
const PRE = .5, POST = 1;

function music(name: string, t: Loop) {
  const src = t.from.startsWith('played:') ? drummers(t.from.slice(7), 64) as St : stereo(`tools/audio/raw/${t.from}.mp3`), v = t.speed ?? 1;
  const N = Math.round(t.len * SR), m = Math.round(t.melt * SR);
  let s = src.map(c => {
    const o = new Float32Array(N);
    for (let i = -m; i < N + SR; i++) {
      const x = (t.at + i / SR * v) * SR, j = Math.floor(x); if (j < 0 || j + 1 >= c.length) continue;
      /* what has no beat melts into itself; what has one goes to its last beat, and may ring on */
      const end = t.ring ? N : N - m, out = t.ring ? t.ring * SR : m;
      const w = i < 0 ? Math.sin((i + m) / m * Math.PI / 2) : i < end ? 1 : i < end + out ? Math.cos((i - end) / out * Math.PI / 2) : 0;
      o[(i + N) % N] += (c[j] + (c[j + 1] - c[j]) * (x - j)) * w;
    }
    return o;
  }) as St;
  const g = 10 ** ((t.db - lufs(s, tmp + name)) / 20); /* the snap of a fire is far louder than the fire: whatever sticks out is rounded off, and nothing below it changes */
  s = s.map(c => gain(c, g).map(v => { const a = Math.abs(v); return a < .45 ? v : Math.sign(v) * (.45 + .3 * Math.tanh((a - .45) / .3)); })) as St;
  const out = s.map(c => { const o = new Float32Array(N + (PRE + POST) * SR); for (let i = 0; i < o.length; i++) o[i] = c[((i - PRE * SR) % N + N) % N]; return o; }) as St;
  fs.writeFileSync(tmp + name + '.o', weave(out)); const f = `public/sfx/b_${name}.mp3`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', tmp + name + '.o', '-af', 'highpass=f=35', '-b:a', '160k', f]);
  /* the seam: the step across it against the usual step from one sample to the next */
  const c = s[0]; let step = 0; for (let i = 1; i < N; i++) step = Math.max(step, Math.abs(c[i] - c[i - 1]));
  console.log(name.padEnd(11), `${t.len}s`, `gain ${(20 * Math.log10(g)).toFixed(1)}dB`, `peak ${Math.max(peak(s[0]), peak(s[1])).toFixed(2)}`, `seam ${(Math.abs(c[0] - c[N - 1]) / step).toFixed(2)}`, `${(fs.statSync(f).size / 1e6).toFixed(2)} MB`);
}

if (process.argv[1].endsWith('basics.ts')) {
  fs.mkdirSync(tmp, { recursive: true });
  if (only !== 'music') await effects();
  if (only !== 'effects') for (const [name, t] of Object.entries(LOOPS)) if (process.argv.length < 4 || process.argv.slice(3).includes(name)) music(name, t);
  fs.rmSync(tmp, { recursive: true });
}
