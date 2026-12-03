"""Barwy polskich klubów spoza danych gry z katalogu futbolowe.abceo.pl (publiczny, robots.txt: Allow /) — karta klubu
podaje „Barwy” opisem („żółto-granatowe”) → kody z tego samego słownika co pobierz_plwiki.py.

Korzysta z gotowego generatora województw (scripts/wojewodztwa/abceo.py: `karta`, wspolne.py: `pobierz` — uczciwy
User-Agent, odstęp 0,6 s, pamięć podręczna, 404/blokady bez obchodzenia). Dopasowanie nazwy do karty po adresie z mapy
strony (sitemap.xml): slug nazwy (bez form prawnych KS/UKS/MKS…) = slug karty albo slug karty = slug nazwy + gmina
(tylko jednoznacznie, nazwa ≥ 2 słowa). Barwy tylko, gdy opis daje ≥ 2 kolory.

  python3 -I scripts/herby-transferow/pobierz_abceo.py braki.json   → scripts/herby-transferow/dane/abceo.json (dopisuje)
"""
from __future__ import annotations

import json, os, re, sys, unicodedata

KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(KAT, "..", "wojewodztwa"))
sys.path.insert(0, KAT)
from abceo import B, karta  # noqa: E402  (generator województw — ten sam parser karty klubu)
from wspolne import pobierz  # noqa: E402
from pobierz_plwiki import SLOWNIK  # noqa: E402

CACHE = os.path.join(KAT, ".dane", "cache_abceo")
WYJ = os.path.join(KAT, "dane", "abceo.json")
PREF = {"ks", "lks", "gks", "mks", "uks", "luks", "lzs", "kp", "fc", "sks", "ts", "rks", "mlks", "glks", "zks", "oks", "pks", "wks", "cks",
        "kks", "ulks", "mgks", "aks", "kts", "umks", "muks", "gluks", "klub", "sportowy"}


def slug(n: str) -> str:
    n = re.sub(r"\([^)]*\)", " ", n).lower().replace("ł", "l")
    n = "".join(c for c in unicodedata.normalize("NFD", n) if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", n).strip("-")


def kolory(opis: str) -> list[str]:
    s = opis.lower(); kol: list[tuple[int, str]] = []
    for rdzen, c in SLOWNIK:
        for m in re.finditer(rdzen, s):
            if not any(p <= m.start() < p + 14 for p, _ in kol):
                kol.append((m.start(), c))
    return list(dict.fromkeys(c for _, c in sorted(kol)))[:3]


def main():
    nazwy = json.load(open(sys.argv[1]))
    wynik = json.load(open(WYJ)) if os.path.exists(WYJ) else {}
    mapa = pobierz(f"{B}/sitemap.xml", CACHE) or ""
    slugi = re.findall(r"<loc>https://futbolowe\.abceo\.pl/klub/([^<]*)</loc>", mapa)
    print(f"kart w katalogu {len(slugi)}", file=sys.stderr)
    for n in nazwy:
        if n in wynik:
            continue
        s = slug(n); t = [x for x in s.split("-") if x not in PREF]; s2 = "-".join(t)
        kand = [x for x in slugi if x in (s, s2)]
        if not kand and len(t) >= 2:
            kand = [x for x in slugi if x.startswith(s2 + "-")]
        if len(kand) != 1:
            continue
        k = karta(kand[0], CACHE) or {}
        kol = kolory(k.get("barwy", ""))
        wynik[n] = {"karta": kand[0], **({"barwy": kol, "opis": k["barwy"]} if len(kol) >= 2 else {}), **({"rok": k["rok"]} if k.get("rok") else {})}
    json.dump(wynik, open(WYJ, "w"), ensure_ascii=False, indent=0, sort_keys=True)
    print(f"zapisano {WYJ}: {len(wynik)} kart · z barwami {sum(1 for v in wynik.values() if v.get('barwy'))}", file=sys.stderr)


if __name__ == "__main__":
    main()
