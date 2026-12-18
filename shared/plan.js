// Plan data: the athlete's real race calendar. The made-up phases and daily planned sessions were removed;
// only races and workouts the user adds themselves appear on the calendar. Needs data.js first.
(function () {
  const WO = window.WO, { iso } = WO;

  const PHASES = []; // training phases (Base, Build, Taper...): none until a real plan exists
  // The athlete's real 2027 race calendar, in date order. `min` is a rough target time, not from the user.
  const RACES = [
    { date: '2027-03-21', name: 'Shamrock Shuffle', kind: 'Run', km: 8, min: 38 },
    { date: '2027-06-06', name: 'BofA Chicago 13.1', kind: 'Run', km: 21.1, min: 109 },
    { date: '2027-06-27', name: 'Ironman 70.3 Coeur d’Alene', kind: 'Triathlon', km: 113.1, min: 330 },
    { date: '2027-09-11', name: 'Hidden Gem Half', kind: 'Run', km: 21.1, min: 109 },
    { date: '2027-10-10', name: 'Chicago Marathon', kind: 'Run', km: 42.2, min: 228 },
  ];

  const MINUTES = { bike: km => km / 27 * 60, run: km => km * 5.5, swim: km => km * 20 }; // rough duration for a workout the user adds by hand

  const phaseAt = d => PHASES.find(p => d >= p.start && d <= p.end);
  const planned = [];
  let nextId = 1000;
  // Only the races are planned entries now.
  for (const race of RACES) planned.push({ id: nextId++, date: race.date, race: true, title: race.name, kind: race.kind + ' race', km: race.km, min: race.min });

  const plannedIn = (a, b) => { const A = iso(a), B = iso(b); return planned.filter(x => x.date >= A && x.date <= B); };
  const minutesFor = (sport, km) => Math.round(MINUTES[sport](km));

  // Workouts the user adds themselves (the + button, or the Workout library) are kept in the browser's localStorage,
  // so they are still there on the next page. The races above are rebuilt every time. If storage is blocked, they last until the page closes.
  const STORE = 'fitness-tracker-own-workouts';
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(planned.filter(x => x.custom).map(({ id, ...rest }) => rest))); } catch (e) { /* storage blocked: keep going without it */ } };
  try { (JSON.parse(localStorage.getItem(STORE)) || []).forEach(x => planned.push({ ...x, id: nextId++ })); } catch (e) { /* nothing saved yet */ }

  // kind picks the written steps (see workouts.js); a workout typed in by hand has kind 'Custom' and a single step.
  const addPlanned = (date, sport, title, km, kind) => { const x = { id: nextId++, date, sport, title, kind: kind || 'Custom', km, min: minutesFor(sport, km), custom: true }; planned.push(x); save(); return x; };
  const removePlanned = id => { const i = planned.findIndex(x => x.id === id); if (i >= 0) { planned.splice(i, 1); save(); } };
  const movePlanned = (id, date) => { const p = planned.find(x => x.id === id); if (p) { p.date = date; save(); } }; // drag and drop on the calendar
  const markPlanned = (id, done) => { const p = planned.find(x => x.id === id); if (p) { p.marked = done; save(); } }; // "Mark done" in the popup

  Object.assign(WO, { PHASES, RACES, PLANNED: planned, phaseAt, plannedIn, minutesFor, addPlanned, removePlanned, markPlanned, movePlanned });
})();
