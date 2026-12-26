"""Wave 4 Tool: Markdown to Printable PDF/HTML Notes (zero extra dependencies)."""

from __future__ import annotations

import html
import re
from datetime import datetime
from pathlib import Path
from typing import Any

from core.storage import load_state, record_history


def _inline_md(text: str) -> str:
    escaped = html.escape(text)
    escaped = re.sub(r"`([^`]+)`", r"<code>\1</code>", escaped)
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", escaped)
    escaped = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", escaped)
    return escaped


def markdown_to_html(md_text: str) -> str:
    lines = md_text.replace("\r\n", "\n").splitlines()
    out: list[str] = []
    in_list = False
    for raw in lines:
        line = raw.rstrip()
        if not line.strip():
            if in_list:
                out.append("</ul>")
                in_list = False
            continue
        if line.startswith("### "):
            if in_list: out.append("</ul>"); in_list = False
            out.append(f"<h3>{_inline_md(line[4:])}</h3>")
        elif line.startswith("## "):
            if in_list: out.append("</ul>"); in_list = False
            out.append(f"<h2>{_inline_md(line[3:])}</h2>")
        elif line.startswith("# "):
            if in_list: out.append("</ul>"); in_list = False
            out.append(f"<h1>{_inline_md(line[2:])}</h1>")
        elif line.lstrip().startswith(("- ", "* ")):
            if not in_list:
                out.append("<ul>")
                in_list = True
            item = re.sub(r"^\s*[-*]\s+", "", line)
            out.append(f"<li>{_inline_md(item)}</li>")
        else:
            if in_list: out.append("</ul>"); in_list = False
            out.append(f"<p>{_inline_md(line)}</p>")
    if in_list:
        out.append("</ul>")
    return "\n".join(out)


def save_printable_notes(md_text: str, output_name: str = "") -> dict[str, Any]:
    body = markdown_to_html(md_text or "")
    if not body.strip():
        return {"ok": False, "message": "Enter some Markdown notes first."}

    state = load_state()
    out_dir = Path(state["settings"]["output_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = (output_name or f"notes_{datetime.now().strftime('%Y%m%d_%H%M%S')}").strip()
    clean_stem = "".join(c for c in stem if c not in r'\/:*?"<>|') or "notes"
    out_path = out_dir / f"{clean_stem}.html"
    idx = 1
    while out_path.exists():
        out_path = out_dir / f"{clean_stem}_{idx}.html"
        idx += 1

    doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>{html.escape(clean_stem)}</title>
<style>
  body {{ font-family: Georgia, serif; max-width: 720px; margin: 40px auto; padding: 0 24px; color: #1b1b1e; line-height: 1.65; }}
  h1, h2, h3 {{ font-family: "Segoe UI", sans-serif; margin: 1.2em 0 0.4em; }}
  code {{ background: #f2f2ef; padding: 2px 5px; border-radius: 4px; font-size: 0.92em; }}
  ul {{ padding-left: 22px; }}
  @media print {{ .no-print {{ display: none; }} body {{ margin: 0; }} }}
</style>
</head>
<body>
<p class="no-print" style="font-family:sans-serif;font-size:12px;color:#666;">Tip: Press <strong>Ctrl+P</strong> → <strong>Save as PDF</strong>.</p>
{body}
</body>
</html>"""
    out_path.write_text(doc, encoding="utf-8")

    record_history(
        tool_id="md_to_pdf",
        title=f"Exported printable notes ({out_path.name})",
        subtitle="Markdown to PDF Notes · Ready for Ctrl+P → PDF",
        status="Saved Copy",
        badge_type="blue",
        files_count=1,
        output_path=str(out_dir),
    )
    return {"ok": True, "output_path": str(out_path), "html": body, "message": f"Saved {out_path.name}! Open & press Ctrl+P → Save as PDF."}
