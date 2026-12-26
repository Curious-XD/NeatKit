(function () {
  "use strict";

  var STORAGE_CUSTOM = "neatkit_theme_custom_v1";
  var STORAGE_THEME = "neatkit_active_theme_v1";

  var THEMES = [
    {
      id: "obsidian_pro",
      name: "Obsidian Pro",
      desc: "Deep charcoal surfaces with warm amber accents.",
      kind: "Dark",
      shell: "#17181B",
      bg: "#111214",
      card: "#1D1F23",
      accent: "#FFB21A",
      accent2: "#FF8A24",
      border: "#303238",
      ink: "#F5F5F5",
      muted: "#A1A1AA",
    },
    {
      id: "arctic_minimal",
      name: "Arctic Minimal",
      desc: "Crisp white workspace with selective amber accents.",
      kind: "Light",
      shell: "#FFFFFF",
      bg: "#F4F6F8",
      card: "#FFFFFF",
      accent: "#F5A900",
      accent2: "#FF8B36",
      border: "#E7E9ED",
      ink: "#17191D",
      muted: "#777D87",
    },
    {
      id: "obsidian",
      name: "Obsidian Amber",
      desc: "Dark sidebar paired with bright warm canvas.",
      kind: "Hybrid",
      shell: "#141416",
      bg: "#F6F6F4",
      card: "#FFFFFF",
      accent: "#F59E0B",
      accent2: "#FF8A24",
      border: "#E6E6E1",
      ink: "#17171A",
      muted: "#52525B",
    },
    {
      id: "frost",
      name: "Frost Teal",
      desc: "Translucent ice-glass panes with ocean teal glow.",
      kind: "Glass",
      shell: "#C7DDE0",
      bg: "#E2EFF1",
      card: "#F2FAFB",
      accent: "#0E7C86",
      accent2: "#22B8BE",
      border: "#CFE4E7",
      ink: "#142F34",
      muted: "#436066",
    },
    {
      id: "sage",
      name: "Sage Forest",
      desc: "Warm linen cream surfaces with forest pine accents.",
      kind: "Glass",
      shell: "#EAECE6",
      bg: "#F4F2EC",
      card: "#FCFBF7",
      accent: "#275649",
      accent2: "#599DA3",
      border: "#DCE0D8",
      ink: "#1C332D",
      muted: "#4C625B",
    },
  ];

  var ACCENT_PRESETS = [
    { name: "Amber", a: "#FFB21A", b: "#FF8A24" },
    { name: "Teal", a: "#0E7C86", b: "#22B8BE" },
    { name: "Forest", a: "#275649", b: "#599DA3" },
    { name: "Indigo", a: "#6366F1", b: "#818CF8" },
    { name: "Emerald", a: "#16A34A", b: "#34D399" },
    { name: "Rose", a: "#E11D48", b: "#FB7185" },
  ];

  var CUSTOM_FIELDS = [
    { key: "accent", label: "Primary Accent", cssVar: "--amber" },
    { key: "accent2", label: "Secondary Accent", cssVar: "--orange" },
    { key: "bg", label: "Background", cssVar: "--workspace-bg" },
    { key: "card", label: "Card Surface", cssVar: "--card" },
    { key: "shell", label: "Sidebar", cssVar: "--shell" },
    { key: "border", label: "Borders", cssVar: "--card-border" },
  ];

  var activeTheme = "obsidian";
  var previewTheme = "obsidian";
  var savedOverrides = {};
  var tempOverrides = {};
  var previewTab = "dashboard";
  var studioOpen = false;

  function el(id) { return document.getElementById(id); }
  function api() { return window.pywebview && window.pywebview.api ? window.pywebview.api : null; }
  function notify(msg, type) {
    if (window.NeatKitUI && typeof window.NeatKitUI.toast === "function") {
      window.NeatKitUI.toast(msg, type);
    }
  }
  function isValidHex(v) { return /^#[0-9a-fA-F]{6}$/.test(String(v || "").trim()); }

  function getThemeObj(id) {
    return THEMES.find(function (t) { return t.id === id; }) || THEMES[0];
  }

  function applyCustomVars(overrides) {
    var root = document.documentElement.style;
    CUSTOM_FIELDS.forEach(function (f) {
      if (overrides && overrides[f.key] && isValidHex(overrides[f.key])) {
        root.setProperty(f.cssVar, overrides[f.key]);
      } else {
        root.removeProperty(f.cssVar);
      }
    });
  }

  function loadStored() {
    try {
      var t = localStorage.getItem(STORAGE_THEME);
      if (t) activeTheme = t;
      var ov = localStorage.getItem(STORAGE_CUSTOM);
      if (ov) savedOverrides = JSON.parse(ov) || {};
    } catch (e) {}
  }

  function renderGallery() {
    var wrap = el("ts-gallery");
    if (!wrap) return;
    wrap.innerHTML = "";
    THEMES.forEach(function (t) {
      var isAct = t.id === activeTheme;
      var card = document.createElement("div");
      card.className = "ts-card" + (isAct ? " is-active" : "");
      card.innerHTML =
        '<div class="ts-mini" style="background:' + t.bg + ';border-color:' + t.border + ';">' +
          '<div class="ts-mini-side" style="background:' + t.shell + ';">' +
            '<span class="ts-mini-dot" style="background:' + t.accent + ';"></span>' +
            '<span class="ts-mini-line" style="background:' + t.accent + ';opacity:0.9;"></span>' +
            '<span class="ts-mini-line" style="background:' + t.muted + ';opacity:0.35;"></span>' +
            '<span class="ts-mini-line" style="background:' + t.muted + ';opacity:0.25;"></span>' +
          '</div>' +
          '<div class="ts-mini-main">' +
            '<div class="ts-mini-bar" style="background:' + t.card + ';border-color:' + t.border + ';"></div>' +
            '<div class="ts-mini-grid">' +
              '<span style="background:' + t.accent + ';"></span>' +
              '<span style="background:' + t.card + ';border-color:' + t.border + ';"></span>' +
              '<span style="background:' + t.card + ';border-color:' + t.border + ';"></span>' +
            '</div>' +
            '<div class="ts-mini-card" style="background:' + t.card + ';border-color:' + t.border + ';"></div>' +
          '</div>' +
        '</div>' +
        '<div class="ts-card-meta">' +
          '<div><div class="ts-card-name">' + t.name + ' <span class="ts-kind">' + t.kind + '</span></div><div class="ts-card-desc">' + t.desc + '</div></div>' +
          '<div class="btn-row" style="margin-top:8px;justify-content:space-between;">' +
            '<span class="ts-accent-dot" style="background:linear-gradient(135deg,' + t.accent + ',' + t.accent2 + ');"></span>' +
            '<div class="btn-row">' +
              '<button class="btn btn-light btn-sm ts-prev-btn" type="button">Preview</button>' +
              '<button class="btn ' + (isAct ? "btn-dark" : "btn-amber") + ' btn-sm ts-use-btn" type="button">' + (isAct ? "Active" : "Apply") + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      card.querySelector(".ts-prev-btn").addEventListener("click", function () { openStudio(t.id); });
      card.querySelector(".ts-use-btn").addEventListener("click", function () { commitTheme(t.id, {}); });
      wrap.appendChild(card);
    });
  }

  function renderStudioControls() {
    var t = getThemeObj(previewTheme);
    var pills = el("ts-theme-pills");
    if (pills) {
      pills.innerHTML = "";
      THEMES.forEach(function (item) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-sm " + (item.id === previewTheme ? "btn-amber" : "btn-light");
        b.textContent = item.name;
        b.addEventListener("click", function () {
          previewTheme = item.id;
          tempOverrides = {};
          document.body.setAttribute("data-theme", previewTheme);
          applyCustomVars({});
          renderStudioControls();
          renderLiveStage();
        });
        pills.appendChild(b);
      });
    }

    var swatches = el("ts-accent-presets");
    if (swatches) {
      swatches.innerHTML = "";
      ACCENT_PRESETS.forEach(function (p) {
        var sw = document.createElement("button");
        sw.type = "button";
        sw.className = "ts-swatch";
        sw.title = p.name;
        sw.style.background = "linear-gradient(135deg," + p.a + "," + p.b + ")";
        sw.addEventListener("click", function () {
          tempOverrides.accent = p.a;
          tempOverrides.accent2 = p.b;
          applyCustomVars(tempOverrides);
          renderStudioControls();
          renderLiveStage();
        });
        swatches.appendChild(sw);
      });
    }

    var fields = el("ts-color-fields");
    if (fields) {
      fields.innerHTML = "";
      CUSTOM_FIELDS.forEach(function (f) {
        var val = (tempOverrides[f.key] && isValidHex(tempOverrides[f.key])) ? tempOverrides[f.key] : t[f.key];
        var row = document.createElement("div");
        row.className = "ts-cfield";
        row.innerHTML =
          '<span class="ts-cfield-lbl">' + f.label + '</span>' +
          '<div class="ts-cfield-ctrl">' +
            '<input type="color" value="' + val + '" />' +
            '<input type="text" class="input ts-hex" value="' + val.toUpperCase() + '" maxlength="7" />' +
          '</div>';
        var cp = row.querySelector('input[type="color"]');
        var tx = row.querySelector('input[type="text"]');
        cp.addEventListener("input", function () {
          tx.value = cp.value.toUpperCase();
          tempOverrides[f.key] = cp.value;
          applyCustomVars(tempOverrides);
          renderLiveStage();
        });
        tx.addEventListener("input", function () {
          if (isValidHex(tx.value)) {
            cp.value = tx.value;
            tempOverrides[f.key] = tx.value;
            applyCustomVars(tempOverrides);
            renderLiveStage();
          }
        });
        fields.appendChild(row);
      });
    }
  }

  function renderLiveStage() {
    var stage = el("ts-live-stage");
    if (!stage) return;
    var base = getThemeObj(previewTheme);
    var c = {
      shell: tempOverrides.shell || base.shell,
      bg: tempOverrides.bg || base.bg,
      card: tempOverrides.card || base.card,
      accent: tempOverrides.accent || base.accent,
      accent2: tempOverrides.accent2 || base.accent2,
      border: tempOverrides.border || base.border,
      ink: base.ink,
      muted: base.muted,
    };

    var content = "";
    if (previewTab === "dashboard") {
      content =
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">' +
          '<div style="background:' + c.card + ';border:1px solid ' + c.border + ';border-radius:12px;padding:12px;"><div style="font-size:10px;color:' + c.muted + ';">Ready Tools</div><div style="font-size:18px;font-weight:800;color:' + c.ink + ';margin-top:4px;">35 / 36</div></div>' +
          '<div style="background:' + c.card + ';border:1px solid ' + c.border + ';border-radius:12px;padding:12px;"><div style="font-size:10px;color:' + c.muted + ';">Focus Today</div><div style="font-size:18px;font-weight:800;color:' + c.accent + ';margin-top:4px;">50m</div></div>' +
          '<div style="background:' + c.card + ';border:1px solid ' + c.border + ';border-radius:12px;padding:12px;"><div style="font-size:10px;color:' + c.muted + ';">Cloud Uploads</div><div style="font-size:18px;font-weight:800;color:' + c.ink + ';margin-top:4px;">0 KB</div></div>' +
        '</div>' +
        '<div style="background:' + c.card + ';border:1px solid ' + c.border + ';border-radius:12px;padding:14px;display:flex;justify-content:space-between;align-items:center;">' +
          '<div><div style="font-size:13px;font-weight:700;color:' + c.ink + ';">Welcome to ' + base.name + '</div><div style="font-size:11px;color:' + c.muted + ';">All 36 tools inherit this theme automatically.</div></div>' +
          '<span style="background:linear-gradient(135deg,' + c.accent + ',' + c.accent2 + ');color:#111;padding:6px 14px;border-radius:999px;font-size:11px;font-weight:700;">Open Tool →</span>' +
        '</div>';
    } else if (previewTab === "cards") {
      content =
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
          '<div style="background:' + c.card + ';border:1px solid ' + c.border + ';border-radius:14px;padding:14px;">' +
            '<div style="font-weight:700;font-size:13px;color:' + c.ink + ';">Bulk File Renamer</div>' +
            '<div style="font-size:11px;color:' + c.muted + ';margin:4px 0 12px;">Preview &amp; rename dozens of files locally.</div>' +
            '<span style="background:' + c.accent + ';color:#111;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:700;">Open →</span>' +
          '</div>' +
          '<div style="background:' + c.card + ';border:1px solid ' + c.border + ';border-radius:14px;padding:14px;">' +
            '<div style="font-weight:700;font-size:13px;color:' + c.ink + ';">Image Compressor</div>' +
            '<div style="font-size:11px;color:' + c.muted + ';margin:4px 0 12px;">Compress photos to exact KB limits offline.</div>' +
            '<span style="background:' + c.accent2 + ';color:#111;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:700;">Open →</span>' +
          '</div>' +
        '</div>';
    } else if (previewTab === "forms") {
      content =
        '<div style="background:' + c.card + ';border:1px solid ' + c.border + ';border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px;">' +
          '<div style="font-size:11px;font-weight:600;color:' + c.muted + ';">Prefix Pattern</div>' +
          '<div style="background:' + c.bg + ';border:1.5px solid ' + c.accent + ';border-radius:9px;padding:8px 11px;font-size:12px;color:' + c.ink + ';">NeatKit_Notes_</div>' +
          '<div style="display:flex;gap:8px;align-items:center;margin-top:4px;">' +
            '<span style="width:32px;height:18px;border-radius:99px;background:' + c.accent + ';display:inline-flex;align-items:center;justify-content:flex-end;padding:2px;"><span style="width:14px;height:14px;border-radius:50%;background:#fff;"></span></span>' +
            '<span style="font-size:11.5px;color:' + c.ink + ';">Add numbering (01, 02...)</span>' +
          '</div>' +
        '</div>';
    } else {
      content =
        '<div style="background:' + c.card + ';border:1px solid ' + c.border + ';border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;font-size:11.5px;">' +
          '<div style="display:flex;justify-content:space-between;color:' + c.muted + ';font-weight:600;padding-bottom:6px;border-bottom:1px solid ' + c.border + ';"><span>Original Name</span><span>New Name</span><span>Status</span></div>' +
          '<div style="display:flex;justify-content:space-between;color:' + c.ink + ';"><span>photo.png</span><span style="font-weight:700;">NeatKit_01.png</span><span style="color:#35B77A;font-weight:700;">Ready</span></div>' +
          '<div style="display:flex;justify-content:space-between;color:' + c.ink + ';"><span>notes.pdf</span><span style="font-weight:700;">NeatKit_02.pdf</span><span style="color:#35B77A;font-weight:700;">Ready</span></div>' +
        '</div>';
    }

    stage.style.background = c.bg;
    stage.style.borderColor = c.border;
    stage.innerHTML =
      '<div class="ts-stage-shell">' +
        '<div class="ts-stage-side" style="background:' + c.shell + ';border-color:' + c.border + ';">' +
          '<div style="width:20px;height:20px;border-radius:6px;background:' + c.accent + ';margin-bottom:8px;"></div>' +
          '<div style="height:8px;border-radius:4px;background:' + c.accent + ';opacity:0.9;"></div>' +
          '<div style="height:8px;border-radius:4px;background:' + c.muted + ';opacity:0.3;"></div>' +
          '<div style="height:8px;border-radius:4px;background:' + c.muted + ';opacity:0.2;"></div>' +
        '</div>' +
        '<div class="ts-stage-main">' + content + '</div>' +
      '</div>';
  }

  function openStudio(themeId) {
    studioOpen = true;
    previewTheme = themeId || activeTheme;
    tempOverrides = (previewTheme === activeTheme) ? Object.assign({}, savedOverrides) : {};
    document.body.setAttribute("data-theme", previewTheme);
    applyCustomVars(tempOverrides);
    renderStudioControls();
    renderLiveStage();
    var m = el("ts-studio-modal");
    if (m) m.classList.add("open");
  }

  function closeStudio(revert) {
    studioOpen = false;
    var m = el("ts-studio-modal");
    if (m) m.classList.remove("open");
    if (revert) {
      document.body.setAttribute("data-theme", activeTheme);
      applyCustomVars(savedOverrides);
      document.querySelectorAll("[data-theme-pick]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-theme-pick") === activeTheme);
      });
    }
  }

  async function commitTheme(themeId, overrides) {
    activeTheme = themeId;
    savedOverrides = Object.assign({}, overrides || {});
    try {
      localStorage.setItem(STORAGE_THEME, activeTheme);
      localStorage.setItem(STORAGE_CUSTOM, JSON.stringify(savedOverrides));
    } catch (e) {}
    document.body.setAttribute("data-theme", activeTheme);
    applyCustomVars(savedOverrides);
    document.querySelectorAll("[data-theme-pick]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-theme-pick") === activeTheme);
    });
    if (api() && typeof api().update_setting === "function") {
      try { await api().update_setting("theme", activeTheme); } catch (e) {}
    }
    renderGallery();
    notify("Applied " + getThemeObj(activeTheme).name + " theme", "success");
  }

  function init() {
    loadStored();
    document.body.setAttribute("data-theme", activeTheme);
    applyCustomVars(savedOverrides);
    renderGallery();

    if (el("ts-open-studio-btn")) el("ts-open-studio-btn").addEventListener("click", function () { openStudio(activeTheme); });
    if (el("ts-close-btn")) el("ts-close-btn").addEventListener("click", function () { closeStudio(true); });
    if (el("ts-cancel-btn")) el("ts-cancel-btn").addEventListener("click", function () { closeStudio(true); });
    if (el("ts-reset-btn")) {
      el("ts-reset-btn").addEventListener("click", function () {
        tempOverrides = {};
        applyCustomVars({});
        renderStudioControls();
        renderLiveStage();
        notify("Colors reset to theme default");
      });
    }
    if (el("ts-apply-btn")) {
      el("ts-apply-btn").addEventListener("click", function () {
        commitTheme(previewTheme, tempOverrides);
        closeStudio(false);
      });
    }

    document.querySelectorAll("#ts-preview-nav [data-pview]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("#ts-preview-nav [data-pview]").forEach(function (x) { x.classList.toggle("active", x === btn); });
        previewTab = btn.getAttribute("data-pview");
        renderLiveStage();
      });
    });

    document.addEventListener("keydown", function (ev) {
      if (studioOpen && ev.key === "Escape") closeStudio(true);
    });
  }

  window.NeatKitThemeStudio = {
    open: openStudio,
    syncActive: function (themeId) {
      activeTheme = themeId;
      try { localStorage.setItem(STORAGE_THEME, themeId); } catch (e) {}
      renderGallery();
    },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
