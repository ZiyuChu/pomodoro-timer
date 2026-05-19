const CYCLE = 4;
const RING = 678; // 2 * PI * 108

// Static SVG tick marks — computed once, reused every render
const TICK_MARKS = (() => {
  const cx = 120, cy = 120, r = 100;
  let html = "";
  for (let i = 0; i < 12; i++) {
    const angle = ((90 - i * 30) * Math.PI) / 180;
    const major = i % 3 === 0;
    const inner = r - (major ? 14 : 8);
    const x1 = (cx + r * Math.cos(angle)).toFixed(2);
    const y1 = (cy - r * Math.sin(angle)).toFixed(2);
    const x2 = (cx + inner * Math.cos(angle)).toFixed(2);
    const y2 = (cy - inner * Math.sin(angle)).toFixed(2);
    html += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${major ? "#e8e0f0" : "#5c5470"}" stroke-width="${major ? 2.5 : 1.5}" stroke-linecap="round"/>`;
  }
  return html;
})();

const ICONS = {
  work: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="60" cy="72" rx="38" ry="42" fill="#E53935"/>
    <ellipse cx="48" cy="64" rx="10" ry="14" fill="#FF8A80" opacity="0.85"/>
    <rect x="56" y="22" width="8" height="16" rx="2" fill="#5D4037"/>
    <path d="M60 28 L42 14 L50 32 Z" fill="#43A047"/>
    <path d="M60 28 L78 14 L70 32 Z" fill="#66BB6A"/>
    <ellipse cx="60" cy="18" rx="6" ry="4" fill="#2E7D32" opacity="0.5"/>
  </svg>`,
  short: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="60" cy="78" rx="34" ry="28" fill="#8B6914"/>
    <path d="M28 52 Q60 20 92 52 L92 58 Q60 38 28 58 Z" fill="#E8C547"/>
    <rect x="26" y="52" width="68" height="10" rx="4" fill="#C9A227"/>
    <path d="M44 48 Q60 36 76 48" stroke="#FFF8E1" stroke-width="3" fill="none" opacity="0.6"/>
  </svg>`,
  long: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <circle cx="60" cy="68" r="36" fill="#4DABF7" opacity="0.25"/>
    <path d="M60 88 C40 88 28 72 28 56 C28 40 42 28 60 28 C78 28 92 40 92 56" stroke="#74C0FC" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M44 52 Q60 38 76 52" stroke="#91D5FF" stroke-width="4" fill="none"/>
    <circle cx="60" cy="56" r="8" fill="#339AF0"/>
  </svg>`,
};

const PHASE_META = {
  work: {
    badge: "FOCUS",
    title: "Deep work session",
    subtitle: (m) => `${m} minutes of focus`,
    appClass: "phase-work",
  },
  short: {
    badge: "BREAK",
    title: "Short break",
    subtitle: (m) => `Relax for ${m} minutes`,
    appClass: "phase-short",
  },
  long: {
    badge: "LONG BREAK",
    title: "Long break",
    subtitle: (m) => `Recharge for ${m} minutes`,
    appClass: "phase-long",
  },
};

const $ = (id) => document.getElementById(id);

const state = {
  phase: "work",
  secondsLeft: 25 * 60,
  running: false,
  completed: 0,
  tickTimer: null,
  startedAt: null,   // wall-clock ms when the current run began
  baseSeconds: 0,    // secondsLeft value at the moment of last start
  settings: loadSettings(),
};

function loadSettings() {
  try {
    return {
      work: 25,
      short: 5,
      long: 15,
      auto: true,
      sound: true,
      pin: true,
      ...JSON.parse(localStorage.getItem("pomodoro-settings") || "{}"),
    };
  } catch {
    return { work: 25, short: 5, long: 15, auto: true, sound: true, pin: true };
  }
}

function saveSettings() {
  localStorage.setItem("pomodoro-settings", JSON.stringify(state.settings));
}

function minutesForPhase(phase) {
  const s = state.settings;
  if (phase === "work") return s.work;
  if (phase === "short") return s.short;
  return s.long;
}

function totalSeconds() {
  return minutesForPhase(state.phase) * 60;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function progress() {
  const t = totalSeconds();
  return t ? 1 - state.secondsLeft / t : 0;
}

function setPhase(phase, reset = true) {
  state.phase = phase;
  if (reset) {
    state.secondsLeft = totalSeconds();
    pause();
  }
  document.querySelectorAll(".chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.phase === phase);
  });
  const meta = PHASE_META[phase];
  $("app").className = `app ${meta.appClass}`;
  $("phase-badge").textContent = meta.badge;
  $("phase-title").textContent = meta.title;
  $("phase-subtitle").textContent = meta.subtitle(minutesForPhase(phase));
  $("icon-slot").innerHTML = ICONS[phase];
  render();
}

function renderAnalogFace() {
  const cx = 120, cy = 120, r = 100;
  const p = progress();
  const handAngle = ((90 - 360 * p) * Math.PI) / 180;
  const hx = (cx + (r - 42) * Math.cos(handAngle)).toFixed(2);
  const hy = (cy - (r - 42) * Math.sin(handAngle)).toFixed(2);
  const sec = state.secondsLeft % 60;
  const secAngle = ((90 - (sec / 60) * 360) * Math.PI) / 180;
  const sx = (cx + (r - 24) * Math.cos(secAngle)).toFixed(2);
  const sy = (cy - (r - 24) * Math.sin(secAngle)).toFixed(2);
  $("analog-face").innerHTML =
    TICK_MARKS +
    `<line x1="${cx}" y1="${cy}" x2="${hx}" y2="${hy}" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>` +
    `<line x1="${cx}" y1="${cy}" x2="${sx}" y2="${sy}" stroke="var(--accent-soft)" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>` +
    `<circle cx="${cx}" cy="${cy}" r="5" fill="var(--accent)" stroke="#fff" stroke-width="2"/>`;
}

function renderRing() {
  const ring = $("ring-progress");
  const offset = RING * (1 - progress());
  ring.style.strokeDashoffset = String(offset);
}

function renderDots() {
  const row = $("dots-row");
  const done = state.completed % CYCLE;
  row.innerHTML = "";
  for (let i = 0; i < CYCLE; i++) {
    const d = document.createElement("span");
    d.className = "dot" + (i < done ? " filled" : "");
    row.appendChild(d);
  }
}

function render() {
  $("digital-time").textContent = formatTime(state.secondsLeft);
  const pct = Math.round((1 - progress()) * 100);
  $("digital-pct").textContent = `${pct}% remaining`;
  $("stats").textContent = `🎯 ${state.completed} pomodoro${state.completed === 1 ? "" : "s"} completed`;
  $("btn-start").textContent = state.running ? "⏸ Pause" : "▶ Start";
  $("app").classList.toggle("running", state.running);
  renderRing();
  renderAnalogFace();
  renderDots();
  document.title = `🍅 ${formatTime(state.secondsLeft)} — ${PHASE_META[state.phase].badge}`;
}

function tick() {
  if (!state.running) return;
  const elapsed = Math.floor((Date.now() - state.startedAt) / 1000);
  const remaining = state.baseSeconds - elapsed;
  if (remaining <= 0) {
    state.secondsLeft = 0;
    render();
    onPhaseComplete();
  } else {
    state.secondsLeft = remaining;
    render();
    // Schedule next tick for when the next whole second boundary lands
    const msUntilNextSecond = 1000 - ((Date.now() - state.startedAt) % 1000);
    state.tickTimer = setTimeout(tick, msUntilNextSecond);
  }
}

function start() {
  state.startedAt = Date.now();
  state.baseSeconds = state.secondsLeft;
  state.running = true;
  render();
  tick();
}

function pause() {
  state.running = false;
  if (state.tickTimer) clearTimeout(state.tickTimer);
  render();
}

function toggle() {
  state.running ? pause() : start();
}

function reset() {
  pause();
  state.secondsLeft = totalSeconds();
  render();
}

function skip() {
  pause();
  if (state.phase === "work") state.completed += 1;
  goNextPhase(false);
}

function goNextPhase(autoStart) {
  if (state.phase === "work") {
    if (state.completed % CYCLE === 0) setPhase("long");
    else setPhase("short");
  } else {
    setPhase("work");
  }
  if (autoStart && state.settings.auto) start();
}

function onPhaseComplete() {
  pause();
  playChime();
  notifyDone();
  if (state.phase === "work") state.completed += 1;
  goNextPhase(true);
}

let _audioCtx = null;
function getAudioCtx() {
  if (!_audioCtx || _audioCtx.state === "closed") {
    _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return _audioCtx;
}

function playChime() {
  if (!state.settings.sound) return;
  try {
    const ctx = getAudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = "sine";
      const t = ctx.currentTime + i * 0.12;
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  } catch (_) {}
}

function notifyDone() {
  const meta = PHASE_META[state.phase];
  const body = `${meta.title} finished!`;
  if (window.pywebview?.api?.notify) {
    window.pywebview.api.notify("Pomodoro", body);
  } else if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Pomodoro", { body });
  }
}

function updateSystemClock() {
  const now = new Date();
  const opts = { weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" };
  $("system-time").textContent = "🕐 " + now.toLocaleString(undefined, opts);
}

function applySettingsFromUI() {
  state.settings = {
    work: Math.max(1, +$("set-work").value || 25),
    short: Math.max(1, +$("set-short").value || 5),
    long: Math.max(1, +$("set-long").value || 15),
    auto: $("set-auto").checked,
    sound: $("set-sound").checked,
    pin: $("set-pin").checked,
  };
  saveSettings();
  state.secondsLeft = totalSeconds();
  $("phase-subtitle").textContent = PHASE_META[state.phase].subtitle(minutesForPhase(state.phase));
  if (window.pywebview?.api?.set_on_top) {
    window.pywebview.api.set_on_top(state.settings.pin);
  }
  render();
}

function init() {
  $("set-work").value = state.settings.work;
  $("set-short").value = state.settings.short;
  $("set-long").value = state.settings.long;
  $("set-auto").checked = state.settings.auto;
  $("set-sound").checked = state.settings.sound;
  $("set-pin").checked = state.settings.pin;

  $("btn-start").addEventListener("click", toggle);
  $("btn-reset").addEventListener("click", reset);
  $("btn-skip").addEventListener("click", skip);

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => setPhase(chip.dataset.phase));
  });

  ["set-work", "set-short", "set-long", "set-auto", "set-sound", "set-pin"].forEach((id) => {
    $(id).addEventListener("change", applySettingsFromUI);
  });

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space") { e.preventDefault(); toggle(); }
    if (e.key === "r" || e.key === "R") reset();
    if (e.key === "s" || e.key === "S") skip();
  });

  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }

  // When the window comes back into focus, fire a tick immediately so the
  // display catches up in case the browser throttled the timer while hidden.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && state.running) {
      clearTimeout(state.tickTimer);
      tick();
    }
  });

  setPhase("work");
  setInterval(updateSystemClock, 1000);
  updateSystemClock();
}

init();
