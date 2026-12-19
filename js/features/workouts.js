// Detail for one calendar session: time of day, effort, workout steps, notes and zones.
// All made up from the session's sport, kind and size, so it is sample data like the rest.
// Needs data.js first. Later the steps and zones come from the plan the athlete builds, or from COROS.
(function () {
  const WO = window.WO, { MI, YD, fmtMi, fmtDur, fmtDist, distUnit, paceOf } = WO;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const mi = km => +(km * MI).toFixed(1);

  // Intensity scale, shown as a legend under the calendar. RPE is "rate of perceived effort", 1 to 10.
  const LEVELS = [
    { name: 'Recovery',  rpe: '1–2' },
    { name: 'Easy',      rpe: '3–4' },
    { name: 'Moderate',  rpe: '5–6' },
    { name: 'Threshold', rpe: '7–8' },
    { name: 'VO₂max',    rpe: '9' },
    { name: 'Test',      rpe: '9–10' },
  ];
  const levelOfRpe = r => LEVELS[r <= 2 ? 0 : r <= 4 ? 1 : r <= 6 ? 2 : r <= 8 ? 3 : 4];
  // Finished activities only have a name, so the level is a guess from the name.
  function levelOfName(name) {
    const n = name.toLowerCase();
    if (/recovery/.test(n)) return LEVELS[0];
    if (/interval|track|fartlek|repeats/.test(n)) return LEVELS[4];
    if (/tempo|threshold|hill/.test(n)) return LEVELS[3];
    if (/group|long|valley|coast/.test(n)) return LEVELS[2];
    return LEVELS[1];
  }

  const RPE = { Intervals: 9, Tempo: 7, Easy: 3, Long: 4, Endurance: 4, Custom: 3 };
  const NOTES = {
    Intervals: 'Hard reps are fast but controlled, not all-out. Keep the jogs truly easy.',
    Tempo: 'Comfortably hard and steady. If you drift above the range, ease off.',
    Easy: 'Conversational effort. If it feels hard, slow down.',
    Long: 'Start slow and stay relaxed. The aim is time on your feet or the bike, not speed.',
    Endurance: 'Smooth and relaxed. Keep your stroke count even.',
    Custom: 'Added by you.',
  };
  const ZONES = {
    run: [['Easy', '9:00–9:30 /mi'], ['Recovery', '9:15–9:45 /mi'], ['Tempo', '7:10–7:25 /mi'], ['Half marathon pace (1:30:41 PB)', 'about 6:55 /mi']],
    bike: [['Zone 2', '140–175 W'], ['Tempo', '190–210 W'], ['Threshold', '215–235 W']],
    swim: [['Easy', '2:00–2:10 /100 yd'], ['Steady', '1:50–1:55 /100 yd'], ['Threshold', '1:40–1:45 /100 yd']],
  };

  // Sample threshold power the bike watts below are based on. Zwift workouts use % of FTP, so the file scales to the rider's real FTP.
  const FTP = 235;
  // Minutes for a bike tempo session, used for both the written steps and the Zwift file.
  const tempoParts = min => ({ warm: 15, reps: clamp(Math.floor((min - 25) / 17), 2, 5), work: 12, rest: 5, cool: 10 });

  function stepsOf(it) {
    const total = mi(it.km), k = it.kind;
    if (it.sport === 'run') {
      if (k === 'Intervals') {
        const wu = total >= 5 ? 1.5 : 1, reps = clamp(Math.round((total - wu - 1) / 0.75), 2, 8);
        return [`${wu} mi easy warm-up at 9:00–9:30 /mi`, `${reps} × 0.5 mi hard at 6:25–6:40 /mi, 0.25 mi easy jog between`, '1 mi easy cool-down'];
      }
      if (k === 'Tempo') return ['1.5 mi easy warm-up at 9:00–9:30 /mi', `${+(total - 2.5).toFixed(1)} mi tempo at 7:10–7:25 /mi`, '1 mi easy cool-down'];
      if (k === 'Long') return [`${total} mi at easy effort, 9:00–9:40 /mi`].concat(total >= 12 ? ['Last 2 mi steady at 8:10–8:30 /mi'] : []);
      return [`${total} mi easy at 9:00–9:30 /mi`].concat(k === 'Easy' ? ['4 × 20 s strides at the end'] : []);
    }
    if (it.sport === 'bike') {
      if (k === 'Tempo') { const p = tempoParts(it.min); return [`${p.warm} min easy spin in Zone 2`, `${p.reps} × ${p.work} min tempo at 190–210 W, ${p.rest} min easy between`, `${p.cool} min cool-down`]; }
      if (k === 'Long') return [`${total} mi steady in Zone 2 at 140–175 W`, 'Take in about 60 g of carbs per hour'];
      return [`${total} mi easy in Zone 2 at 140–175 W`];
    }
    const yd = Math.round(it.km * YD / 50) * 50;
    if (yd < 700) return [`${yd.toLocaleString('en-US')} yd easy, mix of free and drills`];
    return ['300 yd easy warm-up, mix of free and drills', `${Math.max(2, Math.round((yd - 500) / 200))} × 200 yd steady at 1:50–1:55 /100 yd, 20 s rest`, '200 yd easy cool-down'];
  }

  // One object per session, used by both the calendar card and the detail popup.
  function info(it) {
    const label = WO.SPORTS[it.sport] ? WO.SPORTS[it.sport].label : '';
    const dist = `${fmtDist(it)} ${distUnit(it.sport)}`;
    if (it.race) return { when: 'Race', level: null, rpe: null, steps: [], zones: [], note: 'Race day. Warm up well and start under control.', tiles: [['Distance', `${mi(it.km)} mi`], ['Goal time', fmtDur(it.min)]] };
    if (it.done) {
      const lv = levelOfName(it.title);
      const tiles = [['Distance', dist], ['Duration', fmtDur(it.min)], [it.sport === 'bike' ? 'Avg speed' : 'Avg pace', paceOf(it)]];
      if (it.hr) tiles.push(['Avg heart rate', `${it.hr} bpm`]);
      return { when: (it.start || '').slice(-2), level: lv, rpe: null, steps: [], zones: [], note: '', tiles };
    }
    const rpe = RPE[it.kind] || 3, lv = levelOfRpe(rpe), tod = it.sport === 'swim' ? 'PM' : 'AM';
    const steps = stepsOf(it);
    // "Structured" = a run or bike session with more than one written step: worth sending to a watch or Zwift.
    // Single-block sessions only show the written steps.
    const bike = it.sport === 'bike', structuredRun = it.sport === 'run' && steps.length > 1;
    return {
      structured: structuredRun || (bike && steps.length > 1),
      // What the Zwift file is built from. A long ride is one steady Zone 2 block; its carb tip goes in the file's description.
      structure: !bike ? null : it.kind === 'Tempo' ? { kind: 'tempo', ...tempoParts(it.min) } : it.kind === 'Long' ? { kind: 'steady', min: it.min, tip: 'Take in about 60 g of carbs per hour.' } : null,
      when: it.kind === 'Long' ? `Long ${it.sport === 'bike' ? 'ride' : it.sport}` : tod, tod,
      level: lv, rpe, steps, zones: ZONES[it.sport] || [], note: NOTES[it.kind] || NOTES.Custom,
      tiles: [['Distance', dist], ['Duration', `About ${fmtDur(it.min)}`], ['Intensity', lv.name], ['Effort', `RPE ${rpe}`]],
      copy: `${it.title}\n` + steps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
    };
  }

  WO.sessionInfo = info;
  WO.FTP = FTP;
  WO.LEVELS = LEVELS;
})();
