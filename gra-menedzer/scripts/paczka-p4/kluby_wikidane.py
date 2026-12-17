"""Paczka P4, pkt 28 — braki danych klubów (rok założenia, pojemność, nazwa i adres stadionu) z Wikidanych (SPARQL).

Rozszerza scripts/stadiony-dane/wikidane.py (tam: tylko nazwa identyczna z etykietą): dopasowanie po nazwie BEZ członów
ogólnych (KS, LKS, GKS, MKS, UKS, LZS, „Klub Sportowy”…, rok w nazwie), z miejscowością klubu — zbiór pozostałych członów
nazwy musi być IDENTYCZNY (bez miejscowości), miejscowość zgodna (siedziba/położenie P131/P159 albo człon nazwy w Wikidanych),
dokładnie jeden element. Pola: P571 → rok (1880–2026), obiekt domowy P115 → nazwa (etykieta pl), pojemność P1083 (50–60 000,
jedna wartość), adres P6375 (pl). Wiele obiektów domowych → bez stadionu/pojemności/adresu (nie wiemy, który).

  npx tsx scripts/stadiony-dane/tester.ts --braki <braki.json>
  python3 -I scripts/paczka-p4/kluby_wikidane.py <braki.json> <propozycje.json>
  python3 -I scripts/stadiony-dane/scal.py <braki.json> <propozycje.json>
"""
from __future__ import annotations

import json, os, re, sys, unicodedata

KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, KAT)
import siec  # noqa: E402

KL = "?k wdt:P31/wdt:P279* wd:Q476028."
POLA = """OPTIONAL{?k wdt:P571 ?incep} OPTIONAL{?k wdt:P115 ?v. OPTIONAL{?v wdt:P1083 ?cap} OPTIONAL{?v rdfs:label ?vl. FILTER(LANG(?vl)="pl")}
 OPTIONAL{?v wdt:P6375 ?adr. FILTER(LANG(?adr)="pl")}} OPTIONAL{{?k wdt:P131 ?loc} UNION {?k wdt:P159 ?loc}. ?loc rdfs:label ?locl. FILTER(LANG(?locl)="pl")}
 OPTIONAL{?k rdfs:label ?l. FILTER(LANG(?l) IN ("pl","en","mul"))} OPTIONAL{?k skos:altLabel ?al. FILTER(LANG(?al)="pl")}
 OPTIONAL{?art schema:about ?k; schema:isPartOf <https://pl.wikipedia.org/>}"""
ZAP = [f"SELECT ?k ?l ?al ?art ?incep ?v ?vl ?cap ?adr ?locl WHERE {{ {KL} ?k wdt:P17 wd:Q36. {POLA} }}",
       f"SELECT ?k ?l ?al ?art ?incep ?v ?vl ?cap ?adr ?locl WHERE {{ {KL} {{?k wdt:P131 ?x}} UNION {{?k wdt:P159 ?x}}. ?x wdt:P17 wd:Q36. {POLA} }}",
       # kluby z artykułem w pl.wikipedii BEZ kraju (P17) — częste w polskich klubach niższych lig
       f"SELECT ?k ?l ?al ?art ?incep ?v ?vl ?cap ?adr ?locl WHERE {{ ?art0 schema:about ?k; schema:isPartOf <https://pl.wikipedia.org/>. {KL} FILTER NOT EXISTS {{?k wdt:P17 ?kr}} {POLA} }}"]
OGOLNE = set("ks lks gks mks glks lzs gzs kp tks ts sks mlks mgks mzks gks rks zks wks aks oks pks kks bks klub sportowy sportowe ludowy ludowe "
             "miejski miejskie gminny gminne towarzystwo stowarzyszenie sp z o o sa spolka akcyjna pilkarski pilkarska pilka nozna fc cf sc kp kps team "
             "uczniowski mlodziezowy robotniczy wojskowy akademicki amatorski".split())


def norm(s: str) -> str:
    s = s.lower().replace("ł", "l")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", s).split())


def rdzen(nazwa: str, miasto: str) -> frozenset:
    nazwa = re.sub(r"\s*\(.*?\)", "", nazwa)
    m = set(norm(miasto).split())
    return frozenset(t for t in norm(nazwa).split() if t not in OGOLNE and t not in m and not re.fullmatch(r"\d+", t) and len(t) > 1)


