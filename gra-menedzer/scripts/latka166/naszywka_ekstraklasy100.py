#!/usr/bin/env python3
# Łatka 1.6.6 — naszywka rękawa PKO Bank Polski Ekstraklasy na JUBILEUSZOWY sezon 2026/27 (100. sezon ligi): oficjalne logo sezonu
# z ekstraklasa.org (nagłówek serwisu „ekstraklasa-logo-2026”, plik PNG z przezroczystym tłem:
# https://media.cms.ekstraklasa.org/images/originals/019f1d29-4986-7439-8e66-50bc7019bd1b.png, pobrany 15.12.2026) — złota piłka
# Ekstraklasy z „100” nad napisem „PKO Bank Polski EKSTRAKLASA” (układ pionowy na rękaw jak naszywka_ekstraklasy.py; znak PKO
# z lewej części logo pominięty — jak w zwykłej naszywce). Tło już przezroczyste (bez wycinania); haft: pogrubienie liter jak
# w zwykłej naszywce, miękkie przejście złotej piłki utwardzone (alfa ×1,5), żeby krawędź była ostra na tkaninie; biała
# poświata kuli osłabiona (×0,6). Piłka 1,7 × wysokości napisu (przy 1,25 ginęła na rękawie wobec zwykłej naszywki); na jasną
# tkaninę złoto przyciemnione i nasycone (×0,8, jasne złoto logo zlewało się z bielą), na ciemną — złoto oryginalne.
# Dwa warianty koloru napisu (biały na ciemną tkaninę, granat na jasną); piłka zawsze złota (kolor logo jubileuszowego).
#   python3 -I scripts/latka166/naszywka_ekstraklasy100.py <logo-2026.png>
import os, sys
from PIL import Image, ImageFilter
import numpy as np
GRA = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
src = Image.open(sys.argv[1]).convert("RGBA"); a = np.array(src)
def ramka(x0, x1):
    al = a[:, x0:x1, 3] > 40; ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]
    return (x0 + xs[0], ys[0], x0 + xs[-1] + 1, ys[-1] + 1)
pilka = src.crop(ramka(1400, 2500))   # złota piłka z „100”
napis = src.crop(ramka(2650, a.shape[1]))  # „PKO Bank Polski / EKSTRAKLASA”
W_NAP = 860
napis = napis.resize((W_NAP, round(napis.height * W_NAP / napis.width)), Image.LANCZOS)
H_PIL = round(napis.height * 1.7)
pilka = pilka.resize((round(pilka.width * H_PIL / pilka.height), H_PIL), Image.LANCZOS)
MARG, ODST = 8, 18
W = max(pilka.width, napis.width) + 2 * MARG; H = pilka.height + ODST + napis.height + 2 * MARG
pa = np.array(pilka).astype(float); zloto = (pa[:, :, 0] - pa[:, :, 2]) > 40  # złote elementy (piłka, „100”): krawędź utwardzona
pa[:, :, 3] = np.where(zloto, np.clip(pa[:, :, 3] * 1.5, 0, 255), pa[:, :, 3] * 0.6)  # biała poświata kuli — słabiej (bez mgły na ciemnej tkaninie)
pilka = Image.fromarray(pa.astype(np.uint8))
pc = pa.copy(); pc[:, :, :3] = np.where(zloto[:, :, None], np.clip(pc[:, :, :3] * np.array([0.82, 0.74, 0.62]), 0, 255), pc[:, :, :3])
pilkaCiemna = Image.fromarray(pc.astype(np.uint8))  # złoto na jasną tkaninę
# haft napisu: pogrubienie o ~1,5 px (jak zwykła naszywka)
alfaN = np.array(napis.getchannel("A").filter(ImageFilter.MaxFilter(3)))
for nazwa, kolor in (("bialy", (255, 255, 255)), ("granat", (14, 29, 69))):
    n = np.zeros((napis.height, napis.width, 4), dtype=np.uint8); n[:, :, :3] = kolor; n[:, :, 3] = alfaN
    pl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    pl.alpha_composite(pilka if nazwa == "bialy" else pilkaCiemna, ((W - pilka.width) // 2, MARG)); pl.alpha_composite(Image.fromarray(n), ((W - napis.width) // 2, MARG + pilka.height + ODST))
    wy = os.path.join(GRA, f"assets/ligi/ekstraklasa100_rekaw_{nazwa}.png"); pl.save(wy, optimize=True); print(wy, pl.size, round(W / H, 3))
