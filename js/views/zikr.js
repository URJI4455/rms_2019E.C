/* Zikr & Fasting combined view — three independent Zikr cards, the 12-day fasting card, recent Zikr/Fasting records. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const C = RMS.CONFIG, U = RMS.utils, calc = RMS.calc, ui = RMS.ui;

  const STATE_TEXT = { achieved: 'Daily reference reached', partial: 'Partly done today', none: 'Not recorded today' };

  function zikrCard(recs, settings, key, days, today) {
    const a = calc.zikrAnnual(recs, settings, key);
    const p = calc.zikrPeriod(recs, key, days, today);
    const d = calc.zikrDaily(recs, today, key);
    const cfg = C.ZIKR[key];
    const phrase = key === 'subhanallah' && settings.subhanallahPhrase ? '<p class="phrase ar" lang="ar" dir="rtl">' + U.esc(settings.subhanallahPhrase) + '</p>' : '';
    const sub = phrase +
      '<ul class="mini">' +
      '<li><span>Today</span><b>' + U.fmt(d.actual) + ' / ' + cfg.daily + '</b><em class="state state--' + d.state + '">' + STATE_TEXT[d.state] + '</em></li>' +
      '<li><span>Last ' + days + ' days</span><b>' + U.fmt(p.actual) + '</b><em class="muted">ref. ' + U.fmt(p.reference) + ' · ' + U.fmtSigned(p.variance, 0) + '</em></li>' +
      '<li><span>Daily reference</span><b>' + cfg.daily + '</b><em class="muted">informational</em></li></ul>';
    return ui.progressCard({ key: key, label: cfg.fullLabel, actual: a.actual, target: a.target, unit: 'times', remaining: a.remaining, pct: a.pct, sub });
  }

  function render() {
    const recs = RMS.records.all();
    const settings = RMS.store.state.settings;
    const today = U.todayStr();
    const days = RMS.state.period;
    let html = '<section class="card"><h2 class="sec-h sec-h--in">Period</h2>' + ui.periodSelector(days) +
      '<p class="muted small">Progress for the last ' + days + ' days is shown on each card. Counts never carry over to another day.</p></section>';

    html += '<section aria-labelledby="z-h"><h2 class="sec-h" id="z-h">Zikr</h2><div class="grid">' +
      C.ZIKR_KEYS.map((k) => zikrCard(recs, settings, k, days, today)).join('') + '</div></section>';

    const f = calc.fastingAnnual(recs, settings);
    const fp = calc.fastingPeriod(recs, days, today);
    const todayFasted = calc.fastingCount(recs, { start: today, end: today }) > 0;
    html += '<section aria-labelledby="f-h"><h2 class="sec-h" id="f-h">Sunnah fasting</h2>' +
      ui.progressCard({
        key: 'fasting', label: 'Voluntary fasting days', actual: f.actual, target: f.target, unit: 'days', remaining: f.remaining, pct: f.pct,
        sub: '<ul class="mini"><li><span>Last ' + days + ' days</span><b>' + U.fmt(fp.actual) + '</b><em class="muted">ref. ' + U.fmt(fp.reference, 2) + '</em></li>' +
          '<li><span>Today</span><b>' + (todayFasted ? 'Fasted' : '—') + '</b><em class="muted">Ramadan fasts are not counted</em></li></ul>'
      }) + '</section>';

    const recent = calc.sorted(recs.filter((r) => r.type === 'zikr' || r.type === 'fasting')).slice(0, 6);
    html += '<section aria-labelledby="zr-h"><div class="sec-row"><h2 class="sec-h" id="zr-h">Recent Zikr &amp; fasting</h2><a class="link" href="#/history">History</a></div>' +
      (recent.length ? recent.map((r) => ui.recordCard(r)).join('') : '<div class="card empty empty--sm"><p class="muted">No Zikr or fasting records yet.</p><a class="btn btn--primary" href="#/record">Add a record</a></div>') + '</section>';
    return html;
  }

  RMS.views = RMS.views || {};
  RMS.views.zikr = { title: 'Zikr & Fasting', render };
})();
