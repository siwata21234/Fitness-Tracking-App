// The sidebar: a Dashboard / Plan switch on top, then that area's pages.
// Icons are Tabler icons (stroke style). Call WO.shell('dashboard') or WO.shell('plan') before the page script.
(function () {
  const WO = window.WO;
  const icon = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  WO.icons = {
    dashboard: '<path d="M4 4h6v8h-6z"/><path d="M4 16h6v4h-6z"/><path d="M14 12h6v8h-6z"/><path d="M14 4h6v4h-6z"/>',
    calendar: '<path d="M4 5m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z"/><path d="M16 3l0 4"/><path d="M8 3l0 4"/><path d="M4 11l16 0"/><path d="M8 15h2v2h-2z"/>',
    activity: '<path d="M3 12h4l3 8l4 -16l3 8h4"/>',
    heart: '<path d="M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572"/>',
    trophy: '<path d="M8 21l8 0"/><path d="M12 17l0 4"/><path d="M7 4l10 0"/><path d="M17 4v8a5 5 0 0 1 -10 0v-8"/><path d="M5 9m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M19 9m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/>',
    list: '<path d="M9 6l11 0"/><path d="M9 12l11 0"/><path d="M9 18l11 0"/><path d="M5 6l0 .01"/><path d="M5 12l0 .01"/><path d="M5 18l0 .01"/>',
    flag: '<path d="M5 5a5 5 0 0 1 7 0a5 5 0 0 0 7 0v9a5 5 0 0 1 -7 0a5 5 0 0 0 -7 0v-9z"/><path d="M5 21v-7"/>',
    run: '<path d="M13 4m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M4 17l5 1l.75 -1.5"/><path d="M15 21l0 -4l-4 -3l1 -6"/><path d="M7 12l0 -3l5 -1l3 3l3 1"/>',
    bike: '<path d="M5 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M19 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M12 19l0 -4l-3 -3l5 -4l2 3l3 0"/><path d="M17 5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/>',
    swim: '<path d="M16 9m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M6 11l4 -2l3.5 3l-1.5 2"/><path d="M3 16.75a2.4 2.4 0 0 0 1 .25a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 1 -.25"/>',
    settings: '<path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065z"/><path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/>',
    left: '<path d="M15 6l-6 6l6 6"/>', right: '<path d="M9 6l6 6l-6 6"/>',
  };
  WO.icon = (name, size) => icon(WO.icons[name]).replace('width="18" height="18"', `width="${size || 18}" height="${size || 18}"`);

  // Icon for a race by its kind: the sport icon for a single-sport race, swim + bike + run side by side for a
  // triathlon (Tabler has no triathlon icon), and the flag for any other kind. Add a kind here to give it an icon.
  const KIND_ICON = { Run: 'run', Bike: 'bike', Swim: 'swim' };
  WO.raceIcon = (kind, size) => kind === 'Triathlon'
    ? ['swim', 'bike', 'run'].map(n => WO.icon(n, size - 1)).join('')
    : WO.icon(KIND_ICON[kind] || 'flag', size);

  const PAGES = {
    dashboard: [['dashboard', 'Overview', 'index.html'], ['activity', 'Activities', 'activities.html'], ['trophy', 'Personal bests', 'records.html']],
    plan: [['calendar', 'Calendar', 'plan.html'], ['list', 'Workout library', 'library.html']],
  };
  // Phone tab bar: every page in one tap. 'Bests' is the short label so five tabs fit; its aria-label is the full name.
  const TABS = [['dashboard', 'Overview', 'index.html'], ['activity', 'Activities', 'activities.html'], ['trophy', 'Bests', 'records.html', 'Personal bests'], ['calendar', 'Plan', 'plan.html'], ['settings', 'Settings', 'settings.html']];
  // page = the href of the open page; it defaults to the first item of the area.
  WO.shell = function (mode, page) {
    const here = page || PAGES[mode][0][2];
    const items = PAGES[mode].map(([ic, label, href]) => href
      ? `<a class="${href === here ? 'on' : ''}" href="${href}" ${href === here ? 'aria-current="page"' : ''}>${WO.icon(ic)}${label}</a>`
      : `<a href="#" aria-disabled="true" onclick="return false">${WO.icon(ic)}${label}<span class="soon">Soon</span></a>`).join('');
    document.body.insertAdjacentHTML('afterbegin', `
      <nav class="nav" aria-label="Main"><div class="nav-in">
        <div class="modes"><a class="${mode === 'dashboard' ? 'on' : ''}" href="index.html">${WO.icon('dashboard')}Dashboard</a><a class="${mode === 'plan' ? 'on' : ''}" href="plan.html">${WO.icon('calendar')}Plan</a></div>
        <div class="who"><div class="avatar">S</div><div><b>Sean Iwata</b></div></div>
        <div class="items">${items}</div>
        <div class="items foot"><a class="${here === 'settings.html' ? 'on' : ''}" href="settings.html" ${here === 'settings.html' ? 'aria-current="page"' : ''}>${WO.icon('settings')}Settings</a></div>
        <div class="sync${WO.ACTIVITIES.length ? ' live' : ''}"><i></i>${WO.ACTIVITIES.length ? 'COROS synced 8 min ago. Sample data.' : 'No data source connected yet.'}</div>
      </div></nav>
      <nav class="tabbar" aria-label="Main (phone)"><div class="tabbar-in">${TABS.map(([ic, label, href, full]) => `<a href="${href}" ${full ? `aria-label="${full}"` : ''} ${href === here || (mode === 'plan' && href === 'plan.html') ? 'class="on"' + (href === here ? ' aria-current="page"' : '') : ''}>${WO.icon(ic, 22)}${label}</a>`).join('')}</div></nav>`);
  };
})();
