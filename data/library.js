// Workout library: ready-made sessions the athlete can add to the plan. Sample data, like the rest.
// Each entry is written in the units shown on screen (miles, or yards for a swim); WO.LIBRARY converts to km (the stored unit).
// `kind` picks the written steps in workouts.js (Easy, Tempo, Intervals, Long, Endurance); `focus` is a short label for what the session trains.
// Needs data.js, plan.js and workouts.js first.
(function () {
  const WO = window.WO;
  const RAW = [
    { sport: 'run',  title: 'Easy run',       kind: 'Easy',      mi: 4,    focus: 'Aerobic base' },
    { sport: 'run',  title: 'Easy run',       kind: 'Easy',      mi: 6,    focus: 'Aerobic base' },
    { sport: 'run',  title: 'Tempo run',      kind: 'Tempo',     mi: 6,    focus: 'Threshold' },
    { sport: 'run',  title: 'Intervals',      kind: 'Intervals', mi: 5,    focus: 'Speed' },
    { sport: 'run',  title: 'Intervals',      kind: 'Intervals', mi: 8,    focus: 'Speed' },
    { sport: 'run',  title: 'Long run',       kind: 'Long',      mi: 10,   focus: 'Endurance' },
    { sport: 'run',  title: 'Long run',       kind: 'Long',      mi: 14,   focus: 'Endurance' },
    { sport: 'bike', title: 'Easy ride',      kind: 'Easy',      mi: 20,   focus: 'Aerobic base' },
    { sport: 'bike', title: 'Tempo ride',     kind: 'Tempo',     mi: 22,   focus: 'Threshold' },
    { sport: 'bike', title: 'Tempo ride',     kind: 'Tempo',     mi: 32,   focus: 'Threshold' },
    { sport: 'bike', title: 'Long ride',      kind: 'Long',      mi: 50,   focus: 'Endurance' },
    { sport: 'bike', title: 'Long ride',      kind: 'Long',      mi: 70,   focus: 'Endurance' },
    { sport: 'swim', title: 'Easy swim',      kind: 'Easy',      yd: 600,  focus: 'Technique' },
    { sport: 'swim', title: 'Endurance swim', kind: 'Endurance', yd: 1500, focus: 'Endurance' },
    { sport: 'swim', title: 'Endurance swim', kind: 'Endurance', yd: 2500, focus: 'Endurance' },
  ];
  WO.LIBRARY = RAW.map((w, i) => {
    const km = w.mi ? w.mi / WO.MI : w.yd / WO.YD;
    return { id: 'lib' + i, sport: w.sport, title: w.title, kind: w.kind, focus: w.focus, km, min: WO.minutesFor(w.sport, km) };
  });
})();
