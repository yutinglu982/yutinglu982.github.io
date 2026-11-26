(function(){
"use strict";

/* 01. 场景配置：统一使用 900 × 600 坐标 */
const SCENES = {
  home: {
    name: "방",
    label: "집",
    file: "room.svg",
    objects: [
      {
        id: "lamp",
        name: "스탠드",
        points: "18,303 23,287 39,276 57,276 71,287 78,304",
        mark: [48, 290],
        camera: [0, 145, 435, 290],

      },
      {
        id: "plant",
        name: "화분",
        points: "610,343 635,343 632,365 614,365",
        mark: [623, 355],

      },
      { id: "laptop", name: "노트북",
        d: "M250 279 L304 283 L311 313 L337 316 L333 321 L246 320 L245 315 L255 312 Z", mark: [290, 304] },
      { id: "chair", name: "의자",
        d: "M353 357 Q350 337 362 312 Q371 303 393 305 L419 309 Q428 312 424 326 L417 356 Q415 364 407 372 Q419 382 409 387 Q379 396 352 393 L303 382 Q291 379 302 372 L344 367 Z", mark: [379, 354] },
      { id: "mirror", name: "거울",
        d: "M654 420 L666 232 L735 222 L723 449 Z M661 417 L671 238 L728 229 L717 440 Z", mark: [696, 332] },
      { id: "ceiling-lamp", name: "천장 조명",
        d: "M501 47 L502 39 Q506 34 513 38 L514 47 Q550 54 564 91 L565 101 Q554 115 501 114 Q468 113 451 104 Q450 95 459 77 Q473 54 501 47 Z", mark: [508, 83] },
      { id: "pillow", name: "베개",
        d: "M0 337 Q30 342 58 351 Q80 361 93 378 Q72 375 46 380 Q19 381 0 401 Z", mark: [40, 366] }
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
        d: "M74 292 Q74 288 86 289 Q97 290 96 295 L92 320 Q91 325 84 325 Q77 324 77 319 Z",
        mark: [85, 308],

      },
      { id: "table", name: "원형 탁자",
        d: "M106 444 Q140 423 213 419 L215 448 Q221 455 234 451 L243 419 Q301 419 328 434 Q350 447 322 462 Q295 480 220 484 Q156 485 119 470 Q105 461 106 444 Z", mark: [260, 451] },
      { id: "chair", name: "의자",
        d: "M35 451 Q34 442 48 444 L102 457 Q122 462 131 483 L139 506 Q174 502 199 517 Q213 525 198 535 Q177 545 135 548 Q95 547 66 535 Q55 528 51 513 Z", mark: [88, 505] },
      { id: "plant", name: "화분",
        d: "M345 229 Q342 220 349 222 L359 229 L358 221 Q365 217 365 225 L370 232 Q380 226 381 234 L370 244 L370 249 L374 250 L373 264 L350 264 L349 250 L353 248 L353 241 Q342 242 345 229 Z", mark: [362, 250] },
      { id: "window", name: "창문",
        d: "M65 52 L210 108 L208 260 Q195 258 185 271 L150 282 L145 270 L105 274 L100 263 L65 261 Z", mark: [155, 183] },
      { id: "coffee-machine", name: "커피 머신",
        d: "M515 249 Q514 240 524 238 L596 238 Q603 239 603 246 L603 281 Q601 293 592 295 L524 292 Q514 290 514 282 Z", mark: [559, 270] }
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

      },
      { id: "bench", name: "벤치",
        d: "M802 362 L900 350 L900 596 Q877 579 866 552 L756 443 Q756 421 783 421 L800 419 Z", mark: [849, 455] },
      { id: "platform-door", name: "승강장 안전문",
        d: "M65 281 L172 302 L170 477 L65 522 Z M72 289 L164 308 L163 464 L72 505 Z", mark: [120, 385] },
      { id: "tactile-strip", name: "점자 블록",
        d: "M0 579 Q210 495 373 443 L474 414 L455 427 Q271 490 128 600 L67 600 Q192 523 300 478 Q163 537 26 600 L0 600 Z", mark: [195, 527] }
    ]
  },

  train: {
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

      },
      { id: "pole", name: "기둥 손잡이",
        d: "M330 74 L340 74 L341 538 Q345 547 337 549 L328 548 Q325 546 329 540 Z", mark: [334, 292] },
      { id: "seat", name: "좌석",
        d: "M158 346 Q200 339 234 340 Q251 339 258 354 L264 367 Q239 355 237 389 L228 423 L232 446 Q197 453 159 474 Z", mark: [190, 400] },
      { id: "window", name: "창문",
        d: "M161 83 Q176 87 216 104 Q241 112 243 141 L242 312 Q241 330 228 333 L161 339 Z", mark: [202, 212] },
      { id: "door", name: "차량 문",
        d: "M353 158 Q359 146 372 154 L397 166 L396 429 L347 447 L347 170 Z M365 181 Q372 169 386 181 L390 314 Q388 324 368 323 L364 311 Z", mark: [375, 369] },
      { id: "extra-ring", name: "고리 손잡이",
        d: "M388 46 L395 49 L396 80 L413 105 Q416 111 406 112 L382 111 Q373 110 376 102 L387 82 Z M391 89 L383 103 L405 104 L397 91 Z", mark: [393, 98] },
      { id: "notice", name: "차내 안내판",
        d: "M586 188 Q610 187 643 191 L643 205 L585 203 Z", mark: [614, 197] }
    ]
  },
  bus: { name: "버스", file: null, objects: [] },
  school: { name: "학교", file: null, objects: [] }
};

