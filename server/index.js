// Serves the game and keeps the leaderboard. No dependencies.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const { PORT = 8080, DATA_DIR = './data', PASSWORD = '' } = process.env;
const FILE = path.join(DATA_DIR, 'scores.json');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
const LIMIT = {}, KEEP = 10; // each run has a board per speed; the plain name is Sporty
for (const [m, range] of Object.entries({ run: [1, 1e6], gates: [15, 3600], superg: [5, 3600], park: [1, 1e6] })) for (const s of ['', '-leisurely', '-hard']) LIMIT[m + s] = range;

fs.mkdirSync(DATA_DIR, { recursive: true });
if (process.getuid?.() === 0) { // hand the data folder over, then stop being root
  const uid = Number(process.env.PUID ?? 1000), gid = Number(process.env.PGID ?? 1000);
  if (uid !== 0) {
    for (const f of [DATA_DIR, FILE]) if (fs.existsSync(f)) fs.chownSync(f, uid, gid);
    process.setgroups([gid]); process.setgid(gid); process.setuid(uid);
  }
}

let scores = Object.fromEntries(Object.keys(LIMIT).map(k => [k, []]));
if (fs.existsSync(FILE)) scores = { ...scores, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; // a damaged file stops the start, so it is never overwritten
const files = new Map();
for (const f of fs.readdirSync(ROOT, { recursive: true })) { const p = path.join(ROOT, f); if (fs.statSync(p).isFile()) { const body = fs.readFileSync(p); files.set('/' + f.split(path.sep).join('/'), { body, type: TYPES[path.extname(f)] || 'application/octet-stream', tag: '"' + createHash('sha1').update(body).digest('hex').slice(0, 16) + '"' }); } }
files.set('/', files.get('/index.html'));

const sha = s => createHash('sha256').update(s).digest();
function allowed(req) {
  if (!PASSWORD) return true;
  const got = Buffer.from((req.headers.authorization || '').replace(/^Basic /i, ''), 'base64').toString();
  return timingSafeEqual(sha(got.slice(got.indexOf(':') + 1)), sha(PASSWORD));
}
const json = (res, code, v) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(v)); };
let recent = [];

function add(body) {
  const { mode, name, value } = body ?? {};
  if (!Object.hasOwn(LIMIT, mode)) return 'Unknown run.';
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 16) return 'Name must be 1 to 16 characters.';
  if (!Number.isFinite(value) || value < LIMIT[mode][0] || value > LIMIT[mode][1]) return 'That score is out of range.';
  const next = [...scores[mode], { name: name.trim(), value: Math.round(value * 100) / 100, at: Date.now() }].sort((a, b) => /^(gates|superg)/.test(mode) ? a.value - b.value : b.value - a.value).slice(0, KEEP);
  const all = { ...scores, [mode]: next };
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(all, null, 1)); fs.renameSync(FILE + '.tmp', FILE);
  scores = all;
}

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  res.setHeader('x-content-type-options', 'nosniff');
  if (url === '/healthz') return json(res, 200, { ok: true });
  if (!allowed(req)) { res.writeHead(401, { 'www-authenticate': 'Basic realm="Fall Line", charset="UTF-8"' }); return res.end('Password needed'); }
  if (url === '/api/scores') {
    if (req.method === 'GET') return json(res, 200, scores);
    if (req.method !== 'POST') return json(res, 405, { error: 'Use GET or POST.' });
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Send JSON.' });
    const now = Date.now(); recent = recent.filter(t => now - t < 60000);
    if (recent.length >= 30) return json(res, 429, { error: 'Too many scores at once. Wait a minute.' });
    recent.push(now);
    let text = '';
    req.setEncoding('utf8');
    req.on('data', d => { text += d; if (text.length > 1000) { json(res, 413, { error: 'Too large.' }); req.destroy(); } });
    req.on('end', () => {
      if (res.writableEnded) return;
      let body; try { body = JSON.parse(text); } catch { return json(res, 400, { error: 'Not valid JSON.' }); }
      try { const bad = add(body); bad ? json(res, 400, { error: bad }) : json(res, 200, scores); }
      catch (e) { console.error('Could not save scores:', e.message); json(res, 500, { error: 'Could not save. Check the data folder.' }); }
    });
    return;
  }
  const f = files.get(url);
  if (!f || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(404); return res.end('Not found'); }
  const head = { 'content-type': f.type, 'cache-control': 'no-cache', etag: f.tag };
  if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, head); return res.end(); }
  res.writeHead(200, head); res.end(req.method === 'HEAD' ? undefined : f.body);
});
server.listen(PORT, () => console.log(`Fall Line is on port ${server.address().port}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => process.exit(0)); server.closeAllConnections(); });
