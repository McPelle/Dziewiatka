"""Wikidane przez publiczny SPARQL (query.wikidata.org): QID-y z tytułów en.wikipedii, dopasowanie po dacie urodzenia (UEFA),
dane osób (data ur., wzrost, waga, obywatelstwo, kariera P54), klubów (założenie, stadion, trener, barwy) i stadionów."""
import json, os, re, sys, unicodedata, urllib.parse
from collections import defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki
B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
wiki.ODSTEP = 1.5


def sparql(zap):
    d = wiki.pobierz("https://query.wikidata.org/sparql", dane=urllib.parse.urlencode({"query": zap, "format": "json"}))
    return d["results"]["bindings"]


def v(r, k):
    x = r.get(k)
    return x["value"] if x else None


def q_(u):
    return u.rsplit("/", 1)[1] if u else None


def lit(t):
    return '"' + t.replace("\\", "\\\\").replace('"', '\\"') + '"@en'


def n(s):
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower())


L = json.load(open(f"{B}/kluby_wiki.json"))
Z = json.load(open(f"{B}/uefa_zawodnicy.json"))
pk = defaultdict(list)
for z in Z:
    pk[z.get("clubId")].append(z)

# 1) scalenie kadry wiki + UEFA
for k in L:
    u = pk.get(k.get("uefaId"), [])
    po_n = {n(z["internationalName"]): z for z in u}
    po_naz = defaultdict(list)
    for z in u:
        po_naz[n(z["translations"].get("lastName", {}).get("EN") or "")].append(z)
    uzyte = set()
    for g in k["kadra"]:
        z = po_n.get(n(g["nazwa"]))
        if not z and g["nazwa"]:
            ost = n(g["nazwa"].split()[-1])
            for c in po_naz.get(ost, []):
                if c.get("clubJerseyNumber") == g.get("nr") or len(po_naz[ost]) == 1:
                    z = c; break
        if z and z["id"] not in uzyte:
            g["uefa"] = z["id"]; uzyte.add(z["id"])
    k["uefaTylko"] = [z["id"] for z in u if z["id"] not in uzyte]

# 2) tytuły → QID (schema:about)
tyt = set()
for k in L:
    for g in k["kadra"] + k.get("wypozyczeni", []):
        if g.get("art"): tyt.add(g["art"])
    for x in k["sztab"]:
        if x.get("art"): tyt.add(x["art"])
    for x in k["ib_link"].values():
        if x: tyt.add(x)
tyt = sorted(t[0].upper() + t[1:] for t in tyt if t)
TQ = {}
for i in range(0, len(tyt), 150):
    cz = tyt[i:i + 150]
    rs = sparql("SELECT ?t ?item WHERE { VALUES ?t { %s } ?a schema:name ?t ; schema:isPartOf <https://en.wikipedia.org/> ; schema:about ?item }" % " ".join(lit(t) for t in cz))
    for r in rs:
        TQ[v(r, "t")] = q_(v(r, "item"))
    print("tytuły", i, len(TQ), flush=True)
json.dump(TQ, open(f"{B}/tytuly_qid.json", "w"), ensure_ascii=False)

# 3) piłkarze bez linku — po dacie urodzenia z UEFA
uz = {z["id"]: z for z in Z}
szukane = {}
for k in L:
    for g in k["kadra"]:
        if (not g.get("art") or (g["art"][0].upper() + g["art"][1:]) not in TQ) and g.get("uefa"):
            szukane[g["uefa"]] = uz[g["uefa"]]
    for i in k["uefaTylko"]:
        szukane[i] = uz[i]
po_dacie = defaultdict(list)
for i, z in szukane.items():
    if z.get("birthDate"):
        po_dacie[z["birthDate"]].append(z)
