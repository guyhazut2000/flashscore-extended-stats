from PIL import Image, ImageDraw
import os

SIZES = [16, 32, 48, 128]
OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "icons")
os.makedirs(OUT_DIR, exist_ok=True)

BG = (21, 128, 61)       # pitch green
BG2 = (16, 100, 48)      # darker green for subtle depth
BAR_HOME = (255, 255, 255)
BAR_AWAY = (250, 204, 21)  # amber accent (mirrors the away-bar color used in the UI)


def make_icon(size: int) -> Image.Image:
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    radius = int(s * 0.22)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=BG)

    # subtle bottom shade for depth
    d.rounded_rectangle([0, int(s * 0.62), s - 1, s - 1], radius=radius, fill=BG2)
    d.rectangle([0, int(s * 0.62), s - 1, int(s * 0.62) + radius], fill=BG2)

    # three bar-chart bars (like a stats graph), rising left to right
    bar_w = s * 0.14
    gap = s * 0.08
    base_y = s * 0.78
    heights = [0.28, 0.46, 0.62]
    start_x = s * 0.18
    colors = [BAR_AWAY, BAR_HOME, BAR_HOME]

    for i, h in enumerate(heights):
        x0 = start_x + i * (bar_w + gap)
        x1 = x0 + bar_w
        y1 = base_y
        y0 = base_y - s * h
        col = BAR_HOME if i != 0 else BAR_AWAY
        d.rounded_rectangle([x0, y0, x1, y1], radius=bar_w * 0.25, fill=col)

    img = img.resize((size, size), Image.LANCZOS)
    return img


for size in SIZES:
    icon = make_icon(size)
    path = os.path.join(OUT_DIR, f"icon{size}.png")
    icon.save(path)
    print("wrote", path)
