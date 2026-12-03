#!/usr/bin/env python3
"""Krok 2b: pl.wikipedia — sekcje „Kibice” (i pokrewne) artykułów o klubach gry.

  python3 -I scripts/kibice/zbierz_wiki.py     # → scripts/kibice/dane/wiki.json (cache: dane/cache)

1. tytuły z kategorii „Kluby piłkarskie w województwie …” (16 województw, z podkategoriami do głębokości 2) — strony
   /wiki/ (API Wikipedii bywa limitowane, więc go nie używamy),
2. dopasowanie tytułu do klubu gry (dane/kluby.json z lista.ts): ta sama nazwa bez dopisków „(piłka nożna)”, albo te same
   słowa nazwy bez form prawnych i roku + miejscowość klubu w tytule; rezerwy pomijane (dziedziczą po 1. drużynie),
3. ?action=raw artykułu (przekierowania śledzone), wycięcie sekcji o kibicach (tekst + wikilinki).
Odstęp ≥ 2,5 s (wspolne.ODSTEP), uczciwy User-Agent, pamięć podręczna — przerwanie niczego nie psuje.
"""
import json, os, re, sys, time, urllib.parse

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(TU), "wojewodztwa"))
import wspolne  # noqa: E402
from wspolne import log, norm, pobierz, zapisz_json  # noqa: E402
from wiki import czlonkowie_kategorii, klucz_tytulu  # noqa: E402

wspolne.UA = "DziewiatkaKibice/1.0 (dane gry hobbystycznej; sekcje Kibice; cache i odstepy)"
W = "https://pl.wikipedia.org"
CACHE = os.path.join(TU, "dane", "cache")
MIEJSCOWNIK = ["dolnośląskim", "kujawsko-pomorskim", "lubelskim", "lubuskim", "łódzkim", "małopolskim", "mazowieckim", "opolskim",
               "podkarpackim", "podlaskim", "pomorskim", "śląskim", "świętokrzyskim", "warmińsko-mazurskim", "wielkopolskim", "zachodniopomorskim"]
FORMY = {"ks", "mks", "gks", "lks", "kks", "rks", "mzks", "mlks", "glks", "ts", "kp", "klub", "sportowy", "sp", "z", "o", "oo", "ssa", "sa", "uks", "zks", "wks", "fc", "ofk", "mkp", "pilka", "nozna", "pilkarski", "sekcja", "pilkarska"}
SEKCJA = re.compile(r"kibic|fan|sympaty|ultras|zgod|rywaliz|derby|antagoni", re.I)


def slowa(s):
    return {w for w in norm(re.sub(r"\((?:piłka nożna|klub piłkarski|sekcja piłkarska|klub sportowy)[^)]*\)", "", s)).split() if w not in FORMY and not re.fullmatch(r"(19|20)\d\d", w)}


def raw(tytul, glebia=0):
    t = pobierz(f"{W}/w/index.php?title={urllib.parse.quote(tytul.replace(' ', '_'))}&action=raw", CACHE)
    if t and glebia < 2:
        m = re.match(r"\s*#(?:PATRZ|REDIRECT|PRZEKIERUJ|TAM)\s*\[\[([^\]|#]+)", t, re.I)
        if m:
            return raw(m.group(1).strip(), glebia + 1)
    return t


def sekcje_kibicow(tekst):
    """Sekcje o kibicach: nagłówek pasujący do SEKCJA (z podsekcjami) — surowy wikitekst."""
    out = []
    naglowki = list(re.finditer(r"^(=+)\s*(.*?)\s*\1\s*$", tekst, re.M))
    for i, m in enumerate(naglowki):
        if not SEKCJA.search(m.group(2)):
            continue
        poz = len(m.group(1))
        koniec = len(tekst)
        for n in naglowki[i + 1:]:
            if len(n.group(1)) <= poz:
                koniec = n.start(); break
        out.append({"naglowek": m.group(2), "tekst": tekst[m.end():koniec].strip()[:12000]})
    return out


def main():
    kl = json.load(open(os.path.join(TU, "dane", "kluby.json"), encoding="utf-8"))["kluby"]
    po_kluczu, po_slowach = {}, {}
    for n, k in kl.items():
        if k.get("pierwsza"):
            continue
        po_kluczu.setdefault(norm(n), []).append(n)
        po_slowach.setdefault(frozenset(slowa(n)), []).append(n)
    tytuly = set()
    for w in MIEJSCOWNIK:
        t = czlonkowie_kategorii(f"Kategoria:Kluby piłkarskie w województwie {w}", CACHE, glebokosc=2)
        log(f"  kategoria {w}: {len(t)} tytułów"); tytuly |= set(t)
    para = {}
    for t in sorted(tytuly):
        kand = po_kluczu.get(klucz_tytulu(t)) or po_slowach.get(frozenset(slowa(t))) or []
        if len(kand) > 1:  # ta sama nazwa w kilku miejscowościach — rozstrzyga miejscowość w tytule
            kand = [n for n in kand if norm(kl[n]["miasto"]) and norm(kl[n]["miasto"]) in norm(t)]
        if len(kand) == 1 and kand[0] not in para:
            para[kand[0]] = t
    log(f"dopasowane artykuły: {len(para)} z {len(tytuly)} tytułów kategorii")
    wynik = {}
    for i, (n, t) in enumerate(sorted(para.items())):
        tekst = raw(t)
        if not tekst:
            continue
        sek = sekcje_kibicow(tekst)
        wynik[n] = {"tytul": t, "url": f"{W}/wiki/{urllib.parse.quote(t.replace(' ', '_'))}", "sekcje": sek}
        if i % 100 == 0:
            log(f"  {i}/{len(para)} {n}: {len(sek)} sekcji")
    zapisz_json(os.path.join(TU, "dane", "wiki.json"), {"odczyt": time.strftime("%Y-%m-%d"), "artykuly": wynik})
    log(f"wiki: {len(wynik)} artykułów, z sekcją o kibicach: {sum(1 for v in wynik.values() if v['sekcje'])}")


if __name__ == "__main__":
    main()
