#!/usr/bin/env python3
# Łatka 1.6.6 — naszywka rękawa PKO Bank Polski Ekstraklasy (sponsor tytularny 2026/27) BEZ TŁA, złożona z logo, które gra JUŻ ma
# (assets/ligi/ekstraklasa.png, „PKO Bank Polski | piłka | PKO Bank Polski EKSTRAKLASA”): piłka Ekstraklasy nad napisem z nazwą
# sponsora — układ pionowy na rękaw (jak znak Betclic 1./2./3. Ligi: emblemat + nazwa sponsora). Logotypu nie przerysowujemy ani
# nie pobieramy nic nowego — tylko wycinamy i przestawiamy elementy istniejącego pliku. Dwa warianty koloru (biały na ciemną
# tkaninę, granat na jasną) — wybór wg koloru rękawa (naszywkiWektorowe.wariantNaPodloze), jak warianty znaku Betclic.
#   python3 -I scripts/latka166/naszywka_ekstraklasy.py
import os, sys
from PIL import Image, ImageFilter
import numpy as np
GRA = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
src = Image.open(os.path.join(GRA, "assets/ligi/ekstraklasa.png")).convert("RGBA")
a = np.array(src)
def ramka(x0, x1):
    al = a[:, x0:x1, 3] > 40
    ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]
    return (x0 + xs[0], ys[0], x0 + xs[-1] + 1, ys[-1] + 1)
pilka = src.crop(ramka(142, 236))   # piłka (sygnet Ekstraklasy)
napis = src.crop(ramka(255, 558))   # „PKO Bank Polski / EKSTRAKLASA”
SKALA, ODST, MARG = 2, 10, 4
pilka = pilka.resize((pilka.width * SKALA, pilka.height * SKALA), Image.LANCZOS)
napis = napis.resize((napis.width * SKALA, napis.height * SKALA), Image.LANCZOS)
W = max(pilka.width, napis.width) + 2 * MARG; H = pilka.height + ODST + napis.height + 2 * MARG
plotno = Image.new("RGBA", (W, H), (0, 0, 0, 0))
plotno.alpha_composite(pilka, ((W - pilka.width) // 2, MARG)); plotno.alpha_composite(napis, ((W - napis.width) // 2, MARG + pilka.height + ODST))
# haft: grubsza nić (pogrubienie konturów o ~2 px w skali 2×) — na rękawie naszywka ma ~5 cm wysokości, cienkie litery
# rozmywałyby się w szarość (zrzut 1.6.6: granat na białym rękawie Legii)
alfa = np.array(plotno.getchannel("A").filter(ImageFilter.MaxFilter(5)))
for nazwa, kolor in (("bialy", (255, 255, 255)), ("granat", (14, 29, 69))):
    wyj = np.zeros((H, W, 4), dtype=np.uint8); wyj[:, :, :3] = kolor; wyj[:, :, 3] = alfa
    p = os.path.join(GRA, f"assets/ligi/ekstraklasa_rekaw_{nazwa}.png")
    Image.fromarray(wyj).save(p, optimize=True); print(p, W, H, f"prop {W / H:.3f}")
