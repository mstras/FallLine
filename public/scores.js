// Scores come from the server when there is one. Opened without it, they stay in this browser.
const KEY = 'fallline.scores';
let shared = false;
const local = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const isRace = m => /^(gates|superg)/.test(m);
const NONE = {};
// Sporty keeps the plain names, so scores from before there were speeds still count.
export const key = (mode, level) => level === 'sporty' ? mode : mode + '-' + level;
for (const m of ['run', 'gates', 'superg', 'park']) for (const l of ['sporty', 'leisurely', 'hard']) NONE[key(m, l)] = [];
export const empty = () => ({ ...NONE });
export const better = (mode, a, b) => isRace(mode) ? a < b : a > b;
export const isShared = () => shared;
export const fmt = (mode, v) => v == null ? '' : isRace(mode) ? v.toFixed(2) + ' s' : mode.startsWith('run') ? v.toLocaleString() + ' m' : v.toLocaleString() + ' pts';

export async function load() {
  try {
    const r = await fetch('api/scores'), j = await r.json();
    if (r.ok && j && Array.isArray(j.run)) { shared = true; return { ...NONE, ...j }; }
  } catch { /* no server */ }
  shared = false;
  return { ...NONE, ...local() };
}
export async function save(mode, name, value) { // mode is a key() name
  if (shared) {
    const r = await fetch('api/scores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode, name, value }) });
    if (!r.ok) throw new Error('The server did not save that score. Try again.');
    return { ...NONE, ...await r.json() };
  }
  const all = { ...NONE, ...local() };
  all[mode] = [...all[mode], { name, value, at: Date.now() }].sort((a, b) => better(mode, a.value, b.value) ? -1 : 1).slice(0, 10);
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { throw new Error('This browser is blocking storage, so the score was not kept.'); }
  return all;
}
