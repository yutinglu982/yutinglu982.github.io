(function(){
"use strict";

/* 01. 场景配置：物件路径使用对应插画的坐标 */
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
        preview: [14, 270, 68, 68],
        previewPath: `M18 304 C16 291 29 277 45 275 Q49 272 52 275
          C67 276 79 289 77.5 304 Q74 306 57 306
          C62 313 62 328 56 334 Q54 337 51 331 Q49 327 36 330
          C34 322 35 312 39 306 Q22 306 18 304 Z`,

      },
      {
        id: "plant",
        name: "화분",
        points: "610,343 635,343 632,365 614,365",
        mark: [623, 355],
        preview: [597, 307, 56, 62],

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
        d: `M0 331 C12 329 26 329 36 329 C43 329 49 326.5 51.5 331
          C54 335 60 339 65 343.5 C74 350 78 360 83 365
          C86 369 87 373 90 375 Q94 378 94.5 379
          C82 380.5 73 384 66 385 C58 387 40 382 28 384.5
          C16 386 7 396 0 399 Z`, mark: [40, 366] }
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
        d: `M65 52 L104.5 67.25 L104.5 108.5
          Q102 110 101 115 L98.5 119.5
          C86 124 77.5 138 77 149.5
          C76.5 152 90 154 106 154 C119 154 133 153 133 150
          C132 137 124 124 114 120 L110 117 Q110 111 106.5 108.5
          L106.5 68.03 L210 108 L208 260 Q195 258 185 271
          L150 282 L145 270 L105 274 L100 263 L65 261 Z`, mark: [155, 183] },
      { id: "coffee-machine", name: "커피 머신",
        d: "M515 249 Q514 240 524 238 L596 238 Q603 239 603 246 L603 281 Q601 293 592 295 L524 292 Q514 290 514 282 Z", mark: [559, 270] }
    ]
  },

  platform: {
    enabled: false,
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
        d: "M802 362 L900 350 L900 596 Q877 579 866 552 L756 443 Q756 421 783 421 L800 419 Z", mark: [849, 455], isolatePreview: true },
      { id: "platform-door", name: "승강장 안전문",
        d: "M65 281 L172 302 L170 477 L65 522 Z M72 289 L164 308 L163 464 L72 505 Z", mark: [120, 385] },
      { id: "tactile-strip", name: "점자 블록",
        d: "M0 579 Q210 495 373 443 L474 414 L455 427 Q271 490 128 600 L67 600 Q192 523 300 478 Q163 537 26 600 L0 600 Z", mark: [195, 527],
        preview: [62, 485, 217, 115], isolatePreview: true }
    ]
  },

  train: {
    name: "지하철 안",
    file: "carriage.svg",
    retiredObjects: { "extra-ring": "고리 손잡이" },
    objects: [
      {
        id: "bag",
        name: "가방",
        d: `M250 365
          C256 362.5 263 364 267 370.5
          C272 378 273 390 280 398.5
          C282 401 287 399 292 400.5
          C296 401.5 295 404 297 409
          C300 417 303 422 306 429
          C309 436 311 442 310 446
          C309 451 304 454 299 455.5
          C289 458 277 465 267 466
          C260 467.5 251 465 245 464.5
          C240 463.5 234 462.5 232.5 458.5
          C230.5 454.5 233 449 232 444
          C231.5 438 229 435 227.5 432
          C226.5 428 230.5 422.5 234 418.5
          C237 414 239 409 240.5 405
          C242 399 240 386 241 379
          C242 373 246 367 250 365 Z
          M249.5 367.3 C244.6 372 241 380 242.2 391
          C243.7 401 242.5 409 239.1 416.5
          C236.6 422.1 232.4 425.6 230.5 428
          C229.2 430.8 232.7 432.5 236.7 431
          C241 429.6 245.5 427 244.3 423
          C241.9 418.8 243.2 413 244 407
          C245 397 241.8 391 243.3 380.5
          C244 374.5 247.4 370.2 249.5 367.3 Z
          M252.3 367.7 C247.8 371.7 246 377.5 247.5 384
          C248.4 390 251.4 399.2 254.9 404
          C252.5 398 251.2 387.5 250.5 379
          C250 373.8 251.4 370 252.3 367.7 Z
          M254.5 370 C252 368.2 254.6 382.5 256.4 391.5
          C257.6 398.8 259.7 408.5 262.7 408.5
          C266.5 408.8 266 400 265 395
          C263.7 385.6 263.5 377.5 254.5 370 Z
          M263 369.7 C268 373.6 270.5 382 273.6 390.5
          C276.2 397.7 278 401.5 275.8 402.5
          C273 400 269.1 389 267.4 383
          C265.8 377.4 264.5 373.7 263 369.7 Z`,
        mark: [264, 438]
      },
      {
        id: "handle",
        name: "손잡이",
        d: `M338 34 L347.5 34 Q348 38 350 41.5 L363.5 68
          Q365 72 361.5 75.5 Q358 76.8 353 76.8
          C344 76.8 336 78.1 329.5 78.3
          Q321 77.5 321 71 Q320.5 67.5 323.5 63 L337 36 Z
          M339.5 45 Q343 44.5 346 44.5 L356 65
          Q358 69.3 355.7 70.2 Q347 71.2 330 70.8 Q328 70.5 330 66 Z`,
        mark: [342, 61],
        isolatePreview: true,
        previewStroke: 1,

      },
      { id: "pole", name: "기둥 손잡이",
        d: "M330 74 L340 74 L341 538 Q345 547 337 549 L328 548 Q325 546 329 540 Z", mark: [334, 292],
        preview: [319, 467, 32, 90], isolatePreview: true },
      { id: "seat", name: "좌석",
        d: "M158 346 Q200 339 234 340 Q251 339 258 354 L264 367 Q239 355 237 389 L228 423 L232 446 Q197 453 159 474 Z", mark: [190, 400], isolatePreview: true },
      { id: "window", name: "창문", lightenArtwork: true,
        d: "M161 83 Q176 87 216 104 Q241 112 243 141 L242 312 Q241 330 228 333 L161 339 Z", mark: [202, 212], isolatePreview: true },
      { id: "door", name: "차량 문",
        d: "M353 158 Q359 146 372 154 L397 166 L396 429 L347 447 L347 170 Z M365 181 Q372 169 386 181 L390 314 Q388 324 368 323 L364 311 Z", mark: [375, 369] },
      { id: "notice", name: "차내 안내판",
        d: "M586 188 Q610 187 643 191 L643 205 L585 203 Z", mark: [614, 197] }
    ]
  },
  bus: {
    name: "버스",
    file: "bus.svg",
    size: [1536, 1024],
    retiredObjects: { seat: "좌석", pole: "안전봉" },
    objects: [
      {
        id: "bag", name: "가방", mark: [180, 898],
        d: `M0 896 Q5 889 11 888 Q20 835 44 826 Q63 817 86 814
          Q96 777 125 762 Q150 747 179 761 Q205 771 212 796
          Q242 798 263 809 Q278 818 289 847 L327 957
          Q337 956 338 969 L341 983 Q341 989 336 991 L349 1024 H0 Z
          M118 809 Q121 788 133 778 Q145 767 158 772
          Q171 775 180 795 Q150 797 118 809 Z
          M15 990 Q6 936 17 896 Q26 862 48 851
          Q40 872 30 923 Z`
      },
      {
        id: "handle", name: "손잡이", mark: [520, 214],
        d: `M513 105 L512 98 Q507 91 511 83 Q515 78 519 82
          Q523 77 528 81 Q535 87 531 101 L529 106
          Q535 110 538 126 L554 184 Q561 204 552 215
          Q545 222 530 221 L502 222 Q488 221 486 207
          Q484 196 490 172 L503 123 Q507 109 513 105 Z
          M515 137 Q519 126 524 136 L539 183 Q544 201 535 203
          L508 205 Q499 205 504 189 Z
          M517 89 Q520 86 524 89 L525 101 L516 102 Z`
      },
      {
        id: "card-reader", name: "교통카드 단말기", mark: [1086, 523],
        outline: `M1003 485 Q1004 474 1015 473 Q1041 470 1059 473
          Q1069 474 1072 486 L1073 550 Q1074 564 1065 567
          Q1059 571 1049 572 L1012 571 Q997 569 997 555 Z`,
        cutouts: `M1021 484 L1047 484 Q1052 484 1051 489 Q1051 493 1047 493
          L1020 493 Q1017 493 1017 490 Q1017 484 1021 484 Z
          M1017 496 L1050 496 Q1057 496 1056 502 L1051 540
          Q1050 546 1046 546 L1013 545 Q1008 545 1009 540 L1013 502 Q1013 496 1017 496 Z
          M1021 554 A5 5 0 1 1 1011 554 A5 5 0 1 1 1021 554 Z
          M1035 555 A6 5 0 1 1 1023 555 A6 5 0 1 1 1035 555 Z
          M1047 555 A5 5 0 1 1 1037 555 A5 5 0 1 1 1047 555 Z`
      },
      {
        id: "stop-button", name: "하차 버튼", mark: [1327, 400],
        d: `M1300 369 Q1309 338 1329 333 Q1341 329 1352 331
          Q1362 333 1363 344 L1364 444 Q1363 458 1353 462
          L1325 463 Q1311 463 1303 443 Q1293 422 1298 382 Z`
      }
    ]
  },
  school: {
    name: "학교",
    file: "school.svg",
    size: [1536, 1024],
    retiredObjects: { backpack: "가방", curtain: "커튼" },
    objects: [
      {
        id: "water-bottle", name: "물병", mark: [406, 697],
        d: `M374 599 Q374 590 409 591 Q441 591 442 599 L442 623
          Q442 626 439 628 L441 635 Q448 642 448 652 L448 790
          Q448 809 408 810 Q368 809 367 794 L366 653
          Q366 642 373 635 L376 629 Q374 627 374 623 Z`
      },
      {
        id: "pencil-case", name: "필통", mark: [610, 774],
        d: `M501 775 Q504 752 518 744 Q542 732 601 732
          Q666 731 701 740 Q718 744 721 767 L723 777 L729 794
          Q730 800 723 797 L720 793 Q718 808 704 814 Q699 816 687 816
          L518 812 Q506 812 504 794 L500 798 Q492 799 495 792 Z`
      },
      {
        id: "book", name: "책", mark: [144, 780],
        d: `M0 764 L194 729 Q199 728 204 729 L294 748
          Q300 749 297 753 L294 756 L294 778 Q302 781 295 785
          L101 833 L0 808 Z`
      },
      {
        id: "notebook", name: "노트", mark: [290, 880],
        d: `M120 898 Q120 891 130 888 L335 806 Q341 804 348 805
          L511 830 Q517 831 514 836 L513 840 L338 952
          Q335 954 330 953 L122 918 Q111 916 111 912
          Q111 907 121 904 Z`
      },
      {
        id: "pen", name: "펜", mark: [476, 879],
        d: `M413 919 Q419 909 429 901 L517 842 Q530 832 534 836
          Q535 839 528 849 L526 854 Q526 860 518 866
          L501 876 Q498 878 496 874 L434 917 Q425 923 415 924
          Q411 924 413 919 Z`
      }
    ]
  }
};

