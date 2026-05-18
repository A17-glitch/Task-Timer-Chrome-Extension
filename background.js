// background.js - Service Worker

let timerInterval = null;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'START_TIMER') {
    startTimer();
    sendResponse({ ok: true });
  } else if (msg.action === 'STOP_TIMER') {
    stopTimer();
    sendResponse({ ok: true });
  } else if (msg.action === 'GET_STATE') {
    getState().then(sendResponse);
    return true;
  }
});

function startTimer() {
  chrome.storage.local.get(['startTime', 'isRunning'], (data) => {
    if (!data.isRunning) {
      const now = Date.now();
      chrome.storage.local.set({ startTime: now, isRunning: true });
    }
  });
  chrome.alarms.create('timerTick', { periodInMinutes: 1 / 60 });
}

function stopTimer() {
  chrome.alarms.clear('timerTick');
  chrome.storage.local.get(['startTime', 'elapsed', 'tasks', 'activeTask'], (data) => {
    const now = Date.now();
    const sessionTime = data.startTime ? now - data.startTime : 0;
    const totalElapsed = (data.elapsed || 0) + sessionTime;

    const tasks = data.tasks || [];
    const activeTask = data.activeTask;

    if (activeTask !== null && activeTask !== undefined && tasks[activeTask]) {
      tasks[activeTask].time = (tasks[activeTask].time || 0) + sessionTime;
      tasks[activeTask].sessions = (tasks[activeTask].sessions || 0) + 1;
    }

    chrome.storage.local.set({
      isRunning: false,
      elapsed: 0,
      startTime: null,
      tasks
    });
  });
}

async function getState() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (data) => {
      let currentElapsed = data.elapsed || 0;
      if (data.isRunning && data.startTime) {
        currentElapsed += Date.now() - data.startTime;
      }
      resolve({ ...data, currentElapsed });
    });
  });
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'timerTick') {
    // Alarm fires to keep service worker alive
  }
});
