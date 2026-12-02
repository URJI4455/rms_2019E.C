/* Settings — cycle start date (OD-01), SubhanAllah phrase label (OD-04), backup/restore (OD-05), clear data. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const C = RMS.CONFIG, U = RMS.utils, ui = RMS.ui;
  const A = (RMS.actions = RMS.actions || {});
  RMS.changeHandlers = RMS.changeHandlers || {};

  function render() {
    const s = RMS.store.state.settings;
    const cycle = RMS.calc.cycleRange(s);
    const n = RMS.records.all().length;
    const th = RMS.theme ? RMS.theme.pref() : 'system';
    const themeChips = [['light', 'Light'], ['dark', 'Dark'], ['system', 'Match device']].map((t) =>
      '<button type="button" class="chip' + (th === t[0] ? ' is-on' : '') + '" data-act="theme" data-value="' + t[0] + '" aria-pressed="' + (th === t[0]) + '">' + t[1] + '</button>').join('');
    const installed = RMS.pwa && RMS.pwa.isStandalone();
    return '<section class="card stack-sm"><h2 class="sec-h sec-h--in">Appearance</h2><div class="chips" role="group" aria-label="Theme">' + themeChips + '</div></section>' +
      '<section class="card stack-sm"><h2 class="sec-h sec-h--in">Install app</h2>' +
      '<p class="muted small">' + (installed ? 'RMS is installed and opens full screen from your app screen.' : 'Add RMS to your app screen to open it full screen and use it offline.') + '</p>' +
      (installed ? '' : '<button type="button" class="btn btn--primary" data-act="installApp">Install RMS</button>') + '</section>' +
      '<section class="card stack-sm"><h2 class="sec-h sec-h--in">Annual cycle</h2>' +
      '<label>Cycle start date<input type="date" value="' + U.esc(s.cycleStart) + '" data-change="cycleStart"></label>' +
      '<p class="muted small">The 360-day operational year runs ' + U.esc(U.fmtShortDate(cycle.start)) + ' – ' + U.esc(U.fmtShortDate(cycle.end)) +
      '. Annual totals count records inside this cycle. 7/30/90/180/360-day windows always end today.</p></section>' +

      '<section class="card stack-sm"><h2 class="sec-h sec-h--in">SubhanAllah phrase</h2>' +
      '<label>Specified phrase <span class="muted">(optional, shown as a reminder)</span><input type="text" class="ar" dir="rtl" lang="ar" maxlength="200" value="' + U.esc(s.subhanallahPhrase) + '" data-change="phrase"></label>' +
      '<p class="muted small">The exact wording is still to be confirmed from your annual strategy document. Counts are unaffected.</p></section>' +

      '<section class="card stack-sm"><h2 class="sec-h sec-h--in">Backup &amp; restore</h2>' +
      '<p class="muted small">' + n + ' record' + (n === 1 ? '' : 's') + ' stored on this device. ' + (RMS.store.persistent ? 'Data is saved in this browser only — export a backup regularly.' : 'Browser storage is unavailable, so nothing persists after closing.') + '</p>' +
      '<div class="btn-row btn-row--wrap"><button type="button" class="btn btn--primary" data-act="exportJson">Export JSON</button>' +
      '<button type="button" class="btn btn--ghost" data-act="exportCsv">Export CSV</button>' +
      '<button type="button" class="btn btn--ghost" data-act="importPick">Import JSON</button></div>' +
      '<input type="file" id="importFile" accept="application/json,.json" data-change="importFile" hidden></section>' +

      '<section class="card stack-sm"><h2 class="sec-h sec-h--in">Delete all data</h2>' +
      '<p class="muted small">Permanently removes every record and resets settings on this device.</p>' +
      '<button type="button" class="btn btn--danger" data-act="clearAll">Delete everything</button></section>' +

      '<section class="card stack-sm"><h2 class="sec-h sec-h--in">About</h2>' +
      '<p class="muted small">RMS is a private, personal companion. Records never leave this device. Salah is intentionally not tracked or scored.</p></section>';
  }

  function download(name, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function csvCell(v) {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function toCsv(records) {
    const cols = ['id', 'type', 'date', 'time', 'start_page', 'end_page', 'start_surah', 'end_surah', 'total_pages', 'salawat', 'subhanallah', 'istighfar', 'completed', 'occasion', 'notes', 'created_at', 'updated_at'];
    const rows = RMS.calc.sorted(records).map((r) => [
      r.id, r.type, r.date, r.time, r.startPage, r.endPage, r.startSurah, r.endSurah, r.type === 'quran' ? RMS.calc.recordPages(r) : '',
      r.salawat, r.subhanallah, r.istighfar, r.type === 'fasting' ? 'true' : '', r.occasion, r.notes, r.created_at, r.updated_at
    ].map(csvCell).join(','));
    return [cols.join(',')].concat(rows).join('\r\n');
  }

  A.exportJson = () => {
    const st = RMS.store.state;
    download('rms-backup-' + U.todayStr() + '.json', JSON.stringify({ version: C.VERSION, exported_at: new Date().toISOString(), records: st.records, settings: st.settings }, null, 2), 'application/json');
    ui.toast('Backup downloaded');
  };
  A.exportCsv = () => { download('rms-records-' + U.todayStr() + '.csv', toCsv(RMS.records.all()), 'text/csv'); ui.toast('CSV downloaded'); };
  A.importPick = () => { const f = document.getElementById('importFile'); if (f) f.click(); };
  A.clearAll = async () => {
    const ok = await ui.confirm({ title: 'Delete all data?', message: 'This permanently removes all records and resets settings on this device. This cannot be undone.', confirmLabel: 'Delete everything', danger: true });
    if (!ok) return;
    try { RMS.store.clearAll(); ui.toast('All data deleted'); } catch (e) { ui.toast(e.message, 'error'); }
  };

  RMS.changeHandlers.cycleStart = (el) => {
    if (!U.isValidDate(el.value)) { ui.toast('Choose a valid start date.', 'error'); RMS.app.render(); return; }
    try { RMS.store.mutate((next) => { next.settings.cycleStart = el.value; }); ui.toast('Cycle start updated'); } catch (e) { ui.toast(e.message, 'error'); }
  };
  RMS.changeHandlers.phrase = (el) => {
    try { RMS.store.mutate((next) => { next.settings.subhanallahPhrase = el.value.trim().slice(0, 200); }); ui.toast('Saved'); } catch (e) { ui.toast(e.message, 'error'); }
  };
  RMS.changeHandlers.importFile = (el) => {
    const file = el.files && el.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => ui.toast('Could not read that file.', 'error');
    reader.onload = async () => {
      let data;
      try { data = JSON.parse(String(reader.result)); } catch (e) { ui.toast('That file is not valid JSON.', 'error'); return; }
      if (!data || !Array.isArray(data.records)) { ui.toast('This file is not a valid RMS backup.', 'error'); return; }
      const ok = await ui.confirm({ title: 'Replace current data?', message: 'Importing replaces all records on this device with the ' + data.records.length + ' record(s) in this file.', confirmLabel: 'Import and replace', danger: true });
      if (!ok) return;
      try {
        const res = RMS.store.replaceAll(data);
        ui.toast('Imported ' + res.count + ' record(s)' + (res.dropped ? ', skipped ' + res.dropped + ' invalid' : ''));
      } catch (e) { ui.toast(e.message, 'error'); }
    };
    reader.readAsText(file);
    el.value = '';
  };

  RMS.views = RMS.views || {};
  RMS.views.settings = { title: 'Settings', render };
})();
