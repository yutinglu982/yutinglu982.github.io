(function(){
"use strict";

/* 01. 场景配置：统一使用 900 × 600 坐标 */
const SCENES = {
  home: {
    name: "방",
    file: "room.svg",
    objects: [
      {
        id: "lamp",
        name: "스탠드",
        points: "18,303 23,287 39,276 57,276 71,287 78,304",
        mark: [48, 290],

      },
      {
        id: "plant",
        name: "화분",
        points: "610,343 635,343 632,365 614,365",
        mark: [623, 355],

      }
    ]
  },

  cafe: {
    name: "카페",
    file: "cafe.svg",
    objects: [
      {
        id: "lamp",
        name: "펜던트 조명",
        points:
          "373,134 377,117 389,103 398,98 409,103 420,116 426,135 415,141 385,141",
        mark: [400, 123],

      },
      {
        id: "cup",
        name: "컵",
        points: "732,374 747,375 749,382 744,390 734,389",
        mark: [740, 383],

      }
    ]
  },

  platform: {
    name: "지하철역",
    file: "platform.svg",
    objects: [
      {
        id: "sign",
        name: "안내판",
        points: "369,114 559,104 563,158 371,172",
        mark: [464, 138],

      },
      {
        id: "suitcase",
        name: "여행 가방",
        points:
          "690,401 700,390 753,390 766,401 770,495 763,507 699,509 690,501",
        mark: [729, 449],

      }
    ]
  },

  carriage: {
    name: "지하철 안",
    file: "carriage.svg",
    objects: [
      {
        id: "bag",
        name: "가방",
        points:
          "229,430 238,413 243,381 247,366 257,367 267,390 277,408 287,424 301,449 291,463 267,467 234,462",
        mark: [264, 438],

      },
      {
        id: "handle",
        name: "손잡이",
        points: "322,65 335,40 342,34 350,43 362,65 358,75 326,75",
        mark: [342, 61],

      }
    ]
  }
};

/* 02. 数据与页面元素 */
const KEY = "colorOfTheDay.observedColors";
let sceneId = 'home';
let scene = SCENES[sceneId];
const $ = (id) => document.getElementById(id);

const svg = $("scene-svg");
const dialog = $("object-dialog");
const SVG_NS = "http://www.w3.org/2000/svg";

let active = null;
let records = [];
let storageReadable = true;

try {
  const stored = JSON.parse(localStorage.getItem(KEY) || "[]");

  if (!Array.isArray(stored)) {
    throw new Error("Invalid collection");
  }

  records = stored;
} catch (error) {
  storageReadable = false;
}

function findRecord(object) {
  return records.find((item) =>
    item &&
    item.sceneId === sceneId &&
    item.objectId === object.id &&
    /^#[0-9a-f]{6}$/i.test(item.color)
  );
}

function normalize(value) {
  let hex = value.trim().replace(/^#/, "");

  if (/^[0-9a-f]{3}$/i.test(hex)) {
    hex = [...hex].map((character) => character + character).join("");
  }

  return /^[0-9a-f]{6}$/i.test(hex)
    ? "#" + hex.toUpperCase()
    : null;
}

function make(tag, attributes) {
  const element = document.createElementNS(SVG_NS, tag);

  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }

  return element;
}

/* 03. 创建场景和物件热点 */
const targets = new Map();
function buildScene(id) {
  sceneId = Object.hasOwn(SCENES, id) ? id : 'home';
  scene = SCENES[sceneId];
  svg.replaceChildren();
  $('object-list').replaceChildren();
  targets.clear();
  records = []; storageReadable = true;
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '[]');
    if(!Array.isArray(stored)) throw new Error('Invalid collection');
    records = stored;
  } catch(error) { storageReadable = false; }
$("scene-title").textContent = scene.name;


svg.setAttribute(
  "aria-label",
  scene.name + "의 색을 수집할 수 있는 공간"
);

svg.append(
  make("image", {
    href: "images/" + scene.file,
    width: 900,
    height: 600,
    "aria-hidden": "true"
  })
);



scene.objects.forEach((object) => {
  const link = make("a", {
    href: "#object-dialog",
    class: "scene-object",
    "aria-label": object.name + " 색 선택",
    "aria-haspopup": "dialog"
  });

  const shape = make("polygon", {
    points: object.points
  });

  const check = make("text", {
    x: object.mark[0],
    y: object.mark[1] + 6,
    class: "object-check",
    "aria-hidden": "true"
  });

  check.textContent = "✓";

  link.append(shape, check);
  svg.append(link);

  const button = document.createElement("button");
  button.type = "button";
  button.textContent = object.name;

  $("object-list").append(button);
  targets.set(object.id, { link, button, check });

  link.addEventListener("click", (event) => {
    event.preventDefault();
    openObject(object, link);
  });

  button.addEventListener("click", () => {
    openObject(object, button);
  });
});

  render();
}

