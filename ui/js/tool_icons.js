/* NeatKit — 36 custom vector SVG tool logos (100% offline, crisp at any DPI) */
(function () {
  "use strict";

  var W = 'width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"';

  var ICONS = {
    /* --- PDFs & Docs (6) --- */
    pdf_merge_split:
      '<svg ' + W + '>' +
      '<path d="M5 6a2 2 0 0 1 2-2h7l4 4v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6z" fill="#ef4444"/>' +
      '<path d="M16 12h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V14a2 2 0 0 1 2-2z" fill="#fee2e2" stroke="#dc2626" stroke-width="1.6"/>' +
      '<path d="M10 15h8m0 0-2.5-2.5M18 15l-2.5 2.5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M19 21h4m-4 3h4" stroke="#dc2626" stroke-width="1.6" stroke-linecap="round"/>' +
      '</svg>',

    pdf_rotator:
      '<svg ' + W + '>' +
      '<path d="M6 5a2 2 0 0 1 2-2h8l5 5v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5z" fill="#ef4444"/>' +
      '<path d="M16 3v5h5" fill="#fca5a5"/>' +
      '<path d="M23.5 18a6 6 0 1 1-1.7-4.2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M22.5 10.8v3.4h-3.4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    pdf_text_extractor:
      '<svg ' + W + '>' +
      '<path d="M6 4a2 2 0 0 1 2-2h10l6 6v20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4z" fill="#f8fafc" stroke="#334155" stroke-width="1.8"/>' +
      '<path d="M18 2v6h6" fill="#cbd5e1"/>' +
      '<rect x="9" y="10" width="9" height="2.2" rx="1.1" fill="#475569"/>' +
      '<rect x="9" y="14.5" width="6" height="2.2" rx="1.1" fill="#64748b"/>' +
      '<path d="M15 20h10M20 20v7.5" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>' +
      '</svg>',

    pdf_compressor:
      '<svg ' + W + '>' +
      '<path d="M16 4v8m0 0-4-4m4 4 4-4" stroke="#ef4444" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M6 25l6-6m0 0H7m5 0v5" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M26 25l-6-6m0 0h5m-5 0v5" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="7" y="13.5" width="18" height="3" rx="1.5" fill="#dc2626"/>' +
      '</svg>',

    pdf_protect:
      '<svg ' + W + '>' +
      '<path d="M10 14v-3.5a6 6 0 0 1 12 0V14" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="6" y="13.5" width="20" height="14" rx="3.5" fill="#f59e0b"/>' +
      '<circle cx="16" cy="20" r="2.2" fill="#1e293b"/>' +
      '<path d="M16 21.5v3" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>' +
      '</svg>',

    md_to_pdf:
      '<svg ' + W + '>' +
      '<path d="M6 4a2 2 0 0 1 2-2h10l6 6v20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4z" fill="#f8fafc" stroke="#334155" stroke-width="1.6"/>' +
      '<path d="M18 2v6h6" fill="#cbd5e1"/>' +
      '<rect x="7" y="13" width="18" height="11" rx="2.5" fill="#2563eb"/>' +
      '<path d="M10.5 21.5v-6l3 3.5 3-3.5v6M20.5 15.5v6m0 0-2-2m2 2 2-2" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    /* --- Images (6) --- */
    image_compressor:
      '<svg ' + W + '>' +
      '<rect x="4" y="6" width="24" height="20" rx="3.5" fill="#2563eb"/>' +
      '<rect x="7" y="9" width="18" height="14" rx="2" fill="#60a5fa"/>' +
      '<circle cx="12" cy="13.5" r="2" fill="#fef08a"/>' +
      '<path d="M7.5 22l5-5 3.5 3.5 3-2.5 5.5 4H7.5z" fill="#1e40af"/>' +
      '</svg>',

    screenshot_redactor:
      '<svg ' + W + '>' +
      '<path d="M9 3v20a2 2 0 0 0 2 2h18" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M3 9h20a2 2 0 0 1 2 2v18" stroke="#475569" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="12" y="12" width="10" height="10" rx="2" fill="#0f172a"/>' +
      '</svg>',

    images_to_pdf:
      '<svg ' + W + '>' +
      '<rect x="4" y="7" width="17" height="15" rx="2.5" fill="#2563eb"/>' +
      '<circle cx="9" cy="12" r="1.6" fill="#fef08a"/>' +
      '<path d="M5.5 20l4.5-4.5 3 2.8 3-2.4 3.5 4.1H5.5z" fill="#93c5fd"/>' +
      '<rect x="11" y="11" width="17" height="15" rx="2.5" fill="#ef4444" stroke="#fff" stroke-width="1.6"/>' +
      '<path d="M13 23.5l4.2-4 2.8 2.6 2.8-2.2 3.2 3.6H13z" fill="#fecaca"/>' +
      '</svg>',

    exif_stripper:
      '<svg ' + W + '>' +
      '<rect x="3" y="6" width="22" height="18" rx="3" fill="#3b82f6"/>' +
      '<circle cx="9" cy="12" r="2" fill="#fef08a"/>' +
      '<path d="M4.5 22l5.5-5.5 4 3.5 4-3.5 5 5.5H4.5z" fill="#10b981"/>' +
      '<circle cx="24" cy="22" r="6" fill="#fff" stroke="#ef4444" stroke-width="2.2"/>' +
      '<path d="M20 26l8-8" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round"/>' +
      '</svg>',

    social_cropper:
      '<svg ' + W + '>' +
      '<path d="M9 4v18a2 2 0 0 0 2 2h17" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M4 9h18a2 2 0 0 1 2 2v17" stroke="#475569" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M22 16l6 4-6 4v-8z" fill="#f59e0b"/>' +
      '</svg>',

    color_picker:
      '<svg ' + W + '>' +
      '<path d="M16 4C9.4 4 4 8.9 4 15c0 5.4 4.2 10 9.6 10.6 1.8.2 3.1-1.3 2.7-3-.3-1.2.4-2.5 1.7-2.6h2.8C24.9 20 28 17 28 13.2 28 8 22.6 4 16 4z" fill="#fbbf24"/>' +
      '<circle cx="10.5" cy="14" r="2.3" fill="#ef4444"/>' +
      '<circle cx="14.5" cy="9.5" r="2.2" fill="#3b82f6"/>' +
      '<circle cx="20.5" cy="10.2" r="2.2" fill="#10b981"/>' +
      '<circle cx="22.8" cy="15.2" r="2" fill="#8b5cf6"/>' +
      '<circle cx="12.2" cy="20" r="1.8" fill="#1e293b"/>' +
      '</svg>',

    /* --- Files & Folders (7) --- */
    desktop_organizer:
      '<svg ' + W + '>' +
      '<rect x="3" y="6" width="22" height="15" rx="2.5" fill="#64748b"/>' +
      '<rect x="5.5" y="8.5" width="17" height="10" rx="1.2" fill="#e2e8f0"/>' +
      '<path d="M11 21v4m6-4v4m-8 0h10" stroke="#475569" stroke-width="2.2" stroke-linecap="round"/>' +
      '<circle cx="24" cy="21" r="5.5" fill="#f59e0b" stroke="#fff" stroke-width="1.4"/>' +
      '<path d="M24 18.2V21l2 1.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' +
      '</svg>',

    bulk_renamer:
      '<svg ' + W + '>' +
      '<rect x="5" y="4" width="18" height="24" rx="3" fill="#2563eb"/>' +
      '<path d="M9 11h10M9 15.5h6M9 20h4" stroke="#bfdbfe" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M24.8 13.2a2.1 2.1 0 0 1 0 3l-8.4 8.4-4 .9.9-4 8.4-8.4a2.1 2.1 0 0 1 3 0z" fill="#fbbf24" stroke="#1e293b" stroke-width="1.3"/>' +
      '</svg>',

    folder_organizer:
      '<svg ' + W + '>' +
      '<path d="M3 9a2.5 2.5 0 0 1 2.5-2.5h6l2.5 3H26.5A2.5 2.5 0 0 1 29 12v12.5A2.5 2.5 0 0 1 26.5 27h-21A2.5 2.5 0 0 1 3 24.5V9z" fill="#f59e0b"/>' +
      '<circle cx="21" cy="20" r="4.8" fill="#1e293b" stroke="#fef3c7" stroke-width="1.5"/>' +
      '<circle cx="21" cy="20" r="1.8" fill="#f59e0b"/>' +
      '</svg>',

    duplicate_finder:
      '<svg ' + W + '>' +
      '<path d="M5 7a2 2 0 0 1 2-2h9l4 4v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7z" fill="#94a3b8"/>' +
      '<path d="M12 11a2 2 0 0 1 2-2h9l4 4v12a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V11z" fill="#f1f5f9" stroke="#475569" stroke-width="1.6"/>' +
      '<path d="M16 17h7m-7 4h5" stroke="#475569" stroke-width="1.8" stroke-linecap="round"/>' +
      '</svg>',

    hash_verifier:
      '<svg ' + W + '>' +
      '<path d="M16 3l11 4.2v7.8c0 7-4.7 11.8-11 14-6.3-2.2-11-7-11-14V7.2L16 3z" fill="#10b981"/>' +
      '<path d="M11 16.2l3.4 3.4L21.5 12" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    empty_cleaner:
      '<svg ' + W + '>' +
      '<path d="M25 4L14.5 14.5" stroke="#92400e" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M11.5 13.5l7 7-5.5 7.5H6l-2-5 7.5-9.5z" fill="#f59e0b"/>' +
      '<path d="M9 22l2 4.5M12.5 19.5l2.5 6" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>' +
      '</svg>',

    disk_visualizer:
      '<svg ' + W + '>' +
      '<path d="M3 9a2.5 2.5 0 0 1 2.5-2.5h6l2.5 3H25.5A2.5 2.5 0 0 1 28 12v12.5A2.5 2.5 0 0 1 25.5 27h-20A2.5 2.5 0 0 1 3 24.5V9z" fill="#f59e0b"/>' +
      '<rect x="15" y="18" width="3.5" height="9" rx="1" fill="#38bdf8"/>' +
      '<rect x="20" y="14" width="3.5" height="13" rx="1" fill="#2563eb"/>' +
      '<rect x="25" y="10" width="3.5" height="17" rx="1" fill="#1d4ed8"/>' +
      '</svg>',

    /* --- Study & Calc (6) --- */
    focus_timer:
      '<svg ' + W + '>' +
      '<rect x="12.5" y="3" width="7" height="2.8" rx="1.4" fill="#d97706"/>' +
      '<circle cx="16" cy="17.5" r="10.5" fill="#1e293b" stroke="#f59e0b" stroke-width="2.8"/>' +
      '<path d="M16 11v6.5l4.2 2.5" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    gpa_calculator:
      '<svg ' + W + '>' +
      '<rect x="6" y="3" width="20" height="26" rx="3.5" fill="#334155"/>' +
      '<rect x="9.5" y="6.5" width="13" height="6" rx="1.5" fill="#bae6fd"/>' +
      '<circle cx="11.5" cy="17" r="1.6" fill="#cbd5e1"/>' +
      '<circle cx="16" cy="17" r="1.6" fill="#cbd5e1"/>' +
      '<circle cx="20.5" cy="17" r="1.6" fill="#f59e0b"/>' +
      '<circle cx="11.5" cy="22" r="1.6" fill="#cbd5e1"/>' +
      '<circle cx="16" cy="22" r="1.6" fill="#cbd5e1"/>' +
      '<rect x="19" y="20.4" width="3.5" height="4.8" rx="1.2" fill="#f59e0b"/>' +
      '</svg>',

    unit_converter:
      '<svg ' + W + '>' +
      '<path d="M7 12h17m0 0-4.5-4.5M24 12l-4.5 4.5" stroke="#f59e0b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M25 21H8m0 0 4.5-4.5M8 21l4.5 4.5" stroke="#2563eb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    date_countdown:
      '<svg ' + W + '>' +
      '<rect x="4" y="6" width="24" height="22" rx="3.5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.6"/>' +
      '<path d="M4 9.5A3.5 3.5 0 0 1 7.5 6h17A3.5 3.5 0 0 1 28 9.5V13H4V9.5z" fill="#ef4444"/>' +
      '<rect x="9" y="3.5" width="3" height="5" rx="1.5" fill="#991b1b"/>' +
      '<rect x="20" y="3.5" width="3" height="5" rx="1.5" fill="#991b1b"/>' +
      '<rect x="9" y="16.5" width="3.5" height="3.5" rx="1" fill="#64748b"/>' +
      '<rect x="14.2" y="16.5" width="3.5" height="3.5" rx="1" fill="#f59e0b"/>' +
      '<rect x="19.5" y="16.5" width="3.5" height="3.5" rx="1" fill="#64748b"/>' +
      '<rect x="9" y="21.8" width="3.5" height="3.5" rx="1" fill="#cbd5e1"/>' +
      '<rect x="14.2" y="21.8" width="3.5" height="3.5" rx="1" fill="#cbd5e1"/>' +
      '</svg>',

    bill_splitter:
      '<svg ' + W + '>' +
      '<ellipse cx="12" cy="21" rx="7" ry="4" fill="#d97706"/>' +
      '<ellipse cx="12" cy="18" rx="7" ry="4" fill="#fbbf24"/>' +
      '<ellipse cx="20" cy="16" rx="7" ry="4" fill="#d97706"/>' +
      '<ellipse cx="20" cy="12" rx="7" ry="4" fill="#fbbf24"/>' +
      '<ellipse cx="20" cy="9" rx="7" ry="3.5" fill="#fde047"/>' +
      '</svg>',

    password_gen:
      '<svg ' + W + '>' +
      '<path d="M10.5 14v-3.5a5.5 5.5 0 0 1 11 0V14" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="6" y="13.5" width="20" height="14.5" rx="3.5" fill="#f59e0b"/>' +
      '<circle cx="16" cy="20" r="2.2" fill="#1e293b"/>' +
      '<path d="M16 21.8v3" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>' +
      '</svg>',

    /* --- Text Tools (6) --- */
    text_cleaner:
      '<svg ' + W + '>' +
      '<path d="M25 4L14.5 14.5" stroke="#92400e" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M11.5 13.5l7 7-5.5 7.5H6l-2-5 7.5-9.5z" fill="#f59e0b"/>' +
      '<path d="M9 22l2 4.5M12.5 19.5l2.5 6" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>' +
      '</svg>',

    srt_cleaner:
      '<svg ' + W + '>' +
      '<path d="M5 8h16M5 14h12M5 20h10M5 25h7" stroke="#334155" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M20 13l8 5-8 5V13z" fill="#f59e0b"/>' +
      '</svg>',

    word_counter:
      '<svg ' + W + '>' +
      '<rect x="3" y="5" width="26" height="22" rx="4" fill="#dbeafe"/>' +
      '<text x="16" y="21.5" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="14" font-weight="800" fill="#2563eb">Aa</text>' +
      '</svg>',

    text_diff:
      '<svg ' + W + '>' +
      '<rect x="4" y="6" width="11" height="20" rx="2.5" fill="#2563eb"/>' +
      '<path d="M7 12h5M7 16h5M7 20h3" stroke="#bfdbfe" stroke-width="1.8" stroke-linecap="round"/>' +
      '<rect x="17" y="6" width="11" height="20" rx="2.5" fill="#ef4444"/>' +
      '<path d="M20 12h5M20 16h5M20 20h3" stroke="#fecaca" stroke-width="1.8" stroke-linecap="round"/>' +
      '</svg>',

    snippet_vault:
      '<svg ' + W + '>' +
      '<rect x="5" y="4" width="19" height="24" rx="3" fill="#2563eb"/>' +
      '<path d="M9 11h10M9 15.5h7M9 20h5" stroke="#bfdbfe" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="24" cy="22" r="5.5" fill="#f59e0b" stroke="#fff" stroke-width="1.5"/>' +
      '<path d="M21.8 22l1.6 1.6 3-3" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    batch_replace:
      '<svg ' + W + '>' +
      '<path d="M24 13a8.5 8.5 0 0 0-14.6-4.2L7 11" stroke="#2563eb" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M7 6.5V11h4.5" stroke="#2563eb" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M8 19a8.5 8.5 0 0 0 14.6 4.2L25 21" stroke="#3b82f6" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M25 25.5V21h-4.5" stroke="#3b82f6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    /* --- Dev & Data (5) --- */
    csv_json_tool:
      '<svg ' + W + '>' +
      '<path d="M12 6c-2.5 0-3.5 1.5-3.5 3.8v3c0 1.6-.9 2.7-2.5 3.2 1.6.5 2.5 1.6 2.5 3.2v3c0 2.3 1 3.8 3.5 3.8" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M20 6c2.5 0 3.5 1.5 3.5 3.8v3c0 1.6.9 2.7 2.5 3.2-1.6.5-2.5 1.6-2.5 3.2v3c0 2.3-1 3.8-3.5 3.8" stroke="#475569" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    qr_generator:
      '<svg ' + W + '>' +
      '<rect x="4" y="4" width="10" height="10" rx="1.8" stroke="#0f172a" stroke-width="2.4"/>' +
      '<rect x="7.5" y="7.5" width="3" height="3" fill="#0f172a"/>' +
      '<rect x="18" y="4" width="10" height="10" rx="1.8" stroke="#0f172a" stroke-width="2.4"/>' +
      '<rect x="21.5" y="7.5" width="3" height="3" fill="#0f172a"/>' +
      '<rect x="4" y="18" width="10" height="10" rx="1.8" stroke="#0f172a" stroke-width="2.4"/>' +
      '<rect x="7.5" y="21.5" width="3" height="3" fill="#0f172a"/>' +
      '<rect x="18" y="18" width="3.5" height="3.5" fill="#0f172a"/>' +
      '<rect x="24.5" y="18" width="3.5" height="3.5" fill="#0f172a"/>' +
      '<rect x="21" y="21.5" width="3.5" height="3.5" fill="#f59e0b"/>' +
      '<rect x="18" y="24.5" width="3.5" height="3.5" fill="#0f172a"/>' +
      '<rect x="24.5" y="24.5" width="3.5" height="3.5" fill="#0f172a"/>' +
      '</svg>',

    regex_tester:
      '<svg ' + W + '>' +
      '<circle cx="14" cy="14" r="8.5" stroke="#2563eb" stroke-width="3.2" fill="#dbeafe"/>' +
      '<path d="M20.5 20.5L28 28" stroke="#1d4ed8" stroke-width="3.6" stroke-linecap="round"/>' +
      '</svg>',

    base64_url:
      '<svg ' + W + '>' +
      '<path d="M10.5 10L4.5 16l6 6" stroke="#2563eb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M21.5 10l6 6-6 6" stroke="#2563eb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M18.2 7l-4.4 18" stroke="#60a5fa" stroke-width="2.8" stroke-linecap="round"/>' +
      '</svg>',

    timestamp_cron:
      '<svg ' + W + '>' +
      '<circle cx="16" cy="16" r="11.5" fill="#e2e8f0" stroke="#334155" stroke-width="2.6"/>' +
      '<path d="M16 9.5V16l4.8 3" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="16" cy="16" r="1.8" fill="#f59e0b"/>' +
      '</svg>',
  };

  window.NeatKitIcons = {
    get: function (id, fallback) {
      return ICONS[id] || fallback || "•";
    },
    has: function (id) {
      return !!ICONS[id];
    },
    count: Object.keys(ICONS).length,
  };
})();
