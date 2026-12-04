#!/usr/bin/env python3
"""Rok założenia i pojemność stadionu z Wikidanych (SPARQL, query.wikidata.org) — dla klubów gry z brakami.

  python3 -I scripts/stadiony-dane/wikidane.py <braki.json z tester.ts --braki> <katalog_roboczy>

Trzy zapytania (pamięć podręczna w <katalog>/wd_*.json; uczciwy User-Agent, przerwa 5 s): kluby piłkarskie (Q476028
i podklasy) z krajem Polska (P17), z artykułem w pl.wikipedii, z siedzibą/położeniem w Polsce (P131/P159).
Dopasowanie BEZ zgadywania: nazwa klubu z gry = etykieta albo tytuł artykułu (bez dopisku w nawiasie), dokładnie jeden
element Wikidanych, a gdy ma miejscowość (P131/P159) — to miejscowość klubu. Rok: P571 (1880–2026). Pojemność: P1083
obiektu domowego (P115), tylko gdy wszystkie obiekty klubu podają tę samą liczbę (50–60 000).
Wynik: <katalog>/propozycje.json (format scal.py: pole → {v, zr}).
"""
import json, os, re, sys, time, urllib.parse, urllib.request

UA = "Dziewiatka-gra/1.0 (gra menedzerska hobbystyczna; dane klubow pilkarskich)"
KL = "?k wdt:P31/wdt:P279* wd:Q476028."
ZAP = {
    "kraj": f"SELECT ?k ?kLabel ?art ?incep ?cap ?kraj ?locLabel WHERE {{ {KL} ?k wdt:P17 wd:Q36. OPTIONAL{{?k wdt:P571 ?incep}} OPTIONAL{{?k wdt:P115 ?v. OPTIONAL{{?v wdt:P1083 ?cap}}}} OPTIONAL{{?k wdt:P159 ?loc}} OPTIONAL{{?art schema:about ?k; schema:isPartOf <https://pl.wikipedia.org/>}} SERVICE wikibase:label {{ bd:serviceParam wikibase:language \"pl,en\". }} }}",
    "plwiki": f"SELECT ?k ?kLabel ?art ?incep ?cap ?kraj ?locLabel WHERE {{ ?art schema:about ?k; schema:isPartOf <https://pl.wikipedia.org/>. {KL} OPTIONAL{{?k wdt:P17 ?kraj}} OPTIONAL{{?k wdt:P571 ?incep}} OPTIONAL{{?k wdt:P115 ?v. OPTIONAL{{?v wdt:P1083 ?cap}}}} OPTIONAL{{?k wdt:P159 ?loc}} SERVICE wikibase:label {{ bd:serviceParam wikibase:language \"pl,en\". }} }}",
    "polozenie": f"SELECT ?k ?kLabel ?incep ?cap ?locLabel WHERE {{ {KL} {{?k wdt:P131 ?loc}} UNION {{?k wdt:P159 ?loc}}. ?loc wdt:P17 wd:Q36. OPTIONAL{{?k wdt:P571 ?incep}} OPTIONAL{{?k wdt:P115 ?v. ?v wdt:P1083 ?cap}} SERVICE wikibase:label {{ bd:serviceParam wikibase:language \"pl,en\". }} }}",
}


def norm(s):
    return re.sub(r"\s+", " ", re.sub(r"[^\w ]", " ", s.lower())).strip()


def pobierz(nazwa, kat):
    p = os.path.join(kat, f"wd_{nazwa}.json")
    if not os.path.exists(p):
        url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": ZAP[nazwa]})
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/sparql-results+json"})
        open(p, "wb").write(urllib.request.urlopen(req, timeout=300).read()); time.sleep(5)
    return json.load(open(p, encoding="utf-8"))["results"]["bindings"]


def main():
    braki, kat = sys.argv[1], sys.argv[2]
    os.makedirs(kat, exist_ok=True)
    wiersze = [x for n in ZAP for x in pobierz(n, kat)]
    po_el = {}
    for x in wiersze:
        if x.get("kraj", {}).get("value", "").split("/")[-1] not in ("Q36", ""): continue
        e = po_el.setdefault(x["k"]["value"].split("/")[-1], {"nazwy": set(), "rok": set(), "cap": set(), "loc": set()})
        e["nazwy"].add(x["kLabel"]["value"])
        if "art" in x: e["nazwy"].add(urllib.parse.unquote(x["art"]["value"].split("/wiki/")[1]).replace("_", " "))
        if "incep" in x and re.match(r"^\d{4}", x["incep"]["value"]): e["rok"].add(int(x["incep"]["value"][:4]))
        if "cap" in x: e["cap"].add(int(float(x["cap"]["value"])))
        if "locLabel" in x and not re.match(r"^Q\d+$", x["locLabel"]["value"]): e["loc"].add(x["locLabel"]["value"])
    idx = {}
    for q, e in po_el.items():
        for n in e["nazwy"]: idx.setdefault(norm(re.sub(r"\s*\(.*\)", "", n)), set()).add(q)
    plik = os.path.join(kat, "propozycje.json")
    prop = json.load(open(plik, encoding="utf-8")) if os.path.exists(plik) else {}
    ile = {"zalozenie": 0, "pojemnosc": 0}
    for b in json.load(open(braki, encoding="utf-8")):
        if not ({"rok", "pojemnosc"} & set(b["brak"])) or re.search(r"\s(II|III|IV)(\s|$)", b["nazwa"]): continue
        qs = idx.get(norm(b["nazwa"])) or set()
        if len(qs) != 1: continue
        q = next(iter(qs)); e = po_el[q]
        if e["loc"] and not any(norm(b["miasto"]).split()[0] in norm(l) for l in e["loc"]): continue
        zr = f"https://www.wikidata.org/wiki/{q}"
        w = prop.setdefault(b["nazwa"], {"woj": b["woj"]})
        if "rok" in b["brak"] and len(e["rok"]) == 1 and 1880 <= next(iter(e["rok"])) <= 2026 and "zalozenie" not in w:
            w["zalozenie"] = {"v": next(iter(e["rok"])), "zr": zr}; ile["zalozenie"] += 1
        if "pojemnosc" in b["brak"] and len(e["cap"]) == 1 and 50 <= next(iter(e["cap"])) <= 60000 and "pojemnosc" not in w:
            w["pojemnosc"] = {"v": next(iter(e["cap"])), "zr": zr}; ile["pojemnosc"] += 1
        if len(w) == 1: prop.pop(b["nazwa"])
    json.dump(prop, open(plik, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Wikidane:", ile, "→", plik)


if __name__ == "__main__":
    main()
