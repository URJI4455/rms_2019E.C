/* Qur'an module view: annual progress, period comparison, Surah reference lookup, Qur'an reading history. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const C = RMS.CONFIG, U = RMS.utils, calc = RMS.calc, ui = RMS.ui;

  function annualHtml(q) {
    return '<section class="card" aria-labelledby="q-annual"><div class="pcard__top"><h2 class="sec-h sec-h--in" id="q-annual">Annual reading</h2><span class="pct">' + U.fmtPct(q.pct) + '</span></div>' +
      '<p class="pcard__value"><strong>' + U.fmt(q.pages) + '</strong> <span>/ ' + U.fmt(q.target) + ' pages</span></p>' +
      ui.progressBar(q.pct, "Qur'an annual progress") +
      '<div class="stats">' +
      '<div><b>' + U.fmt(q.juz, 1) + '</b><span>of ' + q.juzTarget + ' Juz</span></div>' +
      '<div><b>' + U.fmtFixed(q.khatms, 2) + '</b><span>of ' + q.khatmTarget + ' Khatms</span></div>' +
      '<div><b>' + U.fmt(q.sheets, 1) + '</b><span>sheets</span></div>' +
      '<div><b>' + U.fmt(q.remaining) + '</b><span>pages remaining</span></div></div></section>';
  }

  function periodHtml(p) {
    const cell = (label, a, r, dec) => '<tr><th scope="row">' + label + '</th><td>' + U.fmt(a, dec) + '</td><td>' + U.fmt(r, dec) + '</td></tr>';
    return '<section class="card" aria-labelledby="q-period"><h2 class="sec-h sec-h--in" id="q-period">Pace comparison</h2>' + ui.periodSelector(p.days) +
      '<table class="tbl"><thead><tr><th></th><th scope="col">Actual</th><th scope="col">Reference</th></tr></thead><tbody>' +
      cell('Pages', p.actual.pages, p.reference.pages, 0) + cell('Sheets', p.actual.sheets, p.reference.sheets, 1) + cell('Juz', p.actual.juz, p.reference.juz, 1) +
      '</tbody></table>' +
      '<p class="muted small">Difference: <b>' + U.fmtSigned(p.variance, 0) + ' pages</b> · ' + U.fmt(p.refPct, 1) + '% of the reference pace. Informational only.</p></section>';
  }

  /* ----- Surah reference lookup (read-only list with search) ----- */
  function surahRows(list) {
    if (!list.length) return '<li class="muted surah-empty">No Surah matches that search.</li>';
    return list.map((s) => '<li><span class="surah-n">' + s.number + '</span><span class="surah-names"><span class="ar" lang="ar" dir="rtl">' + U.esc(s.ar) + '</span><span>' + U.esc(s.en) + '</span></span><span class="muted">p. ' + s.page + '</span></li>').join('');
  }
  function lookupHtml() {
    return '<section class="card" aria-labelledby="q-lookup"><h2 class="sec-h sec-h--in" id="q-lookup">Surah reference</h2>' +
      '<label class="search"><span class="sr-only">Search Surahs</span>' + ui.icon('search') + '<input type="search" id="surahLookup" placeholder="Name, Arabic, number or page" autocomplete="off"></label>' +
      '<ul class="surah-list" id="surahLookupList" tabindex="0" aria-label="Surah list">' + surahRows(RMS.surahs.list) + '</ul></section>';
  }

  function historyHtml() {
    const f = RMS.state.quranHist;
    const recs = calc.filterHistory(RMS.records.all(), f, U.todayStr());
    const range = calc.historyRange(f, U.todayStr());
    const s = range.start > range.end ? calc.quranStats([], null) : calc.quranStats(recs, null);
    return '<section aria-labelledby="q-hist"><h2 class="sec-h" id="q-hist">Reading history</h2>' + RMS.historyUI.filterBar('quranHist', f, false) +
      '<div class="card stats stats--5"><div><b>' + U.fmt(s.pages) + '</b><span>pages</span></div><div><b>' + U.fmt(s.sheets, 1) + '</b><span>sheets</span></div>' +
      '<div><b>' + s.sessions + '</b><span>sessions</span></div><div><b>' + s.activeDays + '</b><span>active days</span></div><div><b>' + s.surahsCovered + '</b><span>surahs covered</span></div></div>' +
      (recs.length ? RMS.historyUI.groupsHtml(recs) : RMS.historyUI.emptyState(f)) + '</section>';
  }

  function render() {
    const recs = RMS.records.all();
    const q = calc.quranAnnual(recs, RMS.store.state.settings);
    const p = calc.quranPeriod(recs, RMS.state.period, U.todayStr());
    return annualHtml(q) + periodHtml(p) + lookupHtml() + historyHtml();
  }

  function mount(root) {
    const input = root.querySelector('#surahLookup');
    const list = root.querySelector('#surahLookupList');
    if (!input) return;
    input.addEventListener('input', () => { list.innerHTML = surahRows(RMS.surahs.search(input.value)); });
  }

  RMS.views = RMS.views || {};
  RMS.views.quran = { title: "Qur'an", render, mount };
})();