window.ColorDay.sceneCatalog = Object.fromEntries(Object.entries(SCENES).map(([id, config]) =>
  [id, {
    name: config.name,
    ready: Boolean(config.file && config.objects.length),
    objectNames: Object.fromEntries(config.objects.map(object => [object.id, object.name]))
  }]
));

/* 02. 数据与页面元素 */
const KEY = "colorOfTheDay.observedColors";
let sceneId = 'home';
let scene = SCENES[sceneId];
const $ = (id) => document.getElementById(id);

const svg = $("scene-svg");
const dialog = $("object-dialog");
const SVG_NS = "http://www.w3.org/2000/svg";
const overview = [0, 0, 900, 600];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let cameraState = "overview";
let viewBox = overview;
let cameraFrame;
let panelAnimation;
let objectTrigger;

function setViewBox(box) {
  viewBox = box;
  svg.setAttribute("viewBox", box.join(" "));
}

function moveCamera(destination, duration, onFrame, onFinish) {
  cancelAnimationFrame(cameraFrame);
  if (reducedMotion.matches) {
    setViewBox(destination);
    onFrame(1);
    onFinish();
    return;
  }

  const origin = viewBox;
  const start = performance.now();
  function step(time) {
    const progress = Math.min(1, Math.max(0, (time - start) / duration));
    const eased = (1 - Math.cos(Math.PI * progress)) / 2;
    setViewBox(origin.map((value, index) =>
      value + (destination[index] - value) * eased
    ));
    onFrame(progress);
    if (progress < 1) cameraFrame = requestAnimationFrame(step);
    else onFinish();
  }
  cameraFrame = requestAnimationFrame(step);
}

let active = null;
let records = new Map();
let storageReadable = true;