const activeScenes = Object.entries(SCENES).filter(([, config]) => config.enabled !== false);
window.ColorDay.sceneCatalog = Object.fromEntries(activeScenes.map(([id, config]) =>
  [id, {
    name: config.name,
    ready: Boolean(config.file && config.objects.length),
    artwork: config.file && "images/" + config.file,
    objectNames: Object.fromEntries(config.objects.map(object => [object.id, object.name]))
  }]
));

/* 02. 数据与页面元素 */
const KEY = "colorOfTheDay.observedColors";
const guideKey = "colorOfTheDay.sceneGuideSeen";
let sceneId = 'home';
let scene = SCENES[sceneId];
const $ = (id) => document.getElementById(id);

const svg = $("scene-svg");
const dialog = $("object-dialog");
const sceneGuide = $("scene-guide");
let sceneGuideSeen = false;
const SVG_NS = "http://www.w3.org/2000/svg";
const defaultSize = [900, 600];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let cameraState = "overview";
let overview = [0, 0, ...defaultSize];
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

function readStoredColors() {
  const stored = JSON.parse(localStorage.getItem(KEY) || "[]");
  if (!Array.isArray(stored)) throw new Error("Invalid collection");
  return stored;
}

// Older saves can contain several objects per scene. Keep the latest color
// and carry forward which objects were explored for active scenes.
function readSceneColors(stored = readStoredColors()) {
  const colors = new Map();
  for (const record of stored) {
    const id = record?.sceneId === "carriage" ? "train" : record?.sceneId;
    if (!Object.hasOwn(window.ColorDay.sceneCatalog, id)) continue;
    const { objects, retiredObjects = {} } = SCENES[id];
    const object = objects.find(object => object.id === record.objectId);
    const retiredName = Object.hasOwn(retiredObjects, record.objectId)
      ? retiredObjects[record.objectId] : undefined;
    if ((!object && !retiredName) ||
        !/^#[0-9a-f]{6}$/i.test(record.color)) continue;
    const previous = colors.get(id);
    const timestamp = item => String(item.updatedAt || item.collectedAt || "");
    const latest = !previous || timestamp(record) >= timestamp(previous) ? record : previous;
    const exploredIds = objects.map(object => object.id).filter(id =>
      previous?.exploredIds.includes(id) || id === record.objectId ||
      (Array.isArray(record.exploredIds) && record.exploredIds.includes(id))
    );
    colors.set(id, {
      ...latest,
      sceneId: id,
      object: latest.object || object?.name || retiredName,
      exploredIds
    });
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
const previewObserver = "IntersectionObserver" in window
  ? new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.isConnected) continue;
      const image = target.querySelector("image");
      image.setAttribute("href", image.dataset.src);
      previewObserver.unobserve(target);
    }
  }, { rootMargin: "100px" })
  : null;

