(function () {
  "use strict";

  var STORAGE_TASKS = "neatkit_focus_tasks_v1";
  var STORAGE_LOGS = "neatkit_focus_logs_v1";
  var STORAGE_PREFS = "neatkit_focus_prefs_v1";
  var STORAGE_TIMER = "neatkit_focus_timer_state_v1";
  var RING_CIRC = 2 * Math.PI * 102; // r=102

  var DEFAULT_PREFS = {
    focusMin: 25,
    shortBreakMin: 5,
    longBreakMin: 15,
    longEvery: 4,
    autoBreak: false,
    sound: true,
  };

  function el(id) { return document.getElementById(id); }
  function api() { return window.pywebview && window.pywebview.api ? window.pywebview.api : null; }
  function notify(msg, type) {
    if (window.NeatKitUI && typeof window.NeatKitUI.toast === "function") {
      window.NeatKitUI.toast(msg, type);
    }
  }
  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  var prefs = Object.assign({}, DEFAULT_PREFS, loadJson(STORAGE_PREFS, {}));
  var tasks = loadJson(STORAGE_TASKS, []);
  var logs = loadJson(STORAGE_LOGS, []);
  var activeTaskId = tasks.length ? tasks[0].id : "";

  var mode = "focus"; // "focus" | "short_break" | "long_break"
  var totalSeconds = prefs.focusMin * 60;
  var remainingSeconds = totalSeconds;
  var running = false;
  var endAtMs = 0;
  var completedFocusCount = 0;
  var tickHandle = null;

  function persistTimerState() {
    saveJson(STORAGE_TIMER, {
      mode: mode,
      totalSeconds: totalSeconds,
      remainingSeconds: remainingSeconds,
      running: running,
      endAtMs: endAtMs,
      completedFocusCount: completedFocusCount,
      activeTaskId: activeTaskId,
    });
  }

  function restoreTimerState() {
    var saved = loadJson(STORAGE_TIMER, null);
    if (!saved) return;
    mode = saved.mode || "focus";
    totalSeconds = Math.max(60, saved.totalSeconds || prefs.focusMin * 60);
    completedFocusCount = saved.completedFocusCount || 0;
    if (saved.activeTaskId && tasks.some(function (t) { return t.id === saved.activeTaskId; })) {
      activeTaskId = saved.activeTaskId;
    }
    if (saved.running && saved.endAtMs) {
      var left = Math.round((saved.endAtMs - Date.now()) / 1000);
      if (left > 0) {
        remainingSeconds = left;
        endAtMs = saved.endAtMs;
        running = true;
        startTicking();
      } else {
        remainingSeconds = 0;
        running = false;
        endAtMs = 0;
      }
    } else {
      remainingSeconds = Math.max(0, saved.remainingSeconds !== undefined ? saved.remainingSeconds : totalSeconds);
    }
  }

  function playChime() {
    if (!prefs.sound) return;
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      var ctx = new AudioCtx();
      [523.25, 659.25, 783.99].forEach(function (freq, i) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + i * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.14);
        osc.stop(ctx.currentTime + i * 0.14 + 0.5);
      });
    } catch (e) {}
  }

  function formatMMSS(sec) {
    var s = Math.max(0, Math.round(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function getActiveTask() {
    return tasks.find(function (t) { return t.id === activeTaskId; }) || null;
  }

  function updateRingAndClock() {
    var clockText = formatMMSS(remainingSeconds);
    if (el("timer-clock")) el("timer-clock").textContent = clockText;
    if (el("fw-ov-clock")) el("fw-ov-clock").textContent = clockText;

    var ratio = totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 0;
    var fill = el("fw-ring-fill");
    if (fill) {
      fill.style.strokeDasharray = String(RING_CIRC);
      fill.style.strokeDashoffset = String(RING_CIRC * (1 - ratio));
      fill.setAttribute("data-phase", mode === "focus" ? "focus" : "break");
    }

    var phaseTxt = mode === "focus" ? "FOCUS" : mode === "long_break" ? "LONG BREAK" : "SHORT BREAK";
    if (el("fw-phase-pill")) {
      el("fw-phase-pill").textContent = phaseTxt;
      el("fw-phase-pill").classList.toggle("is-break", mode !== "focus");
    }
    if (el("fw-ov-phase")) {
      el("fw-ov-phase").textContent = phaseTxt;
      el("fw-ov-phase").classList.toggle("is-break", mode !== "focus");
    }

    var statusEl = el("timer-status");
    if (statusEl) {
      statusEl.textContent = running
        ? (mode === "focus" ? "Focusing — stay with it" : "Break — rest your eyes")
        : (remainingSeconds === 0 ? "Session complete!" : remainingSeconds < totalSeconds ? "Paused" : "Ready");
    }

    var btnTxt = running ? "⏸ Pause" : (remainingSeconds < totalSeconds && remainingSeconds > 0 ? "▶ Resume" : (mode === "focus" ? "▶ Start Focus" : "▶ Start Break"));
    if (el("timer-start-btn")) el("timer-start-btn").textContent = btnTxt;
    if (el("fw-ov-toggle")) el("fw-ov-toggle").textContent = btnTxt;
  }

  function renderActiveTaskBar() {
    var t = getActiveTask();
    var nameEl = el("fw-active-task-name");
    var progEl = el("fw-active-task-prog");
    var ovTask = el("fw-ov-task");
    if (t) {
      if (nameEl) nameEl.textContent = t.title + (t.subject ? " · " + t.subject : "");
      if (progEl) progEl.textContent = t.done + " / " + t.target;
      if (ovTask) ovTask.textContent = t.title;
      if (el("timer-label") && !running) el("timer-label").value = t.title;
      if (el("fw-subject-input") && !running) el("fw-subject-input").value = t.subject || "General";
    } else {
      if (nameEl) nameEl.textContent = "No task selected";
      if (progEl) progEl.textContent = "—";
      if (ovTask) ovTask.textContent = el("timer-label") ? el("timer-label").value : "Deep Work";
    }
  }

  function renderTasks() {
    var wrap = el("fw-task-list");
    var cnt = el("fw-task-count");
    if (!wrap) return;
    var activeCount = tasks.filter(function (t) { return !t.completed; }).length;
    if (cnt) cnt.textContent = activeCount + " active";
    if (!tasks.length) {
      wrap.innerHTML = '<div class="empty-state" style="padding:14px;">Add a study task above to track sessions by subject.</div>';
      renderActiveTaskBar();
      return;
    }
    wrap.innerHTML = "";
    tasks.forEach(function (t) {
      var row = document.createElement("div");
      row.className = "fw-task-row" + (t.id === activeTaskId ? " is-active" : "") + (t.completed ? " is-done" : "");
      row.innerHTML =
        '<button type="button" class="fw-task-check" title="Mark complete">' + (t.completed ? "✓" : "") + "</button>" +
        '<div class="fw-task-info">' +
          '<div class="fw-task-name">' + escapeHtml(t.title) + "</div>" +
          '<div class="fw-task-meta">' + escapeHtml(t.subject || "General") + " · " + t.done + "/" + t.target + " sessions</div>" +
        "</div>" +
        '<button type="button" class="rn-chip-rm" title="Delete task">×</button>';

      row.querySelector(".fw-task-check").addEventListener("click", function (ev) {
        ev.stopPropagation();
        t.completed = !t.completed;
        saveJson(STORAGE_TASKS, tasks);
        renderTasks();
      });
      row.querySelector(".rn-chip-rm").addEventListener("click", function (ev) {
        ev.stopPropagation();
        tasks = tasks.filter(function (x) { return x.id !== t.id; });
        if (activeTaskId === t.id) activeTaskId = tasks.length ? tasks[0].id : "";
        saveJson(STORAGE_TASKS, tasks);
        renderTasks();
      });
      row.addEventListener("click", function () {
        activeTaskId = t.id;
        persistTimerState();
        renderTasks();
      });
      wrap.appendChild(row);
    });
    renderActiveTaskBar();
  }

  function renderAnalytics() {
    // 1. Today's pill
    var tIso = todayIso();
    var todayLogs = logs.filter(function (l) { return l.date === tIso; });
    var todayMin = todayLogs.reduce(function (s, l) { return s + (l.minutes || 0); }, 0);
    if (el("focus-today-pill")) {
      el("focus-today-pill").textContent = todayMin + " min today";
    }

    // 2. Recent sessions list
    var rWrap = el("focus-recent-list");
    if (rWrap) {
      if (!logs.length) {
        rWrap.innerHTML = '<div class="empty-state">Complete a session to start your local streak.</div>';
      } else {
        rWrap.innerHTML = "";
        logs.slice(0, 8).forEach(function (l) {
          var row = document.createElement("div");
          row.className = "list-row";
          row.innerHTML =
            '<div><div class="lr-title">' + escapeHtml(l.label) + '</div>' +
            '<div class="lr-sub">' + escapeHtml((l.subject || "General") + " · " + l.date + " · " + l.time) + "</div></div>" +
            '<span class="status-pill sp-amber">' + l.minutes + " min</span>";
          rWrap.appendChild(row);
        });
      }
    }

    // 3. Weekly 7-day activity bars
    var barsWrap = el("fw-week-bars");
    var weekTotalEl = el("fw-week-total");
    if (barsWrap) {
      var days = [];
      var maxMin = 25;
      var weekTotal = 0;
      for (var i = 6; i >= 0; i--) {
        var d = new Date();
        d.setDate(d.getDate() - i);
        var iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
        var mins = logs.filter(function (l) { return l.date === iso; }).reduce(function (s, l) { return s + (l.minutes || 0); }, 0);
        if (mins > maxMin) maxMin = mins;
        weekTotal += mins;
        days.push({ label: d.toLocaleDateString("en-US", { weekday: "short" }), mins: mins, isToday: i === 0 });
      }
      if (weekTotalEl) weekTotalEl.textContent = weekTotal + " min across the last 7 days";
      barsWrap.innerHTML = days.map(function (d) {
        var pct = Math.max(d.mins > 0 ? 10 : 4, Math.round((d.mins / maxMin) * 100));
        return (
          '<div class="fw-bar-col">' +
            '<span class="fw-bar-val">' + (d.mins > 0 ? d.mins + "m" : "") + "</span>" +
            '<div class="fw-bar-track"><div class="fw-bar-fill' + (d.isToday ? " is-today" : "") + (d.mins === 0 ? " is-empty" : "") + '" style="height:' + pct + '%;"></div></div>' +
            '<span class="fw-bar-day' + (d.isToday ? " is-today" : "") + '">' + d.label + "</span>" +
          "</div>"
        );
      }).join("");
    }

    // 4. Subject breakdown
    var subjWrap = el("fw-subject-list");
    if (subjWrap) {
      var map = {};
      logs.forEach(function (l) {
        var k = l.subject || "General";
        map[k] = (map[k] || 0) + (l.minutes || 0);
      });
      var keys = Object.keys(map).sort(function (a, b) { return map[b] - map[a]; }).slice(0, 5);
      if (!keys.length) {
        subjWrap.innerHTML = '<div class="empty-state">No sessions logged yet.</div>';
      } else {
        var topMax = map[keys[0]] || 1;
        subjWrap.innerHTML = keys.map(function (k) {
          var pct = Math.round((map[k] / topMax) * 100);
          return (
            '<div class="rm-wave-row" style="grid-template-columns:96px 1fr 48px;margin-bottom:8px;">' +
              '<span class="rm-wave-label" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(k) + "</span>" +
              '<div class="rm-wave-track"><div class="rm-wave-fill" style="width:' + pct + '%;"></div></div>' +
              '<span class="rm-wave-count">' + map[k] + "m</span>" +
            "</div>"
          );
        }).join("");
      }
    }
  }

  async function logCompletedFocusSession(minsOverride) {
    var mins = Math.max(1, Math.round(minsOverride || (totalSeconds / 60)));
    var label = (el("timer-label") ? el("timer-label").value.trim() : "") || "Focus Session";
    var subject = (el("fw-subject-input") ? el("fw-subject-input").value.trim() : "") || "General";
    var entry = {
      date: todayIso(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      minutes: mins,
      label: label,
      subject: subject,
    };
    logs.unshift(entry);
    logs = logs.slice(0, 300);
    saveJson(STORAGE_LOGS, logs);

    var t = getActiveTask();
    if (t) {
      t.done += 1;
      if (t.done >= t.target) t.completed = true;
      saveJson(STORAGE_TASKS, tasks);
      renderTasks();
    }

    if (api() && typeof api().log_focus === "function") {
      try { await api().log_focus(mins, label + (subject !== "General" ? " [" + subject + "]" : "")); } catch (e) {}
    }
    renderAnalytics();
    notify("Logged " + mins + " min focus session!", "success");
  }

  function showBreakBanner(suggestLong) {
    var banner = el("fw-break-banner");
    if (!banner) return;
    var dur = suggestLong ? prefs.longBreakMin : prefs.shortBreakMin;
    el("fw-bb-title").textContent = suggestLong ? "Great streak! Time for a " + dur + "m long break." : "Focus complete! Take a " + dur + "m short break.";
    el("fw-bb-sub").textContent = "Look away from the screen, stretch, and hydrate before your next block.";
    el("fw-bb-start").dataset.breakMin = String(dur);
    el("fw-bb-start").dataset.breakMode = suggestLong ? "long_break" : "short_break";
    banner.style.display = "flex";
  }

  function hideBreakBanner() {
    var b = el("fw-break-banner");
    if (b) b.style.display = "none";
  }

  function setTimer(minutes, newMode) {
    stopTicking();
    running = false;
    endAtMs = 0;
    mode = newMode || "focus";
    totalSeconds = Math.max(1, Math.min(180, Math.round(minutes))) * 60;
    remainingSeconds = totalSeconds;
    persistTimerState();
    updateRingAndClock();
  }

  function onSessionFinished() {
    stopTicking();
    running = false;
    endAtMs = 0;
    remainingSeconds = 0;
    playChime();
    updateRingAndClock();
    if (mode === "focus") {
      completedFocusCount += 1;
      logCompletedFocusSession(totalSeconds / 60);
      var isLong = completedFocusCount % prefs.longEvery === 0;
      if (prefs.autoBreak) {
        setTimer(isLong ? prefs.longBreakMin : prefs.shortBreakMin, isLong ? "long_break" : "short_break");
        startTimer();
      } else {
        showBreakBanner(isLong);
      }
    } else {
      notify("Break finished — ready to focus again!", "success");
      setTimer(prefs.focusMin, "focus");
    }
    persistTimerState();
  }

  function startTicking() {
    if (tickHandle) clearInterval(tickHandle);
    tickHandle = setInterval(function () {
      if (!running) return;
      var left = Math.round((endAtMs - Date.now()) / 1000);
      if (left <= 0) {
        onSessionFinished();
      } else {
        remainingSeconds = left;
        updateRingAndClock();
      }
    }, 500);
  }

  function stopTicking() {
    if (tickHandle) {
      clearInterval(tickHandle);
      tickHandle = null;
    }
  }

  function startTimer() {
    if (remainingSeconds <= 0) remainingSeconds = totalSeconds;
    hideBreakBanner();
    running = true;
    endAtMs = Date.now() + remainingSeconds * 1000;
    persistTimerState();
    startTicking();
    updateRingAndClock();
  }

  function pauseTimer() {
    if (!running) return;
    remainingSeconds = Math.max(0, Math.round((endAtMs - Date.now()) / 1000));
    running = false;
    endAtMs = 0;
    stopTicking();
    persistTimerState();
    updateRingAndClock();
  }

  function toggleTimer() {
    if (running) pauseTimer();
    else startTimer();
  }

  function init() {
    if (!el("view-tool-focus_timer")) return;

    // Load preferences into inputs
    if (el("fw-set-focus")) el("fw-set-focus").value = String(prefs.focusMin);
    if (el("fw-set-short")) el("fw-set-short").value = String(prefs.shortBreakMin);
    if (el("fw-set-long")) el("fw-set-long").value = String(prefs.longBreakMin);
    if (el("fw-set-every")) el("fw-set-every").value = String(prefs.longEvery);
    if (el("fw-set-autobreak")) el("fw-set-autobreak").checked = !!prefs.autoBreak;
    if (el("fw-set-sound")) el("fw-set-sound").checked = prefs.sound !== false;

    restoreTimerState();
    renderTasks();
    renderAnalytics();
    updateRingAndClock();

    // Presets
    document.querySelectorAll("[data-fw-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-fw-preset]").forEach(function (x) { x.classList.toggle("active", x === btn); });
        if (window.NeatKitMoveSegGlider) {
          window.NeatKitMoveSegGlider(btn.closest(".seg-tabs"));
        }
        var mins = parseInt(btn.getAttribute("data-fw-preset"), 10);
        var m = btn.getAttribute("data-fw-mode") === "break" ? "short_break" : "focus";
        setTimer(mins, m);
      });
    });

    // Custom duration
    if (el("fw-custom-apply")) {
      el("fw-custom-apply").addEventListener("click", function () {
        var val = parseInt(el("fw-custom-min").value || "", 10);
        if (isNaN(val) || val < 1 || val > 180) return notify("Enter a duration between 1 and 180 min.", "error");
        setTimer(val, "focus");
        notify("Timer set to " + val + " min", "success");
      });
    }

    // Core controls
    el("timer-start-btn").addEventListener("click", toggleTimer);
    el("timer-reset-btn").addEventListener("click", function () {
      hideBreakBanner();
      setTimer(totalSeconds / 60, mode);
    });
    el("fw-skip-btn").addEventListener("click", function () {
      hideBreakBanner();
      if (mode === "focus") setTimer(prefs.shortBreakMin, "short_break");
      else setTimer(prefs.focusMin, "focus");
    });
    el("timer-log-btn").addEventListener("click", function () {
      logCompletedFocusSession(Math.max(1, Math.round(totalSeconds / 60)));
    });

    // Smart Break Banner
    if (el("fw-bb-start")) {
      el("fw-bb-start").addEventListener("click", function () {
        var bm = parseInt(this.dataset.breakMin || String(prefs.shortBreakMin), 10);
        setTimer(bm, this.dataset.breakMode || "short_break");
        startTimer();
      });
    }
    if (el("fw-bb-skip")) {
      el("fw-bb-skip").addEventListener("click", function () {
        hideBreakBanner();
        setTimer(prefs.focusMin, "focus");
      });
    }

    // Task creation
    if (el("fw-task-add")) {
      el("fw-task-add").addEventListener("click", function () {
        var title = el("fw-task-title").value.trim();
        if (!title) return notify("Enter a task name first.");
        var task = {
          id: "t_" + Date.now(),
          title: title,
          subject: el("fw-task-subject").value.trim() || "General",
          target: Math.max(1, Math.min(12, parseInt(el("fw-task-target").value || "2", 10))),
          done: 0,
          completed: false,
        };
        tasks.unshift(task);
        activeTaskId = task.id;
        el("fw-task-title").value = "";
        saveJson(STORAGE_TASKS, tasks);
        renderTasks();
      });
    }

    // Preferences persistence
    ["fw-set-focus", "fw-set-short", "fw-set-long", "fw-set-every", "fw-set-autobreak", "fw-set-sound"].forEach(function (id) {
      var node = el(id);
      if (!node) return;
      node.addEventListener("change", function () {
        prefs.focusMin = Math.max(1, Math.min(180, parseInt(el("fw-set-focus").value || "25", 10)));
        prefs.shortBreakMin = Math.max(1, Math.min(60, parseInt(el("fw-set-short").value || "5", 10)));
        prefs.longBreakMin = Math.max(1, Math.min(90, parseInt(el("fw-set-long").value || "15", 10)));
        prefs.longEvery = Math.max(2, Math.min(10, parseInt(el("fw-set-every").value || "4", 10)));
        prefs.autoBreak = !!el("fw-set-autobreak").checked;
        prefs.sound = !!el("fw-set-sound").checked;
        saveJson(STORAGE_PREFS, prefs);
      });
    });

    // Focus Mode Overlay
    var ov = el("fw-overlay");
    if (el("fw-focus-mode-btn") && ov) {
      el("fw-focus-mode-btn").addEventListener("click", function () {
        ov.style.display = "flex";
        renderActiveTaskBar();
        updateRingAndClock();
      });
    }
    if (el("fw-ov-exit") && ov) {
      el("fw-ov-exit").addEventListener("click", function () { ov.style.display = "none"; });
    }
    if (el("fw-ov-toggle")) el("fw-ov-toggle").addEventListener("click", toggleTimer);
    if (el("fw-ov-reset")) el("fw-ov-reset").addEventListener("click", function () { setTimer(totalSeconds / 60, mode); });

    document.addEventListener("keydown", function (ev) {
      if (!ov || ov.style.display !== "flex") return;
      if (ev.key === "Escape") ov.style.display = "none";
      else if (ev.key === " ") { ev.preventDefault(); toggleTimer(); }
    });

    // Re-sync accurately whenever window regains visibility
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && running) {
        var left = Math.round((endAtMs - Date.now()) / 1000);
        if (left <= 0) onSessionFinished();
        else { remainingSeconds = left; updateRingAndClock(); }
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
