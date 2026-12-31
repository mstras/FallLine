// Scores come from the server when there is one. Opened without it, they stay in this browser.
const KEY = 'fallline.scores';
let shared = false;
const local = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const better = (mode, a, b) => mode === 'gates' ? a < b : a > b;
export const isShared = () => shared;
export const fmt = (mode, v) => v == null ? '' : mode === 'gates' ? v.toFixed(2) + ' s' : mode === 'run' ? v.toLocaleString() + ' m' : v.toLocaleString() + ' pts';

export async function load() {
  try {
    const r = await fetch('api/scores'), j = await r.json();
    if (r.ok && j && Array.isArray(j.run)) { shared = true; return j; }
  } catch { /* no server */ }
  shared = false;
  return { run: [], gates: [], park: [], ...local() };
}
export async function save(mode, name, value) {
  if (shared) {
    const r = await fetch('api/scores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode, name, value }) });
    if (!r.ok) throw new Error('The server did not save that score. Try again.');
    return r.json();
  }
  const all = { run: [], gates: [], park: [], ...local() };
  all[mode] = [...all[mode], { name, value, at: Date.now() }].sort((a, b) => better(mode, a.value, b.value) ? -1 : 1).slice(0, 10);
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { throw new Error('This browser is blocking storage, so the score was not kept.'); }
  return all;
}
