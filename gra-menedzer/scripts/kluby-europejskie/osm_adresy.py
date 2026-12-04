"""OpenStreetMap (API OSM i Nominatim przez moduł scripts/stadiony/siec.py — lustra, odstępy, ogólny User-Agent; bez zmian w module):
1) adres stadionu z tagów addr:* obiektu stadionu (leisure=stadium / building=stadium|grandstand / sports_centre / nazwa
   „Stadion/Arena”) w promieniu 450 m od położenia z Wikidanych (API OSM /map) — „ulica nr, kod miasto”;
2) położenie stadionów bez współrzędnych w Wikidanych/Wikipedii — Nominatim (polityka OSMF: ≤1/s, ogólny User-Agent):
   „stadion, miasto” w kraju klubu; tylko obiekt sportowy i wynik jednoznaczny (skupisko < 1 km).
Wejście: osm_wej.json, osm_braki.json (buduj.py). Wyjście: osm_adresy.json {adresy: {id: tekst}, wsp: {id: [lat, lon]}}.
Dane © autorzy OpenStreetMap (ODbL)."""
import json, math, os, re, sys, urllib.parse
B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
G = os.environ.get("GRA") or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.join(G, "scripts", "stadiony"))
import siec  # noqa: E402

ISO2 = {"ALB": "AL", "AND": "AD", "ARM": "AM", "AUT": "AT", "AZE": "AZ", "BLR": "BY", "BEL": "BE", "BIH": "BA", "BUL": "BG", "CRO": "HR", "CYP": "CY",
        "CZE": "CZ", "DEN": "DK", "ENG": "GB", "EST": "EE", "FRO": "FO", "FIN": "FI", "FRA": "FR", "GEO": "GE", "GER": "DE", "GIB": "GI", "GRE": "GR",
        "HUN": "HU", "ISL": "IS", "IRL": "IE", "ISR": "IL", "ITA": "IT", "KAZ": "KZ", "KOS": "XK", "LVA": "LV", "LIE": "LI", "LTU": "LT", "LUX": "LU",
        "MLT": "MT", "MDA": "MD", "MNE": "ME", "NED": "NL", "MKD": "MK", "NIR": "GB", "NOR": "NO", "POR": "PT", "ROU": "RO", "SMR": "SM", "SCO": "GB",
        "SRB": "RS", "SVK": "SK", "SVN": "SI", "ESP": "ES", "SWE": "SE", "SUI": "CH", "TUR": "TR", "UKR": "UA", "WAL": "GB"}


# Nazwy obiektów, pod którymi stadion jest w OSM, gdy nazwa z artykułu go nie znajduje (sprawdzone ręcznie w Nominatim:
# „Stadiumi i Qytetit "18 Qershori"”, Klinë; „Цэнтральны спартыўны комплекс”, Witebsk).
ZAPYTANIA_OSM = {"KOS-kf-dukagjini": "Klinë stadium", "BLR-ml-witebsk": "Vitebsk central sports complex"}


def adres(t):
    ul = t.get("addr:street") or t.get("addr:place")
    if not ul:
        return None
    nr = t.get("addr:housenumber")
    m = " ".join(x for x in (t.get("addr:postcode"), t.get("addr:city")) if x)
    return ", ".join(x for x in ((ul + (" " + nr if nr else "")), m) if x)


def odl(a, b):
    return math.hypot((a[0] - b[0]) * 111000, (a[1] - b[1]) * 111000 * math.cos(math.radians(a[0])))


