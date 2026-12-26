/* NeatKit Wave 2 UI handlers (modular extension kept separate from app.js) */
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

  // --- 1. Smart Folder Organizer ---
  var foFolder = "";
  el("fo-pick-btn").addEventListener("click", async function () {
    var folder = await api().pick_folder();
    if (!folder) return;
    foFolder = folder;
    el("fo-folder-label").textContent = folder;
    if (window.NeatKitPreview) window.NeatKitPreview.showForTool("folder_organizer", [folder]);
    var plan = await api().organize_preview(folder);
    var wrap = el("fo-preview-list");
    if (!plan.ok || !plan.items.length) {
      el("fo-summary").textContent = "No loose files found";
      wrap.innerHTML = '<div class="empty-state">This folder has no loose files to organize.</div>';
      return;
    }
    el("fo-summary").textContent = plan.items.length + " files across " + Object.keys(plan.counts).length + " categories";
    wrap.innerHTML = "";
    Object.keys(plan.counts).sort().forEach(function (cat) {
      var row = document.createElement("div");
      row.className = "list-row";
      row.innerHTML = '<div class="lr-title">' + escapeHtml(cat) + '/</div><span class="status-pill sp-blue">' + plan.counts[cat] + " file(s)</span>";
      wrap.appendChild(row);
    });
  });
  el("fo-run-btn").addEventListener("click", async function () {
    if (!foFolder) return toast("Pick a folder first.");
    var res = await api().organize_execute(foFolder);
    toast(res.message);
    if (res.ok) {
      el("fo-preview-list").innerHTML = '<div class="empty-state">Folder organized! Click "Undo Last Organize" above (or open History) to restore all files.</div>';
      el("fo-summary").textContent = res.moved + " moved";
    }
  });
  el("fo-undo-btn").addEventListener("click", async function () {
    var res = await api().renamer_undo("");
    toast(res.message);
    if (res.ok) {
      el("fo-preview-list").innerHTML = '<div class="empty-state">Restored original file locations!</div>';
      el("fo-summary").textContent = res.restored + " restored";
    }
  });

  // --- 2. Duplicate File Finder (per-file Keep/Delete + smart original detection) ---
  var dfFolder = "";
  var dfGroups = [];
  var dfChoices = {}; // path -> "keep" | "delete"

  function dfUpdateSelectedCount() {
    var delCount = 0;
    Object.keys(dfChoices).forEach(function (p) { if (dfChoices[p] === "delete") delCount++; });
    el("df-apply-delete-btn").textContent = "Delete Selected (" + delCount + ") →";
  }

  function dfRenderGroups() {
    var wrap = el("df-results");
    if (!dfGroups.length) {
      el("df-bulk-bar").style.display = "none";
      wrap.innerHTML = '<div class="empty-state">No exact duplicate files found!</div>';
      return;
    }
    el("df-bulk-bar").style.display = "flex";
    wrap.innerHTML = "";

    dfGroups.forEach(function (g) {
      var card = document.createElement("div");
      card.className = "list-row";
      card.style.flexDirection = "column";
      card.style.alignItems = "stretch";
      var head = document.createElement("div");
      head.className = "wc-head";
      head.innerHTML = '<span class="mono">Hash ' + g.hash + " · " + g.size_kb + ' KB each</span><span class="status-pill sp-amber">Wastes ' + g.wasted_kb + " KB</span>";
      card.appendChild(head);

      g.files.forEach(function (f) {
        var r = document.createElement("div");
        r.className = "list-row";

        var info = document.createElement("div");
        info.style.minWidth = "0";
        info.style.flex = "1";
        var tag = f.is_original_pick
          ? ' <span class="status-pill sp-green" style="font-size:10px;padding:1px 7px;">Original</span>'
          : f.is_copy
          ? ' <span class="status-pill sp-muted" style="font-size:10px;padding:1px 7px;">Copy</span>'
          : "";
        info.innerHTML = '<div class="lr-title">' + escapeHtml(f.name) + tag + '</div><div class="lr-sub mono" style="font-size:10.5px;">' + escapeHtml(f.path) + "</div>";
        r.appendChild(info);

        var toggle = document.createElement("div");
        toggle.className = "seg-tabs";
        var keepBtn = document.createElement("button");
        keepBtn.type = "button";
        keepBtn.className = "seg-tab" + (dfChoices[f.path] !== "delete" ? " active" : "");
        keepBtn.textContent = "Keep";

        var delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "seg-tab" + (dfChoices[f.path] === "delete" ? " active df-del-active" : "");
        delBtn.textContent = "Delete";

        keepBtn.addEventListener("click", function () {
          dfChoices[f.path] = "keep";
          keepBtn.classList.add("active");
          delBtn.classList.remove("active", "df-del-active");
          dfUpdateSelectedCount();
        });
        delBtn.addEventListener("click", function () {
          dfChoices[f.path] = "delete";
          delBtn.classList.add("active", "df-del-active");
          keepBtn.classList.remove("active");
          dfUpdateSelectedCount();
        });

        toggle.appendChild(keepBtn);
        toggle.appendChild(delBtn);
        r.appendChild(toggle);
        card.appendChild(r);
      });
      wrap.appendChild(card);
    });
    dfUpdateSelectedCount();
  }

  function dfMarkOriginals() {
    dfChoices = {};
    dfGroups.forEach(function (g) {
      g.files.forEach(function (f, idx) {
        dfChoices[f.path] = idx === 0 ? "keep" : "delete";
      });
    });
    dfRenderGroups();
  }

  el("df-pick-btn").addEventListener("click", async function () {
    var folder = await api().pick_folder();
    if (!folder) return;
    dfFolder = folder;
    el("df-folder-label").textContent = folder;
    if (window.NeatKitPreview) window.NeatKitPreview.showForTool("duplicate_finder", [folder]);
  });

  el("df-scan-btn").addEventListener("click", async function () {
    if (!dfFolder) return toast("Pick a folder first.");
    el("df-summary").textContent = "Scanning SHA-256 hashes...";
    var res = await api().scan_duplicates(dfFolder, el("df-recursive").checked);
    if (!res.ok) return toast(res.message);
    dfGroups = res.groups || [];
    el("df-summary").textContent = res.group_count + " groups · " + res.wasted_mb + " MB reclaimable";
    dfMarkOriginals();
  });

  el("df-keep-all-btn").addEventListener("click", function () {
    Object.keys(dfChoices).forEach(function (p) { dfChoices[p] = "keep"; });
    dfRenderGroups();
  });
  el("df-select-copies-btn").addEventListener("click", dfMarkOriginals);
  el("df-delete-all-btn").addEventListener("click", function () {
    Object.keys(dfChoices).forEach(function (p) { dfChoices[p] = "delete"; });
    dfRenderGroups();
    toast("All files marked Delete — review carefully before applying!");
  });

  el("df-apply-delete-btn").addEventListener("click", async function () {
    var toDelete = Object.keys(dfChoices).filter(function (p) { return dfChoices[p] === "delete"; });
    if (!toDelete.length) return toast("No files marked for deletion.");
    var estKb = 0;
    dfGroups.forEach(function (g) {
      g.files.forEach(function (f) {
        if (dfChoices[f.path] === "delete") estKb += (g.size_kb || 0);
      });
    });
    var sizeLabel = estKb >= 1024 ? (estKb / 1024).toFixed(2) + " MB" : estKb.toFixed(1) + " KB";
    var ok = confirm(
      "Move " + toDelete.length + " selected duplicate file(s) (~" + sizeLabel + ") to the Windows Recycle Bin?\n\nYou can restore them from the Recycle Bin if needed."
    );
    if (!ok) return;
    var res = await api().delete_duplicates(toDelete);
    toast(res.message);
    if (res.failed && res.failed.length) {
      toast(res.failed.length + " file(s) could not be removed.", "error");
    }
    if (res.ok) {
      var rescan = await api().scan_duplicates(dfFolder, el("df-recursive").checked);
      if (rescan.ok) {
        dfGroups = rescan.groups || [];
        el("df-summary").textContent = rescan.group_count + " groups · " + rescan.wasted_mb + " MB reclaimable";
        dfMarkOriginals();
      }
    }
  });

  // --- 3. Screenshot Redactor (Canvas) ---
  var srCanvas = el("sr-canvas");
  var srCtx = srCanvas.getContext("2d");
  var srImage = null;
  var srBoxes = [];
  var srDragging = false;
  var srStart = null;

  function drawSr(previewRect) {
    if (!srImage) {
      srCtx.fillStyle = "#f0f0ec";
      srCtx.fillRect(0, 0, srCanvas.width, srCanvas.height);
      srCtx.fillStyle = "#777";
      srCtx.font = "14px Inter, Segoe UI, sans-serif";
      srCtx.textAlign = "center";
      srCtx.fillText("Load an image or paste screenshot (Ctrl+V)", srCanvas.width / 2, srCanvas.height / 2);
      return;
    }
    srCtx.drawImage(srImage, 0, 0, srCanvas.width, srCanvas.height);
    srCtx.fillStyle = "#111111";
    srBoxes.forEach(function (b) { srCtx.fillRect(b.x, b.y, b.w, b.h); });
    if (previewRect) {
      srCtx.fillStyle = "rgba(17,17,17,0.7)";
      srCtx.fillRect(previewRect.x, previewRect.y, previewRect.w, previewRect.h);
    }
  }
  function loadSrFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        srImage = img;
        srBoxes = [];
        var maxW = 920;
        var scale = img.width > maxW ? maxW / img.width : 1;
        srCanvas.width = Math.round(img.width * scale);
        srCanvas.height = Math.round(img.height * scale);
        drawSr();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }
  el("sr-file-input").addEventListener("change", function () { loadSrFile(this.files[0]); });
  document.addEventListener("paste", function (ev) {
    if (!el("view-tool-screenshot_redactor").classList.contains("active")) return;
    var items = (ev.clipboardData || {}).items || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        loadSrFile(items[i].getAsFile());
        toast("Pasted screenshot!");
        break;
      }
    }
  });
  function canvasPt(ev) {
    var rect = srCanvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (srCanvas.width / rect.width),
      y: (ev.clientY - rect.top) * (srCanvas.height / rect.height),
    };
  }
  srCanvas.addEventListener("mousedown", function (ev) { if (!srImage) return; srDragging = true; srStart = canvasPt(ev); });
  srCanvas.addEventListener("mousemove", function (ev) {
    if (!srDragging || !srStart) return;
    var pt = canvasPt(ev);
    drawSr({ x: Math.min(srStart.x, pt.x), y: Math.min(srStart.y, pt.y), w: Math.abs(pt.x - srStart.x), h: Math.abs(pt.y - srStart.y) });
  });
  window.addEventListener("mouseup", function (ev) {
    if (!srDragging || !srStart) return;
    srDragging = false;
    var pt = canvasPt(ev);
    var box = { x: Math.min(srStart.x, pt.x), y: Math.min(srStart.y, pt.y), w: Math.abs(pt.x - srStart.x), h: Math.abs(pt.y - srStart.y) };
    if (box.w > 4 && box.h > 4) srBoxes.push(box);
    srStart = null;
    drawSr();
  });
  el("sr-undo-btn").addEventListener("click", function () { srBoxes.pop(); drawSr(); });
  el("sr-clear-btn").addEventListener("click", function () { srBoxes = []; drawSr(); });
  el("sr-save-btn").addEventListener("click", async function () {
    if (!srImage) return toast("Load or paste an image first.");
    var res = await api().save_redacted_png(srCanvas.toDataURL("image/png"), el("sr-name-input").value);
    toast(res.message);
  });
  drawSr();

  // --- 4. Images to Single PDF ---
  var ipFiles = [];
  function renderIpList() {
    el("ip-count-label").textContent = ipFiles.length ? ipFiles.length + " image(s) selected" : "No images selected";
    var wrap = el("ip-list");
    if (!ipFiles.length) {
      wrap.innerHTML = '<div class="empty-state">Pick 1 or more images to build a PDF.</div>';
      return;
    }
    wrap.innerHTML = "";
    ipFiles.forEach(function (p, i) {
      var name = p.split(/[\\/]/).pop();
      var row = document.createElement("div");
      row.className = "list-row";
      row.innerHTML = '<span>' + (i + 1) + ". " + escapeHtml(name) + "</span>";
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn btn-light btn-sm";
      rm.textContent = "Remove";
      rm.addEventListener("click", function () { ipFiles.splice(i, 1); renderIpList(); });
      row.appendChild(rm);
      wrap.appendChild(row);
    });
  }
  el("ip-add-btn").addEventListener("click", async function () {
    var files = await api().pick_files(["Images (*.png;*.jpg;*.jpeg;*.webp)"]);
    if (files && files.length) {
      ipFiles = ipFiles.concat(files);
      renderIpList();
      if (window.NeatKitPreview) window.NeatKitPreview.showForTool("images_to_pdf", ipFiles);
    }
  });
  el("ip-clear-btn").addEventListener("click", function () {
    ipFiles = [];
    renderIpList();
    if (window.NeatKitPreview) window.NeatKitPreview.clearForTool("images_to_pdf");
  });
  el("ip-run-btn").addEventListener("click", async function () {
    var res = await api().images_to_pdf(ipFiles, el("ip-name").value);
    toast(res.message);
  });

  // --- 5. PDF Page Rotator ---
  var prFile = "";
  el("pr-pick-btn").addEventListener("click", async function () {
    var files = await api().pick_files(["PDF files (*.pdf)"]);
    if (!files || !files.length) return;
    prFile = files[0];
    var info = await api().pdf_inspect([prFile]);
    el("pr-file-label").textContent = prFile.split(/[\\/]/).pop();
    el("pr-file-sub").textContent = info[0] && info[0].ok ? info[0].pages + " pages · " + info[0].size_kb + " KB" : prFile;
  });
  el("pr-run-btn").addEventListener("click", async function () {
    if (!prFile) return toast("Pick a PDF first.");
    var res = await api().pdf_rotate(prFile, parseInt(el("pr-angle").value, 10), el("pr-range").value);
    toast(res.message);
  });

  // --- 6. PDF Text Extractor ---
  el("pe-pick-btn").addEventListener("click", async function () {
    var files = await api().pick_files(["PDF files (*.pdf)"]);
    if (!files || !files.length) return;
    var res = await api().pdf_extract_text(files[0]);
    if (!res.ok) return toast(res.message);
    el("pe-output").value = res.text;
    el("pe-meta").textContent = files[0].split(/[\\/]/).pop() + " · " + res.pages + " pages · " + res.words + " words";
  });
  el("pe-copy-btn").addEventListener("click", async function () {
    try { await navigator.clipboard.writeText(el("pe-output").value); toast("Text copied!"); } catch (e) { toast("Press Ctrl+C to copy."); }
  });

  // --- 7. Subtitle (.SRT) Cleaner ---
  el("st-run-btn").addEventListener("click", async function () {
    var res = await api().clean_srt(el("st-input").value, el("st-join").checked, el("st-dedupe").checked);
    el("st-output").value = res.text || "";
    toast("Cleaned " + res.lines + " caption lines (" + res.words + " words).");
  });
  el("st-copy-btn").addEventListener("click", async function () {
    try { await navigator.clipboard.writeText(el("st-output").value); toast("Clean notes copied!"); } catch (e) { toast("Press Ctrl+C to copy."); }
  });

  // --- 8. Word & Reading Counter (instant client-side) ---
  function updateWc() {
    var text = el("wc-input").value;
    var words = text.trim() ? text.trim().split(/\s+/).length : 0;
    var sentences = text.trim() ? (text.match(/[.!?]+/g) || []).length || 1 : 0;
    var mins = Math.ceil(words / 200);
    el("wc-words").textContent = String(words);
    el("wc-chars").textContent = String(text.length);
    el("wc-sentences").textContent = String(sentences);
    el("wc-read").textContent = words ? mins + "m" : "0m";
  }
  el("wc-input").addEventListener("input", updateWc);
  el("wc-clear-btn").addEventListener("click", function () { el("wc-input").value = ""; updateWc(); });

  // --- 9. Percentage & GPA Calculator ---
  function updateGp() {
    var obt = parseFloat(el("gp-obt").value) || 0;
    var tot = parseFloat(el("gp-tot").value) || 1;
    var pct = (obt / tot) * 100;
    var cgpa = pct / 9.5;
    el("gp-result").textContent = pct.toFixed(2) + "%";
    el("gp-cgpa").textContent = "≈ " + Math.min(10, Math.max(0, cgpa)).toFixed(2) + " CGPA";

    var price = parseFloat(el("gp-price").value) || 0;
    var p = parseFloat(el("gp-pct").value) || 0;
    el("gp-add").textContent = "+" + p + "%: " + (price * (1 + p / 100)).toFixed(2);
    el("gp-sub").textContent = "-" + p + "%: " + (price * (1 - p / 100)).toFixed(2);
  }
  ["gp-obt", "gp-tot", "gp-price", "gp-pct"].forEach(function (id) { el(id).addEventListener("input", updateGp); });
  updateGp();

  // --- 10. Unit & Data Converter ---
  var UNITS = {
    data: { note: "Binary (1024)", factors: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 } },
    length: { note: "Metric / Imperial", factors: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, mi: 1609.344 } },
    weight: { note: "Mass", factors: { g: 1, kg: 1000, mg: 0.001, lb: 453.592, oz: 28.3495 } },
    temp: { note: "Exact formula", factors: { C: 1, F: 1, K: 1 } },
  };
  function populateUnits() {
    var cat = el("uc-cat").value;
    var keys = Object.keys(UNITS[cat].factors);
    el("uc-from").innerHTML = keys.map(function (k) { return '<option value="' + k + '">' + k + "</option>"; }).join("");
    el("uc-to").innerHTML = el("uc-from").innerHTML;
    if (cat === "data") { el("uc-from").value = "GB"; el("uc-to").value = "MB"; }
    else if (keys[1]) { el("uc-to").value = keys[1]; }
    el("uc-note").textContent = UNITS[cat].note;
    calcUnits();
  }
  function calcUnits() {
    var cat = el("uc-cat").value;
    var val = parseFloat(el("uc-val").value) || 0;
    var f = el("uc-from").value;
    var t = el("uc-to").value;
    var out = val;
    if (cat === "temp") {
      var c = f === "C" ? val : f === "F" ? (val - 32) * 5 / 9 : val - 273.15;
      out = t === "C" ? c : t === "F" ? c * 9 / 5 + 32 : c + 273.15;
    } else {
      out = (val * UNITS[cat].factors[f]) / UNITS[cat].factors[t];
    }
    el("uc-result").textContent = (Number.isInteger(out) ? out : out.toFixed(4).replace(/\.?0+$/, "")) + " " + t;
  }
  el("uc-cat").addEventListener("change", populateUnits);
  ["uc-val", "uc-from", "uc-to"].forEach(function (id) { el(id).addEventListener("input", calcUnits); el(id).addEventListener("change", calcUnits); });
  populateUnits();

  // --- 11. Offline QR Generator ---
  el("qr-run-btn").addEventListener("click", async function () {
    var res = await api().generate_qr(el("qr-text").value, el("qr-name").value);
    if (!res.ok) return toast(res.message);
    var img = el("qr-preview");
    img.src = res.data_url;
    img.style.display = "block";
    el("qr-placeholder").style.display = "none";
    toast(res.message);
  });
})();
