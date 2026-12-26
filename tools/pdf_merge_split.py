"""Wave 1 Tool #3: Offline PDF Merge & Split (pypdf, zero uploads)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from pypdf import PdfReader, PdfWriter

from core.storage import load_state, record_history


def inspect_pdfs(file_paths: list[str]) -> list[dict[str, Any]]:
    info: list[dict[str, Any]] = []
    for raw in file_paths:
        p = Path(raw)
        if not p.exists():
            info.append({"path": raw, "name": p.name, "pages": 0, "ok": False, "error": "Not found"})
            continue
        try:
            reader = PdfReader(str(p))
            info.append({
                "path": str(p),
                "name": p.name,
                "pages": len(reader.pages),
                "size_kb": round(p.stat().st_size / 1024, 1),
                "ok": True,
            })
        except Exception as exc:
            info.append({"path": str(p), "name": p.name, "pages": 0, "ok": False, "error": str(exc)})
    return info


def _parse_page_range(spec: str, total_pages: int) -> list[int]:
    """Parse 1-indexed range like '1-3, 5, 8-9' into sorted unique 0-indexed page numbers."""
    pages: list[int] = []
    seen: set[int] = set()
    for part in spec.split(","):
        token = part.strip()
        if not token:
            continue
        if "-" in token:
            bounds = token.split("-", 1)
            start = int(bounds[0].strip())
            end = int(bounds[1].strip())
            if start > end:
                start, end = end, start
            for num in range(start, end + 1):
                if 1 <= num <= total_pages and (num - 1) not in seen:
                    pages.append(num - 1)
                    seen.add(num - 1)
        else:
            num = int(token)
            if 1 <= num <= total_pages and (num - 1) not in seen:
                pages.append(num - 1)
                seen.add(num - 1)
    return pages


def _unique_path(directory: Path, base_name: str) -> Path:
    candidate = directory / f"{base_name}.pdf"
    idx = 1
    while candidate.exists():
        candidate = directory / f"{base_name}_{idx}.pdf"
        idx += 1
    return candidate


def merge_pdfs(file_paths: list[str], output_name: str = "merged_neatkit") -> dict[str, Any]:
    if len(file_paths) < 2:
        return {"ok": False, "message": "Select at least 2 PDF files to merge."}

    state = load_state()
    output_dir = Path(state["settings"]["output_dir"])
    output_dir.mkdir(parents=True, exist_ok=True)
    clean_name = "".join(c for c in (output_name or "merged_neatkit") if c not in r'\/:*?"<>|').strip() or "merged_neatkit"
    out_path = _unique_path(output_dir, clean_name)

    writer = PdfWriter()
    total_pages = 0
    for raw in file_paths:
        reader = PdfReader(raw)
        for page in reader.pages:
            writer.add_page(page)
            total_pages += 1

    with out_path.open("wb") as f:
        writer.write(f)

    record_history(
        tool_id="pdf_merge_split",
        title=f"Merged {len(file_paths)} PDFs ({total_pages} pages)",
        subtitle=f"PDF Merge & Split · {out_path.name}",
        status="Completed",
        badge_type="green",
        files_count=len(file_paths),
        output_path=str(output_dir),
    )

    return {
        "ok": True,
        "message": f"Merged {len(file_paths)} PDFs into {out_path.name} ({total_pages} pages).",
        "output_path": str(out_path),
        "pages": total_pages,
    }


def split_pdf(file_path: str, page_range: str, output_name: str = "") -> dict[str, Any]:
    p = Path(file_path)
    if not p.exists():
        return {"ok": False, "message": "PDF file not found."}

    reader = PdfReader(str(p))
    total = len(reader.pages)
    try:
        selected = _parse_page_range(page_range, total)
    except ValueError:
        return {"ok": False, "message": "Invalid page range. Example: 1-3, 5"}

    if not selected:
        return {"ok": False, "message": f"No valid pages found (this PDF has {total} pages)."}

    state = load_state()
    output_dir = Path(state["settings"]["output_dir"])
    output_dir.mkdir(parents=True, exist_ok=True)
    clean_name = (output_name or f"{p.stem}_extracted").strip()
    out_path = _unique_path(output_dir, clean_name)

    writer = PdfWriter()
    for idx in selected:
        writer.add_page(reader.pages[idx])

    with out_path.open("wb") as f:
        writer.write(f)

    record_history(
        tool_id="pdf_merge_split",
        title=f"Extracted {len(selected)} page{'s' if len(selected) != 1 else ''} from {p.name}",
        subtitle=f"PDF Merge & Split · {out_path.name}",
        status="Saved Copy",
        badge_type="blue",
        files_count=1,
        output_path=str(output_dir),
    )

    return {
        "ok": True,
        "message": f"Saved {len(selected)} pages to {out_path.name}.",
        "output_path": str(out_path),
        "pages": len(selected),
    }
