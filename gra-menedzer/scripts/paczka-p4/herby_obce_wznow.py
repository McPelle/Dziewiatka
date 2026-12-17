"""Paczka P4, pkt 48 — wznowienie przerwanego etapu `pliki` (scripts/herby-obce/pobierz.py).

Pobiera TYLKO pliki herbów, które w poprzednim przebiegu nie zostały pobrane (klucz w .dane/pliki.json, brak w
.dane/wyciete.json), tym samym modułem sieci co pipeline (siec.py: uczciwy User-Agent, odstęp 1,5 s dla plików,
przy 429 rosnące czekanie, po serii odmów przerwanie). Partiami: pobranie → wycięcie tła (wytnij.py, test strażnika)
→ usunięcie surowych plików z pamięci podręcznej (oszczędność dysku). Wznawialne — kolejne uruchomienie bierze resztę.

  python3 -I scripts/paczka-p4/herby_obce_wznow.py [--partia 150] [--limit N] [--min-mb 400]
  python3 -I scripts/herby-obce/buduj.py && npx tsx scripts/herby-obce/tester.ts
"""
from __future__ import annotations

import os, shutil, sys

KAT = os.path.dirname(os.path.abspath(__file__))
HO = os.path.join(KAT, "..", "herby-obce")
sys.path.insert(0, HO)
from siec import Przerwij, _klucz, _pominiete, log, pobierz, wczytaj  # noqa: E402
import pobierz as P  # noqa: E402
import wytnij  # noqa: E402


def arg(n, d):
    return type(d)(sys.argv[sys.argv.index(n) + 1]) if n in sys.argv else d


def wolne_mb() -> float:
    return shutil.disk_usage(HO).free / 1e6


def main():
    partia = arg("--partia", 150); limit = arg("--limit", 10 ** 9); min_mb = arg("--min-mb", 400.0)
    L = wczytaj("logo.json"); I = wczytaj("pliki.json"); W = wczytaj("wyciete.json")
    klucze = list(dict.fromkeys(f"{l['wiki']}|{l['plik']}" for l in L.values()))
    do = [k for k in klucze if I.get(k) and k not in W][:limit]
    log(f"[wznow] do pobrania {len(do)} plików (pobrane wcześniej: {len(W)})")
    ok = bez = 0
    for i in range(0, len(do), partia):
        if wolne_mb() < min_mb:
            log(f"[wznow] wolne miejsce {wolne_mb():.0f} MB < {min_mb} MB — przerywam"); break
        uzyte = []
        try:
            for k in do[i:i + partia]:
                v = I[k]; b = None
                for url in P.adresy(v):
                    b = pobierz(url, "plik")
                    if b:
                        v["pobrany"] = url; uzyte.append(url); break
                if b: ok += 1
                else: bez += 1
        except Przerwij as e:
            log(f"[wznow] {e}")
            P.zapisz("pliki.json", I); wytnij.main(); _sprzataj(uzyte); break
        P.zapisz("pliki.json", I)
        wytnij.main()
        _sprzataj(uzyte)
        log(f"[wznow] partia {i // partia + 1}: pobrane {ok}, bez pliku {bez}, wolne {wolne_mb():.0f} MB")
    log(f"[wznow] koniec: pobrane {ok}, nieudane {bez}, pominięte po 429: {len(_pominiete)}")


def _sprzataj(urls):
    for u in urls:
        f = _klucz(u)
        if os.path.exists(f):
            os.remove(f)


if __name__ == "__main__":
    main()
