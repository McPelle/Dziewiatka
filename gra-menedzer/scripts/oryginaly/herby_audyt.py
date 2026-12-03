"""Audyt herbów drużyn: oryginalny (plik) vs generowany (HerbGen), jakość pliku, duplikaty między różnymi klubami.

API:
  audyt(kluby) -> list[dict]   — każdej drużynie dopisuje: status (oryginalny/generowany), uwagi (lista), duplikatZ (lista nazw)
  oceny(pliki) -> dict         — ocena jakości każdego pliku (z pamięcią podręczną po ścieżce+mtime+rozmiarze)
"""
from __future__ import annotations

import json, os
from collections import defaultdict

import herby_jakosc as hj
from gra import DANE, norm, tozsamosc

CACHE = os.path.join(DANE, "oceny_herbow.json")


def oceny(pliki) -> dict:
    os.makedirs(DANE, exist_ok=True)
    try:
        c = json.load(open(CACHE, encoding="utf-8"))
    except FileNotFoundError:
        c = {}
    out, zmiana = {}, 0
    for p in sorted(set(pliki)):
        st = os.stat(p)
        k = f"{os.path.relpath(p, os.path.dirname(DANE))}|{int(st.st_mtime)}|{st.st_size}"
        if k not in c:
            o = hj.ocena(p); o["odcisk"] = format(hj.odcisk(p), "064x")
            c[k] = o; zmiana += 1
            if zmiana % 200 == 0:
                json.dump(c, open(CACHE, "w", encoding="utf-8"))
        out[p] = c[k]
    if zmiana:
        json.dump(c, open(CACHE, "w", encoding="utf-8"))
    return out


def audyt(kluby: list[dict]) -> list[dict]:
    oc = oceny([k["plik"] for k in kluby if k.get("plik")])
    # duplikaty: ten sam (lub prawie ten sam) obraz u RÓŻNYCH klubów (rezerwy i warianty nazwy tego samego klubu się nie liczą)
    po_pliku = defaultdict(set)
    for k in kluby:
        if k.get("plik"):
            po_pliku[k["plik"]].add((k["woj"], tozsamosc(k["nazwa"])))
    pliki = list(po_pliku)
    odc = {p: int(oc[p]["odcisk"], 16) for p in pliki}
    kubly = defaultdict(list)  # pasmo bitów → pliki (LSH: 8 pasm po 32 bity; duplikat zgodny w ≥1 paśmie)
    for p in pliki:
        for b in range(8):
            kubly[(b, (odc[p] >> (32 * b)) & 0xFFFFFFFF)].append(p)
    podobne = defaultdict(set)
    for grupa in kubly.values():
        if len(grupa) < 2:
            continue
        for i, a in enumerate(grupa):
            for b in grupa[i + 1:]:
                if b not in podobne[a] and hj.hamming(odc[a], odc[b]) <= hj.PROG_DUPLIKATU:
                    podobne[a].add(b); podobne[b].add(a)
    nazwy_po_pliku = defaultdict(set)
    for k in kluby:
        if k.get("plik"):
            nazwy_po_pliku[k["plik"]].add((k.get("pierwsza") or k["nazwa"], norm(k.get("miasto") or ""), bool(k.get("pierwsza")), k["woj"]))
    for k in kluby:
        u = []
        k["status"] = "oryginalny" if k.get("plik") else "generowany"
        if k.get("plik"):
            o = oc[k["plik"]]
            k["jakosc"] = {x: o[x] for x in ("bok", "przezroczyste", "biala_obwodka", "efektywna", "ostrosc")}
            u += hj.slaby(o)
            ja = tozsamosc(k["nazwa"])
            dup = set()
            mia, rez = norm(k.get("miasto") or ""), bool(k.get("pierwsza"))
            for p in {k["plik"]} | podobne[k["plik"]]:
                for n, m2, rez2, w2 in nazwy_po_pliku[p]:
                    if tozsamosc(n) == ja and w2 == k["woj"]:
                        continue
                    if m2 == mia and (rez or rez2):
                        continue  # rezerwy tego samego klubu pod inną (np. sponsorską) nazwą — ten sam herb jest poprawny
                    dup.add(n)
            if dup:
                k["duplikatZ"] = sorted(dup)
                u.append("zdublowany z: " + ", ".join(sorted(dup)[:4]))
        k["uwagi"] = u
    return kluby
