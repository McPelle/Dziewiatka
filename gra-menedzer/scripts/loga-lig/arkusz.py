#!/usr/bin/env python3
"""Arkusz kontrolny emblematów WSZYSTKICH lig (IV liga → klasa C): każda liga na ciemnym i jasnym tle + podpis i źródło.

  npx tsx scripts/loga-lig/lista.ts --json --krotko       # najpierw lista (scripts/loga-lig/lista.json)
  python3 scripts/loga-lig/arkusz.py KATALOG [woj …]      # KATALOG/arkusz_<woj>.png (po jednym na województwo)

Ramka: zielona = oryginał ligi, niebieska = znak podokręgu, szara = znak ZPN, czerwona = generowany (brak oryginału).
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.dirname(os.path.dirname(TU))
KOL = {"oryginał ligi": (40, 170, 80), "znak podokręgu": (60, 120, 220), "znak ZPN": (150, 150, 150), "generowany": (220, 50, 50)}
CIEMNE, JASNE = (14, 29, 69), (240, 240, 236)
K, B, P = 300, 120, 46  # szerokość kafelka, bok logo, wysokość podpisu


def czcionka(r):
    for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/dejavu/DejaVuSans.ttf"]:
        if os.path.exists(f):
            return ImageFont.truetype(f, r)
    return ImageFont.load_default()


def kafel(x, im):
    k = Image.new("RGBA", (K, B + 20 + P), (255, 255, 255, 255))
    d = ImageDraw.Draw(k)
    for i, tlo in enumerate([CIEMNE, JASNE]):
        d.rectangle([i * K // 2, 0, (i + 1) * K // 2 - 1, B + 19], fill=tlo)
        if im is not None:
            t = im.copy(); t.thumbnail((K // 2 - 16, B))
            k.alpha_composite(t, (i * K // 2 + (K // 2 - t.width) // 2, 10 + (B - t.height) // 2))
        else:
            d.text((i * K // 2 + 40, B // 2), "BRAK", fill=(220, 50, 50), font=czcionka(20))
    d.rectangle([0, 0, K - 1, B + 19 + P], outline=KOL[x["zrodlo"]], width=4)
    f = czcionka(11)
    d.text((6, B + 22), x["nazwa"][:46], fill=(0, 0, 0), font=f)
    d.text((6, B + 36), (x["oficjalna"] if x["oficjalna"] != x["nazwa"] else "")[:46], fill=(80, 80, 80), font=f)
    d.text((6, B + 50), f'{x["zrodlo"]}: {os.path.basename(x["plik"] or "-")}'[:46], fill=KOL[x["zrodlo"]], font=f)
    return k


def main():
    kat = sys.argv[1]; woj = set(sys.argv[2:])
    os.makedirs(kat, exist_ok=True)
    L = json.load(open(os.path.join(TU, "lista.json"), encoding="utf-8"))
    grupy = {}
    for x in L:
        if not woj or x["woj"] in woj:
            grupy.setdefault(x["woj"], []).append(x)
    for w, xs in grupy.items():
        n = 5; r = (len(xs) + n - 1) // n
        ark = Image.new("RGBA", (n * (K + 8), 40 + r * (B + 28 + P)), (255, 255, 255, 255))
        ImageDraw.Draw(ark).text((8, 8), f"{w}: {len(xs)} lig", fill=(0, 0, 0), font=czcionka(20))
        for i, x in enumerate(xs):
            im = Image.open(os.path.join(GRA, x["plik"])).convert("RGBA") if x["plik"] else None
            ark.alpha_composite(kafel(x, im), ((i % n) * (K + 8), 40 + (i // n) * (B + 28 + P)))
        cel = os.path.join(kat, f"arkusz_{w.replace('/', '_').replace(' ', '_')}.png")
        ark.convert("RGB").save(cel + ".tmp.png"); os.replace(cel + ".tmp.png", cel)
        print(cel)


if __name__ == "__main__":
    main()
