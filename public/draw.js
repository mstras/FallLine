// All the artwork, drawn in code. Statics are cached as sprites.
import { KICK_HALF } from './sim.js';
const INK = '#1c2350', SHADE = 'rgba(92,96,178,.26)', DEG = Math.PI / 180;
const cache = new Map();

function poly(c, pts, fill) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill(); }
function oval(c, x, y, rx, ry, fill, a = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fillStyle = fill; c.fill(); }
function box(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); }

const ART = {
  pine(c, s) {
    const h = [78, 92, 68][s], g = [['#1f6b5c', '#2f8f78'], ['#1a5a57', '#27796f'], ['#2c7a5c', '#44a07a']][s];
    poly(c, [[0, 3], [9, -3], [h * .82, 20], [h * .7, 30]], SHADE);
    box(c, -4, -12, 8, 14, 2, '#7a4a3a');
    for (let i = 0; i < 4; i++) {
      const y = -8 - i * h * .21, w = 27 - i * 5.6, t = h * .36;
      poly(c, [[-w, y], [0, y - t], [w, y], [w * .45, y + 4], [0, y + 1], [-w * .45, y + 4]], g[0]);
      poly(c, [[-w, y], [0, y - t], [0, y + 1], [-w * .45, y + 4]], g[1]);
      poly(c, [[-w * .62, y - t * .38], [0, y - t], [w * .3, y - t * .7], [w * .04, y - t * .52], [-w * .2, y - t * .62], [-w * .34, y - t * .3]], '#fff');
    }
  },
  sapling(c) {
    poly(c, [[0, 2], [5, -2], [26, 8], [22, 12]], SHADE);
    poly(c, [[-9, 0], [0, -24], [9, 0]], '#2c7a5c'); poly(c, [[-9, 0], [0, -24], [0, 0]], '#44a07a');
    poly(c, [[-4, -13], [0, -24], [4, -14], [0, -11]], '#fff');
  },
  stump(c) {
    poly(c, [[-6, 2], [8, -4], [24, 7], [15, 11]], SHADE);
    box(c, -8, -9, 16, 12, 3, '#7a4a3a'); oval(c, 0, -9, 8, 4, '#e9b98c'); oval(c, 0, -9, 4.4, 2, '#c98c62');
  },
  rock(c, s) {
    poly(c, [[-12, 4], [12, -4], [34, 9], [20, 14]], SHADE);
    poly(c, [[-15, 4], [-12, -8], [-2, -15], [10, -10], [15, 3], [4, 7]], '#6f74a0');
    poly(c, [[-15, 4], [-12, -8], [-2, -15], [1, -4], [-4, 6]], '#8d92bb');
    poly(c, [[-12, -8], [-2, -15], [10, -10], [5, -8], [0, -10], [-6, -6]], '#fff');
  },
  mogul(c) { oval(c, 5, 4, 20, 9, SHADE); oval(c, 0, 0, 19, 9, '#fff'); oval(c, 3, 3, 13, 5, 'rgba(150,155,215,.25)'); },
  ramp(c) {
    poly(c, [[-22, 10], [22, 10], [44, 24], [2, 24]], SHADE);
    poly(c, [[-20, -14], [20, -14], [23, 9], [-23, 9]], '#ffc531');
    poly(c, [[-23, 9], [23, 9], [22, 15], [-22, 15]], '#c98a12');
    for (const y of [-9, -1]) poly(c, [[-9, y], [0, y + 6], [9, y], [9, y + 4], [0, y + 10], [-9, y + 4]], INK);
  },
  cocoa(c) {
    oval(c, 5, 6, 13, 5, SHADE); box(c, -8, -9, 16, 16, 4, '#ff5a36'); box(c, -8, -4, 16, 4, 0, '#fff');
    c.strokeStyle = '#ff5a36'; c.lineWidth = 3; c.beginPath(); c.arc(9, -1, 4.5, -1.5, 1.5); c.stroke();
    oval(c, 0, -9, 8, 3, '#6b3b2a'); c.strokeStyle = 'rgba(28,35,80,.35)'; c.lineWidth = 2;
    for (const x of [-3, 3]) { c.beginPath(); c.moveTo(x, -14); c.quadraticCurveTo(x + 4, -18, x, -22); c.stroke(); }
  },
  pylon(c) {
    poly(c, [[-4, 2], [5, -4], [90, 28], [84, 33]], SHADE);
    box(c, -5, -96, 10, 99, 2, '#4a5088'); box(c, -5, -96, 4, 99, 2, '#6b72ad'); box(c, -36, -100, 72, 8, 3, INK);
    box(c, -8, -2, 16, 7, 2, '#c9cbe6');
  },
};

