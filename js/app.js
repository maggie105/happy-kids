const STORAGE_KEY = "happy-kids-progress-v1";

const worldInfo = {
  vehicles: { title: "車車世界", icon: "🚒", copy: "車車世界準備中，敬請期待！" },
  animals: { title: "動物世界", icon: "🐘", copy: "動物世界正在準備中，之後可以認識動物、聽動物叫聲。" },
  fruits: { title: "水果世界", icon: "🍎", copy: "水果世界正在準備中，之後可以認識水果、顏色和形狀。" },
  puzzles: { title: "益智世界", icon: "🧩", copy: "益智世界準備中，敬請期待！" },
  sounds: { title: "聲音世界", icon: "🎵", copy: "聲音世界正在準備中，之後可以探索樂器和生活中的聲音。" }
};

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { stars: Number.isInteger(saved?.stars) && saved.stars >= 0 ? saved.stars : 0 };
  } catch {
    return { stars: 0 };
  }
}

let progress = readProgress();

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  renderStars();
}

function renderStars() {
  document.querySelector("#star-count").textContent = progress.stars;
  document.querySelector("#parent-star-count").textContent = progress.stars;
}

const comingDialog = document.querySelector("#coming-dialog");
document.querySelectorAll("[data-world]").forEach((card) => {
  card.addEventListener("click", () => {
    if (card.dataset.world === "animals") { openWorld(animalWorld); return; }
    if (card.dataset.world === "puzzles") { openPuzzleWorld(); return; }
    if (card.dataset.world === "fruits") { openFruitWorld(); return; }
    const world = worldInfo[card.dataset.world];
    document.querySelector("#coming-icon").textContent = world.icon;
    document.querySelector("#coming-title").textContent = world.title;
    document.querySelector("#coming-copy").textContent = world.copy;
    comingDialog.showModal();
  });
});

const parentDialog = document.querySelector("#parent-dialog");
document.querySelector("#parent-button").addEventListener("click", () => {
  renderStars();
  parentDialog.showModal();
});

document.querySelector("#reset-stars").addEventListener("click", () => {
  const confirmed = window.confirm("確定要重設目前累積的星星嗎？");
  if (!confirmed) return;
  progress = { stars: 0 };
  saveProgress();
});

renderStars();

// Later game modules can award stars through this shared function.
window.HappyKids = {
  addStars(amount = 1) {
    const value = Number(amount);
    if (!Number.isInteger(value) || value <= 0) return;
    progress.stars += value;
    saveProgress();
  },
  getProgress() {
    return { ...progress };
  }
};

/* ---------- Watercolor assets ---------- */
document.querySelectorAll("img[data-asset]").forEach((img) => {
  const src = window.HappyKidsAssets?.[img.dataset.asset];
  if (src) img.src = src;
});

/* ---------- Tap-and-listen worlds (Animal / Vehicle) ---------- */
const homeView = document.querySelector("#home-view");
let lastSpoken = "";
let lastAction = null; // { type:"speak", text, promptEl } | { type:"item", world, item, afterText }
let currentAudio = null;
let soundToken = 0;

function stopSound() {
  soundToken += 1;
  if (currentAudio) {
    try { currentAudio.pause(); currentAudio.removeAttribute("src"); currentAudio.load(); } catch {}
    currentAudio = null;
  }
}

function speak(text, promptEl) {
  stopSound();
  lastSpoken = text;
  lastAction = { type: "speak", text, promptEl };
  if (promptEl) promptEl.textContent = text;
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "zh-TW";
    utter.rate = 0.85;
    utter.pitch = 1.1;
    const voice = window.speechSynthesis.getVoices()
      .find((v) => v.lang && v.lang.toLowerCase().startsWith("zh"));
    if (voice) utter.voice = voice;
    window.speechSynthesis.speak(utter);
  } catch { /* visual prompt still shows for parents */ }
}

/* Play the item's REAL recording first, then gently say its name.
   Falls back to speech only if the recording cannot play. */
function playItemSound(world, item, afterText, onDone) {
  stopSound();
  try { window.speechSynthesis?.cancel(); } catch {}
  const token = soundToken;
  lastAction = { type: "item", world, item, afterText };
  world.promptEl.textContent = item.name + "！";
  const src = window.HappyKidsSounds?.[world.soundKey(item)];
  let finished = false;
  const finish = () => {
    if (finished || token !== soundToken) return;
    finished = true;
    currentAudio = null;
    if (afterText) {
      speak(afterText, world.promptEl);
      // speak() records a speak-action; restore item action so 🔊 replays the sound
      lastAction = { type: "item", world, item, afterText };
    }
    if (onDone) onDone();
  };
  if (!src) { finish(); return; }
  try {
    const audio = new Audio(src);
    audio.preload = "auto";
    currentAudio = audio;
    audio.addEventListener("ended", finish);
    audio.addEventListener("error", finish);
    const played = audio.play();
    if (played && played.catch) played.catch(finish);
    setTimeout(finish, 6000); // safety net if "ended" never fires
  } catch {
    finish();
  }
}

