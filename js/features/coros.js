// "Send to COROS" for planned runs. Only works inside the Claude artifact, where the page can use
// the viewer's COROS connector (declared as capabilities mcp + sample). Anywhere else it stays hidden.
// Needs data.js first (WO.parse, WO.daysBetween, WO.addDays); WO.esc and WO.fmtShort are read at click time.
(function () {
  const WO = window.WO;
  const SERVER = 'COROS';            // the connector's display name in claude.ai; must match the declared manifest
  const READ = 'queryTrainingSchedule', CREATE = 'createScheduledWorkout';
  const MAX_DAYS = 90;               // COROS only accepts dates from today through today + 90 days
  const SENT_KEY = 'fitness-tracker-coros-sent';

  let mcp = null, sample = null;
  const state = {};                  // per planned session: { phase, spec, course, existing, msg }

  // ---------- what to send ----------
  // Plain steps per kind of run. No pace or heart-rate numbers on purpose: the targets would be made up,
  // and they would land on a real watch. Effort words only; the athlete can add targets in the COROS app.
  // Steps are sent in meters (what COROS expects) but shown in miles. 800 m shows as 0.5 mi, 400 m as 0.25 mi.
  const miles = m => +(m / 1609.344).toFixed(2) + ' mi';
  function buildSpec(item) {
    const km = item.km, step = (type, label, meters, effort) => ({ type, label, meters: Math.round(meters), effort });
    let steps;
    if (item.kind === 'Intervals') {
      // Each rep is 800 m hard + 400 m jog, so the total lands close to the planned distance.
      const wu = km >= 8 ? 1500 : 1000, reps = Math.max(2, Math.min(8, Math.floor((km * 1000 - 2 * wu) / 1200)));
      steps = [step('warmup', 'Warm-up', wu, 'easy'), { repeat: reps, steps: [step('work', 'Hard', 800, 'hard'), step('recovery', 'Jog', 400, 'easy')] }, step('cooldown', 'Cool-down', wu, 'easy')];
    } else if (item.kind === 'Easy') {
      // The 4 strides shown in the popup: about 100 m fast, 100 m easy back.
      steps = [step('steady', 'Easy run', km * 1000 - 800, 'easy'), { repeat: 4, steps: [step('work', 'Stride', 100, 'hard'), step('recovery', 'Jog', 100, 'easy')] }];
    } else if (item.kind === 'Long' && km * WO.MI >= 12) {
      steps = [step('steady', 'Long run', km * 1000 - 3219, 'easy'), step('steady', 'Steady finish, last 2 mi', 3219, 'moderate')]; // matches the written steps
    } else {
      steps = [step('steady', item.kind === 'Long' ? 'Long run' : 'Easy run', km * 1000, 'easy')];
    }
    return { name: item.title, sport: 'run', date: item.date, totalKm: km, estimatedMin: item.min, steps };
  }
  const stepLine = s => s.repeat
    ? `${s.repeat} × ${s.steps.map(x => `${miles(x.meters)} ${x.effort === 'hard' ? 'hard' : 'easy jog'}`).join(', ')}`
    : `${s.label}, ${miles(s.meters)}, ${s.effort}`;

  // COROS has no schema we can read ahead of time, so Claude turns the plain spec into the exact `course`
  // object the tool describes. The user sees the steps and confirms before anything is sent.
  async function buildCourse(spec) {
    const tool = await mcp.describeTool(SERVER, CREATE);
    const prompt = `Build the "course" argument for the COROS MCP tool ${CREATE}.

Tool description:
${tool.description}

Input schema (JSON):
${JSON.stringify(tool.inputSchema)}

Workout to build (all distances in meters, effort is a plain word):
${JSON.stringify({ name: spec.name, sport: 'running', steps: spec.steps })}

Rules:
- Follow the schema and the tool description exactly. Use the running sport code the description gives.
- Do not invent pace, heart-rate or power targets. Leave intensity unset or free wherever the schema allows it, and use a distance target for each step.
- Reply with only the JSON object that is the value of "course".`;
    const course = await sample.json(prompt, { modelTier: 'default' });
    if (!course || typeof course !== 'object' || Array.isArray(course)) throw { code: 'bad_course' };
    return course;
  }

  // ---------- window and memory ----------
  const compact = iso => iso.replace(/-/g, '');
  const realToday = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const sentKey = it => `${it.date}|${it.title}|${it.km}`;
  const memory = {};
  const sent = () => { try { return JSON.parse(localStorage.getItem(SENT_KEY)) || {}; } catch (e) { return memory; } };
  const markSent = it => { const s = sent(); s[sentKey(it)] = realToday().toISOString().slice(0, 10); try { localStorage.setItem(SENT_KEY, JSON.stringify(s)); } catch (e) { Object.assign(memory, s); } };

  // ---------- messages for each failure ----------
  function explain(e) {
    switch (e && e.code) {
      case 'server_not_connected': case 'not_in_manifest': return 'COROS is not connected to Claude. Add it under Settings, then Connectors, and try again.';
      case 'needs_reauth': return 'The COROS sign-in has expired. Reconnect COROS in Claude settings, then try again.';
      case 'approval_required': return 'Claude needs your OK to send this. Allow it when asked and press the button again.';
      case 'not_granted': return 'Sending needs permission to use Claude. Allow it when asked and try again.';
      case 'rate_limited': return 'Too many requests. Wait a minute and try again.';
      case 'bad_course': return 'Claude could not build the workout. Try again.';
      case 'tool_error': return `COROS refused the workout: ${e.message || 'no reason given'}`;
      default: return 'Something went wrong talking to COROS. Nothing was confirmed, so check your COROS calendar before sending again.';
    }
  }

  // ---------- actions ----------
  async function prepare(item, rerender) {
    const st = state[item.id] = { phase: 'working', msg: 'Checking your COROS calendar…', rerender };
    rerender();
    try {
      const ymd = compact(item.date);
      // A read first: it asks for permission once, and shows what is already on that day.
      const res = await mcp.callTool(SERVER, READ, { startDate: ymd, endDate: ymd });
      st.existing = typeof res.payload === 'string' ? res.payload : JSON.stringify(res.payload, null, 1);
      st.msg = 'Building the workout…'; st.rerender();
      st.spec = buildSpec(item);
      st.course = await buildCourse(st.spec);
      st.phase = 'preview';
    } catch (e) { st.phase = 'error'; st.msg = explain(e); }
    st.rerender();
  }
  async function send(item) {
    const st = state[item.id]; st.phase = 'working'; st.msg = 'Sending to COROS…'; st.rerender();
    try {
      await mcp.callTool(SERVER, CREATE, { date: compact(item.date), course: st.course });
      markSent(item); st.phase = 'idle';
    } catch (e) { st.phase = 'error'; st.msg = explain(e); }
    st.rerender();
  }

  // ---------- the bit shown under a planned run in the session popup ----------
  const esc = s => WO.esc(s); // WO.esc comes from a script loaded after this one
  function panel(item) {
    if (item.done || item.race || item.sport !== 'run' || !item.date) return '';
    if (!WO.sessionInfo(item).structured) return ''; // a run with a single step has nothing to build on the watch
    // Placeholder until the COROS connector is set up (it is also what shows when this page runs outside Claude).
    if (!mcp || !sample) return `<div class="coros"><button class="btn" disabled>Send to COROS</button><div class="est" style="margin-top:8px">COROS is not connected yet, so this button is a placeholder. Once it is connected, it will send these steps to your watch.</div></div>`;
    if (sent()[sentKey(item)]) return `<div class="coros muted">Sent to COROS. To change or remove it, use the COROS app.</div>`;
    const days = WO.daysBetween(realToday(), WO.parse(item.date));
    if (days < 0) return '';
    if (days > MAX_DAYS) return `<div class="coros muted">COROS takes workouts up to ${MAX_DAYS} days ahead. You can send this from ${WO.fmtShort(WO.addDays(WO.parse(item.date), -MAX_DAYS))}.</div>`;
    const st = state[item.id] || { phase: 'idle' };
    const btn = (act, label, cls = '') => `<button class="btn ${cls}" data-coros="${act}" data-id="${item.id}">${label}</button>`;
    if (st.phase === 'working') return `<div class="coros muted" role="status">${esc(st.msg)}</div>`;
    if (st.phase === 'error') return `<div class="coros"><div class="err" role="alert">${esc(st.msg)}</div>${btn('start', 'Try again')}</div>`;
    if (st.phase === 'preview') return `<div class="coros">
      <div class="est">This is what will be added to your COROS calendar on ${WO.fmtShort(WO.parse(item.date))}:</div>
      <ul class="steps">${st.spec.steps.map(s => `<li>${esc(stepLine(s))}</li>`).join('')}</ul>
      <div class="est">No pace or heart-rate targets. Add them in the COROS app if you want them.</div>
      ${st.existing ? `<details class="est"><summary>Already on COROS that day</summary><pre>${esc(st.existing.slice(0, 600))}</pre></details>` : ''}
      <div class="coros-actions">${btn('send', 'Send to COROS', 'primary')}${btn('cancel', 'Cancel')}</div></div>`;
    return `<div class="coros">${btn('start', 'Send to COROS')}</div>`;
  }

  function bind(root, items, rerender) {
    root.querySelectorAll('[data-coros]').forEach(b => b.onclick = () => {
      const item = items.find(x => String(x.id) === b.dataset.id); if (!item) return;
      if (b.dataset.coros === 'start') prepare(item, rerender);
      else if (b.dataset.coros === 'send') send(item);
      else { state[item.id].phase = 'idle'; rerender(); }
    });
  }

  // The runtime can take a while to answer; the button appears once it does.
  async function init(rerender) {
    if (!window.claude || !window.claude.use) return;
    try { [mcp, sample] = await Promise.all([window.claude.use('mcp'), window.claude.use('sample')]); } catch (e) { return; }
    if (mcp && sample) rerender();
  }

  WO.coros = { init, panel, bind };
})();
