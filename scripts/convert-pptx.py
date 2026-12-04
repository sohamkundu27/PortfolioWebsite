#!/usr/bin/env python3
"""Convert docs/drone-range-ekf-presentation.pptx into a static, scrollable HTML
viewer at public/presentations/drone-range-ekf/index.html.

Reads absolute shape geometry (EMU) from the pptx and re-expresses it as
percentages of slide width/height, so the deck can be rendered as a stack of
aspect-ratio-locked <section> elements that scale fluidly with the viewport
(no canvas, no screenshots, no LibreOffice dependency).

Two things that aren't obvious if you're re-deriving this:
- The deck's only two fonts are Inter (body) and Space Grotesk (headings/
  labels). Forcing everything into one page-wide font (e.g. a mono font to
  match the site) makes headings wrap to an extra line and visually collide
  with whatever shape sits below them, since sibling shapes are positioned
  independently at their original pptx coordinates. Per-run font-family must
  match the source run's typeface.
- GraphicFrame table shapes are NOT text frames (shape.has_text_frame is
  False for them) and were silently skipped by an earlier version of this
  script, which produced slides whose table was simply missing. Check
  shape.has_table explicitly.

Rerun after replacing the source .pptx:
    python3 scripts/convert-pptx.py
"""
import html
import os
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "docs", "drone-range-ekf-presentation.pptx")
OUT_DIR = os.path.join(ROOT, "public", "presentations", "drone-range-ekf")
MEDIA_DIR = os.path.join(OUT_DIR, "media")

os.makedirs(MEDIA_DIR, exist_ok=True)

prs = Presentation(SRC)
SLIDE_W = prs.slide_width
SLIDE_H = prs.slide_height

FONT_CSS = {
    "Space Grotesk": "'Space Grotesk', sans-serif",
    "Inter": "'Inter', sans-serif",
}
DEFAULT_FONT = FONT_CSS["Inter"]


def pct(value, total):
    return round(value / total * 100, 3)


def emu_to_pt(value):
    return value / 12700.0


def color_css(color_format):
    try:
        if color_format.type is not None and color_format.rgb is not None:
            return f"#{color_format.rgb}"
    except (AttributeError, TypeError, KeyError):
        pass
    return None


def para_bullet_prefix(para):
    pPr = para._pPr
    if pPr is None:
        return ""
    bu_char = pPr.find("{http://schemas.openxmlformats.org/drawingml/2006/main}buChar")
    if bu_char is not None:
        return (bu_char.get("char") or "•") + " "
    return ""


def render_text_frame(tf):
    parts = []
    for para in tf.paragraphs:
        align = {1: "center", 2: "right", 3: "justify"}.get(int(para.alignment) if para.alignment else 0, "left")
        prefix = para_bullet_prefix(para)
        runs_html = []
        if prefix:
            runs_html.append(f"<span>{prefix}</span>")
        for run in para.runs:
            text = html.escape(run.text).replace("\n", "<br/>")
            if not text:
                continue
            styles = []
            size = run.font.size
            if size:
                cqw = round(emu_to_pt(size.emu if hasattr(size, "emu") else size) * (96 / 72) / 1280 * 100, 4)
                styles.append(f"font-size:calc({cqw} * 1cqw)")
            if run.font.bold:
                styles.append("font-weight:700")
            if run.font.italic:
                styles.append("font-style:italic")
            typeface = None
            try:
                typeface = run.font.name
            except Exception:
                pass
            styles.append(f"font-family:{FONT_CSS.get(typeface, DEFAULT_FONT)}")
            col = color_css(run.font.color) if run.font.color else None
            if col:
                styles.append(f"color:{col}")
            style_attr = f' style="{";".join(styles)}"' if styles else ""
            runs_html.append(f"<span{style_attr}>{text}</span>")
        if runs_html:
            parts.append(f'<p style="text-align:{align}">{"".join(runs_html)}</p>')
    return "\n".join(parts)


def shape_fill_css(shape):
    try:
        fill = shape.fill
        if fill.type == 1:  # solid
            rgb = fill.fore_color.rgb
            return f"#{rgb}"
    except Exception:
        pass
    return None


