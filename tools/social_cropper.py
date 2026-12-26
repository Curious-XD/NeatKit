"""Wave 3 Tool: Aspect Ratio & Social Cropper (center crop to preset ratios)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from PIL import Image, ImageOps

from core.storage import load_state, record_history

PRESETS: dict[str, tuple[int, int]] = {
    "16:9": (16, 9),
    "9:16": (9, 16),
    "1:1": (1, 1),
    "4:5": (4, 5),
    "id_35x45": (35, 45),
}


def crop_image_ratio(file_path: str, ratio_key: str = "16:9") -> dict[str, Any]:
    p = Path(file_path)
    if not p.exists():
        return {"ok": False, "message": "Image not found."}
    if ratio_key not in PRESETS:
        return {"ok": False, "message": "Unknown aspect ratio preset."}

    rw, rh = PRESETS[ratio_key]
    target_ratio = rw / rh

    with Image.open(p) as raw_img:
        img = ImageOps.exif_transpose(raw_img)
        w, h = img.size
        curr_ratio = w / h
        if curr_ratio > target_ratio:
            new_w = int(h * target_ratio)
            left = (w - new_w) // 2
            box = (left, 0, left + new_w, h)
        else:
            new_h = int(w / target_ratio)
            top = (h - new_h) // 2
            box = (0, top, w, top + new_h)
        cropped = img.crop(box)

        state = load_state()
        out_dir = Path(state["settings"]["output_dir"])
        out_dir.mkdir(parents=True, exist_ok=True)
        tag = ratio_key.replace(":", "x")
        ext = p.suffix.lower() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp") else ".png"
        out_path = out_dir / f"{p.stem}_{tag}{ext}"
        idx = 1
        while out_path.exists():
            out_path = out_dir / f"{p.stem}_{tag}_{idx}{ext}"
            idx += 1
        fmt = "JPEG" if ext in (".jpg", ".jpeg") else ext[1:].upper()
        if fmt == "JPEG" and cropped.mode != "RGB":
            cropped = cropped.convert("RGB")
        cropped.save(out_path, format=fmt, quality=92 if fmt == "JPEG" else None)
        out_size = f"{cropped.width}×{cropped.height}"

    record_history(
        tool_id="social_cropper",
        title=f"Cropped {p.name} ({ratio_key})",
        subtitle=f"Aspect Ratio Cropper · {out_size}",
        status="Saved Copy",
        badge_type="blue",
        files_count=1,
        output_path=str(out_dir),
    )
    return {"ok": True, "output_path": str(out_path), "size": out_size, "message": f"Saved {out_path.name} ({out_size})."}
