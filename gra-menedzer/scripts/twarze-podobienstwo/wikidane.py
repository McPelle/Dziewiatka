"""Twarze na podobieństwo — krok 2: dopasowanie realnych osób z gry do Wikidanych (bez zdjęć!).

Wejście: cache/osoby.json (eksport_osob.ts). Wyjście: cache/wikidane.json — dla dopasowanych osób:
QID, tytuły artykułów (pl/en), cechy STRUKTURALNE z Wikidanych (wyłącznie SPARQL — API www.wikidata.org limituje 429):
  P1884 kolor włosów, P8852 zarost, P1340 kolor oczu, P2048 wzrost, P2067 masa,
  P27 obywatelstwa, P19 miejsce urodzenia (→ kraj P17), P1532 kraj w sporcie.
Świadomie NIE czytamy: P18 (zdjęcie) ani żadnych plików graficznych; P172 (grupa etniczna) — dane wrażliwe.

Dopasowanie: zapytanie SPARQL o piłkarzy/trenerów urodzonych w danym dniu (paczki po 60 dat), potem nazwisko
(znormalizowane etykiety pl/en/mul/de/fr/es/it/pt + aliasy pl/en). Wpis tylko przy JEDNOZNACZNYM dopasowaniu
(data urodzenia + nazwisko). Trenerzy bez daty: data z assets/budowa-realna/trenerzy.json albo dokładna etykieta
z wymaganym zawodem „trener piłkarski” i jednym trafieniem.

  python3 scripts/twarze-podobienstwo/wikidane.py [--offline] [--tylko-pl]
"""
from __future__ import annotations

import json, os, re, sys, unicodedata, urllib.parse
from collections import defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import siec  # noqa: E402

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(TU, "..", ".."))
OSOBY = os.path.join(TU, "cache", "osoby.json")
WYNIK = os.path.join(TU, "cache", "wikidane.json")
SPARQL = "https://query.wikidata.org/sparql"
OFFLINE = "--offline" in sys.argv
TYLKO_PL = "--tylko-pl" in sys.argv
POLSKIE = {"ekstraklasa", "i-liga", "ii-liga", "kadra-pl", "trener", "sztab-pl"}

PILKARZ, TRENER = "Q937857", "Q628099"


def norm(t: str) -> str:
    t = t.lower().replace("ł", "l").replace("ø", "o").replace("đ", "d").replace("ß", "ss").replace("æ", "ae").replace("ı", "i")
    t = unicodedata.normalize("NFKD", t)
    t = "".join(c for c in t if not unicodedata.combining(c))
    t = re.sub(r"\(.*?\)", " ", t)
    t = re.sub(r"[^a-z0-9 ]+", " ", t.replace("-", " "))
    return " ".join(t.split())


def zgodne(gra: str, etykieta: str) -> int:
    """0 = nie, 2 = identyczne, 1 = zgodne tokenami (np. drugie nazwisko/imię pominięte w jednej z wersji)."""
    a, b = norm(gra), norm(etykieta)
    if not a or not b:
        return 0
    if a == b or a.replace(" ", "") == b.replace(" ", ""):
        return 2
    ta, tb = a.split(), b.split()
    if len(ta) >= 2 and len(tb) >= 2 and ta[-1] == tb[-1] and ta[0] == tb[0]:
        return 1  # to samo imię i nazwisko, różnica w środkowych członach
    sa, sb = set(ta), set(tb)
    if len(sa) >= 2 and len(sb) >= 2 and (sa <= sb or sb <= sa):
        return 1
    return 0


def sparql(q: str) -> list[dict]:
    url = SPARQL + "?" + urllib.parse.urlencode({"query": q, "format": "json"})
    if OFFLINE:
        siec.ZABLOKOWANE.add("query.wikidata.org")
    t = siec.pobierz(url)
    if not t:
        return []
    try:
        return json.loads(t)["results"]["bindings"]
    except Exception:  # noqa: BLE001
        siec.log("[sparql] nieczytelna odpowiedź")
        return []


