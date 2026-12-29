#!/usr/bin/env python3
# Fałdy stroju (fald_rzezba.py) → mapa rzutu z przodu i z tyłu oraz przesunięcia sylwetki siatki gry → src/ui/three/zasoby/strojFaldyDane.ts.
# Rzut w układzie modelu, bo przód koszulki nie ma własnego UV (wszystkie wierzchołki na jednej linii). Mapa: lewa połowa — przód, prawa — tył; R, G —
# nachylenie fałdy wzdłuż x i y modelu (0,5 = zero), B — cień w bruździe (0,5 = płasko).
# Użycie: python -I faldy_rzut.py <stroj.npz> <koszulka.npz> <spodenki.npz> <katalog podglądu>
import sys, io, os, base64, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, distance_transform_edt, maximum_filter
from scipy.sparse import coo_matrix, diags
WE, KO, SP, KAT = sys.argv[1:5]; d = np.load(WE); os.makedirs(KAT, exist_ok=True); b64 = lambda b: base64.b64encode(b).decode(); wyn = []
OKNA = {"koszulka": ("Koszulka", KO, (-.40, .40, .94, 1.65), 768, 682), "spodenki": ("Spodenki", SP, (-.26, .26, .66, 1.06), 512, 394)} # x0, x1, y0, y1; piksele połowy
for nz, (cz, pl, (x0, x1, y0, y1), W, H) in OKNA.items():
    s = np.load(pl); V0, I, h, l = s["V0"], s["I"], s["H"], s["L"]; f = np.cross(V0[I[:, 1]] - V0[I[:, 0]], V0[I[:, 2]] - V0[I[:, 0]]); N = np.zeros_like(V0); [np.add.at(N, I[:, k], f) for k in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    r, i = cKDTree(d[cz + "_P"]).query(V0); zn = np.sign((N * d[cz + "_N"][i]).sum(1).mean()); N *= zn; pol = []
    for przod in (True, False):
        g = N[:, 2] * (1 if przod else -1); w = g > 0.02; v = V0[w]; X, Y = (v[:, 0] - x0) / (x1 - x0) * W, (y1 - v[:, 1]) / (y1 - y0) * H; suma = np.zeros((H, W)); ile = np.zeros((H, W)); a, b = np.clip(Y.astype(int), 0, H - 1), np.clip(X.astype(int), 0, W - 1); zs = v[:, 2] * (1 if przod else -1); zm = np.full((H // 6 + 1, W // 6 + 1), -9.0); np.maximum.at(zm, (a // 6, b // 6), zs)
        wg = g[w] ** 2 * (zs > maximum_filter(zm, 3)[a // 6, b // 6] - 0.03) # tylko wierzchnia warstwa (bez podwinięcia i wnętrza drugiej strony nogawki)
        np.add.at(suma, (a, b), h[w] * wg); np.add.at(ile, (a, b), wg) # wysokość fałdy na siatce pikseli
        sg = 3.4; hh = gaussian_filter(suma, sg) / np.maximum(gaussian_filter(ile, sg), 1e-6); m = gaussian_filter((ile > 0).astype(float), sg) > 0.02; _, (iy, ix) = distance_transform_edt(~m, return_indices=True); hh = hh[iy, ix]; hh = gaussian_filter(hh, 1.5); mx, my = (x1 - x0) / W, (y1 - y0) / H
        gx, gy = -np.gradient(hh, axis=1) / mx, np.gradient(hh, axis=0) / my; ao = (hh - gaussian_filter(hh, 11)) / 0.0032; pol.append(np.stack([np.clip(gx, -1, 1) * .5 + .5, np.clip(gy, -1, 1) * .5 + .5, np.clip(.5 + .5 * ao, 0, 1)], -1)); print(nz, "przód" if przod else "tył", "nachylenie maks", np.abs(gx).max().round(2), np.abs(gy).max().round(2))
    im = Image.fromarray((np.concatenate(pol, 1) * 255 + .5).astype(np.uint8)); im.save(f"{KAT}/{nz}-rzut.png"); b = io.BytesIO(); im.save(b, "WEBP", quality=88, method=6)
    # sylwetka: odsunięcie wierzchołków siatki gry wzdłuż normalnej (tylko luz, bez fałd)
    P, Ng = d[cz + "_P"], d[cz + "_N"]; r, i = cKDTree(V0).query(P, k=10); w = np.exp(-(r / .008) ** 2) + 1e-9; w /= w.sum(1, keepdims=True); K = s["K"]; prz = (l[i] * (K[i] * Ng[:, None]).sum(-1).clip(.3, 1) * w).sum(1); q = np.clip(np.round(prz / 2e-4), -127, 127).astype(np.int8)
    wyn.append(f'  {nz}: {{ mapa: "data:image/webp;base64,{b64(b.getvalue())}", okno: [{x0}, {x1}, {y0}, {y1}], przes: "{b64(q.tobytes())}" }},'); print(nz, "mapa", len(b.getvalue()), "B; odsunięcie [mm]", np.percentile(prz * 1000, [1, 50, 99]).round(1))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/ui/three/zasoby/strojFaldyDane.ts"), "w", encoding="utf8").write('// Fałdy i sylwetka stroju postaci 4K (grafika 4K, etap 5): scripts/postac4k/tkanina_symulacja.py (gęsta siatka), fald_rzezba.py, faldy_rzut.py — własne.\n// Plik generowany — nie edytować ręcznie. okno: x0, x1, y0, y1 rzutu w układzie modelu [m]; przes: odsunięcie wierzchołka wzdłuż normalnej, bajt ze znakiem × 0,2 mm.\nexport const FALDY_STROJU: Record<"koszulka" | "spodenki", { mapa: string; okno: [number, number, number, number]; przes: string }> = {\n' + "\n".join(wyn) + "\n};\n")
