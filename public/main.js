import { Game, STEP, PARK_TIME, LEVELS } from './sim.js';
import { Thumb } from './thumb.js';
import { View } from './draw.js';
import * as S from './scores.js';
import * as snd from './sound.js';

const $ = id => document.getElementById(id);
const view = new View($('c'));
const NAMES = { run: 'Night Shift', gates: 'Slalom', superg: 'Super G', park: 'Park' };
const SPEEDS = { leisurely: 'Leisurely', sporty: 'Sporty', hard: 'Hard' };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const FEEL = { calm: .7, normal: 1, quick: 1.4 };
let feel = 'normal'; try { const f = localStorage.getItem('fallline.feel'); if (FEEL[f]) feel = f; } catch {}
let level = 'sporty'; try { const l = localStorage.getItem('fallline.level'); if (LEVELS[l]) level = l; } catch {}
let game = new Game('demo', 9), mode = null, paused = false, scores = S.empty(), onClose = null, ended = 0;
const keys = new Set(); const thumb = new Thumb(); let mouse = null, touchId = null, jump = false, mouseTuck = false;
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');

// Turns a distance into -1..1: nothing near the middle, gentle at first, full at the edge.
const REACH = 115, DEAD = 8;
function lean(dx, reach) { const a = Math.min(1, Math.max(0, Math.abs(dx) - DEAD) / (reach / FEEL[feel] - DEAD)); return Math.sign(dx) * a; }
const curve = v => Math.sign(v) * Math.abs(v) ** 1.6 * 72;

function input() {
  const has = (...k) => k.some(x => keys.has(x));
  const l = has('ArrowLeft', 'KeyA'), r = has('ArrowRight', 'KeyD');
  const out = { aim: null, turn: (r ? 1 : 0) - (l ? 1 : 0), tuck: thumb.tuck || mouseTuck || has('KeyF', 'ShiftLeft', 'ShiftRight', 'ArrowDown', 'KeyS'), jump, quick: FEEL[feel] };
  jump = false;
  if (has('ArrowDown', 'KeyS')) out.aim = 0;
  else if (document.body.classList.contains('touch') && !out.turn) { const v = thumb.on ? lean(thumb.x - thumb.ox, REACH) : 0; out.aim = curve(v); out.turn = Math.abs(v) > .4 ? Math.sign(v) : 0; }
  else if (mouse && !out.turn) { const v = lean(mouse.x - view.px, Math.min(340, innerWidth * .32)); out.aim = curve(v); out.turn = Math.abs(v) > .4 ? Math.sign(v) : 0; }
  return out;
}

addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (mode && !paused && !game.over) {
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (/^(Arrow|Key[ADSW]$)/.test(e.code)) mouse = null;
    if (/^(Space|ArrowUp|KeyW)$/.test(e.code) && !e.repeat) jump = true;
    if (e.code === 'Escape' || e.code === 'KeyP') return pause();
    keys.add(e.code);
  } else if (e.code === 'Escape' && onClose) onClose();
});
addEventListener('keyup', e => keys.delete(e.code));
let holdT = 0;
function stick() { // a faint guide under the thumb
  const s = $('stick'); s.hidden = !thumb.on || !mode; if (s.hidden) return;
  const r = REACH / FEEL[feel]; s.style.setProperty('--r', r + 'px'); s.style.transform = `translate(${thumb.ox}px,${thumb.oy}px)`; s.classList.toggle('tuck', thumb.tuck);
  s.querySelector('i').style.transform = `translate(${Math.max(-r, Math.min(r, thumb.x - thumb.ox))}px,${thumb.y - thumb.oy}px)`;
}
$('c').addEventListener('pointerdown', e => {
  if (!mode) return;
  if (e.pointerType === 'mouse') { mouse = { x: e.clientX, y: e.clientY }; if (e.button === 0) jump = true; clearTimeout(holdT); if (e.button === 2) mouseTuck = true; else if (e.button === 0) holdT = setTimeout(() => mouseTuck = true, 180); }
  else { document.body.classList.add('touch'); if (!thumb.on) { touchId = e.pointerId; thumb.down(e.clientX, e.clientY, e.timeStamp); } else jump = true; stick(); }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { if (mode && Math.abs(e.movementX) + Math.abs(e.movementY) > 1) { mouse = { x: e.clientX, y: e.clientY }; document.body.classList.remove('touch'); } }
  else if (thumb.on && touchId === e.pointerId) { if (thumb.move(e.clientX, e.clientY, e.timeStamp, REACH / FEEL[feel] + 10)) jump = true; stick(); }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => {
  if (e.pointerType === 'mouse') { clearTimeout(holdT); mouseTuck = false; }
  if (thumb.on && touchId === e.pointerId) { if (thumb.up(e.timeStamp) && t === 'pointerup') jump = true; stick(); }
});
function letGo() { keys.clear(); clearTimeout(holdT); mouseTuck = false; thumb.up(0); jump = false; stick(); }
addEventListener('contextmenu', e => { if (mode) e.preventDefault(); });
addEventListener('resize', () => view.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('blur', letGo);

let tipT = 0;
function tip(text, secs = 2.6) { $('tip').textContent = text; $('tip').style.opacity = 1; tipT = secs; }

function start(m) {
  snd.start(); mode = m; game = new Game(m, undefined, level); view.reset(); paused = false; ended = 0; mouse = null; letGo();
  hide(); $('menu').hidden = true; $('hud').hidden = false; document.activeElement?.blur();
  const touch = document.body.classList.contains('touch');
  tip(m === 'gates' ? 'Ski between the flags' : m === 'superg' ? touch ? 'Flick up right at the lip, then pull down to glide' : 'Jump right at the lip, then hold tuck to glide' : m === 'park' ? 'Hit ramps, then hold left or right to spin' : touch ? 'Drag to steer. Flick up to jump. Pull down to tuck' : 'Arrows or mouse steer. Up or click jumps. Down or hold tucks', 4);
}
function menu() { mode = null; paused = false; game = new Game('demo', 9); view.reset(); hide(); $('hud').hidden = true; $('menu').hidden = false; snd.glide(0, 0); bests(); }
function bests() { for (const m in NAMES) $('b-' + m).textContent = S.fmt(m, scores[S.key(m, level)][0]?.value); document.querySelectorAll('#speeds [data-level]').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === level)); }

function sheet(html, close) { $('card').innerHTML = html; $('sheet').hidden = false; onClose = close || null; $('card').querySelector('.main')?.focus({ preventScroll: true }); }
function hide() { $('sheet').hidden = true; onClose = null; }
const on = (id, f) => $(id).addEventListener('click', f);

const feelRow = () => `<p id="feelL">Steering</p><div class="tabs three" role="group" aria-labelledby="feelL">${[['calm', 'Calm'], ['normal', 'Normal'], ['quick', 'Quick']].map(([k, n]) => `<button data-feel="${k}" aria-pressed="${k === feel}">${n}</button>`).join('')}</div>`;
function feelOn() { const all = document.querySelectorAll('[data-feel]'); all.forEach(b => b.addEventListener('click', () => { feel = b.dataset.feel; try { localStorage.setItem('fallline.feel', feel); } catch {} all.forEach(x => x.setAttribute('aria-pressed', x === b)); })); }

function pause() {
  if (!mode || paused || game.over) return;
  paused = true; letGo(); snd.glide(0, 0); const go = () => { paused = false; letGo(); hide(); };
  sheet('<h2>Paused</h2>' + feelRow() + '<div class="acts"><button class="main" id="go">Keep skiing</button><button class="alt" id="again">Restart</button><button class="alt" id="quit">Quit</button></div>', go);
  feelOn(); on('go', go); on('again', () => start(mode)); on('quit', menu);
}

