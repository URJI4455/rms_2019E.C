/* RMS utilities — dates (local, ISO "YYYY-MM-DD"), formatting, escaping, ids. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});

  const pad = (n) => String(n).padStart(2, '0');
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayStr() { return toISO(new Date()); }
  function nowTime() { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }

  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3], 12);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
    return d;
  }
  function isValidDate(s) { return !!parseDate(s); }
  function isValidTime(s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(s || ''); }
  function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return toISO(d); }
  function daysBetween(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }

  function fmtDate(s) {
    const d = parseDate(s);
    if (!d) return s || '';
    return DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function fmtShortDate(s) {
    const d = parseDate(s);
    return d ? d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() : s || '';
  }
  function fmtTime(t) {
    if (!isValidTime(t)) return '';
    const parts = t.split(':').map(Number);
    return ((parts[0] % 12) || 12) + ':' + pad(parts[1]) + ' ' + (parts[0] >= 12 ? 'PM' : 'AM');
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  const formatters = {};
  function fmt(n, d) {
    d = d || 0;
    n = Number(n) || 0;
    if (Math.abs(n) < 1e-9) n = 0;
    const f = 10 ** d;
    n = Math.round((n + Number.EPSILON * Math.sign(n)) * f) / f;
    if (Object.is(n, -0)) n = 0;
    formatters[d] = formatters[d] || new Intl.NumberFormat('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
    return formatters[d].format(n);
  }
  function fmtFixed(n, d) {
    n = Number(n) || 0;
    if (Math.abs(n) < 1e-9) n = 0;
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);
  }
  function fmtSigned(n, d) {
    n = Number(n) || 0;
    if (Math.abs(n) < 1e-9) return '0';
    return (n > 0 ? '+' : '−') + fmt(Math.abs(n), d);
  }
  function fmtPct(p) { return fmt(p, 1) + '%'; }

  function uid() {
    return 'rec_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  RMS.utils = { pad, toISO, todayStr, nowTime, parseDate, isValidDate, isValidTime, addDays, daysBetween,
    fmtDate, fmtShortDate, fmtTime, esc, fmt, fmtFixed, fmtSigned, fmtPct, uid };
})();
