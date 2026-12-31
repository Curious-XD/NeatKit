"""Single source of truth for NeatKit's 35-tool roadmap (Wave 1 active, Waves 2-4 planned)."""

from __future__ import annotations

TOOLS: list[dict] = [
    # --- WAVE 1 (ACTIVE — 6 TOOLS) ---
    {"id": "desktop_organizer", "name": "Smart Desktop Organizer", "short": "DO", "category": "Files & Folders", "wave": 1, "status": "planned", "tone": "peach", "description": "Tidy Desktop clutter with per-item Keep/Move, Undo & Zone Wallpaper maker."},
    {
        "id": "bulk_renamer",
        "name": "Bulk File Renamer",
        "short": "RN",
        "category": "Files & Folders",
        "wave": 1,
        "status": "ready",
        "tone": "peach",
        "description": "Rename dozens of files by prefix, find-replace, and numbering with live preview and Undo.",
    },
    {
        "id": "image_compressor",
        "name": "Image Compressor (KB)",
        "short": "KB",
        "category": "Images",
        "wave": 1,
        "status": "ready",
        "tone": "blue",
        "description": "Compress images to exact KB limits (50 KB, 200 KB), resize, and convert JPG/PNG/WebP locally.",
    },
    {
        "id": "pdf_merge_split",
        "name": "PDF Merge & Split",
        "short": "PDF",
        "category": "PDFs & Docs",
        "wave": 1,
        "status": "ready",
        "tone": "rose",
        "description": "Combine multiple PDFs or extract specific page ranges without uploading private files.",
    },
    {
        "id": "text_cleaner",
        "name": "Messy Text Cleaner",
        "short": "TX",
        "category": "Text Tools",
        "wave": 1,
        "status": "ready",
        "tone": "green",
        "description": "Fix broken PDF copy-paste line breaks, remove duplicates, sort lines, and switch case.",
    },
    {
        "id": "focus_timer",
        "name": "Study Focus Timer",
        "short": "TM",
        "category": "Study & Calc",
        "wave": 1,
        "status": "ready",
        "tone": "amber",
        "description": "Clean Pomodoro focus timer that tracks daily study sessions and minutes offline.",
    },
    {
        "id": "csv_json_tool",
        "name": "CSV / JSON Tool",
        "short": "{}",
        "category": "Dev & Data",
        "wave": 1,
        "status": "ready",
        "tone": "purple",
        "description": "Validate, prettify, preview tables, and convert between CSV and JSON instantly.",
    },
    # --- WAVE 2 (ACTIVE — 11 TOOLS) ---
    {"id": "folder_organizer", "name": "Smart Folder Organizer", "short": "FO", "category": "Files & Folders", "wave": 2, "status": "ready", "tone": "peach", "description": "Sort Downloads folder by file type with one-click Undo."},
    {"id": "duplicate_finder", "name": "Duplicate File Finder", "short": "DF", "category": "Files & Folders", "wave": 2, "status": "ready", "tone": "peach", "description": "Find exact duplicates safely using SHA-256 hashes."},
    {"id": "screenshot_redactor", "name": "Screenshot Redactor", "short": "SR", "category": "Images", "wave": 2, "status": "ready", "tone": "blue", "description": "Draw black-out boxes over private info in screenshots locally."},
    {"id": "images_to_pdf", "name": "Images to Single PDF", "short": "IP", "category": "Images", "wave": 2, "status": "ready", "tone": "blue", "description": "Turn multiple photos into one clean printable PDF."},
    {"id": "pdf_rotator", "name": "PDF Page Rotator", "short": "PR", "category": "PDFs & Docs", "wave": 2, "status": "ready", "tone": "rose", "description": "Fix upside-down or sideways scanned PDF pages."},
    {"id": "pdf_text_extractor", "name": "PDF Text Extractor", "short": "PE", "category": "PDFs & Docs", "wave": 2, "status": "ready", "tone": "rose", "description": "Pull clean plain text from PDFs for studying."},
    {"id": "srt_cleaner", "name": "Subtitle (.srt) Cleaner", "short": "ST", "category": "Text Tools", "wave": 2, "status": "ready", "tone": "green", "description": "Strip timestamps from subtitles into readable notes."},
    {"id": "word_counter", "name": "Word & Reading Counter", "short": "WC", "category": "Text Tools", "wave": 2, "status": "ready", "tone": "green", "description": "Live word, character, sentence, and reading time stats."},
    {"id": "gpa_calculator", "name": "Percentage & GPA Calc", "short": "GP", "category": "Study & Calc", "wave": 2, "status": "ready", "tone": "amber", "description": "Weighted grades, target score, and GST/discount math."},
    {"id": "unit_converter", "name": "Unit & Data Converter", "short": "UC", "category": "Study & Calc", "wave": 2, "status": "ready", "tone": "amber", "description": "Length, weight, temp, speed, and KB/MB/GB/GiB."},
    {"id": "qr_generator", "name": "Offline QR Generator", "short": "QR", "category": "Dev & Data", "wave": 2, "status": "ready", "tone": "purple", "description": "Generate clean QR codes for links or Wi-Fi locally."},
    # --- WAVE 3 (ACTIVE — 12 TOOLS) ---
    {"id": "hash_verifier", "name": "File Hash Verifier", "short": "HV", "category": "Files & Folders", "wave": 3, "status": "ready", "tone": "peach", "description": "Calculate and compare SHA-256 / MD5 checksums."},
    {"id": "empty_cleaner", "name": "Empty Folder Cleaner", "short": "EC", "category": "Files & Folders", "wave": 3, "status": "ready", "tone": "peach", "description": "Remove leftover empty folders in one click."},
    {"id": "exif_stripper", "name": "Metadata (EXIF) Stripper", "short": "EX", "category": "Images", "wave": 3, "status": "ready", "tone": "blue", "description": "Remove GPS location and camera metadata from photos."},
    {"id": "social_cropper", "name": "Aspect Ratio Cropper", "short": "AC", "category": "Images", "wave": 3, "status": "ready", "tone": "blue", "description": "Preset crops for 16:9, 9:16, square, and ID photos."},
    {"id": "pdf_compressor", "name": "Local PDF Compressor", "short": "PC", "category": "PDFs & Docs", "wave": 3, "status": "ready", "tone": "rose", "description": "Shrink oversized PDFs for portal uploads."},
    {"id": "pdf_protect", "name": "PDF Protect / Unlock", "short": "PL", "category": "PDFs & Docs", "wave": 3, "status": "ready", "tone": "rose", "description": "Add or remove passwords on PDFs you own."},
    {"id": "text_diff", "name": "Side-by-Side Diff Checker", "short": "TD", "category": "Text Tools", "wave": 3, "status": "ready", "tone": "green", "description": "Compare two drafts and highlight exact differences."},
    {"id": "snippet_vault", "name": "Quick Snippet Vault", "short": "SV", "category": "Text Tools", "wave": 3, "status": "ready", "tone": "green", "description": "Save reusable replies/text snippets for 1-click copy."},
    {"id": "date_countdown", "name": "Date & Deadline Countdown", "short": "DC", "category": "Study & Calc", "wave": 3, "status": "ready", "tone": "amber", "description": "Track days left until exams, deadlines, or events."},
    {"id": "bill_splitter", "name": "Bill & Expense Splitter", "short": "BS", "category": "Study & Calc", "wave": 3, "status": "ready", "tone": "amber", "description": "Split shared expenses fairly without spreadsheets."},
    {"id": "regex_tester", "name": "Visual Regex Tester", "short": "RX", "category": "Dev & Data", "wave": 3, "status": "ready", "tone": "purple", "description": "Test patterns live with plain-English presets."},
    {"id": "base64_url", "name": "Base64 / URL Encoder", "short": "B64", "category": "Dev & Data", "wave": 3, "status": "ready", "tone": "purple", "description": "Instant offline encode and decode helper."},
    # --- WAVE 4 (ACTIVE — 6 TOOLS) ---
    {"id": "disk_visualizer", "name": "Folder Size Visualizer", "short": "DS", "category": "Files & Folders", "wave": 4, "status": "ready", "tone": "peach", "description": "See which subfolders are eating disk space."},
    {"id": "color_picker", "name": "Palette Extractor", "short": "CP", "category": "Images", "wave": 4, "status": "ready", "tone": "blue", "description": "Extract clean HEX/RGB palettes from any image."},
    {"id": "md_to_pdf", "name": "Markdown to PDF Notes", "short": "MD", "category": "PDFs & Docs", "wave": 4, "status": "ready", "tone": "rose", "description": "Turn Markdown study notes into printable PDFs."},
    {"id": "batch_replace", "name": "Batch Text File Replace", "short": "BR", "category": "Text Tools", "wave": 4, "status": "ready", "tone": "green", "description": "Find and replace across multiple text files at once."},
    {"id": "password_gen", "name": "Offline Password Generator", "short": "PW", "category": "Study & Calc", "wave": 4, "status": "ready", "tone": "amber", "description": "Generate strong local passwords & passphrases."},
    {"id": "timestamp_cron", "name": "Timestamp & Cron Helper", "short": "CR", "category": "Dev & Data", "wave": 4, "status": "ready", "tone": "purple", "description": "Convert Unix timestamps & explain cron schedules."},
]

CATEGORIES = [
    "PDFs & Docs",
    "Images",
    "Files & Folders",
    "Study & Calc",
    "Text Tools",
    "Dev & Data",
]


def get_tool(tool_id: str) -> dict | None:
    for tool in TOOLS:
        if tool["id"] == tool_id:
            return tool
    return None


def get_category_counts() -> list[dict]:
    colors = {
        "Files & Folders": "#ff8a24",
        "Images": "#facc15",
        "PDFs & Docs": "#17171a",
        "Text Tools": "#16a34a",
        "Study & Calc": "#9ca3af",
        "Dev & Data": "#d4d4d8",
    }
    return [
        {
            "name": cat,
            "count": sum(1 for t in TOOLS if t["category"] == cat),
            "color": colors.get(cat, "#a1a1aa"),
        }
        for cat in CATEGORIES
    ]
