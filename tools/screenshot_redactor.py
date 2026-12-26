"""Wave 2 Tool: Screenshot Redactor (save redacted PNG data URL locally)."""

from __future__ import annotations

import base64
from datetime import datetime
from pathlib import Path
from typing import Any

from core.storage import load_state, record_history


def save_redacted_png(data_url: str, output_name: str = "") -> dict[str, Any]:
    if not data_url or "," not in data_url:
        return {"ok": False, "message": "Invalid image data."}
    try:
        _, b64 = data_url.split(",", 1)
        raw = base64.b64decode(b64)
    except Exception:
        return {"ok": False, "message": "Could not decode redacted image."}

    state = load_state()
    out_dir = Path(state["settings"]["output_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = (output_name or f"redacted_{datetime.now().strftime('%Y%m%d_%H%M%S')}").strip()
    clean_stem = "".join(c for c in stem if c not in r'\/:*?"<>|') or "redacted"
    out_path = out_dir / f"{clean_stem}.png"
    idx = 1
    while out_path.exists():
        out_path = out_dir / f"{clean_stem}_{idx}.png"
        idx += 1

    out_path.write_bytes(raw)
    record_history(
        tool_id="screenshot_redactor",
        title=f"Saved redacted screenshot ({out_path.name})",
        subtitle="Screenshot Redactor · Privacy saved locally",
        status="Saved Copy",
        badge_type="blue",
        files_count=1,
        output_path=str(out_dir),
    )
    return {"ok": True, "output_path": str(out_path), "message": f"Saved {out_path.name}!"}
