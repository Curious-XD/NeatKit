"""Automated smoke tests for all 6 NeatKit Wave 1 tools (uses temporary folder)."""

from __future__ import annotations

import sys
import tempfile
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(APP_DIR))

from PIL import Image
from pypdf import PdfWriter

from core import registry, storage
from tools import bulk_renamer, csv_json_tool, focus_timer, image_compressor, pdf_merge_split, text_cleaner


def run_all() -> None:
    print("Registry check:", len(registry.TOOLS), "tools |", sum(1 for t in registry.TOOLS if t["status"] == "ready"), "ready")
    assert len(registry.TOOLS) == 35
    assert sum(1 for t in registry.TOOLS if t["status"] == "ready") == 6

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)

        # Isolate state.json to temp dir during tests
        storage.DATA_DIR = tmp_dir / "data"
        storage.STATE_FILE = storage.DATA_DIR / "state.json"
        state = storage.load_state()
        state["settings"]["output_dir"] = str(tmp_dir / "out")
        storage.save_state(state)

        # 1. Bulk File Renamer + Undo
        f1 = tmp_dir / "chapter1 copy.txt"
        f2 = tmp_dir / "chapter2 copy.txt"
        f1.write_text("a", encoding="utf-8")
        f2.write_text("b", encoding="utf-8")
        rules = {"prefix": "notes_", "find_text": "copy", "replace_text": "final", "use_numbering": True, "start_num": 1, "padding": 2}
        preview = bulk_renamer.preview_rename([str(f1), str(f2)], rules)
        assert all(r["status"] == "ready" for r in preview)
        res_rn = bulk_renamer.execute_rename([str(f1), str(f2)], rules)
        assert res_rn["ok"] and res_rn["renamed"] == 2
        res_undo = bulk_renamer.undo_rename_batch(res_rn["batch_id"])
        assert res_undo["ok"] and res_undo["restored"] == 2
        assert f1.exists() and f2.exists()
        print("PASS: Bulk File Renamer + Undo")

        # 2. Exact-KB Image Compressor
        img_path = tmp_dir / "sample.png"
        img = Image.new("RGB", (900, 600), (80, 140, 210))
        img.save(img_path, format="PNG")
        res_img = image_compressor.compress_images([str(img_path)], {"target_kb": 50, "format": "JPEG"})
        assert res_img["ok"] and res_img["results"][0]["after_kb"] <= 50.0
        print(f"PASS: Image Compressor ({res_img['results'][0]['after_kb']} KB <= 50 KB)")

        # 3. PDF Merge & Split
        p1, p2 = tmp_dir / "a.pdf", tmp_dir / "b.pdf"
        for pdf_p, count in ((p1, 2), (p2, 3)):
            w = PdfWriter()
            for _ in range(count):
                w.add_blank_page(width=200, height=200)
            with pdf_p.open("wb") as fh:
                w.write(fh)
        res_merge = pdf_merge_split.merge_pdfs([str(p1), str(p2)], "test_merged")
        assert res_merge["ok"] and res_merge["pages"] == 5
        res_split = pdf_merge_split.split_pdf(res_merge["output_path"], "1-2, 5", "test_split")
        assert res_split["ok"] and res_split["pages"] == 3
        print("PASS: PDF Merge & Split")

        # 4. Messy Text Cleaner
        messy = "Hello\nworld\n\nSecond\nline"
        res_tx = text_cleaner.clean_text(messy, "fix_breaks")
        assert res_tx["text"] == "Hello world\n\nSecond line"
        res_dup = text_cleaner.clean_text("a\nb\na\nc", "remove_duplicates")
        assert res_dup["text"] == "a\nb\nc"
        print("PASS: Messy Text Cleaner")

        # 5. Study Focus Timer
        res_ft = focus_timer.log_focus_session(25, "Math Practice")
        assert res_ft["ok"] and res_ft["today"]["minutes"] == 25
        print("PASS: Study Focus Timer")

        # 6. CSV / JSON Tool
        res_cj = csv_json_tool.csv_to_json("name,score\nAmit,92\nRiya,88")
        assert res_cj["ok"] and res_cj["total_rows"] == 2
        res_jc = csv_json_tool.json_to_csv(res_cj["output"])
        assert res_jc["ok"] and "Amit,92" in res_jc["output"]
        print("PASS: CSV / JSON Tool")

    print("ALL 6 WAVE 1 TESTS PASSED!")


if __name__ == "__main__":
    run_all()
