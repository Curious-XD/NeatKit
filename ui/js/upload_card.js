(function () {
  "use strict";

  var MAX_ITEMS = 12;
  var IMAGE_EXTS = ["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg"];
  var TEXT_EXTS = ["txt", "md", "csv", "json", "py", "js", "html", "css", "xml", "log", "ini", "srt", "vtt"];

  var TOOL_META = {
    bulk_renamer: { title: "Upload Your Files", formats: ["PDF", "JPG", "PNG", "DOCX", "TXT", "XLSX", "+ More"] },
    image_compressor: { title: "Upload Your Images", formats: ["JPG", "JPEG", "PNG", "WEBP", "BMP"] },
    images_to_pdf: { title: "Upload Your Images", formats: ["JPG", "JPEG", "PNG", "WEBP", "BMP"] },
    screenshot_redactor: { title: "Upload a Screenshot", formats: ["PNG", "JPG", "WEBP", "Ctrl+V"] },
    folder_organizer: { title: "Select a Folder", formats: ["FOLDER", "PDF", "JPG", "DOCX", "ZIP", "+ More"] },
    duplicate_finder: { title: "Select a Folder to Scan", formats: ["FOLDER", "ALL FILES", "SHA-256"] },
    desktop_organizer: { title: "Scan Your Desktop", formats: ["DESKTOP", "SHORTCUTS", "FILES"] },
  };
  var FOLDER_ONLY_TOOLS = {
    folder_organizer: true,
    duplicate_finder: true,
    desktop_organizer: true,
  };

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

  function formatBytes(bytes) {
    if (bytes === undefined || bytes === null || isNaN(bytes)) return "";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }

  function getExt(name) {
    var idx = String(name || "").lastIndexOf(".");
    return idx === -1 ? "" : String(name).slice(idx + 1).toLowerCase();
  }

  function uploadEmblemSvg() {
    return (
      '<svg class="ufc-emblem" viewBox="0 0 120 88" width="108" height="78" aria-hidden="true">' +
      '<circle cx="40" cy="40" r="18" class="ufc-emb-blob" />' +
      '<circle cx="80" cy="54" r="15" class="ufc-emb-blob" />' +
      '<rect x="42" y="16" width="36" height="48" rx="9" class="ufc-emb-doc" />' +
      '<path d="M68 16 L78 26 L70 26 C68.9 26 68 25.1 68 24 Z" class="ufc-emb-fold" />' +
      '<path d="M60 48 L60 32 M53 39 L60 32 L67 39" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" />' +
      '<path d="M27 52 C28 66, 86 64, 91 45 C93 38, 86 33, 78 34" fill="none" class="ufc-emb-ring" stroke-width="4.5" stroke-linecap="round" />' +
      '<line x1="87" y1="22" x2="92" y2="14" class="ufc-emb-spark" stroke-width="3" stroke-linecap="round" />' +
      '<line x1="92" y1="28" x2="100" y2="26" class="ufc-emb-spark" stroke-width="3" stroke-linecap="round" />' +
      '<line x1="91" y1="36" x2="98" y2="39" class="ufc-emb-spark" stroke-width="3" stroke-linecap="round" />' +
      '</svg>'
    );
  }

  function enhanceDropBar(dropBar) {
    if (!dropBar || dropBar.dataset.ufcEnhanced) return;
    dropBar.dataset.ufcEnhanced = "1";

    var section = dropBar.closest('section[id^="view-tool-"]');
    var toolId = section ? section.id.replace("view-tool-", "") : "";
    var meta = TOOL_META[toolId] || {
      title: "Upload Your Files",
      formats: ["PDF", "JPG", "PNG", "DOC", "TXT", "XLSX", "+ More"],
    };

    // Preserve the existing text status block & existing button row (keeps all IDs/listeners!)
    var existingText = dropBar.querySelector(":scope > div:first-child");
    var existingBtnRow = dropBar.querySelector(":scope > .btn-row");
    var directButtons = dropBar.querySelectorAll(":scope > button");
    var isFolderOnly = !!FOLDER_ONLY_TOOLS[toolId];

    dropBar.classList.add("ufc-unified");
    dropBar.setAttribute("tabindex", "0");

    // Create unified inner structure
    var inner = document.createElement("div");
    inner.className = "ufc-inner";

    // Emblem
    var emblemWrap = document.createElement("div");
    emblemWrap.className = "ufc-emblem-wrap";
    emblemWrap.innerHTML = uploadEmblemSvg();
    inner.appendChild(emblemWrap);

    // Heading
    var heading = document.createElement("div");
    heading.className = "ufc-heading";
    heading.textContent = meta.title;
    inner.appendChild(heading);

    // Move existing subtitle/status block inside cleanly
    if (existingText) {
      existingText.classList.add("ufc-status-copy");
      inner.appendChild(existingText);
    } else {
      var fallbackSub = document.createElement("div");
      fallbackSub.className = "ufc-status-copy";
      fallbackSub.innerHTML = '<div class="lr-sub">Drag &amp; drop files here, or choose from your device or paste them directly</div>';
      inner.appendChild(fallbackSub);
    }

    // Unified action pills row (only show Paste / Drag & Drop for file-based tools, never folder scanners)
    var actions = existingBtnRow || document.createElement("div");
    actions.classList.add("ufc-pill-row");
    if (!existingBtnRow) {
      actions.classList.add("btn-row");
      // Safety net: preserve any direct <button> children so IDs/listeners are never lost
      directButtons.forEach(function (btn) { actions.appendChild(btn); });
    }

    var pasteBtn = document.createElement("button");
    pasteBtn.type = "button";
    pasteBtn.className = "btn btn-light btn-sm ufc-pill-btn";
    pasteBtn.textContent = "Paste Files";
    if (!isFolderOnly) actions.appendChild(pasteBtn);

    var dragHintBtn = document.createElement("button");
    dragHintBtn.type = "button";
    dragHintBtn.className = "btn btn-light btn-sm ufc-pill-btn";
    dragHintBtn.textContent = "Drag & Drop";
    dragHintBtn.addEventListener("click", function () {
      dropBar.focus();
      notify("Drag & drop files directly onto this box!");
    });
    if (!isFolderOnly) actions.appendChild(dragHintBtn);

    inner.appendChild(actions);

    // Divider + Supported Formats pills (hidden when previewing items)
    var formatsWrap = document.createElement("div");
    formatsWrap.className = "ufc-formats-wrap";
    formatsWrap.innerHTML =
      '<div class="ufc-divider"><span>Supported Formats</span></div>' +
      '<div class="ufc-format-pills">' +
      meta.formats.map(function (f) { return '<span class="ufc-fmt">' + escapeHtml(f) + "</span>"; }).join("") +
      "</div>";
    inner.appendChild(formatsWrap);

    // Live Preview Strip INSIDE the exact same box (NOT a second box!)
    var previewWrap = document.createElement("div");
    previewWrap.className = "ufc-preview-inline";
    previewWrap.style.display = "none";
    previewWrap.innerHTML =
      '<div class="ufc-preview-head">' +
      '<span class="ufc-preview-count"></span>' +
      '<button class="btn btn-light btn-sm ufc-clear-local" type="button">Clear Preview</button>' +
      "</div>" +
      '<div class="ufc-preview-grid"></div>';
    inner.appendChild(previewWrap);

    // Replace direct layout cleanly
    dropBar.innerHTML = "";
    dropBar.appendChild(inner);

    var items = [];
    var countEl = previewWrap.querySelector(".ufc-preview-count");
    var gridEl = previewWrap.querySelector(".ufc-preview-grid");
    var clearBtn = previewWrap.querySelector(".ufc-clear-local");

    function render() {
      if (!items.length) {
        previewWrap.style.display = "none";
        formatsWrap.style.display = "block";
        gridEl.innerHTML = "";
        return;
      }
      formatsWrap.style.display = "none";
      previewWrap.style.display = "flex";
      countEl.textContent = "Previewing " + items.length + (items.length === 1 ? " item" : " items") + " (local)";
      gridEl.innerHTML = "";

      items.forEach(function (item, idx) {
        var tile = document.createElement("div");
        tile.className = "ufc-item";

        var media = document.createElement("div");
        media.className = "ufc-media";
        if (item.kind === "image" && item.previewUrl) {
          var img = document.createElement("img");
          img.src = item.previewUrl;
          img.alt = item.name;
          media.appendChild(img);
        } else if (item.kind === "text" && item.snippet) {
          var pre = document.createElement("pre");
          pre.className = "ufc-text-snippet";
          pre.textContent = item.snippet;
          media.appendChild(pre);
        } else {
          var badge = document.createElement("div");
          badge.className = "ufc-file-badge " + (item.kind === "folder" ? "is-folder" : item.kind === "pdf" ? "is-pdf" : "");
          badge.textContent = item.kind === "folder" ? "DIR" : (item.ext ? item.ext.toUpperCase().slice(0, 4) : "FILE");
          media.appendChild(badge);
        }

        var info = document.createElement("div");
        info.className = "ufc-item-info";
        info.innerHTML =
          '<div class="ufc-item-name" title="' + escapeHtml(item.path || item.name) + '">' + escapeHtml(item.name) + "</div>" +
          '<div class="ufc-item-meta">' + escapeHtml(item.meta || item.kind) + "</div>";

        var rm = document.createElement("button");
        rm.type = "button";
        rm.className = "ufc-remove";
        rm.title = "Remove preview";
        rm.textContent = "×";
        rm.addEventListener("click", function (ev) {
          ev.stopPropagation();
          items.splice(idx, 1);
          render();
        });

        tile.appendChild(rm);
        tile.appendChild(media);
        tile.appendChild(info);
        gridEl.appendChild(tile);
      });
    }

    function addItem(entry) {
      if (items.length >= MAX_ITEMS) items.shift();
      items.unshift(entry);
      render();
    }

    function ingestBrowserFile(file) {
      var ext = getExt(file.name);
      var sizeStr = formatBytes(file.size);
      if (IMAGE_EXTS.indexOf(ext) !== -1 || (file.type && file.type.indexOf("image/") === 0)) {
        var reader = new FileReader();
        reader.onload = function () {
          addItem({
            name: file.name,
            ext: ext || "img",
            kind: "image",
            meta: (ext ? ext.toUpperCase() : "IMG") + (sizeStr ? " · " + sizeStr : ""),
            previewUrl: reader.result,
          });
        };
        reader.readAsDataURL(file);
      } else if (TEXT_EXTS.indexOf(ext) !== -1 || (file.type && file.type.indexOf("text/") === 0)) {
        var tre = new FileReader();
        tre.onload = function () {
          var text = String(tre.result || "").split(/\r?\n/).slice(0, 6).join("\n").slice(0, 320);
          addItem({
            name: file.name,
            ext: ext || "txt",
            kind: "text",
            meta: (ext ? ext.toUpperCase() : "TXT") + (sizeStr ? " · " + sizeStr : ""),
            snippet: text || "(Empty text file)",
          });
        };
        tre.readAsText(file);
      } else {
        addItem({
          name: file.name,
          ext: ext,
          kind: ext === "pdf" ? "pdf" : "file",
          meta: (ext ? ext.toUpperCase() : "FILE") + (sizeStr ? " · " + sizeStr : ""),
        });
      }
    }

    clearBtn.addEventListener("click", function () {
      items = [];
      render();
    });

    pasteBtn.addEventListener("click", async function () {
      try {
        if (navigator.clipboard && navigator.clipboard.read) {
          var clipItems = await navigator.clipboard.read();
          for (var i = 0; i < clipItems.length; i++) {
            var types = clipItems[i].types || [];
            var imgType = types.find(function (t) { return t.indexOf("image/") === 0; });
            if (imgType) {
              var blob = await clipItems[i].getType(imgType);
              ingestBrowserFile(new File([blob], "pasted-image." + imgType.split("/")[1], { type: imgType }));
              notify("Image pasted into preview", "success");
              return;
            }
          }
        }
        if (navigator.clipboard && navigator.clipboard.readText) {
          var txt = await navigator.clipboard.readText();
          if (txt && txt.trim()) {
            addItem({
              name: "Pasted text",
              ext: "txt",
              kind: "text",
              meta: txt.length + " chars",
              snippet: txt.trim().split(/\r?\n/).slice(0, 6).join("\n").slice(0, 320),
            });
            notify("Text pasted into preview", "success");
            return;
          }
        }
        dropBar.focus();
        notify("Focus this box and press Ctrl+V to paste.");
      } catch (err) {
        dropBar.focus();
        notify("Focus this box and press Ctrl+V to paste.");
      }
    });

    ["dragenter", "dragover"].forEach(function (evt) {
      dropBar.addEventListener(evt, function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        dropBar.classList.add("is-dragover");
      });
    });

    ["dragleave", "drop"].forEach(function (evt) {
      dropBar.addEventListener(evt, function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        dropBar.classList.remove("is-dragover");
      });
    });

    dropBar.addEventListener("drop", function (ev) {
      var dt = ev.dataTransfer;
      if (!dt) return;
      if (isFolderOnly) {
        notify("Click Select Folder to choose a folder from your device.", "info");
        return;
      }
      if (dt.items && dt.items.length) {
        var gotFolder = false;
        for (var i = 0; i < dt.items.length; i++) {
          var entry = dt.items[i].webkitGetAsEntry ? dt.items[i].webkitGetAsEntry() : null;
          if (entry && entry.isDirectory) {
            gotFolder = true;
            addItem({ name: entry.name, ext: "dir", kind: "folder", meta: "Folder dropped" });
          } else {
            var f = dt.items[i].getAsFile ? dt.items[i].getAsFile() : null;
            if (f) ingestBrowserFile(f);
          }
        }
        notify(gotFolder ? "Folder added to preview" : "File added to preview", "success");
      } else if (dt.files && dt.files.length) {
        for (var j = 0; j < dt.files.length; j++) ingestBrowserFile(dt.files[j]);
        notify("File added to preview", "success");
      }
    });

    dropBar.addEventListener("paste", function (ev) {
      var cd = ev.clipboardData || window.clipboardData;
      if (!cd) return;
      var handled = false;
      if (cd.items && cd.items.length) {
        for (var i = 0; i < cd.items.length; i++) {
          if (cd.items[i].kind === "file") {
            var f = cd.items[i].getAsFile();
            if (f) { ingestBrowserFile(f); handled = true; }
          }
        }
      }
      if (!handled) {
        var text = cd.getData("text");
        if (text && text.trim()) {
          addItem({
            name: "Pasted text",
            ext: "txt",
            kind: "text",
            meta: text.length + " chars",
            snippet: text.trim().split(/\r?\n/).slice(0, 6).join("\n").slice(0, 320),
          });
          handled = true;
        }
      }
      if (handled) {
        ev.preventDefault();
        notify("Pasted into preview", "success");
      }
    });

    dropBar._ufcShowPaths = async function (paths) {
      if (!paths || !paths.length) return;
      var a = api();
      if (a && typeof a.inspect_preview_paths === "function") {
        try {
          var previews = await a.inspect_preview_paths(paths.slice(0, MAX_ITEMS));
          items = previews || [];
          render();
          return;
        } catch (err) { /* ignore */ }
      }
      items = paths.slice(0, MAX_ITEMS).map(function (p) {
        var name = String(p).split(/[\\/]/).pop() || p;
        var ext = getExt(name);
        return { name: name, path: p, ext: ext, kind: ext === "pdf" ? "pdf" : "file", meta: ext ? ext.toUpperCase() : "Local" };
      });
      render();
    };
    dropBar._ufcClear = function () {
      items = [];
      render();
    };
  }

  function init() {
    document.querySelectorAll('section[id^="view-tool-"] .drop-bar').forEach(enhanceDropBar);
  }

  window.NeatKitPreview = {
    showForTool: function (toolId, paths) {
      var bar = document.querySelector("#view-tool-" + toolId + " .drop-bar");
      if (bar && typeof bar._ufcShowPaths === "function") {
        bar._ufcShowPaths(paths);
      }
    },
    clearForTool: function (toolId) {
      var bar = document.querySelector("#view-tool-" + toolId + " .drop-bar");
      if (bar && typeof bar._ufcClear === "function") {
        bar._ufcClear();
      }
    },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
