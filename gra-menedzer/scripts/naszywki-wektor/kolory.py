#!/usr/bin/env python3
"""Kolor dominujący SYLWETKI każdego emblematu z assets/ligi (naszywki bez tła na koszulce): gra porównuje go z kolorem
podłoża (koszulka / rękaw) i, gdy kontrast WCAG < 2:1, dorysowuje haftowaną obwódkę zamiast plakietki.
Wyjście: src/data/kolorNaszywek.ts (WYGENEROWANY). Użycie: python3 -I scripts/naszywki-wektor/kolory.py"""
import glob, os, json
import numpy as np
from PIL import Image
import cv2

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
wyn = {}
for f in sorted(glob.glob(os.path.join(REPO, "assets/ligi/*.png"))):
    a = np.array(Image.open(f).convert("RGBA")).astype(np.float32)
    al = a[:, :, 3] > 128
    if al.sum() < 10: continue
    kr = al & ~cv2.erode(al.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)  # pas sylwetki (to on styka się z tkaniną)
    px = a[kr][:, :3] if kr.sum() > 20 else a[al][:, :3]
    # mediana w przestrzeni kolorów (odporna na antyaliasing), potem najbliższy rzeczywisty piksel
    med = np.median(px, 0)
    best = px[np.argmin(((px - med) ** 2).sum(1))]
    wyn[os.path.basename(f)[:-4]] = "#%02x%02x%02x" % tuple(int(v) for v in best)
out = os.path.join(REPO, "src/data/kolorNaszywek.ts")
with open(out, "w", encoding="utf-8") as fo:
    fo.write("// WYGENEROWANY: python3 -I scripts/naszywki-wektor/kolory.py — NIE edytować ręcznie.\n")
    fo.write("// Kolor dominujący sylwetki emblematów assets/ligi (klucz = plik bez .png) — obwódka naszywki bez tła na tkaninie.\n")
    fo.write("export const KOLOR_NASZYWEK: Record<string, string> = " + json.dumps(wyn, indent=0, ensure_ascii=False) + ";\n")
print(f"zapisano {out}: {len(wyn)} emblematów")
