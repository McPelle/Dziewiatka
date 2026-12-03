#!/usr/bin/env python3
"""Audyt przezroczystości herbów klubów, herbów reprezentacji i emblematów lig/ZPN/pucharów (assets/herby/**, assets/ligi).

Gra pokazuje herby i emblematy BEZ TŁA (bez kafelków, plakietek, prostokątów). Ten audyt sprawdza każdy plik:
  BRAK_ALFY    — obraz bez kanału alfa albo cały kryjący (prostokąt z tłem),
  PROSTOKAT    — ≥3 narożniki kryjące i jednolita obwódka (herb wklejony na kwadrat w jednym kolorze),
  LINIA        — cienka linia wzdłuż krawędzi obrazu (resztka ramki tabeli/zrzutu, z której wycięto herb),
  SZACHOWNICA  — w obwódce wzór dwóch szarości („fałszywa przezroczystość” z wyszukiwarek),
  OBWODKA      — cienka (1–2 px) jasna obwódka na granicy z przezroczystością (resztka białego tła / halo JPEG),
  KWADRAT      — ≥3 narożniki kryjące, obwódka niejednolita (herb kwadratowy z natury albo zdjęcie — do obejrzenia).
Wynik: raport JSON + TXT, arkusze miniatur na ciemnym tle UI (#0f1a2e) — wszystkie podejrzane i (opcjonalnie) wszystkie.

  python3 scripts/herby-audyt-tla/audyt.py --wyjscie KATALOG [--wszystkie-arkusze] [--pliki a.png b.png …]
  python3 scripts/herby-audyt-tla/audyt.py --sprawdz          # tylko kod wyjścia: 1, gdy jest plik BRAK_ALFY/PROSTOKAT/SZACHOWNICA
"""
from __future__ import annotations

import argparse, glob, json, os, sys

import numpy as np
from PIL import Image, ImageDraw

GRA = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KATALOGI = ["assets/herby", "assets/ligi"]
TLO_UI = (15, 26, 46, 255)  # #0f1a2e
TWARDE = ("BRAK_ALFY", "PROSTOKAT", "SZACHOWNICA")
WYJATKI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "wyjatki.json")


def pliki_gry():
    wyn = []
    for k in KATALOGI:
        for p in sorted(glob.glob(os.path.join(GRA, k, "**", "*.png"), recursive=True)):
            wyn.append(os.path.relpath(p, GRA))
    return wyn


def rgba(src) -> np.ndarray:
    im = Image.open(src)
    if im.mode == "P" and "transparency" in im.info:
        im = im.convert("RGBA")
    return np.asarray(im.convert("RGBA")).astype(np.int32)


def _szachownica(rgb: np.ndarray) -> bool:
    """rgb: piksele obwódki w kolejności (N,3). Dwie szarości przeplatane regularnie."""
    if len(rgb) < 40:
        return False
    sat = rgb.max(-1) - rgb.min(-1)
    if (sat < 14).mean() < 0.9:
        return False
    v = rgb.mean(-1)
    lo, hi = np.percentile(v, 10), np.percentile(v, 90)
    if hi - lo < 18 or hi - lo > 110:
        return False
    kl = v > (lo + hi) / 2
    if not (0.25 < kl.mean() < 0.75):
        return False
    zmiany = (kl[1:] != kl[:-1]).sum()
    sr = len(kl) / max(1, zmiany)  # średnia długość serii
    return 3 <= sr <= 24


