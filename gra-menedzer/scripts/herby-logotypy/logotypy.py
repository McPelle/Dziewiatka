#!/usr/bin/env python3
"""ORYGINALNE logotypy wojewódzkich ZPN → assets/ligi/zpn_<woj>.png (bez tła, jasne/kolorowe wersje dla ciemnego interfejsu).

  python3 scripts/herby-logotypy/logotypy.py            # pobiera (pamięć podręczna), wycina, zapisuje PNG + zrodla_logotypow.json
  python3 scripts/herby-logotypy/logotypy.py --podglad  # dodatkowo arkusz podglądu na ciemnym tle (scratch: dane/podglad_logotypow.png)

Źródła: wyłącznie oficjalne strony i dokumenty związków (publiczne, bez logowania), uczciwy User-Agent, pamięć podręczna.
Obróbka: plik z przezroczystością → kadrowanie do kanału alfa; plik/strona PDF na białym tle → to samo usuwanie białego tła
od krawędzi co przy herbach (scripts/wojewodztwa/herby.py: wytnij). Skalowanie z premultiplikacją alfy, maks. 512 px.
Logotypy są znakami związków (użytek prywatny w grze hobbystycznej, jak dotychczasowe logo lig w assets/ligi).
"""
import io, json, os, re, subprocess, sys, tempfile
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


# ——— emblematy poszczególnych lig (nazwa ligi w grze → oficjalny emblemat rozgrywek) ———
# Źródło: plik ("url"), plik z archiwum ZIP ("url" + "zip": nazwa pliku w archiwum) albo pobrany wcześniej zwykłym żądaniem
# (strony za wyzwaniem anty-botowym: "lokalny" w dane/cache_reczne — tylko pliki pobrane bez obchodzenia blokad).
# "dokladnie": nazwy lig w grze; "wzor": wyrażenie regularne na nazwę ligi (jeden emblemat na cały szczebel).
def slug_(s):
    from wspolne import slug
    return slug(s)


