"""Trzeci komplet z pola kadr A z innych wersji językowych Wikipedii (fr, it, es, pt, de, nl, ca — te same pola szablonu
Football kit z sufiksem 3: pattern_la3/body3/…, es: color_cuerpo3, pt: corpo3). Tylko dla krajów, którym en.wikipedia
i inne_wiki.json nie dały trzeciego kompletu. Artykuły przez langlinks en.wikipedii (partie po 40),
wikitekst partiami po 40 tytułów — kilkadziesiąt zapytań łącznie, cache .dane/cache (moduł wiki.py).
Uczciwie: przy 429 / 503 NIE ponawiamy — zapisujemy, co mamy, i kończymy (bez obchodzenia limitów).
Wyjście: .dane/trzeci.json {kod: {"kit": {...pola Football kit...}, "zrodlo": url}}.
Kraje bez trzeciego kompletu w żadnym źródle: buduj.py generuje komplet rezerwowy z barw flagi (oznaczony `generowany`).
Uruchomienie: python3 -I trzeci_stroj.py"""
import hashlib, json, os, sys, time, urllib.error, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import wiki, B
from kraje_rz import kraje
import inne_wiki


class Limit(Exception):
    pass


def pobierz_raz(url, dane=None, json_=True, ttl=None):
    """Jak wiki.pobierz (ten sam klucz cache), ale bez ponawiania przy 429/503 — wycofanie się z serwisu."""
    p = os.path.join(wiki.KAT, hashlib.sha1((url + (dane or "")).encode()).hexdigest())
    if os.path.exists(p):
        b = open(p, "rb").read()
        return json.loads(b) if json_ else b.decode("utf-8", "replace")
    czek = wiki._ost[0] + 1.5 - time.time()
    if czek > 0:
        time.sleep(czek)
    wiki._ost[0] = time.time()
    req = urllib.request.Request(url, data=dane.encode() if dane else None, headers={"User-Agent": wiki.UA, "Accept-Encoding": "identity"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            b = r.read()
    except urllib.error.HTTPError as e:
        if e.code in (429, 503):
            raise Limit(f"{e.code} {url[:90]}")
        if e.code == 404:
            return None
        raise
    open(p, "wb").write(b)
    return json.loads(b) if json_ else b.decode("utf-8", "replace")


wiki.pobierz = pobierz_raz   # api()/wikitekst() wołają pobierz po nazwie modułu
P = json.load(open(f"{B}/parsed.json"))
ART = json.load(open(f"{B}/artykuly.json"))
IW = json.load(open(f"{B}/inne_wiki.json")) if os.path.exists(f"{B}/inne_wiki.json") else {}
JEZ = ("fr", "it", "es", "pt", "de", "nl", "ca")
WYJ = f"{B}/trzeci.json"


def main():
    wyn = json.load(open(WYJ)) if os.path.exists(WYJ) else {}
    braki = {}
    for k in kraje():
        kod = k["kod"]
        a = (P.get(kod) or {}).get("kat", {}).get("A", {})
        if "3" in (a.get("kity") or {}) or "3" in ((IW.get(kod) or {}).get("kity") or {}) or kod in wyn:
            continue
        q = (ART.get(k["art"]) or {}).get("qid")
        if q:
            braki[q] = kod
    print("kraje bez trzeciego kompletu (do sprawdzenia):", len(braki), flush=True)
    try:
        sl = {}
        art = {q: next(a for a, v in ART.items() if v.get("qid") == q) for q in braki}
        qs = list(braki)
        for i in range(0, len(qs), 40):   # langlinks z en.wikipedii (bez Wikidanych)
            cz = {art[q]: q for q in qs[i:i + 40]}
            d = wiki.api({"action": "query", "prop": "langlinks", "lllimit": "max", "redirects": "1", "titles": "|".join(cz)})
            mapa = {t: t for t in cz}
            for n in d["query"].get("normalized", []) + d["query"].get("redirects", []):
                for kk_, v in list(mapa.items()):
                    if v == n["from"]:
                        mapa[kk_] = n["to"]
            strony = {s_["title"]: s_ for s_ in d["query"]["pages"]}
            for t, q in cz.items():
                sl[q] = {f"{l['lang']}wiki": l["title"] for l in (strony.get(mapa[t]) or {}).get("langlinks", [])}
        zostalo = dict(braki)
        for jez in JEZ:
            tyt = {sl.get(q, {}).get(f"{jez}wiki"): q for q in zostalo if sl.get(q, {}).get(f"{jez}wiki")}
            if not tyt:
                continue
            host = f"{jez}.wikipedia.org"
            tx = wiki.wikitekst(list(tyt), host)
            for t, q in tyt.items():
                cel, w, _ = tx.get(t) or (t, "", None)
                kk = inne_wiki.kity(inne_wiki.infobox(w or ""))
                if "3" in kk and kk["3"].get("body"):
                    kod = zostalo.pop(q)
                    wyn[kod] = {"kit": kk["3"], "zrodlo": f"https://{host}/wiki/" + cel.replace(" ", "_")}
                    print(kod, jez, kk["3"].get("body"), flush=True)
            print(f"{jez}: zostało {len(zostalo)}", flush=True)
    except Limit as e:
        print("LIMIT — wycofuję się (bez ponawiania):", e, flush=True)
    json.dump(wyn, open(WYJ, "w"), ensure_ascii=False, indent=0)
    print("trzecie komplety z innych Wikipedii:", len(wyn))


if __name__ == "__main__":
    main()
