#!/usr/bin/env python3
"""Logo gry „Dziewiątka” — kompozycja ikon z renderu herbu (Blender) i arkusze do oceny.

  python3 komponuj.py arkusz <katalog_wersji> <katalog_podglądu>   # koncepcjaN.png, arkusz_4_wersje.png (1024/180/64/32)
  python3 komponuj.py wepnij <N> <katalog_wersji>                    # wersja N → wszystkie ikony gry + logo w menu

Katalog wersji zawiera herb_<n>.png (RGBA 1024 px z render.py) i ksztalty_<n>.json (styl tła). Tło ikon jest malowane tu
(gradient, poświata, rozmyte światła jupiterów) — herb skalujemy niezależnie: pełna ikona (iOS, ~80% kadru),
maskowalna (Android, strefa bezpieczna — 60%), favicon (herb na całą powierzchnię, wyostrzony).
"""
import io, json, math, os, random, re, sys, base64
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.environ.get("DZ_GRA") or os.path.abspath(os.path.join(TU, "../../../.."))  # DZ_GRA: próbne wpięcie do kopii
TLO_GRY = (0x0b, 0x16, 0x26)  # #0b1626 — background_color manifestu (scripts/build-strona.mjs)
FONT_B = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"


def radial(n, cx, cy, r, c_in, c_out, gamma=1.0):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    t = np.clip(np.hypot((x - cx * n) / (r * n), (y - cy * n) / (r * n)), 0, 1) ** gamma
    a = np.array(c_in, np.float32); b = np.array(c_out, np.float32)
    return (a[None, None] * (1 - t[..., None]) + b[None, None] * t[..., None])


def poswiata(img, n, cx, cy, r, kolor, alfa):
    w = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    ImageDraw.Draw(w).ellipse([(cx - r) * n, (cy - r) * n, (cx + r) * n, (cy + r) * n], fill=(*kolor, alfa))
    return Image.alpha_composite(img, w.filter(ImageFilter.GaussianBlur(r * n * 0.55)))


