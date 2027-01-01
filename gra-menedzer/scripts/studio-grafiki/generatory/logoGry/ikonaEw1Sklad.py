#!/usr/bin/env python3
# Ikona w stylu EW1: tło z naszych klatek (assets/wejscie), składanie z bryłą z ikonaEw1.py (B, C, D) albo z zawodnikiem z silnika (A).
#   python3 ikonaEw1Sklad.py <katalog z A.webp A-nr.webp B.png C.png D.png> <katalog wyników>
# A-nr.webp — zawodnik tyłem bez napisu: node scripts/obraz3d/pamiec.mjs --profil ultra --scen dziewiatka --kat 3.14 --dna 90902 --napis " " --baza "#c4c8d0" --rozmiar 1600x2000 --herb scripts/grafika4k/wejscie/tarcza.webp --obrazy <katalog>
# A.webp — to samo z dopiskiem --numer " " (koszulka bez numeru). Szara baza: w białej jasne fałdy giną, biel wraca przy składaniu.
# Dla każdej propozycji: <W>-ios.png (1024, pełny kwadrat bez przezroczystości), <W>-tlo.png i <W>-przod.png (1024 = 108 dp Androida, znak w kole 66 dp), <W>-mono.png (jednobarwna sylwetka).
import os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from plaska9 import plaska9
K, WY = sys.argv[1], sys.argv[2]; TU = os.path.dirname(os.path.abspath(__file__)); EW = os.path.normpath(os.path.join(TU, "../../../../assets/wejscie")); N = 1024; WID = 2 / 3  # widoczne 72 z 108 dp
NOC, GRANAT = (4, 7, 15), (14, 44, 132)
ew = lambda n: Image.open(os.path.join(EW, n + ".webp")).convert("RGB")
f = lambda im: np.asarray(im.convert("RGB"), np.float32) / 255
LOS = np.random.default_rng(9)
im = lambda a: Image.fromarray(np.clip(np.clip(a, 0, 1) * 255 + LOS.random(a.shape), 0, 255).astype(np.uint8))  # losowe zaokrąglenie: gładkie przejścia bez pasów
k3 = lambda k: np.array(k, np.float32) / 255
Y, X = np.mgrid[0:N, 0:N].astype(np.float32) / N
kolo = lambda cx, cy, rx, ry, p=2.0: np.exp(-(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2) * p)[..., None]
dodaj = lambda a, k, m: 1 - (1 - a) * (1 - np.clip(m, 0, 1) * k3(k))  # rozjaśnienie („ekran”)
brzeg = lambda s=0.35: 1 - s * np.clip((np.hypot(X - 0.5, Y - 0.5) - 0.42) / 0.3, 0, 1)[..., None]
rozmyj = lambda a, r: f(im(a).filter(ImageFilter.GaussianBlur(r)))


def barwa(a, syc=1.0, kontr=1.0):
    l = (a @ np.array((0.3, 0.59, 0.11), np.float32))[..., None]; a = np.clip(l + (a - l) * syc, 0, 1); return np.clip((a - 0.32) * kontr + 0.32, 0, 1)


def wytnij(z, x, y, w, h=None, wys=N): return z.crop((round(x), round(y), round(x + w), round(y + (h or w)))).resize((N, wys), Image.LANCZOS)


def snop(x0, y0, x1, y1, w0, w1):
    """Snop światła z masztu: jasny u góry, miękki z boków, gaśnie ku dołowi."""
    dx, dy = x1 - x0, y1 - y0; L = (dx * dx + dy * dy) ** 0.5; t = ((X - x0) * dx + (Y - y0) * dy) / L / L; d = np.abs((X - x0) * dy - (Y - y0) * dx) / L
    return (np.exp(-(d / (w0 + (w1 - w0) * np.clip(t, 0, 1))) ** 2 * 2) * np.clip(1 - t, 0, 1) ** 1.3 * (t > -0.05))[..., None]