def main():
    braki_p, wyj = sys.argv[1], sys.argv[2]
    el: dict[str, dict] = {}
    for z in ZAP:
        for x in siec.sparql(z):
            e = el.setdefault(siec.q(x, "k"), {"nazwy": set(), "rok": set(), "v": {}, "loc": set()})
            for k in ("l", "al"):
                if k in x:
                    e["nazwy"].add(x[k]["value"])
            if "art" in x:
                e["nazwy"].add(re.sub(r"\s*\(.*\)", "", x["art"]["value"].split("/wiki/")[1].replace("_", " ")))
            if "incep" in x and re.match(r"^\d{4}", x["incep"]["value"]):
                e["rok"].add(int(x["incep"]["value"][:4]))
            if "v" in x:
                v = e["v"].setdefault(siec.q(x, "v"), {"nazwa": set(), "cap": set(), "adr": set()})
                if "vl" in x and not re.fullmatch(r"Q\d+", x["vl"]["value"]): v["nazwa"].add(x["vl"]["value"])
                if "cap" in x: v["cap"].add(int(float(x["cap"]["value"])))
                if "adr" in x: v["adr"].add(x["adr"]["value"])
            if "locl" in x:
                e["loc"].add(norm(x["locl"]["value"]))
    siec.log(f"[wd] klubów w Wikidanych: {len(el)}")
    braki = json.load(open(braki_p, encoding="utf-8"))
    prop, stat = {}, {"zalozenie": 0, "pojemnosc": 0, "stadion": 0, "adres": 0, "klubow": 0}
    for b in braki:
        if re.search(r"\s(II|III|IV)(\s|$)", b["nazwa"]) or "(" in b["nazwa"] or re.match(r"(U|UL|L)UKS\b|UKS\b", b["nazwa"]):
            continue  # rezerwy dziedziczą dane 1. drużyny
        r = rdzen(b["nazwa"], b["miasto"])
        if len(r) < 1 or (len(r) == 1 and len(next(iter(r))) < 4):
            continue
        if not (set(norm(b["nazwa"]).split()) & set(norm(b["miasto"]).split())) and len(r) < 2:
            continue  # sama nazwa bez miejscowości („Łódzki Klub Sportowy”) — za mało, by mieć pewność
        mia = norm(b["miasto"])
        kand = set()
        for q, e in el.items():
            if not any(rdzen(n, b["miasto"]) == r for n in e["nazwy"]):
                continue
            w_nazwie = any(mia in norm(n) for n in e["nazwy"])
            if (e["loc"] and mia in e["loc"]) or (not e["loc"] and w_nazwie) or (w_nazwie and any(mia.split()[0] in l for l in e["loc"])):
                kand.add(q)
        if len(kand) != 1:
            continue
        q = next(iter(kand)); e = el[q]; zr = f"https://www.wikidata.org/wiki/{q}"
        w = {}
        if "rok" in b["brak"] and len(e["rok"]) == 1 and 1880 <= next(iter(e["rok"])) <= 2026:
            w["zalozenie"] = {"v": next(iter(e["rok"])), "zr": zr}
        if len(e["v"]) == 1:
            v = next(iter(e["v"].values()))
            if "pojemnosc" in b["brak"] and len(v["cap"]) == 1 and 50 <= next(iter(v["cap"])) <= 60000:
                w["pojemnosc"] = {"v": next(iter(v["cap"])), "zr": zr}
            if "stadion" in b["brak"] and len(v["nazwa"]) == 1:
                w["stadion"] = {"v": next(iter(v["nazwa"])), "zr": zr}
            if "adres" in b["brak"] and len(v["adr"]) == 1:
                w["adres"] = {"v": next(iter(v["adr"])), "zr": zr}
        if w:
            prop[b["nazwa"]] = {"woj": b["woj"], **w}; stat["klubow"] += 1
            for k in w: stat[k] += 1
    json.dump(prop, open(wyj, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Wikidane (P4):", stat, "→", wyj)


if __name__ == "__main__":
    main()
