#!/usr/bin/env python3
"""ORYGINALNE logotypy wojewódzkich ZPN → assets/ligi/zpn_<woj>.png (bez tła, jasne/kolorowe wersje dla ciemnego interfejsu).

  python3 scripts/herby-logotypy/logotypy.py            # pobiera (pamięć podręczna), wycina, zapisuje PNG + zrodla_logotypow.json
  python3 scripts/herby-logotypy/logotypy.py --podglad  # dodatkowo arkusz podglądu na ciemnym tle (scratch: dane/podglad_logotypow.png)

Źródła: wyłącznie oficjalne strony i dokumenty związków (publiczne, bez logowania), uczciwy User-Agent, pamięć podręczna.
Obróbka: plik z przezroczystością → kadrowanie do kanału alfa; plik/strona PDF na białym tle → to samo usuwanie białego tła
od krawędzi co przy herbach (scripts/wojewodztwa/herby.py: wytnij). Skalowanie z premultiplikacją alfy, maks. 512 px.
Logotypy są znakami związków (użytek prywatny w grze hobbystycznej, jak dotychczasowe logo lig w assets/ligi).
"""
import io, json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(TU), "wojewodztwa"))
from wspolne import GRA, pobierz, log  # noqa: E402
import herby as herbylib  # noqa: E402

CACHE = os.path.join(TU, "dane", "cache")
WYJ = os.path.join(GRA, "assets", "ligi")
MAKS = 512

# klucz → przepis. typ: png (przezroczysty), pdfobraz (obraz osadzony w PDF: nr obrazu + nr maski), pdfstrona (render fragmentu strony)
LOGA = {
    "zpn_mazowiecki": {"nazwa": "Mazowiecki Związek Piłki Nożnej", "typ": "pdfobraz",
                       "url": "https://mzpn.pl/wp-content/uploads/2025/01/Regulamin-Junior-Coach.-MZPN..pdf", "obraz": 2, "maska": 3,
                       "uwagi": "znak MZPN (wersja czerwona, przezroczysta, 650 px) osadzony w regulaminie Junior Coach MZPN; logo w nagłówku mzpn.pl ma tylko 188 px"},
    "zpn_podkarpacki": {"nazwa": "Podkarpacki Związek Piłki Nożnej", "typ": "png",
                        "url": "https://podkarpackizpn.pl/wp-content/uploads/2024/04/PodkarpackiZPN-logo2022-kolor2-ciemne-tlo.png",
                        "uwagi": "oficjalne logo 2022, wersja na ciemne tło (strona podkarpackizpn.pl)"},
    "zpn_lubelski": {"nazwa": "Lubelski Związek Piłki Nożnej", "typ": "png",
                     "url": "https://lzpn.pl/wp-content/uploads/2025/10/cropped-logo.png", "uwagi": "logo z nagłówka lzpn.pl (1441 px)"},
    "zpn_swietokrzyski": {"nazwa": "Świętokrzyski Związek Piłki Nożnej", "typ": "png",
                          "url": "https://szpnkielce.pl/wp-content/uploads/2022/12/cropped-favicon_512x512.png",
                          "uwagi": "sam znak „Ś” (ikona witryny szpnkielce.pl, 512 px); pełne logo z napisem ma czarny tekst nieczytelny na ciemnym tle "
                                   "(https://szpnkielce.pl/wp-content/uploads/2023/08/szpn-z-napisem-1-1.png)"},
    "zpn_wielkopolski": {"nazwa": "Wielkopolski Związek Piłki Nożnej", "typ": "pdfstrona",
                         "url": "https://wielkopolskizpn.pl/files/document/321/ksiega-znaku-1367.pdf", "strona": 1, "dpi": 600,
                         "okno": [300, 300, 820, 760],
                         "uwagi": "znak WZPN (wektor) ze strony tytułowej księgi znaku IV ligi kobiet Wielkopolskiego ZPN, render 600 dpi, bez napisu"},
    "zpn_lodzki": {"nazwa": "Łódzki Związek Piłki Nożnej", "typ": "pdfobraz",
                   "url": "https://lzpn.org/documents/1918/Powo%C5%82anie_U14__28.06_04.07_OOM..pdf", "obraz": 2, "maska": None,
                   "kolo": [236, 144, 136], "okno": [90, 0, 390, 290],
                   "uwagi": "znak ŁZPN z papieru firmowego związku (obraz 1786×301 w dokumentach lzpn.org); wycięte białe koło pod znakiem "
                            "(pasy nagłówka poza kołem usunięte); logo w nagłówku lzpn.org ma tylko 63 px wysokości"},
}


