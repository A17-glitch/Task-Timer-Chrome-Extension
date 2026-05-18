# ⏱ Task Timer — Chrome Extension

> A minimal, focused Chrome extension to track the time you spend on tasks — built with a clean dark UI and persistent storage.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-yellow?logo=googlechrome&logoColor=black)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-brightgreen)
![License](https://img.shields.io/badge/License-MIT-blue)

---

## 📸 Preview

> _Add a screenshot of your extension here_

---

## ✨ Features

- **Task Management** — Add, select, and delete tasks on the fly
- **Live Timer** — Animated ring clock that tracks your current session in real time
- **Per-Task Time Tracking** — Every second is credited to the active task
- **Session Counting** — Tracks how many sessions you've logged per task
- **Log View** — Visual breakdown of all tasks with time bars and stats
- **Persistent Storage** — All data is saved via `chrome.storage` and survives popup closes and browser restarts
- **One-Click Reset** — Clear all data with a single button

---

## 🚀 Installation (Local / Developer Mode)

1. **Clone the repository**
   ```bash
   git clone https://github.com/A17-glitch/task-timer-extension.git
   cd task-timer-extension
   ```

2. **Open Chrome** and navigate to:
   ```
   chrome://extensions/
   ```

3. **Enable Developer Mode** (toggle in the top-right corner)

4. Click **"Load unpacked"** and select the project folder

5. The **Task Timer** icon will appear in your Chrome toolbar — click to start!

---

## 🗂 Project Structure

```
task-timer-extension/
├── manifest.json       # Extension config (Manifest V3)
├── popup.html          # Main UI — timer, task list, log view
├── popup.js            # All UI logic and state management
├── background.js       # Service worker — keeps timer alive in background
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 🛠 How It Works

| File | Role |
|---|---|
| `manifest.json` | Declares permissions (`storage`, `alarms`, `notifications`) and registers the popup and service worker |
| `popup.html` | Full UI with two views: **Timer** and **Log** |
| `popup.js` | Manages task state, UI ticks, time formatting, and `chrome.storage` reads/writes |
| `background.js` | Service worker that keeps the timer alive using `chrome.alarms` even when the popup is closed |

### Timer Flow
1. User adds a task and selects it
2. Clicking **START** saves a `startTime` timestamp to `chrome.storage` and fires the background service worker
3. The popup ticks every 500ms, computing `Date.now() - startTime` for a live display
4. Clicking **STOP** calculates the session duration, adds it to the active task's total, and writes back to storage
5. Switching tasks mid-session auto-stops, credits time, then restarts on the new task

---

## 🔑 Permissions Used

| Permission | Reason |
|---|---|
| `storage` | Persist tasks and timer state across sessions |
| `alarms` | Keep the service worker alive while the timer runs |
| `notifications` | Reserved for future timer completion alerts |

---

## 🧭 Roadmap

- [ ] Pomodoro mode (25/5 min cycles)
- [ ] Export data as CSV
- [ ] Daily / weekly summary view
- [ ] Custom color themes
- [ ] Timer completion desktop notification
- [ ] Chrome Web Store release

---

## 👨‍💻 Author

**Alif Hossain**

[![GitHub](https://img.shields.io/badge/GitHub-A17--glitch-181717?logo=github)](https://github.com/A17-glitch)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Alif%20Hossain-0A66C2?logo=linkedin)](https://www.linkedin.com/in/alif-hossain-961289384/)

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

```
MIT License — feel free to use, modify, and distribute with attribution.
```
