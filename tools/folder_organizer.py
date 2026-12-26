"""Wave 2 Tool: Smart Folder Organizer (preview + move by file type + 1-click Undo)."""

from __future__ import annotations

import shutil
from datetime import datetime
from pathlib import Path
from typing import Any

from core.storage import load_state, record_history, save_state

EXT_GROUPS: dict[str, set[str]] = {
    "Images": {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".svg", ".ico", ".heic"},
    "PDFs": {".pdf"},
    "Documents": {".doc", ".docx", ".txt", ".md", ".rtf", ".odt", ".ppt", ".pptx", ".xls", ".xlsx", ".csv"},
    "Videos": {".mp4", ".mkv", ".mov", ".avi", ".webm"},
    "Audio": {".mp3", ".wav", ".m4a", ".flac", ".ogg", ".aac"},
    "Archives": {".zip", ".rar", ".7z", ".tar", ".gz"},
    "Installers": {".exe", ".msi", ".msix"},
    "Code": {".py", ".js", ".ts", ".html", ".css", ".json", ".xml", ".sql", ".bat", ".sh"},
}


def _category_for(ext: str) -> str:
    low = ext.lower()
    for folder, exts in EXT_GROUPS.items():
        if low in exts:
            return folder
    return "Others"


def _unique_dest(dest: Path) -> Path:
    if not dest.exists():
        return dest
    stem, suffix = dest.stem, dest.suffix
    i = 1
    while True:
        cand = dest.with_name(f"{stem}_{i}{suffix}")
        if not cand.exists():
            return cand
        i += 1


def preview_organize(folder_path: str) -> dict[str, Any]:
    root = Path(folder_path)
    if not root.exists() or not root.is_dir():
        return {"ok": False, "message": "Folder not found.", "items": []}

    items: list[dict[str, str]] = []
    counts: dict[str, int] = {}
    for entry in sorted(root.iterdir()):
        if not entry.is_file():
            continue
        cat = _category_for(entry.suffix)
        counts[cat] = counts.get(cat, 0) + 1
        items.append({"name": entry.name, "path": str(entry), "category": cat})

    return {"ok": True, "folder": str(root), "items": items, "counts": counts}


def execute_organize(folder_path: str) -> dict[str, Any]:
    plan = preview_organize(folder_path)
    if not plan["ok"]:
        return plan
    items = plan["items"]
    if not items:
        return {"ok": False, "message": "No loose files found in this folder."}

    root = Path(folder_path)
    moved_pairs: list[dict[str, str]] = []
    for item in items:
        src = Path(item["path"])
        if not src.exists():
            continue
        target_dir = root / item["category"]
        target_dir.mkdir(exist_ok=True)
        dst = _unique_dest(target_dir / src.name)
        try:
            shutil.move(str(src), str(dst))
            moved_pairs.append({"old_path": str(src), "new_path": str(dst)})
        except OSError:
            pass

    if not moved_pairs:
        return {"ok": False, "message": "No files could be moved."}

    batch_id = f"fo_{int(datetime.now().timestamp() * 1000)}"
    state = load_state()
    if state["settings"].get("keep_undo_log", True):
        state["undo_batches"].insert(0, {"id": batch_id, "pairs": moved_pairs})
        state["undo_batches"] = state["undo_batches"][:25]
        save_state(state)
    else:
        batch_id = ""

    record_history(
        tool_id="folder_organizer",
        title=f"Organized {len(moved_pairs)} file{'s' if len(moved_pairs) != 1 else ''}",
        subtitle=f"Smart Folder Organizer · {root.name}",
        status="Completed",
        badge_type="green",
        files_count=len(moved_pairs),
        output_path=str(root),
        undo_batch_id=batch_id,
    )

    return {
        "ok": True,
        "message": f"Sorted {len(moved_pairs)} files into category folders.",
        "moved": len(moved_pairs),
        "batch_id": batch_id,
    }
