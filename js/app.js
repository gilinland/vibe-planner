const STORAGE_KEYS = {
  timerSettings: "studyPlanner_timerSettings",
  markdownNotes: "studyPlanner_markdownNotes",
  codeNotes: "studyPlanner_codeNotes",
  galleryImages: "studyPlanner_galleryImages",
  goals: "studyPlanner_goals"
};

const $ = (selector) => document.querySelector(selector);

const state = {
  timerId: null,
  isRunning: false,
  mode: "focus",
  timeLeft: 25 * 60,
  pomodoroCount: 0,
  selectedMarkdownId: null,
  selectedCodeId: null,
  pendingImageData: null
};

const elements = {
  todayText: $("#todayText"),
  timerDisplay: $("#timerDisplay"),
  timerModeBadge: $("#timerModeBadge"),
  currentModeText: $("#currentModeText"),
  pomodoroCountText: $("#pomodoroCountText"),
  focusInput: $("#focusInput"),
  shortBreakInput: $("#shortBreakInput"),
  longBreakInput: $("#longBreakInput"),
  longBreakIntervalInput: $("#longBreakIntervalInput"),
  markdownTitleInput: $("#markdownTitleInput"),
  markdownInput: $("#markdownInput"),
  markdownPreview: $("#markdownPreview"),
  markdownList: $("#markdownList"),
  codeTitleInput: $("#codeTitleInput"),
  codeLanguageInput: $("#codeLanguageInput"),
  codeInput: $("#codeInput"),
  codeList: $("#codeList"),
  imageInput: $("#imageInput"),
  imageDescriptionInput: $("#imageDescriptionInput"),
  imagePreviewBox: $("#imagePreviewBox"),
  imagePreview: $("#imagePreview"),
  galleryGrid: $("#galleryGrid"),
  goalInput: $("#goalInput"),
  goalList: $("#goalList")
};

function getStoredData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.warn(`${key} 데이터를 불러오지 못했습니다.`, error);
    return fallback;
  }
}

function setStoredData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatDate(date = new Date()) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(date);
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function getTimerSettings() {
  return {
    focus: Number(elements.focusInput.value || 25),
    shortBreak: Number(elements.shortBreakInput.value || 5),
    longBreak: Number(elements.longBreakInput.value || 15),
    longBreakInterval: Number(elements.longBreakIntervalInput.value || 4)
  };
}

function saveTimerSettings() {
  setStoredData(STORAGE_KEYS.timerSettings, getTimerSettings());
}

function loadTimerSettings() {
  const settings = getStoredData(STORAGE_KEYS.timerSettings, {
    focus: 25,
    shortBreak: 5,
    longBreak: 15,
    longBreakInterval: 4
  });

  elements.focusInput.value = settings.focus;
  elements.shortBreakInput.value = settings.shortBreak;
  elements.longBreakInput.value = settings.longBreak;
  elements.longBreakIntervalInput.value = settings.longBreakInterval;
  state.timeLeft = settings.focus * 60;
}

function getModeLabel(mode = state.mode) {
  if (mode === "focus") return "집중 중";
  if (mode === "shortBreak") return "짧은 휴식";
  return "긴 휴식";
}

function getModeSeconds(mode = state.mode) {
  const settings = getTimerSettings();
  if (mode === "focus") return settings.focus * 60;
  if (mode === "shortBreak") return settings.shortBreak * 60;
  return settings.longBreak * 60;
}

function updateTimerDisplay() {
  elements.timerDisplay.textContent = formatTime(state.timeLeft);
  elements.timerModeBadge.textContent = getModeLabel();
  elements.currentModeText.textContent = getModeLabel();
  elements.pomodoroCountText.textContent = `${state.pomodoroCount}회`;
}

function startTimer() {
  if (state.isRunning) return;

  state.isRunning = true;
  state.timerId = setInterval(() => {
    state.timeLeft -= 1;
    updateTimerDisplay();

    if (state.timeLeft <= 0) {
      clearInterval(state.timerId);
      state.isRunning = false;
      handleTimerComplete();
    }
  }, 1000);
}

function pauseTimer() {
  clearInterval(state.timerId);
  state.isRunning = false;
}

function resetTimer() {
  pauseTimer();
  state.timeLeft = getModeSeconds();
  updateTimerDisplay();
}

function switchMode(nextMode) {
  pauseTimer();
  state.mode = nextMode;
  state.timeLeft = getModeSeconds(nextMode);
  updateTimerDisplay();
}

