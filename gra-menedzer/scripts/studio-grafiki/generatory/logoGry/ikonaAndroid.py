# Ikona aplikacji Android z aluminiową ramką — łatka 1.19, punkt 33 (składanie; render ramki: ramkaAndroid.py w Blenderze).
# Ikona adaptacyjna Androida = dwie warstwy 108×108 dp, launcher pokazuje środkowe 72 dp przycięte maską (koło, „squircle”,
# zaokrąglony kwadrat — zależnie od telefonu). Dlatego:
#   assets/android-icon-background.png — szczotkowane aluminium (cały kadr, maska tnie tylko płytę),
#   assets/android-icon-foreground.png — okrągła tablica gry (herb „9” na boisku z ikony gry) w aluminiowym pierścieniu,
#                                        cała w strefie bezpiecznej 66 dp (pierścień ≈ 60% kadru), przezroczyste tło,
#   assets/android-icon-monochrome.png — sylwetka (pierścień + „9”) dla ikon tematycznych Androida 13+,
#   assets/ikona/ikona9-android-512.png — to samo jako jedna ikona „maskable” manifestu PWA (scripts/build-strona.mjs).
# Środek ramki to własny herb gry (assets/ikona/ikona9-1024.png) — bez cudzych znaków.
#   python3 ikonaAndroid.py <katalog z ramka.png i tlo.png> [<podgląd.png>]
#   (bez renderu z Blendera: --proceduralnie — ramka i płyta liczone numpy, wygląd zbliżony)
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

GRA = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
A = os.path.join(GRA, "assets")
R_ZEW, R_WEW = 307, 262  # jak w ramkaAndroid.py (piksele kadru 1024)
N = 1024


def kolo(n, r, cx=None, cy=None, miekko=1.5):
    cx = n / 2 if cx is None else cx; cy = n / 2 if cy is None else cy
    y, x = np.mgrid[0:n, 0:n] + 0.5
    d = np.hypot(x - cx, y - cy)
    return np.clip((r - d) / miekko + 0.5, 0, 1)


def proceduralnie():
    """Awaryjnie (bez Blendera): szczotkowana płyta i pierścień z fazą liczone wprost."""
    rng = np.random.default_rng(19)
    rysy = rng.normal(0, 1, (N, 1)) * 0.6 + rng.normal(0, 1, (N, N)) * 0.25
    rysy = np.asarray(Image.fromarray(((rysy - rysy.min()) / np.ptp(rysy) * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(1)), float) / 255
    y, x = np.mgrid[0:N, 0:N] / N
    baza = 150 + 40 * (1 - y) - 18 * x + (rysy - 0.5) * 14
    tlo = np.stack([baza, baza + 3, baza + 8], -1)
    d = np.hypot(np.mgrid[0:N, 0:N][1] + 0.5 - N / 2, np.mgrid[0:N, 0:N][0] + 0.5 - N / 2)
    t = np.clip((d - R_WEW) / (R_ZEW - R_WEW), 0, 1)
    kat = np.arctan2(np.mgrid[0:N, 0:N][0] - N / 2, np.mgrid[0:N, 0:N][1] - N / 2)
    profil = np.sin(np.pi * t) ** 0.6
    swiatlo = 0.5 + 0.5 * np.cos(kat + 2.3)
    jas = 120 + 110 * profil * (0.45 + 0.55 * swiatlo) + 30 * (1 - profil)
    ramka = np.stack([jas, jas + 2, jas + 6], -1)
    alfa = kolo(N, R_ZEW) * (1 - kolo(N, R_WEW))
    r = Image.fromarray(np.clip(ramka, 0, 255).astype(np.uint8)).convert("RGBA"); r.putalpha(Image.fromarray((alfa * 255).astype(np.uint8)))
    return r, Image.fromarray(np.clip(tlo, 0, 255).astype(np.uint8)).convert("RGB")


def tablica():
    """Okrągła tablica: środek ikony gry (herb „9” na boisku z magnesami) dopasowany do wnętrza ramki, z cieniem wewnętrznym."""
    zr = Image.open(os.path.join(A, "ikona/ikona9-1024.png")).convert("RGB")
    R_ZR = 500  # promień wycinka źródła: cała tarcza z „9” (z narożnikami) i cztery magnesy
    wyc = zr.crop((512 - R_ZR, 512 - R_ZR, 512 + R_ZR, 512 + R_ZR)).resize((2 * R_WEW + 8, 2 * R_WEW + 8), Image.LANCZOS)
    pl = Image.new("RGBA", (N, N), (0, 0, 0, 0)); o = N // 2 - R_WEW - 4; pl.paste(wyc, (o, o))
    arr = np.asarray(pl, float)
    d = np.hypot(*(np.mgrid[0:N, 0:N] + 0.5 - N / 2))
    cien = np.clip((d - (R_WEW - 34)) / 34, 0, 1) ** 1.6 * 0.55  # cień wewnętrzny przy krawędzi (głębia pod ramką)
    arr[..., :3] *= (1 - cien)[..., None]
    arr[..., 3] = kolo(N, R_WEW + 3) * 255
    return Image.fromarray(arr.astype(np.uint8))


def zloz(ramka, tlo):
    fg = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    cien = Image.fromarray((kolo(N, R_ZEW + 6, N / 2 + 4, N / 2 + 10, 3) * 110).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))
    fg.paste(Image.new("RGBA", (N, N), (10, 14, 20, 255)), (0, 0), cien)  # cień całej ramki na płycie
    fg.alpha_composite(tablica())
    fg.alpha_composite(ramka)
    return fg, tlo.convert("RGB").resize((N, N), Image.LANCZOS)


