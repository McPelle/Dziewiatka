"""Grzeczne zapytania do Wikimedia Commons (#1162 C — naszywki rozgrywek reprezentacji).
Uczciwy User-Agent, pamięć podręczna, odstęp ≥ 6 s, przy 429 — koniec (bez obchodzenia limitu).
Użycie:
  python3 -I scripts/naszywki/commons_reprezentacje.py szukaj "UEFA Euro 2028 logo" [...]
  python3 -I scripts/naszywki/commons_reprezentacje.py info "File:Nazwa.svg" [...]
  python3 -I scripts/naszywki/commons_reprezentacje.py pobierz "File:Nazwa.svg" KATALOG_DOCELOWY [szerokosc_px]
Pamięć: $NASZYWKI_CACHE (domyślnie /tmp/naszywki_commons_cache)."""
import hashlib, json, os, sys, time, urllib.parse, urllib.request

UA = "DziewiatkaNaszywki/1.0 (gra hobbystyczna; licencje plikow logo; zapytania z opoznieniem)"
API = "https://commons.wikimedia.org/w/api.php"
CACHE = os.environ.get("NASZYWKI_CACHE", "/tmp/naszywki_commons_cache")
ODSTEP = float(os.environ.get("NASZYWKI_ODSTEP", "12"))
_ost = [0.0]

def _get(url: str) -> bytes:
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest())
    if os.path.exists(p):
        return open(p, "rb").read()
    czekaj = ODSTEP - (time.time() - _ost[0])
    if czekaj > 0: time.sleep(czekaj)
    _ost[0] = time.time()
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for proba in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r: dane = r.read()
            break
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            ra = int(e.headers.get("Retry-After") or 60)
            if proba == 2: print(f"429 (limit) — przerywam, Retry-After={ra}", file=sys.stderr); sys.exit(3)
            # szanujemy limit: czekamy dokładnie tyle, ile serwer każe (+ zapas), bez zmiany tożsamości/trasy
            print(f"429 — czekam {ra + 10} s zgodnie z Retry-After", file=sys.stderr); time.sleep(ra + 10)
    open(p, "wb").write(dane)
    return dane

def api(**kw) -> dict:
    kw.update(format="json", formatversion="2")
    return json.loads(_get(API + "?" + urllib.parse.urlencode(kw)))

def szukaj(q: str):
    d = api(action="query", list="search", srsearch=q, srnamespace="6", srlimit="15")
    for x in d["query"]["search"]: print(x["title"])

def info(t: str, szer: int | None = None) -> dict:
    kw = dict(action="query", titles=t, prop="imageinfo", iiprop="url|extmetadata|size|mime")
    if szer: kw["iiurlwidth"] = str(szer)
    d = api(**kw)
    s = d["query"]["pages"][0]
    if "imageinfo" not in s: return {"tytul": t, "brak": True}
    ii = s["imageinfo"][0]; m = ii.get("extmetadata", {})
    g = lambda k: (m.get(k) or {}).get("value", "")
    return {"tytul": t, "url": ii["url"], "miniatura": ii.get("thumburl"), "strona": ii.get("descriptionurl"), "mime": ii.get("mime"),
            "wymiary": f"{ii.get('width')}x{ii.get('height')}", "licencja": g("LicenseShortName"), "autor": g("Artist")[:200], "ograniczenia": g("Restrictions"), "kategorie": g("Categories")[:300]}

if __name__ == "__main__":
    cmd, *arg = sys.argv[1:]
    if cmd == "szukaj":
        for q in arg: print("##", q); szukaj(q)
    elif cmd == "info":
        for t in arg: print(json.dumps(info(t), ensure_ascii=False))
    elif cmd == "pobierz":
        t, kat = arg[0], arg[1]; szer = int(arg[2]) if len(arg) > 2 else 600
        i = info(t, szer); print(json.dumps(i, ensure_ascii=False))
        u = i.get("miniatura") or i["url"]
        os.makedirs(kat, exist_ok=True)
        nazwa = os.path.join(kat, urllib.parse.unquote(u.rsplit("/", 1)[1]))
        open(nazwa, "wb").write(_get(u)); print("zapisano", nazwa)
