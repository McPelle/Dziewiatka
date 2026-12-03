#!/usr/bin/env python3
"""Dopisanie kroju napisu (gotyk / pedzel / skrypt) do flag już odczytanych ze zdjęć (dane/odczyt.json).

  python3 -I scripts/kibice/flagi/odczyt_font.py <plik.json>     # [{"klub": …, "t": napis, "font": "gotyk"}, …]

Krój odczytany z tego samego zdjęcia co reszta wyglądu (źródło bez zmian); do opisu „wyglad” dopisywany jest krój.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne_flagi import DANE  # noqa: E402

p = os.path.join(DANE, "odczyt.json")
odczyt = json.load(open(p, encoding="utf-8"))
ok = brak = 0
for e in json.load(open(sys.argv[1], encoding="utf-8")):
    assert e["font"] in ("gotyk", "pedzel", "skrypt"), e
    f = next((x for x in odczyt.get(e["klub"], {}).get("flagi", []) if x["t"] == e["t"]), None)
    if not f:
        print("brak flagi:", e["klub"], e["t"]); brak += 1; continue
    f["font"] = e["font"]
    opis = {"gotyk": "litery gotyckie", "pedzel": "litery malowane pędzlem", "skrypt": "pismo odręczne (skrypt)"}[e["font"]]
    f["wyglad"] = f["wyglad"].split(" | krój:")[0] + f" | krój: {opis} (font OFL generatora)"
    ok += 1
json.dump(odczyt, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"krój dopisany: {ok}, brak: {brak}")
