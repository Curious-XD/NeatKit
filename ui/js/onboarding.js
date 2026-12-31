(function () {
  "use strict";

  var STORAGE_DONE = "neatkit_onboarding_done_v1";
  var currentSlide = 0;

  var CATEGORIES = [
    { ico: "FF", title: "Files & Folders", desc: "Rename, organize, find duplicates, clean empty folders, and visualize disk space." },
    { ico: "IM", title: "Images", desc: "Compress to exact KB, redact screenshots, strip EXIF, crop ratios, and extract palettes." },
    { ico: "PD", title: "PDFs & Docs", desc: "Merge, split, rotate, extract text, compress, protect, and convert Markdown to PDF." },
    { ico: "TX", title: "Text Utilities", desc: "Clean messy text, strip SRT timestamps, count words, diff drafts, and save snippets." },
    { ico: "SC", title: "Study & Calc", desc: "Study Focus Timer with tasks & analytics, GPA calc, unit converter, countdown, passwords." },
    { ico: "DV", title: "Dev & Data", desc: "CSV/JSON converter, offline QR generator, regex tester, Base64/URL, timestamp & cron." },
  ];

  var STEPS = [
    { num: 1, title: "Discover Tools", body: "Open Tools from the sidebar to browse 6 organized categories, or press Ctrl+K anywhere to search by name or keyword.", tag: "Tip: Try typing '50kb' or 'duplicate' in Ctrl+K" },
    { num: 2, title: "Launch a Tool", body: "Click any flashcard to open its dedicated local workspace. Press ← Back to Tools to return instantly to your exact scroll position.", tag: "Tip: Pin favorites with ★ and tuck extras away with −" },
    { num: 3, title: "Add Your Files", body: "Inside upload tools, use Browse Files, Add Folder, drag & drop directly onto the box, or press Ctrl+V to paste copied images or text.", tag: "Tip: Image & text files show live inline previews" },
    { num: 4, title: "Configure Options", body: "Use one-click presets, modern pill toggle switches, and clean input fields. Extra controls sit neatly inside collapsible Advanced Options.", tag: "Tip: Every tool saves sensible defaults" },
    { num: 5, title: "Preview & Process", body: "Review before/after filenames, file counts, or duplicate Keep/Delete choices before applying changes. Undo rollback protects renames and sorts.", tag: "Tip: Nothing is uploaded anywhere" },
    { num: 6, title: "Access Your History", body: "Check History or click the Files Processed KPI card on the Dashboard to inspect past local batches, open output folders, or Undo.", tag: "Tip: Filter History by All Activity or File Operations" },
    { num: 7, title: "Customize NeatKit", body: "Open Settings → Preferences to explore 5 built-in themes, launch the Live Theme Studio, tweak custom HEX colors, and set startup behaviour.", tag: "Tip: Press F11 anytime for fullscreen" },
  ];

  var WHY = [
    { title: "100% Local Processing", desc: "All 35 active Python tools process your files directly on your PC." },
    { title: "Offline Access", desc: "Works completely without an internet connection, zero cloud APIs." },
    { title: "No Account Required", desc: "No sign-up, login walls, subscriptions, or telemetry." },
    { title: "All-in-One Workspace", desc: "36 registered utilities inside one fast, unified desktop window." },
    { title: "Simple Workflow", desc: "Add files, configure options, preview safely, and finish in seconds." },
    { title: "Privacy First", desc: "Zero external network imports verified across the entire backend." },
  ];

  var THEMES = [
    { id: "obsidian", name: "Obsidian Amber" },
    { id: "obsidian_pro", name: "Obsidian Pro" },
    { id: "arctic_minimal", name: "Arctic Minimal" },
    { id: "frost", name: "Frost Teal" },
    { id: "sage", name: "Sage Forest" },
  ];

  var TOTAL_SLIDES = 12; // 0: welcome, 1: capabilities, 2-8: steps, 9: why, 10: personalize, 11: done

  function el(id) { return document.getElementById(id); }
  function api() { return window.pywebview && window.pywebview.api ? window.pywebview.api : null; }

  function renderSlide() {
    var body = el("ob-body");
    var dots = el("ob-dots");
    var prevBtn = el("ob-prev-btn");
    var nextBtn = el("ob-next-btn");
    var skipBtn = el("ob-skip-btn");
    var footer = el("ob-footer");
    if (!body) return;

    // Progress dots
    if (dots) {
      var html = "";
      for (var i = 0; i < TOTAL_SLIDES; i++) {
        html += '<span class="ob-dot' + (i === currentSlide ? " active" : i < currentSlide ? " done" : "") + '"></span>';
      }
      dots.innerHTML = html;
    }

    if (prevBtn) prevBtn.style.visibility = currentSlide === 0 ? "hidden" : "visible";
    if (skipBtn) skipBtn.style.visibility = currentSlide === TOTAL_SLIDES - 1 ? "hidden" : "visible";
    if (footer) footer.style.display = (currentSlide === 0 || currentSlide === TOTAL_SLIDES - 1) ? "none" : "flex";
    if (nextBtn) nextBtn.textContent = currentSlide === TOTAL_SLIDES - 2 ? "Finish Setup →" : "Next →";

    if (currentSlide === 0) {
      body.innerHTML =
        '<div class="ob-hero">' +
          '<div class="ob-logo">N</div>' +
          '<h1 class="ob-title">Welcome to NeatKit.</h1>' +
          '<div class="ob-subtitle">Your everyday tasks. Simplified.</div>' +
          '<p class="ob-intro">NeatKit brings dozens of useful everyday utilities into one powerful desktop application. Manage files, process documents, edit images, clean text, perform calculations, and organize your workflow — all from one convenient place.</p>' +
          '<div class="btn-row" style="justify-content:center;margin-top:8px;">' +
            '<button class="btn btn-amber ob-cta" type="button" id="ob-get-started">Get Started →</button>' +
            '<button class="btn btn-light ob-cta" type="button" id="ob-explore">Explore Features</button>' +
          '</div>' +
        '</div>';
      el("ob-get-started").addEventListener("click", function () { currentSlide = 2; renderSlide(); });
      el("ob-explore").addEventListener("click", function () { currentSlide = 1; renderSlide(); });
    } else if (currentSlide === 1) {
      body.innerHTML =
        '<div class="ob-section">' +
          '<h2>What Can NeatKit Do?</h2>' +
          '<p class="ob-sec-sub">35 active tools across 6 categories, plus 1 planned tool — 100% offline.</p>' +
          '<div class="ob-grid-3">' +
            CATEGORIES.map(function (c) {
              return '<div class="ob-mini-card"><div class="ob-ico">' + c.ico + '</div><div class="ob-mc-title">' + c.title + '</div><div class="ob-mc-desc">' + c.desc + '</div></div>';
            }).join("") +
          '</div>' +
        '</div>';
    } else if (currentSlide >= 2 && currentSlide <= 8) {
      var st = STEPS[currentSlide - 2];
      body.innerHTML =
        '<div class="ob-step-view">' +
          '<span class="ob-step-pill">QUICK START · STEP ' + st.num + ' OF 7</span>' +
          '<h2>' + st.title + '</h2>' +
          '<p class="ob-step-body">' + st.body + '</p>' +
          '<div class="ob-tip-box">' + st.tag + '</div>' +
        '</div>';
    } else if (currentSlide === 9) {
      body.innerHTML =
        '<div class="ob-section">' +
          '<h2>Why NeatKit?</h2>' +
          '<p class="ob-sec-sub">Built to be fast, private, and genuinely useful every day.</p>' +
          '<div class="ob-grid-3">' +
            WHY.map(function (w) {
              return '<div class="ob-mini-card"><div class="ob-mc-title">✓ ' + w.title + '</div><div class="ob-mc-desc">' + w.desc + '</div></div>';
            }).join("") +
          '</div>' +
        '</div>';
    } else if (currentSlide === 10) {
      var curTheme = document.body.getAttribute("data-theme") || "obsidian";
      body.innerHTML =
        '<div class="ob-section">' +
          '<h2>Personalize Your Experience</h2>' +
          '<p class="ob-sec-sub">Pick your favorite theme and startup mode — you can change these anytime in Settings.</p>' +
          '<div class="ob-pref-group">' +
            '<div class="ob-pref-label">Choose Theme</div>' +
            '<div class="btn-row" style="flex-wrap:wrap;justify-content:center;">' +
              THEMES.map(function (t) {
                return '<button class="btn btn-sm ' + (t.id === curTheme ? "btn-amber" : "btn-light") + ' ob-theme-btn" type="button" data-ob-theme="' + t.id + '">' + t.name + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +
          '<div class="ob-pref-group" style="margin-top:14px;">' +
            '<div class="ob-pref-label">Launch Behaviour</div>' +
            '<div class="btn-row" style="flex-wrap:wrap;justify-content:center;">' +
              '<button class="btn btn-light btn-sm ob-launch-btn" type="button" data-ob-launch="maximized">Always Maximized</button>' +
              '<button class="btn btn-light btn-sm ob-launch-btn" type="button" data-ob-launch="fullscreen">Always Fullscreen</button>' +
              '<button class="btn btn-light btn-sm ob-launch-btn" type="button" data-ob-launch="remember">Remember Last</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      body.querySelectorAll(".ob-theme-btn").forEach(function (b) {
        b.addEventListener("click", async function () {
          var tid = b.getAttribute("data-ob-theme");
          document.body.setAttribute("data-theme", tid);
          try { localStorage.setItem("neatkit_active_theme_v1", tid); } catch (e) {}
          if (window.NeatKitThemeStudio) window.NeatKitThemeStudio.syncActive(tid);
          if (api()) try { await api().update_setting("theme", tid); } catch (e) {}
          body.querySelectorAll(".ob-theme-btn").forEach(function (x) {
            x.classList.toggle("btn-amber", x === b);
            x.classList.toggle("btn-light", x !== b);
          });
        });
      });

      body.querySelectorAll(".ob-launch-btn").forEach(function (b) {
        b.addEventListener("click", async function () {
          var lm = b.getAttribute("data-ob-launch");
          if (api()) try { await api().update_setting("launch_mode", lm); } catch (e) {}
          body.querySelectorAll(".ob-launch-btn").forEach(function (x) {
            x.classList.toggle("btn-amber", x === b);
            x.classList.toggle("btn-light", x !== b);
          });
        });
      });
    } else {
      body.innerHTML =
        '<div class="ob-hero">' +
          '<div class="ob-logo is-done">✓</div>' +
          '<h1 class="ob-title">You\'re All Set!</h1>' +
          '<p class="ob-intro">Your workspace is ready. Explore your tools and make everyday tasks easier with NeatKit.</p>' +
          '<div class="btn-row" style="justify-content:center;margin-top:8px;">' +
            '<button class="btn btn-amber ob-cta" type="button" id="ob-finish-home">Launch NeatKit →</button>' +
            '<button class="btn btn-light ob-cta" type="button" id="ob-finish-tools">Explore All Tools</button>' +
          '</div>' +
        '</div>';
      el("ob-finish-home").addEventListener("click", function () { finish(false); });
      el("ob-finish-tools").addEventListener("click", function () { finish(true); });
    }
  }

  function open(startSlide) {
    var modal = el("ob-modal");
    if (!modal) return;
    currentSlide = startSlide || 0;
    modal.classList.add("open");
    renderSlide();
  }

  function finish(goTools) {
    var modal = el("ob-modal");
    if (modal) modal.classList.remove("open");
    try { localStorage.setItem(STORAGE_DONE, "1"); } catch (e) {}
    if (api() && typeof api().update_setting === "function") {
      try { api().update_setting("onboarding_completed", true); } catch (e) {}
    }
    if (goTools) {
      var toolsBtn = document.querySelector('.nav-btn[data-view="dashboard"]');
      if (toolsBtn) toolsBtn.click();
    } else {
      var homeBtn = document.querySelector('.nav-btn[data-view="dashboard"]');
      if (homeBtn) homeBtn.click();
    }
  }

  var autoChecked = false;
  async function checkFirstLaunch() {
    if (autoChecked) return;
    autoChecked = true;
    var a = api();
    if (a && typeof a.get_bootstrap === "function") {
      try {
        var data = await a.get_bootstrap();
        var doneInState = data && data.settings && data.settings.onboarding_completed === true;
        if (!doneInState) {
          setTimeout(function () { open(0); }, 250);
        }
        return;
      } catch (e) {}
    }
    // Fallback when previewing HTML without pywebview
    var doneLocal = false;
    try { doneLocal = localStorage.getItem(STORAGE_DONE) === "1"; } catch (e) {}
    if (!doneLocal) {
      setTimeout(function () { open(0); }, 250);
    }
  }

  function init() {
    var modal = el("ob-modal");
    if (!modal) return;

    if (el("ob-skip-btn")) el("ob-skip-btn").addEventListener("click", function () { finish(false); });
    if (el("ob-prev-btn")) el("ob-prev-btn").addEventListener("click", function () {
      if (currentSlide > 0) { currentSlide -= 1; renderSlide(); }
    });
    if (el("ob-next-btn")) el("ob-next-btn").addEventListener("click", function () {
      if (currentSlide < TOTAL_SLIDES - 1) { currentSlide += 1; renderSlide(); }
      else finish(false);
    });
    if (el("open-onboarding-btn")) {
      el("open-onboarding-btn").addEventListener("click", function () { open(0); });
    }
    if (el("pref-replay-onboarding-btn")) {
      el("pref-replay-onboarding-btn").addEventListener("click", function () { open(0); });
    }

    // Wait for pywebview API so onboarding_completed is read reliably from state.json
    if (api()) {
      checkFirstLaunch();
    } else {
      window.addEventListener("pywebviewready", checkFirstLaunch, { once: true });
      setTimeout(checkFirstLaunch, 1200);
    }
  }

  window.NeatKitOnboarding = { open: open };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
