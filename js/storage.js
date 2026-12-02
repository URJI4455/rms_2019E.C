/* L4 — Central Record Storage. Single source of truth, persisted to localStorage as one JSON document.
 * All writes are atomic: the whole next state is serialised and stored in one setItem call; on failure
 * the in-memory state is left untouched. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const C = RMS.CONFIG;
  const U = RMS.utils;

  function defaultSettings() {
    return { cycleStart: new Date().getFullYear() + '-01-01', subhanallahPhrase: '' };
  }

  function num(v) { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0; }

  /** Defensive normalisation of anything loaded from disk / imported. Returns null for unusable records. */
  function sanitizeRecord(r) {
    if (!r || typeof r !== 'object' || !U.isValidDate(r.date)) return null;
    const now = new Date().toISOString();
    const base = {
      id: typeof r.id === 'string' && r.id ? r.id : U.uid(),
      type: r.type,
      date: r.date,
      time: U.isValidTime(r.time) ? r.time : '',
      notes: typeof r.notes === 'string' ? r.notes.slice(0, C.NOTES_MAX) : '',
      created_at: typeof r.created_at === 'string' ? r.created_at : now,
      updated_at: typeof r.updated_at === 'string' ? r.updated_at : now
    };
    if (r.type === 'quran') {
      const s = Number(r.startPage), e = Number(r.endPage);
      if (!Number.isInteger(s) || !Number.isInteger(e) || s < 1 || e < s || e > C.QURAN.MUSHAF_PAGES) return null;
      const sn = Number(r.startSurah), en = Number(r.endSurah);
      return Object.assign(base, {
        startPage: s, endPage: e,
        startSurah: Number.isInteger(sn) && sn >= 1 && sn <= 114 ? sn : null,
        endSurah: Number.isInteger(en) && en >= 1 && en <= 114 ? en : null
      });
    }
    if (r.type === 'zikr') {
      return Object.assign(base, { salawat: num(r.salawat), subhanallah: num(r.subhanallah), istighfar: num(r.istighfar) });
    }
    if (r.type === 'fasting') {
      return Object.assign(base, { completed: r.completed !== false, occasion: typeof r.occasion === 'string' ? r.occasion.slice(0, 80) : '' });
    }
    return null;
  }

  function sanitizeState(raw) {
    const settings = Object.assign(defaultSettings(), raw && typeof raw.settings === 'object' && raw.settings ? raw.settings : {});
    if (!U.isValidDate(settings.cycleStart)) settings.cycleStart = defaultSettings().cycleStart;
    settings.subhanallahPhrase = typeof settings.subhanallahPhrase === 'string' ? settings.subhanallahPhrase.slice(0, 200) : '';
    const seen = new Set();
    const records = [];
    let dropped = 0;
    (raw && Array.isArray(raw.records) ? raw.records : []).forEach((r) => {
      const clean = sanitizeRecord(r);
      if (!clean || seen.has(clean.id)) { dropped++; return; }
      seen.add(clean.id);
      records.push(clean);
    });
    return { state: { records, settings }, dropped };
  }

  const store = {
    state: { records: [], settings: defaultSettings() },
    persistent: true,
    notice: '',
    listeners: [],

    load() {
      let raw = null;
      try { raw = window.localStorage.getItem(C.STORAGE_KEY); }
      catch (e) { this.persistent = false; this.notice = 'Browser storage is unavailable. Records will be lost when you close this page — use Settings → Export to keep a copy.'; return; }
      if (!raw) return;
      try {
        const res = sanitizeState(JSON.parse(raw));
        this.state = res.state;
        if (res.dropped) this.notice = res.dropped + ' unreadable record(s) were skipped while loading.';
      } catch (e) {
        try { window.localStorage.setItem(C.STORAGE_KEY + '.corrupt', raw); } catch (e2) { /* ignore */ }
        this.notice = 'Saved data could not be read, so a fresh start was made. The unreadable copy was kept under a backup key.';
      }
    },

    subscribe(fn) { this.listeners.push(fn); },
    emit() { this.listeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } }); },

    /** Apply a mutation to a copy of the state and persist it atomically. Throws if persisting fails. */
    mutate(fn) {
      const next = { records: this.state.records.slice(), settings: Object.assign({}, this.state.settings) };
      fn(next);
      if (this.persistent) {
        try { window.localStorage.setItem(C.STORAGE_KEY, JSON.stringify({ version: C.VERSION, records: next.records, settings: next.settings })); }
        catch (e) { throw new Error('Could not save to browser storage (it may be full or blocked). Nothing was changed.'); }
      }
      this.state = next;
      this.emit();
    },

    /** Replace everything with imported data. Returns {count, dropped}. */
    replaceAll(raw) {
      if (!raw || typeof raw !== 'object' || !Array.isArray(raw.records)) throw new Error('This file is not a valid RMS backup.');
      const res = sanitizeState(raw);
      this.mutate((next) => { next.records = res.state.records; next.settings = res.state.settings; });
      return { count: res.state.records.length, dropped: res.dropped };
    },

    clearAll() {
      this.mutate((next) => { next.records = []; next.settings = defaultSettings(); });
    }
  };

  RMS.store = store;
  RMS.defaultSettings = defaultSettings;
})();
