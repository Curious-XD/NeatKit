"""Wave 3 Tool: File Hash Verifier (SHA-256 & MD5 checksum + compare)."""

from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Any


def compute_hashes(file_path: str, expected_hash: str = "") -> dict[str, Any]:
    p = Path(file_path)
    if not p.exists() or not p.is_file():
        return {"ok": False, "message": "File not found."}

    sha256 = hashlib.sha256()
    md5 = hashlib.md5()
    try:
        with p.open("rb") as fh:
            while True:
                chunk = fh.read(65536)
                if not chunk:
                    break
                sha256.update(chunk)
                md5.update(chunk)
    except OSError as exc:
        return {"ok": False, "message": str(exc)}

    sha_hex = sha256.hexdigest()
    md5_hex = md5.hexdigest()
    exp = expected_hash.strip().lower()
    matched = None
    if exp:
        matched = exp in (sha_hex, md5_hex)

    return {
        "ok": True,
        "name": p.name,
        "size_kb": round(p.stat().st_size / 1024, 1),
        "sha256": sha_hex,
        "md5": md5_hex,
        "matched": matched,
    }
