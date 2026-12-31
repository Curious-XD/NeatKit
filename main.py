"""NeatKit — 100% offline Windows daily utility toolbox (pywebview + Python backend)."""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path
from typing import Any

import webview

from core.registry import CATEGORIES, TOOLS, get_category_counts, get_tool
from core.storage import get_focus_today, load_state, save_state
from tools import (
    batch_replace,
    bulk_renamer,
    color_picker,
    csv_json_tool,
    desktop_organizer,
    disk_visualizer,
    duplicate_finder,
    empty_cleaner,
    exif_stripper,
    focus_timer,
    folder_organizer,
    hash_verifier,
    image_compressor,
    images_to_pdf,
    md_to_pdf,
    pdf_compressor,
    pdf_merge_split,
    pdf_protect,
    pdf_rotator,
    pdf_text_extractor,
    qr_generator,
    screenshot_redactor,
    social_cropper,
    srt_cleaner,
    text_cleaner,
    text_diff,
)

APP_DIR = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
UI_INDEX = APP_DIR / "ui" / "index.html"
APP_ICON = APP_DIR / "assets" / "neatkit.ico"


class NeatKitAPI:
    def __init__(self) -> None:
        self._window: webview.Window | None = None

    def set_window(self, window: webview.Window) -> None:
        self._window = window

    # --- Bootstrap / State ---
    def get_bootstrap(self) -> dict[str, Any]:
        state = load_state()
        return {
            "app_name": "NeatKit",
            "version": "1.1.0",
            "tools": TOOLS,
            "categories": CATEGORIES,
            "category_counts": get_category_counts(),
            "favorites": state.get("favorites", []),
            "hidden_tools": state.get("hidden_tools", []),
            "recent_tools": state.get("recent_tools", [])[:8],
            "settings": state.get("settings", {}),
            "history": state.get("history", [])[:40],
            "stats": {
                "ready_tools": sum(1 for t in TOOLS if t["status"] == "ready"),
                "total_tools": len(TOOLS),
                "files_processed": state.get("stats", {}).get("files_processed", 0),
                "focus_today": get_focus_today(),
            },
            "focus_recent": state.get("focus_sessions", [])[:8],
            "has_undo": len(state.get("undo_batches", [])) > 0,
        }

    def toggle_favorite(self, tool_id: str) -> dict[str, Any]:
        if not isinstance(tool_id, str) or get_tool(tool_id) is None:
            return {"ok": False, "message": f"Unknown tool id: {tool_id}"}
        state = load_state()
        favs: list[str] = list(state.get("favorites", []))
        if tool_id in favs:
            favs.remove(tool_id)
        else:
            favs.append(tool_id)
        state["favorites"] = favs
        save_state(state)
        return {"ok": True, "favorites": favs}

    def toggle_hidden(self, tool_id: str) -> dict[str, Any]:
        if not isinstance(tool_id, str) or get_tool(tool_id) is None:
            return {"ok": False, "message": f"Unknown tool id: {tool_id}"}
        state = load_state()
        hidden: list[str] = list(state.get("hidden_tools", []))
        if tool_id in hidden:
            hidden.remove(tool_id)
            action = "restored"
        else:
            hidden.append(tool_id)
            action = "hidden"
        state["hidden_tools"] = hidden
        save_state(state)
        return {"ok": True, "hidden_tools": hidden, "action": action}

    def restore_all_hidden(self) -> dict[str, Any]:
        state = load_state()
        state["hidden_tools"] = []
        save_state(state)
        return {"ok": True, "hidden_tools": []}

    VALID_THEMES = ("obsidian", "obsidian_pro", "arctic_minimal", "frost", "sage")
    VALID_LAUNCH_MODES = ("maximized", "fullscreen", "windowed", "remember")
    VALID_WINDOW_MODES = ("maximized", "fullscreen", "windowed")
    BOOL_SETTINGS = ("keep_undo_log", "strict_offline", "track_recent_tools", "onboarding_completed")

    def update_setting(self, key: str, value: Any) -> dict[str, Any]:
        if key == "theme":
            if not isinstance(value, str) or value not in self.VALID_THEMES:
                return {"ok": False, "message": f"Invalid theme '{value}'. Allowed: {', '.join(self.VALID_THEMES)}"}
        elif key == "launch_mode":
            if not isinstance(value, str) or value not in self.VALID_LAUNCH_MODES:
                return {"ok": False, "message": f"Invalid launch mode '{value}'."}
        elif key == "last_window_mode":
            if not isinstance(value, str) or value not in self.VALID_WINDOW_MODES:
                return {"ok": False, "message": f"Invalid window mode '{value}'."}
        elif key in self.BOOL_SETTINGS:
            if not isinstance(value, bool):
                return {"ok": False, "message": f"Setting '{key}' must be a boolean (true/false)."}
        elif key == "output_dir":
            if not isinstance(value, str) or not value.strip():
                return {"ok": False, "message": "Output directory must be a non-empty path string."}
            try:
                p = Path(value.strip())
                if "\x00" in value:
                    return {"ok": False, "message": "Output directory contains invalid characters."}
                value = str(p)
            except (TypeError, ValueError) as exc:
                return {"ok": False, "message": f"Invalid output directory: {exc}"}
        else:
            return {"ok": False, "message": f"Unknown setting '{key}'."}

        state = load_state()
        state["settings"][key] = value
        save_state(state)
        return {"ok": True, "settings": state["settings"]}

    def record_recent_tool(self, tool_id: str) -> dict[str, Any]:
        if not isinstance(tool_id, str) or get_tool(tool_id) is None:
            return {"ok": False, "message": f"Unknown tool id: {tool_id}"}
        state = load_state()
        if not state["settings"].get("track_recent_tools", True):
            return {"ok": True, "recent_tools": state.get("recent_tools", [])[:8]}
        recents: list[str] = [r for r in state.get("recent_tools", []) if r != tool_id]
        recents.insert(0, tool_id)
        state["recent_tools"] = recents[:8]
        save_state(state)
        return {"ok": True, "recent_tools": state["recent_tools"]}

    def reset_settings(self) -> dict[str, Any]:
        from core.storage import DEFAULT_OUTPUT
        state = load_state()
        state["settings"] = {
            "output_dir": DEFAULT_OUTPUT,
            "keep_undo_log": True,
            "strict_offline": True,
            "track_recent_tools": True,
            "theme": "obsidian",
        }
        save_state(state)
        return {"ok": True, "settings": state["settings"]}

    def clear_history(self) -> dict[str, Any]:
        state = load_state()
        state["history"] = []
        save_state(state)
        return {"ok": True}

    def open_folder(self, folder_path: str = "") -> dict[str, Any]:
        state = load_state()
        target = Path(folder_path or state["settings"]["output_dir"])
        target.mkdir(parents=True, exist_ok=True)
        try:
            os.startfile(str(target))  # type: ignore[attr-defined]
            return {"ok": True}
        except Exception:
            try:
                subprocess.Popen(["explorer", str(target)])
                return {"ok": True}
            except Exception as exc:
                return {"ok": False, "message": str(exc)}

    # --- Native Windows Pickers ---
    def pick_files(self, file_types: list[str] | None = None) -> list[str]:
        if not self._window:
            return []
        ft_tuple = tuple(file_types) if file_types else ("All files (*.*)",)
        result = self._window.create_file_dialog(
            webview.OPEN_DIALOG,
            allow_multiple=True,
            file_types=ft_tuple,
        )
        return list(result) if result else []

    def pick_folder(self) -> str:
        if not self._window:
            return ""
        result = self._window.create_file_dialog(webview.FOLDER_DIALOG)
        return str(result[0]) if result else ""

    def list_folder_files(self, folder_path: str) -> list[str]:
        p = Path(folder_path)
        if not p.exists() or not p.is_dir():
            return []
        return sorted(str(item) for item in p.iterdir() if item.is_file())

    def choose_output_dir(self) -> dict[str, Any]:
        folder = self.pick_folder()
        if not folder:
            return {"ok": False}
        state = load_state()
        state["settings"]["output_dir"] = folder
        save_state(state)
        return {"ok": True, "output_dir": folder}

    # --- Wave 1 Tool #1: Bulk File Renamer ---
    def renamer_preview(self, file_paths: list[str], rules: dict[str, Any]) -> list[dict[str, Any]]:
        return bulk_renamer.preview_rename(file_paths, rules)

    def renamer_execute(self, file_paths: list[str], rules: dict[str, Any]) -> dict[str, Any]:
        return bulk_renamer.execute_rename(file_paths, rules)

    def renamer_undo(self, batch_id: str = "") -> dict[str, Any]:
        return bulk_renamer.undo_rename_batch(batch_id)

    # --- Wave 1 Tool #2: Exact-KB Image Compressor ---
    def compress_images(self, file_paths: list[str], options: dict[str, Any]) -> dict[str, Any]:
        return image_compressor.compress_images(file_paths, options)

    # --- Wave 1 Tool #3: PDF Merge & Split ---
    def pdf_inspect(self, file_paths: list[str]) -> list[dict[str, Any]]:
        return pdf_merge_split.inspect_pdfs(file_paths)

    def pdf_merge(self, file_paths: list[str], output_name: str = "merged_neatkit") -> dict[str, Any]:
        return pdf_merge_split.merge_pdfs(file_paths, output_name)

    def pdf_split(self, file_path: str, page_range: str, output_name: str = "") -> dict[str, Any]:
        return pdf_merge_split.split_pdf(file_path, page_range, output_name)

    # --- Wave 1 Tool #4: Messy Text Cleaner ---
    def clean_text(self, text: str, action: str) -> dict[str, Any]:
        return text_cleaner.clean_text(text, action)

    # --- Wave 1 Tool #5: Study Focus Timer ---
    def log_focus(self, minutes: int, label: str = "Focus Session") -> dict[str, Any]:
        return focus_timer.log_focus_session(minutes, label)

    def get_focus(self) -> dict[str, Any]:
        return focus_timer.get_focus_summary()

    # --- Wave 1 Tool #6: CSV / JSON Tool ---
    def csv_to_json(self, csv_text: str) -> dict[str, Any]:
        return csv_json_tool.csv_to_json(csv_text)

    def json_to_csv(self, json_text: str) -> dict[str, Any]:
        return csv_json_tool.json_to_csv(json_text)

    def prettify_json(self, json_text: str) -> dict[str, Any]:
        return csv_json_tool.prettify_json(json_text)

    # --- Wave 2 Tools ---
    def organize_preview(self, folder_path: str) -> dict[str, Any]:
        return folder_organizer.preview_organize(folder_path)

    def organize_execute(self, folder_path: str) -> dict[str, Any]:
        return folder_organizer.execute_organize(folder_path)

    def scan_duplicates(self, folder_path: str, recursive: bool = True) -> dict[str, Any]:
        return duplicate_finder.scan_duplicates(folder_path, recursive)

    def delete_duplicates(self, paths: list[str]) -> dict[str, Any]:
        return duplicate_finder.delete_duplicate_files(paths)

    def save_redacted_png(self, data_url: str, output_name: str = "") -> dict[str, Any]:
        return screenshot_redactor.save_redacted_png(data_url, output_name)

    def images_to_pdf(self, file_paths: list[str], output_name: str = "images_neatkit") -> dict[str, Any]:
        return images_to_pdf.images_to_pdf(file_paths, output_name)

    def pdf_rotate(self, file_path: str, angle: int = 90, page_range: str = "") -> dict[str, Any]:
        return pdf_rotator.rotate_pdf(file_path, angle, page_range)

    def pdf_extract_text(self, file_path: str) -> dict[str, Any]:
        return pdf_text_extractor.extract_pdf_text(file_path)

    def clean_srt(self, srt_text: str, join_paragraphs: bool = True, dedupe: bool = True) -> dict[str, Any]:
        return srt_cleaner.clean_srt(srt_text, join_paragraphs, dedupe)

    def generate_qr(self, text: str, output_name: str = "") -> dict[str, Any]:
        return qr_generator.generate_qr(text, output_name)

    # --- Wave 3 Tools ---
    def compute_hashes(self, file_path: str, expected_hash: str = "") -> dict[str, Any]:
        return hash_verifier.compute_hashes(file_path, expected_hash)

    def scan_empty_folders(self, folder_path: str) -> dict[str, Any]:
        return empty_cleaner.scan_empty_folders(folder_path)

    def remove_empty_folders(self, folders: list[str]) -> dict[str, Any]:
        return empty_cleaner.remove_empty_folders(folders)

    def restore_empty_folders(self, manifest_id: str = "") -> dict[str, Any]:
        return empty_cleaner.restore_empty_folders(manifest_id)

    def strip_exif(self, file_paths: list[str]) -> dict[str, Any]:
        return exif_stripper.strip_exif(file_paths)

    def crop_image_ratio(self, file_path: str, ratio_key: str = "16:9") -> dict[str, Any]:
        return social_cropper.crop_image_ratio(file_path, ratio_key)

    def compress_pdf(self, file_path: str) -> dict[str, Any]:
        return pdf_compressor.compress_pdf(file_path)

    def protect_pdf(self, file_path: str, password: str) -> dict[str, Any]:
        return pdf_protect.protect_pdf(file_path, password)

    def unlock_pdf(self, file_path: str, password: str) -> dict[str, Any]:
        return pdf_protect.unlock_pdf(file_path, password)

    def diff_texts(self, left_text: str, right_text: str) -> dict[str, Any]:
        return text_diff.diff_texts(left_text, right_text)

    def get_snippets(self) -> list[dict[str, str]]:
        return load_state().get("snippets", [])

    def add_snippet(self, title: str, content: str) -> dict[str, Any]:
        from datetime import datetime
        state = load_state()
        snippets = state.setdefault("snippets", [])
        snippets.insert(0, {
            "id": f"sn_{int(datetime.now().timestamp() * 1000)}",
            "title": (title or "Untitled").strip()[:60],
            "content": content or "",
        })
        save_state(state)
        return {"ok": True, "snippets": snippets}

    def delete_snippet(self, snippet_id: str) -> dict[str, Any]:
        state = load_state()
        state["snippets"] = [s for s in state.get("snippets", []) if s.get("id") != snippet_id]
        save_state(state)
        return {"ok": True, "snippets": state["snippets"]}

    # --- Wave 4 Tools ---
    def analyze_folder_size(self, folder_path: str) -> dict[str, Any]:
        return disk_visualizer.analyze_folder(folder_path)

    def extract_palette(self, file_path: str, count: int = 6) -> dict[str, Any]:
        return color_picker.extract_palette(file_path, count)

    def export_md_notes(self, md_text: str, output_name: str = "") -> dict[str, Any]:
        return md_to_pdf.save_printable_notes(md_text, output_name)

    def preview_batch_replace(self, file_paths: list[str], find_text: str, replace_text: str) -> dict[str, Any]:
        return batch_replace.preview_batch_replace(file_paths, find_text, replace_text)

    def execute_batch_replace(self, file_paths: list[str], find_text: str, replace_text: str) -> dict[str, Any]:
        return batch_replace.execute_batch_replace(file_paths, find_text, replace_text)

    # --- Tool #36: Smart Desktop Organizer + Zone Wallpaper Maker ---
    def scan_desktop(self, include_folders: bool = False) -> dict[str, Any]:
        return desktop_organizer.scan_desktop(include_folders=include_folders)

    def execute_desktop_organize(self, selected_paths: list[str], destination_mode: str = "documents") -> dict[str, Any]:
        return desktop_organizer.execute_desktop_organize(selected_paths, destination_mode=destination_mode)

    def create_zone_wallpaper(self, image_path: str, labels: list[str] | None = None) -> dict[str, Any]:
        return desktop_organizer.create_zone_wallpaper(image_path, labels=labels)

    # --- Dashboard Quick Drop & Preview (strictly read-only) ---
    def inspect_preview_paths(self, paths: list[str]) -> list[dict[str, Any]]:
        import base64
        import io
        from PIL import Image

        img_exts = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}
        txt_exts = {".txt", ".md", ".csv", ".json", ".py", ".js", ".html", ".css", ".xml", ".log", ".ini", ".srt", ".vtt"}
        results: list[dict[str, Any]] = []

        for raw in paths[:12]:
            p = Path(raw)
            if not p.exists():
                continue
            if p.is_dir():
                try:
                    entries = list(p.iterdir())
                    f_cnt = sum(1 for x in entries if x.is_file())
                    d_cnt = sum(1 for x in entries if x.is_dir())
                    meta = f"{f_cnt} file{'s' if f_cnt != 1 else ''}, {d_cnt} folder{'s' if d_cnt != 1 else ''}"
                except OSError:
                    meta = "Folder"
                results.append({"name": p.name or str(p), "path": str(p), "ext": "dir", "kind": "folder", "meta": meta})
                continue

            ext = p.suffix.lower()
            try:
                sz = p.stat().st_size
            except OSError:
                sz = 0
            if sz < 1024:
                size_lbl = f"{sz} B"
            elif sz < 1024 * 1024:
                size_lbl = f"{sz / 1024:.1f} KB"
            else:
                size_lbl = f"{sz / (1024 * 1024):.1f} MB"
            meta = f"{ext.lstrip('.').upper() or 'FILE'} · {size_lbl}"

            item: dict[str, Any] = {
                "name": p.name,
                "path": str(p),
                "ext": ext.lstrip("."),
                "kind": "pdf" if ext == ".pdf" else "file",
                "meta": meta,
            }

            if ext in img_exts:
                try:
                    with Image.open(p) as im:
                        im.thumbnail((220, 220))
                        buf = io.BytesIO()
                        im.convert("RGBA" if im.mode in ("RGBA", "P") else "RGB").save(buf, format="PNG")
                        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
                        item["kind"] = "image"
                        item["preview_url"] = f"data:image/png;base64,{b64}"
                except Exception:
                    pass
            elif ext in txt_exts:
                try:
                    with p.open("r", encoding="utf-8", errors="replace") as f:
                        lines = [next(f, "") for _ in range(6)]
                    snippet = "".join(lines).strip()[:320]
                    item["kind"] = "text"
                    item["snippet"] = snippet or "(Empty text file)"
                except Exception:
                    pass
            results.append(item)
        return results


    # --- Native Window Mode Management (OS-level pywebview APIs) ---
    def get_window_mode(self) -> dict[str, Any]:
        state = load_state()
        return {
            "mode": getattr(self, "_window_mode", "maximized"),
            "launch_mode": state.get("settings", {}).get("launch_mode", "maximized"),
        }

    def set_window_mode(self, mode: str) -> dict[str, Any]:
        if not self._window:
            return {"ok": False}
        target = mode if mode in ("maximized", "fullscreen", "windowed") else "maximized"
        cur = getattr(self, "_window_mode", "maximized")
        try:
            if target == "fullscreen":
                if cur != "fullscreen":
                    self._window.toggle_fullscreen()
            elif target == "maximized":
                if cur == "fullscreen":
                    self._window.toggle_fullscreen()
                self._window.maximize()
            else:
                if cur == "fullscreen":
                    self._window.toggle_fullscreen()
                else:
                    self._window.restore()
            self._window_mode = target
            state = load_state()
            state["settings"]["last_window_mode"] = target
            save_state(state)
            return {"ok": True, "mode": target}
        except Exception as exc:
            return {"ok": False, "message": str(exc)}

    def toggle_fullscreen(self) -> dict[str, Any]:
        cur = getattr(self, "_window_mode", "maximized")
        return self.set_window_mode("maximized" if cur == "fullscreen" else "fullscreen")

    def uninstall_neatkit(self, remove_data: bool = True) -> dict[str, Any]:
        """Remove local saved data and (when running as frozen EXE) schedule folder removal on exit."""
        import shutil
        from core.storage import DATA_DIR

        if not getattr(sys, "frozen", False):
            # Dev / source mode safety: never delete the user's source code repo!
            return {
                "ok": False,
                "is_dev": True,
                "message": "You're running NeatKit from source code. To uninstall, just close it and delete this folder (and data/ if desired).",
            }

        exe_dir = Path(sys.executable).resolve().parent
        # Safety check: never delete root/system/home directories
        if len(exe_dir.parts) <= 2 or exe_dir == Path.home():
            return {"ok": False, "message": "Refusing to remove an unsafe directory path."}

        data_dir = Path(DATA_DIR).resolve()
        if remove_data and data_dir.exists():
            try:
                shutil.rmtree(data_dir, ignore_errors=True)
            except OSError:
                pass

        # Spawn detached Windows cmd to remove the extracted EXE folder after NeatKit exits
        try:
            cmd = f'timeout /t 2 /nobreak >nul & rmdir /s /q "{exe_dir}"'
            subprocess.Popen(
                ["cmd.exe", "/c", cmd],
                creationflags=0x00000008 | 0x08000000,  # DETACHED_PROCESS | CREATE_NO_WINDOW
                close_fds=True,
            )
            if self._window:
                self._window.destroy()
            return {"ok": True, "message": "Uninstalling NeatKit..."}
        except Exception as exc:
            return {"ok": False, "message": f"Could not complete uninstall: {exc}"}

    def minimize_window(self) -> dict[str, Any]:
        if not self._window:
            return {"ok": False}
        self._window.minimize()
        return {"ok": True}

    def toggle_maximize_window(self) -> dict[str, Any]:
        cur = getattr(self, "_window_mode", "maximized")
        return self.set_window_mode("windowed" if cur == "maximized" else "maximized")

    def close_window(self) -> dict[str, Any]:
        if not self._window:
            return {"ok": False}
        self._window.destroy()
        return {"ok": True}


