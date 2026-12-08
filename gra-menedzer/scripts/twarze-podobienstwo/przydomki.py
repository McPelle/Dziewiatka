"""Twarze na podobieństwo — krok 2b: PRZYDOMKI z Wikidanych (P1449 „pseudonim”), które wprost opisują wygląd. Bez zdjęć.

Przydomek to dana tekstowa (np. „Łysy”, „el Pelado”, „Barba”, „il Biondo”, „Rasta”) — mówi o wyglądzie, jaki kibice
i media przypisali osobie. Bierzemy tylko przydomki JEDNOZNACZNE (cały przydomek = słowo o wyglądzie, z rodzajnikiem),
nie fragmenty nazwisk (Rubio, Rojo, Rossi to nazwiska — sprawdzamy, czy słowo nie jest częścią nazwiska osoby).

  python3 scripts/twarze-podobienstwo/przydomki.py [--offline]

Wejście: cache/wikidane.json (dopasowane Q-identyfikatory). Wynik: cache/przydomki.json — {nazwa, ur, q, przydomek, cecha, wartosc};
buduj.py dokłada je jako cechy (źródło w raporcie: wikidata P1449). SPARQL: paczki po 200, odstęp 2 s, pamięć podręczna (siec.py).
"""
from __future__ import annotations

import json, os, re, sys, unicodedata, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import siec  # noqa: E402

TU = os.path.dirname(os.path.abspath(__file__))
WIKIDANE = os.path.join(TU, "cache", "wikidane.json")
WYNIK = os.path.join(TU, "cache", "przydomki.json")
SPARQL = "https://query.wikidata.org/sparql"
OFFLINE = "--offline" in sys.argv

RODZ = r"(?:(?:el|la|il|lo|o|a|le|der|the|big|o grande|pan)\s+)?"
# (cecha, wartość, wzorzec CAŁEGO przydomka — po usunięciu rodzajnika); wartości jak w CechyRealne (src/data/cechyRealnych.ts)
REGULY = [
    ("lysy", 1, r"łysy|łysol|łysek|pelado|pelao|calvo|careca|kahlkopf|der kahle|chauve|ćelavi|celavi|plešatý|kopasz|bald(y|ie)?|skinhead"),
    ("wlosy", "#8c401f", r"rudy|rudzielec|ginger|redhead|ruivo|ruivinho|il rosso|rosso|le rouquin|rouquin|riđi|ridji|zrzavý|vörös"),
    ("wlosy", "#cdb07a", r"blondi|blondyn|biondo|il biondo|rubio|el rubio|rubito|loiro|blondie|blond|der blonde|plavi|szőke"),
    ("zarost", 3, r"brodacz|broda|barba|barbas|barbudo|barbinha|der bart|beard|the beard|bradáč|szakállas"),
    ("zarost", 6, r"wąs|wąsaty|wąsik|bigode|bigodes|el bigote|bigote|baffo|baffi|moustache|mustache|brko|bajusz"),
    ("fryzura", 5, r"rasta|rastaman|dread|dreads|dreadlocks"),
    ("fryzura", 4, r"afro|el afro|black afro|kędzior|kędzierzawy|riccio|ricciolino|el rizos|rizos|crespo"),
    ("okulary", 1, r"okularnik|profesor w okularach|el gafas|gafitas|óculos|quattrocchi|four eyes|brillenträger|naočalinja"),
]


def norm(t: str) -> str:
    t = unicodedata.normalize("NFKD", t.lower())
    return "".join(c for c in t if not ("̀" <= c <= "ͯ")).replace("ł", "l")


def dopasuj(przydomek: str, nazwa: str):
    p = " ".join(przydomek.strip().strip("\"'„”«»").lower().split())
    for cecha, wart, wz in REGULY:
        if re.fullmatch(RODZ + "(?:" + wz + ")", p):
            slowo = norm(p.split()[-1])
            if any(norm(cz) == slowo for cz in re.split(r"[\s-]+", nazwa)):  # Rubio / Rojo / Barba jako nazwisko — to nie opis wyglądu
                return None
            return cecha, wart
    return None


def main():
    wd = json.load(open(WIKIDANE, encoding="utf-8"))
    po_q = {w["q"]: w for w in wd if w.get("q")}
    qidy = sorted(po_q)
    if OFFLINE:
        siec.ZABLOKOWANE.add("query.wikidata.org")
    wynik, wszystkie = [], 0
    for i in range(0, len(qidy), 200):
        wart = " ".join("wd:" + q for q in qidy[i:i + 200])
        q = f"SELECT ?p ?n WHERE {{ VALUES ?p {{ {wart} }} ?p wdt:P1449 ?n . }}"
        t = siec.pobierz(SPARQL + "?" + urllib.parse.urlencode({"query": q, "format": "json"}))
        if not t:
            continue
        try:
            rows = json.loads(t)["results"]["bindings"]
        except Exception:  # noqa: BLE001
            continue
        for r in rows:
            qid = r["p"]["value"].rsplit("/", 1)[-1]
            n = r["n"]["value"]
            wszystkie += 1
            w = po_q[qid]
            d = dopasuj(n, w["nazwa"])
            if d:
                wynik.append({"nazwa": w["nazwa"], "ur": w.get("ur"), "q": qid, "grupa": w.get("grupa"), "przydomek": n, "cecha": d[0], "wartosc": d[1]})
        if (i // 200) % 5 == 0:
            siec.log(f"  przydomki {min(i + 200, len(qidy))}/{len(qidy)} (wszystkich przydomków: {wszystkie}, o wyglądzie: {len(wynik)})")
    json.dump(wynik, open(WYNIK, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    from collections import Counter
    siec.log(f"przydomków: {wszystkie}; opisujących wygląd: {len(wynik)} {dict(Counter(x['cecha'] for x in wynik))}; sieć: {siec.STAT}")


if __name__ == "__main__":
    main()
