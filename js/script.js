(function(){
"use strict";

/* 01. 元素与状态 */
const $ = (id) => document.getElementById(id);

const field = document.querySelector("#view-color .color-field");
const selected = new Set();
const bubbles = [];

let activeBubble = null;
let completed = false;
let hsv = { h: 0, s: 0, v: 100 };

const editor = $("color-editor");
const square = $("color-square");
const hex = $("editor-hex");

const hue = $("editor-hue");
const saturation = $("editor-saturation");
const brightness = $("editor-brightness");

const confirmDialog = $("confirm-dialog");

/* 02. 颜色转换 */
function normalizeHex(value) {
  let text = value.trim().replace(/^#/, "");

  if (/^[0-9a-f]{3}$/i.test(text)) {
    text = [...text].map((character) => character + character).join("");
  }

  return /^[0-9a-f]{6}$/i.test(text)
    ? "#" + text.toUpperCase()
    : null;
}

function toHSV(color) {
  const rgb = [1, 3, 5].map(
    (index) => parseInt(color.slice(index, index + 2), 16) / 255
  );

  const [r, g, b] = rgb;
  const max = Math.max(...rgb);
  const min = Math.min(...rgb);
  const difference = max - min;

  let h = 0;

  if (difference) {
    if (max === r) {
      h = ((g - b) / difference) % 6;
    } else if (max === g) {
      h = (b - r) / difference + 2;
    } else {
      h = (r - g) / difference + 4;
    }

    h = (h * 60 + 360) % 360;
  }

  return {
    h,
    s: max ? difference / max * 100 : 0,
    v: max * 100
  };
}

function toHex({ h, s, v }) {
  s /= 100;
  v /= 100;

  const c = v * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = v - c;

  const rgb =
    h < 60 ? [c, x, 0] :
    h < 120 ? [x, c, 0] :
    h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] :
    h < 300 ? [x, 0, c] :
    [c, 0, x];

  return "#" + rgb.map((number) =>
    Math.round((number + m) * 255)
      .toString(16)
      .padStart(2, "0")
  ).join("").toUpperCase();
}

/* 03. 更新选色面板的预览 */
function paint(writeHex = true) {
  const color = toHex(hsv);

  square.style.setProperty("--editor-hue", hsv.h);

  $("color-cursor").style.left = hsv.s + "%";
  $("color-cursor").style.top = (100 - hsv.v) + "%";
  $("editor-preview").style.backgroundColor = color;

  hue.value = hsv.h;
  saturation.value = hsv.s;
  brightness.value = hsv.v;

  if (writeHex) {
    hex.value = color;
  }
}

/* 04. 生成 42 个气泡按钮 */
field.querySelectorAll(".bubble").forEach((node) => node.remove());

for (let number = 1; number <= 42; number++) {
  const bubble = document.createElement("button");

  bubble.type = "button";
  bubble.className =
    `bubble color-circle bubble-button b${String(number).padStart(2, "0")}`;

  bubble.setAttribute(
    "aria-label",
    `${number}번 색 선택 및 변경`
  );

  bubble.setAttribute("aria-pressed", "false");
  bubble.setAttribute("aria-haspopup", "dialog");

  field.append(bubble);

  const style = getComputedStyle(bubble);

  bubble.dataset.color =
    normalizeHex(style.getPropertyValue("--c")) || "#FFFFFF";

  bubble.style.setProperty("--paint", bubble.dataset.color);

  const size = parseFloat(style.getPropertyValue("--s"));

  bubble.style.setProperty(
    "--float-y",
    size >= 8 ? "24px" : "36px"
  );

  bubble.style.setProperty(
    "--float-x",
    `${(number % 2 ? 1 : -1) * (size >= 8 ? 8 : 12)}px`
  );

  bubble.style.setProperty(
    "--float-speed",
    `${(size >= 8 ? 12 : 9) + number % 3}s`
  );

  const check = document.createElement("span");

  check.className = "selection-check";
  check.textContent = "✓";
  check.hidden = true;
  check.setAttribute("aria-hidden", "true");

  bubble.append(check);
  bubbles.push(bubble);

  bubble.addEventListener("click", () => {
    if (completed) return;

    if (selected.size >= 2 && !selected.has(bubble)) return;

    activeBubble = bubble;

    hsv = toHSV(bubble.dataset.color);
    paint();

    editor.showModal();
    hue.focus();
  });
}

/* 05. 渐变区域：支持鼠标和触屏 */
function moveCursor(event) {
  const rect = square.getBoundingClientRect();

  hsv.s = Math.max(
    0,
    Math.min(100, (event.clientX - rect.left) / rect.width * 100)
  );

  hsv.v = 100 - Math.max(
    0,
    Math.min(100, (event.clientY - rect.top) / rect.height * 100)
  );

  paint();
}

square.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;

  square.setPointerCapture(event.pointerId);
  moveCursor(event);
});

