"""Wave 2 Tool: PDF Page Rotator (90 / 180 / 270 degrees, all or selected pages)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from pypdf import PdfReader, PdfWriter

from core.storage import load_state, record_history
from tools.pdf_merge_split import _parse_page_range


def rotate_pdf(file_path: str, angle: int = 90, page_range: str = "") -> dict[str, Any]:
    p = Path(file_path)
    if not p.exists():
        return {"ok": False, "message": "PDF file not found."}
    deg = int(angle) % 360
    if deg not in (90, 180, 270):
        return {"ok": False, "message": "Angle must be 90, 180, or 270."}

    reader = PdfReader(str(p))
    total = len(reader.pages)
    if page_range.strip():
        try:
            targets = set(_parse_page_range(page_range, total))
        except ValueError:
            return {"ok": False, "message": "Invalid page range. Example: 1-3, 5"}
    else:
        targets = set(range(total))

    writer = PdfWriter()
    rotated = 0
    for idx, page in enumerate(reader.pages):
        if idx in targets:
            page.rotate(deg)
            rotated += 1
        writer.add_page(page)

    state = load_state()
    out_dir = Path(state["settings"]["output_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"{p.stem}_rotated.pdf"
    i = 1
    while out_path.exists():
        out_path = out_dir / f"{p.stem}_rotated_{i}.pdf"
        i += 1

    with out_path.open("wb") as fh:
        writer.write(fh)

    record_history(
        tool_id="pdf_rotator",
        title=f"Rotated {rotated} page{'s' if rotated != 1 else ''} by {deg}°",
        subtitle=f"PDF Page Rotator · {out_path.name}",
        status="Saved Copy",
        badge_type="blue",
        files_count=1,
        output_path=str(out_dir),
    )
    return {"ok": True, "output_path": str(out_path), "rotated": rotated, "message": f"Saved {out_path.name} ({rotated} pages rotated {deg}°)."}
