/* L5/L6 — Calculation & Progress Engine + module rules.
 * Stateless, deterministic pure functions. Every figure is derived from the saved records passed in. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const C = RMS.CONFIG;
  const U = RMS.utils;

  /* ---------- generic helpers ---------- */
  function compareNewestFirst(a, b) {
    return b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || '') || (b.created_at || '').localeCompare(a.created_at || '');
  }
  const sorted = (records) => records.slice().sort(compareNewestFirst);
  const ofType = (records, type) => records.filter((r) => r.type === type);
  const inRange = (date, range) => date >= range.start && date <= range.end;
  const within = (records, range) => (range ? records.filter((r) => inRange(r.date, range)) : records);

  /** Trailing rolling window: Today − (N−1) … Today  (decision for OD-02). */
  function periodRange(days, today) { return { start: U.addDays(today, -(days - 1)), end: today }; }
  /** 360-day operational cycle from the configured start date (decision for OD-01). */
  function cycleRange(settings) { return { start: settings.cycleStart, end: U.addDays(settings.cycleStart, C.OPERATIONAL_DAYS - 1) }; }

  /* ---------- Qur'an ---------- */
  /** Inclusive pages, counting only the tracked pages 1–600 (the last 4 Mushaf pages are outside the maths). */
  function trackedPages(start, end) {
    if (!Number.isInteger(start) || !Number.isInteger(end) || end < start) return 0;
    const s = Math.max(1, start), e = Math.min(C.QURAN.TRACKED_MAX, end);
    return e >= s ? e - s + 1 : 0;
  }
  const recordPages = (r) => trackedPages(r.startPage, r.endPage);

  function quranStats(records, range) {
    const rs = within(ofType(records, 'quran'), range);
    let pages = 0;
    const days = new Set();
    const surahs = new Set();
    rs.forEach((r) => {
      pages += recordPages(r);
      days.add(r.date);
      const a = r.startSurah, b = r.endSurah;
      if (a && b) { for (let n = Math.min(a, b); n <= Math.max(a, b); n++) surahs.add(n); }
      else if (a || b) surahs.add(a || b);
    });
    return {
      pages, sheets: pages / 2, juz: pages / C.QURAN.PAGES_PER_JUZ, khatms: pages / C.QURAN.PAGES_PER_KHATM,
      sessions: rs.length, activeDays: days.size, surahsCovered: surahs.size
    };
  }

  function quranAnnual(records, settings) {
    const s = quranStats(records, cycleRange(settings));
    const T = C.QURAN;
    return Object.assign(s, {
      target: T.TARGET_PAGES, juzTarget: T.TARGET_JUZ, khatmTarget: T.TARGET_KHATMS,
      remaining: Math.max(0, T.TARGET_PAGES - s.pages), pct: (s.pages / T.TARGET_PAGES) * 100
    });
  }

  function quranPeriod(records, days, today) {
    const s = quranStats(records, periodRange(days, today));
    const refPages = (C.QURAN.TARGET_PAGES / C.OPERATIONAL_DAYS) * days;
    return {
      days,
      actual: { pages: s.pages, sheets: s.sheets, juz: s.juz },
      reference: { pages: refPages, sheets: refPages / 2, juz: refPages / C.QURAN.PAGES_PER_JUZ },
      variance: s.pages - refPages,
      refPct: refPages ? (s.pages / refPages) * 100 : 0
    };
  }

  /* ---------- Zikr ---------- */
  function zikrSum(records, key, range) {
    return within(ofType(records, 'zikr'), range).reduce((t, r) => t + (Number(r[key]) || 0), 0);
  }
  function zikrAnnual(records, settings, key) {
    const cfg = C.ZIKR[key];
    const actual = zikrSum(records, key, cycleRange(settings));
    return { key, label: cfg.label, actual, target: cfg.target, daily: cfg.daily, remaining: Math.max(0, cfg.target - actual), pct: (actual / cfg.target) * 100 };
  }
  function zikrPeriod(records, key, days, today) {
    const cfg = C.ZIKR[key];
    const actual = zikrSum(records, key, periodRange(days, today));
    const ref = cfg.daily * days;
    return { key, days, actual, reference: ref, variance: actual - ref, refPct: ref ? (actual / ref) * 100 : 0 };
  }
  function zikrDaily(records, date, key) {
    const cfg = C.ZIKR[key];
    const actual = zikrSum(records, key, { start: date, end: date });
    return { key, actual, daily: cfg.daily, state: actual >= cfg.daily ? 'achieved' : actual > 0 ? 'partial' : 'none' };
  }

  /* ---------- Sunnah fasting ---------- */
  function fastingCount(records, range) {
    return within(ofType(records, 'fasting'), range).filter((r) => r.completed).length;
  }
  function fastingAnnual(records, settings) {
    const actual = fastingCount(records, cycleRange(settings));
    const T = C.FASTING.TARGET;
    return { actual, target: T, remaining: Math.max(0, T - actual), pct: (actual / T) * 100 };
  }
  function fastingPeriod(records, days, today) {
    const actual = fastingCount(records, periodRange(days, today));
    const ref = (C.FASTING.TARGET / C.OPERATIONAL_DAYS) * days;
    return { days, actual, reference: ref, variance: actual - ref, refPct: ref ? (actual / ref) * 100 : 0 };
  }

  /* ---------- combined views ---------- */
  /** One row per category for the selected period (kept separate — never merged into a composite score). */
  function periodRows(records, days, today) {
    const q = quranPeriod(records, days, today);
    const rows = [{ key: 'quran', label: "Qur'an pages", unit: 'pages', actual: q.actual.pages, reference: q.reference.pages, variance: q.variance, refPct: q.refPct, dec: 0 }];
    C.ZIKR_KEYS.forEach((k) => {
      const z = zikrPeriod(records, k, days, today);
      rows.push({ key: k, label: C.ZIKR[k].label, unit: '', actual: z.actual, reference: z.reference, variance: z.variance, refPct: z.refPct, dec: 0 });
    });
    const f = fastingPeriod(records, days, today);
    rows.push({ key: 'fasting', label: 'Sunnah fasting', unit: 'days', actual: f.actual, reference: f.reference, variance: f.variance, refPct: f.refPct, dec: 2 });
    return rows;
  }

  function dailyStatus(records, date) {
    const dayRange = { start: date, end: date };
    const q = quranStats(records, dayRange);
    return {
      date,
      quran: { pages: q.pages, sessions: q.sessions },
      zikr: C.ZIKR_KEYS.map((k) => zikrDaily(records, date, k)),
      fasting: fastingCount(records, dayRange) > 0
    };
  }

  /* ---------- history filtering ---------- */
  function historyRange(filter, today) {
    if (filter.range === 'custom') return { start: filter.from || '0000-01-01', end: filter.to || '9999-12-31' };
    return periodRange(Number(filter.range) || 7, today);
  }
  function filterHistory(records, filter, today) {
    const range = historyRange(filter, today);
    if (range.start > range.end) return [];
    let rs = within(records, range);
    if (filter.cat && filter.cat !== 'all') rs = ofType(rs, filter.cat);
    return sorted(rs);
  }
  function groupByDate(records) {
    const groups = [];
    const idx = new Map();
    records.forEach((r) => {
      if (!idx.has(r.date)) { const g = { date: r.date, quran: [], zikr: [], fasting: [] }; idx.set(r.date, g); groups.push(g); }
      idx.get(r.date)[r.type].push(r);
    });
    return groups;
  }

  RMS.calc = {
    compareNewestFirst, sorted, ofType, inRange, within, periodRange, cycleRange,
    trackedPages, recordPages, quranStats, quranAnnual, quranPeriod,
    zikrSum, zikrAnnual, zikrPeriod, zikrDaily,
    fastingCount, fastingAnnual, fastingPeriod,
    periodRows, dailyStatus, historyRange, filterHistory, groupByDate
  };
})();