// Older saves can contain several objects per scene. Keep the latest color
// and carry forward which objects were explored.
function readSceneColors() {
  const stored = JSON.parse(localStorage.getItem(KEY) || "[]");
  if (!Array.isArray(stored)) throw new Error("Invalid collection");
  const colors = new Map();
  for (const record of stored) {
    const id = record?.sceneId === "carriage" ? "train" : record?.sceneId;
    const objects = SCENES[id]?.objects;
    if (!objects?.some(object => object.id === record.objectId) ||
        !/^#[0-9a-f]{6}$/i.test(record.color)) continue;
    const previous = colors.get(id);
    const timestamp = item => String(item.updatedAt || item.collectedAt || "");
    const latest = !previous || timestamp(record) >= timestamp(previous) ? record : previous;
    const exploredIds = objects.map(object => object.id).filter(id =>
      previous?.exploredIds.includes(id) || id === record.objectId ||
      (Array.isArray(record.exploredIds) && record.exploredIds.includes(id))
    );
    colors.set(id, { ...latest, sceneId: id, exploredIds });
  }
  return colors;
}
window.ColorDay.readSceneColors = readSceneColors;

function findRecord(object) {
  const record = records.get(sceneId);
  return record?.objectId === object.id ? record : undefined;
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
  records = new Map();
  storageReadable = true;
  try {
    records = readSceneColors();
  } catch (error) {
    storageReadable = false;
  }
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

  const shape = make(object.d ? "path" : "polygon", {
    class: "scene-shape",
    ...(object.d ? { d: object.d, "fill-rule": "evenodd" } : { points: object.points })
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
    selectObject(object, link);
  });

  button.addEventListener("click", () => {
    selectObject(object, button);
  });
});

  render();
}

/* 04. 在物件附近放置色板 */
function placeDialog(anchor) {
  const box = anchor.getBoundingClientRect();
  const rect = dialog.getBoundingClientRect();

  if (dialog.classList.contains("focused-editor")) {
    const right = box.right + 24;
    const left = box.left - rect.width - 24;
    const side = right + rect.width + 12 <= window.innerWidth ? right : left;
    const fitsBeside = side >= 12;
    dialog.style.left = (fitsBeside ? side : (window.innerWidth - rect.width) / 2) + "px";
    dialog.style.top = Math.max(12, Math.min(
      fitsBeside ? box.top - 44 : box.bottom + 14,
      window.innerHeight - rect.height - 12
    )) + "px";
    return;
  }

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

function selectObject(object, trigger) {
  if (cameraState !== "overview") return;
  cameraState = "focusing";
  objectTrigger = trigger;
  const hotspot = targets.get(object.id).link;
  hotspot.classList.add("is-camera-target");
  const [x, y] = object.mark;
  const destination = object.camera || [
    Math.max(0, Math.min(450, x - 225)),
    Math.max(0, Math.min(300, y - 150)),
    450, 300
  ];
  moveCamera(destination, 520, (progress) => {
    if (progress < 0.78) return;
    if (!dialog.open) {
      dialog.classList.add("focused-editor");
      openObject(object, hotspot);
      if (!reducedMotion.matches) {
        panelAnimation = dialog.animate(
          [{ opacity: 0 }, { opacity: 1 }],
          { duration: 180, easing: "ease-out" }
        );
      }
    }
    placeDialog(hotspot);
  }, () => {
    cameraState = "focused";
  });
}

function returnFromObject(showCompletion = false) {
  if (cameraState === "returning") return;
  cameraState = "returning";
  cancelAnimationFrame(cameraFrame);

  function pullBack() {
    if (dialog.open) dialog.close();
    moveCamera(overview, 490, () => {}, () => {
      cameraState = "overview";
      dialog.classList.remove("focused-editor");
      svg.querySelector(".is-camera-target")?.classList.remove("is-camera-target");
      objectTrigger.focus({ preventScroll: true });
      objectTrigger = null;
      if (showCompletion) $("scene-done").showModal();
    });
  }

  if (!dialog.open || reducedMotion.matches) {
    panelAnimation?.cancel();
    pullBack();
    return;
  }
  const opacity = getComputedStyle(dialog).opacity;
  panelAnimation?.cancel();
  panelAnimation = dialog.animate(
    [{ opacity }, { opacity: 0 }],
    { duration: 150, easing: "ease-in", fill: "forwards" }
  );
  panelAnimation.onfinish = () => {
    panelAnimation.cancel();
    pullBack();
  };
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
  if (cameraState === "overview") dialog.close();
  else returnFromObject();
});

dialog.addEventListener("close", () => {
  if (!dialog.open) active = null;
});

