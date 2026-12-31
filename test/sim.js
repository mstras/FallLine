import assert from 'node:assert/strict';
import { Thumb } from '../public/thumb.js';
import { Game, GATES, KINDS } from '../public/sim.js';
const idle = { aim: 0, turn: 0, tuck: false, jump: false };
const put = (g, o) => { g.near = (a, b, c, d) => [o].filter(q => q.x >= a && q.x <= c && q.y >= b && q.y <= d); };
const ob = (t, y = 300) => ({ t, x: 0, y, s: 0, ...KINDS[t] });
const run = (g, secs, f = () => idle) => { for (let i = 0; i < secs * 120 && !g.over; i++) g.step(f(g)); };

{ const g = new Game('run', 1); put(g, ob('pine')); g.nextMover = 1e9; run(g, 3); assert(g.events.some(e => e.type === 'crash')); }
{ const g = new Game('run', 1); put(g, ob('rock')); g.nextMover = 1e9; let j = false; run(g, 3, g => ({ ...idle, jump: !j && g.p.y > 230 && (j = true) })); assert(!g.events.some(e => e.type === 'crash'), 'a jump clears a rock'); }
for (const [spin, ok] of [[1.05, true], [.5, false]]) { // seconds of holding a turn in the air
  const g = new Game('park', 1); put(g, ob('ramp')); g.nextMover = 1e9; let held = 0;
  run(g, 4, g => g.p.big && held < spin ? (held += 1 / 120, { ...idle, turn: 1 }) : g.p.big && !ok ? { ...idle, turn: g.p.spin > 520 ? 0 : 1 } : idle);
  if (ok) assert(g.events.some(e => e.type === 'trick' && e.turns === 1), 'a held spin lands a 360');
}
{ const g = new Game('park', 1); g.p.big = true; g.p.spin = 180; g.p.z = 1; g.land(); assert(g.p.down > 0, 'landing backwards is a crash'); }

{ // Controls: a tap nudges, a hold carves; an early jump still happens; an empty bar does not stutter
  const mk = () => { const g = new Game('park', 1); g.near = () => []; g.nextMover = 1e9; return g; };
  let g = mk(); run(g, .08, () => ({ ...idle, aim: null, turn: 1 })); assert(g.p.h > 2 && g.p.h < 9, 'tap ' + g.p.h);
  run(g, .7, () => ({ ...idle, aim: null, turn: 1 })); assert(g.p.h > 60, 'hold ' + g.p.h);
  g = mk(); g.p.v = 300; let n = 0; run(g, 2.2, g => { const j = n === 0 || (n === 1 && g.p.z > 0 && g.p.vz < -100); if (j) n++; return { ...idle, jump: j }; });
  assert.equal(g.events.filter(e => e.type === 'hop').length, 2, 'a jump pressed just before landing counts');
  g = mk(); let flips = 0, was = false; run(g, 8, g => { if (g.p.tuck !== was) { flips++; was = g.p.tuck; } return { ...idle, tuck: true }; }); assert(flips <= 5, 'tuck flips ' + flips);
}

{ // One thumb: each gesture does its own job and nothing else
  const go = pts => { const th = new Thumb(); let jumps = 0, tucked = 0; th.down(...pts[0]); for (const q of pts.slice(1)) { jumps += th.move(...q, 125); tucked += th.tuck; } return { th, jumps, tucked }; };
  const line = (x0, y0, x1, y1, t0, ms) => Array.from({ length: 11 }, (_, i) => [x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10, t0 + ms * i / 10]);
  let r = go(line(200, 500, 90, 480, 0, 250)); assert.deepEqual([r.jumps, r.tucked], [0, 0], 'an arcing steer');
  r = go(line(200, 500, 90, 530, 0, 250)); assert.deepEqual([r.jumps, r.tucked], [0, 0], 'a drooping steer');
  r = go(line(200, 500, 205, 430, 0, 100)); assert.deepEqual([r.jumps, r.tucked], [1, 0], 'a flick jumps once');
  r = go(line(200, 500, 200, 430, 0, 900)); assert.equal(r.jumps, 0, 'a slow drift up is not a jump');
  r = go(line(200, 500, 200, 570, 0, 200)); assert(r.th.tuck && !r.jumps, 'a pull tucks');
  r = go([...line(200, 500, 200, 570, 0, 200), ...line(200, 570, 120, 570, 210, 300)]); assert(r.th.tuck && r.th.x - r.th.ox < -70 && !r.jumps, 'steering while tucked');
  r = go([...line(200, 500, 200, 570, 0, 200), ...line(200, 570, 203, 500, 400, 100), ...line(203, 500, 203, 560, 700, 150)]); assert(r.jumps === 1 && r.th.tuck, 'tuck, pop, glide');
  const th = new Thumb(); th.down(10, 10, 0); assert(th.up(100)); th.down(10, 10, 0); assert(!th.up(600), 'a long press is not a tap');
}

