"""Oficjalne strony klubów I i II ligi, które podają wzrost/wagę w zwykłym HTML (bez JS, bez logowania).

Każda funkcja zwraca listę rekordów {nazwa, data (DD.MM.RRRR lub None), wiek (lub None), w, k, url}.
Dopasowanie do kadry gry robi ligi-90minut.py (data urodzenia + nazwisko; gdy strona nie podaje daty —
nazwisko + imię + zgodny wiek). Pobieranie: siec.py (wspólny moduł budowy-realnej: uczciwy UA, odstępy, cache).

Sprawdzone i pominięte (stan 12.2026): lechia.pl, stalmielec.com, uniaskierniewice.pl, wartapoznan.pl,
hutnikkrakow.pl, gkstychy.info, termalica.pl, chrobry-glogow.pl, poloniabytom.com.pl, rekord.com.pl,
podhalenowytarg.pl, zawiszabydgoszcz.pl — brak wzrostu/wagi w HTML albo brak kadry; odraopole.pl — 403
(nie obchodzimy); miedzlegnica.eu, ruchchorzow.com.pl, resovia.pl, chojniczanka.pl, zniczpruszkow.pl,
olimpiagrudziadz.pl, aviaswidnik.pl — niedostępne z tej sieci.
"""
from __future__ import annotations

import html as _html
import re
import urllib.parse

import siec

MIESIACE = {"stycznia": 1, "lutego": 2, "marca": 3, "kwietnia": 4, "maja": 5, "czerwca": 6, "lipca": 7,
            "sierpnia": 8, "września": 9, "października": 10, "listopada": 11, "grudnia": 12}


def _tekst(h: str) -> str:
    t = re.sub(r"<script.*?</script>|<style.*?</style>", " ", h, flags=re.S)
    t = _html.unescape(re.sub(r"<[^>]+>", " | ", t))
    return re.sub(r"(\s*\|\s*)+", " | ", re.sub(r"\s+", " ", t))


def _data_slowna(s: str) -> str | None:
    m = re.search(r"(\d{1,2}) (\w+) (\d{4})", s)
    if m and m[2] in MIESIACE:
        return f"{int(m[1]):02d}.{MIESIACE[m[2]]:02d}.{m[3]}"
    return None


def _int(m, i=1):
    return int(m[i]) if m and m[i] else None


def podbeskidzie(_kadra):
    """tspodbeskidzie.pl — kadra w jednym HTML; dane w atrybutach data-name / data-text."""
    url = "https://tspodbeskidzie.pl/druzyny/i-druzyna/kadra"
    h = siec.pobierz(url)
    out = []
    for nazwa, txt in re.findall(r'data-name="([^"]+)"[^>]*?data-text="([^"]*)"', h or ""):
        t = _tekst(_html.unescape(txt))
        m = re.search(r"WZROST/WAGA:\s*\|?\s*(\d{3})?\s*cm\s*/\s*(\d{2,3})?\s*kg", t, re.I)
        out.append({"nazwa": _html.unescape(nazwa), "data": _data_slowna((re.search(r"DATA URODZENIA:\s*\|?\s*([^|]+)", t) or [None, ""])[1]),
                    "wiek": None, "w": _int(m, 1), "k": _int(m, 2), "url": url})
    return out


NIEPARSOWANE: list[str] = []  # profile pobrane, ale bez rozpoznanych danych (do raportu/diagnozy)


def _profile(lista_url: str, wzorzec: str, kadra, parser):
    """Pobiera listę, wybiera profile, których slug zawiera nazwisko z kadry gry, i parsuje każdy."""
    h = siec.pobierz(lista_url) or ""
    nazw = {t for r in kadra for t in _slug(r[1]).split("-") if len(t) >= 3}
    out = []
    for link in sorted(set(re.findall(wzorzec, h))):
        url = urllib.parse.urljoin(lista_url, link)
        if not (set(_slug(urllib.parse.urlsplit(url).path.split("~")[0]).split("-")) & nazw):
            continue
        p = siec.pobierz(url)
        NIEPARSOWANE.append(url)
        if p:
            r = parser(_tekst(p))
            if r:
                NIEPARSOWANE.pop()
            if r:
                r["url"] = url
                out.append(r)
    return out


def _slug(s: str) -> str:
    import unicodedata
    s = s.replace("ł", "l").replace("Ł", "L")
    s = "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def stal_rzeszow(kadra):
    def parse(t):
        m = re.search(r"\| ([^|]+) \| # \|.*?Wzrost \| (\d{3}) \|.*?Waga \| (\d{2,3}) \| Data urodzenia \| ([^|]+)", t)
        if not m:
            m2 = re.search(r"\| ([^|]+) \| # \|.*?Data urodzenia \| ([^|]+)", t)
            return None if not m2 else None
        return {"nazwa": m[1].strip(), "data": _data_slowna(m[4]), "wiek": None, "w": int(m[2]), "k": int(m[3])}
    return _profile("https://stalrzeszow.pl/druzyna/pierwsza-druzyna/", r'href="(https://stalrzeszow\.pl/zawodnicy/[^"/]+/)"', kadra, parse)