dialog.addEventListener("cancel", (event) => {
  if (cameraState === "overview") return;
  event.preventDefault();
  returnFromObject();
});

window.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || cameraState !== "focusing" || dialog.open) return;
  event.preventDefault();
  returnFromObject();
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

  if (!color || !active || cameraState === "returning") return;

  if (!storageReadable) {
    $("save-error").textContent =
      "저장된 기록을 읽지 못했어요. 기존 기록을 보호하기 위해 저장을 멈췄어요.";
    return;
  }

  let next;
  try {
    next = readSceneColors();
  } catch (error) {
    $("save-error").textContent = "저장된 기록을 읽지 못했어요.";
    return;
  }
  const previous = next.get(sceneId);
  const exploredIds = [...new Set([...(previous?.exploredIds || []), active.id])];
  const now = new Date().toISOString();
  next.set(sceneId, {
    sceneId,
    place: scene.name,
    objectId: active.id,
    object: active.name,
    color,
    exploredIds,
    collectedAt: previous?.collectedAt || now,
    updatedAt: now
  });

  try {
    localStorage.setItem(KEY, JSON.stringify([...next.values()]));
  } catch (error) {
    $("save-error").textContent =
      "저장하지 못했어요. 브라우저 저장 설정을 확인해 주세요.";
    return;
  }

  records = next;
  render();

  returnFromObject(!previous);
});

/* 07. 显示物件状态与全部收集记录 */
function render() {
  const explored = records.get(sceneId)?.exploredIds || [];

  scene.objects.forEach((object) => {
    const record = findRecord(object);
    const target = targets.get(object.id);

    const visited = explored.includes(object.id);

    target.link.style.setProperty(
      "--object-color",
      record?.color || "#D5DED3"
    );

    target.link.classList.toggle(
      "is-collected",
      Boolean(record)
    );

    target.check.style.display = visited ? "" : "none";

    target.button.classList.toggle(
      "is-collected",
      visited
    );

    target.button.textContent =
      object.name + (visited ? " ✓" : "");
  });

  $("scene-count").textContent = explored.length + " / " + scene.objects.length;
  $("scene-status").textContent = !storageReadable
    ? "저장된 기록을 읽지 못했어요. 브라우저 저장 설정을 확인해 주세요."
    : records.has(sceneId)
      ? "이 공간의 색을 바꾸려면 다른 사물도 살펴보세요."
      : "사물을 골라 이 공간의 색을 남겨 보세요.";

  $("next-scene").hidden = sceneId !== "platform";
  $("scene-nav").querySelectorAll("a").forEach(link => {
    if (link.hash === "#scene/" + sceneId) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  $("collection-tray").replaceChildren();
  $("total-count").textContent = records.size;
  $("collection-empty").hidden = records.size > 0;

  for (const [id, config] of Object.entries(SCENES)) {
    const record = records.get(id);
    if (!record) continue;
    const item = document.createElement("div");
    item.className = "collected-item";

    const swatch = document.createElement("span");
    swatch.className = "collected-swatch";
    swatch.style.backgroundColor = record.color;

    const label = document.createElement("span");
    label.textContent = config.label || config.name;
    swatch.setAttribute("role", "img");
    swatch.setAttribute("aria-label", record.color);

    item.append(swatch, label);
    $("collection-tray").append(item);
  }
}

$("stay-scene").addEventListener("click", () => {
  $("scene-done").close();
});

function resetCamera() {
  cancelAnimationFrame(cameraFrame);
  panelAnimation?.cancel();
  panelAnimation = null;
  cameraState = "overview";
  objectTrigger = null;
  active = null;
  dialog.classList.remove("focused-editor");
  svg.querySelector(".is-camera-target")?.classList.remove("is-camera-target");
  setViewBox(overview);
}

window.ColorDay.resetSceneCamera = resetCamera;
window.addEventListener('app:route', event => {
  resetCamera();
  if(event.detail.view === 'scene') buildScene(event.detail.sceneId);
});

})();
