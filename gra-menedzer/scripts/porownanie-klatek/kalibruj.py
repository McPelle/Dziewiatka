#!/usr/bin/env python3
"""Kalibracja progów: liczy metryki dla kafli wzorca i dla podanych zrzutów, drukuje tabelę i rozrzut.

  kalibruj.py --kafle 1:2,1:3,7:3 [--wycinek-wzorca ...] [--wycinek ...] zrzut1.png zrzut2.png ...

Rozrzut (odchylenie) metryk między podobnymi kaflami wzorca to naturalna „tolerancja_wzorzec”;
rozrzut między powtórzonymi zrzutami tej samej sceny — „tolerancja_zmiana”.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from porownaj import (DOMYSLNE_PROGI, GLOWNE, SKROTY, katalog_wzorca, parsuj_prostokat,  # noqa: E402
                      wczytaj_rgb, wczytaj_wzorzec, wspolny_rozmiar, wytnij, zmierz)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("zrzuty", nargs="*")
    ap.add_argument("--kafle", default="", help="lista N:K po przecinku")
    ap.add_argument("--katalog-wzorca")
    ap.add_argument("--wycinek")
    ap.add_argument("--wycinek-wzorca")
    ap.add_argument("--progi", default=str(DOMYSLNE_PROGI))
    a = ap.parse_args()
    progi = json.loads(Path(a.progi).read_text(encoding="utf-8"))
    wiersze = []
    odniesienie = None
    if a.kafle:
        kat = katalog_wzorca(a.katalog_wzorca)
        for spec in a.kafle.split(","):
            img, opis = wczytaj_wzorzec(spec.strip(), kat, progi)
            img = wytnij(img, parsuj_prostokat(a.wycinek_wzorca, img.shape[1], img.shape[0]))
            odniesienie = img if odniesienie is None else odniesienie
            w, _, nat = wspolny_rozmiar(img, img, progi, "rozciagnij")
            wiersze.append(("W " + opis, zmierz(w, nat, progi)))
    for z in a.zrzuty:
        img = wczytaj_rgb(z)
        img = wytnij(img, parsuj_prostokat(a.wycinek, img.shape[1], img.shape[0]))
        ref = odniesienie if odniesienie is not None else img
        w, _, nat = wspolny_rozmiar(img, ref, progi, "kadruj")
        wiersze.append(("Z " + Path(z).parent.name + "/" + Path(z).name, zmierz(w, nat, progi)))
    print("nazwa".ljust(34) + "".join(SKROTY[m].rjust(8) for m in GLOWNE))
    for nazwa, m in wiersze:
        print(nazwa[:34].ljust(34) + "".join(f"{m[k]:8.1f}" for k in GLOWNE))
    for prefiks, etykieta in (("W", "wzorzec"), ("Z", "zrzuty")):
        grupa = [m for n, m in wiersze if n.startswith(prefiks)]
        if len(grupa) >= 2:
            for f, nazwa_f in ((np.mean, "śr"), (np.std, "odch")):
                print(f"[{etykieta} {nazwa_f}]".ljust(34) + "".join(f"{f([g[k] for g in grupa]):8.1f}" for k in GLOWNE))
    return 0


if __name__ == "__main__":
    sys.exit(main())
