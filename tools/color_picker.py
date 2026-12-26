"""Wave 4 Tool: Image Palette Extractor (top dominant HEX / RGB colors via Pillow)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from PIL import Image


def extract_palette(file_path: str, count: int = 6) -> dict[str, Any]:
    p = Path(file_path)
    if not p.exists():
        return {"ok": False, "message": "Image not found."}

    n = max(3, min(12, int(count or 6)))
    with Image.open(p) as raw_img:
        img = raw_img.convert("RGB")
        img.thumbnail((200, 200))
        quant = img.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
        palette = quant.getpalette() or []
        color_counts = quant.getcolors() or []
        color_counts.sort(key=lambda item: item[0], reverse=True)

        total_px = sum(c for c, _idx in color_counts) or 1
        colors: list[dict[str, Any]] = []
        for px_count, idx in color_counts[:n]:
            r, g, b = palette[idx * 3 : idx * 3 + 3]
            hex_code = f"#{r:02X}{g:02X}{b:02X}"
            colors.append({
                "hex": hex_code,
                "rgb": f"rgb({r}, {g}, {b})",
                "pct": round(px_count / total_px * 100, 1),
            })

    return {"ok": True, "name": p.name, "colors": colors}
