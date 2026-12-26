"""Wave 2 Tool: Duplicate File Finder (SHA-256 exact hash scan)."""

from __future__ import annotations

import hashlib
import re
from pathlib import Path
from typing import Any

from core.storage import record_history

_COPY_PATTERN_RE = re.compile(r"(\(\d+\)|[-_\s]+copy(\s*\d*)?$|\bcopy of\b)", re.IGNORECASE)


def _original_sort_key(path: Path) -> tuple[int, int, int, str]:
    """Rank likely originals before copies like 'image (1).png' or 'image - Copy.png'."""
    name = path.stem
    is_copy = 1 if _COPY_PATTERN_RE.search(name) else 0
    return (is_copy, len(name), len(str(path)), str(path).lower())


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        while True:
            chunk = fh.read(65536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def scan_duplicates(folder_path: str, recursive: bool = True) -> dict[str, Any]:
    root = Path(folder_path)
    if not root.exists() or not root.is_dir():
        return {"ok": False, "message": "Folder not found."}

    by_size: dict[int, list[Path]] = {}
    walker = root.rglob("*") if recursive else root.iterdir()
    for p in walker:
        if p.is_file():
            try:
                sz = p.stat().st_size
                if sz > 0:
                    by_size.setdefault(sz, []).append(p)
            except OSError:
                pass

    groups: list[dict[str, Any]] = []
    wasted_bytes = 0
    for sz, paths in by_size.items():
        if len(paths) < 2:
            continue
        by_hash: dict[str, list[Path]] = {}
        for p in paths:
            try:
                digest = _sha256(p)
                by_hash.setdefault(digest, []).append(p)
            except OSError:
                pass
        for digest, dupes in by_hash.items():
            if len(dupes) < 2:
                continue
            wasted = sz * (len(dupes) - 1)
            wasted_bytes += wasted
            sorted_dupes = sorted(dupes, key=_original_sort_key)
            groups.append({
                "hash": digest[:12],
                "size_kb": round(sz / 1024, 1),
                "wasted_kb": round(wasted / 1024, 1),
                "files": [
                    {
                        "name": d.name,
                        "path": str(d),
                        "is_copy": bool(_COPY_PATTERN_RE.search(d.stem)),
                        "is_original_pick": idx == 0,
                    }
                    for idx, d in enumerate(sorted_dupes)
                ],
            })

    groups.sort(key=lambda g: g["wasted_kb"], reverse=True)
    return {
        "ok": True,
        "groups": groups[:80],
        "group_count": len(groups),
        "wasted_mb": round(wasted_bytes / (1024 * 1024), 2),
    }


def _move_to_recycle_bin(path: Path) -> tuple[bool, str]:
    """Send file to Windows Recycle Bin using native SHFileOperationW (zero extra deps)."""
    try:
        import ctypes
        from ctypes import wintypes
        import os

        if os.name != "nt":
            path.unlink()
            return True, "unlink"

        class SHFILEOPSTRUCTW(ctypes.Structure):
            _fields_ = [
                ("hwnd", wintypes.HWND),
                ("wFunc", wintypes.UINT),
                ("pFrom", wintypes.LPCWSTR),
                ("pTo", wintypes.LPCWSTR),
                ("fFlags", ctypes.c_ushort),
                ("fAnyOperationsAborted", wintypes.BOOL),
                ("hNameMappings", ctypes.c_void_p),
                ("lpszProgressTitle", wintypes.LPCWSTR),
            ]

        FO_DELETE = 0x0003
        FOF_ALLOWUNDO = 0x0040
        FOF_NOCONFIRMATION = 0x0010
        FOF_SILENT = 0x0004
        FOF_NOERRORUI = 0x0400

        op = SHFILEOPSTRUCTW()
        op.wFunc = FO_DELETE
        op.pFrom = str(path) + "\0\0"
        op.fFlags = FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_SILENT | FOF_NOERRORUI
        res = ctypes.windll.shell32.SHFileOperationW(ctypes.byref(op))
        if res == 0 and not op.fAnyOperationsAborted:
            return True, "recycle_bin"
        return False, f"Windows Recycle Bin returned code {res}"
    except Exception as exc:
        return False, str(exc)


def delete_duplicate_files(paths: list[str], use_recycle_bin: bool = True) -> dict[str, Any]:
    deleted = 0
    freed_bytes = 0
    failed: list[dict[str, str]] = []
    method_used = "recycle_bin" if use_recycle_bin else "unlink"

    for raw in paths:
        p = Path(raw)
        if not p.exists() or not p.is_file():
            failed.append({"path": str(raw), "error": "File not found"})
            continue
        try:
            sz = p.stat().st_size
        except OSError:
            sz = 0
        if use_recycle_bin:
            ok, info = _move_to_recycle_bin(p)
            if ok:
                deleted += 1
                freed_bytes += sz
                method_used = info
            else:
                failed.append({"path": str(p), "error": info})
        else:
            try:
                p.unlink()
                deleted += 1
                freed_bytes += sz
            except OSError as exc:
                failed.append({"path": str(p), "error": str(exc)})

    freed_mb = round(freed_bytes / (1024 * 1024), 2)
    if deleted > 0:
        label = "Moved to Recycle Bin" if method_used == "recycle_bin" else "Deleted"
        record_history(
            tool_id="duplicate_finder",
            title=f"{label}: {deleted} duplicate file{'s' if deleted != 1 else ''}",
            subtitle=f"Duplicate File Finder · Freed {freed_mb} MB",
            status="Completed",
            badge_type="green",
            files_count=deleted,
        )
    msg = f"{'Moved' if method_used == 'recycle_bin' else 'Deleted'} {deleted} duplicate file(s) ({freed_mb} MB)."
    if failed:
        msg += f" {len(failed)} failed."
    return {
        "ok": deleted > 0,
        "deleted": deleted,
        "freed_bytes": freed_bytes,
        "freed_mb": freed_mb,
        "method": method_used,
        "failed": failed,
        "message": msg,
    }
