#!/usr/bin/env python3
"""Małe JPG i arkusze przed/po. python3 arkusz.py male <kat_wej> <kat_wyj> [szer]
python3 arkusz.py przedpo <kat_przed> <kat_po> <plik.jpg> nazwa1,nazwa2,... [szer_kadru]
python3 arkusz.py siatka <kat> <plik.jpg> nazwa1,nazwa2,... [kolumny] [szer_kadru]"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
def czcionka(n):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        if os.path.exists(p): return ImageFont.truetype(p, n)
    return ImageFont.load_default()
def kadr(p, w):
    im = Image.open(p).convert("RGB"); return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def podpis(im, t):
    d = ImageDraw.Draw(im); f = czcionka(max(12, im.width // 42)); b = d.textbbox((0, 0), t, font=f); d.rectangle([0, 0, b[2] + 14, b[3] + 10], fill=(0, 0, 0)); d.text((7, 4), t, font=f, fill=(255, 255, 255))
if sys.argv[1] == "male":
    os.makedirs(sys.argv[3], exist_ok=True); w = int(sys.argv[4]) if len(sys.argv) > 4 else 960
    for n in sorted(os.listdir(sys.argv[2])):
        if n.endswith(".jpg"): kadr(os.path.join(sys.argv[2], n), w).save(os.path.join(sys.argv[3], n), quality=72, optimize=True, progressive=True)
elif sys.argv[1] == "przedpo":
    a, b, wyj, nn = sys.argv[2:6]; w = int(sys.argv[6]) if len(sys.argv) > 6 else 800; rz = []
    for n in nn.split(","):
        L, P = kadr(f"{a}/{n}.jpg", w), kadr(f"{b}/{n}.jpg", w); podpis(L, "PRZED"); podpis(P, "PO"); r = Image.new("RGB", (2 * w + 6, L.height)); r.paste(L, (0, 0)); r.paste(P, (w + 6, 0)); rz.append(r)
    s = Image.new("RGB", (2 * w + 6, sum(r.height + 6 for r in rz) - 6), (20, 20, 20)); y = 0
    for r in rz: s.paste(r, (0, y)); y += r.height + 6
    s.save(wyj, quality=78, optimize=True, progressive=True)
else:
    k, wyj, nn = sys.argv[2:5]; kol = int(sys.argv[5]) if len(sys.argv) > 5 else 3; w = int(sys.argv[6]) if len(sys.argv) > 6 else 640; im = []
    for n in nn.split(","): x = kadr(f"{k}/{n}.jpg", w); podpis(x, n.replace("_", " · ")); im.append(x)
    h = im[0].height; s = Image.new("RGB", (kol * (w + 4) - 4, -(-len(im) // kol) * (h + 4) - 4), (20, 20, 20))
    for i, x in enumerate(im): s.paste(x, ((i % kol) * (w + 4), (i // kol) * (h + 4)))
    s.save(wyj, quality=78, optimize=True, progressive=True)
