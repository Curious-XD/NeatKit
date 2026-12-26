"""Wave 3 Tool: Side-by-Side Text Diff Checker (difflib)."""

from __future__ import annotations

import difflib
from typing import Any


def diff_texts(left_text: str, right_text: str) -> dict[str, Any]:
    left_lines = left_text.replace("\r\n", "\n").splitlines()
    right_lines = right_text.replace("\r\n", "\n").splitlines()
    diff = list(difflib.unified_diff(left_lines, right_lines, fromfile="Original", tofile="Updated", lineterm=""))
    added = sum(1 for ln in diff if ln.startswith("+") and not ln.startswith("+++"))
    removed = sum(1 for ln in diff if ln.startswith("-") and not ln.startswith("---"))
    return {
        "ok": True,
        "lines": diff,
        "added": added,
        "removed": removed,
        "same": added == 0 and removed == 0,
    }