function releaseScene() {
  previewObserver?.disconnect();
  svg.replaceChildren();
  $("object-list").replaceChildren();
  targets.clear();
}

function createObjectHint(object, shape, artwork) {
  const bounds = shape.getBBox();
  const padding = Math.max(4, Math.max(bounds.width, bounds.height) * 0.05);
  const crop = object.preview || [
    bounds.x - padding, bounds.y - padding,
    bounds.width + padding * 2, bounds.height + padding * 2
  ];
  const [x, y, width, height] = crop;
  const preview = make("svg", {
    class: "object-preview",
    viewBox: crop.join(" "),
    "aria-hidden": "true"
  });
  const clipId = "object-preview-" + sceneId + "-" + object.id;
  const clip = make("clipPath", { id: clipId });
  clip.append(make("rect", { x, y, width, height }));
  const image = artwork.cloneNode();
  if (previewObserver) {
    image.dataset.src = image.getAttribute("href");
    image.removeAttribute("href");
  }
  image.setAttribute("clip-path", `url(#${clipId})`);
  preview.append(clip, image);

  if (object.previewPath || object.isolatePreview || scene.size) {
    const maskId = clipId + "-mask";
    const mask = make("mask", { id: maskId, maskUnits: "userSpaceOnUse", x, y, width, height });
    const silhouette = make("path", {
      d: object.previewPath || object.outline || object.d,
      fill: "white",
      "fill-rule": "evenodd",
      stroke: "white",
      "stroke-width": object.previewStroke ?? (object.previewPath || scene.size ? 2 : 8),
      "stroke-linejoin": "round"
    });
    mask.append(silhouette);
    image.setAttribute("mask", `url(#${maskId})`);
    preview.prepend(mask);
  }

  const label = document.createElement("span");
  label.textContent = object.name;

  const button = document.createElement("button");
  button.type = "button";
  button.dataset.object = object.id;
  button.setAttribute("aria-haspopup", "dialog");
  button.append(preview, label);
  previewObserver?.observe(preview);
  return button;
}

