"""Etap Wikidane + Wikipedia (pl/en): dopasowanie zawodników gry po dacie urodzenia i nazwisku, kariera z Wikidanych
(P54 „member of sports team” z kwalifikatorami P580 od, P582 do, P1350 mecze, P1351 gole, P1642 sposób pozyskania
— wypożyczenie) oraz infoboksy Wikipedii (pl: klub/lata/mecze/gole z „→” i „(wyp.)”; en: clubs/years/caps/goals z „→”,
„(loan)”; reprezentacje: kadra/lata/mecze/gole, nationalteam/caps/goals).

  python3 scripts/kariery/pobieranie/etap_wiki.py [--offline]
  python3 scripts/kariery/pobieranie/etap_wiki.py --rozstrzygnij   # tylko niejednoznaczne: wybór po klubie z gry w P54

Zapytania zbiorcze: SPARQL po 40 dat urodzenia / 60 osób, Wikipedia po 40 tytułów (szanujemy limity Wikimedia).
Wynik: scripts/kariery/.dane/wiki.json  { klucz gry: {qid, p54: [...], pl: {tytul, tekst}, en: {...}} }
"""
import json, os, re, sys
from collections import defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import m90, siec  # noqa: E402

DANE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".dane")
os.makedirs(DANE, exist_ok=True)


def v(r, k):
    x = r.get(k)
    return x["value"] if x else None


def q_(u):
    return u.rsplit("/", 1)[1] if u else None


def osoby_gry():
    """Wszyscy prawdziwi zawodnicy w grze z datą urodzenia: rostery polskie + kadry klubów zagranicznych + kadry
    reprezentacji (wiersze z plików danych). Zwraca {klucz: {imie, nazwisko, dob(ISO), zrodlo}}."""
    gra = siec.GRA
    out = {}
    ro = json.load(open(os.path.join(gra, "assets", "rostery-pelne.json"), encoding="utf-8"))
    for klub, lista in ro.items():
        for r in lista:
            if r[3]:
                d, m, y = r[3].split(".")
                out[f"{r[0]} {r[1]}|{r[3]}"] = {"imie": r[0], "nazwisko": r[1], "dob": f"{y}-{m}-{d}", "klub": klub, "zr": "pl"}
    return out


def dopasuj(osoby: dict, stare: dict) -> dict:
    po_dacie = defaultdict(list)
    for k, o in osoby.items():
        if not stare.get(k, {}).get("qid"):
            po_dacie[o["dob"]].append(k)
    daty = sorted(po_dacie)
    traf = {}
    for i in range(0, len(daty), 40):
        cz = daty[i:i + 40]
        rs = siec.sparql("""SELECT ?p ?dob ?lab WHERE { VALUES ?dob { %s } ?p wdt:P569 ?dob ; wdt:P106 wd:Q937857 .
          { ?p rdfs:label ?lab } UNION { ?p skos:altLabel ?lab } }""" % " ".join('"%sT00:00:00Z"^^xsd:dateTime' % d for d in cz))
        if rs is None:
            siec.log(f"[wikidane] brak odpowiedzi dla partii {i}")
            continue
        kand = defaultdict(set)
        for r in rs:
            kand[(v(r, "dob")[:10], q_(v(r, "p")))].add(m90.norm(v(r, "lab")))
        for k in [k for d in cz for k in po_dacie[d]]:
            o = osoby[k]
            pel = m90.norm(f"{o['imie']} {o['nazwisko']}")
            naz = m90.norm(o["nazwisko"])
            q = set()
            for (dob, qid), nazwy in kand.items():
                if dob != o["dob"]:
                    continue
                if pel in nazwy or any(m90.podobne(pel, x) >= 0.86 for x in nazwy) or (len(naz) > 3 and any(naz and naz in x.split() for x in nazwy)):
                    q.add(qid)
            if len(q) == 1:
                traf[k] = q.pop()
            elif len(q) > 1:
                traf[k] = "?" + ",".join(sorted(q))
        siec.log(f"[wikidane] daty {i + len(cz)}/{len(daty)} — dopasowanych {len(traf)}")
    return traf


