#!/usr/bin/env python3
"""Dopisanie odczytu wyglądu flag ze zdjęć do dane/odczyt.json.

  python3 -I scripts/kibice/flagi/odczyt_dodaj.py <katalog_roboczy> <plik_odczytu.json>

Plik odczytu: lista {"klub": nazwa w grze, "z": klucz arkusza (klub z indeks.json), "nr": nr zdjęcia w arkuszu (0–3),
"flagi": [{t, typ, k, n, u, ks, sym}]} — źródło (raport, data meczu, adres zdjęcia) brane z indeksu arkuszy.
"""
import datetime, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne_flagi import DANE  # noqa: E402

kat, plik = sys.argv[1], sys.argv[2]
indeks = json.load(open(os.path.join(kat, "arkusze", "indeks.json"), encoding="utf-8"))
p = os.path.join(DANE, "odczyt.json")
odczyt = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
for e in json.load(open(plik, encoding="utf-8")):
    i = indeks[e["z"]]
    for f in e["flagi"]:
        f = dict(f)
        f["zrodlo"], f["data_zrodla"], f["obraz"], f["odczyt"] = i["raport"], i["data"], i["zdjecia"][e.get("nr", 0)], datetime.date.today().isoformat()
        f["wyglad"] = "odczyt ze zdjęcia w raporcie meczowym (napis, kolory pól, układ, kształt, symbol) — rysunek generatora, zdjęcie nie jest kopiowane"
        lst = odczyt.setdefault(e["klub"], {"flagi": []})["flagi"]
        lst[:] = [x for x in lst if x["t"] != f["t"]] + [f]
json.dump(odczyt, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"kluby z odczytem: {len(odczyt)}, flag: {sum(len(v['flagi']) for v in odczyt.values())}")
