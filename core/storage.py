"""Local JSON storage for NeatKit settings, favorites, history, undo logs, and focus minutes."""

from __future__ import annotations

import json
import os
import sys
from datetime import date, datetime
from pathlib import Path
from typing import Any

APP_DIR = Path(__file__).resolve().parent.parent
if getattr(sys, "frozen", False):
    _appdata = Path(os.environ.get("APPDATA", Path.home() / "AppData" / "Roaming"))
    DATA_DIR = _appdata / "NeatKit"
else:
    DATA_DIR = APP_DIR / "data"
STATE_FILE = DATA_DIR / "state.json"

DEFAULT_OUTPUT = str(Path.home() / "Downloads" / "NeatKit")


DEFAULT_HIDDEN = [
    "regex_tester",
    "base64_url",
    "timestamp_cron",
    "hash_verifier",
    "batch_replace",
]


def _default_state() -> dict[str, Any]:
    return {
        "settings": {
            "output_dir": DEFAULT_OUTPUT,
            "keep_undo_log": True,
            "strict_offline": True,
            "track_recent_tools": True,
            "theme": "obsidian",
            "launch_mode": "maximized",
            "last_window_mode": "maximized",
        },
        "favorites": ["bulk_renamer", "image_compressor", "pdf_merge_split"],
        "hidden_tools": list(DEFAULT_HIDDEN),
        "recent_tools": [],
        "stats": {
            "files_processed": 0,
        },
        "history": [],
        "undo_batches": [],
        "focus_sessions": [],
        "snippets": [
            {"id": "sn_welcome", "title": "Quick Greeting", "content": "Hi, thanks for reaching out! I'll get back to you shortly."}
        ],
    }


def _ensure_data_dir() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)


def load_state() -> dict[str, Any]:
    _ensure_data_dir()
    if not STATE_FILE.exists():
        state = _default_state()
        save_state(state)
        return state
    try:
        with STATE_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
    except (json.JSONDecodeError, OSError):
        state = _default_state()
        save_state(state)
        return state

    defaults = _default_state()
    for key, val in defaults.items():
        if key not in data:
            data[key] = val
    for skey, sval in defaults["settings"].items():
        if skey not in data["settings"]:
            data["settings"][skey] = sval
    return data


def save_state(state: dict[str, Any]) -> None:
    _ensure_data_dir()
    tmp_file = STATE_FILE.with_suffix(".tmp")
    with tmp_file.open("w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)
    os.replace(tmp_file, STATE_FILE)


def now_label() -> str:
    return datetime.now().strftime("%b %d, %I:%M %p")


def record_history(
    tool_id: str,
    title: str,
    subtitle: str,
    status: str = "Completed",
    badge_type: str = "green",
    files_count: int = 0,
    output_path: str = "",
    undo_batch_id: str = "",
) -> dict[str, Any]:
    state = load_state()
    entry = {
        "id": f"h_{int(datetime.now().timestamp() * 1000)}",
        "tool_id": tool_id,
        "title": title,
        "subtitle": subtitle,
        "timestamp": now_label(),
        "status": status,
        "badge_type": badge_type,
        "output_path": output_path,
        "undo_batch_id": undo_batch_id,
        "undone": False,
    }
    state["history"].insert(0, entry)
    state["history"] = state["history"][:60]
    if files_count > 0:
        state["stats"]["files_processed"] = int(state["stats"].get("files_processed", 0)) + files_count
    save_state(state)
    return entry


def get_focus_today() -> dict[str, int]:
    state = load_state()
    today_iso = date.today().isoformat()
    today_items = [s for s in state["focus_sessions"] if s.get("date") == today_iso]
    total_mins = sum(int(s.get("minutes", 0)) for s in today_items)
    return {"minutes": total_mins, "sessions": len(today_items)}
