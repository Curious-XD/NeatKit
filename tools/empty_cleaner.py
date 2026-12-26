"""Wave 3 Tool: Empty Folder Cleaner (scan & remove empty subfolders)."""

from __future__ import annotations

import os
from datetime import datetime
from pathlib import Path
from typing import Any

from core.storage import load_state, record_history, save_state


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
    removed_paths: list[str] = []
    failed: list[dict[str, str]] = []

    for raw in ordered:
        p = Path(raw)
        if not p.exists() or not p.is_dir():
            failed.append({"path": str(raw), "error": "Folder not found"})
            continue
        # Revalidate immediately before deleting — NEVER remove non-empty directories
        try:
            if any(p.iterdir()):
                failed.append({"path": str(p), "error": "Folder is not empty"})
                continue
            p.rmdir()
            removed_paths.append(str(p))
        except OSError as exc:
            failed.append({"path": str(p), "error": str(exc)})

    manifest_id = ""
    if removed_paths:
        manifest_id = f"ec_{int(datetime.now().timestamp() * 1000)}"
        state = load_state()
        manifests = state.get("empty_folder_manifests", [])
        manifests.insert(0, {
            "id": manifest_id,
            "timestamp": datetime.now().isoformat(),
            "folders": removed_paths,
            "restored": False,
        })
        state["empty_folder_manifests"] = manifests[:20]
        save_state(state)

        record_history(
            tool_id="empty_cleaner",
            title=f"Removed {len(removed_paths)} empty folder{'s' if len(removed_paths) != 1 else ''}",
            subtitle="Empty Folder Cleaner · Safe cleanup (restorable)",
            status="Completed",
            badge_type="green",
            files_count=len(removed_paths),
            undo_batch_id=manifest_id,
        )

    msg = f"Removed {len(removed_paths)} empty folder(s)."
    if failed:
        msg += f" {len(failed)} skipped/failed."
    return {
        "ok": len(removed_paths) > 0,
        "removed": len(removed_paths),
        "removed_paths": removed_paths,
        "manifest_id": manifest_id,
        "failed": failed,
        "message": msg,
    }


def restore_empty_folders(manifest_id: str = "") -> dict[str, Any]:
    """Recreate removed empty folder structures from a saved manifest."""
    state = load_state()
    manifests = state.get("empty_folder_manifests", [])
    if not manifests:
        return {"ok": False, "restored": 0, "message": "No empty-folder cleanup manifests found."}

    target = None
    if manifest_id:
        for m in manifests:
            if m.get("id") == manifest_id:
                target = m
                break
    else:
        for m in manifests:
            if not m.get("restored"):
                target = m
                break

    if not target:
        return {"ok": False, "restored": 0, "message": "Cleanup manifest not found or already restored."}

    restored = 0
    failed: list[dict[str, str]] = []
    # Restore shallowest first so parent dirs exist
    for raw in sorted(target.get("folders", []), key=lambda p: len(Path(p).parts)):
        try:
            Path(raw).mkdir(parents=True, exist_ok=True)
            restored += 1
        except OSError as exc:
            failed.append({"path": str(raw), "error": str(exc)})

    target["restored"] = True
    save_state(state)
    return {
        "ok": restored > 0,
        "restored": restored,
        "manifest_id": target.get("id", ""),
        "failed": failed,
        "message": f"Restored {restored} empty folder(s).",
    }
