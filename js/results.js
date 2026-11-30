/* One palette for the record, fill animation, and comparison. */
(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const root = $("view-results");
  const actual = $("results-actual-colors");
  const memory = $("results-memory-colors");
  const report = $("view-report");
  const reportMemory = $("report-memory-colors");
  const reportColors = $("report-colors");
  const openReport = $("results-open-report");
  const reportHome = $("report-home");
  const compare = $("results-compare");
  const realityCompare = $("reality-compare");
  const review = $("results-review");
  const restartDay = $("restart-day");
  const restartError = $("restart-day-error");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const { savedKey, draftKey, readSaved } = window.ColorDay.memoryColors;
  const sceneKey = "colorOfTheDay.observedColors";
  const validColor = color => typeof color === "string" && /^#[a-f\d]{6}$/i.test(color);
  const formatTime = new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "short",
    timeStyle: "short"
  });
  let openCard = null;
  let pinnedCard = null;
  let realityExit = null;
  let fromReality = false;
  let showingResults = false;
  let timers = [];
  let pageFade = null;
  let detailListeners;
  let detailFrame = 0;

  function readMemory() {
    const saved = readSaved();
    return saved.length ? saved : window.ColorDay.readMemoryDraft();
  }

  function readActual() {
    try {
      const records = window.ColorDay.readSceneColors();
      const firstVisits = new Map();
      // Older versions stored several objects per scene. Keep their earliest
      // visit for ordering, even when the most recent object supplies the color.
      for (const item of JSON.parse(localStorage.getItem(sceneKey) || "[]")) {
        const id = item?.sceneId === "carriage" ? "train" : item?.sceneId;
        if (!records.has(id) || !validColor(item.color)) continue;
        const time = Date.parse(item.collectedAt || item.updatedAt);
        if (Number.isFinite(time) && time < (firstVisits.get(id) ?? Infinity)) {
          firstVisits.set(id, time);
        }
      }
      return [...records.values()].sort((a, b) =>
        (firstVisits.get(a.sceneId) ?? Infinity) - (firstVisits.get(b.sceneId) ?? Infinity)
      );
    } catch (error) {
      return [];
    }
  }

  function makeTile(record, index, row) {
    const remembered = row === memory || row === reportMemory;
    const reporting = row === reportColors || row === reportMemory;
    const tile = document.createElement("div");
    tile.className = "results-tile";
    const card = document.createElement("button");
    card.type = "button";
    card.className = "results-card";
    card.style.setProperty("--record-color", record.color);
    card.setAttribute("aria-expanded", "false");

    const note = document.createElement("div");
    note.id = `${row.id.replace(/-colors$/, "")}-note-${index}`;
    note.className = "results-note";
    card.setAttribute("aria-controls", note.id);

    const scene = window.ColorDay.sceneCatalog[record.sceneId];
    const place = record.place || scene?.name;
    const objectName = record.object || scene?.objectNames[record.objectId];
    const savedTime = [record.updatedAt, record.collectedAt]
      .map(value => typeof value === "string" || typeof value === "number" ? new Date(value) : null)
      .find(value => value && Number.isFinite(value.getTime()));
    card.setAttribute("aria-label", remembered
      ? `기억 속 색 ${index + 1} · ${record.color}`
      : [`${index + 1}번째 색`, place, objectName, record.color].filter(Boolean).join(" · "));
    const details = [];
    if (remembered) details.push("기억 속 색");
    else {
      if (place) details.push(`장소: ${place}`);
      if (objectName) details.push(`물품: ${objectName}`);
    }
    const colorDetail = `색상: ${record.color}`;
    const noteDetails = [...details];
    if (savedTime && !remembered) noteDetails.push(`시간: ${formatTime.format(savedTime)}`);
    if (!reporting) noteDetails.push(colorDetail);
    for (const detail of noteDetails) {
      const line = document.createElement("div");
      line.textContent = detail;
      note.append(line);
    }

    const circle = document.createElement("span");
    circle.className = "results-circle";
    card.append(circle);
    if (!reporting) {
      const inline = document.createElement("span");
      inline.className = "results-inline-details";
      inline.id = note.id + "-inline";
      card.setAttribute("aria-controls", note.id + " " + inline.id);
      for (const detail of [...(remembered ? [] : [place, objectName].filter(Boolean)), record.color]) {
        const line = document.createElement("span");
        line.textContent = detail;
        inline.append(line);
      }
      const rgb = record.color.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255)
        .map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
      const luminance = rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
      if (luminance < .55) inline.style.color = luminance <= .183 ? "#fff" : "#000";
      card.append(inline);
    }
    tile.append(card, note);
    return tile;
  }

  function renderRow(row, records) {
    row.replaceChildren(...records.map((record, index) => makeTile(record, index, row)));
    if (records.length) return;
    const empty = document.createElement("p");
    empty.className = "results-empty";
    empty.textContent = row === memory || row === reportMemory
      ? "저장한 기억 색이 없어요." : "아직 모은 색이 없어요.";
    row.append(empty);
  }

  function refresh() {
    renderRow(actual, readActual());
    renderRow(memory, readMemory());
    $("results-map").hidden = Boolean(actual.querySelector(".results-tile"));
  }

  function closeDetails() {
    if (!openCard) return;
    detailListeners?.abort();
    cancelAnimationFrame(detailFrame);
    detailFrame = 0;
    openCard.setAttribute("aria-expanded", "false");
    openCard.removeAttribute("aria-describedby");
    openCard = null;
  }

  function positionDetails() {
    if (!openCard) return;
    const note = openCard.nextElementSibling;
    const tile = openCard.parentElement.getBoundingClientRect();
    const panel = openCard.closest(".results-palette").getBoundingClientRect();
    const rows = openCard.closest(".results-rows").getBoundingClientRect();
    const gutter = 8;
    const width = note.offsetWidth;
    const center = tile.left + tile.width / 2;
    const left = Math.max(panel.left + gutter, Math.min(center - width / 2, panel.right - width - gutter));
    note.style.setProperty("--note-left", `${left - tile.left}px`);
    const top = report.contains(openCard)
      ? reportNoteTop(note, tile, panel, left, gutter) - tile.top
      : rows.bottom + gutter - tile.top;
    note.style.setProperty("--note-top", `${top}px`);
    note.style.setProperty("--note-arrow", `${Math.min(width - 14, Math.max(14, center - left))}px`);
  }

  function reportNoteTop(note, tile, panel, left, gutter) {
    const height = note.offsetHeight;
    const below = tile.bottom + gutter;
    const above = tile.top - height - gutter;
    const min = panel.top + gutter;
    const max = panel.bottom - height - gutter;
    const row = openCard.closest(".results-row");
    const other = (row.nextElementSibling || row.previousElementSibling).getBoundingClientRect();
    const overlapsHorizontally = left < other.right && left + note.offsetWidth > other.left;
    const ranges = overlapsHorizontally
      ? [[min, Math.min(max, other.top - height - 4)], [Math.max(min, other.bottom + 4), max]]
      : [[min, max]];

    for (const top of [below, above]) {
      if (ranges.some(([start, end]) => top >= start && top <= end)) return top;
    }
    // In the compact layout, keep the note inside the panel and clear of the other row.
    return ranges
      .filter(([start, end]) => start <= end)
      .map(([start, end]) => Math.max(start, Math.min(below, end)))
      .sort((a, b) => Math.abs(a - below) - Math.abs(b - below))[0]
      ?? Math.max(min, Math.min(below, max));
  }

  function queueDetailsPosition() {
    if (detailFrame) return;
    detailFrame = requestAnimationFrame(() => {
      detailFrame = 0;
      positionDetails();
    });
  }

  function showDetails(card) {
    closeDetails();
    openCard = card;
    openCard.setAttribute("aria-expanded", "true");
    if (root.contains(card) && root.classList.contains("is-comparing")) {
      openCard.setAttribute("aria-describedby", card.querySelector(".results-inline-details").id);
      return;
    }
    openCard.setAttribute("aria-describedby", openCard.nextElementSibling.id);
    positionDetails();
    detailListeners = new AbortController();
    const options = { passive: true, signal: detailListeners.signal };
    for (const viewport of [window, window.visualViewport]) {
      viewport?.addEventListener("resize", queueDetailsPosition, options);
      viewport?.addEventListener("scroll", queueDetailsPosition, options);
    }
    openCard.closest(".results-content")?.addEventListener("scroll", queueDetailsPosition, options);
  }

  function clearDetails() {
    pinnedCard = null;
    closeDetails();
  }

  function clearMotion() {
    timers.forEach(clearTimeout);
    timers = [];
    root.classList.remove("is-closing", "is-filling", "is-revealing");
    compare.disabled = false;
  }

  function canAnimate() {
    return !document.hidden && !motion.matches && Boolean(Element.prototype.animate);
  }

  function enterComparison(reveal) {
    root.classList.add("is-comparing");
    $("results-memory-row").hidden = false;
    $("results-actual-label").hidden = false;
    compare.hidden = true;
    review.hidden = false;
    if (reveal) root.classList.add("is-revealing");
  }

  for (const view of [root, report]) {
    view.addEventListener("click", event => {
      const card = event.target.closest(".results-card");
      const next = card === pinnedCard ? null : card;
      clearDetails();
      if (!next || compare.disabled || pageFade) return;
      pinnedCard = next;
      showDetails(next);
    });
    view.addEventListener("keydown", event => {
      if (event.key === "Escape") clearDetails();
    });
  }
  function fadeTo(source, button, hash, destination, view) {
    if (pageFade) return;
    clearDetails();
    if (!canAnimate()) {
      window.ColorDay.navigate(hash);
      return;
    }
    button.disabled = true;
    const exit = source.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 220, easing: "ease-in", fill: "forwards"
    });
    const transition = { exit, button, destination, view, hash, committing: false };
    pageFade = transition;
    exit.finished.then(() => {
      if (pageFade !== transition) return;
      transition.committing = true;
      window.ColorDay.navigate(hash);
    }, () => {});
  }

  openReport.addEventListener("click", () => {
    if (root.hidden) return;
    const source = root.classList.contains("is-comparing") ? root.querySelector(".results-content") : root;
    fadeTo(source, openReport, "#report",
      report.querySelector(".results-content"), "report");
  });
  reportHome.addEventListener("click", () => {
    fadeTo(report, reportHome, "#top", $("view-home"), "home");
  });

  realityCompare.addEventListener("click", () => {
    if (realityExit) return;
    if (!canAnimate()) {
      window.ColorDay.navigate("#results/compare");
      return;
    }
    realityCompare.disabled = true;
    const panel = $("reality").querySelector(".comparison-panel");
    const exit = panel.animate(
      [{ opacity: 1, transform: "none" }, { opacity: .35, transform: "translateY(-8px)" }],
      { duration: 250, easing: "ease", fill: "forwards" }
    );
    realityExit = exit;
    exit.finished.then(() => {
      if (realityExit !== exit) return;
      fromReality = true;
      window.ColorDay.navigate("#results/compare");
    }, () => {});
  });

  compare.addEventListener("click", () => {
    if (compare.disabled) return;
    if (openCard) {
      clearDetails();
      return;
    }
    clearDetails();
    if (!canAnimate() || !actual.querySelector(".results-tile")) {
      window.ColorDay.navigate("#results/compare");
      review.focus({ preventScroll: true });
      return;
    }
    clearMotion();
    compare.disabled = true;
    root.classList.add("is-closing");
    timers.push(setTimeout(() => {
      root.classList.add("is-filling");
      timers.push(setTimeout(() => window.ColorDay.navigate("#results/compare"), 425));
    }, 250));
  });

  review.addEventListener("click", () => {
    if (root.hidden || !root.classList.contains("is-comparing") || pageFade || restartDay.open) return;
    restartError.hidden = true;
    restartDay.showModal();
  });

  $("restart-day-no").addEventListener("click", () => restartDay.close());

  $("restart-day-yes").addEventListener("click", () => {
    if (!restartDay.open) return;
    try {
      sessionStorage.removeItem(draftKey);
      localStorage.removeItem(savedKey);
      localStorage.removeItem(sceneKey);
    } catch (error) {
      restartError.hidden = false;
      return;
    }
    clearDetails();
    window.ColorDay.resetMemoryPicker();
    window.ColorDay.resetSceneCollection();
    window.ColorDay.resetExplorationCompletion();
    window.ColorDay.renderMap();
    refresh();
    reportMemory.replaceChildren();
    reportColors.replaceChildren();
    restartDay.close();
    window.ColorDay.navigate("#top", true);
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    clearDetails();
    if (pageFade) window.ColorDay.navigate(pageFade.hash);
    else if (realityExit || root.classList.contains("is-closing")) {
      window.ColorDay.navigate("#results/compare");
    }
    clearMotion();
  });

  window.addEventListener("app:route", event => {
    const { view, comparing } = event.detail;
    clearDetails();
    if (pageFade) {
      const transition = pageFade;
      pageFade = null;
      transition.exit.cancel();
      transition.button.disabled = false;
      if (transition.committing && transition.view === view && canAnimate()) {
        transition.destination.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 300, easing: "ease-out"
        });
      }
    }
    if (realityExit) {
      realityExit.cancel();
      realityExit = null;
      realityCompare.disabled = false;
    }
    const reveal = comparing && fromReality;
    fromReality = false;
    if (view === "report") {
      renderRow(reportMemory, readMemory());
      renderRow(reportColors, readActual());
    }
    if (view !== "results") {
      if (showingResults) {
        clearMotion();
        showingResults = false;
      }
      return;
    }

    const animateComparison = comparing && showingResults &&
      root.classList.contains("is-filling") && canAnimate();
    clearMotion();
    if (!showingResults || !animateComparison) refresh();
    showingResults = true;

    if (comparing) {
      enterComparison(animateComparison || reveal);
      if (animateComparison) review.focus({ preventScroll: true });
      return;
    }

    root.classList.remove("is-comparing");
    $("results-memory-row").hidden = false;
    compare.hidden = false;
    review.hidden = true;
  });

  window.addEventListener("storage", event => {
    if (showingResults && [sceneKey, savedKey, null].includes(event.key)) {
      clearDetails();
      refresh();
    } else if (!report.hidden && [sceneKey, savedKey, null].includes(event.key)) {
      clearDetails();
      renderRow(reportMemory, readMemory());
      renderRow(reportColors, readActual());
    }
  });
})();
