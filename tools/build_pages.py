#!/usr/bin/env python3
"""Build a portable static site for GitHub Pages."""
import json
import os
import base64
import hashlib
import re
from urllib.parse import urlparse
from pathlib import Path
import shutil
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "_site"
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()
shutil.copytree(ROOT / "web", OUT / "web")
shutil.copytree(ROOT / "places", OUT / "places")
html = (ROOT / "web/index.html").read_text()
html = html.replace('href="/web/', 'href="./web/').replace('src="/web/', 'src="./web/')
html = html.replace('<script type="module"', '<script>globalThis.BOPLOX_STATIC=true;</script>\n<script type="module"')
(OUT / "index.html").write_text(html)
catalog = []
for file in sorted((ROOT / "places").glob("*.place.json")):
    p = json.loads(file.read_text())
    if not (ROOT / p["module"].lstrip("/")).is_file():
        raise ValueError("Missing module: " + p["module"])
    catalog.append(p)
catalog.sort(key=lambda p: (p.get("order", 999), p["id"]))
(OUT / "places/catalog.json").write_text(json.dumps(catalog, ensure_ascii=False))
# Resolve root-absolute module imports relative to the place module.
for file in (OUT / "places").glob("*.js"):
    file.write_text(file.read_text().replace("from '/web/", "from '../web/"))
url = os.environ.get("BOPLOX_SUPABASE_URL", "").strip()
key = os.environ.get("BOPLOX_SUPABASE_KEY", "").strip()
if bool(url) != bool(key):
    raise ValueError("Set both Supabase variables or neither")
if url:
    if urlparse(url).scheme != "https" or not urlparse(url).hostname:
        raise ValueError("Supabase URL must use HTTPS")
    if key.startswith("sb_secret_"):
        raise ValueError("Use a publishable key, never a secret key")
    if key.count(".") == 2:
        payload = key.split(".")[1]
        claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        if claims.get("role") != "anon":
            raise ValueError("Only an anon JWT key is allowed")
    elif not key.startswith("sb_publishable_"):
        raise ValueError("Use a Supabase publishable key")
    (OUT / "web/supabase-config.js").write_text(
        "export const SUPABASE_URL = " + json.dumps(url) + ";\n"
        "export const SUPABASE_KEY = " + json.dumps(key) + ";\n")
(OUT / ".nojekyll").touch()
# Give every application module a build-specific URL so browsers cannot mix
# cached modules from an earlier deployment with the current configuration.
digest = hashlib.sha256()
for file in sorted((OUT / "web").rglob("*")) + sorted((OUT / "places").rglob("*")):
    if file.is_file():
        digest.update(str(file.relative_to(OUT)).encode())
        digest.update(file.read_bytes())
version = digest.hexdigest()[:16]
for file in (OUT / "web").glob("*.js"):
    source = file.read_text()
    source = re.sub(r"(from\s+['\"])(\./[^'\"]+\.js)(['\"])\s*;",
                    lambda m: m[1] + m[2] + "?v=" + version + m[3] + ";", source)
    file.write_text(source)
index = OUT / "index.html"
index.write_text(index.read_text().replace('src="./web/app.js"', 'src="./web/app.js?v=' + version + '"'))
print("Built", OUT)