def noc(x, y, b, rozm=6.0, poswiata=0.8, cy=0.46, zloto=0.0):
    """Stadion nocą z menu: kibice i latarki poza ostrością, granatowa poświata za znakiem, dwa maszty."""
    a = barwa(rozmyj(f(wytnij(ew("tlo-stadion"), x, y, b)), rozm), 1.15, 1.25) * 1.05; a = a * (1 - 0.55 * kolo(0.5, cy, 0.40, 0.42)) * brzeg(0.5) + k3(NOC) * 0.4
    a = dodaj(a, GRANAT, poswiata * kolo(0.5, cy, 0.60, 0.52, 1.5)); a = dodaj(a, (70, 128, 255), 0.34 * kolo(0.5, cy, 0.32, 0.32, 1.7))
    for s in ((-0.03, -0.07, 0.60, 0.92), (1.03, -0.07, 0.40, 0.92)): a = dodaj(a, (176, 206, 255), 0.46 * snop(*s, 0.035, 0.26))
    for s in (0.0, 1.0): a = dodaj(a, (232, 241, 255), 1.0 * kolo(s, -0.01, 0.15, 0.09, 2.4))
    return dodaj(a, (255, 184, 60), zloto * kolo(0.5, 1.02, 0.62, 0.20, 1.6)) if zloto else a


def linia(a, x0, y0, x1, y1, g):
    """Złota ukośna krawędź z ekranu startowego."""
    q = 2; m = Image.new("L", (N * q, N * q)); ImageDraw.Draw(m).line([(x0 * N * q, y0 * N * q), (x1 * N * q, y1 * N * q)], fill=255, width=round(g * N * q)); m = m.resize((N, N), Image.LANCZOS); bl = np.asarray(m.filter(ImageFilter.GaussianBlur(13)), np.float32)[..., None] / 255; m = np.asarray(m, np.float32)[..., None] / 255
    zl = k3((255, 228, 138)) * (1 - X[..., None]) + k3((232, 158, 36)) * X[..., None]; return dodaj(a, (255, 190, 60), bl * 0.7) * (1 - m) + zl * m


def trzy(sk=0.105, gr=0.0115, g=(0.338, 0.662)):
    """Trzy światy z ekranu startowego jeden pod drugim: stadion nocą, hala, plaża o zachodzie słońca. Mocno poza ostrością: bez liter z band."""
    def pas(n, wys, r, syc, kontr, jasn, dol=1440.0, sk=2.5):
        return barwa(rozmyj(f(wytnij(ew(n), 0, dol - sk * wys, ew(n).width, sk * wys, wys)), r), syc, kontr) * jasn
    p = [round(v * N) for v in g]; z = round(sk * N) + 8; h1, h2, h3 = p[0] + z, p[1] - p[0] + 2 * z, N - p[1] + z
    st = pas("tlo-stadion", h1, 7, 1.35, 1.25, 1.3); ha = pas("tlo-hala", h2, 11, 1.25, 1.1, 1.35, 1340.0); pl = pas("tlo-plaza", h3, 9, 1.3, 1.1, 1.2)
    t = np.linspace(0, 1, h2, dtype=np.float32)[:, None, None]; pod = np.clip((t - 0.715) / 0.03, 0, 1); l = (ha @ np.array((0.3, 0.59, 0.11), np.float32))[..., None]; ha = (l * k3((70, 150, 255)) * 1.55 + k3((6, 26, 92)) * 0.55) * (1 - pod) + ha * pod  # hala: trybuna i bandy w jednym błękicie, pod nimi drewno parkietu
    A = [np.zeros((N, N, 3), np.float32) for _ in range(3)]; A[0][:p[0] + z] = st; A[1][p[0] - z:p[1] + z] = ha; A[2][p[1] - z:] = pl
    d = -(X - 0.5) * sk * 2; a = np.where((Y < g[0] + d)[..., None], A[0], np.where((Y < g[1] + d)[..., None], A[1], A[2])); a = a * (1 - 0.5 * kolo(0.5, 0.5, 0.36, 0.42, 1.6)) * brzeg(0.35)
    for q in g: a = linia(a, -0.02, q + 0.52 * sk * 2, 1.02, q - 0.52 * sk * 2, gr)
    return a


def znak(p):
    i = Image.open(os.path.join(K, p + ".png")).convert("RGBA"); return i.crop(i.getbbox())


