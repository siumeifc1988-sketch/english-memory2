const STORAGE_KEY = "english-memory-progress-v1";

const state = {
  words: [],
  visible: [],
  index: 0,
  flipped: false,
  progress: loadProgress(),
};

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
      remembered: {},
      difficult: {},
      current: 0,
      today: { date: "", count: 0 },
    };
  } catch {
    return { remembered: {}, difficult: {}, current: 0, today: { date: "", count: 0 } };
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getVisibleWords() {
  const filter = document.querySelector("#filterSelect").value;
  const query = document.querySelector("#searchInput").value.trim().toLowerCase();

  return state.words.filter((item) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "remembered" && state.progress.remembered[item.word]) ||
      (filter === "difficult" && state.progress.difficult[item.word]) ||
      (filter === "new" &&
        !state.progress.remembered[item.word] &&
        !state.progress.difficult[item.word]);

    const matchesSearch =
      !query ||
      item.word.toLowerCase().includes(query) ||
      item.translation.toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });
}

function getFrequencyGroup(index) {
  const start = Math.floor(index / 100) * 100 + 1;
  const end = Math.min(start + 99, state.words.length);
  return `常用詞彙 ${start}-${end}`;
}

function cleanTranslation(text) {
  return text
    .replace(/\\r/g, "")
    .replace(/\\n/g, "\n")
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function render() {
  state.visible = getVisibleWords();
  if (!state.visible.length) {
    state.index = 0;
    document.querySelector("#word").textContent = "沒有找到卡片";
    document.querySelector("#wordLevel").textContent = "請修改篩選或搜尋";
    document.querySelector("#phonetic").textContent = "";
    document.querySelector("#translation").textContent = "";
    document.querySelector("#partOfSpeech").textContent = "";
    document.querySelector("#countText").textContent = "0 張卡片";
    document.querySelector("#progressText").textContent = "0 / 0";
    document.querySelector("#progressBar").style.width = "0%";
    return;
  }

  state.index = Math.min(Math.max(state.index, 0), state.visible.length - 1);
  const item = state.visible[state.index];
  const originalIndex = state.words.findIndex((word) => word.word === item.word);

  setCardFlipped(false);
  document.querySelector("#word").textContent = item.word;
  document.querySelector("#wordLevel").textContent = getFrequencyGroup(originalIndex);
  document.querySelector("#phonetic").textContent = item.phonetic ? `/${item.phonetic}/` : "";
  document.querySelector("#translation").textContent = cleanTranslation(item.translation);

  const tags = item.tag
    ? item.tag.split(/\s+/).filter((tag) => ["zk", "gk", "cet4", "cet6", "ielts", "toefl", "gre"].includes(tag))
    : [];
  document.querySelector("#partOfSpeech").textContent = tags.length ? `適用：${tags.join(" · ")}` : "";

  document.querySelector("#countText").textContent =
    `${state.index + 1} / ${state.visible.length} 張卡片`;
  document.querySelector("#progressText").textContent =
    `${Object.keys(state.progress.remembered).length} / ${state.words.length} 已記得`;
  document.querySelector("#progressBar").style.width =
    `${(Object.keys(state.progress.remembered).length / state.words.length) * 100}%`;

  updateTodayText();
}

function setCardFlipped(flipped) {
  state.flipped = flipped;
  document.querySelector("#card").classList.toggle("is-flipped", flipped);
  document.querySelector("#card").setAttribute("aria-label", flipped ? "顯示中文" : "顯示英文");
}

function flipCard() {
  setCardFlipped(!state.flipped);
}

function move(delta) {
  if (!state.visible.length) return;
  state.index = (state.index + delta + state.visible.length) % state.visible.length;
  render();
}

function rate(kind) {
  const item = state.visible[state.index];
  if (!item) return;

  if (kind === "remember") {
    state.progress.remembered[item.word] = true;
    delete state.progress.difficult[item.word];
  } else {
    state.progress.difficult[item.word] = true;
    delete state.progress.remembered[item.word];
  }

  const today = todayKey();
  if (state.progress.today.date !== today) {
    state.progress.today = { date: today, count: 0 };
  }
  state.progress.today.count += 1;
  saveProgress();
  move(1);
  updateTodayText();
}

function updateTodayText() {
  const today = todayKey();
  if (state.progress.today.date !== today) {
    state.progress.today = { date: today, count: 0 };
  }
  document.querySelector("#todayText").textContent =
    `今日複習 ${state.progress.today.count} 次`;
}

function speak() {
  const item = state.visible[state.index];
  if (!item || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(item.word);
  utterance.lang = "en-US";
  utterance.rate = 0.85;
  speechSynthesis.speak(utterance);
}

function shuffle() {
  for (let i = state.words.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [state.words[i], state.words[j]] = [state.words[j], state.words[i]];
  }
  state.index = 0;
  render();
}

async function init() {
  const response = await fetch("words.json");
  if (!response.ok) throw new Error("無法載入單詞資料");
  state.words = await response.json();
  render();

  document.querySelector("#card").addEventListener("click", (event) => {
    if (event.target.closest("button")) return;
    flipCard();
  });
  document.querySelector("#flipButton").addEventListener("click", flipCard);
  document.querySelector("#prevButton").addEventListener("click", () => move(-1));
  document.querySelector("#nextButton").addEventListener("click", () => move(1));
  document.querySelector("#rememberButton").addEventListener("click", () => rate("remember"));
  document.querySelector("#difficultButton").addEventListener("click", () => rate("difficult"));
  document.querySelector("#shuffleButton").addEventListener("click", shuffle);
  document.querySelector("#speakButton").addEventListener("click", (event) => {
    event.stopPropagation();
    speak();
  });
  document.querySelector("#searchInput").addEventListener("input", () => {
    state.index = 0;
    render();
  });
  document.querySelector("#filterSelect").addEventListener("change", () => {
    state.index = 0;
    render();
  });

  document.addEventListener("keydown", (event) => {
    if (event.target.matches("input, select")) return;
    if (event.code === "Space") {
      event.preventDefault();
      flipCard();
    } else if (event.key === "ArrowLeft") {
      move(-1);
    } else if (event.key === "ArrowRight") {
      move(1);
    } else if (event.key === "1") {
      rate("difficult");
    } else if (event.key === "2") {
      rate("remember");
    }
  });
}

init().catch((error) => {
  document.querySelector("#word").textContent = "載入失敗";
  document.querySelector("#translation").textContent = error.message;
});
