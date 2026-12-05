#!/usr/bin/env python3
"""Build the drone EKF HTML viewer from unchanged PowerPoint PNG exports.

In Microsoft PowerPoint, open PDpresentation.pptx, then File > Export:
PNG, Save Every Slide, Width 3200, Height 1800.

Import that export (no third-party Python packages required):
    npm run convert-pptx -- --images /path/to/exported-slides

Without --images, rebuild HTML from the checked-in images and manifest.
The source deck and every PNG must still match the recorded SHA-256 hashes.
This deliberately never attempts to reconstruct PowerPoint geometry in HTML.
"""
import argparse
import hashlib
import html
import json
from pathlib import Path
import posixpath
import re
import struct
import xml.etree.ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/presentations/drone-range-ekf"
NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def read_deck(source):
    """Read presentation order and accessible text, never slide geometry."""
    with ZipFile(source) as package:
        presentation = ET.fromstring(package.read("ppt/presentation.xml"))
        size = presentation.find("p:sldSz", NS)
        relationships = ET.fromstring(package.read("ppt/_rels/presentation.xml.rels"))
        targets = {rel.get("Id"): rel.get("Target") for rel in relationships}
        slides = []
        for slide_id in presentation.findall("p:sldIdLst/p:sldId", NS):
            target = targets[slide_id.get(f"{{{NS['r']}}}id")]
            name = posixpath.normpath(posixpath.join("ppt", target)).lstrip("/")
            slide = ET.fromstring(package.read(name))
            # DrawingML paragraphs contain run properties as well as text.
            paragraphs = [
                "".join(t.text or "" for t in p.findall(".//a:t", NS)).strip()
                for p in slide.findall(".//a:p", NS)
            ]
            paragraphs = [p for p in paragraphs if p]
            title_candidates = []
            for shape in slide.findall(".//p:sp", NS):
                text = " ".join(t.text or "" for t in shape.findall(".//a:t", NS)).strip()
                sizes = [int(node.get("sz")) for node in shape.iter() if node.get("sz")]
                placeholder = shape.find("p:nvSpPr/p:nvPr/p:ph", NS)
                is_title = placeholder is not None and placeholder.get("type") in ("title", "ctrTitle")
                if text:
                    title_candidates.append((is_title, max(sizes, default=0), text))
            title = max(title_candidates, key=lambda item: item[:2])[2] if title_candidates else f"Slide {len(slides) + 1}"
            slides.append({"title": title, "text": paragraphs})
        return int(size.get("cx")), int(size.get("cy")), slides


def png_size(data):
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise ValueError("Expected an original PNG export from PowerPoint")
    return struct.unpack(">II", data[16:24])


def render_slide(slide, number, total):
    title = html.escape(slide["title"])
    src = html.escape(slide["file"], quote=True)
    loading = 'loading="eager" fetchpriority="high"' if number == 1 else 'loading="lazy"'
    paragraphs = "".join(f"<p>{html.escape(text)}</p>" for text in slide["text"])
    return f'''<figure class="slide" id="slide-{number}">
  <a class="slide-image" href="{src}" target="_blank" rel="noopener" aria-label="Open slide {number} at full size: {title}">
    <img src="{src}" width="{slide['width']}" height="{slide['height']}" alt="Slide {number} of {total}: {title}" {loading} decoding="async" />
  </a>
  <figcaption><span>{number:02d} / {total:02d} &nbsp; {title}</span><a href="{src}" target="_blank" rel="noopener" aria-label="Open slide {number} at full size">Full size ↗</a></figcaption>
  <details><summary>Slide text</summary><div class="transcript">{paragraphs}</div></details>
</figure>'''


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--images", type=Path, help="Folder containing PowerPoint's Slide1.png, Slide2.png, etc.")
    parser.add_argument("--source", type=Path, default=ROOT / "PDpresentation.pptx" if (ROOT / "PDpresentation.pptx").exists() else ROOT / "docs/drone-range-ekf-presentation.pptx")
    args = parser.parse_args()
    source_hash = sha256(args.source.read_bytes())
    slide_width, slide_height, metadata = read_deck(args.source)
    manifest_file = OUT / "manifest.json"

    if args.images:
        exports = {}
        for file in args.images.iterdir():
            match = re.fullmatch(r"slide\s*(\d+)\.png", file.name, re.IGNORECASE)
            if match:
                number = int(match.group(1))
                if number in exports:
                    raise ValueError(f"Duplicate slide export: {number}")
                exports[number] = file
        expected = set(range(1, len(metadata) + 1))
        if set(exports) != expected:
            raise ValueError(f"Expected exactly slides 1–{len(metadata)}; missing {sorted(expected - set(exports))}, unexpected {sorted(set(exports) - expected)}")

        # Validate the entire export before changing the published assets.
        prepared = []
        for number, slide in enumerate(metadata, start=1):
            data = exports[number].read_bytes()
            width, height = png_size(data)
            if width < 1920 or abs(width / height - slide_width / slide_height) > 0.001:
                raise ValueError(f"Slide {number}: export at full slide aspect ratio, at least 1920 pixels wide")
            prepared.append((data, {**slide, "file": f"slides/slide-{number:02d}.png", "width": width, "height": height, "sha256": sha256(data)}))
        (OUT / "slides").mkdir(parents=True, exist_ok=True)
        for data, slide in prepared:
            (OUT / slide["file"]).write_bytes(data)
        manifest = {"source_sha256": source_hash, "renderer": "Microsoft PowerPoint native PNG export", "slides": [slide for _, slide in prepared]}
        manifest_file.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    else:
        if not manifest_file.exists():
            parser.error("Export slides from PowerPoint first, then pass --images /path/to/export")
        manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
        if manifest["source_sha256"] != source_hash:
            parser.error("The PowerPoint changed. Export it again and import the new PNGs with --images.")

    slides = manifest["slides"]
    if len(slides) != len(metadata):
        raise ValueError("The image count does not match the presentation")
    for slide in slides:
        data = (OUT / slide["file"]).read_bytes()
        if sha256(data) != slide["sha256"] or png_size(data) != (slide["width"], slide["height"]):
            raise ValueError(f"Slide image changed after export: {slide['file']}")
    template = (ROOT / "scripts/presentation-viewer.html").read_text(encoding="utf-8")
    markup = "\n".join(render_slide(slide, number, len(slides)) for number, slide in enumerate(slides, start=1))
    page = template.replace("__SLIDE_COUNT__", str(len(slides))).replace("__SLIDES__", markup)
    (OUT / "index.html").write_text(page, encoding="utf-8")
    print(f"Wrote {len(slides)} slides. Every PNG is byte-for-byte identical to its PowerPoint export.")


if __name__ == "__main__":
    main()
