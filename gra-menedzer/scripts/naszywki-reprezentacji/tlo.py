#!/usr/bin/env python3
"""Strażnik tła naszywek reprezentacji: każde SVG (JSON klucz → svg) → raster 240 px (cairosvg) i kontrola:
BRAK_ALFY (nieprzezroczyste rogi), PLAKIETKA (znak wypełnia > 95% swojego prostokąta — prostokątne tło), PUSTY (nic nie widać).
Dodatkowo zapisuje PNG do katalogu obok pliku JSON (podgląd). Kod wyjścia 1 przy jakimkolwiek problemie.
Użycie: python3 -I scripts/naszywki-reprezentacji/tlo.py obrazy.json"""
import io, json, os, sys
import numpy as np, cairosvg
from PIL import Image

dane = json.load(open(sys.argv[1])); kat = os.path.join(os.path.dirname(sys.argv[1]), "png_tester"); os.makedirs(kat, exist_ok=True)
zle = []
for i, (k, svg) in enumerate(sorted(dane.items())):
    png = cairosvg.svg2png(bytestring=svg.encode("utf-8"), output_width=240)
    im = Image.open(io.BytesIO(png)).convert("RGBA"); a = np.array(im)[..., 3]
    h, w = a.shape; rogi = [a[1, 1], a[1, w - 2], a[h - 2, 1], a[h - 2, w - 2]]
    op = a > 128; ys, xs = np.where(op)
    if not len(xs): zle.append(f"PUSTY {k}"); continue
    bb = op[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; wyp = bb.mean()
    if max(rogi) > 10: zle.append(f"BRAK_ALFY {k} (rogi {rogi})")
    if wyp > 0.95: zle.append(f"PLAKIETKA {k} (wypełnienie {wyp:.2f})")
    if i < 400: im.save(os.path.join(kat, f"{i:03d}.png"))
print(f"tło: {len(dane)} obrazów, problemów: {len(zle)}" + ("".join("\n  " + z for z in zle[:60])))
sys.exit(1 if zle else 0)
