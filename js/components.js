/* Shared UI components: icons, toast, sheet/dialog, confirm, progress card, record card, period selector. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const C = RMS.CONFIG;
  const U = RMS.utils;
  const esc = U.esc;
  const calc = RMS.calc;

  const svg = (d) => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
  const ICONS = {
    home: svg('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    book: svg('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21V5"/><path d="M9 7h6"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    beads: svg('<circle cx="12" cy="5" r="2"/><circle cx="6" cy="10" r="2"/><circle cx="18" cy="10" r="2"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>'),
    back: svg('<path d="M15 5l-7 7 7 7"/>'),
    eye: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    edit: svg('<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13 7l4 4"/>'),
    trash: svg('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    chevron: svg('<path d="M9 6l6 6-6 6"/>'),
    moon: svg('<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5"/>'),
    check: svg('<path d="M5 12.500l4.500 4.500L19 7"/>')
  };
  const icon = (n) => ICONS[n] || '';

  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach((el) => { if (!el.firstChild) el.innerHTML = icon(el.dataset.icon); });
  }

  /* ---------- toast ---------- */
  function toast(message, kind) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => { el.classList.add('toast--out'); setTimeout(() => el.remove(), 250); }, kind === 'error' ? 5000 : 2600);
  }

  /* ---------- sheet (modal dialog) ---------- */
  function sheet(opts) {
    const root = document.getElementById('overlay-root');
    const previous = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML =
      '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '" tabindex="-1">' +
      '<div class="sheet__head"><h2>' + esc(opts.title) + '</h2>' +
      '<button type="button" class="icon-btn" data-sheet-close aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="sheet__body">' + opts.html + '</div></div>';
    root.appendChild(wrap);
    document.body.classList.add('no-scroll');
    const panel = wrap.querySelector('.sheet');
    let closed = false;
    let resolveFn;
    const done = new Promise((res) => { resolveFn = res; });

    function close(result) {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey, true);
      wrap.remove();
      if (!root.children.length) document.body.classList.remove('no-scroll');
      if (previous && previous.focus && document.contains(previous)) previous.focus();
      resolveFn(result);
    }
    function onKey(e) {
      if (e.key === 'Escape' && wrap === root.lastElementChild) { e.stopPropagation(); close(undefined); }
      if (e.key === 'Tab' && wrap === root.lastElementChild) {
        const f = panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey, true);
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap || e.target.closest('[data-sheet-close]')) close(undefined);
    });
    const ctx = { el: wrap, panel, close, done };
    if (opts.onMount) opts.onMount(ctx);
    const auto = panel.querySelector('[data-autofocus]');
    (auto || panel).focus();
    return ctx;
  }

  function confirmDialog(opts) {
    const html =
      '<p class="sheet__msg">' + esc(opts.message) + '</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn--ghost" data-confirm="no" data-autofocus>' + esc(opts.cancelLabel || 'Cancel') + '</button>' +
      '<button type="button" class="btn ' + (opts.danger ? 'btn--danger' : 'btn--primary') + '" data-confirm="yes">' + esc(opts.confirmLabel || 'Confirm') + '</button></div>';
    const s = sheet({
      title: opts.title, html,
      onMount(ctx) {
        ctx.el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-confirm]');
          if (b) ctx.close(b.dataset.confirm === 'yes');
        });
      }
    });
    return s.done.then((v) => v === true);
  }

  /* ---------- progress card ---------- */
  function progressBar(pct, label) {
    const w = Math.max(0, Math.min(100, pct));
    return '<div class="bar" role="progressbar" aria-label="' + esc(label) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(w) + '"><i style="width:' + w.toFixed(2) + '%"></i></div>';
  }

  function progressCard(o) {
    const unit = o.unit ? ' ' + esc(o.unit) : '';
    return '<article class="card pcard' + (o.key ? ' pcard--' + o.key : '') + '">' +
      '<h3>' + esc(o.label) + '</h3>' +
      '<p class="pcard__value"><strong data-count="' + (Number(o.actual) || 0) + '" data-dec="' + (o.dec || 0) + '">' + U.fmt(o.actual, o.dec || 0) + '</strong> <span>/ ' + U.fmt(o.target) + unit + '</span></p>' +
      '<div class="pcard__meta"><span class="muted">' + U.fmt(o.remaining, o.dec || 0) + ' left</span><span class="pct">' + U.fmtPct(o.pct) + '</span></div>' +
      progressBar(o.pct, o.label + ' progress') +
      (o.sub || '') + '</article>';
  }

  /* ---------- period selector ---------- */
  function periodSelector(current) {
    return '<div class="chips" role="group" aria-label="Period">' +
      C.PERIODS.map((p) => '<button type="button" class="chip' + (p === current ? ' is-on' : '') + '" data-act="period" data-value="' + p + '" aria-pressed="' + (p === current) + '">' + p + ' days</button>').join('') +
      '</div>';
  }

  /* ---------- surah label ---------- */
  function surahLabel(n) {
    const s = RMS.surahs.byNumber(n);
    return s ? '<span class="ar" lang="ar" dir="rtl">' + esc(s.ar) + '</span> ' + esc(s.en) : '<span class="muted">—</span>';
  }

  /* ---------- record card ---------- */
  function shortId(id) { return id.replace(/^rec_/, '').slice(-7); }

  function recordBody(r) {
    if (r.type === 'quran') {
      const p = calc.recordPages(r);
      return '<p class="rec__main">Pages <strong>' + r.startPage + '–' + r.endPage + '</strong> · ' + U.fmt(p) + ' pages · ' + U.fmt(p / 2, 1) + ' sheets</p>' +
        '<p class="rec__sub">' + surahLabel(r.startSurah) + ' <span class="muted">→</span> ' + surahLabel(r.endSurah) + '</p>';
    }
    if (r.type === 'zikr') {
      return '<p class="rec__main">' + C.ZIKR_KEYS.map((k) => C.ZIKR[k].label + ' <strong>' + U.fmt(r[k]) + '</strong>').join(' · ') + '</p>';
    }
    return '<p class="rec__main"><strong>Fasted</strong>' + (r.occasion ? ' · ' + esc(r.occasion) : '') + '</p>';
  }

  const TYPE_LABEL = { quran: "Qur'an", zikr: 'Zikr', fasting: 'Fasting' };

  function recordCard(r, opts) {
    opts = opts || {};
    return '<article class="card rec rec--' + r.type + '" data-id="' + esc(r.id) + '">' +
      '<div class="rec__head"><span class="tag tag--' + r.type + '">' + TYPE_LABEL[r.type] + '</span>' +
      '<span class="muted rec__when">' + (opts.hideDate ? '' : esc(U.fmtShortDate(r.date)) + ' · ') + esc(U.fmtTime(r.time)) + '</span></div>' +
      recordBody(r) +
      (r.notes ? '<details class="rec__notes"><summary>Notes</summary><p>' + esc(r.notes) + '</p></details>' : '') +
      '<div class="rec__foot"><span class="muted mono" title="Record ID">#' + esc(shortId(r.id)) + '</span>' +
      '<div class="rec__actions">' +
      '<button type="button" class="btn btn--sm btn--ghost" data-act="viewRecord" data-id="' + esc(r.id) + '" aria-label="View record">View</button>' +
      '<button type="button" class="btn btn--sm btn--ghost" data-act="editRecord" data-id="' + esc(r.id) + '" aria-label="Edit record">Edit</button>' +
      '<button type="button" class="btn btn--sm btn--ghost btn--danger-text" data-act="deleteRecord" data-id="' + esc(r.id) + '" aria-label="Delete record">Delete</button>' +
      '</div></div></article>';
  }

  /* ---------- compact activity row (Home) ---------- */
  function whenLabel(r) {
    const t = U.todayStr();
    const day = r.date === t ? 'Today' : r.date === U.addDays(t, -1) ? 'Yesterday' : U.fmtShortDate(r.date);
    return day + (r.time ? ', ' + U.fmtTime(r.time) : '');
  }

  function activityRow(r) {
    let title, sub, val;
    if (r.type === 'quran') {
      const p = calc.recordPages(r);
      title = "Qur'an reading"; sub = 'Pages ' + r.startPage + '\u2013' + r.endPage; val = U.fmt(p) + (p === 1 ? ' page' : ' pages');
    } else if (r.type === 'zikr') {
      const parts = C.ZIKR_KEYS.filter((k) => r[k]).map((k) => C.ZIKR[k].label);
      title = 'Zikr'; sub = parts.length === C.ZIKR_KEYS.length ? 'All categories' : (parts.join(', ') || 'No counts'); val = U.fmt(C.ZIKR_KEYS.reduce((n, k) => n + (r[k] || 0), 0));
    } else {
      title = 'Sunnah fasting'; sub = r.occasion || 'Voluntary day'; val = 'Fasted';
    }
    return '<li><button type="button" class="act act--' + r.type + '" data-act="viewRecord" data-id="' + esc(r.id) + '">' +
      '<span class="act__main"><b>' + esc(title) + '</b><small>' + esc(whenLabel(r)) + ' \u00b7 ' + esc(sub) + '</small></span>' +
      '<span class="act__val">' + esc(val) + '</span></button></li>';
  }

  function detailRows(r) {
    const rows = [['Type', TYPE_LABEL[r.type]], ['Record ID', r.id], ['Date', U.fmtDate(r.date)], ['Time', U.fmtTime(r.time) || '—']];
    if (r.type === 'quran') {
      const p = calc.recordPages(r);
      rows.push(['Start page', r.startPage], ['End page', r.endPage], ['Total pages', U.fmt(p)], ['Total sheets', U.fmt(p / 2, 1)],
        ['Juz equivalent', U.fmt(p / C.QURAN.PAGES_PER_JUZ, 2)], ['Khatm fraction', U.fmt(p / C.QURAN.PAGES_PER_KHATM, 3)]);
      const a = RMS.surahs.byNumber(r.startSurah), b = RMS.surahs.byNumber(r.endSurah);
      rows.push(['Start surah', a ? a.number + '. ' + a.en + ' (' + a.ar + ')' : '—'], ['End surah', b ? b.number + '. ' + b.en + ' (' + b.ar + ')' : '—']);
      if (r.endPage > C.QURAN.TRACKED_MAX) rows.push(['Note', 'Pages beyond ' + C.QURAN.TRACKED_MAX + ' are not counted toward the target.']);
    } else if (r.type === 'zikr') {
      C.ZIKR_KEYS.forEach((k) => rows.push([C.ZIKR[k].label, U.fmt(r[k])]));
    } else {
      rows.push(['Completed', 'Yes'], ['Occasion', r.occasion || '—']);
    }
    rows.push(['Notes', r.notes || '—'], ['Created', new Date(r.created_at).toLocaleString()], ['Last updated', new Date(r.updated_at).toLocaleString()]);
    return '<dl class="detail">' + rows.map((x) => '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>').join('') + '</dl>';
  }

  RMS.ui = { icon, hydrateIcons, toast, sheet, confirm: confirmDialog, progressBar, progressCard, periodSelector, surahLabel, recordCard, activityRow, whenLabel, detailRows, TYPE_LABEL };
})();
