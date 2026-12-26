"""Wave 3 Tool: Empty Folder Cleaner (scan & remove empty subfolders)."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from core.storage import record_history


def scan_empty_folders(folder_path: str) -> dict[str, Any]:
    root = Path(folder_path)
    if not root.exists() or not root.is_dir():
        return {"ok": False, "message": "Folder not found.", "folders": []}

    empties: list[str] = []
    # Walk bottom-up so nested empty folders are detected accurately
    empty_set: set[str] = set()
    for dirpath, dirnames, filenames in os.walk(root, topdown=False):
        current = Path(dirpath)
        if current == root:
            continue
        if not filenames and all(str(current / d) in empty_set for d in dirnames):
            empty_set.add(str(current))
            empties.append(str(current))

    empties.sort()
    return {"ok": True, "folders": empties, "count": len(empties)}


def remove_empty_folders(folders: list[str]) -> dict[str, Any]:
    # Sort deepest first so parents become empty before removal
    ordered = sorted(folders, key=lambda p: len(Path(p).parts), reverse=True)
    removed = 0
    for raw in ordered:
        p = Path(raw)
        if p.exists() and p.is_dir():
            try:
                p.rmdir()
                removed += 1
            except OSError:
                pass
    if removed > 0:
        record_history(
            tool_id="empty_cleaner",
            title=f"Removed {removed} empty folder{'s' if removed != 1 else ''}",
            subtitle="Empty Folder Cleaner · Safe cleanup",
            status="Completed",
            badge_type="green",
            files_count=removed,
        )
    return {"ok": removed > 0, "removed": removed, "message": f"Removed {removed} empty folder(s)."}
