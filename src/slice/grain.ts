import type { Renderer } from '../gl';
/** Dev only. Share of the screen that reads as a dot pattern: lone pixels that differ from every direct neighbour but match the ones beyond. */
export function grain(R: Renderer) {
  const c = document.createElement('canvas'), s = Math.max(1, R.scale * R.view.zoom);
  const W = Math.floor(R.cv.width / s), H = Math.floor(R.cv.height / s);
  c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = false;
  g.drawImage(R.cv, 0, 0, W * s, H * s, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data; let lone = 0, dots = 0, n = 0; const near = (a: number, b: number) => Math.max(Math.abs(d[a] - d[b]), Math.abs(d[a + 1] - d[b + 1]), Math.abs(d[a + 2] - d[b + 2])) <= 7;
  for (let y = 2; y < H - 3; y++) for (let x = 2; x < W - 3; x++) { const i = (y * W + x) * 4, r = W * 4; n++; if ([i - 4, i + 4, i - r, i + r].some(j => near(i, j))) continue; lone++; if ([i - 8, i + 8, i - r * 2, i + r * 2, i - r - 4, i - r + 4, i + r - 4, i + r + 4].filter(j => near(i, j)).length >= 3) dots++; }
  return { dots: +(dots / n * 100).toFixed(1), lone: +(lone / n * 100).toFixed(1) };
}
