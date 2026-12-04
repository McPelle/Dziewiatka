"""Twarze na podobieństwo — krok 2: dopasowanie realnych osób z gry do Wikidanych (bez zdjęć!).

Wejście: cache/osoby.json (eksport_osob.ts). Wyjście: cache/wikidane.json — dla dopasowanych osób:
QID, linki do artykułów (pl/en), cechy STRUKTURALNE z Wikidanych:
  P1884 kolor włosów, P8852 zarost, P1340 kolor oczu, P2048 wzrost, P2067 masa,
  P27 obywatelstwa, P19 miejsce urodzenia (→ kraj P17), P1532 kraj w sporcie.
Świadomie NIE czytamy: P18 (zdjęcie) ani żadnych plików graficznych; P172 (grupa etniczna) — dane wrażliwe.

Dopasowanie: zapytanie SPARQL o piłkarzy/trenerów urodzonych w danym dniu (paczki po 60 dat), potem nazwisko
(znormalizowane etykiety pl/en/mul/de/fr/es/it/pt + aliasy pl/en). Wpis tylko przy JEDNOZNACZNYM dopasowaniu
(data urodzenia + nazwisko). Trenerzy bez daty: data z assets/budowa-realna/trenerzy.json albo wyszukiwarka
Wikidanych z wymaganym zawodem „trener piłkarski” i jednym trafieniem.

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
API = "https://www.wikidata.org/w/api.php"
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
    """data → [{q, etykiety[]}] — piłkarze i trenerzy urodzeni tego dnia."""
    wart = " ".join(f'"{d}T00:00:00Z"^^xsd:dateTime' for d in daty)
    q = f"""SELECT ?p ?d (GROUP_CONCAT(DISTINCT ?l; separator="|") AS ?ls) WHERE {{
  VALUES ?d {{ {wart} }}
  ?p wdt:P569 ?d .
  ?p wdt:P106 ?z . VALUES ?z {{ wd:{PILKARZ} wd:{TRENER} }}
  {{ ?p rdfs:label ?l . FILTER(LANG(?l) IN ("pl","en","mul","de","fr","es","it","pt","nl","cs","sk","hr","sr","uk")) }}
  UNION {{ ?p skos:altLabel ?l . FILTER(LANG(?l) IN ("pl","en","mul")) }}
}} GROUP BY ?p ?d"""
    wyn: dict[str, list[dict]] = defaultdict(list)
    for r in sparql(q):
        d = r["d"]["value"][:10]
        wyn[d].append({"q": r["p"]["value"].rsplit("/", 1)[-1], "etykiety": r["ls"]["value"].split("|")})
    return wyn


def encje(qidy: list[str]) -> dict[str, dict]:
    out: dict[str, dict] = {}
    for i in range(0, len(qidy), 50):
        paczka = qidy[i:i + 50]
        url = API + "?" + urllib.parse.urlencode({"action": "wbgetentities", "ids": "|".join(paczka), "props": "claims|sitelinks|labels",
                                                   "languages": "pl|en", "sitefilter": "plwiki|enwiki", "format": "json", "maxlag": "5"})
        if OFFLINE:
            siec.ZABLOKOWANE.add("www.wikidata.org")
        t = siec.pobierz(url)
        if not t:
            continue
        try:
            out.update(json.loads(t).get("entities", {}))
        except Exception:  # noqa: BLE001
            pass
    return out


def wartosci(e: dict, p: str) -> list:
    res = []
    for c in e.get("claims", {}).get(p, []):
        if c.get("rank") == "deprecated":
            continue
        dv = c.get("mainsnak", {}).get("datavalue", {})
        v = dv.get("value")
        if isinstance(v, dict) and "id" in v:
            res.append(v["id"])
        elif isinstance(v, dict) and "amount" in v:
            jedn = v.get("unit", "").rsplit("/", 1)[-1]
            res.append((float(v["amount"]), jedn))
        elif isinstance(v, dict) and "time" in v:
            res.append(v["time"])
    return res


def wzrost_cm(vals) -> float | None:
    for a, j in vals:
        if j == "Q174728":  # centymetr
            return a
        if j == "Q11573":  # metr
            return a * 100
    return None


def masa_kg(vals) -> float | None:
    for a, j in vals:
        if j == "Q11570":
            return a
    return None


def szukaj_trenera(nazwa: str) -> str | None:
    url = API + "?" + urllib.parse.urlencode({"action": "wbsearchentities", "search": nazwa, "language": "pl", "type": "item", "limit": "10", "format": "json"})
    if OFFLINE:
        siec.ZABLOKOWANE.add("www.wikidata.org")
    t = siec.pobierz(url)
    if not t:
        return None
    try:
        wyniki = json.loads(t).get("search", [])
    except Exception:  # noqa: BLE001
        return None
    ids = [w["id"] for w in wyniki if zgodne(nazwa, w.get("label", "")) == 2]
    if not ids:
        return None
    e = encje(ids)
    trenerzy = [q for q in ids if TRENER in wartosci(e.get(q, {}), "P106")]
    return trenerzy[0] if len(trenerzy) == 1 else None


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
    PACZKA = 60
    for i in range(0, len(daty), PACZKA):
        kand.update(kandydaci_dat(daty[i:i + PACZKA]))
        if (i // PACZKA) % 10 == 0:
            siec.log(f"  daty {i + PACZKA}/{len(daty)} (sieć {siec.STAT['siec']}, cache {siec.STAT['cache']})")
    dopas: dict[str, str] = {}  # indeks osoby → QID
    niejedn = 0
    for ix, o in enumerate(osoby):
        if o.get("ur"):
            lista = kand.get(o["ur"], [])
            oceny = [(max(zgodne(o["nazwa"], e) for e in k["etykiety"]), k["q"]) for k in lista]
            najl = max((s for s, _ in oceny), default=0)
            trafione = sorted({q for s, q in oceny if s == najl and s > 0})
            if len(trafione) == 1:
                dopas[str(ix)] = trafione[0]
            elif len(trafione) > 1:
                niejedn += 1
        elif o["rola"] != "zawodnik":
            q = szukaj_trenera(o["nazwa"])
            if q:
                dopas[str(ix)] = q
    siec.log(f"dopasowano: {len(dopas)} / {len(osoby)} (niejednoznaczne: {niejedn})")
    e = encje(sorted(set(dopas.values())))
    # miejsca urodzenia → kraj (P17)
    miejsca = sorted({m for q in set(dopas.values()) for m in wartosci(e.get(q, {}), "P19")})
    em = encje(miejsca)
    # etykiety wartości (kolory włosów/oczu, zarost, kraje) — do mapowania
    wart_ids = set()
    for q in set(dopas.values()):
        for p in ("P1884", "P8852", "P1340", "P27", "P1532"):
            wart_ids.update(x for x in wartosci(e.get(q, {}), p) if isinstance(x, str))
    for m in miejsca:
        wart_ids.update(x for x in wartosci(em.get(m, {}), "P17") if isinstance(x, str))
    ew = encje(sorted(wart_ids))
    etyk = {k: (v.get("labels", {}).get("pl") or v.get("labels", {}).get("en") or {}).get("value", k) for k, v in ew.items()}
    etyk_en = {k: v.get("labels", {}).get("en", {}).get("value", "") for k, v in ew.items()}
    wynik = []
    for ix, q in dopas.items():
        o = osoby[int(ix)]
        en = e.get(q, {})
        if not en:
            continue
        kraje_ur = sorted({etyk.get(k, k) for m in wartosci(en, "P19") for k in wartosci(em.get(m, {}), "P17") if isinstance(k, str)})
        sl = en.get("sitelinks", {})
        wynik.append({
            "nazwa": o["nazwa"], "ur": o.get("ur"), "kraj": o["kraj"], "rola": o["rola"], "grupa": o["grupa"],
            "wzrostGra": o.get("wzrost"), "wagaGra": o.get("waga"), "q": q,
            "plwiki": sl.get("plwiki", {}).get("title"), "enwiki": sl.get("enwiki", {}).get("title"),
            "wlosy": [etyk_en.get(x, x) for x in wartosci(en, "P1884") if isinstance(x, str)],
            "zarost": [etyk_en.get(x, x) for x in wartosci(en, "P8852") if isinstance(x, str)],
            "oczy": [etyk_en.get(x, x) for x in wartosci(en, "P1340") if isinstance(x, str)],
            "wzrost": wzrost_cm(wartosci(en, "P2048")), "masa": masa_kg(wartosci(en, "P2067")),
            "obywatelstwa": sorted({etyk.get(x, x) for x in wartosci(en, "P27") if isinstance(x, str)}),
            "krajSport": sorted({etyk.get(x, x) for x in wartosci(en, "P1532") if isinstance(x, str)}),
            "krajUr": kraje_ur,
        })
    json.dump(wynik, open(WYNIK, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    ile = lambda k: sum(1 for w in wynik if w.get(k))  # noqa: E731
    siec.log(f"zapisano {len(wynik)}: włosy {ile('wlosy')}, zarost {ile('zarost')}, oczy {ile('oczy')}, wzrost {ile('wzrost')}, masa {ile('masa')}, "
             f"obywatelstwa {ile('obywatelstwa')}, kraj ur. {ile('krajUr')}, plwiki {ile('plwiki')}, enwiki {ile('enwiki')}")
    siec.log(f"sieć: {siec.STAT}, zablokowane: {sorted(siec.ZABLOKOWANE)}")


if __name__ == "__main__":
    main()
