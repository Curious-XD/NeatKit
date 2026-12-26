"""Wave 2 Tool: Images to Single PDF (Pillow, 100% local)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from PIL import Image, ImageOps

from core.storage import load_state, record_history


def _to_rgb(img: Image.Image) -> Image.Image:
    img = ImageOps.exif_transpose(img)
    if img.mode in ("RGBA", "LA", "P"):
        bg = Image.new("RGB", img.size, (255, 255, 255))
        rgba = img.convert("RGBA")
        bg.paste(rgba, mask=rgba.split()[-1])
        return bg
    return img.convert("RGB")


def images_to_pdf(file_paths: list[str], output_name: str = "images_neatkit") -> dict[str, Any]:
    if not file_paths:
        return {"ok": False, "message": "Select at least 1 image."}

    rgb_pages: list[Image.Image] = []
    for raw in file_paths:
        p = Path(raw)
        if not p.exists():
            continue
        with Image.open(p) as im:
            rgb_pages.append(_to_rgb(im))

    if not rgb_pages:
        return {"ok": False, "message": "No valid images could be opened."}

    state = load_state()
    out_dir = Path(state["settings"]["output_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = "".join(c for c in (output_name or "images_neatkit") if c not in r'\/:*?"<>|').strip() or "images_neatkit"
    out_path = out_dir / f"{stem}.pdf"
    idx = 1
    while out_path.exists():
        out_path = out_dir / f"{stem}_{idx}.pdf"
        idx += 1

    first, rest = rgb_pages[0], rgb_pages[1:]
    first.save(out_path, format="PDF", save_all=True, append_images=rest, resolution=150.0)
    for page in rgb_pages:
        page.close()

    record_history(
        tool_id="images_to_pdf",
        title=f"Combined {len(rgb_pages)} image{'s' if len(rgb_pages) != 1 else ''} into PDF",
        subtitle=f"Images to Single PDF · {out_path.name}",
        status="Completed",
        badge_type="green",
        files_count=len(rgb_pages),
        output_path=str(out_dir),
    )
    return {
        "ok": True,
        "output_path": str(out_path),
        "pages": len(rgb_pages),
        "message": f"Created {out_path.name} ({len(rgb_pages)} pages).",
    }
