"""Grzeczne pobieranie dla pipeline'u karier (scripts/kariery/pobieranie).

Zasady (wspólne zasady projektu): uczciwy User-Agent, osobne odstępy na host, pamięć podręczna (gzip) w
scripts/kariery/.cache/ (gitignorowana), Retry-After przy 429/503 (czekamy — nie obchodzimy limitu), 403/WAF/captcha =
host pomijany do końca przebiegu. Bez udawania przeglądarki, bez proxy/readerów, bez logowania.

Strony 90minut.pl pobrane wcześniej przez scripts/budowa-realna (te same adresy) są czytane z tamtej pamięci
podręcznej tylko do odczytu — żeby nie pytać serwisu drugi raz o to samo.
"""
from __future__ import annotations

import gzip, hashlib, json, os, sys, time, urllib.error, urllib.parse, urllib.request

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "..", "..", ".."))
CACHE = os.path.join(KAT, "..", ".cache")
BR_90 = os.path.join(GRA, "scripts", "budowa-realna", ".cache", "90minut")       # ligi-90minut.py: sha1(ścieżka)[:20].html
BR_90B = os.path.join(GRA, "scripts", "budowa-realna", "cache", "www.90minut.pl")  # ekstraklasa.py: sha1(url+\0+post).gz
UA = "DziewiatkaKariery/1.0 (hobbystyczna gra menedzerska; dane karier pilkarzy; pamiec podreczna, niska czestotliwosc)"
ODSTEP = {"www.90minut.pl": 1.6, "pl.wikipedia.org": 2.0, "en.wikipedia.org": 2.0, "www.wikidata.org": 2.0,
          "query.wikidata.org": 2.5}
_ost: dict[str, float] = {}
ZABLOKOWANE: set[str] = set()
STAT = {"siec": 0, "cache": 0, "bledy": 0}
TYLKO_CACHE = "--offline" in sys.argv


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def _plik(url: str, post: bytes | None) -> str:
    host = urllib.parse.urlsplit(url).hostname or "x"
    return os.path.join(CACHE, host, hashlib.sha1(url.encode() + b"\0" + (post or b"")).hexdigest() + ".gz")


def _z_budowy_realnej(url: str, post: bytes | None) -> bytes | None:
    u = urllib.parse.urlsplit(url)
    if u.hostname != "www.90minut.pl":
        return None
    if post is None:
        sc = u.path + ("?" + u.query if u.query else "")
        p = os.path.join(BR_90, hashlib.sha1(sc.encode()).hexdigest()[:20] + ".html")
        if os.path.exists(p):
            return open(p, "rb").read()  # zapisane już jako UTF-8
    p = os.path.join(BR_90B, hashlib.sha1(url.encode() + b"\0" + (post or b"")).hexdigest() + ".gz")
    if os.path.exists(p):
        with gzip.open(p, "rb") as f:
            return f.read().decode("iso-8859-2", errors="replace").encode("utf-8")
    return None


def pobierz(url: str, post: bytes | None = None, kodowanie: str = "utf-8", naglowki: dict | None = None) -> str | None:
    """Tekst odpowiedzi (z pamięci podręcznej albo z sieci) albo None (404/blokada/błąd)."""
    plik = _plik(url, post)
    if os.path.exists(plik):
        STAT["cache"] += 1
        with gzip.open(plik, "rb") as f:
            return f.read().decode("utf-8", errors="replace")
    b = _z_budowy_realnej(url, post)
    if b is not None:
        STAT["cache"] += 1
        return b.decode("utf-8", errors="replace")
    host = urllib.parse.urlsplit(url).hostname or ""
    if TYLKO_CACHE or host in ZABLOKOWANE:
        return None
    for proba in range(8):
        dt = time.time() - _ost.get(host, 0)
        odstep = ODSTEP.get(host, 2.0)
        if dt < odstep:
            time.sleep(odstep - dt)
        _ost[host] = time.time()
        h = {"User-Agent": UA, "Accept-Encoding": "identity", **(naglowki or {})}
        if post is not None:
            h.setdefault("Content-Type", "application/x-www-form-urlencoded")
        try:
            STAT["siec"] += 1
            with urllib.request.urlopen(urllib.request.Request(url, data=post, headers=h), timeout=60) as r:
                surowe = r.read()
            tekst = surowe.decode(kodowanie, errors="replace")
            os.makedirs(os.path.dirname(plik), exist_ok=True)
            with gzip.open(plik, "wb") as f:
                f.write(tekst.encode("utf-8"))
            return tekst
        except urllib.error.HTTPError as e:
            if e.code in (429, 503, 502, 504):
                ra = e.headers.get("Retry-After", "")
                czekaj = int(ra) if ra.isdigit() else 20 * (proba + 1)
                czekaj = min(czekaj + 2 * proba, 300)
                ODSTEP[host] = min(10.0, ODSTEP.get(host, 2.0) * 1.3)  # zwalniamy na stałe w tym przebiegu
                log(f"[limit] {e.code} {host} — czekam {czekaj} s (odstęp teraz {ODSTEP[host]:.1f} s)")
                time.sleep(czekaj)
                continue
            if e.code == 404:
                return None
            if e.code in (403, 405, 401):
                log(f"[blokada] {e.code} {host} — host pomijany (nie obchodzimy zabezpieczeń)")
                ZABLOKOWANE.add(host)
                return None
            STAT["bledy"] += 1
            log(f"[błąd] {e.code} {url}")
        except Exception as e:  # noqa: BLE001 — sieć: ponów z przerwą
            STAT["bledy"] += 1
            log(f"[błąd] {url}: {e}")
        time.sleep(5 * (proba + 1))
    return None


def pobierz_json(url: str, post: bytes | None = None, naglowki: dict | None = None):
    t = pobierz(url, post, naglowki=naglowki)
    if not t:
        return None
    try:
        return json.loads(t)
    except ValueError:
        # zła odpowiedź nie powinna zostać w pamięci podręcznej
        try:
            os.remove(_plik(url, post))
        except OSError:
            pass
        return None


def sparql(zapytanie: str):
    body = urllib.parse.urlencode({"query": zapytanie}).encode()
    d = pobierz_json("https://query.wikidata.org/sparql", post=body, naglowki={"Accept": "application/sparql-results+json"})
    return d["results"]["bindings"] if d else None


def wiki_api(jez: str, params: dict):
    q = {**params, "format": "json", "formatversion": "2"}
    return pobierz_json(f"https://{jez}.wikipedia.org/w/api.php?" + urllib.parse.urlencode(q))
