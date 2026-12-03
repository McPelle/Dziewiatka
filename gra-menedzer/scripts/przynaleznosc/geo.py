#!/usr/bin/env python3
"""Etap geo: gmina (TERYT TERC) i powiat każdego klubu z położenia stadionu (OSM) lub miejscowości.
Granice gmin i powiatów: PRG © GUGiK (dane otwarte) przez github.com/jusuff/PolandGeoJson (poland.municipalities.json,
poland.counties.json). Punkt w wielokącie (shapely); gdy stadion wypada w innym województwie niż liga klubu (błąd
geokodowania albo obiekt za granicą województwa), próbujemy współrzędnych miejscowości, a na końcu najbliższej gminy
województwa klubu. Wynik: geo.json {klucz: {terc, gmina, powiat, powiatKod, wojTerc, zrodlo, odl}}.
Użycie: python3 -I scripts/przynaleznosc/geo.py <zrzut.json> <gminy.json> <powiaty.json> <wyjście.json>"""
import json, sys
from shapely.geometry import shape, Point
from shapely.strtree import STRtree

WOJ = {"02": "dolnośląskie", "04": "kujawsko-pomorskie", "06": "lubelskie", "08": "lubuskie", "10": "łódzkie", "12": "małopolskie",
       "14": "mazowieckie", "16": "opolskie", "18": "podkarpackie", "20": "podlaskie", "22": "pomorskie", "24": "śląskie",
       "26": "świętokrzyskie", "28": "warmińsko-mazurskie", "30": "wielkopolskie", "32": "zachodniopomorskie"}

def main(zrzut, gminy, powiaty, wyj):
    z = json.load(open(zrzut))
    G = json.load(open(gminy))["features"]
    P = {f["properties"]["terc"]: f["properties"]["name"] for f in json.load(open(powiaty))["features"]}
    geoms = [shape(f["geometry"]) for f in G]
    tree = STRtree(geoms)
    def gmina(lat, lon):
        p = Point(lon, lat)
        for i in tree.query(p):
            if geoms[i].contains(p): return int(i)
        return None
    def najblizsza(lat, lon, woj):
        p = Point(lon, lat); best = None
        for i, f in enumerate(G):
            if WOJ.get(f["properties"]["terc"][:2]) != woj: continue
            d = geoms[i].distance(p)
            if best is None or d < best[0]: best = (d, i)
        return best
    out = {}
    for k in z["kluby"]:
        klucz = f'{k["nazwa"]}|{k["miasto"]}'
        wyniki = []
        for zr in ("stadion", "miejsc"):
            w = k.get(zr)
            if not w: continue
            i = gmina(w[0], w[1])
            if i is not None: wyniki.append((zr, i))
        wybor = next(((zr, i) for zr, i in wyniki if WOJ.get(G[i]["properties"]["terc"][:2]) == k["woj"]), None)
        odl = 0.0
        if wybor is None:
            w = k.get("stadion") or k.get("miejsc")
            if w:
                b = najblizsza(w[0], w[1], k["woj"])
                if b: wybor = ("najblizsza", b[1]); odl = round(b[0] * 85, 1)
        if wybor is None:
            out[klucz] = None; continue
        zr, i = wybor
        terc = G[i]["properties"]["terc"]
        out[klucz] = {"terc": terc, "gmina": G[i]["properties"]["name"], "powiatKod": terc[:4], "powiat": P.get(terc[:4], "?"),
                      "wojTerc": WOJ.get(terc[:2]), "zrodlo": zr, "odl": odl,
                      "inneWoj": [WOJ.get(G[j]["properties"]["terc"][:2]) for _, j in wyniki if WOJ.get(G[j]["properties"]["terc"][:2]) != k["woj"]]}
    json.dump(out, open(wyj, "w"), ensure_ascii=False)
    from collections import Counter
    print("klubów", len(out), Counter(v["zrodlo"] if v else None for v in out.values()))
    print("stadion poza woj. ligi:", sum(1 for v in out.values() if v and v["inneWoj"]))

if __name__ == "__main__":
    main(*sys.argv[1:5])
