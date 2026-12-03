#!/usr/bin/env python3
"""Arkusz podglądu herbów (kontrola wzrokowa): python3 arkusz.py <katalog z PNG> <wyjście.png> [kolumny]"""
import os, sys
from PIL import Image, ImageDraw
k, wy = sys.argv[1], sys.argv[2]
kol = int(sys.argv[3]) if len(sys.argv) > 3 else 8
pl = sorted(f for f in os.listdir(k) if f.endswith(".png"))
W, H = 150, 175
c = Image.new("RGBA", (W * kol, H * ((len(pl) + kol - 1) // kol or 1)), (14, 29, 69, 255))
d = ImageDraw.Draw(c)
for i, f in enumerate(pl):
    im = Image.open(os.path.join(k, f)).convert("RGBA"); im.thumbnail((130, 130))
    x, y = (i % kol) * W, (i // kol) * H
    c.alpha_composite(im, (x + 10, y + 5))
    d.text((x + 3, y + 140), f.split("__")[-1][:-4][:24], fill=(255, 255, 255, 255))
    d.text((x + 3, y + 155), f.split("__")[1], fill=(180, 180, 180, 255))
c.save(wy)