daty = sorted(po_dacie)
traf = defaultdict(set)
for i in range(0, len(daty), 40):
    cz = daty[i:i + 40]
    rs = sparql("""SELECT ?p ?dob ?lab WHERE { VALUES ?dob { %s } ?p wdt:P569 ?dob ; wdt:P106 wd:Q937857 .
      { ?p rdfs:label ?lab } UNION { ?p skos:altLabel ?lab } }""" % " ".join('"%sT00:00:00Z"^^xsd:dateTime' % d for d in cz))
    kand = defaultdict(set)
    for r in rs:
        kand[(v(r, "dob")[:10], q_(v(r, "p")))].add(n(v(r, "lab")))
    for (dob, qid), nazwy in kand.items():
        for z in po_dacie.get(dob, []):
            tn = z["translations"]
            ln = n(tn.get("lastName", {}).get("EN") or "")
            wz = {n(z["internationalName"]), n((tn.get("firstName", {}).get("EN") or "") + (tn.get("lastName", {}).get("EN") or "")), n(z.get("clubShirtName"))}
            if wz & nazwy or (ln and len(ln) > 3 and any(ln in x for x in nazwy)):
                traf[z["id"]].add(qid)
    print("daty", i, len(traf), flush=True)
UQ = {k: sorted(s)[0] for k, s in traf.items() if len(s) == 1}
json.dump(UQ, open(f"{B}/uefa_qid.json", "w"))
print("dopasowano po dacie", len(UQ), "z", len(szukane), flush=True)

# 4) osoby: dane podstawowe
osoby = sorted(set(TQ.values()) | set(UQ.values()))
OS = {}
for i in range(0, len(osoby), 120):
    cz = osoby[i:i + 120]
    rs = sparql("""SELECT ?p ?dob ?h ?w ?cit ?citL ?pl ?en ?typ WHERE { VALUES ?p { %s }
      OPTIONAL { ?p wdt:P31 ?typ }
      OPTIONAL { ?p wdt:P569 ?dob } OPTIONAL { ?p p:P2048/psn:P2048/wikibase:quantityAmount ?h }
      OPTIONAL { ?p p:P2067/psn:P2067/wikibase:quantityAmount ?w }
      OPTIONAL { ?p wdt:P27 ?cit . OPTIONAL { ?cit rdfs:label ?citL FILTER(lang(?citL)="pl") } }
      OPTIONAL { ?p rdfs:label ?pl FILTER(lang(?pl)="pl") } OPTIONAL { ?p rdfs:label ?en FILTER(lang(?en)="en") } }""" % " ".join("wd:" + q for q in cz))
    for r in rs:
        o = OS.setdefault(q_(v(r, "p")), {"obyw": []})
        for a, b in (("dob", "dob"), ("h", "wzrost"), ("w", "waga"), ("pl", "pl"), ("en", "en")):
            if v(r, a) and not o.get(b): o[b] = v(r, a)
        if v(r, "typ"): o["czlowiek"] = o.get("czlowiek") or q_(v(r, "typ")) == "Q5"
        c = v(r, "citL") or q_(v(r, "cit"))
        if c and c not in o["obyw"]: o["obyw"].append(c)
    print("osoby", i, len(OS), flush=True)
# 5) kariera (P54)
for i in range(0, len(osoby), 80):
    cz = osoby[i:i + 80]
    rs = sparql("""SELECT ?p ?team ?teamL ?od ?do ?m ?g ?st WHERE { VALUES ?p { %s } ?p p:P54 ?st . ?st ps:P54 ?team .
      OPTIONAL { ?st pq:P580 ?od } OPTIONAL { ?st pq:P582 ?do } OPTIONAL { ?st pq:P1350 ?m } OPTIONAL { ?st pq:P1351 ?g }
      OPTIONAL { ?team rdfs:label ?teamL FILTER(lang(?teamL)="pl") } }""" % " ".join("wd:" + q for q in cz))
    for r in rs:
        o = OS.setdefault(q_(v(r, "p")), {"obyw": []})
        kar = o.setdefault("kariera", {})
        e = kar.setdefault(v(r, "st"), {"q": q_(v(r, "team")), "pl": v(r, "teamL")})
        for a in ("od", "do", "m", "g"):
            if v(r, a) and a not in e: e[a] = v(r, a)
    print("kariery", i, flush=True)
