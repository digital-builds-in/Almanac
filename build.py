#!/usr/bin/env python3
"""Join the files in src/ into one index.html that also opens straight from disk."""
import json
from pathlib import Path

SRC = Path(__file__).parent / "src"


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


people = json.loads(read("people.json"))
names = [p[0].lower() for p in people]
dupes = sorted({n for n in names if names.count(n) > 1})
if dupes:
    raise SystemExit(f"duplicate names in people.json: {dupes}")

data = "const PEOPLE = " + json.dumps(people, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";\n"
script = data + read("doodles.js") + read("app.js").replace("/*PROFILE*/", read("profile.js"))
page = read("template.html").replace("/*STYLES*/", read("styles.css")).replace("/*SCRIPT*/", script)
(SRC.parent / "index.html").write_text(page, encoding="utf-8")
print(f"index.html: {len(people)} people, {len(page.encode()) // 1024} KB")
