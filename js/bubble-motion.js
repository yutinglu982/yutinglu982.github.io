/* Shared motion for the animated color fields. */
(() => {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const recovery = .28;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const boards = new Map();
  let frame = 0;
  let lastTime;

  function isActive(board) {
    return board.visible && board.bounds && !board.view.hidden && !board.view.inert &&
      !board.paused?.();
  }

  function draw(board, bubble, deform = true) {
    const { node, radius, x, y, originX, originY, impact, elasticity } = bubble;
    node.style.translate = `${x - originX}px ${y - originY}px`;
    if (!deform || impact >= recovery) {
      if (node.style.scale) node.style.scale = "";
      return;
    }
    const { left, right, top, bottom } = board.bounds;
    const amount = elasticity * (1 - impact / recovery) ** 2;
    const stretch = 1 + amount * .65;
    const sx = bubble.hitX ? 1 - amount : Math.min(stretch, (x - left) / radius, (right - x) / radius);
    const sy = bubble.hitY ? 1 - amount : Math.min(stretch, (y - top) / radius, (bottom - y) / radius);
    node.style.scale = `${sx} ${sy}`;
  }

  function updateHover(board) {
    if (!board.hovered || !board.bounds) return;
    const { node, x, y, radius } = board.hovered;
    const { left, right, top, bottom } = board.bounds;
    const room = Math.min(x - left, right - x, y - top, bottom - y);
    node.style.setProperty("--bubble-hover-scale", clamp(room / radius, 1, 1.09));
  }

  function measure(board) {
    const { stage, anchor, bubbles, edge } = board;
    const width = stage.clientWidth - 2 * edge;
    const height = stage.clientHeight - 2 * edge;
    if (width <= 0 || height <= 0) return;

    const left = edge - (stage === anchor ? 0 : anchor.offsetLeft);
    const top = edge - (stage === anchor ? 0 : anchor.offsetTop);
    const next = { left, top, right: left + width, bottom: top + height };
    const previous = board.bounds;
    board.bounds = next;

    // Measure the untransformed boxes before writing transforms.
    for (const bubble of bubbles) {
      const { node } = bubble;
      const radius = node.offsetWidth / 2;
      bubble.originX = node.offsetLeft + radius;
      bubble.originY = node.offsetTop + radius;
      bubble.radius = radius;
      const size = Math.min(.16, radius * 2 * board.sizeScale / anchor.clientWidth);
      bubble.speed = board.speed * 1.5 * (24 + (bubble.index * 11 % 17) - 58 * size);
      bubble.elasticity = board.elasticity * clamp(.19 - .55 * size, .10, .19);
      bubble.minX = Math.min(left + radius, left + width / 2);
      bubble.maxX = Math.max(next.right - radius, bubble.minX);
      bubble.minY = Math.min(top + radius, top + height / 2);
      bubble.maxY = Math.max(next.bottom - radius, bubble.minY);
      bubble.x = clamp(previous
        ? left + (bubble.x - previous.left) / (previous.right - previous.left) * width
        : bubble.originX, bubble.minX, bubble.maxX);
      bubble.y = clamp(previous
        ? top + (bubble.y - previous.top) / (previous.bottom - previous.top) * height
        : bubble.originY, bubble.minY, bubble.maxY);
    }
    for (const bubble of bubbles) draw(board, bubble, !reduced.matches && !bubble.held);
    updateHover(board);
  }

  function move(board, bubble, seconds, focused) {
    if (board.interactive && (bubble === board.hovered || bubble.node === focused ||
        bubble.node.classList.contains("is-selected"))) {
      bubble.held = true;
      bubble.release = 0;
      bubble.impact = Infinity;
      if (bubble.node.style.scale) draw(board, bubble, false);
      return;
    }

    bubble.held = false;
    const release = Math.min(1, bubble.release + seconds / .16);
    const resume = (bubble.release + release) / 2;
    bubble.release = release;
    const boost = 1 + bubble.elasticity * board.boost * Math.max(0, 1 - bubble.impact / recovery) ** 2;
    const distance = seconds * bubble.speed * boost * resume;
    const x = bubble.x + bubble.dx * distance;
    const y = bubble.y + bubble.dy * distance;
    const hitX = x < bubble.minX || x > bubble.maxX;
    const hitY = y < bubble.minY || y > bubble.maxY;

    // Reflect overshoot to keep speed independent of where in the frame a hit occurs.
    const wallX = x < bubble.minX ? bubble.minX : bubble.maxX;
    const wallY = y < bubble.minY ? bubble.minY : bubble.maxY;
    bubble.x = clamp(hitX ? 2 * wallX - x : x, bubble.minX, bubble.maxX);
    bubble.y = clamp(hitY ? 2 * wallY - y : y, bubble.minY, bubble.maxY);
    if (hitX) bubble.dx = -bubble.dx;
    if (hitY) bubble.dy = -bubble.dy;
    if (hitX || hitY) {
      bubble.impact = 0;
      bubble.hitX = hitX;
      bubble.hitY = hitY;
    } else {
      bubble.impact += seconds;
    }
    draw(board, bubble);
  }

  function step(time) {
    frame = 0;
    const seconds = lastTime === undefined ? 0 : Math.min((time - lastTime) / 1000, .05);
    lastTime = time;
    const focused = document.activeElement?.matches(":focus-visible") ? document.activeElement : null;
    for (const board of boards.values()) {
      if (!isActive(board)) continue;
      for (const bubble of board.bubbles) move(board, bubble, seconds, focused);
    }
    sync();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = undefined;
  }

  function sync() {
    if (!document.hidden && !reduced.matches) {
      for (const board of boards.values()) {
        if (!isActive(board)) continue;
        if (!frame) frame = requestAnimationFrame(step);
        return;
      }
    }
    stop();
  }

  const resize = "ResizeObserver" in window ? new ResizeObserver(entries => {
    for (const { target } of entries) {
      const board = boards.get(target);
      if (board && !board.view.hidden) measure(board);
    }
    sync();
  }) : null;

  const visibility = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const board = boards.get(target);
      if (board) board.visible = isIntersecting;
    }
    sync();
  }) : null;

  function register(stage, anchor, nodes, options) {
    const bubbles = [...nodes].map((node, offset) => {
      const index = (options.seed || 0) + offset;
      const angle = index * Math.PI * (3 - Math.sqrt(5)) + .45;
      return { node, index, dx: Math.cos(angle), dy: Math.sin(angle), impact: Infinity, release: 1 };
    });
    const board = {
      stage, anchor, bubbles, visible: !visibility,
      edge: 6, elasticity: 1, boost: 2, sizeScale: 1, ...options
    };
    boards.set(stage, board);
    resize?.observe(stage);
    visibility?.observe(stage);
    if (!board.view.hidden) measure(board);
    return board;
  }

  const home = document.getElementById("view-home");
  const pickerMotion = { speed: .5, boost: 1.2 };
  for (const { selector, ...motion } of [
    { selector: ".color-panel", ...pickerMotion, speed: pickerMotion.speed * 1.3 },
    { selector: ".comparison-panel", speed: .65 }
  ]) {
    const stage = home.querySelector(selector);
    const field = stage.querySelector(".bubble-field");
    register(stage, field, field.querySelectorAll(".bubble"), {
      view: home, edge: 7, paused: () => home.classList.contains("home-scrolling"),
      sizeScale: Number(getComputedStyle(stage).getPropertyValue("--panel-scale")) || 1,
      ...motion
    });
  }

  const picker = document.getElementById("view-color");
  const stage = picker.querySelector(".color-stage");
  const field = stage.querySelector(".color-field");
  const dialogs = [...picker.querySelectorAll("dialog")];
  const picking = register(stage, field, field.querySelectorAll(".bubble-button"), {
    view: picker, ...pickerMotion, interactive: true,
    paused: () => dialogs.some(dialog => dialog.open)
  });

  field.addEventListener("pointerover", event => {
    if (event.pointerType === "touch") return;
    const target = event.target.closest(".bubble-button");
    picking.hovered = picking.bubbles.find(({ node }) => node === target && !node.disabled);
    const bubble = picking.hovered;
    if (bubble && picking.bounds) {
      bubble.held = true;
      bubble.release = 0;
      bubble.impact = Infinity;
      draw(picking, bubble, false);
      updateHover(picking);
    }
  });
  field.addEventListener("pointerout", event => {
    if (picking.hovered && !picking.hovered.node.contains(event.relatedTarget)) picking.hovered = undefined;
  });

  const state = new MutationObserver(sync);
  state.observe(home, { attributeFilter: ["class"] });
  state.observe(picker, { attributeFilter: ["inert"] });
  for (const dialog of dialogs) state.observe(dialog, { attributeFilter: ["open"] });

  function refresh() {
    for (const board of boards.values()) {
      if (!board.view.hidden) measure(board);
    }
    sync();
  }

  if (!resize) window.addEventListener("resize", refresh);
  window.addEventListener("app:route", event => {
    if (event.detail.view !== "color") picking.hovered = undefined;
    refresh();
  });
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", sync);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", refresh);
})();
