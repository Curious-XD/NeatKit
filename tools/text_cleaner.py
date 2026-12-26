"""Wave 1 Tool #4: Messy Text Cleaner (instant offline formatting & cleanup)."""

from __future__ import annotations

import re
from typing import Any


def clean_text(text: str, action: str) -> dict[str, Any]:
    result = text
    if action == "fix_breaks":
        # Join single broken PDF line wraps while preserving blank-line paragraphs
        paragraphs = re.split(r"\n\s*\n", text.replace("\r\n", "\n"))
        cleaned_paras = [" ".join(line.strip() for line in p.splitlines() if line.strip()) for p in paragraphs]
        result = "\n\n".join(p for p in cleaned_paras if p)
    elif action == "extra_spaces":
        lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.splitlines()]
        result = "\n".join(lines)
    elif action == "remove_blank_lines":
        result = "\n".join(line for line in text.splitlines() if line.strip())
    elif action == "remove_duplicates":
        seen: set[str] = set()
        out_lines: list[str] = []
        for line in text.splitlines():
            key = line.strip()
            if key not in seen:
                seen.add(key)
                out_lines.append(line)
        result = "\n".join(out_lines)
    elif action == "sort_asc":
        result = "\n".join(sorted(text.splitlines(), key=lambda s: s.lower()))
    elif action == "sort_desc":
        result = "\n".join(sorted(text.splitlines(), key=lambda s: s.lower(), reverse=True))
    elif action == "upper":
        result = text.upper()
    elif action == "lower":
        result = text.lower()
    elif action == "title":
        result = text.title()
    elif action == "trim_bullets":
        cleaned = [re.sub(r"^\s*(?:[-*•]+|\d+[.)])\s*", "", line) for line in text.splitlines()]
        result = "\n".join(cleaned)

    words = len([w for w in result.split() if w])
    lines_count = len(result.splitlines()) if result else 0
    return {
        "ok": True,
        "text": result,
        "chars": len(result),
        "words": words,
        "lines": lines_count,
    }
