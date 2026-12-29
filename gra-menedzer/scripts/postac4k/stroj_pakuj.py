#!/usr/bin/env python3
# Pakuje fałdy stroju (stroj_faldy.py) do paczki gry: zasoby/strojFaldyDane.ts (mapy WebP, przesunięcia sylwetki co 0,2 mm w bajtach ze znakiem).
# Użycie: python3 scripts/postac4k/stroj_pakuj.py <katalog faldy/>
import sys, io, os, base64
import numpy as np
from PIL import Image
K = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); w = []; b64 = lambda b: base64.b64encode(b).decode()
for n, q in (("koszulka", 82), ("spodenki", 82)):
    b = io.BytesIO(); Image.open(f"{K}/{n}.png").save(b, "WEBP", quality=q, method=6); p = np.clip(np.round(np.load(f"{K}/{n}.npz")["przes"] / 0.0002), -127, 127).astype(np.int8)
    w.append(f'  {n}: {{ mapa: "data:image/webp;base64,{b64(b.getvalue())}", przes: "{b64(p.tobytes())}" }},'); print(n, "mapa", len(b.getvalue()), "B, wierzchołków", len(p))
open(os.path.join(R, "src/ui/three/zasoby/strojFaldyDane.ts"), "w", encoding="utf8").write("// Fałdy stroju postaci 4K z symulacji tkaniny (grafika 4K, etap 5): scripts/postac4k/tkanina_symulacja.py, stroj_faldy.py, stroj_pakuj.py — własne.\n// Plik generowany — nie edytować ręcznie. przes: przesunięcie wierzchołka wzdłuż normalnej, bajt ze znakiem × 0,2 mm (kolejność wierzchołków modelu gry).\nexport const FALDY_STROJU: Record<\"koszulka\" | \"spodenki\", { mapa: string; przes: string }> = {\n" + "\n".join(w) + "\n};\n")