def gornik_leczna(kadra):
    def parse(t):
        m = re.search(r"\| ([^|]+) \| \1 \| [^|]+ \|(?: \d+ \|)? Wzrost \| Waga \| Data urodzenia \| (?:(\d{3}) cm \| )?(?:(\d{2,3}) kg \| )?(\d{4})-(\d{2})-(\d{2})", t)
        if not m:
            return None
        return {"nazwa": m[1], "data": f"{m[6]}.{m[5]}.{m[4]}", "wiek": None, "w": _int(m, 2), "k": _int(m, 3)}
    return _profile("https://gornikleczna.pl/players/23", r'href="(https://gornikleczna\.pl/players/[a-z0-9-]+/\d+)"', kadra, parse)


def sokol_kleczew(kadra):
    def parse(t):
        m = re.search(r"\| (?:\d+ \| )?(?:Bramkarz|Obrońca|Pomocnik|Napastnik) \| ([^|]+) \| ([^|]+) \| DATA URODZENIA \| (\d{2}\.\d{2}\.\d{4}) \| WZROST I WAGA \| (?:(\d{3}) ?cm)? ?/? ?(?:(\d{2,3}) ?kg)?", t)
        if not m:
            return None
        return {"nazwa": f"{m[1]} {m[2]}", "data": m[3], "wiek": None, "w": _int(m, 4), "k": _int(m, 5)}
    return _profile("https://sokolkleczew.pl/kadra", r'href="(https://sokolkleczew\.pl/zawodnicy/[^"/]+/)"', kadra, parse)


def sandecja(kadra):
    def parse(t):
        m = re.search(r"\| (\w[^|]*?) \| Data urodzenia \| (\d{2})-(\d{2})-(\d{4})[^|]*\|.*?Wzrost i waga \| (?:(\d{3}) cm /)? ?(?:(\d{2,3}) kg)?", t)
        if m:
            return {"nazwa": m[1], "data": f"{m[2]}.{m[3]}.{m[4]}", "wiek": None, "w": _int(m, 5), "k": _int(m, 6)}
        # profil bez daty urodzenia → dopasowanie po pełnym imieniu i nazwisku (w obrębie kadry klubu)
        m = re.search(r"\| \d+ \| (\w[^|]*?) \| (?:[A-Z]{2} \| )?Wzrost i waga \| (?:(\d{3}) cm /)? ?(?:(\d{2,3}) kg)?", t)
        if m:
            return {"nazwa": m[1], "data": None, "wiek": None, "w": _int(m, 2), "k": _int(m, 3)}
        return None
    return _profile("https://sandecja.pl/Druzyny/Pierwsza-Druzyna", r'href="((?:https://sandecja\.pl)?/Druzyny/Pierwsza-Druzyna/[^"]+~t\d+)"', kadra, parse)


def arka(kadra):
    """arka.gdynia.pl — profil bez daty urodzenia, tylko wiek → dopasowanie imię+nazwisko+wiek."""
    def parse(t):
        m = re.search(r"\| PIERWSZY ZESPÓŁ \| ([^|]+) \|.*?Wiek \| (\d{2}) \| Wzrost \| (\d{3}) \| cm \| Waga \| (\d{2,3}) \| kg", t)
        if not m:
            return None
        return {"nazwa": m[1].strip(), "data": None, "wiek": int(m[2]), "w": int(m[3]), "k": int(m[4])}
    return _profile("https://arka.gdynia.pl/",
                    r'href="((?:https://arka\.gdynia\.pl)?/druzyny/pierwszy-zespol-1-liga/[a-z0-9-]+)"', kadra, parse)


def stal_stalowa_wola_kibice(_kadra):
    """stalstalowawola.pl — strona KIBICÓW (nieoficjalna): używana tylko, gdy brak innych źródeł."""
    url = "http://stalstalowawola.pl/kadra.html"
    h = siec.pobierz(url) or ""
    out = []
    for linia in re.split(r"<br\s*/?>|</p>", h):
        t = _html.unescape(re.sub(r"<[^>]+>", "", linia)).strip()
        m = re.match(r"([^,]+), (\d{1,2} \w+ \d{4}), .*?(\d{3}|-+) cm / (\d{2,3}|-+) kg", t)
        if m:
            out.append({"nazwa": m[1].strip(), "data": _data_slowna(m[2]), "wiek": None,
                        "w": int(m[3]) if m[3].isdigit() else None, "k": int(m[4]) if m[4].isdigit() else None, "url": url})
    return out


# klub w grze → (funkcja, rodzaj źródła). „klub” ma pierwszeństwo przed 90minut, „kibice” jest ostatnie.
ZRODLA = {
    "Podbeskidzie Bielsko-Biała": (podbeskidzie, "klub"),
    "Stal Rzeszów": (stal_rzeszow, "klub"),
    "Górnik Łęczna": (gornik_leczna, "klub"),
    "Sokół Kleczew": (sokol_kleczew, "klub"),
    "Sandecja Nowy Sącz": (sandecja, "klub"),
    "Arka Gdynia": (arka, "klub"),
    "Stal Stalowa Wola": (stal_stalowa_wola_kibice, "kibice"),
}