function celebrateStar() {
  const el = document.querySelector("#star-celebration");
  el.hidden = false;
  el.classList.remove("star-celebration");
  void el.offsetWidth; // restart animation
  el.classList.add("star-celebration");
  setTimeout(() => { el.hidden = true; }, 1450);
}

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createWorld(config) {
  const world = {
    ...config,
    viewEl: document.querySelector(config.view),
    gridEl: document.querySelector(config.grid),
    promptEl: document.querySelector(config.prompt),
    mode: "explore",
    visited: new Set(),
    exploreStarAwarded: false,
    findTarget: null,
    findCorrectCount: 0
  };

  function card(item) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = config.cardClass;
    btn.dataset.item = item.id;
    btn.setAttribute("aria-label", item.name);
    const img = document.createElement("img");
    img.src = window.HappyKidsAssets?.[config.assetKey(item)] || "";
    img.alt = item.name + "水彩插畫";
    const label = document.createElement("span");
    label.className = config.nameClass;
    label.textContent = item.name;
    btn.append(img, label);
    if (world.mode === "explore" && world.visited.has(item.id)) {
      const badge = document.createElement("span");
      badge.className = "visited-badge";
      badge.textContent = "⭐";
      btn.append(badge);
    }
    btn.addEventListener("click", () => onTap(item, btn));
    return btn;
  }

  function renderExplore() {
    world.gridEl.classList.remove("find-mode");
    world.gridEl.replaceChildren(...config.items.map(card));
  }

  function nextFindRound() {
    world.findTarget = config.items[Math.floor(Math.random() * config.items.length)];
    const others = shuffle(config.items.filter((a) => a.id !== world.findTarget.id)).slice(0, 2);
    const choices = shuffle([world.findTarget, ...others]);
    world.gridEl.classList.add("find-mode");
    world.gridEl.replaceChildren(...choices.map(card));
    speak("哪一個是" + world.findTarget.name + "？", world.promptEl);
  }

  function onTap(item, btn) {
    btn.classList.remove("bouncing", "shaking");
    void btn.offsetWidth;
    if (world.mode === "explore") {
      btn.classList.add("bouncing");
      world.visited.add(item.id);
      if (!btn.querySelector(".visited-badge")) {
        const badge = document.createElement("span");
        badge.className = "visited-badge";
        badge.textContent = "⭐";
        btn.append(badge);
      }
      if (world.visited.size === config.items.length && !world.exploreStarAwarded) {
        world.exploreStarAwarded = true;
        playItemSound(world, item, config.allDoneText, () => {
          window.HappyKids.addStars(1);
          celebrateStar();
        });
      } else {
        playItemSound(world, item, item.name + "！");
      }
      return;
    }
    // find mode: no failure state, gentle shake + encouragement
    if (item.id === world.findTarget.id) {
      btn.classList.add("bouncing");
      world.findCorrectCount += 1;
      celebrateStar();
      if (world.findCorrectCount % 3 === 0) window.HappyKids.addStars(1);
      playItemSound(world, item, "答對了！這是" + item.name + "！", () => {
        setTimeout(() => { if (world.mode === "find" && !world.viewEl.hidden) nextFindRound(); }, 2300);
      });
    } else {
      btn.classList.add("shaking");
      speak("再找找看喔，哪一個是" + world.findTarget.name + "？", world.promptEl);
    }
  }

  world.setMode = (mode) => {
    world.mode = mode;
    document.querySelector(config.exploreButton).classList.toggle("is-active", mode === "explore");
    document.querySelector(config.findButton).classList.toggle("is-active", mode === "find");
    if (mode === "explore") {
      renderExplore();
      speak(config.explorePrompt, world.promptEl);
    } else {
      nextFindRound();
    }
  };

  document.querySelector(config.backButton).addEventListener("click", () => {
    stopSound();
    try { window.speechSynthesis?.cancel(); } catch {}
    world.viewEl.hidden = true;
    homeView.hidden = false;
    window.scrollTo({ top: 0 });
  });
  document.querySelector(config.repeatButton).addEventListener("click", () => {
    if (lastAction?.type === "item" && lastAction.world === world) {
      playItemSound(world, lastAction.item, lastAction.afterText);
    } else if (lastSpoken) {
      speak(lastSpoken, world.promptEl);
    }
  });
  document.querySelector(config.exploreButton).addEventListener("click", () => world.setMode("explore"));
  document.querySelector(config.findButton).addEventListener("click", () => world.setMode("find"));
  return world;
}

function openWorld(world) {
  homeView.hidden = true;
  world.viewEl.hidden = false;
  window.scrollTo({ top: 0 });
  world.setMode("explore");
}

