/* Map entry from the introduction and memory colors. */
(function () {
    "use strict";

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    let active = null;

    function cleanup() {
        const task = active;
        if (!task) return;

        active = null;
        task.controller.abort();

        task.animations.forEach(animation => animation.cancel());
        task.overlay?.remove();

        task.source.inert = task.inert;
        document.body.style.overflow = task.overflow;
        document.body.style.paddingRight = task.padding;
        document.body.classList.remove("map-transition-running");

        task.button.removeAttribute("aria-busy");
        task.button.removeAttribute("aria-disabled");
        if (task.destination) {
            const { root, inert } = task.destination;
            root.inert = inert;
            if (!root.hidden) root.querySelector(".map-heading .brand").focus({ preventScroll: true });
        }
        if (task.handoff && document.body.dataset.view === "map") {
            window.dispatchEvent(new Event("app:map-transition-end"));
        }
    }

    function animate(task, node, frames, options) {
        const animation = node.animate(frames, {
            fill: "both",
            ...options
        });

        task.animations.push(animation);
        return animation.finished.catch(() => { });
    }

    function measureMap(read) {
        const root = document.getElementById("view-map");
        const svg = root.querySelector(".map-canvas svg");

        const hidden = root.hidden;
        const styleAttribute = root.getAttribute("style");
        root.style.cssText =
            "position:fixed;inset:0;visibility:hidden;" +
            "pointer-events:none;overflow:auto;";
        root.hidden = false;

        try {
            return read(svg);
        } finally {
            root.hidden = hidden;
            if (styleAttribute === null) root.removeAttribute("style");
            else root.setAttribute("style", styleAttribute);
        }
    }

    function snapshotMap() {
        return measureMap(svg => {
            const box = svg.getBoundingClientRect();
            const copy = svg.cloneNode(true);

            const originals = [svg, ...svg.querySelectorAll("*")];
            const copies = [copy, ...copy.querySelectorAll("*")];

            originals.forEach((node, index) => {
                const style = getComputedStyle(node);
                const clone = copies[index];

                [
                    "fill",
                    "fill-opacity",
                    "stroke",
                    "stroke-width",
                    "stroke-dasharray",
                    "opacity",
                    "mix-blend-mode"
                ].forEach(property => {
                    clone.style.setProperty(
                        property,
                        style.getPropertyValue(property)
                    );
                });

                clone.removeAttribute("id");
                clone.removeAttribute("tabindex");

                if (clone.localName === "a") {
                    clone.removeAttribute("href");
                }
            });

            copy.setAttribute("aria-hidden", "true");
            copy.removeAttribute("aria-labelledby");
            copy.querySelectorAll("title").forEach(node => node.remove());

            return { box, copy };
        });
    }

    function begin(button, commit, source) {
        const task = {
            button,
            commit,
            source,
            controller: new AbortController(),
            animations: [],
            overflow: document.body.style.overflow,
            padding: document.body.style.paddingRight
        };

        task.inert = task.source.inert;
        active = task;

        button.setAttribute("aria-busy", "true");
        button.setAttribute("aria-disabled", "true");
        task.source.inert = true;
        return task;
    }

    function lockScroll() {
        const gutter = innerWidth - document.documentElement.clientWidth;
        const padding = parseFloat(getComputedStyle(document.body).paddingRight) || 0;
        document.body.style.overflow = "hidden";
        document.body.style.paddingRight = padding + gutter + "px";
    }

    async function prepareImage(image, signal) {
        let timer;
        let abort;
        try {
            return await Promise.race([
                image.decode().then(() => true, () => false),
                new Promise(resolve => { timer = setTimeout(() => resolve(false), 2500); }),
                new Promise(resolve => {
                    abort = () => resolve(false);
                    signal.addEventListener("abort", abort, { once: true });
                })
            ]);
        } finally {
            clearTimeout(timer);
            signal.removeEventListener("abort", abort);
        }
    }

    async function start(button, commit) {
        const task = begin(button, commit, document.getElementById("view-color"));
        try {
            /* 先准备现有地图图片，避免转场中才开始加载 */
            const image = new Image();

            image.src = document.querySelector("#map-page .map-artwork").dataset.src;
            const loaded = await prepareImage(image, task.controller.signal);

            if (active !== task) return;

            if (!loaded) {
                cleanup();
                commit();
                return;
            }

            lockScroll();

            window.ColorDay.renderMap();
            const snapshot = snapshotMap();
            const field = task.source.querySelector(".color-field");
            const bounds = field.getBoundingClientRect();

            const overlay = document.createElement("div");
            overlay.className = "memory-map-transition";
            overlay.setAttribute("aria-hidden", "true");

            const backdrop = document.createElement("div");
            backdrop.className = "memory-map-backdrop";

            const map = document.createElement("div");
            map.className = "memory-map-art";

            Object.assign(map.style, {
                left: snapshot.box.left + "px",
                top: snapshot.box.top + "px",
                width: snapshot.box.width + "px",
                height: snapshot.box.height + "px"
            });

            map.append(snapshot.copy);
            overlay.append(backdrop, map);

            /* 捕获每个圆形当前的位置和实际显示颜色 */
            const dots = [...field.querySelectorAll(".bubble")].map(
                (bubble, index) => {
                    const box = bubble.getBoundingClientRect();
                    const style = getComputedStyle(bubble);
                    const dot = document.createElement("i");

                    dot.className = "memory-map-dot";

                    Object.assign(dot.style, {
                        left: box.left + "px",
                        top: box.top + "px",
                        width: box.width + "px",
                        height: box.height + "px",
                        backgroundColor: style.backgroundColor,
                        opacity: style.opacity,
                        outline: style.outline,
                        outlineOffset: style.outlineOffset
                    });

                    overlay.append(dot);

                    return {
                        dot,
                        box,
                        index,
                        opacity: style.opacity
                    };
                }
            );

            task.overlay = overlay;
            document.body.append(overlay);
            document.body.classList.add("map-transition-running");

            const easing = "cubic-bezier(.4,0,.2,1)";

            const yellow = getComputedStyle(
                field.closest(".color-stage")
            ).backgroundColor;

            const work = [
                animate(task, backdrop, [
                    { opacity: 0, backgroundColor: yellow, offset: 0 },
                    { opacity: 1, backgroundColor: yellow, offset: 0.18 },
                    { opacity: 1, backgroundColor: "#fff", offset: 1 }
                ], {
                    duration: 1620,
                    easing
                }),

                animate(task, map, [
                    { opacity: 0, transform: "scale(.9)", offset: 0 },
                    { opacity: 0, transform: "scale(.9)", offset: 0.18 },
                    { opacity: 0.85, transform: "scale(.96)", offset: 0.66 },
                    { opacity: 1, transform: "scale(1)", offset: 1 }
                ], {
                    duration: 1620,
                    easing
                })
            ];

            dots.forEach(({ dot, box, index, opacity }) => {
                let dx =
                    box.left + box.width / 2 -
                    bounds.left - bounds.width / 2;

                let dy =
                    box.top + box.height / 2 -
                    bounds.top - bounds.height / 2;

                if (Math.abs(dx) + Math.abs(dy) < 1) {
                    dx = 1;
                    dy = -1;
                }

                const distance =
                    Math.hypot(innerWidth, innerHeight) *
                    (0.65 + index % 5 * 0.035);

                const length = Math.hypot(dx, dy);
                const x = dx / length * distance;
                const y = dy / length * distance;

                work.push(
                    animate(task, dot, [
                        {
                            transform: "translate(0,0) scale(1)",
                            opacity,
                            offset: 0
                        },
                        {
                            transform:
                                `translate(${index % 2 ? 3 : -3}px,` +
                                `${-5 - index % 4 * 2}px) scale(1)`,
                            opacity,
                            offset: 0.15
                        },
                        {
                            transform:
                                `translate(${x * 0.4}px,${y * 0.4}px) scale(.7)`,
                            opacity: Number(opacity) * 0.6,
                            offset: 0.65
                        },
                        {
                            transform: `translate(${x}px,${y}px) scale(.12)`,
                            opacity: 0,
                            offset: 1
                        }
                    ], {
                        duration: 1180 + index % 4 * 70,
                        delay: index % 7 * 22,
                        easing
                    })
                );
            });

            await Promise.all(work);

            if (active !== task) return;

            task.handoff = true;
            commit();

            await new Promise(resolve => {
                requestAnimationFrame(() => {
                    requestAnimationFrame(resolve);
                });
            });

            if (active !== task) return;

            await animate(
                task,
                overlay,
                [{ opacity: 1 }, { opacity: 0 }],
                { duration: 100 }
            );

            if (active === task) {
                cleanup();
            }
        } catch (error) {
            if (active === task) {
                cleanup();
                if (!task.handoff) commit();
            }
        }
    }

    async function startIntro(button, preview, commit) {
        const task = begin(button, commit, document.getElementById("view-home"));
        const easing = "cubic-bezier(.35,0,.2,1)";
        try {
            const image = preview.querySelector("img");
            if (!image.complete || !image.naturalWidth) {
                image.loading = "eager";
                const loaded = await prepareImage(image, task.controller.signal);
                if (active !== task) return;
                if (!loaded) {
                    cleanup();
                    commit();
                    return;
                }
            }
            lockScroll();
            // Saved swatches and progress can change the space available for the map.
            window.ColorDay.renderMap();
            const target = measureMap(svg => svg.getBoundingClientRect());
            const bounds = preview.getBoundingClientRect();
            const origin = preview.querySelector(".map-preview-art").getBoundingClientRect();
            if (!target.width || !origin.width) {
                cleanup();
                commit();
                return;
            }

            const overlay = document.createElement("div");
            overlay.className = "memory-map-transition intro-map-transition";
            overlay.setAttribute("aria-hidden", "true");
            const copy = preview.cloneNode(true);
            Object.assign(copy.style, {
                position: "absolute",
                left: bounds.left + "px",
                top: bounds.top + "px",
                width: bounds.width + "px",
                height: bounds.height + "px"
            });
            overlay.append(copy);
            task.overlay = overlay;
            document.body.append(overlay);

            const fade = [{ opacity: 1 }, { opacity: 0 }];
            animate(task, preview, [{ visibility: "hidden" }], { duration: 0 });
            animate(task, task.source, fade, { duration: 420, easing });
            animate(task, copy.querySelector(".map-text"), fade, { duration: 260, easing });
            animate(task, copy.querySelector(".map-preview-shade"), fade, { duration: 380, easing });
            await animate(task, copy.querySelector(".map-preview-art"), [
                { transform: "translate(0, 0) scale(1)" },
                {
                    transform: `translate(${target.left - origin.left}px, ${target.top - origin.top}px) ` +
                        `scale(${target.width / origin.width})`
                }
            ], { duration: 1050, easing });
            if (active !== task) return;

            const root = document.getElementById("view-map");
            task.destination = { root, inert: root.inert };
            root.inert = true;
            task.handoff = true;
            commit();
            if (active !== task) return;
            document.body.style.paddingRight = task.padding;

            const reveal = [{ opacity: 0 }, { opacity: 1 }];
            const work = [...root.querySelectorAll(".map-heading, .map-footer")].map(node =>
                animate(task, node, reveal, { duration: 300, easing }));
            root.querySelectorAll(".place").forEach(node => {
                work.push(animate(task, node, reveal, { delay: 95, duration: 250, easing }));
            });
            // Swap the artwork at matching bounds in the same frame.
            overlay.remove();
            await Promise.all(work);
            if (active === task) cleanup();
        } catch (error) {
            if (active === task) {
                cleanup();
                if (!task.handoff) commit();
            }
        }
    }

    window.ColorDay.introMapTransition = (current, next, button, commit) => {
        if (current.view !== "home" || next.view !== "map" ||
            !button?.matches("#map .route-copy a") || button.closest("[hidden]")) return false;
        if (active) return true;
        if (reduced.matches || !Element.prototype.animate) return false;
        const preview = document.querySelector("#map .map-illustration");
        startIntro(button, preview, commit);
        return true;
    };

    window.ColorDay.memoryMapTransition = (current, next, button, commit) => {
        if (current.view !== "color" || next.view !== "map" ||
            button?.id !== "memory-explore" || button.closest("[hidden]")) return false;
        if (active) return true;
        if (reduced.matches || !Element.prototype.animate) return false;
        start(button, commit);
        return true;
    };

    window.addEventListener("app:route", () => {
        if (active && (!active.handoff || location.hash !== "#explore-map")) cleanup();
    });

    window.addEventListener("keydown", event => {
        if (event.key !== "Escape" || !active || active.handoff) return;
        event.preventDefault();
        const button = active.button;
        cleanup();
        button.focus({ preventScroll: true });
    });

    function settle() {
        if (!active) return;
        const task = active;
        cleanup();
        if (!task.handoff) task.commit();
    }

    window.addEventListener("resize", settle);
    window.addEventListener("pagehide", cleanup);
    document.addEventListener("visibilitychange", () => { if (document.hidden) settle(); });
    reduced.addEventListener("change", () => { if (reduced.matches) settle(); });
})();

