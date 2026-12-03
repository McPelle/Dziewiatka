#!/usr/bin/env python3
"""Herby wklejone jako prostokąt z tłem → przezroczyste tło (przepisy po ocenie wzrokowej: dane/tla_przepisy.json).

  python3 scripts/oryginaly/tla.py --podglad KATALOG   # tylko arkusz „przed | po” (nic nie zapisuje w grze)
  python3 scripts/oryginaly/tla.py                     # zapis w miejscu oryginału (assets/herby/…, te same klucze)

Źródło obrazu: plik herbu ze źródła pipeline'u województw (dane/<woj>/herby.json → `zrodlo`, z jego pamięci podręcznej;
zwykle 300 px z futbolowo.pl lub plik z bazy herbów związku — wyższa rozdzielczość niż wycięte 256 px), a gdy go nie ma —
kopia obecnego pliku sprzed pierwszej zmiany (dane/cache/tla_kopie/). Metoda `kandydat` — lepszy, już przezroczysty plik
z publicznego źródła (url w przepisie; źródło trafia do dane/herby_zrodla.json). Wynik: najwyższa dostępna rozdzielczość
(maks. 512 px), przezroczyste tło, paleta 256 kolorów (jak herby.zapisz). Pliki zmienione przez innego agenta po
ostatniej ocenie (mtime > `ocenione` w przepisie) są pomijane — do ponownej oceny.
"""
import argparse, glob, io, json, os, shutil, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image  # noqa: E402

import wytnij_tlo as wt  # noqa: E402
import zrodla  # noqa: E402
from gra import DANE, GRA, WOJ_DIR  # noqa: E402
import wspolne  # noqa: E402

PRZEPISY = os.path.join(DANE, "tla_przepisy.json")
KOPIE = os.path.join(DANE, "cache", "tla_kopie")


def plik_gry(nazwa):
    for p in glob.glob(os.path.join(GRA, "assets/herby/**/", nazwa), recursive=True) + [os.path.join(GRA, "assets/herby", nazwa)]:
        if os.path.exists(p):
            return p
    return None


def zrodlo_pipeline(nazwa):
    fid = nazwa[:-4]
    for w in sorted(x for x in os.listdir(os.path.join(WOJ_DIR, "dane")) if os.path.isdir(os.path.join(WOJ_DIR, "dane", x))):
        hw = wspolne.wczytaj_json(os.path.join(WOJ_DIR, "dane", w, "herby.json"), {}) or {}
        h = hw.get(fid)
        if h and str(h.get("zrodlo", "")).startswith("http") and "regiowyniki" not in h["zrodlo"]:
            b = wspolne.pobierz(h["zrodlo"], os.path.join(WOJ_DIR, "dane", w, "cache"), binarny=True, proby=1)
            if b:
                return Image.open(io.BytesIO(b)).convert("RGBA"), h["zrodlo"]
    return None, None


def wykonaj(nazwa, p):
    """→ (obraz RGBA | None, opis źródła)"""
    m = p["metoda"]
    if m in ("zostaw", "szukaj"):
        return None, None
    if m == "kandydat":
        b = zrodla.pobierz(p["url"], binarny=True)
        im = Image.open(io.BytesIO(b)).convert("RGBA")
        maska = wt.np.asarray(im)[..., 3] > 8
        if maska.mean() > 0.97:  # kandydat bez przezroczystości — wycinamy biel od krawędzi
            maska = wt.biel(im)
        return wt.wykoncz(im, maska, piorko=0), p["url"]
    src, opis = zrodlo_pipeline(nazwa)
    if src is None:
        g = plik_gry(nazwa)
        kop = os.path.join(KOPIE, nazwa)
        if not os.path.exists(kop):
            os.makedirs(KOPIE, exist_ok=True); shutil.copy2(g, kop)
        src, opis = Image.open(kop).convert("RGBA"), "obecny plik (kopia sprzed zmiany)"
    bb = src.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if bb:
        src = src.crop(bb)  # przezroczysta ramka pliku źródłowego (np. futbolowo) → tło zaczyna się od krawędzi kadru
    if m == "gc":
        maska = wt.grabcut(src, 0.01, ramka=p.get("ramka"))
    elif m == "zal":
        maska = wt.zalewanie(src, p.get("tol", 30))
    elif m == "kolor":
        maska = wt.kolor(src, tuple(p.get("rgb", (0, 0, 0))), p.get("tol", 60), p.get("mediana", 0))
    elif m == "biel":
        maska = wt.biel(src, p.get("prog", 226))
    else:
        raise ValueError(m)
    if p.get("otoczka"):
        maska = wt.otoczka(maska)
    return wt.wykoncz(src, maska, wyspy=p.get("wyspy", 0.01)), opis


def zapisz(im, sciezka):
    if max(im.size) > 512:
        s = 512 / max(im.size)
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    q = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    q.save(sciezka, optimize=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--podglad", help="katalog na arkusz przed/po (bez zapisu w grze)")
    ap.add_argument("pliki", nargs="*")
    a = ap.parse_args()
    prz = json.load(open(PRZEPISY, encoding="utf-8"))
    zr = wspolne.wczytaj_json(os.path.join(DANE, "herby_zrodla.json"), {}) or {}
    pary, zmienione, pominiete = [], [], []
    for nazwa, p in prz.items():
        if nazwa.startswith("_") or (a.pliki and nazwa not in a.pliki):
            continue
        g = plik_gry(nazwa)
        if not g:
            print(f"  ? brak pliku {nazwa}"); continue
        if p.get("ocenione") and os.path.getmtime(g) > p["ocenione"] + 5 and not a.podglad:
            pominiete.append(nazwa); continue
        im, opis = wykonaj(nazwa, p)
        if im is None:
            continue
        pary += [(g, nazwa + " przed"), (im, f"po: {p['metoda']}")]
        if a.podglad:
            continue
        zapisz(im, g)
        p["ocenione"] = os.path.getmtime(g)
        klucz = os.path.relpath(g, os.path.join(GRA, "assets/herby"))[:-4]
        zr[klucz] = {**zr.get(klucz, {}), "plik": os.path.relpath(g, GRA), "tryb": "podmiana pliku w miejscu (tło usunięte)",
                     "metoda": p["metoda"], "zrodlo": p.get("zrodlo") or opis, "url": p.get("url") or (opis if str(opis).startswith("http") else None),
                     "licencja": p.get("licencja") or "jak dotychczas w grze (znak klubu ze strony klubu/związku/serwisu wyników)",
                     "data": time.strftime("%Y-%m-%d")}
        zmienione.append(nazwa)
    if a.podglad:
        import arkusz
        os.makedirs(a.podglad, exist_ok=True)
        for i in range(0, len(pary), 32):
            arkusz.arkusz(pary[i:i + 32], os.path.join(a.podglad, f"tla_{i // 32:02d}.png"), bok=110, kolumny=4)
        print(f"podgląd: {len(pary) // 2} herbów → {a.podglad}")
        return
    json.dump(prz, open(PRZEPISY, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    wspolne.zapisz_json(os.path.join(DANE, "herby_zrodla.json"), zr)
    print(f"zapisano {len(zmienione)}; pominięte (zmienione przez innego agenta po ocenie): {pominiete}")


if __name__ == "__main__":
    main()
