#!/usr/bin/env python3
"""Join the files in src/ into one index.html that also opens straight from disk."""
import base64
import hashlib
import json
import re
from pathlib import Path

SRC = Path(__file__).parent / "src"


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


people = json.loads(read("people.json"))
names = [p[0].lower() for p in people]
dupes = sorted({n for n in names if names.count(n) > 1})
if dupes:
    raise SystemExit(f"duplicate names in people.json: {dupes}")

listed = {p[0] for p in people}
faces = re.search(r"const FACES = \[(.*?)\]", read("app.js")).group(1)
unknown = [n for n in re.findall(r"'([^']*)'", faces) + list(json.loads(read("aliases.json"))) if n not in listed]
if unknown:
    raise SystemExit(f"names in FACES or aliases.json that are not in people.json: {unknown}")

aliases = "const ALIASES = " + json.dumps(json.loads(read("aliases.json")), ensure_ascii=False, separators=(",", ":")) + ";\n"
data = aliases + "const PEOPLE = " + json.dumps(people, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";\n"
script = data + read("doodles.js") + read("app.js").replace("/*PARTS*/", "\n".join(read(n) for n in ("search.js", "journal.js", "profile.js", "explore.js")))
page = read("template.html").replace("/*STYLES*/", read("styles.css")).replace("/*SCRIPT*/", script)
theme = read("theme.js")
page = page.replace("/*THEME*/", theme)


def sha(code):
    return "'sha256-" + base64.b64encode(hashlib.sha256(code.encode()).digest()).decode() + "'"


csp = "; ".join([
    "default-src 'none'",
    f"script-src {sha(theme)} {sha(chr(10) + script + chr(10))}",
    "style-src 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src data: https://upload.wikimedia.org",
    "connect-src https://en.wikipedia.org https://www.wikidata.org https://query.wikidata.org",
    "base-uri 'none'",
    "form-action 'none'",
])
page = page.replace('<meta charset="UTF-8">', f'<meta charset="UTF-8">\n<meta http-equiv="Content-Security-Policy" content="{csp}">\n<meta name="referrer" content="strict-origin-when-cross-origin">')
(SRC.parent / "index.html").write_text(page, encoding="utf-8")
print(f"index.html: {len(people)} people, {len(page.encode()) // 1024} KB")
