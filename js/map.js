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
      name: '지하철역', scenes: ['platform', 'train'], dot: [468, 277],
      road: 'M355 351 Q385 354 415 350 L464 347'
    }
  };
  const root = document.getElementById('view-map');
  const canvas = root.querySelector('.map-canvas');
  const svg = canvas.querySelector('svg');
  const artwork = svg.querySelector('.map-artwork');
  const marker = svg.querySelector('.map-walker');
  const tooltip = document.getElementById('map-tooltip');
  const status = document.getElementById('place-status');
  const links = [...svg.querySelectorAll('.place')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let walk = null;

  function showTip(link) {
    const bounds = canvas.getBoundingClientRect();
    const building = link.querySelector('polygon').getBoundingClientRect();

    tooltip.textContent = places[link.dataset.place].name + ' · 들어가기 →';
    tooltip.style.left = Math.max(70, Math.min(bounds.width - 70,
      building.left - bounds.left + building.width / 2)) + 'px';
    tooltip.style.top = Math.max(40, building.top - bounds.top - 10) + 'px';
    tooltip.hidden = false;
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
    const start = performance.now();
    walk = { link, frame: 0 };
    link.setAttribute('aria-busy', 'true');
    tooltip.hidden = true;
    marker.removeAttribute('hidden');

    function step(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      const point = road.getPointAtLength(progress * length);
      marker.setAttribute('transform', `translate(${point.x} ${point.y})`);
      if (progress === 1) arrive();
      else walk.frame = requestAnimationFrame(step);
    }
    step(start);
  }

  links.forEach(link => {
    const { dot } = places[link.dataset.place];
    const polygon = link.querySelector('polygon');
    const vertices = [...polygon.points];
    const lifted = artwork.cloneNode();
    lifted.setAttribute('class', 'map-building-art');
    lifted.style.clipPath = 'polygon(' + vertices.map(({ x, y }) =>
      `${x / 863 * 100}% ${y / 651 * 100}%`).join(', ') + ')';
    lifted.style.transformOrigin = `${dot[0]}px ${dot[1]}px`;
    link.prepend(lifted);

    const swatch = document.createElementNS(SVG_NS, 'circle');
    swatch.setAttribute('class', 'map-progress-dot');
    swatch.setAttribute('cx', dot[0]);
    swatch.setAttribute('cy', dot[1]);
    swatch.setAttribute('r', 5.5);
    swatch.setAttribute('stroke', '#fffdf5');
    swatch.setAttribute('stroke-width', 1.5);
    swatch.setAttribute('aria-hidden', 'true');
    swatch.setAttribute('pointer-events', 'none');
    swatch.setAttribute('hidden', '');
    link.append(swatch);

    link.addEventListener('pointerenter', () => { if (!walk) showTip(link); });
    link.addEventListener('pointerleave', () => { tooltip.hidden = true; });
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
    let colors = new Map();
    try { colors = window.ColorDay.readSceneColors(); } catch (error) { /* Map browsing remains available. */ }
    const catalog = window.ColorDay.sceneCatalog;
    const memory = document.getElementById('memory-colors');
    memory.replaceChildren();
    try {
      const record = JSON.parse(localStorage.getItem('colorOfTheDay.memorySelection') || 'null');
      if (Array.isArray(record?.colors)) record.colors.filter(item => /^#[0-9a-f]{6}$/i.test(item?.color)).slice(0, 2).forEach(item => {
        const swatch = document.createElement('span');
        swatch.className = 'memory-dot';
        swatch.style.backgroundColor = item.color;
        swatch.setAttribute('role', 'img');
        swatch.setAttribute('aria-label', '기억 색 ' + item.color);
        memory.append(swatch);
      });
    } catch (error) { /* Map browsing remains available. */ }

    links.forEach(link => {
      const place = places[link.dataset.place];
      const saved = place.scenes.map(id => colors.get(id)).filter(Boolean);
      const dot = link.querySelector('.map-progress-dot');
      dot.toggleAttribute('hidden', saved.length === 0);
      if (saved.length) dot.setAttribute('fill', saved[0].color);
      link.setAttribute('aria-label', place.name + ' 선택, ' + saved.length + ' / ' + place.scenes.length + ' 색 수집');
    });

    root.querySelectorAll('[data-planned-scene]').forEach(link => {
      const id = link.dataset.plannedScene;
      link.querySelector('span').hidden = catalog[id].ready;
      if (id === plannedId) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const total = Object.values(catalog).filter(scene => scene.ready).length;
    status.textContent = plannedId
      ? catalog[plannedId].name + ' · 장면 그림을 준비하고 있어요.'
      : colors.size
        ? '오늘 모은 색 ' + colors.size + ' / ' + total + ' · 다른 장소도 살펴보세요.'
        : '오늘 지나온 장소를 선택해 보세요.';
  }

  window.addEventListener('app:route', event => {
    stopWalk();
    tooltip.hidden = true;
    if (event.detail.view === 'map') render(event.detail.plannedId);
  });
  window.addEventListener('pagehide', stopWalk);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') stopWalk();
  });
  reducedMotion.addEventListener('change', () => {
    if (!walk || !reducedMotion.matches) return;
    cancelAnimationFrame(walk.frame);
    arrive();
  });
})();
