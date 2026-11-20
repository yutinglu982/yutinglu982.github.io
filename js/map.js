/* Map interaction, scoped to the map view. */
(function () {
  'use strict';
  const places = {
    home: { name: '집', x: 12, y: 16, scene: 'home', scenes: ['home'], total: 2 },
    cafe: { name: '카페', x: 32, y: 31, scene: 'cafe', scenes: ['cafe'], total: 2 },
    station: { name: '지하철역', x: 54, y: 39, scene: 'platform', scenes: ['platform', 'carriage'], total: 4 }
  };
  const root = document.getElementById('view-map');
  const page = document.getElementById('map-page');
  const intro = document.getElementById('map-intro');
  const tooltip = document.getElementById('map-tooltip');
  const status = document.getElementById('place-status');
  const links = [...root.querySelectorAll('.place')];
  // Choosing a map location enters the scene directly; no redundant cancel button.
  document.getElementById('clear-place').hidden = true;
  let observations = [];

  function collected(place) {
    const valid = { home: ['lamp','plant'], cafe: ['lamp','cup'], platform: ['sign','suitcase'], carriage: ['bag','handle'] };
    return new Set(observations.filter(item => item && place.scenes.includes(item.sceneId)
      && valid[item.sceneId]?.includes(item.objectId) && /^#[0-9a-f]{6}$/i.test(item.color))
      .map(item => item.sceneId + ':' + item.objectId)).size;
  }
  function showTip(link) {
  const place = places[link.dataset.place];
  const canvas = root
    .querySelector(".map-canvas")
    .getBoundingClientRect();
  const building = link.getBoundingClientRect();

  tooltip.textContent = place.name + " · 들어가기 →";

  tooltip.style.left =
    Math.max(
      90,
      Math.min(
        canvas.width - 90,
        building.left - canvas.left + building.width / 2
      )
    ) + "px";

  tooltip.style.top =
    Math.max(40, building.top - canvas.top - 10) + "px";

  tooltip.hidden = false;
}
  document.getElementById('start-map').addEventListener('click', () => {
    window.ColorDay.navigate('#explore-map');
  });
  links.forEach(link => {
    link.addEventListener('pointerenter', () => showTip(link));
    link.addEventListener('pointerleave', () => { tooltip.hidden = true; });
    link.addEventListener('focus', () => showTip(link));
    link.addEventListener('blur', () => { tooltip.hidden = true; });
    link.addEventListener('click', event => {
      event.preventDefault();
      window.ColorDay.navigate('#scene/' + places[link.dataset.place].scene);
    });
  });
  function render() {
    observations = [];
    try { const data = JSON.parse(localStorage.getItem('colorOfTheDay.observedColors') || '[]'); if (Array.isArray(data)) observations = data; } catch (error) { /* Preserve storage if unavailable. */ }
    const memory = document.getElementById('memory-colors');
    memory.replaceChildren();
    try {
      const record = JSON.parse(localStorage.getItem('colorOfTheDay.memorySelection') || 'null');
      if (Array.isArray(record?.colors)) record.colors.filter(item => /^#[0-9a-f]{6}$/i.test(item?.color)).slice(0,2).forEach(item => {
        const dot = document.createElement('span'); dot.className = 'memory-dot'; dot.style.backgroundColor = item.color;
        dot.setAttribute('role','img'); dot.setAttribute('aria-label','기억 색 ' + item.color); memory.append(dot);
      });
    } catch (error) { /* Map browsing remains available. */ }
    let total = 0;
    links.forEach(link => {
      const place = places[link.dataset.place]; const count = collected(place); total += count;
      link.classList.toggle('is-visited', count > 0);
      link.classList.toggle('is-complete', count === place.total);
      link.setAttribute('aria-label', place.name + ' 선택, ' + count + ' / ' + place.total + ' 색 수집');
    });
    status.textContent = total ? '오늘 모은 색 ' + total + ' / 8 · 다른 장소도 살펴보세요.' : '오늘 지나온 장소를 선택해 보세요.';
  }
  window.addEventListener('app:route', event => {
    if (event.detail.view !== 'map') return;
    intro.hidden = event.detail.showMap;
    page.hidden = !event.detail.showMap;
    tooltip.hidden = true;
    render();
  });
})();
