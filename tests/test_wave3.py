"""Automated smoke tests for NeatKit Wave 3 tools."""

from __future__ import annotations

import sys
import tempfile
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(APP_DIR))

from PIL import Image
from pypdf import PdfWriter

from core import registry, storage
from tools import empty_cleaner, exif_stripper, hash_verifier, pdf_compressor, pdf_protect, social_cropper, text_diff


def run_all() -> None:
    ready_count = sum(1 for t in registry.TOOLS if t["status"] == "ready")
    print(f"Registry check: {len(registry.TOOLS)} tools | {ready_count} ready (Waves 1-3)")
    assert ready_count == 29

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        storage.DATA_DIR = tmp_dir / "data"
        storage.STATE_FILE = storage.DATA_DIR / "state.json"
        st = storage.load_state()
        st["settings"]["output_dir"] = str(tmp_dir / "out")
        storage.save_state(st)

        # 1. File Hash Verifier
        f = tmp_dir / "hello.txt"
        f.write_text("neatkit", encoding="utf-8")
        h1 = hash_verifier.compute_hashes(str(f))
        assert h1["ok"] and len(h1["sha256"]) == 64 and len(h1["md5"]) == 32
        h2 = hash_verifier.compute_hashes(str(f), h1["sha256"])
        assert h2["matched"] is True
        print("PASS: File Hash Verifier")

        # 2. Empty Folder Cleaner
        root = tmp_dir / "empty_test"
        (root / "a" / "nested_empty").mkdir(parents=True)
        (root / "keep").mkdir(parents=True)
        (root / "keep" / "file.txt").write_text("x", encoding="utf-8")
        scan = empty_cleaner.scan_empty_folders(str(root))
        assert scan["ok"] and scan["count"] == 2
        rem = empty_cleaner.remove_empty_folders(scan["folders"])
        assert rem["ok"] and rem["removed"] == 2
        assert (root / "keep" / "file.txt").exists()
        print("PASS: Empty Folder Cleaner")

        # 3. EXIF Stripper
        img_p = tmp_dir / "pic.png"
        Image.new("RGB", (200, 120), (40, 120, 200)).save(img_p)
        ex = exif_stripper.strip_exif([str(img_p)])
        assert ex["ok"] and ex["count"] == 1
        print("PASS: EXIF Stripper")

        # 4. Aspect Ratio Cropper
        cr = social_cropper.crop_image_ratio(str(img_p), "1:1")
        assert cr["ok"] and cr["size"] == "120×120"
        print("PASS: Aspect Ratio Cropper")

        # 5. Local PDF Compressor
        pdf_p = tmp_dir / "doc.pdf"
        w = PdfWriter()
        w.add_blank_page(width=300, height=300)
        with pdf_p.open("wb") as fh:
            w.write(fh)
        pc = pdf_compressor.compress_pdf(str(pdf_p))
        assert pc["ok"] and Path(pc["output_path"]).exists()
        print("PASS: Local PDF Compressor")

        # 6. PDF Protect & Unlock
        prot = pdf_protect.protect_pdf(str(pdf_p), "secret123")
        assert prot["ok"]
        bad = pdf_protect.unlock_pdf(prot["output_path"], "wrong")
        assert not bad["ok"]
        good = pdf_protect.unlock_pdf(prot["output_path"], "secret123")
        assert good["ok"]
        print("PASS: PDF Protect & Unlock")

        # 7. Side-by-Side Diff Checker
        df = text_diff.diff_texts("line1\nold", "line1\nnew")
        assert df["ok"] and df["added"] == 1 and df["removed"] == 1
        print("PASS: Text Diff Checker")

    print("ALL WAVE 3 BACKEND TESTS PASSED!")


if __name__ == "__main__":
    run_all()
