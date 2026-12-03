"""Arkusz kontrolny (kontakt) herbów do oceny wzrokowej: na ciemnym i jasnym tle, z podpisem.
python3 arkusz.py <wyjście.png> <plik1> [<plik2> …]   albo   import arkusz; arkusz.arkusz(pary, wyjście)"""
import sys
from PIL import Image, ImageDraw, ImageFont


def arkusz(pary, wyj, bok=96, kolumny=8):
    """pary: [(ścieżka_lub_Image, podpis)]"""
    try:
        f = ImageFont.truetype("DejaVuSans.ttf", 10)
    except Exception:
        f = ImageFont.load_default()
    w = kolumny * (2 * bok + 8); h = ((len(pary) + kolumny - 1) // kolumny) * (bok + 26)
    a = Image.new("RGB", (w, max(h, 1)), (40, 40, 40)); d = ImageDraw.Draw(a)
    for i, (p, podpis) in enumerate(pary):
        im = (p if isinstance(p, Image.Image) else Image.open(p)).convert("RGBA")
        im.thumbnail((bok, bok), Image.LANCZOS)
        x = (i % kolumny) * (2 * bok + 8); y = (i // kolumny) * (bok + 26)
        ciemne = Image.new("RGBA", (bok, bok), (18, 32, 24, 255)); ciemne.alpha_composite(im, ((bok - im.width) // 2, (bok - im.height) // 2))
        jasne = Image.new("RGBA", (bok, bok), (235, 235, 235, 255)); jasne.alpha_composite(im, ((bok - im.width) // 2, (bok - im.height) // 2))
        a.paste(ciemne.convert("RGB"), (x, y)); a.paste(jasne.convert("RGB"), (x + bok, y))
        d.text((x + 2, y + bok + 2), str(podpis)[:40], fill=(230, 230, 230), font=f)
    a.save(wyj)


if __name__ == "__main__":
    arkusz([(p, p.rsplit("/", 1)[-1]) for p in sys.argv[2:]], sys.argv[1])
