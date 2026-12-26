"""Automated smoke tests for NeatKit Wave 4 tools (and full 35/35 registry check)."""

from __future__ import annotations

import sys
import tempfile
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(APP_DIR))

from PIL import Image

from core import registry, storage
from tools import batch_replace, color_picker, disk_visualizer, md_to_pdf


def run_all() -> None:
    ready_count = sum(1 for t in registry.TOOLS if t["status"] == "ready")
    print(f"Registry check: {len(registry.TOOLS)} tools | {ready_count} ready (ALL 4 WAVES)")
    assert len(registry.TOOLS) == 35 and ready_count == 35

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        storage.DATA_DIR = tmp_dir / "data"
        storage.STATE_FILE = storage.DATA_DIR / "state.json"
        st = storage.load_state()
        st["settings"]["output_dir"] = str(tmp_dir / "out")
        storage.save_state(st)

        # 1. Folder Size Visualizer
        sub = tmp_dir / "big"
        sub.mkdir()
        (sub / "blob.bin").write_bytes(b"x" * 20480)
        ds = disk_visualizer.analyze_folder(str(tmp_dir))
        assert ds["ok"] and len(ds["items"]) >= 1
        print("PASS: Folder Size Visualizer")

        # 2. Palette Extractor
        img_p = tmp_dir / "pal.png"
        img = Image.new("RGB", (120, 60), (245, 158, 11))
        img.save(img_p)
        cp = color_picker.extract_palette(str(img_p), 5)
        assert cp["ok"] and len(cp["colors"]) >= 1
        print("PASS: Palette Extractor")

        # 3. Markdown to Printable PDF/HTML Notes
        md = md_to_pdf.save_printable_notes("# Title\n\n- **Bold** item\n- `code`", "notes_test")
        assert md["ok"] and Path(md["output_path"]).exists()
        print("PASS: Markdown to PDF Notes")

        # 4. Batch Text File Replace
        t1, t2 = tmp_dir / "t1.txt", tmp_dir / "t2.txt"
        t1.write_text("hello old world old", encoding="utf-8")
        t2.write_text("nothing here", encoding="utf-8")
        prev = batch_replace.preview_batch_replace([str(t1), str(t2)], "old", "new")
        assert prev["ok"] and prev["total_hits"] == 2
        exe = batch_replace.execute_batch_replace([str(t1), str(t2)], "old", "new")
        assert exe["ok"] and exe["files"] == 1 and exe["replacements"] == 2
        assert t1.read_text(encoding="utf-8") == "hello new world new"
        print("PASS: Batch Text File Replace")

    print("ALL WAVE 4 TESTS PASSED — 35 / 35 TOOLS COMPLETE!")


if __name__ == "__main__":
    run_all()
