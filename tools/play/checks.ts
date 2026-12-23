// Everything `npm run check` runs, side by side: types, rules, whole nights and music. Exits 1 if any of them fails.
import { spawn } from 'node:child_process';
const jobs: [string, string[]][] = [['types', ['node_modules/typescript/bin/tsc', '-p', '.']], ['rules', ['tools/play/check.ts']], ['nights', ['tools/play/nights.ts']], ['music', ['tools/play/music.ts']]];
const t0 = performance.now(), done = await Promise.all(jobs.map(([name, args]) => new Promise<boolean>(ok => { const p = spawn(process.execPath, args); let out = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('error', e => { out += e.message; }); p.on('close', code => { console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${name}  ${out.trim()}`); ok(code === 0); }); })));
console.log(`${done.every(Boolean) ? 'all checks passed' : 'SOMETHING FAILED'} in ${((performance.now() - t0) / 1000).toFixed(0)} s`); process.exit(done.every(Boolean) ? 0 : 1);
