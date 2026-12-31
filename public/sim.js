// Game rules only: no drawing, no DOM, so the tests can run it in Node.
// Units are pixels; 10 px = 1 metre. y grows downhill.
export const PPM = 10;
export const STEP = 1 / 120;
const CHUNK = 320, G = 320, DEG = Math.PI / 180;
export const GATES = 30, GATE_HALF = 55, GATE_GAP = 300, MISS_PENALTY = 5, PARK_TIME = 60;
const FINISH_Y = 600 + GATES * GATE_GAP + 200;
export const JUMPS = 6, KICK_HALF = 62, M_PER_SEC = 50; // Super G: every 50 m flown takes a second off
// The whole mountain runs slower or faster, so jumps and gates keep their shape. Steering answers in real time at every pace.
export const LEVELS = { leisurely: { pace: .55, trees: .7, cat: -25 }, sporty: { pace: 1, trees: 1, cat: 0 }, hard: { pace: 1.35, trees: 1.2, cat: 10 } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);

// h is how high you must be to pass over; r is the footprint.
export const KINDS = {
  pine: { r: 9, h: 58 }, sapling: { r: 7, h: 15 }, stump: { r: 7, h: 8 }, rock: { r: 11, h: 12 },
  pylon: { r: 8, h: 999 }, ramp: { r: 20 }, mogul: { r: 15 }, cocoa: { r: 13 },
};

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export const demoX = y => Math.sin(y / 260) * 85;

export function gateList() {
  const r = rng(77), out = [];
  for (let i = 0; i < GATES; i++) {
    out.push({ i, x: (i % 2 ? 1 : -1) * (35 + r() * 80), y: 600 + i * GATE_GAP, half: GATE_HALF, state: 0 });
  }
  return out;
}

// Super G: three sweeping gates, a kicker, a long landing, six times over.
export function superCourse() {
  const r = rng(2026), gates = [], kickers = [];
  let y = 700, side = 1;
  for (let j = 0; j < JUMPS; j++) {
    for (let k = 0; k < 3; k++) { side = -side; gates.push({ i: gates.length, x: side * (70 + r() * 90), y, half: 85, state: 0 }); y += 560; }
    kickers.push({ x: gates.at(-1).x * .5, y: y - 120 });
    y += 2200;
  }
  return { gates, kickers, finish: y - 400 };
}

export class Game {
  constructor(mode, seed = Math.random() * 1e9 | 0, level = 'sporty') {
    this.level = LEVELS[level];
    this.mode = mode; this.seed = mode === 'gates' || mode === 'superg' ? 4242 : seed;
    this.chunks = new Map(); this.events = []; this.rand = rng(this.seed ^ 0x55aa);
    this.p = { x: 0, y: 0, z: 0, vz: 0, h: 0, v: 0, vx: 0, vy: 0, spin: 0, big: false, down: 0, safe: 0, energy: 1, tuck: false, spent: false, held: 0, early: 0 };
    this.t = 0; this.points = 0; this.penalty = 0; this.over = null; this.movers = []; this.nextMover = 3;
    this.cat = null; this.wave = 0; this.nextCat = 15000;
    this.race = mode === 'gates' || mode === 'superg';
    const c = mode === 'superg' ? superCourse() : { gates: mode === 'gates' ? gateList() : [], kickers: [], finish: FINISH_Y };
    this.gates = c.gates; this.kickers = c.kickers; this.finishY = c.finish;
    this.bonus = 0; this.best = 0; this.flown = 0; this.from = 0; this.popAt = -9;
  }
  get metres() { return Math.max(0, Math.floor(this.p.y / PPM)); }
  get clock() { return this.t / this.level.pace; } // real seconds
  get value() {
    if (this.race) return Math.round(Math.max(0, this.clock + this.penalty - this.bonus) * 100) / 100;
    return this.mode === 'park' ? this.points : this.metres;
  }
  emit(type, data = {}) { this.events.push({ type, x: this.p.x, y: this.p.y, ...data }); }

