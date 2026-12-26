"""Comprehensive pytest suite for NeatKit stability, safety, storage, API validation & tools."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from core import registry, storage
from main import NeatKitAPI
from tools import (
    batch_replace,
    bulk_renamer,
    csv_json_tool,
    duplicate_finder,
    empty_cleaner,
    hash_verifier,
    qr_generator,
    text_cleaner,
    text_diff,
)


@pytest.fixture()
def isolated_storage(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    data_dir = tmp_path / "data"
    state_file = data_dir / "state.json"
    monkeypatch.setattr(storage, "DATA_DIR", data_dir)
    monkeypatch.setattr(storage, "STATE_FILE", state_file)
    return state_file


# --- 1. Registry & UI Integrity ---
def test_registry_counts_and_unique_ids() -> None:
    ids = [t["id"] for t in registry.TOOLS]
    assert len(ids) == 36
    assert len(set(ids)) == 36
    ready = [t for t in registry.TOOLS if t["status"] == "ready"]
    planned = [t for t in registry.TOOLS if t["status"] != "ready"]
    assert len(ready) == 35
    assert len(planned) == 1
    assert sum(c["count"] for c in registry.get_category_counts()) == 36


def test_every_registered_tool_has_html_view() -> None:
    html = (ROOT / "ui" / "index.html").read_text(encoding="utf-8")
    missing = [t["id"] for t in registry.TOOLS if f'id="view-tool-{t["id"]}"' not in html]
    assert missing == [], f"Missing HTML views: {missing}"


def test_zero_external_network_imports() -> None:
    bad_patterns = ("import requests", "import urllib", "import httpx", "import socket", "urlopen")
    offenders: list[str] = []
    for py_file in list((ROOT / "tools").glob("*.py")) + [ROOT / "main.py"]:
        text = py_file.read_text(encoding="utf-8")
        for pat in bad_patterns:
            if pat in text:
                offenders.append(f"{py_file.name}: {pat}")
    assert offenders == [], f"Unexpected network imports: {offenders}"


# --- 2. Storage Reliability & Recovery ---
def test_storage_backs_up_corrupt_json_and_recovers(isolated_storage: Path) -> None:
    isolated_storage.parent.mkdir(parents=True, exist_ok=True)
    isolated_storage.write_text("{not valid json!!!", encoding="utf-8")

    st = storage.load_state()
    assert isinstance(st["settings"], dict)
    assert isinstance(st["favorites"], list)
    backups = list(isolated_storage.parent.glob("state.corrupt.*.bak"))
    assert len(backups) == 1
    assert backups[0].read_text(encoding="utf-8") == "{not valid json!!!"


def test_storage_handles_invalid_utf8_safely(isolated_storage: Path) -> None:
    isolated_storage.parent.mkdir(parents=True, exist_ok=True)
    isolated_storage.write_bytes(b"\xff\xfe\x00\x01corrupt")

    st = storage.load_state()
    assert st["settings"]["theme"] == "obsidian"
    assert len(list(isolated_storage.parent.glob("state.corrupt.*.bak"))) == 1


def test_storage_validates_types_and_preserves_valid_data(isolated_storage: Path) -> None:
    isolated_storage.parent.mkdir(parents=True, exist_ok=True)
    isolated_storage.write_text(
        json.dumps({
            "favorites": ["bulk_renamer", 123, None],
            "hidden_tools": "not-a-list",
            "stats": {"files_processed": -5},
            "settings": {
                "theme": "frost",
                "keep_undo_log": "yes",  # invalid type -> fallback True
                "output_dir": "C:\\Temp\\NeatKit",
            },
        }),
        encoding="utf-8",
    )
    st = storage.load_state()
    assert st["favorites"] == ["bulk_renamer"]
    assert isinstance(st["hidden_tools"], list)
    assert st["stats"]["files_processed"] == 0
    assert st["settings"]["theme"] == "frost"
    assert st["settings"]["keep_undo_log"] is True
    assert st["settings"]["output_dir"] == "C:\\Temp\\NeatKit"
    # Atomic write leaves no stray .tmp files
    assert list(isolated_storage.parent.glob("*.tmp")) == []


# --- 3. Settings & API Validation ---
def test_api_validates_settings_and_tool_ids(isolated_storage: Path) -> None:
    api = NeatKitAPI()

    assert api.update_setting("theme", "frost")["ok"] is True
    assert api.update_setting("theme", "obsidian_pro")["ok"] is True
    assert api.update_setting("theme", "arctic_minimal")["ok"] is True
    assert api.update_setting("theme", "banana")["ok"] is False

    assert api.update_setting("launch_mode", "maximized")["ok"] is True
    assert api.update_setting("launch_mode", "invalid_mode")["ok"] is False

    assert api.update_setting("keep_undo_log", False)["ok"] is True
    assert api.update_setting("keep_undo_log", "false")["ok"] is False

    assert api.update_setting("output_dir", "")["ok"] is False
    assert api.update_setting("output_dir", "bad\x00path")["ok"] is False

    assert api.toggle_favorite("nonexistent_tool")["ok"] is False
    assert api.toggle_hidden("nonexistent_tool")["ok"] is False
    assert api.record_recent_tool("nonexistent_tool")["ok"] is False
    assert api.toggle_favorite("bulk_renamer")["ok"] is True


# --- 4. Bulk File Renamer + Undo ---
def test_bulk_renamer_preview_execute_and_undo(tmp_path: Path, isolated_storage: Path) -> None:
    f1 = tmp_path / "photo one.txt"
    f2 = tmp_path / "photo two.txt"
    f1.write_text("a", encoding="utf-8")
    f2.write_text("b", encoding="utf-8")

    rules = {"prefix": "nk_", "use_numbering": True, "start_num": 1, "padding": 2, "lowercase": True, "spaces_to_hyphens": True}
    preview = bulk_renamer.preview_rename([str(f1), str(f2), str(tmp_path / "missing.txt")], rules)
    assert preview[0]["status"] == "ready"
    assert preview[0]["new_name"] == "nk_01_photo-one.txt"
    assert preview[2]["status"] == "missing"

    res = bulk_renamer.execute_rename([str(f1), str(f2)], rules)
    assert res["ok"] is True
    assert (tmp_path / "nk_01_photo-one.txt").exists()

    undo = bulk_renamer.undo_rename_batch(res["batch_id"])
    assert undo["ok"] is True
    assert f1.exists() and f2.exists()


# --- 5. Duplicate File Finder ---
def test_duplicate_finder_ranks_original_first_and_reports_missing(tmp_path: Path, isolated_storage: Path) -> None:
    orig = tmp_path / "image.png"
    copy1 = tmp_path / "image (1).png"
    copy2 = tmp_path / "image - Copy.png"
    payload = b"x" * 2048
    orig.write_bytes(payload)
    copy1.write_bytes(payload)
    copy2.write_bytes(payload)

    res = duplicate_finder.scan_duplicates(str(tmp_path))
    assert res["ok"] is True
    assert res["group_count"] == 1
    files = res["groups"][0]["files"]
    assert files[0]["name"] == "image.png"
    assert files[0]["is_original_pick"] is True

    # Missing file fails gracefully with individual error entry
    del_res = duplicate_finder.delete_duplicate_files([str(tmp_path / "nope.png")], use_recycle_bin=False)
    assert del_res["ok"] is False
    assert del_res["deleted"] == 0
    assert len(del_res["failed"]) == 1

    # Invalid folder
    assert duplicate_finder.scan_duplicates(str(tmp_path / "missing_dir"))["ok"] is False


# --- 6. Empty Folder Cleaner + Manifest & Restore ---
def test_empty_cleaner_manifest_restore_and_nonempty_guard(tmp_path: Path, isolated_storage: Path) -> None:
    empty_parent = tmp_path / "empty_parent"
    empty_child = empty_parent / "empty_child"
    empty_child.mkdir(parents=True)

    nonempty = tmp_path / "keep_me"
    nonempty.mkdir()
    (nonempty / "file.txt").write_text("important", encoding="utf-8")

    scan = empty_cleaner.scan_empty_folders(str(tmp_path))
    assert scan["ok"] is True
    assert str(empty_child) in scan["folders"]
    assert str(empty_parent) in scan["folders"]
    assert str(nonempty) not in scan["folders"]

    # Attempting to remove non-empty directory must fail safely
    rem = empty_cleaner.remove_empty_folders([str(empty_child), str(empty_parent), str(nonempty)])
    assert rem["ok"] is True
    assert rem["removed"] == 2
    assert nonempty.exists()
    assert len(rem["failed"]) == 1
    assert rem["manifest_id"]

    # Restore recreated folder structure
    restored = empty_cleaner.restore_empty_folders(rem["manifest_id"])
    assert restored["ok"] is True
    assert restored["restored"] == 2
    assert empty_child.exists() and empty_parent.exists()


# --- 7. Text, Data, Hash, QR & Diff Edge Cases ---
def test_text_cleaner_and_diff_and_csv_json_and_hash(tmp_path: Path, isolated_storage: Path) -> None:
    cleaned = text_cleaner.clean_text("hello\nhello\nworld", "dedupe")
    assert cleaned["ok"] is True
    assert "world" in cleaned["text"]

    diff = text_diff.diff_texts("line1\nline2", "line1\nline3")
    assert diff["ok"] is True

    j = csv_json_tool.csv_to_json("name,age\nAlice,20\nBob,21")
    assert j["ok"] is True
    assert csv_json_tool.json_to_csv(j["output"])["ok"] is True
    assert csv_json_tool.prettify_json("{bad json")["ok"] is False

    sample = tmp_path / "sample.txt"
    sample.write_text("hello neatkit", encoding="utf-8")
    h = hash_verifier.compute_hashes(str(sample))
    assert h["ok"] is True
    assert len(h["sha256"]) == 64

    assert hash_verifier.compute_hashes(str(tmp_path / "missing.txt"))["ok"] is False

    br = batch_replace.execute_batch_replace([str(sample)], "neatkit", "world")
    assert br["ok"] is True
    assert sample.read_text(encoding="utf-8") == "hello world"

    assert qr_generator.generate_qr("", "")["ok"] is False
