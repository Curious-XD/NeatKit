"""Wave 1 Tool #2: Exact-KB Image Compressor, Resizer & Format Converter (Pillow, 100% local)."""

from __future__ import annotations

import io
from pathlib import Path
from typing import Any

from PIL import Image, ImageOps

from core.storage import load_state, record_history


def _prepare_rgb(img: Image.Image) -> Image.Image:
    if img.mode in ("RGBA", "LA", "P"):
        bg = Image.new("RGB", img.size, (255, 255, 255))
        converted = img.convert("RGBA")
        bg.paste(converted, mask=converted.split()[-1])
        return bg
    return img.convert("RGB")


def _encode_to_target(img: Image.Image, fmt: str, target_bytes: int | None) -> bytes:
    buf = io.BytesIO()
    if fmt == "PNG":
        img.save(buf, format="PNG", optimize=True)
        if not target_bytes or buf.tell() <= target_bytes:
            return buf.getvalue()
        # Try gentle dimension scaling for PNG to hit exact target
        work = img.copy()
        for _ in range(8):
            w = max(120, int(work.width * 0.82))
            h = max(120, int(work.height * 0.82))
            work = work.resize((w, h), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            work.save(buf, format="PNG", optimize=True)
            if buf.tell() <= target_bytes:
                return buf.getvalue()
        return buf.getvalue()

    work = img.copy()
    if fmt == "JPEG":
        work = _prepare_rgb(work)

    # First try quality binary search at current resolution
    if not target_bytes:
        work.save(buf, format=fmt, quality=85, optimize=True)
        return buf.getvalue()

    for _scale_round in range(5):
        low, high = 12, 95
        best: bytes | None = None
        while low <= high:
            mid = (low + high) // 2
            trial = io.BytesIO()
            work.save(trial, format=fmt, quality=mid, optimize=True)
            data = trial.getvalue()
            if len(data) <= target_bytes:
                best = data
                low = mid + 1
            else:
                high = mid - 1
        if best is not None:
            return best
        if work.width <= 240 or work.height <= 240:
            break
        work = work.resize(
            (max(160, int(work.width * 0.82)), max(160, int(work.height * 0.82))),
            Image.Resampling.LANCZOS,
        )

    fallback = io.BytesIO()
    work.save(fallback, format=fmt, quality=15, optimize=True)
    return fallback.getvalue()


def compress_images(file_paths: list[str], options: dict[str, Any]) -> dict[str, Any]:
    target_kb = options.get("target_kb")
    target_bytes = int(float(target_kb) * 1024) if target_kb else None
    max_width = int(options.get("max_width") or 0)
    out_format = str(options.get("format", "JPEG")).upper()
    if out_format == "JPG":
        out_format = "JPEG"
    if out_format not in ("JPEG", "PNG", "WEBP"):
        out_format = "JPEG"

    ext_map = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}
    state = load_state()
    output_dir = Path(options.get("output_dir") or state["settings"]["output_dir"])
    output_dir.mkdir(parents=True, exist_ok=True)

    results: list[dict[str, Any]] = []
    for raw in file_paths:
        p = Path(raw)
        if not p.exists():
            results.append({"name": p.name, "ok": False, "error": "File not found"})
            continue
        try:
            orig_bytes = p.stat().st_size
            with Image.open(p) as raw_img:
                img = ImageOps.exif_transpose(raw_img)
                if max_width > 0 and img.width > max_width:
                    new_h = max(1, int(img.height * (max_width / img.width)))
                    img = img.resize((max_width, new_h), Image.Resampling.LANCZOS)
                data = _encode_to_target(img, out_format, target_bytes)

            out_name = f"{p.stem}_neatkit{ext_map[out_format]}"
            out_path = output_dir / out_name
            counter = 1
            while out_path.exists():
                out_path = output_dir / f"{p.stem}_neatkit_{counter}{ext_map[out_format]}"
                counter += 1
            out_path.write_bytes(data)

            results.append({
                "name": p.name,
                "out_name": out_path.name,
                "out_path": str(out_path),
                "ok": True,
                "before_kb": round(orig_bytes / 1024, 1),
                "after_kb": round(len(data) / 1024, 1),
            })
        except Exception as exc:
            results.append({"name": p.name, "ok": False, "error": str(exc)})

    ok_count = sum(1 for r in results if r.get("ok"))
    if ok_count > 0:
        label = f"Target {int(float(target_kb))} KB" if target_kb else out_format
        record_history(
            tool_id="image_compressor",
            title=f"Compressed {ok_count} image{'s' if ok_count != 1 else ''}",
            subtitle=f"Image Compressor · {label}",
            status="Saved Copy",
            badge_type="blue",
            files_count=ok_count,
            output_path=str(output_dir),
        )

    return {
        "ok": ok_count > 0,
        "count": ok_count,
        "output_dir": str(output_dir),
        "results": results,
    }
