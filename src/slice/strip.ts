// Development only: steps the running game and lays its frames side by side, so motion can be judged from one picture.
import type { Renderer } from '../gl';
export interface StripOpt { n?: number; every?: number; w?: number; h?: number; cols?: number; zoom?: number; dx?: number; dy?: number }
/** `n` frames, one every `every` sixtieths of a second, cropped to w x h game pixels around the hero. */
export function strip(R: Renderer, cv: HTMLCanvasElement, sim: (s: number) => void, o: StripOpt = {}) {
  const { n = 12, every = 2, w = 200, h = 150, cols = 4, zoom = 2, dx = 0, dy = -14 } = o, W = w * zoom, H = h * zoom, out = document.createElement('canvas'); out.width = cols * (W + 4); out.height = Math.ceil(n / cols) * (H + 4);
  const c = out.getContext('2d')!; c.imageSmoothingEnabled = false; c.fillStyle = '#c0283a'; c.fillRect(0, 0, out.width, out.height); c.font = '12px monospace';
  for (let i = 0; i < n; i++) { sim(every / 60); const k = cv.width / R.W, X = (i % cols) * (W + 4), Y = Math.floor(i / cols) * (H + 4); c.drawImage(cv, ((R.W - w) / 2 + dx) * k, ((R.H - h) / 2 + dy) * k, w * k, h * k, X, Y, W, H); c.fillStyle = '#fff'; c.fillText(String(Math.round((i + 1) * every / 60 * 1000)) + ' ms', X + 6, Y + 14); }
  out.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#000'; document.querySelector('[data-strip]')?.remove(); out.dataset.strip = '1'; document.body.append(out); return [out.width, out.height];
}