def render_table(shape):
    table = shape.table
    col_widths = [col.width for col in table.columns]
    total_w = sum(col_widths) or 1
    colgroup = "".join(f'<col style="width:{pct(w, total_w)}%" />' for w in col_widths)

    rows_html = []
    for row in table.rows:
        cells_html = []
        for cell in row.cells:
            fill = None
            try:
                if cell.fill.type == 1:
                    fill = f"#{cell.fill.fore_color.rgb}"
            except Exception:
                pass
            cell_style = f"background:{fill};" if fill else ""
            cells_html.append(f'<td style="{cell_style}">{render_text_frame(cell.text_frame)}</td>')
        rows_html.append(f"<tr>{''.join(cells_html)}</tr>")

    return (
        f'<table><colgroup>{colgroup}</colgroup><tbody>{"".join(rows_html)}</tbody></table>'
    )


def background_css(slide):
    """Resolve the effective background fill: slide, else layout, else master."""
    for source in (slide, slide.slide_layout, slide.slide_layout.slide_master):
        try:
            fill = source.background.fill
            if fill.type == 1:  # solid
                return f"#{fill.fore_color.rgb}"
        except Exception:
            continue
    return "#FFFFFF"


def contrasting_text_color(bg_hex):
    """Pick near-black or near-white default text so runs without an explicit
    color (theme-color references python-pptx can't resolve to RGB) stay legible."""
    hex_str = bg_hex.lstrip("#")
    r, g, b = (int(hex_str[i : i + 2], 16) for i in (0, 2, 4))
    luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
    return "#111111" if luminance > 140 else "#F6F4EF"


slides_html = []
media_counter = 0

for idx, slide in enumerate(prs.slides, start=1):
    slide_num = idx
    shape_divs = []
    for shape in slide.shapes:
        left = shape.left if shape.left is not None else 0
        top = shape.top if shape.top is not None else 0
        width = shape.width if shape.width is not None else 0
        height = shape.height if shape.height is not None else 0
        box_style = (
            f"left:{pct(left, SLIDE_W)}%;top:{pct(top, SLIDE_H)}%;"
            f"width:{pct(width, SLIDE_W)}%;height:{pct(height, SLIDE_H)}%;"
        )

        if getattr(shape, "has_table", False):
            shape_divs.append(f'<div class="shape tbl" style="{box_style}">{render_table(shape)}</div>')
            continue

        if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
            media_counter += 1
            try:
                image = shape.image
                ext = image.ext
                fname = f"s{slide_num}_{media_counter}.{ext}"
                with open(os.path.join(MEDIA_DIR, fname), "wb") as f:
                    f.write(image.blob)
                shape_divs.append(
                    f'<img class="shape pic" style="{box_style}" src="/presentations/drone-range-ekf/media/{fname}" alt="" loading="lazy" />'
                )
            except Exception:
                pass
            continue

        fill = shape_fill_css(shape)
        text_content = render_text_frame(shape.text_frame) if getattr(shape, "has_text_frame", False) else ""
        if not text_content and not fill:
            continue
        bg_style = f"background:{fill};" if fill else ""
        box_class = "shape box" + (" txt" if text_content else "")
        shape_divs.append(
            f'<div class="{box_class}" style="{box_style}{bg_style}">{text_content}</div>'
        )

    bg = background_css(slide)
    fg = contrasting_text_color(bg)
    slides_html.append(
        f'<section class="slide" id="slide-{slide_num}" aria-label="Slide {slide_num} of {len(prs.slides)}" style="background:{bg};color:{fg}">'
        f'<div class="slide-inner">{"".join(shape_divs)}</div>'
        f'<div class="slide-tag">[ {slide_num:02d} / {len(prs.slides):02d} ]</div>'
        f"</section>"
    )

