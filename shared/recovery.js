// Made-up recovery and training-load data for the dark app. Needs data.js first.
// Training load is worked out from the activities, so it always agrees with them.
(function () {
  const WO = window.WO;
  let seed = 7731;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

  // Rough stress score: longer and harder sessions count for more.
  const stress = a => a.min * Math.max(0.3, (a.hr - 90) / 50);
  const days = [];
  for (let d = new Date(WO.DATA_START); d <= WO.TODAY; d = WO.addDays(d, 1)) days.push(new Date(d));
  const byDay = {};
  WO.ACTIVITIES.forEach(a => { byDay[a.date] = (byDay[a.date] || 0) + stress(a); });

  // Fitness = 6-week average load, fatigue = about 10-day average load.
  let ctl = 0, atl = 0;
  const load = { dates: [], ctl: [], atl: [], daily: [] };
  days.forEach(d => {
    const l = byDay[WO.iso(d)] || 0;
    ctl += (l - ctl) / 42; atl += (l - atl) / 10;
    load.dates.push(d); load.ctl.push(ctl); load.atl.push(atl); load.daily.push(l);
  });

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const recovery = days.map((d, i) => {
    const form = load.ctl[i] - load.atl[i];
    return {
      date: WO.iso(d),
      readiness: Math.round(clamp(72 + form * 0.9 + (rnd() - 0.5) * 14, 28, 96)),
      sleep: +(clamp(7.1 + (rnd() - 0.5) * 2, 5.6, 8.6)).toFixed(1),
      hrv: Math.round(clamp(54 + form * 0.5 + (rnd() - 0.5) * 12, 34, 78)),
      rhr: Math.round(clamp(49 - form * 0.12 + (rnd() - 0.5) * 4, 44, 56)),
    };
  });

  WO.LOAD = load;
  WO.RECOVERY = recovery;
})();
