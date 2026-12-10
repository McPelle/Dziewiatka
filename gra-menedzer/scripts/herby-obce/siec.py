"""Wspólne pobieranie dla scripts/herby-obce: uczciwy User-Agent, pamięć podręczna (.dane/cache), odstępy między
zapytaniami, przy 429/503 coraz dłuższe czekanie (Retry-After, ale nie krócej niż 10, 20, 40… s). Blokad nie obchodzimy:
po serii odmów skrypt przerywa, a pamięć podręczna zostaje — wystarczy uruchomić ponownie."""
from __future__ import annotations

import gzip, hashlib, json, os, sys, time, urllib.error, urllib.parse, urllib.request

KAT = os.path.dirname(os.path.abspath(__file__))
DANE = os.path.join(KAT, ".dane")
CACHE = os.path.join(DANE, "cache")
UA = "DziewiatkaHerbyObce/1.0 (polska gra hobbystyczna - menedzer pilkarski; herby klubow z Wikipedii; pamiec podreczna i odstepy)"
ODSTEP = {"api": float(os.environ.get("ODSTEP_API", "1.2")), "plik": float(os.environ.get("ODSTEP_PLIK", "1.5"))}
_ost = {"api": 0.0, "plik": 0.0}
_odmowy = [0]
_pominiete: list[str] = []


class Przerwij(Exception):
    pass


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def _klucz(url: str) -> str:
    return os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest()[:2], hashlib.sha1(url.encode()).hexdigest() + ".gz")


def pobierz(url: str, rodzaj="api", cache=True) -> bytes | None:
    """Zwraca treść (z pamięci, jeśli była) albo None (404 / trwały błąd)."""
    plik = _klucz(url)
    if cache and os.path.exists(plik):
        with gzip.open(plik, "rb") as f:
            b = f.read()
        return None if b == b"__404__" else b
    czekaj = 10
    for proba in range(9):
        dt = time.time() - _ost[rodzaj]
        if dt < ODSTEP[rodzaj]:
            time.sleep(ODSTEP[rodzaj] - dt)
        _ost[rodzaj] = time.time()
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip"})
            with urllib.request.urlopen(req, timeout=60) as r:
                b = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    b = gzip.decompress(b)
            _odmowy[0] = 0
            if cache:
                os.makedirs(os.path.dirname(plik), exist_ok=True)
                with gzip.open(plik, "wb") as f:
                    f.write(b)
            return b
        except urllib.error.HTTPError as e:
            if e.code in (429, 503, 502, 504):
                _odmowy[0] += 1
                if e.code == 429 and os.environ.get("HERBY_429") == "stop":  # tryb ostrożny: pierwsza odmowa = koniec (bez ponawiania)
                    raise Przerwij(f"429 {url[:90]} — wycofuję się (HERBY_429=stop), uruchom ponownie później")
                if _odmowy[0] > 40:
                    raise Przerwij(f"seria odmów ({e.code}) — przerywam, uruchom ponownie później")
                ra = e.headers.get("Retry-After", "")
                cz = max(int(ra) if ra.isdigit() else 0, czekaj)
                log(f"[limit] {e.code} {url[:90]} — czekam {cz} s")
                if rodzaj == "plik" and proba >= 2:
                    _pominiete.append(url); return None  # ten plik później (kolejne uruchomienie) — nie blokujemy reszty
                time.sleep(min(cz, 300)); czekaj = min(czekaj * 2, 300); continue
            if e.code in (404, 410):
                if cache:
                    os.makedirs(os.path.dirname(plik), exist_ok=True)
                    with gzip.open(plik, "wb") as f:
                        f.write(b"__404__")
                return None
            log(f"[błąd] HTTP {e.code} {url[:120]}"); return None
        except Exception as e:  # noqa
            log(f"[błąd] {e} {url[:100]}"); time.sleep(5 * (proba + 1))
    return None


def api(wiki: str, **p) -> dict | None:
    """MediaWiki API (wiki = 'en.wikipedia', 'commons.wikimedia', 'www.wikidata' …), formatversion=2."""
    p = {"format": "json", "formatversion": "2", "maxlag": "5", **p}
    url = f"https://{wiki}.org/w/api.php?" + urllib.parse.urlencode(sorted(p.items()))
    b = pobierz(url, "api")
    if b is None:
        return None
    try:
        d = json.loads(b)
    except Exception:
        os.remove(_klucz(url)); return None
    if "error" in d and d["error"].get("code") == "maxlag":
        os.remove(_klucz(url)); time.sleep(10); return api(wiki, **{k: v for k, v in p.items() if k not in ("format", "formatversion")})
    return d


def wczytaj(n: str, dom=None):
    f = os.path.join(DANE, n)
    return json.load(open(f)) if os.path.exists(f) else ({} if dom is None else dom)


def zapisz(n: str, d):
    os.makedirs(DANE, exist_ok=True)
    f = os.path.join(DANE, n)
    json.dump(d, open(f + ".tmp", "w"), ensure_ascii=False)
    os.replace(f + ".tmp", f)