function sprite(name, s, k) {
  const key = name + s + '@' + k;
  let e = cache.get(key);
  if (!e) {
    if (cache.size > 80) cache.clear();
    e = document.createElement('canvas'); e.width = 170 * k; e.height = 170 * k;
    const c = e.getContext('2d'); c.scale(k, k); c.translate(60, 122); ART[name](c, s);
    cache.set(key, e);
  }
  return e;
}

export function skier(c, { h = 0, z = 0, spin = 0, tuck = false, fly = false, down = 0, blink = false, t = 0 }, col = ['#ff5a36', '#1c2350', '#ffc531']) {
  if (blink && Math.floor(t * 14) % 2) return;
  oval(c, 3 + z * .45, 3 + z * .16, 11, 4.5, SHADE);
  c.save(); c.translate(0, -z);
  if (down) {
    c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = col[1];
    for (const [a, b, d, e] of [[-19, -7, -5, 5], [6, 5, 20, -8]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
    oval(c, 0, -1, 13, 7, '#fff'); oval(c, -2, -4, 9, 5.5, col[0], .3); oval(c, 8, -5, 5, 5, col[2]);
    for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; oval(c, 7 + Math.cos(a) * 11, -16 + Math.sin(a) * 4, 2, 2, '#ffc531'); }
    c.restore(); return;
  }
  const a = (h + spin) * DEG, sx = Math.sin(a), cy = Math.cos(a), lean = sx * 4;
  c.lineCap = 'round'; c.lineWidth = 3.2; c.strokeStyle = col[1];
  const nx = cy * 4.2, ny = -sx * 2.6;
  if (fly) for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 2, -12); c.lineTo(k * 13 + sx * 12, 17); c.stroke(); } // skis in a V
  else for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * nx - sx * 11, k * ny - cy * 8); c.lineTo(k * nx + sx * 14, k * ny + cy * 11); c.stroke(); }
  const low = tuck ? 6 : 0;
  c.lineWidth = 5; c.strokeStyle = '#3a4386';
  for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * nx, k * ny - 1); c.lineTo(k * nx * .7 - lean * .4, -11 + low * .6); c.stroke(); }
  c.lineWidth = 1.8; c.strokeStyle = '#6b72ad';
  for (const k of [-1, 1]) {
    const hx = k * (tuck ? 7 : 11) * (.5 + .5 * Math.abs(cy)) - lean, hy = -15 + low;
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - sx * 10 + k * 3, tuck ? hy - 7 : -1 - cy * 5); c.stroke();
    c.save(); c.lineWidth = 4.5; c.strokeStyle = col[0]; c.beginPath(); c.moveTo(-lean * .8, -20 + low); c.lineTo(hx, hy); c.stroke(); c.restore();
  }
  oval(c, -lean * .7, -17 + low, 7.2, tuck ? 6.5 : 8.6, col[0]);
  const hx = -lean + sx * 2, hy = -29 + low * 1.4;
  oval(c, hx, hy, 6, 6, col[2]);
  if (cy > -.3) { c.save(); c.beginPath(); c.ellipse(hx, hy, 6, 6, 0, 0, 7); c.clip(); box(c, hx - 5 + sx * 5, hy - 1.5, 10, 4.5, 2, col[1]); c.restore(); }
  oval(c, hx - sx * 2, hy - 6.5, 2.2, 2.2, '#fff');
  c.restore();
}