def monochrom(fg):
    """Ikona tematyczna: biały pierścień i biała „9” (granatowa emalia z herbu) na przezroczystym tle."""
    a = np.asarray(fg, float); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    d = np.hypot(*(np.mgrid[0:N, 0:N] + 0.5 - N / 2))
    pierscien = (d >= R_WEW) & (d <= R_ZEW) & (al > 200)
    dziewiatka = (b > r + 35) & (b > g + 15) & (d < R_WEW)
    m = Image.fromarray(((pierscien | dziewiatka) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out = Image.new("RGBA", (N, N), (255, 255, 255, 0)); out.putalpha(m); return out


def podglad(pelna, sciezka):
    """Jak pokaże ją launcher: koło, „squircle”, zaokrąglony kwadrat (środkowe 72 z 108 dp)."""
    v = round(N * 72 / 108); o = (N - v) // 2; wid = pelna.crop((o, o, o + v, o + v)).resize((300, 300), Image.LANCZOS)
    ark = Image.new("RGB", (1000, 360), (45, 70, 120))
    for i, ksz in enumerate(("kolo", "squircle", "kwadrat")):
        m = Image.new("L", (300, 300), 0); dr = ImageDraw.Draw(m)
        if ksz == "kolo": dr.ellipse([0, 0, 299, 299], fill=255)
        elif ksz == "squircle": dr.rounded_rectangle([0, 0, 299, 299], 110, fill=255)
        else: dr.rounded_rectangle([0, 0, 299, 299], 40, fill=255)
        ark.paste(wid, (25 + i * 325, 30), m)
    ark.save(sciezka, optimize=True)


if __name__ == "__main__":
    if "--proceduralnie" in sys.argv: ramka, tlo = proceduralnie()
    else:
        k = sys.argv[1]; ramka = Image.open(os.path.join(k, "ramka.png")).convert("RGBA").resize((N, N), Image.LANCZOS); tlo = Image.open(os.path.join(k, "tlo.png"))
        a = np.asarray(ramka, float); a[..., 3] *= kolo(N, R_ZEW + 2) * (1 - kolo(N, R_WEW - 2)); ramka = Image.fromarray(a.astype(np.uint8))
    fg, bg = zloz(ramka, tlo)
    fg.save(os.path.join(A, "android-icon-foreground.png"), optimize=True)
    bg.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(os.path.join(A, "android-icon-background.png"), optimize=True)
    monochrom(fg).save(os.path.join(A, "android-icon-monochrome.png"), optimize=True)
    pelna = bg.convert("RGBA"); pelna.alpha_composite(fg)
    v = 768; o = (N - v) // 2  # PWA „maskable”: pierścień ≈ 80% kadru (strefa bezpieczna koła), brzeg zawsze aluminiowy
    pelna.crop((o, o, o + v, o + v)).resize((512, 512), Image.LANCZOS).convert("RGB").save(os.path.join(A, "ikona/ikona9-android-512.png"), optimize=True)
    if len(sys.argv) > 2 and sys.argv[-1].endswith(".png"): podglad(pelna, sys.argv[-1])
    for f in ("android-icon-foreground.png", "android-icon-background.png", "android-icon-monochrome.png", "ikona/ikona9-android-512.png"):
        print(f"{f:34s} {os.path.getsize(os.path.join(A, f)) // 1024:5d} kB")
