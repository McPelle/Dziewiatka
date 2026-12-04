"""Młodzieżowe kadry z Wikidanych (publiczny SPARQL query.wikidata.org): zawodnicy z deklaracją P54 (członek drużyny)
w drużynie młodzieżowej kraju (QID artykułu en.wikipedii z parsed.json), urodzeni od 1.01.2004 (najstarszy rocznik U-21
w sezonie 2026/27). Do każdego: data ur. P569, pozycja P413, aktualny klub (P54 bez daty końca, drużyna z P17 i bez P1532
— czyli nie reprezentacja) z krajem klubu (ISO 3166-1 alfa-3 P298 → kod FIFA). Uczciwy User-Agent, pamięć podręczna,
odstęp między zapytaniami (wiki.py). Wynik: .dane/mlodziez_wd.json — wejście mlodziez.py (czyszczenie wieku kadr)."""
import json, os, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import B, wiki
wiki.ODSTEP = 1.5
P = json.load(open(f"{B}/parsed.json"))
MLODZ = ("U21", "U20", "U19", "U18", "U17", "U16", "U15")


def sparql(zap):
    d = wiki.pobierz("https://query.wikidata.org/sparql", dane=urllib.parse.urlencode({"query": zap, "format": "json"}))
    return d["results"]["bindings"] if d else []


v = lambda r, k: (r.get(k) or {}).get("value")
q_ = lambda u: u.rsplit("/", 1)[1] if u else None

druz = {}   # qid drużyny → (kod kraju, kategoria)
for kod, k in P.items():
    for kat, d in k["kat"].items():
        if kat in MLODZ and d.get("qid"):
            druz[d["qid"]] = (kod, kat)
qs = sorted(druz)
osoby = {}
for i in range(0, len(qs), 30):
    cz = qs[i:i + 30]
    zap = """SELECT ?team ?p ?pLabel ?im ?naz ?ur ?pozL ?od ?do WHERE { VALUES ?team { %s }
      ?p p:P54 ?st . ?st ps:P54 ?team . ?p wdt:P569 ?ur . FILTER(?ur >= "2004-01-01T00:00:00Z"^^xsd:dateTime)
      OPTIONAL { ?st pq:P580 ?od } OPTIONAL { ?st pq:P582 ?do }
      OPTIONAL { ?p wdt:P413 ?poz . ?poz rdfs:label ?pozL FILTER(lang(?pozL)="en") }
      OPTIONAL { ?p wdt:P735 ?imq . ?imq rdfs:label ?im FILTER(lang(?im)="en") }
      OPTIONAL { ?p wdt:P734 ?nq . ?nq rdfs:label ?naz FILTER(lang(?naz)="en") }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,de,fr,es,it,pt,nl,hr,sr,pl". } }""" % " ".join("wd:" + q for q in cz)
    for r in sparql(zap):
        kod, kat = druz[q_(v(r, "team"))]
        o = osoby.setdefault(q_(v(r, "p")), {"nazwa": v(r, "pLabel"), "dataUr": v(r, "ur")[:10], "druzyny": [], "poz": set()})
        if v(r, "im") and not o.get("imie"):
            o["imie"] = v(r, "im")
        if v(r, "naz") and not o.get("nazwisko"):
            o["nazwisko"] = v(r, "naz")
        if v(r, "pozL"):
            o["poz"].add(v(r, "pozL"))
        w = [kod, kat, (v(r, "od") or "")[:10], (v(r, "do") or "")[:10]]
        if w not in o["druzyny"]:
            o["druzyny"].append(w)
    print("drużyny", i + len(cz), "/", len(qs), "osób", len(osoby), flush=True)

# aktualne kluby: (1) P54 osób (drużyny z krajem P17, bez reprezentacji P1532), (2) nazwy i kody krajów klubów — osobno (szybkie zapytania)
ids = sorted(osoby)
kluby_q = set()
for i in range(0, len(ids), 40):
    cz = ids[i:i + 40]
    zap = """SELECT ?p ?k ?c ?od ?do WHERE { VALUES ?p { %s } ?p p:P54 ?st . ?st ps:P54 ?k . ?k wdt:P17 ?c .
      OPTIONAL { ?k wdt:P1532 ?rep } FILTER(!BOUND(?rep)) OPTIONAL { ?st pq:P580 ?od } OPTIONAL { ?st pq:P582 ?do } }""" % " ".join("wd:" + q for q in cz)
    for r in sparql(zap):
        o = osoby[q_(v(r, "p"))]
        w = [q_(v(r, "k")), q_(v(r, "c")), (v(r, "od") or "")[:10], (v(r, "do") or "")[:10]]
        if w not in o.setdefault("kluby", []):
            o["kluby"].append(w); kluby_q.add(w[0])
    print("kluby", i + len(cz), "/", len(ids), flush=True)
etyk = {}
kq = sorted(kluby_q)
for i in range(0, len(kq), 150):
    zap = """SELECT ?k ?kLabel ?iso WHERE { VALUES ?k { %s } OPTIONAL { ?k wdt:P17/wdt:P298 ?iso }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". } }""" % " ".join("wd:" + q for q in kq[i:i + 150])
    for r in sparql(zap):
        etyk[q_(v(r, "k"))] = (v(r, "kLabel"), v(r, "iso"))
for o in osoby.values():
    o["kluby"] = [[etyk.get(k[0], (k[0], None))[0], etyk.get(k[0], (None, ""))[1] or "", k[2], k[3]] for k in o.get("kluby", [])]
for o in osoby.values():
    o["poz"] = sorted(o["poz"])
json.dump(osoby, open(f"{B}/mlodziez_wd.json", "w"), ensure_ascii=False)
print("zapisano", len(osoby))