def kariery_p54(qidy: list[str]) -> dict:
    wyn = {}
    for i in range(0, len(qidy), 60):
        cz = qidy[i:i + 60]
        rs = siec.sparql("""SELECT ?p ?st ?team ?pl ?en ?typ ?od ?do ?m ?g ?acq ?plw ?enw WHERE { VALUES ?p { %s }
          OPTIONAL { ?plw schema:about ?p ; schema:isPartOf <https://pl.wikipedia.org/> }
          OPTIONAL { ?enw schema:about ?p ; schema:isPartOf <https://en.wikipedia.org/> }
          OPTIONAL { ?p p:P54 ?st . ?st ps:P54 ?team .
            OPTIONAL { ?st pq:P580 ?od } OPTIONAL { ?st pq:P582 ?do } OPTIONAL { ?st pq:P1350 ?m } OPTIONAL { ?st pq:P1351 ?g }
            OPTIONAL { ?st pq:P1642 ?acq }
            OPTIONAL { ?team rdfs:label ?pl FILTER(lang(?pl)="pl") } OPTIONAL { ?team rdfs:label ?en FILTER(lang(?en)="en") }
            OPTIONAL { ?team wdt:P31 ?typ } } }""" % " ".join("wd:" + q for q in cz))
        if rs is None:
            continue
        for r in rs:
            o = wyn.setdefault(q_(v(r, "p")), {"p54": {}, "plw": None, "enw": None})
            if v(r, "plw"):
                o["plw"] = v(r, "plw")
            if v(r, "enw"):
                o["enw"] = v(r, "enw")
            if not v(r, "st"):
                continue
            e = o["p54"].setdefault(v(r, "st"), {"q": q_(v(r, "team")), "typy": []})
            for a in ("pl", "en", "od", "do", "m", "g", "acq"):
                if v(r, a) and a not in e:
                    e[a] = v(r, a)
            t = q_(v(r, "typ"))
            if t and t not in e["typy"]:
                e["typy"].append(t)
        siec.log(f"[wikidane] kariery {i + len(cz)}/{len(qidy)}")
    for o in wyn.values():
        o["p54"] = list(o["p54"].values())
    return wyn


def wikiteksty(tytuly: list[str], jez: str) -> dict:
    wyn = {}
    tytuly = list(dict.fromkeys(t for t in tytuly if t))
    for i in range(0, len(tytuly), 40):
        cz = tytuly[i:i + 40]
        d = siec.wiki_api(jez, {"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main",
                               "redirects": "1", "titles": "|".join(cz)})
        if not d:
            continue
        mapa = {t: t for t in cz}
        for key in ("normalized", "redirects"):
            for n in d["query"].get(key, []):
                for k, x in list(mapa.items()):
                    if x == n["from"]:
                        mapa[k] = n["to"]
        strony = {s["title"]: s for s in d["query"]["pages"]}
        for k, x in mapa.items():
            s = strony.get(x)
            if s and not s.get("missing") and s.get("revisions"):
                wyn[k] = s["revisions"][0]["slots"]["main"]["content"]
        siec.log(f"[wiki-{jez}] {i + len(cz)}/{len(tytuly)}")
    return wyn


def tytul(url):
    from urllib.parse import unquote
    return unquote(url.rsplit("/wiki/", 1)[1]).replace("_", " ") if url else None


def _slowa(n: str) -> frozenset:
    stop = {"fc", "sc", "ks", "mks", "gks", "sk", "fk", "cf", "ac", "club", "de", "ii", "sa"}
    return frozenset(x for x in re.sub(r"[().,'\-]", " ", m90.norm(n)).split() if x not in stop and not x.isdigit() and len(x) > 1)


