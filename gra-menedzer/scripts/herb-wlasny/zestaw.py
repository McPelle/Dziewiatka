#!/usr/bin/env python3
"""Zestaw testowy „własnego herbu”: nasze gotowe herby (assets/herby, wynik procesu) celowo zepsute tak, jak wyglądają
pliki wgrywane przez graczy — powiększone, rozmyte, z niskim kontrastem, z artefaktami JPEG, na białym / kolorowym /
gradientowym / „zdjęciowym” tle, z fałszywą szachownicą; plus herby już bez tła (mają zostać nietknięte).

  python3 -I scripts/herb-wlasny/zestaw.py KATALOG [--n 12] [--ziarno 7]

Wynik: KATALOG/<id>.<png|jpg> (plik jak od gracza), KATALOG/<id>.wej.png (to samo po dekodowaniu — dla testera w Node),
KATALOG/<id>.wzor.png (oryginał 266 px — wzorzec alfy), KATALOG/zestaw.json (opis przypadków).
"""
import glob, io, json, os, random, sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

GRA = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))


def bialy_brzeg(a):
    """Udział jasnych pikseli na granicy z przezroczystością (audyt.py: OBWODKA, j0) — herb na bieli jest wtedy niejednoznaczny."""
    k = a[..., 3] > 128
    p = ~k
    s = np.zeros_like(k)
    s[1:] |= p[:-1]; s[:-1] |= p[1:]; s[:, 1:] |= p[:, :-1]; s[:, :-1] |= p[:, 1:]
    g = k & s
    rgb = a[..., :3].astype(int)
    jas = (rgb.min(-1) >= 215) & ((rgb.max(-1) - rgb.min(-1)) < 30)
    return float(jas[g].mean()) if g.sum() else 0.0