const animalWorld = createWorld({
  items: [
    { id: "elephant", name: "大象" },
    { id: "cat",      name: "貓咪" },
    { id: "dog",      name: "小狗" },
    { id: "sheep",    name: "羊咩咩" },
    { id: "monkey",   name: "猴子" },
    { id: "lion",     name: "獅子" }
  ],
  view: "#animal-view", grid: "#animal-grid", prompt: "#animal-prompt",
  backButton: "#animal-back", repeatButton: "#animal-repeat",
  exploreButton: "#mode-explore", findButton: "#mode-find",
  cardClass: "animal-card", nameClass: "animal-name",
  assetKey: (item) => "animal-" + item.id,
  soundKey: (item) => item.id,
  explorePrompt: "點一點動物，聽聽牠怎麼叫！",
  allDoneText: "哇！你認識全部的動物了，得到一顆星星！"
});


/* ---------- Puzzle World （益智世界）: jigsaw / memory / coloring / instruments ---------- */
const puzzleView = document.querySelector("#puzzle-view");
const puzzleTitle = document.querySelector("#puzzle-title");
const puzzlePrompt = document.querySelector("#puzzle-prompt");
const puzzleHub = document.querySelector("#puzzle-hub");
let currentActivity = null;

const ACTIVITY_INFO = {
  jigsaw:      { title: "🧩 拼圖",     prompt: "點一塊拼圖，再點它要去的地方！" },
  memory:      { title: "🃏 記憶翻牌", prompt: "翻開牌，找一樣的救援小狗！" },
  coloring:    { title: "🎨 著色",     prompt: "先選顏色，再點圖案塗上去！" },
  instruments: { title: "🎵 樂器",     prompt: "點一點樂器，聽聽好聽的聲音！" }
};

function openPuzzleWorld() {
  homeView.hidden = true;
  puzzleView.hidden = false;
  showActivity(null);
  window.scrollTo({ top: 0 });
}

function showActivity(name) {
  currentActivity = name;
  puzzleHub.hidden = Boolean(name);
  for (const key of Object.keys(ACTIVITY_INFO)) {
    document.querySelector("#panel-" + key).hidden = key !== name;
  }
  if (!name) {
    puzzleTitle.textContent = "益智世界";
    speak("今天想玩哪一個呢？", puzzlePrompt);
    return;
  }
  puzzleTitle.textContent = ACTIVITY_INFO[name].title;
  speak(ACTIVITY_INFO[name].prompt, puzzlePrompt);
  if (name === "jigsaw" && !jigsawState.started) startJigsaw();
  if (name === "memory" && !memoryState.started) startMemory();
  if (name === "coloring" && !coloringState.started) startColoring();
  if (name === "instruments" && !instrumentState.started) startInstruments();
  window.scrollTo({ top: 0 });
}

document.querySelectorAll("[data-activity]").forEach((card) => {
  card.addEventListener("click", () => showActivity(card.dataset.activity));
});
document.querySelector("#puzzle-back").addEventListener("click", () => {
  stopSound();
  try { window.speechSynthesis?.cancel(); } catch {}
  if (currentActivity) { showActivity(null); return; }
  puzzleView.hidden = true;
  homeView.hidden = false;
  window.scrollTo({ top: 0 });
});
document.querySelector("#puzzle-repeat").addEventListener("click", () => {
  if (lastSpoken) speak(lastSpoken, puzzlePrompt);
});

function awardStar(text) {
  window.HappyKids.addStars(1);
  celebrateStar();
  speak(text, puzzlePrompt);
}

/* ----- 1. Jigsaw ----- */
const RESCUE_PUPPIES = [
  { id: "fire", name: "消防小狗" },
  { id: "police", name: "警察小狗" },
  { id: "nurse", name: "醫護小狗" },
  { id: "builder", name: "工程小狗" },
  { id: "explorer", name: "探險小狗" },
  { id: "pilot", name: "飛行小狗" }
];
const JIGSAW_PICTURES = RESCUE_PUPPIES;
const jigsawState = { started: false, picture: 0, cols: 2, rows: 2, placed: new Set(), selected: null, awarded: false };

function jigsawSlice(el, index, cols, rows, src) {
  const col = index % cols, row = Math.floor(index / cols);
  el.style.backgroundImage = `url("${src}")`;
  el.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
  el.style.backgroundPosition = `${cols === 1 ? 0 : (col / (cols - 1)) * 100}% ${rows === 1 ? 0 : (row / (rows - 1)) * 100}%`;
}

function startJigsaw() {
  jigsawState.started = true;
  const choices = document.querySelector("#jigsaw-choices");
  choices.replaceChildren(...JIGSAW_PICTURES.map((pic, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-button" + (i === jigsawState.picture ? " is-active" : "");
    btn.setAttribute("aria-label", "拼" + pic.name);
    const img = document.createElement("img");
    img.src = window.HappyKidsAssets?.["puppy-" + pic.id] || "";
    img.alt = pic.name;
    btn.append(img);
    btn.addEventListener("click", () => { jigsawState.picture = i; startJigsaw(); speak("來拼" + pic.name + "！", puzzlePrompt); });
    return btn;
  }));
  buildJigsaw();
}

