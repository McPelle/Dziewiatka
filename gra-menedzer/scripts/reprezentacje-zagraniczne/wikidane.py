"""Wikidane (publiczny SPARQL query.wikidata.org): zawodnicy i trenerzy (data ur., wzrost P2048, waga P2067, obywatelstwo),
federacje (założenie P571, siedziba P159, prezes P488, strona P856), stadiony reprezentacji (P115 → nazwa, pojemność P1083,
miejscowość P131, współrzędne P625). Wynik: .dane/wikidane.json."""
import json, os, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import B, wiki
wiki.ODSTEP = 1.5
P = json.load(open(f"{B}/parsed.json"))


def sparql(zap):
    d = wiki.pobierz("https://query.wikidata.org/sparql", dane=urllib.parse.urlencode({"query": zap, "format": "json"}))
    return d["results"]["bindings"]


def v(r, k):
    x = r.get(k)
    return x["value"] if x else None


def lit(t):
    return '"' + t.replace("\\", "\\\\").replace('"', '\\"') + '"@en'


def q_(u):
    return u.rsplit("/", 1)[1] if u else None


osoby, fed = set(), set()
for k in P.values():
    for d in k["kat"].values():
        for z in d["kadra"]:
            if z.get("art"):
                osoby.add(z["art"])
        for t in (d.get("trenerArt"),) + tuple(o.get("art") for o in d["sztab"]):
            if t:
                osoby.add(t)
        if d.get("federacjaArt"):
            fed.add(d["federacjaArt"])
wyn = {"osoby": {}, "federacje": {}, "druzyny": {}, "stadiony": {}}
osoby = sorted(osoby)
for i in range(0, len(osoby), 200):
    cz = osoby[i:i + 200]
    zap = """SELECT ?t ?it ?ur ?wz ?wzj ?wg ?wgj ?obyw WHERE { VALUES ?t { %s } ?a schema:about ?it; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t.
      OPTIONAL { ?it wdt:P569 ?ur } OPTIONAL { ?it p:P2048/psv:P2048 [ wikibase:quantityAmount ?wz; wikibase:quantityUnit ?wzj ] }
      OPTIONAL { ?it p:P2067/psv:P2067 [ wikibase:quantityAmount ?wg; wikibase:quantityUnit ?wgj ] }
      OPTIONAL { ?it wdt:P1532 ?sp . ?sp rdfs:label ?obyw FILTER(lang(?obyw)="pl") } }""" % " ".join(lit(t) for t in cz)
    for r in sparql(zap):
        o = wyn["osoby"].setdefault(v(r, "t"), {"qid": q_(v(r, "it"))})
        if v(r, "ur"):
            o["dataUr"] = v(r, "ur")[:10]
        wz, j = v(r, "wz"), v(r, "wzj") or ""
        if wz:
            x = float(wz); x = x * 100 if j.endswith("Q11573") else x  # metr → cm
            if 140 < x < 215:
                o["wzrost"] = round(x)
        wg, j = v(r, "wg"), v(r, "wgj") or ""
        if wg:
            x = float(wg); x = x * 0.4536 if j.endswith("Q100995") else x  # funt → kg
            if 45 < x < 125:
                o["waga"] = round(x)
        if v(r, "obyw"):
            o["kraj"] = v(r, "obyw")
    print("osoby", i + len(cz), "/", len(osoby), flush=True)

fed = sorted(fed)
zap = """SELECT ?t ?it ?zal ?siedziba ?prezes ?www ?lpl WHERE { VALUES ?t { %s } ?a schema:about ?it; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t.
  OPTIONAL { ?it wdt:P571 ?zal } OPTIONAL { ?it wdt:P159 ?s . ?s rdfs:label ?siedziba FILTER(lang(?siedziba)="en") }
  OPTIONAL { ?it p:P488 ?ps . ?ps ps:P488 ?pr . FILTER NOT EXISTS { ?ps pq:P582 ?koniec } ?pr rdfs:label ?prezes FILTER(lang(?prezes)="en") } OPTIONAL { ?it wdt:P856 ?www }
  OPTIONAL { ?it rdfs:label ?lpl FILTER(lang(?lpl)="pl") } }""" % " ".join(lit(t) for t in fed)