if __name__ == "__main__":
    wej = json.load(open(f"{B}/osm_wej.json"))
    braki = json.load(open(f"{B}/osm_braki.json")) if os.path.exists(f"{B}/osm_braki.json") else []
    p = f"{B}/osm_adresy.json"
    wyn = json.load(open(p)) if os.path.exists(p) else {"adresy": {}, "wsp": {}, "sprawdzone": []}
    for k in wej:
        if k["id"] in wyn["sprawdzone"]:
            continue
        la, lo = k["lat"], k["lon"]
        m, kod = siec.mapa_api(la, lo, 300)  # API OSM /map (Overpass z tej sieci niedostępny)
        if not m:
            print("brak danych OSM", k["id"], kod, flush=True); wyn["sprawdzone"].append(k["id"]); continue
        nodes, ways, rels = m
        kand = []
        def dodaj(t, c):
            a = adres(t)
            if not a:
                return
            pr = 0 if t.get("leisure") == "stadium" else 1 if t.get("building") in ("stadium", "grandstand") else 2 if t.get("leisure") == "sports_centre" else 3 if re.search(r"[Ss]tadi|[Aa]rena", t.get("name", "")) else None
            if pr is not None:
                kand.append((pr, odl((la, lo), c) if c else 999, a))
        for la2, lo2, t in nodes.values():
            if t:
                dodaj(t, (la2, lo2))
        for refs, t in ways.values():
            pk = [nodes[r][:2] for r in refs if r in nodes]
            dodaj(t, (sum(x[0] for x in pk) / len(pk), sum(x[1] for x in pk) / len(pk)) if pk else None)
        for _, t in rels:
            dodaj(t, None)
        kand = [x for x in kand if x[1] < 450]
        if kand:
            wyn["adresy"][k["id"]] = sorted(kand)[0][2]
        wyn["sprawdzone"].append(k["id"])
        if len(wyn["sprawdzone"]) % 10 == 0:
            json.dump(wyn, open(p, "w"), ensure_ascii=False, indent=1)
            print("adresy", len(wyn["adresy"]), "/", len(wyn["sprawdzone"]), flush=True)
    for k in braki:
        if k["id"] in wyn["wsp"] or not k.get("stadion") or k["kraj3"] not in ISO2:
            continue
        # warianty zapytania: pełna nazwa (+ miasto), nazwa bez dopisków („, miasto”, nawiasy, cudzysłowy); pierwszy jednoznaczny wynik
        baza = re.sub(r"\s*\(.*?\)|[\"„”]", "", k["stadion"]).strip(" ,")
        warianty = [ZAPYTANIA_OSM[k["id"]]] if k["id"] in ZAPYTANIA_OSM else []
        for q in (", ".join(x for x in (k["stadion"], k.get("miasto")) if x), baza, baza.split(",")[0].strip()):
            if q and q not in warianty:
                warianty.append(q)
        st, r = [], []
        for q in warianty:
            url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({"q": q, "format": "json", "limit": 5, "countrycodes": ISO2[k["kraj3"]].lower(), "addressdetails": 1})
            raw, kod = siec.get(url, delay=1.5)
            try:
                r = json.loads(raw) if raw else []
            except ValueError:
                r = []
            st = [x for x in r if x.get("type") in ("stadium", "pitch", "sports_centre") or x.get("class") == "leisure"]
            if st:
                break
        if st and all(odl((float(st[0]["lat"]), float(st[0]["lon"])), (float(x["lat"]), float(x["lon"]))) < 1000 for x in st):
            wyn["wsp"][k["id"]] = [round(float(st[0]["lat"]), 5), round(float(st[0]["lon"]), 5)]
            ad = st[0].get("address", {})
            a = adres({"addr:street": ad.get("road"), "addr:housenumber": ad.get("house_number"), "addr:postcode": ad.get("postcode"), "addr:city": ad.get("city") or ad.get("town") or ad.get("village")})
            if a and k["id"] not in wyn["adresy"]:
                wyn["adresy"][k["id"]] = a
        print("położenie", k["id"], q, "→", wyn["wsp"].get(k["id"]), f"({len(st)} obiektów sportowych z {len(r)})", flush=True)
    # stadion bez addr:* w okolicy → odwrotne geokodowanie Nominatim punktu stadionu (ulica, kod, miejscowość z danych OSM;
    # tylko gdy trafiony obiekt to sam stadion/boisko/ośrodek sportowy — nie najbliższy przypadkowy budynek)
    wyn.setdefault("odwrotne", [])
    for k in wej:
        if k["id"] in wyn["adresy"] or k["id"] in wyn["odwrotne"]:
            continue
        la, lo = wyn["wsp"].get(k["id"], (k["lat"], k["lon"]))
        url = "https://nominatim.openstreetmap.org/reverse?" + urllib.parse.urlencode({"lat": la, "lon": lo, "format": "json", "zoom": 17, "addressdetails": 1})
        raw, kod = siec.get(url, delay=1.5)
        try:
            r = json.loads(raw) if raw else {}
        except ValueError:
            r = {}
        wyn["odwrotne"].append(k["id"])
        if r.get("class") == "leisure" or (r.get("class") == "building" and r.get("type") in ("stadium", "grandstand")):
            ad = r.get("address", {})
            a = adres({"addr:street": ad.get("road") or ad.get("pedestrian"), "addr:housenumber": ad.get("house_number"), "addr:postcode": ad.get("postcode"),
                       "addr:city": ad.get("city") or ad.get("town") or ad.get("village") or ad.get("municipality")})
            if a:
                wyn["adresy"][k["id"]] = a
        print("odwrotne", k["id"], r.get("class"), r.get("type"), "→", wyn["adresy"].get(k["id"]), flush=True)
    json.dump(wyn, open(p, "w"), ensure_ascii=False, indent=1)
    print("KONIEC adresy", len(wyn["adresy"]), "położenie", len(wyn["wsp"]))