function buildJigsaw() {
  const { cols, rows } = jigsawState;
  const pic = JIGSAW_PICTURES[jigsawState.picture];
  const src = window.HappyKidsAssets?.["puppy-" + pic.id] || "";
  jigsawState.placed = new Set();
  jigsawState.selected = null;
  jigsawState.awarded = false;
  document.querySelector("#jigsaw-size").textContent = cols === 2 ? "變成 6 塊" : "變成 4 塊";

  const board = document.querySelector("#jigsaw-board");
  board.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  board.replaceChildren(...Array.from({ length: cols * rows }, (_, index) => {
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "jigsaw-slot";
    slot.dataset.index = index;
    slot.setAttribute("aria-label", "拼圖位置");
    jigsawSlice(slot, index, cols, rows, src);
    slot.addEventListener("click", () => {
      if (jigsawState.selected !== null) tryPlacePiece(jigsawState.selected, index);
    });
    return slot;
  }));

  const tray = document.querySelector("#jigsaw-tray");
  tray.replaceChildren(...shuffle(Array.from({ length: cols * rows }, (_, i) => i)).map((index) => {
    const piece = document.createElement("button");
    piece.type = "button";
    piece.className = "jigsaw-piece";
    piece.dataset.index = index;
    piece.setAttribute("aria-label", "拼圖碎片");
    piece.style.aspectRatio = `${rows} / ${cols}`;
    jigsawSlice(piece, index, cols, rows, src);
    attachPiecePointer(piece, index);
    return piece;
  }));
}

function selectPiece(index) {
  jigsawState.selected = index;
  document.querySelectorAll(".jigsaw-piece").forEach((p) => {
    p.classList.toggle("is-selected", Number(p.dataset.index) === index);
  });
  document.querySelectorAll(".jigsaw-slot").forEach((s) => {
    s.classList.toggle("is-hint", Number(s.dataset.index) === index && !jigsawState.placed.has(index));
  });
}

function tryPlacePiece(pieceIndex, slotIndex) {
  if (jigsawState.placed.has(slotIndex)) return false;
  if (pieceIndex !== slotIndex) {
    const slot = document.querySelector(`.jigsaw-slot[data-index="${slotIndex}"]`);
    slot.classList.remove("shaking"); void slot.offsetWidth; slot.classList.add("shaking");
    speak("再試試看，這塊要去別的地方喔！", puzzlePrompt);
    return false;
  }
  jigsawState.placed.add(slotIndex);
  jigsawState.selected = null;
  const slot = document.querySelector(`.jigsaw-slot[data-index="${slotIndex}"]`);
  slot.classList.add("is-placed");
  slot.classList.remove("is-hint");
  document.querySelector(`.jigsaw-piece[data-index="${pieceIndex}"]`)?.remove();
  document.querySelectorAll(".jigsaw-slot").forEach((s) => s.classList.remove("is-hint"));
  const total = jigsawState.cols * jigsawState.rows;
  if (jigsawState.placed.size === total && !jigsawState.awarded) {
    jigsawState.awarded = true;
    const pic = JIGSAW_PICTURES[jigsawState.picture];
    awardStar("哇！你拼好" + pic.name + "了，得到一顆星星！");
  } else {
    speak("對了！就是這裡！", puzzlePrompt);
  }
  return true;
}

/* Tap to select, or drag with snap. Pointer events cover touch + mouse. */
function attachPiecePointer(piece, index) {
  let startX = 0, startY = 0, dragging = false, clone = null;
  piece.addEventListener("pointerdown", (e) => {
    startX = e.clientX; startY = e.clientY; dragging = false;
    try { piece.setPointerCapture?.(e.pointerId); } catch {}
  });
  piece.addEventListener("pointermove", (e) => {
    if (!e.buttons && e.pointerType === "mouse") return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (!dragging && Math.hypot(dx, dy) > 12) {
      dragging = true;
      selectPiece(index);
      const rect = piece.getBoundingClientRect();
      clone = piece.cloneNode();
      clone.className = "jigsaw-piece jigsaw-drag";
      clone.style.width = rect.width + "px";
      clone.style.height = rect.height + "px";
      document.body.append(clone);
      piece.classList.add("is-dragging-source");
    }
    if (dragging && clone) {
      clone.style.left = (e.clientX - clone.offsetWidth / 2) + "px";
      clone.style.top = (e.clientY - clone.offsetHeight / 2) + "px";
    }
  });
  const finish = (e) => {
    if (dragging) {
      clone?.remove(); clone = null;
      piece.classList.remove("is-dragging-source");
      const slot = [...document.querySelectorAll(".jigsaw-slot")].find((s) => {
        const r = s.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      });
      if (slot) tryPlacePiece(index, Number(slot.dataset.index));
      dragging = false;
    } else if (e.type === "pointerup") {
      selectPiece(index);
      speak("好，再點它要去的地方！", puzzlePrompt);
    }
  };
  piece.addEventListener("pointerup", finish);
  piece.addEventListener("pointercancel", finish);
}