for r in sparql(zap):
    f = wyn["federacje"].setdefault(v(r, "t"), {"qid": q_(v(r, "it"))})
    for k_ in ("siedziba", "www", "lpl"):
        if v(r, k_):
            f[k_] = v(r, k_)
    if v(r, "zal"):
        f["zalozona"] = v(r, "zal")[:4]
    if v(r, "prezes"):
        f.setdefault("prezesi", [])
        if v(r, "prezes") not in f["prezesi"]:
            f["prezesi"].append(v(r, "prezes"))
print("federacje", len(wyn["federacje"]), "/", len(fed))

druzyny = sorted({d["qid"] for k in P.values() for d in k["kat"].values() if d.get("qid")})
for i in range(0, len(druzyny), 150):
    cz = druzyny[i:i + 150]
    zap = """SELECT ?d ?st ?nazwa ?npl ?poj ?miasto ?coord WHERE { VALUES ?d { %s } ?d wdt:P115 ?st .
      OPTIONAL { ?st rdfs:label ?nazwa FILTER(lang(?nazwa)="en") } OPTIONAL { ?st rdfs:label ?npl FILTER(lang(?npl)="pl") }
      OPTIONAL { ?st wdt:P1083 ?poj } OPTIONAL { ?st wdt:P131 ?m . ?m rdfs:label ?miasto FILTER(lang(?miasto)="en") } OPTIONAL { ?st wdt:P625 ?coord } }""" % " ".join("wd:" + q for q in cz)
    for r in sparql(zap):
        st = q_(v(r, "st"))
        wyn["druzyny"].setdefault(q_(v(r, "d")), [])
        if st not in wyn["druzyny"][q_(v(r, "d"))]:
            wyn["druzyny"][q_(v(r, "d"))].append(st)
        s = wyn["stadiony"].setdefault(st, {})
        for k_ in ("nazwa", "npl", "miasto"):
            if v(r, k_):
                s[k_] = v(r, k_)
        if v(r, "poj"):
            s["pojemnosc"] = max(s.get("pojemnosc", 0), int(float(v(r, "poj"))))
        if v(r, "coord"):
            lon, lat = v(r, "coord").replace("Point(", "").rstrip(")").split()
            s["lat"], s["lon"] = round(float(lat), 6), round(float(lon), 6)
print("drużyny ze stadionem", len(wyn["druzyny"]), "stadiony", len(wyn["stadiony"]))

# stadiony podane w infoboksach (artykuł stadionu) — także gdy brak P115
art_st = sorted({d["stadionArt"] for k in P.values() for d in k["kat"].values() if d.get("stadionArt") and not d["stadionArt"].startswith("#")})
for i in range(0, len(art_st), 150):
    cz = art_st[i:i + 150]
    zap = """SELECT ?t ?st ?nazwa ?npl ?poj ?miasto ?coord WHERE { VALUES ?t { %s } ?a schema:about ?st; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t.
      OPTIONAL { ?st rdfs:label ?nazwa FILTER(lang(?nazwa)="en") } OPTIONAL { ?st rdfs:label ?npl FILTER(lang(?npl)="pl") }
      OPTIONAL { ?st wdt:P1083 ?poj } OPTIONAL { ?st wdt:P131 ?m . ?m rdfs:label ?miasto FILTER(lang(?miasto)="en") } OPTIONAL { ?st wdt:P625 ?coord } }""" % " ".join(lit(t) for t in cz)
    for r in sparql(zap):
        st = q_(v(r, "st"))
        wyn.setdefault("stadionyArt", {})[v(r, "t")] = st
        s = wyn["stadiony"].setdefault(st, {})
        for k_ in ("nazwa", "npl", "miasto"):
            if v(r, k_):
                s[k_] = v(r, k_)
        if v(r, "poj"):
            s["pojemnosc"] = max(s.get("pojemnosc", 0), int(float(v(r, "poj"))))
        if v(r, "coord"):
            lon, lat = v(r, "coord").replace("Point(", "").rstrip(")").split()
            s["lat"], s["lon"] = round(float(lat), 6), round(float(lon), 6)
json.dump(wyn, open(f"{B}/wikidane.json", "w"), ensure_ascii=False)
print("osoby z danymi", len(wyn["osoby"]), "wzrost", sum(1 for o in wyn["osoby"].values() if "wzrost" in o), "stadiony", len(wyn["stadiony"]))
