// Tiny local web server so the pages load their shared files. Run: node tools/serve.js (or npm start)
// Sample data: if data/sample/<file> exists it is served in place of data/<file>, so locally you see sample activities while the
// committed data files stay empty. Set NO_SAMPLE=1 to see exactly what the artifact and GitHub copy show.
// It also saves Zwift workout files into the folder chosen in Settings (/api/zwift/...), because a web page cannot write to a folder itself.
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +process.env.PORT || 8765, ROOT = path.join(__dirname, '..'), SAMPLE = !process.env.NO_SAMPLE;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };

// The save endpoint writes files on this computer, so it is strict: only requests from this server's own pages
// (no other website can call it), only .zwo files, only into an existing folder, and never larger than 200 KB.
const hosts = [`127.0.0.1:${PORT}`, `localhost:${PORT}`];
const fromOurPage = req => hosts.includes(req.headers.host) && hosts.some(h => req.headers.origin === 'http://' + h) && /^application\/json/.test(req.headers['content-type'] || '');
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
const isDir = p => { try { return path.isAbsolute(p) && fs.statSync(p).isDirectory(); } catch (e) { return false; } };

function api(req, res) {
  if (req.method === 'GET' && req.url === '/api/zwift/status') return send(res, 200, { ok: true });
  if (req.method !== 'POST' || !fromOurPage(req)) return send(res, 403, { ok: false, error: 'Not allowed.' });
  let body = '';
  req.on('data', c => { body += c; if (body.length > 250 * 1024) req.destroy(); });
  req.on('end', () => {
    let d; try { d = JSON.parse(body); } catch (e) { return send(res, 400, { ok: false, error: 'Bad request.' }); }
    const folder = typeof d.folder === 'string' ? d.folder.trim().replace(/^"|"$/g, '') : '';
    if (!isDir(folder)) return send(res, 200, { ok: false, error: 'That folder does not exist. Check the path.' });
    if (req.url === '/api/zwift/check') return send(res, 200, { ok: true, looksLikeZwift: /zwift[\\/]+workouts/i.test(folder) });
    if (req.url !== '/api/zwift/save') return send(res, 404, { ok: false, error: 'Not found.' });
    if (typeof d.name !== 'string' || !/^[A-Za-z0-9._-]{1,120}\.zwo$/.test(d.name)) return send(res, 400, { ok: false, error: 'Bad file name.' });
    if (typeof d.xml !== 'string' || d.xml.length > 200 * 1024 || !d.xml.startsWith('<?xml') || !d.xml.includes('<workout_file>')) return send(res, 400, { ok: false, error: 'Not a Zwift workout.' });
    fs.writeFile(path.join(folder, d.name), d.xml, 'utf8', err => err ? send(res, 200, { ok: false, error: 'Could not write to that folder.' }) : send(res, 200, { ok: true, file: path.join(folder, d.name) }));
  });
}

http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) return api(req, res);
  const url = decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html');
  let file = path.join(ROOT, url);
  if (!file.startsWith(ROOT) || /^\/\./.test(url)) { res.writeHead(403); return res.end(); }
  const sample = path.join(ROOT, 'data', 'sample', path.basename(url));
  if (SAMPLE && path.dirname(file) === path.join(ROOT, 'data') && fs.existsSync(sample)) file = sample;
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, '127.0.0.1', () => console.log('http://127.0.0.1:' + PORT + (SAMPLE ? ' (sample data from data/sample if present)' : ' (NO_SAMPLE: committed data only)')));
