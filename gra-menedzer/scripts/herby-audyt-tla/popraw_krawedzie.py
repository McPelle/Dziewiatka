#!/usr/bin/env python3
"""Usuwa z wyciętego herbu resztki ramki źródła: cienkie linie i drobne kropki DOTYKAJĄCE krawędzi obrazu (linia tabeli,
ramka zrzutu). Sam herb zostaje nietknięty: usuwane są tylko składowe spójne (alfa > 8), które dotykają krawędzi i są
poziome/pionowe odcinki w pasie 4 px przy krawędzi (≥ 15% boku), pod którymi jest pusto, oraz drobne kropki
przy brzegu (≤ 0,08% powierzchni). Zapis: paleta 256 kolorów (herby.zapisz).
  python3 scripts/herby-audyt-tla/popraw_krawedzie.py PLIK.png [...] [--sucho]
"""
import os, sys

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "wojewodztwa"))
import herby as herbylib  # noqa: E402


def _linie(al, kryje):
    """Poziome odcinki w pasie 4 px przy górnej krawędzi (al: alfa), pod którymi (4 px niżej) jest pusto → maska do usunięcia."""
    h, w = kryje.shape
    usun = np.zeros_like(kryje)
    for r in range(4):
        wiersz, pod = kryje[r], kryje[min(h - 1, r + 4)]
        x = 0
        while x < w:
            if not wiersz[x]:
                x += 1; continue
            x0 = x
            while x < w and wiersz[x]:
                x += 1
            if x - x0 >= 0.15 * w and (~pod[x0:x]).mean() >= 0.8:
                usun[r, x0:x] = wiersz[x0:x] & ~pod[x0:x]
    return usun


def popraw(im: Image.Image):
    a = np.array(im.convert("RGBA"))
    h, w = a.shape[:2]
    kryje = a[..., 3] > 8
    usun = np.zeros_like(kryje)
    # cztery krawędzie: obrót tak, by każda była „górną”
    for k in range(4):
        m = np.rot90(kryje, k)
        usun |= np.rot90(_linie(None, m), -k)
    kryje2 = kryje & ~usun
    n, et, st, _ = cv2.connectedComponentsWithStats(kryje2.astype(np.uint8), connectivity=8)
    for i in range(1, n):  # drobne kropki przy krawędzi (resztki ramki) — małe i dotykające brzegu
        x, y, bw, bh, pole = st[i]
        if (x <= 1 or y <= 1 or x + bw >= w - 1 or y + bh >= h - 1) and pole <= 0.0008 * h * w and max(bw, bh) <= 0.04 * max(h, w):
            usun |= et == i
    a[usun, 3] = 0
    return Image.fromarray(a, "RGBA"), int(usun.sum())


def main():
    pliki = [x for x in sys.argv[1:] if not x.startswith("--")]
    for p in pliki:
        im, usun = popraw(Image.open(p))
        print(f"{p}: usunięto {usun} px resztek ramki")
        if usun and "--sucho" not in sys.argv:
            herbylib.zapisz(im, p)


if __name__ == "__main__":
    main()
