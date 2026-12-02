/* General RMS History — unified, newest-first, grouped by calendar date. Also exposes shared filter UI for the Qur'an history. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const C = RMS.CONFIG, U = RMS.utils, calc = RMS.calc, ui = RMS.ui;

  const CATS = [['all', 'All activities'], ['quran', "Qur'an"], ['zikr', 'Zikr'], ['fasting', 'Fasting']];

  function filterBar(scope, f, showCats) {
    let html = '<div class="filters">';
    if (showCats) {
      html += '<div class="chips" role="group" aria-label="Activity category">' +
        CATS.map((c) => '<button type="button" class="chip' + (f.cat === c[0] ? ' is-on' : '') + '" data-act="histCat" data-scope="' + scope + '" data-value="' + c[0] + '" aria-pressed="' + (f.cat === c[0]) + '">' + c[1] + '</button>').join('') + '</div>';
    }
    html += '<div class="chips" role="group" aria-label="Date range">' +
      C.PERIODS.map((p) => '<button type="button" class="chip' + (String(f.range) === String(p) ? ' is-on' : '') + '" data-act="histRange" data-scope="' + scope + '" data-value="' + p + '" aria-pressed="' + (String(f.range) === String(p)) + '">' + p + ' days</button>').join('') +
      '<button type="button" class="chip' + (f.range === 'custom' ? ' is-on' : '') + '" data-act="histRange" data-scope="' + scope + '" data-value="custom" aria-pressed="' + (f.range === 'custom') + '">Custom</button></div>';
    if (f.range === 'custom') {
      const bad = f.from && f.to && f.from > f.to;
      html += '<div class="row2 custom-range"><label>From<input type="date" value="' + U.esc(f.from) + '" max="' + U.todayStr() + '" data-change="histFrom" data-scope="' + scope + '"></label>' +
        '<label>To<input type="date" value="' + U.esc(f.to) + '" max="' + U.todayStr() + '" data-change="histTo" data-scope="' + scope + '"></label></div>' +
        (bad ? '<p class="err" role="alert">The start date must not be after the end date.</p>' : '');
    }
    return html + '</div>';
  }

  function groupsHtml(records) {
    const groups = calc.groupByDate(records);
    const block = (title, list) => list.length ? '<div class="subblock"><h4>' + title + '</h4>' + list.map((r) => ui.recordCard(r, { hideDate: true })).join('') + '</div>' : '';
    return groups.map((g) =>
      '<section class="day" aria-label="' + U.esc(U.fmtDate(g.date)) + '"><h3 class="day__h">' + U.esc(U.fmtDate(g.date)) + '</h3>' +
      block("Qur'an", g.quran) + block('Zikr', g.zikr) + block('Fasting', g.fasting) + '</section>').join('');
  }

  function emptyState(f) {
    const filtered = f.cat !== 'all' || RMS.records.all().length > 0;
    return '<div class="card empty"><h3>' + (RMS.records.all().length && filtered ? 'Nothing in this view' : 'No history yet') + '</h3>' +
      '<p class="muted">' + (RMS.records.all().length ? 'No records match these filters. Try a longer date range.' : 'Records you save will appear here, grouped by day.') + '</p>' +
      (RMS.records.all().length ? '' : '<a class="btn btn--primary" href="#/record">Add a record</a>') + '</div>';
  }

  function render() {
    const f = RMS.state.history;
    const recs = calc.filterHistory(RMS.records.all(), f, U.todayStr());
    return filterBar('history', f, true) +
      '<p class="muted small" aria-live="polite">' + recs.length + ' record' + (recs.length === 1 ? '' : 's') + ' · newest first</p>' +
      (recs.length ? groupsHtml(recs) : emptyState(f));
  }

  /* ----- filter actions (shared by both histories) ----- */
  const A = (RMS.actions = RMS.actions || {});
  const scopeOf = (el) => RMS.state[el.dataset.scope];
  A.histCat = (el) => { scopeOf(el).cat = el.dataset.value; RMS.app.render(); };
  A.histRange = (el) => {
    const f = scopeOf(el);
    f.range = el.dataset.value === 'custom' ? 'custom' : Number(el.dataset.value);
    if (f.range === 'custom' && !f.from && !f.to) { f.to = U.todayStr(); f.from = U.addDays(f.to, -29); }
    RMS.app.render();
  };
  RMS.changeHandlers = RMS.changeHandlers || {};
  RMS.changeHandlers.histFrom = (el) => { scopeOf(el).from = el.value; RMS.app.render(); };
  RMS.changeHandlers.histTo = (el) => { scopeOf(el).to = el.value; RMS.app.render(); };

  RMS.historyUI = { filterBar, groupsHtml, emptyState };
  RMS.views = RMS.views || {};
  RMS.views.history = { title: 'History', render };
})();
