"""Wave 1 Tool #5: Study Focus Timer (local session logging)."""

from __future__ import annotations

from datetime import date, datetime
from typing import Any

from core.storage import get_focus_today, load_state, record_history, save_state


def log_focus_session(minutes: int, label: str = "Focus Session") -> dict[str, Any]:
    mins = max(1, int(minutes))
    clean_label = (label or "Focus Session").strip()[:80]

    state = load_state()
    state["focus_sessions"].insert(
        0,
        {
            "date": date.today().isoformat(),
            "time": datetime.now().strftime("%I:%M %p"),
            "minutes": mins,
            "label": clean_label,
        },
    )
    state["focus_sessions"] = state["focus_sessions"][:200]
    save_state(state)

    record_history(
        tool_id="focus_timer",
        title=f"{mins} min — {clean_label}",
        subtitle="Study Focus Timer · Session logged",
        status="Completed",
        badge_type="amber",
        files_count=0,
    )

    return {
        "ok": True,
        "today": get_focus_today(),
        "recent": state["focus_sessions"][:8],
    }


def get_focus_summary() -> dict[str, Any]:
    state = load_state()
    return {
        "today": get_focus_today(),
        "recent": state.get("focus_sessions", [])[:8],
    }