def rozstrzygnij():
    """Niejednoznaczne (kilka osób w Wikidanych o tym nazwisku i dacie urodzenia — zwykle zdublowane elementy):
    wybór jedynego kandydata, który w P54 ma klub zawodnika z gry. Bez trafienia — zostaje niejednoznaczne (raport)."""
    p = os.path.join(DANE, "wiki.json")
    wyn = json.load(open(p, encoding="utf-8"))
    osoby = osoby_gry()
    amb = {k: x["niejednoznaczne"] for k, x in wyn.items() if x.get("niejednoznaczne")}
    kar = kariery_p54(sorted({q for lista in amb.values() for q in lista}))
    wybrane = {}
    for k, lista in amb.items():
        kl = _slowa(osoby.get(k, {}).get("klub", ""))
        pas = [q for q in lista if kl and any((lambda s: s and (s <= kl or kl <= s))(_slowa(e.get("pl") or e.get("en") or "")) for e in kar.get(q, {}).get("p54", []))]
        if not pas:  # zdublowany element bez danych (bez P54 i artykułów) obok pełnego — wybór pełnego
            pelne = [q for q in lista if kar.get(q, {}).get("p54") or kar.get(q, {}).get("plw") or kar.get(q, {}).get("enw")]
            if len(pelne) == 1 and all(q in kar for q in lista):
                pas = pelne
        siec.log(f"[wiki] {k}: kandydaci {lista} → {pas or 'bez rozstrzygnięcia'}")
        if len(pas) == 1:
            wybrane[k] = pas[0]
    pl = wikiteksty([tytul(kar[q]["plw"]) for q in wybrane.values() if kar.get(q, {}).get("plw")], "pl")
    en = wikiteksty([tytul(kar[q]["enw"]) for q in wybrane.values() if kar.get(q, {}).get("enw")], "en")
    for k, q in wybrane.items():
        o = kar[q]
        tp, te = tytul(o.get("plw")), tytul(o.get("enw"))
        wyn[k] = {"qid": q, "p54": o.get("p54", []), "pl": {"t": tp, "x": pl.get(tp)} if tp else None, "en": {"t": te, "x": en.get(te)} if te else None}
    json.dump(wyn, open(p, "w", encoding="utf-8"), ensure_ascii=False)
    siec.log(f"[wiki] rozstrzygniętych {len(wybrane)}/{len(amb)}; {siec.STAT}")


def main():
    if "--rozstrzygnij" in sys.argv:
        return rozstrzygnij()
    p = os.path.join(DANE, "wiki.json")
    stare = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
    osoby = osoby_gry()
    siec.log(f"[wiki] osób: {len(osoby)}")
    traf = dopasuj(osoby, stare)
    for k, o in stare.items():
        if o.get("qid") and k not in traf:
            traf[k] = o["qid"]
    qidy = sorted({q for q in traf.values() if not q.startswith("?")})
    kar = kariery_p54(qidy)
    pl = wikiteksty([tytul(kar[q]["plw"]) for q in qidy if q in kar and kar[q]["plw"]], "pl")
    en = wikiteksty([tytul(kar[q]["enw"]) for q in qidy if q in kar and kar[q]["enw"]], "en")
    wyn = {}
    for k, q in traf.items():
        if q.startswith("?"):
            wyn[k] = {"niejednoznaczne": q[1:].split(",")}
            continue
        o = kar.get(q, {})
        tp, te = tytul(o.get("plw")), tytul(o.get("enw"))
        wyn[k] = {"qid": q, "p54": o.get("p54", []), "pl": {"t": tp, "x": pl.get(tp)} if tp else None, "en": {"t": te, "x": en.get(te)} if te else None}
    json.dump(wyn, open(p, "w", encoding="utf-8"), ensure_ascii=False)
    siec.log(f"[wiki] dopasowanych {sum(1 for x in wyn.values() if x.get('qid'))}/{len(osoby)}, niejednoznacznych {sum(1 for x in wyn.values() if x.get('niejednoznaczne'))}; {siec.STAT}")


if __name__ == "__main__":
    main()
