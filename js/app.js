/* App shell: state, hash router, global event delegation, record actions (view / edit / delete). */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});
  const U = RMS.utils, ui = RMS.ui, R = RMS.records;
  const A = (RMS.actions = RMS.actions || {});
  RMS.changeHandlers = RMS.changeHandlers || {};

  RMS.state = {
    period: 7,
    returnTo: '#/home',
    history: { cat: 'all', range: 7, from: '', to: '' },
    quranHist: { cat: 'quran', range: 7, from: '', to: '' }
  };

  const FORM_ROUTES = ['record', 'settings'];
  let prev = { name: '', hash: '' };
  let lastRoute = '';

  function parseRoute() {
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('/');
    const name = RMS.views[parts[0]] ? parts[0] : 'home';
    return { name, arg: parts[1] ? decodeURIComponent(parts[1]) : '', hash: location.hash || '#/home' };
  }

  const HERO = {
    home: ['Consistent worship.\nA peaceful life.', 'Track your journey, stay consistent, and draw closer to Allah.'],
    quran: ["Qur'an", 'Your reading, page by page.'],
    zikr: ['Zikr & Fasting', 'Remembrance and voluntary fasts.'],
    history: ['History', 'Everything you have recorded.'],
    record: ['', 'Save today\u2019s worship.'],
    settings: ['Settings', 'Make RMS yours.']
  };

  function titleFor(route) {
    if (route.name === 'record') return route.arg ? 'Edit Record' : 'New Record';
    return RMS.views[route.name].title;
  }

  function render(opts) {
    opts = opts || {};
    const route = parseRoute();
    const view = RMS.views[route.name];
    const main = document.getElementById('main');
    const key = route.name + '/' + route.arg;
    const sameRoute = key === lastRoute;
    const y = window.scrollY;
    main.innerHTML = view.render(route.arg);
    if (view.mount) view.mount(main, route.arg);
    lastRoute = key;

    const hero = HERO[route.name] || ['', ''];
    const heroTitle = route.name === 'record' ? titleFor(route) : hero[0];
    const h1 = document.getElementById('screenTitle');
    h1.innerHTML = heroTitle.split('\n').map((l) => '<span>' + U.esc(l) + '</span>').join('');
    document.getElementById('heroSub').textContent = route.name === 'record' && route.arg ? 'Update this entry.' : hero[1];
    document.getElementById('hero').classList.toggle('hero--home', route.name === 'home');
    document.body.dataset.route = route.name;
    if (route.name !== 'home') RMS.state.homeAnimated = false;
    document.title = titleFor(route) + ' — RMS';
    document.getElementById('backBtn').hidden = FORM_ROUTES.indexOf(route.name) === -1;
    document.querySelectorAll('a[data-route]').forEach((a) => {
      if (a.dataset.route === route.name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (sameRoute && opts.keepScroll) window.scrollTo(0, y);
    else { window.scrollTo(0, 0); if (!opts.silent) main.focus({ preventScroll: true }); }
  }

  function onRoute() {
    const r = parseRoute();
    if (FORM_ROUTES.indexOf(r.name) !== -1 && FORM_ROUTES.indexOf(prev.name) === -1) RMS.state.returnTo = prev.hash || '#/home';
    prev = { name: r.name, hash: r.hash };
    render();
  }

  RMS.app = {
    render: () => render({ keepScroll: true, silent: true }),
    goBack() { location.hash = RMS.state.returnTo || '#/home'; if (location.hash === prev.hash) render(); }
  };

  /* ----- record actions ----- */
  function closeSheetOf(el) {
    const ov = el.closest('.overlay');
    if (ov) { const b = ov.querySelector('[data-sheet-close]'); if (b) b.click(); }
  }

  A.back = () => RMS.app.goBack();
  A.settings = () => { location.hash = '#/settings'; };
  A.period = (el) => { RMS.state.period = Number(el.dataset.value); RMS.app.render(); };

  A.viewRecord = (el) => {
    const r = R.get(el.dataset.id);
    if (!r) return;
    ui.sheet({
      title: ui.TYPE_LABEL[r.type] + ' record',
      html: ui.detailRows(r) +
        '<div class="btn-row"><button type="button" class="btn btn--ghost" data-act="editRecord" data-id="' + U.esc(r.id) + '">Edit</button>' +
        '<button type="button" class="btn btn--danger" data-act="deleteRecord" data-id="' + U.esc(r.id) + '">Delete</button></div>'
    });
  };

  A.editRecord = (el) => {
    const id = el.dataset.id;
    if (!R.get(id)) return;
    closeSheetOf(el);
    location.hash = '#/record/' + encodeURIComponent(id);
  };

  A.deleteRecord = async (el) => {
    const id = el.dataset.id;
    if (!R.get(id)) return;
    closeSheetOf(el);
    const ok = await ui.confirm({
      title: 'Delete this record?',
      message: 'This permanently removes the entry and adjusts your accumulated progress everywhere. This cannot be undone.',
      confirmLabel: 'Delete', cancelLabel: 'Keep it', danger: true
    });
    if (!ok) return;
    try { R.remove(id); ui.toast('Record deleted'); } catch (e) { ui.toast(e.message, 'error'); }
  };

  /* ----- global delegation ----- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = A[el.dataset.act];
    if (!fn) return;
    e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-change]');
    if (!el) return;
    const fn = RMS.changeHandlers[el.dataset.change];
    if (fn) fn(el, e);
  });

  /* ----- boot ----- */
  function boot() {
    RMS.store.load();
    ui.hydrateIcons(document);
    RMS.store.subscribe(() => { if (parseRoute().name !== 'record') render({ keepScroll: true, silent: true }); });
    window.addEventListener('hashchange', onRoute);
    onRoute();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
