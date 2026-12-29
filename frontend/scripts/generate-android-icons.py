#!/usr/bin/env python3
"""Generate all Android launcher icon sizes from the official Crested Crane SVG."""

from pathlib import Path
import cairosvg
from PIL import Image
from io import BytesIO

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "app" / "icon.svg"
RES = ROOT / "android" / "app" / "src" / "main" / "res"

if not SOURCE.is_file():
    raise SystemExit(f"Missing launcher icon source: {SOURCE}")

svg = SOURCE.read_bytes()
sizes = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

for folder, size in sizes.items():
    target = RES / folder
    target.mkdir(parents=True, exist_ok=True)
    png = cairosvg.svg2png(bytestring=svg, output_width=size, output_height=size)
    rendered = Image.open(BytesIO(png)).convert("RGBA")
    rendered.save(target / "ic_launcher.png", optimize=True)
    rendered.save(target / "ic_launcher_round.png", optimize=True)

adaptive = RES / "mipmap-anydpi-v26"
adaptive.mkdir(parents=True, exist_ok=True)
png = cairosvg.svg2png(bytestring=svg, output_width=432, output_height=432)
Image.open(BytesIO(png)).convert("RGBA").save(
    adaptive / "ic_launcher_foreground.png", optimize=True
)
(adaptive / "ic_launcher.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
    '    <background android:drawable="@color/ic_launcher_background" />\n'
    '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n'
    '</adaptive-icon>\n',
    encoding="utf-8",
)
(adaptive / "ic_launcher_round.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
    '    <background android:drawable="@color/ic_launcher_background" />\n'
    '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n'
    '</adaptive-icon>\n',
    encoding="utf-8",
)
values = RES / "values"
values.mkdir(parents=True, exist_ok=True)
(values / "ic_launcher_background.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<resources><color name="ic_launcher_background">#111318</color></resources>\n',
    encoding="utf-8",
)
print("Generated Crested Crane AI launcher icons for every Android density.")
