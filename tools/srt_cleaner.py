"""Wave 2 Tool: Subtitle (.srt / .vtt) Cleaner into readable plain notes."""

from __future__ import annotations

import re
from typing import Any

_TIMECODE_RE = re.compile(r"^\s*\d{1,2}:\d{2}:\d{2}[.,]\d{3}\s*-->\s*\d{1,2}:\d{2}:\d{2}[.,]\d{3}")
_TAG_RE = re.compile(r"<[^>]+>")


def clean_srt(srt_text: str, join_paragraphs: bool = True, dedupe: bool = True) -> dict[str, Any]:
    lines_out: list[str] = []
    prev = ""
    for raw in srt_text.replace("\r\n", "\n").splitlines():
        line = raw.strip()
        if not line or line.upper() == "WEBVTT" or line.isdigit() or _TIMECODE_RE.match(line):
            continue
        cleaned = _TAG_RE.sub("", line).strip()
        if not cleaned:
            continue
        if dedupe and cleaned == prev:
            continue
        lines_out.append(cleaned)
        prev = cleaned

    text = " ".join(lines_out) if join_paragraphs else "\n".join(lines_out)
    words = len([w for w in text.split() if w])
    return {"ok": True, "text": text, "lines": len(lines_out), "words": words}
