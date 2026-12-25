const STORAGE_KEY = "happy-kids-progress-v1";

const worldInfo = {
  vehicles: { title: "車車世界", icon: "🚒", copy: "車車世界即將出發！下一階段會先加入認識車車與聲音探索。" },
  animals: { title: "動物世界", icon: "🐘", copy: "動物世界正在準備中，之後可以認識動物、聽動物叫聲。" },
  fruits: { title: "水果世界", icon: "🍎", copy: "水果世界正在準備中，之後可以認識水果、顏色和形狀。" },
  puzzles: { title: "益智世界", icon: "🧩", copy: "益智世界正在準備中，之後會有配對、拼圖和記憶遊戲。" },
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
    if (card.dataset.world === "animals") { openAnimalWorld(); return; }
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

/* ---------- Animal World ---------- */
const ANIMALS = [
  { id: "elephant", name: "大象" },
  { id: "cat",      name: "貓咪" },
  { id: "dog",      name: "小狗" },
  { id: "sheep",    name: "羊咩咩" },
  { id: "monkey",   name: "猴子" },
  { id: "lion",     name: "獅子" }
];

const homeView = document.querySelector("#home-view");
const animalView = document.querySelector("#animal-view");
const animalGrid = document.querySelector("#animal-grid");
const animalPrompt = document.querySelector("#animal-prompt");
let animalMode = "explore";
let visitedAnimals = new Set();
let exploreStarAwarded = false;
let findTarget = null;
let findCorrectCount = 0;
let lastSpoken = "";
let lastAction = null; // { type: "speak", text } | { type: "animal", animal, afterText }
let currentAudio = null;
let soundToken = 0;

function stopAnimalSound() {
  soundToken += 1;
  if (currentAudio) {
    try { currentAudio.pause(); currentAudio.removeAttribute("src"); currentAudio.load(); } catch {}
    currentAudio = null;
  }
}

function speak(text) {
  stopAnimalSound();
  lastSpoken = text;
  lastAction = { type: "speak", text };
  animalPrompt.textContent = text;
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

/* Play the animal's REAL recording first, then gently say its name.
   Falls back to speech only if the recording cannot play. */
function playAnimalSound(animal, afterText, onDone) {
  stopAnimalSound();
  try { window.speechSynthesis?.cancel(); } catch {}
  const token = soundToken;
  lastAction = { type: "animal", animal, afterText, onDone };
  animalPrompt.textContent = animal.name + "！";
  const src = window.HappyKidsSounds?.[animal.id];
  let finished = false;
  const finish = () => {
    if (finished || token !== soundToken) return;
    finished = true;
    currentAudio = null;
    if (afterText) {
      speak(afterText);
      // speak() records a speak-action; restore animal action so 🔊 replays the sound
      lastAction = { type: "animal", animal, afterText, onDone };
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
    setTimeout(finish, 4500); // safety net if "ended" never fires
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

function animalCard(animal) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "animal-card";
  btn.dataset.animal = animal.id;
  btn.setAttribute("aria-label", animal.name);
  const img = document.createElement("img");
  img.src = window.HappyKidsAssets?.["animal-" + animal.id] || "";
  img.alt = animal.name + "水彩插畫";
  const label = document.createElement("span");
  label.className = "animal-name";
  label.textContent = animal.name;
  btn.append(img, label);
  if (animalMode === "explore" && visitedAnimals.has(animal.id)) {
    const badge = document.createElement("span");
    badge.className = "visited-badge";
    badge.textContent = "⭐";
    btn.append(badge);
  }
  btn.addEventListener("click", () => onAnimalTap(animal, btn));
  return btn;
}

function renderExplore() {
  animalGrid.classList.remove("find-mode");
  animalGrid.replaceChildren(...ANIMALS.map(animalCard));
}

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function nextFindRound() {
  findTarget = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  const others = shuffle(ANIMALS.filter((a) => a.id !== findTarget.id)).slice(0, 2);
  const choices = shuffle([findTarget, ...others]);
  animalGrid.classList.add("find-mode");
  animalGrid.replaceChildren(...choices.map(animalCard));
  speak("哪一個是" + findTarget.name + "？");
}

function onAnimalTap(animal, btn) {
  btn.classList.remove("bouncing", "shaking");
  void btn.offsetWidth;
  if (animalMode === "explore") {
    btn.classList.add("bouncing");
    visitedAnimals.add(animal.id);
    if (!btn.querySelector(".visited-badge")) {
      const badge = document.createElement("span");
      badge.className = "visited-badge";
      badge.textContent = "⭐";
      btn.append(badge);
    }
    if (visitedAnimals.size === ANIMALS.length && !exploreStarAwarded) {
      exploreStarAwarded = true;
      playAnimalSound(animal, "哇！你認識全部的動物了，得到一顆星星！", () => {
        window.HappyKids.addStars(1);
        celebrateStar();
      });
    } else {
      playAnimalSound(animal, animal.name + "！");
    }
    return;
  }
  // find mode: no failure state, gentle shake + encouragement
  if (animal.id === findTarget.id) {
    btn.classList.add("bouncing");
    findCorrectCount += 1;
    celebrateStar();
    if (findCorrectCount % 3 === 0) window.HappyKids.addStars(1);
    playAnimalSound(animal, "答對了！這是" + animal.name + "！", () => {
      setTimeout(() => { if (animalMode === "find") nextFindRound(); }, 2300);
    });
  } else {
    btn.classList.add("shaking");
    speak("再找找看喔，哪一個是" + findTarget.name + "？");
  }
}

function setAnimalMode(mode) {
  animalMode = mode;
  document.querySelector("#mode-explore").classList.toggle("is-active", mode === "explore");
  document.querySelector("#mode-find").classList.toggle("is-active", mode === "find");
  if (mode === "explore") {
    renderExplore();
    speak("點一點動物，聽聽牠怎麼叫！");
  } else {
    nextFindRound();
  }
}

function openAnimalWorld() {
  homeView.hidden = true;
  animalView.hidden = false;
  window.scrollTo({ top: 0 });
  setAnimalMode("explore");
}

document.querySelector("#animal-back").addEventListener("click", () => {
  stopAnimalSound();
  try { window.speechSynthesis?.cancel(); } catch {}
  animalView.hidden = true;
  homeView.hidden = false;
  window.scrollTo({ top: 0 });
});
document.querySelector("#animal-repeat").addEventListener("click", () => {
  if (lastAction?.type === "animal") {
    playAnimalSound(lastAction.animal, lastAction.afterText);
  } else if (lastSpoken) {
    speak(lastSpoken);
  }
});
document.querySelector("#mode-explore").addEventListener("click", () => setAnimalMode("explore"));
document.querySelector("#mode-find").addEventListener("click", () => setAnimalMode("find"));
