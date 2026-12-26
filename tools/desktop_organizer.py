"""Tool #36: Smart Desktop Organizer + Clean Zone Wallpaper Maker (100% local, safe Undo)."""

from __future__ import annotations

import shutil
from datetime import datetime
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

from core.storage import load_state, record_history, save_state

IGNORED_NAMES = {"desktop.ini", "thumbs.db", ".ds_store"}

SMART_BUCKETS: dict[str, set[str]] = {
    "Apps & Shortcuts": {".lnk", ".url"},
    "PDFs": {".pdf"},
    "Documents & Office": {".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".md", ".csv", ".rtf", ".odt"},
    "Images & Screenshots": {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".svg", ".heic"},
    "Archives & Setup": {".zip", ".rar", ".7z", ".tar", ".gz", ".exe", ".msi", ".msix"},
}


def _windows_shell_folder(csidl: int) -> Path | None:
    """Resolve the true Windows shell folder (handles OneDrive redirection)."""
    try:
        import ctypes
        buf = ctypes.create_unicode_buffer(260)
        res = ctypes.windll.shell32.SHGetFolderPathW(None, csidl, None, 0, buf)
        if res == 0 and buf.value:
            p = Path(buf.value)
            if p.exists():
                return p
    except Exception:
        pass
    return None


def get_desktop_path() -> Path:
    real_desk = _windows_shell_folder(0x0010)  # CSIDL_DESKTOPDIRECTORY
    if real_desk:
        return real_desk
    onedrive_desk = Path.home() / "OneDrive" / "Desktop"
    if onedrive_desk.exists():
        return onedrive_desk
    return Path.home() / "Desktop"


def get_documents_path() -> Path:
    real_docs = _windows_shell_folder(0x0005)  # CSIDL_PERSONAL
    if real_docs:
        return real_docs
    return Path.home() / "Documents"


def _bucket_for(path: Path) -> str:
    if path.is_dir():
        return "Existing Folders"
    ext = path.suffix.lower()
    for bucket, exts in SMART_BUCKETS.items():
        if ext in exts:
            return bucket
    return "Review Later"


def _unique_dest(dest: Path) -> Path:
    if not dest.exists():
        return dest
    stem, suffix = dest.stem, dest.suffix
    idx = 1
    while True:
        cand = dest.with_name(f"{stem}_{idx}{suffix}")
        if not cand.exists():
            return cand
        idx += 1


def scan_desktop(include_folders: bool = False, custom_path: str = "") -> dict[str, Any]:
    desk = Path(custom_path) if custom_path else get_desktop_path()
    if not desk.exists() or not desk.is_dir():
        return {"ok": False, "message": "Desktop folder not found.", "items": []}

    reserved_roots = {"NeatKit Desktop", "Desktop Archive"}
    items: list[dict[str, Any]] = []
    counts: dict[str, int] = {}

    for entry in sorted(desk.iterdir(), key=lambda p: (p.is_dir(), p.name.lower())):
        low = entry.name.lower()
        if low in IGNORED_NAMES or entry.name in reserved_roots:
            continue
        if entry.is_dir() and not include_folders:
            continue
        bucket = _bucket_for(entry)
        counts[bucket] = counts.get(bucket, 0) + 1
        try:
            size_kb = round(entry.stat().st_size / 1024, 1) if entry.is_file() else 0.0
        except OSError:
            size_kb = 0.0
        items.append({
            "name": entry.name,
            "path": str(entry),
            "kind": "folder" if entry.is_dir() else "file",
            "bucket": bucket,
            "size_kb": size_kb,
            # Default shortcuts to "keep" so user doesn't accidentally hide favorite apps
            "default_action": "keep" if entry.suffix.lower() in {".lnk", ".url"} else "move",
        })

    return {
        "ok": True,
        "desktop_path": str(desk),
        "items": items,
        "counts": counts,
        "total": len(items),
    }


def execute_desktop_organize(
    selected_paths: list[str],
    destination_mode: str = "documents",
    custom_desktop: str = "",
) -> dict[str, Any]:
    if not selected_paths:
        return {"ok": False, "message": "No items selected to move."}

    desk = Path(custom_desktop) if custom_desktop else get_desktop_path()
    if destination_mode == "desktop":
        target_root = desk / "NeatKit Desktop"
    else:
        target_root = get_documents_path() / "Desktop Archive"
    target_root.mkdir(parents=True, exist_ok=True)

    moved_pairs: list[dict[str, str]] = []
    skipped = 0
    for raw in selected_paths:
        src = Path(raw)
        if not src.exists():
            skipped += 1
            continue
        if src.name.lower() in IGNORED_NAMES:
            skipped += 1
            continue
        bucket = _bucket_for(src)
        dest_dir = target_root / bucket
        dest_dir.mkdir(parents=True, exist_ok=True)
        dst = _unique_dest(dest_dir / src.name)
        try:
            shutil.move(str(src), str(dst))
            moved_pairs.append({"old_path": str(src), "new_path": str(dst)})
        except OSError:
            skipped += 1

    if not moved_pairs:
        return {"ok": False, "message": "No items could be moved.", "skipped": skipped}

    batch_id = f"do_{int(datetime.now().timestamp() * 1000)}"
    state = load_state()
    if state["settings"].get("keep_undo_log", True):
        state["undo_batches"].insert(0, {"id": batch_id, "pairs": moved_pairs})
        state["undo_batches"] = state["undo_batches"][:25]
        save_state(state)
    else:
        batch_id = ""

    record_history(
        tool_id="desktop_organizer",
        title=f"Organized {len(moved_pairs)} desktop item{'s' if len(moved_pairs) != 1 else ''}",
        subtitle=f"Smart Desktop Organizer · {target_root.name}",
        status="Completed",
        badge_type="green",
        files_count=len(moved_pairs),
        output_path=str(target_root),
        undo_batch_id=batch_id,
    )

    return {
        "ok": True,
        "moved": len(moved_pairs),
        "skipped": skipped,
        "output_dir": str(target_root),
        "batch_id": batch_id,
        "message": f"Moved {len(moved_pairs)} item(s) to {target_root.name} ({skipped} skipped). Undo ready in History.",
    }


def create_zone_wallpaper(image_path: str, labels: list[str] | None = None) -> dict[str, Any]:
    src = Path(image_path)
    if not src.exists():
        return {"ok": False, "message": "Wallpaper image not found."}

    zone_labels = labels if labels and len(labels) == 4 else ["Apps & Shortcuts", "Study & Work", "PDFs & Docs", "Temp / Drop"]

    with Image.open(src) as raw_img:
        base = raw_img.convert("RGBA")
        overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        w, h = base.size

        margin = max(24, int(min(w, h) * 0.04))
        gap = max(16, int(min(w, h) * 0.025))
        box_w = (w - margin * 2 - gap) // 2
        box_h = (h - margin * 2 - gap) // 2
        radius = max(14, int(min(w, h) * 0.02))

        coords = [
            (margin, margin, margin + box_w, margin + box_h),
            (margin + box_w + gap, margin, w - margin, margin + box_h),
            (margin, margin + box_h + gap, margin + box_w, h - margin),
            (margin + box_w + gap, margin + box_h + gap, w - margin, h - margin),
        ]

        try:
            font_size = max(18, int(h * 0.028))
            font = ImageFont.truetype("segoeui.ttf", font_size)
        except Exception:
            font = ImageFont.load_default()

        for (x1, y1, x2, y2), label in zip(coords, zone_labels):
            draw.rounded_rectangle(
                [x1, y1, x2, y2],
                radius=radius,
                fill=(18, 22, 28, 72),
                outline=(255, 255, 255, 115),
                width=max(2, int(h * 0.0022)),
            )
            pad_x = max(18, int(box_w * 0.035))
            pad_y = max(14, int(box_h * 0.04))
            draw.text((x1 + pad_x, y1 + pad_y), label, fill=(255, 255, 255, 230), font=font)

        composed = Image.alpha_composite(base, overlay).convert("RGB")

        state = load_state()
        out_dir = Path(state["settings"]["output_dir"])
        out_dir.mkdir(parents=True, exist_ok=True)
        out_path = out_dir / f"{src.stem}_neatkit_zones.png"
        idx = 1
        while out_path.exists():
            out_path = out_dir / f"{src.stem}_neatkit_zones_{idx}.png"
            idx += 1
        composed.save(out_path, format="PNG")

    record_history(
        tool_id="desktop_organizer",
        title=f"Created Zone Wallpaper ({out_path.name})",
        subtitle="Smart Desktop Organizer · Ready to set as wallpaper",
        status="Saved Copy",
        badge_type="blue",
        files_count=1,
        output_path=str(out_dir),
    )
    return {
        "ok": True,
        "output_path": str(out_path),
        "message": f"Saved zone wallpaper: {out_path.name}!",
    }
