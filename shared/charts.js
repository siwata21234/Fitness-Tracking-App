// Small hand-written chart helpers (no chart library), shared by all designs.
(function () {
  const WO = window.WO;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
    return 10 * p;
  }

  // Stacked bar chart. buckets come from WO.buckets / WO.period.
  // opts: metric 'km' (drawn as miles) | 'hrs', sports, selected, onSelect(i), line (array of values), ariaLabel,
  // pill: true draws each bar in a faint rounded track, prints its total above it and marks the average with a dashed line + tag
  let stackedBars; // eslint-style note: uid counter lives on the function below
  WO.stackedBars = stackedBars = function (host, buckets, opts) {
    const o = Object.assign({ height: 240, metric: 'km', sports: WO.ORDER, selected: -1, onSelect: null, line: null, ariaLabel: 'Activity chart' }, opts);
    const W = Math.max(host.clientWidth, 280), H = o.height, m = o.pill ? { l: 40, r: 10, t: 30, b: 28 } : { l: 40, r: 8, t: 12, b: 28 };
    const val = (b, sp) => o.metric === 'km' ? b.bySport[sp].km * WO.MI : b.bySport[sp].min / 60; // metric 'km' is the data key; bars are drawn in miles
    const tot = b => o.sports.reduce((a, sp) => a + val(b, sp), 0);
    const fmt = v => o.metric === 'km' ? `${v.toFixed(1)} mi` : WO.fmtDur(v * 60);

    const peak = Math.max(0.1, ...buckets.map(tot), ...(o.line || []));
    const step = niceStep(peak / 4), n = Math.ceil(peak / step - 1e-9), top = step * n;
    const iw = W - m.l - m.r, ih = H - m.t - m.b, bw = iw / buckets.length;
    const barW = Math.max(3, Math.min(o.barMax || 44, bw * (o.fill || 0.64))); // o.barMax and o.fill let a chart with few bars use wider ones
    const y = v => m.t + ih - (v / top) * ih;
    const every = Math.ceil((Math.max(...buckets.map(b => b.short.length)) * 6.5 + 10) / bw);

    const uid = ++stackedBars.n;
    let s = `<svg width="${W}" height="${H}" role="group" aria-label="${esc(o.ariaLabel)}">`;
    for (let i = 0; i <= n; i++) {
      const v = i * step, yy = y(v);
      if (o.pill && n >= 4 && i % 2) continue;
      if (!o.pill) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}" class="grid${i === 0 ? ' base' : ''}"/>`;
      s += `<text x="${m.l - 8}" y="${yy + 4}" text-anchor="end" class="ax">${Number(v.toFixed(1))}${o.metric === 'hrs' ? 'h' : ''}</text>`;
    }
    buckets.forEach((b, i) => {
      const cx = m.l + bw * (i + 0.5), dim = o.selected >= 0 && o.selected !== i;
      const summary = b.future ? 'upcoming' : fmt(tot(b));
      s += `<g class="col" data-i="${i}" tabindex="0" role="button" aria-label="${esc(b.long + ': ' + summary)}" style="opacity:${dim ? 0.35 : 1}">`;
      s += `<rect class="hit" x="${m.l + bw * i}" y="${m.t}" width="${bw}" height="${ih}"/>`;
      let acc = 0;
      if (o.pill) {
        const x = cx - barW / 2, r = Math.min(14, barW / 2), t = tot(b), yT = y(t), cid = `pc${uid}-${i}`;
        const compact = bw < 72; // 12 monthly bars: short totals so neighbours do not touch
        const label = compact ? (o.metric === 'km' ? Math.round(t) : t.toFixed(1) + 'h') : fmt(t);
        s += `<rect x="${x}" y="${m.t}" width="${barW}" height="${ih}" rx="${r}" fill="rgba(120,130,160,.13)"/>`;
        if (t > 0) {
          s += `<clipPath id="${cid}"><rect x="${x}" y="${yT}" width="${barW}" height="${Math.max(y(0) - yT, 1)}" rx="${r}"/></clipPath><g clip-path="url(#${cid})">`;
          o.sports.forEach(sp => {
            const v = val(b, sp); if (v <= 0) return;
            const y0 = y(acc + v), h = y(acc) - y0;
            s += `<rect x="${x}" y="${y0}" width="${barW}" height="${Math.max(h, 1)}" class="seg-${sp}" style="fill:var(--${sp})"/><line x1="${x}" x2="${x + barW}" y1="${y0}" y2="${y0}" stroke="#fff" stroke-width="1.5"/>`;
            acc += v;
          });
          s += '</g>';
          if (bw >= 34) s += `<text x="${cx}" y="${yT - 8}" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--text);font-variant-numeric:tabular-nums">${label}</text>`;
        }
      } else o.sports.forEach(sp => {
        const v = val(b, sp); if (v <= 0) return;
        const y0 = y(acc + v), h = y(acc) - y0;
        s += `<rect x="${cx - barW / 2}" y="${y0}" width="${barW}" height="${Math.max(h, 1)}" rx="2" class="seg-${sp}" style="fill:var(--${sp})"/>`;
        acc += v;
      });
      if (i % every === 0) s += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="ax${o.selected === i ? ' sel' : ''}">${esc(b.short)}</text>`;
      s += `</g>`;
    });
    if (o.pill) {
      const real = buckets.filter(b => !b.future), a = real.reduce((t, b) => t + tot(b), 0) / Math.max(real.length, 1), ya = y(a);
      const txt = 'Avg ' + (o.metric === 'km' ? a.toFixed(1) + ' mi' : WO.fmtDur(a * 60)), pw = txt.length * 6.4 + 16, px = W - m.r - pw - 2;
      let py = ya - 25; // above the line at the right end; drop below it if the last bar's total sits there
      const last = buckets[buckets.length - 1], lx = m.l + bw * (buckets.length - 0.5), ly = y(tot(last)) - 14;
      if (lx + 22 > px && Math.abs(py + 10 - ly) < 24) py = ya + 6;
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${ya}" y2="${ya}" stroke="#16181d" stroke-opacity=".55" stroke-dasharray="5 5" pointer-events="none"/>`;
      s += `<g pointer-events="none"><rect x="${px}" y="${py}" width="${pw}" height="20" rx="10" fill="#16181d"/><text x="${px + pw / 2}" y="${py + 14}" text-anchor="middle" fill="#fff" style="font-size:11px;font-weight:600">${txt}</text></g>`;
    }
    if (o.line) {
      const pts = o.line.map((v, i) => `${m.l + bw * (i + 0.5)},${y(v)}`).join(' ');
      s += `<polyline points="${pts}" class="avg"/>`;
    }
    s += `</svg><div class="tip" role="status"></div>`;
    host.classList.add('chart');
    host.innerHTML = s;

    const tip = host.querySelector('.tip');
    const show = i => {
      const b = buckets[i], cx = m.l + bw * (i + 0.5);
      const rows = o.sports.map(sp => [sp, val(b, sp)]).filter(r => r[1] > 0)
        .map(([sp, v]) => `<div><i class="dot" style="background:var(--${sp})"></i>${WO.SPORTS[sp].label} <b>${fmt(v)}</b></div>`).join('');
      const note = b.future ? 'Upcoming' : b.partial ? 'In progress' : '';
      tip.innerHTML = `<div class="tip-title">${esc(b.long)}${note ? ` <span>${note}</span>` : ''}</div>` +
        (rows || '<div class="tip-none">No activity</div>') +
        (rows && o.sports.length > 1 ? `<div class="tip-total">Total <b>${fmt(tot(b))}</b></div>` : '');
      const w = tip.offsetWidth;
      tip.style.left = Math.min(Math.max(cx - w / 2, 0), W - w) + 'px';
      tip.style.top = Math.max(0, y(tot(b)) - tip.offsetHeight - 8) + 'px';
      tip.classList.add('on');
    };
    const hide = () => tip.classList.remove('on');
    host.querySelectorAll('.col').forEach(g => {
      const i = +g.dataset.i;
      g.addEventListener('mouseenter', () => show(i));
      g.addEventListener('focus', () => show(i));
      g.addEventListener('mouseleave', hide);
      g.addEventListener('blur', hide);
      g.addEventListener('click', () => o.onSelect && o.onSelect(i));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.onSelect && o.onSelect(i); } });
    });
  };

  stackedBars.n = 0;

  // One line through a week of days (the Dashboard's This week chart).
  // o: { days: [{ min, planned, today, short, label }], color, height, ariaLabel, onShow(i, {x, y}), onHide() }
  // Days up to today are drawn solid with a soft fill; planned days continue as a dashed line with hollow markers.
  WO.dayLine = function (host, o) {
    const W = Math.max(host.clientWidth, 240), H = o.height || 200, m = { l: 40, r: 16, t: 16, b: 30 };
    const n = o.days.length, hrs = o.days.map(d => d.min / 60);
    const peak = Math.max(1, ...hrs); // never zoom in tighter than 1 hour, so a quiet week does not look busy
    const step = niceStep(peak / 3), top = step * Math.ceil(peak / step - 1e-9);
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const x = i => m.l + 14 + (iw - 28) * i / (n - 1), y = v => m.t + ih - v / top * ih;
    const tick = v => v === 0 ? '0' : Number.isInteger(v) ? v + 'h' : v < 1 ? Math.round(v * 60) + 'm' : v.toFixed(1) + 'h';
    const lastDone = o.days.reduce((a, d, i) => d.planned ? a : i, -1);
    const pt = i => x(i).toFixed(1) + ',' + y(hrs[i]).toFixed(1);
    const solid = [...Array(lastDone + 1)].map((_, i) => pt(i)), dashed = [...Array(n)].map((_, i) => i).filter(i => i >= Math.max(lastDone, 0)).map(pt);

    let s = '<svg width="' + W + '" height="' + H + '" role="group" aria-label="' + esc(o.ariaLabel || 'Hours per day') + '">';
    for (let v = 0; v <= top + 1e-9; v += step) s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="grid' + (v === 0 ? ' base' : '') + '"/><text x="' + (m.l - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" class="ax">' + tick(Number(v.toFixed(2))) + '</text>';
    if (solid.length > 1) s += '<polygon points="' + x(0).toFixed(1) + ',' + y(0) + ' ' + solid.join(' ') + ' ' + x(lastDone).toFixed(1) + ',' + y(0) + '" fill="' + o.color + '" opacity=".13"/>';
    if (solid.length > 1) s += '<polyline points="' + solid.join(' ') + '" fill="none" stroke="' + o.color + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
    if (dashed.length > 1) s += '<polyline points="' + dashed.join(' ') + '" fill="none" stroke="' + o.color + '" stroke-opacity=".6" stroke-width="2.5" stroke-dasharray="6 6" stroke-linejoin="round" stroke-linecap="round"/>';
    o.days.forEach((d, i) => {
      const cx = x(i), cy = y(hrs[i]), bw = iw / n;
      s += '<g class="col" data-i="' + i + '" tabindex="0" role="button" aria-label="' + esc(d.label) + '">' +
        '<rect class="hit" x="' + (cx - bw / 2) + '" y="' + m.t + '" width="' + bw + '" height="' + ih + '"/>' +
        '<line class="cur" x1="' + cx + '" x2="' + cx + '" y1="' + m.t + '" y2="' + (m.t + ih) + '"/>' +
        '<circle class="halo" cx="' + cx + '" cy="' + cy + '" r="11" fill="' + o.color + '"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="4.5" fill="' + (d.planned ? '#fff' : o.color) + '" stroke="' + o.color + '" stroke-opacity="' + (d.planned ? .6 : 1) + '" stroke-width="2.5"/></g>' +
        '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle" class="ax' + (d.today ? ' sel' : '') + '">' + esc(d.short) + '</text>';
    });
    s += '</svg>';
    host.classList.add('chart', 'dayline'); host.innerHTML = s;

    const cols = [...host.querySelectorAll('.col')];
    const hide = () => { cols.forEach(c => c.classList.remove('on', 'tapped')); o.onHide && o.onHide(); };
    const show = i => { cols.forEach(c => c.classList.toggle('on', +c.dataset.i === i)); o.onShow && o.onShow(i, { x: x(i), y: y(hrs[i]) }); };
    cols.forEach(g => {
      const i = +g.dataset.i;
      g.addEventListener('mouseenter', () => show(i)); g.addEventListener('focus', () => show(i));
      g.addEventListener('mouseleave', hide); g.addEventListener('blur', hide);
      g.addEventListener('click', () => g.classList.contains('tapped') ? (g.classList.remove('tapped'), hide()) : (cols.forEach(c => c.classList.remove('tapped')), g.classList.add('tapped'), show(i))); // tap on a phone
    });
  };

  WO.legend = (sports, extra) => '<div class="lg">' + sports.map(sp => `<span><i class="dot" style="background:var(--${sp})"></i>${WO.SPORTS[sp].label}</span>`).join('') + (extra || '') + '</div>';
  WO.tag = sp => `<span class="tag" style="background:var(--${sp}-soft)"><i class="dot" style="background:var(--${sp})"></i>${WO.SPORTS[sp].label}</span>`;
  WO.onResize = fn => { let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fn, 120); }); };
  WO.esc = esc;
})();

