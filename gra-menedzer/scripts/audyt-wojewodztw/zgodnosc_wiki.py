#!/usr/bin/env python3
"""Wielki audyt zgodności — weryfikacja danych klubów z infoboksami pl.wikipedii (rok założenia, barwy, pojemność, stadion).

Wejście: <katalog>/kluby_gry.json (zrzut z `zgodnosc.ts --zrzut`). Dla każdego klubu szuka artykułu (tytuły bezpośrednie:
pełna nazwa, nazwa bez skrótu, „(piłka nożna)”; przyjęty tylko artykuł z infoboksem klubu piłkarskiego, w którym miejscowość
klubu jest w tytule albo w polu siedziba/adres/obiekt — `wiki_dodatkowe.pasuje`) i porównuje pola z danymi gry.
Wynik: <katalog>/wiki.json (surowe infoboksy) + <katalog>/wiki_rozbieznosci.txt (do RĘCZNEGO przeglądu — Wikipedia też
się myli; rok reaktywacji ≠ rok założenia itd.).

Użycie: python3 -I scripts/audyt-wojewodztw/zgodnosc_wiki.py <katalog_roboczy>
Moduły pobierania z scripts/wojewodztwa (uczciwy UA, ≥2,5 s między zapytaniami do pl.wikipedia, pamięć podręczna)."""
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "wojewodztwa"))
import wiki  # noqa: E402
from wiki_dodatkowe import rdzen, tekst_artykulu, pasuje  # noqa: E402
from wspolne import log, norm  # noqa: E402

# przybliżone nazwy barw (jak w opisach Wikipedii: „biało-zielone”)
BARWY = {"biał": (255, 255, 255), "czarn": (0, 0, 0), "czerwon": (200, 20, 30), "zielon": (0, 130, 60), "niebiesk": (20, 80, 200),
         "żółt": (250, 210, 0), "granatow": (15, 30, 90), "pomarańczow": (245, 130, 20), "bordow": (120, 10, 40),
         "fioletow": (110, 40, 140), "błękitn": (100, 170, 230), "srebrn": (170, 170, 175), "złot": (200, 160, 40), "szar": (128, 128, 128),
         "brązow": (110, 70, 30), "różow": (240, 130, 170), "amarantow": (190, 20, 80), "seledynow": (140, 220, 150)}
POKREWNE = [{"niebiesk", "błękitn", "granatow"}, {"czerwon", "bordow", "amarantow", "różow"}, {"żółt", "złot", "pomarańczow"},
            {"biał", "srebrn", "szar"}, {"zielon", "seledynow"}, {"fioletow", "bordow"}]


def nazwa_barwy(hx: str) -> str:
    r, g, b = (int(hx[i:i + 2], 16) for i in (1, 3, 5))
    return min(BARWY, key=lambda k: sum((x - y) ** 2 for x, y in zip(BARWY[k], (r, g, b))))


def barwy_z_opisu(t: str):
    t = t.lower()
    return {k for k in BARWY if k in t}


def zgodne_barwy(gra: set, wiki_b: set) -> bool:
    if not wiki_b or not gra:
        return True
    for g in gra:
        if not any(g == w or any(g in p and w in p for p in POKREWNE) for w in wiki_b):
            return False
    return True


def kandydaci(nazwa: str, miasto: str):
    base = re.sub(r"\s+(II|III|IV)(?=\s|$)", "", nazwa).strip()
    r = " ".join(w for w in base.split() if norm(w) not in {"ks", "lks", "gks", "mks", "uks", "lzs", "glks", "kp", "ts", "mlks", "zks", "rks", "oks"})
    out = [base, f"{base} (piłka nożna)", r, f"{r} (piłka nożna)"]
    if miasto and miasto not in base:
        out.append(f"{r} {miasto}")
    seen, wynik = set(), []
    for t in out:
        if t and t not in seen:
            seen.add(t)
            wynik.append(t)
    return wynik


def main():
    kat = sys.argv[1]
    cache = os.path.join(kat, "cache_wiki")
    os.makedirs(cache, exist_ok=True)
    kluby = json.load(open(os.path.join(kat, "kluby_gry.json")))
    wynik_p = os.path.join(kat, "wiki.json")
    wynik = json.load(open(wynik_p)) if os.path.exists(wynik_p) else {}
    for i, k in enumerate(kluby):
        n = k["nazwa"]
        if n in wynik:
            continue
        slowa = rdzen(n)
        znal = None
        for t in kandydaci(n, k["miasto"]):
            tyt, tekst = tekst_artykulu(t, cache)
            if tekst and pasuje(tyt, tekst, k["miasto"], slowa):
                znal = (tyt, wiki.infobox(tekst))
                break
        wynik[n] = {"tytul": znal[0], **znal[1]} if znal else None
        if i % 10 == 0:
            json.dump(wynik, open(wynik_p, "w"), ensure_ascii=False, indent=1)
            log(f"{i}/{len(kluby)} {n} → {znal[0] if znal else '—'}")
    json.dump(wynik, open(wynik_p, "w"), ensure_ascii=False, indent=1)

    out = []
    znalezione = 0
    for k in kluby:
        w = wynik.get(k["nazwa"])
        if not w:
            continue
        znalezione += 1
        r = []
        if w.get("rokZalozenia") and k.get("rok") and w["rokZalozenia"] != k["rok"]:
            r.append(f"rok założenia: gra {k['rok']}, wiki {w['rokZalozenia']}")
        if w.get("rokZalozenia") and not k.get("rok"):
            r.append(f"rok założenia: brak w grze, wiki {w['rokZalozenia']}")
        gb = {nazwa_barwy(x) for x in (k.get("barwy") or [])[:3]}
        wb = barwy_z_opisu(w.get("barwy", "")) | {nazwa_barwy(x) for x in w.get("barwyHex", [])}
        if not zgodne_barwy(gb, wb):
            r.append(f"barwy: gra {sorted(gb)} ({k.get('barwy')}), wiki „{w.get('barwy') or w.get('barwyHex')}”")
        if w.get("pojemnosc") and k.get("pojemnosc") and abs(w["pojemnosc"] - k["pojemnosc"]) > max(150, 0.25 * w["pojemnosc"]):
            r.append(f"pojemność: gra {k['pojemnosc']}, wiki {w['pojemnosc']}")
        if r:
            out.append(f"{k['woj']:20} {k['nazwa']} [{k['liga']}] ({w['tytul']}):\n    " + "\n    ".join(r))
    naglowek = f"Weryfikacja z pl.wikipedią: klubów {len(kluby)}, z artykułem {znalezione}, z rozbieżnościami {len(out)}\n"
    open(os.path.join(kat, "wiki_rozbieznosci.txt"), "w").write(naglowek + "\n".join(out) + "\n")
    print(naglowek + "\n".join(out))


if __name__ == "__main__":
    main()
