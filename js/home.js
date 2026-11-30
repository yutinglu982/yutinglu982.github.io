(function(){
"use strict";

const scrollLink = document.querySelector(".hero-scroll");
const memorySection = document.getElementById("places");

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);
const home = document.getElementById("view-home");
let scrollEndTimer;
let scrolling = false;
const nativeScrollEnd = "onscrollend" in document;

function finishScrolling() {
  clearTimeout(scrollEndTimer);
  scrollEndTimer = undefined;
  scrolling = false;
  home.classList.remove("home-scrolling");
}

// Prioritize scroll frames, then resume each bubble from its paused position.
document.addEventListener("scroll", () => {
  if (home.hidden || document.hidden || reducedMotion.matches) return;
  if (!scrolling) {
    scrolling = true;
    home.classList.add("home-scrolling");
  }
  if (scrollEndTimer !== undefined) {
    clearTimeout(scrollEndTimer);
    scrollEndTimer = undefined;
  }
  if (!nativeScrollEnd) scrollEndTimer = setTimeout(finishScrolling, 150);
}, { passive: true });
if (nativeScrollEnd) {
  document.addEventListener("scrollend", () => {
    if (!scrolling) return;
    clearTimeout(scrollEndTimer);
    scrollEndTimer = setTimeout(finishScrolling, 150);
  });
}

/* 选色区进入视线后淡入一次 */
if (memorySection && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0,
      rootMargin: "0px 0px -40px 0px"
    }
  );

  observer.observe(memorySection);
  document.documentElement.classList.add("home-reveal-ready");
}

/* 点击向下探索：约 1.5 秒缓慢滚动 */
let cancelScroll = null;

function stopHomeMotion() {
  cancelScroll?.();
  finishScrolling();
}

window.addEventListener("app:route", () => {
  cancelScroll?.();
  if (home.hidden) finishScrolling();
});
window.addEventListener("pagehide", stopHomeMotion);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopHomeMotion();
});

if (scrollLink && memorySection) {
  scrollLink.addEventListener("click", (event) => {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();

    if (cancelScroll) cancelScroll();

    const startY = window.scrollY;

    const endY = Math.max(
      0,
      Math.min(
        startY + memorySection.getBoundingClientRect().top - 24,
        document.documentElement.scrollHeight - window.innerHeight
      )
    );

    if (reducedMotion.matches) {
      window.scrollTo({ top: endY, behavior: "instant" });
      history.replaceState(null, "", "#places");
      return;
    }

    const duration = 1500;
    const startTime = performance.now();
    const controller = new AbortController();

    let frameId;

    function stop() {
      cancelAnimationFrame(frameId);
      controller.abort();
      cancelScroll = null;
    }

    cancelScroll = stop;

    /* 用户主动滚动时立即交还控制 */
    for (const eventName of ["wheel", "touchstart", "keydown"]) {
      window.addEventListener(eventName, stop, {
        passive: true,
        signal: controller.signal
      });
    }

    function animate(time) {
      const progress = Math.min(
        (time - startTime) / duration,
        1
      );

      /* 缓慢开始和结束 */
      const eased = (1 - Math.cos(Math.PI * progress)) / 2;

      window.scrollTo({
        top: startY + (endY - startY) * eased,
        behavior: "instant"
      });

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      } else {
        stop();
        history.replaceState(null, "", "#places");
      }
    }

    frameId = requestAnimationFrame(animate);
  });
}/* 首页：根据保存记录显示选色完成状态 */
(() => {
  const section = document.getElementById("places");

  if (!section) return;

  const title = section.querySelector(".section-heading h1");
  const description = section.querySelector(".section-heading p");
  const action = section.querySelector(".memory-action");

  if (!title || !description || !action) return;

  const originalTitle = title.textContent;
  const originalDescription = description.textContent;
  const originalAction = action.innerHTML;

  const previewBubbles = [
    ...section.querySelectorAll(".bubble")
  ];

  let renderedColors = "[]";

  function readColors() {
    try {
      const record = JSON.parse(
        localStorage.getItem("colorOfTheDay.memorySelection") || "null"
      );

      if (!record || !Array.isArray(record.colors)) return [];

      const colors = [];
      const seen = new Set();

      for (const item of record.colors) {
        if (colors.length >= 2) break;

        if (
          !item ||
          !/^b\d{2}$/.test(item.bubbleId) ||
          !/^#[0-9a-f]{6}$/i.test(item.color) ||
          seen.has(item.bubbleId)
        ) {
          continue;
        }

        const exists = previewBubbles.some(
          (bubble) => bubble.classList.contains(item.bubbleId)
        );

        if (!exists) continue;

        seen.add(item.bubbleId);
        colors.push(item);
      }

      return colors;
    } catch (error) {
      return [];
    }
  }

  function renderMemoryState() {
    const colors = readColors();
    const nextColors = JSON.stringify(colors);
    if (nextColors === renderedColors) return;
    renderedColors = nextColors;
    section.querySelectorAll(".memory-chosen").forEach(bubble => {
      bubble.classList.remove("memory-chosen");
      bubble.style.removeProperty("--c");
    });

    /* 没有记录时，保留原来的入口 */
    if (colors.length === 0) {
      title.textContent = originalTitle;
      description.textContent = originalDescription;

      if (section.classList.contains("has-memory")) {
        action.innerHTML = originalAction;
      }

      section.classList.remove("has-memory");
      return;
    }

    section.classList.add("has-memory");

    title.textContent = "오늘의 색 찾기, 시작!";

    description.textContent =
      "오늘 지나온 공간에서 미처 발견하지 못한 색을 찾아보세요.";

    /* 在原来的气泡位置显示已选颜色 */
    colors.forEach((item) => {
      const bubble = previewBubbles.find(
        (element) => element.classList.contains(item.bubbleId)
      );

      bubble.classList.add("memory-chosen");
      bubble.style.setProperty("--c", item.color);

      /* 兼容首页仍保留的原生颜色控件 */
      const colorInput = bubble.querySelector('input[type="color"]');

      if (colorInput) {
        colorInput.value = item.color;
      }
    });

    /*
     * 固定结构；实际颜色通过 style 设置。
     * 地图按钮先连接首页现有的 #map 区域。
     */
    action.innerHTML = `
      <div class="memory-complete-card">
        <div class="memory-saved">
          <span class="memory-saved-label">기억 속 오늘</span>
          <div class="memory-saved-colors"></div>
        </div>

        <div class="memory-next-actions">
          <a class="memory-start-button" href="#map">
            오늘의 길 살펴보기
            <span aria-hidden="true">→</span>
          </a>

          <a class="memory-edit-link" href="#color">
            색 다시 고르기
          </a>
        </div>
      </div>

      <p>기억한 색을 가지고, 오늘의 공간을 다시 만나 보세요.</p>
    `;

    const swatchContainer = action.querySelector(
      ".memory-saved-colors"
    );

    colors.forEach((item, index) => {
      const swatch = document.createElement("span");

      swatch.className = "memory-saved-swatch";
      swatch.style.backgroundColor = item.color;

      swatch.setAttribute("role", "img");
      swatch.setAttribute(
        "aria-label",
        `${index + 1}번째 기억 색 ${item.color}`
      );

      swatchContainer.append(swatch);
    });
  }

  renderMemoryState();

  /* 浏览器后退或从其他页面返回时重新读取 */
  window.addEventListener("pageshow", renderMemoryState);
  window.addEventListener('app:route', event => {
    if(event.detail.view === 'home') renderMemoryState();
  });
})();
})();
