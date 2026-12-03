"""Barwy klubów spoza świata gry z Wikidanych (CC0) — do emblematów gry przy transferach i w historii kariery.

Wejście: lista nazw klubów bez herbu (JSON, z testera: npx tsx scripts/herby-transferow/tester.ts --braki braki.json).
Dla każdej nazwy szuka klubu piłkarskiego o tej etykiecie lub aliasie (pl, en, de, es, it, fr, pt, nl + język kraju)
i zapisuje: barwy oficjalne (P6364 → P465 kod koloru), rok założenia (P571), kraj (P17), plik logo na Commons (P154, tylko
nazwa pliku — do ewentualnego dociągnięcia z licencją; gra rysuje WŁASNY emblemat w barwach, jak HerbEuro), artykuł enwiki.
Rezerwy (II, B, U-19, Castilla, Jong…) szukane też jako pierwsza drużyna.

  python3 -I scripts/herby-transferow/pobierz.py braki.json      → scripts/herby-transferow/dane/wikidane.json (dopisuje)

Zasady: publiczny SPARQL query.wikidata.org, uczciwy User-Agent, odstęp ≥ 2 s, pamięć podręczna .dane/cache (poza repo),
przy 429 czekamy Retry-After; blokad nie obchodzimy.
"""
from __future__ import annotations

import gzip, hashlib, json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request

KAT = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(KAT, ".dane", "cache")
WYJ = os.path.join(KAT, "dane", "wikidane.json")
UA = "DziewiatkaHerbyTransferow/1.0 (barwy klubow do gry hobbystycznej; zapytania z opoznieniem i pamiecia podreczna)"
ODSTEP = float(os.environ.get("ODSTEP", "61"))  # WDQS ogranicza teraz do 1 zapytania na minutę
_ost = [0.0]


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def sparql(q: str):
    body = urllib.parse.urlencode({"query": q, "format": "json"}).encode()
    plik = os.path.join(CACHE, hashlib.sha1(body).hexdigest() + ".gz")
    if os.path.exists(plik):
        with gzip.open(plik, "rb") as f:
            return json.loads(f.read())
    for proba in range(4):
        dt = time.time() - _ost[0]
        if dt < ODSTEP:
            time.sleep(ODSTEP - dt)
        _ost[0] = time.time()
        try:
            req = urllib.request.Request("https://query.wikidata.org/sparql", data=body,
                                         headers={"User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/sparql-results+json"})
            with urllib.request.urlopen(req, timeout=90) as r:
                b = r.read()
            os.makedirs(CACHE, exist_ok=True)
            with gzip.open(plik, "wb") as f:
                f.write(b)
            return json.loads(b)
        except urllib.error.HTTPError as e:
            if e.code in (429, 503, 502, 504):
                ra = e.headers.get("Retry-After", "")
                cz = int(ra) if ra.isdigit() else 20 * (proba + 1)
                log(f"[limit] {e.code} — czekam {cz} s"); time.sleep(min(cz, 120)); continue
            log(f"[błąd] HTTP {e.code}"); return None
        except Exception as e:  # noqa
            log(f"[błąd] {e}"); time.sleep(10)
    return None


REZ = re.compile(r"\s+(II|III|B|C|2|U-?\d\d|Castilla|Atlètic|Reserves|Primavera)$", re.I)


def esc(s: str) -> str:
    return s.replace("\\", "\\\\").replace('"', '\\"')


def warianty(n: str) -> list[str]:
    n = re.sub(r"\s*\((asystent|trener)[^)]*\)$", "", n).strip()
    m = re.match(r"^(.*?)\s*\(([^()]+)\)$", n)
    if m and not re.search(r"asystent|trener|kobiet|ME$", m.group(2)):
        n = f"{m.group(1)} {m.group(2)}"  # „HNK Hajduk (Split)” → „HNK Hajduk Split”
    w = [n]
    if m:
        w.append(m.group(1))
    b = REZ.sub("", n).strip()
    if b != n:
        w.append(b)
    if n.startswith("Jong "):
        w.append(n[5:])
    for x in list(w):  # „Juventus F.C.” ↔ „Juventus FC”
        if "." in x:
            w.append(x.replace(".", "").replace("  ", " ").strip())
    return list(dict.fromkeys(w))