function gameOver() {
  const m = mode, v = game.value, hit = game.gates.filter(g => g.state > 0).length;
  const title = { flattened: 'Groomed.', finish: 'Finished!', time: "Time's up" }[game.over];
  const note = m === 'run' ? (game.wave > 1 ? `You shook off the Groomer ${game.wave - 1 === 1 ? 'once' : game.wave - 1 + ' times'}.` : 'You are now part of a beautifully smooth slope.') : game.race ? `${hit} of ${game.gates.length} gates${game.penalty ? `, with ${game.penalty} s of penalties` : ', a clean run'}.${m === 'superg' ? ` Longest jump ${game.best} m. Jumps took ${game.bonus.toFixed(1)} s off.` : ''}` : 'Bigger spins pay much more than small ones.';
  const k = S.key(m, level), list = scores[k], ranks = v > 0 && (list.length < 10 || S.better(m, v, list.at(-1).value));
  sheet(`<h2>${title}</h2><p>${NAMES[m]}, ${SPEEDS[level]}. ${note}</p><div class="num">${S.fmt(m, v)}</div>${ranks ? '<form id="f"><input id="name" maxlength="16" autocomplete="nickname" aria-label="Your name" placeholder="Your name" required><button class="alt">Save</button></form><p id="err" role="alert"></p>' : ''}<div class="acts"><button class="main" id="again">Ski again</button><button class="alt" id="quit">Menu</button></div>`, menu);
  on('again', () => start(m)); on('quit', menu);
  if (!ranks) return;
  try { $('name').value = localStorage.getItem('fallline.name') || ''; } catch {}
  $('f').addEventListener('submit', async e => {
    e.preventDefault(); const name = $('name').value.trim(), b = e.target.querySelector('button'); if (!name) return;
    b.disabled = true; try { localStorage.setItem('fallline.name', name); } catch {}
    try { scores = await S.save(k, name, v); board(m, level, { key: k, name, value: v }); } catch (x) { b.disabled = false; $('err').textContent = x.message; }
  });
}

function board(m, l, me) {
  const k = S.key(m, l), list = scores[k];
  sheet(`<h2>Leaderboard</h2><p>${S.isShared() ? 'Everyone on this server.' : 'Scores saved in this browser only.'}</p><div class="tabs">${Object.keys(NAMES).map(n => `<button data-k="${n}" aria-pressed="${n === m}">${NAMES[n]}</button>`).join('')}</div><div class="tabs three">${Object.keys(SPEEDS).map(n => `<button data-l="${n}" aria-pressed="${n === l}">${SPEEDS[n]}</button>`).join('')}</div><ol id="list"></ol><div class="acts">${me ? '<button class="main" id="again">Ski again</button><button class="alt" id="quit">Menu</button>' : '<button class="main" id="quit">Done</button>'}</div>`, menu);
  const ol = $('list');
  list.forEach((s, i) => { const li = document.createElement('li'); for (const [t, x] of [['span', i + 1], ['b', s.name], ['span', S.fmt(m, s.value)]]) { const e = document.createElement(t); e.textContent = x; li.append(e); } if (me && me.key === k && s.name === me.name && s.value === me.value) li.className = 'me'; ol.append(li); });
  if (!list.length) { const p = document.createElement('p'); p.textContent = 'No scores yet. First one down sets the bar.'; ol.replaceWith(p); }
  document.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => board(b.dataset.k, l, me)));
  document.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => board(m, b.dataset.l, me)));
  on('quit', menu); if (me) on('again', () => start(mode));
}
function help() {
  const t = document.body.classList.contains('touch');
  sheet(`<h2>Controls</h2><dl>${(t ? [['Steer', 'Drag left or right anywhere on the snow'], ['Jump', 'Flick up, or tap. Clears rocks, stumps and saplings'], ['Tuck', 'Pull down and hold for speed. You can still steer. It uses the yellow bar'], ['Super G', 'Flick up right at the lip, then pull down to glide. Land straight'], ['Spin', 'In the air off a ramp, drag and hold to one side'], ['Refill', 'Cocoa, tricks and near misses']] : [['Steer', 'Left and Right, A and D, or move the mouse'], ['Jump', 'Up, Space or click. Clears rocks, stumps and saplings'], ['Tuck', 'Hold Down, Shift or the mouse button for speed. It uses the yellow bar'], ['Super G', 'Jump right at the lip, then hold tuck to glide. Land straight'], ['Spin', 'In the air off a ramp, hold left or right'], ['Refill', 'Cocoa, tricks and near misses'], ['Pause', 'P or Esc']]).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${feelRow()}<div class="acts"><button class="main" id="quit">Got it</button></div>`, menu);
  feelOn(); on('quit', menu);
}

