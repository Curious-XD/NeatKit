/* NeatKit Wave 3 UI handlers (modular extension kept separate from app.js & wave2.js) */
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

  // --- 1. File Hash Verifier ---
  var hvFile = "";
  async function runHash() {
    if (!hvFile) return;
    var res = await api().compute_hashes(hvFile, el("hv-expected").value);
    if (!res.ok) return toast(res.message);
    var status = "";
    if (res.matched === true) status = '<span class="status-pill sp-green">✓ Hash Matches!</span>';
    else if (res.matched === false) status = '<span class="status-pill sp-rose">✗ Hash Does NOT Match</span>';
    el("hv-result").innerHTML =
      '<div class="wc-head"><strong>' + escapeHtml(res.name) + " (" + res.size_kb + ' KB)</strong>' + status + "</div>" +
      '<div class="list-row"><span class="lr-sub">SHA-256</span><span class="mono" style="font-size:11px;">' + res.sha256 + "</span></div>" +
      '<div class="list-row"><span class="lr-sub">MD5</span><span class="mono" style="font-size:11px;">' + res.md5 + "</span></div>";
  }
  el("hv-pick-btn").addEventListener("click", async function () {
    var files = await api().pick_files();
    if (files && files.length) { hvFile = files[0]; runHash(); }
  });
  el("hv-expected").addEventListener("input", runHash);

  // --- 2. Empty Folder Cleaner ---
  var ecFolders = [];
  el("ec-pick-btn").addEventListener("click", async function () {
    var folder = await api().pick_folder();
    if (!folder) return;
    el("ec-label").textContent = folder;
    var res = await api().scan_empty_folders(folder);
    if (!res.ok) return toast(res.message);
    ecFolders = res.folders || [];
    el("ec-summary").textContent = ecFolders.length + " empty folder(s)";
    var wrap = el("ec-list");
    if (!ecFolders.length) {
      wrap.innerHTML = '<div class="empty-state">No empty subfolders found!</div>';
      return;
    }
    wrap.innerHTML = ecFolders.map(function (p) {
      return '<div class="list-row"><span class="mono" style="font-size:11.5px;">' + escapeHtml(p) + '</span><span class="status-pill sp-amber">Empty</span></div>';
    }).join("");
  });
  el("ec-clean-btn").addEventListener("click", async function () {
    if (!ecFolders.length) return toast("Nothing to remove.");
    var res = await api().remove_empty_folders(ecFolders);
    toast(res.message);
    ecFolders = [];
    el("ec-summary").textContent = "Cleaned";
    el("ec-list").innerHTML = '<div class="empty-state">Empty folders removed!</div>';
  });

  // --- 3. EXIF Stripper ---
  var exFiles = [];
  el("ex-pick-btn").addEventListener("click", async function () {
    var files = await api().pick_files(["Images (*.png;*.jpg;*.jpeg;*.webp)"]);
    if (files && files.length) {
      exFiles = files;
      el("ex-count").textContent = files.length + " image(s) selected";
    }
  });
  el("ex-run-btn").addEventListener("click", async function () {
    if (!exFiles.length) return toast("Pick images first.");
    var res = await api().strip_exif(exFiles);
    var wrap = el("ex-results");
    wrap.innerHTML = (res.results || []).map(function (r) {
      return r.ok
        ? '<div class="list-row"><span>' + escapeHtml(r.out_name) + '</span><span class="status-pill sp-green">Clean Copy</span></div>'
        : '<div class="list-row"><span>' + escapeHtml(r.name) + '</span><span class="status-pill sp-rose">' + escapeHtml(r.error) + "</span></div>";
    }).join("");
    toast("Stripped metadata from " + res.count + " image(s).");
  });
  el("ex-open-btn").addEventListener("click", function () { api().open_folder(""); });

  // --- 4. Aspect Ratio Cropper ---
  var acFile = "";
  el("ac-pick-btn").addEventListener("click", async function () {
    var files = await api().pick_files(["Images (*.png;*.jpg;*.jpeg;*.webp)"]);
    if (files && files.length) { acFile = files[0]; el("ac-file-label").textContent = acFile.split(/[\\/]/).pop(); }
  });
  el("ac-run-btn").addEventListener("click", async function () {
    if (!acFile) return toast("Pick an image first.");
    var res = await api().crop_image_ratio(acFile, el("ac-ratio").value);
    toast(res.message);
  });

  // --- 5. Local PDF Compressor ---
  var pcFile = "";
  el("pc-pick-btn").addEventListener("click", async function () {
    var files = await api().pick_files(["PDF files (*.pdf)"]);
    if (files && files.length) { pcFile = files[0]; el("pc-file-label").textContent = pcFile.split(/[\\/]/).pop(); el("pc-result").textContent = "Ready to compress locally."; }
  });
  el("pc-run-btn").addEventListener("click", async function () {
    if (!pcFile) return toast("Pick a PDF first.");
    var res = await api().compress_pdf(pcFile);
    toast(res.message);
    if (res.ok) el("pc-result").textContent = res.before_kb + " KB → " + res.after_kb + " KB (saved " + res.saved_pct + "%)";
  });

  // --- 6. PDF Protect / Unlock ---
  var plFile = "";
  el("pl-pick-btn").addEventListener("click", async function () {
    var files = await api().pick_files(["PDF files (*.pdf)"]);
    if (files && files.length) { plFile = files[0]; el("pl-file-label").textContent = plFile.split(/[\\/]/).pop(); }
  });
  el("pl-protect-btn").addEventListener("click", async function () {
    if (!plFile) return toast("Pick a PDF first.");
    var res = await api().protect_pdf(plFile, el("pl-pass").value);
    toast(res.message);
  });
  el("pl-unlock-btn").addEventListener("click", async function () {
    if (!plFile) return toast("Pick a PDF first.");
    var res = await api().unlock_pdf(plFile, el("pl-pass").value);
    toast(res.message);
  });

  // --- 7. Diff Checker ---
  el("td-run-btn").addEventListener("click", async function () {
    var res = await api().diff_texts(el("td-left").value, el("td-right").value);
    el("td-summary").textContent = res.same ? "No differences!" : "+" + res.added + " added · -" + res.removed + " removed";
    el("td-output").textContent = res.same ? "Both texts match exactly." : (res.lines || []).join("\n");
  });

  // --- 8. Snippet Vault ---
  async function renderSnippets(list) {
    var wrap = el("sv-list");
    var items = list || (api() ? await api().get_snippets() : []);
    if (!items.length) {
      wrap.innerHTML = '<div class="empty-state">No snippets saved yet.</div>';
      return;
    }
    wrap.innerHTML = "";
    items.forEach(function (sn) {
      var row = document.createElement("div");
      row.className = "list-row";
      row.innerHTML = '<div style="min-width:0;flex:1;"><div class="lr-title">' + escapeHtml(sn.title) + '</div><div class="lr-sub mono">' + escapeHtml(sn.content) + "</div></div>";
      var btns = document.createElement("div");
      btns.className = "btn-row";
      var cp = document.createElement("button");
      cp.type = "button"; cp.className = "btn btn-light btn-sm"; cp.textContent = "Copy";
      cp.addEventListener("click", async function () {
        try { await navigator.clipboard.writeText(sn.content); toast("Snippet copied!"); } catch (e) { toast("Copy failed."); }
      });
      var del = document.createElement("button");
      del.type = "button"; del.className = "btn btn-light btn-sm"; del.textContent = "Delete";
      del.addEventListener("click", async function () {
        var r = await api().delete_snippet(sn.id);
        renderSnippets(r.snippets);
      });
      btns.appendChild(cp); btns.appendChild(del);
      row.appendChild(btns);
      wrap.appendChild(row);
    });
  }
  el("sv-add-btn").addEventListener("click", async function () {
    var content = el("sv-content").value.trim();
    if (!content) return toast("Enter snippet content first.");
    var res = await api().add_snippet(el("sv-title").value, content);
    el("sv-title").value = ""; el("sv-content").value = "";
    renderSnippets(res.snippets);
    toast("Snippet saved!");
  });
  window.addEventListener("pywebviewready", function () { renderSnippets(); });

  // --- 9. Date Countdown ---
  function initDates() {
    var today = new Date();
    var next = new Date(today.getTime() + 14 * 86400000);
    el("dc-start").value = today.toISOString().slice(0, 10);
    el("dc-end").value = next.toISOString().slice(0, 10);
    calcDates();
  }
  function calcDates() {
    var s = new Date(el("dc-start").value);
    var e = new Date(el("dc-end").value);
    if (isNaN(s) || isNaN(e)) return;
    var diff = Math.round((e - s) / 86400000);
    el("dc-result").textContent = Math.abs(diff) + " day" + (Math.abs(diff) === 1 ? "" : "s") + (diff >= 0 ? " remaining" : " ago");
    el("dc-weeks").textContent = (Math.abs(diff) / 7).toFixed(1) + " weeks";
  }
  el("dc-start").addEventListener("change", calcDates);
  el("dc-end").addEventListener("change", calcDates);
  initDates();

  // --- 10. Bill Splitter ---
  function calcBill() {
    var tot = parseFloat(el("bs-total").value) || 0;
    var ppl = Math.max(1, parseInt(el("bs-people").value || "1", 10));
    var tip = parseFloat(el("bs-tip").value) || 0;
    var grand = tot * (1 + tip / 100);
    el("bs-per-person").textContent = (grand / ppl).toFixed(2) + " / person";
    el("bs-grand").textContent = "Grand total: " + grand.toFixed(2);
  }
  ["bs-total", "bs-people", "bs-tip"].forEach(function (id) { el(id).addEventListener("input", calcBill); });
  calcBill();

  // --- 11. Regex Tester ---
  function runRegex() {
    try {
      var flags = el("rx-flags").value || "g";
      if (flags.indexOf("g") === -1) flags += "g";
      var re = new RegExp(el("rx-pattern").value, flags);
      var matches = el("rx-text").value.match(re) || [];
      el("rx-count").textContent = matches.length + " match" + (matches.length === 1 ? "" : "es");
      el("rx-matches").textContent = matches.length ? matches.join("  |  ") : "No matches";
    } catch (e) {
      el("rx-count").textContent = "Invalid regex";
      el("rx-matches").textContent = e.message;
    }
  }
  document.querySelectorAll("[data-rx]").forEach(function (b) {
    b.addEventListener("click", function () { el("rx-pattern").value = b.getAttribute("data-rx"); runRegex(); });
  });
  ["rx-pattern", "rx-flags", "rx-text"].forEach(function (id) { el(id).addEventListener("input", runRegex); });
  runRegex();

  // --- 12. Base64 / URL Encoder ---
  el("b64-enc").addEventListener("click", function () {
    try { el("b64-output").value = btoa(unescape(encodeURIComponent(el("b64-input").value))); } catch (e) { toast("Encode failed."); }
  });
  el("b64-dec").addEventListener("click", function () {
    try { el("b64-output").value = decodeURIComponent(escape(atob(el("b64-input").value.trim()))); } catch (e) { toast("Invalid Base64 text."); }
  });
  el("url-enc").addEventListener("click", function () { el("b64-output").value = encodeURIComponent(el("b64-input").value); });
  el("url-dec").addEventListener("click", function () {
    try { el("b64-output").value = decodeURIComponent(el("b64-input").value); } catch (e) { toast("Invalid URL encoding."); }
  });
  el("b64-copy").addEventListener("click", async function () {
    try { await navigator.clipboard.writeText(el("b64-output").value); toast("Output copied!"); } catch (e) { toast("Copy failed."); }
  });
})();
