"""Arkusze przeglądu WSZYSTKICH herbów (ocena wzrokowa): każdy herb na szachownicy (widać i białe, i czarne tło), z numerem.
python3 przeglad.py <katalog> [woj …]  → przeglad_NN.png + przeglad.json (numer → plik, kluby)"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gra


def szachownica(b, k=8):
    im = Image.new("RGB", (b, b), (90, 90, 90)); d = ImageDraw.Draw(im)
    for y in range(0, b, k):
        for x in range(0, b, k):
            if (x // k + y // k) % 2: d.rectangle((x, y, x + k - 1, y + k - 1), fill=(170, 170, 170))
    return im


def main():
    wyj = sys.argv[1]; woj = sys.argv[2:] or gra.WOJ_STARE
    os.makedirs(wyj, exist_ok=True)
    d = gra.wczytaj()
    pl = {}
    for k in d["kluby"]:
        if k["woj"] in woj and k.get("plik"):
            pl.setdefault(k["plik"], []).append(k["nazwa"])
    pliki = sorted(pl, key=lambda p: (pl[p][0]))
    B, K, R = 72, 14, 9
    f = ImageFont.load_default()
    idx = {}
    for s in range(0, len(pliki), K * R):
        a = Image.new("RGB", (K * (B + 4), R * (B + 14)), (30, 30, 30)); dr = ImageDraw.Draw(a)
        for i, p in enumerate(pliki[s:s + K * R]):
            n = s + i; idx[n] = [os.path.relpath(p, gra.GRA), pl[p]]
            t = szachownica(B).convert("RGBA"); im = Image.open(p).convert("RGBA"); im.thumbnail((B - 4, B - 4), Image.LANCZOS)
            t.alpha_composite(im, ((B - im.width) // 2, (B - im.height) // 2))
            x, y = (i % K) * (B + 4), (i // K) * (B + 14)
            a.paste(t.convert("RGB"), (x, y)); dr.text((x + 2, y + B + 1), str(n), fill=(255, 255, 0), font=f)
        a.save(os.path.join(wyj, f"przeglad_{s // (K * R):02d}.png"))
    json.dump(idx, open(os.path.join(wyj, "przeglad.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(len(pliki), "herbów,", (len(pliki) + K * R - 1) // (K * R), "arkuszy")


if __name__ == "__main__":
    main()
