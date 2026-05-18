// popup.js

let state = {
  tasks: [],
  activeTask: null,
  isRunning: false,
  currentElapsed: 0,
};

let uiInterval = null;
let sessionStart = null;
let sessionAccumulated = 0;

// ─── Init ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await loadState();
  setupTabs();
  setupControls();
  setupTaskInput();
  renderAll();
  startUITick();
});

async function loadState() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (data) => {
      state.tasks = data.tasks || [];
      state.activeTask = data.activeTask ?? null;
      state.isRunning = data.isRunning || false;

      if (state.isRunning && data.startTime) {
        sessionStart = data.startTime;
        sessionAccumulated = 0;
      } else {
        sessionStart = null;
        sessionAccumulated = 0;
      }

      resolve();
    });
  });
}

// ─── Tabs ─────────────────────────────────────────────
function setupTabs() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`view-${btn.dataset.tab}`).classList.add('active');
      if (btn.dataset.tab === 'log') renderLog();
    });
  });
}

// ─── Controls ─────────────────────────────────────────
function setupControls() {
  document.getElementById('main-btn').addEventListener('click', toggleTimer);
  document.getElementById('reset-btn').addEventListener('click', resetTimer);
}

function toggleTimer() {
  if (state.isRunning) {
    stopTimer();
  } else {
    startTimer();
  }
}

function startTimer() {
  if (state.isRunning) return;
  state.isRunning = true;
  sessionStart = Date.now();
  sessionAccumulated = 0;

  chrome.storage.local.set({
    isRunning: true,
    startTime: sessionStart,
  });

  chrome.runtime.sendMessage({ action: 'START_TIMER' });
  updateControls();
}

function stopTimer() {
  if (!state.isRunning) return;

  const elapsed = sessionStart ? Date.now() - sessionStart : 0;

  // Credit time to active task
  if (state.activeTask !== null && state.tasks[state.activeTask]) {
    state.tasks[state.activeTask].time = (state.tasks[state.activeTask].time || 0) + elapsed;
    state.tasks[state.activeTask].sessions = (state.tasks[state.activeTask].sessions || 0) + 1;
  }

  state.isRunning = false;
  sessionStart = null;
  sessionAccumulated = 0;

  chrome.storage.local.set({
    isRunning: false,
    startTime: null,
    elapsed: 0,
    tasks: state.tasks,
  });

  chrome.runtime.sendMessage({ action: 'STOP_TIMER' });
  updateControls();
  renderTaskList();
  updateTotalBadge();
}

function resetTimer() {
  if (state.isRunning) stopTimer();
  sessionStart = null;
  sessionAccumulated = 0;
  updateDisplay(0);
  updateRing(0, 0);
  updateControls();
}

// ─── Task Input ───────────────────────────────────────
function setupTaskInput() {
  const input = document.getElementById('task-input');
  const addBtn = document.getElementById('add-task-btn');

  addBtn.addEventListener('click', addTask);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTask();
  });
}

function addTask() {
  const input = document.getElementById('task-input');
  const name = input.value.trim();
  if (!name) return;

  state.tasks.push({ name, time: 0, sessions: 0 });
  input.value = '';

  // Auto-select if no task selected
  if (state.activeTask === null) {
    state.activeTask = state.tasks.length - 1;
  }

  saveTasksAndActive();
  renderTaskList();
  updateActiveTaskDisplay();
  updateTotalBadge();
}

function selectTask(index) {
  const wasRunning = state.isRunning;
  if (wasRunning) stopTimer();

  state.activeTask = index;
  saveTasksAndActive();
  updateActiveTaskDisplay();
  renderTaskList();

  if (wasRunning) startTimer();
}

function deleteTask(index) {
  const wasRunning = state.isRunning;
  if (wasRunning && state.activeTask === index) stopTimer();

  state.tasks.splice(index, 1);

  if (state.activeTask === index) {
    state.activeTask = state.tasks.length > 0 ? Math.min(index, state.tasks.length - 1) : null;
  } else if (state.activeTask > index) {
    state.activeTask--;
  }

  saveTasksAndActive();
  renderTaskList();
  updateActiveTaskDisplay();
  updateTotalBadge();
}

function saveTasksAndActive() {
  chrome.storage.local.set({ tasks: state.tasks, activeTask: state.activeTask });
}

// ─── UI Tick ──────────────────────────────────────────
function startUITick() {
  if (uiInterval) clearInterval(uiInterval);
  uiInterval = setInterval(() => {
    if (state.isRunning && sessionStart) {
      const elapsed = Date.now() - sessionStart;
      const taskTotal = state.activeTask !== null && state.tasks[state.activeTask]
        ? (state.tasks[state.activeTask].time || 0) + elapsed
        : elapsed;

      updateDisplay(elapsed);
      updateRing(taskTotal, 3600000); // 1hr reference
    }
  }, 500);
}

// ─── Render ───────────────────────────────────────────
function renderAll() {
  updateControls();
  renderTaskList();
  updateActiveTaskDisplay();
  updateTotalBadge();

  // Restore live display if running
  if (state.isRunning && sessionStart) {
    const elapsed = Date.now() - sessionStart;
    updateDisplay(elapsed);
  }
}

