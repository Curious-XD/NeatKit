"""Wave 1 Tool #6: CSV <-> JSON Formatter, Validator & Converter."""

from __future__ import annotations

import csv
import io
import json
from typing import Any


def csv_to_json(csv_text: str) -> dict[str, Any]:
    text = csv_text.strip()
    if not text:
        return {"ok": False, "message": "Paste CSV text first."}
    try:
        reader = csv.DictReader(io.StringIO(text))
        rows = list(reader)
        if not reader.fieldnames:
            return {"ok": False, "message": "Could not detect CSV header row."}
        return {
            "ok": True,
            "output": json.dumps(rows, indent=2, ensure_ascii=False),
            "columns": list(reader.fieldnames),
            "rows": rows[:50],
            "total_rows": len(rows),
        }
    except Exception as exc:
        return {"ok": False, "message": f"Invalid CSV: {exc}"}


def json_to_csv(json_text: str) -> dict[str, Any]:
    text = json_text.strip()
    if not text:
        return {"ok": False, "message": "Paste JSON array text first."}
    try:
        data = json.loads(text)
    except json.JSONDecodeError as exc:
        return {"ok": False, "message": f"Invalid JSON: {exc.msg} (line {exc.lineno})"}

    if isinstance(data, dict):
        data = [data]
    if not isinstance(data, list) or not data or not all(isinstance(item, dict) for item in data):
        return {"ok": False, "message": "JSON must be an object or array of objects."}

    columns: list[str] = []
    for item in data:
        for key in item.keys():
            if key not in columns:
                columns.append(str(key))

    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=columns)
    writer.writeheader()
    for item in data:
        writer.writerow({k: item.get(k, "") for k in columns})

    return {
        "ok": True,
        "output": buf.getvalue(),
        "columns": columns,
        "rows": data[:50],
        "total_rows": len(data),
    }


def prettify_json(json_text: str) -> dict[str, Any]:
    try:
        data = json.loads(json_text)
        return {"ok": True, "output": json.dumps(data, indent=2, ensure_ascii=False)}
    except json.JSONDecodeError as exc:
        return {"ok": False, "message": f"Invalid JSON: {exc.msg} (line {exc.lineno})"}
