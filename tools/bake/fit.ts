// Packs pictures into a sheet W wide and as short as possible (maximal free rectangles: every hole is remembered, so small pictures end up between large ones).
type R = [x: number, y: number, w: number, h: number];
export function fit(sizes: [number, number][], W: number): { pos: [number, number][]; edge: number } {
  let free: R[] = [[0, 0, W, 1e6]], edge = 0; const pos: [number, number][] = sizes.map(() => [0, 0]), order = sizes.map((_, i) => i).sort((a, b) => sizes[b][1] - sizes[a][1] || sizes[b][0] - sizes[a][0]);
  for (const i of order) {
    const [w, h] = sizes[i]; let bx = 0, by = 1e9, bs = 1e9; for (const [x, y, fw, fh] of free) if (fw >= w && fh >= h) { const s = Math.min(fw - w, fh - h); if (y + h < by || y + h === by && s < bs) { by = y + h; bx = x; bs = s; } } const x = bx, y = by - h; pos[i] = [x, y]; edge = Math.max(edge, y + h);
    const keep: R[] = [], cut: R[] = []; for (const f of free) { const [fx, fy, fw, fh] = f; if (x >= fx + fw || x + w <= fx || y >= fy + fh || y + h <= fy) { keep.push(f); continue; } if (x > fx) cut.push([fx, fy, x - fx, fh]); if (x + w < fx + fw) cut.push([x + w, fy, fx + fw - x - w, fh]); if (y > fy) cut.push([fx, fy, fw, y - fy]); if (y + h < fy + fh) cut.push([fx, y + h, fw, fy + fh - y - h]); }
    const holds = (a: R, b: R) => b[0] >= a[0] && b[1] >= a[1] && b[0] + b[2] <= a[0] + a[2] && b[1] + b[3] <= a[1] + a[3]; const fresh = cut.filter((c, k) => c[2] > 4 && c[3] > 4 && !keep.some(q => holds(q, c)) && !cut.some((q, j) => j !== k && holds(q, c) && (j < k || !holds(c, q)))); free = keep.concat(fresh);
  }
  return { pos, edge };
}