const RIDERS = [['#7b4fd0', '#1c2350', '#fff'], ['#16a0b8', '#1c2350', '#ff8fb0'], ['#e23f7a', '#1c2350', '#bfe8ff']];

function hare(c, m) {
  const j = Math.abs(Math.sin(m.ph)) * 9;
  oval(c, 2, 2, 8, 3, SHADE); c.save(); c.translate(0, -j); c.scale(m.dir, 1);
  oval(c, 0, -4, 8, 5, '#d9d3e6'); oval(c, 8, -8, 4, 3.6, '#d9d3e6'); oval(c, 6, -15, 1.7, 5.5, '#d9d3e6', -.3); oval(c, 9, -15, 1.7, 5.5, '#c2b9d6', -.05);
  oval(c, -8, -5, 2.6, 2.6, '#fff'); oval(c, 9.5, -8.6, .9, .9, INK); c.restore();
}

function kicker(c) {
  const w = KICK_HALF;
  poly(c, [[-w, 2], [w, 2], [w + 34, 22], [-w + 34, 22]], SHADE);
  poly(c, [[-w + 8, -64], [w - 8, -64], [w, -6], [-w, -6]], '#ffc531');
  poly(c, [[-w, -6], [w, -6], [w - 1, 8], [-w + 1, 8]], '#c98a12');
  for (const y of [-54, -36, -18]) poly(c, [[-20, y], [0, y + 11], [20, y], [20, y + 7], [0, y + 18], [-20, y + 7]], INK);
  for (const s of [-1, 1]) { box(c, s * w - 2, -44, 4, 46, 1, INK); poly(c, [[s * w, -44], [s * (w + 20), -37], [s * w, -29]], '#ff5a36'); }
}

function groomer(c, t) {
  const s = Math.sin(t * 38) * .8;
  c.save(); c.translate(s * .5, 0);
  oval(c, 22, 6, 58, 20, SHADE);
  for (const k of [-1, 1]) { box(c, k * 32 - 11, -58, 22, 66, 6, '#23284f'); for (let i = 0; i < 7; i++) box(c, k * 32 - 11, -56 + (i * 9 + t * 90 % 9), 22, 3, 0, '#4a5088'); }
  box(c, -27, -66, 54, 64, 8, '#0f7c86'); box(c, -27, -66, 54, 14, 6, '#0a5c64');
  box(c, -22, -74, 44, 40, 9, '#12959f'); box(c, -18, -62, 36, 22, 6, '#172045');
  poly(c, [[-14, -60], [-3, -60], [-10, -43], [-14, -43]], 'rgba(255,255,255,.18)');
  poly(c, [[-15, -57], [-2, -52], [-2, -48], [-15, -53]], '#ffe27a'); poly(c, [[15, -57], [2, -52], [2, -48], [15, -53]], '#ffe27a');
  box(c, -5, -82, 10, 8, 3, Math.floor(t * 6) % 2 ? '#ff5a36' : '#ffc531');
  for (const x of [-20, 20]) oval(c, x, -24, 6, 6, '#fff3b8');
  for (let i = -2; i <= 2; i++) box(c, i * 8 - 2, -30, 4, 14, 1, '#0a5c64');
  poly(c, [[-46, -10], [46, -10], [52, 14], [-52, 14]], '#ff5a36'); poly(c, [[-52, 14], [52, 14], [50, 20], [-50, 20]], '#b9341a');
  for (let i = -3; i < 4; i++) poly(c, [[i * 14 - 3, -10], [i * 14 + 3, -10], [i * 15 - 3, 14], [i * 15 - 9, 14]], '#fff');
  c.restore();
}

