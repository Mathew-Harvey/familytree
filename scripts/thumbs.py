#!/usr/bin/env python3
"""Make the small copies of the pictures that the site shows small.

The home page's era tiles and "Meet them" faces, the trade cards and the lights
in Deep time show a picture a few hundred pixels across at most. They load
assets/thumbs/<file>, a 640-pixel-wide copy, instead of the full picture in
assets/images/. A missing thumb is not an error: the page falls back to the
full picture. Run this after adding pictures:

    python3 scripts/thumbs.py

It needs Pillow (pip install Pillow). It only writes thumbs that are missing or
older than their picture, and removes thumbs whose picture has gone.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets" / "images"
TARGET = ROOT / "assets" / "thumbs"
WIDTH = 640
MAX_HEIGHT = 900

TARGET.mkdir(exist_ok=True)
pictures = {path.name: path for path in SOURCE.iterdir() if path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}}
made = 0
for name, path in sorted(pictures.items()):
    # Same name as the picture, so the page finds it without a lookup.
    out = TARGET / name
    if out.exists() and out.stat().st_mtime >= path.stat().st_mtime:
        continue
    with Image.open(path) as image:
        image = image.convert("RGB")
        scale = min(1, WIDTH / image.width, MAX_HEIGHT / image.height)
        size = (max(1, round(image.width * scale)), max(1, round(image.height * scale)))
        image.resize(size, Image.LANCZOS).save(out, "JPEG" if path.suffix.lower() in {".jpg", ".jpeg"} else None, quality=76, optimize=True, progressive=True)
    made += 1
gone = 0
for thumb in TARGET.iterdir():
    if thumb.name not in pictures:
        thumb.unlink()
        gone += 1
total = sum(path.stat().st_size for path in TARGET.iterdir())
print(f"{made} thumbs made, {gone} removed; {len(list(TARGET.iterdir()))} in assets/thumbs ({total / 1048576:.1f} MB).")
