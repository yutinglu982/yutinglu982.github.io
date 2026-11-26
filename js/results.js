/* One palette for the record, fill animation, and comparison. */
(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const root = $("view-results");
  const actual = $("results-actual-colors");
  const memory = $("results-memory-colors");
  const report = $("view-report");
  const reportColors = $("report-colors");
  const openReport = $("results-open-report");
  const reportHome = $("report-home");
  const compare = $("results-compare");
  const realityCompare = $("reality-compare");
  const restart = $("results-restart");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const memoryKey = "colorOfTheDay.memorySelection";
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
  let animations = [];
  let pageFade = null;

  function readMemory() {
    try {
      const { colors } = JSON.parse(localStorage.getItem(memoryKey)) || {};
      return Array.isArray(colors)
        ? colors.filter(item => validColor(item?.color)).slice(0, 2) : [];
    } catch (error) {
      return [];
    }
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
    const remembered = row === memory;
    const reporting = row === reportColors;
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
      if (savedTime) details.push(`시간: ${formatTime.format(savedTime)}`);
    }
    if (!reporting) details.push(`색상: ${record.color}`);
    for (const detail of details) {
      const line = document.createElement("div");
      line.textContent = detail;
      note.append(line);
    }

    const circle = document.createElement("span");
    circle.className = "results-circle";
    card.append(circle);
    tile.append(card, note);
    tile.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse" && (reporting || root.classList.contains("is-comparing")) && !pinnedCard) {
        showDetails(card);
      }
    });
    tile.addEventListener("pointerleave", () => {
      if (!pinnedCard && openCard === card) closeDetails();
    });
    return tile;
  }

  function renderRow(row, records) {
    row.replaceChildren(...records.map((record, index) => makeTile(record, index, row)));
    if (records.length) return;
    const empty = document.createElement("p");
    empty.className = "results-empty";
    empty.textContent = row === memory ? "저장한 기억 색이 없어요." : "아직 모은 색이 없어요.";
    row.append(empty);
  }

  function refresh() {
    renderRow(actual, readActual());
    renderRow(memory, readMemory());
    $("results-map").hidden = Boolean(actual.querySelector(".results-tile"));
  }

  function closeDetails() {
    if (!openCard) return;
    openCard.setAttribute("aria-expanded", "false");
    openCard.removeAttribute("aria-describedby");
    openCard = null;
  }

  function positionDetails() {
    if (!openCard) return;
    const note = openCard.nextElementSibling;
    const tile = openCard.parentElement.getBoundingClientRect();
    const gutter = 10;
    const viewport = window.visualViewport;
    const leftEdge = viewport?.offsetLeft ?? 0;
    const topEdge = viewport?.offsetTop ?? 0;
    const rightEdge = leftEdge + (viewport?.width ?? document.documentElement.clientWidth);
    const bottomEdge = topEdge + (viewport?.height ?? window.innerHeight);
    const width = note.offsetWidth;
    const height = note.offsetHeight;
    const center = tile.left + tile.width / 2;
    const left = Math.max(leftEdge + gutter, Math.min(center - width / 2, rightEdge - width - gutter));
    const below = tile.bottom + 7;
    const above = tile.top - height - 18;
    const preferAbove = below + height > bottomEdge - gutter &&
      tile.top - topEdge > bottomEdge - tile.bottom;
    const top = Math.max(topEdge + gutter, Math.min(preferAbove ? above : below, bottomEdge - height - gutter));
    note.style.setProperty("--note-left", `${left - tile.left}px`);
    note.style.setProperty("--note-top", `${top - tile.top}px`);
    note.style.setProperty("--note-arrow", `${Math.min(width - 14, Math.max(14, center - left))}px`);
    note.classList.toggle("is-above", preferAbove);
  }

  function showDetails(card) {
    closeDetails();
    openCard = card;
    openCard.setAttribute("aria-expanded", "true");
    openCard.setAttribute("aria-describedby", openCard.getAttribute("aria-controls"));
    positionDetails();
  }

  function clearDetails() {
    pinnedCard = null;
    closeDetails();
  }

  function clearMotion() {
    timers.forEach(clearTimeout);
    animations.forEach(animation => animation.cancel());
    timers = [];
    animations = [];
    root.classList.remove("is-closing", "is-filling", "is-revealing");
    compare.disabled = false;
  }

  function canAnimate() {
    return !motion.matches && Boolean(Element.prototype.animate);
  }

  function enterComparison(animate) {
    const tiles = [...actual.querySelectorAll(".results-tile")];
    const starts = animate ? tiles.map(tile => tile.getBoundingClientRect()) : [];
    root.classList.add("is-comparing");
    $("results-memory-row").hidden = false;
    $("results-actual-label").hidden = false;
    compare.hidden = true;
    restart.hidden = false;
    $("results-report-action").hidden = false;
    if (!animate) return;

    root.classList.add("is-revealing");
    tiles.forEach((tile, index) => {
      const old = starts[index];
      const end = tile.getBoundingClientRect();
      animations.push(tile.animate([
        {
          transformOrigin: "top left",
          transform: `translate(${old.left - end.left}px, ${old.top - end.top}px) scale(${old.width / end.width})`
        },
        { transformOrigin: "top left", transform: "none" }
      ], { duration: 520, easing: "cubic-bezier(.25,.7,.25,1)" }));
    });
    restart.focus({ preventScroll: true });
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
  window.addEventListener("resize", positionDetails);
  window.addEventListener("scroll", positionDetails, { passive: true });
  window.visualViewport?.addEventListener("resize", positionDetails);
  window.visualViewport?.addEventListener("scroll", positionDetails);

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
    const transition = { exit, button, destination, view, committing: false };
    pageFade = transition;
    exit.finished.then(() => {
      if (pageFade !== transition) return;
      transition.committing = true;
      window.ColorDay.navigate(hash);
    }, () => {});
  }

  openReport.addEventListener("click", () => {
    if (!root.classList.contains("is-comparing") || root.hidden) return;
    fadeTo(root, openReport, "#report", report, "report");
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
    clearDetails();
    if (!canAnimate() || !actual.querySelector(".results-tile")) {
      window.ColorDay.navigate("#results/compare");
      restart.focus({ preventScroll: true });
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

  restart.addEventListener("click", () => {
    if (!window.confirm("저장한 기억 색과 오늘 모은 색을 지우고 처음부터 다시 시작할까요?")) return;
    try {
      localStorage.removeItem(memoryKey);
      localStorage.removeItem(sceneKey);
    } catch (error) {
      $("results-error").textContent = "색 기록을 지우지 못했어요. 저장 설정을 확인해 주세요.";
      return;
    }
    window.ColorDay.navigate("#top", true);
  });

  window.addEventListener("app:route", event => {
    const { view, comparing } = event.detail;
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
      clearDetails();
      renderRow(reportColors, readActual());
    }
    if (view !== "results") {
      if (showingResults) {
        clearDetails();
        clearMotion();
        showingResults = false;
      }
      return;
    }

    const animateComparison = comparing && showingResults &&
      root.classList.contains("is-filling") && canAnimate();
    clearDetails();
    clearMotion();
    $("results-error").textContent = "";
    if (!showingResults || !animateComparison) refresh();
    showingResults = true;

    if (comparing) {
      enterComparison(animateComparison);
      if (reveal) {
        root.classList.add("is-revealing");
        for (const circle of actual.querySelectorAll(".results-circle")) {
          animations.push(circle.animate(
            [{ transform: "scale(1)" }, { transform: "scale(3.65)" }],
            { duration: 420, easing: "cubic-bezier(.4,0,.2,1)" }
          ));
        }
      }
      return;
    }

    root.classList.remove("is-comparing");
    $("results-memory-row").hidden = true;
    $("results-actual-label").hidden = true;
    compare.hidden = false;
    restart.hidden = true;
    $("results-report-action").hidden = true;
    if (canAnimate()) {
      [...actual.querySelectorAll(".results-tile")].forEach((tile, index) => {
        animations.push(tile.animate(
          [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
          { duration: 320, delay: index * 125, easing: "ease-out", fill: "backwards" }
        ));
      });
    }
  });

  window.addEventListener("storage", event => {
    if (showingResults && [sceneKey, memoryKey, null].includes(event.key)) {
      clearDetails();
      refresh();
    } else if (!report.hidden && [sceneKey, null].includes(event.key)) {
      clearDetails();
      renderRow(reportColors, readActual());
    }
  });
})();