def bokeh(img, n, punkty, ziarno=9):
    w = Image.new("RGBA", (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(w)
    for (x, y, r, k, a) in punkty:
        d.ellipse([(x - r) * n, (y - r) * n, (x + r) * n, (y + r) * n], fill=(*k, a))
    return Image.alpha_composite(img, w.filter(ImageFilter.GaussianBlur(n * 0.004)))


def tlo(styl, n):
    if styl == "granat_zloto":
        a = radial(n, 0.5, 0.42, 0.85, (30, 48, 84), (6, 10, 20), 1.1)
        im = Image.fromarray(a.astype(np.uint8)).convert("RGBA")
        im = poswiata(im, n, 0.5, 0.45, 0.34, (255, 196, 80), 70)
    elif styl == "noc_stadion":
        a = radial(n, 0.5, 0.3, 0.95, (22, 38, 78), (4, 7, 16), 1.0)
        im = Image.fromarray(a.astype(np.uint8)).convert("RGBA")
        pk = [(0.08 + i * 0.07, 0.06 + 0.012 * (i % 3), 0.010, (255, 244, 220), 55) for i in range(4)] + \
             [(0.92 - i * 0.07, 0.06 + 0.012 * (i % 3), 0.010, (255, 244, 220), 55) for i in range(4)]
        im = bokeh(im, n, pk)
        im = poswiata(im, n, 0.5, 0.5, 0.36, (255, 200, 110), 50)
    elif styl == "stadion_pelny":
        a = radial(n, 0.5, 0.25, 1.0, (28, 44, 80), (5, 8, 16), 1.0)
        im = Image.fromarray(a.astype(np.uint8)).convert("RGBA")
        # rozmyta trybuna i murawa za herbem (głębia ostrości)
        t = Image.new("RGBA", (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
        d.rectangle([0, 0.50 * n, n, 0.70 * n], fill=(16, 22, 34, 255))
        for i in range(900):
            r = random.Random(i * 7)
            x, y = r.random() * n, (0.52 + r.random() * 0.17) * n
            k = r.choice([(60, 70, 90), (120, 30, 40), (200, 200, 210), (30, 40, 60), (180, 150, 60)])
            d.ellipse([x - n * 0.004, y - n * 0.004, x + n * 0.004, y + n * 0.004], fill=(*k, 200))
        d.rectangle([0, 0.70 * n, n, n], fill=(30, 86, 40, 255))
        for i in range(8):
            d.rectangle([i * n / 8, 0.70 * n, i * n / 8 + n / 16, n], fill=(36, 98, 46, 255))
        im = Image.alpha_composite(im, t.filter(ImageFilter.GaussianBlur(n * 0.012)))
        winieta = Image.fromarray(np.uint8(np.clip(np.hypot(*(np.mgrid[0:n, 0:n] / n - 0.5)) * 2 - 0.35, 0, 1) * 200), "L")
        im = Image.composite(Image.new("RGBA", (n, n), (2, 4, 8, 255)), im, winieta)
        # jupitery: dwa maszty z rzędami lamp i snopy światła
        pk = []
        for sx in (0.1, 0.9):
            for r_ in range(2):
                for c in range(4):
                    pk.append((sx + (c - 1.5) * 0.028, 0.07 + r_ * 0.026, 0.011, (255, 250, 235), 235))
        im = bokeh(im, n, pk)
        for sx in (0.1, 0.9):
            im = poswiata(im, n, sx, 0.085, 0.1, (255, 240, 210), 120)
        im = poswiata(im, n, 0.5, 0.45, 0.3, (255, 210, 120), 35)
    elif styl == "grafit_czerw":
        a = radial(n, 0.5, 0.4, 0.9, (40, 44, 54), (8, 9, 13), 1.0)
        im = Image.fromarray(a.astype(np.uint8)).convert("RGBA")
        im = poswiata(im, n, 0.5, 0.55, 0.34, (230, 40, 60), 55)
    else:  # "jednolite": jednolity granat motywu gry (kolor tła z manifestu PWA) — bez ozdobników
        return Image.new("RGBA", (n, n), TLO_GRY + (255,))
    # delikatne ziarno (przeciw pasmom gradientu)
    sz = np.random.default_rng(3).normal(0, 2.2, (n, n, 1)).astype(np.float32)
    arr = np.clip(np.asarray(im).astype(np.float32)[..., :3] + sz, 0, 255).astype(np.uint8)
    return Image.fromarray(arr).convert("RGBA")


def przytnij(herb, prog=140):
    """Ramka herbu bez miękkiego cienia (alfa > prog)."""
    a = np.asarray(herb)[..., 3]; ys, xs = np.where(a > prog)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def ikona(herb, styl, n, wypelnienie=0.80, z_tlem=True):
    """Herb wycentrowany (wg bryły, nie cienia) i przeskalowany tak, by dłuższy bok zajął `wypelnienie` kadru."""
    x0, y0, x1, y1 = przytnij(herb)
    s = wypelnienie * n / max(x1 - x0, y1 - y0)
    duzy = herb.resize((round(herb.width * s), round(herb.height * s)), Image.LANCZOS)
    ox = round(n / 2 - (x0 + x1) / 2 * s); oy = round(n / 2 - (y0 + y1) / 2 * s)
    baza = tlo(styl, n) if z_tlem else Image.new("RGBA", (n, n), (0, 0, 0, 0))
    warstwa = Image.new("RGBA", (n, n), (0, 0, 0, 0)); warstwa.alpha_composite(duzy, (max(ox, 0), max(oy, 0)), (max(-ox, 0), max(-oy, 0)))
    wyn = Image.alpha_composite(baza, warstwa)
    if n <= 64:
        wyn = wyn.filter(ImageFilter.UnsharpMask(radius=0.6, percent=80, threshold=1))
    return wyn


def skaluj(img, n):
    """Skalowanie w krokach (lepsza ostrość dla małych rozmiarów)."""
    w = img
    while w.width > n * 2:
        w = w.resize((w.width // 2, w.height // 2), Image.LANCZOS)
    return w.resize((n, n), Image.LANCZOS)


def wersja_styl(kat, n):
    return json.load(open(os.path.join(kat, f"ksztalty_{n}.json")))["tlo"]


def czcionka(r):
    return ImageFont.truetype(FONT_B, r)


KROTKO = {1: "Tarcza", 2: "Medal", 3: "Monolit", 4: "Biało-czer."}
OPIS = {0: "Obecne logo", 1: "Złota tarcza", 2: "Medal 9 gwiazd", 3: "Złoty monolit", 4: "Biało-czerwona"}


def zaokraglij(img, prom):
    m = Image.new("L", img.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, img.width - 1, img.height - 1], prom, fill=255)
    o = Image.new("RGBA", img.size, (0, 0, 0, 0)); o.paste(img, (0, 0), m); return o


def arkusz(kat, wy):
    os.makedirs(wy, exist_ok=True)
    wiersze = []
    for n in (1, 2, 3, 4):
        p = os.path.join(kat, f"herb_{n}.png")
        if not os.path.exists(p): continue
        herb = Image.open(p).convert("RGBA"); st = wersja_styl(kat, n)
        duza = ikona(herb, st, 1024, 0.80)
        duza.convert("RGB").save(os.path.join(wy, f"koncepcja{n}.png"), optimize=True)
        wiersze.append((n, herb, st, duza))
    stara = os.path.join(GRA, "assets/ikona/ikona9-1024.png")
    if os.path.exists(stara) and not os.path.exists(os.path.join(GRA, "assets/ikona/wersja.txt")):
        src = open(os.path.join(GRA, "src/ui/zasoby/logo.ts"), encoding="utf-8").read()
        mm = re.search(r'LOGO_TARCZA\s*=\s*"data:image/[a-z]+;base64,([^"]+)"', src)
        hs = Image.open(io.BytesIO(base64.b64decode(mm.group(1)))).convert("RGBA")
        hb = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0)); s_ = 900 / max(hs.size); hs = hs.resize((round(hs.width * s_), round(hs.height * s_)), Image.LANCZOS)
        hb.alpha_composite(hs, ((1024 - hs.width) // 2, (1024 - hs.height) // 2))
        wiersze.insert(0, (0, hb, "obecne", Image.open(stara).convert("RGBA").resize((1024, 1024), Image.LANCZOS)))
    ekran_iphone(wiersze, os.path.join(wy, "ekran_iphone.png"))
    # arkusz: wiersz = wersja; kolumny: 1024 (pokazane 420), 180 (1:1, zaokrąglone rogi iOS), 64, 32 (1:1 i powiększenie ×4), herb na jasnym tle
    H = 470; Wd = 1520
    ark = Image.new("RGB", (Wd, 90 + H * len(wiersze)), (18, 22, 30)); d = ImageDraw.Draw(ark)
    d.text((24, 22), "Dziewiątka — 4 wersje herbu (1024 / 180 / 64 / 32 px, jasne i ciemne tło)", font=czcionka(34), fill=(240, 240, 240))
    for i, (n, herb, st, duza) in enumerate(wiersze):
        y = 90 + i * H
        d.rectangle([0, y, Wd, y + H - 6], fill=(24, 30, 42) if i % 2 == 0 else (20, 25, 35))
        d.text((24, y + 16), f"{n}", font=czcionka(72), fill=(255, 205, 80))
        for k, slowo in enumerate(OPIS[n].split(" ")):
            d.text((24, y + 106 + k * 30), slowo, font=czcionka(22), fill=(220, 220, 220))
        dz = zaokraglij(skaluj(duza, 420), 92); ark.paste(dz, (200, y + 20), dz)
        for rozm, x, zoom in ((180, 660, 1), (64, 880, 2), (32, 1040, 4)):
            ik = duza if (rozm > 64 or st == "obecne") else ikona(herb, st, rozm * 4, 0.80)
            mala = skaluj(ik, rozm) if rozm > 64 else skaluj(ik, rozm).filter(ImageFilter.UnsharpMask(0.6, 70, 1))
            mz = zaokraglij(mala, round(rozm * 0.225)); ark.paste(mz, (x, y + 30), mz)
            d.text((x, y + 36 + rozm), f"{rozm} px", font=czcionka(18), fill=(170, 180, 195))
            if zoom > 1:  # powiększenie piksel w piksel
                ark.paste(mala.resize((rozm * zoom,) * 2, Image.NEAREST), (x, y + 260))
                d.text((x, y + 266 + rozm * zoom), f"×{zoom}", font=czcionka(16), fill=(140, 150, 165))
        # herb bez tła (favicon, karta przeglądarki) na jasnym i ciemnym pasku
        for j, kol in enumerate(((245, 246, 248), (8, 10, 16))):
            pas = Image.new("RGBA", (300, 200), (*kol, 255))
            for k, rozm in enumerate((32, 48, 96)):
                hb = skaluj(ikona(herb, st, rozm * 4, 0.97, z_tlem=False), rozm)
                pas.alpha_composite(hb, (20 + k * 80, 100 - rozm // 2))
            ark.paste(pas.convert("RGB"), (1200, y + 20 + j * 215))
    ark.save(os.path.join(wy, "arkusz_4_wersje.png"), optimize=True)
    print("arkusz:", os.path.join(wy, "arkusz_4_wersje.png"))


def ekran_iphone(wiersze, sciezka, podpis_jeden=None):
    """Symulacja ekranu początkowego iPhone'a (390×844 pt, DPR 3 → 1170×2532, ikony 60 pt = 180 px) z każdą wersją."""
    W, H = 1170, 2532
    a = radial(W, 0.3, 0.2, 1.4, (64, 92, 140), (14, 18, 40))
    tlo_ = poswiata(Image.fromarray(a.astype(np.uint8)).convert("RGBA"), W, 0.7, 0.8, 0.4, (220, 120, 160), 60).resize((W, H))
    d = ImageDraw.Draw(tlo_)
    d.text((W // 2 - 120, 60), "9:41", font=czcionka(64), fill=(255, 255, 255))
    kol = 4; ox = 90; dx = (W - 2 * ox - 180) / (kol - 1)
    nazwy = ["Aparat", "Mapy", "Pogoda", "Zdjęcia", "Notatki", "Zegar", "Muzyka", "Poczta"]
    pozycje = []
    for i, (n, herb, st, duza) in enumerate(wiersze):
        pozycje.append((duza, podpis_jeden or (f"{n} · {KROTKO[n]}" if n else "obecne")))
    # układ: rząd 0 — zwykłe „aplikacje” (szare kafle), rząd 1–2 — wersje herbu
    for c in range(kol):
        x = round(ox + c * dx); y = 260
        kafel = Image.new("RGBA", (180, 180), (0, 0, 0, 0))
        ImageDraw.Draw(kafel).rounded_rectangle([0, 0, 179, 179], 40, fill=(235, 238, 244, 255) if c % 2 else (60, 64, 76, 255))
        tlo_.alpha_composite(kafel, (x, y)); d.text((x + 90, y + 196), nazwy[c], font=czcionka(30), fill=(255, 255, 255), anchor="mt")
    for i, (duza, podpis) in enumerate(pozycje):
        c = i % kol; r = 1 + i // kol; x = round(ox + c * dx); y = 260 + r * 300
        ik = zaokraglij(skaluj(duza.convert("RGBA"), 180), 40)
        tlo_.alpha_composite(ik, (x, y)); d.text((x + 90, y + 196), podpis, font=czcionka(30), fill=(255, 255, 255), anchor="mt")
    d.rounded_rectangle([40, H - 330, W - 40, H - 90], 80, fill=(120, 130, 160))  # dok
    tlo_.convert("RGB").save(sciezka, optimize=True)


def szachownica(w, h, k=16):
    a = (np.indices((h, w)) // k).sum(0) % 2
    return Image.fromarray(np.where(a[..., None], 200, 240).repeat(3, 2).astype(np.uint8)).convert("RGBA")


def finalny(n, kat, sciezka):
    """Arkusz wersji N: herb wycięty (przezroczysty) na jasnym, ciemnym i szachownicy + ikona iPhone 180 px i 32 px."""
    herb = Image.open(os.path.join(kat, f"herb_{n}.png")).convert("RGBA"); st = wersja_styl(kat, n)
    x0, y0, x1, y1 = przytnij(herb, 8); wyc = herb.crop((x0, y0, x1, y1))
    s_ = 380 / wyc.height; wyc = wyc.resize((round(wyc.width * s_), 380), Image.LANCZOS)
    W, H = 1500, 980
    ark = Image.new("RGBA", (W, H), (18, 22, 30, 255)); d = ImageDraw.Draw(ark)
    d.text((30, 24), f"Dziewiątka — herb wersja {n} ({OPIS[n]}): wycięty (PNG z przezroczystością) i ikony", font=czcionka(32), fill=(240, 240, 240))
    for i, (pod, tlo_) in enumerate((("jasne tło", Image.new("RGBA", (460, 440), (246, 247, 249, 255))),
                                      ("ciemne tło", Image.new("RGBA", (460, 440), (8, 10, 16, 255))),
                                      ("szachownica (przezroczystość)", szachownica(460, 440)))):
        tlo_.alpha_composite(wyc, ((460 - wyc.width) // 2, 30)); ark.alpha_composite(tlo_, (30 + i * 485, 90))
        d.text((30 + i * 485, 540), pod, font=czcionka(22), fill=(190, 198, 210))
    y = 600
    ik = ikona(herb, st, 1024, 0.80)
    for x, rozm, pod in ((30, 180, "iPhone 180 px"), (260, 64, "64 px"), (360, 32, "32 px"), (440, 128, "32 px ×4")):
        if pod.endswith("×4"):
            mala = skaluj(ikona(herb, st, 128, 0.80), 32).filter(ImageFilter.UnsharpMask(0.6, 70, 1)).resize((128, 128), Image.NEAREST)
        else:
            mala = skaluj(ik, rozm) if rozm > 64 else skaluj(ikona(herb, st, rozm * 4, 0.80), rozm).filter(ImageFilter.UnsharpMask(0.6, 70, 1))
            mala = zaokraglij(mala, round(rozm * 0.225))
        ark.alpha_composite(mala, (x, y)); d.text((x, y + mala.height + 10), pod, font=czcionka(20), fill=(190, 198, 210))
    for k, (rozm, kol) in enumerate(((32, (246, 247, 249)), (32, (8, 10, 16)), (48, (246, 247, 249)), (48, (8, 10, 16)))):
        pas = Image.new("RGBA", (90, 90), kol + (255,)); hb = skaluj(ikona(herb, st, rozm * 4, 0.97, z_tlem=False), rozm)
        pas.alpha_composite(hb, ((90 - rozm) // 2, (90 - rozm) // 2)); ark.alpha_composite(pas, (640 + k * 105, y))
    d.text((640, y + 100), "favicon 32 / 48 px (przezroczysty)", font=czcionka(20), fill=(190, 198, 210))
    # ekran iPhone'a z ikoną (wycinek)
    ip = Image.open(os.path.join(os.path.dirname(sciezka), "ekran_iphone_final.png")) if os.path.exists(os.path.join(os.path.dirname(sciezka), "ekran_iphone_final.png")) else None
    if ip:
        ip = ip.resize((round(ip.width * 360 / ip.height), 360), Image.LANCZOS).convert("RGBA"); ark.alpha_composite(ip, (W - ip.width - 30, y - 10))
    ark.convert("RGB").save(sciezka, optimize=True); print("arkusz finalny:", sciezka)


RAMKI = {5: "Murawa nocą", 6: "Siatka bramki", 7: "Tablica 1-4-4-2", 8: "Droga od klasy C", 9: "Biało-czerwona rama"}


def ikona_ramka(herb, tlo_png, w, n=1024, wypelnienie=0.72):
    """Ikona aplikacji (jedna dla iOS i Androida): tło z ramką z Blendera (ikona_tlo_<w>.json → render.py) + światło
    jupiterów / winieta (tu) + herb v4 bez zmian, z miękkim cieniem kontaktowym."""
    t = Image.open(tlo_png).convert("RGBA").resize((n, n), Image.LANCZOS)
    if w in (5, 9):  # jupitery: dwa ciepłe snopy z górnych narożników (rozmyte, jak stadion nocą)
        for cx in (0.16, 0.84):
            t = poswiata(t, n, cx, 0.1, 0.16, (255, 238, 200), 70 if w == 5 else 45)
    win = Image.fromarray(np.uint8(np.clip(np.hypot(*(np.mgrid[0:n, 0:n] / n - 0.5)) * 2.2 - 0.55, 0, 1) * 110), "L")
    t = Image.composite(Image.new("RGBA", (n, n), (0, 0, 0, 255)), t, win)
    hb = ikona(herb, "jednolite", n, wypelnienie, z_tlem=False)
    cien = Image.new("RGBA", (n, n), (0, 0, 0, 0)); a = hb.getchannel("A").point(lambda v: v * 0.75)
    cien.putalpha(a); cien = cien.filter(ImageFilter.GaussianBlur(n * 0.018))
    t.alpha_composite(cien, (0, round(n * 0.014))); t.alpha_composite(hb)
    return t.convert("RGB")


def arkusz_ramki(herb_png, kat_tla, sciezka):
    herb = Image.open(herb_png).convert("RGBA")
    warianty = [(w, ikona_ramka(herb, os.path.join(kat_tla, f"tlo_{w}.png"), w)) for w in RAMKI if os.path.exists(os.path.join(kat_tla, f"tlo_{w}.png"))]
    Wd, H = 1740, 470
    ark = Image.new("RGB", (Wd, 90 + H * len(warianty)), (18, 22, 30)); d = ImageDraw.Draw(ark)
    d.text((24, 22), "Dziewiątka — ikona aplikacji (iOS i Android): tło i ramka wokół herbu", font=czcionka(34), fill=(240, 240, 240))
    tapeta = radial(400, 0.3, 0.2, 1.4, (64, 92, 140), (14, 18, 40))
    for i, (w, ik) in enumerate(warianty):
        y = 90 + i * H
        d.rectangle([0, y, Wd, y + H - 6], fill=(24, 30, 42) if i % 2 == 0 else (20, 25, 35))
        d.text((24, y + 16), f"{w - 4}", font=czcionka(72), fill=(255, 205, 80))
        for k, slowo in enumerate(RAMKI[w].split(" ")):
            d.text((24, y + 106 + k * 30), slowo, font=czcionka(22), fill=(220, 220, 220))
        duza = zaokraglij(skaluj(ik.convert("RGBA"), 420), 94); ark.paste(duza, (190, y + 20), duza)
        # iPhone: kafel 180 px na tapecie z podpisem; Android: koło i zaokrąglony kwadrat
        ip = Image.fromarray(tapeta.astype(np.uint8)).resize((300, 420)).convert("RGBA"); dd = ImageDraw.Draw(ip)
        k180 = zaokraglij(skaluj(ik.convert("RGBA"), 180), 40); ip.alpha_composite(k180, (60, 60)); dd.text((150, 250), "Dziewiątka", font=czcionka(26), fill=(255, 255, 255), anchor="mt")
        dd.text((150, 330), "iPhone", font=czcionka(20), fill=(200, 210, 230), anchor="mt")
        ark.paste(ip.convert("RGB"), (640, y + 20))
        an = Image.new("RGBA", (300, 420), (30, 36, 30, 255)); da = ImageDraw.Draw(an)
        an = Image.fromarray(radial(300, 0.6, 0.3, 1.3, (60, 110, 90), (12, 22, 26)).astype(np.uint8)).resize((300, 420)).convert("RGBA"); da = ImageDraw.Draw(an)
        m = Image.new("L", (150, 150), 0); ImageDraw.Draw(m).ellipse([0, 0, 149, 149], fill=255)
        kolo = skaluj(ik.convert("RGBA"), 150); kolo.putalpha(m); an.alpha_composite(kolo, (75, 40))
        sq = zaokraglij(skaluj(ik.convert("RGBA"), 120), 36); an.alpha_composite(sq, (90, 225))
        da.text((150, 360), "Android: koło / kwadrat", font=czcionka(20), fill=(210, 225, 215), anchor="mt")
        ark.paste(an.convert("RGB"), (960, y + 20))
        x = 1290
        for rozm in (60, 40, 29):  # ekran @3x jak na iPhonie, pod spodem piksel w piksel (1x)
            mala = zaokraglij(skaluj(ik.convert("RGBA"), rozm * 3), round(rozm * 3 * 0.225))
            mala1 = zaokraglij(skaluj(ik.convert("RGBA"), rozm), round(rozm * 0.225))
            ark.paste(mala, (x, y + 30), mala); ark.paste(mala1, (x, y + 300), mala1)
            d.text((x, y + 40 + rozm * 3), f"{rozm} pt @3x", font=czcionka(16), fill=(170, 180, 195))
            d.text((x, y + 306 + rozm), "1x", font=czcionka(16), fill=(170, 180, 195))
            x += rozm * 3 + 24
    ark.save(sciezka, optimize=True); print("arkusz ramek:", sciezka)
    return warianty


def wepnij_ramke(w, herb_png, kat_tla):
    """Ikona z ramką (wariant w = 5…9, w arkuszu numerowany 1…5) jako JEDYNA ikona aplikacji na iOS i Androidzie.
    Android adaptacyjny: cała ikona w tle (bez przezroczystości), pierwszy plan pusty — wynik identyczny jak na iOS
    (launcher tnie tylko krawędzie maską). Favicon, splash i logo w menu zostają z herbu wyciętego (`wepnij 4`)."""
    herb = Image.open(herb_png).convert("RGBA"); A = os.path.join(GRA, "assets"); IK = os.path.join(A, "ikona")
    pelna = ikona_ramka(herb, os.path.join(kat_tla, f"tlo_{w}.png"), w)
    zapisz_png(pelna, os.path.join(IK, "ikona9-1024.png"), 256)
    zapisz_png(skaluj(pelna, 512), os.path.join(IK, "ikona9-512.png"))
    zapisz_png(skaluj(pelna, 180), os.path.join(IK, "ikona9-180.png"))
    zapisz_png(pelna, os.path.join(A, "icon.png"), 256)
    zapisz_png(skaluj(pelna, 512), os.path.join(A, "android-icon-background.png"), 256)
    Image.new("RGBA", (512, 512), (0, 0, 0, 0)).save(os.path.join(A, "android-icon-foreground.png"), optimize=True)
    open(os.path.join(IK, "wersja.txt"), "w").write(f"4 ramka {w - 4}\n")
    for f in ("ikona/ikona9-1024.png", "ikona/ikona9-512.png", "ikona/ikona9-180.png", "icon.png", "android-icon-background.png"):
        print(f"{f:34s} {os.path.getsize(os.path.join(A, f)) // 1024:5d} kB")


def zapisz_png(img, sciezka, kolory=None):
    if kolory:  # kwantyzacja (ikony z tłem — mała waga bez widocznej straty)
        img = img.convert("RGB").quantize(colors=kolory, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
    img.save(sciezka, optimize=True)


def wepnij(n, kat):
    herb = Image.open(os.path.join(kat, f"herb_{n}.png")).convert("RGBA"); st = wersja_styl(kat, n)
    A = os.path.join(GRA, "assets"); IK = os.path.join(A, "ikona")
    pelna = ikona(herb, st, 1024, 0.80).convert("RGB")
    zapisz_png(pelna, os.path.join(IK, "ikona9-1024.png"), 256)
    zapisz_png(skaluj(pelna, 180), os.path.join(IK, "ikona9-180.png"))
    zapisz_png(skaluj(ikona(herb, st, 1024, 0.62).convert("RGB"), 512), os.path.join(IK, "ikona9-512.png"))  # maskowalna (Android)
    zapisz_png(pelna, os.path.join(A, "icon.png"), 256)
    fav = skaluj(ikona(herb, st, 192, 0.97, z_tlem=False), 48).filter(ImageFilter.UnsharpMask(0.6, 70, 1))
    zapisz_png(fav, os.path.join(A, "favicon.png"))
    # Android adaptacyjna: tło (sam gradient), pierwszy plan (herb w strefie bezpiecznej 66/108), monochrom (sylwetka)
    zapisz_png(tlo(st, 512).convert("RGB"), os.path.join(A, "android-icon-background.png"), 128)
    fg = ikona(herb, st, 512, 0.58, z_tlem=False); zapisz_png(fg, os.path.join(A, "android-icon-foreground.png"))
    mono = Image.new("RGBA", fg.size, (255, 255, 255, 0)); a = np.asarray(fg)[..., 3]
    mono.putalpha(Image.fromarray(np.where(a > 140, 255, 0).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)))
    zapisz_png(mono, os.path.join(A, "android-icon-monochrome.png"))
    zapisz_png(ikona(herb, st, 512, 0.9, z_tlem=False), os.path.join(A, "splash-icon.png"))
    # logo w menu (LOGO_TARCZA): herb z przezroczystym tłem, WebP, przycięty do bryły z zapasem na cień
    x0, y0, x1, y1 = przytnij(herb, 8)
    m = 6; wyc = herb.crop((max(x0 - m, 0), max(y0 - m, 0), min(x1 + m, herb.width), min(y1 + m, herb.height)))
    s = 400 / max(wyc.size); wyc = wyc.resize((round(wyc.width * s), round(wyc.height * s)), Image.LANCZOS)
    b = io.BytesIO(); wyc.save(b, "WEBP", quality=88, method=6)
    lp = os.path.join(GRA, "src/ui/zasoby/logo.ts"); src = open(lp, encoding="utf-8").read()
    src = re.sub(r'(LOGO_TARCZA\s*=\s*")data:image/[a-z]+;base64,[^"]+(")', lambda mm: mm.group(1) + "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode() + mm.group(2), src)
    src = re.sub(r"LOGO_TARCZA_WH\s*=\s*\[\d+,\s*\d+\]", f"LOGO_TARCZA_WH = [{wyc.width}, {wyc.height}]", src)
    src = re.sub(r"LOGO_TARCZA_3D\s*=\s*(true|false)", "LOGO_TARCZA_3D = true", src)  # menu: HerbZywy zamiast tarczy z boiskiem
    open(lp, "w", encoding="utf-8").write(src)
    open(os.path.join(IK, "wersja.txt"), "w").write(f"{n}\n")  # znacznik: ikony z generatora logoGry (ikony.py ich nie nadpisuje)
    for f in ("ikona/ikona9-1024.png", "ikona/ikona9-512.png", "ikona/ikona9-180.png", "icon.png", "favicon.png", "android-icon-foreground.png",
              "android-icon-background.png", "android-icon-monochrome.png", "splash-icon.png"):
        print(f"{f:34s} {os.path.getsize(os.path.join(A, f)) // 1024:5d} kB")
    print(f"logo w menu (LOGO_TARCZA): {wyc.width}×{wyc.height}, {len(b.getvalue()) // 1024} kB WebP")


if __name__ == "__main__":
    tryb = sys.argv[1] if len(sys.argv) > 1 else ""
    if tryb == "arkusz": arkusz(sys.argv[2], sys.argv[3])
    elif tryb == "ramki":  # ramki <herb_4.png> <katalog z tlo_5..9.png> <wyjście.png>
        for w, ik in arkusz_ramki(sys.argv[2], sys.argv[3], sys.argv[4]):
            ik.save(os.path.join(os.path.dirname(sys.argv[4]), f"ikona_ramka_{w - 4}.png"), optimize=True)
    elif tryb == "wepnij-ramke":  # wepnij-ramke <1..5> <herb_4.png> <katalog z tlo_5..9.png>
        wepnij_ramke(int(sys.argv[2]) + 4, sys.argv[3], sys.argv[4])
    elif tryb == "finalny":  # finalny <N> <katalog_wersji> <wyjście.png>
        herb = Image.open(os.path.join(sys.argv[3], f"herb_{sys.argv[2]}.png")).convert("RGBA")
        n_ = int(sys.argv[2]); ekran_iphone([(0, None, None, ikona(herb, wersja_styl(sys.argv[3], n_), 1024, 0.80))], os.path.join(os.path.dirname(sys.argv[4]), "ekran_iphone_final.png"), "Dziewiątka")
        finalny(n_, sys.argv[3], sys.argv[4])
    elif tryb == "wepnij": wepnij(int(sys.argv[2]), sys.argv[3])
    else: print(__doc__); sys.exit(2)
