#!/usr/bin/env python3
"""Etap dodatkowy „herbywiki” — ORYGINALNY herb z infoboksu artykułu klubu na pl.wikipedia (pole „herb”/„logo”),
plik z Wikimedia Commons / pl.wikipedia (Special:FilePath, miniatura 512 px — SVG renderowane przez serwer Wikimedia).

Uruchamiany PO `wiki` (i `wikibezp`), `herby` oraz `herbyzpn` (nie zmienia rdzenia generuj.py):
  python3 scripts/wojewodztwa/herby_wiki.py --woj lubelskie
Zastępuje tylko herby gorszej jakości: brak herbu albo herb z tabeli regiowyniki.pl (100 px). Herbów z bazy związku,
z futbolowo.pl (do 500 px) i istniejących w grze nie rusza. Ten sam proces obróbki (herby.wytnij → 256 px PNG).
"""
import argparse, os, re, sys, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import GRA, katalog_woj, konfig, log, pobierz, wczytaj_json, zapisz_json
import herby as herbylib, wiki


def plik_herbu(tekst):
    m = re.search(r"\{\{\s*Klub (?:piłkarski|sportowy) infobox(.*?)\n\}\}", tekst or "", re.S)
    if not m:
        return None
    for pole in ("herb", "logo", "grafika", "emblemat"):
        v = re.search(rf"\|\s*{pole}\s*=\s*([^\n|]*)", m.group(1))
        if v:
            f = re.sub(r"^\[\[(?:Plik|File|Grafika|Image):", "", v.group(1).strip(), flags=re.I).split("|")[0].strip(" ]")
            f = re.sub(r"^(Plik|File|Grafika|Image):", "", f, flags=re.I).strip()
            if re.search(r"\.(png|svg|jpe?g|gif)$", f, re.I):
                return f
    return None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--woj", required=True)
    a = ap.parse_args()
    konfig(a.woj)
    d = katalog_woj(a.woj); c = os.path.join(d, "cache")
    kl = wczytaj_json(os.path.join(d, "kluby.json"))
    ww = wczytaj_json(os.path.join(d, "wiki.json"), {})
    hw = wczytaj_json(os.path.join(d, "herby.json"), {})
    nowe = 0
    for fid, k in kl.items():
        if re.search(r"\s(II|III|IV)(\s|/|$)", k["nazwaZrodlo"]):
            continue
        h = hw.get(fid) or {}
        if h.get("status") == "istnieje" or h.get("zrodloTyp") in ("bazaZpn", "wiki") or "futbolowo" in (h.get("zrodlo") or ""):
            continue
        art = (ww.get(fid) or {}).get("artykul")
        if not art:
            continue
        f = plik_herbu(wiki.raw(art, c))
        if not f:
            continue
        url = "https://pl.wikipedia.org/wiki/Special:FilePath/" + urllib.parse.quote(f.replace(" ", "_")) + "?width=512"
        b = pobierz(url, c, binarny=True)
        if not b:
            continue
        try:
            im = herbylib.wytnij(b)
        except Exception:
            im = None
        if im is None:
            continue
        herbylib.zapisz(im, os.path.join(GRA, "assets/herby", f"{fid}.png"))
        hw[fid] = {"status": "nowy", "klucz": fid, "zrodlo": f"pl.wikipedia: {art} — plik {f}", "zrodloTyp": "wiki",
                   "kolory": herbylib.dominujace(im), **({"poprzednieZrodlo": h["zrodlo"]} if h.get("zrodlo") else {})}
        nowe += 1
        log(f"  {k['nazwaZrodlo']} ← {f}")
    # druga runda regiowyniki: herb z listy meczów (idMeczowe ≠ id w tabeli — etap `herby` szukał pod złym id)
    import regio
    zreg = 0
    for fid, k in kl.items():
        h = hw.get(fid) or {}
        idm = k.get("idMeczowe")
        if h.get("status") in ("nowy", "istnieje") or not idm or str(idm) == "0" or idm == fid or re.search(r"\s(II|III|IV)(\s|/|$)", k["nazwaZrodlo"]):
            continue
        b = pobierz(regio.herb_url(idm), c, binarny=True)
        if not b or herbylib.jest_zaslepka(b, __import__("collections").Counter()):
            continue
        try:
            im = herbylib.wytnij(b)
        except Exception:
            im = None
        if im is None:
            continue
        herbylib.zapisz(im, os.path.join(GRA, "assets/herby", f"{fid}.png"))
        hw[fid] = {"status": "nowy", "klucz": fid, "zrodlo": regio.herb_url(idm), "zrodloTyp": "regiowyniki-idMeczowe", "kolory": herbylib.dominujace(im)}
        zreg += 1
    zapisz_json(os.path.join(d, "herby.json"), hw)
    log(f"herby z Wikipedii: {nowe}; z regiowyniki (id z listy meczów): {zreg}")


if __name__ == "__main__":
    main()
