#!/usr/bin/env python3
# Pakuje mapy skóry twarzy (skora_twarzy.py) i włoski (wloski_twarzy.py): wersja 1024 px do paczki gry (zasoby/twarzSkora4kDane.ts), zapas WebP 2048 px
# do public3d/tekstury/twarz (obok KTX2 z scripts/generatory/tekstury_ktx2.mjs). Użycie: python3 scripts/postac4k/twarz_pakuj.py <katalog map>
import sys, os, io, base64
from PIL import Image
K = sys.argv[1]; REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); PUB = os.path.join(REPO, "public3d/tekstury/twarz"); os.makedirs(PUB, exist_ok=True); w = []
for n, q in (("twarz-m", 82), ("twarz-s", 82), ("twarz-c", 82), ("twarz-n", 84), ("twarz-z", 80), ("wloski", 80)):
    im = Image.open(os.path.join(K, n + ".png")).convert("RGB"); im.save(os.path.join(PUB, n + ".webp"), quality=90, method=6); m = im if n == "wloski" else im.resize((1024, 512), Image.LANCZOS); b = io.BytesIO(); m.save(b, "WEBP", quality=q, method=6)
    w.append(f'  "{n}": "data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}",'); print(n, im.size, "w paczce", m.size, len(b.getvalue()), "B, plik", os.path.getsize(os.path.join(PUB, n + ".webp")))
open(os.path.join(REPO, "src/ui/three/zasoby/twarzSkora4kDane.ts"), "w", encoding="utf8").write("// Mapy skóry twarzy postaci 4K (grafika 4K, etap 3) — generatory: scripts/postac4k/skora_twarzy.py, wloski_twarzy.py, ao_glowy.py; pakowanie: twarz_pakuj.py.\n// Źródło barwników i faktury: skóry MakeHuman (CC0, LICENCJE/MAPA.md), uśrednione; brwi i zarost własne. Plik generowany — nie edytować ręcznie.\nexport const TWARZ_4K: Record<string, string> = {\n" + "\n".join(w) + "\n};\n")
