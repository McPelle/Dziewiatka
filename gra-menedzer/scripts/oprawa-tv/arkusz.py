# Zestawienie arkuszy grafik TV (PIL): kolumna = scenariusz (pion), miniatury 1/4; drugi plik — poziom.
#   python3 -I scripts/oprawa-tv/arkusz.py KATALOG_ZRZUTOW
import sys, os
from PIL import Image, ImageDraw

kat = sys.argv[1]
for orient, szer in (("pion", 195), ("poziomo", 422)):
    pliki = sorted(f for f in os.listdir(kat) if f.endswith(f"_{orient}.png"))
    if not pliki: continue
    obr = [(f.rsplit("_", 1)[0], Image.open(os.path.join(kat, f)).convert("RGB")) for f in pliki]
    mini = [(sid, im.resize((szer, max(1, round(im.height * szer / im.width))))) for sid, im in obr]
    kol = 7 if orient == "pion" else 4
    wiersze = [mini[i:i + kol] for i in range(0, len(mini), kol)]
    PAS = 22
    wys = [max(im.height for _, im in w) + PAS for w in wiersze]
    ark = Image.new("RGB", (szer * kol, sum(wys)), "#101418"); d = ImageDraw.Draw(ark)
    y = 0
    for w, h in zip(wiersze, wys):
        for c, (sid, im) in enumerate(w):
            d.text((c * szer + 6, y + 5), sid, fill="#e8eef2"); ark.paste(im, (c * szer, y + PAS))
        y += h
    wy = os.path.join(kat, f"arkusz_{orient}.png"); ark.save(wy); print("arkusz:", wy, ark.size, len(mini), "scenariuszy")
