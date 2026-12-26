#!/usr/bin/env python3
"""Import a Studio export into the repository. Existing files are never overwritten."""
import argparse
import base64
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description="Import a Boplox Studio JSON export")
parser.add_argument("file", type=Path)
parser.add_argument("id", help="Unique lowercase map id, e.g. sky-garden")
args = parser.parse_args()
if not re.fullmatch(r"[a-z][a-z0-9-]{1,39}", args.id):
    parser.error("id must use 2–40 lowercase letters, digits or hyphens")
raw = json.loads(args.file.read_text())
if not isinstance(raw, dict) or not isinstance(raw.get("name"), str) or not isinstance(raw.get("parts"), list) or len(raw["parts"]) > 250:
    parser.error("Invalid Studio export")
thumbnail = raw.pop("thumbnail", "")
image_path = None
image_data = None
if thumbnail:
    match = re.fullmatch(r"data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)", thumbnail)
    if not match or len(thumbnail) >= 500000:
        parser.error("Invalid thumbnail")
    image_path = root / "web/assets" / (args.id + "." + match[1])
    image_data = base64.b64decode(match[2], validate=True)
module = root / "places" / (args.id + ".js")
manifest = root / "places" / (args.id + ".place.json")
if any(p.exists() for p in [module, manifest] + ([image_path] if image_path else [])):
    parser.error("A file with this id already exists")
place = {"id": args.id, "name": raw["name"][:40], "description": str(raw.get("description", ""))[:140],
         "category": "Studio", "art": "lab", "module": "/places/" + args.id + ".js", "order": 100}
if image_path:
    place["thumbnail"] = "/web/assets/" + image_path.name
module.write_text("import {createLocalPlace} from '/web/studio.js';\nconst data = " +
                  json.dumps(raw, ensure_ascii=False, allow_nan=False) +
                  ";\nexport function createPlace(){return createLocalPlace(data);}\n")
manifest.write_text(json.dumps(place, ensure_ascii=False, indent=2) + "\n")
if image_path:
    image_path.parent.mkdir(parents=True, exist_ok=True)
    image_path.write_bytes(image_data)
print("Imported", args.id, "Review the files, then commit them to publish.")
