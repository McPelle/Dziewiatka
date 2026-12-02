"""Geokodowanie miejscowości klubów (OpenStreetMap Nominatim, © autorzy OSM, ODbL) — ≤1 zapytanie/s, pamięć podręczna.
Przyjmujemy tylko wynik leżący w granicach właściwego województwa (pole address.state)."""
import json, math, urllib.parse
from wspolne import pobierz

TYPY = {"city": 0, "town": 0, "village": 1, "hamlet": 2, "suburb": 2, "quarter": 3, "neighbourhood": 4, "isolated_dwelling": 4, "locality": 5, "administrative": 3}


def km(a, b):
    d = math.pi / 180
    s = math.sin((b[0] - a[0]) * d / 2) ** 2 + math.cos(a[0] * d) * math.cos(b[0] * d) * math.sin((b[1] - a[1]) * d / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(s))


OVERPASS = ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
_indeks = {}


def kontur(woj: str):
    """Kontur województwa (lon,lat) z danych gry (src/data/granice.ts — PRG/GUGiK, uproszczony)."""
    import os, re
    from wspolne import GRA
    t = open(os.path.join(GRA, "src/data/granice.ts"), encoding="utf-8").read()
    m = re.search(rf'"{re.escape(woj)}":\s*"([^"]+)"', t)
    return [tuple(map(float, p.split(","))) for p in m.group(1).split()] if m else None


def w_konturze(lon, lat, poly, bufor=0.03):
    """Punkt w wielokącie (ray casting) albo bliżej granicy niż `bufor` stopnia (kontur jest uproszczony)."""
    ins = False
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]; x2, y2 = poly[(i + 1) % n]
        if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1 + 1e-12) + x1:
            ins = not ins
    if ins or not bufor:
        return ins
    return min(abs(lon - x) + abs(lat - y) for x, y in poly) < bufor


def indeks(woj: str, cache: str):
    """Wszystkie miejscowości województwa z OSM: zapytania Overpass po kafelkach bbox konturu (w pamięci podręcznej),
    przynależność do województwa — punkt w konturze. Gdy całe województwo jedną kwerendą „area” się nie uda (przeciążenie)."""
    if woj in _indeks:
        return _indeks[woj]
    poly = kontur(woj)
    ind = {}
    if poly:
        lo = [p[0] for p in poly]; la = [p[1] for p in poly]
        s, w, n, e = min(la), min(lo), max(la), max(lo)
        krok = 0.5
        y = s
        ok = True
        while y < n:
            x = w
            while x < e:
                q = (f'[out:json][timeout:90];node["place"~"^(city|town|village|hamlet|suburb|quarter|neighbourhood|isolated_dwelling)$"]'
                     f'({y:.3f},{x:.3f},{min(y + krok, n):.3f},{min(x + krok, e):.3f});out qt;')
                t = None
                for u in OVERPASS:
                    t = pobierz(u, cache, dane_post={"data": q}, proby=1, timeout=120)
                    if t and t.lstrip().startswith("{"):
                        break
                    t = None
                if t is None:
                    ok = False
                    if not ind:  # serwery Overpass przeciążone — nie czekamy na kolejne kafelki (Photon/Nominatim)
                        print("  ! Overpass niedostępny — miejscowości przez Photon/Nominatim", flush=True)
                        _indeks[woj] = {}
                        return {}
                else:
                    for el in json.loads(t).get("elements", []):
                        if not w_konturze(el["lon"], el["lat"], poly):
                            continue
                        tg = el.get("tags", {})
                        for nz in {tg.get("name"), tg.get("name:pl")} - {None}:
                            ind.setdefault(nz.lower(), []).append({"lat": round(el["lat"], 4), "lon": round(el["lon"], 4), "typ": tg.get("place"), "nazwa": nz})
                x += krok
            y += krok
        if not ok:
            print("  ! część kafelków Overpass niepobrana — brakujące miejscowości przez Nominatim", flush=True)
    _indeks[woj] = ind
    return ind


