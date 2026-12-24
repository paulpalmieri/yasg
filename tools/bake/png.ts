import zlib from 'node:zlib';
import fs from 'node:fs';
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type: string, data: Uint8Array) {
  const o = Buffer.alloc(12 + data.length); o.writeUInt32BE(data.length, 0); o.write(type, 4, 'latin1'); o.set(data, 8);
  o.writeUInt32BE(crc(o.subarray(4, 8 + data.length)), 8 + data.length); return o;
}
export class Img {
  w: number; h: number; d: Uint8Array;
  constructor(w: number, h: number) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); }
  set(x: number, y: number, r: number, g: number, b: number, a = 255) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4; this.d[i] = r; this.d[i + 1] = g; this.d[i + 2] = b; this.d[i + 3] = a; }
  hex(x: number, y: number, h: string, a = 255) { const c = rgb(h); this.set(x, y, c[0], c[1], c[2], a); }
  a(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3]; }
  fill(h: string) { const c = rgb(h); for (let i = 0; i < this.d.length; i += 4) { this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = 255; } return this; }
  blit(s: Img, dx: number, dy: number, scale = 1, copy = false) {
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const i = (y * s.w + x) * 4, a = s.d[i + 3]; if (!a && !copy) continue;
      for (let j = 0; j < scale; j++) for (let k = 0; k < scale; k++) {
        const X = dx + x * scale + k, Y = dy + y * scale + j; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
        const o = (Y * this.w + X) * 4;
        if (a === 255 || copy) { this.d[o] = s.d[i]; this.d[o + 1] = s.d[i + 1]; this.d[o + 2] = s.d[i + 2]; this.d[o + 3] = a; }
        else { const f = a / 255; for (let c = 0; c < 3; c++) this.d[o + c] = this.d[o + c] * (1 - f) + s.d[i + c] * f; this.d[o + 3] = Math.max(this.d[o + 3], a); }
      }
    }
  }
  /** `level` 1 is ten times faster and a third larger: right for pictures that are only packed into WebP afterwards. */
  save(path: string, level = 9) {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h);
    for (let y = 0; y < this.h; y++) raw.set(this.d.subarray(y * this.w * 4, (y + 1) * this.w * 4), y * (this.w * 4 + 1) + 1);
    const ih = Buffer.alloc(13); ih.writeUInt32BE(this.w, 0); ih.writeUInt32BE(this.h, 4); ih[8] = 8; ih[9] = 6;
    fs.writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level })), chunk('IEND', new Uint8Array())]));
  }
}
const cache = new Map<string, [number, number, number]>();
export function rgb(h: string): [number, number, number] {
  let c = cache.get(h); if (!c) { const n = parseInt(h.slice(1), 16); c = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; cache.set(h, c); } return c;
}
