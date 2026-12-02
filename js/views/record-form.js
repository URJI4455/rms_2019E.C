/* General RMS Record form — ONE continuous form for Qur'an, Zikr and Fasting (create), or the same form
 * pre-populated with a single saved record (edit). Validation/persistence is delegated to RMS.records. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const C = RMS.CONFIG, U = RMS.utils, ui = RMS.ui, R = RMS.records;
  const esc = U.esc;
  const A = (RMS.actions = RMS.actions || {});

  let ctx = null; // live form context (surah selection, submit lock)

  const err = (key) => '<p class="err" data-err="' + key + '" role="alert" hidden></p>';

  function surahButton(which, label) {
    return '<div class="surah-pick"><span class="lbl">' + label + '</span>' +
      '<button type="button" class="select-btn" data-act="pickSurah" data-which="' + which + '" aria-label="Choose ' + label.toLowerCase() + '">' +
      '<span class="select-btn__value" data-surah="' + which + '"></span>' + ui.icon('chevron') + '</button></div>';
  }

  function render(arg) {
    const editing = arg ? R.get(arg) : null;
    if (arg && !editing) {
      return '<div class="card empty"><h3>Record not found</h3><p class="muted">It may have been deleted.</p><a class="btn btn--primary" href="#/history">Back to history</a></div>';
    }
    const rec = editing || {};
    const show = (t) => !editing || editing.type === t;
    const settings = RMS.store.state.settings;
    const today = U.todayStr();
    let h = '<form id="recordForm" class="stack" novalidate autocomplete="off">';

    h += '<section class="card" aria-labelledby="f-when"><h2 class="sec-h sec-h--in" id="f-when">Date &amp; time</h2><div class="row2">' +
      '<label>Date<input type="date" name="date" max="' + today + '" required value="' + esc(rec.date || today) + '"></label>' +
      '<label>Time<input type="time" name="time" value="' + esc(rec.time || U.nowTime()) + '"></label></div>' +
      err('common.date') + err('common.time') + '</section>';

    if (show('quran')) {
      h += '<section class="card sec sec--quran" aria-labelledby="f-q"><h2 class="sec-h sec-h--in" id="f-q">Qur\'an reading</h2>' +
        (editing ? '' : '<p class="muted small">Leave empty if you did not read.</p>') +
        '<div class="row2"><label>Start page<input name="startPage" inputmode="numeric" maxlength="3" value="' + esc(rec.startPage != null ? rec.startPage : '') + '"></label>' +
        '<label>End page<input name="endPage" inputmode="numeric" maxlength="3" value="' + esc(rec.endPage != null ? rec.endPage : '') + '"></label></div>' +
        err('quran.startPage') + err('quran.endPage') +
        '<p class="preview" id="qPreview" aria-live="polite"></p>' +
        surahButton('start', 'Start Surah') + surahButton('end', 'End Surah') +
        '<label>Notes <span class="muted">(optional)</span><textarea name="q_notes" rows="2" maxlength="' + C.NOTES_MAX + '">' + esc(rec.type === 'quran' ? rec.notes : '') + '</textarea></label>' + err('quran.notes') + '</section>';
    }

    if (show('zikr')) {
      h += '<section class="card sec sec--zikr" aria-labelledby="f-z"><h2 class="sec-h sec-h--in" id="f-z">Zikr</h2>' +
        (editing ? '' : '<p class="muted small">Any number is welcome, including partial counts or 0.</p>') +
        C.ZIKR_KEYS.map((k) =>
          '<label>' + esc(C.ZIKR[k].fullLabel) + ' <span class="muted">(daily ref. ' + C.ZIKR[k].daily + ')</span>' +
          (k === 'subhanallah' && settings.subhanallahPhrase ? '<span class="phrase ar" lang="ar" dir="rtl">' + esc(settings.subhanallahPhrase) + '</span>' : '') +
          '<input name="' + k + '" inputmode="numeric" maxlength="9" value="' + esc(rec.type === 'zikr' ? rec[k] : '') + '"></label>' + err('zikr.' + k)).join('') +
        err('zikr.zikr') +
        '<label>Notes <span class="muted">(optional)</span><textarea name="z_notes" rows="2" maxlength="' + C.NOTES_MAX + '">' + esc(rec.type === 'zikr' ? rec.notes : '') + '</textarea></label>' + err('zikr.notes') + '</section>';
    }

    if (show('fasting')) {
      h += '<section class="card sec sec--fasting" aria-labelledby="f-f"><h2 class="sec-h sec-h--in" id="f-f">Sunnah fasting</h2>' +
        '<label class="check"><input type="checkbox" name="completed"' + (rec.type === 'fasting' ? ' checked' : '') + '><span>I fasted on this day (voluntary, not Ramadan)</span></label>' + err('fasting.completed') +
        '<label>Occasion <span class="muted">(optional)</span><input name="occasion" list="occasions" maxlength="80" value="' + esc(rec.type === 'fasting' ? rec.occasion : '') + '"></label>' +
        '<datalist id="occasions">' + C.OCCASIONS.map((o) => '<option value="' + esc(o) + '">').join('') + '</datalist>' +
        '<label>Notes <span class="muted">(optional)</span><textarea name="f_notes" rows="2" maxlength="' + C.NOTES_MAX + '">' + esc(rec.type === 'fasting' ? rec.notes : '') + '</textarea></label>' + err('fasting.notes') + '</section>';
    }

    h += '<p class="err" data-err="form" role="alert" hidden></p>' +
      '<div class="btn-row btn-row--sticky"><a class="btn btn--ghost" href="#" data-act="back">Cancel</a>' +
      '<button type="submit" class="btn btn--primary" id="submitBtn">' + (editing ? 'Save changes' : 'Submit record') + '</button></div></form>';
    return h;
  }

  function mount(root, arg) {
    const form = root.querySelector('#recordForm');
    if (!form) { ctx = null; return; }
    const editing = arg ? R.get(arg) : null;
    ctx = { sel: { start: null, end: null, startManual: false, endManual: false }, locked: false, editing };
    const sel = ctx.sel;

    if (editing && editing.type === 'quran') {
      sel.start = editing.startSurah; sel.end = editing.endSurah;
      const ds = RMS.surahs.detectStart(editing.startPage), de = RMS.surahs.detectEnd(editing.endPage);
      sel.startManual = !!(editing.startSurah && ds && ds.number !== editing.startSurah);
      sel.endManual = !!(editing.endSurah && de && de.number !== editing.endSurah);
    }
    ctx.refreshSurahs = refreshSurahs;
    const val = (n) => (form.elements[n] ? form.elements[n].value : '');

    function refreshSurahs() {
      ['start', 'end'].forEach((w) => {
        const el = form.querySelector('[data-surah="' + w + '"]');
        if (!el) return;
        const n = sel[w];
        el.innerHTML = n ? ui.surahLabel(n) + (sel[w + 'Manual'] ? '' : ' <span class="muted">(auto)</span>') : '<span class="muted">Choose Surah</span>';
      });
    }

    function updateQuran() {
      const preview = form.querySelector('#qPreview');
      if (!preview) return;
      const s = R.parseCount(val('startPage')), e = R.parseCount(val('endPage'));
      const max = C.QURAN.MUSHAF_PAGES;
      const ok = Number.isInteger(s) && Number.isInteger(e) && s >= 1 && e >= s && e <= max;
      if (ok) {
        const tp = RMS.calc.trackedPages(s, e);
        preview.innerHTML = 'Total pages <strong>' + U.fmt(tp) + '</strong> · Total sheets <strong>' + U.fmt(tp / 2, 1) + '</strong>' +
          (e > C.QURAN.TRACKED_MAX ? '<br><span class="muted small">Pages ' + (C.QURAN.TRACKED_MAX + 1) + '–' + max + ' are not counted toward the 3,600-page target.</span>' : '');
      } else preview.innerHTML = '<span class="muted">Total pages and sheets appear here.</span>';
      if (!sel.startManual) { const d = Number.isInteger(s) ? RMS.surahs.detectStart(s) : null; sel.start = d ? d.number : null; }
      if (!sel.endManual) { const d = Number.isInteger(e) ? RMS.surahs.detectEnd(e) : null; sel.end = d ? d.number : null; }
      refreshSurahs();
    }

    function clearError(key) {
      const p = form.querySelector('[data-err="' + key + '"]');
      if (p) { p.hidden = true; p.textContent = ''; }
    }
    form.addEventListener('input', (ev) => {
      const t = ev.target;
      form.querySelectorAll('[data-err]').forEach((p) => { p.hidden = true; });
      if (t.name === 'startPage' || t.name === 'endPage') updateQuran();
    });
    form.addEventListener('submit', (ev) => { ev.preventDefault(); submit(form, clearError); });
    updateQuran();
  }

  const FIELD_FOR = { 'quran.notes': 'q_notes', 'zikr.notes': 'z_notes', 'fasting.notes': 'f_notes', 'zikr.zikr': 'salawat', 'common.date': 'date', 'common.time': 'time' };

  async function submit(form, clearError) {
    if (!ctx || ctx.locked) return; // duplicate-submission guard
    const editing = ctx.editing;
    const sel = ctx.sel;
    const btn = form.querySelector('#submitBtn');
    const val = (n) => (form.elements[n] ? form.elements[n].value : '');
    const errors = {};
    const collect = (prefix, errs) => Object.keys(errs).forEach((k) => { errors[prefix + '.' + k] = errs[k]; });
    form.querySelectorAll('[data-err]').forEach((p) => { p.hidden = true; });

    ctx.locked = true; btn.disabled = true;
    const unlock = () => { ctx.locked = false; btn.disabled = false; };

    const common = R.validateCommon({ date: val('date'), time: val('time') });
    collect('common', common.errors);

    const values = [];
    let populated = 0;
    const include = (t) => !editing || editing.type === t;

    if (include('quran') && (editing || val('startPage').trim() || val('endPage').trim())) {
      populated++;
      const r = R.validate('quran', { startPage: val('startPage'), endPage: val('endPage'), startSurah: sel.start, endSurah: sel.end, notes: val('q_notes') });
      if (r.value) values.push(r.value); else collect('quran', r.errors);
    }
    if (include('zikr') && (editing || C.ZIKR_KEYS.some((k) => val(k).trim() !== ''))) {
      populated++;
      const r = R.validate('zikr', { salawat: val('salawat'), subhanallah: val('subhanallah'), istighfar: val('istighfar'), notes: val('z_notes') });
      if (r.value) values.push(r.value); else collect('zikr', r.errors);
    }
    const fastChecked = form.elements.completed && form.elements.completed.checked;
    if (include('fasting') && (editing || fastChecked || val('occasion').trim())) {
      populated++;
      const r = R.validate('fasting', { completed: fastChecked, occasion: val('occasion'), notes: val('f_notes') });
      if (r.value) values.push(r.value); else collect('fasting', r.errors);
    }
    if (!populated) errors.form = 'Fill in at least one section (Qur\'an, Zikr or Fasting) before submitting.';

    const keys = Object.keys(errors);
    if (keys.length) {
      keys.forEach((k) => {
        const p = form.querySelector('[data-err="' + k + '"]');
        if (p) { p.textContent = errors[k]; p.hidden = false; }
      });
      const first = form.querySelector('[data-err]:not([hidden])');
      if (first) {
        const k = first.dataset.err;
        const name = FIELD_FOR[k] || k.split('.')[1];
        const field = form.elements[name];
        first.scrollIntoView({ block: 'center' });
        if (field && field.focus) field.focus();
      }
      unlock();
      return;
    }

    const fastingValue = values.find((v) => v.type === 'fasting');
    if (fastingValue && R.hasFastingOn(common.value.date, editing && editing.id)) {
      const go = await ui.confirm({
        title: 'Fasting already recorded', message: 'A fasting day is already saved for ' + U.fmtDate(common.value.date) + '. Save another one anyway? It would count as an additional day.',
        confirmLabel: 'Save anyway', cancelLabel: 'Go back'
      });
      if (!go) { unlock(); return; }
    }

    try {
      if (editing) R.update(editing.id, common.value, values[0]);
      else R.createMany(common.value, values);
    } catch (e) {
      ui.toast(e.message || 'Could not save the record.', 'error');
      unlock();
      return;
    }
    ui.toast(editing ? 'Changes saved' : (values.length > 1 ? values.length + ' records saved' : 'Record saved'));
    ctx = null;
    RMS.app.goBack();
  }

  /* ----- Surah picker (searchable selector with manual override) ----- */
  A.pickSurah = (el) => {
    if (!ctx) return;
    const which = el.dataset.which;
    const listHtml = (list) => list.length
      ? list.map((s) => '<li><button type="button" class="surah-opt' + (ctx.sel[which] === s.number ? ' is-on' : '') + '" data-n="' + s.number + '"><span class="surah-n">' + s.number + '</span><span class="surah-names"><span class="ar" lang="ar" dir="rtl">' + esc(s.ar) + '</span><span>' + esc(s.en) + '</span></span><span class="muted">p. ' + s.page + '</span></button></li>').join('')
      : '<li class="muted surah-empty">No Surah matches that search.</li>';
    ui.sheet({
      title: which === 'start' ? 'Start Surah' : 'End Surah',
      html: '<label class="search"><span class="sr-only">Search</span>' + ui.icon('search') + '<input type="search" data-autofocus placeholder="Name, Arabic, number or page" autocomplete="off"></label>' +
        '<ul class="surah-list surah-list--pick">' + listHtml(RMS.surahs.list) + '</ul>' +
        '<button type="button" class="btn btn--ghost btn--block" data-reset>Use auto-detect from page</button>',
      onMount(s) {
        const input = s.panel.querySelector('input');
        const list = s.panel.querySelector('.surah-list');
        input.addEventListener('input', () => { list.innerHTML = listHtml(RMS.surahs.search(input.value)); });
        s.panel.addEventListener('click', (e) => {
          const opt = e.target.closest('[data-n]');
          if (opt) { ctx.sel[which] = Number(opt.dataset.n); ctx.sel[which + 'Manual'] = true; ctx.refreshSurahs(); s.close(); return; }
          if (e.target.closest('[data-reset]')) {
            ctx.sel[which + 'Manual'] = false;
            const form = document.getElementById('recordForm');
            const n = R.parseCount(form.elements[which === 'start' ? 'startPage' : 'endPage'].value);
            const d = Number.isInteger(n) ? (which === 'start' ? RMS.surahs.detectStart(n) : RMS.surahs.detectEnd(n)) : null;
            ctx.sel[which] = d ? d.number : null;
            ctx.refreshSurahs();
            s.close();
          }
        });
      }
    });
  };

  RMS.views = RMS.views || {};
  RMS.views.record = { title: 'New Record', render, mount };
})();