// ---- extra helpers for the dark app: sparkline, progress ring, multi-line chart ----
(function () {
  const WO = window.WO;

  WO.spark = (values, h, color) => {
    const w = 200, mn = Math.min(...values), r = (Math.max(...values) - mn) || 1;
    const pts = values.map((v, i) => `${(i / (values.length - 1) * w).toFixed(1)},${(h - 3 - (v - mn) / r * (h - 6)).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,${h} ${pts} ${w},${h}" fill="${color}" opacity=".14"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
  };

  WO.ring = (pct, size, stroke, color, inner) => {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${Math.round(pct)} out of 100">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c * pct / 100} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>
      <div class="ring-in">${inner}</div></div>`;
  };

  // o: { labels: ['Oct 5', ...], series: [{ name, color, values, dash }], height }
  WO.lines = function (host, o) {
    const W = Math.max(host.clientWidth, 280), H = o.height || 240, m = { l: 36, r: 8, t: 12, b: 26 };
    const all = o.series.flatMap(s => s.values), mn = Math.min(...all), mx = Math.max(...all);
    const raw = (mx - mn) / 4 || 1, p = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(k => k * p).find(v => v >= raw);
    const lo = Math.floor(mn / step) * step, hi = Math.ceil(mx / step) * step;
    const n = o.labels.length, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const x = i => m.l + iw * i / (n - 1), y = v => m.t + ih - (v - lo) / (hi - lo) * ih;
    let s = `<svg width="${W}" height="${H}" role="img" aria-label="${WO.esc(o.ariaLabel || 'Line chart')}">`;
    for (let v = lo; v <= hi + 1e-9; v += step) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end" class="ax">${Math.round(v)}</text>`;
    o.labels.forEach((l, i) => { if (o.ticks[i]) s += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="ax">${WO.esc(o.ticks[i])}</text>`; });
    o.series.forEach(se => { s += `<polyline fill="none" stroke="${se.color}" stroke-width="2.25" stroke-linejoin="round" ${se.dash ? 'stroke-dasharray="5 4"' : ''} points="${se.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>`; });
    s += `<line class="cur" y1="${m.t}" y2="${m.t + ih}" stroke="rgba(255,255,255,.35)" style="display:none"/><rect class="catch" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" fill="transparent"/></svg><div class="tip"></div>`;
    host.classList.add('chart'); host.innerHTML = s;

    const tip = host.querySelector('.tip'), cur = host.querySelector('.cur');
    const move = e => {
      const r = host.querySelector('svg').getBoundingClientRect();
      const i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left - m.l) / iw * (n - 1))));
      cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); cur.style.display = '';
      tip.innerHTML = `<div class="tip-title">${WO.esc(o.labels[i])}</div>` + o.series.map(se => `<div><i class="dot" style="background:${se.color}"></i>${se.name} <b>${Math.round(se.values[i])}</b></div>`).join('');
      const w = tip.offsetWidth; tip.style.left = Math.min(Math.max(x(i) - w / 2, 0), W - w) + 'px'; tip.style.top = '0px'; tip.classList.add('on');
    };
    const catcher = host.querySelector('.catch');
    catcher.addEventListener('mousemove', move);
    catcher.addEventListener('mouseleave', () => { tip.classList.remove('on'); cur.style.display = 'none'; });
  };
})();