function buildScene(id) {
  sceneId = Object.hasOwn(SCENES, id) ? id : 'home';
  scene = SCENES[sceneId];
  releaseScene();
  const [width, height] = scene.size || defaultSize;
  overview = [0, 0, width, height];
  setViewBox(overview);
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

const artwork = make("image", {
  href: window.ColorDay.sceneCatalog[sceneId].artwork,
  width,
  height,
  overflow: "hidden",
  "aria-hidden": "true"
});
svg.append(artwork);

scene.objects.forEach((object) => {
  const link = make("a", {
    href: "#object-dialog",
    class: "scene-object",
    "data-object": object.id,
    "aria-label": object.name + " 색 선택",
    "aria-haspopup": "dialog"
  });

  const path = object.outline ? object.outline + " " + object.cutouts : object.d;
  const shape = make(path ? "path" : "polygon", {
    class: object.lightenArtwork ? "scene-shape scene-shape-lighten" : "scene-shape",
    ...(path ? { d: path, "fill-rule": "evenodd" } : { points: object.points })
  });

  const check = make("text", {
    x: object.mark[0],
    y: object.mark[1] + 6,
    class: "object-check",
    "aria-hidden": "true"
  });

  check.textContent = "✓";

  link.append(shape);
  if (object.outline) {
    link.append(make("path", { d: object.outline, fill: "transparent", "aria-hidden": "true" }));
  }
  link.append(check);
  svg.append(link);

  targets.set(object.id, link);

  link.addEventListener("click", (event) => {
    event.preventDefault();
    selectObject(object, link);
  });

});

const buttons = scene.objects.map(object => {
  const link = targets.get(object.id);
  const button = createObjectHint(object, link.firstElementChild, artwork);
  link.addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch") button.classList.add("is-hotspot-hovered");
  });
  link.addEventListener("pointerleave", () => button.classList.remove("is-hotspot-hovered"));
  link.addEventListener("focus", () => {
    if (link.matches(":focus-visible")) button.classList.add("is-hotspot-hovered");
  });
  link.addEventListener("blur", () => button.classList.remove("is-hotspot-hovered"));
  button.addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch") link.classList.add("is-hint-hovered");
  });
  button.addEventListener("pointerleave", () => link.classList.remove("is-hint-hovered"));
  button.addEventListener("focus", () => {
    if (button.matches(":focus-visible")) link.classList.add("is-hint-focused");
  });
  button.addEventListener("blur", () => link.classList.remove("is-hint-focused"));
  button.addEventListener("click", () => {
    selectObject(object, button);
  });
  return button;
});
$("object-list").append(...buttons);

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
  if (active) {
    const hotspot = targets.get(active.id);
    hotspot.style.setProperty("--draft-color", color);
    hotspot.classList.add("is-previewing");
  }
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
  const hotspot = targets.get(object.id);
  hotspot.classList.add("is-camera-target");
  const [x, y] = object.mark;
  const [, , width, height] = overview;
  const destination = object.camera || [
    Math.max(0, Math.min(width / 2, x - width / 4)),
    Math.max(0, Math.min(height / 2, y - height / 4)),
    width / 2, height / 2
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

let collectionFlight;

function playCollectionFlight(hotspot, { swatch, color }) {
  if (reducedMotion.matches || document.hidden || !swatch || !hotspot || !Element.prototype.animate) return;
  const from = hotspot.firstElementChild.getBoundingClientRect();
  const to = swatch.getBoundingClientRect();
  if (!from.width || !from.height || !to.width || !to.height) return;

  const size = Math.max(28, Math.min(48, Math.max(from.width, from.height)));
  const x = from.left + from.width / 2;
  const y = from.top + from.height / 2;
  const dx = to.left + to.width / 2 - x;
  const dy = to.top + to.height / 2 - y;
  const circle = document.createElement("span");
  circle.className = "scene-color-flight";
  circle.setAttribute("aria-hidden", "true");
  Object.assign(circle.style, {
    left: `${x - size / 2}px`, top: `${y - size / 2}px`,
    width: `${size}px`, height: `${size}px`, backgroundColor: color
  });
  document.body.append(circle);
  swatch.style.visibility = "hidden";

  const travel = 470;
  const move = circle.animate([
    { transform: "none", opacity: 1 },
    { transform: `translate(${dx}px, ${dy}px) scale(${to.width / size})`, opacity: getComputedStyle(swatch).opacity }
  ], { duration: travel, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "both" });
  const pulse = swatch.animate([
    { transform: "scale(1)", easing: "ease-out" },
    { transform: "scale(1.1)", easing: "ease-in-out" },
    { transform: "scale(1)" }
  ], { delay: travel, duration: 90 });
  move.finished.then(() => {
    circle.remove();
    swatch.style.removeProperty("visibility");
  }, () => {});

  const flight = { move, pulse, circle, swatch };
  collectionFlight = flight;
  pulse.finished.then(() => {
    if (collectionFlight === flight) collectionFlight = null;
  }, () => {});
  return pulse;
}

function finishCollectionFlight() {
  collectionFlight?.move.finish();
  collectionFlight?.pulse.finish();
}

window.addEventListener("resize", finishCollectionFlight);
document.addEventListener("scroll", finishCollectionFlight, { passive: true });
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) finishCollectionFlight();
});

