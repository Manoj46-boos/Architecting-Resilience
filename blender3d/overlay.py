"""Karaoke captions for rendered frames (system Python + Pillow). Called by render.py; standalone:
    python overlay.py <frame_dir> <fps> <width> <height> [font.ttf]"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
frame_dir, fps, w, h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
font_path = sys.argv[5] if len(sys.argv) > 5 else ""
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from script import CAPTIONS  # noqa: E402
font = ImageFont.truetype(font_path, max(18, int(h * 0.042))) if font_path and os.path.exists(font_path) else ImageFont.load_default()
n = 0
for f in sorted(os.listdir(frame_dir)):
    if not f.endswith(".png"):
        continue
    t = (int(f[1:5]) - 1) / fps
    line = next((c for c in CAPTIONS if c[0] <= t < c[1]), None)
    im = Image.open(os.path.join(frame_dir, f)).convert("RGBA")
    if line:
        words = line[2].split()
        k = min(len(words) - 1, int(max(0.0, min(0.999, (t - line[0]) / (line[1] - line[0]))) * len(words)))
        d = ImageDraw.Draw(im)
        widths = [d.textlength(wd, font=font) for wd in words]
        total = sum(widths) + 10 * (len(words) - 1)
        pad = int(h * 0.02); x = w * 0.5 - total / 2; y = h * 0.885
        d.rounded_rectangle((x - pad, y - pad * 0.9, x + total + pad, y + h * 0.042 + pad * 0.9), radius=int(h * 0.018), fill=(27, 42, 69, 235), outline=(200, 165, 81, 255), width=2)
        for i, wd in enumerate(words):
            d.text((x, y), wd, font=font, fill=(233, 203, 130, 255) if i == k else (242, 236, 221, 255))
            x += widths[i] + 10
    im.convert("RGB").save(os.path.join(frame_dir, f)); n += 1
print(f"[captions] {n} frames")
