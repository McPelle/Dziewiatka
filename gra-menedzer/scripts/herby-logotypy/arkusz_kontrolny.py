#!/usr/bin/env python3
"""Arkusz kontrolny WSZYSTKICH drużyn województw generowanych: herb tak, jak pokaże go gra (własny albo pierwszej drużyny),
na ciemnym tle interfejsu; czerwona ramka = brak herbu, żółta = mały plik źródłowy (100 px).
  python3 scripts/herby-logotypy/arkusz_kontrolny.py KATALOG_WYJŚCIA [woj …]"""
import json, os, re, sys
from PIL import Image, ImageDraw

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TU); sys.path.insert(0, os.path.join(os.path.dirname(TU), "wojewodztwa"))
import pokrycie  # noqa: E402
from wspolne import DANE, GRA, wczytaj_json  # noqa: E402


def plik(woj, x, hw, po_nazwie):
    h = hw.get(x["id"]) or {}
    if h.get("status") in ("nowy", "istnieje"):
        p = os.path.join(GRA, "assets/herby", f"{h.get('klucz', x['id'])}.png")
        if os.path.exists(p):
            return p
    b = pokrycie.baza_rezerw(x["nazwa"])
    if b and b in po_nazwie:
        return plik(woj, {"id": po_nazwie[b], "nazwa": b}, hw, po_nazwie)
    return None


def main():
    wy = sys.argv[1]; woje = sys.argv[2:] or pokrycie.WOJ
    os.makedirs(wy, exist_ok=True)
    K, W, H, NA = 14, 128, 112, 140
    for woj in woje:
        st = pokrycie.stan(woj)
        hw = wczytaj_json(os.path.join(DANE, woj, "herby.json"), {})
        kl = wczytaj_json(os.path.join(DANE, woj, "kluby.json"), {})
        po_nazwie = {k["nazwaZrodlo"]: f for f, k in kl.items()}
        for s in range(0, len(st), NA):
            cz = st[s:s + NA]
            c = Image.new("RGBA", (K * W, ((len(cz) + K - 1) // K) * H), (14, 29, 69, 255)); d = ImageDraw.Draw(c)
            for i, x in enumerate(cz):
                X, Y = (i % K) * W, (i // K) * H
                p = plik(woj, x, hw, po_nazwie)
                if p:
                    im = Image.open(p).convert("RGBA"); im.thumbnail((84, 84)); c.alpha_composite(im, (X + (W - im.width) // 2, Y + 2))
                kol = (255, 60, 60, 255) if not x["jakosc"] else (255, 210, 0, 255) if x["jakosc"] == "100px" else None
                if kol:
                    d.rectangle((X + 1, Y + 1, X + W - 2, Y + H - 2), outline=kol, width=2)
                d.text((X + 3, Y + 88), x["nazwa"][:22], fill=(255, 255, 255, 255))
                d.text((X + 3, Y + 99), f"{x['id']} {x['liga']}"[:22], fill=(170, 170, 170, 255))
            c.save(os.path.join(wy, f"{woj}_{s // NA + 1:02d}.png"))
        print(woj, len(st))


if __name__ == "__main__":
    main()
