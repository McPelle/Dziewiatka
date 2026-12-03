#!/usr/bin/env python3
"""Ponowne wycięcie emblematów MZPN na białej karcie (Keeza: klasa okręgowa, A, B) BEZ pobierania całego zestawu logotypów:
bierze z tabeli EMBLEMATY (scripts/herby-logotypy/logotypy.py) tylko wpisy z "bialeTlo", przetwarza je tym samym kodem
(plik z pamięci podręcznej → z_bialego → kadr → zapis atomowy) i aktualizuje proporcje w src/ui/logaLigGen.ts.
  python3 scripts/herby-audyt-tla/emblematy_mzpn.py [--sucho]
"""
import io, os, re, sys

import numpy as np
from PIL import Image

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(TU), "herby-logotypy")); sys.path.insert(0, os.path.join(os.path.dirname(TU), "wojewodztwa"))
import logotypy as L  # noqa: E402


def main():
    sucho = "--sucho" in sys.argv
    gen = os.path.join(L.GRA, "src/ui/logaLigGen.ts")
    tresc = open(gen, encoding="utf-8").read()
    n = 0
    for e in L.EMBLEMATY:
        if not e.get("bialeTlo"):
            continue
        b = L._bajty(e)
        if not b:
            print(f"  ~ {e['klucz']}: brak źródła w pamięci podręcznej — bez zmian"); continue
        im = Image.open(io.BytesIO(b)).convert("RGBA")
        if max(im.size) > 1600:
            s = 1600 / max(im.size); im = L._premul(im, (round(im.width * s), round(im.height * s)))
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255)); bg.alpha_composite(im)  # przezroczysty margines + biała karta → jedno tło
        im = L.z_bialego(L.do_bajtow(bg))
        plik = f"assets/ligi/{e['klucz']}.png"
        prop = round(im.width / im.height, 3)
        przezr = float((np.array(im)[..., 3] < 16).mean())
        print(f"  {e['klucz']}: {im.size} prop {prop} przezroczyste {przezr:.2f}")
        if not sucho:
            L.zapisz_png(im, os.path.join(L.GRA, plik), paleta=e.get("paleta", False))
            tresc = re.sub(r'(require\("\.\./\.\./' + re.escape(plik) + r'"\), prop: )[\d.]+', lambda m: m[1] + str(prop), tresc)
        n += 1
    if not sucho:
        open(gen + ".tmp", "w", encoding="utf-8").write(tresc); os.replace(gen + ".tmp", gen)
    print(f"emblematów MZPN na białej karcie: {n}")


if __name__ == "__main__":
    main()
