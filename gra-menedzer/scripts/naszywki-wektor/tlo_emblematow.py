#!/usr/bin/env python3
"""Usuwa jednolite (białe/jasne) TŁO emblematów lig, które zostały wklejone na prostokąt — naszywka na koszulce ma być bez tła.
Tło = obszar spójny z krawędzią obrazu, w kolorze mediany obwódki (tolerancja); białe elementy WEWNĄTRZ logo (piłka, litery)
zostają. Krawędź: „kolor → alfa” względem koloru tła (piksele mieszane dostają ułamkową alfę i odzyskany kolor), bez schodków.
Kopie oryginałów: <scratch>/komplet_meczowy/kopia_assets/. Wykrywanie: obwódka ≥ 85% jednolita i nieprzezroczysta.
  python3 -I scripts/naszywki-wektor/tlo_emblematow.py [--sucho] pliki…   (bez plików: tylko podgląd wykrytych)"""
import glob, os, sys, shutil
import numpy as np
import cv2
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
KOPIA = os.environ.get("DZ_SCRATCH", "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/komplet_meczowy/kopia_assets"
sucho = "--sucho" in sys.argv
pliki = [a for a in sys.argv[1:] if not a.startswith("--")]
if not pliki:  # celowo bez trybu „wszystkie”: białe obrzeże bywa częścią znaku (gwiazdy LM, obrys tarczy) — tylko wskazane pliki
    print(__doc__); print("sprawdzenie wszystkich (bez zapisu):"); pliki = sorted(glob.glob(os.path.join(REPO, "assets/ligi/*.png"))); sucho = True
os.makedirs(KOPIA, exist_ok=True)
for f in pliki:
    im = np.array(Image.open(f).convert("RGBA")).astype(np.float32)
    h, w = im.shape[:2]
    # obwódka = zewnętrzny pierścień kryjącej części (prostokąt tła bywa otoczony przezroczystym marginesem)
    kryje = np.pad(im[:, :, 3] > 200, 1).astype(np.uint8)
    zew = (kryje & cv2.dilate(1 - kryje, np.ones((3, 3), np.uint8))).astype(bool)[1:-1, 1:-1]
    if zew.sum() < 20: continue
    obw = im[zew]
    med = np.median(obw[:, :3], 0)
    jednolita = (np.abs(obw[:, :3] - med).sum(1) < 40).mean()
    if jednolita < 0.85 or med.min() < 200: continue  # tylko jasne, jednolite tło prostokąta
    d = np.abs(im[:, :, :3] - med).sum(-1)
    blisko = ((d < 60) & (im[:, :, 3] > 0)).astype(np.uint8)
    n, lab = cv2.connectedComponents(blisko, connectivity=4)
    brzeg = set(np.unique(lab[zew])) - {0}
    tlo = np.isin(lab, list(brzeg))
    udzial = tlo.mean()
    print(f"{os.path.basename(f)}: tło {med.astype(int).tolist()} {udzial:.0%}", "(sucho)" if sucho else "")
    if sucho or udzial < 0.05: continue
    # pierścień krawędzi (2 px) — kolor → alfa względem tła
    pier = cv2.dilate(tlo.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & ~tlo
    out = im.copy()
    out[tlo, 3] = 0
    c = im[pier][:, :3]; v = c - med
    # alfa = jak daleko piksel odszedł od tła w stronę „treści” (maks. po kanałach względem możliwego zakresu)
    zakres = np.where(v < 0, med, 255 - med); zakres = np.maximum(zakres, 1)
    a = np.clip((np.abs(v) / zakres).max(1) * 1.15, 0, 1)
    kol = med + v / np.maximum(a[:, None], 1e-3)
    out[pier, :3] = np.clip(kol, 0, 255); out[pier, 3] = np.minimum(im[pier][:, 3], a * 255)
    kop = os.path.join(KOPIA, os.path.basename(f))
    if not os.path.exists(kop): shutil.copy(f, kop)
    Image.fromarray(out.astype(np.uint8), "RGBA").save(f, optimize=True)
