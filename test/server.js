import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
const dir = mkdtempSync('/tmp/fl-'), kids = [];
const boot = (port, env = {}) => new Promise((ok, no) => { const k = spawn('node', ['server/index.js'], { env: { ...process.env, PORT: port, DATA_DIR: dir, ...env } }); kids.push(k); k.stdout.once('data', () => ok(k)); k.stderr.on('data', d => no(new Error(String(d)))); });
const post = (port, b) => fetch(`http://127.0.0.1:${port}/api/scores`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
try {
  const a = await boot(18231), U = 'http://127.0.0.1:18231';
  assert.match(await (await fetch(U)).text(), /Fall Line/);
  const mf = await (await fetch(U + '/manifest.webmanifest')).json();
  for (const i of [...mf.icons, { src: 'icon-180.png', type: 'image/png' }]) { const r = await fetch(U + '/' + i.src); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), i.type); }
  for (const p of ['/..%2fserver/index.js', '/../package.json', '/nope']) assert.equal((await fetch(U + p)).status, 404);
  for (const v of [900, 1500, 1200]) assert.equal((await post(18231, { mode: 'run', name: 'Ann', value: v })).status, 200);
  for (const v of [50, 40]) await post(18231, { mode: 'gates', name: 'Bo', value: v });
  for (const v of [31, 29]) await post(18231, { mode: 'superg', name: 'Cy', value: v });
  await post(18231, { mode: 'gates-hard', name: 'Di', value: 30 }); await post(18231, { mode: 'gates-hard', name: 'Di', value: 28 });
  const s = await (await fetch(U + '/api/scores')).json();
  assert.deepEqual(s.run.map(x => x.value), [1500, 1200, 900]); assert.deepEqual(s.gates.map(x => x.value), [40, 50]); assert.deepEqual(s.superg.map(x => x.value), [29, 31]); assert.deepEqual(s['gates-hard'].map(x => x.value), [28, 30]); assert.deepEqual(s['run-leisurely'], []);
  for (const b of [null, { mode: '__proto__', name: 'x', value: 5 }, { mode: 'run', name: '', value: 5 }, { mode: 'run', name: 'x', value: '5' }, { mode: 'gates', name: 'x', value: 1 }]) assert.equal((await post(18231, b)).status, 400);
  a.kill(); await new Promise(r => a.once('exit', r));
  assert.equal(JSON.parse(readFileSync(dir + '/scores.json')).run.length, 3);
  await boot(18232, { PASSWORD: 'pa:ss' }); const V = 'http://127.0.0.1:18232';
  assert.equal((await fetch(V)).status, 401); assert.equal((await fetch(V + '/healthz')).status, 200);
  const r = await fetch(V + '/api/scores', { headers: { authorization: 'Basic ' + btoa('me:pa:ss') } }); assert.equal((await r.json()).run.length, 3, 'scores survive a restart');
  console.log('server ok');
} finally { kids.forEach(k => k.kill()); }