document.querySelector("#jigsaw-size").addEventListener("click", () => {
  if (jigsawState.cols === 2) { jigsawState.cols = 3; jigsawState.rows = 2; }
  else { jigsawState.cols = 2; jigsawState.rows = 2; }
  buildJigsaw();
  speak(jigsawState.cols === 3 ? "六塊拼圖，挑戰看看！" : "四塊拼圖，慢慢拼！", puzzlePrompt);
});
document.querySelector("#jigsaw-next").addEventListener("click", () => {
  jigsawState.picture = (jigsawState.picture + 1) % JIGSAW_PICTURES.length;
  startJigsaw();
  speak("來拼" + JIGSAW_PICTURES[jigsawState.picture].name + "！", puzzlePrompt);
});

/* ----- 2. Memory flip cards ----- */
const MEMORY_PUPPIES = RESCUE_PUPPIES;
const memoryState = { started: false, open: [], matched: 0, lock: false, awarded: false };

function startMemory() {
  memoryState.started = true;
  memoryState.open = [];
  memoryState.matched = 0;
  memoryState.lock = false;
  memoryState.awarded = false;
  const chosen = shuffle(MEMORY_PUPPIES).slice(0, 3);
  memoryState.pairCount = chosen.length;
  const deck = shuffle([...chosen, ...chosen]);
  const grid = document.querySelector("#memory-grid");
  grid.replaceChildren(...deck.map((puppy) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "memory-card";
    card.dataset.puppy = puppy.id;
    card.setAttribute("aria-label", "翻牌");
    const back = document.createElement("span");
    back.className = "memory-back";
    back.textContent = "⭐";
    const face = document.createElement("img");
    face.className = "memory-face";
    face.src = window.HappyKidsAssets?.["puppy-" + puppy.id] || "";
    face.alt = puppy.name;
    card.append(back, face);
    card.addEventListener("click", () => flipMemoryCard(card, puppy));
    return card;
  }));
}

function flipMemoryCard(card, puppy) {
  if (memoryState.lock || card.classList.contains("is-open") || card.classList.contains("is-matched")) return;
  card.classList.add("is-open");
  memoryState.open.push({ card, puppy });
  if (memoryState.open.length < 2) return;
  const [a, b] = memoryState.open;
  memoryState.open = [];
  if (a.puppy.id === b.puppy.id) {
    a.card.classList.add("is-matched");
    b.card.classList.add("is-matched");
    memoryState.matched += 1;
    if (memoryState.matched === memoryState.pairCount && !memoryState.awarded) {
      memoryState.awarded = true;
      awardStar("全部找到了，你好棒！得到一顆星星！");
    } else {
      speak("找到了！這是" + puppy.name + "！", puzzlePrompt);
    }
  } else {
    memoryState.lock = true;
    setTimeout(() => {
      a.card.classList.remove("is-open");
      b.card.classList.remove("is-open");
      memoryState.lock = false;
    }, 1100);
    speak("不一樣喔，再找找看！", puzzlePrompt);
  }
}

document.querySelector("#memory-restart").addEventListener("click", () => {
  startMemory();
  speak("重新洗牌，翻開牌找一樣的救援小狗！", puzzlePrompt);
});

