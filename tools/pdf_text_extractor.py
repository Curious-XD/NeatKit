"""Wave 2 Tool: PDF Text Extractor (pypdf, zero uploads)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from pypdf import PdfReader

from core.storage import record_history


def extract_pdf_text(file_path: str) -> dict[str, Any]:
    p = Path(file_path)
    if not p.exists():
        return {"ok": False, "message": "PDF file not found."}
    try:
        reader = PdfReader(str(p))
        chunks: list[str] = []
        for idx, page in enumerate(reader.pages, start=1):
            body = (page.extract_text() or "").strip()
            chunks.append(f"--- Page {idx} ---\n{body}")
        text = "\n\n".join(chunks)
        words = len([w for w in text.split() if w])
        record_history(
            tool_id="pdf_text_extractor",
            title=f"Extracted text from {p.name}",
            subtitle=f"PDF Text Extractor · {len(reader.pages)} pages",
            status="Completed",
            badge_type="green",
            files_count=1,
        )
        return {"ok": True, "text": text, "pages": len(reader.pages), "words": words}
    except Exception as exc:
        return {"ok": False, "message": f"Could not extract text: {exc}"}