def _premul(im, size):
    return herbylib._premul_resize(im, size)


def kadruj_alfa(im: Image.Image) -> Image.Image:
    a = np.array(im.convert("RGBA"))
    ys, xs = np.where(a[..., 3] > 8)
    out = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    if max(out.size) > MAKS:
        s = MAKS / max(out.size)
        out = _premul(out, (round(out.width * s), round(out.height * s)))
    return out


def z_bialego(b: bytes) -> Image.Image:
    im = herbylib.wytnij(b, bok=MAKS)
    if im is None:
        raise RuntimeError("nic nie zostało po usunięciu tła")
    return kadruj_alfa(im)


def pdf_obraz(pdf: bytes, nr: int, maska):
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "x.pdf"); open(p, "wb").write(pdf)
        subprocess.run(["pdfimages", "-png", "-f", "1", "-l", "1", p, os.path.join(d, "i")], check=True, capture_output=True)
        im = Image.open(os.path.join(d, f"i-{nr:03d}.png")).convert("RGB")
        if maska is not None:
            im = im.convert("RGBA"); im.putalpha(Image.open(os.path.join(d, f"i-{maska:03d}.png")).convert("L"))
        im.load()
        return im


def pdf_strona(pdf: bytes, strona: int, dpi: int, okno):
    x, y, w, h = okno
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "x.pdf"); open(p, "wb").write(pdf)
        subprocess.run(["pdftoppm", "-r", str(dpi), "-f", str(strona), "-l", str(strona), "-x", str(x), "-y", str(y), "-W", str(w), "-H", str(h),
                        "-png", p, os.path.join(d, "s")], check=True, capture_output=True)
        f = [n for n in os.listdir(d) if n.startswith("s")][0]
        im = Image.open(os.path.join(d, f)).convert("RGB"); im.load()
        return im


def do_bajtow(im: Image.Image) -> bytes:
    bio = io.BytesIO(); im.save(bio, "PNG"); return bio.getvalue()


def zrob(klucz, p):
    b = pobierz(p["url"], CACHE, binarny=True)
    if not b:
        raise RuntimeError("nie pobrano " + p["url"])
    if p["typ"] == "png":
        im = Image.open(io.BytesIO(b)).convert("RGBA")
        a = np.array(im)
        return kadruj_alfa(im) if (a[..., 3] < 250).mean() > 0.05 else z_bialego(b)
    if p["typ"] == "pdfobraz":
        im = pdf_obraz(b, p["obraz"], p.get("maska"))
        if im.mode == "RGBA":
            return kadruj_alfa(im)
        if p.get("kolo"):  # znak na białym kole, poza kołem pasy nagłówka → biel (usuwana jak tło)
            cx, cy, r = p["kolo"]
            a = np.array(im)
            yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
            a[(xx - cx) ** 2 + (yy - cy) ** 2 > r * r] = 255
            im = Image.fromarray(a)
        if p.get("okno"):
            im = im.crop(tuple(p["okno"]))
        # obraz bez wygładzania (papier firmowy): 2× większy przed wycięciem, żeby krawędź tła była miękka
        im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
        return z_bialego(do_bajtow(im))
    if p["typ"] == "pdfstrona":
        return z_bialego(do_bajtow(pdf_strona(b, p["strona"], p["dpi"], p["okno"])))
    raise ValueError(p["typ"])