/* 04. 在物件附近放置色板 */
function placeDialog(anchor) {
  const box = anchor.getBoundingClientRect();
  const rect = dialog.getBoundingClientRect();

  const left = window.innerWidth <= 600
    ? (window.innerWidth - rect.width) / 2
    : Math.max(
        16,
        Math.min(
          box.right + 12,
          window.innerWidth - rect.width - 16
        )
      );

  const top = Math.max(
    16,
    Math.min(
      box.top,
      window.innerHeight - rect.height - 16
    )
  );

  dialog.style.left = left + "px";
  dialog.style.top = top + "px";
}

/* 自由选色：沿用气泡页的 HSV 渐变面板 */
let sceneDraftHSV = { h: 0, s: 0, v: 100 };
const sceneSquare = $('scene-color-square');
const sceneHue = $('scene-hue');
const sceneSaturation = $('scene-saturation');
const sceneBrightness = $('scene-brightness');
function sceneHexToHSV(color) {
  const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255);
  const [r, g, b] = rgb;
  const max = Math.max(...rgb), min = Math.min(...rgb), d = max - min;
  let h = 0;
  if (d) {
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? d / max * 100 : 0, v: max * 100 };
}
function sceneHSVToHex({ h, s, v }) {
  s /= 100; v /= 100;
  const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
  const rgb = h < 60 ? [c,x,0] : h < 120 ? [x,c,0] : h < 180 ? [0,c,x] : h < 240 ? [0,x,c] : h < 300 ? [x,0,c] : [c,0,x];
  return '#' + rgb.map(n => Math.round((n + m) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function paintSceneEditor(writeHex = true) {
  const color = sceneHSVToHex(sceneDraftHSV);
  sceneSquare.style.setProperty('--scene-hue', sceneDraftHSV.h);
  $('scene-color-cursor').style.left = sceneDraftHSV.s + '%';
  $('scene-color-cursor').style.top = (100 - sceneDraftHSV.v) + '%';
  $('draft-preview').style.backgroundColor = color;
  sceneHue.value = sceneDraftHSV.h;
  sceneSaturation.value = sceneDraftHSV.s;
  sceneBrightness.value = sceneDraftHSV.v;
  if (writeHex) $('object-hex').value = color;
}
function openObject(object, anchor) {
  active = object;
  $('object-title').textContent = object.name;
  $('save-error').textContent = '';
  sceneDraftHSV = sceneHexToHSV(findRecord(object)?.color || '#D5DED3');
  paintSceneEditor();
  dialog.showModal();
  placeDialog(anchor);
  sceneHue.focus({ preventScroll: true });
}
function moveSceneCursor(event) {
  const rect = sceneSquare.getBoundingClientRect();
  sceneDraftHSV.s = Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100));
  sceneDraftHSV.v = 100 - Math.max(0, Math.min(100, (event.clientY - rect.top) / rect.height * 100));
  paintSceneEditor();
}
sceneSquare.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  sceneSquare.setPointerCapture(event.pointerId);
  moveSceneCursor(event);
});
sceneSquare.addEventListener('pointermove', event => {
  if (sceneSquare.hasPointerCapture(event.pointerId)) moveSceneCursor(event);
});
sceneSquare.addEventListener('pointerup', event => {
  if (sceneSquare.hasPointerCapture(event.pointerId)) sceneSquare.releasePointerCapture(event.pointerId);
});
for (const [control, key] of [[sceneHue, 'h'], [sceneSaturation, 's'], [sceneBrightness, 'v']]) {
  control.addEventListener('input', () => {
    sceneDraftHSV[key] = Number(control.value);
    paintSceneEditor();
  });
}
$('object-hex').addEventListener('input', () => {
  const color = normalize($('object-hex').value);
  if (color) { sceneDraftHSV = sceneHexToHSV(color); paintSceneEditor(false); }
});

