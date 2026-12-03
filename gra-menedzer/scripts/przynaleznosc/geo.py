#!/usr/bin/env python3
"""Etap geo: gmina (TERYT TERC) i powiat każdego klubu z położenia stadionu (OSM) lub miejscowości.
Granice gmin i powiatów: PRG © GUGiK (dane otwarte) przez github.com/jusuff/PolandGeoJson (poland.municipalities.json,
poland.counties.json). Punkt w wielokącie (shapely); gdy stadion wypada w innym województwie niż liga klubu (błąd
geokodowania albo obiekt za granicą województwa), próbujemy współrzędnych miejscowości, a na końcu najbliższej gminy
województwa klubu. Wynik: geo.json {kluby: {klucz: {kand: [{zr, terc, woj}], odlStadionMiejsc}}, gminy: {terc: nazwa}, powiaty: {kod: nazwa}}.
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
        kand = []
        for zr in ("stadion", "miejsc"):
            w = k.get(zr)
            if not w: continue
            i = gmina(w[0], w[1])
            if i is not None:
                terc = G[i]["properties"]["terc"]
                kand.append({"zr": zr, "terc": terc, "woj": WOJ.get(terc[:2])})
        if not any(c["woj"] == k["woj"] for c in kand):
            w = k.get("stadion") or k.get("miejsc")
            if w:
                b = najblizsza(w[0], w[1], k["woj"])
                if b:
                    terc = G[b[1]]["properties"]["terc"]
                    kand.append({"zr": "najblizsza", "terc": terc, "woj": WOJ.get(terc[:2]), "odl": round(b[0] * 85, 1)})
        odl = None
        if k.get("stadion") and k.get("miejsc"):
            a, b = k["stadion"], k["miejsc"]
            odl = round(((a[0] - b[0]) * 111) ** 2 + ((a[1] - b[1]) * 70) ** 2) ** 0.5
        out[klucz] = {"kand": kand, "odlStadionMiejsc": odl}
    gm = {f["properties"]["terc"]: f["properties"]["name"] for f in G}
    json.dump({"kluby": out, "gminy": gm, "powiaty": P}, open(wyj, "w"), ensure_ascii=False)
    from collections import Counter
    print("klubów", len(out), "bez kandydata:", sum(1 for v in out.values() if not v["kand"]),
          "stadion daleko od miejscowości (>20 km):", sum(1 for v in out.values() if (v["odlStadionMiejsc"] or 0) > 20))

if __name__ == "__main__":
    main(*sys.argv[1:5])