def tlo(rodzaj, W, H, rnd):
    if rodzaj == "biel":
        return np.full((H, W, 3), 255, np.float64)
    if rodzaj == "szary":
        return np.full((H, W, 3), 236, np.float64)
    if rodzaj == "kolor":
        c = np.array(rnd.choice([(32, 96, 200), (200, 40, 50), (30, 140, 70), (250, 200, 40), (90, 40, 140), (20, 20, 24)]), np.float64)
        return np.broadcast_to(c, (H, W, 3)).copy()
    if rodzaj == "gradient":
        c1 = np.array(rnd.choice([(20, 60, 160), (240, 240, 250), (180, 30, 40)]), np.float64)
        c2 = np.array(rnd.choice([(250, 220, 120), (40, 40, 60), (90, 200, 220)]), np.float64)
        t = np.linspace(0, 1, H)[:, None, None] * 0.7 + np.linspace(0, 1, W)[None, :, None] * 0.3
        return c1 * (1 - t) + c2 * t
    if rodzaj == "zdjecie":  # „zdjęcie”: szum wielu skal (trawa/mur/niebo) + rozmyte plamy światła (bokeh)
        g = np.zeros((H, W, 3))
        for skala, waga in ((64, 0.5), (16, 0.3), (4, 0.2)):
            m = np.asarray(Image.fromarray((np.random.RandomState(rnd.randint(0, 9999)).rand(max(2, H // skala), max(2, W // skala), 3) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float64)
            g += m * waga
        baza = np.array(rnd.choice([(70, 120, 60), (120, 110, 100), (90, 130, 190)]), np.float64)
        g = baza * 0.55 + g * 0.45
        im = Image.fromarray(np.clip(g, 0, 255).astype(np.uint8))
        warstwa = Image.new("RGB", (W, H), (0, 0, 0))
        from PIL import ImageDraw
        d = ImageDraw.Draw(warstwa)
        for _ in range(14):
            r = rnd.randint(W // 30, W // 10); x, y = rnd.randint(0, W), rnd.randint(0, H)
            d.ellipse((x - r, y - r, x + r, y + r), fill=tuple(rnd.randint(60, 140) for _ in range(3)))
        warstwa = warstwa.filter(ImageFilter.GaussianBlur(W / 120))
        return np.clip(np.asarray(im, np.float64) + np.asarray(warstwa, np.float64) * 0.6, 0, 255)
    if rodzaj == "szachownica":
        k = max(8, W // 40)
        yy, xx = np.mgrid[:H, :W]
        v = np.where(((yy // k) + (xx // k)) % 2 == 0, 255, 204)
        return np.repeat(v[..., None], 3, -1).astype(np.float64)
    raise ValueError(rodzaj)


PRZYPADKI = [
    # id, tło, bok płótna, rozmycie σ, kontrast, jakość JPEG (None = PNG), grupa
    ("biel", "biel", 900, 0, 1.0, None, "czyste"),
    ("kolor", "kolor", 900, 0, 1.0, None, "czyste"),
    ("bez_tla", None, 900, 0, 1.0, None, "bez_tla"),
    ("biel_rozmyty_jpeg", "biel", 1200, 2.5, 0.6, 35, "zaszumione"),
    ("kolor_jpeg", "kolor", 1000, 1.5, 0.8, 40, "zaszumione"),
    ("szary_niski_kontrast", "szary", 900, 2.0, 0.45, 70, "zaszumione"),
    ("gradient", "gradient", 1000, 1.0, 0.9, 60, "zaszumione"),
    ("zdjecie", "zdjecie", 1100, 1.2, 0.9, 70, "zaszumione"),
    ("szachownica", "szachownica", 900, 0, 1.0, None, "czyste"),
    ("duzy_2000", "biel", 2000, 3.0, 0.7, 55, "zaszumione"),
    ("maly_120", "biel", 120, 0, 1.0, 80, "zaszumione"),
]


def main():
    kat = sys.argv[1]
    n = int(sys.argv[sys.argv.index("--n") + 1]) if "--n" in sys.argv else 12
    ziarno = int(sys.argv[sys.argv.index("--ziarno") + 1]) if "--ziarno" in sys.argv else 7
    os.makedirs(kat, exist_ok=True)
    rnd = random.Random(ziarno)
    pliki = sorted(glob.glob(os.path.join(GRA, "assets/herby/hb-*.png"))) + sorted(glob.glob(os.path.join(GRA, "assets/herby/obce/*.png")))[:400]
    rnd.shuffle(pliki)
    herby = []
    for p in pliki:
        a = np.asarray(Image.open(p).convert("RGBA"))
        if max(a.shape[:2]) < 200 and "/obce/" not in p:
            continue
        if (a[..., 3] > 128).mean() < 0.3:  # cienkie (napisy) pomijamy — proces też je odrzuca („cienki”)
            continue
        herby.append(p)
        if len(herby) >= n:
            break
    opis = []
    for hi, p in enumerate(herby):
        org = Image.open(p).convert("RGBA")
        bb = bialy_brzeg(np.asarray(org))
        nazwa = os.path.splitext(os.path.basename(p))[0][:40]
        for (pid, rodzaj, bok, sig, kon, jpg, grupa) in PRZYPADKI:
            if pid in ("duzy_2000", "maly_120", "szachownica") and hi % 3:  # rzadsze przypadki — co trzeci herb
                continue
            # „bez tła — nietknięty” ma sens tylko dla źródła o realnej rozdzielczości: malutki herb z obce/ (np. 96 px)
            # powiększony ~6× ma rozmytą alfę i porównanie z wejściem mierzy interpolację, nie silnik (pula herbów
            # urosła 18.12 i los trafił na taki herb — przypadek pomijany, reszta zestawu bez zmian)
            if pid == "bez_tla" and max(org.size) < 200:
                continue
            r2 = random.Random(f"{ziarno}|{hi}|{pid}")
            W = H = bok
            s = (bok * r2.uniform(0.55, 0.75)) / max(org.size)
            h = org.resize((max(1, round(org.width * s)), max(1, round(org.height * s))), Image.LANCZOS)
            x0 = (W - h.width) // 2 + r2.randint(-bok // 20, bok // 20); y0 = (H - h.height) // 2 + r2.randint(-bok // 20, bok // 20)
            plotno = Image.new("RGBA", (W, H), (0, 0, 0, 0)); plotno.alpha_composite(h, (x0, y0))
            if rodzaj is None:
                wyn = plotno
            else:
                t = tlo(rodzaj, W, H, r2)
                a = np.asarray(plotno, np.float64); al = a[..., 3:4] / 255
                wyn = Image.fromarray(np.clip(a[..., :3] * al + t * (1 - al), 0, 255).astype(np.uint8), "RGB")
            if sig:
                wyn = wyn.filter(ImageFilter.GaussianBlur(sig))
            if kon != 1.0:
                if wyn.mode == "RGBA":
                    rgb = ImageEnhance.Contrast(wyn.convert("RGB")).enhance(kon); rgb.putalpha(wyn.getchannel("A")); wyn = rgb
                else:
                    wyn = ImageEnhance.Contrast(wyn).enhance(kon)
            id_ = f"{hi:02d}_{pid}"
            if jpg:
                b = io.BytesIO(); wyn.convert("RGB").save(b, "JPEG", quality=jpg); open(os.path.join(kat, id_ + ".jpg"), "wb").write(b.getvalue())
                Image.open(io.BytesIO(b.getvalue())).convert("RGBA").save(os.path.join(kat, id_ + ".wej.png"))
                plik = id_ + ".jpg"
            else:
                wyn.save(os.path.join(kat, id_ + ".png")); wyn.convert("RGBA").save(os.path.join(kat, id_ + ".wej.png"))
                plik = id_ + ".png"
            org.save(os.path.join(kat, id_ + ".wzor.png"))
            opis.append({"id": id_, "plik": plik, "wej": id_ + ".wej.png", "wzor": id_ + ".wzor.png", "przypadek": pid, "tlo": rodzaj or "brak", "grupa": grupa,
                         "herb": nazwa, "bialaObwodka": round(bb, 3), "bok": bok})
    json.dump(opis, open(os.path.join(kat, "zestaw.json"), "w"), ensure_ascii=False, indent=1)
    print(f"herbów: {len(herby)}, przypadków: {len(opis)} → {kat}")


if __name__ == "__main__":
    main()
