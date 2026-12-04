"""Próbka wizualna: siatka losowych herbów obcych klubów na ciemnym tle UI (#0f1a2e) z nazwą klubu — do oceny wzrokowej
(wycięte tło, ostrość, właściwy klub).   python3 -I scripts/herby-obce/arkusz.py [--n 60] [--ziarno 1] [--wyjscie plik.png]"""
from __future__ import annotations

import json, os, random, re, sys

from PIL import Image, ImageDraw, ImageFont

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "../.."))


def main():
    a = sys.argv[1:]
    n = int(a[a.index("--n") + 1]) if "--n" in a else 60
    ziarno = int(a[a.index("--ziarno") + 1]) if "--ziarno" in a else 1
    wyj = a[a.index("--wyjscie") + 1] if "--wyjscie" in a else os.path.join(KAT, ".dane/arkusz.png")
    zr = json.load(open(os.path.join(KAT, "dane/zrodla.json")))
    klucze = sorted(zr)
    random.Random(ziarno).shuffle(klucze)
    if "--klucze" in a:
        klucze = a[a.index("--klucze") + 1].split(",")
    klucze = klucze[:n]
    kol = 10; B = 150; H = 150
    rz = (len(klucze) + kol - 1) // kol
    im = Image.new("RGB", (kol * B, rz * H), (15, 26, 46))
    d = ImageDraw.Draw(im)
    try:
        f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 10)
    except Exception:
        f = ImageFont.load_default()
    for i, k in enumerate(klucze):
        x, y = (i % kol) * B, (i // kol) * H
        h = Image.open(os.path.join(GRA, "assets/herby/obce", k[5:] + ".png")).convert("RGBA")
        im.paste(h, (x + (B - h.width) // 2, y + 8 + (96 - h.height) // 2), h)
        nz = zr[k]["nazwy"][0] if zr[k]["nazwy"] else k
        for j, t in enumerate([nz[:24], nz[24:48]]):
            if t: d.text((x + 4, y + 110 + j * 12), t, fill=(220, 225, 235), font=f)
    im.save(wyj)
    print(wyj, len(klucze))


if __name__ == "__main__":
    main()