/* ----- 3. Coloring ----- */
const PALETTE = [
  { name: "紅色", value: "#ef6a5a" }, { name: "橘色", value: "#f59b4c" },
  { name: "黃色", value: "#f6cf57" }, { name: "綠色", value: "#7fc97f" },
  { name: "藍色", value: "#62b6dd" }, { name: "紫色", value: "#a78bca" },
  { name: "粉紅色", value: "#f2a7bb" }, { name: "咖啡色", value: "#b07d54" }
];
const COLORING_PAGES = [
  {
    name: "消防小狗",
    svg: `<svg viewBox="0 0 400 400" role="img" aria-label="消防小狗著色圖">
      <ellipse class="color-region" cx="92" cy="205" rx="42" ry="78" transform="rotate(14 92 205)"/>
      <ellipse class="color-region" cx="308" cy="205" rx="42" ry="78" transform="rotate(-14 308 205)"/>
      <ellipse class="color-region" cx="200" cy="335" rx="98" ry="58"/>
      <circle class="color-region" cx="200" cy="205" r="98"/>
      <path class="color-region" d="M105 168 Q112 72 200 66 Q288 72 295 168 Z"/>
      <rect class="color-region" x="82" y="158" width="236" height="34" rx="17"/>
      <circle class="color-region" cx="200" cy="112" r="27"/>
      <ellipse class="color-region" cx="200" cy="248" rx="48" ry="36"/>
      <circle class="color-detail" cx="162" cy="205" r="10"/>
      <circle class="color-detail" cx="238" cy="205" r="10"/>
      <ellipse class="color-detail" cx="200" cy="238" rx="17" ry="12"/>
      <path class="color-line" d="M178 266 Q200 282 222 266"/>
    </svg>`
  },
  {
    name: "醫護小狗",
    svg: `<svg viewBox="0 0 400 400" role="img" aria-label="醫護小狗著色圖">
      <ellipse class="color-region" cx="92" cy="205" rx="42" ry="78" transform="rotate(14 92 205)"/>
      <ellipse class="color-region" cx="308" cy="205" rx="42" ry="78" transform="rotate(-14 308 205)"/>
      <ellipse class="color-region" cx="178" cy="335" rx="92" ry="58"/>
      <circle class="color-region" cx="200" cy="205" r="98"/>
      <path class="color-region" d="M128 128 L142 62 Q200 40 258 62 L272 128 Q200 104 128 128 Z"/>
      <path class="color-region" d="M188 66 h24 v18 h18 v24 h-18 v18 h-24 v-18 h-18 v-24 h18 Z"/>
      <ellipse class="color-region" cx="200" cy="248" rx="48" ry="36"/>
      <rect class="color-region" x="278" y="300" width="92" height="72" rx="18"/>
      <path class="color-region" d="M312 318 h24 v14 h14 v24 h-14 v14 h-24 v-14 h-14 v-24 h14 Z"/>
      <circle class="color-detail" cx="162" cy="205" r="10"/>
      <circle class="color-detail" cx="238" cy="205" r="10"/>
      <ellipse class="color-detail" cx="200" cy="238" rx="17" ry="12"/>
      <path class="color-line" d="M178 266 Q200 282 222 266"/>
    </svg>`
  },
  {
    name: "小魚",
    svg: `<svg viewBox="0 0 400 400" role="img" aria-label="小魚著色圖">
      <path class="color-region" d="M255 200 L350 118 Q368 200 350 282 Z"/>
      <ellipse class="color-region" cx="185" cy="205" rx="135" ry="95"/>
      <path class="color-region" d="M165 128 Q205 82 250 118 Q205 140 165 128 Z"/>
      <path class="color-region" d="M180 245 Q225 285 185 318 Q150 285 180 245 Z"/>
      <circle class="color-region" cx="82" cy="92" r="24"/>
      <circle class="color-region" cx="132" cy="62" r="17"/>
      <circle class="color-region" cx="315" cy="78" r="20"/>
      <circle class="color-detail" cx="118" cy="188" r="10"/>
      <path class="color-line" d="M72 228 Q92 240 112 228"/>
    </svg>`
  }
];
const coloringState = { started: false, page: 0, color: PALETTE[0], awarded: false };

function startColoring() {
  coloringState.started = true;
  const palette = document.querySelector("#palette");
  palette.replaceChildren(...PALETTE.map((color) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "palette-button" + (color === coloringState.color ? " is-active" : "");
    btn.style.background = color.value;
    btn.setAttribute("aria-label", color.name);
    btn.addEventListener("click", () => {
      coloringState.color = color;
      palette.querySelectorAll(".palette-button").forEach((b) => b.classList.toggle("is-active", b === btn));
      speak(color.name + "！點圖案塗上去！", puzzlePrompt);
    });
    return btn;
  }));
  renderColoringPage();
}

function renderColoringPage() {
  coloringState.awarded = false;
  const page = COLORING_PAGES[coloringState.page];
  const stage = document.querySelector("#coloring-stage");
  stage.innerHTML = page.svg;
  stage.querySelectorAll(".color-region").forEach((region) => {
    region.addEventListener("click", () => {
      region.style.fill = coloringState.color.value;
      region.setAttribute("fill", coloringState.color.value);
      region.dataset.filled = "1";
      const regions = stage.querySelectorAll(".color-region");
      const done = [...regions].every((r) => r.dataset.filled);
      if (done && !coloringState.awarded) {
        coloringState.awarded = true;
        awardStar("哇！" + page.name + "塗好了，好漂亮！得到一顆星星！");
      }
    });
  });
}

document.querySelector("#coloring-clear").addEventListener("click", () => {
  renderColoringPage();
  speak("清除好了，再塗一次！", puzzlePrompt);
});
document.querySelector("#coloring-next").addEventListener("click", () => {
  coloringState.page = (coloringState.page + 1) % COLORING_PAGES.length;
  renderColoringPage();
  speak("來塗" + COLORING_PAGES[coloringState.page].name + "！", puzzlePrompt);
});

/* ----- 4. Instruments (WebAudio synthesis, gentle volume) ----- */
const INSTRUMENTS = [
  { id: "xylophone", name: "木琴" },
  { id: "drum", name: "鼓" },
  { id: "bell", name: "鈴鐺" },
  { id: "piano", name: "鋼琴" }
];
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const instrumentState = { started: false, ctx: null, step: { xylophone: 0, piano: 0, bell: 0 }, played: new Set(), awarded: false };

async function audioContext() {
  if (!instrumentState.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    instrumentState.ctx = new AC();
  }
  if (instrumentState.ctx.state !== "running") {
    try { await instrumentState.ctx.resume(); } catch { /* visual feedback still shows */ }
  }
  return instrumentState.ctx;
}

