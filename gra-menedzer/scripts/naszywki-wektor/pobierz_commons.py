#!/usr/bin/env python3
"""Pobieranie znaków rozgrywek z Wikimedia Commons (API, uczciwy User-Agent, pamięć podręczna, odstępy, ponowienia po 429).

Użycie:
  python3 -I scripts/naszywki-wektor/pobierz_commons.py szukaj "UEFA Europa League logo" [...]
  python3 -I scripts/naszywki-wektor/pobierz_commons.py pobierz "File:UEFA Champions League logo no text.svg" [...]
Pliki → <scratchpad>/naszywki_puchary/commons/ (+ opis licencji .json). Nie obchodzi blokad: przy 429 czeka i ponawia.
"""
import hashlib, json, os, sys, time, urllib.parse, urllib.request

KAT = os.environ.get("COMMONS_KAT", os.environ.get("DZ_SCRATCH", "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/naszywki_puchary/commons")
UA = "Dziewiatka-gra/1.0 (gra-menedzer, badania naszywek; skrypt scripts/naszywki-wektor/pobierz_commons.py)"
API = "https://commons.wikimedia.org/w/api.php"
os.makedirs(KAT, exist_ok=True)


def get(url, binarny=False, proby=6):
    for i in range(proby):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                b = r.read(); time.sleep(3); return b if binarny else b.decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code in (429, 503): time.sleep(20 * (i + 1)); continue
            raise
    raise RuntimeError("limit zapytań — spróbuj później: " + url)


def api(**p):
    p.update(format="json", formatversion="2")
    klucz = os.path.join(KAT, "api_" + hashlib.sha1(json.dumps(p, sort_keys=True).encode()).hexdigest()[:16] + ".json")
    if os.path.exists(klucz): return json.load(open(klucz))
    d = json.loads(get(API + "?" + urllib.parse.urlencode(p))); json.dump(d, open(klucz, "w")); return d


def szukaj(q):
    d = api(action="query", list="search", srnamespace=6, srlimit=15, srsearch=q)
    return [x["title"] for x in d.get("query", {}).get("search", [])]


def pobierz(tytul):
    d = api(action="query", prop="imageinfo", iiprop="url|extmetadata|size", titles=tytul)
    st = d["query"]["pages"][0]
    if "imageinfo" not in st: print("brak:", tytul); return None
    ii = st["imageinfo"][0]; nazwa = tytul.split(":", 1)[1].replace(" ", "_")
    cel = os.path.join(KAT, nazwa)
    if not os.path.exists(cel): open(cel, "wb").write(get(ii["url"], binarny=True))
    meta = {k: v.get("value") for k, v in ii.get("extmetadata", {}).items() if k in ("LicenseShortName", "Artist", "Credit", "UsageTerms")}
    json.dump({"tytul": tytul, "url": ii["url"], **meta}, open(cel + ".json", "w"), ensure_ascii=False, indent=1)
    print(cel, meta.get("LicenseShortName")); return cel


if __name__ == "__main__":
    tryb, *arg = sys.argv[1:]
    for a in arg:
        if tryb == "szukaj": print("==", a); [print("  ", t) for t in szukaj(a)]
        else: pobierz(a)
