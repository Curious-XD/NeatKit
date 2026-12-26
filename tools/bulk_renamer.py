"""Wave 1 Tool #1: Bulk File Renamer (preview, safe collision-checked rename, full Undo)."""

from __future__ import annotations

import os
from datetime import datetime
from pathlib import Path
from typing import Any

from core.storage import load_state, record_history, save_state


def _apply_rules(
    stem: str,
    ext: str,
    index: int,
    prefix: str = "",
    suffix: str = "",
    find_text: str = "",
    replace_text: str = "",
    use_numbering: bool = True,
    start_num: int = 1,
    padding: int = 2,
    lowercase: bool = False,
    spaces_to_hyphens: bool = False,
) -> str:
    name = stem
    if find_text:
        name = name.replace(find_text, replace_text)
    if spaces_to_hyphens:
        name = "-".join(name.split())
    if lowercase:
        name = name.lower()
        ext = ext.lower()

    num_part = f"{str(start_num + index).zfill(max(1, padding))}_" if use_numbering else ""
    return f"{prefix}{num_part}{name}{suffix}{ext}"


def preview_rename(file_paths: list[str], rules: dict[str, Any]) -> list[dict[str, Any]]:
    prefix = str(rules.get("prefix", ""))
    suffix = str(rules.get("suffix", ""))
    find_text = str(rules.get("find_text", ""))
    replace_text = str(rules.get("replace_text", ""))
    use_numbering = bool(rules.get("use_numbering", True))
    start_num = int(rules.get("start_num", 1) or 1)
    padding = int(rules.get("padding", 2) or 2)
    lowercase = bool(rules.get("lowercase", False))
    spaces_to_hyphens = bool(rules.get("spaces_to_hyphens", False))

    seen_targets: set[str] = set()
    rows: list[dict[str, Any]] = []

    for idx, raw_path in enumerate(file_paths):
        p = Path(raw_path)
        if not p.exists() or not p.is_file():
            rows.append({
                "path": raw_path,
                "old_name": p.name,
                "new_name": p.name,
                "status": "missing",
                "reason": "File not found",
            })
            continue

        new_name = _apply_rules(
            stem=p.stem,
            ext=p.suffix,
            index=idx,
            prefix=prefix,
            suffix=suffix,
            find_text=find_text,
            replace_text=replace_text,
            use_numbering=use_numbering,
            start_num=start_num,
            padding=padding,
            lowercase=lowercase,
            spaces_to_hyphens=spaces_to_hyphens,
        )

        target = p.with_name(new_name)
        target_key = str(target).lower()

        if new_name == p.name:
            status, reason = "unchanged", "No change"
        elif target_key in seen_targets or target.exists():
            status, reason = "conflict", "Name already exists"
        else:
            status, reason = "ready", "Ready"
            seen_targets.add(target_key)

        rows.append({
            "path": str(p),
            "old_name": p.name,
            "new_name": new_name,
            "new_path": str(target),
            "status": status,
            "reason": reason,
        })

    return rows


def execute_rename(file_paths: list[str], rules: dict[str, Any]) -> dict[str, Any]:
    rows = preview_rename(file_paths, rules)
    renamed_pairs: list[dict[str, str]] = []
    skipped = 0

    for row in rows:
        if row["status"] != "ready":
            skipped += 1
            continue
        old_p = Path(row["path"])
        new_p = Path(row["new_path"])
        try:
            os.rename(old_p, new_p)
            renamed_pairs.append({"old_path": str(old_p), "new_path": str(new_p)})
        except OSError:
            skipped += 1

    if not renamed_pairs:
        return {"ok": False, "message": "No files were renamed.", "renamed": 0, "skipped": skipped}

    batch_id = f"rb_{int(datetime.now().timestamp() * 1000)}"
    state = load_state()
    if state["settings"].get("keep_undo_log", True):
        state["undo_batches"].insert(0, {"id": batch_id, "pairs": renamed_pairs})
        state["undo_batches"] = state["undo_batches"][:25]
        save_state(state)
    else:
        batch_id = ""

    folder = str(Path(renamed_pairs[0]["new_path"]).parent)
    record_history(
        tool_id="bulk_renamer",
        title=f"Renamed {len(renamed_pairs)} file{'s' if len(renamed_pairs) != 1 else ''}",
        subtitle=f"Bulk File Renamer · {skipped} skipped",
        status="Completed",
        badge_type="green",
        files_count=len(renamed_pairs),
        output_path=folder,
        undo_batch_id=batch_id,
    )

    return {
        "ok": True,
        "message": f"Renamed {len(renamed_pairs)} files ({skipped} skipped).",
        "renamed": len(renamed_pairs),
        "skipped": skipped,
        "batch_id": batch_id,
        "new_paths": [pair["new_path"] for pair in renamed_pairs],
    }


def undo_rename_batch(batch_id: str = "") -> dict[str, Any]:
    state = load_state()
    batches = state.get("undo_batches", [])
    if not batches:
        return {"ok": False, "message": "No rename batches available to undo."}

    target_batch = None
    if batch_id:
        for b in batches:
            if b.get("id") == batch_id:
                target_batch = b
                break
    else:
        target_batch = batches[0]

    if not target_batch:
        return {"ok": False, "message": "Undo batch not found."}

    restored = 0
    for pair in reversed(target_batch.get("pairs", [])):
        new_p = Path(pair["new_path"])
        old_p = Path(pair["old_path"])
        if new_p.exists() and not old_p.exists():
            try:
                os.rename(new_p, old_p)
                restored += 1
            except OSError:
                pass

    state["undo_batches"] = [b for b in batches if b.get("id") != target_batch.get("id")]
    for entry in state.get("history", []):
        if entry.get("undo_batch_id") == target_batch.get("id"):
            entry["undone"] = True
            entry["status"] = "Undone"
            entry["badge_type"] = "muted"
    save_state(state)

    return {
        "ok": restored > 0,
        "message": f"Restored {restored} original filename{'s' if restored != 1 else ''}.",
        "restored": restored,
    }
