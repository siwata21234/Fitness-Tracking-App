// "Active days" section: a headline count and a day-by-day grid for the past 12 months, with a calendar of the current month beside it.
// Shade = training time that day. Hover, tap or use the arrow keys to see what was done.
// Needs data.js and charts.js first. Call WO.heatmap(element) for the whole section, or WO.heatmap(element, monthElement) to put
// the current-month calendar in its own card elsewhere (the Dashboard shows it beside "This week").
(function () {
  const WO = window.WO, { TODAY, addDays, weekStart, iso, fmtDur, fmtShort, fmtDay, ORDER, SPORTS } = WO;
  const level = h => h <= 0 ? 0 : h < 0.75 ? 1 : h < 1.5 ? 2 : h < 2.5 ? 3 : 4; // hours per day -> shade 0 to 4
  const uniqueDays = list => new Set(list.map(a => a.date)).size;

  WO.heatmap = function (host, monthHost) {
    const from = addDays(TODAY, -364);
    const cur = WO.inRange(from, TODAY), active = uniqueDays(cur);
    const byDate = {}; cur.forEach(a => (byDate[a.date] = byDate[a.date] || []).push(a));

    // one cell per day, laid out in week columns (Monday at the top)
    const start = weekStart(from), cols = Math.ceil((WO.daysBetween(start, TODAY) + 1) / 7);
    let cells = '', months = '';
    for (let i = 0; i < cols * 7; i++) {
      const d = addDays(start, i), col = Math.floor(i / 7), row = i % 7, pos = `grid-column:${col + 2};grid-row:${row + 3}`;
      if (d < from || d > TODAY) { cells += `<i class="hm-c off" style="${pos}"></i>`; continue; }
      const list = byDate[iso(d)] || [], hrs = list.reduce((s, a) => s + a.min, 0) / 60;
      cells += `<i class="hm-c l${level(hrs)}" data-i="${i}" data-d="${iso(d)}" style="${pos}"></i>`;
    }
    for (let c = 0; c < cols; c++) { // a month label above the first week that contains the 1st
      for (let k = 0; k < 7; k++) { const d = addDays(start, c * 7 + k); if (d.getDate() === 1 && d >= from) months += `<span class="hm-m" style="grid-column:${c + 2};grid-row:2">${WO.MONTHS[d.getMonth()].slice(0, 3)}</span>`; }
    }
    // year bars above the months: a line over each year's weeks with the year at its left end (a stretch under 2 weeks gets the line only)
    const starts = [{ c: 0, y: from.getFullYear() }];
    for (let c = 1; c < cols; c++) for (let k = 0; k < 7; k++) { const d = addDays(start, c * 7 + k); if (d.getMonth() === 0 && d.getDate() === 1) starts.push({ c, y: d.getFullYear() }); }
    const years = starts.map((st, n) => { const end = n + 1 < starts.length ? starts[n + 1].c : cols, last = n === starts.length - 1;
      return `<span class="hm-y${last ? ' now' : ''}" style="grid-column:${st.c + 2} / ${end + 2};grid-row:1">${end - st.c >= 2 ? `<em>${st.y}</em>` : ''}</span>`; }).join('');
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n, r) => [n, r]).map(([n, r]) => `<span class="hm-d" style="grid-column:1;grid-row:${r + 3}">${n}</span>`).join('');

    // this month as a calendar: Monday-first weeks, each day a square with its date, shaded like the grid. Days after today are faded.
    const mStart = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), mDays = new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 0).getDate(), lead = (mStart.getDay() + 6) % 7;
    let mCells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(n => `<span class="hm-wd" aria-hidden="true">${n}</span>`).join(''), mActive = 0;
    for (let k = 0; k < lead; k++) mCells += '<i></i>';
    for (let n = 1; n <= mDays; n++) {
      const d = new Date(mStart.getFullYear(), mStart.getMonth(), n), key = iso(d);
      if (d > TODAY) { mCells += `<i class="hm-c mc off2" aria-hidden="true">${n}</i>`; continue; }
      const list = byDate[key] || [], hrs = list.reduce((t, a) => t + a.min, 0) / 60; if (list.length) mActive++;
      mCells += `<button type="button" class="hm-c mc l${level(hrs)}${d.getTime() === TODAY.getTime() ? ' today' : ''}" data-d="${key}" aria-label="${fmtDay(d)}: ${list.length ? list.length + (list.length === 1 ? ' activity' : ' activities') : 'rest day'}">${n}</button>`;
    }
    const monthName = `${WO.MONTHS[TODAY.getMonth()]} ${TODAY.getFullYear()}`, mSoFar = TODAY.getDate();

    const monthInline = `<div class="hm-month" role="group" aria-label="${monthName}"><div class="hm-mhead"><span class="hm-mtitle">${monthName}</span><span class="hm-big">${mActive} of ${mSoFar} days</span></div><div class="hm-mgrid" id="hm-mgrid">${mCells}</div></div>`;
    host.classList.add('heat', 'hm-box', 'collapsed'); // collapsed only has an effect on phone widths (see heatmap.css)
    host.innerHTML = `
      <div class="hm-head">
        <button type="button" class="hm-toggle" id="hm-toggle" aria-expanded="false" aria-controls="hm-body">
          <span class="hm-lead"><span class="hm-title">Active days, past 12 months</span><span class="hm-big">${active} of 365 days</span></span>
          <svg class="hm-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6l6 -6"/></svg>
        </button>
      </div>
      <div class="hm-body" id="hm-body"><div class="hm-year"><div class="hm-scroll" id="hm-scroll"><div class="hm-grid" id="hm-grid" tabindex="0" role="application" aria-label="Activity calendar for the past 12 months. Use the arrow keys to move between days." style="grid-template-columns:auto repeat(${cols}, minmax(11px, 1fr));min-width:${cols * 14 + 36}px">${years}${months}${dayLabels}${cells}</div></div></div>
      ${monthHost ? '' : monthInline}</div>
      <div class="hm-tip" role="status"></div>`;
    if (monthHost) {
      monthHost.classList.add('hm-mcard', 'hm-box');
      monthHost.setAttribute('role', 'group'); monthHost.setAttribute('aria-label', monthName);
      monthHost.innerHTML = `<div class="ct">${monthName}</div><div class="big hm-sub"><b>${mActive}</b> of ${mSoFar} days active</div>
        <div class="hm-mgrid" id="hm-mgrid">${mCells}</div>
        <div class="hm-legend" aria-hidden="true"><span>Less</span><i class="hm-c l0"></i><i class="hm-c l1"></i><i class="hm-c l2"></i><i class="hm-c l3"></i><i class="hm-c l4"></i><span>More</span></div>
        <div class="hm-tip" role="status"></div>`;
    }

    // ----- tooltip -----
    const boxes = monthHost ? [host, monthHost] : [host], grid = host.querySelector('#hm-grid');
    const dayCells = [...grid.querySelectorAll('.hm-c[data-d]')], monthCells = [...(monthHost || host).querySelectorAll('#hm-mgrid .hm-c[data-d]')];
    let current = null;
    function show(cell) {
      if (current) current.classList.remove('on');
      current = cell; cell.classList.add('on');
      const list = byDate[cell.dataset.d] || [], d = WO.parse(cell.dataset.d), total = list.reduce((s, a) => s + a.min, 0);
      const tipHtml = `<div class="hm-tt">${WO.fmtDay(d)}, ${d.getFullYear()}</div>` + (list.length
        ? list.map(a => `<div class="hm-row">${WO.tag(a.sport)}<span>${WO.esc(a.name)}</span><b>${WO.fmtDist(a)} ${WO.distUnit(a.sport)} · ${fmtDur(a.min)}</b></div>`).join('') + `<div class="hm-total">Total time <b>${fmtDur(total)}</b></div>`
        : '<div class="hm-rest">Rest day. No activities.</div>');
      const box = cell.closest('.hm-box'), tip = box.querySelector('.hm-tip');
      tip.innerHTML = tipHtml;
      const h = box.getBoundingClientRect(), r = cell.getBoundingClientRect(), w = tip.offsetWidth, th = tip.offsetHeight;
      const left = Math.min(Math.max(r.left - h.left + r.width / 2 - w / 2, 8), h.width - w - 8);
      let top = r.top - h.top - th - 8; if (top < 8) top = r.bottom - h.top + 8;
      tip.style.left = left + 'px'; tip.style.top = top + 'px'; tip.classList.add('on');
      cell.setAttribute('aria-label', `${WO.fmtDay(d)}: ${list.length ? list.map(a => a.name).join(', ') + ', ' + fmtDur(total) : 'rest day'}`);
    }
    const hide = () => { boxes.forEach(b => b.querySelector('.hm-tip').classList.remove('on')); if (current) current.classList.remove('on'); current = null; };
    [...dayCells, ...monthCells].forEach(c => { c.addEventListener('mouseenter', () => show(c)); c.addEventListener('click', () => show(c)); });
    (monthHost || host).querySelector('#hm-mgrid').addEventListener('mouseleave', hide);
    grid.addEventListener('mouseleave', hide);
    grid.addEventListener('blur', hide);
    document.addEventListener('click', e => { if (!boxes.some(b => b.contains(e.target))) hide(); });

    // keyboard: arrows move one day (up, down) or one week (left, right)
    const index = new Map(dayCells.map(c => [+c.dataset.i, c]));
    grid.addEventListener('keydown', e => {
      const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (e.key === 'Escape') return hide();
      if (!step) return;
      e.preventDefault();
      let i = current && current.dataset.i ? +current.dataset.i : Math.max(...index.keys()) + 1; // first press starts at today
      do { i += step; } while (!index.has(i) && i >= 0 && i < cols * 7);
      if (index.has(i)) show(index.get(i));
    });

    // start scrolled to the most recent weeks on narrow screens
    const sc = host.querySelector('#hm-scroll'); sc.scrollLeft = sc.scrollWidth;

    // On a phone the calendar starts closed, so the headline count shows first. Tapping the header (title row with the small arrow) opens and closes it. On wider screens the header is not a button.
    const toggle = host.querySelector('#hm-toggle');
    toggle.addEventListener('click', () => {
      const open = host.classList.toggle('collapsed') === false;
      toggle.setAttribute('aria-expanded', open);
      if (open) { hide(); sc.scrollLeft = sc.scrollWidth; } // a hidden box has no width to scroll, so scroll to the latest weeks once it shows
    });
    // Only a button on phone widths; on desktop the calendar is always open, so the header must not be focusable.
    const mq = matchMedia('(max-width: 900px)'), sync = () => { toggle.disabled = !mq.matches; };
    mq.addEventListener('change', sync); sync();
  };
})();
