#!/usr/bin/env python3
"""Kontrola ORYGINALNOŚCI: herby klubów, nazwy klubów, nazwy lig — 16 województw (IV liga → najniższa klasa, z rezerwami).

  python3 scripts/oryginaly/sprawdz.py                         # wszystkie etapy, raport HTML/JSON
  python3 scripts/oryginaly/sprawdz.py --woj opolskie          # jedno województwo (raport i tak liczy wszystkie)
  python3 scripts/oryginaly/sprawdz.py --etap herby [--szukaj] # audyt herbów (+ wyszukiwanie lepszych/brakujących)
  python3 scripts/oryginaly/sprawdz.py --etap herby --napraw   # + wprowadzenie herbów (auto + zatwierdzone w dane/decyzje_herbow.json)
  python3 scripts/oryginaly/sprawdz.py --etap nazwy [--napraw] # nazwy klubów: źródła, pełne nazwy, rozbieżne pisownie
  python3 scripts/oryginaly/sprawdz.py --etap ligi [--napraw]  # oficjalne nazwy lig (sponsor tytularny) wobec stron ZPN

Raport: $ORYGINALY_WYNIK (domyślnie katalog roboczy sesji) → raport.html, raport.json, braki-*.txt, arkusze PNG do oceny wzrokowej.
Poprawki (--napraw) tylko dla 10 województw z danych ręcznych; 6 województw z generatora dostaje wyniki przez
scripts/oryginaly/dane/dla_pipeline/<woj>.json (patrz README.md).
"""
import argparse, json, os, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gra  # noqa: E402
from gra import WYNIK, WOJ_STARE, woj_klucz  # noqa: E402


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--woj", help="województwo (np. opolskie, śląskie)")
    ap.add_argument("--etap", action="append", choices=["herby", "nazwy", "ligi"], help="etap (można powtarzać); domyślnie wszystkie")
    ap.add_argument("--szukaj", action="store_true", help="herby: szukaj kandydatów w źródłach (sieć)")
    ap.add_argument("--napraw", action="store_true", help="wprowadź poprawki ze źródłem (10 województw z danych ręcznych); dla herbów oznacza też --szukaj")
    ap.add_argument("--odswiez", action="store_true", help="ponowny zrzut danych gry")
    a = ap.parse_args()
    woj = woj_klucz(a.woj) if a.woj else None
    etapy = a.etap or ["herby", "nazwy", "ligi"]
    os.makedirs(WYNIK, exist_ok=True)
    dane = gra.wczytaj(a.odswiez or a.napraw)
    kluby = gra.wszystkie_kluby(dane)
    wynik = {"czas": time.strftime("%Y-%m-%d %H:%M"), "etapy": etapy}

    if "herby" in etapy:
        import herby_audyt, herby_szukaj
        print("herby: audyt (jakość, duplikaty)…")
        herby_audyt.audyt(kluby)
        if a.szukaj or a.napraw:
            cel = herby_szukaj.cele(kluby, woj)
            print(f"herby: szukanie dla {len(cel)} klubów (10 województw z danych ręcznych{', ' + woj if woj else ''})")
            prop = herby_szukaj.szukaj(cel)
            n = herby_szukaj.arkusz_przegladu(prop, os.path.join(WYNIK, "arkusz_herby_przeglad.png"))
            print(f"herby: arkusz przeglądu {n} par → {WYNIK}/arkusz_herby_przeglad.png")
            if a.napraw:
                ile = herby_szukaj.zastosuj(prop, kluby)
                print(f"herby: wprowadzono {ile}")
                if ile:
                    dane = gra.wczytaj(True); kluby = gra.wszystkie_kluby(dane); herby_audyt.audyt(kluby)
        wynik["kluby"] = kluby

    if "nazwy" in etapy:
        import nazwy
        wynik["nazwy"] = nazwy.etap(kluby, dane, woj, napraw=a.napraw)

    if "ligi" in etapy:
        import ligi
        wynik["ligi"] = ligi.etap(dane, woj, napraw=a.napraw)

    import raport
    raport.zapisz(wynik, kluby, dane)


if __name__ == "__main__":
    main()