# ——— logotypy poszczególnych lig (nazwa ligi w grze → oficjalny emblemat rozgrywek) ———
# Mazowiecki ZPN publikuje emblemat KAŻDEJ grupy (sponsor tytularny + szczebel + podokręg): mzpn.pl/logo-2 i artykuł
# „Wszystkie mazowieckie ligi z nowymi emblematami” (pliki aktualizowane o sponsorów: Decathlon IV/V liga, KEEZA klasy).
# Grupy, których emblemat ma inny podział niż tabela 2026/27 (klasa B Ciechanów/Ostrołęka, Siedlce I/II, Warszawa VII/VIII),
# nie dostają cudzego emblematu — pokazują znak MZPN.
_MZ = "https://www.mzpn.pl/wp-content/uploads/2022/07/MazowieckiZPN-"
LIGI = {
    "IV liga mazowiecka": "https://www.mzpn.pl/wp-content/uploads/2025/08/4-liga-scaled.png",
    "V liga — mazowiecka (gr. I)": _MZ + "5Liga-1-sponsor.png",
    "V liga — mazowiecka (gr. II)": _MZ + "5Liga-2-sponsor.png",
    "Klasa okręgowa — mazowiecka (Ciechanów-Ostrołęka)": _MZ + "Okregowa-Ciechanow-Ostroleka_sponsor.png",
    "Klasa okręgowa — mazowiecka (Płock)": _MZ + "Plock_sponsor.png",
    "Klasa okręgowa — mazowiecka (Radom)": _MZ + "Radom_sponsor.png",
    "Klasa okręgowa — mazowiecka (Siedlce)": _MZ + "Siedlce_sponsor-1.png",
    "Klasa okręgowa — mazowiecka (Warszawa I)": _MZ + "Warszawa1_sponsor.png",
    "Klasa okręgowa — mazowiecka (Warszawa II)": _MZ + "Warszawa2_sponsor.png",
    "Klasa A — mazowiecka (Ciechanów-Ostrołęka)": _MZ + "KlasaA-Ciechanow-Ostroleka_sponsor-1.png",
    "Klasa A — mazowiecka (Płock)": _MZ + "KlasaA-Plock_sponsor.png",
    "Klasa A — mazowiecka (Radom I)": _MZ + "KlasaA-Radom1_sponsor.png",
    "Klasa A — mazowiecka (Radom II)": _MZ + "KlasaA-Radom2_sponsor.png",
    "Klasa A — mazowiecka (Siedlce)": _MZ + "KlasaA-Siedlce_sponsor.png",
    "Klasa A — mazowiecka (Warszawa I)": _MZ + "KlasaA-Warszawa1_sponsor.png",
    "Klasa A — mazowiecka (Warszawa II)": _MZ + "KlasaA-Warszawa2_sponsor-1.png",
    "Klasa A — mazowiecka (Warszawa III)": _MZ + "KlasaA-Warszawa3_sponsor.png",
    "Klasa A — mazowiecka (Warszawa IV)": _MZ + "KlasaA-Warszawa4_sponsor-1.png",
    "Klasa B — mazowiecka (Płock)": _MZ + "KlasaB-Plock_sponsor.png",
    "Klasa B — mazowiecka (Radom I)": _MZ + "KlasaB-Radom1_sponsor-1.png",
    "Klasa B — mazowiecka (Radom II)": _MZ + "KlasaB-Radom2_sponsor-1.png",
    **{f"Klasa B — mazowiecka (Warszawa {r})": _MZ + f"KlasaB-Warszawa{i}_sponsor.png" for i, r in enumerate(["I", "II", "III", "IV", "V", "VI"], 1)},
}
ZRODLO_LIGI = "https://www.mzpn.pl/wszystkie-mazowieckie-ligi-z-nowymi-emblematami/ (oraz https://www.mzpn.pl/logo-2/)"