async function tone(freq, { type = "sine", gain = 0.28, decay = 0.8, harmonics = [] } = {}) {
  const ctx = await audioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(gain, now);
  master.gain.exponentialRampToValueAtTime(0.0001, now + decay);
  master.connect(ctx.destination);
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(master);
  osc.start(now);
  osc.stop(now + decay + 0.05);
  for (const [mult, level] of harmonics) {
    const h = ctx.createOscillator();
    const hg = ctx.createGain();
    h.type = "sine";
    h.frequency.value = freq * mult;
    hg.gain.value = level;
    h.connect(hg); hg.connect(master);
    h.start(now); h.stop(now + decay + 0.05);
  }
}

async function drumHit() {
  const ctx = await audioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(185, now);
  osc.frequency.exponentialRampToValueAtTime(68, now + 0.28);
  gain.gain.setValueAtTime(0.45, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(now); osc.stop(now + 0.42);
  const noiseLen = Math.floor(ctx.sampleRate * 0.08);
  const buffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / noiseLen);
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = 1400;
  const ng = ctx.createGain(); ng.gain.value = 0.14;
  noise.connect(filter); filter.connect(ng); ng.connect(ctx.destination);
  noise.start(now);
}

async function playInstrument(id) {
  if (id === "drum") { await drumHit(); return; }
  const step = instrumentState.step[id]++;
  if (id === "xylophone") {
    await tone(PENTATONIC[step % PENTATONIC.length], { type: "triangle", gain: 0.30, decay: 0.75, harmonics: [[4, 0.12]] });
  } else if (id === "piano") {
    await tone(PENTATONIC[step % PENTATONIC.length] / 2, { type: "triangle", gain: 0.32, decay: 1.25, harmonics: [[2, 0.35], [3, 0.12]] });
  } else if (id === "bell") {
    const base = step % 2 === 0 ? 1567.98 : 2093.0;
    await tone(base, { type: "sine", gain: 0.22, decay: 1.5, harmonics: [[2.76, 0.25], [5.4, 0.06]] });
  }
}

function floatNotes(btn) {
  ["♪", "♫", "♪"].forEach((note, i) => {
    const el = document.createElement("span");
    el.className = "floating-note";
    el.textContent = note;
    el.style.left = (28 + i * 22) + "%";
    el.style.animationDelay = (i * 0.12) + "s";
    btn.append(el);
    setTimeout(() => el.remove(), 1500);
  });
}

function startInstruments() {
  instrumentState.started = true;
  const grid = document.querySelector("#instrument-grid");
  grid.replaceChildren(...INSTRUMENTS.map((inst) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "instrument-card";
    btn.setAttribute("aria-label", inst.name);
    const img = document.createElement("img");
    img.src = window.HappyKidsAssets?.["instrument-" + inst.id] || "";
    img.alt = inst.name + "水彩插畫";
    const label = document.createElement("span");
    label.className = "instrument-name";
    label.textContent = inst.name;
    btn.append(img, label);
    btn.addEventListener("click", async () => {
      btn.classList.remove("bouncing"); void btn.offsetWidth; btn.classList.add("bouncing");
      label.classList.remove("label-pulse"); void label.offsetWidth; label.classList.add("label-pulse");
      floatNotes(btn);
      try { window.speechSynthesis?.cancel(); } catch {}
      puzzlePrompt.textContent = inst.name + "，好好聽！";
      await playInstrument(inst.id);
      instrumentState.played.add(inst.id);
      if (instrumentState.played.size === INSTRUMENTS.length && !instrumentState.awarded) {
        instrumentState.awarded = true;
        setTimeout(() => awardStar("你玩了全部的樂器，得到一顆星星！"), 900);
      }
    });
    return btn;
  }));
}

/* ---------- Fruit World （水果世界）: tap fruits / find at the stall ---------- */
const FRUITS = [
  { id: "apple", name: "蘋果", color: "紅色" },
  { id: "banana", name: "香蕉", color: "黃色" },
  { id: "orange", name: "橘子", color: "橘色" },
  { id: "grapes", name: "葡萄", color: "紫色" },
  { id: "strawberry", name: "草莓", color: "紅色" },
  { id: "watermelon", name: "西瓜", color: "綠色" }
];
/* Hotspots as % of the stall scene image (verified against an overlay render).
   Banana appears twice in the scene; both bunches count. */
const STALL_SPOTS = [
  { id: "apple",      left: 2,    top: 48.8, width: 20,   height: 23.2 },
  { id: "banana",     left: 20,   top: 47.2, width: 18.5, height: 18.4 },
  { id: "orange",     left: 32.5, top: 45.6, width: 25,   height: 19.2 },
  { id: "banana",     left: 6,    top: 68,   width: 25.5, height: 19.2 },
  { id: "strawberry", left: 29.5, top: 63.2, width: 21,   height: 17.6 },
  { id: "grapes",     left: 49.5, top: 58.4, width: 17,   height: 17.6 },
  { id: "watermelon", left: 57.5, top: 69.6, width: 25,   height: 20.8 }
];
const fruitView = document.querySelector("#fruit-view");
const fruitPrompt = document.querySelector("#fruit-prompt");
const fruitGrid = document.querySelector("#fruit-grid");
const stallWrap = document.querySelector("#fruit-stall-wrap");
const fruitState = { mode: "explore", visited: new Set(), exploreAwarded: false,
                     target: null, foundCount: 0, lock: false, queue: [] };

