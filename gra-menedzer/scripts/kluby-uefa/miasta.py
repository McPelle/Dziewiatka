"""Porządki po włączeniu (wlacz.py) w src/data/kluby-europejskie/uzupelnienia.ts:
  • nazwa stadionu z infoboksu z dopiskiem „, Miasto, Kraj” („Kaplakriki, Hafnarfjörður, Iceland”) → sama nazwa obiektu,
    a miasto z dopisku trafia do `miasto`, gdy go brak;
  • brak miasta → siedziba klubu (Wikidane P159) albo jednostka administracyjna stadionu (P115 → P131), etykieta polska,
    a bez niej angielska (publiczny SPARQL query.wikidata.org, uczciwy UA, pamięć podręczna — wiki.py).
Użycie: [GRA=…] python3 -I miasta.py [--sucho]"""
import json, os, re, sys, urllib.parse
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "kluby-europejskie"))
os.environ.setdefault("KE_DANE", os.path.join(TU, ".dane"))
import wiki  # noqa: E402

GRA = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
D = os.path.join(GRA, "src/data/kluby-europejskie")
SUCHO = "--sucho" in sys.argv
js = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
KRAJE_EN = {"Iceland", "Latvia", "Montenegro", "Georgia", "Lithuania", "Sweden", "Andorra", "Portugal", "Estonia", "Kosovo", "Wales", "Serbia", "Hungary"}
MIASTA_PL = {"Tbilisi": "Tbilisi", "Stockholm": "Sztokholm", "Vilnius": "Wilno", "Riga": "Ryga", "Belgrade": "Belgrad", "Lisbon": "Lizbona"}

szcz = {m.group(1): json.loads(m.group(2)) for m in re.finditer(r'^  "([^"]+)": (\{.*\}),?$', open(f"{D}/szczegoly.ts", encoding="utf-8").read(), re.M)}
p = f"{D}/uzupelnienia.ts"; wiersze = open(p, encoding="utf-8").read().split("\n")
rek = {}
for i, l in enumerate(wiersze):
    if l.startswith('  {"id"'):
        rek[i] = json.loads(l.strip().rstrip(","))
zm = {"stadion_nazwa": 0, "miasto_z_nazwy": 0, "miasto_wikidane": 0}
for r in rek.values():
    st = r.get("stadion") or ""
    cz = [x.strip() for x in st.split(",")]
    if len(cz) >= 2 and cz[0] and (len(cz) == 2 and (not cz[1] or cz[1] in KRAJE_EN or len(cz[1].split()) == 1) or cz[-1] in KRAJE_EN):
        r["stadion"] = cz[0]; zm["stadion_nazwa"] += 1
        m = [x for x in cz[1:] if x and x not in KRAJE_EN]
        if m and not r.get("miasto"):
            r["miasto"] = MIASTA_PL.get(m[0], m[0]); zm["miasto_z_nazwy"] += 1
bez = {}
for r in rek.values():
    if not r.get("miasto"):
        q = ((szcz.get(r["id"]) or {}).get("zrodla") or {}).get("wikidane", "").rsplit("/", 1)[-1]
        if re.match(r"^Q\d+$", q):
            bez[q] = r
if bez:
    z = """SELECT ?k ?l1 ?l2 WHERE { VALUES ?k { %s }
      OPTIONAL { ?k wdt:P159 ?m1 . ?m1 rdfs:label ?l1 FILTER(lang(?l1) IN ("pl", "en")) }
      OPTIONAL { ?k wdt:P115 ?s . ?s wdt:P131 ?m2 . ?m2 rdfs:label ?l2 FILTER(lang(?l2) IN ("pl", "en")) } }""" % " ".join("wd:" + q for q in bez)
    d = wiki.pobierz("https://query.wikidata.org/sparql", dane=urllib.parse.urlencode({"query": z, "format": "json"}))
    naj = {}
    for x in d["results"]["bindings"]:
        q = x["k"]["value"].rsplit("/", 1)[1]
        for r_, k_ in ((1, "l1"), (2, "l2")):
            if k_ in x:
                ranga = (r_, 0 if x[k_]["xml:lang"] == "pl" else 1)
                if q not in naj or ranga < naj[q][0]:
                    naj[q] = (ranga, x[k_]["value"])
    for q, (_, l) in naj.items():
        r = bez[q]; r["miasto"] = re.sub(r"\s*\(.*\)$", "", l); zm["miasto_wikidane"] += 1
        zr = f"https://www.wikidata.org/wiki/{q} (siedziba / stadion → miasto)"
        if zr not in r.setdefault("zrodla", []):
            r["zrodla"].append(zr)
for i, r in rek.items():
    wiersze[i] = "  " + js(r) + ("," if wiersze[i].rstrip().endswith(",") else "")
if not SUCHO:
    open(p + ".tmp", "w", encoding="utf-8").write("\n".join(wiersze)); os.replace(p + ".tmp", p)
print("porządki:", zm, "bez miasta po:", sum(1 for r in rek.values() if not r.get("miasto")), "(sucho)" if SUCHO else "")
