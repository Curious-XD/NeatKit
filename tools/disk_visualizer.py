"""Wave 4 Tool: Folder Size Visualizer (ranked subfolders & largest files)."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any


def _dir_size(path: Path) -> int:
    total = 0
    for dirpath, _dirnames, filenames in os.walk(path):
        for fn in filenames:
            try:
                total += os.path.getsize(os.path.join(dirpath, fn))
            except OSError:
                pass
    return total


def analyze_folder(folder_path: str) -> dict[str, Any]:
    root = Path(folder_path)
    if not root.exists() or not root.is_dir():
        return {"ok": False, "message": "Folder not found."}

    entries: list[dict[str, Any]] = []
    total_bytes = 0
    for item in root.iterdir():
        try:
            if item.is_dir():
                sz = _dir_size(item)
                kind = "folder"
            elif item.is_file():
                sz = item.stat().st_size
                kind = "file"
            else:
                continue
            total_bytes += sz
            entries.append({"name": item.name, "kind": kind, "bytes": sz, "size_mb": round(sz / (1024 * 1024), 2)})
        except OSError:
            pass

    entries.sort(key=lambda e: e["bytes"], reverse=True)
    for e in entries:
        e["pct"] = round((e["bytes"] / total_bytes * 100), 1) if total_bytes > 0 else 0.0

    return {
        "ok": True,
        "folder": str(root),
        "total_mb": round(total_bytes / (1024 * 1024), 2),
        "items": entries[:40],
    }