def ocena(a: np.ndarray) -> dict:
    h, w = a.shape[:2]
    al = a[..., 3]
    k = max(2, round(min(h, w) * 0.02))
    rogi = [al[:k, :k].mean(), al[:k, -k:].mean(), al[-k:, :k].mean(), al[-k:, -k:].mean()]
    n_rogi = int(sum(r > 128 for r in rogi))
    ramka = np.concatenate([al[0, :], al[-1, :], al[:, 0], al[:, -1]])
    ramka_kryje = float((ramka > 128).mean())
    pokrycie = float((al > 128).mean())
    przezr = float((al < 16).mean())
    wyn = {"wym": [w, h], "rogi": n_rogi, "ramka": round(ramka_kryje, 3), "pokrycie": round(pokrycie, 3), "przezroczyste": round(przezr, 3)}
    wady = []
    if przezr < 0.005:
        wady.append("BRAK_ALFY")
    # obwódka obrazu (2 px w głąb) — jednolitość koloru
    r = max(1, round(min(h, w) * 0.01))
    obw = np.concatenate([a[r, r:w - r], a[h - 1 - r, r:w - r], a[r:h - r, w - 1 - r], a[h - 1 - r, r:w - r][::-1]])
    obw_k = obw[obw[:, 3] > 128][:, :3]
    if n_rogi >= 3 and ramka_kryje >= 0.85 and len(obw_k):
        med = np.median(obw_k, axis=0)
        jedn = float((np.abs(obw_k - med).sum(-1) < 48).mean())
        wyn["jednolitosc"] = round(jedn, 3)
        if _szachownica(obw_k):
            wady.append("SZACHOWNICA")
        elif jedn >= 0.85 and "BRAK_ALFY" not in wady:
            wady.append("PROSTOKAT")
        elif "BRAK_ALFY" not in wady:
            wady.append("KWADRAT")
    # cienka linia wzdłuż krawędzi obrazu (ramka zrzutu/ tabeli źródła): linia skrajna kryjąca, 3 px w głąb — nie
    k3 = 3
    linie = [(al[0, :], al[k3, :]), (al[-1, :], al[-1 - k3, :]), (al[:, 0], al[:, k3]), (al[:, -1], al[:, -1 - k3])]
    if any((l0 > 128).mean() >= 0.6 and (l3 > 128).mean() < 0.35 for l0, l3 in linie):
        wady.append("LINIA")
    # cienka jasna obwódka: pierścień 0 (granica z przezroczystością) jasny, pierścień 3 px w głąb — nie
    kryje = al > 128
    if kryje.any() and not kryje.all():
        pusty = ~kryje
        sas = np.zeros_like(kryje)
        sas[1:] |= pusty[:-1]; sas[:-1] |= pusty[1:]; sas[:, 1:] |= pusty[:, :-1]; sas[:, :-1] |= pusty[:, 1:]
        g0 = kryje & sas
        # erozja o 3 px
        er = kryje.copy()
        for _ in range(3):
            e = er.copy(); e[1:] &= er[:-1]; e[:-1] &= er[1:]; e[:, 1:] &= er[:, :-1]; e[:, :-1] &= er[:, 1:]; er = e
        er2 = er.copy(); e = er2.copy(); e[1:] &= er2[:-1]; e[:-1] &= er2[1:]; e[:, 1:] &= er2[:, :-1]; e[:, :-1] &= er2[:, 1:]
        g3 = er & ~e
        jasny = (a[..., :3].min(-1) >= 215) & ((a[..., :3].max(-1) - a[..., :3].min(-1)) < 30)
        if g0.sum() > 30 and g3.sum() > 30:
            j0, j3 = float(jasny[g0].mean()), float(jasny[g3].mean())
            wyn["jasnaGranica"] = round(j0, 3); wyn["jasnaGlab"] = round(j3, 3)
            if j0 >= 0.6 and j3 <= 0.25:
                wady.append("OBWODKA")
    wyn["wady"] = wady
    return wyn


def miniatura(src, bok=72) -> Image.Image:
    im = Image.open(src).convert("RGBA")
    im.thumbnail((bok, bok), Image.LANCZOS)
    return im


