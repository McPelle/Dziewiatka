"""Twarze na podobieństwo — krok 3: wzmianki o WYGLĄDZIE w tekstach artykułów Wikipedii (pl, en). Bez zdjęć.

Czyta wikitekst artykułów dopasowanych w kroku 2 (cache/wikidane.json; paczki po 50 tytułów, API MediaWiki,
uczciwy User-Agent, odstęp 1 s, pamięć podręczna) i szuka zdań o: włosach (kolor, długość, dredy, kucyk),
łysinie / ogolonej głowie, brodzie i wąsach, okularach, tatuażach. Pliki graficzne ([[Plik:…]], [[File:…]],
galerie, infoboksowe „image=”) są wycinane PRZED analizą — nie czytamy ani nie pobieramy zdjęć.

Wynik: cache/teksty_trafienia.json — kandydaci (osoba, cecha, wartość, zdanie, artykuł). Do gry trafia tylko to, co
przejdzie ścisłe reguły w buduj.py (wzorce jednoznaczne + przegląd w potwierdzone.json). Niepewnych cech nie zgadujemy.

  python3 scripts/twarze-podobienstwo/teksty.py [--offline]
"""
from __future__ import annotations

import json, os, re, sys, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import siec  # noqa: E402

TU = os.path.dirname(os.path.abspath(__file__))
WIKIDANE = os.path.join(TU, "cache", "wikidane.json")
WYNIK = os.path.join(TU, "cache", "teksty_trafienia.json")
OFFLINE = "--offline" in sys.argv

# (cecha, wzorzec) — tylko kandydaci; decyzja w buduj.py
WZORCE = {
    "pl": [
        ("okulary", r"\bokular"),
        ("tatuaz", r"tatua[żz]|wytatuowan"),
        ("lysy", r"\błys(y|ego|ym|ina|inę|iną|ieje|iał)\b|ogolon\w* (na łyso|głow)|na łyso"),
        ("zarost", r"\b(brod[ąaęy]|brodacz|zarost\w*|wąs(y|ami|ach|ów|em|ik)?)\b"),
        ("dredy", r"\bdred\w*"),
        ("wlosy", r"\bwłos\w*|fryzur\w*|kucyk\w*|irokez\w*|czupryn\w*|grzyw\w*"),
        ("kolor", r"\brud(y|e|ych|ym|ego|zielec)\b|\bblond\w*|\bplatyn\w*"),
    ],
    "en": [
        ("okulary", r"\b(glasses|spectacles|bespectacled)\b"),
        ("tatuaz", r"\btattoo\w*"),
        ("lysy", r"\bbald\w*|shaved head|shaven head"),
        ("zarost", r"\b(beard\w*|moustache\w*|mustache\w*|goatee)\b"),
        ("dredy", r"\bdread\w*"),
        ("wlosy", r"\bhair\w*|ponytail|man bun|mohawk|cornrow\w*|afro\b"),
        ("kolor", r"\bginger\b|red[- ]haired|redhead|\bblond\w*|peroxide"),
    ],
}


def czysc(w: str) -> str:
    """Wikitekst → zwykły tekst; pliki graficzne i galerie usuwane jako pierwsze (nie analizujemy zdjęć)."""
    w = re.sub(r"<gallery.*?</gallery>", " ", w, flags=re.S | re.I)
    w = re.sub(r"\[\[(Plik|File|Image|Grafika|Obraz):[^\[\]]*(\[\[[^\]]*\]\][^\[\]]*)*\]\]", " ", w, flags=re.I)
    w = re.sub(r"<ref[^>]*/>", " ", w)
    w = re.sub(r"<ref.*?</ref>", " ", w, flags=re.S)
    w = re.sub(r"<!--.*?-->", " ", w, flags=re.S)
    for _ in range(6):  # szablony (infoboksy, przypisy) — zagnieżdżone, od środka
        w2 = re.sub(r"\{\{[^{}]*\}\}", " ", w)
        if w2 == w:
            break
        w = w2
    w = re.sub(r"\{\|.*?\|\}", " ", w, flags=re.S)  # tabele
    w = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", w)
    w = re.sub(r"\[https?://\S+ ?([^\]]*)\]", r"\1", w)
    w = re.sub(r"'{2,}", "", w)
    w = re.sub(r"<[^>]+>", " ", w)
    w = re.sub(r"^=+.*?=+\s*$", "\n", w, flags=re.M)
    return w


def zdania(t: str):
    for akap in t.split("\n"):
        for z in re.split(r"(?<=[.!?])\s+(?=[A-ZŁŚŻŹĆŃÓĘĄ\"„(])", akap):
            z = " ".join(z.split())
            if 20 <= len(z) <= 600:
                yield z


def pobierz_teksty(jezyk: str, tytuly: list[str]) -> dict[str, str]:
    api = f"https://{jezyk}.wikipedia.org/w/api.php"
    out: dict[str, str] = {}
    if OFFLINE:
        siec.ZABLOKOWANE.add(f"{jezyk}.wikipedia.org")
    for i in range(0, len(tytuly), 50):
        paczka = tytuly[i:i + 50]
        url = api + "?" + urllib.parse.urlencode({"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main",
                                                  "titles": "|".join(paczka), "redirects": "1", "format": "json", "formatversion": "2", "maxlag": "5"})
        t = siec.pobierz(url)
        if not t:
            continue
        try:
            d = json.loads(t)
        except Exception:  # noqa: BLE001
            continue
        mapa = {r["to"]: r["from"] for r in d.get("query", {}).get("redirects", [])}
        for norm in d.get("query", {}).get("normalized", []):
            mapa.setdefault(norm["to"], norm["from"])
        for p in d.get("query", {}).get("pages", []):
            rev = (p.get("revisions") or [{}])[0]
            tekst = rev.get("slots", {}).get("main", {}).get("content") or rev.get("content")
            if tekst:
                out[mapa.get(p["title"], p["title"])] = tekst
                out[p["title"]] = tekst
        if (i // 50) % 20 == 0:
            siec.log(f"  {jezyk}: {i + len(paczka)}/{len(tytuly)}")
    return out


def main():
    wd = json.load(open(WIKIDANE, encoding="utf-8"))
    trafienia = []
    stat = {"pl": 0, "en": 0}
    for jezyk in ("pl", "en"):
        klucz = jezyk + "wiki"
        tytuly = sorted({w[klucz] for w in wd if w.get(klucz)})
        teksty = pobierz_teksty(jezyk, tytuly)
        stat[jezyk] = len({t for t in tytuly if t in teksty})
        for w in wd:
            tyt = w.get(klucz)
            if not tyt or tyt not in teksty:
                continue
            for z in zdania(czysc(teksty[tyt])):
                for cecha, wz in WZORCE[jezyk]:
                    if re.search(wz, z, flags=re.I):
                        trafienia.append({"nazwa": w["nazwa"], "q": w["q"], "grupa": w["grupa"], "jezyk": jezyk, "artykul": tyt, "cecha": cecha, "zdanie": z})
    json.dump(trafienia, open(WYNIK, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    from collections import Counter
    siec.log(f"artykuły przeczytane: {stat}; zdań-kandydatów: {len(trafienia)}; wg cechy: {dict(Counter(t['cecha'] for t in trafienia))}")
    siec.log(f"osób z kandydatami: {len({t['q'] for t in trafienia})}; sieć: {siec.STAT}; zablokowane: {sorted(siec.ZABLOKOWANE)}")


if __name__ == "__main__":
    main()
