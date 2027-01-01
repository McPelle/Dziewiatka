#!/usr/bin/env python3
# Klatki z silnika (PNG ze scena.mjs) → obrazy ekranu startowego i menu w assets/wejscie (WebP). Wymaga Pillow.
#   python3 scripts/grafika4k/wejscie/obrazy.py <katalog z PNG> [--dziewiatka plik.webp]
# Duża wersja dla 4K i komputera, „-m” dla mniejszych ekranów, „-t” dla telefonu w pionie. „9” z plecami robi scripts/obraz3d/pamiec.mjs --scen dziewiatka.
import os, sys
from PIL import Image
K = sys.argv[1]; TU = os.path.dirname(os.path.abspath(__file__)); W = os.path.normpath(os.path.join(TU, "../../../assets/wejscie")); o = lambda n: Image.open(os.path.join(K, n))
def zap(im, n, w=None, q=80, alfa=False):
    im = im.convert("RGBA" if alfa else "RGB")
    if w and im.width != w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    p = os.path.join(W, n + ".webp"); im.save(p, quality=q, method=6); print(f"{n}: {im.width}×{im.height}, {os.path.getsize(p) // 1024} KB")
for n in ("stadion", "hala", "plaza"):
    for cz, duzy, maly in (("start", 1480, 760), ("tlo", 2560, 1280)):
        if not os.path.exists(os.path.join(K, f"{cz}-{n}.png")): continue
        i = o(f"{cz}-{n}.png"); q = 80 if cz == "start" else 76; zap(i, f"{cz}-{n}", duzy, q); zap(i, f"{cz}-{n}-m", maly, q); zap(o(f"{cz}-{n}-t.png"), f"{cz}-{n}-t", 1290, q - 2)
for n in ("menedzer", "zawodnik", "mecz", "ustawienia", "trening"):
    for r in ("png", "jpg"):
        if os.path.exists(os.path.join(K, f"kafel-{n}.{r}")): zap(o(f"kafel-{n}.{r}"), f"kafel-{n}", 880, 80); break
if os.path.exists(os.path.join(TU, "tarcza.webp")): zap(Image.open(os.path.join(TU, "tarcza.webp")), "tarcza", 420, 90, True)
if "--dziewiatka" in sys.argv: zap(Image.open(sys.argv[sys.argv.index("--dziewiatka") + 1]), "dziewiatka", 1080, 88, True)
