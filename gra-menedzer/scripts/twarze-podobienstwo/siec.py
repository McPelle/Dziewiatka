"""Grzeczne pobieranie stron (twarze-podobienstwo): uczciwy User-Agent, odstępy między zapytaniami do jednego hosta,
pamięć podręczna (gzip) w katalogu cache/ (gitignorowany). Blokad (403/429/Cloudflare/captcha) NIE obchodzimy —
zwracamy None i notujemy host jako zablokowany. Bez podszywania się pod przeglądarkę, bez proxy/readerów, bez -k.
"""
from __future__ import annotations

import gzip, hashlib, os, sys, time, urllib.error, urllib.parse, urllib.request

KATALOG = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(KATALOG, "cache")
UA = "DziewiatkaTwarzePodobienstwo/1.0 (gra hobbystyczna: cechy wygladu z publicznych danych tekstowych, bez zdjec; zapytania z opoznieniem i pamiecia podreczna)"
ODSTEP = {"query.wikidata.org": 2.0, "www.wikidata.org": 1.0, "pl.wikipedia.org": 4.0, "en.wikipedia.org": 4.0}
PROBY = 6  # 429/503 z Retry-After ≤ 120 s: czekamy tyle, ile serwer prosi (wspólne IP z innymi skryptami)
ODSTEP_DOMYSLNY = 1.5
_ostatnio: dict[str, float] = {}
ZABLOKOWANE: set[str] = set()
STAT = {"siec": 0, "cache": 0, "bledy": 0}


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def _klucz(url: str, post: bytes | None) -> str:
    return hashlib.sha1(url.encode() + b"\0" + (post or b"")).hexdigest()


def pobierz(url: str, post: bytes | None = None, kodowanie: str = "utf-8", odswiez: bool = False) -> str | None:
    """GET (albo POST z gotowym ciałem) z pamięcią podręczną. Zwraca tekst albo None (błąd/blokada)."""
    host = urllib.parse.urlsplit(url).hostname or ""
    plik = os.path.join(CACHE, host, _klucz(url, post) + ".gz")
    if not odswiez and os.path.exists(plik):
        STAT["cache"] += 1
        with gzip.open(plik, "rb") as f:
            return f.read().decode(kodowanie, errors="replace")
    if host in ZABLOKOWANE:
        return None
    for proba in range(PROBY):
        dt = time.time() - _ostatnio.get(host, 0)
        odstep = ODSTEP.get(host, ODSTEP_DOMYSLNY)
        if dt < odstep:
            time.sleep(odstep - dt)
        _ostatnio[host] = time.time()
        naglowki = {"User-Agent": UA, "Accept-Language": "pl,en;q=0.5"}
        if post is not None:
            naglowki["Content-Type"] = "application/x-www-form-urlencoded"
        try:
            STAT["siec"] += 1
            req = urllib.request.Request(url, data=post, headers=naglowki)
            with urllib.request.urlopen(req, timeout=40) as r:
                b = r.read()
            os.makedirs(os.path.dirname(plik), exist_ok=True)
            with gzip.open(plik, "wb") as f:
                f.write(b)
            return b.decode(kodowanie, errors="replace")
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and proba < PROBY - 1:
                ra = e.headers.get("Retry-After", "")
                czekaj = max(int(ra) if ra.isdigit() else 30 * (proba + 1), 5 * (proba + 1))
                if czekaj <= 120:  # uszanuj limit serwera: poczekaj i spróbuj jeszcze raz (to nie jest obchodzenie)
                    log(f"[limit] {e.code} {host} — czekam {czekaj} s")
                    ODSTEP[host] = max(ODSTEP.get(host, ODSTEP_DOMYSLNY), 6.0)
                    time.sleep(czekaj)
                    continue
            if e.code in (403, 429, 503):
                log(f"[blokada] {e.code} {host} — pomijam host (nie obchodzimy blokad)")
                ZABLOKOWANE.add(host)
                return None
            if e.code == 404:
                return None
            STAT["bledy"] += 1
        except Exception as e:  # noqa: BLE001 — sieć: ponów z przerwą
            STAT["bledy"] += 1
            log(f"[błąd] {url}: {e}")
        time.sleep(5 * (proba + 1))
    return None
