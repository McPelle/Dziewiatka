# Kontrast pasów koszenia na zrzucie kamery głównej (FILMY_ANALIZA §5: różnica jasności pasów 6–9%).
# Użycie: python3 -I scripts/mecz3d/kontrast_murawy.py zrzut.jpg  → wypisuje kontrast [%] (luminancja w pasie środkowym kadru).
import sys
from PIL import Image
import numpy as np
im = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float) / 255.0
h, w, _ = im.shape
# pas murawy: 30–55% wysokości (nad mini-mapą i przyciskami, pod tabelką), 20–70% szerokości (bez gałki i przycisków)
pas = im[int(h * 0.30):int(h * 0.55), int(w * 0.20):int(w * 0.70)]
lum = 0.2126 * pas[..., 0] + 0.7152 * pas[..., 1] + 0.0722 * pas[..., 2]
zielone = (pas[..., 1] > pas[..., 0] * 1.15) & (pas[..., 1] > pas[..., 2] * 1.15)
kol = np.array([np.median(lum[:, i][zielone[:, i]]) if zielone[:, i].sum() > 10 else np.nan for i in range(lum.shape[1])])
kol = kol[~np.isnan(kol)]
# wygładzenie (linie boiska i zawodnicy) i kontrast pasów: różnica kwantyli 85/15 do średniej
k = max(3, len(kol) // 60); wyg = np.convolve(kol, np.ones(k) / k, mode="valid")
kontrast = (np.percentile(wyg, 85) - np.percentile(wyg, 15)) / np.mean(wyg) * 100
print(f"kontrast pasów: {kontrast:.1f}% (wzorzec 6–9%), jasność murawy: {np.mean(wyg):.2f} (wzorzec 0,46–0,53)")
# nasycenie zielonych pikseli (HSV S, mediana) — wzorzec Gra B: dzień N1/N2 ok. 0,69, noc N4 ok. 0,68
mx = pas.max(axis=2); mn = pas.min(axis=2); nas = np.where(mx > 1e-6, (mx - mn) / np.maximum(mx, 1e-6), 0)
print(f"nasycenie murawy: {np.median(nas[zielone]):.3f}, jasność (mediana zielonych): {np.median(lum[zielone]):.3f}")
