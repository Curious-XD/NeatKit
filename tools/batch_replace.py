"""Wave 4 Tool: Batch Find & Replace Across Text Files (preview + safe apply)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from core.storage import record_history


def preview_batch_replace(file_paths: list[str], find_text: str, replace_text: str) -> dict[str, Any]:
    if not find_text:
        return {"ok": False, "message": "Enter text to find.", "items": []}
    items: list[dict[str, Any]] = []
    total_hits = 0
    for raw in file_paths:
        p = Path(raw)
        if not p.exists() or not p.is_file():
            continue
        try:
            content = p.read_text(encoding="utf-8")
            hits = content.count(find_text)
            total_hits += hits
            items.append({"path": str(p), "name": p.name, "hits": hits, "ok": True})
        except Exception as exc:
            items.append({"path": str(p), "name": p.name, "hits": 0, "ok": False, "error": str(exc)})
    return {"ok": True, "items": items, "total_hits": total_hits}


def execute_batch_replace(file_paths: list[str], find_text: str, replace_text: str) -> dict[str, Any]:
    if not find_text:
        return {"ok": False, "message": "Enter text to find."}
    changed_files = 0
    total_replacements = 0
    for raw in file_paths:
        p = Path(raw)
        if not p.exists() or not p.is_file():
            continue
        try:
            content = p.read_text(encoding="utf-8")
            hits = content.count(find_text)
            if hits > 0:
                p.write_text(content.replace(find_text, replace_text), encoding="utf-8")
                changed_files += 1
                total_replacements += hits
        except Exception:
            pass
    if changed_files > 0:
        record_history(
            tool_id="batch_replace",
            title=f"Replaced {total_replacements} match{'es' if total_replacements != 1 else ''} in {changed_files} file(s)",
            subtitle="Batch Text File Replace",
            status="Completed",
            badge_type="green",
            files_count=changed_files,
        )
    return {
        "ok": changed_files > 0,
        "files": changed_files,
        "replacements": total_replacements,
        "message": f"Updated {changed_files} file(s) ({total_replacements} replacements).",
    }
