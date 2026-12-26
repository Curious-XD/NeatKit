"""Wave 3 Tool: Metadata (EXIF) Stripper (save clean copy without GPS/camera tags)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from PIL import Image, ImageOps

from core.storage import load_state, record_history


def strip_exif(file_paths: list[str]) -> dict[str, Any]:
    if not file_paths:
        return {"ok": False, "message": "Select at least 1 image."}

    state = load_state()
    out_dir = Path(state["settings"]["output_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)
    results: list[dict[str, Any]] = []

    for raw in file_paths:
        p = Path(raw)
        if not p.exists():
            results.append({"name": p.name, "ok": False, "error": "Not found"})
            continue
        try:
            with Image.open(p) as raw_img:
                img = ImageOps.exif_transpose(raw_img)
                # Copy raw pixel data into a fresh image to drop all EXIF/ICC/GPS metadata
                clean = Image.new(img.mode, img.size)
                clean.paste(img)
                ext = p.suffix.lower()
                if ext not in (".jpg", ".jpeg", ".png", ".webp"):
                    ext = ".png"
                out_path = out_dir / f"{p.stem}_clean{ext}"
                idx = 1
                while out_path.exists():
                    out_path = out_dir / f"{p.stem}_clean_{idx}{ext}"
                    idx += 1
                save_fmt = "JPEG" if ext in (".jpg", ".jpeg") else ext[1:].upper()
                if save_fmt == "JPEG" and clean.mode != "RGB":
                    clean = clean.convert("RGB")
                clean.save(out_path, format=save_fmt, quality=92 if save_fmt == "JPEG" else None)
                results.append({"name": p.name, "out_name": out_path.name, "ok": True})
        except Exception as exc:
            results.append({"name": p.name, "ok": False, "error": str(exc)})

    ok_count = sum(1 for r in results if r.get("ok"))
    if ok_count > 0:
        record_history(
            tool_id="exif_stripper",
            title=f"Stripped metadata from {ok_count} image{'s' if ok_count != 1 else ''}",
            subtitle="EXIF Stripper · Privacy-safe copies saved",
            status="Saved Copy",
            badge_type="blue",
            files_count=ok_count,
            output_path=str(out_dir),
        )
    return {"ok": ok_count > 0, "count": ok_count, "results": results, "output_dir": str(out_dir)}