def szukaj(nazwa: str, woj: str, cache: str, blisko=None):
    """Miejscowość: najpierw indeks OSM województwa (Overpass), potem Nominatim."""
    ind = indeks(woj, cache)
    kand = ind.get(nazwa.lower())
    if not kand and ind:  # „Masłów” → „Masłów Pierwszy”, „Tumlin” → „Tumlin-Podgród” (części jednej miejscowości)
        pre = [c for k, v in ind.items() if k.startswith(nazwa.lower() + " ") or k.startswith(nazwa.lower() + "-") for c in v]
        if pre:
            kand = [dict(c, nazwa=nazwa) for c in pre]
    if kand:
        k2 = [dict(c, _r=TYPY.get(c["typ"], 5)) for c in kand]
        if blisko:
            k2.sort(key=lambda c: (km(blisko, [c["lat"], c["lon"]]) > 25, c["_r"], km(blisko, [c["lat"], c["lon"]])))
        else:
            k2.sort(key=lambda c: c["_r"])
        c = dict(k2[0]); c.pop("_r")
        c["niejednoznaczne"] = len({(k["lat"], k["lon"]) for k in k2 if k["_r"] <= 2}) > 1 and not blisko
        c["powiat"] = ""; c["gmina"] = ""
        return c
    return szukaj_photon(nazwa, woj, cache, blisko) or szukaj_nominatim(nazwa, woj, cache, blisko)


def szukaj_photon(nazwa: str, woj: str, cache: str, blisko=None):
    """Photon (komoot, dane OSM): miejscowości o danej nazwie, tylko w danym województwie."""
    poly = kontur(woj)
    par = {"q": nazwa, "limit": 15, "osm_tag": "place"}
    if poly:
        par["bbox"] = f"{min(p[0] for p in poly):.3f},{min(p[1] for p in poly):.3f},{max(p[0] for p in poly):.3f},{max(p[1] for p in poly):.3f}"
    t = pobierz("https://photon.komoot.io/api/?" + urllib.parse.urlencode(par), cache)
    if not t:
        return None
    try:
        fe = json.loads(t).get("features", [])
    except Exception:
        return None
    kand = []
    for f in fe:
        pr = f.get("properties", {})
        if pr.get("state", "").lower() != f"województwo {woj}":
            continue
        nz = pr.get("name", "")
        if nz.lower() != nazwa.lower() and not nz.lower().startswith(nazwa.lower() + " ") and not nz.lower().startswith(nazwa.lower() + "-"):
            continue
        typ = pr.get("osm_value")
        lon, lat = f["geometry"]["coordinates"]
        kand.append({"lat": round(lat, 4), "lon": round(lon, 4), "typ": typ, "nazwa": nazwa, "_r": TYPY.get(typ, 5) + (0 if nz.lower() == nazwa.lower() else 1),
                     "powiat": pr.get("county", ""), "gmina": ""})
    if not kand:
        return None
    if blisko:
        kand.sort(key=lambda c: (km(blisko, [c["lat"], c["lon"]]) > 25, c["_r"], km(blisko, [c["lat"], c["lon"]])))
    else:
        kand.sort(key=lambda c: c["_r"])
    c = dict(kand[0]); c.pop("_r")
    c["niejednoznaczne"] = len({(k["lat"], k["lon"]) for k in kand if k["_r"] <= 2}) > 1 and not blisko
    return c


def szukaj_nominatim(nazwa: str, woj: str, cache: str, blisko=None):
    """Zwraca {lat, lon, typ, gmina, nazwa} albo None. `blisko` = [lat, lon] — rozstrzyga wieś o tej samej nazwie."""
    q = urllib.parse.urlencode({"q": f"{nazwa}, województwo {woj}", "countrycodes": "pl", "format": "jsonv2",
                                "addressdetails": 1, "limit": 12, "accept-language": "pl"})
    t = pobierz("https://nominatim.openstreetmap.org/search?" + q, cache)
    if not t:
        return None
    try:
        wyn = json.loads(t)
    except Exception:
        return None
    kandydaci = []
    for r in wyn:
        a = r.get("address", {})
        if a.get("state", "").lower() != f"województwo {woj}":
            continue
        typ = r.get("addresstype") or r.get("type")
        if typ not in TYPY:
            continue
        nz = a.get(typ) or r.get("name", "")
        if nz.lower() != nazwa.lower() and r.get("name", "").lower() != nazwa.lower():
            continue
        p = [round(float(r["lat"]), 4), round(float(r["lon"]), 4)]
        kandydaci.append({"lat": p[0], "lon": p[1], "typ": typ, "nazwa": r.get("name", nazwa),
                          "gmina": a.get("municipality", ""), "powiat": a.get("county", ""), "_r": TYPY[typ]})
    if not kandydaci:
        return None
    if blisko:
        kandydaci.sort(key=lambda c: (km(blisko, [c["lat"], c["lon"]]) > 25, c["_r"], km(blisko, [c["lat"], c["lon"]])))
    else:
        kandydaci.sort(key=lambda c: c["_r"])
    c = dict(kandydaci[0]); c.pop("_r")
    c["niejednoznaczne"] = len({(k["lat"], k["lon"]) for k in kandydaci if k["_r"] <= 2}) > 1 and not blisko
    return c
