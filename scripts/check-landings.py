"""Check generated landing pages and local assets."""

import json
import re
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parents[1]
items = json.loads((root / "assets/appList.json").read_text(encoding="utf-8"))
editor = (root / "_includes/works.html").read_text(encoding="utf-8")
works = json.loads(editor.split('<script id="works-data" type="application/json">', 1)[1].split("</script>", 1)[0])
items.extend(work for work in works if work["type"] == "sticker")
errors = []
for item in items:
    group = {"game": "games", "app": "apps", "sticker": "emoticons"}[item["type"]]
    for lang in ("ko", "en"):
        path = root / group / item["slug"]
        if lang == "en":
            path /= "en"
        path /= "index.html"
        if not path.exists():
            errors.append(f"Missing page: {path}")
            continue
        source = path.read_text(encoding="utf-8")
        for attr in re.findall(r'(?:src|href)="(/(?:game|assets)/[^"]+)"', source):
            if not (root / urlsplit(attr).path.lstrip("/")).exists():
                errors.append(f"Broken local reference: {path}: {attr}")
        if item["type"] == "sticker":
            if f'href="{item["url"]}"' not in source:
                errors.append(f"Missing OGQ link: {path}")
            if 'class="shot"' not in source or f'/assets/home/{item["slug"]}/' not in source:
                errors.append(f"Missing emoticon previews: {path}")
        for required in ('rel="canonical"', 'hreflang="ko"', 'hreflang="en"', 'application/ld+json'):
            if required not in source:
                errors.append(f"Missing metadata: {path}: {required}")
        if f'<html lang="{lang}">' not in source:
            errors.append(f"Wrong language: {path}")
print(f"Checked {len(items) * 2} landing pages.")
if errors:
    raise SystemExit("\n".join(errors))
print("All pages and local references passed.")
