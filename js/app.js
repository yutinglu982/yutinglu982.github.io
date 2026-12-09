/* Single-document navigation. All views live in index.html. */
(function () {
  'use strict';
  const views = new Map([...document.querySelectorAll('.app-view')].map(view => [view.id.replace('view-', ''), view]));
  let lastHash = null;
  let previousView = null;
  let previousScene = null;
  let routeFrame = 0;

  function updateVisibility() {
    document.documentElement.classList.toggle('page-obscured', document.hidden);
  }
  document.addEventListener('visibilitychange', updateVisibility);
  updateVisibility();

  function canonicalHash(hash) {
    if (hash === '#explore') return '#explore-map';
    if (hash === '#scene/carriage' || hash === '#scene/platform') return '#scene/train';
    return hash;
  }

  function parse(hash) {
    if (hash === '#color') return { view: 'color' };
    if (hash === '#explore-map') return { view: 'map' };
    if (hash === '#report') return { view: 'report' };
    if (hash === '#results' || hash === '#results/compare') {
      return { view: 'results', comparing: hash === '#results/compare' };
    }
    const match = /^#scene\/([a-z]+)$/.exec(hash);
    if (match && Object.hasOwn(window.ColorDay.sceneCatalog, match[1])) {
      const sceneId = match[1];
      return window.ColorDay.sceneCatalog[sceneId].ready
        ? { view: 'scene', sceneId }
        : { view: 'map', plannedId: sceneId };
    }
    const id = hash.replace(/^#/, '');
    return { view: 'home', anchor: ['top', 'places', 'map', 'reality', 'final'].includes(id) ? id : 'top' };
  }

  function scrollHomeAnchor(anchor, instant = false) {
    const target = document.getElementById(anchor);
    if (anchor === 'top') window.scrollTo({ top: 0, behavior: 'instant' });
    else if (target) {
      target.classList.add('is-visible');
      target.scrollIntoView({ behavior: instant ? 'instant' : 'smooth', block: 'start' });
    }
  }

  function repeatHomeScroll(hash) {
    const state = parse(hash);
    if (state.view !== 'home' || views.get('home').hidden) return;
    cancelAnimationFrame(routeFrame);
    routeFrame = requestAnimationFrame(() => scrollHomeAnchor(state.anchor));
  }

  function route() {
    const hash = canonicalHash(location.hash) || '#top';
    if (location.hash && hash !== location.hash) history.replaceState(null, '', hash);
    if (hash === lastHash) return;
    lastHash = hash;
    const state = parse(hash);
    const changedView = previousView !== state.view ||
      (state.view === 'scene' && previousScene !== state.sceneId);
    document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
    views.forEach((element, name) => { element.hidden = name !== state.view; });
    document.body.dataset.view = state.view;
    document.title = state.view === 'color' ? '오늘의 색 선택 | Color of the Day'
      : state.view === 'map' ? '오늘의 길 | Color of the Day'
      : state.view === 'report' ? '오늘의 색 리포트 | Color of the Day'
      : state.view === 'scene' ? window.ColorDay.sceneCatalog[state.sceneId].name + ' | Color of the Day'
          : 'Color of the Day';
    window.dispatchEvent(new CustomEvent('app:route', { detail: state }));
    if (state.view !== 'home' && (state.view !== 'results' || changedView)) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    cancelAnimationFrame(routeFrame);
    routeFrame = requestAnimationFrame(() => {
      if (state.view === 'home') scrollHomeAnchor(state.anchor, changedView);
      const root = views.get(state.view);
      const heading = state.view === 'map'
        ? root.querySelector('.map-heading .brand')
        : root.querySelector('h1');
      if (changedView && heading) {
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    });
    previousView = state.view;
    previousScene = state.sceneId;
  }

  function navigate(hash, replace = false, trigger = null) {
    hash = canonicalHash(hash);
    if (hash === location.hash) {
      repeatHomeScroll(hash);
      return;
    }
    const commit = () => {
      history[replace ? 'replaceState' : 'pushState'](null, '', hash);
      if (hash === lastHash) repeatHomeScroll(hash);
      else route();
    };
    const current = parse(canonicalHash(location.hash));
    const next = parse(hash);
    if (window.ColorDay.introMapTransition?.(current, next, trigger, commit)) return;
    if (window.ColorDay.memoryMapTransition?.(current, next, trigger, commit)) return;
    if (window.ColorDay.spaceTransition?.(current, next, trigger, commit)) return;
    commit();
  }

  window.ColorDay = { navigate };
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('a');
    if (!link || link.hasAttribute('download') || link.target === '_blank') return;
    const href = link.getAttribute('href') || '';
    if (!/^#(?:top|places|map|reality|final|color|explore|explore-map|results(?:\/compare)?)$/.test(href)) {
      const scene = /^#scene\/([a-z]+)$/.exec(canonicalHash(href));
      if (!scene || !Object.hasOwn(window.ColorDay.sceneCatalog, scene[1])) return;
    }
    event.preventDefault();
    navigate(href, false, link);
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', route);
  window.addEventListener('pageshow', event => {
    if (event.persisted) { lastHash = null; route(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', route, { once: true });
  else route();
})();
