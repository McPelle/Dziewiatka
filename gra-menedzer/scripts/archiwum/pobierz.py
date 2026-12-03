#!/usr/bin/env python3
"""Archiwum sezonów: prawdziwe tabele końcowe ostatnich sezonów (IV liga → najniższa klasa w 16 województwach,
także III/II/I liga i Ekstraklasa) oraz zdobywcy Pucharu Polski na szczeblu ZPN — z publicznych stron 90minut.pl.

  python3 scripts/archiwum/pobierz.py                       # 16 województw + centralne, 5 sezonów (2021/22–2025/26)
  python3 scripts/archiwum/pobierz.py --woj opolskie        # jedno województwo (+ ponowne zbudowanie danych gry)
  python3 scripts/archiwum/pobierz.py --woj centralne       # tylko Ekstraklasa, I, II i III liga
  python3 scripts/archiwum/pobierz.py --sezony 10           # 10 sezonów wstecz (2016/17–2025/26)
  python3 scripts/archiwum/pobierz.py --buduj               # bez sieci: tylko dopasowanie klubów, pliki gry i raport

Etapy: (1) pobranie (pamięć podręczna .cache/, wznawialne) → dane/<woj>/<rok>.json; (2) zrzut klubów gry
(npx tsx scripts/archiwum/zrzut-klubow.ts); (3) dopasowanie nazw (buduj.py, reguły weryfikatora scripts/spojnosc)
→ src/data/archiwum/*.ts + raport pokrycia dane/raport.txt i dane/raport.json.
"""
import argparse, json, os, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import zrodlo90 as z90

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.dirname(os.path.dirname(KAT))
DANE = os.path.join(KAT, "dane")
OSTATNI = 2025  # ostatni zakończony sezon przed startem gry (2026/27)


def slug(w: str) -> str:
    import unicodedata
    w = w.replace("ł", "l").replace("Ł", "L")
    return "".join(c for c in unicodedata.normalize("NFD", w) if unicodedata.category(c) != "Mn").lower()


def zapisz(p, d):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=0)
    os.replace(tmp, p)


def pobierz_woj(woj: str, rok: int, cache: str, odswiez=False):
    p = os.path.join(DANE, slug(woj), f"{rok}.json")
    if os.path.exists(p) and not odswiez:
        return json.load(open(p, encoding="utf-8"))
    ligi = z90.indeks_centralny(rok, cache) if woj == "centralne" else z90.indeks_woj(woj, rok, cache)
    grupy, braki = [], []
    for l in ligi:
        w = z90.tabela(l["id"], cache)
        if w is None:
            braki.append(f"brak strony liga{l['id']} ({l['liga']} {l['grupa']})")
            continue
        if not w:
            braki.append(f"brak tabeli na stronie liga{l['id']} ({l['liga']} {l['grupa']})")
            continue
        grupy.append({**{k: l[k] for k in ("id", "kod", "liga", "grupa")}, "wiersze": w})
    puchar = None if woj == "centralne" else z90.puchary_woj(woj, rok, cache)
    d = {"woj": woj, "rok": rok, "zrodlo": "90minut.pl", "grupy": grupy, "puchar": puchar, "braki": braki}
    zapisz(p, d)
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--woj", help="województwo (np. opolskie, „śląskie”) albo „centralne”; domyślnie wszystkie")
    ap.add_argument("--sezony", type=int, default=5, help="ile sezonów wstecz od 2025/26 (domyślnie 5, maks. 10)")
    ap.add_argument("--buduj", action="store_true", help="bez sieci: tylko pliki gry i raport z pobranych danych")
    ap.add_argument("--odswiez", action="store_true", help="ponownie przetwórz strony (z pamięci podręcznej HTML)")
    ap.add_argument("--cache", default=os.path.join(KAT, ".cache"))
    a = ap.parse_args()
    lata = list(range(OSTATNI, OSTATNI - max(1, min(10, a.sezony)), -1))
    woje = list(z90.OKREGI) + ["centralne"]
    if a.woj:
        cel = [w for w in woje if slug(w) == slug(a.woj)]
        if not cel:
            sys.exit(f"Nieznane województwo: {a.woj} (dostępne: {', '.join(woje)})")
        woje = cel
    if not a.buduj:
        for w in woje:
            for r in lata:
                d = pobierz_woj(w, r, a.cache, a.odswiez)
                print(f"{w:22s} {r}/{(r + 1) % 100:02d}: {len(d['grupy']):3d} grup, {sum(len(g['wiersze']) for g in d['grupy']):5d} drużyn"
                      f"{', puchar: ' + d['puchar']['zwyciezca'] if d.get('puchar') and d['puchar'].get('zwyciezca') else ''}"
                      f"{' (braki: ' + str(len(d['braki'])) + ')' if d['braki'] else ''}  [sieć {z90.STATYSTYKA['siec']}, cache {z90.STATYSTYKA['cache']}]", flush=True)
    # zrzut klubów gry (te same reguły województw co scripts/spojnosc)
    r = subprocess.run(["npx", "tsx", os.path.join("scripts", "archiwum", "zrzut-klubow.ts")], cwd=GRA, capture_output=True, text=True)
    print(r.stdout.strip() or r.stderr.strip()[-500:])
    import buduj
    buduj.buduj()


if __name__ == "__main__":
    main()
