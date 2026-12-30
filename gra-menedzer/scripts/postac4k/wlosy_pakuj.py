#!/usr/bin/env python3
# Pakuje atlas pasm włosów (wlosy_atlas.py): 1024 px do paczki gry (zasoby/wlosyAtlasDane.ts), 2048 px do public3d/tekstury/twarz.
# Użycie: python3 scripts/postac4k/wlosy_pakuj.py <wlosy-atlas.png>
import sys, io, os, base64
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); im = Image.open(sys.argv[1]); wy = os.path.join(R, "public3d/tekstury/twarz/wlosy-atlas-2048.webp"); im.save(wy, quality=78, method=6, alpha_quality=85)
b = io.BytesIO(); im.resize((1024, 1024), Image.LANCZOS).save(b, "WEBP", quality=62, method=6, alpha_quality=70)
open(os.path.join(R, "src/ui/three/zasoby/wlosyAtlasDane.ts"), "w", encoding="utf8").write("// Atlas pasm włosów postaci 4K (grafika 4K, etap 4): scripts/postac4k/wlosy_atlas.py — własny generator. Plik generowany — nie edytować ręcznie.\nexport const WLOSY_ATLAS = \"data:image/webp;base64," + base64.b64encode(b.getvalue()).decode() + "\";\n"); print("w paczce", len(b.getvalue()), "plik", os.path.getsize(wy))