function handleTimerComplete() {
  if (state.mode === "focus") {
    state.pomodoroCount += 1;
    const { longBreakInterval } = getTimerSettings();
    const nextMode = state.pomodoroCount % longBreakInterval === 0 ? "longBreak" : "shortBreak";
    alert(`집중 시간이 끝났습니다. ${getModeLabel(nextMode)}을 시작해 보세요!`);
    switchMode(nextMode);
  } else {
    alert("휴식 시간이 끝났습니다. 다시 집중해 볼까요?");
    switchMode("focus");
  }
}

function moveToNextMode() {
  if (state.mode === "focus") {
    state.pomodoroCount += 1;
    const { longBreakInterval } = getTimerSettings();
    switchMode(state.pomodoroCount % longBreakInterval === 0 ? "longBreak" : "shortBreak");
  } else {
    switchMode("focus");
  }
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderSimpleMarkdown(markdown) {
  let html = escapeHtml(markdown);

  html = html.replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);
  html = html.replace(/^### (.*$)/gim, "<h3>$1</h3>");
  html = html.replace(/^## (.*$)/gim, "<h2>$1</h2>");
  html = html.replace(/^# (.*$)/gim, "<h1>$1</h1>");
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/^- (.*$)/gim, "<li>$1</li>");
  html = html.replace(/(<li>.*<\/li>)/gis, "<ul>$1</ul>");
  html = html.replace(/\n{2,}/g, "</p><p>");
  html = html.replace(/\n/g, "<br>");

  return `<p>${html}</p>`.replace(/<p>\s*<\/p>/g, "");
}

function updateMarkdownPreview() {
  const value = elements.markdownInput.value.trim();
  elements.markdownPreview.innerHTML = value
    ? renderSimpleMarkdown(value)
    : `<p class="item-meta">마크다운을 입력하면 이곳에 미리보기가 표시됩니다.</p>`;
}

function getMarkdownNotes() {
  return getStoredData(STORAGE_KEYS.markdownNotes, []);
}

function saveMarkdownNotes(notes) {
  setStoredData(STORAGE_KEYS.markdownNotes, notes);
}

function clearMarkdownForm() {
  state.selectedMarkdownId = null;
  elements.markdownTitleInput.value = "";
  elements.markdownInput.value = "";
  updateMarkdownPreview();
}

function saveMarkdownNote() {
  const title = elements.markdownTitleInput.value.trim();
  const content = elements.markdownInput.value.trim();

  if (!title || !content) {
    alert("마크다운 노트 제목과 내용을 모두 입력해 주세요.");
    return;
  }

  const notes = getMarkdownNotes();
  const existingIndex = notes.findIndex((note) => note.id === state.selectedMarkdownId);

  const noteData = {
    id: state.selectedMarkdownId || makeId(),
    title,
    content,
    updatedAt: new Date().toISOString()
  };

  if (existingIndex >= 0) {
    notes[existingIndex] = noteData;
  } else {
    notes.unshift(noteData);
  }

  saveMarkdownNotes(notes);
  clearMarkdownForm();
  renderMarkdownNotes();
}

function editMarkdownNote(id) {
  const note = getMarkdownNotes().find((item) => item.id === id);
  if (!note) return;

  state.selectedMarkdownId = id;
  elements.markdownTitleInput.value = note.title;
  elements.markdownInput.value = note.content;
  updateMarkdownPreview();
  elements.markdownTitleInput.focus();
}

function deleteMarkdownNote() {
  if (!state.selectedMarkdownId) {
    alert("삭제할 노트를 먼저 선택해 주세요.");
    return;
  }

  const notes = getMarkdownNotes().filter((note) => note.id !== state.selectedMarkdownId);
  saveMarkdownNotes(notes);
  clearMarkdownForm();
  renderMarkdownNotes();
}

function renderMarkdownNotes() {
  const notes = getMarkdownNotes();

  if (notes.length === 0) {
    elements.markdownList.innerHTML = `<p class="item-meta">저장된 마크다운 노트가 없습니다.</p>`;
    return;
  }

  elements.markdownList.innerHTML = notes.map((note) => `
    <article class="item-card">
      <div class="item-card-header">
        <div>
          <h3>${escapeHtml(note.title)}</h3>
          <span class="item-meta">수정일: ${formatDate(new Date(note.updatedAt))}</span>
        </div>
        <div class="item-actions">
          <button class="btn ghost small" data-edit-markdown="${note.id}">수정</button>
        </div>
      </div>
      <div class="markdown-preview">${renderSimpleMarkdown(note.content.slice(0, 320))}</div>
    </article>
  `).join("");
}

function getCodeNotes() {
  return getStoredData(STORAGE_KEYS.codeNotes, []);
}

function saveCodeNotes(notes) {
  setStoredData(STORAGE_KEYS.codeNotes, notes);
}

function clearCodeForm() {
  state.selectedCodeId = null;
  elements.codeTitleInput.value = "";
  elements.codeLanguageInput.value = "HTML";
  elements.codeInput.value = "";
}

function saveCodeNote() {
  const title = elements.codeTitleInput.value.trim();
  const language = elements.codeLanguageInput.value;
  const code = elements.codeInput.value.trim();

  if (!title || !code) {
    alert("코드 제목과 코드를 모두 입력해 주세요.");
    return;
  }

  const notes = getCodeNotes();
  const existingIndex = notes.findIndex((note) => note.id === state.selectedCodeId);
  const noteData = {
    id: state.selectedCodeId || makeId(),
    title,
    language,
    code,
    updatedAt: new Date().toISOString()
  };

  if (existingIndex >= 0) {
    notes[existingIndex] = noteData;
  } else {
    notes.unshift(noteData);
  }

  saveCodeNotes(notes);
  clearCodeForm();
  renderCodeNotes();
}

function editCodeNote(id) {
  const note = getCodeNotes().find((item) => item.id === id);
  if (!note) return;

  state.selectedCodeId = id;
  elements.codeTitleInput.value = note.title;
  elements.codeLanguageInput.value = note.language;
  elements.codeInput.value = note.code;
  elements.codeTitleInput.focus();
}

function deleteCodeNote() {
  if (!state.selectedCodeId) {
    alert("삭제할 코드 노트를 먼저 선택해 주세요.");
    return;
  }

  const notes = getCodeNotes().filter((note) => note.id !== state.selectedCodeId);
  saveCodeNotes(notes);
  clearCodeForm();
  renderCodeNotes();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    alert("코드가 복사되었습니다.");
  } catch (error) {
    alert("복사에 실패했습니다. 브라우저 권한을 확인해 주세요.");
  }
}

function renderCodeNotes() {
  const notes = getCodeNotes();

  if (notes.length === 0) {
    elements.codeList.innerHTML = `<p class="item-meta">저장된 코드 노트가 없습니다.</p>`;
    return;
  }

  elements.codeList.innerHTML = notes.map((note) => `
    <article class="item-card">
      <div class="item-card-header">
        <div>
          <h3>${escapeHtml(note.title)}</h3>
          <span class="item-meta">${escapeHtml(note.language)} · 수정일: ${formatDate(new Date(note.updatedAt))}</span>
        </div>
        <div class="item-actions">
          <button class="btn ghost small" data-edit-code="${note.id}">수정</button>
          <button class="btn secondary small" data-copy-code="${note.id}">복사</button>
        </div>
      </div>
      <pre class="code-block"><code>${escapeHtml(note.code)}</code></pre>
    </article>
  `).join("");
}

function getGalleryImages() {
  return getStoredData(STORAGE_KEYS.galleryImages, []);
}

function saveGalleryImages(images) {
  setStoredData(STORAGE_KEYS.galleryImages, images);
}

function handleImageSelection(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("이미지 파일만 첨부할 수 있습니다.");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    state.pendingImageData = reader.result;
    elements.imagePreview.src = reader.result;
    elements.imagePreviewBox.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

function addImageToGallery() {
  if (!state.pendingImageData) {
    alert("첨부할 이미지를 먼저 선택해 주세요.");
    return;
  }

  const images = getGalleryImages();
  images.unshift({
    id: makeId(),
    dataUrl: state.pendingImageData,
    description: elements.imageDescriptionInput.value.trim() || "설명 없음",
    createdAt: new Date().toISOString()
  });

  saveGalleryImages(images);
  state.pendingImageData = null;
  elements.imageInput.value = "";
  elements.imageDescriptionInput.value = "";
  elements.imagePreview.src = "";
  elements.imagePreviewBox.classList.add("hidden");
  renderGallery();
}

function deleteGalleryImage(id) {
  const images = getGalleryImages().filter((image) => image.id !== id);
  saveGalleryImages(images);
  renderGallery();
}

function renderGallery() {
  const images = getGalleryImages();

  if (images.length === 0) {
    elements.galleryGrid.innerHTML = `<p class="item-meta">저장된 이미지가 없습니다.</p>`;
    return;
  }

  elements.galleryGrid.innerHTML = images.map((image) => `
    <article class="gallery-item">
      <img src="${image.dataUrl}" alt="${escapeHtml(image.description)}" />
      <div class="gallery-body">
        <p>${escapeHtml(image.description)}</p>
        <span class="item-meta">등록일: ${formatDate(new Date(image.createdAt))}</span>
        <div class="action-row">
          <button class="btn danger small" data-delete-image="${image.id}">삭제</button>
        </div>
      </div>
    </article>
  `).join("");
}

function getGoals() {
  return getStoredData(STORAGE_KEYS.goals, []);
}

function saveGoals(goals) {
  setStoredData(STORAGE_KEYS.goals, goals);
}

function addGoal() {
  const text = elements.goalInput.value.trim();
  if (!text) {
    alert("학습 목표를 입력해 주세요.");
    return;
  }

  const goals = getGoals();
  goals.unshift({ id: makeId(), text, done: false });
  saveGoals(goals);
  elements.goalInput.value = "";
  renderGoals();
}

function toggleGoal(id) {
  const goals = getGoals().map((goal) => goal.id === id ? { ...goal, done: !goal.done } : goal);
  saveGoals(goals);
  renderGoals();
}

function deleteGoal(id) {
  const goals = getGoals().filter((goal) => goal.id !== id);
  saveGoals(goals);
  renderGoals();
}

function renderGoals() {
  const goals = getGoals();

  if (goals.length === 0) {
    elements.goalList.innerHTML = `<li class="item-meta">오늘의 학습 목표를 추가해 보세요.</li>`;
    return;
  }

  elements.goalList.innerHTML = goals.map((goal) => `
    <li>
      <label>
        <input type="checkbox" data-toggle-goal="${goal.id}" ${goal.done ? "checked" : ""} />
        <span class="${goal.done ? "done" : ""}">${escapeHtml(goal.text)}</span>
      </label>
      <button class="btn danger small" data-delete-goal="${goal.id}">삭제</button>
    </li>
  `).join("");
}

function bindEvents() {
  $("#startTimerBtn").addEventListener("click", startTimer);
  $("#pauseTimerBtn").addEventListener("click", pauseTimer);
  $("#resetTimerBtn").addEventListener("click", resetTimer);
  $("#nextModeBtn").addEventListener("click", moveToNextMode);

  [elements.focusInput, elements.shortBreakInput, elements.longBreakInput, elements.longBreakIntervalInput].forEach((input) => {
    input.addEventListener("change", () => {
      saveTimerSettings();
      resetTimer();
    });
  });

  elements.markdownInput.addEventListener("input", updateMarkdownPreview);
  $("#saveMarkdownBtn").addEventListener("click", saveMarkdownNote);
  $("#deleteMarkdownBtn").addEventListener("click", deleteMarkdownNote);
  $("#clearMarkdownFormBtn").addEventListener("click", clearMarkdownForm);

  elements.markdownList.addEventListener("click", (event) => {
    const id = event.target.dataset.editMarkdown;
    if (id) editMarkdownNote(id);
  });

  $("#saveCodeBtn").addEventListener("click", saveCodeNote);
  $("#copyCurrentCodeBtn").addEventListener("click", () => {
    const code = elements.codeInput.value.trim();
    if (!code) {
      alert("복사할 코드가 없습니다.");
      return;
    }
    copyText(code);
  });
  $("#deleteCodeBtn").addEventListener("click", deleteCodeNote);
  $("#clearCodeFormBtn").addEventListener("click", clearCodeForm);

  elements.codeList.addEventListener("click", (event) => {
    const editId = event.target.dataset.editCode;
    const copyId = event.target.dataset.copyCode;

    if (editId) editCodeNote(editId);
    if (copyId) {
      const note = getCodeNotes().find((item) => item.id === copyId);
      if (note) copyText(note.code);
    }
  });

  elements.imageInput.addEventListener("change", handleImageSelection);
  $("#addImageBtn").addEventListener("click", addImageToGallery);
  elements.galleryGrid.addEventListener("click", (event) => {
    const id = event.target.dataset.deleteImage;
    if (id) deleteGalleryImage(id);
  });

  $("#addGoalBtn").addEventListener("click", addGoal);
  elements.goalInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") addGoal();
  });
  elements.goalList.addEventListener("click", (event) => {
    const toggleId = event.target.dataset.toggleGoal;
    const deleteId = event.target.dataset.deleteGoal;
    if (toggleId) toggleGoal(toggleId);
    if (deleteId) deleteGoal(deleteId);
  });
}

function init() {
  elements.todayText.textContent = formatDate();
  loadTimerSettings();
  updateTimerDisplay();
  updateMarkdownPreview();
  renderMarkdownNotes();
  renderCodeNotes();
  renderGallery();
  renderGoals();
  bindEvents();
}

init();