def poloz(i, wys, cx, cy):
    """Znak na przezroczystej płycie N×N: wysokość i środek jako część kadru."""
    h = wys * N; w = i.width * h / i.height; o = Image.new("RGBA", (N, N)); m = i.resize((round(w), round(h)), Image.LANCZOS); o.paste(m, (round(cx * N - w / 2), round(cy * N - h / 2)), m); return o


def cien(a, p, dx=0.014, dy=0.024, r=20, sila=0.8):
    m = Image.new("L", (N, N)); m.paste(p.getchannel("A"), (round(dx * N), round(dy * N))); m = np.asarray(m.filter(ImageFilter.GaussianBlur(r)), np.float32)[..., None] / 255; return a * (1 - m * sila)


zloz = lambda a, p: (lambda q: a * (1 - q[..., 3:]) + q[..., :3] * q[..., 3:])(np.asarray(p, np.float32) / 255)


def androidTlo(a):
    """Tło Androida: kadr iOS zajmuje widoczne 72 dp, dookoła 18 dp zapasu z odbicia brzegu."""
    n = round(N * WID); z = (N - n) // 2; return np.pad(np.asarray(im(a).resize((n, n), Image.LANCZOS), np.float32) / 255, ((z, N - n - z), (z, N - n - z), (0, 0)), mode="reflect")


def promien(m):
    """Najdalszy punkt znaku od środka [dp]: bezpieczne koło Androida ma promień 33 dp, maska okrągła 36 dp."""
    y, x = np.where(np.asarray(m, np.float32) > 40); return float(np.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5).max()) * 108 / N


def wynik(w, tlo, ios, andr, mono, pewne=None):
    """ios, andr — gotowe płyty znaku; mono — maska jednobarwna (L); pewne — część, która musi zmieścić się w bezpiecznym kole (domyślnie cały znak)."""
    r = promien(pewne if pewne is not None else andr.getchannel("A")); assert r <= 33.05, f"{w}: znak wychodzi poza bezpieczne koło Androida ({r:.1f} dp)"; print(f"{w}: najdalszy punkt znaku {r:.1f} dp z 33")
    os.makedirs(WY, exist_ok=True); im(zloz(cien(tlo, ios), ios)).save(f"{WY}/{w}-ios.png"); im(androidTlo(tlo)).save(f"{WY}/{w}-tlo.png"); andr.save(f"{WY}/{w}-przod.png"); b = Image.new("RGBA", (N, N), (255, 255, 255, 0)); b.putalpha(mono); b.save(f"{WY}/{w}-mono.png"); print(w, "gotowe")


