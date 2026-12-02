"""Geokodowanie miejscowości klubów (OpenStreetMap Nominatim, © autorzy OSM, ODbL) — ≤1 zapytanie/s, pamięć podręczna.
Przyjmujemy tylko wynik leżący w granicach właściwego województwa (pole address.state)."""
import json, math, urllib.parse
from wspolne import pobierz

TYPY = {"city": 0, "town": 0, "village": 1, "hamlet": 2, "suburb": 2, "quarter": 3, "neighbourhood": 4, "isolated_dwelling": 4, "locality": 5, "administrative": 3}


def km(a, b):
    d = math.pi / 180
    s = math.sin((b[0] - a[0]) * d / 2) ** 2 + math.cos(a[0] * d) * math.cos(b[0] * d) * math.sin((b[1] - a[1]) * d / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(s))


def szukaj(nazwa: str, woj: str, cache: str, blisko=None):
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