/* Map and scene navigation share the same two-leaf paper transition. */
(function () {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const app = document.getElementById("app");
  const ease = "cubic-bezier(.25,.65,.25,1)";
  let active = null;

  function canvasFor(state) {
    if (state.view === "scene") return document.getElementById("scene-svg");
    if (state.view === "map") {
      return document.querySelector("#map-page .map-canvas svg");
    }
    return null;
  }

  function animate(task, node, frames, duration) {
    const animation = node.animate(frames, { duration, easing: ease, fill: "both" });
    task.animations.push(animation);
    return animation.finished;
  }

  function makeSheet(source, layer, seam, startsFlat = false) {
    const bounds = source.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    const art = source.cloneNode(true);
    art.removeAttribute("id");
    const originals = source.querySelectorAll("polygon, .scene-shape, text");
    art.querySelectorAll("polygon, .scene-shape, text").forEach((shape, index) => {
      const style = getComputedStyle(originals[index]);
      for (const name of ["fill", "fill-opacity", "stroke", "stroke-width", "display", "font-size", "mix-blend-mode"]) {
        shape.style.setProperty(name, style.getPropertyValue(name));
      }
    });
    const sheet = document.createElement("div");
    sheet.className = "space-transition-sheet";
    sheet.inert = true;
    Object.assign(sheet.style, {
      left: bounds.left + "px",
      top: bounds.top + "px",
      width: bounds.width + "px",
      height: bounds.height + "px"
    });
    const split = seam === undefined ? .5
      : Math.max(.08, Math.min(.92, (seam - bounds.left) / bounds.width));
    const leaves = [split, 1 - split].map(width => {
      const leaf = document.createElement("div");
      leaf.className = "space-transition-leaf";
      leaf.style.width = width * 100 + "%";
      const copy = art.cloneNode(true);
      copy.style.width = bounds.width + "px";
      leaf.append(copy);
      return leaf;
    });
    const flat = startsFlat ? art : null;
    sheet.append(...(flat ? [flat] : leaves));
    layer.append(sheet);
    return { sheet, leaves, bounds, flat };
  }

  function fold(task, page, opening, duration) {
    if (page.flat?.isConnected) {
      page.sheet.replaceChildren(...page.leaves);
    }
    return Promise.all(page.leaves.map((leaf, index) => {
      const flat = { transform: "rotateY(0deg)", filter: "brightness(1)" };
      const bent = { transform: `rotateY(${index === 0 ? 76 : -76}deg)`, filter: "brightness(.91)" };
      return animate(task, leaf, opening ? [bent, flat] : [flat, bent], duration);
    }));
  }

  function finish(task, restoreFocus = true) {
    if (active !== task) return;
    active = null;
    task.animations.forEach(animation => animation.cancel());
    task.layer.remove();
    task.hidden.forEach((visibility, node) => { node.style.visibility = visibility; });
    app.inert = task.wasInert;
    if (!restoreFocus) return;
    const destination = document.body.dataset.view === "scene"
      ? "#view-scene h1" : "#map-page .map-heading .brand";
    const target = task.committed ? document.querySelector(destination) : task.trigger?.closest("dialog")
        ? document.querySelector(".scene-header > a") : task.trigger;
    if (target) {
      if (target.tagName === "H1") target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    if (task.committed && document.body.dataset.view === "map") {
      window.dispatchEvent(new Event("app:map-transition-end"));
    } else if (task.committed && document.body.dataset.view === "scene") {
      window.dispatchEvent(new Event("app:scene-transition-end"));
    }
  }

  function conceal(task, node) {
    // Scene-to-scene navigation reuses the same SVG for both sides.
    if (task.hidden.has(node)) return;
    task.hidden.set(node, node.style.visibility);
    node.style.visibility = "hidden";
  }

  function commitRoute(task) {
    task.committing = true;
    task.committed = true;
    try { task.commit(); }
    finally { task.committing = false; }
  }

  async function run(task, outgoing, incomingState, targetBounds) {
    const { layer, paper } = task;
    const b = outgoing.bounds;
    const scale = targetBounds ? Math.max(1.7, Math.min(3.2, b.width / targetBounds.width * .53)) : .68;
    const target = targetBounds || b;
    const centerX = innerWidth / 2;
    const centerY = innerHeight / 2;
    const x = centerX - b.left - (target.left + target.width / 2 - b.left) * scale;
    const y = centerY - b.top - (target.top + target.height / 2 - b.top) * scale;
    const travel = `translate(${x}px,${y}px) scale(${scale})`;
    try {
      await Promise.all([
        animate(task, paper, [{ opacity: 0 }, { opacity: 1 }], targetBounds ? 460 : 360),
        animate(task, outgoing.sheet, [
          { transform: "translate(0,0) scale(1)" }, { transform: travel }
        ], targetBounds ? 460 : 360),
        ...(targetBounds ? [] : [fold(task, outgoing, false, 360)])
      ]);
      if (active !== task) return;
      commitRoute(task);
      const canvas = canvasFor(incomingState);
      const incoming = canvas && makeSheet(canvas, layer);
      if (!incoming) return;
      conceal(task, canvas);
      const rect = incoming.bounds;
      const startScale = .64;
      const dx = centerX - rect.left - rect.width * startScale / 2;
      const dy = centerY - rect.top - rect.height * startScale / 2;
      await Promise.all([
        animate(task, outgoing.sheet, [{ opacity: 1 }, { opacity: 0 }], 320)
          .then(() => outgoing.sheet.remove()),
        ...(targetBounds ? [fold(task, outgoing, false, 320)] : []),
        animate(task, incoming.sheet, [
          { transform: `translate(${dx}px,${dy}px) scale(${startScale})`, opacity: .1 },
          { transform: "translate(0,0) scale(1)", opacity: 1 }
        ], 520),
        fold(task, incoming, true, 520),
        animate(task, paper, [{ opacity: 1 }, { opacity: 1, offset: .65 }, { opacity: 0 }], 520)
      ]);
    } catch (error) {
      if (active === task && !task.committed) commitRoute(task);
    } finally {
      finish(task);
    }
  }

  window.ColorDay.spaceTransition = (current, next, trigger, commit) => {
    if (active) return true;
    if (reduced.matches || !Element.prototype.animate || !canvasFor(next) ||
        (current.view !== "scene" && next.view !== "scene")) return false;
    const source = canvasFor(current);
    const openDialog = document.querySelector("dialog[open]");
    if (!source || (openDialog && !openDialog.matches("#view-scene .done-dialog"))) return false;
    const layer = document.createElement("div");
    const paper = document.createElement("div");
    layer.className = "space-transition";
    layer.setAttribute("aria-hidden", "true");
    layer.addEventListener("wheel", event => event.preventDefault(), { passive: false });
    paper.className = "space-transition-paper";
    layer.append(paper);
    const building = trigger?.closest(".place");
    const targetBounds = building?.querySelector("polygon").getBoundingClientRect();
    const seam = targetBounds?.width ? targetBounds.left + targetBounds.width / 2 : undefined;
    const outgoing = makeSheet(source, layer, seam, Boolean(targetBounds));
    if (!outgoing) return false;
    const task = { layer, paper, commit, trigger,
      animations: [], hidden: new Map(), wasInert: app.inert };
    if (next.view === "scene") {
      // Fetch the requested illustration while the outgoing page is folding.
      task.image = new Image();
      task.image.src = window.ColorDay.sceneCatalog[next.sceneId].artwork;
    }
    active = task;
    openDialog?.close();
    document.body.append(layer);
    app.inert = true;
    conceal(task, source);
    if (current.view === "scene") window.ColorDay.resetSceneCamera();
    const tooltip = document.getElementById("map-tooltip");
    if (tooltip) tooltip.hidden = true;
    run(task, outgoing, next, targetBounds?.width ? targetBounds : null);
    return true;
  };

  window.addEventListener("app:route", () => {
    if (active && !active.committing) finish(active, false);
  });
  window.addEventListener("keydown", event => {
    if (!active || event.key !== "Escape") return;
    event.preventDefault();
    finish(active);
  });
  function settle() {
    if (!active) return;
    const task = active;
    if (!task.committed) commitRoute(task);
    finish(task);
  }
  window.addEventListener("resize", settle);
  window.addEventListener("pagehide", () => { if (active) finish(active, false); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) settle(); });
  reduced.addEventListener("change", () => { if (reduced.matches) settle(); });
})();
