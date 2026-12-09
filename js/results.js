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
  const makeKeepsake = $("report-make-card");
  const keepsake = $("report-keepsake");
  const keepsakeCard = keepsake.querySelector(".keepsake-card");
  const keepsakeColors = keepsake.querySelector(".keepsake-colors");
  const keepsakeFlight = keepsake.querySelector(".keepsake-flight");
  const keepsakeDate = keepsake.querySelector("time");
  const keepsakeActions = keepsake.querySelector(".keepsake-actions");
  const keepsakeError = keepsake.querySelector(".keepsake-error");
  const saveKeepsake = $("keepsake-save");
  const closeKeepsake = $("keepsake-close");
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
  let reportMorph = null;
  let detailListeners;
  let detailFrame = 0;
  let keepsakeSession;
  let keepsakeAnimations = [];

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

  function renderReport() {
    const remembered = readMemory();
    const observed = readActual();
    renderRow(reportMemory, remembered);
    renderRow(reportColors, observed);
    makeKeepsake.disabled = !hasKeepsakeColors(remembered, observed);
  }

  function hasKeepsakeColors(remembered, observed) {
    return remembered.length === 3 && observed.length === 5 &&
      [...remembered, ...observed].every(record => validColor(record.color));
  }

  function resetKeepsake() {
    keepsakeSession = undefined;
    for (const animation of keepsakeAnimations) animation.cancel();
    keepsakeAnimations = [];
    keepsake.classList.remove("is-assembling", "is-revealing");
    keepsakeFlight.replaceChildren();
    keepsakeColors.replaceChildren();
    keepsakeActions.inert = true;
    keepsakeError.hidden = true;
    saveKeepsake.disabled = false;
  }

  function revealKeepsakeActions(animate) {
    keepsakeActions.inert = false;
    closeKeepsake.focus({ preventScroll: true });
    if (animate) {
      keepsakeAnimations.push(keepsakeActions.animate(
        [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" }
      ));
    }
  }

  async function animateKeepsake(session) {
    const duration = 5000;
    const easeOut = "cubic-bezier(.2,.65,.28,1)";
    const easeInOut = "cubic-bezier(.45,0,.25,1)";
    const pose = (x, y, z, pitch, yaw, tilt, scale) =>
      `perspective(680px) translate3d(${x}%, ${y}, ${z}px) rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${tilt}deg) scale(${scale})`;
    const makeFrame = (time, transform, opacity = 1, easing = easeOut) =>
      ({ offset: time / duration, transform, opacity, easing });

    const animations = session.colors.flatMap((color, index) => {
      const tile = document.createElement("div");
      const frame = document.createElement("div");
      const swatch = document.createElement("div");
      tile.className = "keepsake-flight-tile";
      frame.className = "keepsake-flight-frame";
      swatch.className = "keepsake-flight-color";
      swatch.style.backgroundColor = color;
      tile.append(frame, swatch);
      keepsakeFlight.append(tile);

      const column = index % 4;
      const row = Math.floor(index / 4);
      const direction = index % 2 ? -1 : 1;
      // Each temporary card starts in the same grid cell as its final swatch.
      // These offsets bring its center into the fan before it returns to that cell.
      const stackX = (1.5 - column) * 100 + (index - 3.5) * 15;
      const stackY = (0.5 - row) * 100 + (index - 3.5) * 7;
      const angle = (index - 3.5) * 8 + direction * 5;
      const enter = 300 + index * 250;
      const unfold = 3500 + index * 45;
      const settle = 4860 + index * 20;

      const startingPose = pose(stackX + direction * 100, `calc(${stackY - 20}% - 24svh)`,
        -85, -48, direction * 148, direction * 26, 1.13);
      const stackedPose = pose(stackX, `${stackY}%`, 0, 0, direction * 360, angle, 1.38);
      const finalPose = pose(0, "0%", 0, 0, direction * 360, 0, 1);

      return [
        tile.animate([
          makeFrame(0, startingPose, 0),
          makeFrame(enter, startingPose, 0),
          makeFrame(enter + 100, pose(stackX + direction * 90, `calc(${stackY - 18}% - 21svh)`,
            -35, -39, direction * 177, direction * 23, 1.21), 1, easeInOut),
          makeFrame(enter + 580, pose(stackX + direction * 24, `${stackY - 27}%`,
            45, 18, direction * 336, angle - direction * 13, 1.42)),
          makeFrame(enter + 920, stackedPose),
          makeFrame(unfold, stackedPose, 1, easeInOut),
          makeFrame(unfold + 540, pose(stackX * 0.42 + (column - 1.5) * 12, `${stackY * 0.40 + (row - 0.5) * 22}%`,
            14, -7, direction * 365, angle * 0.4, 1.12)),
          makeFrame(settle, finalPose),
          makeFrame(duration, finalPose)
        ], { duration, fill: "both" }),
        frame.animate([
          { opacity: 1, offset: 0 },
          { opacity: 1, offset: (unfold + 120) / duration, easing: "ease-in-out" },
          { opacity: 0, offset: (unfold + 840) / duration },
          { opacity: 0, offset: 1 }
        ], { duration, fill: "both" })
      ];
    });
    keepsakeAnimations.push(...animations);

    try {
      await Promise.all(animations.map(animation => animation.finished));
      if (!keepsake.open || keepsakeSession !== session) return;
      // The temporary swatches now exactly cover their matching final swatches.
      keepsake.classList.replace("is-assembling", "is-revealing");
      keepsakeFlight.replaceChildren();
      const title = $("keepsake-title");
      await Promise.all(title.getAnimations().map(animation => animation.finished));
      if (keepsake.open && keepsakeSession === session) revealKeepsakeActions(true);
    } catch {
      // Closing or switching to reduced motion cancels the sequence.
    }
  }

  makeKeepsake.addEventListener("click", () => {
    if (keepsake.open) return;
    const remembered = readMemory();
    const observed = readActual();
    if (!hasKeepsakeColors(remembered, observed)) {
      renderReport();
      return;
    }

    resetKeepsake();
    const today = new Date();
    const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
      .map(part => String(part).padStart(2, "0"));
    const colors = [...remembered, ...observed].map(record => record.color);
    const session = { colors, filename: `Color-of-the-Day-${date.join("-")}.png` };
    keepsakeSession = session;
    keepsakeDate.dateTime = date.join("-");
    keepsakeDate.textContent = date.join(".");
    const tiles = colors.map(color => {
      const tile = document.createElement("div");
      tile.style.backgroundColor = color;
      return tile;
    });
    keepsakeColors.replaceChildren(...tiles);
    const animate = !motion.matches && typeof Element.prototype.animate === "function";
    keepsake.classList.toggle("is-assembling", animate);
    keepsake.showModal();
    if (animate) animateKeepsake(session);
    else revealKeepsakeActions(false);
  });

  motion.addEventListener("change", () => {
    if (!motion.matches || !keepsake.open) return;
    keepsake.classList.remove("is-assembling", "is-revealing");
    for (const animation of keepsakeAnimations) animation.cancel();
    keepsakeAnimations = [];
    keepsakeFlight.replaceChildren();
    revealKeepsakeActions(false);
  });

  closeKeepsake.addEventListener("click", () => keepsake.close());
  keepsake.addEventListener("close", () => {
    if (!keepsake.open) resetKeepsake();
  });

  async function exportKeepsake(session) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1440;
    const context = canvas.getContext("2d");
    const labels = [...keepsakeCard.querySelectorAll("#keepsake-title, .keepsake-date")].map(label => {
      const style = getComputedStyle(label);
      return { label, style, font: `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}` };
    });
    await Promise.all(labels.map(({ label, font }) => document.fonts.load(font, label.textContent)));
    await document.fonts.ready;
    if (!keepsake.open || keepsakeSession !== session) return null;

    const bounds = keepsakeCard.getBoundingClientRect();
    const scale = canvas.width / bounds.width;
    const paper = getComputedStyle(keepsakeCard, "::before");
    context.fillStyle = paper.backgroundColor;
    context.beginPath();
    context.roundRect(0, 0, canvas.width, canvas.height, parseFloat(paper.borderTopLeftRadius) * scale);
    context.fill();

    const palette = keepsakeColors.getBoundingClientRect();
    const left = Math.round((palette.left - bounds.left) * scale);
    const top = Math.round((palette.top - bounds.top) * scale);
    const size = Math.round(palette.width * scale / 4) * 4;
    const width = size / 4;
    const height = size / 2;
    session.colors.forEach((color, index) => {
      context.fillStyle = color;
      context.fillRect(left + (index % 4) * width, top + Math.floor(index / 4) * height, width, height);
    });
    context.scale(scale, scale);
    context.textAlign = "center";
    for (const { label, style, font } of labels) {
      context.font = font;
      context.fillStyle = style.color;
      const baseline = label.querySelector(".keepsake-baseline").getBoundingClientRect().top;
      context.fillText(label.textContent, bounds.width / 2, baseline - bounds.top);
    }
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  }

  saveKeepsake.addEventListener("click", async () => {
    const session = keepsakeSession;
    if (!session || saveKeepsake.disabled) return;
    keepsakeError.hidden = true;
    saveKeepsake.disabled = true;
    try {
      const blob = await exportKeepsake(session);
      if (!keepsake.open || keepsakeSession !== session) return;
      if (!blob) throw new Error("PNG encoding failed");
      const url = URL.createObjectURL(blob);
      const download = document.createElement("a");
      download.href = url;
      download.download = session.filename;
      document.body.append(download);
      download.click();
      download.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) {
      if (keepsakeSession === session) keepsakeError.hidden = false;
    } finally {
      if (keepsakeSession === session) saveKeepsake.disabled = false;
    }
  });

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
      if (view === root && root.classList.contains("is-comparing") &&
          matchMedia("(hover: hover)").matches) return;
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

  function finishReportMorph(reveal) {
    if (!reportMorph) return;
    reportMorph.reveal = reveal;
    window.ColorDay.navigate("#report");
  }

  function morphToReport() {
    if (reportMorph || pageFade) return;
    clearDetails();
    if (!canAnimate()) {
      window.ColorDay.navigate("#report");
      return;
    }

    const source = root.querySelector(".results-content");
    const sourceRows = [...source.querySelectorAll(".results-row")];
    const circles = [...source.querySelectorAll(".results-circle")];
    renderReport();
    report.classList.add("is-measuring-report");
    report.hidden = false;
    const rowBounds = [...report.querySelectorAll(".results-row")].map(row => row.getBoundingClientRect());
    const circleBounds = [...report.querySelectorAll(".results-circle")].map(circle => {
      const { width, height } = circle.getBoundingClientRect();
      return { width: `${width}px`, height: `${height}px`, borderColor: getComputedStyle(circle).borderColor };
    });
    report.hidden = true;
    report.classList.remove("is-measuring-report");

    if (!circles.length || circles.length !== circleBounds.length) {
      window.ColorDay.navigate("#report");
      return;
    }

    source.inert = true;
    root.classList.add("is-morphing-report");
    const align = { duration: 150, easing: "ease", fill: "forwards" };
    const animations = [source.querySelector(".results-actions").animate([{ opacity: 1 }, { opacity: 0 }], align)];
    sourceRows.forEach((row, index) => {
      const from = row.getBoundingClientRect();
      const to = rowBounds[index];
      // Match the report's existing row offsets before shrinking the fills.
      animations.push(row.animate([
        { transform: "none" },
        { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px)` }
      ], align));
    });
    const timing = { delay: 150, duration: 700, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "both" };
    circles.forEach((circle, index) => {
      animations.push(circle.animate([
        { width: "100%", height: "100%", borderRadius: "0%", borderColor: "transparent" },
        { ...circleBounds[index], borderRadius: "50%" }
      ], timing));
    });
    const transition = { source, animations, reveal: false };
    reportMorph = transition;
    Promise.all(animations.map(animation => animation.finished)).then(() => {
      if (reportMorph === transition) finishReportMorph(true);
    }, () => {});
  }

  openReport.addEventListener("click", () => {
    if (root.hidden) return;
    if (root.classList.contains("is-comparing")) morphToReport();
    else fadeTo(root, openReport, "#report", report.querySelector(".results-content"), "report");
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
    if (reportMorph) finishReportMorph(false);
    else if (pageFade) window.ColorDay.navigate(pageFade.hash);
    else if (realityExit || root.classList.contains("is-closing")) {
      window.ColorDay.navigate("#results/compare");
    }
    clearMotion();
  });
  window.addEventListener("resize", () => finishReportMorph(false));
  motion.addEventListener("change", () => {
    if (motion.matches) finishReportMorph(false);
  });

  window.addEventListener("app:route", event => {
    const { view, comparing } = event.detail;
    clearDetails();
    if (reportMorph) {
      const { animations, source, reveal } = reportMorph;
      reportMorph = null;
      for (const animation of animations) animation.cancel();
      source.inert = false;
      root.classList.remove("is-morphing-report");
      if (view === "report" && reveal && canAnimate()) {
        for (const action of [report.querySelector(".results-actions"), reportHome]) {
          action.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "ease-out" });
        }
      }
    }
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
      renderReport();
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
    if (reportMorph && [sceneKey, savedKey, null].includes(event.key)) {
      finishReportMorph(false);
      return;
    }
    if (showingResults && [sceneKey, savedKey, null].includes(event.key)) {
      clearDetails();
      refresh();
    } else if (!report.hidden && [sceneKey, savedKey, null].includes(event.key)) {
      clearDetails();
      renderReport();
    }
  });
})();
