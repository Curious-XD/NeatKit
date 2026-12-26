"""Wave 3 Tool: Local PDF Compressor (lossless stream compression via pypdf)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from pypdf import PdfReader, PdfWriter

from core.storage import load_state, record_history


def compress_pdf(file_path: str) -> dict[str, Any]:
    p = Path(file_path)
    if not p.exists():
        return {"ok": False, "message": "PDF file not found."}
    try:
        before_kb = round(p.stat().st_size / 1024, 1)
        reader = PdfReader(str(p))
        writer = PdfWriter()
        for page in reader.pages:
            writer.add_page(page)
        for page in writer.pages:
            try:
                page.compress_content_streams()
            except Exception:
                pass
        writer.add_metadata({})

        state = load_state()
        out_dir = Path(state["settings"]["output_dir"])
        out_dir.mkdir(parents=True, exist_ok=True)
        out_path = out_dir / f"{p.stem}_compressed.pdf"
        idx = 1
        while out_path.exists():
            out_path = out_dir / f"{p.stem}_compressed_{idx}.pdf"
            idx += 1

        with out_path.open("wb") as fh:
            writer.write(fh)

        after_kb = round(out_path.stat().st_size / 1024, 1)
        saved_pct = round(max(0.0, (before_kb - after_kb) / before_kb * 100), 1) if before_kb > 0 else 0.0

        record_history(
            tool_id="pdf_compressor",
            title=f"Compressed {p.name} ({before_kb} → {after_kb} KB)",
            subtitle=f"Local PDF Compressor · Saved {saved_pct}%",
            status="Saved Copy",
            badge_type="blue",
            files_count=1,
            output_path=str(out_dir),
        )
        return {
            "ok": True,
            "before_kb": before_kb,
            "after_kb": after_kb,
            "saved_pct": saved_pct,
            "output_path": str(out_path),
            "message": f"Saved {out_path.name} ({before_kb} KB → {after_kb} KB).",
        }
    except Exception as exc:
        return {"ok": False, "message": f"Compression failed: {exc}"}