function returnFromObject(onReturn, collection) {
  if (cameraState === "returning") return;
  cameraState = "returning";
  cancelAnimationFrame(cameraFrame);
  const hotspot = targets.get(active?.id);
  active = null;

  function pullBack() {
    hotspot?.classList.remove("is-previewing");
    hotspot?.style.removeProperty("--draft-color");
    if (dialog.open) dialog.close();
    const flight = collection && playCollectionFlight(hotspot, collection);
    const finishReturn = () => {
      cameraState = "overview";
      dialog.classList.remove("focused-editor");
      svg.querySelector(".is-camera-target")?.classList.remove("is-camera-target");
      const trigger = objectTrigger;
      objectTrigger = null;
      trigger?.focus({ preventScroll: true });
      onReturn?.();
    };
    moveCamera(overview, 490, () => {}, () => {
      if (flight) flight.finished.then(finishReturn, () => {});
      else finishReturn();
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
    placeDialog(targets.get(active.id));
  }
});

/* 06. 确认后才收集，重复改色不新增记录 */
$("object-form").addEventListener("submit", (event) => {
  event.preventDefault();

  const color = normalize($("object-hex").value);

  if (!dialog.open || !color || !active || cameraState === "returning") return;

  if (!storageReadable) {
    $("save-error").textContent =
      "저장된 기록을 읽지 못했어요. 기존 기록을 보호하기 위해 저장을 멈췄어요.";
    return;
  }

  let next;
  let inactiveRecords;
  try {
    const stored = readStoredColors();
    next = readSceneColors(stored);
    inactiveRecords = stored.filter(record => SCENES[record?.sceneId]?.enabled === false);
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
    localStorage.setItem(KEY, JSON.stringify([...next.values(), ...inactiveRecords]));
  } catch (error) {
    $("save-error").textContent =
      "저장하지 못했어요. 브라우저 저장 설정을 확인해 주세요.";
    return;
  }

  records = next;
  const collection = { swatch: render(), color };

  if (previous) {
    returnFromObject(undefined, collection);
    return;
  }
  const remaining = activeScenes.filter(([id]) => !next.has(id));
  if (!remaining.length) window.ColorDay.queueExplorationCompletion();
  returnFromObject(() => continueExploration(remaining), collection);
});

function continueExploration(remaining) {
  $("scene-next-places").replaceChildren(...remaining.map(([id, config]) => {
    const link = document.createElement("a");
    link.className = "primary";
    link.href = "#scene/" + id;
    link.textContent = config.label || config.name;
    return link;
  }));
  if (remaining.length) $("scene-done").showModal();
  else window.ColorDay.navigate("#explore-map");
}

/* 07. 显示物件状态与全部收集记录 */
function render() {
  const explored = records.get(sceneId)?.exploredIds || [];

  scene.objects.forEach((object) => {
    const record = findRecord(object);
    const hotspot = targets.get(object.id);

    hotspot.style.setProperty(
      "--object-color",
      record?.color || "#D5DED3"
    );

    hotspot.classList.toggle(
      "is-collected",
      Boolean(record)
    );
  });

  $("scene-count").textContent = explored.length + " / " + scene.objects.length;
  $("scene-status").textContent = !storageReadable
    ? "저장된 기록을 읽지 못했어요. 브라우저 저장 설정을 확인해 주세요."
    : records.has(sceneId)
      ? "이 공간의 색을 바꾸려면 다른 사물도 살펴보세요."
      : "사물을 골라 이 공간의 색을 남겨 보세요.";

  $("scene-nav").querySelectorAll("a").forEach(link => {
    if (link.hash === "#scene/" + sceneId) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  $("collection-tray").replaceChildren();
  $("total-count").textContent = records.size;
  $("collection-empty").hidden = records.size > 0;
  $("scene-compare").classList.toggle("is-unavailable", records.size !== activeScenes.length);

  let currentSwatch;
  for (const [id, config] of activeScenes) {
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
    if (id === sceneId) currentSwatch = swatch;
  }
  return currentSwatch;
}

$("stay-scene").addEventListener("click", () => {
  $("scene-done").close();
});

function resetCamera() {
  if (collectionFlight) {
    collectionFlight.move.cancel();
    collectionFlight.pulse.cancel();
    collectionFlight.circle.remove();
    collectionFlight.swatch.style.removeProperty("visibility");
    collectionFlight = null;
  }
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
window.ColorDay.resetSceneCollection = () => {
  sceneGuideSeen = false;
  try { localStorage.removeItem(guideKey); } catch { /* Storage is optional for the guide. */ }
  resetCamera();
  records.clear();
  storageReadable = true;
  if (targets.size) releaseScene();
  $("collection-tray").replaceChildren();
  $("collection-empty").hidden = false;
  $("total-count").textContent = "0";
};

function showSceneGuide() {
  if ($("view-scene").hidden || $("app").inert || sceneGuideSeen) return;
  try {
    sceneGuideSeen = localStorage.getItem(guideKey) === "1";
  } catch { /* Keep the in-memory state when storage is unavailable. */ }
  if (sceneGuideSeen) return;

  sceneGuide.showModal();
  sceneGuideSeen = true;
  try { localStorage.setItem(guideKey, "1"); } catch { /* Keep the in-memory state. */ }
}

window.addEventListener("app:scene-transition-end", showSceneGuide);
window.addEventListener('app:route', event => {
  resetCamera();
  if (event.detail.view === "scene") {
    buildScene(event.detail.sceneId);
    requestAnimationFrame(showSceneGuide);
  } else if (targets.size) {
    releaseScene();
  }
});

})();
