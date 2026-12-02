/* App shell extras: theme, install prompt, service worker, hero date / time-of-day / parallax. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const A = (RMS.actions = RMS.actions || {});
  const KEY = 'rms.theme';
  const root = document.documentElement;
  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- theme ---------- */
  function pref() { try { return localStorage.getItem(KEY) || 'system'; } catch (e) { return 'system'; } }
  function resolved(p) { return p === 'dark' || (p === 'system' && mq && mq.matches) ? 'dark' : 'light'; }
  function applyTheme() {
    const r = resolved(pref());
    root.setAttribute('data-theme', r);
    const btn = document.querySelector('[data-act="toggleTheme"]');
    if (btn) {
      const ico = btn.querySelector('.nav-ico'), label = btn.querySelector('span:last-child');
      if (ico && RMS.ui) ico.innerHTML = RMS.ui.icon(r === 'dark' ? 'sun' : 'moon');
      if (label) label.textContent = r === 'dark' ? 'Light mode' : 'Dark mode';
    }
  }
  function setTheme(p) { try { localStorage.setItem(KEY, p); } catch (e) { /* storage blocked: applies for this session only */ } applyTheme(); }
  RMS.theme = { pref, set: setTheme };
  if (mq && mq.addEventListener) mq.addEventListener('change', applyTheme);
  A.toggleTheme = () => { setTheme(resolved(pref()) === 'dark' ? 'light' : 'dark'); if (RMS.app) RMS.app.render(); };
  A.theme = (el) => { setTheme(el.dataset.value); if (RMS.app) RMS.app.render(); };

  /* ---------- install ---------- */
  let deferred = null;
  const standalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  RMS.pwa = { isStandalone: standalone, canPrompt: () => !!deferred };

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', () => { deferred = null; if (RMS.ui) RMS.ui.toast('RMS installed on this device'); });

  A.installApp = async () => {
    const ui = RMS.ui;
    if (standalone()) { ui.toast('RMS is already installed'); return; }
    if (deferred) {
      deferred.prompt();
      try { await deferred.userChoice; } catch (e) { /* dismissed */ }
      deferred = null;
      return;
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    ui.sheet({
      title: 'Install RMS',
      html: !secure
        ? '<p class="sheet__msg">Installing needs a secure address. Open RMS through https:// (for example GitHub Pages or Netlify), then try again.</p>'
        : '<ol class="steps">' + (ios
          ? '<li>Tap the <b>Share</b> button in Safari.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>. RMS now opens full screen from your app screen.</li>'
          : '<li>Open your browser menu.</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Confirm. RMS now opens full screen from your app screen.</li>') + '</ol>'
    });
  };

  /* ---------- service worker ---------- */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* offline support unavailable */ }); });
  }

  /* ---------- hero: date, time of day, parallax ---------- */
  function refreshHero() {
    const d = new Date();
    const pill = document.getElementById('heroDate');
    if (pill) pill.textContent = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    const h = d.getHours();
    root.setAttribute('data-time', h >= 4 && h < 7 ? 'dawn' : h < 16 ? 'day' : h < 19 ? 'dusk' : 'night');
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshHero(); });

  const art = document.getElementById('heroArt');
  if (art && !reduce) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        art.style.transform = 'translate3d(0,' + (Math.min(window.scrollY, 420) * 0.25).toFixed(1) + 'px,0)';
        ticking = false;
      });
    }, { passive: true });
  }

  applyTheme();
  refreshHero();
})();