square.addEventListener("pointermove", (event) => {
  if (square.hasPointerCapture(event.pointerId)) {
    moveCursor(event);
  }
});

square.addEventListener("pointerup", (event) => {
  if (square.hasPointerCapture(event.pointerId)) {
    square.releasePointerCapture(event.pointerId);
  }
});

/* 06. 滑条和 HEX 输入 */
for (const [control, key] of [
  [hue, "h"],
  [saturation, "s"],
  [brightness, "v"]
]) {
  control.addEventListener("input", () => {
    hsv[key] = Number(control.value);
    paint();
  });
}

hex.addEventListener("input", () => {
  const color = normalizeHex(hex.value);

  if (color) {
    hsv = toHSV(color);
    paint(false);
  }
});

/* 07. 取消不更新气泡；应用才提交颜色 */
$("editor-cancel").addEventListener("click", () => {
  editor.close();
});

editor.addEventListener("close", () => {
  activeBubble = null;
});

$("editor-apply").addEventListener("click", () => {
  const color = normalizeHex(hex.value);

  if (!color) {
    hex.reportValidity();
    return;
  }

  if (!activeBubble) return;

  activeBubble.dataset.color = color;
  activeBubble.style.setProperty("--paint", color);

  selected.add(activeBubble);

  update();
  editor.close();
});

/* 08. 更新气泡、计数和底部颜色槽 */
function update() {
  $("count").textContent = `${selected.size} / 2`;
  $("finish").disabled = !selected.size || completed;

  bubbles.forEach((bubble) => {
    const chosen = selected.has(bubble);

    bubble.disabled =
      completed || (selected.size >= 2 && !chosen);

    bubble.classList.toggle("is-selected", chosen);

    bubble.classList.toggle(
      "is-unavailable",
      !chosen && bubble.disabled
    );

    bubble.setAttribute("aria-pressed", String(chosen));

    bubble.querySelector(".selection-check").hidden = !chosen;
  });

  $("slots").replaceChildren();

  [...selected].forEach((bubble, index) => {
    const chip = document.createElement("div");
    chip.className = "selected-chip";

    const swatch = document.createElement("span");
    swatch.className = "chip-swatch";
    swatch.style.backgroundColor = bubble.dataset.color;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-color";
    remove.textContent = "×";
    remove.disabled = completed;

    remove.setAttribute(
      "aria-label",
      `${index + 1}번째 색 선택 취소`
    );

    remove.addEventListener("click", () => {
      selected.delete(bubble);
      update();
      bubble.focus();
    });

    chip.append(swatch, remove);
    $("slots").append(chip);
  });

  for (let index = selected.size; index < 2; index++) {
    const empty = document.createElement("span");

    empty.className = "empty-slot";
    empty.setAttribute("aria-hidden", "true");

    $("slots").append(empty);
  }

  $("hint").textContent =
    selected.size === 2
      ? "두 가지 색을 골랐어요. 완료하거나 ×로 선택을 취소해 주세요."
      : selected.size === 1
        ? "한 가지 더 고르거나 선택을 완료해도 좋아요."
        : "원을 눌러 원하는 색을 두 가지까지 선택해 주세요.";
}

