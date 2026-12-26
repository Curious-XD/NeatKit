"""Wave 2 Tool: Offline QR Code Generator (PNG output saved locally)."""

from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Any

import qrcode

from core.storage import load_state, record_history


def generate_qr(text: str, output_name: str = "") -> dict[str, Any]:
    content = (text or "").strip()
    if not content:
        return {"ok": False, "message": "Enter text, link, or Wi-Fi string first."}

    state = load_state()
    out_dir = Path(state["settings"]["output_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = (output_name or f"qr_{datetime.now().strftime('%Y%m%d_%H%M%S')}").strip()
    clean_stem = "".join(c for c in stem if c not in r'\/:*?"<>|') or "qr_code"
    out_path = out_dir / f"{clean_stem}.png"
    idx = 1
    while out_path.exists():
        out_path = out_dir / f"{clean_stem}_{idx}.png"
        idx += 1

    img = qrcode.make(content)
    img.save(str(out_path))

    record_history(
        tool_id="qr_generator",
        title=f"Generated QR code ({out_path.name})",
        subtitle="Offline QR Generator · Saved PNG",
        status="Saved Copy",
        badge_type="blue",
        files_count=1,
        output_path=str(out_dir),
    )

    import base64, io
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    data_url = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
    return {"ok": True, "output_path": str(out_path), "data_url": data_url, "message": f"Saved {out_path.name}!"}