def zawodnik(nr=1.26):
    """A: „9” tyłem z naszego silnika: osobno koszulka bez numeru (czyste fałdy) i z numerem (kształt cyfry). Numer powiększony, żeby był czytelny w 60 px; światło masztów na krawędziach: złote z lewej, chłodne z prawej."""
    wcz = lambda n: np.asarray(Image.open(os.path.join(K, n)).convert("RGBA"), np.float32) / 255; a, b = wcz("A.webp"), wcz("A-nr.webp"); rgb, al = a[..., :3], a[..., 3]; h, w = al.shape; jasn = (rgb @ np.array((0.3, 0.59, 0.11), np.float32))[..., None]
    gr = (b[..., 3] > 0.9) & (b[..., 2] > b[..., 0] * 1.9) & (b[..., 2] > 0.25) & (b[..., 0] < 0.35); ys, xs = np.where(gr); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); m = Image.fromarray((gr * 255).astype(np.uint8)).crop((x0 - 8, y0 - 8, x1 + 9, y1 + 9))
    q = 4; m = m.resize((round(m.width * nr * q), round(m.height * nr * q)), Image.BICUBIC).filter(ImageFilter.GaussianBlur(2.2 * q)).point(lambda v: 255 if v > 127 else 0).resize((round(m.width * nr), round(m.height * nr)), Image.LANCZOS)  # gładka krawędź cyfry
    M = Image.new("L", (w, h)); M.paste(m, (round((x0 + x1 - m.width) / 2), round((y0 + y1 - m.height) / 2 - 8))); M = np.asarray(M, np.float32)[..., None] / 255 * al[..., None]
    kos = np.clip((0.17 - (rgb.max(-1) - rgb.min(-1))) / 0.05, 0, 1) * np.clip((jasn[..., 0] - 0.30) / 0.1, 0, 1) * (np.mgrid[0:h, 0:w][0] > 560); kos = np.asarray(Image.fromarray((kos * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)), np.float32)[..., None] / 255
    biel = np.clip((jasn / 0.80) ** 1.55, 0, 1.06) * 0.95 * (rgb / np.maximum(jasn, 1e-3)) ** 0.7; tk = barwa(rgb, 1.1, 1.12) * (1 - kos) + biel * kos; tk = tk * (1 - M) + k3((29, 62, 146)) * np.clip((jasn / 0.76) ** 1.3, 0.25, 1.35) * M
    st = 1.04 - 0.26 * np.clip((np.mgrid[0:h, 0:w][0] - 700) / 900, 0, 1)[..., None]; tk = np.clip(tk * st, 0, 1)
    A = Image.fromarray((al * 255).astype(np.uint8)); od = lambda dx, dy: np.asarray(ImageChops.offset(A, dx, dy).filter(ImageFilter.GaussianBlur(7)), np.float32) / 255; tk = dodaj(tk, (255, 190, 84), np.clip(al - od(20, 7), 0, 1)[..., None] * 0.95); tk = dodaj(tk, (150, 196, 255), np.clip(al - od(-20, 7), 0, 1)[..., None] * 0.85)
    o = im(tk).convert("RGBA"); o.putalpha(A); return o, Image.fromarray(((1 - M[..., 0]) * al * 255).astype(np.uint8)), Image.fromarray((M[..., 0] * 255).astype(np.uint8))


def jedno(p):
    """Jednobarwna sylwetka: granat (numer w tarczy, łaty piłki, rowek) wycięty, reszta pełna."""
    a = np.asarray(p, np.float32) / 255; g = np.clip((a[..., 2] - np.maximum(a[..., 0], a[..., 1]) * 1.12 - 0.02) / 0.05, 0, 1); return Image.fromarray((a[..., 3] * (1 - g) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))


def kadr(i, x, y, b, s=1.0):
    """Kwadrat b×b ze zdjęcia jako cały kadr; s < 1 — widoczna część Androida, reszta zdjęcia wypełnia zapas."""
    B = b / s; x, y = x - (B - b) / 2, y - (B - b) / 2; return i.transform((N, N), Image.Transform.AFFINE, (B / N, 0, x, 0, B / N, y), Image.Resampling.BICUBIC) if B / N < 1.2 else i.transform((N * 2, N * 2), Image.Transform.AFFINE, (B / N / 2, 0, x, 0, B / N / 2, y), Image.Resampling.BICUBIC).resize((N, N), Image.LANCZOS)


if __name__ == "__main__":
    if os.path.exists(K + "/A.webp"): z, m, c = zawodnik(); q, v = (182, 206, 1262), (118, 212, 1390); wynik("A", noc(0, 120, 1230, 7, 0.75, 0.40), kadr(z, *q), kadr(z, *v, WID), kadr(m, *v, WID), kadr(c, *v, WID))  # Android: figura trochę mniejsza, numer bliżej środka koła
    if os.path.exists(K + "/B.png"): z = znak("B"); p = poloz(z, 0.47, 0.5, 0.505); wynik("B", linia(noc(0, 190, 1230, 6, 0.8), -0.02, 1.03, 1.02, 0.80, 0.0115), poloz(z, 0.83, 0.5, 0.49), p, jedno(p))
    if os.path.exists(K + "/C.png"): z = znak("C"); p = poloz(z, 0.575, 0.5, 0.5); wynik("C", trzy(), poloz(z, 0.82, 0.5, 0.497), p, plaska9())
    if os.path.exists(K + "/D.png"): z = znak("D"); p = poloz(z, 0.58, 0.5, 0.5); wynik("D", noc(0, 190, 1230, 6, 0.8, 0.44, 0.34), poloz(z, 0.84, 0.5, 0.492), p, jedno(p))
