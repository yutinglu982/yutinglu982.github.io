/* Single-document navigation. All views live in index.html. */
(function () {
  'use strict';
  const views = new Map([...document.querySelectorAll('.app-view')].map(view => [view.id.replace('view-', ''), view]));
  let lastHash = null;
  let previousView = null;
  const sceneNames = { home: '방', cafe: '카페', platform: '지하철역', carriage: '지하철 안' };

  function parse(hash) {
    if (hash === '#color') return { view: 'color' };
    if (hash === '#explore' || hash === '#explore-map') return { view: 'map', showMap: hash === '#explore-map' };
    const match = /^#scene\/(home|cafe|platform|carriage)$/.exec(hash);
    if (match) return { view: 'scene', sceneId: match[1] };
    const id = hash.replace(/^#/, '');
    return { view: 'home', anchor: ['top', 'places', 'map', 'reality', 'final'].includes(id) ? id : 'top' };
  }

  function route() {
    const hash = location.hash || '#top';
    if (hash === lastHash) return;
    lastHash = hash;
    const state = parse(hash);
    const changedView = previousView !== state.view;
    document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
    views.forEach((element, name) => { element.hidden = name !== state.view; });
    document.body.dataset.view = state.view;
    document.title = state.view === 'color' ? '오늘의 색 선택 | Color of the Day'
      : state.view === 'map' ? '오늘의 길 | Color of the Day'
      : state.view === 'scene' ? sceneNames[state.sceneId] + ' | Color of the Day'
      : 'Color of the Day';
    window.dispatchEvent(new CustomEvent('app:route', { detail: state }));
    if (state.view !== 'home') window.scrollTo({ top: 0, behavior: 'instant' });
    requestAnimationFrame(() => {
      if (state.view === 'home') {
        const target = document.getElementById(state.anchor);
        if (state.anchor === 'top') window.scrollTo({ top: 0, behavior: 'instant' });
        else if (target) {
          target.classList.add('is-visible');
          target.scrollIntoView({ behavior: changedView ? 'instant' : 'smooth', block: 'start' });
        }
      }
      const root = views.get(state.view);
      const heading = state.view === 'map'
        ? root.querySelector(state.showMap ? '.map-heading .brand' : '#intro-title')
        : root.querySelector('h1');
      if (changedView && heading) {
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    });
    previousView = state.view;
  }

  function navigate(hash, replace = false) {
    if (hash === location.hash) return;
    history[replace ? 'replaceState' : 'pushState'](null, '', hash);
    route();
  }

  window.ColorDay = { navigate };
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('a');
    if (!link || link.hasAttribute('download') || link.target === '_blank') return;
    const href = link.getAttribute('href') || '';
    if (!/^#(?:top|places|map|reality|final|color|explore|explore-map|scene\/(?:home|cafe|platform|carriage))$/.test(href)) return;
    event.preventDefault();
    navigate(href);
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', route);
  window.addEventListener('pageshow', () => {
    if (document.readyState !== 'loading') { lastHash = null; route(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', route, { once: true });
  else route();
})();