  chunk(cx, cy) {
    const key = cx + ',' + cy;
    let list = this.chunks.get(key);
    if (list) return list;
    list = [];
    this.chunks.set(key, list);
    if (cy < 0) return list;
    const r = rng(Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663) ^ this.seed);
    const depth = cy * CHUNK, mode = this.mode;
    const n = this.race ? 6 : mode === 'park' ? 5 : Math.round((3.5 + Math.min(4, depth / 14000) + r() * 2) * this.level.trees);
    for (let i = 0; i < n; i++) {
      const x = (cx + r()) * CHUNK, y = (cy + r()) * CHUNK, k = r();
      if (y < 420 && Math.abs(x) < 130) continue;
      if (mode === 'gates' && Math.abs(x) < 290) continue;
      if (mode === 'superg' && Math.abs(x) < 400) continue;
      if (mode === 'demo' && Math.abs(x - demoX(y)) < 60) continue;
      let t;
      if (mode === 'park') t = k < .28 ? 'ramp' : k < .55 ? 'pine' : k < .67 ? 'mogul' : k < .78 ? 'rock' : k < .9 ? 'sapling' : 'cocoa';
      else if (this.race) t = k < .8 ? 'pine' : 'sapling';
      else t = k < .52 ? 'pine' : k < .64 ? 'sapling' : k < .74 ? 'rock' : k < .82 ? 'stump' : k < .9 ? 'mogul' : k < .965 ? 'ramp' : 'cocoa';
      if (list.some(o => Math.hypot(o.x - x, o.y - y) < 46)) continue;
      list.push({ t, x, y, s: Math.floor(r() * 3), ...KINDS[t] });
    }
    if (!this.race && mode !== 'demo' && cx === -2 && cy % 2 === 0) list.push({ t: 'pylon', x: -420, y: cy * CHUNK + 160, s: 0, ...KINDS.pylon });
    return list;
  }
  near(x0, y0, x1, y1) {
    const out = [];
    for (let cy = Math.floor(y0 / CHUNK); cy <= Math.floor(y1 / CHUNK); cy++)
      for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor(x1 / CHUNK); cx++)
        for (const o of this.chunk(cx, cy)) if (o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1) out.push(o);
    return out;
  }

  crash(why) {
    const p = this.p;
    if (p.down > 0 || p.safe > 0) return;
    p.down = Math.min(1.2, 1.2 * this.level.pace); p.v = p.vx = p.vy = p.z = p.vz = p.spin = 0; p.big = false; p.h = 0;
    this.emit('crash', { why });
  }

  // input: { aim: degrees or null, turn: -1..1, tuck, jump, quick: how fast steering answers (1 is normal) }
  step(input) {
    if (this.over) return;
    const d = STEP, p = this.p, fast = this.mode === 'superg';
    this.t += d;
    p.safe = Math.max(0, p.safe - d);
    if (this.mode === 'demo') {
      p.y += 150 * d; p.x = demoX(p.y); p.h = Math.atan(Math.cos(p.y / 260) * 85 / 260) / DEG; p.v = 150;
      this.trim(); return;
    }
    const oldY = p.y, pace = this.level.pace, quick = (input.quick ?? 1) / pace;
    p.early = input.jump ? .2 * pace : Math.max(0, p.early - d); // a jump pressed just before landing still counts
    if (p.down > 0) {
      p.early = 0;
      p.down -= d;
      if (p.down <= 0) { p.down = 0; p.safe = 1.1; }
    } else if (p.z > 0 || p.vz > 0) {
      p.tuck = fast && !!input.tuck;
      p.vz -= G * (p.big && p.tuck && p.vz < 60 ? .62 : 1) * d; p.z += p.vz * d; // tucking floats you on the way down
      if (p.big && fast) {
        p.h = input.aim != null ? toward(p.h, clamp(input.aim, -65, 65), 75 / pace * d) : clamp(p.h + input.turn * 75 / pace * d, -65, 65);
        p.vx = Math.sin(p.h * DEG) * p.v; p.vy = Math.cos(p.h * DEG) * p.v;
        this.flown = Math.round((p.y - this.from) / PPM);
      } else if (p.big) {
        if (Math.abs(input.turn) > .5) p.spin += Math.sign(input.turn) * 380 * d;
        else p.spin = toward(p.spin, Math.round(p.spin / 360) * 360, 240 * d);
      }
      if (p.z <= 0) this.land();
    } else {
      const ease = quick * (p.tuck ? .8 : 1);
      if (input.aim != null) { // glide towards the aim, slowing as it gets close
        const aim = clamp(input.aim, -88, 88);
        p.h = toward(p.h, aim, clamp(Math.abs(aim - p.h) * 6, 25, 220) * ease * d); p.held = 0;
      } else if (input.turn) { // a tap nudges, a hold carves
        p.held = Math.sign(input.turn) === Math.sign(p.held) ? p.held + Math.sign(input.turn) * d : Math.sign(input.turn) * d;
        p.h = clamp(p.h + input.turn * (55 + 125 * Math.min(1, Math.abs(p.held) / (.35 * pace))) * ease * d, -80, 80);
      } else p.held = 0;
      if (p.energy <= 0) p.spent = true; else if (!input.tuck || p.energy > .25) p.spent = false; // no stuttering on an empty bar
      p.tuck = !!input.tuck && !p.spent;
      if (p.tuck) p.energy = Math.max(0, p.energy - d / 3);
      else p.energy = Math.min(1, p.energy + d / 22);
      const c = Math.cos(p.h * DEG);
      const want = Math.abs(p.h) > 82 ? 0 : (fast ? p.tuck ? 610 : 470 : p.tuck ? 440 : 320) * (.35 + .65 * c);
      p.v = toward(p.v, want, (want > p.v ? 270 : 420) * d);
      p.vx = Math.sin(p.h * DEG) * p.v; p.vy = c * p.v;
      const jump = p.early > 0;
      const lip = fast && jump && this.kickers.find(k => k.y > p.y && k.y - p.y < 220 && Math.abs(k.x - p.x) < KICK_HALF + 15);
      if (lip) { if (input.jump) this.popAt = this.t; }
      else if (jump) { p.early = 0; p.vz = 130; p.z = .01; p.big = false; this.emit('hop'); }
    }
    if (!p.down) { p.x += p.vx * d; p.y += p.vy * d; }
    this.touch(oldY);
    if (fast) this.kick(oldY);
    this.moveOthers();
    if (this.mode === 'run') this.moveCat();
    if (this.race) this.checkGates(oldY);
    if (this.mode === 'park' && this.clock >= PARK_TIME) this.finish('time');
    this.trim();
  }

  // Pressing Jump just before the lip pops you higher.
  kick(oldY) {
    const p = this.p;
    if (p.down || p.z > 0) return;
    const k = this.kickers.find(k => oldY < k.y && p.y >= k.y && Math.abs(p.x - k.x) < KICK_HALF);
    if (!k || p.v < 150) return;
    const pop = this.t - this.popAt < .4 * this.level.pace;
    p.big = true; p.vz = (130 + p.v * .32) * (pop ? 1.22 : 1); p.z = .01; p.spin = 0; this.from = p.y; this.flown = 0;
    this.emit('ramp', { pop });
  }

  land() {
    if (this.mode === 'superg' && this.p.big) {
      const p = this.p, m = this.flown;
      p.z = p.vz = 0; p.big = false;
      if (Math.abs(p.h) > 50) return this.crash('landing');
      const off = Math.round(m / M_PER_SEC * 10) / 10;
      this.bonus += off; this.best = Math.max(this.best, m); p.energy = Math.min(1, p.energy + .35);
      return this.emit('flight', { m, off });
    }
    const p = this.p, turns = Math.round(Math.abs(p.spin) / 360);
    const off = Math.abs(Math.abs(p.spin) - turns * 360), big = p.big;
    p.z = p.vz = p.spin = 0; p.big = false;
    if (off > 75) return this.crash('landing');
    if (big) {
      const got = 50 + 150 * turns * turns;
      this.points += got; p.energy = Math.min(1, p.energy + .15 + .3 * turns);
      this.emit('trick', { turns, got });
    } else this.emit('land');
  }

  touch(oldY) {
    const p = this.p;
    if (p.down) return;
    for (const o of this.near(p.x - 60, p.y - 40, p.x + 60, p.y + 40)) {
      if (o.gone) continue;
      const dx = Math.abs(p.x - o.x), hit = Math.hypot(p.x - o.x, (p.y - o.y) * 1.3) < o.r + 5;
      if (o.t === 'cocoa') {
        if (hit && p.z < 30) { o.gone = true; p.energy = 1; this.points += 50; this.emit('cocoa'); }
      } else if (o.t === 'ramp') {
        if (hit && p.z <= 0 && p.vy > 60) { p.big = true; p.vz = 120 + p.v * .45; p.z = .01; p.spin = 0; this.emit('ramp'); }
      } else if (o.t === 'mogul') {
        if (hit && p.z <= 0 && p.v > 120) { p.big = false; p.vz = 85; p.z = .01; this.emit('hop'); }
      } else if (hit && p.z < o.h) {
        if (!p.safe) return this.crash(o.t);
      } else if (oldY < o.y && p.y >= o.y && p.z <= 0 && !p.safe && p.v > 200 && dx < o.r + 20) {
        this.points += 10; p.energy = Math.min(1, p.energy + .1); this.emit('close');
      }
    }
  }

  moveOthers() {
    const p = this.p, d = STEP;
    if (this.race) return;
    this.nextMover -= d;
    if (this.nextMover <= 0) {
      this.nextMover = 3 + this.rand() * 4;
      if (this.rand() < .6) this.movers.push({ t: 'rider', x: p.x + (this.rand() - .5) * 500, y: p.y + 900, v: 130 + this.rand() * 60, ph: this.rand() * 6, s: Math.floor(this.rand() * 3), down: 0 });
      else { const s = this.rand() < .5 ? -1 : 1; this.movers.push({ t: 'hare', x: p.x - s * 420, y: p.y + 420 + this.rand() * 300, dir: s, ph: 0 }); }
    }
    for (const m of this.movers) {
      if (m.t === 'hare') { m.x += m.dir * 170 * d; m.y += 20 * d; m.ph += d * 9; continue; }
      if (m.down > 0) { m.down -= d; continue; }
      m.ph += d; m.vx = Math.sin(m.ph * 1.3) * 60;
      for (const o of this.near(m.x - 30, m.y, m.x + 30, m.y + 90)) if (o.t !== 'mogul' && o.t !== 'cocoa' && !o.gone) m.vx = m.x < o.x ? -130 : 130;
      m.x += m.vx * d; m.y += m.v * d;
      if (!p.down && !p.safe && p.z < 24 && Math.hypot(m.x - p.x, m.y - p.y) < 15) { m.down = 2; this.crash('rider'); }
    }
    this.movers = this.movers.filter(m => m.y > p.y - 700 && Math.abs(m.x - p.x) < 1200);
  }

  moveCat() {
    const p = this.p, d = STEP;
    if (!this.cat) {
      if (p.y < this.nextCat) return;
      this.wave++;
      this.cat = { x: p.x + (this.rand() - .5) * 200, y: p.y - 520, from: p.y, leaving: false, t: 0 };
      this.emit('cat', { wave: this.wave });
    }
    const c = this.cat;
    c.t += d;
    if (c.leaving) {
      c.y += 60 * d;
      if (c.y < p.y - 900) this.cat = null;
      return;
    }
    c.y += Math.min(430, 285 + 20 * this.wave + this.level.cat) * d;
    c.y = Math.min(p.y, Math.max(c.y, p.y - 620)); // never overshoots someone who swerves
    c.x = toward(c.x, p.x, (p.y - c.y < 130 ? 240 : 150) * d);
    for (const o of this.near(c.x - 44, c.y - 20, c.x + 44, c.y + 34)) if (o.t !== 'pylon' && !o.gone) { o.gone = true; this.emit('crunch', { x: o.x, y: o.y }); }
    if (Math.abs(c.x - p.x) < 46 && c.y > p.y - 36 && c.y < p.y + 60 && p.z < 45) return this.finish('flattened');
    if (p.y - c.from > 9000) { c.leaving = true; this.nextCat = p.y + 9000; this.points += 500; this.emit('escaped', { wave: this.wave }); }
  }

  checkGates(oldY) {
    const p = this.p;
    for (const g of this.gates) if (!g.state && oldY < g.y && p.y >= g.y) {
      g.state = Math.abs(p.x - g.x) <= g.half ? 1 : -1;
      if (g.state < 0) this.penalty += MISS_PENALTY;
      this.emit(g.state > 0 ? 'gate' : 'miss');
    }
    if (p.y >= this.finishY) this.finish('finish');
  }
  finish(why) { this.over = why; this.emit('over', { why }); }
  trim() {
    if (this.chunks.size < 260) return;
    const cy = Math.floor(this.p.y / CHUNK);
    for (const k of this.chunks.keys()) if (+k.split(',')[1] < cy - 6) this.chunks.delete(k);
  }
}
