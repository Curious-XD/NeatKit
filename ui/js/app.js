(function () {
  "use strict";

  var state = {
    tools: [],
    categories: [],
    categoryCounts: [],
    favorites: [],
    hiddenTools: [],
    recentTools: [],
    settings: {},
    history: [],
    stats: { ready_tools: 6, total_tools: 35, files_processed: 0, focus_today: { minutes: 0, sessions: 0 } },
    focusRecent: [],
    toolsMode: "category",
    toolsRendered: false,
    toolsDirty: false,
    historyFilter: "all",
    currentViewId: "dashboard",
    scrollMemory: {},
    cmdSelectedIdx: 0,
    cmdMatches: [],
    rnFiles: [],
    imgFiles: [],
    pdfMergeFiles: [],
    pdfSplitFile: "",
    timerMinutes: 25,
    timerSecondsLeft: 25 * 60,
    timerHandle: null,
  };

  function el(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var toastTimer = null;
  var lastToastMsg = "";
  var lastToastAt = 0;
  function toast(msg, type) {
    var text = String(msg || "");
    if (!text) return;
    var now = Date.now();
    // Suppress identical rapid duplicate toasts
    if (text === lastToastMsg && now - lastToastAt < 900) return;
    lastToastMsg = text;
    lastToastAt = now;

    var box = el("toast");
    if (!box) return;
    var prefix = type === "error" ? "⚠ " : type === "success" ? "✓ " : "";
    box.textContent = prefix + text;
    box.classList.remove("toast-success", "toast-error");
    if (type === "error") box.classList.add("toast-error");
    else if (type === "success" || /^(saved|copied|restored|merged|created|compressed|renamed|removed|updated|cleared|logged|generated|extracted|exported)/i.test(text)) {
      box.classList.add("toast-success");
    }
    box.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      box.classList.remove("show");
    }, 2700);
  }
  window.NeatKitUI = { toast: toast };

  // Global search synonyms for better discoverability
  var TOOL_KEYWORDS = {
    desktop_organizer: "desktop clutter tidy organize icons shortcuts wallpaper zones clean screen",
    bulk_renamer: "rename batch filenames numbering prefix suffix pattern",
    image_compressor: "shrink photo pic jpg png webp size 50kb 100kb 200kb form resize",
    pdf_merge_split: "combine join split extract pages document",
    text_cleaner: "format pdf copy paste line breaks spaces duplicate sort case",
    focus_timer: "pomodoro study timer clock break session productivity",
    csv_json_tool: "table spreadsheet convert format prettify validate data",
    folder_organizer: "sort downloads tidy auto clean move categories",
    duplicate_finder: "dupes same identical hash sha256 delete cleanup space",
    screenshot_redactor: "blur hide black out privacy censor paste image",
    images_to_pdf: "photo jpg png combine album scan printable",
    pdf_rotator: "turn sideways upside down orientation 90 180",
    pdf_text_extractor: "read copy pull ocr notes text from pdf",
    srt_cleaner: "subtitle caption vtt transcript youtube timestamp notes",
    word_counter: "character sentence paragraph reading time essay script",
    gpa_calculator: "marks percent cgpa grade score discount gst tax math",
    unit_converter: "kb mb gb tb length weight temp celsius fahrenheit",
    qr_generator: "qrcode barcode wifi link url scan",
    hash_verifier: "checksum sha256 md5 integrity verify download",
    empty_cleaner: "remove blank unused subfolder cleanup",
    exif_stripper: "metadata gps location camera privacy photo strip",
    social_cropper: "youtube thumbnail shorts reels 16:9 9:16 square id passport",
    pdf_compressor: "shrink reduce smaller size pdf upload",
    pdf_protect: "password lock encrypt decrypt unlock security",
    text_diff: "compare changes versions difference",
    snippet_vault: "templates replies saved copy notes clipboard",
    date_countdown: "days exam deadline calendar timer remaining",
    bill_splitter: "expense share tip tax friends split",
    regex_tester: "pattern match email phone url extract developer",
    base64_url: "encode decode developer string uri",
    disk_visualizer: "space storage large folder biggest analyzer",
    color_picker: "palette hex rgb dominant extract colors design",
    md_to_pdf: "markdown notes print export html study",
    batch_replace: "find replace multiple files txt md csv",
    password_gen: "random strong secret passphrase security",
    timestamp_cron: "unix epoch date utc schedule explainer",
  };

  function matchesToolQuery(tool, q) {
    if (!q) return true;
    var hay = (tool.name + " " + tool.category + " " + tool.description + " " + (TOOL_KEYWORDS[tool.id] || "")).toLowerCase();
    return q.split(/\s+/).every(function (token) { return hay.indexOf(token) !== -1; });
  }

  function api() {
    return window.pywebview && window.pywebview.api ? window.pywebview.api : null;
  }

  async function refreshBootstrap() {
    var a = api();
    if (!a) return;
    var data = await a.get_bootstrap();
    state.tools = data.tools || [];
    state.categories = data.categories || [];
    state.categoryCounts = data.category_counts || [];
    state.favorites = data.favorites || [];
    state.hiddenTools = data.hidden_tools || [];
    state.recentTools = data.recent_tools || [];
    state.settings = data.settings || {};
    state.history = data.history || [];
    state.stats = data.stats || state.stats;
    state.focusRecent = data.focus_recent || [];
    renderAll();
  }

  function staggerChildren(container, selector, stepMs, maxMs) {
    if (!container) return;
    var items = container.querySelectorAll(selector);
    var step = stepMs || 28;
    var cap = maxMs || 260;
    for (var i = 0; i < items.length; i++) {
      items[i].style.setProperty("--stagger", Math.min(i * step, cap) + "ms");
    }
  }

  function replayPanelAnim(node) {
    if (!node) return;
    node.classList.remove("panel-swap");
    void node.offsetWidth;
    node.classList.add("panel-swap");
  }

  /* Pattern 02: Shared Layout Gliding Pills (Sidebar + Segmented Tabs) */
  var navGlider = null;
  function initNavGlider() {
    var sidebar = document.querySelector(".sidebar");
    if (!sidebar || navGlider) return;
    navGlider = document.createElement("div");
    navGlider.className = "nav-glide-pill";
    sidebar.insertBefore(navGlider, sidebar.firstChild);
    sidebar.classList.add("has-glider");
    positionNavGlider();
  }

  function positionNavGlider() {
    if (!navGlider) return;
    var activeBtn = document.querySelector(".sidebar .nav-btn.active");
    if (!activeBtn) {
      navGlider.style.opacity = "0";
      return;
    }
    var sidebar = document.querySelector(".sidebar");
    var y = activeBtn.offsetTop;
    if (sidebar && activeBtn.offsetParent !== sidebar) {
      y = activeBtn.getBoundingClientRect().top - sidebar.getBoundingClientRect().top;
    }
    navGlider.style.opacity = "1";
    navGlider.style.height = activeBtn.offsetHeight + "px";
    navGlider.style.transform = "translateY(" + Math.round(y) + "px)";
  }

  function initSegGliders() {
    document.querySelectorAll(".seg-tabs").forEach(function (group) {
      if (group.classList.contains("has-glider")) return;
      var pill = document.createElement("div");
      pill.className = "seg-glide-pill";
      group.insertBefore(pill, group.firstChild);
      group.classList.add("has-glider");
      moveSegGlider(group);
    });
  }

  function moveSegGlider(group) {
    if (!group) return;
    var pill = group.querySelector(".seg-glide-pill");
    var active = group.querySelector(".seg-tab.active");
    if (!pill || !active) return;
    pill.style.width = active.offsetWidth + "px";
    pill.style.transform = "translateX(" + active.offsetLeft + "px)";
  }
  window.NeatKitMoveSegGlider = moveSegGlider;

  /* Pattern 01 & 04: FLIP / Reorder Animation helper */
  function flipUpdate(container, itemSelector, mutateFn) {
    if (!container) return mutateFn();
    var before = new Map();
    container.querySelectorAll(itemSelector).forEach(function (node) {
      var key = node.getAttribute("data-flip-id");
      if (key) before.set(key, node.getBoundingClientRect());
    });

    mutateFn();

    requestAnimationFrame(function () {
      container.querySelectorAll(itemSelector).forEach(function (node) {
        var key = node.getAttribute("data-flip-id");
        var first = key ? before.get(key) : null;
        if (!first) return;
        var last = node.getBoundingClientRect();
        var dx = first.left - last.left;
        var dy = first.top - last.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        node.style.transition = "none";
        node.style.transform = "translate(" + dx + "px, " + dy + "px)";
        void node.offsetWidth;
        node.style.transition = "transform 300ms cubic-bezier(0.22, 1, 0.36, 1)";
        node.style.transform = "";
      });
    });
  }

  // --- Navigation ---
  function showView(viewId) {
    if (viewId === "home" || viewId === "tools") viewId = "dashboard";
    var canvasEl = document.querySelector(".canvas");
    if (canvasEl && state.currentViewId) {
      state.scrollMemory[state.currentViewId] = canvasEl.scrollTop;
    }
    state.currentViewId = viewId;

    var navBtns = document.querySelectorAll(".nav-btn[data-view]");
    for (var i = 0; i < navBtns.length; i++) {
      navBtns[i].classList.toggle("active", navBtns[i].getAttribute("data-view") === viewId);
    }
    positionNavGlider();
    var targetView = el("view-" + viewId);
    var views = document.querySelectorAll(".view");
    for (var j = 0; j < views.length; j++) {
      views[j].classList.remove("active");
    }
    if (viewId === "dashboard") {
      if (!state.toolsRendered || state.toolsDirty) {
        renderTools();
        state.toolsRendered = true;
        state.toolsDirty = false;
      }
      renderHome();
    }
    if (viewId === "favorites") renderFavorites();
    var contextPill = el("top-context-pill");
    if (contextPill) {
      if (viewId.indexOf("tool-") === 0) {
        var tid = viewId.slice(5);
        var tObj = state.tools.find(function (t) { return t.id === tid; });
        contextPill.textContent = tObj ? tObj.category + " / " + tObj.name : "Tool";
      } else {
        contextPill.textContent = viewId.charAt(0).toUpperCase() + viewId.slice(1);
      }
    }
    if (viewId === "history") {
      renderHistory();
      refreshBootstrap();
    }
    if (viewId === "analytics") {
      renderAnalytics();
      refreshBootstrap();
    }
    if (viewId === "privacy") {
      renderPrivacy();
      refreshBootstrap();
    }
    if (viewId === "home") {
      renderHome();
      refreshBootstrap();
    }

    if (targetView) {
      var skipStagger = (viewId === "dashboard" && state.toolsRendered && !state.toolsDirty && (state.scrollMemory[viewId] || 0) > 0);
      targetView.classList.toggle("instant-return", skipStagger);
      if (!skipStagger) {
        void targetView.offsetWidth;
        staggerChildren(targetView, ".kpi-card, .flash-card, .tool-tile, .list-row", 24, 240);
      }
      targetView.classList.add("active");
      var restoreViews = { tools: true, favorites: true, history: true };
      var savedY = restoreViews[viewId] ? (state.scrollMemory[viewId] || 0) : 0;
      if (canvasEl) {
        canvasEl.scrollTop = savedY;
        requestAnimationFrame(function () { canvasEl.scrollTop = savedY; });
      }
      targetView.querySelectorAll(".seg-tabs").forEach(function (g) {
        requestAnimationFrame(function () { moveSegGlider(g); });
      });
    }
  }

  function openTool(toolId) {
    var found = state.tools.find(function (t) { return t.id === toolId; });
    if (!found) return;
    if (found.status !== "ready") {
      toast(found.name + " is planned for Wave " + found.wave + ".");
      return;
    }
    showView("tool-" + toolId);
    if (api() && state.settings.track_recent_tools !== false) {
      api().record_recent_tool(toolId).then(function (res) {
        if (res && res.recent_tools) state.recentTools = res.recent_tools;
      }).catch(function () {});
    }
    if (toolId === "focus_timer") renderFocusList();
  }

  // --- Render Helpers ---
  function makeToolTile(tool, showStar) {
    var isFav = state.favorites.indexOf(tool.id) !== -1;
    var tile = document.createElement("div");
    tile.className = "tool-tile" + (tool.status === "ready" ? "" : " planned");

    var ico = document.createElement("div");
    ico.className = "tt-ico tone-" + (tool.tone || "amber");
    ico.textContent = tool.short;
    tile.appendChild(ico);

    var body = document.createElement("div");
    body.className = "tt-body";

    var top = document.createElement("div");
    top.className = "tt-top";
    var name = document.createElement("span");
    name.className = "tt-name";
    name.textContent = tool.name;
    top.appendChild(name);

    if (showStar && tool.status === "ready") {
      var star = document.createElement("button");
      star.type = "button";
      star.className = "star-btn" + (isFav ? " pinned" : "");
      star.textContent = isFav ? "★" : "☆";
      star.title = isFav ? "Unpin from favorites" : "Pin to favorites";
      star.addEventListener("click", async function (ev) {
        ev.stopPropagation();
        var res = await api().toggle_favorite(tool.id);
        state.favorites = res.favorites || [];
        renderAll();
      });
      top.appendChild(star);
    }

    var desc = document.createElement("div");
    desc.className = "tt-desc";
    desc.textContent = tool.status === "ready" ? tool.description : "Wave " + tool.wave + " · " + tool.description;

    body.appendChild(top);
    body.appendChild(desc);
    tile.appendChild(body);

    tile.addEventListener("click", function () {
      openTool(tool.id);
    });
    return tile;
  }

  function visibleTools() {
    return state.tools.filter(function (t) { return state.hiddenTools.indexOf(t.id) === -1; });
  }

  function renderHiddenTools() {
    var countEl = el("hidden-tab-count");
    if (countEl) countEl.textContent = String(state.hiddenTools.length);
    var wrap = el("hidden-tools-list");
    if (!wrap) return;
    var hiddenList = state.tools.filter(function (t) { return state.hiddenTools.indexOf(t.id) !== -1; });
    if (!hiddenList.length) {
      wrap.innerHTML = '<div class="empty-state">No hidden tools right now. Click the 🙈 button on any tool card to tuck it away.</div>';
      return;
    }
    wrap.innerHTML = "";
    hiddenList.forEach(function (tool) {
      var row = document.createElement("div");
      row.className = "list-row";
      row.innerHTML =
        '<div class="lr-left"><div class="tt-ico tone-' + tool.tone + '">' + escapeHtml(tool.short) + '</div>' +
        '<div><div class="lr-title">' + escapeHtml(tool.name) + '</div><div class="lr-sub">' + escapeHtml(tool.category + " · " + tool.description) + "</div></div></div>";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-amber btn-sm";
      btn.textContent = "Restore";
      btn.addEventListener("click", async function () {
        var res = await api().toggle_hidden(tool.id);
        state.hiddenTools = res.hidden_tools || [];
        renderAll();
        toast("Restored " + tool.name);
      });
      row.appendChild(btn);
      wrap.appendChild(row);
    });
  }

  function renderTodayCard() {
    var dateEl = el("dfc-date");
    var dayEl = el("dfc-day");
    var myEl = el("dfc-month-year");
    if (!dateEl || !dayEl || !myEl) return;
    var now = new Date();
    var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    dateEl.textContent = String(now.getDate()).padStart(2, "0");
    dayEl.textContent = days[now.getDay()];
    myEl.textContent = months[now.getMonth()] + " " + now.getFullYear();
  }

  function renderHome() {
    renderTodayCard();
    var allTools = state.tools || [];
    var totalTools = allTools.length;
    var readyTools = allTools.filter(function (t) { return t.status === "ready"; });
    var plannedTools = allTools.filter(function (t) { return t.status !== "ready"; });
    var vis = visibleTools();
    var visReady = vis.filter(function (t) { return t.status === "ready"; });
    var hiddenReadyCount = readyTools.length - visReady.length;

    // Single source of truth for counters
    var navCountEl = el("nav-tools-count");
    navCountEl.textContent = String(visReady.length);
    navCountEl.title = visReady.length + " visible ready tools (" + hiddenReadyCount + " hidden, " + plannedTools.length + " coming soon)";

    var topSearchLbl = el("top-search-label");
    if (topSearchLbl) {
      topSearchLbl.textContent = "Search " + readyTools.length + " ready tools, tasks, files...";
    }

    el("nav-fav-count").textContent = String(state.favorites.filter(function (id) { return state.hiddenTools.indexOf(id) === -1; }).length);

    // Unified Dashboard mode: home KPI/donut section was removed
    if (!el("kpi-ready")) return;

    // KPI #1: Ready Tools (actual ready / total registered)
    var readyPct = totalTools ? Math.round((readyTools.length / totalTools) * 100) : 0;
    el("kpi-ready").textContent = readyTools.length + " / " + totalTools;
    if (el("kpi-ready-pct")) el("kpi-ready-pct").textContent = readyPct + "%";
    if (el("kpi-ready-bar")) el("kpi-ready-bar").style.width = readyPct + "%";
    if (el("kpi-ready-sub")) {
      el("kpi-ready-sub").textContent = visReady.length + " visible" + (hiddenReadyCount ? " · " + hiddenReadyCount + " hidden" : "");
    }

    // KPI #2: Files Processed (actual count + logged task count)
    el("kpi-files").textContent = String(state.stats.files_processed);
    if (el("kpi-files-sub")) {
      var hCount = state.history.length;
      el("kpi-files-sub").textContent = hCount + (hCount === 1 ? " task logged" : " tasks logged");
    }

    // KPI #3: Focus Today (real progress toward 60m goal)
    var fm = state.stats.focus_today ? state.stats.focus_today.minutes : 0;
    var fs = state.stats.focus_today ? state.stats.focus_today.sessions : 0;
    var focusPct = Math.min(100, Math.round((fm / 60) * 100));
    el("kpi-focus").textContent = fm + "m";
    if (el("kpi-focus-pct")) el("kpi-focus-pct").textContent = focusPct + "%";
    if (el("kpi-focus-bar")) el("kpi-focus-bar").style.width = focusPct + "%";
    el("kpi-focus-sub").textContent = fs + (fs === 1 ? " session" : " sessions") + " · 60m goal";

    // KPI #4: Privacy / Offline
    if (el("kpi-privacy-sub")) {
      el("kpi-privacy-sub").textContent = state.settings.strict_offline !== false ? "Strict offline · local" : "Local processing";
    }

    // Recently Used compact tool cards
    var recToolsCard = el("home-recent-tools-card");
    var recToolsWrap = el("home-recent-tools");
    if (recToolsCard && recToolsWrap) {
      var recentList = (state.recentTools || [])
        .filter(function (id) { return state.hiddenTools.indexOf(id) === -1; })
        .map(function (id) { return state.tools.find(function (t) { return t.id === id; }); })
        .filter(Boolean)
        .slice(0, 6);
      if (state.settings.track_recent_tools === false || !recentList.length) {
        recToolsCard.style.display = "none";
      } else {
        recToolsCard.style.display = "flex";
        recToolsWrap.innerHTML = "";
        recentList.forEach(function (t) {
          var item = document.createElement("button");
          item.type = "button";
          item.className = "recent-item";
          item.innerHTML =
            '<div class="tt-ico tone-' + t.tone + '">' + escapeHtml(t.short) + "</div>" +
            '<div class="ri-body"><div class="ri-name">' + escapeHtml(t.name) + '</div><div class="ri-cat">' + escapeHtml(t.category) + "</div></div>";
          item.addEventListener("click", function () { openTool(t.id); });
          recToolsWrap.appendChild(item);
        });
      }
    }

    // Pinned favorites on Home (max 4)
    var favGrid = el("home-fav-grid");
    favGrid.innerHTML = "";
    var favTools = state.favorites
      .filter(function (id) { return state.hiddenTools.indexOf(id) === -1; })
      .map(function (id) { return state.tools.find(function (t) { return t.id === id; }); })
      .filter(Boolean)
      .slice(0, 4);
    if (!favTools.length) {
      favTools = visReady.slice(0, 4);
    }
    favTools.forEach(function (t) {
      favGrid.appendChild(makeToolTile(t, true));
    });

    // Tools by Category — dynamic donut & clickable legend
    el("donut-total").textContent = String(totalTools);
    if (el("category-subtitle")) {
      el("category-subtitle").textContent = totalTools + " registered · " + readyTools.length + " ready";
    }
    var donutEl = el("category-donut");
    var leg = el("category-legend");
    leg.innerHTML = "";
    if (donutEl && state.categoryCounts.length && totalTools > 0) {
      var angle = 0;
      var stops = state.categoryCounts.map(function (c) {
        var sweep = (c.count / totalTools) * 360;
        var seg = c.color + " " + angle.toFixed(1) + "deg " + (angle + sweep).toFixed(1) + "deg";
        angle += sweep;
        return seg;
      });
      donutEl.style.background = "conic-gradient(" + stops.join(", ") + ")";
    }
    state.categoryCounts.forEach(function (c) {
      var row = document.createElement("button");
      row.type = "button";
      row.className = "leg-row";
      row.title = "View " + c.name + " tools";
      row.innerHTML =
        '<span class="leg-left"><span class="leg-dot" style="background:' +
        c.color +
        '"></span>' +
        escapeHtml(c.name) +
        "</span><strong>" +
        c.count +
        "</strong>";
      row.addEventListener("click", function () {
        state.toolsMode = "category";
        document.querySelectorAll("[data-tools-mode]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-tools-mode") === "category");
        });
        showView("dashboard");
        setTimeout(function () {
          var cards = document.querySelectorAll("#tools-container .white-card .wc-title");
          for (var i = 0; i < cards.length; i++) {
            if (cards[i].textContent === c.name) {
              cards[i].closest(".white-card").scrollIntoView({ behavior: "smooth", block: "start" });
              break;
            }
          }
        }, 60);
      });
      leg.appendChild(row);
    });

    // Recent activity (top 3 real items)
    var rec = el("home-recent-list");
    rec.innerHTML = "";
    var recent = state.history.slice(0, 3);
    if (!recent.length) {
      rec.innerHTML = '<div class="empty-state">No recent activity yet. Run any tool to see your local log here.</div>';
    } else {
      recent.forEach(function (h) {
        rec.appendChild(makeHistoryRow(h, true));
      });
    }

    // Dynamic Roadmap & Status card (live wave progress + actual planned tools)
    var wavesWrap = el("home-roadmap-waves");
    var plannedWrap = el("home-roadmap-planned");
    var rmSub = el("roadmap-sub");
    if (rmSub) {
      rmSub.textContent = plannedTools.length
        ? plannedTools.length + " planned tool" + (plannedTools.length === 1 ? "" : "s") + " remaining"
        : "All registered tools are ready";
    }
    if (wavesWrap) {
      wavesWrap.innerHTML = "";
      [1, 2, 3, 4].forEach(function (w) {
        var wAll = allTools.filter(function (t) { return t.wave === w; });
        var wReady = wAll.filter(function (t) { return t.status === "ready"; }).length;
        var pct = wAll.length ? Math.round((wReady / wAll.length) * 100) : 0;
        var row = document.createElement("div");
        row.className = "rm-wave-row";
        row.innerHTML =
          '<span class="rm-wave-label">Wave ' + w + '</span>' +
          '<div class="rm-wave-track"><div class="rm-wave-fill' + (pct === 100 ? " done" : "") + '" style="width:' + pct + '%;"></div></div>' +
          '<span class="rm-wave-count">' + wReady + "/" + wAll.length + "</span>";
        wavesWrap.appendChild(row);
      });
    }
    if (plannedWrap) {
      plannedWrap.innerHTML = "";
      if (!plannedTools.length) {
        plannedWrap.innerHTML = '<div class="empty-state" style="padding:10px 0 0;">Everything in the roadmap is built and ready.</div>';
      } else {
        plannedTools.slice(0, 3).forEach(function (t) {
          var row = document.createElement("div");
          row.className = "list-row";
          row.style.marginTop = "8px";
          row.innerHTML =
            '<div class="lr-left"><div class="tt-ico tone-' + t.tone + '">' + escapeHtml(t.short) + "</div>" +
            '<div><div class="lr-title">' + escapeHtml(t.name) + '</div><div class="lr-sub">' + escapeHtml(t.category) + '</div></div></div>' +
            '<span class="status-pill sp-amber">Coming Soon</span>';
          plannedWrap.appendChild(row);
        });
      }
    }
    var rmBtn = el("home-roadmap-btn");
    if (rmBtn && !rmBtn.dataset.bound) {
      rmBtn.dataset.bound = "1";
      rmBtn.addEventListener("click", function () {
        state.toolsMode = "coming_soon";
        document.querySelectorAll("[data-tools-mode]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-tools-mode") === "coming_soon");
        });
        showView("dashboard");
      });
    }
  }

  function makeFlashCard(tool) {
    var isFav = state.favorites.indexOf(tool.id) !== -1;
    var isReady = tool.status === "ready";
    var card = document.createElement("div");
    card.className = "flash-card fc-" + (tool.tone || "amber") + (isReady ? "" : " planned");
    card.setAttribute("data-flip-id", tool.id);

    var hero = document.createElement("div");
    hero.className = "fc-hero";

    var iconTile = document.createElement("div");
    iconTile.className = "fc-icon-tile";
    if (window.NeatKitIcons && window.NeatKitIcons.has(tool.id)) {
      iconTile.innerHTML = window.NeatKitIcons.get(tool.id, tool.short);
      iconTile.classList.add("has-svg");
    } else {
      iconTile.textContent = tool.short;
    }
    hero.appendChild(iconTile);

    var heroBody = document.createElement("div");
    heroBody.className = "fc-hero-body";
    var title = document.createElement("div");
    title.className = "fc-title";
    title.textContent = tool.name;
    var desc = document.createElement("div");
    desc.className = "fc-desc";
    desc.textContent = tool.description;
    heroBody.appendChild(title);
    heroBody.appendChild(desc);
    hero.appendChild(heroBody);

    var actions = document.createElement("div");
    actions.className = "fc-actions";
    if (isReady) {
      var hideBtn = document.createElement("button");
      hideBtn.type = "button";
      hideBtn.className = "fc-star";
      hideBtn.textContent = "−";
      hideBtn.title = "Move to Hidden (Settings → Hidden)";
      hideBtn.addEventListener("click", async function (ev) {
        ev.stopPropagation();
        var res = await api().toggle_hidden(tool.id);
        state.hiddenTools = res.hidden_tools || [];
        // Update ONLY this card & counters — never wipe/refresh the whole Tools menu!
        var grid = card.parentElement;
        var sectionCard = grid ? grid.closest(".white-card") : null;
        card.remove();
        if (grid && sectionCard && !grid.querySelector(".flash-card")) {
          sectionCard.remove();
        } else if (grid && sectionCard) {
          var badge = sectionCard.querySelector(".status-pill");
          var remaining = grid.querySelectorAll(".flash-card").length;
          if (badge) badge.textContent = remaining + " tools";
        }
        renderHome();
        renderHiddenTools();
        toast("Moved " + tool.name + " to Settings → Hidden");
      });
      actions.appendChild(hideBtn);

      var star = document.createElement("button");
      star.type = "button";
      star.className = "fc-star" + (isFav ? " pinned" : "");
      star.textContent = isFav ? "★" : "☆";
      star.title = isFav ? "Unpin from favorites" : "Pin to favorites";
      star.addEventListener("click", async function (ev) {
        ev.stopPropagation();
        var res = await api().toggle_favorite(tool.id);
        state.favorites = res.favorites || [];
        // Update ONLY this star button & nav counter — zero full menu refresh!
        var nowFav = state.favorites.indexOf(tool.id) !== -1;
        star.classList.toggle("pinned", nowFav);
        star.textContent = nowFav ? "★" : "☆";
        star.title = nowFav ? "Unpin from favorites" : "Pin to favorites";
        renderHome();
      });
      actions.appendChild(star);
    }
    hero.appendChild(actions);

    var bottom = document.createElement("div");
    bottom.className = "fc-bottom";

    var capsule = document.createElement("div");
    capsule.className = "fc-meta-capsule";
    capsule.innerHTML =
      '<span class="fc-cat-dot" aria-hidden="true"></span>' +
      '<span class="fc-cat-label">' + escapeHtml(tool.category) + "</span>";

    var pill = document.createElement("span");
    pill.className = "fc-pill";
    pill.textContent = isReady ? "Open →" : "Wave " + tool.wave;
    bottom.appendChild(capsule);
    bottom.appendChild(pill);

    card.appendChild(hero);
    card.appendChild(bottom);

    card.addEventListener("click", function () {
      openTool(tool.id);
    });
    return card;
  }

  function renderTools() {
    state.toolsRendered = true;
    state.toolsDirty = false;
    var container = el("tools-container");
    container.innerHTML = "";
    var filterInput = el("tools-filter-input");
    var q = filterInput ? filterInput.value.trim().toLowerCase() : "";

    if (state.toolsMode === "coming_soon") {
      var soon = state.tools.filter(function (t) { return t.status !== "ready" && matchesToolQuery(t, q); });
      if (!soon.length) {
        container.innerHTML = '<div class="white-card"><div class="empty-state">No upcoming tools match right now.</div></div>';
        return;
      }
      var soonCard = document.createElement("div");
      soonCard.className = "white-card";
      soonCard.innerHTML = '<div class="wc-head"><div><div class="wc-title">Coming Soon</div><div class="wc-sub">' + soon.length + ' upcoming tool(s)</div></div><span class="status-pill sp-amber">Planned</span></div>';
      var soonGrid = document.createElement("div");
      soonGrid.className = "flash-grid";
      soon.forEach(function (t) { soonGrid.appendChild(makeFlashCard(t)); });
      soonCard.appendChild(soonGrid);
      container.appendChild(soonCard);
      return;
    }

    var vis = visibleTools().filter(function (t) { return t.status === "ready" && matchesToolQuery(t, q); });
    if (!vis.length) {
      container.innerHTML = '<div class="white-card"><div class="empty-state">No tools match "' + escapeHtml(q) + '". Check Settings → Hidden if you tucked it away.</div></div>';
      return;
    }
    state.categories.forEach(function (cat) {
      var group = vis.filter(function (t) { return t.category === cat; });
      if (!group.length) return;
      var card = document.createElement("div");
      card.className = "white-card";
      card.innerHTML = '<div class="wc-head"><div class="wc-title">' + escapeHtml(cat) + '</div><span class="status-pill sp-muted">' + group.length + " tools</span></div>";
      var grid = document.createElement("div");
      grid.className = "flash-grid";
      group.forEach(function (t) { grid.appendChild(makeFlashCard(t)); });
      card.appendChild(grid);
      container.appendChild(card);
    });
  }

  function renderFavorites() {
    var grid = el("favorites-grid");
    grid.innerHTML = "";
    var list = state.favorites
      .filter(function (id) { return state.hiddenTools.indexOf(id) === -1; })
      .map(function (id) { return state.tools.find(function (t) { return t.id === id; }); })
      .filter(Boolean);
    if (!list.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">No favorites pinned yet. Open Tools and tap ☆ on any Wave 1 tool.</div>';
      return;
    }
    list.forEach(function (t) {
      var card = document.createElement("div");
      card.className = "white-card";
      card.innerHTML =
        '<div class="wc-head"><div class="tt-ico tone-' + t.tone + '">' + escapeHtml(t.short) + '</div><span style="color:var(--amber);font-size:12px;font-weight:600;">★ Pinned</span></div>' +
        '<div class="wc-title">' + escapeHtml(t.name) + '</div>' +
        '<div class="wc-sub">' + escapeHtml(t.description) + "</div>";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-amber";
      btn.textContent = "Open Tool →";
      btn.addEventListener("click", function () { openTool(t.id); });
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  function makeHistoryRow(h, withActions) {
    var row = document.createElement("div");
    row.className = "list-row";
    var tool = state.tools.find(function (t) { return t.id === h.tool_id; });
    var short = tool ? tool.short : "•";
    var tone = tool ? tool.tone : "amber";
    var pillClass = h.badge_type === "blue" ? "sp-blue" : h.badge_type === "amber" ? "sp-amber" : h.badge_type === "muted" ? "sp-muted" : "sp-green";

    row.innerHTML =
      '<div class="lr-left"><div class="tt-ico tone-' + tone + '">' + escapeHtml(short) + '</div>' +
      '<div><div class="lr-title">' + escapeHtml(h.title) + '</div><div class="lr-sub">' + escapeHtml(h.subtitle + " · " + h.timestamp) + "</div></div></div>";

    var right = document.createElement("div");
    right.className = "btn-row";
    var pill = document.createElement("span");
    pill.className = "status-pill " + pillClass;
    pill.textContent = h.status;
    right.appendChild(pill);

    if (withActions && h.undo_batch_id && !h.undone) {
      var uBtn = document.createElement("button");
      uBtn.type = "button";
      uBtn.className = "btn btn-light btn-sm";
      uBtn.textContent = "Undo";
      uBtn.addEventListener("click", async function () {
        var res = await api().renamer_undo(h.undo_batch_id);
        toast(res.message);
        refreshBootstrap();
      });
      right.appendChild(uBtn);
    }
    if (withActions && h.output_path) {
      var oBtn = document.createElement("button");
      oBtn.type = "button";
      oBtn.className = "btn btn-light btn-sm";
      oBtn.textContent = "Open Folder";
      oBtn.addEventListener("click", function () { api().open_folder(h.output_path); });
      right.appendChild(oBtn);
    }
    row.appendChild(right);
    return row;
  }

  function renderHistory() {
    var list = el("history-list");
    var summary = el("history-summary");
    if (!list) return;
    document.querySelectorAll("[data-history-filter]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-history-filter") === state.historyFilter);
    });
    var items = state.history || [];
    if (state.historyFilter === "files") {
      items = items.filter(function (h) {
        if ((h.files_count || 0) > 0 || h.output_path) return true;
        var tool = state.tools.find(function (t) { return t.id === h.tool_id; });
        return tool && (tool.category === "Files & Folders" || tool.category === "Images" || tool.category === "PDFs & Docs");
      });
    }
    if (summary) {
      summary.textContent = state.historyFilter === "files"
        ? state.stats.files_processed + " total files processed · showing " + items.length + " file operation" + (items.length === 1 ? "" : "s") + "."
        : "Local log of completed batches (" + items.length + " record" + (items.length === 1 ? "" : "s") + "). Undo renames or open output folders directly.";
    }
    list.innerHTML = "";
    if (!items.length) {
      list.innerHTML = state.historyFilter === "files"
        ? '<div class="empty-state">No file-processing operations logged yet. Try Bulk File Renamer, Image Compressor, or PDF Merge.</div>'
        : '<div class="empty-state">No tasks logged yet.</div>';
      return;
    }
    items.forEach(function (h) {
      list.appendChild(makeHistoryRow(h, true));
    });
  }

  function renderAnalytics() {
    var sumWrap = el("analytics-summary");
    var topWrap = el("analytics-top-tools");
    var focusWrap = el("analytics-focus-sessions");
    var timeWrap = el("analytics-timeline");
    if (!sumWrap) return;

    var fm = state.stats.focus_today ? state.stats.focus_today.minutes : 0;
    var fs = state.stats.focus_today ? state.stats.focus_today.sessions : 0;
    var todayLabel = new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit" });
    var opsToday = state.history.filter(function (h) { return String(h.timestamp || "").indexOf(todayLabel) === 0; }).length;

    sumWrap.innerHTML =
      '<div class="white-card stat-mini"><div class="kpi-label">Focus Today</div><div class="stat-mini-val">' + fm + 'm</div><div class="kpi-sub">' + fs + (fs === 1 ? " session" : " sessions") + "</div></div>" +
      '<div class="white-card stat-mini"><div class="kpi-label">Operations Today</div><div class="stat-mini-val">' + opsToday + '</div><div class="kpi-sub">Recorded on ' + escapeHtml(todayLabel) + "</div></div>" +
      '<div class="white-card stat-mini"><div class="kpi-label">Total Logged Tasks</div><div class="stat-mini-val">' + state.history.length + '</div><div class="kpi-sub">Local history log</div></div>' +
      '<div class="white-card stat-mini"><div class="kpi-label">Files Processed</div><div class="stat-mini-val">' + state.stats.files_processed + '</div><div class="kpi-sub">All-time local count</div></div>';

    // Top tools from real history
    var counts = {};
    state.history.forEach(function (h) {
      if (!h.tool_id) return;
      counts[h.tool_id] = (counts[h.tool_id] || 0) + 1;
    });
    var sorted = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 6);
    topWrap.innerHTML = "";
    if (!sorted.length) {
      topWrap.innerHTML = '<div class="empty-state">No tool usage recorded yet.</div>';
    } else {
      sorted.forEach(function (tid) {
        var t = state.tools.find(function (x) { return x.id === tid; });
        var name = t ? t.name : tid;
        var row = document.createElement("div");
        row.className = "list-row";
        row.innerHTML =
          '<div class="lr-left"><div class="tt-ico tone-' + (t ? t.tone : "amber") + '">' + escapeHtml(t ? t.short : "•") + '</div>' +
          '<div><div class="lr-title">' + escapeHtml(name) + '</div><div class="lr-sub">' + escapeHtml(t ? t.category : "Local tool") + '</div></div></div>' +
          '<span class="status-pill sp-amber">' + counts[tid] + (counts[tid] === 1 ? " run" : " runs") + "</span>";
        if (t && t.status === "ready") {
          row.style.cursor = "pointer";
          row.addEventListener("click", function () { openTool(t.id); });
        }
        topWrap.appendChild(row);
      });
    }

    focusWrap.innerHTML = "";
    if (!state.focusRecent.length) {
      focusWrap.innerHTML = '<div class="empty-state">No focus sessions yet. Launch Study Focus Timer to start tracking.</div>';
    } else {
      state.focusRecent.slice(0, 6).forEach(function (s) {
        var row = document.createElement("div");
        row.className = "list-row";
        row.innerHTML =
          '<div><div class="lr-title">' + escapeHtml(s.label) + '</div><div class="lr-sub">' + escapeHtml(s.date + " · " + s.time) + '</div></div>' +
          '<span class="status-pill sp-blue">' + s.minutes + " min</span>";
        focusWrap.appendChild(row);
      });
    }

    timeWrap.innerHTML = "";
    if (!state.history.length) {
      timeWrap.innerHTML = '<div class="empty-state">No activity recorded yet.</div>';
    } else {
      state.history.slice(0, 8).forEach(function (h) {
        timeWrap.appendChild(makeHistoryRow(h, true));
      });
    }
  }

  function renderPrivacy() {
    var sumWrap = el("privacy-summary");
    if (!sumWrap) return;
    sumWrap.innerHTML =
      '<div class="white-card stat-mini"><div class="kpi-label">Cloud Uploads</div><div class="stat-mini-val">0 KB</div><div class="kpi-sub">No network modules</div></div>' +
      '<div class="white-card stat-mini"><div class="kpi-label">Strict Offline Mode</div><div class="stat-mini-val">' + (state.settings.strict_offline !== false ? "On" : "Off") + '</div><div class="kpi-sub">Configurable in Settings</div></div>' +
      '<div class="white-card stat-mini"><div class="kpi-label">Local History Entries</div><div class="stat-mini-val">' + state.history.length + '</div><div class="kpi-sub">Saved in data/state.json</div></div>' +
      '<div class="white-card stat-mini"><div class="kpi-label">Pinned / Hidden</div><div class="stat-mini-val">' + state.favorites.length + " / " + state.hiddenTools.length + '</div><div class="kpi-sub">Stored locally</div></div>';
    if (el("privacy-output-path")) {
      el("privacy-output-path").textContent = state.settings.output_dir || "Default Downloads/NeatKit folder";
    }
    if (el("privacy-history-sub")) {
      el("privacy-history-sub").textContent = state.history.length + " recorded entries stored locally in data/state.json";
    }
  }

  function applyTheme(themeName) {
    var allowed = ["obsidian", "obsidian_pro", "arctic_minimal", "frost", "sage"];
    var theme = allowed.indexOf(themeName) !== -1 ? themeName : "obsidian";
    document.body.setAttribute("data-theme", theme);
    document.querySelectorAll("[data-theme-pick]").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-theme-pick") === theme);
    });
    if (window.NeatKitThemeStudio && typeof window.NeatKitThemeStudio.syncActive === "function") {
      window.NeatKitThemeStudio.syncActive(theme);
    }
  }

  function renderSettings() {
    applyTheme(state.settings.theme || "obsidian");
    el("setting-output-dir").textContent = state.settings.output_dir || "";
    el("toggle-undo").classList.toggle("on", state.settings.keep_undo_log !== false);
    if (el("toggle-recents")) el("toggle-recents").classList.toggle("on", state.settings.track_recent_tools !== false);
    el("toggle-offline").classList.toggle("on", state.settings.strict_offline !== false);
    var lm = state.settings.launch_mode || "maximized";
    document.querySelectorAll("[data-launch-mode]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-launch-mode") === lm);
    });
  }

  function renderFocusList() {
    var today = state.stats.focus_today || { minutes: 0, sessions: 0 };
    el("focus-today-pill").textContent = today.minutes + " min today";
    var wrap = el("focus-recent-list");
    wrap.innerHTML = "";
    if (!state.focusRecent.length) {
      wrap.innerHTML = '<div class="empty-state">Complete a session to start your local streak.</div>';
      return;
    }
    state.focusRecent.forEach(function (s) {
      var row = document.createElement("div");
      row.className = "list-row";
      row.innerHTML =
        '<div><div class="lr-title">' + escapeHtml(s.label) + '</div><div class="lr-sub">' + escapeHtml(s.date + " · " + s.time) + '</div></div>' +
        '<span class="status-pill sp-amber">' + s.minutes + " min</span>";
      wrap.appendChild(row);
    });
  }

  function renderAll() {
    state.toolsDirty = true;
    renderHome();
    renderSettings();
    renderHiddenTools();
    renderFocusList();
    var dashView = el("view-dashboard");
    if (dashView && dashView.classList.contains("active")) renderTools();
    if (el("view-favorites").classList.contains("active")) renderFavorites();
    if (el("view-history").classList.contains("active")) renderHistory();
    if (el("view-analytics") && el("view-analytics").classList.contains("active")) renderAnalytics();
    if (el("view-privacy") && el("view-privacy").classList.contains("active")) renderPrivacy();
  }

  // --- Tool 1: Bulk File Renamer ---
  function getRenameRules() {
    var padEl = el("rn-padding");
    return {
      prefix: el("rn-prefix").value,
      suffix: el("rn-suffix").value,
      find_text: el("rn-find").value,
      replace_text: el("rn-replace").value,
      use_numbering: el("rn-numbering").checked,
      start_num: parseInt(el("rn-start").value || "1", 10),
      padding: padEl ? parseInt(padEl.value || "2", 10) : 2,
      lowercase: el("rn-lower").checked,
      spaces_to_hyphens: el("rn-hyphens").checked,
    };
  }

  function updateRenamerStages(hasFiles, readyCount) {
    var s1 = el("rn-step-1");
    var s2 = el("rn-step-2");
    var s3 = el("rn-step-3");
    if (!s1 || !s2 || !s3) return;
    s1.className = "rn-step " + (hasFiles ? "done" : "active");
    s2.className = "rn-step " + (hasFiles ? (readyCount > 0 ? "done" : "active") : "");
    s3.className = "rn-step " + (hasFiles && readyCount > 0 ? "active" : "");
  }

  function renderSelectedStrip() {
    var strip = el("rn-selected-strip");
    var chips = el("rn-sel-chips");
    var sum = el("rn-sel-summary");
    if (!strip || !chips || !sum) return;
    if (!state.rnFiles.length) {
      strip.style.display = "none";
      chips.innerHTML = "";
      return;
    }
    strip.style.display = "flex";
    sum.textContent = "Selected Files (" + state.rnFiles.length + ")";
    chips.innerHTML = "";
    state.rnFiles.slice(0, 12).forEach(function (fpath, idx) {
      var name = String(fpath).split(/[\\/]/).pop() || fpath;
      var ext = name.indexOf(".") !== -1 ? name.split(".").pop().toUpperCase().slice(0, 4) : "FILE";
      var chip = document.createElement("div");
      chip.className = "rn-sel-chip";
      chip.innerHTML =
        '<span class="rn-chip-ext">' + escapeHtml(ext) + "</span>" +
        '<span class="rn-chip-name" title="' + escapeHtml(fpath) + '">' + escapeHtml(name) + "</span>";
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "rn-chip-rm";
      rm.textContent = "×";
      rm.title = "Remove file";
      rm.addEventListener("click", function () {
        state.rnFiles.splice(idx, 1);
        updateRenamerPreview();
      });
      chip.appendChild(rm);
      chips.appendChild(chip);
    });
    if (state.rnFiles.length > 12) {
      var more = document.createElement("span");
      more.className = "rn-chip-more";
      more.textContent = "+" + (state.rnFiles.length - 12) + " more";
      chips.appendChild(more);
    }
  }

  async function updateRenamerPreview() {
    renderSelectedStrip();
    var hasFiles = state.rnFiles.length > 0;
    el("rn-count-label").textContent = hasFiles
      ? state.rnFiles.length + " file" + (state.rnFiles.length === 1 ? "" : "s") + " selected — nothing is renamed until you confirm."
      : "No files selected yet — browse, pick a folder, or paste files.";
    var wrap = el("rn-preview-list");
    var footer = el("rn-footer-info");
    if (!hasFiles || !api()) {
      el("rn-preview-summary").textContent = "Add files to preview";
      if (footer) footer.textContent = "ⓘ Ready — add files to begin renaming locally.";
      wrap.innerHTML = '<div class="empty-state">Select files or a folder above to preview before / after filenames.</div>';
      updateRenamerStages(false, 0);
      return;
    }
    var rows = await api().renamer_preview(state.rnFiles, getRenameRules());
    var readyCount = rows.filter(function (r) { return r.status === "ready"; }).length;
    var conflictCount = rows.filter(function (r) { return r.status === "conflict"; }).length;
    el("rn-preview-summary").textContent = readyCount + " ready" + (conflictCount ? " · " + conflictCount + " conflict" : "");
    if (footer) {
      footer.textContent = "ⓘ " + state.rnFiles.length + " selected · " + readyCount + " ready to rename" + (conflictCount ? " · " + conflictCount + " conflict(s)" : "");
    }
    updateRenamerStages(true, readyCount);
    wrap.innerHTML = '<div class="diff-row head"><span>Original Name</span><span></span><span>New Name</span><span>Status</span></div>';
    rows.slice(0, 80).forEach(function (r) {
      var pill = r.status === "ready" ? "sp-green" : r.status === "conflict" ? "sp-rose" : "sp-muted";
      var row = document.createElement("div");
      row.className = "diff-row";
      row.innerHTML =
        '<span class="mono" title="' + escapeHtml(r.old_name) + '">' + escapeHtml(r.old_name) + '</span><span>→</span>' +
        '<span class="mono" title="' + escapeHtml(r.new_name) + '" style="font-weight:' + (r.status === "ready" ? "700" : "400") + ';">' + escapeHtml(r.new_name) + '</span>' +
        '<span class="status-pill ' + pill + '" style="text-align:center;">' + escapeHtml(r.reason) + "</span>";
      wrap.appendChild(row);
    });
  }

  // --- Tool 2: Image Compressor ---
  function renderImgSelected() {
    el("img-count-label").textContent = state.imgFiles.length
      ? state.imgFiles.length + " image" + (state.imgFiles.length === 1 ? "" : "s") + " selected"
      : "No images selected yet";
  }

  // --- Tool 3: PDF Merge & Split ---
  async function renderPdfMergeList() {
    var wrap = el("pdf-merge-list");
    if (!state.pdfMergeFiles.length || !api()) {
      wrap.innerHTML = '<div class="empty-state">Add 2 or more PDF files to merge.</div>';
      return;
    }
    var info = await api().pdf_inspect(state.pdfMergeFiles);
    wrap.innerHTML = "";
    info.forEach(function (item, idx) {
      var row = document.createElement("div");
      row.className = "list-row";
      row.innerHTML =
        '<div><div class="lr-title">' + (idx + 1) + ". " + escapeHtml(item.name) + '</div><div class="lr-sub">' +
        (item.ok ? item.pages + " pages · " + item.size_kb + " KB" : escapeHtml(item.error)) + "</div></div>";
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn btn-light btn-sm";
      rm.textContent = "Remove";
      rm.addEventListener("click", function () {
        state.pdfMergeFiles.splice(idx, 1);
        renderPdfMergeList();
      });
      row.appendChild(rm);
      wrap.appendChild(row);
    });
  }

  // --- Tool 5: Study Focus Timer ---
  function renderTimerClock() {
    var m = Math.floor(state.timerSecondsLeft / 60);
    var s = state.timerSecondsLeft % 60;
    el("timer-clock").textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function stopTimer() {
    if (state.timerHandle) {
      clearInterval(state.timerHandle);
      state.timerHandle = null;
    }
    el("timer-start-btn").textContent = "Start Timer";
  }

  // --- Tool 6: CSV / JSON Table ---
  function renderTablePreview(columns, rows, total) {
    var card = el("cj-table-card");
    if (!columns || !columns.length || !rows || !rows.length) {
      card.style.display = "none";
      return;
    }
    card.style.display = "flex";
    el("cj-row-count").textContent = "Showing " + rows.length + " of " + total + " rows";
    var html = '<table class="data-table"><thead><tr>' + columns.map(function (c) { return "<th>" + escapeHtml(c) + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (r) {
      html += "<tr>" + columns.map(function (c) { return "<td>" + escapeHtml(r[c] == null ? "" : r[c]) + "</td>"; }).join("") + "</tr>";
    });
    html += "</tbody></table>";
    el("cj-table-wrap").innerHTML = html;
  }

  // --- Ctrl+K Command Palette ---
  function openCmd() {
    el("cmd-modal").classList.add("open");
    el("cmd-input").value = "";
    renderCmdResults("");
    el("cmd-input").focus();
  }

  function closeCmd() {
    el("cmd-modal").classList.remove("open");
  }

  function renderCmdResults(query) {
    var q = query.trim().toLowerCase();
    var matches = visibleTools().filter(function (t) {
      return matchesToolQuery(t, q);
    }).slice(0, 12);
    state.cmdMatches = matches;
    state.cmdSelectedIdx = 0;
    var wrap = el("cmd-results");
    wrap.innerHTML = "";
    if (!matches.length) {
      wrap.innerHTML = '<div class="empty-state" style="color:#9898a2;">No matching tools. Check Settings → Hidden if tucked away.</div>';
      return;
    }
    matches.forEach(function (t, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cmd-item" + (idx === 0 ? " selected" : "");
      btn.setAttribute("data-cmd-idx", String(idx));
      btn.innerHTML =
        '<span><strong>' + escapeHtml(t.name) + '</strong> <span style="color:#9898a2;font-size:12px;">· ' + escapeHtml(t.category) + "</span></span>" +
        '<span class="kbd">' + (t.status === "ready" ? "Ready" : "Wave " + t.wave) + "</span>";
      btn.addEventListener("click", function () {
        closeCmd();
        openTool(t.id);
      });
      wrap.appendChild(btn);
    });
  }

  function moveCmdSelection(delta) {
    if (!state.cmdMatches.length) return;
    state.cmdSelectedIdx = (state.cmdSelectedIdx + delta + state.cmdMatches.length) % state.cmdMatches.length;
    var items = el("cmd-results").querySelectorAll(".cmd-item");
    for (var i = 0; i < items.length; i++) {
      var active = i === state.cmdSelectedIdx;
      items[i].classList.toggle("selected", active);
      if (active) items[i].scrollIntoView({ block: "nearest" });
    }
  }

  // --- Wire Events ---
  function bindEvents() {
    document.querySelectorAll(".nav-btn[data-view]").forEach(function (b) {
      b.addEventListener("click", function () { showView(b.getAttribute("data-view")); });
    });
    document.querySelectorAll("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () { showView(b.getAttribute("data-go")); });
    });

    el("open-about-btn").addEventListener("click", function () {
      showView("settings");
      setSettingsTab("about");
    });

    el("open-cmd-btn").addEventListener("click", openCmd);
    if (el("home-quick-launch")) el("home-quick-launch").addEventListener("click", openCmd);
    el("cmd-modal").addEventListener("click", function (ev) {
      if (ev.target === el("cmd-modal")) closeCmd();
    });
    el("cmd-input").addEventListener("input", function () { renderCmdResults(this.value); });
    el("cmd-input").addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        moveCmdSelection(1);
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        moveCmdSelection(-1);
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        var picked = state.cmdMatches[state.cmdSelectedIdx];
        if (picked) {
          closeCmd();
          openTool(picked.id);
        }
      }
    });

    document.addEventListener("keydown", function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        openCmd();
      } else if (ev.key === "Escape") {
        closeCmd();
      }
    });

    var toolsFilter = el("tools-filter-input");
    if (toolsFilter) {
      toolsFilter.addEventListener("input", function () {
        renderTools();
      });
    }
    document.querySelectorAll("[data-tools-mode]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.toolsMode = b.getAttribute("data-tools-mode");
        document.querySelectorAll("[data-tools-mode]").forEach(function (x) { x.classList.toggle("active", x === b); });
        moveSegGlider(b.closest(".seg-tabs"));
        var container = el("tools-container");
        flipUpdate(container, ".flash-card", function () {
          renderTools();
        });
      });
    });

    /* Pattern 05: Grid Track Transition — smooth compact sidebar rail toggle */
    function toggleRail() {
      var shell = document.querySelector(".app-shell");
      if (!shell) return;
      shell.classList.toggle("rail-collapsed");
      requestAnimationFrame(positionNavGlider);
    }
    var railBtn = el("rail-toggle-btn");
    if (railBtn) railBtn.addEventListener("click", toggleRail);
    var brandMark = el("sidebar-collapse-btn");
    if (brandMark) brandMark.addEventListener("click", toggleRail);

    function setSettingsTab(tab) {
      document.querySelectorAll("[data-settings-tab]").forEach(function (x) {
        x.classList.toggle("active", x.getAttribute("data-settings-tab") === tab);
      });
      var tabBtn = document.querySelector('[data-settings-tab="' + tab + '"]');
      if (tabBtn) moveSegGlider(tabBtn.closest(".seg-tabs"));
      var appCard = el("settings-appearance-card");
      var gen = el("settings-general");
      var hid = el("settings-hidden");
      var abt = el("settings-about");
      if (appCard) appCard.style.display = tab === "general" ? "flex" : "none";
      gen.style.display = tab === "general" ? "flex" : "none";
      hid.style.display = tab === "hidden" ? "flex" : "none";
      abt.style.display = tab === "about" ? "flex" : "none";
      if (tab === "hidden") renderHiddenTools();
      replayPanelAnim(tab === "general" ? gen : tab === "hidden" ? hid : abt);
    }
    el("restore-all-hidden-btn").addEventListener("click", async function () {
      var res = await api().restore_all_hidden();
      state.hiddenTools = res.hidden_tools || [];
      renderAll();
      toast("Restored all hidden tools!");
    });
    document.querySelectorAll("[data-settings-tab]").forEach(function (b) {
      b.addEventListener("click", function () { setSettingsTab(b.getAttribute("data-settings-tab")); });
    });

    document.querySelectorAll("[data-theme-pick]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var picked = b.getAttribute("data-theme-pick");
        applyTheme(picked);
        moveSegGlider(b.closest(".seg-tabs"));
        state.settings.theme = picked;
        if (api()) await api().update_setting("theme", picked);
        toast(
          picked === "frost"
            ? "Switched to Frost Teal theme"
            : picked === "sage"
            ? "Switched to Sage Forest theme"
            : "Switched to Obsidian Amber theme"
        );
      });
    });
    el("change-output-btn").addEventListener("click", async function () {
      var res = await api().choose_output_dir();
      if (res.ok) {
        state.settings.output_dir = res.output_dir;
        renderSettings();
        toast("Output folder updated.");
      }
    });
    el("toggle-undo").addEventListener("click", async function () {
      var next = !(state.settings.keep_undo_log !== false);
      await api().update_setting("keep_undo_log", next);
      state.settings.keep_undo_log = next;
      renderSettings();
    });
    if (el("toggle-recents")) {
      el("toggle-recents").addEventListener("click", async function () {
        var next = !(state.settings.track_recent_tools !== false);
        await api().update_setting("track_recent_tools", next);
        state.settings.track_recent_tools = next;
        renderAll();
        toast(next ? "Recently Used tracking enabled." : "Recently Used tracking paused.");
      });
    }
    if (el("reset-settings-btn")) {
      el("reset-settings-btn").addEventListener("click", async function () {
        var res = await api().reset_settings();
        if (res && res.settings) {
          state.settings = res.settings;
          renderAll();
          toast("Settings reset to defaults (history & favorites kept).", "success");
        }
      });
    }
    el("toggle-offline").addEventListener("click", function () {
      toast("NeatKit is always 100% offline.");
    });
    el("open-output-btn").addEventListener("click", function () { api().open_folder(""); });
    el("clear-history-btn").addEventListener("click", async function () {
      await api().clear_history();
      refreshBootstrap();
      toast("History cleared.");
    });

    // Bulk Renamer
    el("rn-add-files").addEventListener("click", async function () {
      var files = await api().pick_files();
      if (files && files.length) {
        state.rnFiles = files;
        updateRenamerPreview();
        if (window.NeatKitPreview) window.NeatKitPreview.showForTool("bulk_renamer", files);
      }
    });
    el("rn-add-folder").addEventListener("click", async function () {
      var folder = await api().pick_folder();
      if (folder) {
        state.rnFiles = await api().list_folder_files(folder);
        updateRenamerPreview();
        if (window.NeatKitPreview) window.NeatKitPreview.showForTool("bulk_renamer", state.rnFiles.length ? state.rnFiles : [folder]);
      }
    });
    el("rn-clear").addEventListener("click", function () {
      state.rnFiles = [];
      updateRenamerPreview();
      if (window.NeatKitPreview) window.NeatKitPreview.clearForTool("bulk_renamer");
    });
    ["rn-prefix", "rn-suffix", "rn-find", "rn-replace", "rn-start", "rn-padding", "rn-numbering", "rn-lower", "rn-hyphens"].forEach(function (id) {
      var node = el(id);
      if (!node) return;
      node.addEventListener("input", updateRenamerPreview);
      node.addEventListener("change", updateRenamerPreview);
    });
    if (el("rn-refresh-btn")) {
      el("rn-refresh-btn").addEventListener("click", updateRenamerPreview);
    }
    if (el("rn-reset-rules-btn")) {
      el("rn-reset-rules-btn").addEventListener("click", function () {
        el("rn-prefix").value = "";
        el("rn-suffix").value = "";
        el("rn-find").value = "";
        el("rn-replace").value = "";
        el("rn-start").value = "1";
        if (el("rn-padding")) el("rn-padding").value = "2";
        el("rn-numbering").checked = true;
        el("rn-lower").checked = false;
        el("rn-hyphens").checked = false;
        updateRenamerPreview();
        toast("Rename options reset", "success");
      });
    }
    if (el("rn-paste-btn")) {
      el("rn-paste-btn").addEventListener("click", function () {
        var z = el("rn-drop-zone");
        if (z) z.focus();
        toast("Press Ctrl+V to paste files or click Browse Files.");
      });
    }
    var rnZone = el("rn-drop-zone");
    if (rnZone) {
      ["dragenter", "dragover"].forEach(function (evt) {
        rnZone.addEventListener(evt, function (ev) {
          ev.preventDefault();
          rnZone.classList.add("is-dragover");
        });
      });
      ["dragleave", "drop"].forEach(function (evt) {
        rnZone.addEventListener(evt, function (ev) {
          ev.preventDefault();
          rnZone.classList.remove("is-dragover");
        });
      });
    }
    el("rn-preset-notes").addEventListener("click", function () {
      el("rn-prefix").value = "notes_";
      el("rn-suffix").value = "";
      el("rn-numbering").checked = true;
      el("rn-lower").checked = false;
      el("rn-hyphens").checked = false;
      updateRenamerPreview();
    });
    el("rn-preset-clean").addEventListener("click", function () {
      el("rn-prefix").value = "";
      el("rn-suffix").value = "";
      el("rn-numbering").checked = false;
      el("rn-lower").checked = true;
      el("rn-hyphens").checked = true;
      updateRenamerPreview();
    });
    el("rn-apply-btn").addEventListener("click", async function () {
      if (!state.rnFiles.length) return toast("Add files first.");
      var res = await api().renamer_execute(state.rnFiles, getRenameRules());
      toast(res.message);
      if (res.ok && res.new_paths) state.rnFiles = res.new_paths;
      await refreshBootstrap();
      updateRenamerPreview();
    });
    el("rn-undo-btn").addEventListener("click", async function () {
      var res = await api().renamer_undo("");
      toast(res.message);
      await refreshBootstrap();
      updateRenamerPreview();
    });

    // Image Compressor
    el("img-add-btn").addEventListener("click", async function () {
      var files = await api().pick_files(["Images (*.png;*.jpg;*.jpeg;*.webp)"]);
      if (files && files.length) {
        state.imgFiles = files;
        renderImgSelected();
        if (window.NeatKitPreview) window.NeatKitPreview.showForTool("image_compressor", files);
      }
    });
    el("img-clear-btn").addEventListener("click", function () {
      state.imgFiles = [];
      renderImgSelected();
      if (window.NeatKitPreview) window.NeatKitPreview.clearForTool("image_compressor");
      el("img-results").innerHTML = '<div class="empty-state">Pick images and click Compress Images.</div>';
    });
    document.querySelectorAll("[data-kb]").forEach(function (b) {
      b.addEventListener("click", function () { el("img-target-kb").value = b.getAttribute("data-kb"); });
    });
    el("img-open-out").addEventListener("click", function () { api().open_folder(""); });
    el("img-run-btn").addEventListener("click", async function () {
      if (!state.imgFiles.length) return toast("Pick at least 1 image.");
      toast("Compressing locally...");
      var res = await api().compress_images(state.imgFiles, {
        target_kb: el("img-target-kb").value || null,
        format: el("img-format").value,
        max_width: el("img-max-width").value || 0,
      });
      var wrap = el("img-results");
      wrap.innerHTML = "";
      (res.results || []).forEach(function (r) {
        var row = document.createElement("div");
        row.className = "list-row";
        if (r.ok) {
          row.innerHTML =
            '<div><div class="lr-title">' + escapeHtml(r.out_name) + '</div><div class="lr-sub">' + r.before_kb + " KB → " + r.after_kb + ' KB</div></div>' +
            '<span class="status-pill sp-green">Saved</span>';
        } else {
          row.innerHTML = '<div><div class="lr-title">' + escapeHtml(r.name) + '</div><div class="lr-sub">' + escapeHtml(r.error) + '</div></div><span class="status-pill sp-rose">Error</span>';
        }
        wrap.appendChild(row);
      });
      toast(res.ok ? "Compressed " + res.count + " image(s)!" : "Compression failed.");
      refreshBootstrap();
    });

    // PDF Merge & Split
    document.querySelectorAll("[data-pdf-mode]").forEach(function (b) {
      b.addEventListener("click", function () {
        var mode = b.getAttribute("data-pdf-mode");
        document.querySelectorAll("[data-pdf-mode]").forEach(function (x) { x.classList.toggle("active", x === b); });
        moveSegGlider(b.closest(".seg-tabs"));
        var mPanel = el("pdf-merge-panel");
        var sPanel = el("pdf-split-panel");
        mPanel.style.display = mode === "merge" ? "flex" : "none";
        sPanel.style.display = mode === "split" ? "flex" : "none";
        replayPanelAnim(mode === "merge" ? mPanel : sPanel);
      });
    });
    el("pdf-merge-add").addEventListener("click", async function () {
      var files = await api().pick_files(["PDF files (*.pdf)"]);
      if (files && files.length) {
        state.pdfMergeFiles = state.pdfMergeFiles.concat(files);
        renderPdfMergeList();
      }
    });
    el("pdf-merge-clear").addEventListener("click", function () {
      state.pdfMergeFiles = [];
      renderPdfMergeList();
    });
    el("pdf-merge-run").addEventListener("click", async function () {
      var res = await api().pdf_merge(state.pdfMergeFiles, el("pdf-merge-name").value);
      toast(res.message);
      if (res.ok) refreshBootstrap();
    });
    el("pdf-split-add").addEventListener("click", async function () {
      var files = await api().pick_files(["PDF files (*.pdf)"]);
      if (files && files.length) {
        state.pdfSplitFile = files[0];
        var info = await api().pdf_inspect([files[0]]);
        var item = info[0];
        el("pdf-split-info").textContent = item && item.ok ? item.name + " · " + item.pages + " pages (" + item.size_kb + " KB)" : files[0];
      }
    });
    el("pdf-split-run").addEventListener("click", async function () {
      if (!state.pdfSplitFile) return toast("Pick a PDF first.");
      var res = await api().pdf_split(state.pdfSplitFile, el("pdf-split-range").value, el("pdf-split-name").value);
      toast(res.message);
      if (res.ok) refreshBootstrap();
    });

    // Text Cleaner
    function updateTxStats(text) {
      var words = text.trim() ? text.trim().split(/\s+/).length : 0;
      var lines = text ? text.split(/\r?\n/).length : 0;
      el("tx-stats").textContent = words + " words · " + text.length + " characters · " + lines + " lines";
    }
    el("tx-input").addEventListener("input", function () { updateTxStats(this.value); });
    document.querySelectorAll("[data-tx-action]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var res = await api().clean_text(el("tx-input").value, b.getAttribute("data-tx-action"));
        if (res.ok) {
          el("tx-input").value = res.text;
          updateTxStats(res.text);
        }
      });
    });
    el("tx-copy-btn").addEventListener("click", async function () {
      try {
        await navigator.clipboard.writeText(el("tx-input").value);
        toast("Copied to clipboard!");
      } catch (e) {
        toast("Select text and press Ctrl+C.");
      }
    });
    el("tx-clear-btn").addEventListener("click", function () {
      el("tx-input").value = "";
      updateTxStats("");
    });

    // Focus Timer handled by js/focus_workspace.js

    // CSV / JSON Tool
    el("cj-csv-to-json").addEventListener("click", async function () {
      var res = await api().csv_to_json(el("cj-input").value);
      if (!res.ok) return toast(res.message);
      el("cj-output").value = res.output;
      renderTablePreview(res.columns, res.rows, res.total_rows);
    });
    el("cj-json-to-csv").addEventListener("click", async function () {
      var res = await api().json_to_csv(el("cj-input").value);
      if (!res.ok) return toast(res.message);
      el("cj-output").value = res.output;
      renderTablePreview(res.columns, res.rows, res.total_rows);
    });
    el("cj-prettify").addEventListener("click", async function () {
      var res = await api().prettify_json(el("cj-input").value);
      if (!res.ok) return toast(res.message);
      el("cj-output").value = res.output;
      el("cj-table-card").style.display = "none";
    });
    el("cj-copy").addEventListener("click", async function () {
      try {
        await navigator.clipboard.writeText(el("cj-output").value);
        toast("Output copied!");
      } catch (e) {
        toast("Select output and press Ctrl+C.");
      }
    });
    el("cj-clear").addEventListener("click", function () {
      el("cj-input").value = "";
      el("cj-output").value = "";
      el("cj-table-card").style.display = "none";
    });
  }

  function upgradeBackButtons() {
    document.querySelectorAll('section.view .canvas-head').forEach(function (head) {
      var backBtn = head.querySelector('button[data-go="dashboard"]');
      if (!backBtn || backBtn.classList.contains("btn-back-arrow")) return;
      var txt = (backBtn.textContent || "").trim();
      if (txt.indexOf("Dashboard") === -1) return; // keep "+ Add Pins" etc. untouched

      var titleBlock = head.querySelector(":scope > div:first-child");
      if (!titleBlock) return;

      // Turn into compact arrow-only button
      backBtn.textContent = "←";
      backBtn.classList.remove("btn-sm");
      backBtn.classList.add("btn-back-arrow");
      backBtn.setAttribute("title", "Back to Dashboard");
      backBtn.setAttribute("aria-label", "Back to Dashboard");

      var leftWrap = document.createElement("div");
      leftWrap.className = "tool-head-left";
      head.insertBefore(leftWrap, titleBlock);
      leftWrap.appendChild(backBtn);
      leftWrap.appendChild(titleBlock);
    });
  }

  upgradeBackButtons();
  bindEvents();
  initNavGlider();
  initSegGliders();
  window.addEventListener("resize", function () {
    positionNavGlider();
    document.querySelectorAll(".seg-tabs").forEach(moveSegGlider);
  });
  renderTimerClock();
  renderTodayCard();
  setInterval(renderTodayCard, 30000);

  // Bind Interactive KPI Shortcut Cards (click + Enter/Space)
  function bindKpiCard(id, handler) {
    var card = el(id);
    if (!card) return;
    card.addEventListener("click", handler);
    card.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        handler();
      }
    });
  }
  bindKpiCard("kpi-card-ready", function () {
    state.toolsMode = "category";
    var fi = el("tools-filter-input");
    if (fi) fi.value = "";
    document.querySelectorAll("[data-tools-mode]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-tools-mode") === "category");
    });
    showView("dashboard");
  });
  bindKpiCard("kpi-card-files", function () {
    state.historyFilter = "files";
    showView("history");
  });
  bindKpiCard("kpi-card-focus", function () {
    showView("analytics");
  });
  bindKpiCard("kpi-card-privacy", function () {
    showView("privacy");
  });

  // History filter tabs
  document.querySelectorAll("[data-history-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.historyFilter = btn.getAttribute("data-history-filter") || "all";
      renderHistory();
      moveSegGlider(btn.closest(".seg-tabs"));
    });
  });

  // Analytics & Privacy quick buttons
  if (el("analytics-open-timer")) {
    el("analytics-open-timer").addEventListener("click", function () { openTool("focus_timer"); });
  }
  if (el("privacy-open-settings")) {
    el("privacy-open-settings").addEventListener("click", function () { showView("settings"); });
  }
  if (el("privacy-open-folder")) {
    el("privacy-open-folder").addEventListener("click", function () { if (api()) api().open_folder(state.settings.output_dir || ""); });
  }
  if (el("privacy-clear-history")) {
    el("privacy-clear-history").addEventListener("click", async function () {
      if (!confirm("Clear your local history log? Your actual files will not be deleted.")) return;
      if (api()) await api().clear_history();
      await refreshBootstrap();
      renderPrivacy();
      toast("Local history cleared", "success");
    });
  }

  if (el("uninstall-neatkit-btn")) {
    el("uninstall-neatkit-btn").addEventListener("click", async function () {
      var ok = confirm(
        "Are you sure you want to uninstall NeatKit?\n\nThis will close NeatKit, delete its application folder, and clear saved settings/history in %APPDATA%\\NeatKit.\n\n(Your personal documents and processed output files will NOT be deleted.)"
      );
      if (!ok) return;
      if (!api() || typeof api().uninstall_neatkit !== "function") {
        toast("To uninstall, close NeatKit and delete its folder.");
        return;
      }
      var res = await api().uninstall_neatkit(true);
      if (res && !res.ok) toast(res.message || "Could not uninstall automatically.", "error");
    });
  }

  // Launch Behaviour & Live Native Window Mode Controls
  document.querySelectorAll("[data-launch-mode]").forEach(function (btn) {
    btn.addEventListener("click", async function () {
      var lm = btn.getAttribute("data-launch-mode");
      state.settings.launch_mode = lm;
      document.querySelectorAll("[data-launch-mode]").forEach(function (x) { x.classList.toggle("active", x === btn); });
      moveSegGlider(btn.closest(".seg-tabs"));
      if (api()) await api().update_setting("launch_mode", lm);
      toast("Launch behaviour updated", "success");
    });
  });

  document.querySelectorAll("[data-win-mode]").forEach(function (btn) {
    btn.addEventListener("click", async function () {
      var mode = btn.getAttribute("data-win-mode");
      if (api() && typeof api().set_window_mode === "function") {
        var res = await api().set_window_mode(mode);
        if (res && res.ok) toast("Window mode: " + mode, "success");
      }
    });
  });

  // Global F11 (toggle fullscreen) and Escape (exit fullscreen when no modal is open)
  document.addEventListener("keydown", async function (ev) {
    if (ev.key === "F11") {
      ev.preventDefault();
      if (api() && typeof api().toggle_fullscreen === "function") {
        await api().toggle_fullscreen();
      }
    } else if (ev.key === "Escape") {
      var cmdOpen = el("cmd-modal") && el("cmd-modal").classList.contains("open");
      var tsOpen = el("ts-studio-modal") && el("ts-studio-modal").classList.contains("open");
      var fwOpen = el("fw-overlay") && el("fw-overlay").style.display === "flex";
      if (!cmdOpen && !tsOpen && !fwOpen && api() && typeof api().get_window_mode === "function") {
        var info = await api().get_window_mode();
        if (info && info.mode === "fullscreen") {
          await api().set_window_mode("maximized");
        }
      }
    }
  });

  window.addEventListener("pywebviewready", function () {
    refreshBootstrap();
    setTimeout(positionNavGlider, 40);
  });
})();
