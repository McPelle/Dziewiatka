"""Zapas barw klubów (gdy brak barw w Wikidanych i w infoboksie en.wikipedia pobranym przez pobierz_kity.py):
DBpedia (dbpedia.org/sparql, CC BY-SA — wyciąg z infoboksów en.wikipedia): dbp:body (koszulki kompletów) i dbp:shorts.
DBpedia nie zachowuje kolejności kompletów, więc: barwa główna = pierwsza nie-biała koszulka (biała, gdy innej brak),
barwa dodatkowa = spodenki / druga koszulka. Oznaczane "zrodloBarw": "dbpedia" (niższe zaufanie niż Wikidane/enwiki).

  python3 -I scripts/herby-transferow/pobierz_dbpedia.py     → dopisuje "barwy" w dane/wikidane.json

Zasady: partie po 60 artykułów, odstęp ≥ 3 s, uczciwy User-Agent, pamięć podręczna .dane/cache_dbpedia.
"""
from __future__ import annotations

import gzip, hashlib, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

KAT = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(KAT, ".dane", "cache_dbpedia")
PLIK = os.path.join(KAT, "dane", "wikidane.json")
UA = "DziewiatkaHerbyTransferow/1.0 (barwy klubow do gry hobbystycznej; zapytania z opoznieniem i pamiecia podreczna)"
_ost = [0.0]


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def sparql(q: str):
    body = urllib.parse.urlencode({"query": q, "format": "application/sparql-results+json"}).encode()
    plik = os.path.join(CACHE, hashlib.sha1(body).hexdigest() + ".gz")
    if os.path.exists(plik):
        with gzip.open(plik, "rb") as f:
            return json.loads(f.read())
    for proba in range(4):
        dt = time.time() - _ost[0]
        if dt < 3:
            time.sleep(3 - dt)
        _ost[0] = time.time()
        try:
            req = urllib.request.Request("https://dbpedia.org/sparql", data=body, headers={"User-Agent": UA, "Accept": "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded"})
            with urllib.request.urlopen(req, timeout=90) as r:
                b = r.read()
            os.makedirs(CACHE, exist_ok=True)
            with gzip.open(plik, "wb") as f:
                f.write(b)
            return json.loads(b)
        except Exception as e:  # noqa
            log(f"[błąd] {e}"); time.sleep(20 * (proba + 1))
    return None


def iri(t: str) -> str:
    # DBpedia używa IRI z literami Unicode (BK_Häcken), kodujemy tylko znaki niedozwolone w IRI
    return "<http://dbpedia.org/resource/" + "".join(c if c not in '<>"{}|\\^`% ' else urllib.parse.quote(c) for c in t.replace(" ", "_")) + ">"


def main():
    d = json.load(open(PLIK))
    do = [(n, v["enwiki"]) for n, v in d.items() if v.get("q") and not v.get("barwy") and v.get("enwiki")]
    log(f"do sprawdzenia {len(do)}")
    for i in range(0, len(do), 60):
        partia = do[i:i + 60]
        po_iri = {iri(t): n for n, t in partia}
        q = "SELECT ?k ?p ?o WHERE { VALUES ?k { " + " ".join(po_iri) + " } ?k ?p ?o . VALUES ?p { <http://dbpedia.org/property/body> <http://dbpedia.org/property/shorts> } FILTER(isLiteral(?o)) }"
        r = sparql(q)
        if not r:
            continue
        zb: dict[str, dict[str, list[str]]] = {}
        for b in r["results"]["bindings"]:
            v = b["o"]["value"].strip().lstrip("#")
            if b["o"].get("datatype", "").endswith(("#integer", "#double", "#decimal", "#float")) or re.fullmatch(r"\d+(\.0+)?", v):
                # DBpedia czyta kody złożone z samych cyfr jako liczby („027408” → 27408.0) — odtwarzamy 6 cyfr
                v = str(int(float(v))).zfill(6) if float(v) == int(float(v)) and int(float(v)) < 1000000 else ""
            if len(v) != 6 or any(c not in "0123456789abcdefABCDEF" for c in v):
                continue
            k = "<" + b["k"]["value"] + ">"
            p = b["p"]["value"].rsplit("/", 1)[1]
            zb.setdefault(k, {}).setdefault(p, [])
            c = "#" + v.lower()
            if c not in zb[k][p]:
                zb[k][p].append(c)
        for k, w in zb.items():
            n = po_iri.get(k) or next((nn for ii, nn in po_iri.items() if urllib.parse.unquote(ii) == urllib.parse.unquote(k)), None)
            if not n or not w.get("body"):
                continue
            body = w["body"]; nb = [c for c in body if c != "#ffffff"]
            g = nb[0] if nb else body[0]
            dr = next((c for c in w.get("shorts", []) + body if c != g), None)
            d[n]["barwy"] = [g] + ([dr] if dr else []); d[n]["zrodloBarw"] = "dbpedia"
        log(f"  {min(i + 60, len(do))}/{len(do)} · z barwami {sum(1 for v in d.values() if v.get('barwy'))}")
    json.dump(d, open(PLIK, "w"), ensure_ascii=False, indent=0, sort_keys=True)


if __name__ == "__main__":
    main()