page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Drone Range EKF — Presentation</title>
<meta name="robots" content="noindex" />
<style>
  @font-face {{
    font-family: 'Inter';
    font-weight: 400;
    src: url('./fonts/inter-400.woff2') format('woff2');
    font-display: swap;
  }}
  @font-face {{
    font-family: 'Inter';
    font-weight: 700;
    src: url('./fonts/inter-700.woff2') format('woff2');
    font-display: swap;
  }}
  @font-face {{
    font-family: 'Space Grotesk';
    font-weight: 400;
    src: url('./fonts/space-grotesk-400.woff2') format('woff2');
    font-display: swap;
  }}
  @font-face {{
    font-family: 'Space Grotesk';
    font-weight: 500;
    src: url('./fonts/space-grotesk-500.woff2') format('woff2');
    font-display: swap;
  }}
  @font-face {{
    font-family: 'Space Grotesk';
    font-weight: 700;
    src: url('./fonts/space-grotesk-700.woff2') format('woff2');
    font-display: swap;
  }}
  :root {{
    --bg: #0A0B0C;
    --surface: #111315;
    --hairline: #1F2327;
    --text: #E8E6E1;
    --muted: #8B9096;
    --accent: #006EFE;
  }}
  * {{ box-sizing: border-box; }}
  html, body {{ margin: 0; background: var(--bg); color: var(--text); }}
  body {{
    font-family: 'JetBrains Mono', ui-monospace, Menlo, monospace;
    padding-bottom: 6rem;
  }}
  header {{
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.9rem 1.25rem;
    background: rgba(10,11,12,0.88);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--hairline);
    font-size: 0.72rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }}
  header a {{
    color: var(--text);
    text-decoration: none;
    border: 1px solid var(--hairline);
    padding: 0.4rem 0.75rem;
  }}
  header a:hover {{ border-color: var(--accent); color: var(--accent); }}
  header span.title {{ color: var(--muted); }}
  header span.title b {{ color: var(--accent); }}
  main {{
    max-width: 1100px;
    margin: 2.5rem auto;
    padding: 0 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 2.5rem;
  }}
  .slide {{
    position: relative;
    width: 100%;
    aspect-ratio: {SLIDE_W} / {SLIDE_H};
    background: #FFFFFF;
    color: #111;
    border: 1px solid var(--hairline);
    overflow: hidden;
    container-type: inline-size;
  }}
  .slide-inner {{ position: absolute; inset: 0; }}
  .shape {{ position: absolute; font-family: 'Inter', sans-serif; }}
  /* Text always wins a geometry overlap — a title box bottom edge slightly
     inside an image/table's top edge (true of a few slides in the source
     file) should never be visually clipped by that image/table. */
  .shape.box.txt {{ z-index: 2; }}
  .shape.pic, .shape.tbl {{ z-index: 1; }}
  .shape.box p {{ margin: 0; }}
  .shape.pic {{ object-fit: contain; width: 100%; height: 100%; }}
  .shape.tbl {{ overflow: hidden; }}
  .shape.tbl table {{
    width: 100%;
    height: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }}
  .shape.tbl td {{
    border: 1px solid #D8D4C8;
    padding: 0.35em 0.5em;
    vertical-align: middle;
    font-size: 0.72cqw;
    line-height: 1.3;
  }}
  .shape.tbl td p {{ margin: 0; }}
  .slide-tag {{
    position: absolute;
    bottom: 0.5rem;
    right: 0.75rem;
    font-size: 0.65rem;
    color: #00000055;
    background: #ffffffaa;
    padding: 0.1rem 0.4rem;
  }}
  footer {{
    text-align: center;
    color: var(--muted);
    font-size: 0.7rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin-top: 2rem;
  }}
</style>
</head>
<body>
<header>
  <span class="title">[ PRESENTATION ] <b>DRONE RANGE EKF</b></span>
  <a href="/#projects">&larr; BACK TO SITE</a>
</header>
<main>
{''.join(slides_html)}
</main>
<footer>SOURCE: docs/drone-range-ekf-presentation.pptx · {len(prs.slides)} SLIDES</footer>
</body>
</html>
"""

with open(os.path.join(OUT_DIR, "index.html"), "w") as f:
    f.write(page)

print(f"Wrote {len(prs.slides)} slides to {OUT_DIR}/index.html")
print(f"Media files: {len(os.listdir(MEDIA_DIR))}")