export class View {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d', { alpha: false }); this.fx = []; this.trail = []; this.cord = []; this.shake = 0; this.resize(); }
  resize() {
    const d = Math.min(2.5, window.devicePixelRatio || 1), w = innerWidth, h = innerHeight;
    this.w = w; this.h = h; this.cv.width = w * d; this.cv.height = h * d;
    this.zoom = Math.max(.85, Math.min(1.5, Math.min(w / 460, h / 700))); this.k = d * this.zoom; this.d = d; this.base = this.zoom; this.wide = 1;
  }
  reset() { this.fx = []; this.trail = []; this.cord = []; this.shake = 0; }
  spray(x, y, n, v = 90) { for (let i = 0; i < n; i++) { const a = Math.random() * 7; this.fx.push({ x, y, vx: Math.cos(a) * v * Math.random(), vy: Math.sin(a) * v * Math.random() - 30, t: .6, r: 2 + Math.random() * 3 }); } }
  say(text, x, y, color = INK) { this.fx.push({ text, x, y: y - 44, vx: 0, vy: -38, t: 1.1, color }); }
  update(g, dt) {
    const p = g.p, last = this.trail.at(-1), air = p.z > 0 || p.down > 0;
    if (!last || Math.hypot(last.x - p.x, last.y - p.y) > 7) { this.trail.push({ x: p.x, y: p.y, h: p.h, air }); if (this.trail.length > 240) this.trail.shift(); }
    if (g.cat && !g.cat.leaving) { const l = this.cord.at(-1); if (!l || g.cat.y - l.y > 16) this.cord.push({ x: g.cat.x, y: g.cat.y }); if (this.cord.length > 70) this.cord.shift(); }
    if (!air && Math.abs(p.h) > 32 && p.v > 120 && Math.random() < dt * 60) this.fx.push({ x: p.x - Math.sign(p.h) * 6, y: p.y + 4, vx: -p.vx * .2 + (Math.random() - .5) * 60, vy: -40 * Math.random(), t: .45, r: 2 + Math.random() * 2.5 });
    for (const f of this.fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; if (!f.text) f.vy += 120 * dt; }
    this.fx = this.fx.filter(f => f.t > 0); this.shake = Math.max(0, this.shake - dt * 14);
  }
  draw(g, calm) {
    // Super G pulls the camera back, and further still in the air. Sprites stay cached at the base size.
    const far = g.mode === 'superg' ? g.p.big && !calm ? .66 : .78 : 1;
    this.wide = g.t < .1 ? far : this.wide + (far - this.wide) * .05;
    const zoom = this.zoom = this.base * this.wide, k = this.d * zoom, sk = this.d * this.base;
    const { c } = this, W = this.w / zoom, H = this.h / zoom, p = g.p;
    const chase = g.cat && !g.cat.leaving;
    this.anchor = (this.anchor ?? .34) + ((chase ? .64 : g.mode === 'superg' ? (g.p.big ? .4 : .27) : .34) - (this.anchor ?? .34)) * .03;
    const demo = g.mode === 'demo', ax = demo && W > 700 ? W * .7 : W / 2;
    const jig = calm ? 0 : this.shake, ox = ax - p.x + (Math.random() - .5) * jig, oy = H * (demo ? .3 : this.anchor) - p.y + (Math.random() - .5) * jig;
    this.px = ax * zoom; this.py = H * this.anchor * zoom;
    c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#f3f4ff'; c.fillRect(0, 0, W, H);
    c.translate(ox, oy);
    const x0 = -ox, y0 = -oy, x1 = x0 + W, y1 = y0 + H;
    // soft rolling light, so speed reads on empty snow
    c.fillStyle = 'rgba(176,184,240,.2)';
    for (let gy = Math.floor(y0 / 150) - 1; gy * 150 < y1 + 80; gy++) for (let gx = Math.floor(x0 / 260) - 1; gx * 260 < x1 + 200; gx++) {
      const n = Math.abs(Math.sin(gx * 127.1 + gy * 311.7) * 43758.5) % 1;
      c.beginPath(); c.ellipse(gx * 260 + n * 200, gy * 150 + n * 90, 60 + n * 70, 5 + n * 9, .12, 0, 7); c.fill();
    }
    for (const q of this.cord) { c.fillStyle = '#dfe2fa'; c.fillRect(q.x - 46, q.y - 18, 92, 17); c.fillStyle = '#bcc1ec'; for (let i = -5; i < 6; i++) c.fillRect(q.x + i * 8.4, q.y - 18, 2.5, 17); }
    c.strokeStyle = 'rgba(120,128,205,.5)'; c.lineWidth = 2.4;
    for (const s of [-4, 4]) { c.beginPath(); let up = true; for (const q of this.trail) { const X = q.x + s * Math.cos(q.h * DEG), Y = q.y - s * Math.sin(q.h * DEG); up || q.air ? c.moveTo(X, Y) : c.lineTo(X, Y); up = q.air; } c.stroke(); }

    this.landings(c, g, x0, x1, y0, y1);
    if (g.race) this.line(c, g.finishY, 'Finish', x0, x1); 
    if (!demo) this.line(c, 60, 'Start', x0, x1);
    const list = [];
    for (const o of g.near(x0 - 110, y0 - 40, x1 + 60, y1 + 130)) if (!o.gone) list.push({ y: o.t === 'mogul' || o.t === 'ramp' ? o.y - 24 : o.y, f: () => { const e = sprite(o.t, o.s, sk); c.drawImage(e, o.x - 60, o.y - 122, 170, 170); } });
    for (const m of g.movers) list.push({ y: m.y, f: () => { c.save(); c.translate(m.x, m.y); m.t === 'hare' ? hare(c, m) : skier(c, { h: (m.vx || 0) * .4, down: m.down > 0 ? 1 : 0, t: g.t }, RIDERS[m.s]); c.restore(); } });
    for (const q of g.kickers) if (q.y > y0 - 40 && q.y < y1 + 80) list.push({ y: q.y - 70, f: () => { c.save(); c.translate(q.x, q.y); kicker(c); c.restore(); } });
    let nextGate = true;
    for (const q of g.gates) {
      const isNext = !q.state && nextGate; if (isNext) nextGate = false;
      if (q.y < y0 - 60 || q.y > y1 + 60) continue;
      const col = q.state > 0 ? '#1fa971' : q.state < 0 ? '#9a9fc4' : q.i % 2 ? '#ff5a36' : '#2a56e8';
      if (isNext) list.push({ y: -1e9, f: () => { c.fillStyle = 'rgba(255,197,49,.38)'; c.fillRect(q.x - q.half, q.y - 4, q.half * 2, 8); } });
      for (const s of [-1, 1]) list.push({ y: q.y, f: () => { const X = q.x + s * q.half; poly(c, [[X, q.y + 1], [X + 2, q.y - 3], [X + 28, q.y + 7], [X + 26, q.y + 10]], SHADE); box(c, X - 2, q.y - 40, 4, 42, 1, col); g.mode === 'superg' ? (box(c, X - s * 26 - 2, q.y - 34, 4, 36, 1, col), poly(c, [[X, q.y - 40], [X - s * 26, q.y - 35], [X - s * 26, q.y - 14], [X, q.y - 18]], col)) : poly(c, [[X, q.y - 40], [X - s * 20, q.y - 33], [X, q.y - 24]], col); } });
    }
    const me = () => { if (g.over === 'flattened') { c.save(); c.translate(p.x, p.y); c.scale(1.9, .55); skier(c, { down: 1, t: 0 }); c.restore(); return; } c.save(); c.translate(p.x, p.y); skier(c, { h: p.h, z: p.z, spin: p.spin, tuck: p.tuck, fly: g.mode === 'superg' && p.big, down: p.down, blink: p.safe > 0, t: g.t }); c.restore(); };
    list.push({ y: p.y + .1, f: me });
    if (g.cat) list.push({ y: g.cat.y + 14, f: () => { c.save(); c.translate(g.cat.x, g.cat.y); groomer(c, g.cat.t); c.restore(); } });
    list.sort((a, b) => a.y - b.y); for (const o of list) o.f();

    if (!g.race && !demo) this.lift(c, x0, x1, y0, y1, g.t);
    // dusk comes with distance; the Groomer brings the night
    const base = g.mode === 'run' ? Math.min(1, Math.max(0, (p.y - 6000) / 9000)) : 0;
    this.night = (this.night ?? 0) + (base * (chase ? .74 : .4) - (this.night ?? 0)) * .02;
    if (g.t < .1) this.night = base * .4;
    if (this.night > .01) {
      const n = this.night, m = v => Math.round(255 - (255 - v) * n);
      c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${m(64)},${m(70)},${m(168)})`; c.fillRect(x0, y0, W, H); c.globalCompositeOperation = 'source-over';
      if (n > .2) me(); // keep the skier bright after dark
    }
    if (chase && this.night > .1) {
      c.globalCompositeOperation = 'screen';
      for (const s of [-20, 20]) { const X = g.cat.x + s, Y = g.cat.y - 22, G = c.createRadialGradient(X, Y, 4, X, Y, 330); G.addColorStop(0, 'rgba(255,232,150,.7)'); G.addColorStop(1, 'rgba(255,232,150,0)'); c.fillStyle = G; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - 100 + s, Y + 330); c.lineTo(X + 100 + s, Y + 330); c.fill(); }
      c.globalCompositeOperation = 'source-over';
    }
    for (const f of this.fx) {
      c.globalAlpha = Math.min(1, f.t * 2.4);
      if (f.text) { c.font = '17px "Bowlby One",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText(f.text, f.x, f.y); c.fillStyle = f.color; c.fillText(f.text, f.x, f.y); }
      else oval(c, f.x, f.y, f.r, f.r, this.night > .3 ? '#cfd6ff' : '#c3c9f2');
      c.globalAlpha = 1;
    }
  }
  // distance lines below each kicker, as on a ski jumping hill
  landings(c, g, x0, x1, y0, y1) {
    c.textAlign = 'left'; c.font = '15px "Bowlby One",sans-serif';
    for (const q of g.kickers) for (let m = 50; m <= 200; m += 25) {
      const y = q.y + m * 10; if (y < y0 - 20 || y > y1 + 20) continue;
      const main = m % 50 === 0;
      c.fillStyle = main ? 'rgba(42,86,232,.55)' : 'rgba(42,86,232,.22)'; c.fillRect(q.x - 130, y, 260, main ? 4 : 2);
      if (main) { c.fillStyle = '#2a56e8'; c.fillText(m + ' m', q.x + 136, y + 7); }
    }
  }
  line(c, y, text, x0, x1) {
    c.fillStyle = '#ff5a36'; c.fillRect(-170, y, 340, 5);
    for (const s of [-1, 1]) { box(c, s * 172 - 4, y - 70, 8, 76, 2, INK); }
    box(c, -172, y - 88, 344, 30, 4, INK); c.fillStyle = '#fff'; c.font = '17px "Bowlby One",sans-serif'; c.textAlign = 'center'; c.fillText(text, 0, y - 67);
  }
  lift(c, x0, x1, y0, y1, t) {
    c.strokeStyle = 'rgba(28,35,80,.6)'; c.lineWidth = 1.6;
    for (const s of [-1, 1]) {
      const X = -420 + s * 32; if (X < x0 - 40 || X > x1 + 40) continue;
      c.beginPath(); c.moveTo(X, Math.max(y0, 60)); c.lineTo(X, y1); c.stroke();
      const off = t * 45 * s, gap = 190;
      for (let y = Math.floor((y0 - off) / gap) * gap + off; y < y1 + 60; y += gap) {
        if (y < 60) continue;
        c.beginPath(); c.moveTo(X, y); c.lineTo(X, y + 20); c.stroke(); box(c, X - 13, y + 20, 26, 9, 3, '#ff5a36'); box(c, X - 13, y + 29, 26, 4, 2, INK);
      }
    }
  }
}
