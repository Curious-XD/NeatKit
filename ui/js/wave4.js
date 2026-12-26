/* NeatKit Wave 4 UI handlers (completes all 35 / 35 tools) */
(function () {
  "use strict";

  function el(id) { return document.getElementById(id); }
  function api() { return window.pywebview && window.pywebview.api ? window.pywebview.api : null; }
  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function toast(msg, type) {
    if (window.NeatKitUI && window.NeatKitUI.toast) {
      window.NeatKitUI.toast(msg, type);
    }
  }

  // --- 1. Folder Size Visualizer ---
  el("ds-pick-btn").addEventListener("click", async function () {
    var folder = await api().pick_folder();
    if (!folder) return;
    el("ds-label").textContent = folder;
    var res = await api().analyze_folder_size(folder);
    if (!res.ok) return toast(res.message);
    el("ds-total").textContent = res.total_mb + " MB total";
    var wrap = el("ds-list");
    if (!res.items.length) {
      wrap.innerHTML = '<div class="empty-state">Folder is empty.</div>';
      return;
    }
    wrap.innerHTML = res.items.map(function (it) {
      var barW = Math.max(2, it.pct);
      return (
        '<div class="list-row" style="flex-direction:column;align-items:stretch;gap:5px;">' +
        '<div class="wc-head"><span>' + (it.kind === "folder" ? "📁 " : "📄 ") + escapeHtml(it.name) + '</span><span class="mono">' + it.size_mb + " MB (" + it.pct + "%)</span></div>" +
        '<div style="height:6px;background:#ecece8;border-radius:999px;overflow:hidden;"><div style="height:100%;width:' + barW + '%;background:linear-gradient(90deg,#facc15,#ff8a24);border-radius:999px;"></div></div>' +
        "</div>"
      );
    }).join("");
  });

  // --- 2. Palette Extractor ---
  el("cp-pick-btn").addEventListener("click", async function () {
    var files = await api().pick_files(["Images (*.png;*.jpg;*.jpeg;*.webp)"]);
    if (!files || !files.length) return;
    el("cp-label").textContent = files[0].split(/[\\/]/).pop();
    var res = await api().extract_palette(files[0], parseInt(el("cp-count").value || "6", 10));
    if (!res.ok) return toast(res.message);
    var wrap = el("cp-swatches");
    wrap.innerHTML = "";
    res.colors.forEach(function (c) {
      var card = document.createElement("div");
      card.className = "tool-tile";
      card.style.flexDirection = "column";
      card.innerHTML =
        '<div style="width:100%;height:56px;border-radius:8px;background:' + c.hex + ';border:1px solid rgba(0,0,0,0.08);"></div>' +
        '<div class="wc-head" style="width:100%;"><strong class="mono">' + c.hex + '</strong><span class="lr-sub">' + c.pct + "%</span></div>" +
        '<div class="lr-sub mono">' + c.rgb + "</div>";
      card.addEventListener("click", async function () {
        try { await navigator.clipboard.writeText(c.hex); toast("Copied " + c.hex); } catch (e) { toast(c.hex); }
      });
      wrap.appendChild(card);
    });
  });

  // --- 3. Markdown to PDF Notes ---
  el("md-export-btn").addEventListener("click", async function () {
    var res = await api().export_md_notes(el("md-input").value, el("md-name").value);
    toast(res.message);
    if (res.ok) api().open_folder("");
  });

  // --- 4. Batch Text File Replace ---
  var brFiles = [];
  async function updateBrPreview() {
    var findText = el("br-find").value;
    var wrap = el("br-list");
    if (!brFiles.length) {
      el("br-summary").textContent = "No files selected";
      wrap.innerHTML = '<div class="empty-state">Pick text files and enter text to find.</div>';
      return;
    }
    if (!findText) {
      el("br-summary").textContent = brFiles.length + " file(s) selected";
      wrap.innerHTML = brFiles.map(function (p) { return '<div class="list-row"><span class="mono">' + escapeHtml(p.split(/[\\/]/).pop()) + "</span></div>"; }).join("");
      return;
    }
    var res = await api().preview_batch_replace(brFiles, findText, el("br-replace").value);
    if (!res.ok) return;
    el("br-summary").textContent = res.total_hits + " match(es) across " + brFiles.length + " file(s)";
    wrap.innerHTML = res.items.map(function (it) {
      return '<div class="list-row"><span class="mono">' + escapeHtml(it.name) + '</span><span class="status-pill ' + (it.hits > 0 ? "sp-amber" : "sp-muted") + '">' + it.hits + " match(es)</span></div>";
    }).join("");
  }
  el("br-pick-btn").addEventListener("click", async function () {
    var files = await api().pick_files(["Text files (*.txt;*.md;*.csv;*.json;*.py;*.html;*.css;*.js)", "All files (*.*)"]);
    if (files && files.length) { brFiles = files; updateBrPreview(); }
  });
  el("br-find").addEventListener("input", updateBrPreview);
  el("br-replace").addEventListener("input", updateBrPreview);
  el("br-run-btn").addEventListener("click", async function () {
    if (!brFiles.length) return toast("Pick text files first.");
    var res = await api().execute_batch_replace(brFiles, el("br-find").value, el("br-replace").value);
    toast(res.message);
    updateBrPreview();
  });

  // --- 5. Offline Password Generator ---
  function generatePassword() {
    var len = Math.max(8, Math.min(64, parseInt(el("pw-len").value || "18", 10)));
    var chars = "abcdefghijklmnopqrstuvwxyz";
    if (el("pw-upper").checked) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (el("pw-nums").checked) chars += "0123456789";
    if (el("pw-syms").checked) chars += "!@#$%^&*-_+=?";
    var arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    var out = "";
    for (var i = 0; i < len; i++) out += chars[arr[i] % chars.length];
    el("pw-output").value = out;
    var score = (len >= 16 ? 2 : len >= 12 ? 1 : 0) + (el("pw-upper").checked ? 1 : 0) + (el("pw-nums").checked ? 1 : 0) + (el("pw-syms").checked ? 1 : 0);
    el("pw-strength").textContent = score >= 4 ? "Very Strong" : score >= 3 ? "Strong" : "Moderate";
  }
  el("pw-gen-btn").addEventListener("click", generatePassword);
  ["pw-len", "pw-upper", "pw-nums", "pw-syms"].forEach(function (id) { el(id).addEventListener("change", generatePassword); });
  el("pw-copy-btn").addEventListener("click", async function () {
    try { await navigator.clipboard.writeText(el("pw-output").value); toast("Password copied!"); } catch (e) { toast("Copy failed."); }
  });
  generatePassword();

  // --- 6. Timestamp & Cron Helper ---
  function updateTimestamp() {
    var raw = parseInt(el("cr-ts").value, 10);
    if (isNaN(raw)) { el("cr-date-out").textContent = "Enter a valid Unix timestamp."; return; }
    var ms = raw > 9999999999 ? raw : raw * 1000;
    var d = new Date(ms);
    el("cr-date-out").textContent = "Local: " + d.toLocaleString() + "  |  UTC: " + d.toUTCString();
  }
  function explainCron() {
    var parts = el("cr-expr").value.trim().split(/\s+/);
    if (parts.length !== 5) { el("cr-explain").textContent = "Use 5 fields: min hour dom month dow"; return; }
    var min = parts[0], hr = parts[1], dom = parts[2], mon = parts[3], dow = parts[4];
    var time = min.startsWith("*/") ? "Every " + min.slice(2) + " min"
      : (hr === "*" && min === "*") ? "Every minute"
      : (hr === "*") ? "Every hour at :" + min.padStart(2, "0")
      : "At " + hr.padStart(2, "0") + ":" + min.padStart(2, "0");
    var when = dow !== "*" ? "on day-of-week (" + dow + ")" : dom !== "*" ? "on day " + dom : "every day";
    if (mon !== "*") when += " in month " + mon;
    el("cr-explain").textContent = time + ", " + when;
  }
  el("cr-now-btn").addEventListener("click", function () {
    el("cr-ts").value = String(Math.floor(Date.now() / 1000));
    updateTimestamp();
  });
  el("cr-ts").addEventListener("input", updateTimestamp);
  el("cr-expr").addEventListener("input", explainCron);
  el("cr-ts").value = String(Math.floor(Date.now() / 1000));
  updateTimestamp();
  explainCron();
})();
