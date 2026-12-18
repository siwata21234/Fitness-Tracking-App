// Workout data helpers. The activity list is empty until real COROS data (via the COROS MCP server) is loaded, in the same shape.
(function () {
  const pad = n => String(n).padStart(2, '0');
  const DAY = 864e5;

  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const weekStart = d => addDays(d, -((d.getDay() + 6) % 7)); // weeks start on Monday
  const daysBetween = (a, b) => Math.round((b - a) / DAY);

  const TODAY = new Date(2026, 11, 17);
  const DATA_START = new Date(2024, 11, 2); // first Monday we have data for
  const SPORTS = { bike: { label: 'Bike' }, run: { label: 'Run' }, swim: { label: 'Swim' } };
  const ORDER = ['bike', 'run', 'swim'];

  // ---------- activities ----------
  // Empty on purpose: the made-up sample activities were removed. Fill this from COROS later; each item looks like
  // { id, date: 'YYYY-MM-DD', sport: 'bike'|'run'|'swim', name, km, min, elev (m), hr (avg bpm), start: '6:30 AM' }
  const ACTIVITIES = [];
  ACTIVITIES.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id); // by date, so the data can be loaded in any order

  // ---------- helpers ----------
  const inRange = (a, b) => { const A = iso(a), B = iso(b); return ACTIVITIES.filter(x => x.date >= A && x.date <= B); };
  const blank = () => ({ km: 0, min: 0, count: 0, elev: 0 });
  function totals(list) {
    const t = Object.assign(blank(), { bySport: { bike: blank(), run: blank(), swim: blank() } });
    for (const a of list) for (const o of [t, t.bySport[a.sport]]) { o.km += a.km; o.min += a.min; o.count++; o.elev += a.elev; }
    return t;
  }

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const fmtShort = d => `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
  const fmtDay = d => `${WEEKDAYS[(d.getDay() + 6) % 7].slice(0, 3)}, ${fmtShort(d)}`;
  // Data is stored in km and metres (that is how COROS sends it). Everything on screen is imperial:
  // miles, mph and pace per mile; feet for climbing; yards for swimming.
  const MI = 0.621371, FT = 3.28084, YD = 1093.613;
  const fmtKm = k => k.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); // only the old design-*.html pages still use this
  const fmtMi = km => (km * MI).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmtFt = m => Math.round(m * FT).toLocaleString('en-US');
  const distUnit = sport => sport === 'swim' ? 'yd' : 'mi';
  const fmtDist = a => a.sport === 'swim' ? Math.round(a.km * YD).toLocaleString('en-US') : fmtMi(a.km);
  const fmtDistU = (km, sport) => fmtDist({ km, sport }) + ' ' + distUnit(sport);
  const fmtDur = m => { m = Math.round(m); const h = Math.floor(m / 60); return h ? `${h}h ${pad(m % 60)}m` : `${m}m`; };
  const fmtMS = minFloat => { const s = Math.round(minFloat * 60); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  function paceOf(a) {
    if (a.sport === 'bike') return `${(a.km * MI / (a.min / 60)).toFixed(1)} mph`;
    if (a.sport === 'run') return `${fmtMS(a.min / (a.km * MI))} /mi`;
    return `${fmtMS(a.min / (a.km * YD / 100))} /100 yd`;
  }

  // A list of time slots (days, weeks or months) with each slot's activities and totals.
  function buckets(unit, start, count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      let s, e, short, long;
      if (unit === 'day') {
        s = addDays(start, i); e = s;
        short = count <= 7 ? WEEKDAYS[(s.getDay() + 6) % 7].slice(0, 3) : String(s.getDate());
        long = fmtDay(s);
      } else if (unit === 'week') {
        s = addDays(start, i * 7); e = addDays(s, 6);
        short = fmtShort(s); long = `Week of ${fmtShort(s)}`;
      } else {
        s = new Date(start.getFullYear(), start.getMonth() + i, 1); e = new Date(s.getFullYear(), s.getMonth() + 1, 0);
        short = MONTHS[s.getMonth()].slice(0, 3); long = `${MONTHS[s.getMonth()]} ${s.getFullYear()}`;
      }
      const list = inRange(s, e), t = totals(list);
      out.push({ start: s, end: e, short, long, list, t, bySport: t.bySport, future: s > TODAY, partial: unit !== 'day' && s <= TODAY && e > TODAY });
    }
    return out;
  }

  // A week, month or year, plus the matching earlier span to compare against.
  function period(kind, anchor) {
    let s, e, unit, count, ps, pe;
    if (kind === 'week') { s = weekStart(anchor); e = addDays(s, 6); unit = 'day'; count = 7; }
    else if (kind === 'month') { s = new Date(anchor.getFullYear(), anchor.getMonth(), 1); e = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0); unit = 'day'; count = e.getDate(); }
    else { s = new Date(anchor.getFullYear(), 0, 1); e = new Date(anchor.getFullYear(), 11, 31); unit = 'month'; count = 12; }
    // In an unfinished period, compare with the same number of days last time.
    const elapsed = daysBetween(s, TODAY < e ? TODAY : e);
    if (kind === 'week') { ps = addDays(s, -7); pe = addDays(ps, 6); }
    else if (kind === 'month') { ps = new Date(s.getFullYear(), s.getMonth() - 1, 1); pe = new Date(ps.getFullYear(), ps.getMonth() + 1, 0); }
    else { ps = new Date(s.getFullYear() - 1, 0, 1); pe = new Date(ps.getFullYear(), 11, 31); }
    const cap = addDays(ps, elapsed);
    return { kind, start: s, end: e, unit, count, prevStart: ps, prevEnd: cap < pe ? cap : pe, isCurrent: TODAY >= s && TODAY <= e, buckets: buckets(unit, s, count) };
  }
  function shift(kind, anchor, dir) {
    if (kind === 'week') return addDays(anchor, 7 * dir);
    if (kind === 'month') return new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1);
    return new Date(anchor.getFullYear() + dir, 0, 1);
  }
  function rangeLabel(p) {
    if (p.kind === 'week') return `${fmtShort(p.start)} - ${fmtShort(p.end)}, ${p.end.getFullYear()}`;
    if (p.kind === 'month') return `${MONTHS[p.start.getMonth()]} ${p.start.getFullYear()}`;
    return String(p.start.getFullYear());
  }

  window.WO = { ACTIVITIES, SPORTS, ORDER, TODAY, DATA_START, DAY, MONTHS, WEEKDAYS, iso, parse, addDays, weekStart, daysBetween, inRange, totals, buckets, period, shift, rangeLabel, fmtShort, fmtDay, MI, FT, YD, fmtKm, fmtMi, fmtFt, distUnit, fmtDist, fmtDistU, fmtDur, fmtMS, paceOf };
})();
