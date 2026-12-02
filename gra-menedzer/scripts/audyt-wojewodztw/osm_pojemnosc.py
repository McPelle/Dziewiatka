"""Pojemność obiektów z OpenStreetMap (tag capacity; dane otwarte ODbL, © autorzy OpenStreetMap).

python3 -I scripts/audyt-wojewodztw/osm_pojemnosc.py <macierz.json> <katalog_roboczy>

Dla województw z klubami bez pojemności: jedno zapytanie Overpass (bbox klubów województwa) o obiekty
leisure=stadium|pitch|sports_centre z tagiem capacity. Klub dostaje pojemność, gdy jego boisko z bazy
scripts/stadiony/dane/obiekty.json (OSM) leży ≤ 120 m od środka obiektu z capacity, a obiekt jest jednoznaczny
(jeden kandydat, albo stadion zawierający boisko). Wynik dopisywany do propozycje.json (pole pojemnosc, źródło: URL OSM).
"""
import json, math, os, sys, time, urllib.parse, urllib.request

GRA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OVERPASS = "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
UA = "DziewiatkaAudytWojewodztw/1.0 (gra hobbystyczna; zapytania z opoznieniem)"


def odl(a, b):
    dy = (a[0] - b[0]) * 111320
    dx = (a[1] - b[1]) * 111320 * math.cos(math.radians(a[0]))
    return math.hypot(dx, dy)


def zapytaj(bbox, cache):
    plik = os.path.join(cache, "osm_" + "_".join(f"{x:.2f}" for x in bbox) + ".json")
    if os.path.exists(plik):
        return json.load(open(plik))
    q = f'[out:json][timeout:240];nwr["leisure"~"^(stadium|pitch|sports_centre)$"]["capacity"]({bbox[0]},{bbox[1]},{bbox[2]},{bbox[3]});out center tags;'
    for proba in range(3):
        try:
            req = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({"data": q}).encode(), headers={"User-Agent": UA})
            d = json.loads(urllib.request.urlopen(req, timeout=300).read())
            json.dump(d, open(plik, "w"))
            return d
        except Exception as e:
            print("  ! overpass", e, flush=True)
            time.sleep(20 * (proba + 1))
    return None


def main():
    m = json.load(open(sys.argv[1], encoding="utf-8"))
    wyj = sys.argv[2]
    os.makedirs(os.path.join(wyj, "cache"), exist_ok=True)
    ob = json.load(open(os.path.join(GRA, "scripts/stadiony/dane/obiekty.json"), encoding="utf-8"))
    plik_prop = os.path.join(wyj, "propozycje.json")
    prop = json.load(open(plik_prop, encoding="utf-8")) if os.path.exists(plik_prop) else {}
    po_woj = {}
    for k in m["klubyBraki"]:
        if "pojemnosc" in k["braki"] and k["woj"] != "świętokrzyskie":
            o = ob.get(k["nazwa"])
            if o and "lat" in o:
                po_woj.setdefault(k["woj"], []).append((k, (o["lat"], o["lon"])))
    for woj, lst in po_woj.items():
        la = [p[0] for _, p in lst]; lo = [p[1] for _, p in lst]
        bbox = (min(la) - 0.02, min(lo) - 0.02, max(la) + 0.02, max(lo) + 0.02)
        d = zapytaj(bbox, os.path.join(wyj, "cache"))
        if not d:
            print(woj, "brak odpowiedzi Overpass"); continue
        el = []
        for e in d["elements"]:
            c = e.get("center") or ({"lat": e["lat"], "lon": e["lon"]} if "lat" in e else None)
            cap = "".join(ch for ch in e["tags"].get("capacity", "") if ch.isdigit())
            if c and cap and 30 <= int(cap) <= 60000:
                el.append((e, (c["lat"], c["lon"]), int(cap)))
        n = 0
        for k, p in lst:
            kand = [(odl(p, c), e, cap) for e, c, cap in el if odl(p, c) <= 120]
            caps = {cap for _, _, cap in kand}
            if len(caps) != 1:
                continue
            _, e, cap = min(kand, key=lambda x: x[0])
            url = f"https://www.openstreetmap.org/{e['type']}/{e['id']}"
            pr = prop.setdefault(k["nazwa"], {"woj": woj})
            if "pojemnosc" not in pr:
                pr["pojemnosc"] = {"v": cap, "zr": url, "osmNazwa": e["tags"].get("name", "")}
                n += 1
        print(f"{woj}: {len(lst)} klubów bez pojemności z położeniem, {len(el)} obiektów OSM z capacity → {n} dopasowań", flush=True)
        json.dump(prop, open(plik_prop, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        time.sleep(5)


if __name__ == "__main__":
    main()
