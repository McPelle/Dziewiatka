# Paleta herbu — wspólne funkcje barwy_z_herbow.py i barwy_scal.py (bez skutków ubocznych przy imporcie).
import colorsys
from PIL import Image

def hexc(c): return "#%02x%02x%02x" % tuple(c)
def rgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def roznica(a, b):  # ta sama metryka co ui/strojeDane.roznicaKolorow
    (r1, g1, b1), (r2, g2, b2) = a, b; rm = (r1 + r2) / 2
    return ((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2) ** 0.5

def paleta(plik):
    im = Image.open(plik).convert("RGBA"); im.thumbnail((128, 128))
    px = [p[:3] for p in im.getdata() if p[3] > 200]
    if len(px) < 60: return []
    q = Image.new("RGB", (len(px), 1)); q.putdata(px); q = q.quantize(colors=8)
    pal = q.getpalette(); cnt = sorted(q.getcolors(), reverse=True)
    wynik = []
    for c, i in cnt:
        kol = tuple(pal[i * 3:i * 3 + 3]); udzial = c / len(px)
        if udzial < 0.05: continue
        if any(roznica(kol, w[0]) < 90 for w in wynik):  # scal odcienie tego samego koloru
            continue
        wynik.append((kol, udzial))
    return wynik

def nasycenie(c):
    h, l, s = colorsys.rgb_to_hls(*[x / 255 for x in c]); return s if 0.12 < l < 0.92 else 0

def barwy_herbu(p):
    barwne = [x for x in p if nasycenie(x[0]) > 0.25]
    if not barwne:
        if len(p) >= 2: return [p[0][0], p[1][0]]
        # herb jednobarwny (np. sam biały albo grafitowy znak): ta barwa + kontrastowa biel/czerń
        c = p[0][0]; jasny = sum(c) / 3 > 140
        return [c, (17, 17, 17) if jasny else (255, 255, 255)]
    p1 = barwne[0][0]
    reszta = [x for x in p if roznica(x[0], p1) > 150]
    p2 = reszta[0][0] if reszta else (255, 255, 255)
    return [p1, p2]

