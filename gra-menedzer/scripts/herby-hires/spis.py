"""Spis rozdzielczości herbów (2.1.25): dla każdego pliku assets/herby/** — wymiary, tryb (paleta/RGBA), kanał alfa,
efektywna rozdzielczość (bok ramki nieprzezroczystej treści). Wynik: dane/spis.json + dane/niska_rozdzielczosc.tsv
(herby, których źródło ma < 256 px treści — luki do ponownego pozyskania; NIGDY nie podbijamy ich sztucznie).
  nice -n 19 python3 scripts/herby-hires/spis.py"""
import json, os, sys
from collections import Counter
from PIL import Image
KORZEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
DANE = os.path.join(os.path.dirname(__file__), "dane"); os.makedirs(DANE, exist_ok=True)
spis = {}
for kat, _, pliki in os.walk(os.path.join(KORZEN, "assets/herby")):
    for p in pliki:
        if not p.lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".svg")) or "/herby/hd" in kat: continue
        sc = os.path.relpath(os.path.join(kat, p), KORZEN)
        if p.endswith(".svg"): spis[sc] = {"w": 0, "h": 0, "tryb": "svg", "alfa": True, "tresc": 99999}; continue
        try:
            im = Image.open(os.path.join(kat, p)); w, h = im.size; tryb = im.mode
            a = im.convert("RGBA").getchannel("A"); bb = a.point(lambda v: 255 if v > 8 else 0).getbbox()
            tresc = max(bb[2] - bb[0], bb[3] - bb[1]) if bb else 0
            spis[sc] = {"w": w, "h": h, "tryb": tryb, "alfa": "A" in tryb or "transparency" in im.info, "tresc": tresc}
        except Exception as e: spis[sc] = {"blad": str(e)[:80]}
TMP = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane"); os.makedirs(TMP, exist_ok=True)
json.dump(spis, open(os.path.join(TMP, "spis.json"), "w"), ensure_ascii=False)
kl = lambda t: "≥1024" if t >= 1024 else "512–1023" if t >= 512 else "256–511" if t >= 256 else "128–255" if t >= 128 else "<128"
print("plików:", len(spis)); print("tryby:", Counter(v.get("tryb") for v in spis.values()).most_common())
print("treść (bok, px):", sorted(Counter(kl(v.get("tresc", 0)) for v in spis.values()).items()))
with open(os.path.join(DANE, "niska_rozdzielczosc.tsv"), "w") as f:
    f.write("plik\tszer\twys\ttreść_px\n")
    for k, v in sorted(spis.items()):
        if v.get("tresc", 0) < 256: f.write(f"{k}\t{v.get('w')}\t{v.get('h')}\t{v.get('tresc')}\n")
