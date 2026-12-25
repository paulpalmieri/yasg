// The great single moments, in stereo and by themselves: a whole orchestra in a hall loses its size in the one-channel sheet the effects are packed in.
// Cuts what was recorded and joins it on the beat. It adds nothing of its own.   usage: node tools/audio/sting.ts   ->  public/sfx/s_<name>.flac
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const SR = 44100, dir = 'tools/audio/raw/music/'; type St = [Float32Array, Float32Array];
/** [recording, from, to, when, fade in, fade out] in seconds, then louder by dB. */ type Cut = [string, number, number, number, number, number, number?];
/** The bar is full at 0. The screen goes dark at .3, the three powers stand open at about .9: that is where the orchestra arrives. */
const STINGS: Record<string, { len: number; db: number; cuts: Cut[] }> = {
  level1: { len: 4.4, db: -11.5, cuts: [['grow_a', .02, .56, 0, .002, .16, -5], ['grow_a', 1.52, 5.52, .4, .14, 2.2]] },
  level2: { len: 3.8, db: -11.5, cuts: [['grow_b', .02, 3.82, 0, .002, 1.8]] },
};
const read = (f: string): St => { const r = execFileSync('ffmpeg', ['-v', 'error', '-i', dir + f + '.mp3', '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'], { maxBuffer: 1 << 29 }), a = new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)), n = a.length >> 1, L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = a[i * 2]; R[i] = a[i * 2 + 1]; } return [L, R]; };
/** The loudest 60 ms, without the rumble a small speaker cannot play. The same measure the effects use. */
const heard = ([L, R]: St) => { const w = SR * .06 | 0, k = 1 - Math.exp(-2 * Math.PI * 170 / SR); let a = 0, b = 0, c = 0, d = 0, e = 0, top = 0; const q = new Float32Array(L.length); for (let i = 0; i < L.length; i++) { a += k * (L[i] - a); b += k * (L[i] - a - b); c += k * (R[i] - c); d += k * (R[i] - c - d); q[i] = ((L[i] - a - b) ** 2 + (R[i] - c - d) ** 2) / 2; e += q[i]; if (i >= w) e -= q[i - w]; top = Math.max(top, e); } return 10 * Math.log10(top / w); };
for (const [name, s] of Object.entries(STINGS)) {
  const N = Math.round(s.len * SR), o: St = [new Float32Array(N), new Float32Array(N)];
  for (const [f, from, to, at, up, down, more = 0] of s.cuts) { const k = 10 ** (more / 20); const src = read(f), n = Math.round((to - from) * SR), a = Math.round(from * SR), z = Math.round(at * SR); for (let c = 0; c < 2; c++) for (let i = 0; i < n && z + i < N; i++) { const t = i / SR, u = Math.min(1, t / up), v = Math.min(1, (to - from - t) / down); o[c][z + i] += (src[c][a + i] ?? 0) * k * Math.sin(u * Math.PI / 2) * Math.sin(v * Math.PI / 2); } }
  const g = 10 ** ((s.db - heard(o)) / 20), buf = new Float32Array(N * 2); let pk = 0; for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) { const v = o[c][i] * g; buf[i * 2 + c] = v; pk = Math.max(pk, Math.abs(v)); }
  const f = `public/sfx/s_${name}.flac`; execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', ...(pk > .97 ? ['-af', 'alimiter=limit=.97:level=false:attack=1:release=80:latency=true'] : []), '-sample_fmt', 's16', '-compression_level', '10', f], { input: Buffer.from(buf.buffer) });
  console.log(name, `${s.len}s, loudest ${s.db} dB, turned ${(20 * Math.log10(g)).toFixed(1)} dB, peak ${pk.toFixed(2)}${pk > .97 ? ' (held at .97)' : ''}, ${(fs.statSync(f).size / 1e3).toFixed(0)} kB`);
}
