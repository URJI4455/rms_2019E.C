/* Home Dashboard — three strict priority tiers (annual progress, period + daily status, recent activity). */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const C = RMS.CONFIG, U = RMS.utils, calc = RMS.calc, ui = RMS.ui;

  function statusLine(label, text, state) {
    return '<li class="status status--' + state + '"><span>' + U.esc(label) + '</span><b>' + text + '</b></li>';
  }

  function dailyStatusBlock(title, st) {
    const items = [];
    items.push(statusLine("Qur'an", st.quran.pages ? U.fmt(st.quran.pages) + ' pages' : 'Not recorded', st.quran.pages ? 'achieved' : 'none'));
    st.zikr.forEach((z) => {
      items.push(statusLine(C.ZIKR[z.key].label, z.actual ? U.fmt(z.actual) + ' / ' + z.daily : 'Not recorded', z.state));
    });
    items.push(statusLine('Fasting', st.fasting ? 'Fasted' : 'Not recorded', st.fasting ? 'achieved' : 'none'));
    return '<div class="daily"><h4>' + U.esc(title) + ' <span class="muted">· ' + U.esc(U.fmtShortDate(st.date)) + '</span></h4><ul class="status-list">' + items.join('') + '</ul></div>';
  }

  function periodRowHtml(r) {
    const unit = r.unit ? ' ' + r.unit : '';
    return '<li class="prow"><span class="prow__label">' + U.esc(r.label) + '</span>' +
      '<span class="prow__nums"><b>' + U.fmt(r.actual, r.dec) + '</b><span class="muted"> of ' + U.fmt(r.reference, r.dec === 0 ? 0 : 2) + unit + ' ref.</span></span>' +
      '<span class="prow__var">' + U.fmtSigned(r.variance, r.dec === 0 ? 0 : 2) + ' · ' + U.fmt(r.refPct, 0) + '%</span></li>';
  }

  function dailyStrip(recs, today) {
    const latest = calc.sorted(recs)[0];
    const doneToday = recs.some((r) => r.date === today);
    return '<section class="card daily-strip' + (doneToday ? ' is-done' : '') + '" aria-label="Daily status">' +
      '<span class="daily-strip__mark" aria-hidden="true">' + (doneToday ? ui.icon('check') : '') + '</span>' +
      '<div class="daily-strip__text"><h2>Daily status</h2><p>' +
      (latest ? (doneToday ? 'Last recorded: ' : 'Nothing recorded today. Last entry: ') + U.esc(ui.whenLabel(latest)) : 'Nothing recorded yet') +
      '</p></div><a class="btn btn--ghost btn--sm" href="#/history">View history</a></section>';
  }

  function render() {
    const recs = RMS.records.all();
    const settings = RMS.store.state.settings;
    const today = U.todayStr();
    const days = RMS.state.period;
    const q = calc.quranAnnual(recs, settings);
    const cycle = calc.cycleRange(settings);

    let html = '';
    if (today > cycle.end || today < cycle.start) {
      html += '<div class="note-card" role="note">Your 360-day cycle runs ' + U.esc(U.fmtShortDate(cycle.start)) + ' \u2013 ' + U.esc(U.fmtShortDate(cycle.end)) +
        '. Today is outside it, so annual totals only include that cycle. You can change the start date in <a href="#/settings">Settings</a>.</div>';
    }
    if (RMS.store.notice) html += '<div class="note-card note-card--warn" role="alert">' + U.esc(RMS.store.notice) + '</div>';

    // Tier 1: annual progress
    html += '<section aria-labelledby="h-annual"><div class="sec-head"><h2 class="sec-h" id="h-annual">My progress</h2>' +
      '<p class="muted">Annual overview \u00b7 ' + U.esc(U.fmtShortDate(cycle.start)) + ' \u2013 ' + U.esc(U.fmtShortDate(cycle.end)) + '</p></div><div class="pgrid">';
    html += ui.progressCard({
      key: 'quran', label: "Qur'an", actual: q.pages, target: q.target, unit: 'pages', remaining: q.remaining, pct: q.pct,
      sub: '<p class="pcard__sub">' + U.fmt(q.juz, 1) + ' / ' + q.juzTarget + ' Juz \u00b7 ' + U.fmtFixed(q.khatms, 2) + ' / ' + q.khatmTarget + ' Khatms</p>'
    });
    C.ZIKR_KEYS.forEach((k) => {
      const z = calc.zikrAnnual(recs, settings, k);
      html += ui.progressCard({ key: k, label: C.ZIKR[k].label, actual: z.actual, target: z.target, unit: '', remaining: z.remaining, pct: z.pct });
    });
    html += '</div>';
    const f = calc.fastingAnnual(recs, settings);
    html += '<div class="pair">' +
      ui.progressCard({ key: 'fasting', label: 'Sunnah fasting', actual: f.actual, target: f.target, unit: 'days', remaining: f.remaining, pct: f.pct }) +
      dailyStrip(recs, today) + '</div></section>';

    // Call to action + recent activity
    const recent = calc.sorted(recs).slice(0, 5);
    html += '<div class="duo"><section class="card cta" aria-labelledby="h-cta"><h2 class="sec-h" id="h-cta">Record your worship</h2>' +
      '<p class="muted">Save your activity. Your progress updates automatically.</p>' +
      '<a class="btn btn--primary btn--lg" href="#/record">' + (recs.length ? 'Create new record' : 'Record your first entry') + '</a></section>' +
      '<section class="card recent" aria-labelledby="h-recent"><div class="sec-row"><h2 class="sec-h" id="h-recent">Recent activity</h2><a class="link" href="#/history">View all</a></div>' +
      (recent.length ? '<ul class="act-list">' + recent.map(ui.activityRow).join('') + '</ul>' : '<p class="muted">Nothing yet. Your latest entries will appear here.</p>') + '</section></div>';

    // Tier 2: selected period + today / yesterday detail
    const rows = calc.periodRows(recs, days, today);
    html += '<section class="card" aria-labelledby="h-period"><h2 class="sec-h sec-h--in" id="h-period">Selected period</h2>' +
      ui.periodSelector(days) +
      '<p class="muted small">Last ' + days + ' days. Reference pace is informational only \u2014 it is not a target to catch up on.</p>' +
      '<ul class="plist">' + rows.map(periodRowHtml).join('') + '</ul></section>';

    html += '<section class="card" aria-labelledby="h-daily"><h2 class="sec-h sec-h--in" id="h-daily">Today and yesterday</h2><div class="daily-grid">' +
      dailyStatusBlock('Yesterday', calc.dailyStatus(recs, U.addDays(today, -1))) +
      dailyStatusBlock('Today', calc.dailyStatus(recs, today)) + '</div></section>';
    return html;
  }

  /* One entrance moment: bars grow and numbers count up the first time Home opens. */
  function mount(main) {
    if (RMS.state.homeAnimated) return;
    RMS.state.homeAnimated = true;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    main.classList.add('animate');
    setTimeout(() => main.classList.remove('animate'), 1400);
    main.querySelectorAll('.pcard strong[data-count]').forEach((el) => {
      const to = Number(el.dataset.count), dec = Number(el.dataset.dec) || 0, t0 = performance.now(), dur = 900;
      (function tick(now) {
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = U.fmt(to * e, dec);
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }

  RMS.views = RMS.views || {};
  RMS.views.home = { title: 'Home', render, mount };
})();