function openFruitWorld() {
  homeView.hidden = true;
  fruitView.hidden = false;
  window.scrollTo({ top: 0 });
  setFruitMode("explore");
}

function setFruitMode(mode) {
  fruitState.mode = mode;
  document.querySelector("#fruit-mode-explore").classList.toggle("is-active", mode === "explore");
  document.querySelector("#fruit-mode-find").classList.toggle("is-active", mode === "find");
  fruitGrid.hidden = mode !== "explore";
  stallWrap.hidden = mode !== "find";
  if (mode === "explore") {
    renderFruitGrid();
    speak("點一點水果，認識它們！", fruitPrompt);
  } else {
    fruitState.queue = shuffle(FRUITS);
    fruitState.foundCount = 0;
    nextStallRound();
  }
  window.scrollTo({ top: 0 });
}

function renderFruitGrid() {
  fruitGrid.replaceChildren(...FRUITS.map((fruit) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "animal-card fruit-card";
    btn.dataset.fruit = fruit.id;
    btn.setAttribute("aria-label", fruit.name);
    const img = document.createElement("img");
    img.src = window.HappyKidsAssets?.["fruit-" + fruit.id] || "";
    img.alt = fruit.name + "水彩插畫";
    const label = document.createElement("span");
    label.className = "animal-name";
    label.textContent = fruit.name;
    btn.append(img, label);
    if (fruitState.visited.has(fruit.id)) {
      const badge = document.createElement("span");
      badge.className = "visited-badge";
      badge.textContent = "⭐";
      btn.append(badge);
    }
    btn.addEventListener("click", () => {
      btn.classList.remove("bouncing"); void btn.offsetWidth; btn.classList.add("bouncing");
      fruitState.visited.add(fruit.id);
      if (!btn.querySelector(".visited-badge")) {
        const badge = document.createElement("span");
        badge.className = "visited-badge";
        badge.textContent = "⭐";
        btn.append(badge);
      }
      if (fruitState.visited.size === FRUITS.length && !fruitState.exploreAwarded) {
        fruitState.exploreAwarded = true;
        window.HappyKids.addStars(1);
        celebrateStar();
        speak(fruit.color + "的" + fruit.name + "！哇，你認識全部的水果了，得到一顆星星！", fruitPrompt);
      } else {
        speak(fruit.color + "的" + fruit.name + "！", fruitPrompt);
      }
    });
    return btn;
  }));
}

function buildStall() {
  const scene = document.querySelector("#stall-scene");
  scene.querySelectorAll(".stall-hotspot").forEach((el) => el.remove());
  for (const spot of STALL_SPOTS) {
    const fruit = FRUITS.find((f) => f.id === spot.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "stall-hotspot";
    btn.dataset.fruit = spot.id;
    btn.setAttribute("aria-label", fruit.name);
    btn.style.left = spot.left + "%";
    btn.style.top = spot.top + "%";
    btn.style.width = spot.width + "%";
    btn.style.height = spot.height + "%";
    btn.addEventListener("click", () => onStallTap(fruit, btn));
    scene.append(btn);
  }
}

function nextStallRound() {
  if (!fruitState.queue.length) fruitState.queue = shuffle(FRUITS);
  fruitState.target = fruitState.queue.pop();
  fruitState.lock = false;
  buildStall();
  speak(fruitState.target.name + "在哪裡？點一點找找看！", fruitPrompt);
}

function onStallTap(fruit, btn) {
  if (fruitState.lock) return;
  if (fruit.id === fruitState.target.id) {
    fruitState.lock = true;
    btn.classList.add("is-found");
    fruitState.foundCount += 1;
    celebrateStar();
    if (fruitState.foundCount % 3 === 0) {
      window.HappyKids.addStars(1);
      speak("找到了！這是" + fruit.name + "！得到一顆星星！", fruitPrompt);
    } else {
      speak("找到了！這是" + fruit.name + "！", fruitPrompt);
    }
    setTimeout(() => { if (fruitState.mode === "find" && !fruitView.hidden) nextStallRound(); }, 2400);
  } else {
    btn.classList.remove("shaking"); void btn.offsetWidth; btn.classList.add("shaking");
    speak("這是" + fruit.name + "喔，" + fruitState.target.name + "在哪裡呢？", fruitPrompt);
  }
}

document.querySelector("#fruit-back").addEventListener("click", () => {
  stopSound();
  try { window.speechSynthesis?.cancel(); } catch {}
  fruitView.hidden = true;
  homeView.hidden = false;
  window.scrollTo({ top: 0 });
});
document.querySelector("#fruit-repeat").addEventListener("click", () => {
  if (lastSpoken) speak(lastSpoken, fruitPrompt);
});
document.querySelector("#fruit-mode-explore").addEventListener("click", () => setFruitMode("explore"));
document.querySelector("#fruit-mode-find").addEventListener("click", () => setFruitMode("find"));
