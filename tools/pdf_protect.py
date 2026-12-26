"""Wave 3 Tool: PDF Protect / Unlock (for PDFs you own, 100% local)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from pypdf import PdfReader, PdfWriter

from core.storage import load_state, record_history


def protect_pdf(file_path: str, password: str) -> dict[str, Any]:
    p = Path(file_path)
    if not p.exists():
        return {"ok": False, "message": "PDF file not found."}
    if not password:
        return {"ok": False, "message": "Enter a password to protect this PDF."}

    reader = PdfReader(str(p))
    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)
    writer.encrypt(password)

    state = load_state()
    out_dir = Path(state["settings"]["output_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"{p.stem}_protected.pdf"
    idx = 1
    while out_path.exists():
        out_path = out_dir / f"{p.stem}_protected_{idx}.pdf"
        idx += 1

    with out_path.open("wb") as fh:
        writer.write(fh)

    record_history(
        tool_id="pdf_protect",
        title=f"Password-protected {p.name}",
        subtitle="PDF Protect / Unlock · Encrypted copy saved",
        status="Saved Copy",
        badge_type="blue",
        files_count=1,
        output_path=str(out_dir),
    )
    return {"ok": True, "output_path": str(out_path), "message": f"Saved protected copy: {out_path.name}."}


def unlock_pdf(file_path: str, password: str) -> dict[str, Any]:
    p = Path(file_path)
    if not p.exists():
        return {"ok": False, "message": "PDF file not found."}

    reader = PdfReader(str(p))
    if reader.is_encrypted:
        if reader.decrypt(password) == 0:
            return {"ok": False, "message": "Incorrect password for this PDF."}

    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)

    state = load_state()
    out_dir = Path(state["settings"]["output_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"{p.stem}_unlocked.pdf"
    idx = 1
    while out_path.exists():
        out_path = out_dir / f"{p.stem}_unlocked_{idx}.pdf"
        idx += 1

    with out_path.open("wb") as fh:
        writer.write(fh)

    record_history(
        tool_id="pdf_protect",
        title=f"Unlocked {p.name}",
        subtitle="PDF Protect / Unlock · Copy saved",
        status="Saved Copy",
        badge_type="green",
        files_count=1,
        output_path=str(out_dir),
    )
    return {"ok": True, "output_path": str(out_path), "message": f"Saved unlocked copy: {out_path.name}."}