def popraw_naroznik(im: Image.Image) -> Image.Image:
    """Emblemat IV ligi (plik 2025) ma nieprzezroczysty lewy dolny róg — kanał alfa rogu = lustro prawego dolnego
    (emblemat jest symetrycznym zaokrąglonym prostokątem)."""
    a = np.array(im.convert("RGBA"))
    h, w = a.shape[:2]
    k = int(0.12 * w)
    a[h - k:, :k, 3] = np.minimum(a[h - k:, :k, 3], a[h - k:, w - k:, 3][:, ::-1])
    return Image.fromarray(a, "RGBA")


def ligi(woj_plik="maz"):
    from wspolne import slug
    wyn = {}
    for nazwa, url in LIGI.items():
        b = pobierz(url, CACHE, binarny=True)
        if not b:
            log(f"  ! {nazwa}: nie pobrano {url}"); continue
        im = Image.open(io.BytesIO(b)).convert("RGBA")
        if "4-liga-scaled" in url:
            im = popraw_naroznik(im)
        im = kadruj_alfa(im)
        klucz = f"{woj_plik}_" + slug(nazwa.split("—")[0] + " " + (nazwa.split("(")[1].rstrip(")") if "(" in nazwa else ""))
        im.save(os.path.join(WYJ, klucz + ".png"), optimize=True)
        wyn[nazwa] = {"plik": f"assets/ligi/{klucz}.png", "klucz": klucz, "zrodlo": url, "strona": ZRODLO_LIGI, "proporcja": round(im.width / im.height, 3)}
        log(f"  {nazwa} → {klucz}.png {im.size}")
    # moduł gry: nazwa ligi → obraz + proporcja (LogoLigi.tsx sprawdza go przed logo związku)
    w = ["// WYGENEROWANE przez scripts/herby-logotypy/logotypy.py — oficjalne emblematy poszczególnych lig (źródła: scripts/herby-logotypy/dane/zrodla_logotypow.json).",
         'import type { ImageSourcePropType } from "react-native";', "",
         "export const LOGA_LIG_GEN: Record<string, { src: ImageSourcePropType; prop: number }> = {"]
    for nazwa, v in wyn.items():
        w.append(f'  {json.dumps(nazwa, ensure_ascii=False)}: {{ src: require("../../{v["plik"]}"), prop: {v["proporcja"]} }},')
    w.append("};")
    open(os.path.join(GRA, "src/ui/logaLigGen.ts"), "w", encoding="utf-8").write("\n".join(w) + "\n")
    return wyn


def main():
    os.makedirs(CACHE, exist_ok=True)
    zr = {}
    gotowe = []
    for k, p in LOGA.items():
        try:
            im = zrob(k, p)
        except Exception as e:  # noqa: BLE001
            log(f"  ! {k}: {e}"); continue
        plik = os.path.join(WYJ, k + ".png")
        im.save(plik, optimize=True)
        zr[k] = {"nazwa": p["nazwa"], "plik": f"assets/ligi/{k}.png", "zrodlo": p["url"], "rozmiar": list(im.size),
                 "proporcja": round(im.width / im.height, 3), "uwagi": p.get("uwagi", "")}
        gotowe.append((k, im))
        log(f"  {k}: {im.size} ← {p['url']}")
    zr["_ligi"] = ligi()
    json.dump(zr, open(os.path.join(TU, "dane", "zrodla_logotypow.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if "--podglad" in sys.argv and gotowe:
        c = Image.new("RGBA", (220 * len(gotowe), 220), (14, 29, 69, 255))
        for i, (_, im) in enumerate(gotowe):
            t = im.copy(); t.thumbnail((200, 200)); c.alpha_composite(t, (220 * i + 10, 10))
        c.save(os.path.join(TU, "dane", "podglad_logotypow.png"))


if __name__ == "__main__":
    main()
