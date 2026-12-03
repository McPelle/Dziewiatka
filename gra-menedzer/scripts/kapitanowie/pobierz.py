"""Kapitanowie klubów Ekstraklasy, 1. i 2. Ligi (sezon 2026/27) — stan początkowy gry.

Źródła publiczne (tylko tutaj i w danych, NIGDY w UI): składy w artykułach Wikipedii (en/pl — szablony „Fs player”
z dopiskiem captain / vice-captain / third captain; pl: „(K)”, „kapitan”). Grzecznie: uczciwy User-Agent, pamięć
podręczna (scripts/budowa-realna/cache), odstępy 3 s na hosta, bez obchodzenia blokad (siec.py).

Uruchom:  python3 scripts/kapitanowie/pobierz.py  → scripts/kapitanowie/wyniki/kapitanowie.json
"""
from __future__ import annotations
import json, os, re, sys, urllib.parse

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "budowa-realna"))
import siec  # noqa: E402

siec.UA = "DziewiatkaKapitanowie/1.0 (zbieranie kapitanow klubow do gry hobbystycznej; zapytania z opoznieniem i pamiecia podreczna)"

# nazwa w grze → tytuły artykułów (en, pl)
KLUBY: dict[str, tuple[str, str]] = json.load(open(os.path.join(TU, "kluby.json"), encoding="utf-8"))


def raw(host: str, tytul: str, glebokosc: int = 0) -> str | None:
    url = f"https://{host}/w/index.php?title={urllib.parse.quote(tytul.replace(' ', '_'))}&action=raw"
    t = siec.pobierz(url)
    if t and glebokosc < 3:
        m = re.match(r"\s*#(?:REDIRECT|PATRZ|PRZEKIERUJ)\s*\[\[([^\]|#]+)", t, re.I)
        if m:
            return raw(host, m.group(1), glebokosc + 1)
    return t


def czysc(n: str) -> str:
    n = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", n)
    n = re.sub(r"\{\{[^}]*\}\}", "", n)
    n = re.sub(r"<[^>]+>", "", n)
    n = re.sub(r"\s*\([^)]*\)\s*$", "", n)
    return n.strip()


ROLA = [
    (re.compile(r"third[- ]captain|3rd captain|trzeci kapitan", re.I), 3),
    (re.compile(r"vice[- ]captain|vice captain|wicekapitan", re.I), 2),
    (re.compile(r"captain|kapitan", re.I), 1),
]


def _rola(t: str) -> int | None:
    if re.search(r"czwart|fourth|4th", t, re.I):
        return None
    for rx, nr in ROLA:
        if rx.search(t):
            return nr
    return None


def z_en(t: str) -> dict[int, str]:
    """Szablony {{Fs player|...|other=captain}} — pierwsze wystąpienie danej roli (pierwsza drużyna stoi przed rezerwami)."""
    out: dict[int, str] = {}
    for m in re.finditer(r"\{\{\s*[Ff]s player\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}", t):
        body = m.group(1)
        pola = dict((k.strip().lower(), v.strip()) for k, _, v in (p.partition("=") for p in re.split(r"\|(?![^\[]*\])", body)) if _)
        nr = _rola(pola.get("other", ""))
        if nr:
            out.setdefault(nr, czysc(pola.get("name", "")))
    return out


def z_pl(t: str) -> dict[int, str]:
    """pl.wikipedia: {{Skład piłkarski |...|piłkarz=[[X]] |inne=kapitan}} albo dopisek „( Wicekapitan )” tuż za szablonem."""
    out: dict[int, str] = {}
    for m in re.finditer(r"\{\{\s*Skład piłkarski\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}([^{\n]*)", t):
        body, ogon = m.group(1), m.group(2)
        pola = dict((k.strip().lower(), v.strip()) for k, _, v in (p.partition("=") for p in re.split(r"\|(?![^\[]*\])", body)) if _)
        nr = _rola(pola.get("inne", "") + " " + ogon)
        if nr:
            out.setdefault(nr, czysc(pola.get("piłkarz", "")))
    return out


def main():
    wynik = {}
    for klub, (en, pl) in KLUBY.items():
        e = raw("en.wikipedia.org", en) if en else None
        p = raw("pl.wikipedia.org", pl) if pl else None
        de, dp = (z_en(e) if e else {}), (z_pl(p) if p else {})
        wynik[klub] = {"en": de, "pl": dp, "zrodla": [f"https://en.wikipedia.org/wiki/{en}" if en else None, f"https://pl.wikipedia.org/wiki/{pl}" if pl else None]}
        siec.log(klub, de, dp)
    os.makedirs(os.path.join(TU, "wyniki"), exist_ok=True)
    json.dump(wynik, open(os.path.join(TU, "wyniki", "kapitanowie.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    siec.log(siec.STAT)


if __name__ == "__main__":
    main()
