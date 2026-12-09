#!/usr/bin/env python3
"""Naszywki rozgrywek konfederacji spoza UEFA (#1162 D) — z pobranych oficjalnych plików do assets/naszywki/konf_*.png.

Użycie:  python3 -I scripts/naszywki/konfederacje_przygotuj.py <katalog_pobranych> <assets/naszywki>
Pliki wejściowe (nazwy jak w ZRODLA_KONFEDERACJE.md, kolumna „plik pobrany”) pobiera się ręcznie z oficjalnych stron konfederacji
(uczciwy User-Agent, odstępy, robots.txt — oceaniafootball.com: Crawl-delay 30). SVG renderuje inkscape.
Zasada: znak NIE jest przerysowywany — tylko przycięty, przeskalowany i (gdy oryginał jest jasny/biały) położony na polu
naszywki w barwie organizatora; Libertadores — okrągła czarna naszywka z białą obwódką jak na rysunku w Manual de Clubes 2026 (5.8.4).
"""
import os, subprocess, sys, tempfile
from PIL import Image, ImageDraw

WE, WY = sys.argv[1], sys.argv[2]
MAX = 512  # dłuższy bok wyniku (tekstura rękawa ≤ 512 px wystarcza; pamięć iOS)


def svg_png(plik, szer=1200):
    t = tempfile.mktemp(suffix=".png")
    subprocess.run(["inkscape", plik, "--export-type=png", f"--export-width={szer}", f"--export-filename={t}"], check=True, capture_output=True)
    return Image.open(t).convert("RGBA")


def wczytaj(n):
    p = os.path.join(WE, n)
    return svg_png(p) if n.endswith(".svg") else Image.open(p).convert("RGBA")


def przytnij(im):
    b = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    return im.crop(b) if b else im


def bez_bieli(im, prog=40):
    """Białe tło → przezroczystość (alfa z odległości od bieli) — tylko dla plików z białym polem."""
    px = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]; d = 255 - min(r, g, b)
            if d < prog: px[x, y] = (r, g, b, int(a * d / prog))
    return im


def skaluj(im, m=MAX):
    s = m / max(im.size)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS) if s < 1 else im


def na_polu(znak, tlo, obw=None, kolo=False, margines=0.12, prop=None):
    """Znak wpisany w pole naszywki (prostokąt z zaokrągleniem albo koło) — pole w barwie organizatora."""
    znak = przytnij(znak)
    if kolo: W = H = 600
    else:
        r = znak.width / znak.height; pr = prop or max(0.62, min(2.8, r))
        W, H = (600, round(600 / pr)) if pr >= 1 else (round(600 * pr), 600)
    pole = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(pole)
    gr = round(min(W, H) * 0.035)
    if kolo:
        d.ellipse((2, 2, W - 3, H - 3), fill=obw or tlo); d.ellipse((2 + gr, 2 + gr, W - 3 - gr, H - 3 - gr), fill=tlo)
    else:
        rr = round(min(W, H) * 0.14)
        d.rounded_rectangle((2, 2, W - 3, H - 3), rr, fill=obw or tlo)
        d.rounded_rectangle((2 + gr, 2 + gr, W - 3 - gr, H - 3 - gr), max(1, rr - gr), fill=tlo)
    m = round(min(W, H) * margines) + gr
    sw, sh = (W - 2 * m, H - 2 * m)
    if kolo: sw = sh = round((W - 2 * gr) * 0.62)
    s = min(sw / znak.width, sh / znak.height)
    z = znak.resize((round(znak.width * s), round(znak.height * s)), Image.LANCZOS)
    pole.alpha_composite(z, ((W - z.width) // 2, (H - z.height) // 2))
    return pole


def zapisz(im, nazwa):
    im = skaluj(przytnij(im))
    # paleta 256 kolorów z alfą (FASTOCTREE) — ~3× mniejszy plik, bez widocznej straty na rękawie
    im.quantize(256, method=Image.Quantize.FASTOCTREE).save(os.path.join(WY, nazwa), optimize=True)
    print(f"{nazwa:42s} {im.width}x{im.height}  prop {im.width / im.height:.3f}")


# ——— CONMEBOL ———
lib = przytnij(bez_bieli(przytnij(svg_png(os.path.join(WE, "cm_lib_fav.svg"), 1400)).crop((0, 0, 1400, 1400)), 60))
zapisz(na_polu(lib, (17, 17, 17, 255), (255, 255, 255, 255), kolo=True), "konf_libertadores.png")
zapisz(na_polu(wczytaj("cm_sudamericana3.png"), (11, 37, 89, 255), (255, 255, 255, 255), kolo=True), "konf_sudamericana.png")
zapisz(wczytaj("cm_copa2024.png"), "konf_copa_america_2024.png")
# ——— CONCACAF ———
zapisz(na_polu(wczytaj("cc_ccc.svg"), (255, 255, 255, 255), (11, 23, 48, 255)), "konf_concacaf_champions_cup.png")
zapisz(na_polu(wczytaj("cc_goldcup.svg"), (17, 17, 17, 255), (201, 154, 46, 255)), "konf_gold_cup.png")
zapisz(na_polu(wczytaj("cc_cnl_icon.png"), (11, 15, 30, 255), (0, 163, 224, 255)), "konf_concacaf_nations_league.png")
zapisz(na_polu(wczytaj("cc_qual.svg"), (255, 255, 255, 255), (17, 17, 17, 255), margines=0.08), "konf_concacaf_qualifiers_2026.png")
# ——— CAF ———
# znaki CAF: tylko sygnet rozgrywek (trofeum / emblemat edycji) — bez lockupu „CAF | sponsor tytularny” (gra nie pokazuje
# prawdziwych marek komercyjnych poza sponsorami rozgrywek PZPN); cięcie po pustym pasie między sygnetem a lockupem
zapisz(na_polu(wczytaj("caf_cl.png").crop((0, 0, 1920, 1164)), (255, 255, 255, 255), (17, 17, 17, 255), kolo=True), "konf_caf_champions_league.png")
zapisz(na_polu(wczytaj("caf_cc.png").crop((0, 0, 1920, 1054)), (255, 255, 255, 255), (17, 17, 17, 255), kolo=True), "konf_caf_confederation_cup.png")
zapisz(wczytaj("caf_afcon2025.png").crop((0, 0, 1086, 1784)), "konf_afcon_2027.png")
# ——— AFC ———
zapisz(na_polu(wczytaj("afc_acle_h.png"), (32, 18, 77, 255), (196, 164, 104, 255), margines=0.08), "konf_afc_champions_league_elite.png")
zapisz(na_polu(wczytaj("afc_ac2027.png"), (255, 255, 255, 255), (0, 84, 61, 255), margines=0.07), "konf_afc_asian_cup_2027.png")
zapisz(na_polu(wczytaj("afc_ac_h_white.svg"), (10, 61, 145, 255), (255, 255, 255, 255), margines=0.1, prop=2.4), "konf_afc_asian_qualifiers.png")
# ——— OFC ———
zapisz(na_polu(wczytaj("ofc_mcl.png"), (11, 79, 108, 255), (255, 255, 255, 255), margines=0.08), "konf_ofc_champions_league.png")