def kandydaci_dat(daty: list[str]) -> dict[str, list[dict]]:
    """data → [{q, etykiety[]}] — piłkarze i trenerzy urodzeni tego dnia (2 lekkie zapytania: daty, potem etykiety)."""
    wart = " ".join(f'"{d}T00:00:00Z"^^xsd:dateTime' for d in daty)
    q = f"""SELECT DISTINCT ?p ?d WHERE {{
  VALUES ?d {{ {wart} }}
  ?p wdt:P569 ?d .
  ?p wdt:P106 ?z . VALUES ?z {{ wd:{PILKARZ} wd:{TRENER} }}
}}"""
    pd = [(r["p"]["value"].rsplit("/", 1)[-1], r["d"]["value"][:10]) for r in sparql(q)]
    etyk: dict[str, list[str]] = defaultdict(list)
    qs = sorted({p for p, _ in pd})
    for i in range(0, len(qs), 250):
        wq = " ".join("wd:" + x for x in qs[i:i + 250])
        ql = f"""SELECT ?p ?l WHERE {{ VALUES ?p {{ {wq} }}
  {{ ?p rdfs:label ?l . FILTER(LANG(?l) IN ("pl","en","mul","de","fr","es","it","pt","nl","cs","sk","hr","sr","uk")) }}
  UNION {{ ?p skos:altLabel ?l . FILTER(LANG(?l) IN ("pl","en","mul")) }} }}"""
        for r in sparql(ql):
            etyk[r["p"]["value"].rsplit("/", 1)[-1]].append(r["l"]["value"])
    wyn: dict[str, list[dict]] = defaultdict(list)
    for p, d in pd:
        wyn[d].append({"q": p, "etykiety": sorted(set(etyk.get(p, [])))})
    return wyn


def szukaj_trenerow(nazwy: list[str]) -> dict[str, str]:
    """Trenerzy bez daty urodzenia: dokładna etykieta (pl/en/mul) + zawód „trener piłkarski”; tylko jedno trafienie."""
    out: dict[str, str] = {}
    for i in range(0, len(nazwy), 40):
        paczka = nazwy[i:i + 40]
        wart = " ".join(f'"{n}"@{j}' for n in paczka for j in ("pl", "en", "mul"))
        q = f"""SELECT DISTINCT ?p ?l WHERE {{ VALUES ?l {{ {wart} }} ?p rdfs:label ?l ; wdt:P106 wd:{TRENER} . }}"""
        traf = defaultdict(set)
        for r in sparql(q):
            traf[r["l"]["value"]].add(r["p"]["value"].rsplit("/", 1)[-1])
        for n in paczka:
            if len(traf.get(n, ())) == 1:
                out[n] = next(iter(traf[n]))
    return out


def cechy_sparql(qidy: list[str]) -> dict[str, dict]:
    """Cechy strukturalne przez SPARQL (paczki po 150) — bez P18 (zdjęcia) i bez P172 (grupa etniczna)."""
    out: dict[str, dict] = {}
    for i in range(0, len(qidy), 150):
        wart = " ".join("wd:" + q for q in qidy[i:i + 150])
        q = f"""SELECT ?p
  (GROUP_CONCAT(DISTINCT ?wlosyL; separator="|") AS ?wlosy) (GROUP_CONCAT(DISTINCT ?zarostL; separator="|") AS ?zarost)
  (GROUP_CONCAT(DISTINCT ?oczyL; separator="|") AS ?oczy) (SAMPLE(?h) AS ?wzrost) (SAMPLE(?m) AS ?masa)
  (GROUP_CONCAT(DISTINCT ?obyL; separator="|") AS ?oby) (GROUP_CONCAT(DISTINCT ?sportL; separator="|") AS ?sport)
  (GROUP_CONCAT(DISTINCT ?krajUrL; separator="|") AS ?krajUr) (SAMPLE(?plw) AS ?plwiki) (SAMPLE(?enw) AS ?enwiki) WHERE {{
  VALUES ?p {{ {wart} }}
  OPTIONAL {{ ?p wdt:P1884 ?w . ?w rdfs:label ?wlosyL . FILTER(LANG(?wlosyL) = "en") }}
  OPTIONAL {{ ?p wdt:P8852 ?z . ?z rdfs:label ?zarostL . FILTER(LANG(?zarostL) = "en") }}
  OPTIONAL {{ ?p wdt:P1340 ?o . ?o rdfs:label ?oczyL . FILTER(LANG(?oczyL) = "en") }}
  OPTIONAL {{ ?p p:P2048/psn:P2048/wikibase:quantityAmount ?h . }}
  OPTIONAL {{ ?p p:P2067/psn:P2067/wikibase:quantityAmount ?m . }}
  OPTIONAL {{ ?p wdt:P27 ?ob . ?ob rdfs:label ?obyL . FILTER(LANG(?obyL) = "pl") }}
  OPTIONAL {{ ?p wdt:P1532 ?sp . ?sp rdfs:label ?sportL . FILTER(LANG(?sportL) = "pl") }}
  OPTIONAL {{ ?p wdt:P19/wdt:P17 ?ku . ?ku rdfs:label ?krajUrL . FILTER(LANG(?krajUrL) = "pl") }}
  OPTIONAL {{ ?plA schema:about ?p ; schema:isPartOf <https://pl.wikipedia.org/> ; schema:name ?plw . }}
  OPTIONAL {{ ?enA schema:about ?p ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?enw . }}
}} GROUP BY ?p"""
        for r in sparql(q):
            v = lambda k: r.get(k, {}).get("value", "")  # noqa: E731
            lista = lambda k: [x for x in v(k).split("|") if x]  # noqa: E731
            out[v("p").rsplit("/", 1)[-1]] = {
                "wlosy": lista("wlosy"), "zarost": lista("zarost"), "oczy": lista("oczy"),
                "wzrost": round(float(v("wzrost")) * 100, 1) if v("wzrost") else None,  # psn: metry
                "masa": round(float(v("masa")), 1) if v("masa") else None,  # psn: kilogramy
                "obywatelstwa": sorted(set(lista("oby"))), "krajSport": sorted(set(lista("sport"))), "krajUr": sorted(set(lista("krajUr"))),
                "plwiki": v("plwiki") or None, "enwiki": v("enwiki") or None,
            }
        siec.log(f"  cechy {min(i + 150, len(qidy))}/{len(qidy)}")
    return out