// A simple autopilot looks ahead and picks the clearest line.
function pilot(g) {
  const p = g.p, obs = g.near(p.x - 260, p.y - 5, p.x + 260, p.y + 300).filter(o => o.r && !o.gone && !['cocoa', 'mogul', 'ramp'].includes(o.t));
  let best = 0, cost = 1e9;
  for (let a = -60; a <= 60; a += 10) {
    let c = Math.abs(a) * .5 + Math.abs(a - p.h) * .2; const sx = Math.sin(a * Math.PI / 180), cy = Math.cos(a * Math.PI / 180);
    for (const o of [...obs, ...g.movers.filter(m => m.y > p.y - 5 && m.y < p.y + 200).map(m => ({ x: m.x, y: m.y, r: 9 }))]) { const dx = o.x - p.x, dy = o.y - p.y, f = dx * sx + dy * cy, s = Math.abs(dx * cy - dy * sx); if (f > -5 && f < 280 && s < o.r + 13) c += 9000 / (f + 20); }
    if (c < cost) { cost = c; best = a; }
  }
  return { aim: best, turn: 0, tuck: !!g.cat && !g.cat.leaving && p.y - g.cat.y < 330, jump: false };
}
{ // Slalom: aiming at each gate gives a clean run
  const g = new Game('gates'); run(g, 120, g => { const q = g.gates.find(q => !q.state); return { ...idle, aim: q ? Math.atan2(q.x - g.p.x, Math.max(30, q.y - g.p.y)) * 180 / Math.PI : 0 }; });
  assert.equal(g.over, 'finish'); assert.equal(g.gates.filter(q => q.state === 1).length, GATES); assert(g.value > 20, 'the server floor of 15 s is below an honest run'); console.log('slalom', g.value);
}
{ const g = new Game('park', 5); run(g, 90, pilot); assert.equal(g.over, 'time'); }
{ // Night Shift: the Groomer always arrives, can be beaten, and wins in the end
  const got = []; for (let s = 1; s <= 12; s++) { const g = new Game('run', s); run(g, 900, pilot); got.push([g.metres, g.wave]); assert.equal(g.over, 'flattened'); assert(g.metres >= 1500); }
  console.log('autopilot [metres, wave]', JSON.stringify(got)); assert(got.some(([, w]) => w > 1), 'the first chase can be escaped');
}
{ const g = new Game('run', 3); run(g, 600, () => idle); assert(g.over === 'flattened' || g.metres > 0); }
{ // Super G: clean run possible; popping and gliding beats doing neither; a sideways landing crashes
  const race = skill => { const g = new Game('superg'); run(g, 200, g => {
    const p = g.p, q = g.gates.find(q => !q.state), k = g.kickers.find(k => k.y > p.y), t = k && (!q || k.y < q.y) ? k : q;
    return { aim: t ? Math.atan2(t.x - p.x, Math.max(40, t.y - p.y)) * 180 / Math.PI : 0, turn: 0, tuck: skill, jump: skill && !!k && p.z <= 0 && k.y - p.y < 60 };
  }); return g; };
  const a = race(false), b = race(true);
  for (const g of [a, b]) { assert.equal(g.over, 'finish'); assert.equal(g.gates.filter(q => q.state === 1).length, g.gates.length, 'all gates reachable'); assert.equal(g.events.filter(e => e.type === 'flight').length, 6); assert(!g.events.some(e => e.type === 'crash')); }
  assert(b.value < a.value - 5); assert(b.value > 12, 'above the server floor');
  console.log('super g plain', a.value, a.best + ' m', 'skilled', b.value, b.best + ' m');
  const g = new Game('superg'); g.p.big = true; g.p.z = 1; g.p.h = 60; g.land(); assert(g.p.down > 0);
}
{ // Speeds: the clock is real time, and slower really is gentler
  const far = {}; for (const l of ['leisurely', 'sporty', 'hard']) {
    const race = new Game('gates', 1, l); run(race, 200, g => { const q = g.gates.find(q => !q.state); return { ...idle, aim: q ? Math.atan2(q.x - g.p.x, Math.max(30, q.y - g.p.y)) * 180 / Math.PI : 0 }; });
    const pk = new Game('park', 5, l); run(pk, 200, pilot); assert(Math.abs(pk.clock - 60) < .1);
    const runs = []; for (let s = 1; s <= 8; s++) { const g = new Game('run', s, l); run(g, 1500, pilot); assert.equal(g.over, 'flattened'); runs.push(g.metres); }
    far[l] = { slalom: race.value, hit: race.gates.filter(q => q.state === 1).length, metres: Math.round(runs.reduce((a, b) => a + b) / 8) };
  }
  console.log(JSON.stringify(far)); assert(far.leisurely.slalom > far.sporty.slalom * 1.6 && far.hard.slalom < far.sporty.slalom);
}
for (const aim of [45, 60, 75, 88]) { // skiing sideways, or stopping, is no way out
  const g = new Game('run', 4); g.nextMover = 1e9; g.p.y = 15000; g.near = () => [];
  run(g, 60, () => ({ ...idle, aim })); assert.equal(g.over, 'flattened', `caught while heading ${aim}`);
}
console.log('sim ok');