$("cancel-object").addEventListener("click", () => {
  dialog.close();
});

dialog.addEventListener("close", () => {
  active = null;
});

window.addEventListener("resize", () => {
  if (dialog.open && active) {
    placeDialog(targets.get(active.id).link);
  }
});

/* 06. 确认后才收集，重复改色不新增记录 */
$("object-form").addEventListener("submit", (event) => {
  event.preventDefault();

  const color = normalize($("object-hex").value);

  if (!color || !active) return;

  if (!storageReadable) {
    $("save-error").textContent =
      "저장된 기록을 읽지 못했어요. 기존 기록을 보호하기 위해 저장을 멈췄어요.";
    return;
  }

  const wasComplete = scene.objects.every(
    (object) => findRecord(object)
  );

  const previous = findRecord(active);
  const now = new Date().toISOString();

  const record = {
    sceneId,
    place: scene.name,
    objectId: active.id,
    object: active.name,
    color,
    collectedAt: previous?.collectedAt || now,
    updatedAt: now
  };

  const next = records.filter((item) =>
    !(item &&
      item.sceneId === sceneId &&
      item.objectId === active.id)
  );

  next.push(record);

  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (error) {
    $("save-error").textContent =
      "저장하지 못했어요. 브라우저 저장 설정을 확인해 주세요.";
    return;
  }

  records = next;
  dialog.close();
  render();

  if (
    !wasComplete &&
    scene.objects.every((object) => findRecord(object))
  ) {
    $("scene-done").showModal();
  }
});

/* 07. 显示物件状态与全部收集记录 */
function render() {
  let count = 0;

  scene.objects.forEach((object) => {
    const record = findRecord(object);
    const target = targets.get(object.id);

    if (record) count++;

    target.link.style.setProperty(
      "--object-color",
      record?.color || "#D5DED3"
    );

    target.link.classList.toggle(
      "is-collected",
      Boolean(record)
    );

    target.check.style.display = record ? "" : "none";

    target.button.classList.toggle(
      "is-collected",
      Boolean(record)
    );

    target.button.textContent =
      object.name + (record ? " ✓" : "");
  });

  $("scene-count").textContent =
    count + " / " + scene.objects.length;

  $("scene-status").textContent = !storageReadable
    ? "저장된 기록을 읽지 못했어요. 브라우저 저장 설정을 확인해 주세요."
    : count === scene.objects.length
      ? "이 공간의 색을 모두 모았어요."
      : count + "가지 색을 모았어요. 다른 사물도 살펴보세요.";

  $("next-scene").hidden = sceneId !== "platform";
  $("collection-tray").replaceChildren();

  const unique = new Map();

  records.forEach((record) => {
    const config = SCENES[record?.sceneId];

    if (
      config &&
      config.objects.some(
        (object) => object.id === record.objectId
      ) &&
      /^#[0-9a-f]{6}$/i.test(record.color)
    ) {
      unique.set(
        record.sceneId + ":" + record.objectId,
        record
      );
    }
  });

  const collected = [...unique.values()].sort(
    (a, b) =>
      String(a.collectedAt).localeCompare(
        String(b.collectedAt)
      )
  );

  $("total-count").textContent = collected.length;

  collected.forEach((record) => {
    const item = document.createElement("div");
    item.className = "collected-item";

    const swatch = document.createElement("span");
    swatch.className = "collected-swatch";
    swatch.style.backgroundColor = record.color;

    const label = document.createElement("span");
    label.textContent =
      record.place + " · " + record.object;

    item.append(swatch, label);
    $("collection-tray").append(item);
  });
}

$("stay-scene").addEventListener("click", () => {
  $("scene-done").close();
});

window.addEventListener('app:route', event => {
  if(event.detail.view === 'scene') buildScene(event.detail.sceneId);
});

})();