def main() -> None:
    state = load_state()
    settings = state.get("settings", {})
    launch_mode = settings.get("launch_mode", "maximized")
    if launch_mode == "remember":
        effective = settings.get("last_window_mode", "maximized")
    else:
        effective = launch_mode if launch_mode in ("maximized", "fullscreen", "windowed") else "maximized"

    api = NeatKitAPI()
    api._window_mode = effective  # type: ignore[attr-defined]
    theme = settings.get("theme", "obsidian")
    bg_map = {
        "obsidian_pro": "#111214",
        "arctic_minimal": "#f4f6f8",
        "frost": "#d7e7ea",
        "sage": "#eaece6",
    }
    window = webview.create_window(
        title="NeatKit",
        url=UI_INDEX.as_uri(),
        js_api=api,
        width=1280,
        height=820,
        min_size=(920, 620),
        frameless=False,
        maximized=(effective == "maximized"),
        fullscreen=(effective == "fullscreen"),
        background_color=bg_map.get(theme, "#141416"),
    )
    api.set_window(window)

    def on_closing() -> None:
        try:
            st = load_state()
            st["settings"]["last_window_mode"] = getattr(api, "_window_mode", "maximized")
            save_state(st)
        except Exception:
            pass

    window.events.closing += on_closing
    webview.start(debug=False, icon=str(APP_ICON) if APP_ICON.exists() else None)


if __name__ == "__main__":
    main()
