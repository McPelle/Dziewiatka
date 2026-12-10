#!/usr/bin/env python3
"""Naszywki lig zagranicznych klubów UEFA (#84, łatka 1.7) — z pobranych oficjalnych plików do assets/naszywki/liga_*.png.

Użycie:  python3 -I scripts/naszywki/zagraniczne_przygotuj.py <katalog_pobranych> <assets/naszywki>
Pliki wejściowe (pobrane ręcznie z oficjalnych stron lig, uczciwy User-Agent, odstępy — szczegóły w ZRODLA_ZAGRANICZNE.md):
  pl_icons.svg      — sprite ikon premierleague.com (/resources/v1.58.7/i/svg-output/icons.svg), symbol „icn-pl-icon-purple”
  bundesliga.html   — strona bundesliga.com/de/bundesliga, inline <svg class="logo-svg"> (klasy CSS → kolory z arkusza strony)
  ed_sprite.svg     — sprite eredivisie.nl (/build/svg/symbol/svg/sprite.symbol.svg), symbol „logo-full”
Zasada: znak NIE jest przerysowywany — tylko wycięty ze sprite'a/strony, przycięty do samego znaku (bez napisu i bez sponsora),
przeskalowany; bez tła (alfa).
"""
import os, re, subprocess, sys, tempfile
from PIL import Image

WE, WY = sys.argv[1], sys.argv[2]
MAX = 512


def symbol(sprite, ident, viewbox=None):
    src = open(os.path.join(WE, sprite), encoding="utf-8").read()
    m = re.search(r'<symbol[^>]*\bid="%s"[^>]*>(.*?)</symbol>' % re.escape(ident), src, re.S)
    vb = viewbox or re.search(r'viewBox="([^"]+)"', re.match(r"<symbol([^>]*)>", m.group(0)).group(1)).group(1)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{m.group(1)}</svg>'


def bundesliga():
    src = open(os.path.join(WE, "bundesliga.html"), encoding="utf-8", errors="replace").read()
    s = re.search(r'<svg[^>]*class="logo-svg"[^>]*>.*?</svg>', src, re.S).group(0)
    s = re.sub(r'_ngcontent-[\w-]+=""', "", s).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"', 1)
    # kolory z arkusza strony: .logo-red #d20515, .logo-white #fff; napis (.logo-text) odcięty — na rękawie sam znak
    s = s.replace('class="logo-red"', 'fill="#d20515"').replace('class="logo-white"', 'fill="#ffffff"')
    s = re.sub(r'<path[^>]*class="logo-text"[^>]*>(</path>)?', "", s)
    return re.sub(r'viewBox="[^"]+"', 'viewBox="56.69 56.69 255.12 204.09"', s, count=1)  # dokładnie czerwone pole znaku


def render(svg, szer=1400):
    a = tempfile.mktemp(suffix=".svg"); b = tempfile.mktemp(suffix=".png")
    open(a, "w", encoding="utf-8").write(svg)
    subprocess.run(["inkscape", a, "--export-type=png", f"--export-width={szer}", f"--export-filename={b}"], check=True, capture_output=True)
    im = Image.open(b).convert("RGBA"); os.remove(a); os.remove(b); return im


def zapisz(im, nazwa):
    bb = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox(); im = im.crop(bb)
    s = MAX / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.quantize(256, method=Image.Quantize.FASTOCTREE).save(os.path.join(WY, nazwa), optimize=True)
    print(f"{nazwa:24s} {im.width}x{im.height}  prop {im.width / im.height:.3f}")


zapisz(render(symbol("pl_icons.svg", "icn-pl-icon-purple")), "liga_eng.png")
zapisz(render(bundesliga()), "liga_ger.png")
zapisz(render(symbol("ed_sprite.svg", "logo-full", "0 0 75.3 75")), "liga_ned.png")  # sam znak „e” (bez napisu)