# etykiety EN drużyn bez polskiej
druz = sorted({e["q"] for o in OS.values() for e in o.get("kariera", {}).values() if not e.get("pl")})
DE = {}
for i in range(0, len(druz), 300):
    rs = sparql('SELECT ?t ?l ?c WHERE { VALUES ?t { %s } OPTIONAL { ?t rdfs:label ?l FILTER(lang(?l)="en") } OPTIONAL { ?t wdt:P17 ?c } }' % " ".join("wd:" + q for q in druz[i:i + 300]))
    for r in rs:
        DE.setdefault(q_(v(r, "t")), v(r, "l"))
    print("drużyny", i, flush=True)

# 6) kluby i stadiony
kl = sorted({k["qid"] for k in L})
KL = {}
for i in range(0, len(kl), 60):
    rs = sparql("""SELECT ?k ?inc ?st ?stL ?stEn ?cap ?coord ?city ?cityL ?coach ?nick ?hex ?plw ?pl ?opened WHERE { VALUES ?k { %s }
      OPTIONAL { ?k wdt:P571 ?inc } OPTIONAL { ?k rdfs:label ?pl FILTER(lang(?pl)="pl") }
      OPTIONAL { ?k wdt:P115 ?st . OPTIONAL { ?st rdfs:label ?stL FILTER(lang(?stL)="pl") } OPTIONAL { ?st rdfs:label ?stEn FILTER(lang(?stEn)="en") }
        OPTIONAL { ?st wdt:P1083 ?cap } OPTIONAL { ?st wdt:P625 ?coord } OPTIONAL { ?st wdt:P1619 ?opened }
        OPTIONAL { ?st wdt:P131 ?city . OPTIONAL { ?city rdfs:label ?cityL FILTER(lang(?cityL)="pl") } } }
      OPTIONAL { ?k wdt:P286 ?coach } OPTIONAL { ?k wdt:P1449 ?nick }
      OPTIONAL { ?k wdt:P6364 ?col . ?col wdt:P465 ?hex }
      OPTIONAL { ?plw schema:about ?k ; schema:isPartOf <https://pl.wikipedia.org/> } }""" % " ".join("wd:" + q for q in kl[i:i + 60]))
    for r in rs:
        o = KL.setdefault(q_(v(r, "k")), {"stadiony": {}, "barwy": [], "przydomki": [], "trenerzy": []})
        for a in ("inc", "pl", "plw"):
            if v(r, a) and a not in o: o[a] = v(r, a)
        if v(r, "st"):
            s = o["stadiony"].setdefault(q_(v(r, "st")), {})
            for a in ("stL", "stEn", "cap", "coord", "cityL", "opened"):
                if v(r, a) and a not in s: s[a] = v(r, a)
            if v(r, "cap"): s.setdefault("caps", set()).add(float(v(r, "cap")))
        if v(r, "hex") and v(r, "hex") not in o["barwy"]: o["barwy"].append(v(r, "hex"))
        if v(r, "nick") and v(r, "nick") not in o["przydomki"]: o["przydomki"].append(v(r, "nick"))
        if v(r, "coach") and q_(v(r, "coach")) not in o["trenerzy"]: o["trenerzy"].append(q_(v(r, "coach")))
    print("kluby", i, flush=True)
for o in KL.values():
    for s in o["stadiony"].values():
        if "caps" in s: s["caps"] = sorted(s["caps"])
json.dump({"osoby": OS, "druzyny_en": DE, "kluby": KL}, open(f"{B}/wikidane.json", "w"), ensure_ascii=False)
json.dump(L, open(f"{B}/kluby_scal.json", "w"), ensure_ascii=False, indent=1)
print("KONIEC osób", len(OS), "klubów", len(KL), flush=True)
