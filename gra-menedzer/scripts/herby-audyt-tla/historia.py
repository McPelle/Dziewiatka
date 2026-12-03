#!/usr/bin/env python3
"""Porównanie herbów/emblematów z historią git: czy plik, który wcześniej był poprawnie wycięty (przezroczyste tło),
nie został ostatnio nadpisany wersją z tłem (kafelek, prostokąt, obwódka) albo wyraźnie gorszą (mniejszą, rozmytą).

  python3 scripts/herby-audyt-tla/historia.py [--od "3 days ago"] [--wyjscie KATALOG] [--przywroc]

Dla każdego pliku zmienionego od --od: wszystkie wersje z historii (git log --follow) oceniane jak w audyt.py.
REGRESJA = obecna wersja ma twardą wadę (BRAK_ALFY/PROSTOKAT/SZACHOWNICA) albo kryjące narożniki i ramkę („kafelek”),
a któraś wcześniejsza — nie. Uwaga: wcześniejsza wersja bywa INNYM znakiem (np. herb podmieniony na właściwy) — zawsze obejrzyj
arkusz regresje.png przed --przywroc (zapisuje najnowszą dobrą wersję). Pełny przebieg ~15 min (git log/show na plik).
"""
from __future__ import annotations

import argparse, io, json, os, subprocess, sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audyt  # noqa: E402

GRA = audyt.GRA
REPO = subprocess.run(["git", "rev-parse", "--show-toplevel"], cwd=GRA, capture_output=True, text=True).stdout.strip()
PREFIKS = os.path.relpath(GRA, REPO)


def git(*a, binarny=False):
    r = subprocess.run(["git", *a], cwd=REPO, capture_output=True)
    return r.stdout if binarny else r.stdout.decode("utf-8", "replace")


def zmienione(od):
    out = git("log", f"--since={od}", "--diff-filter=M", "--name-only", "--format=", "--", f"{PREFIKS}/assets/herby", f"{PREFIKS}/assets/ligi")
    return sorted({l for l in out.splitlines() if l.endswith(".png")})


def wersje(sciezka):
    return [l.split(" ", 1) for l in git("log", "--format=%h %ad", "--date=short", "--", sciezka).splitlines()]


def ocen_bajty(b):
    a = np.asarray(Image.open(io.BytesIO(b)).convert("RGBA")).astype(np.int32)
    return audyt.ocena(a)


ZLE = set(audyt.TWARDE)  # OBWODKA i spadek udziału przezroczystości dają głównie fałszywe alarmy (ostrzejsze herby z ciaśniejszym kadrem)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--od", default="3 days ago")
    ap.add_argument("--wyjscie")
    ap.add_argument("--przywroc", action="store_true")
    a = ap.parse_args()
    pliki = zmienione(a.od)
    wyj = audyt.wyjatki()
    regresje = []
    for i, p in enumerate(pliki):
        rel = os.path.relpath(p, PREFIKS)
        if not os.path.exists(os.path.join(GRA, rel)):
            continue
        teraz = audyt.ocena(audyt.rgba(os.path.join(GRA, rel)))
        wers = wersje(p)
        for h, data in wers[1:]:
            b = git("show", f"{h}:{p}", binarny=True)
            if not b:
                continue
            try:
                o = ocen_bajty(b)
            except Exception:  # noqa: BLE001
                continue
            gorsza = (set(teraz["wady"]) & ZLE) - set(o["wady"])
            # kafelek: obecna wersja ma kryjące narożniki i ramkę, a wcześniejsza nie
            kafel = teraz.get("rogi", 0) >= 3 and teraz.get("ramka", 0) >= 0.85 and o.get("rogi", 0) < 2
            if (gorsza or kafel) and rel not in wyj:
                regresje.append({"plik": rel, "dobra": h, "data": data, "teraz": teraz["wady"], "wtedy": o["wady"],
                                 "przezrTeraz": teraz["przezroczyste"], "przezrWtedy": o["przezroczyste"]})
                break
        if i % 500 == 0:
            print(f"  {i}/{len(pliki)}", file=sys.stderr)
    print(f"zmienione od {a.od}: {len(pliki)} plików; podejrzenie regresji: {len(regresje)}")
    for r in regresje:
        print(f"  {r['plik']}: teraz {r['teraz']} {r['przezrTeraz']} ← {r['dobra']} ({r['data']}) {r['wtedy']} {r['przezrWtedy']}")
    if a.wyjscie:
        os.makedirs(a.wyjscie, exist_ok=True)
        json.dump(regresje, open(os.path.join(a.wyjscie, "regresje.json"), "w"), ensure_ascii=False, indent=1)
        poz = []
        for r in regresje:
            poz.append((os.path.join(GRA, r["plik"]), "TERAZ " + os.path.basename(r["plik"])[:-4], (255, 80, 80)))
            poz.append((io.BytesIO(git("show", f"{r['dobra']}:{PREFIKS}/{r['plik']}", binarny=True)), r["dobra"] + " " + os.path.basename(r["plik"])[:-4], (80, 220, 120)))
        if poz:
            audyt.arkusz(poz, os.path.join(a.wyjscie, "regresje.png"), kol=10, bok=96)
    if a.przywroc:
        for r in regresje:
            b = git("show", f"{r['dobra']}:{PREFIKS}/{r['plik']}", binarny=True)
            open(os.path.join(GRA, r["plik"]), "wb").write(b)
            print(f"  przywrócono {r['plik']} z {r['dobra']}")


if __name__ == "__main__":
    main()
