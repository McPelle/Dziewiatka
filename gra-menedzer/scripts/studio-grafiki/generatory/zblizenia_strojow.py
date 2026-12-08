#!/usr/bin/env python3
"""Zbliżenia oznaczeń stroju przed/po (studio grafiki).

Wejście: katalogi z `node scripts/studio-grafiki/katalog.mjs <nazwa> --s zblizenia --zblizenia` (pliki 2d_przod.png, 2d_tyl.png,
2d_rekaw.png, 3d_przod.png, 3d_tyl.png, 3d_rekaw.png). Tnie strefy — klatka (herb, śliniak, producent, sponsor główny),
plecy (nazwisko, numer, sponsor), rękaw (naszywka ligi), spodenki (numer, herb, sponsor) — i składa arkusz: wiersz = strefa,
kolumny = przed | po, w natywnej rozdzielczości urządzenia (bez skalowania — widać realną ostrość).

  python3 scripts/studio-grafiki/generatory/zblizenia_strojow.py <przed_dir> <po_dir> <wyjscie.png> [--tytul "iPhone DPR 3"]
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

# strefy w ułamkach kadru (x0, y0, x1, y1) — kadry z katalog.tsx (Zblizenia): komplet 1:1,5, rękaw z boku
STREFY = [
    ("2D klatka", "2d_przod", (0.30, 0.06, 0.74, 0.27)),
    ("2D spodenki", "2d_przod", (0.30, 0.44, 0.72, 0.61)),
    ("2D plecy", "2d_tyl", (0.27, 0.06, 0.73, 0.42)),
    ("2D rękaw", "2d_rekaw", (0.40, 0.14, 0.86, 0.44)),
    ("3D klatka", "3d_przod", (0.30, 0.06, 0.74, 0.27)),
    ("3D spodenki", "3d_przod", (0.30, 0.44, 0.72, 0.61)),
    ("3D plecy", "3d_tyl", (0.27, 0.06, 0.73, 0.42)),
    ("3D rękaw", "3d_rekaw", (0.40, 0.14, 0.86, 0.44)),
]


def czcionka(r):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"):
        if Path(f).exists():
            return ImageFont.truetype(f, r)
    return ImageFont.load_default()


def wytnij(kat, plik, s):
    p = Path(kat) / f"{plik}.png"
    if not p.exists():
        return None
    im = Image.open(p).convert("RGB")
    w, h = im.size
    return im.crop((int(s[0] * w), int(s[1] * h), int(s[2] * w), int(s[3] * h)))


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    tytul = sys.argv[sys.argv.index("--tytul") + 1] if "--tytul" in sys.argv else ""
    if tytul in a:
        a.remove(tytul)
    przed, po, wyj = a[:3]
    wiersze = []
    for nazwa, plik, s in STREFY:
        p0, p1 = wytnij(przed, plik, s), wytnij(po, plik, s)
        if p0 is None and p1 is None:
            continue
        wiersze.append((nazwa, p0, p1))
    pad, nag = 12, 34
    kol = max(max((x.width for x in (p0, p1) if x is not None), default=0) for _, p0, p1 in wiersze)
    H = nag + sum(nag + max((x.height for x in (p0, p1) if x is not None), default=0) + pad for _, p0, p1 in wiersze)
    arkusz = Image.new("RGB", (2 * kol + 3 * pad, H), "#0b1220")
    d = ImageDraw.Draw(arkusz)
    f, fm = czcionka(22), czcionka(18)
    d.text((pad, 6), f"{tytul}   PRZED", font=f, fill="#ff8080")
    d.text((2 * pad + kol, 6), "PO", font=f, fill="#80ff9a")
    y = nag
    for nazwa, p0, p1 in wiersze:
        d.text((pad, y + 6), nazwa, font=fm, fill="#d0d8e4")
        y += nag
        for i, x in enumerate((p0, p1)):
            if x is not None:
                arkusz.paste(x, (pad + i * (kol + pad), y))
        y += max((x.height for x in (p0, p1) if x is not None), default=0) + pad
    arkusz.save(wyj)
    print(wyj, arkusz.size)


if __name__ == "__main__":
    main()