JEZYKI = os.environ.get("JEZYKI", "pl,en,de,es,it,fr,pt,nl,tr,hr").split(",")  # etykiety pl/en (P54) + oficjalne nazwy w językach klubów
PARTIA = int(os.environ.get("PARTIA", "80"))


def zapytanie(nazwy: list[str]) -> str:
    vals = " ".join(f'"{esc(x)}"@{j}' for x in nazwy for j in JEZYKI)
    return f"""SELECT ?l ?k ?hex ?inc ?logo ?kraj ?enw ?typ WHERE {{
  VALUES ?l {{ {vals} }}
  ?k rdfs:label|skos:altLabel ?l .
  ?k wdt:P31 ?typ . VALUES ?typ {{ wd:Q476028 wd:Q103229495 wd:Q1194951 wd:Q28140340 wd:Q17270000 wd:Q20639856 wd:Q15944511 wd:Q847017 }}
  OPTIONAL {{ ?k wdt:P6364 ?kol . ?kol wdt:P465 ?hex }}
  OPTIONAL {{ ?k wdt:P571 ?inc }}
  OPTIONAL {{ ?k wdt:P154 ?logo }}
  OPTIONAL {{ ?k wdt:P17 ?kr . ?kr rdfs:label ?kraj FILTER(lang(?kraj)="pl") }}
  OPTIONAL {{ ?enw schema:about ?k ; schema:isPartOf <https://en.wikipedia.org/> }}
}}"""


def main():
    nazwy = json.load(open(sys.argv[1]))
    wynik = json.load(open(WYJ)) if os.path.exists(WYJ) else {}
    if len(sys.argv) > 2:
        nazwy = nazwy[: int(sys.argv[2])]
    do = [n for n in nazwy if n not in wynik]
    log(f"nazw {len(nazwy)}, do sprawdzenia {len(do)}")
    war = {n: warianty(n) for n in do}
    wszystkie = sorted({x for v in war.values() for x in v})
    po_etykiecie: dict[str, dict] = {}
    for i in range(0, len(wszystkie), PARTIA):
        partia = wszystkie[i:i + PARTIA]
        r = sparql(zapytanie(partia))
        if not r:
            continue
        for b in r["results"]["bindings"]:
            l = b["l"]["value"]; k = b["k"]["value"].rsplit("/", 1)[1]
            e = po_etykiecie.setdefault(l, {}).setdefault(k, {"barwy": [], "rok": 0, "logo": "", "kraj": "", "enwiki": "", "typ": b["typ"]["value"].rsplit("/", 1)[1]})
            if "hex" in b and ("#" + b["hex"]["value"].lower()) not in e["barwy"]:
                e["barwy"].append("#" + b["hex"]["value"].lower())
            if "inc" in b and not e["rok"]:
                m = re.match(r"-?(\d{4})", b["inc"]["value"]); e["rok"] = int(m.group(1)) if m else 0
            if "logo" in b and not e["logo"]:
                e["logo"] = urllib.parse.unquote(b["logo"]["value"].rsplit("/", 1)[1])
            if "kraj" in b and not e["kraj"]:
                e["kraj"] = b["kraj"]["value"]
            if "enw" in b and not e["enwiki"]:
                e["enwiki"] = urllib.parse.unquote(b["enw"]["value"].rsplit("/", 1)[1])
        log(f"  {min(i + PARTIA, len(wszystkie))}/{len(wszystkie)} · znalezionych etykiet {len(po_etykiecie)}")
    for n, ws in war.items():
        best = None
        for x in ws:
            for k, e in (po_etykiecie.get(x) or {}).items():
                ocena = (len(e["barwy"]) > 0) * 4 + (e["typ"] == "Q476028") * 2 + (x == ws[0])
                if not best or ocena > best[0]:
                    best = (ocena, k, e, x)
        if best:
            wynik[n] = {"q": best[1], **best[2], "wariant": best[3]}
        else:
            wynik[n] = {"q": ""}
    os.makedirs(os.path.dirname(WYJ), exist_ok=True)
    json.dump(wynik, open(WYJ, "w"), ensure_ascii=False, indent=0, sort_keys=True)
    z = sum(1 for v in wynik.values() if v.get("q")); zb = sum(1 for v in wynik.values() if v.get("barwy"))
    log(f"zapisano {WYJ}: {len(wynik)} nazw · klub w Wikidanych {z} · z barwami {zb}")


if __name__ == "__main__":
    main()