def arkusz(pozycje, plik, kol=12, bok=72, podpis=True):
    """pozycje: [(źródło, podpis, kolor_ramki|None)] — źródło: ścieżka albo bytes-io."""
    W, H = bok + 28, bok + (30 if podpis else 16)
    wiersze = max(1, (len(pozycje) + kol - 1) // kol)
    c = Image.new("RGBA", (kol * W, wiersze * H), TLO_UI)
    d = ImageDraw.Draw(c)
    for i, (src, nap, kolor) in enumerate(pozycje):
        X, Y = (i % kol) * W, (i // kol) * H
        try:
            m = miniatura(src, bok)
            c.alpha_composite(m, (X + (W - m.width) // 2, Y + 6 + (bok - m.height) // 2))
        except Exception:
            d.text((X + 4, Y + 20), "BŁĄD", fill=(255, 80, 80))
        if kolor:
            d.rectangle([X + 2, Y + 2, X + W - 3, Y + H - 3], outline=kolor)
        if podpis:
            d.text((X + 3, Y + H - 22), nap[:16], fill=(200, 210, 230))
            d.text((X + 3, Y + H - 12), nap[16:32], fill=(140, 150, 170))
    c.convert("RGB").save(plik, optimize=True)


KOLOR = {"LINIA": (0, 255, 200), "BRAK_ALFY": (255, 60, 60), "PROSTOKAT": (255, 140, 0), "SZACHOWNICA": (255, 0, 255), "OBWODKA": (255, 230, 0), "KWADRAT": (90, 170, 255)}


def wyjatki() -> dict:
    try:
        with open(WYJATKI, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return {}


def uzywane() -> set:
    """Pliki, które gra pokazuje: require("…/assets/herby|ligi/….png") w src/ (jak reguła strażnika regula.ts)."""
    import re
    wyn = set()
    for f in glob.glob(os.path.join(GRA, "src", "**", "*.ts*"), recursive=True):
        t = open(f, encoding="utf-8", errors="replace").read()
        if "assets/" not in t:
            continue
        for m in re.finditer(r'require\("([^"]+\.png)"\)', t):
            rel = os.path.relpath(os.path.normpath(os.path.join(os.path.dirname(f), m[1])), GRA)
            if rel.startswith(tuple(k + "/" for k in KATALOGI)):
                wyn.add(rel)
    return wyn


def audyt(pliki):
    wyj = wyjatki()
    uz = uzywane()
    raport = {}
    for p in pliki:
        try:
            o = ocena(rgba(os.path.join(GRA, p)))
        except Exception as e:  # noqa: BLE001
            o = {"blad": str(e), "wady": ["BRAK_ALFY"]}
        o["wGrze"] = p in uz
        if not o["wGrze"] and o["wady"]:
            o["wady"] = ["NIEUZYWANY:" + x for x in o["wady"]]  # leży w assets, ale gra go nie pokazuje (np. flaga zamiast znaku federacji)
        if p in wyj:
            o["wyjatek"] = wyj[p]
            o["wady"] = [x for x in o["wady"] if x not in TWARDE and x != "KWADRAT"]
        raport[p] = o
    return raport


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--wyjscie")
    ap.add_argument("--wszystkie-arkusze", action="store_true")
    ap.add_argument("--pliki", nargs="*")
    ap.add_argument("--sprawdz", action="store_true")
    a = ap.parse_args()
    pliki = a.pliki or pliki_gry()
    raport = audyt(pliki)
    zle = {p: o for p, o in raport.items() if o["wady"]}
    twarde = {p: o for p, o in zle.items() if any(x in TWARDE for x in o["wady"])}
    licz = {}
    for o in zle.values():
        for x in o["wady"]:
            licz[x] = licz.get(x, 0) + 1
    print(f"sprawdzono {len(raport)} plików; z uwagami {len(zle)}; twarde wady (tło) {len(twarde)}; {licz}")
    if a.sprawdz:
        for p, o in twarde.items():
            print(f"  {p}: {o['wady']}")
        sys.exit(1 if twarde else 0)
    if not a.wyjscie:
        return
    os.makedirs(a.wyjscie, exist_ok=True)
    with open(os.path.join(a.wyjscie, "raport.json"), "w", encoding="utf-8") as f:
        json.dump(raport, f, ensure_ascii=False, indent=1)
    with open(os.path.join(a.wyjscie, "raport.txt"), "w", encoding="utf-8") as f:
        for p, o in sorted(zle.items(), key=lambda x: (x[1]["wady"], x[0])):
            f.write(f"{','.join(o['wady']):28s} {p}  {json.dumps({k: v for k, v in o.items() if k != 'wady'}, ensure_ascii=False)}\n")
    for wada in KOLOR:
        poz = [(os.path.join(GRA, p), os.path.basename(p)[:-4], KOLOR[wada]) for p, o in zle.items() if wada in o["wady"]]
        for s in range(0, len(poz), 240):
            arkusz(poz[s:s + 240], os.path.join(a.wyjscie, f"podejrzane_{wada}_{s // 240:02d}.png"))
    if a.wszystkie_arkusze:
        wsz = [(os.path.join(GRA, p), os.path.basename(p)[:-4], KOLOR.get((raport[p]["wady"] or [None])[0])) for p in pliki]
        for s in range(0, len(wsz), 600):
            arkusz(wsz[s:s + 600], os.path.join(a.wyjscie, f"wszystkie_{s // 600:02d}.png"), kol=30, bok=40, podpis=False)


if __name__ == "__main__":
    main()
