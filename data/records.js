// Personal bests. Only real ones the athlete has confirmed live here (marathon and half marathon).
// Add more as they are confirmed. Later this can be built from COROS activities and race results.
//
// Two groups, shown as two tabs on the Records page:
//   group 'race'  -> every race result, grouped by distance (list them all in `results`; fastest is the PB).
//   group 'sport' -> best from ANY workout or race (furthest, fastest at a distance, most climbing, power).
//
// Sport records: `history` lists every PB set there, oldest first, so the LAST entry is the current record.
// Race records: `results` lists every race at that distance (any order); `history` is worked out from it at the bottom of this file.
// kind 'time'     -> value is seconds; `km` is the distance (used for pace, and to order Race PBs longest first). Lower is better.
// kind 'distance' -> value is km (shown as miles, or yards for a swim). Higher is better.
// kind 'climb'    -> value is metres climbed in one activity (shown as feet). Higher is better.
// kind 'power'    -> value is average watts over the label's duration. Higher is better.
// sport is 'run', 'bike', 'swim' or 'tri' (triathlon, race group only).
// `section` (optional, sport group) is a sub-heading under the sport, e.g. 'Power'. It only shows if a sport uses more than one.
// Entry fields: date (YYYY-MM-DD, or just YYYY if the day is unknown), value, event (race or session name), type ('Race' or 'Training'),
//               place (optional), hr (optional, avg bpm), note (optional).
// A record with an empty history shows as an open slot; `raceName` links it to a race in WO.RACES.
(function () {
  // A date may be just a year ('2026'). For ordering, a year-only date counts as the end of that year.
  window.WO.dateKey = d => d.length === 4 ? d + '-12-31' : d;
  window.WO.RECORDS = [
    // ================= RACE PBs: every race result per distance =================
    // List ALL races at a distance in `results` (any order). The page ranks them fastest first, the fastest is the PB,
    // and the PB history is worked out from the dates, so there is nothing else to keep in step.
    // Real results from the athlete's running PB note. The note had only years and race names; the dates and places are the
    // published dates of those public races (not read from the athlete's own activities). Add pace/HR and notes once COROS/Strava is connected.
    { id: 'race-half', group: 'race', sport: 'run', label: 'Half marathon', kind: 'time', km: 21.1, results: [
      { date: '2024-01-14', value: 6341, event: "Rock 'N' Roll Arizona Half", type: 'Race', place: 'Tempe, AZ' },
      { date: '2026-06-07', value: 5676, event: 'Bank of America Chicago 13.1', type: 'Race', place: 'Chicago, IL' },
      { date: '2026-09-12', value: 5441, event: 'Hidden Gem Half', type: 'Race', place: 'Flossmoor, IL' },
    ] },
    { id: 'race-marathon', group: 'race', sport: 'run', label: 'Marathon', kind: 'time', km: 42.2, raceName: 'Chicago Marathon', results: [
      { date: '2024-12-15', value: 13624, event: 'Tucson Marathon', type: 'Race', place: 'Tucson, AZ' },
      { date: '2025-11-23', value: 13041, event: 'Philadelphia Marathon', type: 'Race', place: 'Philadelphia, PA' },
      { date: '2026-10-11', value: 11755, event: 'Chicago Marathon', type: 'Race', place: 'Chicago, IL' },
    ] },
  ];

  // Race records list every result. Work out the PB history (each result that beat all earlier ones) from the dates.
  window.WO.RECORDS.forEach(r => {
    if (!r.results) return;
    let best = null;
    const key = e => window.WO.dateKey(e.date);
    // Same-date results keep the order they are listed in (array sort is stable).
    r.history = [...r.results].sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0).filter(e => { const pb = best === null || e.value < best; if (pb) best = e.value; return pb; });
  });
})();