const WHY = { landing: 'Bad landing!', rider: 'Sorry!', rock: 'Rock!', stump: 'Stump!', pylon: 'Clang!' };
function events() {
  for (const e of game.events.splice(0)) {
    snd.play[e.type]?.();
    if (e.type === 'crash') { view.spray(e.x, e.y, 26, 140); view.shake = 7; view.say(WHY[e.why] || 'Tree!', e.x, e.y); }
    if (e.type === 'trick') view.say(`${e.turns ? e.turns * 360 + '!' : 'Air'} +${e.got}`, e.x, e.y, '#c42f0e');
    if (e.type === 'ramp' && e.pop) view.say('Perfect!', e.x, e.y, '#137a50');
    if (e.type === 'flight') { view.spray(e.x, e.y, 22, 130); view.shake = 4; view.say(`${e.m} m  -${e.off.toFixed(1)} s`, e.x, e.y, '#137a50'); }
    if (e.type === 'land') view.spray(e.x, e.y, 5, 50);
    if (e.type === 'close') view.say('Close!', e.x, e.y);
    if (e.type === 'cocoa') view.say('Cocoa!', e.x, e.y, '#c42f0e');
    if (e.type === 'miss') view.say('+5 s', e.x, e.y, '#c42f0e');
    if (e.type === 'gate') view.say('Clean', e.x, e.y, '#137a50');
    if (e.type === 'crunch') view.spray(e.x, e.y, 8, 120);
    if (e.type === 'cat') tip(e.wave === 1 ? 'The Groomer is on shift. Tuck!' : "It's back, and it's faster", 3.2);
    if (e.type === 'escaped') tip('You lost it. For now.', 3);
    if (e.type === 'over') { view.shake = game.over === 'flattened' ? 12 : 0; ended = .9; }
  }
}

function hud() {
  const g = game;
  $('big').textContent = mode === 'run' ? g.metres.toLocaleString() + ' m' : g.race ? Math.max(0, g.clock + g.penalty - g.bonus).toFixed(1) + ' s' : g.points.toLocaleString() + ' pts';
  $('sub').textContent = mode === 'run' ? (g.cat && !g.cat.leaving ? `Groomer ${Math.max(0, Math.round((g.p.y - g.cat.y - 36) / 10))} m behind` : Math.round(g.p.v * .36 * g.level.pace) + ' km/h') : mode === 'superg' && g.p.big ? `Flying: ${g.flown} m` : g.race ? `Gate ${Math.min(g.gates.length, g.gates.filter(x => x.state).length + 1)} of ${g.gates.length}` : Math.ceil(Math.max(0, PARK_TIME - g.clock)) + ' s left';
  $('energy').style.transform = `scaleX(${g.p.energy})`;
}

let last = 0, acc = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (!paused) {
    if (!(calm && !mode)) {
      acc += dt * game.level.pace;
      const i = mode ? input() : { aim: 0, turn: 0 };
      if (acc < STEP && i.jump) jump = true;
      while (acc >= STEP) { game.step(i); i.jump = false; acc -= STEP; }
    }
    view.update(game, dt); events();
    if (mode) { hud(); snd.glide(game.over || game.p.z || game.p.down ? 0 : game.p.v * game.level.pace, Math.abs(game.p.h) > 32 ? 1 : 0); }
    if (tipT > 0 && (tipT -= dt) <= 0) $('tip').style.opacity = 0;
    if (ended > 0 && (ended -= dt) <= 0) gameOver();
  }
  view.draw(game, calm); requestAnimationFrame(frame);
}

document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => start(b.dataset.mode)));
on('toScores', async () => { scores = await S.load(); board('run', level); }); on('toHelp', help); on('pause', pause);
const showSound = v => { $('sndw').style.display = v ? '' : 'none'; $('snd').setAttribute('aria-label', v ? 'Sound on' : 'Sound off'); };
on('snd', () => { showSound(snd.toggle()); $('snd').blur(); }); showSound(snd.soundOn());
document.querySelectorAll('#speeds [data-level]').forEach(b => b.addEventListener('click', () => { level = b.dataset.level; try { localStorage.setItem('fallline.level', level); } catch {} bests(); }));
bests();
S.load().then(s => { scores = s; bests(); });
if (location.hash === '#debug') window.fl = { get game() { return game; }, view, thumb };
requestAnimationFrame(frame);
