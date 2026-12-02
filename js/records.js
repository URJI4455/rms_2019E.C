/* L3 — Record Validation & Management. The only place records are created, edited or deleted. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const C = RMS.CONFIG;
  const U = RMS.utils;
  const store = RMS.store;

  /** Strict non-negative integer parse. '' -> null, junk -> NaN. */
  function parseCount(v) {
    if (v === '' || v == null) return null;
    const s = String(v).trim();
    if (s === '') return null;
    return /^\d{1,9}$/.test(s) ? parseInt(s, 10) : NaN;
  }

  function validateCommon(input) {
    const errors = {};
    const out = {};
    if (!input.date) errors.date = 'Please choose a date.';
    else if (!U.isValidDate(input.date)) errors.date = 'That date is not valid.';
    else if (input.date > U.todayStr()) errors.date = 'Records cannot be dated in the future.';
    else out.date = input.date;
    if (input.time && !U.isValidTime(input.time)) errors.time = 'Enter a valid time.';
    else out.time = input.time || U.nowTime();
    return { errors, value: out };
  }

  function cleanNotes(v, errors) {
    const n = String(v || '').trim();
    if (n.length > C.NOTES_MAX) { errors.notes = 'Notes can be at most ' + C.NOTES_MAX + ' characters.'; return ''; }
    return n;
  }

  function validateQuran(input) {
    const errors = {};
    const s = parseCount(input.startPage), e = parseCount(input.endPage);
    const max = C.QURAN.MUSHAF_PAGES;
    if (s === null) errors.startPage = 'Enter the start page.';
    else if (Number.isNaN(s) || s < 1 || s > max) errors.startPage = 'Start page must be a whole number from 1 to ' + max + '.';
    if (e === null) errors.endPage = 'Enter the end page.';
    else if (Number.isNaN(e) || e < 1 || e > max) errors.endPage = 'End page must be a whole number from 1 to ' + max + '.';
    if (!errors.startPage && !errors.endPage) {
      if (e < s) errors.endPage = 'End page must be the same as or after the start page.';
      else if (s > C.QURAN.TRACKED_MAX) errors.startPage = 'Pages ' + (C.QURAN.TRACKED_MAX + 1) + '–' + max + ' are outside the tracked 600 pages.';
    }
    const notes = cleanNotes(input.notes, errors);
    if (Object.keys(errors).length) return { errors, value: null };
    const sn = parseCount(input.startSurah), en = parseCount(input.endSurah);
    return {
      errors,
      value: {
        type: 'quran', startPage: s, endPage: e,
        startSurah: sn >= 1 && sn <= 114 ? sn : null,
        endSurah: en >= 1 && en <= 114 ? en : null,
        notes
      }
    };
  }

  function validateZikr(input) {
    const errors = {};
    const vals = {};
    let anyFilled = false;
    C.ZIKR_KEYS.forEach((k) => {
      const n = parseCount(input[k]);
      if (n !== null) anyFilled = true;
      if (Number.isNaN(n)) errors[k] = 'Enter a whole number (0 or more).';
      vals[k] = n === null || Number.isNaN(n) ? 0 : n;
    });
    if (!anyFilled) errors.zikr = 'Enter at least one count (0 is allowed).';
    const notes = cleanNotes(input.notes, errors);
    if (Object.keys(errors).length) return { errors, value: null };
    return { errors, value: Object.assign({ type: 'zikr', notes }, vals) };
  }

  function validateFasting(input) {
    const errors = {};
    if (!input.completed) errors.completed = "Tick 'I fasted on this day' to record a fasting day.";
    const occasion = String(input.occasion || '').trim().slice(0, 80);
    const notes = cleanNotes(input.notes, errors);
    if (Object.keys(errors).length) return { errors, value: null };
    return { errors, value: { type: 'fasting', completed: true, occasion, notes } };
  }

  const VALIDATORS = { quran: validateQuran, zikr: validateZikr, fasting: validateFasting };
  function validate(type, input) { return VALIDATORS[type](input); }

  const all = () => store.state.records;
  const get = (id) => store.state.records.find((r) => r.id === id) || null;
  function hasFastingOn(date, excludeId) {
    return all().some((r) => r.type === 'fasting' && r.completed && r.date === date && r.id !== excludeId);
  }

  /** Create one record per populated section, atomically (all or nothing). */
  function createMany(common, values) {
    const now = new Date().toISOString();
    const created = values.map((v) => Object.assign({}, v, { id: U.uid(), date: common.date, time: common.time, created_at: now, updated_at: now }));
    store.mutate((next) => { created.forEach((r) => next.records.push(r)); });
    return created;
  }

  /** Replace an existing record in place (same id, same created_at) — never creates a duplicate. */
  function update(id, common, value) {
    const old = get(id);
    if (!old) throw new Error('That record no longer exists.');
    const updated = Object.assign({}, value, { id, date: common.date, time: common.time, created_at: old.created_at, updated_at: new Date().toISOString() });
    store.mutate((next) => { next.records = next.records.map((r) => (r.id === id ? updated : r)); });
    return updated;
  }

  function remove(id) {
    if (!get(id)) throw new Error('That record no longer exists.');
    store.mutate((next) => { next.records = next.records.filter((r) => r.id !== id); });
  }

  RMS.records = { validate, validateCommon, parseCount, all, get, hasFastingOn, createMany, update, remove };
})();