_MZ = "https://www.mzpn.pl/wp-content/uploads/2022/07/MazowieckiZPN-"
_MZK = "https://www.mzpn.pl/wp-content/uploads/2026/03/Logo-Keeza-"
_MZ_GR = {"Ciechanów-Ostrołęka": "Ciechanow Ostroleka", "Płock": "Plock", "Radom": "Radom", "Radom I": "Radom I", "Radom II": "Radom II",
          "Siedlce": "Siedlce", "Siedlce I": "Siedlce I", "Siedlce II": "Siedlce II", "Ciechanów": "Ciechanow", "Ostrołęka": "Ostroleka",
          **{f"Warszawa {r}": f"Warszawa {r}" for r in ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"]}}
_MZ_A = {"Ciechanów-Ostrołęka": "A klasa Ciechanow Ostroleka", "Płock": "A klasa Plock", **{g: f"A Klasa {_MZ_GR[g]}" for g in ["Radom I", "Radom II", "Siedlce", "Warszawa I", "Warszawa II", "Warszawa III", "Warszawa IV"]}}
_MZ_B = {"Ciechanów": "B Klasa Ciechanow", "Ostrołęka": "B klasa Ostroleka", "Płock": "B Klasa Plock", "Radom I": "B Klasa Radom I", "Radom II": "B Klasa Radom II",
         "Siedlce I": "B Klasa Siedlce I", "Siedlce II": "B Klasa Siedlce II", "Warszawa I": "B klasa Warszawa I", "Warszawa II": "B klasa Warszawa II",
         **{f"Warszawa {r}": f"B Klasa Warszawa {r}" for r in ["III", "IV", "V", "VI", "VII"]}}
_WZ = "https://wielkopolskizpn.pl/files/document/"
_SW = "https://szpnkielce.pl/wp-content/uploads/2025/08/"
_SL = "https://slzpn.pl/wp-content/uploads/2024/12/pod-logo-"
_SL_POD = {"Bytom": "byt", "Częstochowa 1": "cz", "Częstochowa 2": "cz", "Lubliniec": "lub", "Rybnik 1": "ryb", "Rybnik 2": "ryb", "Katowice": "kat",
           "Sosnowiec": "sos", "Bielsko-Biała": "bb", "Tychy": "ty", "Skoczów": "sko", "Zabrze": "zab", "Racibórz": "rac", "Racibórz 1": "rac", "Racibórz 2": "rac"}

EMBLEMATY = [
    # MAZOWIECKIE — mzpn.pl: Decathlon IV/V liga (2025), KEEZA okręgówki/A/B (pakiety ZIP 2026/03: „Keeza z nowym logo”)
    {"woj": "maz", "klucz": "maz_iv", "dokladnie": ["IV liga mazowiecka"], "url": "https://www.mzpn.pl/wp-content/uploads/2025/08/4-liga-scaled.png", "naroznik": True,
     "strona": "https://www.mzpn.pl/pobierz/logo-decathlon-4-liga-mazowiecka/"},
    {"woj": "maz", "klucz": "maz_v1", "dokladnie": ["V liga — mazowiecka (gr. I)"], "url": _MZ + "5Liga-1-sponsor.png", "strona": "https://www.mzpn.pl/wszystkie-mazowieckie-ligi-z-nowymi-emblematami/"},
    {"woj": "maz", "klucz": "maz_v2", "dokladnie": ["V liga — mazowiecka (gr. II)"], "url": _MZ + "5Liga-2-sponsor.png", "strona": "https://www.mzpn.pl/wszystkie-mazowieckie-ligi-z-nowymi-emblematami/"},
    *[{"woj": "maz", "klucz": "maz_okr_" + slug_(g), "dokladnie": [f"Klasa okręgowa — mazowiecka ({g})"], "url": _MZK + "LO.zip", "zip": f"LO {_MZ_GR[g]}.png", "bialeTlo": True,
       "strona": "https://www.mzpn.pl/keeza-z-nowym-logo-aktualizacja-identyfikacji-wizualnej-rozgrywek-mzpn/"} for g in ["Ciechanów-Ostrołęka", "Płock", "Radom", "Siedlce", "Warszawa I", "Warszawa II"]],
    *[{"woj": "maz", "klucz": "maz_a_" + slug_(g), "dokladnie": [f"Klasa A — mazowiecka ({g})"], "url": _MZK + "A-klasa-.zip", "zip": f"{v}.png", "bialeTlo": True,
       "strona": "https://www.mzpn.pl/keeza-z-nowym-logo-aktualizacja-identyfikacji-wizualnej-rozgrywek-mzpn/"} for g, v in _MZ_A.items()],
    *[{"woj": "maz", "klucz": "maz_b_" + slug_(g), "dokladnie": [f"Klasa B — mazowiecka ({g})"], "url": _MZK + "B-klasa.zip", "zip": f"{v}.png", "bialeTlo": True,
       "strona": "https://www.mzpn.pl/keeza-z-nowym-logo-aktualizacja-identyfikacji-wizualnej-rozgrywek-mzpn/"} for g, v in _MZ_B.items()],
    # WIELKOPOLSKIE — wielkopolskizpn.pl/logotypy-rozgrywek (wersje na ciemne tło)
    {"woj": "wlkp", "klucz": "wlkp_iv", "wzor": r"^IV liga wielkopolska", "url": _WZ + "507/logo-podstawowe-ciemne-tlo-png-2980.png", "strona": "https://wielkopolskizpn.pl/logotypy-rozgrywek"},
    {"woj": "wlkp", "klucz": "wlkp_v", "wzor": r"^V liga — wielkopolska", "url": _WZ + "316/logo-podstawowe-ciemne-png-1329.png", "strona": "https://wielkopolskizpn.pl/logotypy-rozgrywek"},
    {"woj": "wlkp", "klucz": "wlkp_okr", "wzor": r"^Klasa okręgowa — wielkopolska", "url": _WZ + "317/logo-podstawowe-ciemne-tlo-png-1338.png", "strona": "https://wielkopolskizpn.pl/logotypy-rozgrywek"},
    {"woj": "wlkp", "klucz": "wlkp_a", "wzor": r"^Klasa A — wielkopolska", "url": _WZ + "318/logo-podstawowe-png-1345.png", "strona": "https://wielkopolskizpn.pl/logotypy-rozgrywek"},
    {"woj": "wlkp", "klucz": "wlkp_b", "wzor": r"^Klasa B — wielkopolska", "url": _WZ + "319/logo-podstawowe-ciemne-tlo-png-1356.png", "strona": "https://wielkopolskizpn.pl/logotypy-rozgrywek"},
    # ŚWIĘTOKRZYSKIE — szpnkielce.pl „Tak prezentują się logotypy wszystkich rozgrywek seniorskich ŚZPN” (KEEZA, umowa 2025–2027)
    {"woj": "swk", "klucz": "swk_iv", "wzor": r"^IV liga świętokrzyska", "url": _SW + "keeza-4-liga-kolor.jpg", "strona": "https://szpnkielce.pl/nowosci/tak-prezentuja-sie-logotypy-wszystkich-rozgrywek-seniorskich-szpn-na-sezon-2025-2026/"},
    {"woj": "swk", "klucz": "swk_okr", "wzor": r"^Klasa okręgowa — świętokrzyska", "url": _SW + "keeza-klasa-okregowa-kolor.jpg", "strona": "https://szpnkielce.pl/nowosci/tak-prezentuja-sie-logotypy-wszystkich-rozgrywek-seniorskich-szpn-na-sezon-2025-2026/"},
    {"woj": "swk", "klucz": "swk_a", "wzor": r"^Klasa A — świętokrzyska", "url": _SW + "keeza-A-klasa-kolor.jpg", "strona": "https://szpnkielce.pl/nowosci/tak-prezentuja-sie-logotypy-wszystkich-rozgrywek-seniorskich-szpn-na-sezon-2025-2026/"},
    {"woj": "swk", "klucz": "swk_b", "wzor": r"^Klasa B — świętokrzyska", "url": _SW + "keeza-B-klasa-kolor.jpg", "strona": "https://szpnkielce.pl/nowosci/tak-prezentuja-sie-logotypy-wszystkich-rozgrywek-seniorskich-szpn-na-sezon-2025-2026/"},
    # ŚLĄSKIE — klasy A/B/C prowadzą podokręgi Śl. ZPN: znak podokręgu (slzpn.pl, 150 px — największa publiczna wersja);
    # Żywiec ma własne emblematy klas (aZyw/bZyw), okręgówki łączą podokręgi → znak Śl. ZPN
    *[{"woj": "sla", "klucz": "sla_pod_" + k, "wzor": r"^Klasa [ABC] — śląska \((" + "|".join(re.escape(g) for g, kk in _SL_POD.items() if kk == k) + r")\)$",
       "url": _SL + k + ".png", "strona": "https://slzpn.pl/"} for k in sorted(set(_SL_POD.values()))],
    # PODKARPACKIE — okręgówki i klasy A/B prowadzą podokręgi PZPN: oryginalne znaki podokręgów z wektorowej „rodziny znaków”
    # Podkarpackiego ZPN (podkarpackizpn.pl/logo/, PDF 2022-09-28, strona 3 — wersja na granatowe tło; tło usunięte w wektorze)
    *[{"woj": "pkr", "klucz": "pkr_pod_" + slug_(g), "wzor": r"^(Klasa okręgowa|Klasa [AB]) — podkarpacka \(" + g + r"[ )]",
       "url": "https://podkarpackizpn.pl/wp-content/uploads/2023/01/Podkarpacki-ZPN-rodzina-znakow-2022-09-28.pdf",
       "pdf_wektor": {"strona": 3, "tlo": "M 57.578125 537.429688 ", "okno": [x0, 318.0, x0 + 63.5, 384.5]},
       "strona": "https://podkarpackizpn.pl/logo/"}
      for g, x0 in [("Rzeszów", 60.0), ("Dębica", 172.9), ("Jarosław", 281.5), ("Krosno", 398.9), ("Stalowa Wola", 501.7)]],
    # MAŁOPOLSKIE — HAL-MONT Małopolska 5. Liga (partner tytularny 2026/27, malopolskizpn.pl 2026-07; obie grupy pod jednym znakiem)
    {"woj": "mal", "klucz": "mal_v", "dokladnie": ["V liga (wschód)", "V liga (zachód)"], "paleta": True,
     "url": "https://malopolskizpn.pl/wp-content/uploads/2026/07/Logo-5-liga-Hal-Mont.png", "strona": "https://malopolskizpn.pl/"},
    # okręgówki i klasy A/B prowadzą podokręgi MZPN — oficjalne znaki podokręgów z ich stron (sieć *.malopolskizpn.pl);
    # Kraków, Nowy Sącz i Gorlice nie publikują własnego znaku (tylko logo MZPN) → znak MZPN; Brzesko używa logo MZPN
    *[{"woj": "mal", "klucz": "mal_pod_" + k, "dokladnie": ligi_, "url": u, "strona": s_, "paleta": True, **dod}
      for k, ligi_, u, s_, dod in [
          ("bochnia", ["Klasa okręgowa (Bochnia-Brzesko)", "Klasa A (Bochnia)", "Klasa B (Bochnia)"],
           "https://bochnia.malopolskizpn.pl/wp-content/uploads/sites/7/2025/11/PPN-BOCHNIA-LOGO.png", "https://bochnia.malopolskizpn.pl/", {}),
          ("chrzanow", ["Klasa okręgowa (Chrzanów)", "Klasa A (Chrzanów)", "Klasa B (Chrzanów)"],
           "https://chrzanow.malopolskizpn.pl/wp-content/uploads/sites/8/2025/12/logo-podokreg-chrzanow.png", "https://chrzanow.malopolskizpn.pl/", {}),
          ("myslenice", ["Klasa okręgowa (Kraków III / Myślenice)", "Klasa A (Myślenice)", "Klasa B (Myślenice)"],
           "https://myslenice.malopolskizpn.pl/wp-content/uploads/sites/11/2025/12/myslenice-logo.png", "https://myslenice.malopolskizpn.pl/", {}),
          ("limanowa", ["Klasa A (Limanowa)", "Klasa B (Limanowa)"],
           "https://limanowa.malopolskizpn.pl/wp-content/uploads/sites/9/2026/02/logo-lppn-white.png", "https://limanowa.malopolskizpn.pl/", {}),
          ("podhale", ["Klasa okręgowa (Limanowa-Podhale)", "Klasa A (Podhale)", "Klasa B (Podhale I)", "Klasa B (Podhale II)"],  # 2.2.0: też klasy A i B; „Podhalański: Klasa okręgowa” — znak z logo poziomego (bez napisu)
           "https://podhale.malopolskizpn.pl/wp-content/uploads/sites/15/2026/11/PPPN_logo-poziomo_kolor-scaled.jpg", "https://podhale.malopolskizpn.pl/",
           {"okno": [200, 980, 810, 1740]}),
          ("zabno", ["Klasa okręgowa (Żabno-Tarnów)", "Klasa A (Żabno)", "Klasa B (Żabno)"],
           "https://zabno.malopolskizpn.pl/wp-content/uploads/sites/16/2026/01/ppn-zabno-logo.png", "https://zabno.malopolskizpn.pl/", {}),
      ]],
]
ZRODLO_LIGI = "patrz pole „strona” przy każdym emblemacie"


def popraw_naroznik(im: Image.Image) -> Image.Image:
    """Emblemat IV ligi MZPN (plik 2025) ma nieprzezroczysty lewy dolny róg — kanał alfa rogu = lustro prawego dolnego."""
    a = np.array(im.convert("RGBA"))
    h, w = a.shape[:2]
    k = int(0.12 * w)
    a[h - k:, :k, 3] = np.minimum(a[h - k:, :k, 3], a[h - k:, w - k:, 3][:, ::-1])
    return Image.fromarray(a, "RGBA")


_WEKTOR = {}


def _pdf_wektor(b: bytes, w: dict) -> Image.Image:
    """Strona PDF → SVG (pdftocairo) bez prostokąta tła → PNG 1000 dpi (Inkscape) → wycinek okna [pt] przycięty do alfy."""
    import subprocess, tempfile
    klucz = (hash(b), w["strona"], w["tlo"])
    if klucz not in _WEKTOR:
        with tempfile.TemporaryDirectory() as t:
            open(f"{t}/a.pdf", "wb").write(b)
            subprocess.run(["pdftocairo", "-svg", "-f", str(w["strona"]), "-l", str(w["strona"]), f"{t}/a.pdf", f"{t}/a.svg"], check=True)
            svg = open(f"{t}/a.svg", encoding="utf-8").read()
            svg2 = re.sub(r'<path[^>]*d="' + re.escape(w["tlo"]) + r'[^"]*"\s*/>', "", svg, count=1)
            if svg2 == svg:
                raise ValueError("nie znaleziono prostokąta tła w PDF")
            open(f"{t}/b.svg", "w", encoding="utf-8").write(svg2)
            subprocess.run(["inkscape", f"{t}/b.svg", "--export-type=png", "--export-dpi=1000", "--export-background-opacity=0", "-o", f"{t}/b.png"],
                           check=True, capture_output=True)
            _WEKTOR[klucz] = Image.open(f"{t}/b.png").convert("RGBA")
    im = _WEKTOR[klucz]
    k = 1000 / 72
    x0, y0, x1, y1 = w["okno"]
    wyc = im.crop((round(x0 * k), round(y0 * k), round(x1 * k), round(y1 * k)))
    return wyc.crop(wyc.getbbox())


def zapisz_png(im: Image.Image, cel: str, paleta: bool = False) -> None:
    """paleta: 256 kolorów z alfą (bez ditheringu) — 4–6× mniejszy plik, wizualnie bez różnicy (emblematy podokręgów MZPN).
    Zapis atomowy (tymczasowy plik + rename) i tylko przy zmianie treści: trwający `expo export` nie złapie połowy pliku,
    a niezmieniony emblemat zachowuje hash assetu w paczce (bez 404 przy budowie w trakcie odświeżania logotypów)."""
    if paleta:
        im = im.convert("RGBA").quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    bb = io.BytesIO(); im.save(bb, "PNG", optimize=True); b = bb.getvalue()
    if os.path.exists(cel) and open(cel, "rb").read() == b:
        return
    t = f"{cel}.{os.getpid()}.tmp"
    open(t, "wb").write(b); os.replace(t, cel)


_PAMIEC = {}


def _bajty(e):
    if e["url"] not in _PAMIEC:  # duże archiwa ZIP: jedno rozpakowanie z cache na cały przebieg
        _PAMIEC[e["url"]] = pobierz(e["url"], CACHE, binarny=True)
    b = _PAMIEC[e["url"]]
    if not b:
        return None
    if b[:2] == b"<!" or b[:5].lower() == b"<html":
        return None  # strona wyzwania anty-botowego — nie obchodzimy
    if e.get("zip"):
        import zipfile
        with zipfile.ZipFile(io.BytesIO(b)) as z:
            nazwy = {n.split("/")[-1]: n for n in z.namelist() if "__MACOSX" not in n}
            if e["zip"] not in nazwy:
                return None
            return z.read(nazwy[e["zip"]])
    return b


def ligi():
    wyn = {}
    w = ["// WYGENEROWANE przez scripts/herby-logotypy/logotypy.py — oficjalne emblematy lig (źródła: scripts/herby-logotypy/dane/zrodla_logotypow.json).",
         "// LOGA_LIG_GEN: dokładna nazwa ligi w grze; LOGA_LIG_WZORY: wzór nazwy (jeden emblemat dla całego szczebla województwa).",
         'import type { ImageSourcePropType } from "react-native";', "", "export const LOGA_LIG_GEN: Record<string, { src: ImageSourcePropType; prop: number }> = {"]
    wz = ["export const LOGA_LIG_WZORY: [RegExp, { src: ImageSourcePropType; prop: number }][] = ["]
    for e in EMBLEMATY:
        b = _bajty(e)
        plik = f"assets/ligi/{e['klucz']}.png"
        if not b:
            # źródło chwilowo niedostępne: zostaje emblemat pobrany wcześniej (liga nie traci logo w logaLigGen.ts)
            if not os.path.exists(os.path.join(GRA, plik)):
                log(f"  ! {e['klucz']}: brak pliku {e['url']} {e.get('zip', '')}"); continue
            log(f"  ~ {e['klucz']}: źródło niedostępne — zostaje {plik}")
            im = Image.open(os.path.join(GRA, plik)).convert("RGBA"); b = None
        else:
            im = _pdf_wektor(b, e["pdf_wektor"]) if e.get("pdf_wektor") else Image.open(io.BytesIO(b)).convert("RGBA")
            if e.get("okno"):  # znak wycięty z większej grafiki (np. logo poziome z napisem) — okno w pikselach pliku
                im = im.crop(tuple(e["okno"])); b = do_bajtow(im.convert("RGB") if np.array(im)[..., 3].min() == 255 else im)
        if b is not None:
            if e.get("naroznik"):
                im = popraw_naroznik(im)
            if e.get("bialeTlo"):  # emblemat na białej karcie (Keeza MZPN: okręgówka, A, B) — karta to tło, jak w IV/V lidze MZPN
                if max(im.size) > 1600:  # zalewanie tła w Pythonie — najpierw rozsądny rozmiar (wynik i tak ≤ MAKS)
                    s = 1600 / max(im.size); im = _premul(im, (round(im.width * s), round(im.height * s)))
                bg = Image.new("RGBA", im.size, (255, 255, 255, 255)); bg.alpha_composite(im)  # przezroczysty margines + biała karta → jedno tło
                im = z_bialego(do_bajtow(bg))
            a = np.array(im)
            if (a[..., 3] < 250).mean() > 0.05:
                if max(im.size) > 2400:  # pliki drukarskie (np. 3640×6579) — najpierw zmniejszyć
                    s = 2400 / max(im.size); im = _premul(im, (round(im.width * s), round(im.height * s)))
                im = kadruj_alfa(im)
            else:
                im = z_bialego(b)
            zapisz_png(im, os.path.join(GRA, plik), paleta=e.get("paleta", False))
        prop = round(im.width / im.height, 3)
        wyn[e["klucz"]] = {"plik": plik, "zrodlo": e["url"] + (f" → {e['zip']}" if e.get("zip") else ""), "strona": e.get("strona"),
                           "ligi": e.get("dokladnie") or e.get("wzor"), "rozmiar": list(im.size), "proporcja": prop}
        req = f'{{ src: require("../../{plik}"), prop: {prop} }}'
        for n in e.get("dokladnie", []):
            w.append(f"  {json.dumps(n, ensure_ascii=False)}: {req},")
        if e.get("wzor"):
            wz.append(f"  [/{e['wzor']}/, {req}],")
        log(f"  {e['klucz']}: {im.size}")
    w.append("};"); wz.append("];")
    # zapis atomowy (plik tymczasowy + rename): build/metro nie złapie połowy pliku bez LOGA_LIG_WZORY
    cel = os.path.join(GRA, "src/ui/logaLigGen.ts")
    tresc = "\n".join(w + [""] + wz) + "\n"
    if not (os.path.exists(cel) and open(cel, encoding="utf-8").read() == tresc):  # bez zmian — metro nie przebudowuje
        open(cel + ".tmp", "w", encoding="utf-8").write(tresc)
        os.replace(cel + ".tmp", cel)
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
        zapisz_png(im, plik)
        zr[k] = {"nazwa": p["nazwa"], "plik": f"assets/ligi/{k}.png", "zrodlo": p["url"], "rozmiar": list(im.size),
                 "proporcja": round(im.width / im.height, 3), "uwagi": p.get("uwagi", "")}
        gotowe.append((k, im))
        log(f"  {k}: {im.size} ← {p['url']}")
    zr["_ligi"] = ligi()
    cel = os.path.join(TU, "dane", "zrodla_logotypow.json")
    json.dump(zr, open(cel + ".tmp", "w", encoding="utf-8"), ensure_ascii=False, indent=1); os.replace(cel + ".tmp", cel)
    # kontrast plakietek (scripts/loga-lig/kontrast.py): każde nowe/odświeżone logo od razu dostaje tło i obrys w src/data/kontrastLogoLig.ts
    subprocess.run([sys.executable, "-I", os.path.join(GRA, "scripts", "loga-lig", "kontrast.py")], check=False)
    if "--podglad" in sys.argv and gotowe:
        c = Image.new("RGBA", (220 * len(gotowe), 220), (14, 29, 69, 255))
        for i, (_, im) in enumerate(gotowe):
            t = im.copy(); t.thumbnail((200, 200)); c.alpha_composite(t, (220 * i + 10, 10))
        c.save(os.path.join(TU, "dane", "podglad_logotypow.png"))


if __name__ == "__main__":
    main()
