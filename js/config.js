/* RMS configuration — all fixed constants from the specification live here. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});

  RMS.CONFIG = Object.freeze({
    VERSION: 1,
    STORAGE_KEY: 'rms.v1',
    OPERATIONAL_DAYS: 360,
    PERIODS: [7, 30, 90, 180, 360], // no 2-day window, by specification
    QURAN: Object.freeze({
      TARGET_PAGES: 3600,
      PAGES_PER_KHATM: 600,
      PAGES_PER_JUZ: 20,
      TARGET_KHATMS: 6,
      TARGET_JUZ: 180,
      MUSHAF_PAGES: 604,
      TRACKED_MAX: 600 // last 4 Mushaf pages are excluded from the maths
    }),
    ZIKR: Object.freeze({
      salawat: Object.freeze({ key: 'salawat', label: 'Salawat', fullLabel: 'Salawat upon the Prophet ﷺ', target: 5400, daily: 15 }),
      subhanallah: Object.freeze({ key: 'subhanallah', label: 'SubhanAllah', fullLabel: 'Specified SubhanAllah', target: 3600, daily: 10 }),
      istighfar: Object.freeze({ key: 'istighfar', label: 'Istighfar', fullLabel: 'Istighfar', target: 10800, daily: 30 })
    }),
    ZIKR_KEYS: ['salawat', 'subhanallah', 'istighfar'],
    FASTING: Object.freeze({ TARGET: 12 }),
    OCCASIONS: ['Monday', 'Thursday', 'Ayyam al-Beed (White Days)', 'Ashura', 'Arafah', 'General voluntary day'],
    NOTES_MAX: 1000
  });
})();