/* 09. 最终确认弹框 */
$("finish").addEventListener("click", () => {
  if (!selected.size || completed) return;

  $("confirmation-colors").replaceChildren();

  selected.forEach((bubble) => {
    const swatch = document.createElement("span");

    swatch.className = "confirmation-swatch";
    swatch.style.backgroundColor = bubble.dataset.color;

    swatch.setAttribute("role", "img");
    swatch.setAttribute("aria-label", bubble.dataset.color);

    $("confirmation-colors").append(swatch);
  });

  $("confirm-title").textContent =
    "이 색으로 선택을 완료할까요?";

  $("confirm-description").textContent =
    "수정하려면 돌아가서 선택한 색을 바꿀 수 있어요.";

  $("confirm-actions").hidden = false;
  $("done-actions").hidden = true;

  confirmDialog.showModal();
  $("edit-selection").focus();
});

/* 返回修改，保留当前选择 */
$("edit-selection").addEventListener("click", () => {
  confirmDialog.close();
});

/* 确认后才显示返回主页 */
/* 最终确认：保存颜色及其对应的气泡编号 */
$("confirm-selection").addEventListener("click", () => {
  if (selected.size === 0) return;

  const colors = [...selected].map((bubble) => ({
    bubbleId: [...bubble.classList].find(
      (name) => /^b\d{2}$/.test(name)
    ),
    color: bubble.dataset.color
  }));

  const record = {
    version: 1,
    colors,
    updatedAt: new Date().toISOString()
  };

  try {
    /*
     * 完整记录：
     * 用于首页标记气泡、重新修改和后续对比。
     */
    localStorage.setItem(
      "colorOfTheDay.memorySelection",
      JSON.stringify(record)
    );
  } catch (error) {
    alert(
      "색상을 저장하지 못했어요. 브라우저 저장 설정을 확인해 주세요."
    );
    return;
  }

  completed = true;
  update();

  $("confirm-title").textContent =
    "오늘의 색을 기억했어요.";

  $("confirm-description").textContent =
    "홈으로 돌아가 오늘 지나온 공간을 살펴보세요.";

  $("confirm-actions").hidden = true;
  $("done-actions").hidden = false;

  const homeLink = $("done-actions").querySelector("a");

  homeLink.href = "#places";
  homeLink.textContent = "홈에서 이어가기 →";
  homeLink.focus();
});

confirmDialog.addEventListener("cancel", (event) => {
  if (completed) event.preventDefault();
});

update();
/* Re-entering the color view restores only confirmed memory colors. */
const initialBubbleColors = new Map(bubbles.map(bubble => [bubble, bubble.dataset.color]));
function restoreMemory() {
  completed = false;
  selected.clear();
  bubbles.forEach(bubble => {
    bubble.dataset.color = initialBubbleColors.get(bubble);
    bubble.style.setProperty('--paint', bubble.dataset.color);
  });
  try {
    const record = JSON.parse(localStorage.getItem('colorOfTheDay.memorySelection') || 'null');
    if(Array.isArray(record?.colors)) for(const item of record.colors) {
      if(selected.size >= 2) break;
      if(!item || !/^b\d{2}$/.test(item.bubbleId) || !/^#[0-9a-f]{6}$/i.test(item.color)) continue;
      const bubble = bubbles.find(element => element.classList.contains(item.bubbleId));
      if(!bubble || selected.has(bubble)) continue;
      bubble.dataset.color = item.color;
      bubble.style.setProperty('--paint', item.color);
      selected.add(bubble);
    }
  } catch(error) { /* Keep existing saved data untouched. */ }
  $('confirm-actions').hidden = false;
  $('done-actions').hidden = true;
  update();
}
window.addEventListener('app:route', event => { if(event.detail.view === 'color') restoreMemory(); });

})();
