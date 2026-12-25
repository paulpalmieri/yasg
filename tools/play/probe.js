
globalThis.probe = async secs => {
  const { v, R } = dbg, gl = R.gl, now = () => performance.now(), T = { rules: 0, view: 0, sprites: 0, hud: 0, light: 0 }, rows = [], q = s => [...s].sort((a, b) => a - b), at = (s, p) => q(s)[Math.min(s.length - 1, Math.floor(s.length * p))];
  const wrap = (o, k, id) => { const f = o[k]; o[k] = function (...a) { const t = now(); try { return f.apply(this, a); } finally { T[id] += now() - t; } }; return () => { delete o[k]; }; };
  const un = [wrap(dbg.S, 'step', 'rules'), wrap(v, 'update', 'view'), wrap(v, 'draw', 'draw')]; T.draw = 0;
  const px = new Uint8Array(4), ext = gl.getExtension('WEBGL_debug_renderer_info'), chip = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '?';
  // one frame of 1/120 s after another, each waited for until the chip has finished it
  const all = [], parts = { rules: [], view: [], draw: [], gpu: [] }; let foes = 0, n = 0, still = 0, stops = [], cur = 0;
  while (all.length < secs * 120) { if (dbg.S.state !== 'play' && dbg.S.state !== 'level' && dbg.S.state !== 'relic') break; for (const k in T) T[k] = 0; const h = dbg.held, a = now(); dbg.tick(1 / 120); dbg.draw(); const b = now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = now(); all.push(c - a); parts.rules.push(T.rules); parts.view.push(T.view); parts.draw.push(T.draw); parts.gpu.push(c - b); foes += dbg.S.en.length; if (dbg.held > h) { still++; cur++; } else if (cur) { stops.push(cur / 120 * 1000); cur = 0; } if (all.length % 40 === 0) await new Promise(r => setTimeout(r)); }
  un.forEach(f => f()); const line = (k, s) => `${k.padEnd(9)} middle ${at(s, .5).toFixed(1)}  1 in 20 ${at(s, .95).toFixed(1)}  1 in 100 ${at(s, .99).toFixed(1)}  worst ${Math.max(...s).toFixed(1)} ms`;
  return [chip, `${R.W}x${R.H} at ${R.scale}, ${all.length} frames, ${(foes / all.length).toFixed(0)} foes, minute ${(dbg.S.t / 60).toFixed(1)}, state ${dbg.S.state}`, line('frame', all), ...Object.entries(parts).map(([k, s]) => line('  ' + k, s)), `over 8.3 ms: ${(all.filter(x => x > 8.33).length / all.length * 100).toFixed(1)}% of frames`, `stood still: ${(still / all.length * 100).toFixed(1)}% of the time, ${stops.length} times, ${stops.length ? `middle ${at(stops, .5).toFixed(0)} ms, longest ${Math.max(...stops).toFixed(0)} ms` : ''}`].join('\n');
};
