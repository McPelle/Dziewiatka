#!/usr/bin/env python3
"""Dobieranie ORYGINALNYCH herbów drużynom bez herbu w województwach generowanych (scripts/wojewodztwa/dane/<woj>/).

  python3 scripts/herby-logotypy/herby_dobierz.py [--woj X ...] [--sucho] [--ulepsz]

Kolejność źródeł (tylko publiczne strony bez logowania, uczciwy User-Agent, pamięć podręczna dane/<woj>/cache):
 1. futbolowo.pl — herb z profilu klubu zebranego przez etap `futbolowo` (futbolowo.json), gdy etap `herby` go nie przetworzył,
 2. herby_reczne.json (ten katalog) — źródła znalezione ręcznie (strona klubu/gminy, Wikimedia Commons, baza herbów ZPN,
    serwisy wyników), KAŻDE z adresem pliku i strony, na której herb jest opublikowany jako herb tego klubu.
Obróbka: ten sam proces co w grze (scripts/wojewodztwa/herby.py: wytnij — białe tło od krawędzi, kadrowanie, premultiplikacja
alfy, 256 px, PNG assets/herby/<id>.png); SVG → Inkscape. Zaślepki/jednolite obrazy odrzucane.
Zapis: dopisuje pojedyncze wpisy do dane/<woj>/herby.json (czyta plik tuż przed zapisem; cudzych wpisów nie zmienia):
  {"status": "nowy", "klucz": id, "zrodlo": URL pliku, "zrodloTyp": "futbolowo"|"reczne", "strona": URL strony, "opis": …, "kolory": …}
Domyślnie tylko drużyny BEZ herbu; --ulepsz: także herby z tabeli regiowyniki.pl (100 px), gdy jest źródło ręczne lepszej jakości.
"""
import argparse, io, json, os, re, subprocess, sys, tempfile
from collections import Counter

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(TU), "wojewodztwa"))
from wspolne import DANE, GRA, log, pobierz, wczytaj_json, zapisz_json  # noqa: E402
import herby as herbylib  # noqa: E402
import pokrycie  # noqa: E402

RECZNE = os.path.join(TU, "herby_reczne.json")


def svg_png(b: bytes):
    with tempfile.TemporaryDirectory() as d:
        we, wy = os.path.join(d, "h.svg"), os.path.join(d, "h.png")
        open(we, "wb").write(b)
        subprocess.run(["inkscape", we, "--export-type=png", f"--export-filename={wy}", "-w", "600"], check=True, capture_output=True, timeout=120)
        return open(wy, "rb").read()


def obrob(b: bytes, url: str):
    if b[:5] in (b"<?xml", b"<svg ") or url.lower().split("?")[0].endswith(".svg"):
        b = svg_png(b)
    if b[:4] == b"RIFF" or b[:6] in (b"GIF87a", b"GIF89a") or url.lower().endswith((".webp", ".gif", ".avif")):
        from PIL import Image
        im = Image.open(io.BytesIO(b)).convert("RGBA"); bio = io.BytesIO(); im.save(bio, "PNG"); b = bio.getvalue()
    if herbylib.jest_zaslepka(b, Counter()):
        return None
    return herbylib.wytnij(b)


def zapisz_wpis(woj, fid, wpis, im):
    herbylib.zapisz(im, os.path.join(GRA, "assets/herby", f"{fid}.png"))
    p = os.path.join(DANE, woj, "herby.json")
    hw = wczytaj_json(p, {})  # świeży odczyt — pipeline województw może pracować równolegle
    stary = hw.get(fid) or {}
    if stary.get("zrodlo"):
        wpis["poprzednieZrodlo"] = stary["zrodlo"]
    hw[fid] = {"status": "nowy", "klucz": fid, **wpis, "kolory": herbylib.dominujace(im)}
    zapisz_json(p, hw)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--woj", nargs="*", default=pokrycie.WOJ)
    ap.add_argument("--sucho", action="store_true")
    ap.add_argument("--ulepsz", action="store_true")
    a = ap.parse_args()
    rec = wczytaj_json(RECZNE, {})
    for woj in a.woj:
        c = os.path.join(DANE, woj, "cache")
        stan = pokrycie.stan(woj)
        fw = wczytaj_json(os.path.join(DANE, woj, "futbolowo.json"), {})
        r = {k: v for k, v in (rec.get(woj) or {}).items() if not k.startswith("_")}
        nowe = Counter()
        for x in stan:
            fid = x["id"]
            if x["jakosc"] and not (a.ulepsz and x["jakosc"] == "100px" and fid in r and not x["zrodlo"].startswith("herb pierwszej")):
                continue
            kand = []
            if fid in r and r[fid].get("url"):
                e = r[fid]
                kand.append((e["url"], {"zrodloTyp": "reczne", "strona": e.get("strona"), "opis": e.get("opis")}))
            for u in (fw.get(fid) or {}).get("herb", [])[:1]:
                kand.append((u, {"zrodloTyp": "futbolowo", "strona": (fw.get(fid) or {}).get("url")}))
            for u, meta in kand:
                b = pobierz(u, c, binarny=True)
                if not b:
                    log(f"  ! {x['nazwa']}: nie pobrano {u}"); continue
                try:
                    im = obrob(b, u)
                except Exception as e:  # noqa: BLE001
                    log(f"  ! {x['nazwa']}: {e}"); im = None
                if im is None:
                    log(f"  ! {x['nazwa']}: obraz odrzucony (zaślepka/brak herbu) {u}"); continue
                log(f"  + {woj} [{fid}] {x['nazwa']} ← {u}")
                if not a.sucho:
                    zapisz_wpis(woj, fid, {"zrodlo": u, **{k: v for k, v in meta.items() if v}}, im)
                nowe[meta["zrodloTyp"]] += 1
                break
        log(f"{woj}: dopisane {dict(nowe)}")


if __name__ == "__main__":
    main()
