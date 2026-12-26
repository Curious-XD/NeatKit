"""Wave 2 Tool: Duplicate File Finder (SHA-256 exact hash scan)."""

from __future__ import annotations

import hashlib
import re
from pathlib import Path
from typing import Any

from core.storage import record_history

_COPY_PATTERN_RE = re.compile(r"(\(\d+\)|[-_\s]+copy(\s*\d*)?$|\bcopy of\b)", re.IGNORECASE)


def _original_sort_key(path: Path) -> tuple[int, int, int, str]:
    """Rank likely originals before copies like 'image (1).png' or 'image - Copy.png'."""
    name = path.stem
    is_copy = 1 if _COPY_PATTERN_RE.search(name) else 0
    return (is_copy, len(name), len(str(path)), str(path).lower())


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        while True:
            chunk = fh.read(65536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def scan_duplicates(folder_path: str, recursive: bool = True) -> dict[str, Any]:
    root = Path(folder_path)
    if not root.exists() or not root.is_dir():
        return {"ok": False, "message": "Folder not found."}

    by_size: dict[int, list[Path]] = {}
    walker = root.rglob("*") if recursive else root.iterdir()
    for p in walker:
        if p.is_file():
            try:
                sz = p.stat().st_size
                if sz > 0:
                    by_size.setdefault(sz, []).append(p)
            except OSError:
                pass

    groups: list[dict[str, Any]] = []
    wasted_bytes = 0
    for sz, paths in by_size.items():
        if len(paths) < 2:
            continue
        by_hash: dict[str, list[Path]] = {}
        for p in paths:
            try:
                digest = _sha256(p)
                by_hash.setdefault(digest, []).append(p)
            except OSError:
                pass
        for digest, dupes in by_hash.items():
            if len(dupes) < 2:
                continue
            wasted = sz * (len(dupes) - 1)
            wasted_bytes += wasted
            sorted_dupes = sorted(dupes, key=_original_sort_key)
            groups.append({
                "hash": digest[:12],
                "size_kb": round(sz / 1024, 1),
                "wasted_kb": round(wasted / 1024, 1),
                "files": [
                    {
                        "name": d.name,
                        "path": str(d),
                        "is_copy": bool(_COPY_PATTERN_RE.search(d.stem)),
                        "is_original_pick": idx == 0,
                    }
                    for idx, d in enumerate(sorted_dupes)
                ],
            })

    groups.sort(key=lambda g: g["wasted_kb"], reverse=True)
    return {
        "ok": True,
        "groups": groups[:80],
        "group_count": len(groups),
        "wasted_mb": round(wasted_bytes / (1024 * 1024), 2),
    }


def delete_duplicate_files(paths: list[str]) -> dict[str, Any]:
    deleted = 0
    for raw in paths:
        p = Path(raw)
        if p.exists() and p.is_file():
            try:
                p.unlink()
                deleted += 1
            except OSError:
                pass
    if deleted > 0:
        record_history(
            tool_id="duplicate_finder",
            title=f"Removed {deleted} duplicate file{'s' if deleted != 1 else ''}",
            subtitle="Duplicate File Finder · Freed disk space",
            status="Completed",
            badge_type="green",
            files_count=deleted,
        )
    return {"ok": deleted > 0, "deleted": deleted, "message": f"Deleted {deleted} duplicate file(s)."}
