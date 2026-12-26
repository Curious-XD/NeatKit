"""Automated smoke tests for NeatKit Wave 2 tools (uses temporary folder)."""

from __future__ import annotations

import base64
import io
import sys
import tempfile
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(APP_DIR))

from PIL import Image
from pypdf import PdfWriter

from core import registry, storage
from tools import (
    bulk_renamer,
    duplicate_finder,
    folder_organizer,
    images_to_pdf,
    pdf_rotator,
    pdf_text_extractor,
    qr_generator,
    screenshot_redactor,
    srt_cleaner,
)


def run_all() -> None:
    ready_count = sum(1 for t in registry.TOOLS if t["status"] == "ready")
    print(f"Registry check: {len(registry.TOOLS)} tools | {ready_count} ready (Wave 1 + Wave 2)")
    assert ready_count == 17

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        storage.DATA_DIR = tmp_dir / "data"
        storage.STATE_FILE = storage.DATA_DIR / "state.json"
        st = storage.load_state()
        st["settings"]["output_dir"] = str(tmp_dir / "out")
        storage.save_state(st)

        # 1. Smart Folder Organizer + Undo
        messy_dir = tmp_dir / "downloads"
        messy_dir.mkdir()
        (messy_dir / "photo.png").write_bytes(b"img")
        (messy_dir / "doc.pdf").write_bytes(b"pdf")
        (messy_dir / "script.py").write_text("print(1)", encoding="utf-8")
        plan = folder_organizer.preview_organize(str(messy_dir))
        assert plan["ok"] and len(plan["items"]) == 3
        res_org = folder_organizer.execute_organize(str(messy_dir))
        assert res_org["ok"] and res_org["moved"] == 3
        assert (messy_dir / "Images" / "photo.png").exists()
        undo_res = bulk_renamer.undo_rename_batch(res_org["batch_id"])
        assert undo_res["ok"] and undo_res["restored"] == 3
        assert (messy_dir / "photo.png").exists()
        print("PASS: Smart Folder Organizer + Undo")

        # 2. Duplicate File Finder
        dup_dir = tmp_dir / "dups"
        dup_dir.mkdir()
        (dup_dir / "orig.bin").write_bytes(b"EXACT_SAME_CONTENT" * 100)
        (dup_dir / "copy.bin").write_bytes(b"EXACT_SAME_CONTENT" * 100)
        (dup_dir / "other.bin").write_bytes(b"DIFFERENT")
        scan = duplicate_finder.scan_duplicates(str(dup_dir))
        assert scan["ok"] and scan["group_count"] == 1
        del_res = duplicate_finder.delete_duplicate_files([scan["groups"][0]["files"][1]["path"]])
        assert del_res["ok"] and del_res["deleted"] == 1
        print("PASS: Duplicate File Finder")

        # 3. Screenshot Redactor save
        buf = io.BytesIO()
        Image.new("RGB", (60, 40), (20, 20, 20)).save(buf, format="PNG")
        data_url = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
        sr_res = screenshot_redactor.save_redacted_png(data_url, "redacted_test")
        assert sr_res["ok"] and Path(sr_res["output_path"]).exists()
        print("PASS: Screenshot Redactor")

        # 4. Images to Single PDF
        i1, i2 = tmp_dir / "i1.png", tmp_dir / "i2.png"
        Image.new("RGB", (200, 200), (200, 100, 50)).save(i1)
        Image.new("RGB", (200, 200), (50, 100, 200)).save(i2)
        ip_res = images_to_pdf.images_to_pdf([str(i1), str(i2)], "album_test")
        assert ip_res["ok"] and ip_res["pages"] == 2
        print("PASS: Images to Single PDF")

        # 5. PDF Page Rotator
        pdf_path = tmp_dir / "rot.pdf"
        w = PdfWriter()
        w.add_blank_page(width=200, height=300)
        w.add_blank_page(width=200, height=300)
        with pdf_path.open("wb") as fh:
            w.write(fh)
        rot_res = pdf_rotator.rotate_pdf(str(pdf_path), 90, "1")
        assert rot_res["ok"] and rot_res["rotated"] == 1
        print("PASS: PDF Page Rotator")

        # 6. PDF Text Extractor
        ext_res = pdf_text_extractor.extract_pdf_text(str(pdf_path))
        assert ext_res["ok"] and ext_res["pages"] == 2
        print("PASS: PDF Text Extractor")

        # 7. Subtitle (.srt) Cleaner
        sample_srt = "1\n00:00:01,000 --> 00:00:03,000\n<i>Hello world!</i>\n\n2\n00:00:04,000 --> 00:00:06,000\nHello world!\n\n3\n00:00:06,500 --> 00:00:08,000\nSecond line."
        st_res = srt_cleaner.clean_srt(sample_srt, True, True)
        assert st_res["ok"] and st_res["text"] == "Hello world! Second line."
        print("PASS: Subtitle (.srt) Cleaner")

        # 8. Offline QR Generator
        qr_res = qr_generator.generate_qr("https://example.com", "qr_test")
        assert qr_res["ok"] and Path(qr_res["output_path"]).exists() and qr_res["data_url"].startswith("data:image/png;base64,")
        print("PASS: Offline QR Generator")

    print("ALL WAVE 2 BACKEND TESTS PASSED!")


if __name__ == "__main__":
    run_all()
