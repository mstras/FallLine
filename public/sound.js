let ac, wind, on = true;
try { on = localStorage.getItem('fallline.sound') !== 'off'; } catch {}
export const soundOn = () => on;
export function toggle() { on = !on; try { localStorage.setItem('fallline.sound', on ? 'on' : 'off'); } catch {} if (on) start(); else if (wind) wind.gain.value = 0; return on; }
export function start() {
  if (!on) return;
  try {
    if (!ac) {
      ac = new AudioContext();
      const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); wind = ac.createGain();
      f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .6; s.buffer = b; s.loop = true; wind.gain.value = 0; wind.f = f;
      s.connect(f).connect(wind).connect(ac.destination); s.start();
    }
    ac.resume();
  } catch {}
}
export function glide(v, carve) { if (!ac || !wind) return; wind.gain.setTargetAtTime(on ? v / 440 * .05 + carve * .05 : 0, ac.currentTime, .06); wind.f.frequency.setTargetAtTime(500 + v * 1.6 + carve * 900, ac.currentTime, .06); }
function tone(a, b, len, type = 'triangle', vol = .12, wait = 0) {
  if (!ac || !on) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
export const play = {
  hop: () => tone(260, 420, .12), ramp: () => tone(200, 760, .3), land: () => tone(140, 80, .08), close: () => tone(900, 1200, .06, 'sine', .07),
  trick: () => [523, 659, 784].forEach((f, i) => tone(f, f, .14, 'triangle', .1, i * .07)), cocoa: () => [659, 880].forEach((f, i) => tone(f, f, .12, 'sine', .12, i * .08)),
  flight: () => { tone(120, 60, .15, 'sawtooth', .08); [523, 784].forEach((f, i) => tone(f, f, .14, 'triangle', .1, i * .08)); },
  crash: () => tone(180, 40, .4, 'sawtooth', .14), gate: () => tone(880, 880, .08, 'sine', .1), miss: () => tone(200, 150, .25, 'square', .06),
  cat: () => [0, .35, .7].forEach(w => tone(330, 325, .28, 'square', .08, w)), crunch: () => tone(110, 50, .12, 'sawtooth', .07),
  escaped: () => [392, 523, 659, 784].forEach((f, i) => tone(f, f, .16, 'triangle', .1, i * .09)), over: () => tone(300, 70, .7, 'sawtooth', .1),
};
