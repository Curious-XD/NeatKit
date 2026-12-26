/* Tool #36: Smart Desktop Organizer + Zone Wallpaper Maker */
(function () {
  "use strict";

  function el(id) { return document.getElementById(id); }
  function api() { return window.pywebview && window.pywebview.api ? window.pywebview.api : null; }
  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function toast(msg, type) {
    if (window.NeatKitUI && window.NeatKitUI.toast) window.NeatKitUI.toast(msg, type);
  }

  var doItems = [];
  var doChoices = {}; // path -> "move" | "keep"
  var wpFile = "";

  function updateMoveCount() {
    var count = 0;
    Object.keys(doChoices).forEach(function (p) { if (doChoices[p] === "move") count++; });
    el("do-run-btn").textContent = "Move Selected (" + count + ") →";
  }

  function renderDoList() {
    var wrap = el("do-items-list");
    if (!doItems.length) {
      el("do-bulk-bar").style.display = "none";
      wrap.innerHTML = '<div class="empty-state">Your Desktop is already clean!</div>';
      return;
    }
    el("do-bulk-bar").style.display = "flex";
    wrap.innerHTML = "";

    doItems.forEach(function (item) {
      var r = document.createElement("div");
      r.className = "list-row";

      var info = document.createElement("div");
      info.style.flex = "1";
      info.style.minWidth = "0";
      var icon = item.kind === "folder" ? "📁 " : item.bucket === "Apps & Shortcuts" ? "↗ " : "📄 ";
      var pillTone = item.bucket === "Apps & Shortcuts" ? "sp-blue" : item.bucket === "PDFs" ? "sp-rose" : item.bucket === "Documents & Office" ? "sp-amber" : item.bucket === "Images & Screenshots" ? "sp-green" : "sp-muted";
      info.innerHTML =
        '<div class="lr-title">' + icon + escapeHtml(item.name) +
        ' <span class="status-pill ' + pillTone + '" style="font-size:10px;padding:1px 7px;">' + escapeHtml(item.bucket) + "</span></div>" +
        '<div class="lr-sub">' + (item.kind === "folder" ? "Folder" : item.size_kb + " KB") + "</div>";
      r.appendChild(info);

      var toggle = document.createElement("div");
      toggle.className = "seg-tabs";
      var keepBtn = document.createElement("button");
      keepBtn.type = "button";
      keepBtn.className = "seg-tab" + (doChoices[item.path] === "keep" ? " active" : "");
      keepBtn.textContent = "Keep";

      var moveBtn = document.createElement("button");
      moveBtn.type = "button";
      moveBtn.className = "seg-tab" + (doChoices[item.path] === "move" ? " active" : "");
      moveBtn.textContent = "Move";

      keepBtn.addEventListener("click", function () {
        doChoices[item.path] = "keep";
        keepBtn.classList.add("active");
        moveBtn.classList.remove("active");
        updateMoveCount();
      });
      moveBtn.addEventListener("click", function () {
        doChoices[item.path] = "move";
        moveBtn.classList.add("active");
        keepBtn.classList.remove("active");
        updateMoveCount();
      });

      toggle.appendChild(keepBtn);
      toggle.appendChild(moveBtn);
      r.appendChild(toggle);
      wrap.appendChild(r);
    });
    updateMoveCount();
  }

  async function scanDesk() {
    var inc = el("do-include-folders").checked;
    var res = await api().scan_desktop(inc);
    if (!res.ok) return toast(res.message, "error");
    doItems = res.items || [];
    doChoices = {};
    doItems.forEach(function (it) { doChoices[it.path] = it.default_action; });
    el("do-path-label").textContent = res.desktop_path;
    el("do-summary").textContent = res.total + " item(s) found";
    renderDoList();
  }

  // Mode toggle
  document.querySelectorAll("[data-do-mode]").forEach(function (b) {
    b.addEventListener("click", function () {
      var mode = b.getAttribute("data-do-mode");
      document.querySelectorAll("[data-do-mode]").forEach(function (x) { x.classList.toggle("active", x === b); });
      el("do-clean-panel").style.display = mode === "clean" ? "flex" : "none";
      el("do-wallpaper-panel").style.display = mode === "wallpaper" ? "flex" : "none";
    });
  });

  el("do-scan-btn").addEventListener("click", scanDesk);
  el("do-include-folders").addEventListener("change", scanDesk);

  el("do-keep-shortcuts-btn").addEventListener("click", function () {
    doItems.forEach(function (it) { doChoices[it.path] = it.bucket === "Apps & Shortcuts" ? "keep" : "move"; });
    renderDoList();
  });
  el("do-move-all-btn").addEventListener("click", function () {
    doItems.forEach(function (it) { doChoices[it.path] = "move"; });
    renderDoList();
  });
  el("do-keep-all-btn").addEventListener("click", function () {
    doItems.forEach(function (it) { doChoices[it.path] = "keep"; });
    renderDoList();
  });

  el("do-run-btn").addEventListener("click", async function () {
    var selected = Object.keys(doChoices).filter(function (p) { return doChoices[p] === "move"; });
    if (!selected.length) return toast("No items marked Move.", "error");
    var res = await api().execute_desktop_organize(selected, el("do-dest-select").value);
    toast(res.message, res.ok ? "success" : "error");
    if (res.ok) scanDesk();
  });

  el("do-undo-btn").addEventListener("click", async function () {
    var res = await api().renamer_undo("");
    toast(res.message, res.ok ? "success" : "error");
    if (res.ok && doItems.length >= 0) scanDesk();
  });

  // Zone Wallpaper Maker
  el("do-wp-pick-btn").addEventListener("click", async function () {
    var files = await api().pick_files(["Images (*.png;*.jpg;*.jpeg;*.webp)"]);
    if (files && files.length) {
      wpFile = files[0];
      el("do-wp-label").textContent = wpFile;
    }
  });
  el("do-wp-run-btn").addEventListener("click", async function () {
    if (!wpFile) return toast("Pick a wallpaper image first.", "error");
    var labels = [
      el("do-z1").value.trim() || "Apps & Shortcuts",
      el("do-z2").value.trim() || "Study & Work",
      el("do-z3").value.trim() || "PDFs & Docs",
      el("do-z4").value.trim() || "Temp / Drop",
    ];
    var res = await api().create_zone_wallpaper(wpFile, labels);
    toast(res.message, res.ok ? "success" : "error");
  });
  el("do-wp-open-btn").addEventListener("click", function () { api().open_folder(""); });
})();
