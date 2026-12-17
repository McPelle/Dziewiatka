"""Paczka P4 — wspólne pobieranie: ogólny User-Agent (bez danych osobowych), pamięć podręczna (.dane/cache, poza repo),
odstęp ≥ 1 s na host (SPARQL Wikidanych: 1 zapytanie/s), przy 429 — KONIEC (wyjątek Stop, bez ponawiania i obchodzenia),
przy 5xx krótkie ponowienie. Bez udawania przeglądarki, proxy, logowania, captchy; bez Google/Facebooka/Instagrama."""
from __future__ import annotations

import gzip, hashlib, json, os, sys, time, urllib.error, urllib.parse, urllib.request

KAT = os.path.dirname(os.path.abspath(__file__))
DANE = os.path.join(KAT, ".dane")
CACHE = os.path.join(DANE, "cache")
UA = "DziewiatkaDane/1.0 (gra hobbystyczna - menedzer pilkarski; niski ruch, pamiec podreczna)"
ODSTEP = float(os.environ.get("P4_ODSTEP", "1.1"))
_ost: dict[str, float] = {}


class Stop(Exception):
    """Serwer odpowiedział 429 (limit) — przerywamy przebieg, nie obchodzimy limitu."""


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def _plik(url: str) -> str:
    h = hashlib.sha1(url.encode()).hexdigest()
    return os.path.join(CACHE, h[:2], h + ".gz")


def pobierz(url: str, cache=True, naglowki: dict | None = None, odstep: float | None = None) -> bytes | None:
    """Treść (z pamięci, jeśli była) albo None (404/410/trwały błąd). 429 → Stop."""
    p = _plik(url)
    if cache and os.path.exists(p):
        with gzip.open(p, "rb") as f:
            b = f.read()
        return None if b == b"__404__" else b
    host = urllib.parse.urlparse(url).netloc
    for proba in range(3):
        dt = time.time() - _ost.get(host, 0)
        o = ODSTEP if odstep is None else odstep
        if dt < o:
            time.sleep(o - dt)
        _ost[host] = time.time()
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip", **(naglowki or {})})
            with urllib.request.urlopen(req, timeout=90) as r:
                b = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    b = gzip.decompress(b)
            if cache:
                os.makedirs(os.path.dirname(p), exist_ok=True)
                with gzip.open(p, "wb") as f:
                    f.write(b)
            return b
        except urllib.error.HTTPError as e:
            if e.code == 429:
                raise Stop(f"429 {host} — koniec przebiegu (bez obchodzenia limitu): {url[:120]}")
            if e.code in (404, 410):
                if cache:
                    os.makedirs(os.path.dirname(p), exist_ok=True)
                    with gzip.open(p, "wb") as f:
                        f.write(b"__404__")
                return None
            if e.code in (500, 502, 503, 504):
                time.sleep(10 * (proba + 1)); continue
            log(f"[błąd] HTTP {e.code} {url[:120]}"); return None
        except Exception as e:  # noqa
            log(f"[błąd] {type(e).__name__} {e} {url[:100]}"); time.sleep(5 * (proba + 1))
    return None


def sparql(zapytanie: str) -> list[dict]:
    """query.wikidata.org — 1 zapytanie/s (odstęp 1,1 s), wynik w pamięci podręcznej."""
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": zapytanie, "format": "json"})
    b = pobierz(url, naglowki={"Accept": "application/sparql-results+json"}, odstep=max(ODSTEP, 1.1))
    if not b:
        return []
    try:
        return json.loads(b)["results"]["bindings"]
    except Exception:
        os.remove(_plik(url)); return []


def api(host: str, **p) -> dict | None:
    """MediaWiki API (host np. 'pl.wikipedia.org', 'commons.wikimedia.org'), formatversion=2."""
    p = {"format": "json", "formatversion": "2", "maxlag": "5", **p}
    url = f"https://{host}/w/api.php?" + urllib.parse.urlencode(sorted(p.items()))
    b = pobierz(url)
    if not b:
        return None
    try:
        d = json.loads(b)
    except Exception:
        os.remove(_plik(url)); return None
    if "error" in d:
        os.remove(_plik(url))
        return None
    return d


def q(x: dict, k: str) -> str | None:
    v = x.get(k, {}).get("value")
    return v.rsplit("/", 1)[-1] if v and v.startswith("http://www.wikidata.org/entity/") else v
