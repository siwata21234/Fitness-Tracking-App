// The Zwift workouts folder chosen in Settings, and saving a .zwo into it.
// A web page cannot write to a folder, so saving goes through the local server (serve.js).
// Outside it (the Claude artifact, a phone) the server is not there: available() is false and callers fall back to a normal download.
(function () {
  const WO = window.WO, KEY = 'fitness-tracker-zwift-folder';
  let memory = '', up = null;
  const get = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return memory; } };
  const set = p => { p = p.trim().replace(/^"|"$/g, ''); memory = p; try { p ? localStorage.setItem(KEY, p) : localStorage.removeItem(KEY); } catch (e) { /* storage blocked: keep it for this visit only */ } };
  const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());

  // Is the local server answering? Cached, so the page asks once.
  const local = ['127.0.0.1', 'localhost'].includes(location.hostname); // never ask anywhere else (the artifact)
  const available = () => up || (up = !local ? Promise.resolve(false) : fetch('/api/zwift/status').then(r => r.ok && r.json()).then(j => !!(j && j.ok)).catch(() => false));
  const clean = p => p.trim().replace(/^"|"$/g, '');
  const check = async folder => (await available()) ? post('/api/zwift/check', { folder: clean(folder) }).catch(() => ({ ok: false, error: 'Could not reach the local server.' })) : { ok: false, unavailable: true };
  const save = async (name, xml) => {
    const folder = get();
    if (!folder || !(await available())) return { ok: false, unavailable: true };
    return post('/api/zwift/save', { folder: clean(folder), name, xml }).catch(() => ({ ok: false, error: 'Could not reach the local server.' }));
  };

  WO.zwiftFolder = { get, set, available, check, save };
})();