function updateControls() {
  const btn = document.getElementById('main-btn');
  const ticker = document.getElementById('running-ticker');
  const sessionLabel = document.getElementById('session-label');
  const timeDisplay = document.getElementById('time-display');

  if (state.isRunning) {
    btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
      <rect x="1" y="1" width="4" height="10" rx="1"/>
      <rect x="7" y="1" width="4" height="10" rx="1"/>
    </svg> STOP`;
    btn.classList.add('stop');
    ticker.classList.add('show');
    sessionLabel.textContent = 'RUNNING';
    timeDisplay.classList.add('running');
  } else {
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
      <polygon points="3,1 13,7 3,13"/>
    </svg> START`;
    btn.classList.remove('stop');
    ticker.classList.remove('show');
    sessionLabel.textContent = 'READY';
    timeDisplay.classList.remove('running');
  }
}

function renderTaskList() {
  const list = document.getElementById('task-list');

  if (state.tasks.length === 0) {
    list.innerHTML = `<div class="empty-state">
      <div class="empty-icon">📋</div>
      Add a task to get started
    </div>`;
    return;
  }

  list.innerHTML = '';
  state.tasks.forEach((task, i) => {
    const isSelected = state.activeTask === i;
    const isRunning = isSelected && state.isRunning;

    const item = document.createElement('div');
    item.className = `task-item${isSelected ? ' selected' : ''}${isRunning ? ' running' : ''}`;

    item.innerHTML = `
      <div class="task-dot"></div>
      <span class="task-item-name">${escHtml(task.name)}</span>
      <span class="task-item-time">${formatTime(task.time || 0)}</span>
      <button class="task-delete" title="Delete">✕</button>
    `;

    item.querySelector('.task-delete').addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTask(i);
    });

    item.addEventListener('click', () => selectTask(i));
    list.appendChild(item);
  });
}

function updateActiveTaskDisplay() {
  const el = document.getElementById('active-task-display');
  if (state.activeTask !== null && state.tasks[state.activeTask]) {
    el.textContent = state.tasks[state.activeTask].name;
    el.classList.remove('no-task');
  } else {
    el.textContent = 'No task selected';
    el.classList.add('no-task');
  }
}

function updateDisplay(ms) {
  document.getElementById('time-display').textContent = formatTime(ms);
}

function updateRing(ms, maxMs) {
  const ring = document.getElementById('ring-progress');
  const circumference = 377;
  const ratio = Math.min(ms / maxMs, 1);
  const offset = circumference - ratio * circumference;
  ring.style.strokeDashoffset = offset;

  // Color shift: yellow → cyan as it fills
  if (ratio < 0.5) {
    ring.style.stroke = '#e8ff47';
  } else if (ratio < 0.85) {
    ring.style.stroke = '#47ffe8';
  } else {
    ring.style.stroke = '#ff4757';
  }
}

function updateTotalBadge() {
  const total = state.tasks.reduce((s, t) => s + (t.time || 0), 0);
  document.getElementById('total-badge').textContent = `${formatTime(total)} total`;
}

// ─── Log View ─────────────────────────────────────────
function renderLog() {
  const tasks = state.tasks.filter(t => (t.time || 0) > 0);
  const totalMs = tasks.reduce((s, t) => s + t.time, 0);
  const maxMs = tasks.reduce((m, t) => Math.max(m, t.time), 0);

  document.getElementById('stat-total').textContent = formatTime(totalMs);
  document.getElementById('stat-tasks-count').textContent = `${tasks.length} task${tasks.length !== 1 ? 's' : ''}`;

  if (tasks.length > 0) {
    const top = tasks.reduce((a, b) => a.time > b.time ? a : b);
    document.getElementById('stat-top-time').textContent = formatTime(top.time);
    document.getElementById('stat-top-name').textContent = top.name;
  } else {
    document.getElementById('stat-top-time').textContent = '—';
    document.getElementById('stat-top-name').textContent = 'No data yet';
  }

  const logList = document.getElementById('log-list');

  if (tasks.length === 0) {
    logList.innerHTML = `<div class="empty-state">
      <div class="empty-icon">📊</div>
      No tracked time yet
    </div>`;
  } else {
    const sorted = [...tasks].sort((a, b) => b.time - a.time);
    logList.innerHTML = sorted.map(t => `
      <div class="log-item">
        <div class="log-bar-wrap">
          <div class="log-name">
            <span>${escHtml(t.name)}</span>
            <span>${formatTime(t.time)}</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${maxMs ? (t.time / maxMs * 100) : 0}%"></div>
          </div>
        </div>
        <div class="log-sessions">${t.sessions || 0}<br><span style="font-size:9px">sess</span></div>
      </div>
    `).join('');
  }

  document.getElementById('clear-btn').onclick = () => {
    if (confirm('Clear all tasks and time data?')) {
      if (state.isRunning) stopTimer();
      state.tasks = [];
      state.activeTask = null;
      sessionStart = null;
      chrome.storage.local.clear(() => {
        renderAll();
        renderLog();
        updateDisplay(0);
        updateRing(0, 1);
      });
    }
  };
}

// ─── Helpers ──────────────────────────────────────────
function formatTime(ms) {
  if (!ms || ms < 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function pad(n) { return String(n).padStart(2, '0'); }

function escHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