def main():
    osoby = json.load(open(OSOBY, encoding="utf-8"))
    if TYLKO_PL:
        osoby = [o for o in osoby if o["grupa"] in POLSKIE]
    # daty trenerów z budowy realnej (klucz „Imię Nazwisko|DD.MM.RRRR”)
    tr_daty = {}
    try:
        for k in json.load(open(os.path.join(GRA, "assets", "budowa-realna", "trenerzy.json"), encoding="utf-8")):
            n, _, d = k.partition("|")
            m = re.match(r"(\d\d)\.(\d\d)\.(\d{4})$", d)
            if m:
                tr_daty[norm(n)] = f"{m[3]}-{m[2]}-{m[1]}"
    except FileNotFoundError:
        pass
    for o in osoby:
        if not o.get("ur") and o["rola"] != "zawodnik" and norm(o["nazwa"]) in tr_daty:
            o["ur"] = tr_daty[norm(o["nazwa"])]
    daty = sorted({o["ur"] for o in osoby if o.get("ur") and "1900" < o["ur"] < "2015"})
    siec.log(f"osób: {len(osoby)}, różnych dat: {len(daty)}")
    kand: dict[str, list[dict]] = {}
    PACZKA = 120
    for i in range(0, len(daty), PACZKA):
        kand.update(kandydaci_dat(daty[i:i + PACZKA]))
        if (i // PACZKA) % 10 == 0:
            siec.log(f"  daty {i + PACZKA}/{len(daty)} (sieć {siec.STAT['siec']}, cache {siec.STAT['cache']})")
    dopas: dict[str, str] = {}  # indeks osoby → QID
    niejedn = 0
    for ix, o in enumerate(osoby):
        if o.get("ur"):
            lista = kand.get(o["ur"], [])
            oceny = [(max((zgodne(o["nazwa"], e) for e in k["etykiety"]), default=0), k["q"]) for k in lista]
            najl = max((s for s, _ in oceny), default=0)
            trafione = sorted({q for s, q in oceny if s == najl and s > 0})
            if len(trafione) == 1:
                dopas[str(ix)] = trafione[0]
            elif len(trafione) > 1:
                niejedn += 1
    bez_daty = [o for o in osoby if not o.get("ur") and o["rola"] != "zawodnik"]
    tr = szukaj_trenerow(sorted({o["nazwa"] for o in bez_daty}))
    for ix, o in enumerate(osoby):
        if not o.get("ur") and o["rola"] != "zawodnik" and o["nazwa"] in tr:
            dopas[str(ix)] = tr[o["nazwa"]]
    siec.log(f"dopasowano: {len(dopas)} / {len(osoby)} (niejednoznaczne: {niejedn}; trenerzy bez daty: {len(tr)}/{len(bez_daty)})")
    cechy = cechy_sparql(sorted(set(dopas.values())))
    wynik = []
    for ix, q in dopas.items():
        o = osoby[int(ix)]
        c = cechy.get(q)
        if c is None:
            continue
        wynik.append({"nazwa": o["nazwa"], "ur": o.get("ur"), "kraj": o["kraj"], "rola": o["rola"], "grupa": o["grupa"],
                      "wzrostGra": o.get("wzrost"), "wagaGra": o.get("waga"), "q": q, **c})
    json.dump(wynik, open(WYNIK, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    ile = lambda k: sum(1 for w in wynik if w.get(k))  # noqa: E731
    siec.log(f"zapisano {len(wynik)}: włosy {ile('wlosy')}, zarost {ile('zarost')}, oczy {ile('oczy')}, wzrost {ile('wzrost')}, masa {ile('masa')}, "
             f"obywatelstwa {ile('obywatelstwa')}, kraj ur. {ile('krajUr')}, plwiki {ile('plwiki')}, enwiki {ile('enwiki')}")
    siec.log(f"sieć: {siec.STAT}, zablokowane: {sorted(siec.ZABLOKOWANE)}")


if __name__ == "__main__":
    main()
