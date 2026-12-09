/* Interaction on the hand-drawn map, in its 863 × 651 coordinates. */
(function () {
  'use strict';
  const places = {
    home: {
      name: '집', scenes: ['home'], dot: [110, 159],
      road: 'M355 351 C363 336 365 305 376 278 S401 239 402 215 Q401 206 388 202 C358 195 326 207 294 193 S246 160 225 144 Q230 148 218 132 L208 124 Q186 112 166 106 L128 94'
    },
    cafe: {
      name: '카페', scenes: ['cafe'], dot: [277, 249],
      road: 'M355 351 Q360 340 362 321 Q361 312 350 309 L312 301'
    },
    station: {
      name: '지하철 안', scenes: ['train'], dot: [468, 277],
      road: 'M355 351 Q385 354 415 350 L464 347'
    },
    school: {
      name: '학교', scenes: ['school'], dot: [689, 161],
      road: 'M355 351 Q494 346 621 349 L680 348 Q708 345 701 325 L689 295 Q684 285 681 275'
    },
    bus: {
      name: '버스 정류장', scenes: ['bus'], dot: [296, 580],
      road: 'M355 351 C266 350 223 381 195 422 Q190 429 181 433 C252 456 314 480 350 529 Q387 562 354 579 L326 587'
    }
  };
  const root = document.getElementById('view-map');
  const canvas = root.querySelector('.map-canvas');
  const svg = canvas.querySelector('svg');
  const artwork = svg.querySelector('.map-artwork');
  const marker = svg.querySelector('.map-walker');
  const tooltip = document.getElementById('map-tooltip');
  const count = document.getElementById('place-count');
  const hint = document.getElementById('place-hint');
  const completion = document.getElementById('exploration-done');
  const completionKey = 'colorOfTheDay.explorationPending';
  const links = [...svg.querySelectorAll('.place')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const footprints = Array.from({ length: 4 }, () => {
    const print = document.createElementNS(SVG_NS, 'path');
    print.setAttribute('d', 'M-4 0 C-4-2 -1-2 0-1 L0 1 C-1 2-4 2-4 0 Z M1-1.4 C4-2.8 5 .5 3 1.5 L1 1 Z');
    marker.append(print);
    return print;
  });
  let walk = null;
  let pendingInMemory = false;
  let artworkReady;

  function setCompletionPending(pending) {
    pendingInMemory = pending;
    try {
      if (pending) sessionStorage.setItem(completionKey, '1');
      else sessionStorage.removeItem(completionKey);
    } catch (error) { /* The current page can still show the completion. */ }
  }

  function isCompletionPending() {
    if (pendingInMemory) return true;
    try { return sessionStorage.getItem(completionKey) === '1'; }
    catch (error) { return false; }
  }

  function canShowCompletion() {
    return !document.hidden && !root.hidden && !root.inert && !document.getElementById('app').inert &&
      !document.querySelector('.space-transition, .memory-map-transition') &&
      !completion.open && isCompletionPending();
  }

  async function showCompletionWhenReady() {
    if (!canShowCompletion()) return;
    if (!artworkReady) {
      const image = new Image();
      image.src = artwork.dataset.src;
      artworkReady = image.decode?.().catch(() => {});
    }
    await artworkReady;
    if (!canShowCompletion()) return;

    let colors;
    try { colors = window.ColorDay.readSceneColors(); }
    catch (error) { return; }
    const total = Object.values(window.ColorDay.sceneCatalog).filter(scene => scene.ready).length;
    if (colors.size !== total) return;

    const swatches = [...colors.values()].map(({ color }) => {
      const swatch = document.createElement('span');
      swatch.style.backgroundColor = color;
      swatch.setAttribute('role', 'img');
      swatch.setAttribute('aria-label', color);
      return swatch;
    });
    completion.querySelector('.exploration-colors').replaceChildren(...swatches);
    completion.showModal();
    setCompletionPending(false);
  }

  window.ColorDay.queueExplorationCompletion = () => setCompletionPending(true);
  window.ColorDay.resetExplorationCompletion = () => {
    setCompletionPending(false);
    completion.querySelector('.exploration-colors').replaceChildren();
  };

  function showTip(link) {
    const bounds = canvas.getBoundingClientRect();
    const building = link.querySelector('polygon').getBoundingClientRect();

    tooltip.textContent = places[link.dataset.place].name + ' · 들어가기 →';
    tooltip.style.top = Math.max(40, building.top - bounds.top - 10) + 'px';
    tooltip.hidden = false;
    const halfWidth = tooltip.offsetWidth / 2;
    tooltip.style.left = Math.max(halfWidth, Math.min(bounds.width - halfWidth,
      building.left - bounds.left + building.width / 2)) + 'px';
  }

  function stopWalk() {
    if (!walk) return;
    cancelAnimationFrame(walk.frame);
    walk.link.removeAttribute('aria-busy');
    marker.setAttribute('hidden', '');
    walk = null;
  }

  function arrive() {
    const { link } = walk;
    link.removeAttribute('aria-busy');
    walk = null;
    window.ColorDay.navigate(link.getAttribute('href'), false, link);
    marker.setAttribute('hidden', '');
  }

  function walkTo(link) {
    const road = document.createElementNS(SVG_NS, 'path');
    road.setAttribute('d', places[link.dataset.place].road);
    const length = road.getTotalLength();
    const duration = Math.max(450, Math.min(1250, length * 3.3));
    let start = performance.now();
    let pausedAt;
    walk = {
      link,
      frame: 0,
      pause() {
        pausedAt = performance.now();
        cancelAnimationFrame(walk.frame);
      },
      resume() {
        if (pausedAt === undefined) return;
        start += performance.now() - pausedAt;
        pausedAt = undefined;
        walk.frame = requestAnimationFrame(step);
      }
    };
    link.setAttribute('aria-busy', 'true');
    tooltip.hidden = true;
    marker.removeAttribute('hidden');

    function step(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      const stride = 11;
      const currentStep = Math.floor(progress * length / stride);
      footprints.forEach((print, index) => {
        const distance = (currentStep - index) * stride;
        print.toggleAttribute('hidden', distance < 0);
        if (distance < 0) return;
        const point = road.getPointAtLength(distance);
        const ahead = road.getPointAtLength(distance + 1);
        const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
        const offset = (currentStep - index) % 2 === 0 ? 2.5 : -2.5;
        print.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle}) translate(0 ${offset}) scale(1.25)`);
        print.setAttribute('opacity', 1 - index * .12);
      });
      if (progress === 1) arrive();
      else walk.frame = requestAnimationFrame(step);
    }
    step(start);
  }

  links.forEach(link => {
    const progress = document.createElementNS(SVG_NS, 'g');
    progress.setAttribute('class', 'map-progress');
    progress.setAttribute('aria-hidden', 'true');
    progress.setAttribute('pointer-events', 'none');
    link.append(progress);

    link.addEventListener('pointerenter', () => { if (!walk) showTip(link); });
    link.addEventListener('pointerleave', () => {
      if (!link.matches(':focus-visible')) tooltip.hidden = true;
    });
    link.addEventListener('focus', () => { if (!walk) showTip(link); });
    link.addEventListener('blur', () => { tooltip.hidden = true; });
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.altKey || event.shiftKey || reducedMotion.matches) return;
      event.preventDefault();
      if (!walk) walkTo(link);
    });
  });

  function render(plannedId) {
    if (!artwork.hasAttribute('href')) artwork.setAttribute('href', artwork.dataset.src);
    let colors = new Map();
    try { colors = window.ColorDay.readSceneColors(); } catch (error) { /* Map browsing remains available. */ }
    const catalog = window.ColorDay.sceneCatalog;
    const memory = document.getElementById('memory-colors');
    memory.replaceChildren();
    for (const item of window.ColorDay.memoryColors.readSaved()) {
      const swatch = document.createElement('span');
      swatch.className = 'memory-dot';
      swatch.style.backgroundColor = item.color;
      swatch.setAttribute('role', 'img');
      swatch.setAttribute('aria-label', '기억 색 ' + item.color);
      memory.append(swatch);
    }

    links.forEach(link => {
      const place = places[link.dataset.place];
      const saved = place.scenes.map(id => colors.get(id)).filter(Boolean);
      const progress = link.querySelector('.map-progress');
      progress.replaceChildren(...saved.map((record, index) => {
        const swatch = document.createElementNS(SVG_NS, 'circle');
        swatch.setAttribute('cx', place.dot[0] + (index - (saved.length - 1) / 2) * 15);
        swatch.setAttribute('cy', place.dot[1]);
        swatch.setAttribute('r', 6);
        swatch.setAttribute('fill', record.color);
        swatch.setAttribute('stroke', '#687965');
        swatch.setAttribute('stroke-width', 1.25);
        return swatch;
      }));
      link.setAttribute('aria-label', place.name + ' 선택, ' + saved.length + ' / ' + place.scenes.length + ' 색 수집');
    });

    const total = Object.values(catalog).filter(scene => scene.ready).length;
    count.textContent = '오늘 모은 색 ' + colors.size + ' / ' + total;
    hint.textContent = plannedId
      ? catalog[plannedId].name + ' · 장면 그림을 준비하고 있어요.'
      : colors.size === total
        ? '모든 공간의 색을 모았어요.'
        : '장소를 선택해 보세요.';
  }

  window.ColorDay.renderMap = render;

  window.addEventListener('app:route', event => {
    stopWalk();
    tooltip.hidden = true;
    if (event.detail.view === 'map') {
      render(event.detail.plannedId);
      requestAnimationFrame(showCompletionWhenReady);
    }
  });
  window.addEventListener('app:map-transition-end', () => requestAnimationFrame(showCompletionWhenReady));
  window.addEventListener('pagehide', stopWalk);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) walk?.pause();
    else {
      walk?.resume();
      requestAnimationFrame(showCompletionWhenReady);
    }
  });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') stopWalk();
  });
  reducedMotion.addEventListener('change', () => {
    if (!walk || !reducedMotion.matches) return;
    cancelAnimationFrame(walk.frame);
    arrive();
  });
})();
